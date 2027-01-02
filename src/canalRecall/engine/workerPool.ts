/**
 * The one worker pool (engine programme P3, lane L4): min(cores - 1, 3) instances of the three.js building worker
 * bundle, shared by every layer that sends work off the main thread — world-v1 cell reads (world/worldCells.ts),
 * building chunk builds (threeBuildingsBrowser.ts) and relief-tile decodes for the own ground (gameGround.ts).
 * Before it, each of those started its own worker(s): one chunk worker, up to three cell workers and a second
 * own-ground worker for relief.
 *
 * The page loads its layers as separate bundles, so the pool lives on `globalThis` (`sharedWorkerPool`): the first
 * layer to ask starts it, the rest join it. Every worker message goes to each subscriber until one claims it
 * (returns true); jobs carry their own ids, so subscribers never see one another's replies as theirs.
 */
import { poolSize } from './worldStreamer.js';
import { markLoadStep } from '../loadSteps';
import { roomKitOn } from '../roomKit/roomKitOn';
import { gcRoomAsked, keepGcRoom } from './gcRoom';
import { readerUrl, restBuilderOn } from './restingBuilder';

export type PoolMessage = (data: unknown, worker: number) => boolean;
export type PoolFailure = (worker: number, error: unknown) => void;

export class WorkerPool {
  private workers: (Worker | null)[] = [];
  private readonly subscribers = new Set<PoolMessage>();
  private readonly failures = new Set<PoolFailure>();
  /** Main-thread messages received and the longest dispatch, ms (diagnostics). */
  messages = 0;
  longestMessageMs = 0;

  constructor(readonly url: string, size: number, make: (url: string) => Worker = url => new Worker(url)) {
    for (let w = 0; w < size; w++) {
      try {
        const worker = make(url);
        worker.onmessage = event => {
          const t0 = performance.now(), data = event.data; // reading .data deserialises the message: timed with it
          for (const s of this.subscribers) if (s(data, w)) break;
          const ms = performance.now() - t0;
          this.messages++; if (ms > this.longestMessageMs) this.longestMessageMs = ms;
        };
        worker.onerror = error => this.fail(w, error);
        this.workers.push(worker);
      } catch (error) { console.warn('worker pool: a worker could not start', error); }
    }
  }

  /** Live workers. A failed worker leaves a hole (null) so the others keep their index (cell affinity). */
  get size(): number { return this.workers.length; }
  get live(): number { return this.workers.filter(Boolean).length; }
  alive(worker: number): boolean { return !!this.workers[worker]; }

  post(worker: number, message: unknown, transfer: Transferable[] = []): boolean {
    const w = this.workers[worker];
    if (!w) return false;
    w.postMessage(message, transfer);
    return true;
  }

  subscribe(onMessage: PoolMessage, onFailure?: PoolFailure): () => void {
    this.subscribers.add(onMessage);
    if (onFailure) this.failures.add(onFailure);
    return () => { this.subscribers.delete(onMessage); if (onFailure) this.failures.delete(onFailure); };
  }

  private fail(worker: number, error: unknown): void {
    const w = this.workers[worker];
    if (!w) return;
    console.warn(`worker pool: worker ${worker} failed`, error);
    this.workers[worker] = null;
    w.terminate();
    for (const f of this.failures) f(worker, error);
  }

  dispose(): void { for (const w of this.workers) w?.terminate(); this.workers = []; }
}

