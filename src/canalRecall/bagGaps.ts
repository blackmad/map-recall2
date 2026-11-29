/**
 * Register gaps: BAG pands that stand (status in use) but that the city tiles do not draw.
 *
 * The city layer (building-tiles / bag-tiles z14) is built from the cached 3DBAG
 * release plus a few OSM tiers (scripts/build-lod1-city.ts). A pand that 3DBAG
 * never reconstructed is not in the tiles, and the OSM outline over it is
 * dropped too: build-lod1-city keeps an unmatched OSM outline inside BAG
 * coverage only when it is a part, stacked or named ("digitisation
 * disagreement" rule, `suppressedUnmatched`). Result: an empty paved lot where
 * a block stands. User report 2026-10-16: Prinsengracht 221-227
 * (NL.IMBAG.Pand.0363100012169308, 1939, 53 dwellings, ~2,300 m2) is absent
 * from 3DBAG v20250903 and from both tile sets, so the game drew a bare lot
 * between the Prinsengracht 211-217 warehouses and the Leliegracht corner.
 *
 * This module is the pure half: which register pands are gaps, and the tile
 * feature that fills one from the BAG footprint and an AHN-measured height.
 * The CLIs are scripts/survey-bag-gaps.ts (survey + heights, staging),
 * scripts/publish-bag-gaps.ts (append to the tiles) and scripts/check-bag-gaps.ts.
 */
import { overlapFraction, ringAreaM2, type Footprint, type LngLat, type Ring, type TileBuilding } from './landmarks/osmUnderModels';

export const PAND_PREFIX = 'NL.IMBAG.Pand.';

/** BAG statuses of a building that physically stands. Permits / started builds / demolished are not gaps. */
export const STANDING_STATUSES: ReadonlySet<string> = new Set([
  'Pand in gebruik', 'Pand in gebruik (niet ingemeten)', 'Verbouwing pand', 'Sloopvergunning verleend', 'Pand buiten gebruik',
]);

/** A pand is drawn by the tiles when this share of its area lies under tile features (any id). */
export const MIN_TILE_COVER = 0.5;
/** Smaller footprints are reported but not filled (sheds, meter cabinets, digitisation slivers). */
export const MIN_FILL_AREA_M2 = 10;
/** AHN must see a structure at least this tall above the ground, or the pand is not filled. */
export const MIN_FILL_HEIGHT_M = 2;
/** A gap already this much under other tile features is a digitisation disagreement; filling it would z-fight. */
export const MAX_FILL_TILE_COVER = 0.2;
/**
 * PDOK's AHN dsm_05m is AHN4 (Amsterdam flown 2020): a pand built later may show its
 * predecessor or a building site, so it is listed for review, not filled.
 */
export const MAX_FILL_YEAR = 2019;
/**
 * Bigger complexes need a look before one flat p70 box stands in for them,
 * unless AHN sees a real mass over them: the held list hid Wibautstraat 150
 * (5,557 m², 20 m, Pauwenpad) and Gelderlandplein (3.2 ha, 7.7 m), while the
 * low ones are car parks under a square (< 1 m).
 */
export const MAX_FILL_AREA_M2 = 5000;
export const MIN_LARGE_FILL_HEIGHT_M = 5;

/** A gap partly under a drawn model (an annex in a church's notch) is the model lane's call, not a box's. */
export const MAX_FILL_MODEL_COVER = 0.05;

/** A fill across this much car-road centreline stands in the road (Amstel station's hole spans Julianaplein); look first. */
export const MAX_FILL_ROAD_M = 20;

/**
 * A gap under guessed outlines whose AHN top stands this far over its p70 is a
 * tower on a low base (a slab over a garage, a mall with flats): one p70 box
 * would flatten the tower and cover the base, so the guesses stay (and are
 * measured on their own, scripts/measure-guessed-heights.ts).
 */
export const MIXED_RIDGE_M = 10;

