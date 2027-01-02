// The own-ground chunk worker: builds streamed ground cells off the main
// thread (all ground modules are DOM-free). Bundled as
// public/canal-drive/js/own-ground-worker.bundle.js (scripts/build-3d-bundles.mjs).
//
// Messages in:  { type: 'init', root, parks, roads, groundLook, compact, detail, railRetry, railManifest }  extract root URL (absolute); parks: load parks-v1; roads: load roads-v1; far-ring palette;
//                                                           railManifestFollows: the keys come in a later 'rail-manifest' message
//                                                           railManifest: the main thread's rail cells.json keys (#232);
//                                                           compact: send compact meshes (compactMesh.ts, phones);
//                                                           detail: 'touch' on a touch device, the device's far-cell level (gameGround.ts)
//                                                           tiles, tileMin: cut each layer into tiles×tiles culled tiles here (cellTiles.ts layerTiles)
//               { type: 'build', key, lod, gen, detail, alone? }  build one cell at 'full' or 'touch' detail (CellDetail); alone: a provisional stand-in first
//               { type: 'far', key, gen }         build one far block (farRing.ts)
//               { type: 'roads', key, gen }       build one cell's roads-first stand-in (roadsFirst.ts), before any cell
//               { type: 'evict', x, y, keepM, keep: string[] }
//               { type: 'order', keys: string[] }  wanted cells, best first: queued cells build in this order and
//                                                  cells not in it are dropped unbuilt (buildQueue.ts)
//               { type: 'share-host', root, ports: MessagePort[], capMB }  this instance builds nothing: it is the share
//                                                  host (groundShare.ts), one fetch + gunzip per file for every worker;
//                                                  an init's `sharePort` is a building worker's end of one of `ports`
// Relief tiles for the game's main-thread store decode in the page's worker pool (reliefDecode.ts), not here.
// Messages out: { type: 'ready', cells: string[], railCells: number }   (railCells: the worker's rail manifest size)
//               { type: 'cell', gen, cell: BuiltCell, railFetch, groundV2? }   (arrays transferred; railFetch: GroundStore.railOutcomes of the key;
//                                                  groundV2: 'v2:<baked triangles>/<worker triangles dropped>/<kept>' or 'fallback:<why>' under ?groundV2=1;
//                                                  pose: a LOD 0 baked cell's pose index (groundV2Pose.ts), arrays transferred)
//               { type: 'far', gen, key, far: BuiltFar | null }   (arrays transferred; null: nothing there)
//               { type: 'roads', gen, key, far: BuiltFar | null, inputMs, buildMs }   (a stand-in; arrays transferred)
//               { type: 'error', key?, gen?, message }

import { groundFixOptions, groundTrialOptions, type GroundFixFlags, type GroundTrialFlags } from './groundFixes.js';
import { GAME_FRAME_SCALE, GAME_ORIGIN, GroundStore, maybeGunzip, type FetchBytes } from './groundStore.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { applyGroundV2, readGroundV2 } from './groundV2Loader.js';
import { groundV2Keep, v2OwnZone, type V2Keep } from './groundV2Keep.js';
import { floorCapsNear } from './groundV2Caps.js';
import { CROSSINGS } from './crossings.js';
import { buildPoseIndex, type PoseIndex } from './groundV2Pose.js';
import { FLAG_WORKER_SURFACE, frameOf } from './groundV2Format.js';
import { setSourceTracing } from './sourceTrace.js';
import { WorkerTrace, phaseSplit, type PhaseEvent } from './workerTrace.js';
import { ShareHost, shareClient, type ShareRequest, type SharePort } from './groundShare.js';
import { buildCell, cellTransferables, type BuiltCell, type CellDetail, type CellInput } from './groundCell.js';
import { patchInput } from './groundPatch.js';
import { buildFarBlock, farColours, farTransferables, type FarColours } from './farRing.js';
import { buildRoadsStandIn } from './roadsFirst.js';
import { groundPalette, isRoadLookId, type GroundLook } from './groundLook.js';
import type { LightLook } from '../rendererShared/livelyLight.js';
import { kerbEndTones, setKerbShadowRoadLook } from './roadSurfaces.js';
import { GroundBuildQueue, type RoadsJob } from './buildQueue.js';
import { pieceTileGrid } from './cellPieces.js';
import { cellTileGrid, layerTiles, tileTransferables } from './cellTiles.js';
import { decodeRoadCell, type RoadCell } from './roadCells.js';
import { applyLooks } from '../paving/applyLooks.js';
import { BayLines, PavingLooks } from '../paving/load.js';
import { finishedFrom, FinishedGround, finishedName, groundSign, type FinishedFrom } from './finishedGround.js';
import { cellGpuTransferables, compactCell, compactFar, farGpuTransferables } from './compactMesh.js';