/** The A/B flags the building worker reads from its own URL (buurtProfiles/data.ts, look/paletteLevel.ts, industrial/industrialKit.ts). `look`, `roofFamily` and `treeCalm` (#161) are read by look/realLook.ts and look/calmTones.ts at module load; without them in the URL a worker-built chunk ignored the flag (roof families measured 0.00 change, 2026-11-10). `brickLift` (look/brickLift.ts: bayLook's profile wall and the c19 period list, read in meshBuildingFor) and `specWalls` likewise: `?brickLift=v1` changed 0 % of the generic walls before it was forwarded (lane wall-colour-truth, 2026-11-12); `wallPool` (look/measuredWallPool.ts, bayLook's pool wall and the period list, lane W1). */
export function withWorkerFlags(url: string, search: string = typeof location !== 'undefined' ? location.search : ''): string {
  if (!url) return url;
  let flags: string[] = [];
  try {
    const q = new URLSearchParams(search);
    flags = ['roofParts', 'lowJuts', 'frontWalls', 'prewarWalls', 'postwarWalls', 'eraWindows', 'cutTrim', 'wallFit', 'buurtProfiles', 'flatRoofTone', 'flatRoofSurface', 'newbuildFamily', 'paletteLevel', 'industrialKit', 'houthavensCommercial', 'look', 'roofFamily', 'treeCalm', 'brickLift', 'specWalls', 'wallPool', 'wallVariety', 'structurePrior', 'storeyGuard', 'specFields', 'specTemplateFill', 'wallExposure', 'wallFinish', 'modelWallFloor', 'pilasterTone', 'realLook', 'retailGround', 'retailReal', 'retailIndie', 'retailIndie2', 'retailIndie3', 'retailFsq', 'shopSpan', 'shopFill', 'spanDoors', 'spanEven', 'salon3', 'shopBoard', 'tplBlade', 'hbMark', 'signBlade', 'chainBoard', 'retailNotes', 'retailBrand', 'groundFloor', 'shopPass', 'shopInteriors', 'shopVariety', 'postwarKit', 'retailFit', 'shopRun', 'shopCornice', 'barberMirror', 'farFronts', 'shopStale', 'shedEaves', 'utilityKiosk', 'shopKiosk', 'extrasGrid', 'signFlush', 'noEmptyBoard', 'propGround', 'shopGroundWall', 'shopHost', 'hostPui', 'shopRooms2', 'shop3dInteriors', 'shopKinds2', 'queerFlags', 'nearRooms', 'wallRuns', 'c19Windows', 'brickTone', 'modernWindows', 'flowerFit', 'doorHeadFit', 'cornerFit', 'streetAnnex', 'shopCornerWrap', 'frontEnds', 'shopCellRooms', 'cellCutPanes', 'bladeClear', 'shopTrades', 'garageFit', 'frontGround', 'oneRoom', 'roomCoplanar', 'flagCloth', 'houseFlagDice', 'frontCoplanar', 'shopGapSure', 'modelFronts', 'contactShade', 'contactShadeK', 'contactShadeUnder', 'wallOpenings', 'wallSurface', 'runBuff', 'runDesign', 'chunkReturns', 'curvedFronts', 'flatRoofs', 'annexes', 'narrowFacetWindows', 'paintedFronts', 'cellRoomCells', 'cellPaneGoods', 'roomGlass', 'roomClip', 'paneFill', 'chainFrontOnce', 'specFit', 'chainUnits', 'hotelPlain', 'cornerMeet', 'shopPilaster', 'shutterDoorClear', 'pilasterRunEnds', 'stoneAccents', 'stoops', 'shopUpgrades', 'windowRecess', 'sliverSeams', 'frontFit', 'paneGlass', 'doorRecess', 'roofDepth', 'retailBays', 'oneShop', 'tradeSchemes', 'paintedShops', 'specRooms', 'bespokeRooms', 'glassName', 'cutColumns', 'businessRooms', 'storefrontPlanters', 'brandRooms', 'homeDoors', 'specLive', 'roomKit', 'signLine', 'wholeFront', 'namelessFronts', 'postwarWindows', 'postwarFronts', 'housingBlocks', 'clearWindows', 'wholeWindows', 'alignedShellRows', 'gcRoom', 'crooked'].flatMap(name => { const v = q.get(name); return v ? [`${name}=${encodeURIComponent(v)}`] : []; });
  } catch { /* no location */ }
  // Runs are on by default (look/wallFamilies.ts): a page that turns them off with the global tells its workers too.
  const runs = (globalThis as { __canalRecallWallRuns?: unknown }).__canalRecallWallRuns;
  if (typeof runs === 'boolean' && !flags.some(f => f.startsWith('wallRuns='))) flags.push(`wallRuns=${runs ? 1 : 0}`);
  // Lane C pass 4: the c19 windows, modern windows and brick tone are on by default too; a page global that sets them
  // reaches the workers the same way.
  const g = globalThis as { __canalRecallC19Windows?: unknown; __canalRecallModernWindows?: unknown; __canalRecallBrickTone?: unknown };
  const fwd = (name: string, v: unknown) => { if (!flags.some(f => f.startsWith(`${name}=`))) flags.push(`${name}=${typeof v === 'boolean' ? (v ? 1 : 0) : v}`); };
  if (typeof g.__canalRecallC19Windows === 'boolean') fwd('c19Windows', g.__canalRecallC19Windows);
  if (typeof g.__canalRecallModernWindows === 'boolean') fwd('modernWindows', g.__canalRecallModernWindows);
  const ew = (globalThis as { __canalRecallEraWindows?: unknown }).__canalRecallEraWindows;
  if (typeof ew === 'boolean') fwd('eraWindows', ew);
  const pw = (globalThis as { __canalRecallPostwarWindows?: unknown }).__canalRecallPostwarWindows;
  if (typeof pw === 'boolean') fwd('postwarWindows', pw);
  const pf = (globalThis as { __canalRecallPostwarFronts?: unknown }).__canalRecallPostwarFronts;
  if (typeof pf === 'boolean') fwd('postwarFronts', pf);
  const wf = (globalThis as { __canalRecallWallFit?: unknown }).__canalRecallWallFit;
  if (typeof wf === 'boolean') fwd('wallFit', wf);
  // Lane E (`?wallSurface`, look/wallSurface.ts): the page global reaches the workers too.
  const ws = (globalThis as { __canalRecallWallSurface?: unknown }).__canalRecallWallSurface;
  if (typeof ws === 'boolean') fwd('wallSurface', ws);
  // Lane A2 (`?runDesign`, look/runDesign.ts): the page global reaches the workers too.
  const rd = (globalThis as { __canalRecallRunDesign?: unknown }).__canalRecallRunDesign;
  if (typeof rd === 'boolean' || rd === 'groups' || rd === 'houses') fwd('runDesign', rd);
  // Owner-approved defaults 2026-12-12 (runBuff off, flatRoofs/annexes on): a page global reaches the workers too.
  const dg = globalThis as { __canalRecallRunBuff?: unknown; __canalRecallFlatRoofs?: unknown; __canalRecallAnnexes?: unknown };
  if (typeof dg.__canalRecallRunBuff === 'boolean') fwd('runBuff', dg.__canalRecallRunBuff);
  if (typeof dg.__canalRecallFlatRoofs === 'boolean') fwd('flatRoofs', dg.__canalRecallFlatRoofs);
  if (typeof dg.__canalRecallAnnexes === 'boolean') fwd('annexes', dg.__canalRecallAnnexes);
  if (typeof g.__canalRecallBrickTone === 'number' && Number.isFinite(g.__canalRecallBrickTone)) fwd('brickTone', g.__canalRecallBrickTone);
  // Lane canal-stoops (`?stoops=1`, canalStoops.ts): the hardstone is drawn in the worker; the page global reaches it too.
  const st = (globalThis as { __canalRecallStoops?: unknown }).__canalRecallStoops;
  if (typeof st === 'boolean') fwd('stoops', st);
  const asr = (globalThis as { __canalRecallAlignedShellRows?: unknown }).__canalRecallAlignedShellRows;
  if (typeof asr === 'boolean') fwd('alignedShellRows', asr);
  // The shop interiors differ between touch and desktop (roomKit/roomKitOn.ts), and a worker can't see the pointer.
  if (!roomKitOn() || typeof (globalThis as { __canalRecallRoomKit?: unknown }).__canalRecallRoomKit === 'boolean') fwd('roomKit', roomKitOn());
  return flags.length ? `${url}${url.includes('?') ? '&' : '?'}${flags.join('&')}` : url;
}

