/**
 * The baked coarse tier (lane R4-A, #243; `?bakedCoarse=0` off: the runtime coarse shells, as before). The city away
 * from the rider's detailed block used to be built at runtime: one `coarse:` chunk per z14 tile, built in the worker
 * from the tile's buildings (threeBuildingFeatures.buildFeatureChunk 'coarse' with shell roofs), uploaded, dissolved in
 * and dropped, again every time the world ring topped a tile up with a further cell. From the air that was the pop-in
 * and the upload churn (17.8 GB over a 3-minute pan). The world compiler bakes the same chunk per 1 km cell
 * (`world:compile --shell`, SHEL, scripts/world/shellBake.ts); this layer draws it, one mesh (one draw) per cell:
 *
 * - The world worker fetches, inflates and decodes a cell (world/worldCells.ts `world-shell`), regroups its vertices
 *   per building and names each range by building id, and transfers the buffers; the main thread wraps them.
 * - The cells it holds are the cells of the facade layer's resident buildings (the world ring's cells), nearest first,
 *   within a triangle and cell budget per profile, with hysteresis (BAKED_KEEP_M). A building whose cell this layer
 *   covers (wanted, in flight or drawn, and not failed) is left out of the runtime `coarse:` groups, so a tile whose
 *   cells are all baked builds no coarse chunk at all; a cell that fails (or a stale layer table) falls back to it.
 * - Each mesh carries the chunk material and the per-vertex `hidden` and `swapSlot` bytes, registered with the facade
 *   layer (ThreeBuildings.bakedCoarseHost), which fills a building's range as it does in a coarse chunk: hidden ids,
 *   detail installed over it, ghosted, highlighted, dimmed, the swap's complementary dissolve.
 * - Arrivals dissolve in over BAKED_FADE_MS on a clone of the material (one program). The far tier hides its part of a
 *   cell once the cell draws here (FarShellHost.coarseDrawn(tile, cell)).
 * - Ground: each building is lifted onto the own ground's footprint base (the coarse chunks' rule), in time-sliced
 *   passes (`refreshShellBases`); a cell is kept on the CPU for that only while it is within BAKED_LIFT_RADIUS_M at
 *   street level, BAKED_AIR_LIFT_RADIUS_M from the air (only where the detail tier swaps in: a shell left at z 0 under
 *   a lifted detail chunk stripes through the complementary dissolve, swap-zfight at s1-hoftuin). A cell installed
 *   without its CPU copy is fetched again when it comes within that radius.
 */
import { alignedAttribute } from '../rendererShared/alignedAttribute.js';
import { drapeRange } from '../ownGround/placement.js';
import type { HeightFn } from '../ownGround/surface.js';
import { LeavingFades, popFadeFlag } from './popFade.js';
import { computeBoundingSphereFast, fastBoundsFlag } from '../geometryBounds.js';
import { uploadCoordinator } from './uploadCoordinator.js';
import { CELL_GRID, cellBounds, cellOf, parseCellKey } from '../world/cellGrid.js';
import { shellOrigin } from '../world/shellMesh.js';
import type { BakedRange } from '../world/bakedCellArrays.js';
import type { FacadeRecordSet } from '../world/facadeStreams.js';
import { orderByDistance } from '../rendererShared/baseRefreshBudget.js';
import { FrameAdmit } from './arrivalPace.js';
import { hitchBegin, hitchEnd } from './hitchRecorder.js';
import { HiddenRunSkip, cellSkipEnabled } from './cellSkip.js';
import { basesIdleSkipFlag, buildingBoxes, stepScan, type LiftScan } from './liftRestart.js';
import { loadSliceOn } from './loadSlice.js';

/** `?loadSlice` bases: the lift and its restart scan read the clock every LIFT_CHECK_MASK + 1 buildings. */
export const LIFT_CHECK_MASK = 3;

/** A cell's SW corner in chunk metres (the baked meshes' position). */
export function bakedCellOrigin(key: string): [number, number] { const [i, j] = parseCellKey(key); return shellOrigin(i, j); }

/**
 * Touch devices keep their runtime `shell` chunks by default (lane R4-A measured both, iPhone pan headed 2026-11-07:
 * baked GL max 419 MB against 356 and 23 frames over 100 ms against 13, a whole cell uploading on one frame; facade
 * draws 22 against 48 median). `?bakedCoarse=1` turns it on there.
 */
export const BAKED_COARSE_TOUCH_DEFAULT = false;

/**
 * Desktop default ON (lane R4-A #243, 2026-11-07). It was turned off for a few hours the same evening when a held-camera
 * spec (crisp-textures with `sync` stubbed) showed no houses at the user's Da Costakade chase poses: the baked dissolves
 * only advanced from `OwnWorldView.sync`, so the held spec left every covered cell at fade 0 while their buildings were
 * already out of the runtime coarse chunks. Real play never lost them (parked rider, 13 of 13 cells drawn). The dissolve
 * now steps in the facade layer's `prepareFrame` (`BakedCoarseHostView.setFrame`) and `tests/e2e/baked-fabric.spec.ts`
 * pins the pose with the tier on and off.
 */
export const BAKED_COARSE_DESKTOP_DEFAULT = true;

/**
 * `?bakedCoarse=0` (or `window.__canalRecallBakedCoarse = false`): the runtime coarse shells, as before. `?bakedCoarse=1`
 * forces it on (touch included), `?bakedCoarse=desktop` turns it on for desktop only; the defaults are the two constants below the touch note.
 */
export function bakedCoarseEnabled(touch: boolean, search: string = typeof location !== 'undefined' ? location.search : '', w: any = typeof window !== 'undefined' ? window : {}): boolean {
  let v: string | null = null;
  try { v = new URLSearchParams(search).get('bakedCoarse'); } catch { /* no location */ }
  if (v === null && w.__canalRecallBakedCoarse !== undefined) v = String(w.__canalRecallBakedCoarse);
  if (v === '0' || v === 'off' || v === 'false') return false;
  if (v === '1' || v === 'on' || v === 'true') return true;
  if (v === 'desktop') return !touch;
  // Bent old houses (crooked/crooked.ts) are not in the baked cells.
  if (/[?&]crooked=(?!0(&|$))/.test(search)) return false;
  // Roof edges (`?roofEdge=0` restores the old lip; default bakes dark copings into world-v1, roofs/roofEdge.ts): force runtime coarse when disabled.
  try { if (new URLSearchParams(search).get('roofEdge') === '0') return false; } catch { /* no location */ }
  return touch ? BAKED_COARSE_TOUCH_DEFAULT : BAKED_COARSE_DESKTOP_DEFAULT;
}

/**
 * The smaller GPU layout of a baked cell (lane R4-I #253; `?bakedBytes=0` or `window.__canalRecallBakedBytes = false`
 * restores the R4-A layout exactly): accents as RGB (3 bytes a vertex, not 4; bakedCellArrays `compact`).
 */
export function bakedBytesEnabled(search: string = typeof location !== 'undefined' ? location.search : '', w: any = typeof window !== 'undefined' ? window : {}): boolean {
  let v: string | null = null;
  try { v = new URLSearchParams(search).get('bakedBytes'); } catch { /* no location */ }
  if (v === null && w.__canalRecallBakedBytes !== undefined) v = String(w.__canalRecallBakedBytes);
  return !(v === '0' || v === 'off' || v === 'false');
}

/**
 * Release from the air (lane R4-I #253): from the air (not street level), a covered cell whose nearest edge is at least
 * this far from the camera eye drops its baked mesh while the far tier holds the cell's SHL1 prisms (they un-hide when
 * the cell is no longer drawn here, FarShellHost.coarseDrawn); the cell stays covered, so no runtime coarse chunk is
 * built for it. It comes back under `BAKED_RELEASE_M - BAKED_RELEASE_BACK_M` (hysteresis).
 */