/**
 * A long thin strip is not a building one AHN p70 box can stand in for: over a 3-4 m wide strip p70 reads the trees and
 * quay walls beside it, and 3DBAG did not reconstruct one there. Olympiaplein 1 (NL.IMBAG.Pand.0363100012570748, 1932,
 * 156 m x 3.4 m along the Noorder Amstelkanaal, through the Lyceumbrug junction) was filled as a 4.6 m kit wall with
 * arched windows across the roads (feedback 1584a2dc "why is this being drawn like this? what is this building?").
 * Sliver: longest extent >= SLIVER_MIN_LENGTH_M and mean width (2 x area / perimeter) < SLIVER_MAX_WIDTH_M. In the
 * 2026-10 supplement of 1,795 fills it matches that one pand (the next-longest thin fills are 41-45 m).
 */
export const SLIVER_MIN_LENGTH_M = 60;
export const SLIVER_MAX_WIDTH_M = 6;
/** Longest extent and mean width (2 x area / perimeter, m) of a footprint, measured in local metres. */
export function stripShape(rings: readonly Ring[]): { lengthM: number; meanWidthM: number } {
  const r0 = rings[0];
  if (!r0?.length) return { lengthM: 0, meanWidthM: 0 };
  const lat0 = r0[0][1], kx = 111320 * Math.cos(lat0 * Math.PI / 180), ky = 110540;
  let area = 0, perim = 0, length = 0;
  for (const r of rings) {
    const p = r.map(([x, y]) => [(x - r0[0][0]) * kx, (y - lat0) * ky]);
    for (let i = 0; i + 1 < p.length; i++) { area += p[i][0] * p[i + 1][1] - p[i + 1][0] * p[i][1]; perim += Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]); }
    for (const a of p) for (const b of p) length = Math.max(length, Math.hypot(a[0] - b[0], a[1] - b[1]));
  }
  return { lengthM: length, meanWidthM: perim ? Math.abs(area) / perim : 0 };
}
export const isSliver = (rings: readonly Ring[]): boolean => { const s = stripShape(rings); return s.lengthM >= SLIVER_MIN_LENGTH_M && s.meanWidthM < SLIVER_MAX_WIDTH_M; };

export type FillDecision = 'fill' | 'sliver' | 'too-small' | 'half-drawn' | 'under-model' | 'newer-than-ahn' | 'too-large' | 'over-road' | 'no-ahn' | 'ahn-flat' | 'mixed-under-guess';

/** Whether a gap is filled from BAG + AHN, or why not (bounded and explainable: each reason is a count in the report). */
export function fillDecision(gap: BagGap, heights: AhnHeights | null): FillDecision {
  if (gap.areaM2 < MIN_FILL_AREA_M2) return 'too-small';
  if (gap.tileCover > MAX_FILL_TILE_COVER) return 'half-drawn';
  if ((gap.modelCover ?? 0) > MAX_FILL_MODEL_COVER) return 'under-model';
  if (gap.year !== null && gap.year > MAX_FILL_YEAR) return 'newer-than-ahn';
  if (gap.areaM2 > MAX_FILL_AREA_M2 && !(heights && heights.height >= MIN_LARGE_FILL_HEIGHT_M)) return 'too-large';
  if ((gap.roadInsideM ?? 0) >= MAX_FILL_ROAD_M) return 'over-road';
  if (gap.sliver) return 'sliver';
  if (!heights) return 'no-ahn';
  if (heights.height < MIN_FILL_HEIGHT_M) return 'ahn-flat';
  if (gap.guessIds?.length && heights.ridge - heights.height >= MIXED_RIDGE_M) return 'mixed-under-guess';
  return 'fill';
}

export interface RegisterPand { id: string; status: string; year: number | null; rings: Ring[] }

