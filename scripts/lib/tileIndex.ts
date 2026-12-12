/**
 * The city's tile buildings as the model audits look them up: every building of a window of tiles, and a building
 * by its id. Behaviour is exactly that of the three functions it replaces in placedFootprints.ts
 * (`buildingsIn`, `indexAround`, `byIdIndex`, kept there as thin wrappers), quirks included, because the audits'
 * verdicts depend on them:
 *
 *   - a window's list holds one object per id, the one from the first tile of the window (x ascending, then y)
 *     that has it; a building split over tiles gathers the other tiles' rings into that object, once, and the
 *     gathered rings stay (so what a later, smaller window sees depends on which windows came before);
 *   - `index(window)` makes every building of the window findable by id, as that window's object for it; a later
 *     window's object replaces an earlier one's. A tile that was only read (`inWindow`) is not findable by id.
 *
 * What changed (2026-12-11) is the cost. The old code rebuilt a window's list and re-set every id of it on each
 * call: 14,883 models × 4,000–16,000 buildings, 80 % of check:osm-under-models once its verdicts were remembered.
 *   - A window's list is built once. A repeat would return the same objects in the same order and merge nothing:
 *     the first call left every later tile's rings inside the first object, and rings are only ever added.
 *   - Indexing sets nothing for a building that is in one tile only: whichever window is indexed, its object is
 *     the same, so "its tile has been indexed" says it all. Only the buildings seen in two or more tiles (the
 *     ones on a tile edge) are set per window, in window order, as before.
 *   - `touching` (the buildings of a window whose box meets a model's bounds, which is what goes into a model's
 *     remembered key) looks in a grid over the window's list, not at every building of it.
 * scripts/lib/tileIndex.test.ts runs this against the old code on random sequences of calls.
 */
import {ringBounds, type Ring, type TileBuilding} from '../../src/canalRecall/landmarks/osmUnderModels';

export type Window = readonly [x0: number, x1: number, y0: number, y1: number];
export type Bounds = {w: number; e: number; s: number; n: number};

const boxes = new WeakMap<Ring, Bounds>();
/** A ring's bounding box, worked out once. */
export function ringBox(ring: Ring): Bounds {
  let box = boxes.get(ring);
  if (!box) boxes.set(ring, box = ringBounds(ring));
  return box;
}
const meets = (bounds: Bounds, box: Bounds) => bounds.w <= box.e && bounds.e >= box.w && bounds.s <= box.n && bounds.n >= box.s;
/** The buildings with a ring whose box meets `bounds` (edges count), in the order given: the plain way. */
export const touchingPlain = (buildings: readonly TileBuilding[], bounds: Bounds): TileBuilding[] => buildings.filter(b => b.rings.some(ring => meets(bounds, ringBox(ring))));

/** A window's list by grid cell: `cells` hold positions in the list; `wide` the ones too big for cells. */
interface Grid { merges: number; cells: Map<number, number[]>; wide: number[]; stamp: Uint32Array; query: number }
/** A box over more cells than this is kept aside and looked at by every query. */
const MAX_CELLS = 256;

export class TileIndex {
  private readonly load: (x: number, y: number) => TileBuilding[];
  private readonly tiles = new Map<string, TileBuilding[]>();
  private readonly windows = new Map<string, readonly TileBuilding[]>();
  /** The first loaded tile that held an id, and its object there. */
  private readonly first = new Map<string, {tile: string; building: TileBuilding}>();
  /** Per tile, its objects for the ids that another loaded tile holds too. */
  private readonly shared = new Map<string, TileBuilding[]>();
  private readonly sharedIds = new Set<string>();
  /** What an id on a tile edge resolves to now; an id in one tile resolves through `indexed`. */
  private readonly current = new Map<string, TileBuilding>();
  private readonly indexed = new Set<string>();
  /** How many times a building's rings were replaced by a longer list: a grid built before is out of date. */
  private merges = 0;
  private readonly grids = new WeakMap<readonly TileBuilding[], Grid>();
  private readonly cellW: number;
  private readonly cellH: number;

  /** `cell`: the grid's cell in the rings' units; the default is some 40 m in degrees at Amsterdam. */
  constructor(load: (x: number, y: number) => TileBuilding[], cell: {w: number; h: number} = {w: 0.0006, h: 0.0004}) { this.load = load; this.cellW = cell.w; this.cellH = cell.h; }