export const BAKED_RELEASE_M = 3000;
export const BAKED_RELEASE_BACK_M = 600;
/** The default: null, release off (see bakedReleaseM). */
export const BAKED_RELEASE_DEFAULT: number | null = null;
/** `?bakedRelease=0` off, `=1` on at BAKED_RELEASE_M, `=<metres>` (≥ 500) on at that distance; absent: the default. */
export function bakedReleaseM(search: string = typeof location !== 'undefined' ? location.search : '', w: any = typeof window !== 'undefined' ? window : {}): number | null {
  let v: string | null = null;
  try { v = new URLSearchParams(search).get('bakedRelease'); } catch { /* no location */ }
  if (v === null && w.__canalRecallBakedRelease !== undefined) v = String(w.__canalRecallBakedRelease);
  if (v === null) return BAKED_RELEASE_DEFAULT;
  if (v === '0' || v === 'off' || v === 'false') return null;
  if (v === '1' || v === 'on' || v === 'true') return BAKED_RELEASE_M;
  const m = Number(v);
  return Number.isFinite(m) && m >= 500 ? m : BAKED_RELEASE_DEFAULT;
}

/**
 * Which covered cells are released (pure): from the air only, those at least `releaseM` from the eye (nearest edge),
 * or still `releaseM - backM` for a cell already released, and only where `farReady` (the far tier draws them instead).
 * The way back is at most a quarter of the release distance: at the street release's 600 m the full 600 m left it no
 * distance to come back at, so it waited until the detail tier drew in it, about 300 m from the rider (2026-12-26).
 */
export function releasedCells(covered: Iterable<string>, eye: [number, number] | null, aerial: boolean, releaseM: number | null, previous: ReadonlySet<string>, farReady: (key: string) => boolean, backM = BAKED_RELEASE_BACK_M): Set<string> {
  const out = new Set<string>();
  if (!eye || !aerial || releaseM == null) return out;
  const back = Math.min(backM, releaseM / 4);
  for (const key of covered) {
    const d = cellDistanceM(key, eye[0], eye[1]);
    if ((d >= releaseM || (previous.has(key) && d >= releaseM - back)) && farReady(key)) out.add(key);
  }
  return out;
}

/** The resident budget: cells and triangles (a touch device holds fewer). */
export function bakedCoarseBudget(touch: boolean): { cells: number; triangles: number } {
  return touch ? { cells: 24, triangles: 2_000_000 } : { cells: 96, triangles: 3_500_000 };
}
export const BAKED_INFLIGHT = 4;
/** The arrival dissolve (the coarse chunks' CHUNK_FADE_MS). */
export const BAKED_FADE_MS = 700;
/** Hysteresis: a resident cell the plan no longer wants stays while its nearest edge is within the wanted radius plus this. */
export const BAKED_KEEP_M = 600;
/** Street level: cells whose nearest edge is within this of the rider keep their positions on the CPU to be lifted. */
export const BAKED_LIFT_RADIUS_M = 1500;
/** From the air: the lift radius (nearest cell edge), the detail tier's neighbourhood only. */
export const BAKED_AIR_LIFT_RADIUS_M = 300;
/** Triangles per gzip byte of SHEL, the plan's estimate before a cell is seen (604 staged cells: 10.2 M over 49.6 MB). */
export const TRIS_PER_GZ_BYTE = 0.2;

/** Distance from (lng, lat) to a cell's nearest edge, metres (the cell grid's metres per degree). */
export function cellDistanceM(key: string, lng: number, lat: number): number {
  const [i, j] = parseCellKey(key), [w, s, e, n] = cellBounds(i, j), [mx, my] = CELL_GRID.metresPerDegree;
  return Math.hypot(Math.max(w - lng, 0, lng - e) * mx, Math.max(s - lat, 0, lat - n) * my);
}

/**
 * Which cells the tier wants (the wanted cells that have a shell, nearest first, within the budget by their triangle
 * estimate) and keeps (the wanted ones, plus residents within the wanted radius + `keepM`). Pure.
 */
/** Residents kept past the wanted set may take the budget this far over (cells and triangles). */
export const BAKED_KEEP_OVER = 1.1;

export function planBakedCells(lng: number, lat: number, wanted: Iterable<string>, available: ReadonlyMap<string, number>, budget: { cells: number; triangles: number }, triangles: (key: string) => number, residents: Iterable<string> = [], keepM = BAKED_KEEP_M): { want: string[]; keep: Set<string> } {
  const near: { key: string; d: number }[] = [];
  for (const key of new Set(wanted)) if (available.has(key)) near.push({ key, d: cellDistanceM(key, lng, lat) });
  near.sort((a, b) => a.d - b.d || (a.key < b.key ? -1 : 1));
  const want: string[] = [], keep = new Set<string>();
  let tris = 0, radius = 0;
  for (const { key, d } of near) {
    if (want.length >= budget.cells) break;
    const t = triangles(key);
    if (tris + t > budget.triangles && want.length) break;
    tris += t; want.push(key); keep.add(key); radius = Math.max(radius, d);
  }
  // Hysteresis: residents just outside the wanted radius stay, nearest first, up to a tenth over the budget (a long
  // jump must not keep the old view's cells on top of the new one's).
  const extra: { key: string; d: number }[] = [];
  for (const key of residents) if (!keep.has(key) && available.has(key) && want.length) { const d = cellDistanceM(key, lng, lat); if (d <= radius + keepM) extra.push({ key, d }); }
  extra.sort((a, b) => a.d - b.d || (a.key < b.key ? -1 : 1));
  const maxCells = Math.ceil(budget.cells * BAKED_KEEP_OVER), maxTris = budget.triangles * BAKED_KEEP_OVER;
  for (const { key } of extra) {
    const t = triangles(key);
    if (keep.size >= maxCells || tris + t > maxTris) break;
    tris += t; keep.add(key);
  }
  return { want, keep };
}

/** Per-building ranges as the facade layer's applyHidden reads them (id → contiguous vertex range); '' ranges are never named. */
export function rangeMap(ranges: readonly BakedRange[]): Map<string, { start: number; count: number }> {
  const out = new Map<string, { start: number; count: number }>();
  for (const r of ranges) if (r.id && !out.has(r.id)) out.set(r.id, { start: r.start, count: r.count });
  return out;
}

/**
 * Lift buildings onto their ground base: for each pending id whose `base(id)` is known (a number, or null: no relief,
 * 0), move its range's z by the change since the last lift. Returns the ids lifted; stops at `deadline` (checked every
 * 32 buildings). `pending` is consumed from the front. Pure over the arrays.
 */
export function liftRanges(positions: Float32Array | Int16Array, ranges: ReadonlyMap<string, { start: number; count: number }>, pending: string[], applied: Map<string, number>, base: (id: string) => number | null | undefined, deadline = Infinity, now: () => number = () => performance.now(), unit = 1, foot: HeightFn | null = null,
  /** The clock is read when `k & checkMask` is checkMask (31: every 32 buildings; LIFT_CHECK_MASK with `?loadSlice` bases). */
  checkMask = 31,
  /** The cell's uv pairs: a draped foot's v follows it (placement.ts drapeRange, lane F); null keeps every v. */
  uvs: Float32Array | null = null): { lifted: number; done: number; min: number; max: number } {
  // Waiting ids (base not known yet) are compacted to the front in place: `w` is the write cursor. No array per call
  // (it was `splice(0, k, ...waiting)`, the third-largest source of ride garbage; lane LS 2026-11-13).
  let lifted = 0, k = 0, w = 0, min = 0, max = 0;
  for (; k < pending.length; k++) {
    if ((k & checkMask) === checkMask && now() > deadline) break;
    const id = pending[k], b = base(id);
    if (b === undefined) { pending[w++] = id; continue; }
    // On a grid (`unit` < 1, Int16 positions) the change is between the two bases' grid steps, so lifts never drift.
    const z = b ?? 0, prev = applied.get(id) ?? 0, delta = unit === 1 ? z - prev : Math.round(z / unit) - Math.round(prev / unit), range = ranges.get(id);
    applied.set(id, z);
    if (!range || !delta) continue;
    // Lane F4: the wall feet drape to the relief (`foot`, the own ground's local metres: a lifted cell is in absolute
    // metres from ORIGIN); without it every vertex moves by the change, as before.
    drapeRange(positions, range.start, range.count, prev, z, foot, unit, [0, 0], uvs);
    lifted++; min = Math.min(min, z); max = Math.max(max, z);
  }
  const done = k;
  // The unread tail follows the waiting ids, as before: [waiting..., pending[k..]].
  if (w < k) { for (let j = k; j < pending.length; j++) pending[w++] = pending[j]; pending.length = w; }
  return { lifted, done, min, max };
}

