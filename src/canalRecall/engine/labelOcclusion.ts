/**
 * POI labels hidden behind buildings under `?engine=own` (#129, user report 2026-10-31: "Anmol", "Hotel Blyss",
 * "Snackbar Miriam" floating over the roofs of buildings between the camera and the place, Eerste Constantijn
 * Huygensstraat looking north from the Overtoom).
 *
 * The test walks the sightline from the label's anchor up to the camera eye through the resident building
 * footprints. Each footprint is extruded to its eaves, so it is the same model the camera-clearance guard uses
 * (cameraClearance.ts).
 * - A place inside a building is seen through its frontage: the host footprint's edge nearest the place (any edge
 *   within FRONTAGE_TIE_M of the nearest, so a corner shop has two). A frontage that faces away from the camera
 *   hides the label (the shop on the far side of the block whose roof the label would float over).
 * - The sightline starts just outside that frontage, LABEL_ALT_M above the street, or at the
 *   place itself with no host, LABEL_ALT_M up (where the label is drawn). The host never blocks its own frontage.
 * - A label is hidden when a nearer building rises above the line by more than a margin. The margin swaps sign
 *   with the label's last state (hysteresis), so a label at the occlusion edge does not flicker.
 * - Only POI point labels are tested. Streets, water, neighbourhoods and the game's own points (the answered
 *   street, ferry landings, the destination) are exempt by the caller.
 *
 * Cost: a grid over the residents within INDEX_RADIUS_M of the eye, rebuilt when the resident set changes or the
 * eye moves REINDEX_M. Each test is a few dozen 2 m steps, stopping as
 * soon as the line is above the tallest resident.
 */
import { footprintContains, type FootprintFeature } from '../coveredPassage';
import { featureBox } from './cameraClearance';
import { occluderTopM } from '../labels/sightlineOcclusion';

type LngLat = readonly [number, number];
const CELL_LNG = 0.0006, CELL_LAT = 0.0004; // ~40 × 45 m
const key = (x: number, y: number) => x * 1_000_003 + y; // cell indices are < 20,000 in the city's lng/lat
const STEP_M = 2;
export const OCCLUSION_MARGIN_M = 1.5;
/**
 * The sightline ends where the label is drawn: the label layer projects a POI at its anchor on the ground, so the
 * line starts LABEL_ALT_M above the street (outside the host's frontage). It used to start half way up the host's
 * facade (or 3 m up with no host): a line from 7-8 m cleared a lower front building whose face the label, drawn at
 * the ground, was printed across (lane materials 2026-10-31: 6-10 such labels per pose at Eerste Constantijn
 * Huygensstraat, the Dam and the Westerkerk).
 */
export const LABEL_ALT_M = 1.5;
/** Edges this close to the nearest one also count as the place's frontage (corner shops). */
export const FRONTAGE_TIE_M = 3;
/** Metres the eye must sit in front of (or behind) the frontage's plane to flip its facing state (hysteresis). */
export const FACING_MARGIN_M = 2;
const OUT_M = 0.5;
/** Footprints indexed around the eye; a sightline is never longer than the labels' draw depth at street zooms. */
export const INDEX_RADIUS_M = 900;
const REINDEX_M = 250;

type Ring = ReadonlyArray<readonly number[]>;
const outerRings = (f: FootprintFeature): Ring[] => {
  const g = f.geometry as { type?: string; coordinates?: unknown } | null | undefined;
  if (g?.type === 'Polygon') return [(g.coordinates as Ring[])[0]].filter(Boolean);
  if (g?.type === 'MultiPolygon') return (g.coordinates as Ring[][]).map(p => p[0]).filter(Boolean);
  return [];
};

/** The facade's top: the eaves (where the shopfront's wall ends), else the height. */
const eavesOf = (f: FootprintFeature): number => {
  const p = (f.properties || {}) as Record<string, unknown>;
  const top = Number(p.roofEavesHeightM ?? p.height ?? 5);
  return Number.isFinite(top) ? top : 5;
};
/**
 * The height a sightline must clear over a building: a pitched roof rises above the eaves (a label anchored above a
 * lower front building's eave line was drawn through its roof), so between eaves and ridge, as the default engine's
 * street-name test (labels/sightlineOcclusion.ts occluderTopM); flat roofs and unknown shapes keep the height.
 */
const topOf = (f: FootprintFeature): number => {
  const top = occluderTopM(f.properties as Record<string, unknown> | null | undefined);
  return top > 0 ? top : eavesOf(f);
};

