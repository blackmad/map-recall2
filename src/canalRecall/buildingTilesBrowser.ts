/**
 * Stream the complete LoD1 city into a MapLibre GeoJSON source.
 *
 * The decision logic — which tiles a viewport needs, what to evict — is in
 * `buildingTileSource.ts` and is tested without a browser. This is the part
 * that talks to the network and to MapLibre, kept thin on purpose.
 *
 * Load order matters for the first turn: the tile under the camera must win
 * the bandwidth race against its neighbours. Starting every wanted fetch with
 * `Promise.all` shared the pipe evenly, so a fat corner tile often landed
 * before the centre and the player spawned into a hole. Fetches now run with
 * a small concurrency limit, nearest-first, and are aborted when the camera
 * leaves them behind (the Damrak default view must not keep downloading once
 * the route start jumps elsewhere).
 *
 * It is deliberately safe to run before the tiles exist. The complete city is
 * ~16 MB of gzipped tiles published into the versioned extract as a reviewed
 * decision, so until that happens the index is absent, `available` stays false,
 * and the caller keeps whatever source it already had. That is why the probe is
 * a single request for the index rather than an assumption.
 */

import type { WorldOverlay } from './stoopWorldOverlay.js';
import { BoxGrid } from './engine/boxGrid.js';
import { hitchBegin, hitchEnd } from './engine/hitchRecorder.js';
import { joinSegments, tilesPublishEnabled } from './segmentedGrouping.js';
import { IdleBoxGrid, coverGridIdleEnabled } from './engine/idleBoxGrid.js';
import { dropNestedDuplicates } from './buildingNesting.js';
import {
  BuildingTileCache, BUILDING_TILE_ZOOM, buildingForLandmark, planTilesAhead, planSourceDiff, tileUrl,
  type BuildingFeature, type Bounds, type LandmarkBuildingQuery, type TileSetDir
} from './buildingTileSource.js';
import { bagTilesEnabled, hiddenIdsFor, type CoversFile } from './bagTiles.js';
import { tileFor, tileKey, tilesCovering } from './slippyTiles.js';
// The per-area hand-over's helpers ride on this bundle's global (their reader, vector-map.js, is gone).
import { mapHasStyle, mapRemoved } from './mapStyle.js';
import { onViewChange, worldCameraOf } from './engine/worldCameraOf.js';
import type { WorldCamera } from './engine/worldViewApi.js';
import { introLandingArea } from './game/introFlight.js';
import { MotionEstimate, boxAround, lookAheadEnabled, lookAheadPoints } from './streamingLookAhead.js';
import { WorldCellClient, assembleTile, readWorldIndex, worldV1Enabled, type TilePart } from './world/worldCells.js';
import { footprintBox, rideBox, ringCells, ringFootprintEnabled, ringSignature } from './world/worldRing.js';
import { isAerialView } from './rendererShared/aerialView.js';
import { activeViewPriority, tileBox, viewRank } from './engine/viewPriority.js';
import { RingPacer, arrivalPaceOption } from './engine/arrivalPace.js';
import { citywideBuildingGroundPrior, citywideBuildingRoofPrior, citywideBuildingWallPrior, materialWallDisplayPrior } from './look/palette.js';

type GeoJsonSource = {
  setData(data: unknown): void;
  updateData?(diff: { remove?: string[]; add?: unknown[] }): void;
  on?(type: 'error', listener: (event: unknown) => void): void;
};
export type BuildingAppearancePrior={id:string;sourceId:string;geometryRevision:string;constructionYear:number|null;sideColour:string;sideColourSource?:'measured-accepted'|'procedural-prior-not-measured';sideColourObservationId?:string;sideColourSourceSha256?:string;sideColourReviewOrigin?:'human-visual-review'|'model-visual-review';sideColourReviewer?:string;roofColour:string;groundColour:string;groundFloorHeightM:number;roofShape:string|null;roofEavesHeightM:number|null;roofGeometrySource:string|null};
export type AppearanceStudyRoute={id:string;distanceM:number;source:'guided-route-source-graph';from:{id:string;name:string;lat:number;lng:number};to:{id:string;name:string;lat:number;lng:number}};
export type AppearanceAreaCatalogEntry={id:string;name:string;pointerUrl:string;lesson:boolean;priority:number};
type MapLike = {
  getSource(id: string): GeoJsonSource | undefined;
  getBounds(): { getWest(): number; getSouth(): number; getEast(): number; getNorth(): number };
  getCenter(): { lng: number; lat: number };
  getZoom(): number;
  on(event: string, handler: () => void): void;
  off?(event: string, handler: () => void): void;
  once?(event: string, handler: () => void): void;
};

/** How many building tiles may download at once. Two keeps the pipe busy
 *  without starving the camera tile the way an unbounded `Promise.all` did. */
export const BUILDING_TILE_LOAD_CONCURRENCY = 2;

const hex=async(bytes:ArrayBuffer)=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(value=>value.toString(16).padStart(2,'0')).join('');
/** Load the current experimental appearance map only after validating its
 * immutable release binding and exact bytes. Failure is intentionally left to
 * the caller: neutral complete-city styling remains the safe fallback. */
