/**
 * Street-level inventory trees by cell (lane trees-tiles, 2026-11-30; `?treesTiles=0` turns it off).
 *
 * cp3 §3 top 1 (docs/handoffs/fable-cp3-hitch-ranking-answer-20261129.md): every input (a tile arriving or leaving, a
 * ground revision, the view leaving its padded box) rebuilt every tree instance, 26-44 ms each, 154 times a minute on
 * David's ride. The trees-street lane cut 35 % (reasons, a lift check); what was left was one whole rebuild per
 * view step and per tile. Here nothing is ever rebuilt whole at street level:
 *  - a tile is compiled once, in idle slices (compileTreeSourceSliced), into per-group instance arrays, and its trees
 *    are binned into TREE_CELL_M cells (CellSource);
 *  - the drawn set is the resident cells meeting the view box padded by PLACE_PAD_M; a cell is placed (its instances
 *    appended to each group's batch) when the view reaches it and evicted once the view is DROP_PAD_M past it, so a
 *    turn or a step only appends or compacts a few cells; the instance count stays near the view box's, not a tile's;
 *  - a ground revision re-lifts placed cells in place, in idle slices, and only those whose ground changed;
 *  - each group's batch is one instanced draw over its full arrays (BatchCull, the InstanceCull algorithm): the visible
 *    mesh holds the on-screen instances, the shadow twin the batch itself.
 * Inputs that change every instance (zoom detail, allotment canopy switch, frame-budget thinning) reset the cells:
 * that is the one rebuild left, and it is rare.
 * The pure parts (CellSource, GroupBatch, TreeCellSet) take no THREE; BatchCull takes it injected. Tested in treeCells.test.ts.
 */
import { compileTreeSourceSliced, lift, type Bounds, type TreeEmit, type TreeInstanceSource, type TreeRecord } from './treeInstances.ts';
import { CULL_MARGIN, CULL_SHRINK, meets, type CullStats } from './instanceCull.ts';
import { SHADOW_ONLY_LAYER } from './shadowStandIns.js';
import type { Band } from '../trees/treeReach.ts';

/** Cell side, metres. */
export const TREE_CELL_M = 48;
/** A cell is placed when it meets the view box grown by this (the crown margin is already in the view box). */
export const PLACE_PAD_M = 64;
/** A placed cell is evicted once it no longer meets the view box grown by this (hysteresis). */
export const DROP_PAD_M = 128;
/** Within those boxes a cell is placed when its sphere is within this of the view frustum, evicted beyond FRUSTUM_DROP_M. */
export const FRUSTUM_PLACE_M = 24;
export const FRUSTUM_DROP_M = 64;
/** Both margins grow by this much a metre of distance from the eye (about 6 degrees of turn). */
export const TURN_MARGIN = 0.1;
/**
 * Trees placed by one frame's sync at most (lane hitch-aerial-trees, 2026-11-30): from the air a turn or a climb brings
 * whole tiles of cells into view at once; the rest are placed on the next frames, nearest the view centre first. A sync
 * right after a reset is not held to it (the reset's set goes back in one frame, as it stood).
 */
export const PLACE_TREES_PER_SYNC = 1500;
/**
 * A street sync's placing time at most, ms (lane load-stretch 2026-12-01, `?loadSlice` trees): placing stops after the
 * first cell once this much ran, and the rest go on the next frames (`more`), as with PLACE_TREES_PER_SYNC. At David's
 * pose `cells-sync-place` ran 11-22 ms in one frame in the load stretch (his own dumps: `tree-rebuild cells` to 74 ms).
 */
export const TREE_PLACE_MS = 4;

/**
 * How long one idle slice of tree work may run, ms. With idle time in the frame: 0.8 (3 while no tree is drawn yet).
 * A saturated machine never goes idle: the browser then calls only when its 250 ms timeout expires, with no time
 * remaining, and 0.3 ms of every 250 took minutes to compile a street's trees (random rides 2026-12-22: 17 of 30
 * streets bare a minute after arriving). Such a call takes 2 % of the time since the last slice, 3 to 12 ms.
 */
export function treeIdleBudgetMs(deadline: { didTimeout?: boolean; timeRemaining?: () => number } | null, drawn: boolean, sinceMs: number): number {
  const cap = drawn ? 0.8 : 3;
  if (deadline?.didTimeout) return Math.min(12, Math.max(3, sinceMs * 0.02));
  return Math.min(cap, Math.max(0.3, (deadline?.timeRemaining?.() ?? cap) - 0.5));
}

/**
 * Reach (lane tree-reach 2026-11-30; opt-in, `?treesReach=1`: default off, every tree to the horizon, as before). David's street pose (eye
 * ~25 m up, pitch 75) sees to the horizon: ~4.5 k trees placed, most of them hundreds of metres out where a crown is a
 * few pixels in the haze. A cell whose centre lies beyond a band's `fromM` of the eye (horizontal) keeps the trees
 * whose stable rank is under the band's `keep`: the far ring is thinned, not cut, and a nearer band is a superset of a
 * farther one (an approaching cell only gains trees, which fade in). The bands scale with the eye height over
 * REACH_EYE_REF_M, so from the air (eye hundreds of metres up) nothing is thinned.
 */
export const REACH_BANDS: readonly { fromM: number; keep: number }[] = [{ fromM: 500, keep: 0.5 }, { fromM: 800, keep: 0.25 }, { fromM: 1200, keep: 0.125 }];
/**
 * A thinned cell's kept crowns are widened (x and y, not height) by 1 / sqrt(keep), so the canopy a far street or park
 * shows covers about the same sky: the first cut (count only) read as gaps along the horizon tree line.
 */
export const crownWiden = (keep: number): number => (keep < 1 ? 1 / Math.sqrt(keep) : 1);
const isCrown = (key: string): boolean => !key.startsWith('wood') && !key.startsWith('rose-');
export const REACH_EYE_REF_M = 30;
/** A placed cell changes band only once it is this far past the band edge (no flicker on the edge). */
export const REACH_HYST_M = 40;
export type Reach = { ex: number; ey: number; ez: number; bands?: readonly { fromM: number; keep: number }[] };
/** The keep fraction at horizontal distance `d` (metres) from an eye `ez` m up. */
export function reachKeep(d: number, ez: number, bands: readonly { fromM: number; keep: number }[] = REACH_BANDS): number {
  const k = Math.max(1, ez / REACH_EYE_REF_M);
  let keep = 1;
  for (const b of bands) if (d > b.fromM * k) keep = b.keep;
  return keep;
}
/** A tree's stable rank in [0, 1) from its position (an integer hash; no strings). */
export function treeRank(lng: number, lat: number): number {
  let h = Math.imul(Math.round(lng * 1e6) | 0, 0x9e3779b1) ^ Math.imul(Math.round(lat * 1e6) | 0, 0x85ebca77);
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); h ^= h >>> 15;
  return (h >>> 0) / 0x100000000;
}

const M_PER_DEG_LAT = 111_320;
/** Metres per degree of longitude at one fixed latitude, so a cell never moves under the rider. */
const M_PER_DEG_LNG = M_PER_DEG_LAT * Math.cos((52.37 * Math.PI) / 180);
const HALF = 2 ** 20;

