// The ground worker's build queue.
//
// The worker used to chain every request in arrival order: a cell asked for when the rider was elsewhere was
// still built (250-400 ms each, more on a loaded machine) after the rider had left it behind, a cell asked at LOD 1
// and then at LOD 0 was built twice, and the cell the rider was riding into waited behind all of them. Ground
// cells then landed seconds late, in view (docs/perf-pop-in-20261016.md). Now a request replaces the earlier one
// for the same cell, the main thread's residency pass sends its wanted order (nearest ahead first), cells it no
// longer wants are dropped unbuilt, and the next build is always the best-ranked one. Far blocks come after
// cells. Without an `order` message the queue keeps arrival order, as before.

import type { CellDetail } from './groundCell.js';

export type CellJob = { kind: 'cell'; key: string; lod: 0 | 1; gen: number; detail: CellDetail; /** Send only these squares (cellPieces.ts). */ pieces?: string };
export type FarJob = { kind: 'far'; key: string; gen: number };
/** A roads-first stand-in (roadsFirst.ts): the far build of one cell, before any cell build. */
export type RoadsJob = { kind: 'roads'; key: string; gen: number };
export type GroundJob = CellJob | FarJob | RoadsJob;

export class GroundBuildQueue {
  private readonly cells = new Map<string, CellJob>();
  private readonly far = new Map<string, FarJob>();
  private readonly roads = new Map<string, RoadsJob>();
  private rank: Map<string, number> | null = null;

  /** Ask for a cell; replaces a queued request for the same cell (a newer LOD, detail level or generation). */
  build(key: string, lod: 0 | 1, gen: number, detail: CellDetail = 'full', pieces?: string): void {
    this.cells.delete(key); // re-inserted at the back: arrival order for unranked cells
    this.cells.set(key, { kind: 'cell', key, lod, gen, detail, ...(pieces ? { pieces } : {}) });
  }

  /** Ask for a cell's stand-in (roadsFirst.ts); built before any cell, best-ranked first. */
  requestRoads(key: string, gen: number): void {
    this.roads.set(key, { kind: 'roads', key, gen });
  }

  requestFar(key: string, gen: number): void {
    this.far.set(key, { kind: 'far', key, gen });
  }

  /**
   * The main thread's wanted cells, best first. Queued cells not in it are dropped (the rider left them);
   * the rest build in this order.
   */
  order(keys: readonly string[]): void {
    this.rank = new Map(keys.map((k, i) => [k, i]));
    for (const key of [...this.cells.keys()]) if (!this.rank.has(key)) this.cells.delete(key);
    for (const key of [...this.roads.keys()]) if (!this.rank.has(key)) this.roads.delete(key);
  }

  /** Drop far-block requests outside `keep`. */
  keepFar(keep: ReadonlySet<string>): void {
    for (const key of [...this.far.keys()]) if (!keep.has(key)) this.far.delete(key);
  }

  get size(): number { return this.cells.size + this.far.size + this.roads.size; }

  /** The best-ranked stand-in waiting, or null: the worker's roads pump takes these while a cell build awaits its data. */
  nextRoads(): RoadsJob | null {
    let road: RoadsJob | null = null, top = Infinity;
    for (const job of this.roads.values()) { const r = this.rank?.get(job.key) ?? Infinity; if (!road || r < top) { road = job; top = r; } }
    if (road) this.roads.delete(road.key);
    return road;
  }

  /** The next job: the best-ranked cell (arrival order without a rank), then far blocks in arrival order. */
  next(): GroundJob | null {
    // Stand-ins first (none without roads-first): each is a fraction of a cell build and draws the roads meanwhile.
    const road = this.nextRoads();
    if (road) return road;
    let pick: CellJob | null = null, best = Infinity;
    for (const job of this.cells.values()) {
      const r = this.rank?.get(job.key) ?? Infinity;
      if (!pick || r < best) { pick = job; best = r; }
      if (!this.rank) break;
    }
    if (pick) { this.cells.delete(pick.key); return pick; }
    const far = this.far.values().next();
    if (far.done) return null;
    this.far.delete(far.value.key);
    return far.value;
  }
}