export async function loadVerifiedAppearanceRelease(pointerUrl:string,fetcher:typeof fetch=fetch):Promise<{releaseId:string;areaId:string;priors:Map<string,BuildingAppearancePrior>;studyRoute:AppearanceStudyRoute}>{
  const pointerResponse=await fetcher(pointerUrl,{cache:'no-store'});if(!pointerResponse.ok)throw Error('Appearance release pointer unavailable');const pointer=await pointerResponse.json(),artifact=pointer?.maplibreAppearance;if(pointer?.version!==1||!pointer.releaseId||!artifact?.url||!/^[a-f0-9]{64}$/.test(artifact.sha256))throw Error('Unsupported appearance release pointer');
  const response=await fetcher(artifact.url);if(!response.ok)throw Error('Appearance sidecar unavailable');const bytes=await response.arrayBuffer();if(await hex(bytes)!==artifact.sha256)throw Error('Appearance sidecar hash mismatch');const value=JSON.parse(new TextDecoder().decode(bytes));if(value.version!==1||value.releaseId!==pointer.releaseId||value.areaId!==pointer.areaId||!['procedural-prior-not-measured','per-building-wall-colour-provenance-v1'].includes(value.styleSource)||value.sourceBlockSha256!==pointer.sourceHashes?.block||!Array.isArray(value.buildings)||value.buildings.length!==artifact.buildings)throw Error('Appearance sidecar release binding mismatch');
  const priors=new Map<string,BuildingAppearancePrior>();for(const item of value.buildings){if(!/^NL\.IMBAG\.Pand\.\d+$/.test(item?.id)||!/^[a-f0-9]{64}$/.test(item.geometryRevision)||!/^#[a-f0-9]{6}$/i.test(item.sideColour)||!/^#[a-f0-9]{6}$/i.test(item.roofColour)||!/^#[a-f0-9]{6}$/i.test(item.groundColour)||!Number.isFinite(item.groundFloorHeightM)||item.groundFloorHeightM<2.5||item.groundFloorHeightM>5||!['source-slanted','flat',null].includes(item.roofShape)||item.roofEavesHeightM!==null&&(!Number.isFinite(item.roofEavesHeightM)||item.roofEavesHeightM<0||item.roofEavesHeightM>100)||item.roofGeometrySource!==null&&item.roofGeometrySource!=='3dbag-lod22-roof-surfaces'||priors.has(item.id)||value.styleSource==='per-building-wall-colour-provenance-v1'&&!['measured-accepted','procedural-prior-not-measured'].includes(item.sideColourSource)||value.styleSource==='procedural-prior-not-measured'&&item.sideColourSource==='measured-accepted'||item.sideColourSource==='measured-accepted'&&(!item.sideColourObservationId||!/^[a-f0-9]{64}$/.test(item.sideColourSourceSha256??'')||!['human-visual-review','model-visual-review'].includes(item.sideColourReviewOrigin)||typeof item.sideColourReviewer!=='string'||!item.sideColourReviewer.trim())||item.sideColourSource!=='measured-accepted'&&(item.sideColourObservationId!==undefined||item.sideColourSourceSha256!==undefined||item.sideColourReviewOrigin!==undefined||item.sideColourReviewer!==undefined))throw Error('Invalid appearance sidecar building');priors.set(item.id,{...item,sideColourSource:item.sideColourSource??'procedural-prior-not-measured'});}const route=value.studyRoute;if(route?.source!=='guided-route-source-graph'||!Number.isFinite(route.distanceM)||route.distanceM<100||![route.from,route.to].every(poi=>poi&&typeof poi.name==='string'&&[poi.lat,poi.lng].every(Number.isFinite)))throw Error('Invalid appearance sidecar study route');return{releaseId:value.releaseId,areaId:value.areaId,priors,studyRoute:route};
}
export async function loadVerifiedAppearancePriors(pointerUrl:string,fetcher:typeof fetch=fetch):Promise<Map<string,BuildingAppearancePrior>>{return(await loadVerifiedAppearanceRelease(pointerUrl,fetcher)).priors;}
/** Resolve every published district through one data-driven catalog. Duplicate
 * BAG identities are rejected instead of letting catalog order silently pick
 * which area wins; overlapping areas need an explicit future merge policy. */
export async function loadVerifiedAppearanceCatalog(catalogUrl:string,fetcher:typeof fetch=fetch):Promise<{entries:Array<AppearanceAreaCatalogEntry&{releaseId:string;areaId:string;studyRoute:AppearanceStudyRoute}>;priors:Map<string,BuildingAppearancePrior>;failures:Array<{id:string;message:string}>}>{
  const response=await fetcher(catalogUrl,{cache:'no-store'});if(!response.ok)throw Error('Appearance area catalog unavailable');const catalog=await response.json();if(catalog?.version!==1||!Array.isArray(catalog.areas)||!catalog.areas.length)throw Error('Unsupported appearance area catalog');
  const ids=new Set<string>(),pointers=new Set<string>();for(const entry of catalog.areas){if(!/^[a-z0-9][a-z0-9-]+$/.test(entry?.id)||typeof entry.name!=='string'||!entry.name.trim()||typeof entry.pointerUrl!=='string'||!entry.pointerUrl.startsWith('/')||typeof entry.lesson!=='boolean'||!Number.isInteger(entry.priority)||ids.has(entry.id)||pointers.has(entry.pointerUrl))throw Error('Invalid appearance area catalog entry');ids.add(entry.id);pointers.add(entry.pointerUrl);}
  const settled=await Promise.allSettled(catalog.areas.map(async(entry:AppearanceAreaCatalogEntry)=>{const release=await loadVerifiedAppearanceRelease(entry.pointerUrl,fetcher);if(release.areaId!==entry.id)throw Error('Appearance catalog area binding mismatch');return{...entry,release};})),failures=[] as Array<{id:string;message:string}>,loaded=[] as any[];settled.forEach((result,index)=>{if(result.status==='fulfilled')loaded.push(result.value);else failures.push({id:catalog.areas[index].id,message:String(result.reason instanceof Error?result.reason.message:result.reason)});});if(!loaded.length)throw Error(`No verified appearance catalog areas: ${failures.map(item=>item.id).join(', ')}`);const priors=new Map<string,BuildingAppearancePrior>(),entries=[] as Array<AppearanceAreaCatalogEntry&{releaseId:string;areaId:string;studyRoute:AppearanceStudyRoute}>;for(const item of loaded.sort((a:any,b:any)=>b.priority-a.priority||a.id.localeCompare(b.id))){for(const [id,prior]of item.release.priors){if(priors.has(id))throw Error(`Overlapping appearance catalog building: ${id}`);priors.set(id,prior);}entries.push({id:item.id,name:item.name,pointerUrl:item.pointerUrl,lesson:item.lesson,priority:item.priority,releaseId:item.release.releaseId,areaId:item.release.areaId,studyRoute:item.release.studyRoute});}return{entries,priors,failures};
}
const present=(value:unknown)=>value!==undefined&&value!==null&&value!=='';
export function decorateBuildingFeature(feature:BuildingFeature,priors:ReadonlyMap<string,BuildingAppearancePrior>):BuildingFeature{
  // A tower-podium tower (towerPodium.ts) wears its pand's identity: same prior, same palette draw.
  const properties=feature.properties??{},id=String(typeof properties.pand==='string'?properties.pand:properties.id??''),prior=priors.get(id);
  if(prior)return{...feature,properties:{...properties,sideColour:prior.sideColour,sideColourSource:prior.sideColourSource??'procedural-prior-not-measured',sideColourObservationId:prior.sideColourObservationId,sideColourSourceSha256:prior.sideColourSourceSha256,sideColourReviewOrigin:prior.sideColourReviewOrigin,sideColourReviewer:prior.sideColourReviewer,roofColour:prior.roofColour,groundColour:prior.sideColour,groundAppearanceStyleSource:'wall-inherited-not-independently-measured',groundFloorHeightM:prior.groundFloorHeightM,roofShape:prior.roofShape,roofEavesHeightM:prior.roofEavesHeightM,roofGeometrySource:prior.roofGeometrySource,constructionYear:prior.constructionYear,appearanceStyleSource:prior.sideColourSource??'procedural-prior-not-measured',appearanceGeometryRevision:prior.geometryRevision}};
  // The complete-city tiles also retain OSM outlines where BAG has no equivalent.
  // They need the same display prior; source identity does not imply mapped appearance.
  if(!/^(?:NL\.IMBAG\.Pand\.\d+|[wr]\d+)$/.test(id))return feature;
  const additions:Record<string,unknown>={};
  if(!['sideColour','colour','color'].some(key=>typeof properties[key]==='string'&&/^#[a-f0-9]{6}$/i.test(String(properties[key]).trim()))&&!materialWallDisplayPrior(properties.material)){additions.sideColour=citywideBuildingWallPrior(id);additions.groundColour=citywideBuildingGroundPrior(id);additions.groundFloorHeightM=3.2;additions.appearanceStyleSource='citywide-identity-palette-v3-not-measured';additions.wallAppearanceStyleSource='citywide-identity-palette-v3-not-measured';additions.groundAppearanceStyleSource='wall-inherited-not-independently-measured';}
  if(!present(properties.roofColour)&&(!present(properties.roofShape)||properties.roofShape==='flat')){additions.roofColour=citywideBuildingRoofPrior(id);additions.roofAppearanceStyleSource='citywide-flat-cap-palette-v3-not-measured';}
  return Object.keys(additions).length?{...feature,properties:{...properties,...additions}}:feature;
}

/** Decompress a published `.geojson.gz` tile into a FeatureCollection. */
async function readGzippedGeoJson(response: Response): Promise<{ features?: BuildingFeature[] }> {
  const bytes = new Uint8Array(await response.arrayBuffer());
  const gzipped = bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b;
  if (!gzipped) {
    return JSON.parse(new TextDecoder().decode(bytes)) as { features?: BuildingFeature[] };
  }
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('gzip building tiles need DecompressionStream');
  }
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  const text = await new Response(stream).text();
  return JSON.parse(text) as { features?: BuildingFeature[] };
}

/** See `BuildingTileStreamer.setTileEnricher`. */
/**
 * Each resident building carries its z14 tile (`t14`, `x/y`) by the facade layer's own rule (threeBuildingsBrowser.ts
 * tileKeyAt: the first vertex), so a MapLibre filter can tell the buildings the three.js layer already draws from
 * those it does not (vector-map.js wallsPerArea, lane LS 2026-11-14).
 */
export function buildingTile14(geometry: unknown): string | null {
  const g = geometry as { type?: string; coordinates?: unknown } | null;
  const c = g?.type === 'Polygon' ? (g.coordinates as number[][][])?.[0]?.[0] : g?.type === 'MultiPolygon' ? (g.coordinates as number[][][][])?.[0]?.[0]?.[0] : null;
  if (!c || !Number.isFinite(c[0]) || !Number.isFinite(c[1])) return null;
  const n = 2 ** 14, rad = c[1] * Math.PI / 180;
  return `${Math.floor(((c[0] + 180) / 360) * n)}/${Math.floor(((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * n)}`;
}
export function stampTile(features: readonly BuildingFeature[]): void {
  for (const f of features) {
    if (!f.properties) continue;
    const t = buildingTile14(f.geometry);
    if (t) (f.properties as Record<string, unknown>).t14 = t;
  }
}

export type TileEnricher = (tile: { z: number; x: number; y: number }, signal: AbortSignal) => Promise<((features: BuildingFeature[]) => void) | undefined | void>;

/** A tile that has not arrived by now is retried rather than waited on. */
const BUILDING_TILE_TIMEOUT_MS = 20_000;
/** How often a streamer whose map lost its style (WebGL context loss) checks for it again. */
const STYLE_WAIT_MS = 250;
const STYLE_WAIT_SOURCE_TRIES = 40;
const BUILDING_TILE_MAX_RETRIES = 4;

export { bagTilesEnabled, hiddenIdsFor };

/**
 * `covers.json` (installed model -> the pands it stands on), for `?bagTiles=1`.
 * Resolves null when it is not published or is not the covers file (a host that
 * answers unknown paths with the app page), so the caller keeps `suppressOsmIds`.
 */
export async function loadBagCovers(url: string, fetcher: typeof fetch = fetch): Promise<CoversFile | null> {
  try {
    const response = await fetcher(url);
    if (!response.ok) return null;
    const value = (await response.json()) as Partial<CoversFile>;
    return value && value.version === 1 && value.models && typeof value.models === 'object' && Array.isArray(value.buildingTypes)
      ? (value as CoversFile) : null;
  } catch {
    return null;
  }
}

/** Two styled copies of one building draw the same: same geometry object and shallow-equal properties. */
export function sameStyledFeature(a: BuildingFeature, b: BuildingFeature): boolean {
  if (a === b) return true;
  if (a.geometry !== b.geometry) return false;
  const pa = a.properties ?? {}, pb = b.properties ?? {};
  const ka = Object.keys(pa), kb = Object.keys(pb);
  if (ka.length !== kb.length) return false;
  for (const k of ka) {
    const va = (pa as Record<string, unknown>)[k], vb = (pb as Record<string, unknown>)[k];
    if (va === vb || (Number.isNaN(va) && Number.isNaN(vb))) continue;
    if (va && vb && typeof va === 'object' && typeof vb === 'object' && JSON.stringify(va) === JSON.stringify(vb)) continue;
    return false;
  }
  return true;
}

/** Main-thread ms per frame for styling arriving buildings before a flush publishes them. */
export const STYLE_BUDGET_MS = 5;
/** The same while the loading hold waits on the resident set (hurryStyling): the screen is covered, nothing rides. */
export const HURRIED_STYLE_BUDGET_MS = 24;

/** Half-size of a look-ahead area: enough to touch the next z14 tile (about 1.5 km) a little early. */
const LOOK_AHEAD_HALF_M = 150;
/** While the camera looks elsewhere, the z14 tiles this close to the rider are evicted last (view priority). */
const RIDER_KEEP_M = 300;

/**
 * Resident z14 tiles: 12 on desktop, 9 on touch (2026-10-23). At street level
 * the viewport covers one tile; the rest is route look-ahead. The 3D city
 * chunks are per tile, so this is the main geometry-memory lever on phones.
 * `?tileBudget=N` overrides it for before/after measurement.
 */
function residentTileBudget(): number {
  if (typeof window === 'undefined') return 12;
  try {
    const asked = Number(new URLSearchParams(window.location.search).get('tileBudget'));
    if (Number.isFinite(asked) && asked >= 4) return Math.min(asked, 24);
  } catch (_) { /* no window */ }
  return window.matchMedia?.('(pointer: coarse)')?.matches ? 9 : 12;
}

export class BuildingTileStreamer {
  /** Which published tile set this streamer reads; 'bag-tiles' only after a successful bag probe under `?bagTiles=1`. */
  private tileDir: TileSetDir = 'building-tiles';
  get usingBagTiles(): boolean { return this.tileDir === 'bag-tiles'; }
  /** `?world=v1` with a published world-v1 index: tiles come from baked cells (world/worldCells.ts). */
  private world: WorldCellClient | null = null;
  /** world-v1 fetch ring (world/worldRing.ts): the cells the ride can show; null reads every cell of a tile. */
  private ring: Set<string> | null = null;
  /** `?arrivalPace=1|ring` (engine/arrivalPace.ts, lane R4-E #248): a ring jump admits its new cells a few at a time. */
  readonly ringPacer = arrivalPaceOption()?.ring ? new RingPacer() : null;
  /** `?ringFootprint=1` (world/worldRing.ts, lane R4-F #249): from the air the ring follows the view's near footprint. */
  private readonly ringFootprint = ringFootprintEnabled();
  /** Per resident tile (key), the cell parts it was cut from: a top-up keeps these objects and adds the new cells'. */
  private readonly worldParts = new Map<string, Map<string, TilePart>>();
  get usingWorldCells(): boolean { return !!this.world; }
  /** The world-v1 client (null on the live tile path): the far tier reads far cells through it (engine/farShells.ts). */
  get worldClient(): WorldCellClient | null { return this.world; }
  /** Baked styled copy of each world-v1 raw feature: the default decorator chain's output, computed at build time. */
  private baked = new WeakMap<BuildingFeature, BuildingFeature>();
  private readonly cache = new BuildingTileCache();
  /** Per tile, ms since page start: first requested, and first resident (adopted). Diagnostics: time-to-resident,
   *  default vs `?world=v1` (lane L4). Kept for the first 64 tiles. */
  readonly tileTimes = new Map<string, { requested: number; resident?: number; buildings?: number }>();
  private markTile(key: string, what: 'requested' | 'resident', buildings?: number): void {
    const now = typeof performance !== 'undefined' ? performance.now() : 0;
    let t = this.tileTimes.get(key);
    if (!t) { if (this.tileTimes.size >= 64) return; this.tileTimes.set(key, t = { requested: now }); }
    if (what === 'resident' && t.resident === undefined) { t.resident = now; t.buildings = buildings; }
  }
  /** Tiles that returned nothing. Remembered so a gap is not refetched forever. */
  private readonly empty = new Set<string>();
  /** Transient failures per tile (network, 5xx, timeout), retried with backoff. */
  private readonly failures = new Map<string, number>();
  /** In-flight fetches, keyed so a camera jump can abort the ones we no longer want. */
  private readonly controllers = new Map<string, AbortController>();
  /** Nearest-first remaining work for the current plan. */
  private queue: ReturnType<typeof planTilesAhead>['load'] = [];
  private inFlight = 0;
  private onFirstBuildings?: () => void;
  private onFeatures?: (features: BuildingFeature[]) => void;
  private available = false;
  private attached = false;
  private disposed = false;
  private appearancePriors=new Map<string,BuildingAppearancePrior>();
  private styledFeatures=0;
  private contextualFeatures=0;
  private contextualGrounds=0;
  private contextualRoofs=0;
  /** Last camera signature we planned for — avoids re-planning every jumpTo frame. */
  private lastFollowSignature = '';
  /** Coalesce adopts into one setData per animation frame. Two tiles finishing
   *  in the same frame used to each deep-clone the resident set and hitch. */
  private flushDirty = false;
  private flushScheduled = false;
  /** Keep the pipe to one tile until the camera tile has landed, then open up. */
  private firstTileLanded = false;

  constructor(
    private readonly map: MapLike,
    private readonly sourceId: string,
    private readonly baseUrl: string,
    private readonly zoom = BUILDING_TILE_ZOOM
  ) {}

  /** The view, from the WorldCamera (engine/worldCameraOf.ts, P5 B6): `map.api` under the engine, MapLibre's getters otherwise. */
  private cameraApi: WorldCamera | null = null;
  private get camera(): WorldCamera { return this.cameraApi ??= worldCameraOf(this.map); }

  /** Resident z14 tile budget; 9 on touch, 12 on desktop (see residentTileBudget). */
  private readonly tileBudget = residentTileBudget();

  /**
   * Is the complete city published? Resolves false when it is not, and the
   * caller should leave its existing source alone.
   *
   * This reads the index and checks that it *is* the index, rather than
   * trusting the status code. Both this project's dev server and most static
   * hosts answer an unknown path with the app's own `index.html` and a 200, so
   * `response.ok` on a HEAD request is true whether or not the city exists.
   * Believing it is not a cosmetic mistake: the caller would hide the basemap's
   * extrusion, every tile fetch would return HTML, every parse would fail, and
   * the player would drive through a city with no buildings in it at all.
   */
  async probe(): Promise<boolean> {
    this.available = false;
    this.tileDir = 'building-tiles';
    // `?bagTiles=1` prefers the BAG-keyed tiles and falls back to today's when
    // they are not published, so the flag can never blank the city.
    const search = typeof location === 'undefined' ? '' : location.search;
    this.world = null;
    if (worldV1Enabled(search) && await this.probeWorld()) return this.available;
    if (bagTilesEnabled(search) && await this.probeDir('bag-tiles')) this.tileDir = 'bag-tiles';
    else await this.probeDir('building-tiles');
    return this.available;
  }

  /** `?world=v1`: the world-v1 index; absent or not an index falls back to the default tiles. */
  private async probeWorld(): Promise<boolean> {
    try {
      // tiles.json is the runtime slice of index.json (tileCells + cell list); older stagings have only the index.
      const base = `${this.baseUrl.replace(/\/$/, '')}/world-v1`;
      let response = await fetch(`${base}/tiles.json`);
      let index = response.ok ? readWorldIndex(await response.json().catch(() => null)) : null;
      if (!index) { response = await fetch(`${base}/index.json`); index = response.ok ? readWorldIndex(await response.json()) : null; }
      if (!index) return false;
      this.world = new WorldCellClient(index, this.baseUrl);
      // MapLibre gets no copy of the buildings under world-v1: featuresAt / featuresById answer the lookups.
      this.publishing = false;
      this.available = true;
      return true;
    } catch {
      return false;
    }
  }

  private async probeDir(dir: TileSetDir): Promise<boolean> {
    this.available = false;
    try {
      const response = await fetch(`${this.baseUrl.replace(/\/$/, '')}/${dir}/index-z${this.zoom}.json`);
      if (!response.ok) return false;
      const index = (await response.json()) as { zoom?: number; tileList?: unknown };
      this.available = index.zoom === this.zoom && Array.isArray(index.tileList) && index.tileList.length > 0;
    } catch {
      // A JSON parse error here is the expected shape of "not published":
      // the host handed back a page instead of the index.
      this.available = false;
    }
    return this.available;
  }

  /**
   * Follow the camera. Safe to call on every `moveend` and from the game
   * `sync` loop when the centre tile or zoom bucket changes.
   *
   * Does **not** load on attach by itself: the MapLibre style boots centred on
   * Damrak, and fetching that neighbourhood before the route start is known
   * steals the pipe from the tile under the player.
   *
   * `onFirstBuildings` fires once, when a tile has actually been parsed and
   * carried buildings. The caller uses it to hide the basemap's own extrusion,
   * which must not happen a moment earlier: hiding it on the strength of a
   * successful probe alone would leave an empty map if the tiles turned out to
   * be unreadable.
   *
   * `onFeatures` fires whenever the resident set changes, so procedural roofs
   * can track the same working set as the extrusions.
   */
  attach(onFirstBuildings?: () => void, onFeatures?: (features: BuildingFeature[]) => void): void {
    if (!this.available) return;
    this.attached = true;
    this.onFirstBuildings = onFirstBuildings;
    this.onFeatures = onFeatures;
    // Only a re-plan: MapLibre also fires `moveend` from `resize()`, and a WebGL context restore resizes. On the
    // briefing, where nothing has aimed the streamer yet, that moveend planned the style's Damrak default and
    // ~67-183 k facade triangles drew behind the card that had not drawn before the loss (#109).
    onViewChange(this.camera, () => { if (this.aimed) this.followCamera(); });
  }

  /** Planned once by an explicit `followCamera` (the game's camera sync, a lab page): `moveend` may then re-plan. */
  private aimed = false;

  setAppearancePriors(priors:ReadonlyMap<string,BuildingAppearancePrior>):void{this.appearancePriors=new Map(priors);this.restyleResident();}

  /** Per-tile side data (e.g. construction years) fetched alongside each
   *  building tile; the returned function stamps it onto that tile's copies
   *  before they are adopted. Set before the first tile loads. */
  private tileEnricher?: TileEnricher;
  setTileEnricher(enricher: TileEnricher | undefined): void { this.tileEnricher = enricher; }
  /** `?stoops=1` (stoopWorldOverlay.ts): a per-tile pass over world-v1 styled copies, which the enricher never sees.
   *  Unset (the default), a world tile's features are exactly the baked ones. */
  private worldOverlay?: WorldOverlay;
  setWorldOverlay(overlay: WorldOverlay | undefined): void { this.worldOverlay = overlay; }

  /** A presentation step after `decorateBuildingFeature` (generic facades).
   *  Changing it restyles and resends the resident set once. */
  private featureDecorator?: (feature: BuildingFeature) => BuildingFeature;
  setFeatureDecorator(decorator: ((feature: BuildingFeature) => BuildingFeature) | undefined): void {
    this.featureDecorator = decorator;
    this.restyleResident();
  }

  /**
   * Restyle the resident set after a styling input changed (priors, decorator). A building whose
   * restyled copy equals its previous one keeps the previous object, so the three.js layer sees the
   * same feature and rebuilds only the chunks that really changed, and MapLibre is sent only the
   * changed buildings. Vector-map swaps the decorator up to four times at the start of a ride (as
   * shopfronts, monument gables and landmark ids arrive), and each swap used to resend and rebuild
   * the whole resident city (docs/perf-motion-stutter-20261016.md).
   */
  private restyleResident(): void {
    const previous = this.decorated;
    this.decorated = new WeakMap();
    this.fullyStyled = new WeakSet();
    this.styleVersion++;
    if (!this.cache.size) { this.published = null; return; }
    const changed: BuildingFeature[] = [];
    for (const raw of this.cache.collection().features) {
      const before = previous.get(raw);
      if (!before) continue; // styled on demand at the next flush
      const after = this.styled(raw);
      if (sameStyledFeature(before, after)) this.decorated.set(raw, before);
      else changed.push(after);
    }
    if (!changed.length) return;
    const features = this.styledResident();
    this.countsDirty = true;
    this.onFeatures?.(features);
    const source = this.liveSource();
    if (!source || !this.publishing) return;
    const ids = changed.map(feature => String(feature.properties?.id ?? ''));
    if (!this.published || typeof source.updateData !== 'function' || ids.some(id => !id) || new Set(ids).size !== ids.length) {
      this.published = null;
      this.sendToSource(source, features);
      return;
    }
    this.watchForDiffErrors(source);
    try {
      source.updateData({ remove: ids, add: JSON.parse(JSON.stringify(changed)) });
    } catch (error) {
      console.warn('Building source restyle failed; resending the whole set', error);
      this.published = null;
      this.sendToSource(source, features);
    }
  }

  /**
   * The building source, or null while the map has no style (a lost WebGL context, or a removed
   * map; see mapStyle.ts). `getSource` throws then (Sentry CANAL-RECALL-8). The restored style
   * carries a new source object, so the next publish is a full send, made once the style is back.
   */
  private liveSource(): GeoJsonSource | null {
    if (mapHasStyle(this.map)) return this.map.getSource(this.sourceId) ?? null;
    this.published = null;
    this.republishWhenStyled();
    return null;
  }

  private styleWait: ReturnType<typeof setTimeout> | null = null;
  private republishWhenStyled(): void {
    if (this.styleWait != null) return;
    // The restored style loads its JSON a frame after `webglcontextrestored`, so wait for the source
    // itself, not just the style; a style that never brings it back stops the wait after a while.
    let sourceTries = 0;
    const check = () => {
      this.styleWait = null;
      if (this.disposed || mapRemoved(this.map)) return;
      const ready = mapHasStyle(this.map) && !!this.map.getSource(this.sourceId);
      if (!ready && (!mapHasStyle(this.map) || ++sourceTries < STYLE_WAIT_SOURCE_TRIES)) { this.styleWait = setTimeout(check, STYLE_WAIT_MS); return; }
      if (ready && this.cache.size) this.scheduleFlush();
    };
    this.styleWait = setTimeout(check, STYLE_WAIT_MS);
  }

  /** Tile → feature array MapLibre currently holds; null forces a full send. */
  private published: Map<string, BuildingFeature[]> | null = null;
  private countsDirty = true;

  /**
   * Styled copy of a resident feature, made once per feature per priors set.
   * Both the flush and the camera-clearance sample used to re-style every
   * resident building (up to 20 000) on every call; the clearance check runs
   * every 8 m of travel. Stable objects also let callers cache per feature.
   */
  private decorated = new WeakMap<BuildingFeature, BuildingFeature>();

  private styled(feature: BuildingFeature): BuildingFeature {
    let out = this.decorated.get(feature);
    if (!out) {
      // world-v1 carries the default chain's output (no appearance priors, the game decorator in force). A runtime
      // cell (format v2) carries only that output, so its feature is its own styled copy and is never re-decorated
      // (decorating a decorated bag is not the default path); a DEBUG cell also carries the source bag.
      const known = this.baked.get(feature);
      const baked = known === feature || this.featureDecorator && !this.appearancePriors.size ? known : undefined;
      if (baked) out = baked;
      else {
        out = decorateBuildingFeature(feature, this.appearancePriors);
        if (this.featureDecorator) out = this.featureDecorator(out);
      }
      this.decorated.set(feature, out);
      this.styleVersion++;
    }
    return out;
  }

  /**
   * Re-plan when the camera's centre tile or half-step zoom changes.
   * Called from `vector-map.sync` so the first driving frame targets the
   * start point, not the style's default centre.
   */
  /**
   * Hold tile planning while the camera sweeps (the start-of-ride flight),
   * then plan once for wherever it settled. `jumpTo` fires `moveend` every
   * frame, so gating the game's own call alone was not enough.
   */
  setSuspended(suspended: boolean): void {
    if (this.suspended === suspended) return;
    this.suspended = suspended;
    if (!suspended) {
      this.preloadBounds = null;
      this.preloadSignature = '';
      this.lastFollowSignature = '';
      this.lastFollowGate = null;
      if (this.flushDirty) this.scheduleFlush();
      this.followCamera();
    }
  }

  private suspended = false;
  private preloadBounds: Bounds | null = null;
  private preloadSignature = '';

  /** Warm a fixed landing neighbourhood during the intro, without chasing its wide camera. */
  preloadAt(lng: number, lat: number): void {
    this.preloadArea(introLandingArea(null, [lng, lat]));
  }

  /** The start flight's landing: the driving view the map showed before it
   *  took off when that view contains the rider, else a box round the rider. */
  preloadLanding(view: Bounds | null, lng: number, lat: number): void {
    this.preloadArea(introLandingArea(view, [lng, lat]));
  }

  /** Hold exactly this area while suspended (see `introLandingArea`). */
  preloadArea(area: Bounds): void {
    const signature = [area.west, area.south, area.east, area.north].map(v => v.toFixed(5)).join('/');
    if (!this.available || !this.attached || this.disposed || signature === this.preloadSignature) return;
    this.preloadSignature = signature;
    this.preloadBounds = { ...area };
    this.update();
  }

  /**
   * The rider's position, every frame (vector-map sync). Its motion puts look-ahead areas in front of the view:
   * the z14 tile the rider is heading into loads before the view reaches it. At riding speed the view's far edge
   * is 4-6 s ahead, and a tile took longer than that to fetch, style, regroup and build, so whole districts
   * arrived under the rider (docs/perf-pop-in-20261016.md). `?lookAhead=0` plans from the view alone, as before.
   */
  setRider(lng: number, lat: number, nowMs = (typeof performance !== 'undefined' ? performance.now() : Date.now())): void {
    this.riderAt = [lng, lat];
    if (!(this.lookAheadOn ??= lookAheadEnabled())) return;
    this.motion.update(lng, lat, nowMs);
    const points = lookAheadPoints([lng, lat], this.motion, { seconds: [5, 12], maxM: 1200, minM: 200 });
    this.lookAhead = points.map(p => boxAround(p, LOOK_AHEAD_HALF_M));
  }
  private readonly motion = new MotionEstimate();
  private riderAt: [number, number] | null = null;
  private lookAheadOn: boolean | undefined;
  private lookAhead: Bounds[] = [];

  private readonly fastCityFollow: boolean = (() => {
    try {
      const g = globalThis as { __canalRecallFastCityFollow?: boolean; location?: { search?: string } };
      if (g.__canalRecallFastCityFollow === false) return false;
      return new URLSearchParams(g.location?.search ?? '').get('fastCityFollow') !== '0';
    } catch { return true; }
  })();
  private lastFollowGate: { at: number; lng: number; lat: number; zoomBucket: number; bearing: number; pitch: number; bw: number; bh: number } | null = null;

  followCamera(): void {
    if (this.suspended) return;
    // The caller replaces its GeoJSON source after probing and loading priors.
    // Loading before attach would populate the old source, then leave the new
    // source empty while the cache/signature incorrectly say it is current.
    if (!this.available || !this.attached || this.disposed) return;
    const wasAimed = this.aimed;
    this.aimed = true;
    const centre = this.camera.center();
    const zoomBucket = Math.round(this.camera.zoom() * 2) / 2;
    const viewBounds = this.bounds();
    const bw = Math.max(0, viewBounds.east - viewBounds.west), bh = Math.max(0, viewBounds.north - viewBounds.south);
    if (this.fastCityFollow && wasAimed && !this.preloadBounds && this.lastFollowSignature && this.lastFollowGate) {
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const g = this.lastFollowGate;
      let bearing = 0, pitch = 0;
      try { bearing = this.camera.bearing(); pitch = this.camera.pitch(); } catch { /* shim without bearing/pitch */ }
      const sameSpan = Math.abs(bw - g.bw) <= Math.max(1e-6, g.bw * 0.05) && Math.abs(bh - g.bh) <= Math.max(1e-6, g.bh * 0.05);
      if (sameSpan && now - g.at < 100 && zoomBucket === g.zoomBucket && Math.abs(pitch - g.pitch) < 4 && Math.abs(((bearing - g.bearing + 540) % 360) - 180) < 12) {
        const kx = 111_320 * Math.cos(centre.lat * Math.PI / 180), ky = 110_540;
        const dx = (centre.lng - g.lng) * kx, dy = (centre.lat - g.lat) * ky;
        if (dx * dx + dy * dy < 144) return;
      }
      this.lastFollowGate = { at: now, lng: centre.lng, lat: centre.lat, zoomBucket, bearing, pitch, bw, bh };
    } else if (this.fastCityFollow) {
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
      let bearing = 0, pitch = 0;
      try { bearing = this.camera.bearing(); pitch = this.camera.pitch(); } catch { /* shim without bearing/pitch */ }
      this.lastFollowGate = { at: now, lng: centre.lng, lat: centre.lat, zoomBucket, bearing, pitch, bw, bh };
    }
    const tile = tileFor(centre.lng, centre.lat, this.zoom);
    // The tiles the view needs, not just the centre: tilting or turning the
    // camera widens the visible ground without moving the centre tile or the
    // zoom bucket, and those tiles used to stay unrequested (bare patches).
    const needed = tilesCovering(viewBounds, this.zoom, 0).map(tileKey).join(',');
    const ahead = this.lookAhead.flatMap(area => tilesCovering(area, this.zoom, 0).map(tileKey)).join(',');
    // The ring follows the rider (worldRing.ts ringSignature): its cells change inside one z14 tile.
    const ring = this.world ? ringSignature(this.planRing()) : '';
    const signature = `${tileKey(tile)}@${zoomBucket}|${needed}|${ahead}|${ring}`;
    if (signature === this.lastFollowSignature) return;
    this.lastFollowSignature = signature;
    this.update();
  }

  dispose(): void {
    this.disposed = true;
    if (this.styleWait != null) clearTimeout(this.styleWait);
    this.styleWait = null;
    for (const controller of this.controllers.values()) controller.abort();
    this.controllers.clear();
    this.queue = [];
  }

  private bounds(): Bounds {
    const b = this.camera.bounds()!;
    return { west: b.west, south: b.south, east: b.east, north: b.north };
  }

  private update(): void {
    if (!this.available || this.disposed) return;
    // The LoD1 city is the gap-free fallback beneath optional detail. At game
    // zoom the viewport itself covers every required z14 tile; a neighbour
    // ring only multiplies residency during low-pitch clearance adjustments.
    // View priority (engine/viewPriority.ts, the camera panned off the rider): the view's tiles load by their share of
    // the screen, and the rider's tiles are evicted last, so RE-CENTER finds them resident.
    const priority = this.preloadBounds ? null : activeViewPriority();
    const riderTiles = priority && this.riderAt ? this.riderTileKeys(this.riderAt) : null;
    const plan = planTilesAhead(this.preloadBounds ?? this.bounds(), this.preloadBounds ? [] : this.lookAhead, this.cache.heldKeys, {
      zoom: this.zoom, margin: 0, budget: this.tileBudget,
      ...(priority ? { rank: (t: { z: number; x: number; y: number }) => viewRank(tileBox(t.z, t.x, t.y), priority.view), keep: (key: string) => !!riderTiles?.has(key) } : {}),
    });
    const wantedKeys = new Set(plan.wanted);

    let changed = false;
    for (const key of plan.evict) {
      this.cache.drop(key);
      this.worldParts.delete(key);
      changed = true;
    }
    if (this.world) {
      const held = this.ring;
      this.ring = this.planRing();
      if (this.ringPacer) this.ringPacer.commit(held, this.ring, this.planRing(true), performance.now());
    }

    // Drop in-flight work the camera no longer needs so a Damrak prefetch
    // cannot keep eating bandwidth after the start jump.
    for (const [key, controller] of this.controllers) {
      if (wantedKeys.has(key)) continue;
      controller.abort();
      this.controllers.delete(key);
    }

    const inFlightKeys = new Set(this.controllers.keys());
    this.queue = plan.load.filter((tile) => {
      const key = tileKey(tile);
      return !this.empty.has(key) && !this.cache.has(key) && !inFlightKeys.has(key) && (!this.ring || this.ringCellsOf(tile).length > 0);
    });
    // The ring reached a further cell of a resident tile: top it up (after the new tiles).
    if (this.ring) for (const key of plan.wanted) {
      const m = /^(\d+)\/(\d+)\/(\d+)$/.exec(key);
      if (!m || !this.cache.has(key) || inFlightKeys.has(key)) continue;
      const tile = { z: Number(m[1]), x: Number(m[2]), y: Number(m[3]) };
      if (this.missingRingCells(key, tile).length) this.queue.push(tile);
    }

    // world-v1: the one cell queue reads every cell the plan needs ahead of its tile, in plan order (view, then
    // look-ahead), across the worker pool (engine/worldStreamer.ts), so a tile's adopt waits on no fetch.
    if (this.world) {
      const order: string[] = [];
      for (const tile of this.queue) order.push(`${tile.x}/${tile.y}`);
      for (const key of plan.wanted) { const m = /(\d+)\/(\d+)$/.exec(key); if (m) order.push(`${m[1]}/${m[2]}`); }
      this.world.plan(order, this.riderAt, this.motion.direction, this.ring);
    }
    if (changed) this.scheduleFlush();
    this.pump();
  }

  /** The z14 tiles within RIDER_KEEP_M of the rider (evicted last while the camera looks elsewhere). */
  private riderTileKeys(at: [number, number]): Set<string> {
    return new Set(tilesCovering(boxAround(at, RIDER_KEEP_M), this.zoom, 0).map(tileKey));
  }

  /**
   * The view moved under view priority (engine/viewPriority.ts): re-rank the tiles waiting to load and the cells waiting
   * to be read, without re-planning. Cheap: called by the own engine at most every 150 ms while the camera moves.
   */
  reprioritise(): void {
    if (this.disposed) return;
    const priority = activeViewPriority();
    if (priority && this.queue.length > 1) {
      const ranks = new Map(this.queue.map(t => [t, viewRank(tileBox(t.z, t.x, t.y), priority.view)]));
      this.queue.sort((a, b) => ranks.get(a)! - ranks.get(b)!);
    }
    this.world?.reprioritise(this.riderAt, this.motion.direction);
  }

  private pump(): void {
    // world-v1 tiles are cut from cells the queue already reads in parallel: more of them may assemble at once.
    const limit = this.firstTileLanded ? BUILDING_TILE_LOAD_CONCURRENCY * (this.world ? 2 : 1) : 1;
    while (
      !this.disposed
      && this.inFlight < limit
      && this.queue.length > 0
    ) {
      const tile = this.queue.shift();
      if (!tile) break;
      void this.fetchTile(tile);
    }
  }

  /** The tile's index cells inside the ring (all of them without a ring). */
  /** The world-v1 ring now: the ride view box (or a landing preload) grown by the margin, plus the look-ahead boxes. */
  private planRing(full = false): Set<string> {
    const base = this.preloadBounds ?? this.bounds();
    // A landing preload is planned as it is; the camera view only at ride zoom (the intro overview is ~2x wider).
    const ride = this.preloadBounds ? base : this.ringFootprint && this.aerialNow() ? footprintBox(base, (c => [c.lng, c.lat] as [number, number])(this.camera.center()))
      : rideBox(base, this.camera.zoom(), this.riderAt ?? (() => { const c = this.camera.center(); return [c.lng, c.lat] as [number, number]; })());
    const cells = ringCells(ride, this.preloadBounds ? [] : this.lookAhead);
    if (full || !this.ringPacer || this.preloadBounds) return cells;
    const c = this.camera.center();
    return this.ringPacer.pace(this.ring, cells, [c.lng, c.lat], performance.now());
  }

  private aerialNow(): boolean {
    try { return isAerialView(this.camera.zoom(), this.camera.pitch(), this.camera.center().lat); } catch { return false; }
  }

  private ringCellsOf(tile: { x: number; y: number }): string[] {
    const all = this.world?.index.tileCells[`${tile.x}/${tile.y}`] ?? [];
    return this.ring ? all.filter(c => this.ring!.has(c)) : all;
  }
  /** Ring cells of a resident tile that it was not cut from yet. */
  private missingRingCells(key: string, tile: { x: number; y: number }): string[] {
    const held = this.worldParts.get(key);
    return held ? this.ringCellsOf(tile).filter(c => !held.has(c)) : [];
  }

  private async fetchTile(tile: ReturnType<typeof planTilesAhead>['load'][number]): Promise<void> {
    const key = tileKey(tile);
    const topUp = !!this.world && this.cache.has(key) && this.missingRingCells(key, tile).length > 0;
    if ((this.cache.has(key) && !topUp) || this.empty.has(key) || this.controllers.has(key)) return;

    const controller = new AbortController();
    this.controllers.set(key, controller);
    this.markTile(key, 'requested');
    this.inFlight++;
    // A stalled request must not hold the single-slot pipe forever.
    let timedOut = false;
    const timeout = setTimeout(() => { timedOut = true; controller.abort(); }, BUILDING_TILE_TIMEOUT_MS);
    // Side data starts in parallel with the tile; its failure is swallowed so
    // a missing facts tile never costs the buildings themselves.
    // world-v1 cells carry the facts the enricher would stamp; it is not fetched.
    const enrichment = this.tileEnricher && !this.world
      ? this.tileEnricher(tile, controller.signal).catch(() => undefined)
      : undefined;
    const overlaid = this.world && this.worldOverlay ? this.worldOverlay(tile, controller.signal).catch(() => undefined) : undefined;
    let retry = false;
    try {
      if (this.world) {
        const wk = `${tile.x}/${tile.y}`, all = this.world.index.tileCells[wk] ?? [];
        if (!all.length) { this.empty.add(key); return; }
        const cells = this.ringCellsOf(tile), held = this.worldParts.get(key);
        if (!cells.length && !held) return; // none of it in the ring yet
        const parts = await this.world.tileParts(wk, cells, held, controller.signal);
        if (controller.signal.aborted || this.disposed) return;
        // Cells the tile already had stay, inside the ring or not: a resident building is never taken away here.
        if (held) for (const [c, part] of held) if (!parts.has(c)) parts.set(c, part);
        this.worldParts.set(key, parts);
        const { features, styled } = assembleTile(wk, parts.values());
        if (!features.length) { if (parts.size === all.length) this.empty.add(key); return; }
        // A top-up keeps every held building's raw and baked objects, so its three.js chunks see the same features.
        const overlay = overlaid ? await overlaid : undefined;
        if (controller.signal.aborted || this.disposed) return;
        for (const [raw, out] of styled) if (!this.baked.has(raw as BuildingFeature)) this.baked.set(raw as BuildingFeature, (overlay?.(out as never) ?? out) as BuildingFeature);
        const before = this.cache.entries().get(key);
        if (before && before.length === features.length && before.every((f, i) => f === features[i])) return;
        stampTile(features as BuildingFeature[]);
        stampTile([...styled.values()] as BuildingFeature[]);
        this.cache.adopt(key, features as BuildingFeature[]);
        this.markTile(key, 'resident', features.length);
        this.failures.delete(key);
        this.firstTileLanded = true;
        if (!this.disposed) this.scheduleFlush();
        return;
      }
      const response = await fetch(tileUrl(tile, this.baseUrl, this.tileDir), { signal: controller.signal });
      if (!response.ok) {
        // 404 is ordinary: most of the 382 tiles cover water, parks or the edge
        // of the region. Server trouble is not, and must not blank a city tile.
        if (response.status >= 500 || response.status === 429 || response.status === 408) retry = true;
        else this.empty.add(key);
        return;
      }
      const collection = await readGzippedGeoJson(response);
      if (controller.signal.aborted || this.disposed) return;
      // MapLibre's GeoJSON source tiles and may rewrite rings in place.
      // Pyramidal roofs need the original closed footprint, so keep our own
      // copy of coordinates before `setData`.
      const copies: BuildingFeature[] = (collection.features ?? []).map((feature) => ({
        type: 'Feature',
        properties: { ...(feature.properties || {}) },
        geometry: feature.geometry && JSON.parse(JSON.stringify(feature.geometry)),
      }));
      // Redundant nested copies (OSM outline + parts, BAG pand under an OSM way)
      // share walls and z-fight, so they are dropped; see `buildingNesting.ts`.
      const features = dropNestedDuplicates(copies);
      if (enrichment) {
        const apply = await enrichment;
        if (controller.signal.aborted || this.disposed) return;
        // Side data is optional: a bad enricher must not cost the buildings.
        try { if (apply) apply(features); } catch (error) { console.warn('Building tile enrichment failed', key, error); }
      }
      stampTile(features);
      this.cache.adopt(key, features);
      this.markTile(key, 'resident', features.length);
      this.failures.delete(key);
      this.firstTileLanded = true;
      if (!this.disposed) this.scheduleFlush();
    } catch (error) {
      // Our own abort (camera moved on) is not a failure, whatever name the
      // browser gives it; a timeout is, and is retried.
      if (this.disposed) return;
      if (controller.signal.aborted && !timedOut) return;
      // A fetch that rejects is the network; a parse error is the host handing
      // back a page for a tile that does not exist.
      if (timedOut || error instanceof TypeError) retry = true;
      else this.empty.add(key);
    } finally {
      clearTimeout(timeout);
      // Only remove our own controller: an aborted fetch's cleanup must not
      // unregister the replacement fetch for the same tile.
      if (this.controllers.get(key) === controller) this.controllers.delete(key);
      this.inFlight = Math.max(0, this.inFlight - 1);
      if (retry) this.scheduleRetry(key);
      this.pump();
    }
  }

  private scheduleRetry(key: string): void {
    const attempts = (this.failures.get(key) ?? 0) + 1;
    this.failures.set(key, attempts);
    if (attempts > BUILDING_TILE_MAX_RETRIES) { this.empty.add(key); return; }
    setTimeout(() => { if (!this.disposed) this.update(); }, 1000 * 2 ** (attempts - 1));
  }

  /** Ask for a flush on the next animation frame (on a timer while hurried); repeated calls coalesce. */
  private scheduleFlush(): void {
    this.flushDirty = true;
    if (this.flushScheduled) return;
    this.flushScheduled = true;
    const run = () => {
      this.flushScheduled = false;
      // Ordinary camera-driven arrivals wait during a flight. A fixed landing
      // preload may publish now so geometry is ready before the player arrives.
      if (!this.flushDirty || this.disposed || this.suspended && !this.preloadBounds) return;
      // Style (facade + roof planning) the arrivals a few ms per frame first; publish once all are styled.
      // Hitch recorder: the streamer's own work, `tiles-publish` with its step as the id (styling slice, flush).
      hitchBegin();
      let styledAll: boolean;
      try { styledAll = this.styleWithin(this.hurried ? HURRIED_STYLE_BUDGET_MS : STYLE_BUDGET_MS); } finally { hitchEnd('tiles-publish', 0, 'style'); }
      if (!styledAll) { this.scheduleFlush(); return; }
      this.flushDirty = false;
      const hurried = this.hurried;
      this.hurried = false;
      hitchBegin();
      try { this.flush(hurried); } finally { hitchEnd('tiles-publish', 0, 'flush'); }
    };
    if (this.hurried) setTimeout(run, 0);
    else if (typeof requestAnimationFrame === 'function') requestAnimationFrame(run);
    else queueMicrotask(run);
  }

  private hurried = false;
  /**
   * Something waits on the resident set (the loading hold, engine/settle.ts): style and publish on timers in longer
   * slices until the next publish. Behind the loading screen animation frames came 0.3-0.9 s apart, so one 5 ms
   * slice per frame left the spawn's ~13 k buildings unstyled and unpublished for tens of seconds after racing began
   * (the deployed f840fb6 probe: the first racing frame had no facades; 2026-11-01). Same features, sooner.
   */
  hurryStyling(): void {
    if (this.hurried || !this.flushDirty || this.disposed) return;
    this.hurried = true;
    this.flushScheduled = false; // a pending animation-frame run may still come; run() is idempotent
    this.scheduleFlush();
  }

  /** Arrivals still to style and publish (not while a flight holds publishing), or published but not yet handed on. */
  get styling(): boolean { return this.flushDirty && !(this.suspended && !this.preloadBounds) || !!this.featuresPending; }

  private featuresPending: BuildingFeature[] | null = null;
  private deferFeatures(features: BuildingFeature[], hurried = false): void {
    const first = !this.featuresPending;
    this.featuresPending = features;
    if (!first) return;
    const run = () => { const latest = this.featuresPending; this.featuresPending = null; if (latest && !this.disposed) this.onFeatures?.(latest); };
    if (hurried) setTimeout(run, 0);
    else if (typeof requestAnimationFrame === 'function') requestAnimationFrame(run); else queueMicrotask(run);
  }

  /**
   * Style unstyled resident buildings until `budgetMs` is spent; true when none is left. A z14 tile
   * carries hundreds to thousands of buildings and roof planning ran for all of them inside one flush:
   * 300–970 ms frames as tiles crossed the ring while riding (docs/perf-motion-stutter-20261016.md).
   */
  private styleWithin(budgetMs: number): boolean {
    if (this.tilesPublish) return this.styleTilesWithin(budgetMs);
    const deadline = performance.now() + budgetMs;
    const features = this.cache.collection().features;
    for (let i = this.styleCursor < features.length ? this.styleCursor : 0, seen = 0; seen < features.length; seen++, i = i + 1 === features.length ? 0 : i + 1) {
      const raw = features[i];
      if (this.decorated.has(raw)) continue;
      this.styled(raw);
      if ((seen & 15) === 15 && performance.now() > deadline) { this.styleCursor = i + 1; return false; }
    }
    this.styleCursor = 0;
    return true;
  }
  private styleCursor = 0;

  /** `?tilesPublish=0` restores the whole-list publish (segmentedGrouping.ts). */
  private readonly tilesPublish = tilesPublishEnabled();
  /** Resident tile arrays whose every feature is styled under the current `decorated` (reset with it). */
  private fullyStyled = new WeakSet<readonly BuildingFeature[]>();
  /** The tile the sliced styling stopped in, and where. */
  private styleTile: readonly BuildingFeature[] | null = null;
  private styleTileAt = 0;
  /**
   * `styleWithin` by tile: a tile styled through is skipped by identity, so a flush with nothing new to style costs a
   * pass over the resident tiles, not a lookup per resident building (each frame of a slice used to scan all ~36 k).
   */
  private styleTilesWithin(budgetMs: number): boolean {
    const deadline = performance.now() + budgetMs;
    let styledCount = 0;
    for (const tile of this.cache.segments()) {
      if (this.fullyStyled.has(tile)) continue;
      for (let i = tile === this.styleTile ? this.styleTileAt : 0; i < tile.length; i++) {
        const raw = tile[i];
        if (this.decorated.has(raw)) continue;
        this.styled(raw);
        if ((++styledCount & 3) === 0 && performance.now() > deadline) {
          if (i + 1 < tile.length) { this.styleTile = tile; this.styleTileAt = i + 1; return false; }
          this.fullyStyled.add(tile); this.styleTile = null;
          return false;
        }
      }
      this.fullyStyled.add(tile);
    }
    this.styleTile = null;
    return true;
  }

  /** Each tile's styled copies, kept while the tile and the styling are (an unchanged tile hands on the same array). */
  private readonly styledTiles = new WeakMap<readonly BuildingFeature[], { decorated: WeakMap<BuildingFeature, BuildingFeature>; list: BuildingFeature[] }>();
  private styledTile(tile: readonly BuildingFeature[]): BuildingFeature[] {
    const held = this.styledTiles.get(tile);
    if (held && held.decorated === this.decorated) return held.list;
    const list = tile.map(feature => this.styled(feature));
    // After a restyle most tiles style to the same objects: keep the old array, so the facade layer's grouping holds.
    const keep = held && held.list.length === list.length && held.list.every((f, i) => f === list[i]) ? held.list : list;
    this.styledTiles.set(tile, { decorated: this.decorated, list: keep });
    return keep;
  }

  /** The resident set, styled, as the flat list the listeners take (tagged with its tiles under `tilesPublish`). */
  private styledResident(): BuildingFeature[] {
    if (!this.tilesPublish) return this.cache.collection().features.map(feature => this.styled(feature));
    return joinSegments(this.cache.segments().map(tile => this.styledTile(tile)));
  }

  private flush(hurried = false): void {
    const features = this.styledResident();
    this.countsDirty = true;
    // The three.js regroup (onFeatures) runs a frame after MapLibre's diff, so a tile's two main-thread
    // costs land in different frames instead of one (docs/perf-motion-stutter-20261016.md).
    this.deferFeatures(features, hurried);
    const source = this.liveSource();
    if (source) this.sendToSource(source, features);
    if (features.length > 0 && this.onFirstBuildings) {
      const announce = this.onFirstBuildings;
      this.onFirstBuildings = undefined;
      announce();
    }
  }

  /**
   * Send MapLibre only what changed since the last flush: remove the ids of
   * tiles that left, add clones of tiles that arrived. Re-sending (and deep-
   * cloning) every resident building on each tile arrival was the ~130 ms
   * spike a throttled phone showed while riding. Any failure falls back to a
   * full `setData`, the previous behaviour. `updateData` only queues the diff:
   * MapLibre reports a rejected diff (say, a missing or duplicate id) later as
   * the source's `error` event, not as a throw, so that event resets the
   * published snapshot and resends everything.
   */
  private sendToSource(source: GeoJsonSource, features: BuildingFeature[]): void {
    if (!this.publishing) return;
    const resident = this.cache.entries();
    const snapshot = new Map(resident);
    const full = () => {
      // Deep-clone for MapLibre: the GeoJSON source may rewrite rings in place.
      source.setData(JSON.parse(JSON.stringify({ type: 'FeatureCollection', features })));
      this.published = snapshot;
    };
    if (!this.published || typeof source.updateData !== 'function') { full(); return; }
    this.watchForDiffErrors(source);
    const plan = planSourceDiff(this.published, resident, feature => String(feature.properties?.id ?? ''));
    if (!plan.removeIds.length && !plan.addTiles.length) return;
    try {
      const add: BuildingFeature[] = [];
      for (const key of plan.addTiles) for (const feature of resident.get(key) ?? []) add.push(this.styled(feature));
      source.updateData({ remove: plan.removeIds, add: JSON.parse(JSON.stringify(add)) });
      this.published = snapshot;
    } catch (error) {
      console.warn('Building source diff failed; resending the whole set', error);
      full();
    }
  }

  /**
   * Whether MapLibre's GeoJSON source gets a copy of the resident buildings. On a phone, while the
   * three.js layer draws every building, the copy only fed an opacity-0 layer, and MapLibre's index
   * of it was ~110 MB of map-worker heap after a few tiles of the centre (2026-10-24). Off, the
   * source is emptied and `featuresAt` / `featuresById` answer the lookups the map used to.
   */
  private publishing = true;
  get isPublishing(): boolean { return this.publishing; }
  setPublishing(on: boolean): void {
    if (this.world) on = false;
    if (on === this.publishing) return;
    this.publishing = on;
    this.published = null;
    const source = this.liveSource();
    if (!source) return;
    if (!on) { source.setData({ type: 'FeatureCollection', features: [] }); return; }
    if (this.cache.size) this.sendToSource(source, this.cache.collection().features.map(feature => this.styled(feature)));
  }

  private readonly boxes = new WeakMap<BuildingFeature, readonly [number, number, number, number] | null>();
  private boxOf(feature: BuildingFeature): readonly [number, number, number, number] | null {
    let box = this.boxes.get(feature);
    if (box !== undefined) return box;
    let w = Infinity, s = Infinity, e = -Infinity, n = -Infinity;
    const walk = (c: unknown): void => {
      if (!Array.isArray(c)) return;
      if (typeof c[0] === 'number') { const x = c[0], y = c[1] as number; if (x < w) w = x; if (x > e) e = x; if (y < s) s = y; if (y > n) n = y; return; }
      for (const child of c) walk(child);
    };
    walk((feature.geometry as { coordinates?: unknown } | null)?.coordinates);
    box = w <= e ? [w, s, e, n] as const : null;
    this.boxes.set(feature, box);
    return box;
  }

  /** Resident buildings (styled) whose footprint box holds a point; callers test the footprint itself. */
  featuresAt(lng: number, lat: number): BuildingFeature[] {
    // Through a grid over the resident list (engine/boxGrid.ts), rebuilt when the list changes: the same features in
    // the same order as scanning every resident (#129: the rider cover asks eight times a second).
    const features = this.cache.collection().features;
    // Built in idle slices when the resident list changes (engine/idleBoxGrid.ts, lane E6 #219): the build was the
    // ride's first-frame `sync: rider cover` cost. `?coverGridIdle=0` builds here, as before.
    const idle = this.coverGrid();
    if (idle) return idle.at(lng, lat, features).map(raw => this.styled(raw));
    if (this.atGrid?.of !== features) this.atGrid = { of: features, grid: new BoxGrid(features, f => this.boxOf(f)) };
    return this.atGrid.grid.at(lng, lat, features).map(raw => this.styled(raw));
  }
  private atGrid: { of: readonly BuildingFeature[]; grid: BoxGrid<BuildingFeature> } | null = null;
  private idleGrid: IdleBoxGrid<BuildingFeature> | false | undefined;
  /** Start indexing the resident list for `featuresAt` in idle time (the ride's start-up frames call it). */
  prewarmFeaturesAt(): void {
    this.coverGrid()?.prewarm(this.cache.collection().features);
  }
  private coverGrid(): IdleBoxGrid<BuildingFeature> | null {
    if (this.idleGrid === undefined) this.idleGrid = coverGridIdleEnabled() ? new IdleBoxGrid<BuildingFeature>(f => this.boxOf(f)) : false;
    return this.idleGrid || null;
  }

  /**
   * Every resident building as loaded (unstyled: footprint and heights). The array is the source's cached list, so
   * its identity changes only when the resident set does (label occlusion re-indexes on that).
   */
  residentFeatures(): readonly BuildingFeature[] { return this.cache.collection().features; }

  /** Resident buildings (styled) with these ids (`properties.id`, the source's promoted id). */
  featuresById(ids: readonly (string | number)[]): BuildingFeature[] {
    const wanted = new Set(ids.map(String));
    return this.cache.collection().features.filter(raw => wanted.has(String(raw.properties?.id ?? ''))).map(raw => this.styled(raw));
  }

  private watchedSources = new WeakSet<GeoJsonSource>();
  private watchForDiffErrors(source: GeoJsonSource): void {
    if (this.watchedSources.has(source) || typeof source.on !== 'function') return;
    this.watchedSources.add(source);
    source.on('error', error => {
      if (!this.published) return;
      console.warn('Building source diff failed; resending the whole set', error);
      this.published = null;
      this.flush();
    });
  }

  private refreshCounts(): void {
    if (!this.countsDirty) return;
    this.countsDirty = false;
    let styled = 0, contextual = 0, grounds = 0, roofs = 0;
    for (const raw of this.cache.collection().features) {
      const properties = this.styled(raw).properties;
      if (properties.appearanceStyleSource === 'procedural-prior-not-measured') styled++;
      if (properties.appearanceStyleSource === 'citywide-identity-palette-v3-not-measured') contextual++;
      if (properties.groundAppearanceStyleSource === 'wall-inherited-not-independently-measured') grounds++;
      if (properties.roofAppearanceStyleSource === 'citywide-flat-cap-palette-v3-not-measured') roofs++;
    }
    this.styledFeatures = styled; this.contextualFeatures = contextual;
    this.contextualGrounds = grounds; this.contextualRoofs = roofs;
  }

  private lastLandmarkBuilding: { features: unknown; of: string; id: string | null } | null = null;
  /** The resident building a landmark card is about; see `buildingForLandmark`. */
  buildingForLandmark(query: LandmarkBuildingQuery): string | null {
    // Asked again for the same landmark whenever any model arrives; the list is the same array until a tile comes or goes.
    const features = this.cache.collection().features, of = `${query.lng},${query.lat},${query.wayId ?? ''},${query.maxMetres ?? ''}`;
    const last = this.lastLandmarkBuilding;
    if (last && last.features === features && last.of === of) return last.id;
    const id = buildingForLandmark(features, query, feature => String(feature.properties?.id ?? ''));
    this.lastLandmarkBuilding = { features, of, id };
    return id;
  }

  /** For diagnostics: how much of the city is resident right now. */
  /**
   * Styled resident buildings for the camera clearance (read-only; asked every 8 m of travel). Only buildings
   * already styled count: an arrival still being styled is not drawn yet, and styling it here, synchronously,
   * undid the flush's time slicing (a 300–800 ms frame at 4× as a tile arrived). Cached until the set changes.
   */
  sampleFeatures(limit=400):BuildingFeature[]{
    const list=this.cache.collection().features, held=this.sampleCache;
    if(held&&held.list===list&&held.version===this.styleVersion&&held.limit===limit)return held.out;
    const out:BuildingFeature[]=[];
    for(let i=0;i<Math.min(list.length,Math.max(0,limit));i++){const styled=this.decorated.get(list[i]);if(styled)out.push(styled);}
    this.sampleCache={list,version:this.styleVersion,limit,out};
    return out;
  }
  private sampleCache:{list:BuildingFeature[];version:number;limit:number;out:BuildingFeature[]}|null=null;
  private styleVersion=0;

  status(): { tiles: number; budget: number; features: number; styledFeatures:number; contextualFeatures:number; contextualGrounds:number; contextualRoofs:number; inFlight: number; available: boolean; queued: number; styling: boolean } {
    // Counted only when they are read: the ride asks only whether anything is still coming, and counting styles every
    // resident building at once (a pause of its own, and what the flush slices on purpose).
    const counted = () => { this.refreshCounts(); return this; };
    return {
      tiles: this.cache.size,
      budget: this.tileBudget,
      features: this.cache.collection().features.length,
      get styledFeatures() { return counted().styledFeatures; },
      get contextualFeatures() { return counted().contextualFeatures; },
      get contextualGrounds() { return counted().contextualGrounds; },
      get contextualRoofs() { return counted().contextualRoofs; },
      inFlight: this.inFlight,
      available: this.available,
      queued: this.queue.length,
      styling: this.styling,
    };
  }
}