type In =
  | { type: 'init'; root: string; /** Take cells from their finished files where there are any (finishedGround.ts). */ finishedGround?: FinishedFrom; /** Keep the cells unpacked last (finishedGround.ts keepGroundFlag). */ keepUnpacked?: boolean; /** The page's light (livelyLight.ts), for the far ring's tones. */ light?: LightLook; /** Colour and bond per road surface (paving/looks.ts). */ pavingLooks?: boolean; /** Paint round the parking bays (paving/bayLines.ts). */ bayLines?: boolean; /** Lane R5-A #260 step 1: this worker's index and the page's performance.timeOrigin (the trace's clock). */ index?: number; pageOrigin?: number; /** false: `?crossings=0` (crossings.ts, lane G3). */ crossings?: boolean; /** false: `?portalClip=0` (tunnels.ts clipMeshAtCuts). */ portalClip?: boolean; /** false: `?portalEnds=0` (tunnels.ts PortalClipOptions.ends, #269). */ portalEnds?: boolean; /** false: `?rampGaps=0` (tunnels.ts bridgeBankGaps, #270). */ rampGaps?: boolean; /** false: `?roadSlivers=0` (roads-v1 version-2 cells). */ roadSlivers?: boolean; parks?: boolean; rails?: boolean; /** false: `?railRetry=0` (groundResidency.ts). */ railRetry?: boolean; /** The main thread's rail manifest keys (one source of truth, #232). */ railManifest?: string[]; /** The rail manifest comes later in a rail-manifest message (gameGround.ts groundEarlyWorkersFlag). */ railManifestFollows?: boolean; /** false: `?groundParallelInit=0` (groundStore.ts load). */ parallelInit?: boolean; /** false: no far rail corridors (`?farRail=0`). */ farRails?: boolean; /** false: far rail bands at their bends only (`?farRailDrape=0`, #232). */ farRailDrape?: boolean; roads?: boolean; /** false: the pre-fix bridge decks (gameGround bridgeGapsFlag, issue #178). */ bridgeGaps?: boolean; /** false: `?bridgeCarry=0` / `?redDedupe=0` (lane R5-C1). */ bridgeCarry?: boolean; redDedupe?: boolean; /** true: bridgeGaps step 3, dry way decks (gameGround dryWayDecksFlag); 'registered': the crossing register's road decks only (registeredDecks.ts). */ dryWayDecks?: boolean | 'registered'; /** true: `?coveredPassages=1` (crossings.ts CrossingIndexOptions.coveredPassages). */ coveredPassages?: boolean; /** true: `?levels=1` (groundStore `levels`, levels step 2); `levelsSmooth` false: `?levelsSmooth=0`. */ levels?: boolean; levelsSmooth?: boolean; /** `?levelsHold=1`: the records' sloped levels held (FloorCap.held). */ levelsHold?: boolean; groundLook?: GroundLook; compact?: boolean; detail?: CellDetail; tiles?: number; /** Tiles per side for a LOD 0, full-detail cell (cellTiles.ts cellTileGrid). */ nearTiles?: number; tileMin?: number; /** The road look under review (gameGround roadLookFlag), for the kerb shadows' ramp ends. */ roadLook?: string | null; /** false: `?groundPlanShare=0` (groundStore.ts bandedWaterTest, lane R5-A #260 step 4). */ planShare?: boolean; /** false: `?groundDeterministic=0` (groundStore.ts `deterministic`: first-arrival planning). */ deterministic?: boolean; /** false: `?openGround=0` (open-ground-v1 off, groundSurface.ts). */ openGround?: boolean; /** true: `?groundV2=1`, the baked ground v2 surface (groundV2Loader.ts, lane G2a #372). */ groundV2?: boolean; /** `g2c`: `?groundV2Zone=g2c` (gameGround groundV2ZoneFlag), the G2c own zone for files baked on the worker's surface. */ groundV2Zone?: 'g2c'; /** false: `?groundExtras=0` (ground-extras-v1 off, groundExtras.ts). */ groundExtras?: boolean; /** false: `?motorSigns=0` (groundExtras.ts motorEntrySigns). */ motorSigns?: boolean; /** false: `?laneAlign=0` (cycleThrough.ts align). */ laneAlign?: boolean; /** false: `?berthReach=0` (moorings.ts). */ berthReach?: boolean; /** false: `?railSpans=0` (railSpans.ts deck spans off). */ railSpans?: boolean; /** false: `?railDecks=0` (no dry way decks over tracks, wayDecks.ts crossesTrack). */ railDecks?: boolean; /** Lane G1 (#376): the ground fixes the page turned off (groundFixes.ts). */ groundFixes?: GroundFixFlags; /** Lane street-fixes-20261211: the ground trials the page turned on (groundFixes.ts GROUND_TRIALS). */ groundTrials?: GroundTrialFlags; /** Lane R5-A #260 step 3: fetch through the share host (groundShare.ts); the page no longer sends it (the `?groundShare=1` opt-in was retired 2026-11-27). */ sharePort?: MessagePort }
  | { type: 'share-host'; root: string; ports: MessagePort[]; capMB?: number }
  /** The page's rail manifest for an init sent with `railManifestFollows` (gameGround.ts groundEarlyWorkersFlag); null: fetch it. */
  | { type: 'rail-manifest'; keys: string[] | null }
  | { type: 'build'; key: string; lod: 0 | 1; gen: number; detail?: CellDetail; /** Send only these squares, when it comes from a finished file (cellPieces.ts). */ pieces?: string; /** Build and post this part of the cell first (groundPatch.ts). */ patch?: [number, number, number, number] }
  | { type: 'far'; key: string; gen: number }
  | { type: 'roads'; key: string; gen: number }
  | { type: 'evict'; x: number; y: number; keepM: number; keep: string[] }
  | { type: 'order'; keys: string[] }
  /** Send what is planned for a cell (cellPlan.ts, for scripts/own-ground/build-finished-ground.ts). */
  | { type: 'plan'; key: string };

