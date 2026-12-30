/**
 * Spatial grid index for O(1)-neighborhood landmark & hand-made building streaming (`?landmarkSpatialIndex=0` off).
 *
 * As the hand-modeled catalogue grows from ~1,500 buildings toward 10,000–100,000 Amsterdam panden, scanning
 * `this.models` linearly on every camera move (`_requestModelsPass` and `_loadableSlack`) scales as O(all city models).
 * Most models are local street buildings (`0 < heightMetres <= LANDMARK_LOW_M` and `radiusM <= MAX_LOCAL_CELL_RADIUS_M`)
 * whose discovery reach is bounded by `min(reachM, lowReachM)` (~400 m at street level) and the view frustum bounds.
 *
 * This index buckets local models into ~250 m equirectangular grid cells at startup (or whenever `this.models` changes)
 * and keeps tall landmarks, large-footprint complexes, unanchored models and procedural area specs (`minInstanceDistM`)
 * in a compact `farModels` list that is always checked alongside the overlapping local grid cells.
 */
import { DEFAULT_RESIDENCY_PAD, METRES_PER_DEGREE_LAT, type LngLatBounds } from '../engine/worldStreamer.js';
import { outsideSlack } from '../engine/viewSlack.js';
import { anchorDistanceM, LANDMARK_LOW_M } from './landmarkResidency.js';

export const DEFAULT_LANDMARK_CELL_M = 250;
export const MAX_LOCAL_CELL_RADIUS_M = 150;
/** Reference latitude for the local-metre grid (Amsterdam Centrum); padded by `COS_SAFETY` across all Dutch latitudes. */
const REF_LNG = 4.9;
const REF_LAT = 52.37;
const COS_REF = Math.cos((REF_LAT * Math.PI) / 180);
const METRES_PER_DEG_LNG_REF = METRES_PER_DEGREE_LAT * COS_REF;
/** Conservative cos(lat) safety margin across latitudes 50°–54°N so degree->cell spans never underestimate a metre radius. */
const COS_MIN_SAFE = 0.57;
const SLACK_SEARCH_BAND_M = 350;

export interface SpatialLandmarkSpec {
  id: string;
  heightMetres?: number;
  areaRadiusM?: number;
  btCullM?: number;
  minInstanceDistM?: (centre: { lng: number; lat: number }) => number;
  surveyed?: { anchor?: readonly [number, number] | null };
  footprint?: { centre?: readonly [number, number] | null; lengthMetres?: number; widthMetres?: number };
}

export interface SpatialIndexOptions {
  cellSizeM?: number;
  maxLocalRadiusM?: number;
  lowHeightCeilingM?: number;
  lazyBuildingTypes?: boolean;
}

export function specAnchorOf(spec: SpatialLandmarkSpec): readonly [number, number] | null {
  return spec.surveyed?.anchor ?? spec.footprint?.centre ?? null;
}

export function specRadiusMOf(spec: SpatialLandmarkSpec, lazyBuildingTypes = true): number {
  if (spec.areaRadiusM != null && lazyBuildingTypes) return spec.areaRadiusM;
  return Math.hypot(spec.footprint?.lengthMetres || 0, spec.footprint?.widthMetres || 0) / 2;
}

export class LandmarkSpatialIndex<T extends SpatialLandmarkSpec> {
  readonly allModels: readonly T[];
  readonly farModels: readonly T[];
  readonly cellSizeM: number;
  readonly maxBucketedRadiusM: number;
  private readonly cells = new Map<number, T[]>();
  private readonly lazyBt: boolean;

  constructor(models: readonly T[], options: SpatialIndexOptions = {}) {
    this.allModels = models;
    this.cellSizeM = Math.max(50, options.cellSizeM ?? DEFAULT_LANDMARK_CELL_M);
    const maxRadiusLimit = options.maxLocalRadiusM ?? MAX_LOCAL_CELL_RADIUS_M;
    const heightCeiling = options.lowHeightCeilingM ?? LANDMARK_LOW_M;
    this.lazyBt = options.lazyBuildingTypes ?? true;

    const far: T[] = [];
    let maxR = 0;
    for (const spec of models) {
      const anchor = specAnchorOf(spec);
      const radiusM = specRadiusMOf(spec, this.lazyBt);
      const h = spec.heightMetres;
      const isLocal = !!anchor
        && typeof spec.minInstanceDistM !== 'function'
        && Number.isFinite(anchor[0]) && Number.isFinite(anchor[1])
        && radiusM <= maxRadiusLimit
        && h !== undefined && h > 0 && h <= heightCeiling;
      if (!isLocal) {
        far.push(spec);
        continue;
      }
      // The view test pads by the footprint, the reach test by the area radius: the margin covers the larger.
      maxR = Math.max(maxR, radiusM, Math.hypot(spec.footprint?.lengthMetres || 0, spec.footprint?.widthMetres || 0) / 2);
      const key = this.cellKey(this.cellX(anchor![0]), this.cellY(anchor![1]));
      let bucket = this.cells.get(key);
      if (!bucket) this.cells.set(key, bucket = []);
      bucket.push(spec);
    }
    this.farModels = far;
    this.maxBucketedRadiusM = maxR;
  }