export function cellOf(lng: number, lat: number, cellM = TREE_CELL_M): [number, number] {
  return [Math.floor((lng * M_PER_DEG_LNG) / cellM), Math.floor((lat * M_PER_DEG_LAT) / cellM)];
}
export const cellKey = (i: number, j: number): number => (i + HALF) * 2 ** 21 + (j + HALF);
export function cellRange(b: Bounds, cellM = TREE_CELL_M): { i0: number; i1: number; j0: number; j1: number } {
  const [i0, j0] = cellOf(b.west, b.south, cellM), [i1, j1] = cellOf(b.east, b.north, cellM);
  return { i0, i1, j0, j1 };
}
/** `b` grown by `m` metres on every side. */
export function growBox(b: Bounds, m: number): Bounds {
  const dx = m / M_PER_DEG_LNG, dy = m / M_PER_DEG_LAT;
  return { west: b.west - dx, east: b.east + dx, south: b.south - dy, north: b.north + dy };
}

/** A group geometry's bounding sphere (local frame), for the instance spheres the cull reads. */
export type BaseSphere = { cx: number; cy: number; cz: number; r: number };

/** A cell of one source: its trees, its instances per group, and a sphere round every instance (no ground lift). */
export type CellEntry = { trees: Uint32Array; groups: { g: number; k: Uint32Array }[]; sphere: Float32Array };
/** Ground lift slack added to a cell sphere's radius (the relief in the ring spans a few metres). */
const LIFT_SLACK_M = 8;

/** One source (a tile, the allotment canopy, the rose gardens) compiled and binned into cells. */
export class CellSource {
  /** Per cell: its trees (indices into src) and, per group index, the instances of those trees in group order. */
  readonly cells = new Map<number, CellEntry>();
  /** Per group: each instance's bounding sphere with no ground lift (x, y, z, r). */
  readonly spheres!: Float32Array[];
  private ranks: Float32Array | null = null;
  /** Per tree: treeRank (computed on first use). */
  rank(): Float32Array {
    if (this.ranks) return this.ranks;
    const r = new Float32Array(this.src.trees);
    for (let t = 0; t < r.length; t++) r[t] = treeRank(this.src.lng[t], this.src.lat[t]);
    return (this.ranks = r);
  }
  constructor(readonly id: number, readonly src: TreeInstanceSource, sphereOf: (key: string) => BaseSphere, readonly liftOffset: number, cellM = TREE_CELL_M) {
    const it = this.bin(sphereOf, cellM, Infinity);
    while (!it.next().done) { /* whole */ }
    this.spheres = this.binned!;
  }
  private binned: Float32Array[] | null = null;
  /** The binning, yielding every `step` instances (compileCellSource slices it; the constructor runs it whole). */
  *bin(sphereOf: (key: string) => BaseSphere, cellM: number, step: number): Generator<void, void> {
    const src = this.src, treeCell = new Float64Array(src.trees);
    const byCell = new Map<number, { trees: number[]; groups: Map<number, number[]> }>();
    let done = 0;
    for (let t = 0; t < src.trees; t++) {
      if (++done % step === 0) yield;
      const [i, j] = cellOf(src.lng[t], src.lat[t], cellM), k = cellKey(i, j);
      treeCell[t] = k;
      let c = byCell.get(k);
      if (!c) byCell.set(k, c = { trees: [], groups: new Map() });
      c.trees.push(t);
    }
    const spheres: Float32Array[] = [];
    for (let gi = 0; gi < src.groups.length; gi++) {
      const g = src.groups[gi], s = sphereOf(g.key), out = new Float32Array(4 * g.count), m = g.matrices;
      for (let k = 0; k < g.count; k++) {
        if (++done % step === 0) yield;
        const o = 16 * k, x = s.cx, y = s.cy, z = s.cz;
        out[4 * k] = m[o] * x + m[o + 4] * y + m[o + 8] * z + m[o + 12];
        out[4 * k + 1] = m[o + 1] * x + m[o + 5] * y + m[o + 9] * z + m[o + 13];
        out[4 * k + 2] = m[o + 2] * x + m[o + 6] * y + m[o + 10] * z + m[o + 14];
        const sx = m[o] * m[o] + m[o + 1] * m[o + 1] + m[o + 2] * m[o + 2], sy = m[o + 4] * m[o + 4] + m[o + 5] * m[o + 5] + m[o + 6] * m[o + 6], sz = m[o + 8] * m[o + 8] + m[o + 9] * m[o + 9] + m[o + 10] * m[o + 10];
        out[4 * k + 3] = s.r * Math.sqrt(Math.max(sx, sy, sz)) * 1.0001 + 1e-4;
        const c = byCell.get(treeCell[g.tree[k]])!;
        let list = c.groups.get(gi);
        if (!list) c.groups.set(gi, list = []);
        list.push(k);
      }
      spheres.push(out);
    }
    this.binned = spheres;
    for (const [k, c] of byCell) {
      if (++done % step === 0) yield;
      const box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
      for (const [gi, ks] of c.groups) for (const q of ks) {
        const sp = spheres[gi], o = 4 * q, r = sp[o + 3];
        for (let a = 0; a < 3; a++) { box[a] = Math.min(box[a], sp[o + a] - r); box[a + 3] = Math.max(box[a + 3], sp[o + a] + r); }
      }
      const sphere = box[0] <= box[3]
        ? Float32Array.of((box[0] + box[3]) / 2, (box[1] + box[4]) / 2, (box[2] + box[5]) / 2, Math.hypot(box[3] - box[0], box[4] - box[1], box[5] - box[2]) / 2 + LIFT_SLACK_M)
        : Float32Array.of(0, 0, 0, -1);
      this.cells.set(k, { trees: Uint32Array.from(c.trees), groups: [...c.groups].map(([g, ks]) => ({ g, k: Uint32Array.from(ks) })), sphere });
    }
  }
  /** A source binned in slices (compileCellSource). */
  static *sliced(id: number, src: TreeInstanceSource, sphereOf: (key: string) => BaseSphere, liftOffset: number, step: number, cellM = TREE_CELL_M): Generator<void, CellSource> {
    const s = Object.create(CellSource.prototype) as CellSource;
    Object.assign(s, { id, src, liftOffset, cells: new Map(), binned: null });
    yield* s.bin(sphereOf, cellM, step);
    (s as { spheres: Float32Array[] }).spheres = s.binned!;
    return s;
  }
}

/** compileTreeSourceSliced, then the cell binning: one step per yield, for idle slices. */
export function* compileCellSource<T extends TreeRecord>(id: number, trees: readonly T[], emit: TreeEmit<T>, sphereOf: (key: string) => BaseSphere, liftOffset: number, step = 256): Generator<void, CellSource> {
  const src: TreeInstanceSource = yield* compileTreeSourceSliced(trees, emit, step);
  yield;
  return yield* CellSource.sliced(id, src, sphereOf, liftOffset, step * 8);
}

