// The building-tile publish, proportional to what changed (lane hitch-tiles-publish, 2026-11-30).
//
// David's second recorded ride (docs/handoffs/hitch-ranking-ride2-20261130.md) put the building-tile publish first among
// the causes of long frames: `ThreeBuildings.setFeaturesNow` regrouped the whole resident city (~20-36 k buildings) on
// every tile flush and every detail-centre move (median 10.6 ms, ~95 calls a minute), and the streamer re-mapped and
// re-scanned the whole resident list in its own animation-frame callback.
//
// The resident list is a concatenation of whole tiles in key order (buildingTileSource.ts `collection`). The streamer
// now hands the facade layer those tiles alongside the flat list (`withSegments`), and the facade layer groups each
// tile once and reuses it (`SegmentedGrouper`) until something that tile's grouping read changes: the baked coarse
// cells it touches or the houseboat ids. A moved detail block only picks which of a tile's near lists join. Merged groups keep the old order and the old
// contents exactly; a group whose parts did not change keeps its array, so the chunk diff after it is an identity test.
//
// `?tilesPublish=0` (or `globalThis.__canalRecallTilesPublish = false`) restores the whole-set path on both sides.

/** Non-enumerable side channel on a flat feature list: the tile arrays it is the in-order concatenation of. */
const SEGMENTS = Symbol.for('canalRecall.featureSegments');

/** Whether the proportional publish is on (default on). */
export function tilesPublishEnabled(): boolean {
  try {
    const g = globalThis as { __canalRecallTilesPublish?: boolean; location?: { search?: string } };
    if (g.__canalRecallTilesPublish === false) return false;
    return new URLSearchParams(g.location?.search ?? '').get('tilesPublish') !== '0';
  } catch { return true; }
}

/** Tag `flat` as the concatenation of `segments` (in order). Returns `flat`. */
export function withSegments<T>(flat: T[], segments: readonly (readonly T[])[]): T[] {
  Object.defineProperty(flat, SEGMENTS, { value: segments, enumerable: false, configurable: true });
  return flat;
}

/** The segments `flat` was tagged with, when they still add up to it (a caller may have copied or edited the list). */
export function segmentsOf<T>(flat: readonly T[] | null | undefined): readonly (readonly T[])[] | null {
  const segments = (flat as { [SEGMENTS]?: readonly (readonly T[])[] } | null | undefined)?.[SEGMENTS];
  if (!segments) return null;
  let n = 0;
  for (const s of segments) n += s.length;
  return n === flat!.length ? segments : null;
}

/** Concatenate `segments` into one tagged flat list. */
export function joinSegments<T>(segments: readonly (readonly T[])[]): T[] {
  let n = 0;
  for (const s of segments) n += s.length;
  const flat = new Array<T>(n);
  let i = 0;
  for (const s of segments) for (let j = 0; j < s.length; j++) flat[i++] = s[j];
  return withSegments(flat, segments);
}

/**
 * Features that are in `next` and not in `previous`, then those in `previous` and not in `next` (the old
 * `changedBoxes` order), computed from the segments that differ. Null when either list carries no segments.
 */
export function changedBySegments<T>(previous: readonly T[], next: readonly T[]): T[] | null {
  const before = segmentsOf(previous), after = segmentsOf(next);
  if (!before || !after) return null;
  const was = new Set(before), is = new Set(after);
  const added: T[] = [], removed: T[] = [];
  for (const s of after) if (!was.has(s)) for (const f of s) added.push(f);
  for (const s of before) if (!is.has(s)) for (const f of s) removed.push(f);
  if (!added.length || !removed.length) return added.length ? added : removed;
  const addedSet = new Set(added), removedSet = new Set(removed);
  const out: T[] = [];
  for (const f of added) if (!removedSet.has(f)) out.push(f);
  for (const f of removed) if (!addedSet.has(f)) out.push(f);
  return out;
}