  get cellCount(): number { return this.cells.size; }

  private cellX(lng: number): number {
    return Math.floor(((lng - REF_LNG) * METRES_PER_DEG_LNG_REF) / this.cellSizeM);
  }

  private cellY(lat: number): number {
    return Math.floor(((lat - REF_LAT) * METRES_PER_DEGREE_LAT) / this.cellSizeM);
  }

  /** Pack signed 16-bit grid indices `(ix, iy)` into one exact 32-bit integer Map key. */
  private cellKey(ix: number, iy: number): number {
    return ((ix + 32768) << 16) | ((iy + 32768) & 0xffff);
  }

  private lngBoundsForMetres(centre: { lng: number; lat: number }, reachM: number): [number, number] {
    const cos = Math.max(COS_MIN_SAFE, Math.cos((centre.lat * Math.PI) / 180) * 0.98);
    const dLng = reachM / (METRES_PER_DEGREE_LAT * cos);
    return [centre.lng - dLng, centre.lng + dLng];
  }

  /**
   * Return all models that could possibly satisfy `withinView(view, anchor, radius)` AND
   * `withinReach(anchor, centre, specReach, radius)`, where `localReachM` is the reach of low local buildings
   * (`Math.min(reachM, lowReachM)`). Every local model lives in at most one cell and `farModels` is disjoint, so the
   * returned list has no duplicates.
   */
  queryCandidates(
    view: LngLatBounds | null,
    centre: { lng: number; lat: number } | null,
    localReachM: number,
    pad: { lng: number; lat: number } = DEFAULT_RESIDENCY_PAD,
  ): readonly T[] {
    let west = -Infinity, east = Infinity, south = -Infinity, north = Infinity;
    const marginM = this.maxBucketedRadiusM + 16;

    if (view) {
      const dy = marginM / METRES_PER_DEGREE_LAT;
      const cosMin = Math.max(0.1, Math.min(
        Math.cos((view.south * Math.PI) / 180),
        Math.cos((view.north * Math.PI) / 180),
      ) * 0.98);
      const dx = dy / cosMin;
      west = Math.max(west, view.west - pad.lng - dx);
      east = Math.min(east, view.east + pad.lng + dx);
      south = Math.max(south, view.south - pad.lat - dy);
      north = Math.min(north, view.north + pad.lat + dy);
    }

    if (centre && Number.isFinite(localReachM)) {
      const rM = Math.max(0, localReachM) + marginM;
      const dLat = rM / METRES_PER_DEGREE_LAT;
      const [w, e] = this.lngBoundsForMetres(centre, rM);
      west = Math.max(west, w);
      east = Math.min(east, e);
      south = Math.max(south, centre.lat - dLat);
      north = Math.min(north, centre.lat + dLat);
    }

    if (!Number.isFinite(west) || !Number.isFinite(east) || !Number.isFinite(south) || !Number.isFinite(north)) {
      return this.allModels;
    }
    if (west > east || south > north) return this.farModels;

    const ix0 = this.cellX(west), ix1 = this.cellX(east);
    const iy0 = this.cellY(south), iy1 = this.cellY(north);
    if (ix1 - ix0 > 4096 || iy1 - iy0 > 4096) return this.allModels;
    if ((ix1 - ix0 + 1) * (iy1 - iy0 + 1) > this.cells.size * 2 && this.cells.size > 32) {
      return this.allModels;
    }

    const out: T[] = [];
    for (let iy = iy0; iy <= iy1; iy++) {
      for (let ix = ix0; ix <= ix1; ix++) {
        const bucket = this.cells.get(this.cellKey(ix, iy));
        if (bucket) for (let k = 0; k < bucket.length; k++) out.push(bucket[k]);
      }
    }
    for (let k = 0; k < this.farModels.length; k++) out.push(this.farModels[k]);
    return out;
  }