/** One instance group's full arrays (every placed cell's instances, in placement order), grown by doubling. */
export class GroupBatch {
  n = 0;
  cap: number;
  matrices: Float32Array;
  colours: Float32Array;
  spheres: Float32Array;
  fades: Float32Array | null;
  /**
   * Placement ids in order, with their instance counts and a sphere round every instance sphere of the segment (r < 0:
   * not bounded yet; BatchCull then tests each instance). Lane tree-reach: the cull tests a segment before its instances.
   */
  readonly segs: BatchSeg[] = [];
  /** Bumped on every change of the arrays (the cull re-chooses, the twin uploads). */
  version = 0;
  /** Bumped when the arrays were reallocated (the meshes are recreated). */
  generation = 0;
  /** Lowest instance index changed since the last `takeDirty`. */
  dirtyFrom = Infinity;
  constructor(readonly key: string, readonly withFades: boolean, cap = 256) {
    this.cap = cap;
    this.matrices = new Float32Array(16 * cap); this.colours = new Float32Array(3 * cap); this.spheres = new Float32Array(4 * cap);
    this.fades = withFades ? new Float32Array(cap) : null;
  }
  private ensure(n: number): void {
    if (n <= this.cap) return;
    let cap = this.cap;
    while (cap < n) cap *= 2;
    const grow = <A extends Float32Array>(a: A, w: number): Float32Array => { const b = new Float32Array(w * cap); b.set(a.subarray(0, w * this.n)); return b; };
    this.matrices = grow(this.matrices, 16); this.colours = grow(this.colours, 3); this.spheres = grow(this.spheres, 4);
    if (this.fades) this.fades = grow(this.fades, 1);
    this.cap = cap; this.generation++;
  }
  private touched(from: number): void { this.version++; if (from < this.dirtyFrom) this.dirtyFrom = from; }
  /** Room for `count` more at the end; returns its first index (the caller writes, then `commit`). */
  reserve(owner: number, count: number): number {
    this.ensure(this.n + count);
    const at = this.n;
    this.segs.push({ owner, count, cx: 0, cy: 0, cz: 0, r: -1 }); this.n += count;
    this.touched(at);
    return at;
  }
  /** Bound `seg` (its instances start at `at`) by a sphere round its instance spheres, after they are written. */
  bound(seg: BatchSeg, at: number): void {
    const sp = this.spheres;
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    for (let i = at; i < at + seg.count; i++) {
      const o = 4 * i, r = sp[o + 3];
      x0 = Math.min(x0, sp[o] - r); x1 = Math.max(x1, sp[o] + r); y0 = Math.min(y0, sp[o + 1] - r); y1 = Math.max(y1, sp[o + 1] + r); z0 = Math.min(z0, sp[o + 2] - r); z1 = Math.max(z1, sp[o + 2] + r);
    }
    if (!(x0 <= x1)) { seg.r = -1; return; }
    // The box's half diagonal holds every instance sphere; a millimetre of slack covers float rounding.
    seg.cx = (x0 + x1) / 2; seg.cy = (y0 + y1) / 2; seg.cz = (z0 + z1) / 2; seg.r = Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2 + 1e-3;
  }
  /** `owner`'s segment and its first index, or null. */
  segOf(owner: number): { seg: BatchSeg; at: number } | null {
    let at = 0;
    for (const s of this.segs) { if (s.owner === owner) return { seg: s, at }; at += s.count; }
    return null;
  }
  /** The first index and count of `owner`'s instances, or null. */
  rangeOf(owner: number): { at: number; count: number } | null {
    let at = 0;
    for (const s of this.segs) { if (s.owner === owner) return { at, count: s.count }; at += s.count; }
    return null;
  }
  /** Mark `owner`'s range changed (written in place). */
  changed(owner: number): void { const r = this.rangeOf(owner); if (r) this.touched(r.at); }
  /** Drop every segment whose owner is in `owners`, compacting the arrays in one pass. */
  removeMany(owners: ReadonlySet<number>): void {
    let src = 0, dst = 0, first = Infinity;
    const keep: BatchSeg[] = [];
    for (const s of this.segs) {
      if (owners.has(s.owner)) { if (first === Infinity) first = dst; src += s.count; continue; }
      if (src !== dst) {
        this.matrices.copyWithin(16 * dst, 16 * src, 16 * (src + s.count));
        this.colours.copyWithin(3 * dst, 3 * src, 3 * (src + s.count));
        this.spheres.copyWithin(4 * dst, 4 * src, 4 * (src + s.count));
        this.fades?.copyWithin(dst, src, src + s.count);
      }
      keep.push(s); src += s.count; dst += s.count;
    }
    if (first === Infinity) return;
    this.segs.length = 0; this.segs.push(...keep);
    this.n = dst;
    this.touched(first);
  }
  clear(): void { this.segs.length = 0; this.n = 0; this.touched(0); }
  takeDirty(): number { const d = this.dirtyFrom; this.dirtyFrom = Infinity; return d; }
}

/** A placement's run in a GroupBatch: its owner, instance count and bounding sphere (r < 0: unbounded). */
export type BatchSeg = { owner: number; count: number; cx: number; cy: number; cz: number; r: number };

/** A resident cell in the need box (the frame sync's list). */
type Candidate = { s: CellSource; ck: number; cell: CellEntry };

type Placement = { id: number; source: CellSource; cell: number; trees: Uint32Array; z0: Float64Array; leavingUntil: number; entry: CellEntry; band: number };

/**
 * The placed cells of the resident sources, and each group's batch. Pure: the layer passes the ground, the fade clock
 * and the thinning keep; BatchCull draws the batches.
 */
export class TreeCellSet {
  readonly sources = new Map<number, CellSource>();
  readonly batches = new Map<string, GroupBatch>();
  /** Placed cells by source id, then cell key (numbers: the per-frame sync allocates no key). */
  private readonly placed = new Map<number, Map<number, Placement>>();
  /** Every placement (arrays, not a generator: this runs in the frame). */
  private all(): Placement[] { const out: Placement[] = []; for (const m of this.placed.values()) for (const p of m.values()) out.push(p); return out; }
  /** The earliest end of a running fade-out (Infinity: none). */
  private nextLeaveAt = Infinity;
  private nextId = 1;
  /** Diagnostics. */
  readonly stats = { placed: 0, evicted: 0, relifted: 0, resets: 0, rebanded: 0 };
  constructor(readonly withFades: boolean) {}

  /** Placed trees (not leaving), and placed rose bushes, by source kind. */
  counts(isRose: (s: CellSource) => boolean): { trees: number; roses: number; cells: number } {
    let trees = 0, roses = 0, cells = 0;
    for (const p of this.all()) { if (p.leavingUntil) continue; cells++; if (isRose(p.source)) roses += p.trees.length; else trees += p.trees.length; }
    return { trees, roses, cells };
  }
  get instances(): number { let n = 0; for (const b of this.batches.values()) n += b.n; return n; }
  /**
   * Diagnostics (lane tree-reach): placed cells, trees and instances by horizontal distance of the cell's sphere centre
   * from (`ex`, `ey`) (the eye, in the batches' frame), in bands ending at each of `bandsM` (the last band is beyond the last).
   */
  reach(ex: number, ey: number, bandsM: readonly number[]): { cells: number[]; trees: number[]; instances: number[] } {
    const n = bandsM.length + 1, cells = new Array(n).fill(0), trees = new Array(n).fill(0), instances = new Array(n).fill(0);
    for (const p of this.all()) {
      if (p.leavingUntil) continue;
      const c = p.entry, d = Math.hypot(c.sphere[0] - ex, c.sphere[1] - ey);
      let b = 0; while (b < bandsM.length && d > bandsM[b]) b++;
      cells[b]++; trees[b] += p.trees.length;
      let n = 0; for (const g of c.groups) n += g.k.length;
      instances[b] += Math.round(n * p.trees.length / Math.max(1, c.trees.length));
    }
    return { cells, trees, instances };
  }