/**
 * An OSM outline with neither `height` nor `building:levels` is drawn at the 9 m
 * default (build-osm-buildings.ts). Such a guess does not count as drawing a pand:
 * four Jan van Zutphenstraat towers (2007-2009, AHN 29-37 m) were held as
 * half-drawn under 9 m guesses (2026-10-30). The fill replaces the guesses.
 */
export const osmHeightGuessed = (tags: Record<string, unknown>): boolean =>
  (tags.height === undefined || tags.height === '') && (tags['building:levels'] === undefined || tags['building:levels'] === '');
/** A guess this much inside a gap is part of it, and the fill replaces it. */
export const MIN_GUESS_INSIDE = 0.5;

export interface BagGap {
  id: string;
  status: string;
  year: number | null;
  areaM2: number;
  /** Share of the pand's area under tile features of other ids (0..1). */
  tileCover: number;
  centre: LngLat;
  /** Largest share of the pand under one drawn model's footprint (set by the survey). */
  modelCover?: number;
  /** Metres of car-road centreline inside the pand (set by the survey). */
  roadInsideM?: number;
  /** Guessed-height outlines inside the pand (osmHeightGuessed): left out of tileCover, replaced by the fill. */
  guessIds?: string[];
  /** A long thin strip (isSliver): never filled. */
  sliver?: boolean;
}

export const pandAreaM2 = (rings: readonly Ring[]): number => rings.reduce((a, r) => a + ringAreaM2(r), 0);

/** Area-weighted share of `rings` covered by `footprint`. */
export function coveredShare(rings: readonly Ring[], footprint: Footprint | readonly Ring[]): number {
  let total = 0, inside = 0;
  for (const r of rings) { const a = ringAreaM2(r); total += a; inside += a * overlapFraction(r, footprint); }
  return total ? inside / total : 0;
}

const centreOf = (rings: readonly Ring[]): LngLat => {
  const r = rings[0];
  let x = 0, y = 0;
  for (const [lng, lat] of r) { x += lng; y += lat; }
  return [x / r.length, y / r.length];
};

/**
 * Register pands the tiles do not draw: standing, not present by id, and less than
 * MIN_TILE_COVER of their area under tile features. `tilesNear` returns the tile
 * buildings around a pand (bounds lookup); `tileIds` is every id in the tiles.
 */
export function findBagGaps(
  pands: Iterable<RegisterPand>, tileIds: ReadonlySet<string>, tilesNear: (rings: readonly Ring[]) => readonly TileBuilding[],
  guessed: ReadonlySet<string> = new Set(),
): BagGap[] {
  const out: BagGap[] = [];
  for (const p of pands) {
    if (!STANDING_STATUSES.has(p.status) || !p.rings.length) continue;
    const id = p.id.startsWith(PAND_PREFIX) ? p.id : `${PAND_PREFIX}${p.id}`;
    if (tileIds.has(id)) continue;
    const others = tilesNear(p.rings).filter(b => b.id !== id);
    const guesses = others.filter(b => guessed.has(b.id) && coveredShare(b.rings, p.rings) >= MIN_GUESS_INSIDE);
    const near = others.filter(b => !guesses.includes(b)).flatMap(b => b.rings);
    const tileCover = near.length ? coveredShare(p.rings, near) : 0;
    if (tileCover >= MIN_TILE_COVER) continue;
    out.push({
      id, status: p.status, year: p.year, areaM2: Math.round(pandAreaM2(p.rings) * 10) / 10, tileCover: Math.round(tileCover * 1000) / 1000, centre: centreOf(p.rings),
      ...(guesses.length ? { guessIds: guesses.map(b => b.id).sort() } : {}),
      ...(isSliver(p.rings) ? { sliver: true } : {}),
    });
  }
  return out.sort((a, b) => b.areaM2 - a.areaM2);
}

/** Linear-interpolated quantile of finite values (q in 0..1); null when none. */
export function quantile(values: readonly number[], q: number): number | null {
  const v = values.filter(Number.isFinite).sort((a, b) => a - b);
  if (!v.length) return null;
  const i = (v.length - 1) * q, lo = Math.floor(i), hi = Math.ceil(i);
  return v[lo] + (v[hi] - v[lo]) * (i - lo);
}

