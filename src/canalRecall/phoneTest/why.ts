/**
 * Why a ride on a phone stalled, in one short line for its result (model.ts Figures.why). The game's hitch recorder
 * (engine/hitchRecorder.ts) is always on and classifyHitches names each slow frame; Safari has no profiler that a page can read.
 */
import { type Hitch, type HitchSummary, type RafRow, classifyHitches, evidenceOf } from '../engine/hitchClassify.ts';
import { HR_FLAG, hitchRecorder, snapshotDecoded } from '../engine/hitchRecorder.ts';

/** A ride's result is sent as at most 600 characters (firestore.rules); its figures take about 170. */
export const WHY_MAX = 380;
const of = (sorted: readonly number[], q: number) => (sorted.length ? Math.round(sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))]) : 0);

/** An upload in or just before a slow frame counts from this size, kB. */
const UPLOAD_KB = 256;

/**
 * The slow frames that no cause was found for, in the middle one of them: how long it took, and of that our drawing (`work`),
 * the main thread held by something that left no mark (`busy`) and nothing at all (`wait`: the graphics chip, or Safari
 * pacing). `runs`: right after another of them, so a steady limit and not single hiccups. `uploads`: with an upload.
 * On David's iPhone these were 190 of 220 slow frames (27 Dec 2026).
 */
export function restText(hitches: readonly Hitch[], rows: readonly Pick<RafRow, 't' | 'upKB'>[]): string {
  const rest = hitches.filter(h => h.class === 'unknown');
  if (!rest.length) return '';
  const mid = (value: (h: Hitch) => number) => of(rest.map(value).sort((a, b) => a - b), 0.5);
  const runs = rest.filter((h, i) => i > 0 && h.endT - h.ms - rest[i - 1].endT < 5).length;
  const uploads = rest.filter(h => rows.some(r => (r.upKB ?? 0) >= UPLOAD_KB && r.t < h.endT && r.t >= h.endT - 2 * h.ms)).length;
  return `rest ${rest.length}x ${mid(h => h.ms)} = work ${mid(h => h.parts.submit + h.parts.frame)}, busy ${mid(h => h.parts.unnamed ?? 0)}, wait ${mid(h => h.parts.idle)}, runs ${runs}, uploads ${uploads}`;
}

/** A pause: what a rider feels, ms (model.ts counts the same). */
const PAUSE = 100;
/** How long after a clean-up of memory the browser tells the page of it, ms. */
const TOLD_LATE = 250;

/**
 * Tells when the browser cleaned up memory: Safari has no other sign of it. A small object is let go, and the browser
 * calls back some time after it has cleared it away; then the next one is let go. Page ms, one for each clean-up noticed.
 */
export function watchCleanUps(now: () => number = () => performance.now()): number[] {
  const seen: number[] = [];
  if (typeof FinalizationRegistry === 'undefined') return seen;
  const registry = new FinalizationRegistry<null>(() => { seen.push(now()); drop(); });
  const drop = () => registry.register({}, null);
  drop();
  return seen;
}

/**
 * Every pause of 100 ms or more in the order of the ride: `pauses 2: 3.4s 457 compile 1 program; 12.0s 243+m frame world sync`,
 * seconds into the ride, its length in ms, `+m` when the browser cleaned up memory in it or told so just after, what ran.
 */
export function pausesText(hitches: readonly Hitch[], cleanUps: readonly number[] = []): string {
  const long = hitches.filter(h => h.ms >= PAUSE).sort((a, b) => a.endT - b.endT);
  if (!long.length) return 'pauses 0';
  return `pauses ${long.length}: ${long.map(h => {
    const { arrival, submit, frame, unnamed, idle } = h.parts, held = Object.values(arrival).reduce((a, b) => a + b, 0) + submit + frame + (unnamed ?? 0);
    const cleaned = cleanUps.some(t => t >= h.endT - h.ms && t <= h.endT + TOLD_LATE), what = h.class === 'unknown' || h.class === 'gpu present' ? (held > idle ? 'busy' : 'waited') : h.cause.replace('beforeRender · ', '').slice(0, 24);
    return `${h.atS.toFixed(1)}s ${Math.round(h.ms)}${cleaned ? '+m' : ''} ${what}`;
  }).join('; ')}`;
}

/**
 * `own 9/21`: our own work in half of the drawn frames and in 95 of 100, ms. Frames far longer than that wait for the
 * graphics card. Before it every pause (`pausesText`), because the end is cut off when it gets long. Then the ms of all slow frames by class, those without a cause (`restText`), the costliest causes (times, all ms, longest) and what arrived.
 */
export function whyText(summary: Pick<HitchSummary, 'byClass' | 'causes' | 'byKindAll'>, rows: readonly Pick<RafRow, 'cpu' | 'flags'>[], rest = '', pauses = ''): string {
  const own = rows.filter(r => r.cpu !== undefined && ((r.flags ?? HR_FLAG.drawn) & HR_FLAG.drawn)).map(r => r.cpu!).sort((a, b) => a - b);
  const kinds = Object.entries(summary.byKindAll).sort((a, b) => b[1] - a[1]).filter(([, ms]) => ms >= 1).slice(0, 5);
  return [
    pauses,
    `own ${of(own, 0.5)}/${of(own, 0.95)}`,
    summary.byClass.slice(0, 5).map(c => `${c.class} ${Math.round(c.ms)}`).join(', '),
    rest,
    summary.causes.filter(c => !rest || c.cause !== 'unknown').sort((a, b) => b.totalMs - a.totalMs).slice(0, 4).map(c => `${c.cause} ${c.n}x ${Math.round(c.totalMs)} max ${Math.round(c.maxMs)}`).join(', '),
    kinds.map(([k, ms]) => `${k} ${Math.round(ms)}`).join(', '),
  ].filter(Boolean).join(' | ').slice(0, WHY_MAX);
}

/** The line for the last `seconds` of this page; undefined without the recorder or if it cannot be read. */
export function whyStalled(seconds: number, cleanUps: readonly number[] = []): string | undefined {
  try {
    const evidence = evidenceOf(snapshotDecoded(hitchRecorder()!.snapshot(seconds)));
    const summary = classifyHitches(evidence);
    return whyText(summary, evidence.rafs, restText(summary.hitchList, evidence.rafs), `${pausesText(summary.hitchList, cleanUps)} | cleaned ${cleanUps.length}x`);
  } catch { return undefined; }
}