/** The building worker bundle next to a `*.bundle.js` script (any of the page's bundles). */
export function poolWorkerUrl(scriptSrc: string): string {
  return /[\w-]+\.bundle\.js(\?.*)?$/.test(scriptSrc) ? scriptSrc.replace(/[\w-]+\.bundle\.js(\?.*)?$/, 'three-buildings-worker.bundle.js$1') : '';
}

/**
 * Building workers on a touch device (lane iphone-start-memory-20261127). Each pool worker is a whole JS VM in the
 * page's WebContent process, with its own copy of the 6 MB worker bundle, its JIT code and its decoded-cell cache;
 * on the iOS Simulator the pool of three cost ~300 MB of the start's WebContent footprint (docs/perf/
 * iphone-start-memory-20261127.md), which is what iOS counts against the tab's jetsam limit.
 */
export const TOUCH_POOL_WORKERS = 1;

/**
 * The pool's size for this page: `?poolWorkers=N` (1–3) first; a touch device (`pointer: coarse`) gets
 * TOUCH_POOL_WORKERS unless `?touchPool=0` (the off-switch: the desktop count); else `poolSize(cores)`.
 */
export function pagePoolSize(env: { cores?: number; coarse?: boolean; search?: string } = {}): number {
  const g = globalThis as { navigator?: { hardwareConcurrency?: number }; location?: { search?: string }; matchMedia?: (q: string) => { matches: boolean } };
  const cores = env.cores ?? g.navigator?.hardwareConcurrency;
  let q: URLSearchParams | null = null;
  try { q = new URLSearchParams(env.search ?? g.location?.search ?? ''); } catch { /* no location */ }
  const asked = Number(q?.get('poolWorkers'));
  if (Number.isInteger(asked) && asked >= 1 && asked <= 3) return asked;
  let coarse = env.coarse;
  if (coarse === undefined) { try { coarse = !!g.matchMedia?.('(pointer: coarse)')?.matches; } catch { coarse = false; } }
  if (coarse && q?.get('touchPool') !== '0') return Math.min(TOUCH_POOL_WORKERS, poolSize(cores));
  return poolSize(cores);
}

