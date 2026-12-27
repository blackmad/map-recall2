/**
 * Per-pand rendering mode classification, city-wide scoreboard math, and z14
 * footprint tile addressing for coverage.html.
 *
 * Pure and typed: `scripts/coverage/build-coverage.ts` uses this to classify
 * every BAG pand and emit compact per-tile lookup files (`pands/14/x/y.json.gz`),
 * and `src/canalRecall/coverage/page.ts` uses it for the scoreboard, explainer,
 * and interactive footprint map.
 */
import type { TierId } from './coverage';

export type RenderModeFamily = 'model' | 'kit' | 'described' | 'retired' | 'generic';

export const RENDER_MODES = [
  {
    id: 'bespoke',
    code: 0,
    label: 'Hand-made landmark model',
    shortLabel: 'Hand-made model',
    family: 'model' as RenderModeFamily,
    defaultOn: true,
    colorLight: '#b42318',
    colorDark: '#f87171',
    summary: 'Hand-written 3D model (from the placed-model and manual-landmark lists); replaces the plain shape underneath.',
  },
  {
    id: 'chunk',
    code: 1,
    label: 'Row-of-houses building set',
    shortLabel: 'Row set',
    family: 'model' as RenderModeFamily,
    defaultOn: true,
    colorLight: '#d95f02',
    colorDark: '#fb923c',
    summary: 'A 3D model of a whole row of houses, assembled from a district house-type building set (from the street-row data file).',
  },
  {
    id: 'largeRecipe',
    code: 2,
    label: 'Large-building template model',
    shortLabel: 'Large template',
    family: 'model' as RenderModeFamily,
    defaultOn: true,
    colorLight: '#a21caf',
    colorDark: '#e879f9',
    summary: 'Template-built 3D model for large blocks, complexes or factory halls (from the large-building template list).',
  },
  {
    id: 'ordinaryGlb',
    code: 3,
    label: 'Hand-built ordinary model',
    shortLabel: 'Ordinary model',
    family: 'model' as RenderModeFamily,
    defaultOn: true,
    colorLight: '#b45309',
    colorDark: '#fbbf24',
    summary: 'Hand-built 3D model of an ordinary building, not built from a template.',
  },
  {
    id: 'buildingType',
    code: 4,
    label: 'Building-type model',
    shortLabel: 'Building type',
    family: 'model' as RenderModeFamily,
    defaultOn: true,
    colorLight: '#1d4ed8',
    colorDark: '#60a5fa',
    summary: 'One 3D model of a post-war building type placed on every matching outline (from the building-type data file).',
  },
  {
    id: 'landmarkKit',
    code: 5,
    label: 'Landmark building set on a plain shape',
    shortLabel: 'Landmark set',
    family: 'kit' as RenderModeFamily,
    defaultOn: true,
    colorLight: '#6d28d9',
    colorDark: '#a78bfa',
    summary: 'Towers, spires, roofs and halls built by rule (the landmark building sets) added onto the plain BAG/OpenStreetMap shapes.',
  },
  {
    id: 'described',
    code: 6,
    label: 'Plain shape with recorded details',
    shortLabel: 'With details',
    family: 'described' as RenderModeFamily,
    defaultOn: true,
    colorLight: '#0f766e',
    colorDark: '#2dd4bf',
    summary: 'The streamed plain city shape steered by a published written house description (read from photos or the monument registers).',
  },
  {
    id: 'houseRecipe',
    code: 7,
    label: 'Per-house template model (retired)',
    shortLabel: 'Retired template',
    family: 'retired' as RenderModeFamily,
    defaultOn: false,
    colorLight: '#8c6d46',
    colorDark: '#c2a878',
    summary: 'Older per-house model from a street survey; off by default (?streetChunks=0 turns it back on).',
  },
  {
    id: 'generic',
    code: 8,
    label: 'Plain fallback shape',
    shortLabel: 'Plain',
    family: 'generic' as RenderModeFamily,
    defaultOn: true,
    colorLight: '#cfc8ba',
    colorDark: '#47423a',
    summary: 'Fallback period facade details on a shape built from the BAG register outline, 3DBAG register height and build year.',
  },
] as const;

export type RenderModeId = typeof RENDER_MODES[number]['id'];
export const RENDER_MODE_IDS: readonly RenderModeId[] = RENDER_MODES.map(m => m.id);
export const RENDER_MODE_BY_CODE: readonly (typeof RENDER_MODES[number])[] = RENDER_MODES;
export const RENDER_MODE_BY_ID: Readonly<Record<RenderModeId, typeof RENDER_MODES[number]>> = Object.fromEntries(
  RENDER_MODES.map(m => [m.id, m]),
) as Record<RenderModeId, typeof RENDER_MODES[number]>;