const ctx = self as unknown as { postMessage(message: unknown, transfer?: Transferable[]): void; onmessage: ((event: MessageEvent<In>) => void) | null };
let store: GroundStore | null = null;
/**
 * G2c (`?groundV2Zone=g2c`, off by default): a file baked on the worker's surface (FLAG_WORKER_SURFACE) takes the G2c own
 * zone (groundV2Keep.ts v2OwnZone `workerSurface`), when this worker's store places the decks and cuts the bake placed
 * (the default deck, crossing and planning options, no ground fix or trial moved); otherwise the G2a zone.
 */
let v2BakeSurface = false;
let ready: Promise<void> | null = null;
/** The register's paving per surface (init `pavingLooks`, paving/looks.ts), written into each cell once it is built. */
let paving: PavingLooks | null = null;
/** The paint round the parking bays (init `bayLines`, paving/bayLines.ts). */
let bays: BayLines | null = null;
/** For scripts/own-ground/build-finished-ground.ts, which runs this worker in its own process: is given each cell before its looks are written, with what those are written from, and answers the cell to go on with. */
export const offline: { cell?(cell: BuiltCell, looks: unknown): BuiltCell | Promise<BuiltCell> } = {};
async function withLooks(cell: BuiltCell, roads: { surfaces: readonly unknown[] } | null | undefined): Promise<BuiltCell> {
  const surfaces = paving && roads ? decodeRoadCell(roads as RoadCell).surfaces : null, looks = surfaces && await paving!.of(cell.key, surfaces);
  if (offline.cell) cell = await offline.cell(cell, looks && [surfaces, [...looks], kerbEndTones()]);
  if (!looks) return cell;
  const layers = applyLooks(cell.layers, surfaces, looks, kerbEndTones());
  return layers === cell.layers ? cell : { ...cell, layers };
}
let colours: FarColours | undefined;
let compact = false;
/** Tiles per side and the smallest layer worth cutting (init `tiles`, `tileMin`); 0: the main thread cuts (or nobody). */
let tiles = 0, nearTiles = 0, tileMin = 0;
/** The device's far-cell level (init `detail`): `touch` on a coarse-pointer device, `full` on a desktop. */
let detail: CellDetail = 'full';
/** Cells that arrive built (init `finishedGround`, finishedGround.ts); null: every cell is built here. */
let finished: FinishedGround | null = null;
// One build at a time: cells are big and the order matters (nearest ahead first, buildQueue.ts).
const queue = new GroundBuildQueue();
const evictions: Array<() => void> = [];
let running = false;
/** When each cell's latest build request reached the worker (lane R5-A #260: the queue wait in each cell's timing). */
const askedAt = new Map<string, number>();
/** Cells whose part around the rider goes out before the whole (groundPatch.ts). */
const patchFirst = new Map<string, [number, number, number, number]>();
let initAt = 0;
/** Settles an init's rail manifest when it was sent ahead of it (`railManifestFollows`). */
let handManifest: ((keys: string[] | null) => void) | null = null;
/** Lane R5-A #260 step 1: this worker's index, the page clock (worker ms + offset), the job and fetch log (workerTrace.ts). */
let index = 0, clockOffset = 0;
let trace = new WorkerTrace();
const pageNow = (): number => performance.now() + clockOffset;
/** Lane R5-A #260 step 4: the store's data-in phases since the last job ended (GroundStore.phaseHook), drained per job. */
const phaseEvents: PhaseEvent[] = [];
/** Ground v2 (`?groundV2=1`, lane G2a #372): the baked files listed in ground-v2/index.json (`<key>.lod<L>`), and the fetch to read them. */
let v2Keys: Set<string> | null = null, v2Fetch: FetchBytes | null = null;
const poseTransferables = (p: PoseIndex): ArrayBuffer[] => [p.u, p.v, p.z, p.start, p.base, p.tri, ...p.wide.values()].map(a => a.buffer as ArrayBuffer);
const v2Frame = frameOf(GAME_ORIGIN, GAME_FRAME_SCALE);

