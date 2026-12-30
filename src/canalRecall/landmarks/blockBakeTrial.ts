/**
 * URL flags, constants, and runtime state helpers for the 1-block pre-baked canal house trial
 * (Singel 364–388 / Herengracht 325–361, 28 houses across 7 existing landmark models around 52.3694, 4.8874).
 *
 * Strictly gated behind `?blockBake=1` (OFF by default).
 *
 * Exact URL query switch names:
 *   - `blockBake=1`          Enable the pre-baked trial block (default: off / `0`).
 *   - `blockBakeSwapM=<m>`   Change distance in metres from the block footprint box where the 7 full models
 *                            replace the far block (default: `DEFAULT_BLOCK_BAKE_SWAP_M`).
 *   - `blockBakeFarOnly=1`   Keep only the far block resident at all distances (for side-by-side comparison renders).
 */
import { urlParams } from '../urlParams.ts';

export const BLOCK_BAKE_PARAM = 'blockBake';
export const BLOCK_BAKE_SWAP_M_PARAM = 'blockBakeSwapM';
export const BLOCK_BAKE_FAR_ONLY_PARAM = 'blockBakeFarOnly';

/** Default swap distance in metres (nearest distance among 180 / 250 / 300 m where the swap is imperceptible). */
export const DEFAULT_BLOCK_BAKE_SWAP_M = 180;

/** Hysteresis margin in metres before dropping the 7 full models back to the far block when riding away. */
export const TRIAL_BLOCK_SWAP_HYSTERESIS_M = 45;

/** Far-block load reach in metres (well ahead of 600+ m Singel and Herengracht corridor sightlines). */
export const TRIAL_FAR_BLOCK_REACH_M = 1400;

export const TRIAL_FAR_BLOCK_ID = 'trial-singel-herengracht-block-far';
export const TRIAL_FAR_BLOCK_MODEL_URL = './models/trial-singel-herengracht-block.far.glb';
export const TRIAL_BLOCK_ANCHOR: readonly [number, number] = [4.88735, 52.36940];

/** Bounding box `[west, south, east, north]` of the 28-house block footprints. */
export const TRIAL_BLOCK_LNG_LAT_BOX: readonly [number, number, number, number] = [
  4.88710,
  52.36895,
  4.88760,
  52.36986,
];

export const TRIAL_BLOCK_COVERED_IDS = [
  'singel-364-372',
  'singel-374-388',
  'herengracht-325-329',
  'herengracht-331-335',
  'herengracht-339-351',
  'herengracht-353-355',
  'herengracht-357-361',
] as const;

/** Strictly `true` only when `?blockBake=1` is present in `search`. Off by default. */
export function blockBakeEnabled(search = ''): boolean {
  try {
    return urlParams(search).get(BLOCK_BAKE_PARAM) === '1';
  } catch {
    return false;
  }
}

/** True when `?blockBake=1` and `?blockBakeFarOnly=1` are both active. */
export function blockBakeFarOnly(search = ''): boolean {
  if (!blockBakeEnabled(search)) return false;
  try {
    const v = urlParams(search).get(BLOCK_BAKE_FAR_ONLY_PARAM);
    return v === '1' || v === 'true';
  } catch {
    return false;
  }
}

/** Swap distance in metres (`?blockBakeSwapM=<metres>`), clamped to `[50, 1200]`. */
export function blockBakeSwapM(search = ''): number {
  try {
    const raw = urlParams(search).get(BLOCK_BAKE_SWAP_M_PARAM);
    if (raw !== null && raw !== '') {
      const n = Number(raw);
      if (Number.isFinite(n) && n > 0) {
        return Math.max(50, Math.min(1200, n));
      }
    }
  } catch {
    /* default */
  }
  return DEFAULT_BLOCK_BAKE_SWAP_M;
}