/** What the grouping reads off one feature (ThreeBuildings.groupOf). */
export interface GroupInfoLike { id: string; kit: boolean; tile: string | null; coarse: string | null; near: string; nearKey: string; extrasKey: string; cell: string | null }

/** The inputs of one grouping pass besides the features. */
export interface GroupingInputs {
  /** Detail (near) tiles: a building in one also joins `near:` and `extras:` of its tile. */
  detailTiles: ReadonlySet<string>;
  /** Ids that never group (kit-hidden). */
  hidden: ReadonlySet<string>;
  /** Houseboat ids (never group); compared by identity. */
  boatIds: ReadonlySet<string>;
  /** Tiles that carry a houseboat chunk. */
  boatTiles: ReadonlySet<string> | ReadonlyMap<string, unknown>;
  /** The baked coarse gate when it applies (photo look), else null. */
  gate: { plan(cells: ReadonlySet<string>): void; covers(cell: string): boolean } | null;
}

/** One grouping pass's output, as ThreeBuildings.setFeaturesNow builds it. */
export interface Grouping<T> {
  /** Chunk key -> its buildings, in the old insertion order (groups, then the kit key, then boat keys). */
  groups: Map<string, T[]>;
  /** Baked cell -> its resident buildings (picking and the answer footprint read these). */
  bakedSources: Map<string, T[]>;
}

/** The whole-set grouping, exactly as ThreeBuildings did it before (kept for `?tilesPublish=0` and as the test oracle). */
export function groupWhole<T>(features: readonly T[], info: (f: T) => GroupInfoLike, inputs: GroupingInputs, kitKey: string, boatPrefix: string, boatSource: T[]): Grouping<T> {
  const groups = new Map<string, T[]>();
  const kitSharded = kitKey.endsWith(':');
  const kitParts: T[] = [];
  const kitByTile = new Map<string, T[]>();
  const bakedSources = new Map<string, T[]>();
  const push = (m: Map<string, T[]>, k: string, f: T) => { const l = m.get(k); if (l) l.push(f); else m.set(k, [f]); };
  const gate = inputs.gate;
  if (gate) {
    const cells = new Set<string>();
    for (const f of features) { const g = info(f); if (g.cell !== null && !inputs.hidden.has(g.id)) cells.add(g.cell); }
    gate.plan(cells);
  }
  for (const f of features) {
    const g = info(f);
    if (g.kit) {
      if (kitSharded) push(kitByTile, kitKey + (g.tile ?? 'other'), f);
      else kitParts.push(f);
    }
    if (inputs.hidden.has(g.id) || inputs.boatIds.has(g.id) || g.coarse === null) continue;
    if (gate && g.cell !== null && gate.covers(g.cell)) push(bakedSources, g.cell, f);
    else push(groups, g.coarse, f);
    if (inputs.detailTiles.has(g.near)) { push(groups, g.nearKey, f); push(groups, g.extrasKey, f); }
  }
  if (kitSharded) { for (const [k, l] of kitByTile) groups.set(k, l); }
  else if (kitParts.length) groups.set(kitKey, kitParts);
  if (inputs.boatTiles.size) for (const f of features) { const g = info(f); if (g.tile !== null && inputs.boatTiles.has(g.tile)) groups.set(boatPrefix + g.tile, boatSource); }
  return { groups, bakedSources };
}

/**
 * One segment's grouping and what it read. The detail tiles are not read here: each near tile's buildings are kept
 * (`nearLists`) and the key order is kept as events (`events`, a near tile's keys conditional on it), so a moved detail
 * block regroups nothing; it only picks which near lists join.
 */
