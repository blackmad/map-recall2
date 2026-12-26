// Shapes of the versioned Amsterdam extracts as they are actually shipped in
// `public/data/extracts/amsterdam/`. These describe the file on disk, not what
// the game would like it to contain: every field the runtime reads defensively
// is optional here, so the compiler forces the same defensiveness in code.

/** Extract coordinates are `[lat, lng]`. Display geometry is `[lng, lat]`. */
export type LatLng = readonly [number, number];
export type LngLat = readonly [number, number];

export interface LandmarkFeature {
  id: string;
  name: string;
  type?: string;
  center?: LatLng;
  /** Sourced public arrival/viewing point when it differs from the actual map pin. */
  routeCenter?: LatLng;
  path?: LatLng[];
  paths?: LatLng[][];
  funFact?: string;
  prominenceScore?: number;
  wikidata?: string;
  /** Other names Cmd-K finds it by (manualPoiCatalog: the model's name and researched aliases). */
  searchAliases?: string[];
  wikipedia?: string;
  wikipediaUrl?: string;
  wikipediaExtract?: string;
  wikipediaExtractLang?: string;
  /** The article's own lede when `wikipediaExtract` was translated from it
   *  (the Dutch game prints it, #307); `wikipediaUrl` is that article. */
  wikipediaExtractOriginal?: string;
  wikipediaExtractOriginalLang?: string;
  wikipediaImageUrl?: string;
  sourceUrl?: string;
  researchSourceUrl?: string;
  researchDetail?: string;
  /** 60-day Wikipedia pageviews of the linked article (missing = unknown). */
  wikipediaPageviews60d?: number;
  /** Number of Wikipedia language sitelinks (a proxy for international fame). */
  wikidataSitelinks?: number;
  /** Wikidata P1435 heritage-designation Q-ids (rijksmonument, UNESCO, …). */
  heritage?: string[];
  /** Wikidata P31 instance-of Q-ids, used for destination-kind weighting. */
  wikidataInstanceOf?: string[];
  manualPoi?: boolean;
  nativeKitPoi?: boolean;
  modelId?: string;
  buildingIds?: string[];
}

export interface BoundaryFeature {
  id: string;
  name: string;
  kind: string;
  /** Polygons, each an array of rings, each ring an array of `[lat, lng]`. */
  geometry?: LatLng[][][];
}

export interface NeighborhoodEnrichment {
  name: string;
  wikipediaExtract?: string;
  imageUrl?: string;
  imageAttribution?: string;
}

export interface BridgeFeature {
  id: string;
  name?: string;
  /** Official spelling to show; `name` stays OSM's (bridgeDisplayNames.ts). */
  displayName?: string;
  center?: LatLng;
  path?: LatLng[];
  paths?: LatLng[][];
  distractors?: string[];
  carriesRailway?: boolean;
  carriesRoad?: boolean;
  wikipediaUrl?: string;
  wikipediaExtract?: string;
  /** Set only when the lede is not English. */
  wikipediaExtractLang?: string;
  wikipediaImageUrl?: string;
}

/** One physical span-crossing of a named bridge, precomputed by
 *  `scripts/build-bridge-crossings.ts`. */
export interface PublishedCrossing {
  index: number;
  center: LatLng;
  waterway: string | null;
  waterwayType: string | null;
  waterDistractors: string[];
  spans: number;
}

export interface BridgeCrossingIndex {
  bridges?: Record<string, PublishedCrossing[] | undefined>;
}

export interface StreetKnowledgeEntry {
  id?: string;
  name: string;
  type?: string;
  /** From `streets.json` / `water.json` so we can resolve the English article. */
  wikidata?: string;
  wikipedia?: string;
  wikipediaUrl?: string;
  wikipediaExtract?: string;
  wikipediaExtractLang?: string;
  /** Commons / Wikipedia page image when the enricher found one. Street and
   *  water cards use the same notice slot as landmarks, so this must travel. */
  wikipediaImageUrl?: string;
  /** Why the street is called this, from the municipal register, in English
   *  (`street-name-origins.json`; see scripts/fetch-street-name-origins.ts). */
  nameOrigin?: string;
  /** The register's own Dutch sentence for the same name (NL mode). */
  nameOriginNl?: string;
  /** The origin as one written sentence, for the line under the street sign (streetStory.ts). */
  nameLine?: string;
  nameLineNl?: string;
  /** For a bridge: its number, type, material and year from the city's
   *  bridge register (`bridge-register.json`), as one sentence. */
  structureFact?: string;
  /** Curated street geometry — used for transit corridor street quizzes. */
  path?: LatLng[];
  paths?: LatLng[][];
  distractors?: string[];
}
