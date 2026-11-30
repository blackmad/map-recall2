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

/** Cell side, metres. */
export const TREE_CELL_M = 48;
/** A cell is placed when it meets the view box grown by this (the crown margin is already in the view box). */
export const PLACE_PAD_M = 64;
/** A placed cell is evicted once it no longer meets the view box grown by this (hysteresis). */
export const DROP_PAD_M = 128;
/** Within those boxes a cell is placed when its sphere is within this of the view frustum, evicted beyond FRUSTUM_DROP_M. */
export const FRUSTUM_PLACE_M = 24;
export const FRUSTUM_DROP_M = 64;
/**
 * Trees placed by one frame's sync at most (lane hitch-aerial-trees, 2026-11-30): from the air a turn or a climb brings
 * whole tiles of cells into view at once; the rest are placed on the next frames, nearest the view centre first. A sync
 * right after a reset is not held to it (the reset's set goes back in one frame, as it stood).
 */
export const PLACE_TREES_PER_SYNC = 1500;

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
  /** Placement ids in order, with their instance counts. */
  readonly segs: { owner: number; count: number }[] = [];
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
    this.segs.push({ owner, count }); this.n += count;
    this.touched(at);
    return at;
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
    const keep: { owner: number; count: number }[] = [];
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

type Placement = { id: number; source: CellSource; cell: number; trees: Uint32Array; z0: Float64Array; leavingUntil: number };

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
  readonly stats = { placed: 0, evicted: 0, relifted: 0, resets: 0 };
  constructor(readonly withFades: boolean) {}

  /** Placed trees (not leaving), and placed rose bushes, by source kind. */
  counts(isRose: (s: CellSource) => boolean): { trees: number; roses: number; cells: number } {
    let trees = 0, roses = 0, cells = 0;
    for (const p of this.all()) { if (p.leavingUntil) continue; cells++; if (isRose(p.source)) roses += p.trees.length; else trees += p.trees.length; }
    return { trees, roses, cells };
  }
  get instances(): number { let n = 0; for (const b of this.batches.values()) n += b.n; return n; }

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
    maxTrees = Infinity): { placed: number; evicted: number; more: boolean } {
    let placed = 0, evicted = 0, trees = 0, more = false;
    const seen = (c: CellEntry, m: number) => !frustum || (c.sphere[3] >= 0 && meets(frustum.planes, c.sphere[0], c.sphere[1], c.sphere[2], c.sphere[3] + m));
    for (const { s, ck, cell } of this.candidates(need)) {
      const have = this.placed.get(s.id)?.get(ck);
      if (have && !have.leavingUntil) continue;
      if (!seen(cell, frustum ? frustum.margins[0] : 0)) continue;
      if (trees >= maxTrees) { more = true; break; }
      if (have) this.unplaceNow(new Set([have.id]), [have]);
      this.place(s, ck, cell, z0, keep, fadeNow);
      placed++; trees += cell.trees.length;
    }
    if (!evict) { this.stats.placed += placed; return { placed, evicted, more }; }
    const keepR = cellRange(keepBox);
    let out: Set<number> | null = null, keys: Placement[] | null = null;
    for (const p of this.all()) {
      if (p.leavingUntil) continue;
      const i = Math.floor(p.cell / 2 ** 21) - HALF, j = (p.cell % 2 ** 21) - HALF;
      if (i >= keepR.i0 && i <= keepR.i1 && j >= keepR.j0 && j <= keepR.j1 && seen(p.source.cells.get(p.cell)!, frustum ? frustum.margins[1] : 0)) continue;
      if (fadeNow != null) { this.fadeOut(p, fadeNow, nowMs + fadeMs); evicted++; continue; }
      (out ??= new Set()).add(p.id); (keys ??= []).push(p); evicted++;
    }
    if (out && keys) this.unplaceNow(out, keys);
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
  private cand: { sig: string; list: { s: CellSource; ck: number; cell: CellEntry }[] } | null = null;
  private sourcesVersion = 0;
  private candidates(need: Bounds): { s: CellSource; ck: number; cell: CellEntry }[] {
    const r = cellRange(need), sig = `${r.i0},${r.i1},${r.j0},${r.j1},${this.sourcesVersion}`;
    if (this.cand?.sig === sig) return this.cand.list;
    const list: { s: CellSource; ck: number; cell: CellEntry }[] = [];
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
    this.cand = { sig, list };
    return list;
  }
  private batchOf(key: string): GroupBatch {
    let b = this.batches.get(key);
    if (!b) this.batches.set(key, b = new GroupBatch(key, this.withFades));
    return b;
  }
  private place(s: CellSource, ck: number, cell: CellEntry, z0: ((lng: number, lat: number) => number) | null, keep: ((lng: number, lat: number) => boolean) | null, fadeNow: number | null): void {
    const src = s.src;
    let trees = cell.trees;
    if (keep) trees = trees.filter(t => keep(src.lng[t], src.lat[t]));
    const p: Placement = { id: this.nextId++, source: s, cell: ck, trees, z0: new Float64Array(trees.length), leavingUntil: 0 };
    for (let t = 0; t < trees.length; t++) { const tr = trees[t]; p.z0[t] = z0 ? z0(src.lng[tr], src.lat[tr]) + s.liftOffset : 0; src.z0[tr] = p.z0[t]; }
    let m = this.placed.get(s.id);
    if (!m) this.placed.set(s.id, m = new Map());
    m.set(ck, p);
    this.write(p, fadeNow, false);
  }
  /** Write `p`'s instances: appended (`inPlace` false, fading in from `fadeNow`) or over its own ranges (a re-lift). */
  private write(p: Placement, fadeNow: number | null, inPlace: boolean): void {
    const s = p.source, src = s.src, cell = s.cells.get(p.cell)!;
    const kept = p.trees.length === cell.trees.length ? null : new Set(p.trees);
    for (const { g: gi, k: ks } of cell.groups) {
      const g = src.groups[gi], sph = s.spheres[gi], b = this.batchOf(g.key);
      let count = 0;
      for (let q = 0; q < ks.length; q++) if (!kept || kept.has(g.tree[ks[q]])) count++;
      if (!count) continue;
      let at: number;
      if (inPlace) { const r = b.rangeOf(p.id); if (!r) continue; at = r.at; b.changed(p.id); } else at = b.reserve(p.id, count);
      for (let q = 0; q < ks.length; q++) {
        const k = ks[q], tr = g.tree[k];
        if (kept && !kept.has(tr)) continue;
        const z = src.z0[tr];
        b.matrices.set(g.matrices.subarray(16 * k, 16 * k + 16), 16 * at);
        lift(b.matrices, 16 * at, g, k, z);
        b.colours[3 * at] = g.colours[3 * k]; b.colours[3 * at + 1] = g.colours[3 * k + 1]; b.colours[3 * at + 2] = g.colours[3 * k + 2];
        b.spheres[4 * at] = sph[4 * k]; b.spheres[4 * at + 1] = sph[4 * k + 1]; b.spheres[4 * at + 2] = sph[4 * k + 2] + z; b.spheres[4 * at + 3] = sph[4 * k + 3];
        if (b.fades && !inPlace) b.fades[at] = fadeNow ?? 0;
        at++;
      }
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
  constructor(private readonly THREE: any, readonly batch: GroupBatch, private readonly make: (cap: number, fades: Float32Array | null) => any, private readonly castShadow: boolean, private shadowGeometry: any) {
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
    this.shadow = null;
    if (this.castShadow) {
      const twin = new T.InstancedMesh(this.shadowGeometry, this.mesh.material, b.cap);
      twin.instanceMatrix = new T.InstancedBufferAttribute(b.matrices, 16);
      twin.instanceMatrix.setUsage?.(T.DynamicDrawUsage);
      twin.count = b.n;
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
  update(clipFromLocal: any, frustum = new this.THREE.Frustum(), now = performance.now()): boolean {
    const b = this.batch, n = b.n, s = b.spheres;
    this.stats.instances = n;
    const changed = b.version !== this.seenVersion;
    if (changed && this.shadow) {
      const from = b.takeDirty();
      this.shadow.count = n;
      const a = this.shadow.instanceMatrix;
      a.clearUpdateRanges?.();
      if (n > from) a.addUpdateRange?.(16 * from, 16 * (n - from));
      if (n > from) a.needsUpdate = true;
    } else if (changed) b.takeDirty();
    frustum.setFromProjectionMatrix(clipFromLocal);
    const planes = frustum.planes;
    let needed = 0, missing = false;
    for (let i = 0; i < n; i++) {
      if (!meets(planes, s[4 * i], s[4 * i + 1], s[4 * i + 2], s[4 * i + 3])) continue;
      needed++;
      if (!this.keptFlags[i]) missing = true;
    }
    this.stats.needed = needed;
    const bloated = this.keptCount > CULL_SHRINK * Math.max(needed, 16) && now - this.shrinkAt > 1000;
    if (this.keptCount >= 0 && !missing && !bloated && !changed) return false;
    this.seenVersion = b.version;
    this.shrinkAt = now;
    const m = this.mesh.instanceMatrix.array as Float32Array, c = this.mesh.instanceColor.array as Float32Array;
    const fa = this.mesh.geometry.attributes.treeFade as any, f = fa ? (fa.array as Float32Array) : null;
    let k = 0;
    for (let i = 0; i < n; i++) {
      const keep = meets(planes, s[4 * i], s[4 * i + 1], s[4 * i + 2], s[4 * i + 3] + CULL_MARGIN);
      this.keptFlags[i] = keep ? 1 : 0;
      if (!keep) continue;
      m.set(b.matrices.subarray(16 * i, 16 * i + 16), 16 * k);
      c[3 * k] = b.colours[3 * i]; c[3 * k + 1] = b.colours[3 * i + 1]; c[3 * k + 2] = b.colours[3 * i + 2];
      if (f && b.fades) f[k] = b.fades[i];
      k++;
    }
    this.keptCount = k; this.mesh.count = k; this.stats.kept = k; this.stats.uploads++;
    upload(this.mesh.instanceMatrix, k * 16);
    upload(this.mesh.instanceColor, k * 3);
    if (fa) upload(fa, k);
    return true;
  }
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