  /**
   * Conservative O(1)-neighborhood lower bound on `_loadableSlack(view)` (`viewSlack.ts canSkipWalk`):
   * scans `farModels` plus local cells within `localReachM + SLACK_SEARCH_BAND_M` (or `view + SLACK_SEARCH_BAND_M`).
   * Any unloaded local model outside the scanned band is guaranteed to have `slack >= SLACK_SEARCH_BAND_M / 111_320`,
   * so capping `slack` by that floor never overestimates the true minimum slack (`canSkipWalk` never misses a model).
   */
  minLoadableSlack(params: {
    view: LngLatBounds;
    centre: { lng: number; lat: number } | null;
    localReachM: number;
    isExcluded(spec: T): boolean;
    reachOf(spec: T): number;
    radiusOf(spec: T): number;
    bandM?: number;
  }): number {
    const { view, centre, localReachM, isExcluded, reachOf, radiusOf } = params;
    const bandM = params.bandM ?? SLACK_SEARCH_BAND_M;
    let slack = Infinity;

    const evalSpec = (spec: T) => {
      if (isExcluded(spec)) return;
      const anchor = specAnchorOf(spec), radius = radiusOf(spec);
      let s = outsideSlack(view, anchor, radius);
      const specReach = reachOf(spec);
      if (centre && typeof spec.minInstanceDistM === 'function' && this.lazyBt) {
        const btLim = spec.btCullM || 750;
        const cap = Number.isFinite(specReach) ? Math.min(specReach, btLim) : btLim;
        s = Math.max(s, (spec.minInstanceDistM(centre) - cap) / METRES_PER_DEGREE_LAT);
      } else if (centre && Number.isFinite(specReach) && anchor) {
        s = Math.max(s, (anchorDistanceM(anchor, centre) - radius - specReach) / METRES_PER_DEGREE_LAT);
      }
      if (s < slack) slack = s;
    };

    const marginM = this.maxBucketedRadiusM + bandM + 16;
    let useBandFloor = false;
    let west = -Infinity, east = Infinity, south = -Infinity, north = Infinity;

    if (centre && Number.isFinite(localReachM)) {
      const rM = Math.max(0, localReachM) + marginM;
      const dLat = rM / METRES_PER_DEGREE_LAT;
      const [w, e] = this.lngBoundsForMetres(centre, rM);
      west = w; east = e; south = centre.lat - dLat; north = centre.lat + dLat;
      useBandFloor = true;
    } else {
      const dy = marginM / METRES_PER_DEGREE_LAT;
      const cosMin = Math.max(0.1, Math.min(
        Math.cos((view.south * Math.PI) / 180),
        Math.cos((view.north * Math.PI) / 180),
      ) * 0.98);
      const dx = dy / cosMin;
      west = view.west - DEFAULT_RESIDENCY_PAD.lng - dx;
      east = view.east + DEFAULT_RESIDENCY_PAD.lng + dx;
      south = view.south - DEFAULT_RESIDENCY_PAD.lat - dy;
      north = view.north + DEFAULT_RESIDENCY_PAD.lat + dy;
      useBandFloor = true;
    }

    const ix0 = this.cellX(west), ix1 = this.cellX(east);
    const iy0 = this.cellY(south), iy1 = this.cellY(north);
    if ((ix1 - ix0 + 1) * (iy1 - iy0 + 1) > this.cells.size && this.cells.size > 0) {
      for (let i = 0; i < this.allModels.length; i++) evalSpec(this.allModels[i]);
      return slack;
    }

    for (let k = 0; k < this.farModels.length; k++) evalSpec(this.farModels[k]);
    for (let iy = iy0; iy <= iy1; iy++) {
      for (let ix = ix0; ix <= ix1; ix++) {
        const bucket = this.cells.get(this.cellKey(ix, iy));
        if (bucket) for (let k = 0; k < bucket.length; k++) evalSpec(bucket[k]);
      }
    }
    if (useBandFloor && this.cells.size > 0) {
      slack = Math.min(slack, bandM / METRES_PER_DEGREE_LAT);
    }
    return slack;
  }
}

/** `?landmarkSpatialIndex=0` (or `window.__canalRecallLandmarkSpatialIndex = false`): linear O(N) model scan, as before. */
export function landmarkSpatialIndexFlag(search?: string): boolean {
  const g = globalThis as { __canalRecallLandmarkSpatialIndex?: unknown; location?: { search?: string } };
  if (search === undefined && typeof g.__canalRecallLandmarkSpatialIndex === 'boolean') return g.__canalRecallLandmarkSpatialIndex;
  try {
    const v = new URLSearchParams(search ?? g.location?.search ?? '').get('landmarkSpatialIndex');
    return !(v === '0' || v === 'false' || v === 'off');
  } catch { return true; }
}