/** A decoded, regrouped cell (world/worldCells.ts ShellCellData). */
type Placed = { placed?: boolean; sphere?: { center: [number, number, number]; radius: number } };
export type BakedCellData = Placed & { key: string; positions: Float32Array | Int16Array; positionUnit?: number; uvs: Float32Array; layers: Uint8Array; tints: Uint8Array; /** 3 or 4 bytes a vertex (`accentSize`; absent: 4). */ accents: Uint8Array; accentSize?: 3 | 4; indices: Uint16Array | Uint32Array; ranges: BakedRange[]; /** bakedCellArrays indexRuns (absent: no hidden skip). */ runs?: Uint32Array; triangles: number; gzBytes: number; /** look/thinFade.ts pairs, 2 per vertex (SHEL level 2). */ thin?: Uint8Array };

/**
 * A record shell cell (F1 #380, `?shaderFacades=1`; world/worldCells.ts RecordShellCellData): the level 3 mesh (wall
 * metres, record index and wall kind per vertex) and the cell's records, drawn by the record material.
 */
export type BakedRecordCellData = Placed & { key: string; positions: Float32Array | Int16Array; positionUnit?: number; walls: Int16Array; wallUnit: number; recs: Uint16Array; wallKinds: Uint8Array; indices: Uint16Array | Uint32Array; ranges: BakedRange[]; runs?: Uint32Array; triangles: number; gzBytes: number; records: FacadeRecordSet };
const isRecordCell = (d: BakedCellData | BakedRecordCellData): d is BakedRecordCellData => 'walls' in d;

/** One drawn cell as the facade layer sees it (ThreeBuildings applyHidden / paintShells read `mesh` and `ranges`). */
export type BakedEntry = { key: string; mesh: any; ranges: Map<string, { start: number; count: number }> };

export interface BakedCoarseHost {
  THREE: any;
  scene(): any | null;
  material(): any | null;
  /** A clone of the material with its own `cityFade` (shares the program), or null. */
  fadeMaterial(value: number, source?: any): any | null;
  /** Register a drawn cell with the facade layer: it fills `hidden` / `swapSlot` now and on every later change. */
  attach(entry: BakedEntry): void;
  detach(entry: BakedEntry): void;
  /** Whether the far tier holds this cell's prisms, drawn (a released cell shows them; lane R4-I). Absent: never released. */
  farReady?(key: string): boolean;
  /** `exact`: Float32 metres at the SHEL's own unit (a cell within the lift radius), else Int16 decimetres. */
  fetchShell(key: string, signal: AbortSignal, exact?: boolean, compact?: boolean): Promise<BakedCellData | BakedRecordCellData>;
  /**
   * F1: the record material of one cell (a clone sharing the record program, its own `recBase` row in the record
   * texture and `wallUnit`), or null (texture full, no record path): the cell is then not drawn from records.
   */
  recordMaterial?(key: string, records: FacadeRecordSet, wallUnit: number): any | null;
  /** F1: give the cell's record rows back. */
  freeRecords?(key: string): void;
  /** Cells with a SHEL (tiles.json `shell`): gzip bytes. */
  available(): ReadonlyMap<string, number>;
  /** The coverage changed outside a plan call (a fetch failed, the tier turned off): regroup the coarse chunks. */
  coverageChanged(): void;
  /** A building's ground base (metres; null: no relief there; undefined: not known yet). */
  groundBase(id: string): number | null | undefined;
  /** Lane F4: the relief the wall feet drape to (own ground local metres), or null (no drape). */
  groundFoot?(): HeightFn | null;
  /**
   * Changes whenever a `groundBase` that was undefined may now be known (the host's feature list). Absent or
   * undefined: never skip a resident (lane LS 2026-11-13).
   */
  baseToken?(): unknown;
  /**
   * `?basesIdleSkip` (engine/liftRestart.ts): what every ground base reads, now (ownGround/baseStamp.ts), and whether a
   * base within a box (own ground metres) may have changed since one. Absent: a restart queues every building again.
   */
  baseStamp?(): unknown;
  baseChanged?(stamp: unknown, x0: number, y0: number, x1: number, y1: number): boolean;
  repaint(): void;
}

/** GPU bytes of one resident cell by attribute (lane R4-I #253, the measure-first table). */
export type BakedAttrBytes = { vertices: number; position: number; uv: number; layer: number; tint: number; accent: number; thin: number; hidden: number; swapSlot: number; index: number; float32: boolean; index32: boolean };

type Resident = BakedEntry & { /** F1: the cell's own record material (drawn once its fade ends); absent: the host's chunk material. */ own?: any; triangles: number; bytes: number; gzBytes: number; attrs: BakedAttrBytes; fade?: { start: number; clone: any; source: any }; drawn: boolean;
  /** Street-level lift: the CPU positions kept while buildings wait for their base. */
  lift?: { positions: Float32Array | Int16Array; unit: number; pending: string[]; applied: Map<string, number>; /** Kept uv pairs (absent: a record cell). */ uvs?: Float32Array;
    /** The `baseToken` at which a full pass found no pending base known: skipped until the token or the ground changes. */
    stalled?: unknown;
    /** `?basesIdleSkip`: the ground stamp every applied base is good at, the buildings' boxes, the restart scan. */
    stamp?: unknown; boxes?: { ids: string[]; boxes: Float64Array; cell: [number, number, number, number] }; scan?: LiftScan }; lifted: boolean; liftable: boolean;
  /** `?cellSkip` (engine/cellSkip.ts): the CPU index permuted so hidden buildings sit past the draw range. */
  skip?: { runs: HiddenRunSkip; starts: Uint32Array; version: number } };