/** Planar distance in metres from `{ lng, lat }` (or `[lng, lat]`) to `TRIAL_BLOCK_LNG_LAT_BOX`. */
export function trialBlockDistanceM(
  point: { lng: number; lat: number } | readonly [number, number] | null | undefined,
): number {
  if (!point) return Infinity;
  const lng = Array.isArray(point) ? point[0] : (point as { lng: number }).lng;
  const lat = Array.isArray(point) ? point[1] : (point as { lat: number }).lat;
  if (!Number.isFinite(lng) || !Number.isFinite(lat)) return Infinity;
  const [w, s, e, n] = TRIAL_BLOCK_LNG_LAT_BOX;
  const cos = Math.cos((((s + n) * 0.5) * Math.PI) / 180);
  const dx = (lng < w ? w - lng : lng > e ? lng - e : 0) * 111_320 * cos;
  const dy = (lat < s ? s - lat : lat > n ? lat - n : 0) * 111_320;
  return Math.hypot(dx, dy);
}

export interface CoveredSuppressModel {
  id: string;
  suppressOsmIds: string[];
}

export interface TrialBlockRuntimeState {
  enabled: true;
  farId: string;
  farOnly: boolean;
  swapM: number;
  hysteresisM: number;
  farReachM: number;
  fullIds: Set<string>;
  activeMode: 'far' | 'full';
  farSpec: Record<string, unknown>;
}

/**
 * Build runtime state and synthetic far-block spec if `?blockBake=1` is enabled and all 7 covered models
 * are present in `models` (so single-model gallery/review pages are never altered).
 */
export function createTrialBlockRuntimeState(
  search: string,
  models: readonly Record<string, any>[],
): TrialBlockRuntimeState | null {
  if (!blockBakeEnabled(search)) return null;
  const byId = new Map<string, Record<string, any>>();
  for (const m of models) {
    if (m && typeof m.id === 'string') byId.set(m.id, m);
  }
  for (const id of TRIAL_BLOCK_COVERED_IDS) {
    if (!byId.has(id)) return null;
  }

  const suppressSet = new Set<string>();
  const coveredSuppressModels: CoveredSuppressModel[] = [];
  for (const id of TRIAL_BLOCK_COVERED_IDS) {
    const spec = byId.get(id)!;
    const ids = Array.isArray(spec.suppressOsmIds) ? spec.suppressOsmIds.map(String) : [];
    for (const osmId of ids) suppressSet.add(osmId);
    coveredSuppressModels.push({ id, suppressOsmIds: ids });
  }

  const farSpec: Record<string, unknown> = {
    id: TRIAL_FAR_BLOCK_ID,
    name: 'Singel 364–388 / Herengracht 325–361 (pre-baked far block)',
    landmarkId: '',
    buildingCategory: 'landmark',
    modelUrl: TRIAL_FAR_BLOCK_MODEL_URL,
    suppressOsmIds: [...suppressSet],
    coveredSuppressModels,
    spatialSuppression: false,
    heightMetres: 20.9,
    heightToleranceMetres: 1,
    groundAltitudeMetres: 0,
    facingOffsetDegrees: 0,
    bagYear: 1720,
    footprint: {
      centre: [...TRIAL_BLOCK_ANCHOR],
      headingDegrees: 0,
      lengthMetres: 104,
      widthMetres: 42,
    },
    surveyed: {
      anchor: [...TRIAL_BLOCK_ANCHOR],
      northOffsetDegrees: 0,
      source: 'Pre-baked 28-house trial block from 7 surveyed landmark GLBs (Step 2 far version).',
    },
    attribution: byId.get(TRIAL_BLOCK_COVERED_IDS[0])!.attribution,
    trialFarBlock: true,
    preGrounded: true,
  };

  return {
    enabled: true,
    farId: TRIAL_FAR_BLOCK_ID,
    farOnly: blockBakeFarOnly(search),
    swapM: blockBakeSwapM(search),
    hysteresisM: TRIAL_BLOCK_SWAP_HYSTERESIS_M,
    farReachM: TRIAL_FAR_BLOCK_REACH_M,
    fullIds: new Set<string>(TRIAL_BLOCK_COVERED_IDS),
    activeMode: 'far',
    farSpec,
  };
}