  addSource(s: CellSource): void { this.sources.set(s.id, s); this.sourcesVersion++; }
  /** Drop a source and every cell of it (no fade: it is out of view, or the layer is resetting). */
  removeSource(id: number): void {
    const gone = new Set<number>();
    for (const p of this.placed.get(id)?.values() ?? []) { gone.add(p.id); if (p.leavingUntil) this.leavingCount--; }
    this.placed.delete(id);
    this.sources.delete(id); this.sourcesVersion++;
    if (gone.size) { this.stats.evicted += gone.size; for (const b of this.batches.values()) b.removeMany(gone); }
  }
  /** Everything gone (a reset); sources stay. */
  clear(): void { this.placed.clear(); this.leavingCount = 0; this.nextLeaveAt = Infinity; for (const b of this.batches.values()) b.clear(); this.stats.resets++; }

  /**
   * Place every resident cell meeting `need` that is not placed, and evict (fading out when `fadeNow`) every placed cell
   * not meeting `keepBox`. `z0(lng, lat)` is the ground (null: 0), `keep` the thinning (null: every tree).
   * Returns the cells placed and evicted.
   */
  sync(need: Bounds, keepBox: Bounds, z0: ((lng: number, lat: number) => number) | null, keep: ((lng: number, lat: number) => boolean) | null, fadeNow: number | null, nowMs: number, fadeMs: number,
    /** The view frustum's planes in the batches' frame: a cell inside the boxes is placed only when its sphere meets it within `margins[0]` m, and evicted once it is more than `margins[1]` m outside. */
    frustum: { planes: any[]; margins: readonly [number, number] } | null = null,
    /** False: place only (the eviction pass walks every placed cell; the layer runs it every few frames). */
    evict = true,
    /** Trees placed by this call at most (PLACE_TREES_PER_SYNC); candidates go nearest `need`'s centre first, so the cut leaves the edge for the next call. */
    maxTrees = Infinity,
    /** The eye in the batches' frame: cells far from it are thinned (REACH_BANDS); null places every tree. */
    reach: Reach | null = null,
    /** performance.now() past which no further cell is placed (TREE_PLACE_MS); null: no time bound. */
    deadline: number | null = null, now: () => number = () => performance.now(),
    /** Cells wholly past this distance of the eye (`reachM`, trees/treeReach.ts) are not placed. */
    disc: { x: number; y: number; m: number } | null = null): { placed: number; evicted: number; more: boolean } {
    let placed = 0, evicted = 0, trees = 0, more = false;
    const late = () => deadline !== null && (placed > 0 || trees > 0) && now() > deadline;
    const bandAt = (c: CellEntry, slack: number) => (reach ? reachKeep(Math.hypot(c.sphere[0] - reach.ex, c.sphere[1] - reach.ey) + slack, reach.ez, reach.bands) : 1);
    const seen = (c: CellEntry, m: number) => !frustum || (c.sphere[3] >= 0 && meets(frustum.planes, c.sphere[0], c.sphere[1], c.sphere[2], c.sphere[3] + m));
    const m0 = frustum ? frustum.margins[0] : 0;
    const away = (c: CellEntry) => { if (!disc) return 0; const x = c.sphere[0] - disc.x, y = c.sphere[1] - disc.y; return Math.max(0, Math.sqrt(x * x + y * y) - c.sphere[3]); };
    const list = this.candidates(need), flat = this.cand!.flat, planes = frustum?.planes;
    for (let n = 0; n < list.length; n++) {
      let far = 0;
      if (disc) {
        // A street's circle holds some 2,000 cells, looked at every frame: first against their packed spheres.
        const x = flat[4 * n], y = flat[4 * n + 1], z = flat[4 * n + 2], r = flat[4 * n + 3], dx = x - disc.x, dy = y - disc.y;
        far = Math.max(0, Math.sqrt(dx * dx + dy * dy) - r);
        if (far > disc.m + LOD_SLACK_M || (planes && !meets(planes, x, y, z, r + m0 + far * TURN_MARGIN))) continue;
      }
      const e = list[n];
      const have = this.placed.get(e.s.id)?.get(e.ck);
      if (have && !have.leavingUntil) continue;
      // A turn sweeps far cells in faster than near ones.
      if (!seen(e.cell, m0 + far * TURN_MARGIN)) continue;
      if (trees >= maxTrees || late()) { more = true; break; }
      if (have) this.unplaceNow(new Set([have.id]), [have]);
      const band = bandAt(e.cell, 0);
      // Only a cell already on screen dissolves in; one that waits outside it stands when the view gets there.
      this.place(e.s, e.ck, e.cell, z0, keep, !disc || seen(e.cell, 0) ? fadeNow : null, band);
      placed++; trees += band === 1 ? e.cell.trees.length : Math.ceil(e.cell.trees.length * band);
    }
    if (!evict) { this.stats.placed += placed; return { placed, evicted, more }; }
    const keepR = cellRange(keepBox);
    let out: Set<number> | null = null, keys: Placement[] | null = null, reband: Placement[] | null = null;
    for (const p of this.all()) {
      if (p.leavingUntil) continue;
      const i = Math.floor(p.cell / 2 ** 21) - HALF, j = (p.cell % 2 ** 21) - HALF;
      if (i >= keepR.i0 && i <= keepR.i1 && j >= keepR.j0 && j <= keepR.j1 && seen(p.entry, frustum ? frustum.margins[1] + away(p.entry) * TURN_MARGIN : 0)) {
        // Still wanted: re-placed denser once it is clearly in a nearer band (denser even REACH_HYST_M farther). A receding
        // cell keeps its trees until it is evicted (no pop-out; on the ride 5 harness thinning receding cells too doubled
        // the re-places for no fewer drawn trees: they are mostly behind the rider and leave the view soon).
        if (reach ? bandAt(p.entry, REACH_HYST_M) > p.band : p.band !== 1) (reband ??= []).push(p);
        continue;
      }
      if (fadeNow != null) { this.fadeOut(p, fadeNow, nowMs + fadeMs); evicted++; continue; }
      (out ??= new Set()).add(p.id); (keys ??= []).push(p); evicted++;
    }
    if (out && keys) this.unplaceNow(out, keys);
    // Re-banded cells, within the frame's tree budget: the trees both sets hold stay as drawn (no fade), the new ones fade in.
    if (reband) for (const p of reband) {
      if (trees >= maxTrees || late()) { more = true; break; }
      const band = bandAt(p.entry, 0), was = new Set(p.trees);
      this.unplaceNow(new Set([p.id]), [p]);
      this.place(p.source, p.cell, p.entry, z0, keep, fadeNow, band, was);
      trees += p.entry.trees.length * band; this.stats.rebanded++;
    }
    this.stats.placed += placed; this.stats.evicted += evicted;
    return { placed, evicted, more };
  }