export class BakedCoarse {
  private readonly residents = new Map<string, Resident>();
  /** `?fastBounds` (geometryBounds.ts): the install's bounding sphere from the plain array. */
  private readonly fastBounds = fastBoundsFlag();
  private readonly inflight = new Map<string, AbortController>();
  private readonly failed = new Set<string>();
  private readonly knownTriangles = new Map<string, number>();
  private at: [number, number] | null = null;
  private planAt: [number, number] | null = null;
  private wanted = new Set<string>();
  /** How far past the wanted radius a resident stays. scripts/perf/quick-counts.ts sets -Infinity: what stays depends on what happened to load on the way, and a count must not. */
  keepM = BAKED_KEEP_M;
  /** The cells the plan covers (want ∪ keep), minus failures: buildings there are not built as runtime coarse. */
  private covered = new Set<string>();
  private queue: string[] = [];
  private enabled = true;
  private liftOn = false;
  private fetchedBytes = 0;
  private uploads = 0;
  private readonly budget: { cells: number; triangles: number };
  /**
   * `?arrivalPace=1|baked` (engine/arrivalPace.ts, lane R4-E #248): fetched cells wait in `ready` and `frame` installs
   * at most one a frame, nearest first. Null: a cell installs when its fetch resolves, as before.
   */
  private readonly admit: FrameAdmit | null;
  private ready: { data: BakedCellData | BakedRecordCellData; relift: boolean }[] = [];
  /** The R4-I layout (bakedBytesEnabled); false: the R4-A arrays, byte for byte. */
  private readonly compact: boolean;
  /** Release from the air (bakedReleaseM): metres from the eye, or null (off). */
  private readonly releaseM: number | null;
  private readonly now: () => number;
  private eye: [number, number] | null = null;
  /** Covered cells released to the far tier (no mesh here, not fetched). */
  private released = new Set<string>();
  private lastWant: string[] = [];
  private releases = 0;
  constructor(private readonly host: BakedCoarseHost, options: { touch?: boolean; budget?: { cells: number; triangles: number }; paceInstalls?: boolean; compact?: boolean; releaseM?: number | null; /** `?cellSkip` (default: the flag). */ cellSkip?: boolean; /** `?basesIdleSkip` (default: the flag). */ basesIdleSkip?: boolean; /** The clock the dissolve starts on (tests inject one; the frame's `now` is read on the same one). */ now?: () => number } = {}) {
    this.now = options.now ?? (() => performance.now());
    this.budget = options.budget ?? bakedCoarseBudget(!!options.touch);
    this.compact = options.compact ?? false;
    this.releaseM = options.releaseM ?? null;
    this.admit = options.paceInstalls ? new FrameAdmit() : null;
    this.cellSkip = options.cellSkip ?? cellSkipEnabled();
    this.idleSkip = options.basesIdleSkip ?? basesIdleSkipFlag();
  }

  /** `?basesIdleSkip` (engine/liftRestart.ts): a ground restart queues only the buildings whose ground changed. */
  private readonly idleSkip: boolean;

  /** `?cellSkip` (engine/cellSkip.ts): hidden buildings' triangles are not submitted. */
  private readonly cellSkip: boolean;
  /**
   * Whether the installed cells skip now (in-page A/B and frame diffs: `setCellSkipLive(false)` draws every triangle
   * again on the next draw, from the original index order, without a reload). Only meaningful with `cellSkip`.
   */
  private skipLive = true;
  private skipSyncs = 0;
  private skipMs = 0;
  private skipMaxMs = 0;
  /** Syncs over 1 ms and over 4 ms (the stall check). */
  private skipOver1 = 0;
  private skipOver4 = 0;
  private skipUploaded = 0;

  get isEnabled(): boolean { return this.enabled; }
  setEnabled(on: boolean): void {
    if (on === this.enabled) return;
    this.enabled = on;
    if (!on) { this.clear(); this.covered.clear(); }
    this.host.coverageChanged(); // regroup: off builds the runtime coarse chunks, on plans this tier first
  }

  /** The GL context was lost: every mesh goes (its CPU arrays were released after upload) and the plan fetches again. */
  contextLost(): void {
    const wanted = this.wanted, at = this.at;
    this.clear();
    this.at = at; this.wanted = new Set();
    if (this.enabled && wanted.size) { this.plan(wanted); this.host.coverageChanged(); }
  }

  /** Whether buildings in `cell` are drawn here (or about to be): the facade layer leaves them out of its coarse groups. */
  covers(cell: string): boolean { return this.enabled && this.covered.has(cell); }
  /** Whether the cell's mesh is installed and done dissolving in (the far tier then hides its part). */
  drawn(cell: string): boolean { const r = this.residents.get(cell); return !!r && r.drawn; }
  /**
   * With the release on (lane R4-K #255): the cell is covered but its mesh is not drawn (released to the far tier, or
   * still arriving / dissolving in after a return), so the far prisms stand in for it until `drawn` (farPartHidden).
   * Always false with the release off: the far tier's tile-wide hand-over is unchanged there.
   */
  holdsFar(cell: string): boolean { return this.enabled && (this.releaseM !== null || this.streetReleaseEver) && this.covered.has(cell) && !this.drawn(cell); }

  /** Frame budget notch 4 (frameBudget.ts NotchSettings.farCellM): at street level, cells this far from the eye go to the far prisms. */
  private streetReleaseM: number | null = null;
  /** The street release was ever on: from then on far prisms stand in for a covered cell until it draws (holdsFar), as with the aerial release. */
  private streetReleaseEver = false;
  setStreetRelease(m: number | null): void {
    const next = m != null && m > 0 ? m : null;
    if (next === this.streetReleaseM) return;
    this.streetReleaseM = next;
    if (next != null) this.streetReleaseEver = true;
    if (this.enabled) this.applyRelease();
  }

  /**
   * The facade layer's resident cells (the cells of its buildings): re-plan when they change. Called from inside its
   * grouping, so it does not call coverageChanged (the caller regroups with the new coverage).
   */
  plan(cells: ReadonlySet<string>): void {
    if (!this.enabled) return;
    const same = cells.size === this.wanted.size && [...cells].every(c => this.wanted.has(c));
    if (same && this.planAt && this.at && this.planAt[0] === this.at[0] && this.planAt[1] === this.at[1]) return;
    this.wanted = new Set(cells);
    this.replan();
  }

  /**
   * What `plan(cells)` would cover, without planning (`?loadSlice=regroup`: the facade layer groups tiles ahead against
   * it, so the regroup call after the plan finds them valid). The same computation as replan; nothing changes here.
   */
  previewCovers(cells: ReadonlySet<string>): (cell: string) => boolean {
    if (!this.enabled) return () => false;
    const same = cells.size === this.wanted.size && [...cells].every(c => this.wanted.has(c));
    if (same && this.planAt && this.at && this.planAt[0] === this.at[0] && this.planAt[1] === this.at[1]) return cell => this.covers(cell);
    const anchor = this.at ?? this.centreOf(cells);
    if (!anchor) return cell => this.covers(cell);
    const available = this.host.available();
    const { keep } = planBakedCells(anchor[0], anchor[1], cells, available, this.budget, key => this.knownTriangles.get(key) ?? (available.get(key) ?? 0) * TRIS_PER_GZ_BYTE, [...this.residents.keys(), ...this.released], this.keepM);
    return cell => keep.has(cell) && !this.failed.has(cell);
  }

  /** The rider (or camera subject) and whether the view is at street level (lift) rather than in the air. */
  update(lng: number, lat: number, street: boolean): void {
    this.liftOn = street;
    if (!this.enabled) return;
    const moved = !this.at || Math.hypot((lng - this.at[0]) * CELL_GRID.metresPerDegree[0], (lat - this.at[1]) * CELL_GRID.metresPerDegree[1]) >= 80;
    if (!this.at) this.at = [lng, lat];
    if (!moved) return;
    this.at = [lng, lat];
    if (this.wanted.size && this.replan()) this.host.coverageChanged();
    this.reliftNear();
  }

  /**
   * The camera eye (lane R4-I): from the air, covered cells at least the release distance from it give their mesh up
   * to the far tier's prisms, and come back nearer. Called per frame; acts only on a change of the released set.
   */
  setEye(lng: number, lat: number): void {
    this.eye = [lng, lat];
    if (this.enabled) this.applyRelease();
  }

  private applyRelease(): void {
    const farReady = (key: string) => !!this.host.farReady?.(key);
    const next = this.liftOn && this.streetReleaseM != null
      ? releasedCells(this.covered, this.eye, true, this.streetReleaseM, this.released, farReady)
      : releasedCells(this.covered, this.eye, !this.liftOn, this.releaseM, this.released, farReady);
    if (next.size === this.released.size && [...next].every(k => this.released.has(k))) return;
    const back = [...this.released].filter(k => !next.has(k));
    for (const key of next) if (!this.released.has(key)) {
      this.releases++;
      if (this.residents.has(key)) this.drop(key);
      const c = this.inflight.get(key); if (c) { c.abort(); this.inflight.delete(key); }
    }
    this.released = next;
    if (this.ready.length) this.ready = this.ready.filter(r => !next.has(r.data.key));
    // A cell back from the far tier is fetched again, also one the plan only keeps (hysteresis: released cells count as
    // held in replan, lane R4-K), which `lastWant` does not list.
    if (back.length) { const want = new Set(this.lastWant); this.pump([...this.lastWant, ...back.filter(k => this.covered.has(k) && !want.has(k))]); }
    this.host.repaint();
  }