/** httpFetchBytes, logged: each file's request → body → gunzipped, and its wait for a connection (resource timing). */
function tracedFetchBytes(root: string): FetchBytes {
  try { (performance as Performance & { setResourceTimingBufferSize?(n: number): void }).setResourceTimingBufferSize?.(4000); } catch { /* not in this worker */ }
  return async path => {
    const url = `${root}/${path}`, start = pageNow();
    const r = await fetch(url);
    if (!r.ok) throw new Error(`${path}: ${r.status}`);
    const raw = new Uint8Array(await r.arrayBuffer());
    const fetched = pageNow();
    const bytes = await maybeGunzip(raw);
    let stallMs = 0;
    try {
      const e = performance.getEntriesByName(new URL(url, (self as unknown as { location: { href: string } }).location.href).href).at(-1) as PerformanceResourceTiming | undefined;
      if (e && e.requestStart > 0) stallMs = e.requestStart - e.startTime;
    } catch { /* no resource timing */ }
    trace.fetch({ path, start, fetched, end: pageNow(), bytes: bytes.byteLength, stallMs });
    return bytes;
  };
}

/** Lane R5-A #260 step 3: the same FetchBytes through the share host's port, logged with whether it was shared. */
function sharedFetchBytes(port: SharePort): FetchBytes {
  const get = shareClient(port);
  return async path => {
    const start = pageNow();
    const r = await get(path);
    const end = pageNow();
    trace.fetch({ path, start, fetched: end, end, bytes: r.bytes.byteLength, stallMs: 0, shared: r.hit, savedMs: r.hit ? r.netMs + r.gunzipMs : 0, hostGunzipMs: r.hit ? 0 : r.gunzipMs });
    return r.bytes;
  };
}

/** The share host's fetch: the body as fetched, the same error text as a direct fetch. */
function rawFetch(root: string): (path: string) => Promise<Uint8Array> {
  return async path => {
    const r = await fetch(`${root}/${path}`);
    if (!r.ok) throw new Error(`${path}: ${r.status}`);
    return new Uint8Array(await r.arrayBuffer());
  };
}

/** One roads-first stand-in (roadsFirst.ts): its data is the one cell's (usually loaded already), its build a few ms. */
async function buildStandIn(s: GroundStore, job: RoadsJob): Promise<void> {
  try {
    const r0 = performance.now();
    // A finished cell is here before a stand-in could be built from its raw data: null, nothing to draw.
    const input = finished?.has(job.key) ? null : await s.standInInput(job.key);
    const r1 = performance.now();
    // A cell build may be awaiting its data meanwhile (pumpRoads): leave its phase events as they were.
    const phases = phaseEvents.length;
    const built = input ? buildRoadsStandIn(input, colours) : null, far = built && compact ? compactFar(built) : built;
    phaseEvents.length = phases;
    trace.job({ kind: 'roads', key: job.key, start: r0 + clockOffset, inputEnd: r1 + clockOffset, end: performance.now() + clockOffset });
    ctx.postMessage({ type: 'roads', gen: job.gen, key: job.key, far, inputMs: Math.round(r1 - r0), buildMs: Math.round(performance.now() - r1), worker: index }, far ? (compact ? farGpuTransferables(far) : farTransferables(far)) : []);
  } catch (error) {
    ctx.postMessage({ type: 'error', roads: job.key, gen: job.gen, message: String((error as Error)?.stack ?? error) });
  }
}