export class LabelOcclusion<F extends FootprintFeature = FootprintFeature> {
  private grid = new Map<number, F[]>();
  /** The tallest top in each cell: a sightline above it skips the footprint tests. */
  private cellTop = new Map<number, number>();
  private indexed: readonly F[] | null = null;
  private tallest = 0;
  /**
   * Where a shown place hosted by a building is seen: just outside its visible frontage (lng/lat), by id. The label
   * layer draws the name there, at the shopfront the sightline was tested from, not at the anchor deep inside the
   * block, where it was printed over the roofs (its own or a neighbour's) of a block whose frontage was in view.
   */
  readonly front = new Map<string, LngLat>();
  /** Ids hidden at the last test (the hysteresis state). */
  private readonly hidden = new Set<string>();
  /** Read by the perf probe: sightline tests, grid rebuilds and their total ms. */
  readonly stats = { tests: 0, indexes: 0, indexMs: 0 };

  private centre: LngLat | null = null;
  private radiusM = INDEX_RADIUS_M;
  private pending: {
    features: readonly F[];
    centre: LngLat;
    radiusM: number;
    rLng: number;
    rLat: number;
    next: number;
    grid: Map<number, F[]>;
    cellTop: Map<number, number>;
    tallest: number;
  } | null = null;

  /** Whether a time-sliced rebuild is still in flight. */
  get hasPending(): boolean { return this.pending !== null; }

  /**
   * (Re)index the residents within `radiusM` (default INDEX_RADIUS_M) of `centre` (the camera eye). Rebuilt only when
   * the resident list object changes (the tile source caches it), the radius grows, or the eye has moved REINDEX_M.
   * When `budgetMs` is given and an initial grid already exists, builds into a staging grid for at most `budgetMs` while
   * keeping the previous grid live so mid-ride tile arrivals never stall `pinSightBlocked` or `PH.labels`.
   */
  index(features: readonly F[], centre: LngLat, radiusM = INDEX_RADIUS_M, budgetMs?: number): void {
    const mLng = 111320 * Math.cos(centre[1] * Math.PI / 180);
    if (!this.needsIndex(features, centre, radiusM)) {
      this.pending = null;
      return;
    }
    const t0 = performance.now();
    const rLng = radiusM / mLng, rLat = radiusM / 111320;
    if (budgetMs != null && budgetMs > 0 && this.indexed !== null) {
      let job = this.pending;
      if (!job || job.features !== features || job.radiusM < radiusM) {
        job = this.pending = { features, centre, radiusM, rLng, rLat, next: 0, grid: new Map(), cellTop: new Map(), tallest: 0 };
      }
      const deadline = t0 + budgetMs;
      while (job.next < features.length) {
        const f = features[job.next++];
        const b = featureBox(f);
        if (b && !(b[2] < job.centre[0] - job.rLng || b[0] > job.centre[0] + job.rLng || b[3] < job.centre[1] - job.rLat || b[1] > job.centre[1] + job.rLat)) {
          const top = topOf(f);
          if (top > job.tallest) job.tallest = top;
          for (let x = Math.floor(b[0] / CELL_LNG); x <= Math.floor(b[2] / CELL_LNG); x++) {
            for (let y = Math.floor(b[1] / CELL_LAT); y <= Math.floor(b[3] / CELL_LAT); y++) {
              const k = key(x, y); const l = job.grid.get(k);
              if (l) l.push(f); else job.grid.set(k, [f]);
              if (top > (job.cellTop.get(k) ?? 0)) job.cellTop.set(k, top);
            }
          }
        }
        if ((job.next & 127) === 0 && job.next < features.length && performance.now() >= deadline) {
          this.stats.indexMs += performance.now() - t0;
          return;
        }
      }
      const listChanged = this.indexed !== null && this.indexed !== job.features;
      this.indexed = job.features;
      this.centre = job.centre;
      this.radiusM = job.radiusM;
      this.grid = job.grid;
      this.cellTop = job.cellTop;
      this.tallest = job.tallest;
      this.pending = null;
      this.stats.indexes++; this.stats.indexMs += performance.now() - t0;
      if (listChanged) this.onListChanged?.();
      return;
    }
    this.pending = null;
    const listChanged = this.indexed !== null && this.indexed !== features;
    this.indexed = features;
    this.centre = centre;
    this.radiusM = radiusM;
    this.grid.clear();
    this.cellTop.clear();
    this.tallest = 0;
    for (const f of features) {
      const b = featureBox(f);
      if (!b || b[2] < centre[0] - rLng || b[0] > centre[0] + rLng || b[3] < centre[1] - rLat || b[1] > centre[1] + rLat) continue;
      const top = topOf(f);
      this.tallest = Math.max(this.tallest, top);
      for (let x = Math.floor(b[0] / CELL_LNG); x <= Math.floor(b[2] / CELL_LNG); x++)
        for (let y = Math.floor(b[1] / CELL_LAT); y <= Math.floor(b[3] / CELL_LAT); y++) {
          const k = key(x, y); const l = this.grid.get(k);
          if (l) l.push(f); else this.grid.set(k, [f]);
          if (top > (this.cellTop.get(k) ?? 0)) this.cellTop.set(k, top);
        }
    }
    this.stats.indexes++; this.stats.indexMs += performance.now() - t0;
    if (listChanged) this.onListChanged?.();
  }