  private liftRadius(): number { return this.liftOn ? BAKED_LIFT_RADIUS_M : BAKED_AIR_LIFT_RADIUS_M; }

  /** Re-plan from `wanted` and the anchor; true when the covered set changed. */
  private replan(): boolean {
    const anchor = this.at ?? this.centreOf(this.wanted);
    if (!anchor) return false;
    this.planAt = this.at ? [this.at[0], this.at[1]] : null;
    const available = this.host.available();
    const { want, keep } = planBakedCells(anchor[0], anchor[1], this.wanted, available, this.budget, key => this.knownTriangles.get(key) ?? (available.get(key) ?? 0) * TRIS_PER_GZ_BYTE, [...this.residents.keys(), ...this.released], this.keepM);
    for (const key of [...this.residents.keys()]) if (!keep.has(key)) this.drop(key);
    for (const [key, c] of [...this.inflight]) if (!keep.has(key)) { c.abort(); this.inflight.delete(key); }
    const covered = new Set([...keep].filter(k => !this.failed.has(k)));
    const changed = covered.size !== this.covered.size || [...covered].some(k => !this.covered.has(k));
    this.covered = covered;
    for (const key of [...this.released]) if (!covered.has(key)) this.released.delete(key);
    this.pump(want);
    this.applyRelease();
    return changed;
  }

  private centreOf(cells: ReadonlySet<string>): [number, number] | null {
    if (!cells.size) return null;
    let x = 0, y = 0;
    for (const key of cells) { const [w, s, e, n] = cellBounds(...parseCellKey(key)); x += (w + e) / 2; y += (s + n) / 2; }
    return [x / cells.size, y / cells.size];
  }

  /**
   * View priority (engine/viewPriority.ts): the fetch order of the queued cells, lower first (on screen by share, then
   * by distance from the view), while the camera looks away from the rider; null: the plan's order (nearest the rider).
   */
  setRank(rank: ((key: string) => number) | null): void {
    if (rank === this.rank) return;
    this.rank = rank;
    if (rank && this.queue.length > 1) this.sortQueue();
  }
  private rank: ((key: string) => number) | null = null;
  private sortQueue(): void {
    const rank = this.rank;
    if (!rank) return;
    const r = new Map(this.queue.map(k => [k, rank(k)]));
    this.queue.sort((a, b) => r.get(a)! - r.get(b)!);
  }

  private pump(want?: string[]): void {
    const waiting = (k: string) => this.ready.length > 0 && this.ready.some(r => r.data.key === k);
    if (want) { this.lastWant = want; this.queue = want.filter(k => !this.residents.has(k) && !this.failed.has(k) && !this.released.has(k) && !waiting(k)); this.sortQueue(); }
    while (this.inflight.size < BAKED_INFLIGHT && this.queue.length) {
      const key = this.queue.shift()!;
      if (this.residents.has(key) || this.inflight.has(key) || this.released.has(key) || waiting(key)) continue;
      this.request(key, false);
    }
  }

  private request(key: string, relift: boolean): void {
    const controller = new AbortController();
    this.inflight.set(key, controller);
    // Within the lift radius the cell is fetched exact: the detail tier swaps over it (bakedCellArrays BAKED_GRID_M).
    const exact = !!this.at && cellDistanceM(key, this.at[0], this.at[1]) <= this.liftRadius();
    this.host.fetchShell(key, controller.signal, exact, this.compact).then(data => {
      if (this.inflight.get(key) !== controller) return;
      this.inflight.delete(key);
      if (this.enabled && this.covered.has(key) && !this.released.has(key)) {
        const estBytes = data.positions.byteLength + data.indices.byteLength + (isRecordCell(data) ? data.walls.byteLength + data.recs.byteLength + data.wallKinds.byteLength : data.uvs.byteLength + data.layers.byteLength + data.tints.byteLength + data.accents.byteLength);
        if (this.admit || !uploadCoordinator().tryConsume(estBytes)) { this.ready.push({ data, relift }); this.host.repaint(); } else this.install(data, relift);
      }
      this.pump();
    }, error => {
      if (this.inflight.get(key) !== controller) return;
      this.inflight.delete(key);
      // An abort (ours, or a worker that died) is retried on the next plan; anything else falls back to the runtime coarse.
      if (!controller.signal.aborted && (error as { name?: string })?.name !== 'AbortError') {
        this.failed.add(key); console.warn(`baked coarse ${key}:`, error);
        if (this.covered.delete(key)) this.host.coverageChanged();
      }
      this.pump();
    });
  }

  /** One whole-cell install, as a flight-recorder mark (hitchRecorder.ts) with the bytes it uploads. */
  private install(data: BakedCellData | BakedRecordCellData, relift: boolean): void {
    hitchBegin();
    const u0 = this.uploads;
    try { this.installNow(data, relift); } finally { hitchEnd('baked-install', this.uploads - u0, data.key); }
  }