export const EXPERIMENTAL_MODES = [
  { flag: '?rowFront=1', label: 'Whole-row fronts', note: 'Whole rows of houses drawn together as one.' },
  { flag: '?designUnits=1', label: 'Shared designs', note: 'Street segments that share one design, with unified roofs.' },
  { flag: '?retailGround=1 / ?shopRun=1', label: 'Shopfront patterns & runs', note: 'Ground-floor shop patterns and shop anchors on plain shapes.' },
  { flag: 'DetailedBuildings toggle', label: '3DBAG detailed 3D map (live)', note: 'Live detailed 3D buildings from 3DBAG (the 3D building register), switched separately from the generated city.' },
] as const;

/**
 * Resolve a pand's single winning render mode from its tier plus whether a
 * published HouseSpec or monument register record enriches it.
 */
export function resolveRenderMode(
  tier: TierId | undefined,
  opts: { hasHouseSpec?: boolean; hasMonumentRegister?: boolean } = {},
): RenderModeId {
  if (tier && tier !== 'generic') return tier;
  if (opts.hasHouseSpec || opts.hasMonumentRegister) return 'described';
  return 'generic';
}

export type RenderModeCounts = Record<RenderModeId, number>;

export function emptyRenderModeCounts(): RenderModeCounts {
  return Object.fromEntries(RENDER_MODE_IDS.map(id => [id, 0])) as RenderModeCounts;
}

export type ScoreboardSummary = {
  total: number;
  modelled: number;
  described: number;
  covered: number;
  generic: number;
  modelledShare: number;
  describedShare: number;
  coveredShare: number;
  genericShare: number;
  counts: RenderModeCounts;
};

/** Summarize render-mode counts into headline coverage numbers (default-on gametime view). */
export function summarizeRenderModes(counts: RenderModeCounts): ScoreboardSummary {
  let total = 0;
  let modelled = 0;
  let described = 0;
  for (const m of RENDER_MODES) {
    const n = counts[m.id] ?? 0;
    total += n;
    if (m.defaultOn && (m.family === 'model' || m.family === 'kit')) modelled += n;
    else if (m.defaultOn && m.family === 'described') described += n;
  }
  const covered = modelled + described;
  const generic = Math.max(0, total - covered);
  const denom = Math.max(1, total);
  return {
    total,
    modelled,
    described,
    covered,
    generic,
    modelledShare: modelled / denom,
    describedShare: described / denom,
    coveredShare: covered / denom,
    genericShare: generic / denom,
    counts,
  };
}

/** Compact per-z14-tile pand render-mode lookup written by build-coverage.ts. */
export type PandTileModes = {
  v: 1;
  /** Short 16-digit pand id -> RenderMode code (only non-generic entries are stored). */
  t: Record<string, number>;
  /** Short 16-digit pand id -> human-readable owning source label (model/chunk/type/kit/spec). */
  s?: Record<string, string>;
};

export function shortPandId(id: string): string {
  return id.startsWith('NL.IMBAG.Pand.') ? id.slice(14) : id;
}

export const PAND_TILE_ZOOM = 14;

/** Convert [lng, lat] in degrees to slippy tile [x, y] at zoom `z`. */
export function lngLatToTile(lng: number, lat: number, z = PAND_TILE_ZOOM): [number, number] {
  const n = 2 ** z;
  const x = Math.floor(((lng + 180) / 360) * n);
  const rad = (lat * Math.PI) / 180;
  const y = Math.floor(((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * n);
  return [Math.max(0, Math.min(n - 1, x)), Math.max(0, Math.min(n - 1, y))];
}

/** Inverse of page.ts `merc`: projected pseudo-degrees [mx, my] -> [lng, lat]. */
export function unmerc([mx, my]: [number, number]): [number, number] {
  const lat = (2 * Math.atan(Math.exp((my * Math.PI) / 180)) - Math.PI / 2) * (180 / Math.PI);
  return [mx, lat];
}

/** Enumerate z14 tiles overlapping a [west, south, east, north] lng/lat box, capped at `maxTiles`. */
export function tilesInLngLatBox(
  west: number,
  south: number,
  east: number,
  north: number,
  z = PAND_TILE_ZOOM,
  maxTiles = 48,
): Array<[number, number]> {
  const [x0, y0] = lngLatToTile(west, north, z);
  const [x1, y1] = lngLatToTile(east, south, z);
  const out: Array<[number, number]> = [];
  for (let x = x0; x <= x1; x++) {
    for (let y = y0; y <= y1; y++) {
      out.push([x, y]);
      if (out.length >= maxTiles) return out;
    }
  }
  return out;
}