  /**
   * Called when a rebuild takes a new resident list (not only a moved eye), wherever the rebuild happens: the idle
   * prewarm or the lazy index inside a placement (reindexForLabels has the pose `postwar-row` story). The view re-places
   * its labels and asks for a frame.
   */
  onListChanged?: () => void;
  /** The resident list the grid was last built from (the tile source hands out one array per change). */
  get indexedFeatures(): readonly F[] | null { return this.indexed; }
  /** Whether `index(features, centre, radiusM)` would rebuild the grid (the idle prewarm asks before it schedules one). */
  needsIndex(features: readonly F[], centre: LngLat, radiusM = INDEX_RADIUS_M): boolean {
    if (features !== this.indexed || !this.centre || radiusM > this.radiusM) return true;
    const mLng = 111320 * Math.cos(centre[1] * Math.PI / 180);
    return Math.hypot((centre[0] - this.centre[0]) * mLng, (centre[1] - this.centre[1]) * 111320) >= REINDEX_M;
  }
  /** The resident footprint containing `p`, if any (first match), among those taller than `above`. */
  at(p: LngLat, skip?: F | null, above = -Infinity): F | null {
    const k = key(Math.floor(p[0] / CELL_LNG), Math.floor(p[1] / CELL_LAT));
    if ((this.cellTop.get(k) ?? -Infinity) <= above) return null;
    for (const f of this.grid.get(k) ?? []) {
      if (f === skip || topOf(f) <= above) continue;
      const b = featureBox(f)!;
      if (p[0] < b[0] || p[0] > b[2] || p[1] < b[1] || p[1] > b[3]) continue;
      if (footprintContains(f.geometry, p)) return f;
    }
    return null;
  }