  private installNow(data: BakedCellData | BakedRecordCellData, relift: boolean): void {
    const scene = this.host.scene(), shared = this.host.material(), THREE = this.host.THREE;
    this.knownTriangles.set(data.key, data.triangles);
    if (!scene || !shared || !data.indices.length) return;
    const record = isRecordCell(data) ? data : null;
    const own = record ? this.host.recordMaterial?.(data.key, record.records, record.wallUnit) ?? null : null;
    if (record && !own) { this.failed.add(data.key); if (this.covered.delete(data.key)) this.host.coverageChanged(); return; }
    const material = own ?? shared;
    const n = data.positions.length / 3, [ox, oy] = bakedCellOrigin(data.key);
    const keepPositions = this.at ? cellDistanceM(data.key, this.at[0], this.at[1]) <= this.liftRadius() : false;
    // A cell to be lifted is in Float32 metres (fetched exact: the SHEL's own unit). One that came within the radius
    // after its request went out arrives on the decimetre grid and is widened here (a base rounded to that grid left
    // the shell's window rows a few centimetres off the lifted detail chunk's, which flickers through the swap's
    // complementary dissolve).
    let positions = data.positions, unit = data.positionUnit ?? 1;
    if (keepPositions && unit !== 1) { const f = new Float32Array(positions.length); for (let k = 0; k < f.length; k++) f[k] = positions[k] * unit; positions = f; unit = 1; }
    // A kept cell is drawn in absolute metres from ORIGIN at the mesh origin, as the runtime chunks are: the same
    // Float32 values through the same matrices rasterise the same silhouette, where a cell-local mesh offset by the
    // cell origin rounded its edges differently (s3-slab-user's slab edge through the swap dissolve).
    // The worker has usually placed them already (worldCells.ts placeShell); such a cell stays there also when it is not kept.
    const absolute = keepPositions || !!data.placed;
    if (absolute && !data.placed) { if (positions === data.positions) positions = Float32Array.from(positions); for (let k = 0; k < positions.length; k += 3) { positions[k] += ox; positions[k + 1] += oy; } }
    const g = new THREE.BufferGeometry();
    const release = (a: any) => { a.onUpload(function (this: any) { this.array = null; }); return a; };
    const position = new THREE.BufferAttribute(positions, 3);
    g.setAttribute('position', keepPositions ? position : release(position));
    if (record) {
      // F1: wall metres (x wallUnit in the shader), the record index and the wall kind; no uv/layer/tint/accent/thin.
      g.setAttribute('wall', alignedAttribute(THREE, record.walls, 3, false, true));
      g.setAttribute('rec', alignedAttribute(THREE, record.recs, 1, false, true));
      g.setAttribute('wallKind', alignedAttribute(THREE, record.wallKinds, 1, false, true));
    } else {
      const d = data as BakedCellData;
      // A kept cell keeps its uv with its positions (lane F): the draped feet's v follows them (8 bytes a vertex).
      const uv = new THREE.BufferAttribute(d.uvs, 2);
      g.setAttribute('uv', keepPositions ? uv : release(uv));
      g.setAttribute('layer', alignedAttribute(THREE, d.layers, 1, false, true));
      g.setAttribute('tint', release(new THREE.BufferAttribute(d.tints, 4, true)));
      // RGB under the R4-I layout: the vec4 attribute's w defaults to 1.0, which is every SHEL accent's alpha (255).
      g.setAttribute('accent', alignedAttribute(THREE, d.accents, d.accentSize ?? 4, true, true));
      // The runtime coarse chunk's `thin` (look/thinFade.ts): without it the eaves and cornice strips the chunk fades out
      // under a pixel stayed solid on the baked shell, which differed from the detail chunk there (swap-zfight).
      if (d.thin && d.thin.length === n * 2) g.setAttribute('thin', alignedAttribute(THREE, d.thin, 2, false, true));
    }
    g.setAttribute('hidden', new THREE.BufferAttribute(new Uint8Array(n), 1, false));
    // `swapSlot` is added when a swap first marks a building here (threeBuildingsBrowser.ts `paintSwap`); absent reads as 0.
    // `?cellSkip`: the index stays on the CPU, permuted as buildings hide and show (HiddenRunSkip).
    const runs = this.cellSkip && data.runs?.length ? new HiddenRunSkip(data.indices, data.runs, data.ranges.length) : null;
    const index = new THREE.BufferAttribute(data.indices, 1);
    g.setIndex(runs ? index : release(index));
    if (data.sphere && positions === data.positions && this.fastBounds && typeof THREE.Sphere === 'function') g.boundingSphere = new THREE.Sphere(new THREE.Vector3(...data.sphere.center), data.sphere.radius);
    else computeBoundingSphereFast(THREE, g, this.fastBounds);
    if (keepPositions && g.boundingSphere) g.boundingSphere.radius += 5 / unit; // lifts are a few metres either way
    const old = this.residents.get(data.key);
    const clone = relift && old ? null : this.host.fadeMaterial(0, own ?? undefined);
    if (clone) this.fadeIns++;
    const mesh = new THREE.Mesh(g, clone ?? material);
    mesh.name = `baked-coarse/${data.key}`;
    if (!absolute) mesh.position.set(ox, oy, 0);
    if (unit !== 1) mesh.scale.setScalar(unit);
    mesh.castShadow = false;
    mesh.frustumCulled = true;
    mesh.userData.coarse = true;
    mesh.userData.bakedCoarse = data.key;
    const ranges = rangeMap(data.ranges);
    // A record cell counts its wall/rec/wallKind bytes under uv/layer/tint (the R4-I table's columns).
    const attrs: BakedAttrBytes = record
      ? { vertices: n, position: positions.byteLength, uv: record.walls.byteLength, layer: record.recs.byteLength, tint: record.wallKinds.byteLength, accent: 0, thin: 0,
        hidden: n, swapSlot: 0, index: data.indices.byteLength, float32: positions instanceof Float32Array, index32: data.indices instanceof Uint32Array }
      : { vertices: n, position: positions.byteLength, uv: (data as BakedCellData).uvs.byteLength, layer: (data as BakedCellData).layers.byteLength, tint: (data as BakedCellData).tints.byteLength, accent: (data as BakedCellData).accents.byteLength,
      thin: g.getAttribute('thin') ? (data as BakedCellData).thin!.byteLength : 0, hidden: n, swapSlot: 0, index: data.indices.byteLength, float32: positions instanceof Float32Array, index32: data.indices instanceof Uint32Array };
    const r: Resident = { key: data.key, mesh, ranges, ...(own ? { own } : {}), triangles: data.triangles, gzBytes: data.gzBytes, drawn: !clone, attrs,
      bytes: attrs.position + attrs.uv + attrs.layer + attrs.tint + attrs.accent + attrs.thin + attrs.hidden + attrs.swapSlot + attrs.index,
      // A cell widened from the decimetre grid is drawn and lifted now, and fetched again exact (reliftNear).
      lifted: keepPositions, liftable: keepPositions && (data.positionUnit ?? 1) === 1,
      ...(clone ? { fade: { start: this.now(), clone, source: material } } : {}),
      ...(keepPositions ? { lift: { positions, unit, pending: [...ranges.keys()], applied: new Map<string, number>(), ...(record ? {} : { uvs: (data as BakedCellData).uvs }), ...(this.idleSkip && this.host.baseChanged ? { stamp: this.host.baseStamp?.() ?? undefined } : {}) } } : {}),
      ...(runs ? { skip: { runs, starts: Uint32Array.from(data.ranges, x => x.start), version: -1 } } : {}) };
    if (r.skip) mesh.onBeforeRender = () => this.syncSkip(r);
    if (old) this.drop(data.key, true, !!own);
    this.host.attach(r);
    scene.add(mesh);
    this.fetchedBytes += data.gzBytes; this.uploads += r.bytes;
    this.residents.set(data.key, r);
    this.residentsVersion++;
    this.host.repaint();
    if (keepPositions && !r.liftable) this.reliftNear();
  }

  /**
   * `?cellSkip`: just before the cell draws, skip what its `hidden` bytes collapse now (a change of the attribute's
   * version since the last draw): the index from the first changed run is rewritten and its drawn part uploaded.
   */
  private syncSkip(r: Resident): void {
    const skip = r.skip!, g = r.mesh.geometry, hidden = g.getAttribute('hidden');
    if (!hidden?.array) return;
    const live = this.skipLive;
    if (live ? hidden.version === skip.version : skip.version === -2) return;
    skip.version = live ? hidden.version : -2;
    const t0 = this.now();
    const change = live ? skip.runs.syncHidden(hidden.array, skip.starts) : skip.runs.sync(new Uint8Array(0));
    if (!change) return;
    const index = g.index;
    if (change.to > change.from) { index.addUpdateRange(change.from, change.to - change.from); index.needsUpdate = true; this.skipUploaded += (change.to - change.from) * index.array.BYTES_PER_ELEMENT; }
    g.setDrawRange(0, change.drawCount);
    const ms = this.now() - t0;
    this.skipSyncs++; this.skipMs += ms; if (ms > this.skipMaxMs) this.skipMaxMs = ms; if (ms > 1) this.skipOver1++; if (ms > 4) this.skipOver4++;
  }

  /** In-page A/B: `false` submits every triangle again (original order), `true` skips again; no reload. */
  setCellSkipLive(on: boolean): void { if (this.skipLive !== on) { this.skipLive = on; this.host.repaint(); } }

  /** `?cellSkip` diagnostics: index rewrites, their main-thread ms, triangles skipped now, CPU index bytes kept. */
  skipStats(): { on: boolean; syncs: number; ms: number; maxMs: number; over1ms: number; over4ms: number; uploadedMB: number; skippedTriangles: number; triangles: number; cpuIndexMB: number } {
    let skipped = 0, triangles = 0, cpu = 0;
    for (const r of this.residents.values()) { triangles += r.triangles; if (r.skip) { skipped += r.skip.runs.skipped / 3; cpu += r.skip.runs.index.byteLength; } }
    return { on: this.cellSkip, syncs: this.skipSyncs, ms: +this.skipMs.toFixed(2), maxMs: +this.skipMaxMs.toFixed(3), over1ms: this.skipOver1, over4ms: this.skipOver4, uploadedMB: +(this.skipUploaded / 1048576).toFixed(2), skippedTriangles: skipped, triangles, cpuIndexMB: +(cpu / 1048576).toFixed(1) };
  }