let roadsRunning = false;
/** Stand-ins beside the cell pump: a stand-in no longer waits for a cell build's cold data-in (~0.7-2 s after a jump). */
async function pumpRoads(s: GroundStore): Promise<void> {
  if (roadsRunning) return;
  roadsRunning = true;
  try {
    await ready;
    for (let job = queue.nextRoads(); job; job = queue.nextRoads()) await buildStandIn(s, job);
  } finally {
    roadsRunning = false;
  }
}

/** The part of a cell around the rider, posted before the whole cell is built from the same data (groundPatch.ts). */
async function buildPatch(input: CellInput, rect: [number, number, number, number], job: { gen: number }, inputMs: number): Promise<void> {
  const t0 = performance.now(), phases = phaseEvents.length;
  try {
    // The looks go by a surface's place in the whole cell's list, not in the patch's shorter one.
    const built = await withLooks(buildCell(patchInput(input, rect)), input.roads), cell = compact ? compactCell(built) : built;
    // Small enough to draw whole: no tiles, here or on the main thread.
    cell.tiles = {};
    ctx.postMessage({ type: 'patch', gen: job.gen, cell, rect, timing: { inputMs: Math.round(inputMs), buildMs: Math.round(performance.now() - t0), worker: index } }, compact ? cellGpuTransferables(cell) : cellTransferables(cell));
  } catch { /* the whole cell still builds, and says what is wrong */ }
  phaseEvents.length = phases;
}

/** Sends a cell from its finished file. False: there is none, or it did not read, and the cell is built. */
async function sendFinished(files: FinishedGround, job: { key: string; lod: 0 | 1; gen: number; detail?: CellDetail; pieces?: string }, t0: number, queued: number): Promise<boolean> {
  const name = finishedName(job.key, job.lod, job.detail ?? detail);
  if (!compact || !files.ask(name)) return false;
  let cell: BuiltCell;
  try { await MeshoptDecoder.ready; cell = await files.take(name, MeshoptDecoder, job.pieces); } catch (error) {
    ctx.postMessage({ type: 'error', message: `finished ${name}: ${String((error as Error)?.message ?? error)}` });
    return false;
  }
  patchFirst.delete(job.key);
  const t2 = performance.now(), asked = askedAt.get(job.key);
  if (tiles > 1) cell.tiles = layerTiles(cell.layers, pieceTileGrid(cellTileGrid(tiles, nearTiles, cell.lod, cell.detail), cell.pieces), tileMin);
  const t3 = performance.now();
  trace.job({ kind: 'cell', key: job.key, start: t0 + clockOffset, inputEnd: t2 + clockOffset, end: t3 + clockOffset });
  const timing = { finished: true, waitMs: asked == null ? null : Math.round(t0 - asked), inputMs: Math.round(t2 - t0), buildMs: 0, tileMs: Math.round(t3 - t2), worker: index, queuedBehind: queued, askedAt: asked == null ? null : Math.round(asked + clockOffset), startAt: Math.round(t0 + clockOffset) };
  ctx.postMessage({ type: 'cell', gen: job.gen, cell, railFetch: 'finished', timing }, [...cellGpuTransferables(cell), ...tileTransferables(cell.tiles)]);
  return true;
}