  /** Cells whose fade-out ended by `nowMs` leave the batches. Returns how many. */
  sweepLeaving(nowMs: number): number {
    if (nowMs < this.nextLeaveAt) return 0;
    this.nextLeaveAt = Infinity;
    for (const p of this.all()) if (p.leavingUntil && p.leavingUntil > nowMs) this.nextLeaveAt = Math.min(this.nextLeaveAt, p.leavingUntil);
    const out = new Set<number>(), keys: Placement[] = [];
    for (const p of this.all()) if (p.leavingUntil && p.leavingUntil <= nowMs) { out.add(p.id); keys.push(p); }
    if (out.size) this.unplaceNow(out, keys);
    return out.size;
  }
  get leaving(): boolean { return this.leavingCount > 0; }
  private leavingCount = 0;

  /**
   * Re-read the ground under placed cells, starting at the `from`-th, for at most `budget` cells: a cell whose lift
   * moved more than 1 mm is rewritten in place. Returns the next index (or -1 when every cell was read) and the cells changed.
   */
  relift(z0: ((lng: number, lat: number) => number) | null, from: number, budget: number): { next: number; changed: number } {
    let i = 0, changed = 0, read = 0;
    for (const p of this.all()) {
      if (i++ < from) continue;
      if (read >= budget) return { next: i - 1, changed };
      read++;
      const s = p.source, src = s.src;
      let moved = false;
      for (let t = 0; t < p.trees.length; t++) {
        const tr = p.trees[t], h = z0 ? z0(src.lng[tr], src.lat[tr]) + s.liftOffset : 0;
        if (Math.abs(h - p.z0[t]) > 0.001) { moved = true; break; }
      }
      if (!moved) continue;
      for (let t = 0; t < p.trees.length; t++) { const tr = p.trees[t]; p.z0[t] = z0 ? z0(src.lng[tr], src.lat[tr]) + s.liftOffset : 0; src.z0[tr] = p.z0[t]; }
      this.write(p, null, true);
      changed++; this.stats.relifted++;
    }
    return { next: -1, changed };
  }

  /** The resident cells in `need`'s cell range, cached until the range or the sources change (the frame sync's list). */
  private cand: { sig: string; list: Candidate[]; flat: Float64Array } | null = null;
  private sourcesVersion = 0;
  private candidates(need: Bounds): Candidate[] {
    const r = cellRange(need), sig = `${r.i0},${r.i1},${r.j0},${r.j1},${this.sourcesVersion}`;
    if (this.cand?.sig === sig) return this.cand.list;
    const list: Candidate[] = [];
    for (const s of this.sources.values()) {
      const bb = s.src.bbox;
      if (bb.east < need.west || bb.west > need.east || bb.north < need.south || bb.south > need.north) continue;
      const ri = cellRange({ west: Math.max(need.west, bb.west), east: Math.min(need.east, bb.east), south: Math.max(need.south, bb.south), north: Math.min(need.north, bb.north) });
      for (let i = Math.max(r.i0, ri.i0); i <= Math.min(r.i1, ri.i1); i++) for (let j = Math.max(r.j0, ri.j0); j <= Math.min(r.j1, ri.j1); j++) {
        const ck = cellKey(i, j), cell = s.cells.get(ck);
        if (cell) list.push({ s, ck, cell });
      }
    }
    // Nearest the box centre first (the order a per-sync cap cuts in); sorted once per range or source change.
    const ci = (r.i0 + r.i1) / 2, cj = (r.j0 + r.j1) / 2, d = (ck: number) => (Math.floor(ck / 2 ** 21) - HALF - ci) ** 2 + ((ck % 2 ** 21) - HALF - cj) ** 2;
    list.sort((a, b) => d(a.ck) - d(b.ck));
    // Their spheres, packed: x, y, z, radius.
    const flat = new Float64Array(4 * list.length);
    list.forEach((c, i) => { const p = c.cell.sphere; flat[4 * i] = p[0]; flat[4 * i + 1] = p[1]; flat[4 * i + 2] = p[2]; flat[4 * i + 3] = p[3]; });
    this.cand = { sig, list, flat };
    return list;
  }
  private batchOf(key: string): GroupBatch {
    let b = this.batches.get(key);
    if (!b) this.batches.set(key, b = new GroupBatch(key, this.withFades));
    return b;
  }
  private place(s: CellSource, ck: number, cell: CellEntry, z0: ((lng: number, lat: number) => number) | null, keep: ((lng: number, lat: number) => boolean) | null, fadeNow: number | null, band = 1, present: ReadonlySet<number> | null = null): void {
    const src = s.src;
    let trees = cell.trees;
    if (band < 1) { const rank = s.rank(); trees = trees.filter(t => rank[t] < band); }
    if (keep) trees = trees.filter(t => keep(src.lng[t], src.lat[t]));
    const p: Placement = { id: this.nextId++, source: s, cell: ck, trees, z0: new Float64Array(trees.length), leavingUntil: 0, entry: cell, band };
    for (let t = 0; t < trees.length; t++) { const tr = trees[t]; p.z0[t] = z0 ? z0(src.lng[tr], src.lat[tr]) + s.liftOffset : 0; src.z0[tr] = p.z0[t]; }
    let m = this.placed.get(s.id);
    if (!m) this.placed.set(s.id, m = new Map());
    m.set(ck, p);
    this.write(p, fadeNow, false, present);
  }
  /** Write `p`'s instances: appended (`inPlace` false, fading in from `fadeNow`) or over its own ranges (a re-lift). */
  private write(p: Placement, fadeNow: number | null, inPlace: boolean, present: ReadonlySet<number> | null = null): void {
    const s = p.source, src = s.src, cell = p.entry;
    const kept = p.trees.length === cell.trees.length ? null : new Set(p.trees);
    const widen = crownWiden(p.band);
    for (const { g: gi, k: ks } of cell.groups) {
      const g = src.groups[gi], sph = s.spheres[gi], b = this.batchOf(g.key), wf = widen !== 1 && isCrown(g.key) ? widen : 1;
      let count = 0;
      for (let q = 0; q < ks.length; q++) if (!kept || kept.has(g.tree[ks[q]])) count++;
      if (!count) continue;
      let at: number, seg: BatchSeg;
      if (inPlace) { const r = b.segOf(p.id); if (!r) continue; at = r.at; seg = r.seg; b.changed(p.id); } else { at = b.reserve(p.id, count); seg = b.segs[b.segs.length - 1]; }
      const at0 = at;
      for (let q = 0; q < ks.length; q++) {
        const k = ks[q], tr = g.tree[k];
        if (kept && !kept.has(tr)) continue;
        const z = src.z0[tr];
        b.matrices.set(g.matrices.subarray(16 * k, 16 * k + 16), 16 * at);
        lift(b.matrices, 16 * at, g, k, z);
        if (wf !== 1) { const o = 16 * at, mm = b.matrices; for (let c = 0; c < 2; c++) { mm[o + c] *= wf; mm[o + 4 + c] *= wf; mm[o + 8 + c] *= wf; } }
        b.colours[3 * at] = g.colours[3 * k]; b.colours[3 * at + 1] = g.colours[3 * k + 1]; b.colours[3 * at + 2] = g.colours[3 * k + 2];
        b.spheres[4 * at] = sph[4 * k]; b.spheres[4 * at + 1] = sph[4 * k + 1]; b.spheres[4 * at + 2] = sph[4 * k + 2] + z; b.spheres[4 * at + 3] = sph[4 * k + 3] * wf;
        if (b.fades && !inPlace) b.fades[at] = present?.has(tr) ? 0 : fadeNow ?? 0;
        at++;
      }
      b.bound(seg, at0);
    }
  }
  private fadeOut(p: Placement, fadeNow: number, until: number): void {
    p.leavingUntil = until; this.leavingCount++; this.nextLeaveAt = Math.min(this.nextLeaveAt, until);
    for (const b of this.batches.values()) {
      const r = b.rangeOf(p.id);
      if (!r || !b.fades) continue;
      b.fades.fill(-fadeNow, r.at, r.at + r.count);
      b.changed(p.id);
    }
  }
  private unplaceNow(ids: Set<number>, gone: readonly Placement[]): void {
    for (const p of gone) { this.placed.get(p.source.id)?.delete(p.cell); if (p.leavingUntil) this.leavingCount--; }
    for (const b of this.batches.values()) b.removeMany(ids);
  }
}