  /**
   * Cells within the lift radius installed without their CPU positions are fetched again to be lifted. So is a cell that
   * let them go (`settle`): it was asked by `liftable` alone, which stays set, so a neighbourhood left more than 2 km behind
   * and ridden back to kept the bases it had. A cell settled before its relief came stood at z 0 for good, 5 m over the
   * street in the polders (Valburgdreef 52.30153, 4.98272; Etnastraat 52.35655, 4.76724).
   */
  private reliftNear(): void {
    if (!this.at) return;
    for (const r of this.residents.values()) {
      if ((r.liftable && r.lift) || this.ready.some(d => d.data.key === r.key) || this.inflight.has(r.key) || this.inflight.size >= BAKED_INFLIGHT) continue;
      if (cellDistanceM(r.key, this.at[0], this.at[1]) > this.liftRadius()) continue;
      r.liftable = true;
      this.request(r.key, true);
    }
  }

  /**
   * Lift pending buildings onto the ground within `budgetMs` (street level only); returns buildings lifted. Cells
   * beyond BAKED_LIFT_RADIUS_M + BAKED_KEEP_M stop waiting and let their CPU copy go.
   */
  /**
   * Street level: lift the baked buildings onto the own ground in a time slice, with the facade layer's budget
   * interface (rendererShared/baseRefreshBudget.ts, R3-F #241): `ms` per frame, nearest cell first; `restart` (a new
   * ground revision) queues every building of the lifted cells again, so a relief tile that arrives later re-bases them
   * as it re-bases the facade chunks. `done` is false while work remains. Returns the buildings moved.
   */
  refreshShellBases(budget: { ms: number; restart?: boolean; done?: boolean }): number {
    if (!this.enabled) { budget.done = true; return 0; }
    const t0 = this.now(), deadline = t0 + budget.ms;
    let lifted = 0, remaining = false;
    const token = this.host.baseToken?.();
    const change = this.idleSkip ? this.host.baseChanged : undefined;
    const stampNow = change && budget.restart ? this.host.baseStamp?.() ?? undefined : undefined;
    for (const r of this.liftOrder()) {
      const lift = r.lift;
      if (!lift) continue;
      const attribute = r.mesh.geometry.getAttribute('position');
      if (this.at && cellDistanceM(r.key, this.at[0], this.at[1]) > this.liftRadius() + BAKED_KEEP_M) { this.settle(r, attribute); continue; }
      if (budget.restart && change && stampNow != null && lift.stamp != null) {
        // `?basesIdleSkip`: scan for the buildings whose ground changed since the cell's stamp (a scan still running
        // keeps its older stamp and starts over: a superset). Applied bases are good at `stampNow` once it ends.
        lift.scan = { since: lift.scan?.since ?? lift.stamp, cursor: 0, queued: 0, changed: false, pending: new Set(lift.pending) };
        lift.stamp = stampNow;
        this.liftCount.scans++;
      } else if (budget.restart) {
        this.liftCount.requeued += r.ranges.size;
        // Every building again, into the same array.
        lift.pending.length = 0;
        for (const id of r.ranges.keys()) lift.pending.push(id);
        lift.stalled = undefined;
        lift.scan = undefined;
        if (change) lift.stamp = stampNow ?? this.host.baseStamp?.() ?? undefined;
      }
      if (lift.scan && change) {
        if (this.now() > deadline) { remaining = true; continue; }
        if (!this.stepLiftScan(r, change, deadline)) { remaining = true; continue; }
      }
      if (!lift.pending.length) continue;
      // Nothing it waits for is known yet, and nothing that could change that has: skip the pass.
      if (token !== undefined && lift.stalled === token) { remaining = true; this.liftCount.stalledSkips++; continue; }
      if (this.now() > deadline) { remaining = true; continue; }
      const before = lift.pending.length;
      const out = liftRanges(lift.positions, r.ranges, lift.pending, lift.applied, id => this.host.groundBase(id), deadline, this.now, lift.unit, this.host.groundFoot?.() ?? null, this.liftCheckMask, lift.uvs ?? null);
      this.liftCount.scanned += out.done;
      if (out.lifted) { attribute.needsUpdate = true; lifted += out.lifted; if (lift.uvs) { const uv = r.mesh.geometry.getAttribute('uv'); if (uv) uv.needsUpdate = true; } }
      if (lift.pending.length) remaining = true;
      if (out.done === before && lift.pending.length) this.standIn(r);
      if (token !== undefined && out.done === before && lift.pending.length === before) lift.stalled = token;
    }
    budget.done = !remaining;
    const c = this.liftCount;
    c.calls++; if (budget.restart) c.restarts++; if (remaining) c.busy++; c.lifted += lifted; c.ms += this.now() - t0;
    if (lifted) this.host.repaint();
    return lifted;
  }

  /**
   * Buildings whose ground has not loaded (relief reaches less far than the lift radius) stand at their neighbours'
   * median base until it does, not at 0: over a polder 2 to 5 m down they hung above the fields for the whole ride
   * (Bloemendalergouw, 2026-12-22). They stay pending, so their own base moves them by the difference.
   */
  private standIn(r: Resident): void {
    const lift = r.lift!, waiting = lift.pending.filter(id => !lift.applied.has(id));
    if (!waiting.length || !lift.applied.size) return;
    const known = [...lift.applied.values()].sort((a, b) => a - b), base = known[known.length >> 1];
    const { lifted } = liftRanges(lift.positions, r.ranges, waiting, lift.applied, () => base, Infinity, this.now, lift.unit, null, 31, lift.uvs ?? null);
    if (lifted) { r.mesh.geometry.getAttribute('position').needsUpdate = true; this.host.repaint(); }
  }

  /**
   * How often a lift slice reads the clock (`?loadSlice` bases, lane load-stretch 2026-12-01): every 4 buildings, not 32.
   * A cold footprint base (OwnGround.footprintBase, memo miss) costs up to ~1 ms, so 32 of them ran a 2 ms slice long.
   */
  private readonly liftCheckMask = loadSliceOn('bases') ? LIFT_CHECK_MASK : 31;
  /** Lift diagnostics (perf:free-ride-hitches `bakedLift`): calls, restarts, ids requeued and scanned, buildings moved. */
  private readonly liftCount = { calls: 0, busy: 0, restarts: 0, requeued: 0, scanned: 0, lifted: 0, stalledSkips: 0, ms: 0, scans: 0, cellSkips: 0, boxChecks: 0 };
  liftStats(): { calls: number; busy: number; restarts: number; requeued: number; scanned: number; lifted: number; stalledSkips: number; ms: number; scans: number; cellSkips: number; boxChecks: number; idleSkip: boolean } {
    return { ...this.liftCount, ms: +this.liftCount.ms.toFixed(1), idleSkip: this.idleSkip && !!this.host.baseChanged };
  }

  /**
   * One slice of a resident's restart scan (`?basesIdleSkip`); true when it ended. A cell whose box is unchanged ends at
   * once; otherwise every building's box is asked. A scan that found a change lets a stalled cell be read again.
   */
  private stepLiftScan(r: Resident, changed: NonNullable<BakedCoarseHost['baseChanged']>, deadline: number): boolean {
    const lift = r.lift!, scan = lift.scan!, since = scan.since;
    const boxes = lift.boxes ??= buildingBoxes(lift.positions, r.ranges, lift.unit);
    if (scan.cursor === 0) {
      const c = boxes.cell;
      if (!(c[0] <= c[2]) || !changed(since, c[0], c[1], c[2], c[3])) { this.liftCount.cellSkips++; return this.endLiftScan(lift); }
    }
    const before = scan.cursor;
    const done = stepScan(scan, boxes.ids, boxes.boxes, (x0, y0, x1, y1) => changed(since, x0, y0, x1, y1), id => lift.pending.push(id), deadline, this.now, this.liftCheckMask);
    this.liftCount.boxChecks += scan.cursor - before;
    return done ? this.endLiftScan(lift) : false;
  }
  private endLiftScan(lift: NonNullable<Resident['lift']>): true {
    const scan = lift.scan!;
    if (scan.queued || scan.changed) lift.stalled = undefined;
    this.liftCount.requeued += scan.queued;
    lift.scan = undefined;
    return true;
  }