async function pump(s: GroundStore): Promise<void> {
  if (running) return;
  running = true;
  try {
    await ready;
    for (;;) {
      for (const evict of evictions.splice(0)) evict();
      const job = queue.next();
      if (!job) break;
      if (job.kind === 'cell') {
        try {
          const t0 = performance.now(), queued = queue.size;
          if (finished && await sendFinished(finished, job, t0, queued)) continue;
          void paving?.cell(job.key);
          const drawn = bays && job.lod === 0 ? bays.of(job.key) : null, input = await s.cellInput(job.key, job.lod, job.detail);
          if (drawn) input.bayLines = await drawn;
          const rect = patchFirst.get(job.key);
          patchFirst.delete(job.key);
          if (rect) await buildPatch(input, rect, job, performance.now() - t0);
          const t1 = performance.now();
          // Ground v2 A/B: the baked surface replaces the worker's where a file is listed and its frame matches. The cell
          // is built with source tracing so the loader keeps what the bake does not own (OSM street bands, junction
          // fills, ribbons, paint): the first frames lost the OSM-only park paths at Piet Kranenbergpad.
          // G2b: the file is fetched first; a listed cell whose file reads is built without its own surface passes
          // (CellInput.bakedSurface), a file that fails keeps the full build.
          // LOD 0 only: the LOD 1 files (0.25 m tolerance, no step strips) float over the relief by more than 5 cm on about a
          // fifth of each cell (re-land audit 2026-12-17, docs/ground-v2.md). G2c (2026-12-18) closed their cracks, but a float
          // p99 under 5 cm takes a 5 cm tolerance and 0.47-0.59 MB a cell, over the 0.36 MB budget, so a far cell keeps the
          // worker build until David rules on the budget.
          const v2Cell = !!(job.lod === 0 && v2Keys?.has(`${job.key}.lod0`) && v2Fetch && (job.detail ?? detail) === 'full');
          let v2: string | undefined, v2Bytes: Uint8Array | null = null, pose: PoseIndex | undefined;
          if (v2Cell && v2Fetch) {
            try { v2Bytes = await v2Fetch(`ground-v2/${job.key}.lod${job.lod}.bin.gz`); await MeshoptDecoder.ready; } catch (error) { v2 = `fallback:${String((error as Error)?.message ?? error)}`; }
          }
          // The worker keeps its own surface on the decks, ramps and cuts the bake does not know yet (groundV2Keep.ts): the
          // baked triangles there are dropped, and the skipped passes are built only there.
          let v2Read: ReturnType<typeof readGroundV2> | null = null, v2Keep: V2Keep | null = null;
          if (v2Bytes) {
            try {
              v2Read = readGroundV2(v2Bytes, MeshoptDecoder, v2Frame, s.cellRect(job.key));
              const zone = 'decoded' in v2Read ? v2OwnZone(input, floorCapsNear(CROSSINGS, input.project, input.surface.datumNAP, input.rect, 2), v2BakeSurface && (v2Read.decoded.header.flags & FLAG_WORKER_SURFACE) !== 0) : null;
              if (zone && 'decoded' in v2Read) v2Keep = groundV2Keep(v2Read.decoded, s.cellRect(job.key), zone);
            } catch (error) { v2 = `fallback:${String((error as Error)?.message ?? error)}`; v2Bytes = null; v2Read = null; }
            if (v2Read && 'reason' in v2Read) { v2 = `fallback:${v2Read.reason}`; v2Bytes = null; }
          }
          if (v2Bytes) setSourceTracing(true);
          let built: BuiltCell;
          try { built = buildCell(v2Bytes ? { ...input, bakedSurface: v2Keep ? v2Keep.keep : true } : input); } finally { if (v2Bytes) setSourceTracing(false); }
          if (v2Bytes && v2Read && 'decoded' in v2Read) {
            try {
              const r = applyGroundV2(built, v2Read.decoded, MeshoptDecoder, v2Frame, s.cellRect(job.key), v2Keep);
              if (r.used) {
                built = r.cell; v2 = `v2:${r.triangles}/${r.dropped}/${r.kept ?? 0}${v2Keep ? `/own:${r.bakedDropped}/${r.own}` : ''}`;
                if (job.lod === 0 && r.decoded) pose = buildPoseIndex(r.decoded);
              } else {
                // Refused (another frame, rect or version): the full build, never offset ground.
                v2 = `fallback:${r.reason}`; built = buildCell(input);
              }
            } catch (error) { v2 = `fallback:${String((error as Error)?.message ?? error)}`; built = buildCell(input); }
          }
          built = await withLooks(built, input.roads);
          const cell = compact ? compactCell(built) : built;
          const t2 = performance.now();
          // The tiles of the meshes exactly as sent (compact or not): the main thread's install only wraps them.
          if (tiles > 1) cell.tiles = layerTiles(cell.layers, cellTileGrid(tiles, nearTiles, cell.lod, cell.detail), tileMin);
          const t3 = performance.now(), asked = askedAt.get(job.key);
          trace.job({ kind: 'cell', key: job.key, start: t0 + clockOffset, inputEnd: t1 + clockOffset, end: t3 + clockOffset });
          // Where a cell's time goes (lane R5-A #260): queued in the worker, data in (fetch + decode), build, tiles; step 1
          // adds the worker, its queue, what ran ahead of the cell on it, and the data-in's network/CPU split (workerTrace.ts).
          const timing = { phases: phaseSplit(phaseEvents.splice(0), built.stats?.phases), waitMs: asked == null ? null : Math.round(t0 - asked), inputMs: Math.round(t1 - t0), buildMs: Math.round(t2 - t1), tileMs: Math.round(t3 - t2),
            worker: index, queuedBehind: queued, askedAt: asked == null ? null : Math.round(asked + clockOffset), startAt: Math.round(t0 + clockOffset),
            ahead: asked == null ? null : trace.ahead(asked + clockOffset, t0 + clockOffset), fetch: trace.fetchSplit(t0 + clockOffset, t1 + clockOffset) };
          ctx.postMessage({ type: 'cell', gen: job.gen, cell, railFetch: s.railOutcomes.get(job.key) ?? 'unasked', timing, ...(v2 ? { groundV2: v2 } : {}), ...(pose ? { pose } : {}) }, [...(compact ? cellGpuTransferables(cell) : cellTransferables(cell)), ...tileTransferables(cell.tiles), ...(pose ? poseTransferables(pose) : [])]);
        } catch (error) {
          ctx.postMessage({ type: 'error', key: job.key, gen: job.gen, message: String((error as Error)?.stack ?? error) });
        }
      } else if (job.kind === 'roads') {
        await buildStandIn(s, job);
      } else {
        try {
          const f0 = performance.now();
          const input = await s.farInput(job.key);
          const f1 = performance.now();
          phaseEvents.length = 0;
          const built = input ? buildFarBlock(input, colours) : null, far = built && compact ? compactFar(built) : built;
          trace.job({ kind: 'far', key: job.key, start: f0 + clockOffset, inputEnd: f1 + clockOffset, end: performance.now() + clockOffset });
          ctx.postMessage({ type: 'far', gen: job.gen, key: job.key, far }, far ? (compact ? farGpuTransferables(far) : farTransferables(far)) : []);
        } catch (error) {
          ctx.postMessage({ type: 'error', far: job.key, gen: job.gen, message: String((error as Error)?.stack ?? error) });
        }
      }
    }
  } finally {
    running = false;
  }
}

