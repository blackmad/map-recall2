// Runtime shapes the game works in, as distinct from the extract shapes it
// loads. The split matters because world coordinates are game pixels projected
// around one route's centre: the same landmark has different x/y on the next
// route, so nothing here may be cached across routes.

import type { LngLat } from './extracts';

export interface WorldPoint {
  x: number;
  y: number;
}

/** A GeoJSON FeatureCollection, kept loose because it is only ever handed
 *  straight back to MapLibre for display. */
export interface GeoJsonFeatureCollection {
  type: 'FeatureCollection';
  features: GeoJsonFeature[];
}

export interface GeoJsonFeature {
  type: 'Feature';
  properties: Record<string, unknown>;
  geometry:
    | { type: 'Point'; coordinates: number[] }
    | { type: 'LineString'; coordinates: number[][] }
    | { type: 'Polygon'; coordinates: number[][][] }
    | { type: 'MultiPolygon'; coordinates: number[][][][] };
}

/** The handle MapLibre needs to set feature state on one drawn extrusion. */
export interface FeatureTarget {
  source: string;
  sourceLayer?: string;
  id: string | number;
}

/** Everything the landmark card can draw. Both curated landmarks and the
 *  stand-in cards for a clicked-but-unnamed building satisfy this, which is
 *  why the notice slot is typed on it rather than on `Landmark`. */
export interface LandmarkNotice {
  id: string;
  name: string;
  type?: string;
  /** Chip words shown instead of `type` (already translated): ARTWORK, CAFÉ, never BUILDING for a mapped node. */
  typeLabel?: string;
  detail?: string;
  longDetail?: string;
  /** Set when `detail` includes a generated fact rather than only the article
   *  lede, so the card can badge which kind of thing the player is being told. */
  factKind?: string;
  /** The generated story the card tells: the place it is kept under and its English text, the key of its longer version. */
  toldFact?: { featureId: string; text: string };
  /** Opening (when present) then the chosen fact, then further facts. The
   *  canvas card wraps `longDetail` on spaces; the expanded panel is
   *  `pre-wrap` HTML and reads better as one sentence per paragraph. */
  factTexts?: string[];
  imageUrl?: string;
  wikipediaUrl?: string;
  sourceUrl?: string;
  researchSourceUrl?: string;
  researchDetail?: string;
  wikidata?: string;
  wikipedia?: string;
  extractLang?: string;
  lngLat?: LngLat;
  geojson?: GeoJsonFeatureCollection;
  featureTarget?: FeatureTarget | null;
  /** A shop's card (overlay/ShopCard.tsx), drawn by the overlay instead of the canvas; the notice around it keeps the one-card rules. */
  shop?: { entry: import('../shopDirectory/format').ShopEntry; building: BuildingHit | null };
  /** What the highlight outlines for a shop: its own front, not the building. */
  front?: { wall: readonly [number, number, number, number]; heightM: number };
}

/** A landmark placed in the current route's world. */
export interface Landmark extends LandmarkNotice {
  type: string;
  x: number;
  y: number;
  /** The extract's own point in world px, before the road/canal snap of `x`/`y` (boat and bike only). Free Ride
   *  pins stand here (lane S5, #333); route targets keep the snapped `x`/`y`. */
  ownX?: number;
  ownY?: number;
  /** The building's outline in world px (closed rings; open lines for non-buildings), for the frontage test (landmarkFrontage.ts). Absent for a point-only landmark. */
  footprint?: WorldPoint[][];
  lngLat: LngLat;
  detail: string;
  longDetail: string;
  imageUrl: string;
  prominenceScore: number;
  wikipediaUrl: string;
  wikidata: string;
  wikipedia: string;
  extractLang: string;
  geojson: GeoJsonFeatureCollection;
  /** 60-day Wikipedia pageviews of the linked article (missing = unknown). */
  wikipediaPageviews60d?: number;
  /** Number of Wikipedia language sitelinks. */
  wikidataSitelinks?: number;
  /** Wikidata P1435 heritage-designation Q-ids (rijksmonument, UNESCO, …). */
  heritage?: string[];
  /** Wikidata P31 instance-of Q-ids, used for destination-kind weighting. */
  wikidataInstanceOf?: string[];
  /** Building-tile ids this landmark is, from `landmark-buildings.json`. Empty
   *  when it has no building; absent when the city has no resolved file. */
  buildingIds?: string[];
}

export interface Neighborhood {
  name: string;
  kind: string;
  rank: number;
  rings: WorldPoint[][];
  wikipediaExtract: string;
  imageUrl: string;
  imageAttribution: string;
  /** Set when the postcard borrows a containing district's photograph, so the
   *  card can say which area the picture actually shows. */
  imageArea?: string;
}

/** A bridge crossing placed in the world: the published crossing record plus
 *  its centre in game pixels. */
export interface BridgeCrossing extends WorldPoint {
  index: number;
  center: readonly [number, number];
  waterway: string | null;
  waterwayType: string | null;
  waterDistractors: string[];
  spans: number;
  /** The crossed waterway's centreline near this crossing, in world pixels
   *  (buildBridges). A street crossing asks only when the rider's track
   *  crosses it; see recallRules.findWaterCrossing. */
  waterLines?: WorldPoint[][];
}

export interface Bridge {
  id: string;
  /** The raw OSM way name: what the bridge is matched and keyed by. */
  name: string;
  /** The official spelling to show, when OSM's differs (bridgeDisplayNames.ts). */
  displayName?: string;
  lines: WorldPoint[][];
  crossings: BridgeCrossing[];
  distractors: string[];
  wikipediaUrl: string;
  detail: string;
}

/** What `vectorMap.inspectBuilding` reports for the footprint under a click. */
export interface BuildingHit {
  id?: string | number;
  name?: string;
  landmarkId?: string;
  /** Metres, from the streamed building tile. */
  height?: number;
  /** The exact installed mesh owner's plan, including its courtyard holes. */
  footprint?: import('../clickPoiInfo').PolygonGeometry;
  /** Set when the click hit a drawn POI label: `name` is the label's text, `lngLat` its point. */
  poi?: boolean;
  /** For a label hit: the building under the label (engine/labelPand.ts), whose id keys the facts register. */
  pand?: import('../engine/labelPand').LabelPand;
  lngLat: LngLat;
  /** Where the pointer met the drawn surface: on the wall, metres above the street, seen from `from`. */
  surface?: { lngLat: LngLat; heightM: number; from?: LngLat };
  geojson?: GeoJsonFeatureCollection;
  featureTarget: FeatureTarget | null;
}