  /** Bumped whenever a resident is installed or removed (the lift order's cache key). */
  private residentsVersion = 0;
  private liftOrderCache: { version: number; i: number; j: number; order: Resident[] } | null = null;
  /**
   * The residents with CPU positions, nearest the rider first. Re-sorted only when the rider moves to another world
   * cell or a resident comes or goes, not every frame (lane LS 2026-11-13).
   */
  private liftOrder(): Resident[] {
    const at = this.at, i = at ? cellOf(at[0], at[1])[0] : NaN, j = at ? cellOf(at[0], at[1])[1] : NaN;
    const c = this.liftOrderCache;
    if (c && c.version === this.residentsVersion && Object.is(c.i, i) && Object.is(c.j, j)) return c.order;
    const order = orderByDistance([...this.residents.values()].filter(r => r.lift).map(r => ({ key: r, distance: at ? cellDistanceM(r.key, at[0], at[1]) : 0 })));
    this.liftOrderCache = { version: this.residentsVersion, i, j, order };
    return order;
  }
  /** `refreshShellBases` with a plain per-frame budget (tests, older call sites). */
  refreshBases(budgetMs: number): number { return this.refreshShellBases({ ms: budgetMs }); }
  private settle(r: Resident, attribute: any): void {
    if (!r.lift) return;
    delete r.lift;
    if (attribute.array) attribute.onUpload(function (this: any) { this.array = null; });
    attribute.needsUpdate = true;
    const uv = r.mesh?.geometry?.getAttribute('uv');
    if (uv?.array) { uv.onUpload(function (this: any) { this.array = null; }); uv.needsUpdate = true; }
  }

  /** Per frame: a paced install (`?arrivalPace`), then the dissolves. */
  frame(now = performance.now()): void {
    let repaint = false;
    if (this.ready.length) {
      // Nearest the anchor first; a cell no longer covered (re-planned away while it waited) is dropped unread.
      this.ready = this.ready.filter(r => this.enabled && this.covered.has(r.data.key) && !this.released.has(r.data.key));
      if (this.at) { const at = this.at; this.ready.sort((a, b) => cellDistanceM(a.data.key, at[0], at[1]) - cellDistanceM(b.data.key, at[0], at[1])); }
      while (this.ready.length && (!this.admit || this.admit.admit(now))) {
        const next = this.ready[0];
        const estBytes = next.data.positions.byteLength + next.data.indices.byteLength + (isRecordCell(next.data) ? next.data.walls.byteLength + next.data.recs.byteLength + next.data.wallKinds.byteLength : next.data.uvs.byteLength + next.data.layers.byteLength + next.data.tints.byteLength + next.data.accents.byteLength);
        if (!uploadCoordinator().tryConsume(estBytes)) break;
        this.ready.shift();
        this.install(next.data, next.relift);
      }
      if (this.ready.length) repaint = true;
    }
    const shared = this.host.material();
    for (const r of this.residents.values()) {
      const material = r.own ?? shared;
      if (r.fade) {
        const t = (now - r.fade.start) / BAKED_FADE_MS;
        if (t < 1 && material && r.fade.source === material) { r.fade.clone.uniforms.cityFade.value = t * (material.uniforms?.cityFade?.value ?? 1); repaint = true; }
        else { if (material) r.mesh.material = material; r.fade.clone.dispose?.(); delete r.fade; r.drawn = true; repaint = true; }
      } else if (material && r.mesh.material !== material) r.mesh.material = material;
    }
    if (this.leaving?.step(now, shared?.uniforms?.cityFade?.value ?? 1)) repaint = true;
    if (repaint) this.host.repaint();
  }

  /** `?popFade` (lane P2 #325): a drawn cell given back dissolves out instead of vanishing. */
  private readonly leaving: LeavingFades | null = popFadeFlag() ? new LeavingFades() : null;
  /** `reinstall`: the same cell's new mesh is installed (its record rows are already the new ones: keep them). */
  private drop(key: string, now = false, reinstall = false): void {
    const r = this.residents.get(key);
    if (!r) return;
    this.residents.delete(key);
    this.residentsVersion++;
    this.host.detach(r);
    const release = () => { r.mesh.parent?.remove(r.mesh); r.mesh.geometry.dispose(); };
    const from = r.fade ? r.fade.clone.uniforms.cityFade.value : 1;
    r.fade?.clone.dispose?.();
    // F1: a record cell leaves at once (its rows go back to the texture now; a leaving dissolve would read them reused).
    if (r.own) { if (!reinstall) this.host.freeRecords?.(key); release(); r.own.dispose?.(); return; }
    // Not a re-install of the same cell (install drops the old mesh after adding the new one: no overlap wanted).
    if (!now && this.leaving && r.mesh.visible !== false && from > 0.05 && this.leaving.leave(r.mesh, this.host.fadeMaterial(from), release)) { this.host.repaint(); return; }
    release();
  }

  clear(): void {
    this.leaving?.flush();
    for (const key of [...this.residents.keys()]) this.drop(key, true);
    for (const c of this.inflight.values()) c.abort();
    this.inflight.clear(); this.queue = []; this.ready = []; this.released = new Set(); this.lastWant = [];
    this.at = null; this.planAt = null;
  }

  /** Per resident cell: its GPU bytes by attribute (diagnostics; scripts/aerial-pan.mjs `bakedAttr`). */
  residentDetail(at?: [number, number]): ({ key: string; drawn: boolean; distanceM: number | null } & BakedAttrBytes)[] {
    return [...this.residents.values()].map(r => ({ key: r.key, drawn: r.drawn, distanceM: at ? Math.round(cellDistanceM(r.key, at[0], at[1])) : null, ...r.attrs }));
  }

  /** The cells drawn now (diagnostics). */
  drawnCells(): string[] { return [...this.residents.values()].filter(r => r.drawn).map(r => r.key); }

  /** Cells installed with a dissolve in (aerial-pan's coarse rebuild-wave count, against the runtime coarse fades). */
  private fadeIns = 0;

  stats(): { enabled: boolean; wanted: number; cells: number; /** F1: cells drawn from records. */ records: number; drawn: number; fading: number; fadeIns: number; covered: number; triangles: number; gpuMB: number; fetchedMB: number; uploadedMB: number; pending: number; failed: number; liftPending: number; cpuMB: number; released: number; releases: number } {
    let triangles = 0, bytes = 0, drawn = 0, liftPending = 0, cpu = 0, fading = 0;
    for (const r of this.residents.values()) { triangles += r.triangles; bytes += r.bytes; if (r.drawn) drawn++; if (r.fade) fading++; if (r.lift) { liftPending += r.lift.pending.length; cpu += r.lift.positions.byteLength + (r.lift.uvs?.byteLength ?? 0); } }
    return { enabled: this.enabled, wanted: this.wanted.size, cells: this.residents.size, records: [...this.residents.values()].filter(r => r.own).length, drawn, fading, fadeIns: this.fadeIns, covered: this.covered.size, triangles, gpuMB: +(bytes / 1048576).toFixed(1), fetchedMB: +(this.fetchedBytes / 1048576).toFixed(2), uploadedMB: +(this.uploads / 1048576).toFixed(1), pending: this.inflight.size + this.queue.length + this.ready.length, failed: this.failed.size, liftPending, cpuMB: +(cpu / 1048576).toFixed(1), released: this.released.size, releases: this.releases };
  }

  dispose(): void { this.clear(); }
}
