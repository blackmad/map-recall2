// Painting the facade atlas off the main thread (look/atlasWorker.ts), with the page's own painter as the fallback: a
// browser without OffscreenCanvas 2D (Safari before 16.4), a worker that fails, or a desktop (earlyLoad.ts; `?atlasWorker=1` or `0` sets it alone) paints here as before.
import { BAY_BRICK_PX, type Look } from '../bayTextures.js';
import { pageLoadsEarly } from '../earlyLoad.js';
import { CITY_BRICK_PATH } from './cityLook.js';
import { SLOT_BRICK_PX } from './slotCells.js';
import { shopRoomsSharpOn } from './shopRoomAtlas.js';
import type { AtlasWorkerEnv } from './atlasWorkerEnv.js';
import type { LookAtlasArrays } from './paintLookAtlas.js';

export type AtlasPaintJob = { look: Look; size: number; slotLayers: boolean };
/** What the worker is sent: the job, and the brick photo at the sizes the painters draw it. */
export type AtlasWorkerJob = AtlasPaintJob & { brick?: ScaledBrick };
export type ScaledBrick = { src: string; bitmaps: ImageBitmap[] };
export type AtlasPaintReply = { atlas: LookAtlasArrays; error?: undefined } | { atlas?: undefined; error: string };

/** A worker that has not answered by then is given up (the page paints instead). */
export const ATLAS_WORKER_TIMEOUT_MS = 30_000;

/** The worker bundle beside the page's building bundle, with the page's own query so that every `?flag=` reads the same. */
export function atlasWorkerUrl(bundleSrc: string, search: string): string {
  const m = /^(.*\/)?[\w-]+\.bundle\.js(\?.*)?$/.exec(bundleSrc);
  if (!m) return '';
  const query = [m[2]?.slice(1), search.replace(/^\?/, '')].filter(Boolean).join('&');
  return `${m[1] ?? ''}look-atlas-worker.bundle.js${query ? `?${query}` : ''}`;
}

/** The page's switches that are not in its query, for the worker's name (look/atlasWorkerEnv.ts reads it). */
export function atlasWorkerName(page: Record<string, unknown>, baseURI: string, coarse: boolean): string {
  const globals: AtlasWorkerEnv['globals'] = {};
  for (const key of Object.keys(page)) {
    if (!key.startsWith('__canalRecall')) continue;
    const value = page[key];
    if (typeof value === 'boolean' || typeof value === 'number' || typeof value === 'string') globals[key] = value;
  }
  return JSON.stringify({ baseURI, coarse, globals } satisfies AtlasWorkerEnv);
}

const workerPaintOn = (search: string): boolean => {
  const asked = /[?&]atlasWorker=([01])(?:&|$)/.exec(search)?.[1];
  return (asked ? asked === '1' : pageLoadsEarly()) && typeof Worker !== 'undefined' && typeof OffscreenCanvasRenderingContext2D !== 'undefined';
};

/**
 * The brick photo at the two sizes the painters tile it, scaled by the page: a browser scales a loaded picture better
 * than the bitmap a worker decodes (Chrome: 46 of 255 levels apart in the joints), and the walls must look the same.
 */
async function scaledBrick(): Promise<ScaledBrick | undefined> {
  const image = new Image();
  image.src = new URL(CITY_BRICK_PATH, document.baseURI).href;
  try { await image.decode(); } catch { return undefined; } // the worker falls back to drawn brick, as the page would
  const bitmaps = await Promise.all([BAY_BRICK_PX, SLOT_BRICK_PX].map(px => {
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = px;
    canvas.getContext('2d', { willReadFrequently: true })!.drawImage(image, 0, 0, px, px);
    return createImageBitmap(canvas);
  }));
  return { src: image.src, bitmaps };
}

/** The atlas painted by the worker, or null when this page has to paint it itself. */
export async function paintAtlasInWorker(bundleSrc: string, job: AtlasPaintJob, make: (url: string, options: WorkerOptions) => Worker = (url, options) => new Worker(url, options)): Promise<LookAtlasArrays | null> {
  const search = globalThis.location?.search ?? '', url = atlasWorkerUrl(bundleSrc, search);
  if (!url || !workerPaintOn(search)) return null;
  const brick = await scaledBrick().catch(() => undefined);
  return new Promise(resolve => {
    let worker: Worker | null = null;
    const done = (atlas: LookAtlasArrays | null, why?: unknown) => {
      clearTimeout(timer);
      worker?.terminate();
      if (!atlas) console.warn('atlas worker: painting on the page instead', why);
      resolve(atlas);
    };
    const timer = setTimeout(() => done(null, 'no answer'), ATLAS_WORKER_TIMEOUT_MS);
    try {
      const coarse = !!globalThis.matchMedia?.('(pointer: coarse)').matches;
      // the worker has no screen to ask whether it paints the sharp rooms (shopRoomAtlas.ts): the page's answer goes in its name
      (globalThis as { __canalRecallShopRoomsSharp?: boolean }).__canalRecallShopRoomsSharp ??= shopRoomsSharpOn();
      worker = make(url, { name: atlasWorkerName(globalThis as unknown as Record<string, unknown>, document.baseURI, coarse) });
      worker.onmessage = (event: MessageEvent<AtlasPaintReply>) => done(event.data.atlas ?? null, event.data.error);
      worker.onerror = event => done(null, event.message);
      worker.postMessage({ ...job, brick } satisfies AtlasWorkerJob, brick?.bitmaps ?? []);
    } catch (error) { done(null, error); }
  });
}