interface SegmentGrouping<T> {
  /** First appearances of keys in feature order: `near` null for a coarse key, else the near tile whose keys they are (`slot` 0 its `near:` list, 1 its `extras:` list). */
  events: { key: string; near: string | null; slot: 0 | 1 }[];
  lists: Map<string, T[]>;
  /** Near tile -> [its `near:` list, its `extras:` list] (same buildings, separate arrays as before). */
  nearLists: Map<string, [T[], T[]]>;
  kit: T[];
  kitByTile: Map<string, T[]>;
  cellKeys: string[]; baked: Map<string, T[]>;
  /** Distinct `g.tile` values in order (boat keys are picked at merge time). */
  tiles: string[];
  /** Cells read through the gate, and whether each was covered. */
  cells: string[]; cellOn: boolean[];
  boatIds: ReadonlySet<string>; gated: boolean;
}

/**
 * The grouping by segment. `group(segments, ...)` returns what `groupWhole(concat(segments), ...)` returns, with
 * every list that did not change since the previous call the same array as then.
 */
export class SegmentedGrouper<T> {
  private readonly bySegment = new WeakMap<readonly T[], SegmentGrouping<T>>();
  private readonly planCells = new WeakMap<readonly T[], string[]>();
  /** Merged lists of multi-segment keys, by their parts (reused while the parts are the same arrays). */
  private merged = new Map<string, { parts: T[][]; list: T[] }>();
  private mergedBaked = new Map<string, { parts: T[][]; list: T[] }>();
  private mergedKit: { parts: T[][]; list: T[] } | null = null;
  private mergedKitByTile = new Map<string, { parts: T[][]; list: T[] }>();
  /** Segments regrouped by the last call (for tests and diagnostics). */
  lastRegrouped = 0;

  /**
   * `incrementalCells` (`?loadSlice=regroup`): the resident cells the gate plans from are kept as a count per cell over
   * the segments, updated by the segments that came and went, instead of a new set from every segment on every call
   * (7-9 ms at David's pose: most of what a regroup still did in its own frame). The same cells (the set's order may differ;
   * the plan sorts by distance).
   */
  constructor(private readonly info: (f: T) => GroupInfoLike, private readonly kitKey: string, private readonly boatPrefix: string, private readonly boatSource: T[], private readonly incrementalCells = false) {}
  private cellCounts = new Map<string, number>();
  private readonly cellSet = new Set<string>();
  private counted = new Set<readonly T[]>();
  private countedHidden: ReadonlySet<string> | null = null;
  /** The resident cells of `segments`, kept incrementally. */
  residentCells(segments: readonly (readonly T[])[], hidden: ReadonlySet<string>): ReadonlySet<string> {
    if (hidden !== this.countedHidden) { this.cellCounts.clear(); this.cellSet.clear(); this.counted = new Set(); this.countedHidden = hidden; }
    const next = new Set(segments);
    for (const s of this.counted) if (!next.has(s)) for (const c of this.cellsOf(s, hidden)) {
      const n = this.cellCounts.get(c)! - 1;
      if (n) this.cellCounts.set(c, n); else { this.cellCounts.delete(c); this.cellSet.delete(c); }
    }
    for (const s of next) if (!this.counted.has(s)) for (const c of this.cellsOf(s, hidden)) {
      const n = this.cellCounts.get(c) ?? 0;
      this.cellCounts.set(c, n + 1);
      if (!n) this.cellSet.add(c);
    }
    this.counted = next;
    return this.cellSet;
  }

  /** The last call's ms: the resident cells, the gate's plan, the segments, the merge (diagnostics). */
  lastPhases = { cells: 0, plan: 0, segments: 0, merge: 0 };