ctx.onmessage = event => {
  const msg = event.data;
  if (msg.type === 'share-host') {
    const host = new ShareHost(rawFetch(msg.root), maybeGunzip, Math.max(0, msg.capMB ?? 64) * 1024 * 1024);
    for (const port of msg.ports) port.onmessage = (e: MessageEvent<ShareRequest>) => { if (e.data?.type === 'get') host.answer(e.data, (reply, transfer) => port.postMessage(reply, transfer)); };
    (self as unknown as { __groundShareHost?: ShareHost }).__groundShareHost = host;
    return;
  }
  if (msg.type === 'rail-manifest') { handManifest?.(Array.isArray(msg.keys) ? msg.keys : null); handManifest = null; return; }
  if (msg.type === 'init') {
    index = msg.index ?? 0;
    if (typeof msg.pageOrigin === 'number') clockOffset = performance.timeOrigin - msg.pageOrigin;
    initAt = performance.now();
    trace = new WorkerTrace(initAt + clockOffset);
    const fetchBytes = msg.sharePort ? sharedFetchBytes(msg.sharePort as unknown as SharePort) : tracedFetchBytes(msg.root);
    paving = msg.pavingLooks ? new PavingLooks(fetchBytes) : null;
    bays = msg.bayLines ? new BayLines(fetchBytes) : null;
    finished = finishedFrom(msg.groundV2 !== true ? msg.finishedGround : undefined, groundSign(msg), fetchBytes, rawFetch(msg.root));
    if (finished && msg.keepUnpacked) finished.keepUnpacked = true;
    v2Keys = null; v2Fetch = msg.groundV2 === true ? fetchBytes : null;
    v2BakeSurface = msg.groundV2Zone === 'g2c' && !msg.dryWayDecks && msg.crossings !== false && msg.deterministic !== false && msg.railDecks !== false && msg.bridgeGaps !== false && msg.railSpans !== false && !Object.keys(groundFixOptions(msg.groundFixes)).length && !Object.keys(groundTrialOptions(msg.groundTrials)).length;
    store = new GroundStore(fetchBytes, { parks: msg.parks !== false, roads: msg.roads === true, rails: msg.rails !== false, ...(msg.railRetry === false ? { railRetry: false } : {}), ...(msg.parallelInit === false ? { parallelInit: false } : {}), ...(Array.isArray(msg.railManifest) ? { railManifest: msg.railManifest } : msg.railManifestFollows === true ? { railManifest: new Promise<string[] | null>(resolve => { handManifest = resolve; }) } : {}), ...(msg.farRails === false ? { farRails: false } : {}), ...(msg.farRailDrape === false ? { farRailDrape: false } : {}), ...(msg.bridgeGaps === false ? { bridgeGaps: false } : {}), ...(msg.dryWayDecks === true ? { dryWayDecks: true } : msg.dryWayDecks === 'registered' ? { dryWayDecks: 'registered' as const } : {}), ...(msg.bridgeCarry === false ? { bridgeCarry: false } : {}), ...(msg.redDedupe === false ? { redDedupe: false } : {}), ...(msg.portalClip === false ? { portalClip: false } : {}), ...(msg.portalEnds === false ? { portalEnds: false } : {}), ...(msg.rampGaps === false ? { rampGaps: false } : {}), ...(msg.crossings === false ? { crossings: false } : {}), ...(msg.coveredPassages === true ? { coveredPassages: true } : {}), ...(msg.levels === true ? { levels: true, ...(msg.levelsSmooth === false ? { levelsSmooth: false } : {}), ...(msg.levelsHold === true ? { levelsHold: true } : {}) } : {}), ...(msg.roadSlivers === false ? { roadSlivers: false } : {}), ...(msg.planShare === false ? { planShare: false } : {}), ...(msg.deterministic === false ? { deterministic: false } : {}), ...(msg.openGround === false ? { openGround: false } : {}), ...(msg.groundExtras === false ? { groundExtras: false } : {}), ...(msg.motorSigns === false ? { motorSigns: false } : {}), ...(msg.laneAlign === false ? { laneAlign: false } : {}), ...(msg.berthReach === false ? { berthReach: false } : {}), ...(msg.railSpans === false ? { railSpans: false } : {}), ...(msg.railDecks === false ? { railDecks: false } : {}), ...groundFixOptions(msg.groundFixes), ...groundTrialOptions(msg.groundTrials) });
    store.phaseHook = (phase, key, ms) => { phaseEvents.push([phase, key, ms]); };
    compact = msg.compact === true;
    detail = msg.detail === 'touch' ? 'touch' : 'full';
    tiles = Math.max(0, Math.floor(msg.tiles ?? 0)); nearTiles = Math.max(0, Math.floor(msg.nearTiles ?? 0)); tileMin = Math.max(0, msg.tileMin ?? 0);
    const look = isRoadLookId(msg.roadLook) ? msg.roadLook : null;
    setKerbShadowRoadLook(look);
    colours = farColours(groundPalette(msg.groundLook || 'default'), look, msg.light);
    // The v2 manifest: a cell not listed (or no manifest) keeps the worker build.
    const v2Ready = v2Fetch ? v2Fetch('ground-v2/index.json').then(b => { const m = JSON.parse(new TextDecoder().decode(b)) as { cells?: Record<string, Record<string, unknown> | null> }; v2Keys = new Set(Object.entries(m.cells ?? {}).flatMap(([k, c]) => Object.keys(c ?? {}).map(l => `${k}.${l}`))); }).catch(() => { v2Keys = null; }) : Promise.resolve();
    ready = Promise.all([store.init(), v2Ready, finished?.init()]).then(() => { trace.readyAt = pageNow(); }).then(() => ctx.postMessage({ type: 'ready', index, cells: [...store!.osmCells], ...(finished ? { finishedGround: finished.off ?? 'on' } : {}), railCells: store!.railCells.size, initMs: Math.round(performance.now() - initAt) }))
      .catch(error => ctx.postMessage({ type: 'error', message: `init: ${String(error?.message ?? error)}` }));
    return;
  }
  if (!store || !ready) return;
  const s = store;
  if (msg.type === 'build') { finished?.ask(finishedName(msg.key, msg.lod, msg.detail ?? detail)); askedAt.set(msg.key, performance.now()); if (msg.patch) patchFirst.set(msg.key, msg.patch); else patchFirst.delete(msg.key); queue.build(msg.key, msg.lod, msg.gen, msg.detail ?? detail, msg.pieces); void pump(s); return; }
  if (msg.type === 'far') { queue.requestFar(msg.key, msg.gen); void pump(s); return; }
  if (msg.type === 'roads') { queue.requestRoads(msg.key, msg.gen); void pumpRoads(s); return; }
  if (msg.type === 'plan') {
    void ready.then(() => s.cellPlan(msg.key)).then(plan => ctx.postMessage({ type: 'plan', key: msg.key, plan }), error => ctx.postMessage({ type: 'error', key: msg.key, message: String(error?.message ?? error) }));
    return;
  }
  if (msg.type === 'order') { queue.order(msg.keys); return; }
  if (msg.type === 'evict') {
    // Between builds, never under one (a build reads the relief it is evicting).
    evictions.push(() => { s.evictRelief(msg.x, msg.y, msg.keepM); s.forgetCells(new Set(msg.keep)); paving?.forget(new Set(msg.keep)); bays?.forget(new Set(msg.keep)); finished?.forget(new Set(msg.keep)); });
    void pump(s);
  }
};