  /** One tile's buildings, loaded once. */
  tile(x: number, y: number): TileBuilding[] {
    const key = `${x}/${y}`;
    let out = this.tiles.get(key);
    if (out) return out;
    out = this.load(x, y);
    this.tiles.set(key, out);
    const edge: TileBuilding[] = [];
    this.shared.set(key, edge);
    for (const building of out) {
      const seen = this.first.get(building.id);
      if (!seen) { this.first.set(building.id, {tile: key, building}); continue; }
      if (seen.tile === key) continue; // twice in one tile: the window's list keeps the first, and so does this
      if (!this.sharedIds.has(building.id)) {
        // From here on the id is set per window. Until now it resolved through its only tile: carry that over.
        this.sharedIds.add(building.id);
        (this.shared.get(seen.tile) as TileBuilding[]).push(seen.building);
        if (this.indexed.has(seen.tile)) this.current.set(building.id, seen.building);
      }
      if (!edge.some(other => other.id === building.id)) edge.push(building);
    }
    return out;
  }

  /** Every building of the tiles x0..x1 × y0..y1, one object per id. The list is shared: do not change it. */
  inWindow(window: Window): readonly TileBuilding[] {
    const [x0, x1, y0, y1] = window;
    const key = `${x0},${x1},${y0},${y1}`;
    let list = this.windows.get(key);
    if (list) return list;
    const seen = new Map<string, TileBuilding>();
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (const b of this.tile(x, y)) {
      const prior = seen.get(b.id);
      if (!prior) seen.set(b.id, b); else if (prior.rings !== b.rings && !prior.rings.some(r => b.rings.includes(r))) { prior.rings = [...prior.rings, ...b.rings]; this.merges += 1; } // MultiPolygon split over tiles
    }
    list = Object.freeze([...seen.values()]);
    this.windows.set(key, list);
    this.grids.set(list, {merges: -1, cells: new Map(), wide: [], stamp: new Uint32Array(list.length), query: 0});
    return list;
  }

  private cellsOf(box: Bounds): [number, number, number, number] {
    return [Math.floor(box.w / this.cellW), Math.floor(box.e / this.cellW), Math.floor(box.s / this.cellH), Math.floor(box.n / this.cellH)];
  }

  /**
   * The buildings of `list` with a ring whose box meets `bounds`, in list order: what `touchingPlain` gives, without
   * looking at every building. `undefined` when the list is not one of this index's windows.
   */
  touching(list: readonly TileBuilding[], bounds: Bounds): TileBuilding[] | undefined {
    const grid = this.grids.get(list);
    if (!grid) return undefined;
    const [qx0, qx1, qy0, qy1] = this.cellsOf(bounds);
    if (!((qx1 - qx0 + 1) * (qy1 - qy0 + 1) <= 4 * MAX_CELLS)) return touchingPlain(list, bounds); // huge or not a box
    if (grid.merges !== this.merges) {
      // Rings have been gathered into some building since: lay the list out again. It happens when a window is
      // first read, so a few hundred times a run at most.
      grid.cells.clear(); grid.wide.length = 0; grid.merges = this.merges;
      for (let at = 0; at < list.length; at++) for (const ring of list[at].rings) {
        const [x0, x1, y0, y1] = this.cellsOf(ringBox(ring));
        if (!((x1 - x0 + 1) * (y1 - y0 + 1) <= MAX_CELLS)) { if (x0 <= x1 && y0 <= y1 && grid.wide.at(-1) !== at) grid.wide.push(at); continue; }
        for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) {
          const key = x * 4194304 + y;
          const cell = grid.cells.get(key);
          if (!cell) grid.cells.set(key, [at]); else if (cell.at(-1) !== at) cell.push(at);
        }
      }
    }
    if ((grid.query += 1) > 0xfffffff0) { grid.stamp.fill(0); grid.query = 1; }
    const found: number[] = [];
    const look = (at: number) => {
      if (grid.stamp[at] === grid.query) return;
      grid.stamp[at] = grid.query;
      if (list[at].rings.some(ring => meets(bounds, ringBox(ring)))) found.push(at);
    };
    for (const at of grid.wide) look(at);
    for (let x = qx0; x <= qx1; x++) for (let y = qy0; y <= qy1; y++) for (const at of grid.cells.get(x * 4194304 + y) ?? []) look(at);
    return found.sort((a, b) => a - b).map(at => list[at]);
  }

  /** Make every building of the window findable by id, as this window's object for it. */
  index(window: Window): void {
    const [x0, x1, y0, y1] = window;
    this.inWindow(window); // loads the tiles and gathers split buildings, as the old code did before setting ids
    const set = new Set<string>();
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) {
      const key = `${x}/${y}`;
      this.indexed.add(key);
      for (const building of this.shared.get(key) as TileBuilding[]) {
        if (set.has(building.id)) continue; // an earlier tile of this window has it: that object is the window's
        set.add(building.id);
        this.current.set(building.id, building);
      }
    }
  }

  /** The building last indexed under this id. */
  get(id: string): TileBuilding | undefined {
    if (this.sharedIds.has(id)) return this.current.get(id);
    const seen = this.first.get(id);
    return seen && this.indexed.has(seen.tile) ? seen.building : undefined;
  }
}