  /**
   * Whether a nearer building hides the place `id` at `anchor` from the camera eye. Updates the hysteresis state.
   * `anyFrontage` (a first-person pin for a whole building, game/fpsPinCull.ts): every open wall of the host that faces
   * the eye is a frontage, not only the walls nearest the anchor, so a landmark seen from its side keeps its pin (the
   * Concertgebouw from Concertgebouwplein, whose anchor's nearest wall faces away). The `front` map is not written.
   */
  occluded(id: string, anchor: LngLat, eye: { lng: number; lat: number; altitudeM: number }, anyFrontage = false): boolean {
    this.stats.tests++;
    const host = this.at(anchor);
    const wasHidden = this.hidden.has(id);
    const mLat = 111320, mLng = 111320 * Math.cos(anchor[1] * Math.PI / 180);
    // Local metres about the anchor.
    const ex = (eye.lng - anchor[0]) * mLng, ey = (eye.lat - anchor[1]) * mLat;
    let starts: Array<readonly [number, number]> = [[0, 0]];
    if (host) {
      // The frontage edges, and whether each faces the eye (hysteresis on the eye's distance in front of the plane).
      const facingMin = wasHidden ? FACING_MARGIN_M : -FACING_MARGIN_M;
      const edges: Array<{ d: number; px: number; py: number; nx: number; ny: number }> = [];
      for (const ring of outerRings(host)) {
        const pts = ring.map(c => [(c[0] - anchor[0]) * mLng, (c[1] - anchor[1]) * mLat] as const);
        let area = 0;
        for (let i = 0; i + 1 < pts.length; i++) area += pts[i][0] * pts[i + 1][1] - pts[i + 1][0] * pts[i][1];
        const sign = area >= 0 ? 1 : -1; // counter-clockwise: the outward normal is (dy, -dx)
        for (let i = 0; i + 1 < pts.length; i++) {
          const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
          const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy);
          if (len < 0.5) continue;
          const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (len * len)));
          const px = ax + dx * t, py = ay + dy * t;
          if (anyFrontage) {
            // The wall's point nearest the eye and its middle: a long facade seen past a corner.
            const te = Math.max(0, Math.min(1, ((ex - ax) * dx + (ey - ay) * dy) / (len * len)));
            for (const tt of [te, 0.5]) edges.push({ d: 0, px: ax + dx * tt, py: ay + dy * tt, nx: sign * dy / len, ny: -sign * dx / len });
          } else edges.push({ d: Math.hypot(px, py), px, py, nx: sign * dy / len, ny: -sign * dx / len });
        }
      }
      // A party wall is no frontage: just outside it stands the neighbour (Westerkerk, 2026-10-31: names drawn
      // across the next house in the row, whose wall the line started inside). The frontage is the nearest open edge.
      const open = edges.filter(e => !this.at([anchor[0] + (e.px + e.nx * OUT_M) / mLng, anchor[1] + (e.py + e.ny * OUT_M) / mLat], host, LABEL_ALT_M));
      const near = open.length ? Math.min(...open.map(e => e.d)) : 0;
      starts = open
        .filter(e => e.d <= near + FRONTAGE_TIE_M && (ex - e.px) * e.nx + (ey - e.py) * e.ny > facingMin)
        .map(e => [e.px + e.nx * OUT_M, e.py + e.ny * OUT_M] as const);
    }
    const anchorAlt = LABEL_ALT_M;
    // Hidden stays hidden until the line clears by the margin; shown stays shown until it is blocked by the margin.
    const margin = wasHidden ? -OCCLUSION_MARGIN_M : OCCLUSION_MARGIN_M;
    // Visible when any frontage facing the eye has a clear sightline.
    const clear = starts.find(([sx, sy]) => {
      const east = ex - sx, north = ey - sy, dist = Math.hypot(east, north);
      for (let s = STEP_M; s < dist; s += STEP_M) {
        const t = s / dist;
        const lineAlt = anchorAlt + (eye.altitudeM - anchorAlt) * t;
        if (lineAlt + margin >= this.tallest) break; // nothing resident can rise above the line from here on
        if (this.at([anchor[0] + (sx + east * t) / mLng, anchor[1] + (sy + north * t) / mLat], host, lineAlt + margin)) return false;
      }
      return true;
    }) ?? null;
    const blocked = !clear;
    if (blocked) this.hidden.add(id); else this.hidden.delete(id);
    if (anyFrontage) return blocked;
    if (!blocked && host && clear) this.front.set(id, [anchor[0] + clear[0] / mLng, anchor[1] + clear[1] / mLat]);
    else this.front.delete(id);
    return blocked;
  }
}

/**
 * Pose `postwar-row` (Theodorus Dobbestraat, rider [4.833002, 52.379227], heading 284): "30ML" and "Kebapcı" stood on
 * the storage annexes in front of their flats in a still first-person frame. They were placed before the annexes'
 * footprints were resident, and a still camera draws no frame (render-on-change), so nothing tested them again; a
 * 0.2 degree turn hid both. The idle re-index (ownWorldView prewarmLabelOcclusion) builds the grid from `features` and,
 * when the resident list itself changed (not only the eye), calls `changed`: the view re-places its labels and asks for
 * the frame that does it. Returns whether the list changed.
 */
export function reindexForLabels<F extends FootprintFeature>(occ: LabelOcclusion<F>, features: readonly F[], centre: LngLat, changed?: () => void, radiusM?: number): boolean {
  const fresh = occ.indexedFeatures !== null && occ.indexedFeatures !== features && occ.needsIndex(features, centre, radiusM);
  const prior = occ.onListChanged;
  if (changed) occ.onListChanged = changed;
  try { occ.index(features, centre, radiusM); } finally { occ.onListChanged = prior; }
  return fresh;
}

/**
 * The eye over the ground under the camera's centre: the camera's altitude is NAP (its centre stands at the rider's
 * AHN ground height, `elevation`), the sightline model's heights stand on the ground. Pose `postwar-row`: ground
 * -1.99 m NAP, eye -0.39 m NAP, so 1.6 m over the street.
 */
export function groundEye<E extends { altitudeM: number }>(eye: E, elevation: number): E {
  return Number.isFinite(elevation) && elevation !== 0 ? { ...eye, altitudeM: eye.altitudeM - elevation } : eye;
}