/**
 * One group batch drawn as an instanced mesh: the visible mesh holds the instances whose sphere meets the view (the
 * InstanceCull algorithm: a margin, re-chosen when one is missing, the batch changed, or the kept set is bloated); the
 * shadow twin draws the batch's full arrays on the shadow-only layer. THREE injected. Exposes InstanceCull's shape
 * (`mesh`, `shadow`, `stats`, `update`) so the layer's per-frame cull loop drives it unchanged.
 */
export class BatchCull {
  mesh: any;
  shadow: any = null;
  readonly stats: CullStats = { instances: 0, kept: 0, needed: 0, uploads: 0 };
  private keptFlags = new Uint8Array(0);
  private keptCount = -1;
  private shrinkAt = 0;
  private seenVersion = -1;
  private seenGeneration = -1;
  /**
   * Lane tree-reach (`?treesSegCull=0`: every instance tested, as before): each placement's segment is tested first; a
   * segment wholly outside the view skips its instances, one wholly inside keeps them all (one block copy). The kept set
   * is the per-instance test's, exactly: a segment's sphere holds each of its instance spheres.
   */
  bySegment = true;
  /** The view the kept set was last proved for with CULL_SLACK_M to spare: while the view stays within it, nothing is tested. */
  readonly rest = new ViewRest();
  /**
   * More meshes for one batch (trees/treeReach.ts): `levels[0]` is `mesh`, the others are its children (added, removed and
   * disposed with it). Each holds the trees its band may draw until the eye has moved LOD_SLACK_M; the material blends
   * by the exact distance, so a tree near a line is in two of them.
   */
  levels: any[] = [];
  get far(): any { return this.levels[1] ?? null; }
  private readonly lodEye = { x: NaN, y: NaN, z: NaN };
  private lodBands: number[] = [];
  private lodShadowM = NaN;
  private shadowMatrices: Float32Array | null = null;
  constructor(private readonly THREE: any, readonly batch: GroupBatch, private readonly make: (cap: number, fades: Float32Array | null) => any, private readonly castShadow: boolean, private shadowGeometry: any, private readonly lod: BatchLod | null = null) {
    this.mesh = null;
    this.rebuildMeshes();
  }
  /** Meshes sized to the batch's capacity (on creation and when the batch grew). Returns the meshes replaced. */
  rebuildMeshes(): any[] {
    const old = [this.mesh, this.shadow].filter(Boolean), b = this.batch, T = this.THREE;
    this.mesh = this.make(b.cap, b.fades ? new Float32Array(b.cap) : null);
    this.mesh.count = 0;
    this.mesh.instanceMatrix.setUsage?.(T.DynamicDrawUsage);
    if (!this.mesh.instanceColor) this.mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(3 * b.cap), 3);
    this.mesh.instanceColor.setUsage?.(T.DynamicDrawUsage);
    this.mesh.geometry.attributes.treeFade?.setUsage?.(T.DynamicDrawUsage);
    this.mesh.frustumCulled = false; this.mesh.userData.groupKey = b.key; this.mesh.userData.treeCells = true;
    this.levels = [this.mesh]; this.lodEye.x = NaN; this.lodShadowM = NaN;
    for (const make of this.lod?.make ?? []) {
      const far = make(b.cap, b.fades ? new Float32Array(b.cap) : null), release = this.lod!.release;
      this.levels.push(far);
      far.count = 0; far.instanceMatrix.setUsage?.(T.DynamicDrawUsage); far.instanceColor.setUsage?.(T.DynamicDrawUsage); far.geometry.attributes.treeFade?.setUsage?.(T.DynamicDrawUsage);
      far.frustumCulled = false; far.castShadow = false; far.userData.groupKey = b.key; far.userData.treeCells = true; far.userData.treeFar = true;
      this.mesh.add(far);
      this.mesh.addEventListener('dispose', () => { far.dispose(); release?.(far); });
    }
    this.shadow = null;
    if (this.castShadow) {
      const twin = new T.InstancedMesh(this.shadowGeometry, this.lod?.shadowMaterial ?? this.mesh.material, b.cap);
      // With levels, only the trees near enough to cast one (fill).
      this.shadowMatrices = this.lod ? new Float32Array(16 * b.cap) : null;
      twin.instanceMatrix = new T.InstancedBufferAttribute(this.shadowMatrices ?? b.matrices, 16);
      twin.instanceMatrix.setUsage?.(T.DynamicDrawUsage);
      twin.count = this.lod ? 0 : b.n;
      twin.frustumCulled = false; twin.castShadow = true; twin.receiveShadow = false;
      twin.layers.set(SHADOW_ONLY_LAYER);
      twin.name = `trees/${b.key}/shadow`; twin.userData.shadowTwin = true;
      this.shadow = twin;
      this.mesh.castShadow = false;
    }
    this.keptFlags = new Uint8Array(b.cap); this.keptCount = -1; this.seenVersion = -1; this.seenGeneration = b.generation;
    return old;
  }
  /**
   * The crown detail step (lane hitch-street-trees): the same instances drawn with other geometry. The meshes, their
   * instance buffers and the cull's kept set stay as they are (nothing reallocated, nothing re-uploaded); `geometry`
   * is the visible mesh's (a fade geometry carrying the old one's `treeFade` attribute), `shadowGeometry` the twin's.
   * Returns the visible mesh's previous geometry, for the caller to release.
   */
  swapGeometry(geometry: any, shadowGeometry: any): any {
    const old = this.mesh.geometry;
    this.mesh.geometry = geometry;
    this.shadowGeometry = shadowGeometry;
    if (this.shadow) this.shadow.geometry = shadowGeometry;
    return old;
  }
  /** Meshes to swap in the scene when the batch grew since the last call (old, new), else null. */
  regrown(): { old: any[]; now: any[] } | null {
    if (this.batch.generation === this.seenGeneration) return null;
    const old = this.rebuildMeshes();
    return { old, now: [this.mesh, this.shadow].filter(Boolean) };
  }
  update(clipFromLocal: any, frustum = new this.THREE.Frustum(), now = performance.now(), eye: { x: number; y: number; z: number } | null = null): boolean {
    const b = this.batch, n = b.n, s = b.spheres;
    this.stats.instances = n;
    const changed = b.version !== this.seenVersion;
    if (changed && this.shadow && !(this.lod && eye)) {
      const from = b.takeDirty();
      this.shadow.count = n;
      const a = this.shadow.instanceMatrix;
      a.clearUpdateRanges?.();
      if (n > from) a.addUpdateRange?.(16 * from, 16 * (n - from));
      if (n > from) a.needsUpdate = true;
    } else if (changed) b.takeDirty();
    frustum.setFromProjectionMatrix(clipFromLocal);
    const planes = frustum.planes, lod = eye ? this.lod : null, segs = this.bySegment || lod ? b.segs : null, flags = this.keptFlags;
    let needed = 0, missing = false;
    if (lod && !(Math.hypot(eye!.x - this.lodEye.x, eye!.y - this.lodEye.y, eye!.z - this.lodEye.z) <= LOD_SLACK_M && Math.abs(lod.shadowM() - this.lodShadowM) <= LOD_SLACK_M / 2 && lod.bands.every((b, i) => b.every((v, q) => Math.abs(v - this.lodBands[4 * i + q]) <= Math.max(LOD_SLACK_M / 2, Math.abs(v) * 0.02))))) missing = true;
    if (!changed && !missing && this.keptCount >= 0 && this.rest.holds(planes, now)) return false;
    if (segs) {
      let at = 0;
      for (const sg of segs) {
        const end = at + sg.count, c = segSide(planes, sg, 0);
        if (c > 0) { needed += sg.count; if (!missing) for (let i = at; i < end; i++) if (!flags[i]) { missing = true; break; } }
        else if (c === 0) for (let i = at; i < end; i++) {
          if (!meets(planes, s[4 * i], s[4 * i + 1], s[4 * i + 2], s[4 * i + 3])) continue;
          needed++;
          if (!flags[i]) missing = true;
        }
        at = end;
      }
    } else for (let i = 0; i < n; i++) {
      if (!meets(planes, s[4 * i], s[4 * i + 1], s[4 * i + 2], s[4 * i + 3])) continue;
      needed++;
      if (!flags[i]) missing = true;
    }
    this.stats.needed = needed;
    const bloated = this.keptCount > CULL_SHRINK * Math.max(needed, 16) && now - this.shrinkAt > 1000;
    if (this.keptCount >= 0 && !missing && !bloated && !changed) {
      this.rest.set(planes, segs && this.keepsWithin(planes, segs, CULL_SLACK_M) ? segs : null, CULL_SLACK_M, now);
      return false;
    }
    this.seenVersion = b.version;
    this.shrinkAt = now;
    const m = this.mesh.instanceMatrix.array as Float32Array, c = this.mesh.instanceColor.array as Float32Array;
    const fa = this.mesh.geometry.attributes.treeFade as any, f = fa ? (fa.array as Float32Array) : null;
    if (lod) { this.fill(planes, eye!); this.rest.set(planes, segs, CULL_MARGIN, now); return true; }
    let k = 0;
    const one = (i: number) => {
      const keep = meets(planes, s[4 * i], s[4 * i + 1], s[4 * i + 2], s[4 * i + 3] + CULL_MARGIN);
      flags[i] = keep ? 1 : 0;
      if (!keep) return;
      m.set(b.matrices.subarray(16 * i, 16 * i + 16), 16 * k);
      c[3 * k] = b.colours[3 * i]; c[3 * k + 1] = b.colours[3 * i + 1]; c[3 * k + 2] = b.colours[3 * i + 2];
      if (f && b.fades) f[k] = b.fades[i];
      k++;
    };
    if (segs) {
      let at = 0;
      for (const sg of segs) {
        const end = at + sg.count, side = segSide(planes, sg, CULL_MARGIN);
        if (side < 0) flags.fill(0, at, end);
        else if (side > 0) {
          flags.fill(1, at, end);
          m.set(b.matrices.subarray(16 * at, 16 * end), 16 * k);
          c.set(b.colours.subarray(3 * at, 3 * end), 3 * k);
          if (f && b.fades) f.set(b.fades.subarray(at, end), k);
          k += sg.count;
        } else for (let i = at; i < end; i++) one(i);
        at = end;
      }
    } else for (let i = 0; i < n; i++) one(i);
    this.rest.set(planes, segs, CULL_MARGIN, now);
    this.keptCount = k; this.mesh.count = k; this.stats.kept = k; this.stats.uploads++;
    upload(this.mesh.instanceMatrix, k * 16);
    upload(this.mesh.instanceColor, k * 3);
    if (fa) upload(fa, k);
    return true;
  }
  /** Whether the kept set holds every instance the view grown by `slack` meets. */
  private keepsWithin(planes: any[], segs: readonly BatchSeg[], slack: number): boolean {
    const s = this.batch.spheres, flags = this.keptFlags;
    let at = 0;
    for (const sg of segs) {
      const end = at + sg.count, side = segSide(planes, sg, slack);
      if (side >= 0) for (let i = at; i < end; i++) if (!flags[i] && (side > 0 || meets(planes, s[4 * i], s[4 * i + 1], s[4 * i + 2], s[4 * i + 3] + slack))) return false;
      at = end;
    }
    return true;
  }
  /** The kept instances shared out between the levels by distance, and the shadow twin's trees. */
  private fill(planes: any[], eye: { x: number; y: number; z: number }): void {
    const b = this.batch, s = b.spheres, flags = this.keptFlags, src = b.matrices, lod = this.lod!, reach = lod.bands[lod.bands.length - 1][3];
    const to = this.levels.map((mesh, i) => ({ mesh, m: mesh.instanceMatrix.array as Float32Array, c: mesh.instanceColor.array as Float32Array, f: (mesh.geometry.attributes.treeFade?.array ?? null) as Float32Array | null, from: lod.bands[i][0] - LOD_SLACK_M, till: lod.bands[i][3] + LOD_SLACK_M, k: 0 }));
    const shadowM = lod.shadowM(), cast = this.shadowMatrices, castTo = shadowM + LOD_SLACK_M;
    let at = 0, casting = 0, kept = 0;
    for (const sg of b.segs) {
      const end = at + sg.count, off = sg.r < 0 ? 0 : Math.hypot(sg.cx - eye.x, sg.cy - eye.y, sg.cz - eye.z) - sg.r;
      const offHoriz = sg.r < 0 ? 0 : Math.hypot(sg.cx - eye.x, sg.cy - eye.y) - sg.r;
      const side = segSide(planes, sg, CULL_MARGIN), beyond = off > reach + LOD_SLACK_M;
      if (beyond && offHoriz > castTo) { flags.fill(1, at, end); kept += sg.count; at = end; continue; }
      for (let i = at; i < end; i++) {
        const o = 16 * i, dx = src[o + 12] - eye.x, dy = src[o + 13] - eye.y, dz = src[o + 14] - eye.z, dHorizSq = dx * dx + dy * dy, d = Math.sqrt(dHorizSq + dz * dz);
        if (cast && dHorizSq < castTo * castTo) { for (let q = 0; q < 16; q++) cast[16 * casting + q] = src[o + q]; casting++; }
        const keep = side > 0 || (side === 0 && meets(planes, s[4 * i], s[4 * i + 1], s[4 * i + 2], s[4 * i + 3] + CULL_MARGIN));
        flags[i] = keep ? 1 : 0;
        if (!keep) continue;
        kept++;
        for (const l of to) {
          if (d < l.from || d > l.till) continue;
          for (let q = 0; q < 16; q++) l.m[16 * l.k + q] = src[o + q];
          for (let q = 0; q < 3; q++) l.c[3 * l.k + q] = b.colours[3 * i + q];
          if (l.f && b.fades) l.f[l.k] = b.fades[i];
          l.k++;
        }
      }
      at = end;
    }
    this.lodEye.x = eye.x; this.lodEye.y = eye.y; this.lodEye.z = eye.z; this.lodBands = lod.bands.flat(); this.lodShadowM = shadowM;
    this.keptCount = this.stats.kept = kept; this.stats.uploads++;
    for (const { mesh, k } of to) {
      mesh.count = k; upload(mesh.instanceMatrix, k * 16); upload(mesh.instanceColor, k * 3);
      if (mesh.geometry.attributes.treeFade) upload(mesh.geometry.attributes.treeFade, k);
    }
    if (cast) { this.shadow.count = casting; upload(this.shadow.instanceMatrix, casting * 16); }
  }
}
/** The level meshes after the first, each level's band (live: the reach grows from the air), and how far trees cast shadows. */
export type BatchLod = { make: ((cap: number, fades: Float32Array | null) => any)[]; bands: readonly Band[]; shadowM: () => number; release?: (mesh: any) => void; shadowMaterial?: any };

