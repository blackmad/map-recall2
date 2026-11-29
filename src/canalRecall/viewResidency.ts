// Hysteresis for view-driven rebuilds.
//
// The game moves the camera with `jumpTo` every frame, and MapLibre fires
// `moveend` for each of those calls, so anything keyed on `moveend` runs per
// frame while riding. Layers that rebuild geometry for "what is in view" should
// build for a padded area once and rebuild only after the view leaves it.

export interface LngLatBox {
  readonly west: number;
  readonly south: number;
  readonly east: number;
  readonly north: number;
}

const METRES_PER_DEGREE_LAT = 111_320;

/** Grows a box by a fraction of its own span plus a fixed margin in metres. */
export function padBox(box: LngLatBox, fraction: number, metres = 0): LngLatBox {
  const lat = (box.north + box.south) / 2;
  const dyMetres = metres / METRES_PER_DEGREE_LAT;
  const dxMetres = dyMetres / Math.max(0.1, Math.cos((lat * Math.PI) / 180));
  const dx = (box.east - box.west) * fraction + dxMetres;
  const dy = (box.north - box.south) * fraction + dyMetres;
  return { west: box.west - dx, south: box.south - dy, east: box.east + dx, north: box.north + dy };
}

export function containsBox(outer: LngLatBox, inner: LngLatBox): boolean {
  return inner.west >= outer.west && inner.east <= outer.east && inner.south >= outer.south && inner.north <= outer.north;
}

/**
 * Remembers the area a layer last built for. `needsRebuild` is true when the
 * view has left that area or the layer's own inputs (`key`) changed; `built`
 * returns the padded area to build for and records it.
 */
export class ViewResidency {
  private area: LngLatBox | null = null;
  private key: string | null = null;

  constructor(private readonly fraction = 0.25, private readonly metres = 60) {}

  needsRebuild(view: LngLatBox, key: string): boolean {
    return !this.area || key !== this.key || !containsBox(this.area, view);
  }

  built(view: LngLatBox, key: string): LngLatBox {
    this.area = padBox(view, this.fraction, this.metres);
    this.key = key;
    return this.area;
  }

  /** The area last built for, or null. */
  get builtArea(): LngLatBox | null { return this.area; }

  invalidate(): void {
    this.area = null;
    this.key = null;
  }
}

/** Street-level build grid for the inventory trees (lane trees-street, cp3 §3 (b)): cell side, metres. */
export const STREET_GRID_M = 128;
/** The grid's metres per degree of longitude are taken at one fixed latitude, so a cell never moves under the rider. */
const GRID_REF_LAT = 52.37;
const METRES_PER_DEGREE_LNG = METRES_PER_DEGREE_LAT * Math.cos((GRID_REF_LAT * Math.PI) / 180);

export interface LngLat { readonly lng: number; readonly lat: number }

/**
 * The street-level tree build area: a box around the rider snapped to a coarse grid with one cell of hysteresis.
 *
 * `ViewResidency` builds for the padded view box; at the chase pitch that box reaches far ahead, so a small heading
 * change leaves it and every riding turn rebuilt the trees (cp3: 2.6 rebuilds a second straight, 3.8 turning, ~30 ms
 * each). Here the area is the rider's grid cell grown by `reach` (the farthest view-box corner from the centre, rounded
 * up to whole cells) plus one cell. The view's footprint turns about the centre, so a turn keeps it inside the area;
 * a rebuild follows only when the rider leaves the built cell's 3x3 neighbourhood (one per 128-256 m ridden), the
 * inputs (`key`) change, or the view box outgrows the area (a zoom or pitch change; the containment check is the guard
 * against a bare edge). Pure; unit-tested in viewResidency.test.ts.
 */
export class GridResidency {
  private area: LngLatBox | null = null;
  private key: string | null = null;
  private cell: [number, number] | null = null;
  private reachCells = 0;

  constructor(readonly cellM = STREET_GRID_M) {}

  cellOf(p: LngLat): [number, number] {
    return [Math.floor((p.lng * METRES_PER_DEGREE_LNG) / this.cellM), Math.floor((p.lat * METRES_PER_DEGREE_LAT) / this.cellM)];
  }

  /** Whole cells from `centre` to the farthest corner of `view`, rounded up. */
  reachOf(centre: LngLat, view: LngLatBox): number {
    let d = 0;
    for (const lng of [view.west, view.east]) for (const lat of [view.south, view.north]) {
      d = Math.max(d, Math.hypot((lng - centre.lng) * METRES_PER_DEGREE_LNG, (lat - centre.lat) * METRES_PER_DEGREE_LAT));
    }
    return Math.max(1, Math.ceil(d / this.cellM));
  }

  /** The area cell `c` grown by `reachCells` + 1 cells. */
  boxOf(c: readonly [number, number], reachCells: number): LngLatBox {
    const n = reachCells + 1, m = this.cellM;
    return {
      west: ((c[0] - n) * m) / METRES_PER_DEGREE_LNG, east: ((c[0] + 1 + n) * m) / METRES_PER_DEGREE_LNG,
      south: ((c[1] - n) * m) / METRES_PER_DEGREE_LAT, north: ((c[1] + 1 + n) * m) / METRES_PER_DEGREE_LAT,
    };
  }

  needsRebuild(centre: LngLat, view: LngLatBox, key: string): boolean {
    if (!this.area || !this.cell || key !== this.key) return true;
    const [i, j] = this.cellOf(centre);
    return Math.abs(i - this.cell[0]) > 1 || Math.abs(j - this.cell[1]) > 1 || !containsBox(this.area, view);
  }

  /** The area a rebuild now would build for: the built one while it holds, else the next one. */
  wanted(centre: LngLat, view: LngLatBox, key: string): LngLatBox {
    if (!this.needsRebuild(centre, view, key)) return this.area!;
    return this.boxOf(this.cellOf(centre), Math.max(this.reachOf(centre, view), this.area ? this.reachCells : 0));
  }

  /** Records and returns the area to build for. The reach never shrinks until `invalidate`, so a pitch wobble is one rebuild. */
  built(centre: LngLat, view: LngLatBox, key: string): LngLatBox {
    this.reachCells = Math.max(this.reachOf(centre, view), this.area && key === this.key ? this.reachCells : 0);
    this.cell = this.cellOf(centre);
    this.area = this.boxOf(this.cell, this.reachCells);
    this.key = key;
    return this.area;
  }

  get builtArea(): LngLatBox | null { return this.area; }
  get builtReachCells(): number { return this.reachCells; }

  invalidate(): void {
    this.area = null;
    this.key = null;
    this.cell = null;
  }
}