const KEY = '__canalRecallWorkerPool';
/**
 * The page's pool, started on first use with `url` (the building worker bundle); null without Worker support,
 * without a URL, under `?workerPool=0`, or when no worker started.
 */
export function sharedWorkerPool(url: string, size = pagePoolSize()): WorkerPool | null {
  const g = globalThis as unknown as Record<string, WorkerPool | null | undefined>;
  if (g[KEY] !== undefined) return g[KEY] ?? null;
  let off = false;
  try { off = typeof location !== 'undefined' && new URLSearchParams(location.search).get('workerPool') === '0'; } catch { /* no location */ }
  if (off || typeof Worker === 'undefined' || !url) { g[KEY] = null; return null; }
  keepGcRoom(gcRoomAsked(typeof location !== 'undefined' ? location.search : '')?.page ?? 0);
  const pool = new WorkerPool(withWorkerFlags(restBuilderOn() ? readerUrl(url) : url), size); // with a building worker that rests, the pool only reads (restingBuilder.ts)
  g[KEY] = pool.size ? pool : null;
  markLoadStep(`pool:${pool.size}`);
  return g[KEY] ?? null;
}

/**
 * The page's pool when a layer has already started it, else null; never starts one. For a layer that only lends work
 * to the pool (the landmark stand-ins) and whose script URL would start it without the page's `?v=` stamp.
 */
export function existingWorkerPool(): WorkerPool | null {
  return (globalThis as unknown as Record<string, WorkerPool | null | undefined>)[KEY] ?? null;
}

/**
 * The page's pool once a layer has decided about it: resolves with the pool when `sharedWorkerPool` has started one,
 * with null as soon as it has declined (`?workerPool=0`, no Worker) or when `timeoutMs` passes with no decision.
 * For a layer whose load runs in parallel with the layer that owns the pool's URL (the engine overview runs beside
 * the facades: `existingWorkerPool()` alone made "pool" or "main" a race on which fetch finished first, 2026-11-01).
 */
export function awaitWorkerPool(timeoutMs = 2000, stepMs = 20): Promise<WorkerPool | null> {
  const g = globalThis as unknown as Record<string, WorkerPool | null | undefined>;
  if (KEY in g) return Promise.resolve(g[KEY] ?? null);
  return new Promise(resolve => {
    const started = Date.now();
    const tick = () => {
      if (KEY in g) return resolve(g[KEY] ?? null);
      if (Date.now() - started >= timeoutMs) return resolve(null);
      setTimeout(tick, stepMs);
    };
    setTimeout(tick, stepMs);
  });
}