/** What a kept set must have to spare before the cull stops testing it, metres. Half the margin it is chosen with. */
export const CULL_SLACK_M = CULL_MARGIN / 2;
/** However still the view, the kept set is tested again after this long (it may have grown far bigger than needed). */
export const CULL_REST_MS = 1000;

/**
 * A view a kept set was proved for with some metres to spare, and how far later views may move from it. Every frame of a
 * ride tested thousands of instances only to find the set still good. A plane's distance to any point of the batch
 * differs from the proved view's by at most `|n - n0| R + |(n - n0) C + d - d0|` over the ball (C, R) that holds the
 * batch; while that is within the spare metres for all six planes, no instance can be missing.
 */
export class ViewRest {
  private readonly planes = new Float64Array(24);
  private cx = 0; private cy = 0; private cz = 0; private r = 0;
  private slack = 0;
  private until = -Infinity;
  /** `segs` null: nothing is proved. */
  set(planes: any[], segs: readonly BatchSeg[] | null, slack: number, now: number): void {
    this.until = -Infinity;
    if (!segs || !segs.length) return;
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    for (const g of segs) {
      if (!(g.r >= 0)) return;
      x0 = Math.min(x0, g.cx - g.r); y0 = Math.min(y0, g.cy - g.r); z0 = Math.min(z0, g.cz - g.r);
      x1 = Math.max(x1, g.cx + g.r); y1 = Math.max(y1, g.cy + g.r); z1 = Math.max(z1, g.cz + g.r);
    }
    this.cx = (x0 + x1) / 2; this.cy = (y0 + y1) / 2; this.cz = (z0 + z1) / 2; this.r = Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2;
    for (let p = 0; p < 6; p++) { const n = planes[p].normal; this.planes[4 * p] = n.x; this.planes[4 * p + 1] = n.y; this.planes[4 * p + 2] = n.z; this.planes[4 * p + 3] = planes[p].constant; }
    this.slack = slack; this.until = now + CULL_REST_MS;
  }
  holds(planes: any[], now: number): boolean {
    if (!(now < this.until)) return false;
    const q = this.planes;
    for (let p = 0; p < 6; p++) {
      const n = planes[p].normal, dx = n.x - q[4 * p], dy = n.y - q[4 * p + 1], dz = n.z - q[4 * p + 2];
      const gain = dx * this.cx + dy * this.cy + dz * this.cz + planes[p].constant - q[4 * p + 3] + Math.sqrt(dx * dx + dy * dy + dz * dz) * this.r;
      if (!(gain <= this.slack - 1e-3)) return false;
    }
    return true;
  }
}
/** The levels are shared out again once the eye has moved this far; until then each holds that much more than its band.
 * 6 m, not 8: 2 % fewer triangles over a ride, and a peak that does not hang on which tile came first (check:tree-pops). */
