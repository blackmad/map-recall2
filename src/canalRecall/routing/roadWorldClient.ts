/**
 * The routing graph and road surface index built in a worker. On the page the two took 3 to 5 s of a cold start's main
 * thread (load lab, 2026-12-22), with the ground and the houses waiting behind them. The segments go over as flat
 * arrays, the build comes back as the device cache's packed record (roadWorldCache.ts), and the page unpacks it with
 * the same checks a stored record gets. Whatever fails, `buildRoadWorldInWorker` answers null and the page builds as before.
 */
import type { PackedRoadWorld, RoadWorldSegment } from './roadWorldCache.ts';
import { walkLinkCostScale } from './walkBridges.ts';

export type RoadWorldOptions = Readonly<{ mergeSize: number; junctionStitchRadius: number; cellSize: number }>;

export type RoadWorldJob = Readonly<{
  options: RoadWorldOptions;
  fingerprint: string;
  /** Points of segment i: x, y at `coords[2k], coords[2k + 1]` for k in `offsets[i]` to `offsets[i + 1]`. */
  coords: Float64Array;
  offsets: Int32Array;
  widths: Float64Array;
  /** Segments that are ferry crossings: no street surface, no stitching. */
  ferries: readonly number[];
  /** Ferry links by segment (ferry/network.ts connectFerryGraph). */
  ferryLinks: readonly (readonly [segment: number, id: string])[];
  /** Walk-the-bike links by segment, with what they cost the planner. */
  walkCosts: readonly (readonly [segment: number, scale: number])[];
}>;

export type RoadWorldReply = { record: PackedRoadWorld; ms: number; error?: undefined } | { record?: undefined; error: string };

export function roadWorldJobOf(segments: readonly RoadWorldSegment[], options: RoadWorldOptions, fingerprint: string): RoadWorldJob {
  const n = segments.length, offsets = new Int32Array(n + 1), widths = new Float64Array(n);
  const ferries: number[] = [], ferryLinks: [number, string][] = [], walkCosts: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const s = segments[i];
    offsets[i + 1] = offsets[i] + s.points.length;
    widths[i] = s.width || 0;
    if (s.type === 'ferry') ferries.push(i);
    if (s.ferryLink) ferryLinks.push([i, s.ferryLink.id]);
    if (s.walkBike) walkCosts.push([i, walkLinkCostScale(s)]);
  }
  const coords = new Float64Array(2 * offsets[n]);
  let at = 0;
  for (const s of segments) for (const p of s.points) { coords[at++] = p.x; coords[at++] = p.y; }
  return { options, fingerprint, coords, offsets, widths, ferries, ferryLinks, walkCosts };
}

/** A worker that has not answered by then is given up (the page builds instead). */
export const ROAD_WORKER_TIMEOUT_MS = 20_000;
const CANCEL_CHECK_MS = 50;

/** The page's own graph bundle (looked up when needed: reading it at load would keep this module in every bundle that imports roadGraph.ts). */
const graphBundleSrc = (): string => (typeof document === 'undefined' ? '' : document.querySelector<HTMLScriptElement>('script[src*="road-graph.bundle.js"]')?.src ?? '');

/** The worker bundle beside this one, with the same version stamp; '' when it cannot be told or `?roadWorker=0`. */
export function roadWorkerUrl(bundleSrc: string, search: string): string {
  if (/[?&]roadWorker=0(?:&|$)/.test(search)) return '';
  const m = /^(.*\/)road-graph\.bundle\.js(\?.*)?$/.exec(bundleSrc);
  return m ? `${m[1]}road-world-worker.bundle.js${m[2] ?? ''}` : '';
}

/** The packed build of these segments, or null when the page has to build it (or `cancelled`: nobody waits for it). */
export function buildRoadWorldInWorker(
  segments: readonly RoadWorldSegment[], options: RoadWorldOptions, fingerprint: string, cancelled: () => boolean = () => false,
  make: ((url: string) => Worker) | null = typeof Worker === 'undefined' ? null : url => new Worker(url), bundleSrc = graphBundleSrc(),
): Promise<PackedRoadWorld | null> {
  const url = roadWorkerUrl(bundleSrc, globalThis.location?.search ?? '');
  if (!url || !make) return Promise.resolve(null);
  return new Promise(resolve => {
    let worker: Worker | null = null, watch: ReturnType<typeof setInterval> | undefined, timer: ReturnType<typeof setTimeout> | undefined;
    const done = (record: PackedRoadWorld | null, why = '') => {
      clearInterval(watch); clearTimeout(timer);
      worker?.terminate();
      if (why) console.warn('road worker: building on the page instead:', why);
      resolve(record);
    };
    try {
      worker = make(url);
      worker.onmessage = (event: MessageEvent<RoadWorldReply>) => done(event.data.record ?? null, event.data.error);
      worker.onerror = event => done(null, event.message || 'did not load');
      watch = setInterval(() => { if (cancelled()) done(null); }, CANCEL_CHECK_MS);
      timer = setTimeout(() => done(null, 'no answer'), ROAD_WORKER_TIMEOUT_MS);
      const job = roadWorldJobOf(segments, options, fingerprint);
      worker.postMessage(job, [job.coords.buffer, job.offsets.buffer, job.widths.buffer]);
    } catch (error) { done(null, String(error)); }
  });
}