  group(segments: readonly (readonly T[])[], inputs: GroupingInputs): Grouping<T> {
    const gate = inputs.gate;
    const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
    const t0 = now();
    let t1 = t0;
    if (gate) {
      let cells: ReadonlySet<string>;
      if (this.incrementalCells) cells = this.residentCells(segments, inputs.hidden);
      else {
        const all = new Set<string>();
        for (const s of segments) for (const c of this.cellsOf(s, inputs.hidden)) all.add(c);
        cells = all;
      }
      t1 = now();
      gate.plan(cells);
    }
    const t2 = now();
    let regrouped = 0;
    const parts = new Map<string, T[][]>();
    const bakedParts = new Map<string, T[][]>();
    const kitSharded = this.kitKey.endsWith(':');
    const kitParts: T[][] = [];
    const kitTileParts = new Map<string, T[][]>();
    const add = (k: string, l: T[]) => { const p = parts.get(k); if (p) p.push(l); else parts.set(k, [l]); };
    for (const s of segments) {
      let sg = this.bySegment.get(s);
      if (!sg || !this.valid(sg, inputs)) { sg = this.groupSegment(s, inputs); this.bySegment.set(s, sg); regrouped++; }
      for (const e of sg.events) {
        if (e.near === null) add(e.key, sg.lists.get(e.key)!);
        else if (inputs.detailTiles.has(e.near)) { const pair = sg.nearLists.get(e.near)!; add(e.key, pair[e.slot]); }
      }
      for (const c of sg.cellKeys) { const l = bakedParts.get(c); if (l) l.push(sg.baked.get(c)!); else bakedParts.set(c, [sg.baked.get(c)!]); }
      if (kitSharded) {
        for (const [k, l] of sg.kitByTile) { const p = kitTileParts.get(k); if (p) p.push(l); else kitTileParts.set(k, [l]); }
      } else if (sg.kit.length) kitParts.push(sg.kit);
    }
    this.lastRegrouped = regrouped;
    const t3 = now();
    const groups = new Map<string, T[]>();
    const nextMerged = new Map<string, { parts: T[][]; list: T[] }>();
    for (const [k, p] of parts) groups.set(k, SegmentedGrouper.join(k, p, this.merged, nextMerged));
    this.merged = nextMerged;
    const bakedSources = new Map<string, T[]>();
    const nextBaked = new Map<string, { parts: T[][]; list: T[] }>();
    for (const [c, p] of bakedParts) bakedSources.set(c, SegmentedGrouper.join(c, p, this.mergedBaked, nextBaked));
    this.mergedBaked = nextBaked;
    if (kitSharded) {
      const nextKitTile = new Map<string, { parts: T[][]; list: T[] }>();
      for (const [k, p] of kitTileParts) groups.set(k, SegmentedGrouper.join(k, p, this.mergedKitByTile, nextKitTile));
      this.mergedKitByTile = nextKitTile;
      this.mergedKit = null;
    } else if (kitParts.length) {
      const held = this.mergedKit;
      const list = kitParts.length === 1 ? kitParts[0] : held && sameParts(held.parts, kitParts) ? held.list : ([] as T[]).concat(...kitParts);
      this.mergedKit = { parts: kitParts, list };
      groups.set(this.kitKey, list);
    } else this.mergedKit = null;
    if (inputs.boatTiles.size) {
      for (const s of segments) for (const tile of this.bySegment.get(s)!.tiles) if (inputs.boatTiles.has(tile)) groups.set(this.boatPrefix + tile, this.boatSource);
    }
    this.lastPhases = { cells: t1 - t0, plan: t2 - t1, segments: t3 - t2, merge: now() - t3 };
    return { groups, bakedSources };
  }

  private static join<T>(key: string, p: T[][], held: Map<string, { parts: T[][]; list: T[] }>, next: Map<string, { parts: T[][]; list: T[] }>): T[] {
    if (p.length === 1) return p[0];
    const was = held.get(key);
    const list = was && sameParts(was.parts, p) ? was.list : ([] as T[]).concat(...p);
    next.set(key, { parts: p, list });
    return list;
  }