export const LOD_SLACK_M = 6;

/**
 * Where segment `sg`'s sphere lies against the view grown by `margin`: -1 wholly outside (no instance sphere meets it),
 * 1 wholly inside (every instance sphere does), 0 either or unbounded (test each instance). `meets` semantics.
 */
export function segSide(planes: any[], sg: BatchSeg, margin: number): -1 | 0 | 1 {
  if (!(sg.r >= 0)) return 0;
  let inside = true;
  for (let p = 0; p < 6; p++) {
    const pl = planes[p], nrm = pl.normal, d = nrm.x * sg.cx + nrm.y * sg.cy + nrm.z * sg.cz + pl.constant;
    if (d < -(sg.r + margin)) return -1;
    if (d < sg.r - margin) inside = false;
  }
  return inside ? 1 : 0;
}

function upload(attribute: any, count: number): void {
  attribute.clearUpdateRanges?.();
  if (count > 0) attribute.addUpdateRange?.(0, count);
  attribute.needsUpdate = true;
}

/**
 * `?treesTiles=0` (or `window.__canalRecallTreesTiles = false`) turns the street-level cells off: the rebuild path as
 * before (trees-street lane). Default on. Tolerates a non-browser global.
 */
export const TREES_TILES_DEFAULT = true;
export function treesTilesFlag(search?: string, w: any = globalThis): boolean {
  try {
    const g = w as { __canalRecallTreesTiles?: boolean | string; location?: { search?: string } };
    const m = /[?&]treesTiles=([^&]*)/.exec(search ?? g.location?.search ?? '');
    const asked = g.__canalRecallTreesTiles ?? (m ? m[1] : null);
    if (asked === true || asked === '1' || asked === 'true' || asked === 'on') return true;
    if (asked === false || asked === '0' || asked === 'false' || asked === 'off') return false;
    return TREES_TILES_DEFAULT;
  } catch { return TREES_TILES_DEFAULT; }
}

/**
 * `?treesAerialCells=0` (or `window.__canalRecallTreesAerialCells = false`): from the air the whole-rebuild path as before
 * (lane hitch-aerial-trees 2026-11-30). Default on: the cells serve the air too, so crossing the aerial threshold swaps
 * nothing (David's ride 3: "all the trees sometimes disappear at once") and a tile, the ground or a view step from the
 * air never rebuilds every tree (ride 3: tree-rebuild 16 % of long-frame time from the air, 48-88 ms rebuilds).
 */
export const TREES_AERIAL_CELLS_DEFAULT = true;
export function treesAerialCellsFlag(search?: string, w: any = globalThis): boolean {
  try {
    const g = w as { __canalRecallTreesAerialCells?: boolean | string; location?: { search?: string } };
    const m = /[?&]treesAerialCells=([^&]*)/.exec(search ?? g.location?.search ?? '');
    const asked = g.__canalRecallTreesAerialCells ?? (m ? m[1] : null);
    if (asked === true || asked === '1' || asked === 'true' || asked === 'on') return true;
    if (asked === false || asked === '0' || asked === 'false' || asked === 'off') return false;
    return TREES_AERIAL_CELLS_DEFAULT;
  } catch { return TREES_AERIAL_CELLS_DEFAULT; }
}