export interface AhnHeights { groundNap: number; height: number; eaves: number; ridge: number; samples: number }

/**
 * Heights above ground from AHN samples: `roofNap` = DSM inside the footprint,
 * `groundNap` = DTM around it (AHN's DTM is void under buildings). `height` is the
 * 70th percentile roof point like the 3DBAG `b3_h_dak_70p` the tiles carry; eaves
 * p10, ridge p95. Null when either side has too few samples.
 */
export function ahnHeights(roofNap: readonly number[], groundNap: readonly number[], minSamples = 8): AhnHeights | null {
  const roof = roofNap.filter(Number.isFinite), ground = groundNap.filter(Number.isFinite);
  if (roof.length < minSamples || ground.length < 3) return null;
  const g = quantile(ground, 0.5)!;
  const r2 = (v: number) => Math.round(v * 100) / 100;
  return { groundNap: r2(g), height: r2(quantile(roof, 0.7)! - g), eaves: r2(quantile(roof, 0.1)! - g), ridge: r2(quantile(roof, 0.95)! - g), samples: roof.length };
}

export interface SupplementFeature {
  type: 'Feature';
  properties: { id: string; tier: 3; minHeight: 0; height: number; heightSource: SupplementHeightSource; bagGap: true; year?: number; eaves?: number; ridge?: number; replaces?: string[]; newPand?: true; neighbours?: number };
  geometry: { type: 'Polygon'; coordinates: number[][][] } | { type: 'MultiPolygon'; coordinates: number[][][][] };
}

/** The tile feature that fills a gap; null when it should stay empty (too small, half drawn already, AHN sees nothing). */
export function supplementFeature(gap: BagGap, rings: readonly Ring[], heights: AhnHeights | null): SupplementFeature | null {
  if (fillDecision(gap, heights) !== 'fill' || !heights) return null;
  const r6 = (v: number) => Math.round(v * 1e6) / 1e6;
  const polys = rings.map(r => [r.map(([x, y]) => [r6(x), r6(y)])]);
  return {
    type: 'Feature',
    properties: {
      id: gap.id, tier: 3, minHeight: 0, height: heights.height, heightSource: 'ahn-dsm-p70', bagGap: true,
      ...(gap.year && gap.year > 1100 ? { year: gap.year } : {}),
      ...(heights.eaves >= MIN_FILL_HEIGHT_M ? { eaves: heights.eaves } : {}), // p10 on a courtyard pand is the yard, not an eave
      ...(heights.ridge > heights.height ? { ridge: heights.ridge } : {}),
      ...(gap.guessIds?.length ? { replaces: gap.guessIds } : {}),
    },
    geometry: polys.length === 1 ? { type: 'Polygon', coordinates: polys[0] } : { type: 'MultiPolygon', coordinates: polys },
  };
}

/** Where a supplement height comes from: AHN DSM p70 (register gaps), or for pands newer than AHN/3DBAG the median of measured 3DBAG neighbours within 120 m, else a 3 / 9 m area default. */
export type SupplementHeightSource = 'ahn-dsm-p70' | 'neighbour-median' | 'area-default';

/** The building-tiles copy carries only the drawing keys (bag-tiles also keeps year/eaves/ridge). */
export const forBuildingTiles = (f: SupplementFeature): SupplementFeature => ({
  ...f, properties: { id: f.properties.id, tier: 3, minHeight: 0, height: f.properties.height, heightSource: f.properties.heightSource, bagGap: true, ...(f.properties.replaces ? { replaces: f.properties.replaces } : {}) },
});

/**
 * Appends supplement features to one tile's features: idempotent (an id already
 * present is left alone), replacing the guessed outlines a fill names (`replaces`), and disjoint (a feature already >= MIN_TILE_COVER under
 * existing features is skipped, so a later 3DBAG release that draws it wins).
 */