  /**
   * Group ahead (`?loadSlice=regroup`): every segment whose held grouping is missing or no longer valid for `inputs` as
   * the gate covers now is grouped and held, until `deadline`; true once none is left. A pure cache: `group` checks each
   * held grouping against the gate after its plan and regroups what turned out wrong, so its answer is the same.
   * The gate is not re-planned here (that is `group`'s, in the publish's own frame).
   */
  prepare(segments: readonly (readonly T[])[], inputs: GroupingInputs, deadline: number, now: () => number = () => performance.now()): boolean {
    let grouped = 0;
    for (const s of segments) {
      const sg = this.bySegment.get(s);
      if (sg && this.valid(sg, inputs)) continue;
      if (grouped++ && now() > deadline) return false; // at least one a call
      this.bySegment.set(s, this.groupSegment(s, inputs));
    }
    return true;
  }

  /** Fill the per-segment cell list `group` reads for the baked plan (a pure cache: `?loadSlice=publish` warms it ahead). */
  warm(s: readonly T[], hidden: ReadonlySet<string>): void { this.cellsOf(s, hidden); }

  private cellsOf(s: readonly T[], hidden: ReadonlySet<string>): string[] {
    let cells = this.planCells.get(s);
    if (!cells) {
      const seen = new Set<string>();
      for (const f of s) { const g = this.info(f); if (g.cell !== null && !hidden.has(g.id)) seen.add(g.cell); }
      this.planCells.set(s, cells = [...seen]);
    }
    return cells;
  }

  private valid(sg: SegmentGrouping<T>, inputs: GroupingInputs): boolean {
    if (sg.boatIds !== inputs.boatIds || sg.gated !== !!inputs.gate) return false;
    const gate = inputs.gate;
    if (gate) for (let i = 0; i < sg.cells.length; i++) if (gate.covers(sg.cells[i]) !== sg.cellOn[i]) return false;
    return true;
  }

  private groupSegment(s: readonly T[], inputs: GroupingInputs): SegmentGrouping<T> {
    const lists = new Map<string, T[]>(), baked = new Map<string, T[]>(), kit: T[] = [], kitByTile = new Map<string, T[]>();
    const kitSharded = this.kitKey.endsWith(':');
    const nearLists = new Map<string, [T[], T[]]>(), events: { key: string; near: string | null; slot: 0 | 1 }[] = [];
    const cellAt = new Map<string, boolean>(), tiles = new Set<string>();
    const gate = inputs.gate;
    for (const f of s) {
      const g = this.info(f);
      if (g.tile !== null) tiles.add(g.tile);
      if (g.kit) {
        if (kitSharded) { const k = this.kitKey + (g.tile ?? 'other'); const l = kitByTile.get(k); if (l) l.push(f); else kitByTile.set(k, [f]); }
        else kit.push(f);
      }
      if (inputs.hidden.has(g.id) || inputs.boatIds.has(g.id) || g.coarse === null) continue;
      let covered = false;
      if (gate && g.cell !== null) {
        let c = cellAt.get(g.cell);
        if (c === undefined) cellAt.set(g.cell, c = gate.covers(g.cell));
        covered = c;
      }
      if (covered) { const l = baked.get(g.cell!); if (l) l.push(f); else baked.set(g.cell!, [f]); }
      else { const l = lists.get(g.coarse); if (l) l.push(f); else { lists.set(g.coarse, [f]); events.push({ key: g.coarse, near: null, slot: 0 }); } }
      const pair = nearLists.get(g.near);
      if (pair) { pair[0].push(f); pair[1].push(f); }
      else { nearLists.set(g.near, [[f], [f]]); events.push({ key: g.nearKey, near: g.near, slot: 0 }, { key: g.extrasKey, near: g.near, slot: 1 }); }
    }
    return {
      events, lists, nearLists, kit, kitByTile, cellKeys: [...baked.keys()], baked, tiles: [...tiles],
      cells: [...cellAt.keys()], cellOn: [...cellAt.values()], boatIds: inputs.boatIds, gated: !!gate,
    };
  }
}

function sameParts<T>(a: readonly T[][], b: readonly T[][]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}