export function appendSupplement<T extends { properties: { id?: unknown }; geometry: unknown }>(
  existing: T[], additions: readonly SupplementFeature[], ringsOf: (g: unknown) => Ring[],
): { features: (T | SupplementFeature)[]; added: string[]; skipped: string[]; replaced: string[] } {
  // Guessed-height outlines a fill stands in for go first, so they neither block it nor stay inside it.
  const replace = new Set(additions.flatMap(a => a.properties.replaces ?? []));
  const replaced = existing.filter(f => replace.has(String(f.properties.id ?? ''))).map(f => String(f.properties.id));
  existing = existing.filter(f => !replace.has(String(f.properties.id ?? '')));
  const ids = new Set(existing.map(f => String(f.properties.id ?? '')));
  const rings = existing.flatMap(f => ringsOf(f.geometry));
  const features: (T | SupplementFeature)[] = [...existing], added: string[] = [], skipped: string[] = [];
  for (const a of additions) {
    if (ids.has(a.properties.id)) { skipped.push(a.properties.id); continue; }
    const own = ringsOf(a.geometry);
    if (rings.length && coveredShare(own, rings) >= MIN_TILE_COVER) { skipped.push(a.properties.id); continue; }
    features.push(a); added.push(a.properties.id); ids.add(a.properties.id);
  }
  return { features, added, skipped, replaced };
}

/**
 * Clearance under a pand's roof face that a car road runs beneath at grade.
 * Amstel station's 3DBAG roofs cover the Julianaplein underpass below the rail
 * viaduct; drawn from the ground they close the road, so they start here.
 */
export const DECK_CLEARANCE_M = 4.5;
/** Road metres under one roof face that make it a deck rather than a wall. */
export const DECK_MIN_ROAD_M = 5;
/** Only road this far inside a face's edge counts: roads hugging a wall are beside it, not under it. */
export const DECK_ROAD_INSET_M = 3;

export interface PartFace { rings: Ring[]; topM: number; roadInsideM: number; areaM2: number }
export interface PartFeature {
  type: 'Feature';
  properties: { id: string; pand: string; tier: 3; minHeight: number; height: number; heightSource: '3dbag-lod13-face'; bagGap: true; year?: number };
  geometry: { type: 'Polygon'; coordinates: number[][][] };
}

/** Tile id for one roof part of a pand (not a pand id: `isPandId` is a prefix test). */
export const partFeatureId = (pandId: string, index: number): string => `part:${pandId}:${index}`;

/**
 * An over-road hole drawn as its LoD1.3 roof parts: faces with no road under
 * them stand on the ground, faces over a road become decks above the
 * clearance, and a face too low to clear it is left out.
 */
export function overRoadPartFeatures(pandId: string, faces: readonly PartFace[], year: number | null): PartFeature[] {
  const r6 = (v: number) => Math.round(v * 1e6) / 1e6, r2 = (v: number) => Math.round(v * 100) / 100;
  const out: PartFeature[] = [];
  faces.forEach((face, i) => {
    if (face.areaM2 < MIN_FILL_AREA_M2 || face.topM < MIN_FILL_HEIGHT_M) return;
    const deck = face.roadInsideM >= DECK_MIN_ROAD_M;
    if (deck && face.topM < DECK_CLEARANCE_M + 1.5) return;
    out.push({
      type: 'Feature',
      properties: {
        id: partFeatureId(pandId, i), pand: pandId, tier: 3, minHeight: deck ? DECK_CLEARANCE_M : 0, height: r2(face.topM),
        heightSource: '3dbag-lod13-face', bagGap: true, ...(year !== null ? { year } : {}),
      },
      geometry: { type: 'Polygon', coordinates: face.rings.map(r => r.map(([x, y]) => [r6(x), r6(y)])) },
    });
  });
  return out;
}
