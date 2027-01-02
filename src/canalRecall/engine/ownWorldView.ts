// The second world view (`?engine=own`, engine programme P1): three.js owns the
// canvas and the frame. No `maplibregl.Map` is ever constructed.
//
//   frameHost.ts   one canvas, one WebGLRenderer, one rAF loop
//   cameraMap.ts   mapCamera.ts's camera, MapLibre-exact, as `vectorMap.camera`
//   SharedFrame    driven by the host (`drive(clipFromMercator)`); every
//                  participant (facades, own ground, vehicles) renders unchanged
//   overviewLayer  the far field and the start flight's city (own-map overview)
//   waterIndex     `isWater` over the overview water
//   gameCamera     the game camera → map camera solve (lifted from `sync`)
//   cameraClearance / riderCover   lifted from vector-map.js, shared
//
// Participants built for a MapLibre map are handed the CameraMap (the slice
// they read) and `MERCATOR` (the one `maplibregl` member they use,
// `MercatorCoordinate`). The rest of VectorMap's surface is listed in
// `UNIMPLEMENTED` and answers as a no-op until its step lands (overlays,
// labels, landmarks, trees: steps 4–5, lane L5).

import { groundWorkerUrl } from './roomyWorkerUrl';
import { ownSmoothingWanted } from './ownMultisample';
import { pageLoadsEarly } from '../earlyLoad.js';
import { DEFAULT_CENTRE, headingCentre, isDefaultCentre, linkedStart } from './startCentre.js';
import { frontPointsOf } from '../ownGround/shopBase.js';
import { framePhases } from './framePhases';
import { hitchBegin, hitchEnd, hitchRecorder, PH } from './hitchRecorder';
import { chooseTier, retier, TIER_RECHECK_AFTER_MS, TIER_SETTINGS, type QualityTier } from '../renderGovernor';
import { tierProbe } from './tierProbe';
import { GlCounters, GlResident, objectLabel } from './glCounters';
import { PerfHud, type PerfSnapshot } from './perfHud';
import { latOfFrameMercatorY, lngOfFrameMercatorX } from '../rendererShared/worldFrame';
import { SharedFrame } from '../rendererShared/sharedFrame';
import { hazeV2Flag, mapLibreSky, SKY } from '../look/sunny';
import { TIME } from '../look/timeOfDay';
import { FrameHost, type FrameSimulation } from './frameHost';
import { guardFrameHost } from './frameGuards';
import { SETTLE_GROUND_RADIUS_M, settleChecks } from './settle';
import { RevealSurface, revealLightEnabled } from './revealSurface';
import { isRideAim, poseCamera, revealLandmarkBudget, revealPose, revealSwapBudget, revealSwapEnabled } from './revealLandmarks';
import { censusGrid, coveredFrameMs, startHoldEnabled, startHoldFramesEnabled, startTierCensus, type StartTierCensus, type StartTierSample } from './startHold';
import { cellBounds, cellKeyOf, cellOf, parseCellKey } from '../world/cellGrid';
import { isTouchPointer, START_SETTLE_GROUND_RADIUS_M, START_SETTLE_LEGACY_CAP_MS, StartSettleHold, startSettleCoveredFrameMs, startSettleGates, startSettleCapMs, startSettleEnabled, type StartSettleStep } from './startSettle';
import { anchorInView, CameraMap, EngineCamera, unitsPerMetre, mercatorX, mercatorY, lngOfMercatorX, latOfMercatorY } from './cameraMap';
import type { RoadArrowView } from '../roadArrow';
import { GameCameraSolver, lngLatToWorld, worldToLngLat, type GameCamera, type LoaderFrame } from './gameCamera';
import { BIKE_REAL_SCALE, bikeViewDistanceScale } from '../game/vehicleZoomScale';
import { clearCamera, sightlineBlocker } from './cameraClearance';
import { IdleClearanceList } from './idleClearance';
import { clearEye, coverAheadPoints, easePullIn, eyeInsideBuilding, footprintsNear, footprintTopM, outerWalls, type LngLatPair, nearPlaneReachM, EYE_WALL_MARGIN_M, type Eye } from './streetVisibility';
import { RiderCoverTracker } from './riderCover';
import { markLoadStep } from '../loadSteps';
import { idleScheduler } from './idleBoxGrid';
import { coverRouteFlag, footprintContains, routeAheadPoints, type LngLat as CoverLngLat } from '../coveredPassage';
import { loadOverviewParts, OverviewLayer } from './overviewLayer';
import type { JumpOptions, ScreenPoint, WorldCamera, WorldViewOracles } from './worldViewApi';
import { FlatLines, type LngLatLine } from './overlays/flatLines';
import { FarShells, farCellOrigin, farShellsEnabled } from './farShells';
import { BakedCoarse, bakedCoarseEnabled, bakedBytesEnabled, bakedReleaseM } from './bakedCoarse';
import { FAR_LEVEL_PRISM_RADIUS_M, NOTCH_NAMES, SHADOW_CASTER_M, TIER_BUDGETS, farLevelsAlwaysFlag, frameBudgetFlag, notchSettings, pinnedNotch, predictedMs, weightedTriangles, type NotchSettings } from './frameBudget';
import { DetailGovernor, governDetail } from './detailGovernor';
import { GovernorExcuse } from './governorExcuse';
import { UPLOAD_LIMIT_DESKTOP_BYTES, UPLOAD_LIMIT_TOUCH_BYTES, uploadCoordinator } from './uploadCoordinator';
import { GpuBurn, gpuBurnFromQuery } from './gpuBurn';
import { RenderGovernor, applyGovernorStep } from '../renderGovernor';
import { PacedDelivery, arrivalPaceOption } from './arrivalPace';
import { PUBLISH_MAX_SLICE_FRAMES, PUBLISH_MAX_SLICE_FRAMES_REGROUP, PUBLISH_SLICE_MS, StagedPublish } from './publishStages';
import { loadSliceOn } from './loadSlice';
import { AERIAL_EYE_MIN_M, eyeHeightM, isAerialView } from '../rendererShared/aerialView';
import { AerialPower, aerialLeversFromQuery } from './aerialPower';
import { fpsCap, fpsCapFromQuery } from './frameCap';
import { BASE_REFRESH_BUDGET_MS, baseBudgetHzFlag, baseRefreshBudgetMs } from '../rendererShared/baseRefreshBudget';
import { CorridorPost, corridorFocusFlag } from './corridorFocus';
import { SmaaPost, smaaFlag } from './postAA';
import { copiesFrame } from '../ownGround/livelyWater';
import { BIKE_HUD_REST, bikeHudFromQuery, bikeHudMoving, stepBikeHudMotion, type BikeHudMotion } from './bikeHud';
import { BikeHudLayer } from './bikeHudLayer';
import { boatHudFromQuery } from './boatHud';
import { COVER_POLL_MS, isCoveredState } from '../labels/coveredState';
import { AERIAL_POI_MAX, LabelLayer, type PointLabel } from './overlays/labelLayer';
import { gameLabelContext, type LabelContext } from '../ownMap/labelPolicy';
import { hudBoxes } from './hudBoxes';
import { cardWithheldNames, textSpoils } from '../game/cardSpoilers';
import { buildSpoilerIndex, type SpoilerIndex } from '../orientationPois';
import type { MarkedPlace } from '../labels/labelDedupe';
import { ownPoiFeatures, type OrientationPoiFile } from '../ownPois';
import { shopLabelsOn, signedByStorefront } from '../labels/labelPlan';
import { landmarkLabelPoint } from '../labels/monumentLabelPoints';
import { cameraFrame } from '../ownMap/mapCamera';
import { fromLocal, toLocal, ORIGIN as LOCAL_ORIGIN, KX as LOCAL_KX, KY as LOCAL_KY } from '../ownMap/frame';
import { placeAliases } from './placeNames';
import { CityExtras } from './cityExtras';
import { gameTileEnricher } from '../gameTileEnricher';
import { LandmarkHighlight } from './landmarkHighlight';
import { groundEye, LabelOcclusion } from './labelOcclusion';
import { withLabelPand } from './labelPand';
import { SpoilerSources } from './spoilerSources';
import { groundCentre, groundViewFlag } from '../ownGround/groundResidency';
import { ABOVE_BIKE_SCALE, ABOVE_BOAT_SCALE, aboveCentre, abovePitch, aboveFromQuery, aboveInSight, abovePinch, aboveStart, aboveZoom, chooseAside, offWay, stepAboveTurn, type AboveTurn } from './aboveView';
import { clearBackM, fpsNearDivisor, clearTowardRoad, dragFpsLook, releaseFpsLook, turnFpsLook, FPS_LOOK_DOWN_DEG, type FpsLook, fpsLabelCapsFromQuery, fpsLensFromQuery, fpsPose, fpsSpeedScaleFromQuery, easeSpeedToCap, camViewAtStart, followBackM, followSide, stepToward, FOLLOW_SIDE_M_S, followEyeHeightM, followFromQuery, followLens, isPhoneScreen, FOLLOW_HIDE_RIDER_M, FOLLOW_OUT_M_S, FOLLOW_YAW_TAU_S, nextCamView, CLOSE_CHASE_PITCH_DEG, CLOSE_CHASE_ZOOM_EXTRA, type CamView, fpsZoomFov, headBobM, stepFpsYaw, FPS_FAR_CAP_M, FPS_NEAR_DIVISOR, type FpsPose } from './fpsCamera';
import { DEFAULT_FOV_DEG, MAX_PITCH_DEG } from '../ownMap/mapCamera';
import { shaderFacadesEnabled } from '../look/facadeShader';
import type { FacadeRecordSet } from '../world/facadeStreams';
import { activeViewPriority, publishViewPriority, viewPriorityMode, viewRank, viewSamples, wantsViewPriority, type ViewPriority } from './viewPriority';
import { LANDMARK_BASE_HALF_M } from '../retailBays/types';
import { withLooks } from '../houseboatLook';
import { urlParams } from '../urlParams';

declare const CANVAS_W: number;
declare const CANVAS_H: number;

const W = () => globalThis as any;
/** GameState.LOADING (game/utilityTuck.ts UTILITY_STATES). */
const LOADING_STATE = 2;
/**
 * Least ms between world renders while the loading screen covers them (FrameHost.coveredFrameMs): the GPU still
 * uploads and compiles behind it, once a second, and the chunk builds the settle hold waits for get the main thread.
 */
export const COVERED_FRAME_MS = 1000;
/** Candidates a full label placement takes from the air (labelLayer aerialCap): ~2x the most a ride frame collects. */
const AERIAL_LABEL_CAP = { count: 1200 };
/** View priority: the screen's ground samples are re-taken at most this often while the camera moves (ms). */
const VIEW_PRIORITY_MS = 150;
/** A full label placement's per-frame budget from the air, ms (lane R3-F #241; `?labelBudget=0` off, `=N` sets it). */
export const LABEL_PLACE_BUDGET_MS = 4;
/** From the air while the camera moves: full label placements at most this often (with the budget), ms. */
const AERIAL_LABEL_CADENCE_MS = 800;
/**
 * The cycle-track map lines (flat OSM centrelines, engine-cycle) hide from this zoom up: the chase view sits at ~20.4
 * (both 2026-11-28 notes: 20.377-20.378); the aerial and overview poses stay below it and keep the cycle network map.
 */
export const CYCLE_LINES_MAX_ZOOM = 19;
/**
 * The neighbourhood boundary lines (engine-neighbourhoods, violet #8B5CF6) hide from the same zoom: a boundary that
 * follows a street (the Jan van Galenstraat between West and Nieuw-West) was drawn down the middle of the road at
 * street level and read as a route line (feedback 56105a5c, "what is this purple line in free ride mode?", zoom 20.4).
 * The map and aerial poses keep them.
 */
export const NEIGHBOURHOOD_LINES_MAX_ZOOM = CYCLE_LINES_MAX_ZOOM;
const flag = (param: string, global: string, fallback: boolean): boolean => {
  const g = W();
  if (typeof g[global] === 'boolean') return g[global];
  try {
    const v = new URLSearchParams(g.location?.search ?? '').get(param);
    if (v === '0' || v === 'false' || v === 'off') return false;
    if (v === '1' || v === 'true' || v === 'on') return true;
  } catch (_) { /* no window */ }
  return fallback;
};
/**
 * `?labelAerialPois=all` (or the global `true`): every POI from the air, as before lane R3-F; `=N` (or a number):
 * the aerial POI cap; absent or anything else: AERIAL_POI_MAX. (`=1` is a cap of one; it restored every POI before
 * the cap landed.)
 */
const parseAerialPois = (): 'all' | number => {
  const g = W();
  const v: unknown = g.__canalRecallLabelAerialPois;
  if (v === true) return 'all';
  if (typeof v === 'number' && Number.isFinite(v) && v >= 0) return Math.floor(v);
  try {
    const q = new URLSearchParams(g.location?.search ?? '').get('labelAerialPois');
    if (q === 'all') return 'all';
    const n = q === null || q === '' ? NaN : Number(q);
    if (Number.isFinite(n) && n >= 0) return Math.floor(n);
  } catch (_) { /* no window */ }
  return AERIAL_POI_MAX;
};
const coarse = () => !!W().matchMedia?.('(pointer: coarse)')?.matches;

/**
 * Default WebGL multisampling (`?msaa=1|0` overrides). Kept on unless the device reports ≤ 3 GB (`vector-map.js`
 * `canalRecallAntialias`): phones draw at DPR 1.0 (402x874), so turning MSAA off changes visible edges and stays
 * opt-in (`?msaa=0`) until approved on phone-size comparisons.
 */
export function defaultAntialias(env: { deviceMemory?: unknown; coarse?: boolean } = {}): boolean {
  const memory = Number(env.deviceMemory);
  return !(Number.isFinite(memory) && memory > 0 && memory <= 3);
}

/**
 * Shadow-caster distance cap (`?shadowCasterM=0|off` disables, `?shadowCasterM=<m>` sets metres). Touch screens cap
 * horizontal ground shadow-caster reach to SHADOW_CASTER_M (150 m) at notch 0 too: phone-size (402x874) comparisons
 * match full shadows while cutting `above` shadow triangles by 47% and preventing 143 ms notch-0 shadow spikes from
 * tripping the render governor into dropping sun shadows for the rest of the ride.
 */
export function resolveShadowCasterM(notchM: number | null, search = '', touch = false): number | null {
  try {
    const raw = new URLSearchParams(search).get('shadowCasterM');
    if (raw === '0' || raw === 'off' || raw === 'false') return null;
    if (raw !== null && raw !== '') {
      const asked = Number(raw);
      if (Number.isFinite(asked) && asked > 0) return asked;
    }
  } catch (_) { /* malformed query */ }
  if (touch) return notchM === null ? SHADOW_CASTER_M : Math.min(notchM, SHADOW_CASTER_M);
  return notchM;
}

const OWN_GROUND_BUNDLE = 'js/own-ground-game.bundle.js?v=20261030-rails-tunnels';
const OWN_GROUND_WORKER = 'js/own-ground-worker.bundle.js?v=20261030-rails-tunnels';

/** `maplibregl.MercatorCoordinate`, the one MapLibre member the participants use (MapLibre's earth for metres), placing
 *  lng/lat in the drawn building frame (rendererShared/worldFrame.ts via cameraMap), not exact Web Mercator. */
export class MercatorCoordinate {
  constructor(public x: number, public y: number, public z = 0) {}
  static fromLngLat(lngLat: any, altitude = 0): MercatorCoordinate {
    const lng = Array.isArray(lngLat) ? lngLat[0] : lngLat.lng ?? lngLat.lon;
    const lat = Array.isArray(lngLat) ? lngLat[1] : lngLat.lat;
    return new MercatorCoordinate(mercatorX(lng), mercatorY(lat), altitude * unitsPerMetre(lat));
  }
  meterInMercatorCoordinateUnits(): number {
    return unitsPerMetre(latOfMercatorY(this.y));
  }
  toLngLat() {
    return { lng: lngOfMercatorX(this.x), lat: latOfMercatorY(this.y) };
  }
}
export const MERCATOR = { MercatorCoordinate };

/** VectorMap members that are no-ops under the flag (the hand-back's list; checked by the engine spec). */
export const UNIMPLEMENTED = [
  'park landscape (MapLibre style layers; the overview parks stand in)',
  'recipe tiles (?recipeTiles=1)', 'sculptures (?sculptures=1)', 'neighbourhood lines are solid (MapLibre drew them dashed)',
] as const;

type Vehicle = any;

/** How much of the painted arrow shows through the trees over it, seen from above. */
const ROAD_ARROW_GHOST = 0.45;

export class OwnWorldView implements WorldViewOracles {
  readonly engine = 'own' as const;
  ready = false;
  readonly container: HTMLElement;
  readonly host: FrameHost;
  readonly map: null = null; // no MapLibre: anything still reading `vectorMap.map` must move to `camera`
  readonly cameraMap: CameraMap;
  readonly camera: WorldCamera;
  readonly _sharedFrame: SharedFrame;
  _renderGovernor: any = null;
  /** Power from the air (engine/aerialPower.ts, lane R5-F #266): pacing and shadow levers while the camera flies. */
  _aerialPower: AerialPower | null = null;
  /** `?fpsCap=` read once (engine/frameCap.ts fpsCapFromQuery). */
  private readonly fpsCapQuery = fpsCapFromQuery(W().location?.search ?? '');
  /** The quality tier chosen at start, its settings and the probe numbers (also on window.__canalPerf). */
  qualityTier: { tier: QualityTier; reasons: string[]; settings: Record<string, unknown>; probe: unknown } | null = null;
  _cameraTilt = 0;
  theme = 'clean';
  riderCovered = false;
  _labelsVisible = false;

  _ownGround: any = null;
  /** `?glCounters=1`: GL work counters (engine/glCounters.ts). */
  _glCounters: GlCounters | null = null;
  /** The perf HUD's GPU allocation tracker when `?glCounters` is off (engine/perfHud.ts). */
  private _gpuResident: GlResident | null = null;
  _perfHud: PerfHud | null = null;
  _threeBuildings: any = null;
  _completeCity: any = null;
  /** The far tier (engine/farShells.ts, lane R2-B #229; `?farShells=0`): baked SHL1 prisms out to the far ring. */
  _farShells: FarShells | null = null;
  private farShellsOn = farShellsEnabled();
  /** The baked coarse tier (engine/bakedCoarse.ts, lane R4-A #243; `?bakedCoarse=0`): one SHEL mesh per world cell instead of the runtime coarse chunks. */
  _bakedCoarse: BakedCoarse | null = null;
  /** The paced feature delivery (`?arrivalPace=features`), null when off. */
  _featureDelivery: { flush(): void; waiting: boolean; stats: { requests: number; runs: number } } | null = null;
  /** `?loadSlice=publish`: the building-tile listeners staged one frame each (publishStages.ts); null when off. */
  _publishStages: StagedPublish<any[]> | null = null;
  /** The own ground revision the baked tier last re-based against (a new one restarts its lift pass). */
  private bakedGroundRevision: number | undefined;
  private bakedCoarseOn = bakedCoarseEnabled(coarse());
  /** Why the baked tier is off (diagnostics): flag, no-shel, layer-table, look. */
  bakedCoarseOff: string | null = null;
  /** F1 (#380): the record path's state (`?shaderFacades=1`): `records N cells`, `no-records` (index without them), `off`. */
  shaderFacades = 'off';
  /** `?groundView=0`: the own ground follows the rider also while the camera is panned off it (groundResidency.ts). */
  private readonly groundView = groundViewFlag();
  /** Landmark models, trees, detailed buildings, pyramidal roofs, ARTIS (cityExtras.ts). */
  readonly extras: CityExtras;
  get _signatureLandmarks(): any { return this.extras.signature; }

  // ---- spec oracles (worldViewApi.ts WorldViewOracles), the names vector-map.js answers to ----
  /** Set by the streamer's first-buildings callback (loadBuildings), as vector-map.js's `_completeCity.attach`. */
  _completeCityHasBuildings = false;
  /** The three.js buildings draw with the facades library loaded (no theme or detail switch under own). */
  _facadesActive(): boolean { return !!this.facadesLib() && !!this._threeBuildings && this.status.buildings === true; }
  /** The building ids the shown signature models hide (cityExtras.ts suppressedIds: covers.json under ?bagTiles=1). */
  _signatureSuppressOsmIds(): string[] { return this.extras.suppressedIds(); }
  /** covers.json under ?bagTiles=1 (vector-map.js `_bagCovers`; bag-tiles.spec reads it). */
  get _bagCovers(): unknown { return this.extras.covers; }
  get _inventoryTrees(): any { return this.extras.trees; }
  get _detailedBuildings(): any { return this.extras.detailed; }
  get _pyramidalRoofs(): any { return this.extras.roofs; }
  get _artisAnimals(): any { return this.extras.artis; }
  private activeLandmark: any = null;
  _overview: OverviewLayer | null = null;
  _playerBike: Vehicle = null;
  _playerBoat: Vehicle = null;
  _playerFerry: Vehicle = null;
  _playerTransit: Vehicle = null;
  /** Diagnostics for the engine spec: what loaded, what failed. */
  readonly status: Record<string, unknown> = { engine: 'own' };

  private readonly solver = new GameCameraSolver();
  private readonly cover = new RiderCoverTracker();
  private extractPath = '../data/extracts/amsterdam';
  private landmarkView: { pitchDeg: number; leadM: number } | null = null;
  private chasePitchBase: number | null | undefined;
  private riderSurfaceM = 0;
  private lastSubject: [number, number] | null = null;
  private pendingAim: { worldX: number; worldY: number; loader: LoaderFrame; options: { zoom?: number; bearing?: number; pitch?: number } } | null = null;
  private ownGroundState: { route?: any; highlight?: any; destination?: any } = {};
  private routeRef: unknown = null;
  private activeStreetKey = '';
  private activeStreetRoute: unknown = null;
  private destinationKey = '';
  private spoilerNames: string[] = [];
  private streetFronts: unknown = null;
  private groundHooked = new WeakSet<object>();
  private groundRevision: unknown = undefined;
  private groundRefreshAt = 0;
  /** `?stagedGroundHook=0` off: the ground consumers' hook and re-base spread over frames (lane E2, #215). */
  private readonly stagedGroundHook = flag('stagedGroundHook', '__canalRecallStagedGroundHook', true);
  /** The extras' re-base, due the frame after the buildings' one (stagedGroundHook). */
  private extrasRebaseDue = false;
  private introLanding = false;
  private measuredColoursOnly = false;
  private corridorPost: CorridorPost | null = null;
  /** `?smaa=1` (lane R3-A #230): SMAA 1x over the resolved frame. */
  private smaaPost: SmaaPost | null = null;
  /** Overlays (engine/overlays): flat lines over the ground, labels on a 2D canvas, the landmark marker. */
  readonly _lines: Record<'cycle' | 'transit' | 'hoods', FlatLines>;
  readonly _labels: LabelLayer;
  _highlightMarker: any = null;
  private readonly landmarkHighlight = new LandmarkHighlight();
  readonly labelOcclusion = new LabelOcclusion();
  /** `?labelOcclusion=0` (or flipping it at run time: specs compare on and off at one pose). */
  private _labelOcclusionOn = flag('labelOcclusion', '__canalRecallLabelOcclusion', true);
  /** `?cycleLinesNear=1`: the cycle-track map lines at street level too (before feedback b18e9fc8). */
  private readonly cycleLinesNear = flag('cycleLinesNear', '__canalRecallCycleLinesNear', false);
  /** From the air (rendererShared/aerialView.ts): no occlusion rounds, candidates capped (lane R2-B #229; `?labelAerialCap=0`). */
  private labelAerialCapOn = flag('labelAerialCap', '__canalRecallLabelAerialCap', true);
  /** `?labelSticky=0` off: from the air the last winners keep their places across full placements (labelLayer sticky). */
  private readonly labelStickyOn = flag('labelSticky', '__canalRecallLabelSticky', true);
  /**
   * From the air (lane R3-F #241): `?labelAerialPois=all` keeps every POI (the A/B of the aerial POI thinning);
   * `?labelAerialPois=N` admits the signature landmarks but caps them at N (default AERIAL_POI_MAX).
   */
  private readonly labelAerialPois: 'all' | number = parseAerialPois();
  /** `?labelClipTries=0` off: line labels try every centre along a run, also the ones projected far off screen. */
  private readonly labelClipTriesOn = flag('labelClipTries', '__canalRecallLabelClipTries', true);
  /** POI occlusion tested inside the full placement's walk (labelLayer occlusionInline; `?labelOcclusionInline=0` off). */
  private readonly labelOcclusionInlineOn = flag('labelOcclusionInline', '__canalRecallLabelOcclusionInline', true);
  /** `?labelBudget=0` off, `?labelBudget=N` N ms: the aerial full placement's per-frame budget (labelLayer placeBudgetMs). */
  private readonly labelBudgetMs: number | null = (() => {
    if (!flag('labelBudget', '__canalRecallLabelBudget', true)) return null;
    let v: number | null = null;
    try { v = Number(new URLSearchParams(W().location?.search ?? '').get('labelBudget') ?? NaN); } catch (_) { /* no window */ }
    return v !== null && Number.isFinite(v) && v > 1 ? v : LABEL_PLACE_BUDGET_MS;
  })();
  /**
   * Building and extras bases held from the air (lane R3-F #241, `?groundBasesAerial=0` off): while the view is aerial
   * a new ground revision is only noted; when it leaves, one catch-up re-base runs in BASE_REFRESH_BUDGET_MS slices,
   * nearest chunk first (rendererShared/baseRefreshBudget.ts). Street-level rides keep the 400 ms throttled re-base.
   */
  private readonly groundBasesAerialOn = flag('groundBasesAerial', '__canalRecallGroundBasesAerial', true);
  /** Slice street-level building base refreshes across frames (`?groundBasesStreet=0` restores one-shot refresh). */
  private readonly groundBasesStreetOn = flag('groundBasesStreet', '__canalRecallGroundBasesStreet', true);
  /** A street-level sliced re-base is under way (one slice per frame). */
  private streetBasesSlicing = false;
  /** A revision arrived while aerial and is not applied yet. */
  private groundBasesHeld = false;
  /** The catch-up re-base is under way (one slice per frame). */
  private groundBasesSlicing = false;
  /** Revisions and frames the hold skipped, and catch-up slices run (perf probe). */
  readonly groundBaseStats = { held: 0, heldFrames: 0, slices: 0, catchUps: 0 };
  labelAerial = false;
  /**
   * The label occlusion grid is (re)built in idle time when the resident list changes or the eye jumps, not inside the
   * first full placement after a ride start or route change (9-20 ms there on the iPhone profile; lane E6 #219).
   * `?labelIndexIdle=0`: built at the placement only, as before.
   */
  private readonly labelIndexIdle = flag('labelIndexIdle', '__canalRecallLabelIndexIdle', true);
  private labelIndexScheduled = false;
  /**
   * Pose `postwar-row` (labelOcclusion.ts reindexForLabels): when the idle re-index finds a new resident list, the
   * labels are placed again and a frame is asked for, so a name placed before its occluders arrived does not stay on a
   * still frame. `?labelIndexReplace=0`: as before.
   */
  private readonly labelIndexReplace = flag('labelIndexReplace', '__canalRecallLabelIndexReplace', true);
  /** A new resident list reached the occlusion grid: place the labels again, in a frame asked for now. */
  private readonly labelListChanged = (): void => { this._labels.occlusionChanged(); this.host?.triggerRepaint(); };
  /** Label sightlines from the eye's height over the ground, not NAP (labelEye; `?labelEyeGround=0` off). */
  private readonly labelEyeGround = flag('labelEyeGround', '__canalRecallLabelEyeGround', true);
  /**
   * `landing`: during the start flight the eye is high over the city, so the grid is centred on where the ride lands
   * (the rider), which the chase eye stays well within REINDEX_M of; it also warms every footprint's box (featureBox),
   * which the first frame's camera clearance reads.
   */
  /**
   * The camera clearance's resident grid (cameraClearance.ts residentIndex, with every footprint's box) is built in
   * idle time when the resident list changes, not in the ride's first frame (`sync: camera solve and clearance` 21-25 ms
   * on the iPhone profile; lane E6 #219). `?clearanceIdle=0`: built at the first clearance walk, as before.
   */
  private readonly clearanceIdle = flag('clearanceIdle', '__canalRecallClearanceIdle', true);
  private readonly fastClearance = flag('fastClearance', '__canalRecallFastClearance', true);
  private readonly fastLabelIndex = flag('fastLabelIndex', '__canalRecallFastLabelIndex', true);
  private readonly idleClearance = new IdleClearanceList();
  private clearanceWarmFor: unknown = null;
  private clearanceFeatures(): readonly any[] {
    return this.idleClearance.current(this._completeCity as { sampleFeatures?(limit: number): any[]; residentFeatures?(): any[] } | null, this.fastClearance);
  }
  private prewarmClearance(): void {
    const city = this._completeCity;
    if (!this.clearanceIdle || !city?.sampleFeatures || !city.residentFeatures) return;
    const list = city.residentFeatures();
    if (list === this.clearanceWarmFor) return;
    this.clearanceWarmFor = list;
    this.idleClearance.prewarm(city as { sampleFeatures?(limit: number): any[]; residentFeatures?(): any[] }, this.fastClearance);
  }

  private labelOcclusionRadiusM(): number {
    return this.fpsDrawn ? 300 : 600;
  }

  private prewarmLabelOcclusion(landing?: readonly [number, number]): void {
    const city = this._completeCity;
    if (!this.labelIndexIdle || this.labelIndexScheduled || !this.labelOcclusionOn || !city?.residentFeatures) return;
    const centre = (): [number, number] => { if (landing) return [landing[0], landing[1]]; const e = this.cameraMap.camera.eye(); return [e.lng, e.lat]; };
    const radiusM = this.fastLabelIndex ? this.labelOcclusionRadiusM() : undefined;
    if (!this.labelOcclusion.hasPending && !this.labelOcclusion.needsIndex(city.residentFeatures(), centre(), radiusM)) return;
    this.labelIndexScheduled = true;
    const step = () => {
      this.labelIndexScheduled = false;
      if (!this.labelOcclusionOn || !this._completeCity?.residentFeatures) return;
      this.labelOcclusion.onListChanged = this.labelIndexReplace ? this.labelListChanged : undefined;
      this.labelOcclusion.index(this._completeCity.residentFeatures(), centre(), this.fastLabelIndex ? this.labelOcclusionRadiusM() : undefined, this.fastLabelIndex ? 2.5 : undefined);
      if (this.labelOcclusion.hasPending && !this.labelIndexScheduled) {
        this.labelIndexScheduled = true;
        idleScheduler(step);
      }
    };
    idleScheduler(step);
  }
  get labelOcclusionOn(): boolean { return this._labelOcclusionOn; }
  /** The A/B switch: a still frame is not redrawn (render-on-change), so the switch asks for the frame that re-places the labels. */
  set labelOcclusionOn(on: boolean) { this._labelOcclusionOn = on; this.host?.triggerRepaint(); }
  private quizQuiet = false;
  private spoilersSuspended = false;
  private loader: LoaderFrame | null = null;
  private answeredKey = '';
  private ferryTrack: unknown = null;
  private ferryWithheld = '';
  private poisLoading = false;
  private brandedPois: PointLabel[] = [];
  private placePois: PointLabel[] = [];
  private orientationPois: PointLabel[] = [];

  constructor(container: HTMLElement | null) {
    if (!container) throw new Error('OwnWorldView needs its container');
    this.container = container;
    const corridor = corridorFocusFlag();
    const three = W().CanalRecallThree;
    if (!three?.THREE) throw new Error('OwnWorldView needs window.CanalRecallThree');
    const THREE = three.THREE;
    // MSAA unless the device reports ≤ 3 GB (vector-map.js canalRecallAntialias); phones draw one pixel a point and keep it:
    // on David's iPhone (27 Dec 2026) 1.25x stepped down to 0.75x within 20 s, each step a pause of up to 0.3 s, and rode at
    // 23 frames a second; a steady 1x rode at 31.
    const antialias = flag('msaa', '__canalRecallMsaa', defaultAntialias({ deviceMemory: W().navigator?.deviceMemory, coarse: coarse() }));
    const smaa = smaaFlag(), water = copiesFrame();
    const dpr = W().devicePixelRatio || 1;
    let cap = coarse() ? 1 : dpr;
    const askedDpr = Number(new URLSearchParams(W().location?.search ?? '').get('dpr'));
    if (Number.isFinite(askedDpr) && askedDpr > 0) cap = askedDpr;
    const sky = mapLibreSky() as Record<string, unknown> | null;
    const clearHex = TIME ? TIME.sky.haze : hazeV2Flag() ? SKY.haze : (typeof sky?.['sky-color'] === 'string' ? sky['sky-color'] : '#bfd8ee');
    const clear = new THREE.Color(clearHex).getHex();
    this.host = new FrameHost(THREE, container, {
      render: () => this.renderFrame(),
      // The game's loading screen (GameState.LOADING, presentationRuntime.ts) paints over the world opaquely.
      // While the cold-start hold is armed (holdRidePose) the covered world renders faster: the ground installs one cell
      // per rendered frame and the idle checks run on render, so at 1 Hz the start pose's cells were still missing at
      // the 6 s cap (R5-B2 #261). startSettle.ts startSettleCoveredFrameMs.
      // While a start hold waits on the view (camera idle waiters), at the hold's tick too (startHold.ts coveredFrameMs):
      // once the census cleared, the ground's built cells sat queued for 1 Hz frames (2026-11-27).
      coveredFrameMs: () => (this._startPose || this._startShellsBusy) && W().canalRecallGame?.state === LOADING_STATE
        ? startSettleCoveredFrameMs(isTouchPointer(W()))
        : coveredFrameMs({ loading: W().canalRecallGame?.state === LOADING_STATE, waiting: !!this.cameraMap?.idleWaiting, touch: isTouchPointer(W()), framesOn: this.startHoldFramesOn, idleMs: COVERED_FRAME_MS }),
      // Canal water smears an earlier frame (ownGround/livelyWater.ts), so it copies this one.
      ...(smaa || corridor || water ? { post: (renderer: any, width: number, height: number) => {
        if (smaa) (this.smaaPost ??= new SmaaPost(THREE)).apply(renderer, width, height);
        if (water) this._ownGround?.afterFrame?.(renderer, width, height);
        if (corridor) (this.corridorPost ??= new CorridorPost(THREE)).apply(renderer, width, height);
      } } : {}),
    }, { antialias, ownSmoothing: ownSmoothingWanted({ search: W().location?.search, userAgent: W().navigator?.userAgent }), pixelRatio: Math.min(dpr, cap), clearColor: clear, renderOnChange: flag('renderOnChange', '__canalRecallRenderOnChange', true), clearGuard: flag('skyClear', '__canalRecallSkyClear', true), maxFps: fpsCap(fpsCapFromQuery(W().location?.search ?? ''), W().__canalRecallFpsCap), maxSubsteps: coarse() && flag('touchSubstepsCap', '__canalRecallTouchSubstepsCap', true) ? 4 : 8 });
    // GL work counters (engine/glCounters.ts, the P4 counters gate): opt-in, on window.__canalPerf.gl.
    if (flag('glCounters', '__canalRecallGlCounters', false)) {
      // three uploads geometry and links programs lazily inside its draw of an object: name that object as the owner.
      const renderer = this.host.renderer;
      let drawing: any = null, drawingMaterial: any = null;
      const renderBufferDirect = renderer.renderBufferDirect.bind(renderer);
      renderer.renderBufferDirect = (camera: any, scene: any, geometry: any, material: any, object: any, group: any) => {
        drawing = object; drawingMaterial = material;
        try { return renderBufferDirect(camera, scene, geometry, material, object, group); } finally { drawing = null; drawingMaterial = null; }
      };
      // Geometry is uploaded earlier, while three projects the scene (WebGLObjects.update), outside any draw. three
      // registers its dispose listener on a geometry the first time it sees it, just before that upload: the geometry
      // whose listener came last is the one uploading, and its mesh is found in the scene when an event needs a name.
      let seen: any = null;
      const geometryProto = THREE.BufferGeometry.prototype;
      const addEventListener = geometryProto.addEventListener;
      geometryProto.addEventListener = function (this: any, type: string, listener: any) {
        if (type === 'dispose') seen = this;
        return addEventListener.call(this, type, listener);
      };
      const meshOf = (geometry: any) => {
        let found: any = null;
        this._sharedFrame?.scene?.traverse?.((o: any) => { if (!found && o.geometry === geometry) found = o; });
        return found;
      };
      // The building chunk kind under a drawn object (coarse / near / extras / walls...), cached per object: the aerial
      // pan's draws per kind (lane R3-F #241).
      const kindOf = new WeakMap<object, string>();
      const chunkKind = (object: any): string => {
        let kind = kindOf.get(object);
        if (kind !== undefined) return kind;
        kind = '';
        const chunks: Map<string, any> | undefined = this._threeBuildings?.chunks;
        if (chunks) for (let o = object; o && !kind; o = o.parent) for (const [key, entry] of chunks) if (entry?.mesh === o) { kind = key.includes(':') ? key.slice(0, key.indexOf(':')) : 'walls'; break; }
        kindOf.set(object, kind);
        return kind;
      };
      const counters = new GlCounters({
        programNames: () => (renderer.info?.programs ?? []).map((p: any) => `${p.name}#${p.id}`),
        drawOwner: () => {
          if (!drawing) return 'outside a draw';
          const part = objectLabel(drawing).split(':')[0] || 'unnamed', kind = part === 'facades' ? chunkKind(drawing) : '';
          return `${part}${kind ? ` ${kind}` : ''}${drawingMaterial?.isMeshDepthMaterial || drawingMaterial?.isMeshDistanceMaterial ? ' (shadow)' : ''}`;
        },
        context: () => {
          if (drawing) return `${objectLabel(drawing)} [${drawingMaterial?.type ?? '?'}]`;
          const mesh = seen ? meshOf(seen) : null;
          return mesh ? `${objectLabel(mesh)} (new geometry)` : '';
        },
      });
      // Resident bytes by owner: the drawn object's label inside a draw, else (buffers) the geometry being uploaded,
      // named at report time from one scene walk (a WeakRef keeps a disposed geometry collectable).
      counters.resident.tagWith(kind => (drawing ? objectLabel(drawing).replace(/\d+/g, '#') : kind === 'buffer' && seen ? new WeakRef(seen) : `outside a draw (${kind === 'buffer' ? 'buffer' : 'render target or prewarm'})`), () => {
        const names = new Map<object, string>();
        this._sharedFrame?.scene?.traverse?.((o: any) => { if (o.geometry && !names.has(o.geometry)) names.set(o.geometry, objectLabel(o).replace(/\d+/g, '#')); });
        return (token: unknown) => typeof token === 'string' ? token : token instanceof WeakRef ? (g => (g ? names.get(g) ?? 'geometry not in the scene' : 'geometry collected'))(token.deref()) : String(token);
      });
      counters.install(renderer.getContext());
      this._glCounters = counters;
      W().__canalPerf = { ...(W().__canalPerf ?? {}), gl: { markWarm: () => counters.markWarm(), report: () => counters.report(), counters } };
    } else if (PerfHud.wantedAtStart(W())) {
      // The perf HUD's GPU MB (engine/perfHud.ts): the allocation tracker alone, only when the HUD is wanted at start.
      this._gpuResident = new GlResident();
      this._gpuResident.install(this.host.renderer.getContext());
    }
    // Quality tier (renderGovernor.ts): chosen once from a ~1 s fill probe and what the browser reports; it sets
    // the start and the ceiling of the knobs below, the governor steps inside it. `?tier=low|mid|high` forces one.
    const search = new URLSearchParams(W().location?.search ?? '');
    const asked = search.get('tier');
    const ratio = this.host.getPixelRatio();
    // The probe runs even when a tier is asked for: a forced tier then boots the same way as the tier it pins (the
    // probe's few frames shifted which coarse tiles stayed resident, auto vs `?tier=high` on the M4, 2026-11-01), and
    // specs that force a tier still report what this machine's probe measured.
    const probe = tierProbe(THREE, this.host.renderer, { deviceMemory: W().navigator?.deviceMemory, hardwareConcurrency: W().navigator?.hardwareConcurrency, dpr, coarse: coarse() },
      { width: Math.max(container.clientWidth, W().innerWidth || 0) * ratio, height: Math.max(container.clientHeight, W().innerHeight || 0) * ratio });
    const { tier, reasons } = chooseTier(probe, asked);
    const settings = TIER_SETTINGS[tier];
    const explicitDpr = Number.isFinite(askedDpr) && askedDpr > 0;
    if (!explicitDpr && this.host.getPixelRatio() > settings.dprCap) this.host.setPixelRatio(settings.dprCap);
    if (settings.facadeDetail && W().__canalRecallFacadeDetail === undefined && !search.has('facadeDetail')) W().__canalRecallFacadeDetail = settings.facadeDetail;
    // The ground reads these once, when it is built below; an explicit query or global still wins.
    if (settings.ground) {
      if (W().__canalRecallGroundDetail === undefined && !search.has('groundDetail')) W().__canalRecallGroundDetail = settings.ground.detail;
      if (W().__canalRecallGroundNear === undefined && !search.has('groundNear')) W().__canalRecallGroundNear = settings.ground.near;
      if (W().__canalRecallGroundRing === undefined && !search.has('groundRing')) W().__canalRecallGroundRing = settings.ground.ring;
    }
    this.qualityTier = { tier, reasons, settings: { ...settings, dprCap: Number.isFinite(settings.dprCap) ? settings.dprCap : null }, probe };
    W().__canalPerf = { ...(W().__canalPerf ?? {}), tier, tierReasons: reasons, tierSettings: this.qualityTier.settings, tierProbe: probe };
    console.info('[canal-recall] quality tier', tier, reasons.join(', ') || '-', probe ? `probe ${probe.frameMs} ms @${probe.fill.width}x${probe.fill.height}` : '');
    const prefs = W().CanalRecallPreferences;
    const maxPitch = prefs && Number.isFinite(prefs.MAP_MAX_PITCH) ? Math.max(60, prefs.MAP_MAX_PITCH) : 60;
    this.cameraMap = new CameraMap(this.host, { center: (pageLoadsEarly() ? linkedStart(W().location?.hash) : null) ?? [...DEFAULT_CENTRE], zoom: 17, maxPitch });
    // Settled (WorldCamera.whenIdle, game-route.js _waitForMapSettle) means every loader has caught up with the view.
    // Once the cold-start hold is armed (holdRidePose), and until the loading screen goes, it owns the ground question: settle.ts's 300 m box, judged at
    // the racing pose, held 5/5 cold desktop starts to the 6 s cap with no ground cell built (R5-B2 #261).
    for (const [name, busy] of settleChecks(this)) this.cameraMap.addIdleCheck(name, name === 'ownGround' ? () => (this.startHoldOwnsGround() ? false : busy()) : busy);
    // Something new waits for its shader (rendererShared/lateParts.ts): the picture is not whole yet.
    this.cameraMap.addIdleCheck('lateParts', () => !!this._sharedFrame?.late?.held);
    // ?startSettle=0 registers nothing here: the hold is today's settleChecks alone (startSettle.ts).
    if (this.startSettleOn) this.cameraMap.addIdleCheck('startSettle', () => this.startSettleBusy());
    // Lane S1 (#313): under the loading screen, no stand-in (far prisms where a baked cell is still coming, a runtime
    // shell where a detail chunk is still coming) within 600 m in the frame the player will see (startHold.ts).
    if (this.startHoldOn) this.cameraMap.addIdleCheck('startShells', () => this.startShellsBusy());
    this.camera = this.cameraMap.api;
    const shadows = flag('shadows', '__canalRecallShadows', settings.shadows);
    this._sharedFrame = new SharedFrame(THREE, this.cameraMap, {
      host: { renderer: () => this.host.renderer },
      shadows,
      shadowMapSize: Math.min(coarse() ? 1024 : 2048, settings.shadowMapSize),
      shadowRamp: flag('transition', '__canalRecallTransition', true) && three.blendAtZoom ? (z: number) => three.blendAtZoom(z) : undefined,
    });
    this._sharedFrame.shadowStandIns = settings.standIns;
    // Phones redraw the sun's shadows at most twice a second (`?shadowGap=<ms>`, 0: at every arrival, as before).
    const gap = urlParams(W().location?.search ?? '').get('shadowGap');
    this._sharedFrame.shadowGapMs = gap !== null && Number(gap) >= 0 ? Number(gap) : coarse() ? 500 : 0;
    (this.cameraMap as any)._canalSharedFrame = this._sharedFrame;
    this._sharedFrame.attach();
    // Frame budget (engine/frameBudget.ts, perf end-game lane 2): the detail governor (engine/detailGovernor.ts) replaces
    // the render governor's trigger and steps detail notches before pixels. `?frameBudget=0`: today's governor exactly.
    const budgetOn = frameBudgetFlag(), governorOn = flag('governor', '__canalRecallGovernor', true);
    const guards = guardFrameHost(this.host, {
      governor: governorOn && !budgetOn,
      fixedPixelRatio: coarse() || new URLSearchParams(W().location?.search ?? '').has('dpr'),
      // A paced aerial flight (aerialPower.ts) is not a slow machine: its frames are not judged.
      active: () => !!W().canalRecallGame && W().canalRecallGame.state === 4 && !this.aerialFlying(),
      setShadows: shadows ? on => this._sharedFrame.setShadows(on) : undefined,
      restoredOk: () => !!this._sharedFrame.renderer,
      probe: () => this.graphicsProbe(),
      maxPixelRatio: explicitDpr ? undefined : Math.min(dpr, cap, settings.dprCap),
    });
    this._renderGovernor = guards.governor;
    if (budgetOn) {
      const maxPixelRatio = explicitDpr ? undefined : Math.min(dpr, cap, settings.dprCap);
      this.installFrameBudget(governorOn, {
        fixedPixelRatio: coarse() || new URLSearchParams(W().location?.search ?? '').has('dpr'), maxPixelRatio,
        setShadows: shadows ? (on: boolean) => this._sharedFrame.setShadows(on) : undefined,
      });
    }
    // One tier re-probe after the start settle (renderGovernor.ts retier, lane LS 2026-11-13): a boot probe that read
    // slow on a busy machine no longer holds the session at a lower tier. Only a tier the probe lowered is looked at
    // again, and only upwards. `?tierRecheck=0` keeps the boot choice.
    if (tier !== 'high' && reasons.some(r => r.startsWith('probe ')) && flag('tierRecheck', '__canalRecallTierRecheck', true)) {
      const ceilingBase = explicitDpr ? null : Math.min(dpr, cap);
      let riddenMs = 0, last = 0;
      const timer = W().setInterval(() => {
        const t = performance.now(), dt = last ? t - last : 0;
        last = t;
        if (W().canalRecallGame?.state === 4 && !this.aerialFlying() && W().document?.visibilityState !== 'hidden') riddenMs += Math.min(dt, 2000);
        if (riddenMs < TIER_RECHECK_AFTER_MS) return;
        W().clearInterval(timer);
        try { this.recheckTier(THREE, container, dpr, ceilingBase); } catch (error) { this.fail('tier re-probe', error); }
      }, 1000);
    }
    this._aerialPower = new AerialPower(aerialLeversFromQuery(W().location?.search ?? '', W()));
    // Perf HUD (engine/perfHud.ts, lane R1-C #225): `?perfHud=1` or "Show performance"; `__canalPerf.snapshot()` is the
    // same numbers for the ride heartbeat and the stall report (rideHeartbeat.ts).
    W().__canalPerf = { ...(W().__canalPerf ?? {}), snapshot: (p99Ms: number | null = null) => this.perfSnapshot(p99Ms) };
    if (W().document?.body) { this._perfHud = new PerfHud(W(), { snapshot: p99 => this.perfSnapshot(p99) }); this._perfHud.start(); }
    const view = { center: () => this.camera.center(), zoom: () => this.camera.zoom() };
    this._lines = { cycle: new FlatLines('cycle-tracks', view), transit: new FlatLines('transit-network', view), hoods: new FlatLines('neighbourhoods', view) };
    this._sharedFrame.register('engine-hoods', this._lines.hoods, { order: -60 });
    this._sharedFrame.register('engine-transit', this._lines.transit, { order: -55 });
    this._sharedFrame.register('engine-cycle', this._lines.cycle, { order: -50 });
    // `?labelLazyPolicy=0`: the eager label rebuild (every named street re-tested in the frame the policy changes).
    // `?labelFade=0`: labels pop in and out in one frame, as before #288 (they ease over 300 ms by default).
    this._labels = new LabelLayer(container, () => this.labelPolicy(), {
      lazyPolicy: flag('labelLazyPolicy', '__canalRecallLabelLazyPolicy', true), fade: flag('labelFade', '__canalRecallLabelFade', true),
      repaint: () => this.host?.triggerRepaint(),
    });
    // Paper over the map (menu, setup, loading) hides the labels without waiting for a repaint: a state change need
    // not move the map, so the check also runs on its own slow clock, as the MapLibre overlay's (labels/labelOverlay.ts).
    const syncCovered = () => { if (this._labels.setCovered(isCoveredState(W().canalRecallGame?.state))) this.host.triggerRepaint(); };
    syncCovered();
    W().setInterval(syncCovered, COVER_POLL_MS);
    if (three.HighlightMarker && three.highlightStyle?.() !== 'yellow') {
      try {
        this._highlightMarker = new three.HighlightMarker(THREE, this.cameraMap, {
          sharedFrame: this._sharedFrame,
          heightAt: (p: [number, number]) => (this._ownGround?.ready ? this._ownGround.heightAt(p) : 0),
          featuresById: (ids: string[]) => this._completeCity?.featuresById?.(ids) ?? null,
        });
      } catch (error) { this.fail('highlight marker', error); }
    }
    this.extras = new CityExtras({
      cameraMap: this.cameraMap, sharedFrame: this._sharedFrame, mercator: MERCATOR,
      extractPath: () => this.absoluteExtractRoot(),
      threeBuildings: () => this._threeBuildings,
      completeCity: () => this._completeCity,
      measuredColoursOnly: () => this.measuredColoursOnly,
      trees3d: flag('trees3d', '__canalRecallTrees3d', true),
      rider: () => this.lastSubject,
      repaint: () => this.host.triggerRepaint(),
      relight: () => this.setActiveLandmark(this.activeLandmark),
      fail: (what, error) => this.fail(what, error),
    });
    this.host.start();
    void this.boot();
  }

  // ---- frame budget (engine/frameBudget.ts, engine/detailGovernor.ts; perf end-game lane 2) ----
  /** The applied detail notch (0 = today's frame); null with `?frameBudget=0`. */
  detailNotch: number | null = null;
  _detailGovernor: DetailGovernor | null = null;
  _governorExcuse: GovernorExcuse | null = null;
  private notchTarget: NotchSettings | null = null;
  private notchAlwaysFar = false;

  private installFrameBudget(governorOn: boolean, ladderOptions: { fixedPixelRatio: boolean; maxPixelRatio?: number; setShadows?: (on: boolean) => void }): void {
    uploadCoordinator().setLimitBytes(coarse() || (this.qualityTier?.tier === 'low') ? UPLOAD_LIMIT_TOUCH_BYTES : UPLOAD_LIMIT_DESKTOP_BYTES);
    const pinned = pinnedNotch();
    this.notchAlwaysFar = farLevelsAlwaysFlag();
    this.setDetailNotch(pinned ?? 0, 'boot');
    const perf = () => (W().__canalPerf ??= {});
    perf().detail = { notch: () => this.detailNotch, set: (n: number, alwaysFar?: boolean) => { if (alwaysFar !== undefined) this.notchAlwaysFar = !!alwaysFar; this.setDetailNotch(n, 'manual'); }, alwaysFar: () => this.notchAlwaysFar, census: () => this.frameCensus(), governor: () => this._detailGovernor, names: NOTCH_NAMES };
    // `?governor=0` (specs) or a pinned notch: the notch stays where it was put.
    if (!governorOn || pinned != null) return;
    const ladder = new RenderGovernor({ initialPixelRatio: this.host.getPixelRatio(), fixedPixelRatio: ladderOptions.fixedPixelRatio, shadows: !!ladderOptions.setShadows, maxPixelRatio: ladderOptions.maxPixelRatio });
    this._renderGovernor = ladder;
    let governorV2 = true;
    try { governorV2 = new URLSearchParams(W().location?.search ?? '').get('governorV2') !== '0'; } catch (_) { /* no window */ }
    const governor = new DetailGovernor({
      ladder,
      capFps: () => this.host.maxFps ?? null,
      budget: () => TIER_BUDGETS[this.qualityTier?.tier ?? 'high'],
      uploadQuietMs: governorV2 ? 250 : null,
      softMaxNotch: governorV2 && (this.qualityTier?.tier ?? 'high') === 'high' ? 1 : null,
      renderLoadMs: governorV2 ? () => this.frameCensus()?.predictedMs ?? null : undefined,
    });
    this._detailGovernor = governor;
    // The excuse rule (governorExcuse.ts, cp1 §4): arrivals, unnamed entry lag and phase excess are not judged;
    // `?governorExcuse=0` (or no flight recorder) judges every frame as before.
    let excuseOn = true;
    try { excuseOn = new URLSearchParams(W().location?.search ?? '').get('governorExcuse') !== '0'; } catch (_) { /* no window */ }
    const excuse = excuseOn ? new GovernorExcuse(() => hitchRecorder()) : null;
    this._governorExcuse = excuse;
    governDetail(this.host, governor, {
      excusedMs: excuse ? (interval, now) => excuse.measure(interval, now) : undefined,
      uploadBytes: excuse ? () => excuse.uploadBytes : undefined,
      // Render on change: an interval the host idled through is not a slow frame (`?governorIdle=0`: judged as before).
      idleFrames: flag('governorIdle', '__canalRecallGovernorIdle', true) ? () => (this.host as any).stats?.idleFrames ?? 0 : undefined,
      // As the render governor: riding, not a paced aerial flight.
      active: () => !!W().canalRecallGame && W().canalRecallGame.state === 4 && !this.aerialFlying() && W().document?.visibilityState !== 'hidden',
      applyNotch: n => this.setDetailNotch(n, 'governor'),
      applyLadder: step => applyGovernorStep(this.host, step, { setShadows: ladderOptions.setShadows }),
      census: () => this.frameCensus(),
      onStep: step => console.info('[canal-recall] detail budget step', step),
    });
  }

  /** The frame's census and its weighted count (frameBudget.ts), or null before a frame. */
  frameCensus(): (ReturnType<SharedFrame['frameCensus']> & { weighted: number; predictedMs: number; notch: number | null }) | null {
    const c = this._sharedFrame?.frameCensus?.();
    return c ? { ...c, weighted: weightedTriangles(c), predictedMs: predictedMs(c), notch: this.detailNotch } : null;
  }

  /** Put the frame at notch `n` (frameBudget.ts notchSettings): the levers follow at once, and again as layers arrive. */
  setDetailNotch(n: number, why: string): void {
    const settings = notchSettings(n, this.notchAlwaysFar);
    const was = this.detailNotch;
    this.detailNotch = Math.max(0, Math.min(NOTCH_NAMES.length - 1, Math.floor(n) || 0));
    this.notchTarget = settings;
    const rec = hitchRecorder();
    if (rec) rec.begin();
    this.applyNotchLevers();
    if (rec) { rec.end('notch-step', 0, `${was}->${this.detailNotch} ${why}`); rec.setNotch(this.detailNotch); }
    if (was !== this.detailNotch && why !== 'boot') {
      const perf = W().__canalPerf ?? {};
      W().__canalPerf = { ...perf, notchHistory: [...(perf.notchHistory ?? []).slice(-49), { at: Math.round(performance.now()), from: was, to: this.detailNotch, why }] };
    }
    this.host?.triggerRepaint();
  }

  /** Each lever's setter returns at once when it already holds the value: cheap enough for every frame. */
  private applyNotchLevers(): void {
    const t = this.notchTarget;
    if (!t) return;
    this._sharedFrame?.setShadowCasterM?.(resolveShadowCasterM(t.shadowCasterM, W().location?.search ?? '', coarse()));
    this._threeBuildings?.setDetailRing?.(t.detailRingM);
    this.extras?.trees?.setThin?.(t.treeThin);
    this.extras?.signature?.setFarLodM?.(t.farLandmarkM);
    this._bakedCoarse?.setStreetRelease?.(t.farCellM);
  }

  /**
   * The one tier re-probe (constructor; renderGovernor.ts retier). On a raise: the pixel-ratio ceiling (the governor's
   * too) and the shadow map follow the new tier at once. What was built at the boot tier stays as built and is named
   * in `qualityTier.settings.kept`: a `low` start has no sun shadows (the lit programs compiled without them), and
   * facade chunks and ground cells keep the touch level they were built at.
   */
  private recheckTier(THREE: any, container: HTMLElement, dpr: number, ceilingBase: number | null): void {
    const current = this.qualityTier;
    if (!current || !this.host?.renderer) return;
    const ratio = ceilingBase ?? this.host.getPixelRatio();
    hitchBegin();
    const probe = tierProbe(THREE, this.host.renderer, { deviceMemory: W().navigator?.deviceMemory, hardwareConcurrency: W().navigator?.hardwareConcurrency, dpr, coarse: coarse() },
      { budgetMs: 300, width: Math.max(container.clientWidth, W().innerWidth || 0) * ratio, height: Math.max(container.clientHeight, W().innerHeight || 0) * ratio });
    hitchEnd('tier-probe');
    const next = retier(current, probe);
    const perf = W().__canalPerf ?? {};
    W().__canalPerf = { ...perf, tierHistory: [...(perf.tierHistory ?? []), { at: Math.round(performance.now()), frameMs: probe.frameMs, from: current.tier, to: next?.tier ?? current.tier }] };
    console.info('[canal-recall] quality tier re-probe', current.tier, '->', next?.tier ?? current.tier, `probe ${probe.frameMs} ms @${probe.fill.width}x${probe.fill.height}`);
    if (!next) return;
    const was = TIER_SETTINGS[current.tier], settings = TIER_SETTINGS[next.tier];
    if (ceilingBase != null) {
      const to = Math.min(ceilingBase, settings.dprCap);
      const governor = this._renderGovernor;
      const target = governor ? governor.raiseCeiling(to)?.to ?? null : (to > this.host.getPixelRatio() ? to : null);
      // At the start of the next frame and drawn at once, as the governor's own steps (no cleared canvas on screen).
      if (target != null) W().requestAnimationFrame(() => { this.host.setPixelRatio(target); this.host.redraw(); });
    }
    const kept: string[] = [];
    const frame = this._sharedFrame;
    if (settings.shadows && !was.shadows) kept.push('no sun shadows (built without)');
    else if (frame && settings.shadows) {
      frame.setTierShadowMapSize(Math.min(coarse() ? 1024 : 2048, settings.shadowMapSize));
      frame.shadowStandIns = settings.standIns;
    }
    if (was.facadeDetail && !settings.facadeDetail) kept.push(`facade detail ${was.facadeDetail} (chunks built)`);
    if (was.ground && !settings.ground) kept.push(`ground ${was.ground.detail} (cells built)`);
    this.qualityTier = { tier: next.tier, reasons: next.reasons, settings: { ...settings, dprCap: Number.isFinite(settings.dprCap) ? settings.dprCap : null, kept }, probe };
    W().__canalPerf = { ...W().__canalPerf, tier: next.tier, tierReasons: next.reasons, tierSettings: this.qualityTier.settings, tierProbe: probe };
  }

  // ---- boot: participants ----
  private async boot(): Promise<void> {
    const vehicles = W().CanalRecallVehicles;
    if (vehicles) {
      const { PlayerBike3D, PlayerBoat3D, PlayerFerry3D, PlayerTransit3D } = vehicles;
      try {
        if (PlayerBike3D) this._playerBike = new PlayerBike3D(this.cameraMap, MERCATOR);
        if (PlayerFerry3D) this._playerFerry = new PlayerFerry3D(this.cameraMap, MERCATOR);
        if (PlayerBoat3D) this._playerBoat = new PlayerBoat3D(this.cameraMap, MERCATOR);
        if (PlayerTransit3D) this._playerTransit = new PlayerTransit3D(this.cameraMap, MERCATOR);
      } catch (error) { this.fail('vehicles', error); }
    }
    this.extras.start();
    if (this.fps && (this.bikeHudOn || this.boatHudOn) && flag('bikeHudPrewarm', '__canalRecallBikeHudPrewarm', true) && W().CanalRecallThree?.THREE) {
      try {
        (this._bikeHud ??= new BikeHudLayer(W().CanalRecallThree.THREE)).prewarm(this._sharedFrame);
        this.host.on('webglcontextrestored', () => { if (this.fps) this._bikeHud?.prewarm(this._sharedFrame); });
      } catch (error) { this.fail('bike hud prewarm', error); }
    }
    this.ready = true;
    this.applyPendingAim();
    // Each part marks the heartbeat's loading trail (loadSteps.ts) as it completes.
    await Promise.all([
      this.loadOverview().then(() => markLoadStep('own:overview')),
      this.loadBuildings().then(() => markLoadStep('own:buildings')).then(() => this.extras.loadBagCovers()),
      this.loadOwnGround().then(() => markLoadStep('own:ground')),
    ]);
    this.status.booted = true;
    markLoadStep('own:booted');
  }

  private fail(what: string, error: unknown): void {
    console.warn(`[engine] ${what} unavailable`, error);
    (this.status.failed ??= [] as string[]) && (this.status.failed as string[]).push(`${what}: ${String((error as Error)?.message ?? error)}`);
  }

  private absoluteExtractRoot(): string {
    try { return new URL(this.extractPath, W().location.href).href.replace(/\/$/, ''); } catch (_) { return this.extractPath; }
  }

  private async loadOverview(): Promise<void> {
    try {
      const { data, prebuilt } = await loadOverviewParts(this.absoluteExtractRoot());
      this.status.overviewBuilt = prebuilt ? 'pool' : 'main';
      this._overview = new OverviewLayer(data, { center: () => this.camera.center(), zoom: () => this.camera.zoom(), rider: () => this.lastSubject, ground: () => (this._ownGround?.ready && this._ownGround.coversRect ? this._ownGround : null), repaint: () => this.host.triggerRepaint(), viewport: () => this.host.viewport() }, prebuilt);
      // First in the main pass, under every 3D participant.
      this._sharedFrame.register('engine-overview', this._overview, { order: -100 });
      this.status.overview = { water: data.waterStore.length, parks: data.parks.length, streets: data.streets.length };
      this._labels.setOverview(data);
      this._overview.setTheme(this.theme);
      if (this._tileFeatures.length) this._overview.setFootprints(this._tileFeatures as never);
    } catch (error) { this.fail('overview', error); }
  }

  private facadesLib(): any {
    const lib = W().CanalRecallBuildings;
    return flag('facades', '__canalRecallFacades', true) && lib && lib.Facades ? lib.Facades : null;
  }

  private async loadBuildings(): Promise<void> {
    const runtime = W().CanalRecallBuildingTiles, api = W().CanalRecallThreeBuildings, Facades = this.facadesLib();
    if (!runtime?.BuildingTileStreamer || !api?.ThreeBuildings || !Facades) { this.fail('buildings', 'bundles missing'); return; }
    try {
      this._threeBuildings = new api.ThreeBuildings(this.cameraMap, MERCATOR, 'photo');
      this._threeBuildings.attachToSharedFrame(this._sharedFrame);
      // The facade tier follows the pixel ratio the governor or tier sets (lane R1-B #224); `?cellTierFollow=0` keeps
      // the ratio the materials were created with.
      if (flag('cellTierFollow', '__canalRecallCellTierFollow', true) && this._threeBuildings.setCellTierPixelRatio) {
        const buildings = this._threeBuildings;
        this.host.on('resize', () => { if (this._threeBuildings === buildings) buildings.setCellTierPixelRatio(this.host.getPixelRatio()); });
      }
      if (this.streetFronts && this._threeBuildings.setStreets) this._threeBuildings.setStreets(this.streetFronts);
      this.streetFronts = null;
      this._threeBuildings.setVisible(true);
      if (this.buildingsRoute) this._threeBuildings.setRoute?.(this.buildingsRoute);
      const city = this._completeCity = new runtime.BuildingTileStreamer(this.cameraMap, 'osm-building-appearance', this.extractPath);
      // No MapLibre source to feed: the streamer answers featuresAt / sampleFeatures itself.
      city.setPublishing?.(false);
      // Years, roof facts, then the rail infrastructure table (viaduct pands dropped, platform canopies cut): the one
      // composition the world compiler bakes into world-v1 cells too (gameTileEnricher.ts).
      city.setTileEnricher(gameTileEnricher(Facades, this.extractPath) as any);
      // `?stoops=1` (stoopWorldOverlay.ts): world-v1 cells were compiled with the stoop reads stripped; the overlay stamps
      // them back on the baked copies. Off (or `?houseSpecs=0`): no overlay, the world tiles as before.
      { const api = W().CanalRecallThreeBuildings; if (api?.stoopWorldOverlay && api.houseSpecsEnabled?.(W().location?.search ?? '')) city.setWorldOverlay?.(api.stoopWorldOverlay(this.extractPath)); }
      this.decorateCity();
      void this.loadDecorationExtracts();
      if (!(await city.probe())) { this.fail('buildings', 'tiles not published'); return; }
      const facades = (features: any[]) => { try { this._threeBuildings.setFeatures(features); } catch (error) { console.warn('[engine] facade sync failed', error); } };
      // `?loadSlice=publish` (publishStages.ts, lane publish-wave 2026-12-01): the listeners one frame each, the facade
      // cache warmed in slices first, so `features-set` and `tiles-publish deliver` no longer share a frame.
      const regroupWarm = loadSliceOn('regroup');
      let facadeWarm: { list: any[] | null; frames: number } = { list: null, frames: 0 };
      const stages = loadSliceOn('publish') ? new StagedPublish<any[]>([
        { name: 'warm', slice: true, run: (features, budgetMs) => { if (!this._threeBuildings.warmFeatures) return true; hitchBegin(); try { return this._threeBuildings.warmFeatures(features, budgetMs); } finally { hitchEnd('features-set', 0, 'warm'); } } },
        // `?loadSlice=regroup`: a list that arrived after the warm stage took the last one (the stages do not restart) is
        // warmed here first, so the regroup call never meets cold tiles (7-25 ms at David's pose, lane regroup-slice).
        regroupWarm ? { name: 'facades', slice: true, run: (features, budgetMs) => {
          const tb = this._threeBuildings;
          if (budgetMs !== Infinity && tb.warmFeatures) {
            if (facadeWarm.list !== features) facadeWarm = { list: features, frames: 0 };
            if (facadeWarm.frames < PUBLISH_MAX_SLICE_FRAMES_REGROUP - 4) {
              const t0 = performance.now();
              hitchBegin();
              let done = true;
              try { done = tb.warmFeatures(features, budgetMs); } finally { hitchEnd('features-set', 0, 'warm'); }
              // Work done this frame: the call goes on the next one.
              if (!done || performance.now() - t0 > 1) { facadeWarm.frames++; return false; }
            }
          }
          facades(features);
          return true;
        } } : { name: 'facades', run: facades },
        { name: 'roofs', run: features => { hitchBegin(); try { this.extras.setBuildingFeatures(features); } finally { hitchEnd('tiles-publish', 0, 'deliver roofs'); } } },
        { name: 'overview', run: features => { hitchBegin(); try { this._overview?.setFootprints(features); } finally { hitchEnd('tiles-publish', 0, 'deliver overview'); } } },
      ], { frame: cb => requestAnimationFrame(cb), hurried: () => this.cameraMap.idleWaiting }, PUBLISH_SLICE_MS, loadSliceOn('regroup') ? PUBLISH_MAX_SLICE_FRAMES_REGROUP : PUBLISH_MAX_SLICE_FRAMES) : null;
      this._publishStages = stages;
      const deliverFeatures = stages ? (features: any[]) => { this._tileFeatures = features; stages.push(features); } : (features: any[]) => {
        this._tileFeatures = features;
        hitchBegin();
        try { this._overview?.setFootprints(features); this.extras.setBuildingFeatures(features); } finally { hitchEnd('tiles-publish', 0, 'deliver'); }
        facades(features);
      };
      // `?arrivalPace=features` (engine/arrivalPace.ts, lane R4-E #248): from the air, one delivery per gap, the latest set.
      const paced = arrivalPaceOption()?.features ? new PacedDelivery<any[]>(deliverFeatures, () => { const c = this.cameraMap.camera; return isAerialView(c.zoom, c.pitch, c.lat); }) : null;
      this._featureDelivery = paced;
      city.attach(() => { this._completeCityHasBuildings = true; this.status.firstBuildingsAt = performance.now(); }, paced ? (features: any[]) => paced.push(features) : deliverFeatures);
      this.applyPendingAim();
      this.status.buildings = true;
    } catch (error) { this.fail('buildings', error); }
  }

  /** Monument gables, listed landmarks, landmark building ids: what the live tile path decorates with (vector-map.js). */
  private decoration: { gables: Map<string, unknown> | null; listed: Set<string> | undefined; landmarks: Set<string>; registerFacts?: Map<string, unknown> } = { gables: null, listed: undefined, landmarks: new Set() };

  /**
   * The building decorator, as vector-map.js `_applyFeatureDecorator` builds it: facade, monument gable, roof, landmark
   * exceptions, kit roof, measured front, shopfront. Re-set when an extract arrives, which re-decorates the resident
   * tiles. Compiled world-v1 cells carry these already; the live tile path (`?world=live`) needs them here, or the
   * world A/B compared cells against undecorated tiles (every feature's `shopQuiet` differed, #129 round 22).
   */
  private decorateCity(): void {
    const api = W().CanalRecallThreeBuildings, Facades = this.facadesLib(), city = this._completeCity;
    if (!api || !Facades || !city) return;
    const { gables, listed, landmarks } = this.decoration;
    const named = gables?.size && api.withMonumentGable ? (f: any) => api.withMonumentGable(f, gables) : (f: any) => f;
    // Register facts (facade/registerRecipe.ts) read before the facade so the era, wall family and forced extras follow the register.
    const facts = this.decoration.registerFacts;
    const registered = facts?.size && api.withRegisterFacts ? (f: any) => api.withRegisterFacts(f, facts) : (f: any) => f;
    // HouseSpecs (houseSpec/decorate.ts; the tile enricher stamps `p.houseSpec`): facts after the register, crown after
    // the monument gable, as galleryPipeline.gameFeatureDecorator composes them. No-ops on a feature without a spec.
    const spec = api.withHouseSpec ?? ((f: any) => f), crown = api.withHouseSpecCrown ?? ((f: any) => f);
    // Lane 1 row fronts (`?rowFront=1`, houseLine/rowFront.ts): after the crown, before the roof; a no-op without records.
    const rowFront = api.rowFrontOn?.() && api.withRowFront ? api.withRowFront : (f: any) => f;
    // Design units (`?designUnits=1`, designUnits/draw.ts): the segment draw first, its one roof after the row fronts.
    const du = api.designUnitsOn?.() && api.withDesignUnits ? api.withDesignUnits : (f: any) => f;
    const duRoof = api.designUnitsOn?.() && api.withDesignUnitRoof ? api.withDesignUnitRoof : (f: any) => f;
    const decorate = api.decorateRoof ? (f: any) => api.decorateRoof(duRoof(rowFront(crown(named(Facades.decorateFacade(spec(registered(du(f))))))))) : (f: any) => Facades.decorateFacade(spec(registered(du(f))));
    // Old houses out of true (`?crooked=1`, crooked/modelled.ts): houses with a hand-made model stay straight.
    const straight = api.crookedOn?.() && api.withModelled ? api.withModelled : (f: any) => f;
    const base = api.exceptLandmarks ? api.exceptLandmarks(decorate, landmarks, listed) : decorate;
    city.setFeatureDecorator(api.decorateKitRoof ? (f: any) => api.decorateShopfront(api.decorateFront(api.decorateKitRoof(base(straight(f))))) : (f: any) => base(straight(f)));
  }

  /** Shopfronts, monument gables and landmark building ids, fetched once each (as vector-map.js does); each re-decorates. */
  private async loadDecorationExtracts(): Promise<void> {
    const api = W().CanalRecallThreeBuildings;
    const json = async (file: string) => { try { const r = await fetch(`${this.extractPath}/${file}`); return r.ok ? await r.json() : null; } catch (_) { return null; } };
    await Promise.all([
      json('shopfronts.json').then(data => { if (data && api?.setShopfronts) { api.setShopfronts(data); this.decorateCity(); } }),
      // Shopfront templates (lane retail-ground, `?retailGround=1`): fetched only with the flag on.
      // Ground floors (lane ground-floor, `?groundFloor=1`): installed before the templates stamp them, fetched only with the flag on.
      ...(api?.retailGroundOn?.() && api.setShopTemplates ? [Promise.all([json('shop-templates.json'), api.groundFloorOn?.() && api.setGroundFloors ? json('ground-floors.json') : null]).then(([data, gf]) => { if (gf) api.setGroundFloors(gf); if (data) { api.setShopTemplates(data); this.decorateCity(); if (data.stale && api.shopStaleOn?.()) this.pushPois(); } })] : []),
      // Lane shop-interiors (`?modelFronts=1`, modelFronts.ts): the boards over bespoke models, installed before the templates stamp them.
      ...(api?.modelFrontsOn?.() && api.setModelFronts ? [json('model-fronts.json').then(data => { if (data) { api.setModelFronts(data); this.decorateCity(); } })] : []),
      ...(api?.crookedOn?.() && api.setModelled ? [fetch('./models/covers.json').then(r => r.ok ? r.json() : null).catch(() => null).then(data => { if (data) { api.setModelled(data); this.decorateCity(); } })] : []),
      // Live retail in custom buildings (`?retailBays=1`, retailBays/): the open bays, installed before the templates stamp them.
      ...(api?.retailBaysOn?.() && api.setRetailBays ? [json('retail-bays.json').then(data => { if (data) { api.setRetailBays(data); this.decorateCity(); } })] : []),
      // Shop anchors (lane shop-band-ground, `?shopRun=1`, shopRun.ts): fetched only with the flag on.
      ...(api?.shopRunOn?.() && api.setShopAnchors ? [json('shop-anchors.json').then(data => { if (data) { api.setShopAnchors(data); this.decorateCity(); } })] : []),
      json('monument-gables.json').then(data => {
        if (!data) return;
        this.decoration.gables = new Map(Object.entries(data.buildings || {}));
        this.decoration.listed = new Set(data.listedLandmarks || []);
        this.decorateCity();
      }),
      // The monuments register's facts (monument-facts.json, published by the integrator); `?registerFacts=0` skips them.
      json('monument-facts.json').then(data => {
        if (!data || !api?.registerFactsEnabled?.(W().location?.search)) return;
        this.decoration.registerFacts = new Map(Object.entries(data.buildings || {}));
        this.decorateCity();
      }),
      // Row-front records (`?rowFront=1`): installed, then the city re-decorates (the worker reads only properties).
      Promise.resolve(api?.loadRowFrontRecords?.(this.extractPath.replace(/data\/extracts\/.*$/, ''))).then(ok => { if (ok) this.decorateCity(); }),
      // Design-unit segments (`?designUnits=1`): fetched only with the flag on, then the city re-decorates.
      Promise.resolve(api?.loadDesignSegments?.(this.extractPath.replace(/data\/extracts\/.*$/, ''))).then(ok => { if (ok) this.decorateCity(); }),
      json('landmark-buildings.json').then(data => {
        if (!data) return;
        for (const list of Object.values<string[]>(data.buildings || {})) for (const id of list) this.decoration.landmarks.add(String(id));
        this.decorateCity();
      }),
      Promise.all([json('houseboats.json'), json('houseboat-looks.json')]).then(([data, looks]) => {
        if (data?.boats && this._threeBuildings?.setHouseboats) this._threeBuildings.setHouseboats(withLooks(data.boats, looks));
      }),
    ]);
  }

  private async loadOwnGround(): Promise<void> {
    try {
      this._threeBuildings?.expectGround?.(true); // loadBuildings has made it by now
      const three = W().CanalRecallThree;
      if (!W().CanalRecallOwnGround) {
        await new Promise((resolve, reject) => {
          const script = document.createElement('script');
          script.src = OWN_GROUND_BUNDLE;
          script.onload = resolve;
          script.onerror = () => reject(new Error(`${OWN_GROUND_BUNDLE} failed to load`));
          document.head.appendChild(script);
        });
      }
      const api = W().CanalRecallOwnGround;
      // Every device frees the ground's CPU arrays once uploaded (81 MB on the desktop ride start, heap gate #130);
      // a lost context rebuilds the resident cells from the worker. Phones also draw through the tiles only.
      const budget: Record<string, unknown> = { releaseArrays: W().__canalRecallKeepGroundArrays !== true, tilesOnly: coarse() };
      if (coarse()) budget.radiusM = 400;
      this._ownGround = new api.OwnGround(three.THREE, this._sharedFrame, {
        repaint: () => this.host.triggerRepaint(),
        setBasemapGroundHidden: () => { /* no basemap */ },
        // The start neighbourhood builds during the hold (ownGround/groundPrefetch.ts, R5-A #260).
        // Not while the camera still waits at the default centre: that built Rembrandtplein for a ride elsewhere, one worker's
        // first 10 to 20 s, beside the ride's own streets (load lab, 2026-12-23).
        startView: () => { const c = this.cameraMap.camera; return isDefaultCentre(c.lng, c.lat) ? null : { lngLat: [c.lng, c.lat], zoom: c.zoom, pitch: c.pitch }; },
        // Under the loading screen: cells install without the dissolve, several a frame (startHold.ts, `?startHoldFrames=0` off).
        covered: () => this.startHoldFramesOn && W().canalRecallGame?.state === LOADING_STATE,
      }, { workerUrl: groundWorkerUrl(new URL(OWN_GROUND_WORKER, W().location.href).href, W().location.search), ...budget });
      await this._ownGround.load(this.absoluteExtractRoot());
      if (this._threeBuildings?.setWaterLevel) this._threeBuildings.setWaterLevel(this._ownGround.waterLevelM());
      const s = this.ownGroundState;
      if (s.route !== undefined) this._ownGround.setRoute(s.route);
      if (s.highlight !== undefined) this._ownGround.setHighlight(s.highlight);
      if (s.destination !== undefined) this._ownGround.setDestination(s.destination);
      this.status.ownGround = true;
    } catch (error) { this.fail('ownGround', error); this._ownGround = null; this._threeBuildings?.expectGround?.(false); }
  }

  /** Create the far tier once the facades and a compiled world (with far prisms) are up; feed it the far radius. */
  private updateFarShells(subject: [number, number], radiusM: number): void {
    if (!this.farShellsOn) return;
    if (!this._farShells) {
      const tb = this._threeBuildings, world = this._completeCity?.worldClient;
      if (!tb?.farShellHost || !world?.farCells || !tb.farShellHost()) return;
      const available = world.farCells();
      if (!available.size) { this.farShellsOn = false; return; } // an index compiled without --shell
      this._farShells = new FarShells({
        THREE: tb.farShellHost().THREE,
        scene: () => tb.farShellHost()?.scene ?? null,
        material: () => tb.farShellHost()?.material ?? null,
        fadeMaterial: (v: number) => tb.farShellHost()?.fadeMaterial(v) ?? null,
        coarseDrawn: (tile: string, cell?: string) => !!tb.farShellHost()?.coarseDrawn(tile, cell),
        origin: farCellOrigin,
        fetchFar: (key: string, signal: AbortSignal) => world.far(key, signal),
        available: () => available,
        repaint: () => this.host.triggerRepaint(),
      }, { touch: coarse() });
      tb.onRebuilt = () => this._farShells?.contextLost();
    }
    this._farShells.setEnabled(this._threeBuildings?.visible !== false);
    this.updateBakedCoarse(subject);
    // Frame budget notch 4 (frameBudget.ts farCellM): at street level the far ring is 0, so the far prisms the baked cells
    // past 600 m hand over to are fetched out to the street draw limit while the notch holds.
    const streetFar = this.notchTarget?.farCellM != null ? FAR_LEVEL_PRISM_RADIUS_M : 0;
    this._farShells.update(subject[0], subject[1], Math.max(radiusM, streetFar));
    this._farShells.frame();
  }

  /**
   * The baked coarse tier (lane R4-A #243): created with the far tier once the facades and a compiled world with SHEL
   * are up, refused when the compile's layer table is not this build's (shellLayers.ts), off for a look other than the
   * baked one. Fed the camera subject; a slice per frame lifts buildings onto the own ground with the facade re-base's
   * budget (BASE_REFRESH_BUDGET_MS, R3-F #241), restarted from the nearest cell on each new ground revision; from the
   * air only the cells where the detail tier swaps in.
   */
  private updateBakedCoarse(subject: [number, number]): void {
    if (!this.bakedCoarseOn) { this.bakedCoarseOff ??= 'flag'; return; }
    const tb = this._threeBuildings, world = this._completeCity?.worldClient;
    if (!this._bakedCoarse) {
      const host = tb?.bakedCoarseHost?.();
      if (!host || !world?.shellCells) return;
      const available = world.shellCells(), shells = world.index?.shells;
      if (!available.size || !shells?.shel) { this.bakedCoarseOn = false; this.bakedCoarseOff = 'no-shel'; return; }
      if (shells.layers !== host.layerHash) { this.bakedCoarseOn = false; this.bakedCoarseOff = `layer-table ${shells.layers ?? 'none'} != ${host.layerHash}`; console.warn(`baked coarse: ${this.bakedCoarseOff}; runtime coarse shells`); return; }
      if (shells.look !== 'photo') { this.bakedCoarseOn = false; this.bakedCoarseOff = `look ${shells.look}`; return; }
      let base: string | undefined;
      try { const asked = new URLSearchParams(W().location?.search ?? '').get('worldShells'); if (asked) base = new URL(asked, W().location.href).href; } catch { /* no override */ }
      const records = shaderFacadesEnabled(coarse()) && world.recordCells ? world.recordCells() : new Set<string>();
      this.shaderFacades = records.size ? `records ${records.size} cells` : shaderFacadesEnabled(coarse()) ? 'no-records' : 'off';
      const baked: BakedCoarse = new BakedCoarse({
        THREE: host.THREE,
        scene: () => tb.bakedCoarseHost()?.scene ?? null,
        material: () => tb.bakedCoarseHost()?.material ?? null,
        fadeMaterial: (v: number, source?: any) => tb.bakedCoarseHost()?.fadeMaterial(v, source) ?? null,
        // F1 (#380): `?shaderFacades=1` draws the cells compiled with records (world:compile --facade-records) from them.
        ...(records.size ? { recordMaterial: (key: string, set: FacadeRecordSet, wallUnit: number) => tb.bakedCoarseHost()?.recordMaterial(key, set, wallUnit) ?? null, freeRecords: (key: string) => tb.bakedCoarseHost()?.freeRecords(key) } : {}),
        attach: entry => tb.bakedCoarseHost()?.attach(entry),
        detach: entry => tb.bakedCoarseHost()?.detach(entry),
        // Lane R4-K (#255): not where a near detail chunk draws inside the cell (its far part stays hidden there).
        farReady: (key: string) => !!this._farShells?.ready?.(key) && !tb.farShellHost?.()?.nearInCell?.(key),
        fetchShell: (key: string, signal: AbortSignal, exact?: boolean, compact?: boolean) => world.shell(key, signal, base, exact, compact, records.has(key)),
        available: () => available,
        coverageChanged: () => tb.bakedCoarseHost()?.regroup(),
        groundBase: (id: string) => tb.bakedCoarseHost()?.groundBase(id),
        groundFoot: () => tb.bakedCoarseHost()?.groundFoot?.() ?? null,
        baseToken: () => tb.bakedCoarseHost()?.baseToken(),
        // `?basesIdleSkip` (engine/liftRestart.ts): a ground restart re-asks only the buildings whose ground changed.
        // The facade layer answers null for every base until its ground hook is set (syncGroundConsumers): no stamp before it.
        baseStamp: () => {
          const g = this._ownGround?.baseStamp?.();
          return g && this.groundHooked.has(tb) ? { g, tb } : undefined;
        },
        baseChanged: (stamp: unknown, x0: number, y0: number, x1: number, y1: number) => {
          const s = stamp as { g: unknown; tb: unknown } | undefined;
          return !s || s.tb !== tb || !this.groundHooked.has(tb) || !this._ownGround?.baseChangedSince || this._ownGround.baseChangedSince(s.g, x0, y0, x1, y1);
        },
        repaint: () => this.host.triggerRepaint(),
      }, { touch: coarse(), paceInstalls: !!arrivalPaceOption()?.baked, compact: bakedBytesEnabled(), releaseM: bakedReleaseM() });
      this._bakedCoarse = baked;
      host.setGate({ plan: (cells: ReadonlySet<string>) => baked.plan(cells), covers: (cell: string) => baked.covers(cell), previewCovers: (cells: ReadonlySet<string>) => baked.previewCovers(cells), drawn: (cell: string) => baked.drawn(cell), holdsFar: (cell: string) => baked.holdsFar(cell), contextLost: () => baked.contextLost() });
      host.setFrame(() => baked.frame());
    }
    const baked = this._bakedCoarse;
    baked.setEnabled(true);
    const cam = this.cameraMap.camera;
    const street = !isAerialView(cam.zoom, cam.pitch, cam.lat);
    // View priority (viewPriority.ts): with the camera panned off the rider, the cells on screen are fetched first.
    const priority = activeViewPriority();
    if (priority !== this.bakedPriority) { this.bakedPriority = priority; baked.setRank(priority ? (key: string) => viewRank(cellBounds(...parseCellKey(key)), priority.view) : null); }
    baked.update(subject[0], subject[1], street);
    const eye = cam.eye();
    baked.setEye(eye.lng, eye.lat);
    // Street level: cells within BAKED_LIFT_RADIUS_M; from the air only the detail tier's neighbourhood (bakedCoarse.ts).
    const revision = this._ownGround?.surfaceRevision;
    const restart = revision !== undefined && revision !== this.bakedGroundRevision;
    this.bakedGroundRevision = revision;
    hitchBegin(); baked.refreshShellBases({ ms: this.baseSliceMs(), restart }); hitchEnd('bases-baked');
    baked.frame();
  }

  /** The re-base slice this frame (baseRefreshBudget.ts baseRefreshBudgetMs): BASE_REFRESH_BUDGET_MS at 60 Hz, less on a faster display. */
  private readonly baseBudgetHz = baseBudgetHzFlag();
  private baseSliceMs(): number { return baseRefreshBudgetMs(this._detailGovernor?.cadence.periodMs ?? null, this.baseBudgetHz); }

  private readonly fastRiderLevel = flag('fastRiderLevel', '__canalRecallFastRiderLevel', true);
  private readonly riderLevelCache = new Map<string, boolean>();
  private riderLevelSurfaceRev: unknown = undefined;
  private lastRiderOnBridge: boolean | undefined = undefined;
  /** Is a way on the rider's level at a world point (ownGround/riderLevel.ts)? True while the ground is not up. */
  wayOnRiderLevel(x: number, y: number, bridge: boolean, loader: LoaderFrame): boolean {
    const g = this.riderSurface();
    if (!g?.wayOnRiderLevel || !loader) return true;
    if (!this.fastRiderLevel) return g.wayOnRiderLevel(worldToLngLat(x, y, loader), bridge);
    if (g.surfaceRevision !== this.riderLevelSurfaceRev) {
      this.riderLevelSurfaceRev = g.surfaceRevision;
      this.riderLevelCache.clear();
    }
    const qx = Math.round(x / 5), qy = Math.round(y / 5);
    const key = `${qx},${qy},${bridge ? 1 : 0}`;
    const hit = this.riderLevelCache.get(key);
    if (hit !== undefined) return hit;
    const ans = !!g.wayOnRiderLevel(worldToLngLat(x, y, loader), bridge);
    this.riderLevelCache.set(key, ans);
    return ans;
  }
  setRiderOnBridge(on: boolean | undefined): void {
    if (on !== this.lastRiderOnBridge) {
      this.lastRiderOnBridge = on;
      this.riderLevelCache.clear();
    }
    if (this._ownGround) this._ownGround.riderOnBridge = on;
  }

  private riderSurface(): any { return this._ownGround && this._ownGround.ready ? this._ownGround : null; }
  /** Reveal prime (revealSurface.ts, #267): `?revealLight=0` or `window.__canalRecallRevealLight = false` turns it off. */
  private readonly revealSurface = new RevealSurface(revealLightEnabled(W().__canalRecallRevealLight ?? new URLSearchParams(W().location?.search ?? '').get('revealLight')));
  /** The height the vehicle calls will ease towards (setPlayerBike / setPlayerBoat / setPlayerTransit), at the rider. */
  private revealSurfaceTarget(surface: any, at: [number, number]): number {
    const mode = W().canalRecallGame?.travelMode;
    let h: number | undefined;
    try {
      if (mode === 'boat') h = surface.waterLevelAt ? surface.waterLevelAt(at) : surface.waterLevelM?.();
      else if (mode !== 'transit' && surface.riderPose) h = surface.riderPose(at, this.riderAngle ?? 0, this._playerBike?.surfaceContactOffsets?.())?.heightM;
      if (!Number.isFinite(h)) h = surface.heightAt(at);
    } catch (_) { h = undefined; }
    return Number.isFinite(h) ? h as number : this.riderSurfaceM;
  }
  private easeRiderSurface(target: number): number {
    const v = Number.isFinite(target) ? target : 0, d = v - this.riderSurfaceM;
    this.riderSurfaceM = Math.abs(d) < 0.01 ? v : this.riderSurfaceM + d * 0.35;
    return this.riderSurfaceM;
  }

  private syncGroundConsumers(lap?: (name: string) => void, aerial = false, centre: readonly [number, number] = [0, 0]): void {
    const ground = this._ownGround;
    if (!ground || !ground.ready) return;
    const tb = this._threeBuildings;
    if (tb && !this.groundHooked.has(tb) && tb.setGroundBase) {
      this.groundHooked.add(tb);
      // Lane F4: the wall feet drape to the relief (before the bases, so the first lift drapes).
      tb.setGroundFoot?.(ground.footHeight ?? null);
      tb.setGroundBase((feature: any) => {
        // A live retail bay's front (`<id>:bay`) stands on its hand-built model's anchor base, as the model does
        // (retailBays/table.ts retailBayGroundFeature).
        const anchor = feature?.properties?.retailBayAnchor;
        const g = feature?.geometry;
        const ring = g?.type === 'Polygon' ? g.coordinates[0] : g?.type === 'MultiPolygon' ? g.coordinates[0]?.[0] : null;
        if (Array.isArray(anchor)) return ground.modelBase(feature.properties.retailBayModel, anchor as [number, number], LANDMARK_BASE_HALF_M, feature.properties.retailBayAt ?? (ring?.length ? [ring.reduce((a: number, p: number[]) => a + p[0], 0) / ring.length, ring.reduce((a: number, p: number[]) => a + p[1], 0) / ring.length] : undefined));
        // A building stands on the pavement at its own front (ownGround/shopBase.ts).
        return ring && ring.length >= 3 ? ground.footprintBase(ring, frontPointsOf(feature?.properties)) : null;
      });
    }
    this.extras.hookGround(ground, this.stagedGroundHook);
    if (this.extrasRebaseDue) {
      lap?.('ground update: consumers');
      this.extrasRebaseDue = false;
      hitchBegin(); this.extras.refreshGroundBases(); hitchEnd('bases-extras');
      lap?.('ground update: extras bases');
      return;
    }
    if (this.groundBasesAerialOn && this.syncGroundBasesAerial(ground, tb, aerial, centre, lap)) return;
    if (!aerial && this.groundBasesStreetOn) {
      const now = performance.now();
      const bumped = ground.surfaceRevision !== this.groundRevision && (!this.groundRefreshAt || now - this.groundRefreshAt >= 400);
      if (!bumped && !this.streetBasesSlicing) { this.liftArrivedRelief(ground, tb, centre); return; }
      if (bumped) { this.groundRefreshAt = now; this.groundRevision = ground.surfaceRevision; }
      lap?.('ground update: consumers');
      const budget: { ms: number; centre: readonly [number, number]; restart: boolean; done?: boolean } = { ms: this.baseSliceMs(), centre, restart: bumped };
      hitchBegin(); tb?.refreshGroundBases?.(budget); hitchEnd('bases-buildings', 0, 'street');
      lap?.('ground update: building bases (sliced)');
      if (budget.done === false) { this.streetBasesSlicing = true; return; }
      this.streetBasesSlicing = false;
      if (this.stagedGroundHook) { this.extrasRebaseDue = true; return; }
      hitchBegin(); this.extras.refreshGroundBases(); hitchEnd('bases-extras');
      lap?.('ground update: extras bases');
      return;
    }
    if (ground.surfaceRevision === this.groundRevision) { this.liftArrivedRelief(ground, tb, centre); return; }
    const now = performance.now();
    if (this.groundRefreshAt && now - this.groundRefreshAt < 400) return;
    this.groundRefreshAt = now;
    this.groundRevision = ground.surfaceRevision;
    lap?.('ground update: consumers');
    hitchBegin(); tb?.refreshGroundBases?.(); hitchEnd('bases-buildings', 0, 'street');
    lap?.('ground update: building bases');
    if (this.stagedGroundHook) { this.extrasRebaseDue = true; return; }
    hitchBegin(); this.extras.refreshGroundBases(); hitchEnd('bases-extras');
    lap?.('ground update: extras bases');
  }

  /**
   * Buildings installed before their relief was here (ThreeBuildings.expectGround) are lifted as its tiles arrive, in
   * slices, nearest first: `surfaceRevision` moves only once a whole cell is prepared, which a phone reaches late.
   */
  private liftArrivedRelief(ground: any, tb: any, centre: readonly [number, number]): void {
    const tiles = ground.reliefTiles, now = performance.now();
    const restart = tiles !== undefined && tiles !== this.reliefSeen && now - this.reliefLiftAt >= 400;
    if (restart) {
      this.reliefSeen = tiles; this.reliefLiftAt = now;
      hitchBegin(); this.extras.signature?.standArrived?.(); hitchEnd('bases-extras', 0, 'relief');
    }
    if (!tb || !(restart || this.reliefSlicing)) return;
    const budget: { ms: number; centre: readonly [number, number]; restart: boolean; done?: boolean } = { ms: this.baseSliceMs(), centre, restart };
    hitchBegin(); tb.refreshGroundBases?.(budget); hitchEnd('bases-buildings', 0, 'relief');
    this.reliefSlicing = budget.done === false;
  }
  private reliefSeen = 0;
  private reliefLiftAt = 0;
  private reliefSlicing = false;

  /**
   * `?groundBasesAerial` (default on): hold the re-base while aerial, then catch up in slices. True when this frame's
   * ground-base work is handled here (held, or a slice ran); false hands over to the street-level re-base.
   */
  private syncGroundBasesAerial(ground: any, tb: any, aerial: boolean, centre: readonly [number, number], lap?: (name: string) => void): boolean {
    if (aerial) {
      if (ground.surfaceRevision !== this.groundRevision) {
        if (!this.groundBasesHeld) this.groundBaseStats.held++;
        this.groundBasesHeld = true;
        this.groundBaseStats.heldFrames++;
      }
      return this.groundBasesHeld || this.groundBasesSlicing;
    }
    if (!this.groundBasesHeld && !this.groundBasesSlicing) return false;
    const now = performance.now();
    // A new revision restarts the pass from the nearest chunk, at most every 400 ms (the street-level throttle).
    const bumped = ground.surfaceRevision !== this.groundRevision && (!this.groundRefreshAt || now - this.groundRefreshAt >= 400);
    const restart = this.groundBasesHeld || bumped;
    if (restart) { this.groundRevision = ground.surfaceRevision; this.groundRefreshAt = now; }
    if (this.groundBasesHeld) this.groundBaseStats.catchUps++;
    this.groundBasesHeld = false;
    lap?.('ground update: consumers');
    const budget: { ms: number; centre: readonly [number, number]; restart: boolean; done?: boolean } = { ms: this.baseSliceMs(), centre, restart };
    hitchBegin(); tb?.refreshGroundBases?.(budget); hitchEnd('bases-buildings', 0, 'sliced');
    this.groundBaseStats.slices++;
    lap?.('ground update: building bases (sliced)');
    // An older buildings bundle ignores the budget and re-bases everything at once: that is done too.
    if (budget.done === false) { this.groundBasesSlicing = true; return true; }
    this.groundBasesSlicing = false;
    // The extras (trees, furniture, landmarks) re-base on the next frame, as the staged hook does.
    if (this.stagedGroundHook) this.extrasRebaseDue = true;
    else { hitchBegin(); this.extras.refreshGroundBases(); hitchEnd('bases-extras'); lap?.('ground update: extras bases'); }
    return true;
  }

  // ---- the frame ----
  private renderFrame(): void {
    const phases = framePhases(), t0 = phases ? performance.now() : 0;
    const clip = this.cameraMap.camera.clipFromMercator();
    if (phases) phases.add('camera matrix', performance.now() - t0);
    this._sharedFrame.drive(clip);
    const t1 = phases ? performance.now() : 0;
    this.drawLabels();
    if (phases) phases.add('labels', performance.now() - t1);
    // The rider's own bars in first person (engine/bikeHud.ts; `?bikeHud=0`): after the world, over a cleared depth.
    if (this.bikeHudFrame) {
      const t2 = phases ? performance.now() : 0;
      (this._bikeHud ??= new BikeHudLayer(W().CanalRecallThree.THREE)).draw(this.host.renderer, this.bikeHudFrame, this._sharedFrame.rig);
      if (phases) phases.add('bike hud', performance.now() - t2);
    }
    // `?gpuBurn=<n>` (engine/gpuBurn.ts): a forced slow GPU for the detail governor's spec; off draws nothing.
    this._gpuBurn?.draw(this.host.renderer);
    this._glCounters?.endFrame();
  }
  private readonly _gpuBurn: GpuBurn | null = (o => (o ? new GpuBurn(o) : null))(gpuBurnFromQuery(W().location?.search ?? ''));

  /**
   * The spoiler index of `names`, rebuilt only when the names change. The policy key also turns over when a street is
   * learned (names/known sizes); rebuilding the same index then cost 60-75 ms at 4x and emptied poiNameSpoils' memo,
   * so the label rebuild re-tested every POI (#129 hand-back 16). The index is a pure function of the names: exact.
   */
  private spoilerIndexCache: { names: string[]; index: SpoilerIndex } | null = null;
  private spoilerIndexFor(names: readonly string[]): SpoilerIndex {
    const c = this.spoilerIndexCache;
    if (c && c.names.length === names.length && c.names.every((n, i) => n === names[i])) return c.index;
    const index = buildSpoilerIndex(names);
    this.spoilerIndexCache = { names: names.slice(), index };
    return index;
  }

  /** The game's spoiler screen (labelPolicy.ts gameLabelContext) from the live game, cached by what it reads. */
  private policyCache: { key: string; ctx: LabelContext } | null = null;
  private labelPolicy(): LabelContext & { revision?: string } {
    const g = W().canalRecallGame || {};
    const names: ReadonlySet<string> = g._mapLabelNames instanceof Set ? g._mapLabelNames : new Set();
    const known: ReadonlyMap<string, any> = g._knownPlaces instanceof Map ? g._knownPlaces : new Map();
    const spoilers = this.spoilersSuspended ? [] : this.spoilerNames;
    const key = `${names.size}|${known.size}|${spoilers.length}|${g.quizPromptName || ''}|${g.quizCandidateName || ''}|${(g.quizWithheldNames || []).join(',')}|${(g.landmarkApproachWithheld || []).join(',')}|${this.quizQuiet}|${this._labelsVisible}`;
    if (this.policyCache?.key !== key) {
      const loader = this.loader;
      const ctx = gameLabelContext({
        mapLabelNames: names, knownPlaces: known, knownRadius: 600 * 3,
        quizPromptName: g.quizPromptName, quizCandidateName: g.quizCandidateName, quizWithheldNames: g.quizWithheldNames, landmarkApproachWithheld: g.landmarkApproachWithheld,
        spoilerNames: spoilers, spoilerIndex: this.spoilerIndexFor(spoilers), quizQuiet: this.quizQuiet,
        toWorld: (x, y) => { const [lng, lat] = fromLocal(x, y); return loader && loader._lastCenterLat != null ? lngLatToWorld(lng, lat, loader) : { x: NaN, y: NaN }; },
      });
      // Street and water names on the map only with the labels toggle on (T), as the basemap's were.
      const labelsOn = this._labelsVisible;
      const isLabelled = ctx.isLabelled;
      this.policyCache = { key, ctx: { ...ctx, isLabelled: (t, x, y) => labelsOn && isLabelled(t, x, y), revision: key } as LabelContext };
    }
    return this.policyCache.ctx;
  }

  /** The places a Free Ride marker pill names now (placed markers only: one whose pill lost the layout keeps its label). */
  private freeRideMarked(): MarkedPlace[] {
    const game = W().canalRecallGame, loader = game?.osmLoader;
    if (!game?.freeRide || !game._freeRideMarkers?.length || !loader) return [];
    const placed = new Set<string>(game._freeRideMarkers.map((m: { key: string }) => String(m.key)));
    const out: MarkedPlace[] = [];
    for (const place of game._freeRideNearby || []) {
      if (!placed.has(String(place.key))) continue;
      const [lng, lat] = worldToLngLat(place.x, place.y, loader);
      out.push({ id: String(place.key), name: place.name, ...(Number.isFinite(lng) && Number.isFinite(lat) ? { lng, lat } : {}) });
    }
    return out;
  }

  private drawLabels(): void {
    const labelsT0 = performance.now();
    const cam = this.cameraMap.camera;
    const zoom = cam.zoom;
    if (zoom >= 16 && !this.poisLoading) { this.poisLoading = true; void this.loadPois(); }
    const [lx, ly] = toLocal(cam.lng, cam.lat);
    const frame = cameraFrame({ center: [lx, ly], zoom, bearing: cam.bearing, pitch: cam.pitch, fovDeg: cam.fovDeg, elevation: cam.elevation }, this.host.viewport(), cam.lat);
    const b = cam.bounds();
    const [x0, y0] = toLocal(b.west, b.south), [x1, y1] = toLocal(b.east, b.north);
    // POI labels behind nearer buildings are not drawn (engine/labelOcclusion.ts), tested against the resident
    // footprints at each full placement only (the grid is (re)built lazily there, not per frame). Every resident, not
    // sampleFeatures' first 20,000: the city holds ~36,000 and the cap dropped the blocks around the camera.
    // `?labelOcclusion=0` turns it off.
    const city = this._completeCity;
    const aerial = this.labelAerial = this.labelAerialCapOn && isAerialView(zoom, cam.pitch, cam.lat);
    this._labels.aerialCap = aerial ? AERIAL_LABEL_CAP : null;
    // Slice full placements across frames at both aerial (labelBudgetMs) and street level (<= 2.5 ms).
    this._labels.placeBudgetMs = aerial ? this.labelBudgetMs : (this.labelBudgetMs !== null ? Math.min(this.labelBudgetMs, 2.5) : null);
    this._labels.clipTries = this.labelClipTriesOn;
    this._labels.occlusionInline = this.labelOcclusionInlineOn;
    // At eye level: near street names and a few near POIs only (engine/fpsCamera.ts FPS_LABEL_CAPS, `?fpsLabels=0`).
    this._labels.fpsCaps = this.fpsDrawn ? this.fpsLabelCaps : null;
    // From the air only signature-landmark POIs keep their names (`?labelAerialPois=all`: every POI, as before).
    this._labels.aerialPoisOnly = this._labels.hoodsOnce = aerial && this.labelAerialPois !== 'all';
    // ... and only the AERIAL_POI_MAX of them nearest and most prominent (`?labelAerialPois=N`).
    this._labels.aerialPoiMax = aerial && this.labelAerialPois !== 'all' ? this.labelAerialPois : null;
    this._labels.sticky = aerial && this.labelStickyOn;
    this._labels.movingCadenceMs = aerial && this.labelBudgetMs !== null ? AERIAL_LABEL_CADENCE_MS : null;
    if (this.labelOcclusionOn && !aerial && city?.residentFeatures) {
      const eye = this.labelEye();
      this.labelOcclusion.onListChanged = this.labelIndexReplace ? this.labelListChanged : undefined;
      const occRadiusM = this.fastLabelIndex ? this.labelOcclusionRadiusM() : (this.fpsDrawn ? 250 : 600);
      let indexed = false;
      this._labels.setOcclusion(c => {
        if (!indexed) { indexed = true; this.indexLabelOcclusion(city.residentFeatures(), [eye.lng, eye.lat], occRadiusM); }
        const [lng, lat] = fromLocal(c.at![0], c.at![1]);
        return this.labelOcclusion.occluded(c.id, [lng, lat], eye);
      }, id => { const f = this.labelOcclusion.front.get(id); return f ? toLocal(f[0], f[1]) : null; }, (id, anchors) => {
        if (!indexed) { indexed = true; this.indexLabelOcclusion(city.residentFeatures(), [eye.lng, eye.lat], occRadiusM); }
        // Any blocked point hides the name (the default engine's street-name rule, labels/streetLabelOcclusion.ts).
        let blocked = false;
        anchors.forEach((a, k) => { if (this.labelOcclusion.occluded(`${id}#${k}`, fromLocal(a[0], a[1]), eye)) blocked = true; });
        return blocked;
      });
    } else this._labels.setOcclusion(null);
    this._labels.setMarked(this.freeRideMarked());
    this._labels.setTaken(hudBoxes(W().canalRecallGame, this.host.viewport()));
    const lp = framePhases();
    if (lp) lp.add('labels: setup (outside draw)', performance.now() - labelsT0);
    const rec = hitchRecorder();
    if (rec) { rec.open(PH.labels); rec.begin(); }
    this._labels.draw(frame, [x0, y0, x1, y1], zoom, this.host.getPixelRatio(), p => { const [lng, lat] = fromLocal(p[0], p[1]); return cam.project([lng, lat]); }, [lx, ly, zoom, cam.bearing, cam.pitch]);
    if (rec) { rec.end('label-place'); rec.close(PH.labels); }
  }

  private indexLabelOcclusion(features: Parameters<LabelOcclusion['index']>[0], centre: [number, number], radiusM?: number): void {
    const phases = framePhases(), t0 = phases ? performance.now() : 0;
    this.labelOcclusion.onListChanged = this.labelIndexReplace ? this.labelListChanged : undefined;
    this.labelOcclusion.index(features, centre, radiusM, this.fastLabelIndex ? 1.5 : undefined);
    if (this.fastLabelIndex && this.labelOcclusion.hasPending) this.prewarmLabelOcclusion();
    if (phases) phases.add('labels: occlusion index (inside occlusion)', performance.now() - t0);
  }

  private async loadPois(): Promise<void> {
    try {
      const r = await fetch(`${this.absoluteExtractRoot()}/orientation-pois.json`);
      if (!r.ok) throw new Error(`orientation-pois: ${r.status}`);
      const b = new Uint8Array(await r.arrayBuffer());
      const text = b[0] === 0x1f && b[1] === 0x8b ? await new Response(new Blob([b as BlobPart]).stream().pipeThrough(new DecompressionStream('gzip'))).text() : new TextDecoder().decode(b);
      // The spoiler screen runs per frame (labelPolicy); ownPoiFeatures only thins here.
      const fc = ownPoiFeatures(JSON.parse(text) as OrientationPoiFile, () => false);
      // Storefront signs name the shops, cafés and bike shops (labelPlan.ts signedByStorefront, note f1a5483f); `?shopLabels=1` keeps them.
      const shopChips = shopLabelsOn();
      this.orientationPois = fc.features.filter(f => shopChips || !signedByStorefront('own', f.properties.category, f.properties.rank)).map(f => ({ id: `own:${f.properties.name}:${(f.geometry.coordinates as number[])[0].toFixed(5)}`, text: f.properties.name, kind: 'poi' as const, priority: f.properties.rank, lngLat: f.geometry.coordinates as [number, number] }));
      this.pushPois();
    } catch (error) { this.fail('pois', error); }
  }
  private pushPois(): void {
    const pois = [...this.orientationPois, ...this.placePois, ...(shopLabelsOn() ? this.brandedPois : [])];
    // `?shopStale=1` (shopfronts.ts withoutStaleLabels): no name label for a business whose front a successor took.
    const api = W().CanalRecallThreeBuildings;
    this._labels.setPois(api?.withoutStaleLabels ? api.withoutStaleLabels(pois) : pois);
  }

  private graphicsProbe(): Record<string, unknown> {
    const r = this.host.renderer;
    return {
      engine: 'own', tier: this.qualityTier?.tier ?? null, zoom: Math.round(this.camera.zoom() * 10) / 10, pitch: Math.round(this.camera.pitch()),
      programs: r?.info?.programs?.length ?? null, geometries: r?.info?.memory?.geometries ?? null, textures: r?.info?.memory?.textures ?? null,
      lastFrameCalls: this._sharedFrame.stats.main.calls, lastFrameTriangles: this._sharedFrame.stats.main.triangles,
    };
  }

  // ---- WorldView: frame / camera ----
  frameCanvas(): HTMLCanvasElement { return this.host.canvas; }
  /** What the page holds now (engine/perfHud.ts PerfSnapshot): a few Map sizes and counters, cheap enough for 1 Hz. */
  perfSnapshot(p99Ms: number | null = null): PerfSnapshot {
    const size = (v: any): number | null => (v && typeof v.size === 'number' ? v.size : Array.isArray(v) ? v.length : null);
    const memory = W().performance?.memory, info = this.host.renderer?.info?.memory;
    const gpu = this._glCounters ? this._glCounters.resident.report().totalMB : this._gpuResident ? this._gpuResident.report().totalMB : null;
    return {
      tier: this.qualityTier?.tier ?? null, dpr: this.host.getPixelRatio(),
      heapMB: memory?.usedJSHeapSize ? Math.round(memory.usedJSHeapSize / 1048576) : null,
      gpuMB: gpu, geometries: info?.geometries ?? null, textures: info?.textures ?? null,
      cells: size(this._completeCity?.cache?.tiles), chunks: size(this._threeBuildings?.chunks), models: size(this.extras?.signature?._entries),
      p99Ms: p99Ms != null ? Math.round(p99Ms) : null,
    };
  }

  captureFrame(): Promise<HTMLCanvasElement | null> {
    return new Promise(resolve => { this.host.once('render', () => resolve(this.host.canvas)); this.host.triggerRepaint(); });
  }
  jumpToLngLat(options: JumpOptions): void { this.cameraMap.jumpTo(options); }

  /**
   * Held-camera harnesses (2026-11-07, user: "screenshot logic needs to wait for pop-in"): frame specs replace `sync`
   * to hold the camera, which also froze the far and baked coarse tiers (their fetch, dissolve and ground lift run
   * from `sync` via updateFarShells). The baked tier marks a cell covered (runtime coarse hidden) as soon as it is
   * planned, so a held frame showed empty blocks where cells sat mid-dissolve. This runs that tier work for the held
   * camera's centre; `worldSettled()` says when every tier has landed. Not called by the game.
   */
  settleTick(): void {
    const cam = this.cameraMap.camera, subject: [number, number] = [cam.lng, cam.lat];
    this._ownGround?.setHeading?.(cam.bearing);
    this._ownGround?.update(subject, cam.zoom, cam.pitch);
    this.updateFarShells(subject, this._ownGround?.farRadiusM ?? 0);
    this.host.triggerRepaint();
  }

  /** Covered frames at the hold's tick while it waits, and covered ground installs without a dissolve (startHold.ts); `?startHoldFrames=0` is off. */
  private readonly startHoldFramesOn: boolean = startHoldFramesEnabled(W().__canalRecallStartHoldFrames ?? new URLSearchParams(W().location?.search ?? '').get('startHoldFrames'));
  /** Lane S1 (#313): the start hold's census check; `?startHold=0` (or `__canalRecallStartHold = false`) restores today's hold. */
  private readonly startHoldOn: boolean = startHoldEnabled(W().__canalRecallStartHold ?? new URLSearchParams(W().location?.search ?? '').get('startHold'));
  /** The last census the start hold judged (probes read it), and whether it was still holding. */
  lastStartCensus: (StartTierCensus & { at: number }) | null = null;
  private _startShellsBusy = false;

  /**
   * Which tier owns the ground under each point of a 24 × 16 grid over the view, within 1 km of the view centre
   * (startHold.ts): the facade layer's detail chunk, a drawn baked coarse cell, a runtime coarse shell, far prisms
   * standing in for a baked cell not drawn yet (`farPending`), or nothing.
   */
  startTierCensus(): StartTierCensus | null {
    const cam = this.camera, canvas = this.host.canvas;
    if (!cam || !canvas) return null;
    const c = cam.center(), kx = 111_320 * Math.cos(c.lat * Math.PI / 180), ky = 110_574;
    const tb = this._threeBuildings, bc = this._bakedCoarse;
    const samples: StartTierSample[] = [];
    for (const p of censusGrid(canvas.clientWidth || canvas.width, canvas.clientHeight || canvas.height)) {
      const ll = cam.unproject(p);
      if (!ll) continue;
      const distanceM = Math.hypot((ll.lng - c.lng) * kx, (ll.lat - c.lat) * ky);
      if (!(distanceM <= 1000)) continue;
      const t: { owner: StartTierSample['owner']; wanted: boolean } = tb?.tierAt?.(ll.lng, ll.lat) ?? { owner: 'none', wanted: false };
      if (t.owner !== 'facade' && bc) {
        const cell = cellKeyOf(...cellOf(ll.lng, ll.lat));
        if (bc.drawn(cell)) t.owner = 'baked';
        else if (t.owner === 'none' && bc.covers(cell)) t.owner = 'farPending';
      }
      samples.push({ distanceM, owner: t.owner, wanted: t.wanted });
    }
    return startTierCensus(samples, undefined, isTouchPointer(W()));
  }

  /**
   * Busy while the loading screen is up and the census finds a stand-in within 600 m. The tiers advance because the
   * game's loading frame runs settleTick() while a start hold waits (presentationRuntime._tickHeldWorld): they only
   * advanced from sync, which the game does not run under the loading screen, so a baked cell planned at the aim
   * stayed undrawn (far prisms, grey lids) until the reveal.
   */
  private startShellsBusy(): boolean {
    if (W().canalRecallGame?.state !== LOADING_STATE) { this._startShellsBusy = false; return false; }
    const census = this.startTierCensus();
    this.lastStartCensus = census && { ...census, at: Math.round(performance.now()) };
    this._startShellsBusy = !!census && census.standIns > 0;
    return this._startShellsBusy;
  }

  /** Cold-start hold (startSettle.ts): on unless `?startSettle=0`. Off, nothing below runs and the hold is today's. */
  private readonly startSettleOn: boolean = startSettleEnabled(W().__canalRecallStartSettle ?? new URLSearchParams(W().location?.search ?? '').get('startSettle'));
  private readonly _startSettle = new StartSettleHold(() => this.startSettleCapMs(), startSettleGates(W().__canalRecallStartSettleGround ?? new URLSearchParams(W().location?.search ?? '').get('startSettleGround')));
  /** The game camera the ride will open on, handed over before the hold (holdRidePose); null once the hold ends. */
  private _startPose: { camera: GameCamera & { projector?: unknown }; loader: LoaderFrame; canvas: HTMLCanvasElement } | null = null;

  /** The cold-start hold's cap for this device (startSettle.ts); today's 4 s with `?startSettle=0`. game-route.js passes it to `_waitForMapSettle`. */
  startSettleCapMs(): number {
    return this.startSettleOn ? startSettleCapMs(isTouchPointer(W())) : START_SETTLE_LEGACY_CAP_MS;
  }

  /** The last start-hold decision (for the measurement script), or null before the hold has asked. */
  startSettleStatus(): StartSettleStep | null { return this._startSettle.last; }

  /** Measurement (scripts/start-settle-cold.mjs, R5-B2 #261): the own camera's pose and the start tiers judged at it. */
  startSettleProbe(): { lng: number; lat: number; zoom: number; pitch: number; bearing: number; groundReady: boolean; groundCentre: boolean; detailCentre: [number, number] | null; detailTiles: number | null; groundWhy: Record<string, unknown> | null } {
    const cam = this.cameraMap.camera, g: any = this._ownGround, tb: any = this._threeBuildings;
    return {
      lng: cam.lng, lat: cam.lat, zoom: cam.zoom, pitch: cam.pitch, bearing: cam.bearing,
      groundReady: !!g?.ready, groundCentre: this.groundCentreLanded(),
      detailCentre: tb?.rider ?? null, detailTiles: tb?.detailTiles?.size ?? null,
      groundWhy: g ? this.groundCentreWhy() : null,
    };
  }

  /** Measurement: why the ground's camera cell does or does not read landed (gameGround.coversRect's conditions). */
  private groundCentreWhy(): Record<string, unknown> {
    const cam = this.cameraMap.camera, g: any = this._ownGround;
    const [x, y] = toLocal(cam.lng, cam.lat), r = SETTLE_GROUND_RADIUS_M, keys = new Set<string>();
    for (let i = 0; i <= 3; i++) for (let j = 0; j <= 3; j++) keys.add(String(g.store?.cellAt?.(x - r + 2 * r * i / 3, y - r + 2 * r * j / 3)));
    const k = [...keys];
    return {
      visible: g.visibleAtZoom?.(g.zoom), zoom: g.zoom, presence: g.presenceUniform?.value, resident: g.resident?.size, loadingCells: g.loadingCells,
      workerReady: g.workerReady, workerReadyAt: g.startup?.workerReadyAt != null ? Math.round(g.startup.workerReadyAt) : null, built: g.stats?.cellsBuilt, discards: g.discards ? { ...g.discards } : null, gen: g.gen, workers: g.workers?.length, radiusM: g.radiusM,
      cells: k, missing: k.filter(c => !g.resident?.has(c)), fading: k.filter(c => g.fading?.has(c)), pending: k.filter(c => g.pending?.has(c)),
    };
  }

  /**
   * The own ground has drawn the cell under the camera centre (true when there is no own ground). The start hold asks
   * for that one ~1 km cell, not settle.ts's 300 m box: the box spans up to four cells, and on a cold desktop start the
   * worker had built one cell by 6-8 s (R5-B2 #261), so the box held every start to the cap.
   */
  private groundCentreLanded(): boolean {
    const cam = this.cameraMap.camera, g: any = this._ownGround;
    if (!g) return true;
    const [x, y] = toLocal(cam.lng, cam.lat), r = START_SETTLE_GROUND_RADIUS_M;
    return !!g.ready && (!g.coversRect || !!g.coversRect(x - r, y - r, x + r, y + r));
  }


  /**
   * The game hands over its camera before the cold-start hold (game-route.js, R5-B2 #261): the held frames then run
   * this view's own sync with it, so the tiers load and are judged at the pose the first racing frame draws (chase
   * centre ahead of the rider, the ride's zoom, pitch and bearing, the detail block and city rider), not at the pose
   * aimAtWorld left. Measured: that pose differed from the racing one, so a hold that settled still popped after the
   * reveal. Nothing with `?startSettle=0`.
   */
  holdRidePose(camera: GameCamera & { projector?: unknown }, loader: LoaderFrame, canvas: HTMLCanvasElement): void {
    if (!this.poisLoading) { this.poisLoading = true; void this.loadPois(); }
    this._threeBuildings?.resetDetailAim?.();
    if (!this.startSettleOn || this._startSettle.done) return;
    this._startPose = { camera, loader, canvas };
    this._startHeld = true;
  }
  private _startHeld = false;
  /** The cold-start hold was armed and the loading screen is still up: settle.ts's ownGround check stands down. */
  private startHoldOwnsGround(): boolean { return this._startHeld && W().canalRecallGame?.state === LOADING_STATE; }

  /**
   * One-shot idle check for the cold start: busy while the buildings, far ring or baked coarse tier (and with
   * `?startSettleGround=1` the ground's camera cell) is still loading at the start pose; idle until holdRidePose arms it. Each poll first advances the world at the ride's pose (sync with the
   * handed-over game camera), so the held frames fetch and build (the game's own
   * sync does not run under the loading screen; checkIdle polls this from the held frames). Ends at settled or the cap.
   */
  private startSettleBusy(): boolean {
    // Armed only by the cold-start hold's holdRidePose: any earlier whenIdle or pendingWork() caller (menu, world prep,
    // a perf sampler) polled R5-B's always-armed check, started its clock at page load and latched it done before the
    // hold began, which is why that change measured no difference on desktop.
    if (!this._startPose) return false;
    const busy = this._startSettle.poll(performance.now(), () => {
      const p = this._startPose!;
      this.sync(p.camera, p.loader, p.canvas);
      this.host.triggerRepaint();
    }, () => {
      const w = this.worldSettled();
      return { groundCentre: this.groundCentreLanded(), buildings: w.buildings, far: w.far, baked: w.baked };
    });
    if (!busy) this._startPose = null;
    return busy;
  }

  /** Every streaming tier landed for the current view: ground, city tiles, facades, far and baked coarse (dissolves included). */
  worldSettled(): { settled: boolean; ground: boolean; city: boolean; buildings: boolean; far: boolean; baked: boolean; detail: Record<string, unknown> } {
    const g: any = this._ownGround, c: any = this._completeCity?.status?.(), tb: any = this._threeBuildings;
    const fading = g ? [...(g.resident?.values?.() ?? [])].filter((r: any) => r.fade).length : 0;
    const ground = !g || (!!g.ready && (g.loadingCells ?? 0) === 0 && fading === 0);
    const city = (!c || (!c.inFlight && !c.queued && !c.styling)) && !this._publishStages?.pending;
    const buildings = !tb || ((tb.pending?.length ?? 0) === 0 && !tb.cellRolloffPending);
    const fs = this._farShells?.stats?.(), bs = this._bakedCoarse?.stats?.();
    const far = !fs || fs.pending === 0;
    const baked = !bs || !bs.enabled || (bs.pending === 0 && bs.fading === 0 && bs.cells + (bs.released ?? 0) >= bs.covered); // released cells (R4-I) are drawn by the far tier
    return { settled: ground && city && buildings && far && baked, ground, city, buildings, far, baked, detail: { groundFading: fading, city: c && { inFlight: c.inFlight, queued: c.queued, styling: !!c.styling }, buildingsPending: tb?.pending?.length ?? 0, far: fs && { pending: fs.pending }, baked: bs && { covered: bs.covered, cells: bs.cells, drawn: bs.drawn, fading: bs.fading, pending: bs.pending } } };
  }

  /** The aerial levers hold the frame rate below native this frame. */
  private aerialFlying(): boolean {
    return this._aerialPower?.decision.frameMs != null;
  }

  /** Lane R5-F (#266): this frame's aerial power decision, applied to the frame host and the shared frame. */
  private applyAerialPower(view: { lngLat: [number, number]; zoom: number; bearing: number; detached?: boolean; introFlat: number }, pitch: number): void {
    const d = this._aerialPower!.update({
      now: performance.now(), aerial: !this.fpsDrawn && view.introFlat === 0 && isAerialView(view.zoom, pitch, view.lngLat[1]), detached: !!view.detached,
      high: view.introFlat === 0 && eyeHeightM(view.zoom, pitch, view.lngLat[1]) >= AERIAL_EYE_MIN_M,
      lng: view.lngLat[0], lat: view.lngLat[1], zoom: view.zoom, pitch, bearing: view.bearing,
    });
    this.host.minFrameMs = d.frameMs;
    if (this._sharedFrame) this._sharedFrame.shadowEvery = d.shadowEvery;
  }

  setExtractRoot(path: string): void { if (path) this.extractPath = path.replace(/\/$/, ''); }
  setCameraTilt(degrees: number): void {
    const prefs = W().CanalRecallPreferences;
    const min = prefs && Number.isFinite(prefs.CAMERA_TILT_MIN) ? prefs.CAMERA_TILT_MIN : -36;
    const max = prefs && Number.isFinite(prefs.CAMERA_TILT_MAX) ? prefs.CAMERA_TILT_MAX : 36;
    const v = Number(degrees);
    this._cameraTilt = Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : 0;
  }
  setLandmarkView(view: { pitchDeg: number; leadM: number } | null): void { this.landmarkView = view && (view.pitchDeg > 0 || view.leadM > 0) ? view : null; }
  highlightTarget(): { lngLat: [number, number]; heightM: number } | null { return this._highlightMarker?.target?.() || null; }

  /** vector-map.js pitchForViewMode, same constants (COCKPIT/CHASE/TOPDOWN globals, game/preferences.ts). */
  pitchForViewMode(viewMode: string): number {
    const g = W();
    const chase = viewMode === 'chase', cockpit = viewMode === 'cockpit';
    const base = cockpit ? globalNum('COCKPIT_PITCH_DEGREES', 84)
      : chase ? globalNum('CHASE_PITCH_DEGREES', 60) : globalNum('TOPDOWN_TILT_DEGREES', 14);
    if (!chase && !cockpit) return base;
    if (chase && this.above) return Math.max(20, Math.min(72, abovePitch(this.aboveOffDeg) + (this._cameraTilt || 0) / 2));
    const prefs = g.CanalRecallPreferences;
    if (chase && prefs && typeof prefs.chasePitch === 'function') {
      if (this.chasePitchBase === undefined) {
        let asked = null;
        try { asked = typeof prefs.parseChasePitchBase === 'function' ? prefs.parseChasePitchBase(new URLSearchParams(g.location.search).get('chasePitch')) : null; } catch (_) { /* none */ }
        this.chasePitchBase = asked;
      }
      const base = this.camView === 'close' ? CLOSE_CHASE_PITCH_DEG : this.chasePitchBase;
      return base == null ? prefs.chasePitch(this._cameraTilt || 0) : prefs.chasePitch(this._cameraTilt || 0, base);
    }
    return Math.max(0, Math.min(60, base + (this._cameraTilt || 0)));
  }
  zoomOffsetForViewMode(viewMode: string): number {
    if (viewMode === 'cockpit') return globalNum('COCKPIT_ZOOM_OFFSET', 1.45);
    if (viewMode === 'chase') return globalNum('CHASE_ZOOM_OFFSET', 0.3) + (this.camView === 'close' ? CLOSE_CHASE_ZOOM_EXTRA : 0);
    return 0;
  }
  get _pitchSmoothed(): number | null { return this.solver.pitchSmoothed; }
  set _pitchSmoothed(v: number | null) { this.solver.pitchSmoothed = v; }

  aimAtWorld(worldX: number, worldY: number, loader: LoaderFrame, options: { zoom?: number; bearing?: number; pitch?: number } = {}): void {
    this.pendingAim = { worldX, worldY, loader, options };
    if (Number.isFinite(options.pitch)) this.solver.pitchSmoothed = options.pitch!;
    this.applyPendingAim();
  }
  /**
   * A ride's start is known, its streets are not (game-route.js _onLocationSelected): the camera goes there now, so
   * the ground workers build the start's cells while the streets load (groundPrefetch.ts). aimAtWorld sets the real pose
   * afterwards. The houses still wait for it: planned this early they shared the main thread with the street graph and
   * the ride started 1-2 s later, with its walls no sooner (load lab, 2026-12-22). Touch devices only (earlyLoad.ts).
   */
  headForStart(lat: unknown, lng: unknown): void {
    const at = pageLoadsEarly() ? headingCentre(lat, lng) : null;
    if (!at) return;
    this.cameraMap.jumpTo({ center: at });
  }
  private applyPendingAim(): void {
    const p = this.pendingAim;
    if (!p || !this.ready || !p.loader || p.loader._lastCenterLat == null) return;
    const [lng, lat] = worldToLngLat(p.worldX, p.worldY, p.loader);
    this.cameraMap.jumpTo({ center: [lng, lat], zoom: Number.isFinite(p.options.zoom) ? p.options.zoom : this.camera.zoom() || 17, bearing: p.options.bearing ?? 0, pitch: p.options.pitch ?? globalNum('TOPDOWN_TILT_DEGREES', 14) });
    this._threeBuildings?.resetDetailAim?.();
    this._threeBuildings?.setDetailCentre?.(lng, lat);
    this._completeCity?.followCamera?.();
    this.handRevealPose(p.worldX, p.worldY, p.loader);
  }

  /** Reveal landmarks (revealLandmarks.ts, #268): `?revealSwap=0` or `window.__canalRecallRevealSwap = false` hands nothing over. */
  private readonly revealSwapOn: boolean = revealSwapEnabled(W().__canalRecallRevealSwap ?? new URLSearchParams(W().location?.search ?? '').get('revealSwap'));
  /** What the last ride aim handed the landmark models (measurement and specs); null when none was handed over. */
  revealHandover: { lngLat: [number, number]; zoom: number; bearing: number; pitch: number; budget: number } | null = null;

  /**
   * The game's ride aim under the loading screen (`_setupRace`): the landmark models nearest the first racing frame load
   * now, at that frame's pose and level, a bounded few, so the nearest one is drawn at the reveal instead of landing
   * 200-280 ms after it (revealLandmarks.ts). The hold's camera, its tiers and the game are untouched.
   */
  private handRevealPose(worldX: number, worldY: number, loader: LoaderFrame): void {
    const signature = this.extras?.signature;
    if (!this.revealSwapOn || typeof signature?.setRevealPose !== 'function') return;
    const game = W().canalRecallGame;
    if (!isRideAim({ covered: game?.state === LOADING_STATE, worldX, worldY, camera: game?.camera })) return;
    const canvas: HTMLCanvasElement | undefined = game.canvas;
    const scale = canvas?.getBoundingClientRect ? canvas.getBoundingClientRect().width / CANVAS_W : 0;
    if (!(scale > 0)) return;
    const pose = revealPose(game.camera, loader, {
      pitchForViewMode: m => this.pitchForViewMode(m), zoomOffsetForViewMode: m => this.zoomOffsetForViewMode(m),
      landmarkView: this.landmarkView, displayScale: scale, now: performance.now(),
    }, this.solver.pitchSmoothed);
    if (this.above && game.camera.viewMode === 'chase') this.frameAbove(game.camera, pose);
    const budget = revealSwapBudget(new URLSearchParams(W().location?.search ?? '').get('revealSwapN'), revealLandmarkBudget(isTouchPointer(W())));
    this.revealHandover = { lngLat: pose.lngLat, zoom: pose.zoom, bearing: pose.bearing, pitch: pose.pitch, budget };
    signature.setRevealPose(poseCamera(() => this.host.viewport(), pose, 0, this.cameraMap.camera.maxPitch), budget);
  }

  resizeToViewport(): void {
    this.container.style.width = '100%'; this.container.style.height = '100%';
    this.container.style.left = '0px'; this.container.style.top = '0px';
    this.host.resize();
  }
  resize(width: number, height: number): void {
    this.container.style.width = `${width}px`; this.container.style.height = `${height}px`;
    this.container.style.left = `${(W().innerWidth - width) / 2}px`; this.container.style.top = `${(W().innerHeight - height) / 2}px`;
    this.host.resize();
  }

  sync(camera: GameCamera & { projector?: unknown }, loader: LoaderFrame, canvas: HTMLCanvasElement): void {
    if (!this.ready || !camera || !loader || !canvas || loader._lastCenterLat == null) return;
    if (this.riderLevelCache.size) this.riderLevelCache.clear();
    const rec = hitchRecorder();
    if (rec) rec.open(PH.sync);
    this.loader = loader;
    if (this.notchTarget) this.applyNotchLevers();
    const phases = framePhases();
    let pt = phases ? performance.now() : 0;
    const lap = (name: string) => { if (!phases) return; const t = performance.now(); phases.add(`sync: ${name}`, t - pt); pt = t; };
    // One reading of the page's layout a frame: the projector below runs for every street name.
    const canvasRect = canvas.getBoundingClientRect();
    const view = this.solver.request(camera, loader, {
      pitchForViewMode: m => this.pitchForViewMode(m), zoomOffsetForViewMode: m => this.zoomOffsetForViewMode(m),
      landmarkView: this.landmarkView, displayScale: canvasRect.width / CANVAS_W, now: performance.now(),
    });
    camera.turnView = this.above ? this.aboveRotation : null;
    camera.viewZoomScale = 1;
    if (!this.above || view.introFlat > 0) this.aboveTurn = null;
    else if (camera.viewMode === 'chase') this.frameAbove(camera, view);
    const surface = this.riderSurface();
    // The first sync after the loading screen lifts draws the camera at the rider's ground height, not at 0 easing
    // down over ~8 frames (revealSurface.ts, #267). `?revealLight=0`: today's reveal.
    if (this.revealSurface.shouldPrime({ covered: W().canalRecallGame?.state === LOADING_STATE, introFlat: view.introFlat, detached: view.detached, surfaceReady: !!surface })) {
      this.riderSurfaceM = this.revealSurfaceTarget(surface, view.subject);
    }
    const elevation = surface ? (view.detached || view.introFlat > 0 ? 0 : this.riderSurfaceM) : 0;
    // First-person view (`?cam=fps`, V): the eye on the rider at 1.6 m (engine/fpsCamera.ts). It replaces the chase solve.
    const fps = (this.fps || this.follow) && !view.detached && view.introFlat === 0 && this.riderAngle != null && (camera.viewMode === 'chase' || camera.viewMode === 'cockpit') ? this.solveFps(view, elevation) : null;
    if (!fps && this.fpsDrawn) { this.leaveFps(); W().__canalRecallFpsHidePin = false; }
    this.fpsDrawn = !!fps;
    // The legacy canvas draws the DESTINATION pin and pill over the map; at eye level it reads as an address sign on a
    // facade, so renderer.js skips it while this is set (racing only: the finish card shows it again).
    W().__canalRecallFpsHidePin = !!fps && W().canalRecallGame?.state === 4;
    if (!fps && view.needsClearance && this._completeCity?.sampleFeatures) {
      const result = clearCamera(view.pitch, view.lngLat, view.subject, pitch => {
        const probe = new EngineCamera(() => this.host.viewport(), { center: view.lngLat, zoom: view.zoom, bearing: view.bearing, pitch, elevation, maxPitch: this.cameraMap.camera.maxPitch });
        const e = probe.eye();
        return { lngLat: [e.lng, e.lat], altitude: e.altitudeM };
      }, () => this.clearanceFeatures());
      if (result) this.solver.safePitch = result.safePitch;
      (this as any)._lastCameraClearance = result;
    }
    const eased = fps ? fps.pitch : this.solver.applyClearance(view, !!camera.reducedMotion);
    lap('camera solve and clearance');
    // The eye never enters a building (streetVisibility.ts, lane F4 #320): chunks draw FrontSide, so a camera inside a
    // house drew none of it. Checked every frame; pulled in at once, eased back out.
    const eye = fps ? { pitch: fps.pitch, zoom: fps.zoom } : !view.detached && view.introFlat === 0 && eased > 0 ? this.clearEyeFor(view, eased, elevation) : { pitch: eased, zoom: view.zoom };
    if (fps) { view.lngLat = fps.center; view.bearing = fps.bearing; }
    const pitch = eye.pitch;
    const drawZoom = eye.zoom;
    lap('eye clearance');
    const city = this._completeCity;
    if (view.introFlat > 0 && city?.setSuspended) {
      city.setSuspended(true);
      if (!this.introLanding) { this.introLanding = true; city.preloadAt?.(view.subject[0], view.subject[1]); }
    }
    // Landmark models and trees hold what the driving view loaded: "visible" at city scale is all of Amsterdam.
    if (view.introFlat > 0) this.extras.setSuspended(true);
    // A start flight owns the camera until it lands: no reveal hand-over loads at a pose it has not reached (#268).
    if (view.introFlat > 0 && this.revealHandover) { this.revealHandover = null; this.extras.signature?.setRevealPose?.(null); }
    if (view.introFlat === 0) this.introLanding = false;
    if (this._ownGround) {
      // Panned off the rider (RE-CENTER showing), the ground's ring follows the view, not the rider (#232: the user's
      // S4 corridor 2.8 km from the rider drew from the far ring, no ballast beds); `?groundView=0` follows the rider.
      this._ownGround.setHeading?.(view.bearing);
      this._ownGround.setEyeAtRider?.(this.fpsDrawn);
      this._ownGround.update(groundCentre(view, this.groundView), view.introFlat > 0 ? 0 : view.zoom, pitch, view.lngLat);
      lap('ground update: own ground');
      // First person never flies: `view.zoom` is still the chase camera's there, and a phone's far one with the eye's flat
      // pitch read as aerial, so nothing was ever set down on its ground (2 m of air under the Vondelpark's trees).
      const aerialGround = this.groundBasesAerialOn && !fps && view.introFlat === 0 && isAerialView(view.zoom, pitch, view.lngLat[1]);
      this.syncGroundConsumers(phases ? lap : undefined, aerialGround, view.lngLat);
    }
    lap('ground update');
    this.updateFarShells(view.subject, view.introFlat > 0 ? 0 : (this._ownGround?.farRadiusM ?? 0));
    lap('far shells');
    // The first-person lens (wider fov, a finer near plane, a capped far plane); put back once, on leaving.
    // The game caps the chase camera (pitch 75, zoom 22); a 1.6 m eye needs pitch 85 and ~zoom 22.4, lifted while it is on.
    const cam = this.cameraMap.camera;
    if (fps && !this.fpsLensSet) this.fpsSaved = { maxPitch: cam.maxPitch, maxZoom: cam.maxZoom };
    const lens = fps ? { fovDeg: fps.fovDeg, nearDivisor: this.fpsNearDivisor, farCapM: FPS_FAR_CAP_M, maxPitch: MAX_PITCH_DEG, maxZoom: Math.max(cam.maxZoom, 24) }
      : this.fpsLensSet ? { fovDeg: DEFAULT_FOV_DEG, nearDivisor: 50, farCapM: Infinity, maxPitch: this.fpsSaved?.maxPitch, maxZoom: this.fpsSaved?.maxZoom } : {};
    this.fpsLensSet = !!fps;
    this.cameraMap.jumpTo({ center: view.lngLat, zoom: drawZoom, bearing: view.bearing, pitch, elevation, ...lens });
    lap('jumpTo and move listeners');
    this.updateViewPriority(!!view.detached, view.introFlat);
    if (this._aerialPower?.any) this.applyAerialPower(view, pitch);
    // The frame cap (engine/frameCap.ts): `?fpsCap=`, else the player's "Full frame rate" setting, else 60.
    this.host.maxFps = fpsCap(this.fpsCapQuery, W().__canalRecallFpsCap);
    this.lastSubject = view.subject;
    this._threeBuildings?.setDetailCentre?.(view.subject[0], view.subject[1]);
    // A paced delivery (`?arrivalPace=features`) waiting when the view comes down is handed over now.
    if (this._featureDelivery?.waiting && (fps || !isAerialView(view.zoom, pitch, view.lngLat[1]))) this._featureDelivery.flush();
    lap('building detail centre');
    this.extras.tick();
    lap('extras tick');
    // The cover's footprint grid is indexed in idle time as the resident list changes, from the intro on, so the
    // ride's first frame does not build it (engine/idleBoxGrid.ts, lane E6 #219; `?coverGridIdle=0`).
    city?.prewarmFeaturesAt?.();
    this.prewarmLabelOcclusion(view.introFlat > 0 ? view.subject : undefined);
    this.prewarmClearance();
    this.updateRiderCover(view.subject, pitch > 0 && !view.detached && view.introFlat === 0);
    lap('rider cover');
    if (view.introFlat === 0) this.extras.setSuspended(false);
    if (view.introFlat === 0 && city) {
      city.setSuspended?.(false);
      if (!view.detached) city.setRider?.(view.subject[0], view.subject[1]);
      city.followCamera?.();
    }
    lap('city follow');
    camera.projector = pitch > 0 || view.introFlat > 0 ? (x: number, y: number) => this.projectWorld(x, y, loader, canvas, canvasRect) : null;
    if (rec) { this.recordMotion(rec, view.zoom, pitch, view.lngLat[1]); rec.close(PH.sync); }
  }

  /** The flight recorder's per-frame state (hitchRecorder.ts): riding, aerial, camera eye in metres, bearing, speed. */
  private recordMotion(rec: NonNullable<ReturnType<typeof hitchRecorder>>, zoom: number, pitch: number, lat: number): void {
    const game = W().canalRecallGame;
    rec.setState(!!game && game.state === 4, isAerialView(zoom, pitch, lat), !!game && game.state === LOADING_STATE);
    const cam = this.cameraMap.camera;
    // The eye in the ownMap local frame (toLocal's metres), without the arrays eye()/toLocal make: the centre's local
    // position plus the frame's eye offset (east/north metres about the centre, the same frame renderFrame used).
    const f = cam.frame();
    const m = rec.motion;
    m[0] = (cam.lng - LOCAL_ORIGIN.lng) * LOCAL_KX + f.eye[0];
    m[1] = (cam.lat - LOCAL_ORIGIN.lat) * LOCAL_KY + f.eye[1];
    // Speed is game px (3 px a metre, as the head bob reads it).
    m[2] = cam.bearing; m[3] = (Number(game?.player?.speed) || 0) / 3;
    rec.commitMotion();
  }

  /**
   * View priority (engine/viewPriority.ts, feedback 748b1a8f): while the camera is detached from the rider, the loaders
   * rank their work by the screen (on screen first, largest first) instead of from the rider. The view's ground samples
   * are re-taken when the camera moves (at most every VIEW_PRIORITY_MS), and withdrawn when the camera re-centres.
   * `?viewPriority=0` off, `=all` also while riding.
   */
  private readonly viewPriority = viewPriorityMode();
  private bakedPriority: ViewPriority | null = null;
  private viewPriorityKey = '';
  private viewPriorityAt = -Infinity;
  private updateViewPriority(detached: boolean, introFlat: number): void {
    if (!wantsViewPriority(this.viewPriority, detached, introFlat)) {
      if (this.viewPriorityKey) { this.viewPriorityKey = ''; publishViewPriority(null); this._completeCity?.reprioritise?.(); }
      return;
    }
    const cam = this.cameraMap.camera, vp = this.host.viewport();
    const key = `${cam.lng.toFixed(6)},${cam.lat.toFixed(6)},${cam.zoom.toFixed(3)},${cam.bearing.toFixed(1)},${cam.pitch.toFixed(1)},${vp.width}x${vp.height}`;
    const now = performance.now();
    if (key === this.viewPriorityKey || now - this.viewPriorityAt < VIEW_PRIORITY_MS) return;
    this.viewPriorityKey = key; this.viewPriorityAt = now;
    publishViewPriority(viewSamples((x, y) => { const p = cam.unproject(x, y); return p ? [p.lng, p.lat] : null; }, vp.width, vp.height));
    this._completeCity?.reprioritise?.();
  }

  /**
   * Rider cover (coveredPassage.ts): the building over the rider draws see-through. Route-aware (lane E1 2026-11-05):
   * the route ahead (or, off the route, the centreline of the road underfoot) must run through the footprint too, so
   * a bump into a house front no longer counts. `?coverRoute=0` restores the point-only rule.
   */
  private updateRiderCover(rider: [number, number], active: boolean): void {
    const city = this._completeCity;
    const ahead = this.coverRoute ? () => this.coverAhead(rider) : undefined;
    const r = this.cover.update(rider, active, performance.now() / 1000, () => city?.featuresAt ? city.featuresAt(rider[0], rider[1]) : [], ahead);
    if (!r.changed) return;
    const ids = r.covered && r.id ? [r.id] : [];
    const tb = this._threeBuildings;
    if (tb?.setGhosted) tb.setGhosted('cover', ids);
    else tb?.setHidden?.('cover', ids);
    this.riderCovered = r.covered;
  }
  // ---- first-person camera (engine/fpsCamera.ts, issue #171) ----
  /** The rider camera V cycles (fpsCamera.ts CamView): chase, close chase, first person. */
  private camView: CamView = camViewAtStart();
  private get fps(): boolean { return this.camView === 'fps'; }
  /** On a phone the close chase stands behind the rider in metres (fpsCamera.ts followLens), solved like first person. */
  private readonly phoneScreen = isPhoneScreen();
  private get follow(): boolean { return this.phoneScreen && this.camView === 'close' && !this.transitShow; }
  /** On a phone the chase looks down on the street from aside, like Diablo (aboveView.ts); `?above=0` the old high view. */
  private readonly aboveOn = this.phoneScreen && aboveFromQuery(globalThis.location?.search ?? '');
  private get above(): boolean { return this.aboveOn && this.camView === 'chase' && !this.transitShow; }
  private aboveTurn: AboveTurn | null = null;
  private aboveAskedAt = 0;
  /** camera.js asks this for its rotation, so the small map, the names and the arrows turn with the picture. */
  private readonly aboveRotation = (angle: number, dtS: number): number | null => {
    const at = this.lastSubject, headingDeg = (angle + Math.PI / 2) * 180 / Math.PI;
    const city = this._completeCity as { sampleFeatures?(limit: number): any[]; residentFeatures?(): any[] } | null;
    if (!this.above || !at || !city?.sampleFeatures) return null;
    const now = performance.now();
    const needsSight = !this.aboveTurn || now - this.aboveAskedAt > 250;
    let resident: readonly any[] | null = null;
    const getResident = () => (resident ??= this.clearanceFeatures());
    const inSight = (bearingDeg: number) => aboveInSight(at, headingDeg, bearingDeg, (from, to, altitudeM) => !!sightlineBlocker(from, to, altitudeM, getResident(), undefined, f => footprintTopM(f.properties)));
    if (!this.aboveTurn) { if (!getResident().length) return null; this.aboveTurn = aboveStart(headingDeg, inSight); this.aboveAskedAt = now; }
    let aside = this.aboveTurn.asideDeg;
    // Four looks a second are plenty, and keep the walks past the houses out of most frames.
    if (needsSight && now - this.aboveAskedAt > 250) { aside = chooseAside(this.aboveTurn, headingDeg, inSight); this.aboveAskedAt = now; }
    this.aboveTurn = stepAboveTurn(this.aboveTurn, headingDeg, aside, dtS);
    this.aboveOffDeg = offWay(this.aboveTurn.bearingDeg, headingDeg);
    return this.aboveTurn.bearingDeg * Math.PI / 180;
  };
  private aboveOffDeg = 0;
  /** The map zoom this ride began with: a saved zoom was set for another view, so only pinching during the ride counts. */
  private aboveRideZoom: number | null = null;
  /** Framed in metres of street, not in screen widths; pinching still moves in and out from there. */
  private frameAbove(camera: GameCamera, view: { zoom: number; lngLat: [number, number]; subject: [number, number]; bearing: number }): void {
    const vp = this.host.viewport(), game = W().canalRecallGame;
    if (game?.state === LOADING_STATE || game?._intro) this.aboveRideZoom = null;
    else this.aboveRideZoom ??= camera.zoom;
    const zoom = aboveZoom(view.subject[1], Math.min(vp.width, vp.height)) + abovePinch(camera.zoom, this.aboveRideZoom);
    camera.viewZoomScale = 2 ** (zoom - view.zoom); // a drag moves the map with the finger (camera.js pan)
    view.zoom = zoom;
    if (!camera.detached) view.lngLat = aboveCentre(view.subject, view.bearing);
  }
  /** Riding tram or metro: it runs under the ground too, so it keeps the high chase. */
  private transitShow = false;
  /** `?follow=`: another stand to try (fpsCamera.ts followFromQuery). */
  private readonly followAsked = (() => { try { return followFromQuery(globalThis.location?.search ?? ''); } catch { return null; } })();
  /** Metres the eye stands behind the rider this frame; null while the follow view is not drawn. */
  private followBack: number | null = null;
  /** Metres the eye has stepped aside towards the road (fpsCamera.ts followSide). */
  private followShift = 0;
  private fpsBob = (() => { try { return new URLSearchParams(globalThis.location?.search ?? '').get('bob') === '1'; } catch { return false; } })();
  private fpsYaw: number | null = null;
  private fpsAt = 0;
  private fpsBack: number | null = null;
  private fpsStuckId: string | null = null;
  private fpsDrawn = false;
  private fpsLensSet = false;
  private fpsSaved: { maxPitch: number; maxZoom: number } | null = null;
  /** `?fpsEye=` / `?fpsFov=` (engine/fpsCamera.ts fpsLensFromQuery), read once. */
  private readonly fpsLens = (() => { try { return fpsLensFromQuery(globalThis.location?.search ?? ''); } catch { return fpsLensFromQuery(''); } })();
  /** The lens after the player zoomed inside the first-person view (fpsZoomBy); null: the default lens. */
  private fpsFov: number | null = null;
  /** The first-person label caps (engine/fpsCamera.ts FPS_LABEL_CAPS; `?fpsLabels=0` null: the chase rules). */
  private readonly fpsLabelCaps = (() => { try { return fpsLabelCapsFromQuery(globalThis.location?.search ?? ''); } catch { return fpsLabelCapsFromQuery(''); } })();
  /** Measurement: the last first-person pose and its clearance (specs read it). */
  _fpsStuckInfo: unknown = null;
  _lastFps: { pose: FpsPose; backM: number; stuckId: string | null; elevation: number } | null = null;
  fpsCameraOn(): boolean { return this.fps; }
  /** A street-level view, first person or a phone's close chase, is drawn this frame (riding, not panned off or in a start flight). */
  fpsActive(): boolean { return this.fpsDrawn; }
  /**
   * A player zoom inside the first-person view (presentationRuntime.ts hands over the game zoom's new/old factor and
   * holds the game zoom): the lens narrows or widens within FPS_ZOOM_FOV_MIN_DEG..MAX and the view stays first-person.
   * Returns the fov now in force.
   */
  fpsZoomBy(zoomRatio: number): number {
    this.fpsFov = fpsZoomFov(this.fpsFov ?? this._lastFps?.pose.fovDeg ?? this.fpsLens.fovDeg, zoomRatio);
    this.host.triggerRepaint();
    return this.fpsFov;
  }
  /** Head turn while dragging in first person (engine/fpsCamera.ts dragFpsLook); eased back on release. */
  private fpsLook: FpsLook = { yawDeg: 0, downDeg: 0 };
  private fpsLookHeld = false;
  /** A drag inside the first-person view looks around (presentationRuntime.ts; `?fpsDrag=0` pans as before). */
  fpsLookBy(dxPx: number, dyPx: number): FpsLook {
    this.fpsLookHeld = true;
    this.fpsLook = dragFpsLook(this.fpsLook, dxPx, dyPx);
    this.host.triggerRepaint();
    return this.fpsLook;
  }
  /** The drag ended: the head eases back to the heading. */
  fpsLookRelease(): void { this.fpsLookHeld = false; this.host.triggerRepaint(); }
  /** Measurement: the current head turn. */
  fpsLookNow(): FpsLook { return { ...this.fpsLook }; }
  setFpsCamera(on: boolean): void { this.setCamView(on ? 'fps' : 'chase'); }
  private readonly fpsSpeedScaleQ = (() => { try { return fpsSpeedScaleFromQuery(globalThis.location?.search ?? ''); } catch { return fpsSpeedScaleFromQuery(''); } })();
  /** player.js: the top-speed scale while the first-person view is drawn (fpsCamera.ts FPS_SPEED_SCALE), else 1. */
  fpsSpeedScale(): number { return this.fpsDrawn ? this.fpsSpeedScaleQ : 1; }
  /** player.js: one frame of easing a speed above the first-person cap down to it. */
  fpsEaseSpeed(speed: number, cap: number, dtS: number): number { return easeSpeedToCap(speed, cap, dtS); }
  /** The current rider camera (chase, close, fps). */
  camViewNow(): CamView { return this.camView; }
  /** `remember` false: for this ride only, the rider's own choice stays stored. */
  setCamView(view: CamView, remember = true): void {
    this.camView = view;
    this.fpsFov = null;
    this.fpsLook = { yawDeg: 0, downDeg: 0 }; this.fpsLookHeld = false;
    if (remember) try { globalThis.localStorage?.setItem('canalRecallCam', view); } catch { /* storage may be blocked */ }
    if (view === 'fps' && (this.bikeHudOn || this.boatHudOn) && flag('bikeHudPrewarm', '__canalRecallBikeHudPrewarm', true) && W().CanalRecallThree?.THREE) {
      try { (this._bikeHud ??= new BikeHudLayer(W().CanalRecallThree.THREE)).prewarm(this._sharedFrame); } catch { /* draw fallback */ }
    }
    this.host.triggerRepaint();
  }
  private readonly fpsKey = (() => {
    try {
      globalThis.addEventListener?.('keydown', (e: KeyboardEvent) => {
        if (e.code !== 'KeyV' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
        const t = e.target as HTMLElement | null, tag = t?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || t?.isContentEditable) return;
        this.setCamView(nextCamView(this.camView));
      });
    } catch { /* no window */ }
    return true;
  })();
  // ---- the first-person bike (engine/bikeHud.ts) ----
  private readonly bikeHudOn = (() => { try { return bikeHudFromQuery(globalThis.location?.search ?? '', W().__canalRecallBikeHud); } catch { return true; } })();
  /** setPlayerBike's `visible`: on the bike, pitched (not a boat, ferry or tram). */
  private bikeHudShow = false;
  /** The skipper's boat in first person (engine/boatHud.ts; `?boatHud=0`): setPlayerBoat's `visible`. */
  private readonly boatHudOn = (() => { try { return boatHudFromQuery(globalThis.location?.search ?? '', W().__canalRecallBoatHud); } catch { return true; } })();
  private boatHudShow = false;
  private bikeHudMotion: BikeHudMotion = BIKE_HUD_REST;
  /** The frame the bars draw this frame (null: not drawn). */
  bikeHudFrame: import('./bikeHudLayer').BikeHudFrame | null = null;
  /** Whether a person standing at `lngLat` would be in a wall, or within `reachM` of one (the buildings loaded here). */
  insideBuilding(lngLat: [number, number], reachM = 0): boolean {
    const city = this._completeCity as { sampleFeatures?(limit: number): any[]; residentFeatures?(): any[] } | null;
    if (!city?.sampleFeatures && !city?.residentFeatures) return false;
    return !!eyeInsideBuilding({ lngLat, altitude: 1 }, this.clearanceFeatures(), reachM);
  }
  private bikeCargo: number | null = null;
  /** The delivery shift (game/deliveryRuntime.ts): bags in the bike's crate, null for no crate; its stall and customer. */
  setDeliveryCargo(bags: number | null): void { this.bikeCargo = bags; this.host.triggerRepaint(); }
  setDeliveryScene(scene: import('./deliveryLayer').DeliveryScene | null): void { this.extras?.setDeliveryScene(scene); }
  actDelivery(stage: import('../deliveryScene/door').DoorStage, from: { lng: number; lat: number } | null = null): { lng: number; lat: number } | null { return this.extras?.actDelivery(stage, from) ?? null; }
  /** See CityExtras.lookFrom. */
  lookFrom(at: [number, number], heading: { x: number; y: number }) { return this.extras?.lookFrom(at, heading) ?? null; }
  /** The outer walls of the buildings loaded within `radiusM` of a point, as pieces of [lng, lat]: a door goes in one. */
  wallsNear(lngLat: [number, number], radiusM: number): Array<[LngLatPair, LngLatPair]> {
    const city = this._completeCity as { sampleFeatures?(limit: number): any[]; residentFeatures?(): any[] } | null;
    return (city?.sampleFeatures || city?.residentFeatures) ? outerWalls(footprintsNear(lngLat, radiusM, this.clearanceFeatures())) : [];
  }
  /** First person: turn the rider's head to a compass bearing and hold it there; null lets it ease back. A drag wins. */
  fpsLookToward(bearingDeg: number | null): void { this.fpsLookAt = bearingDeg; this.host.triggerRepaint(); }
  private fpsLookAt: number | null = null;
  _bikeHud: BikeHudLayer | null = null;
  private stepBikeHud(dtS: number, speedPxS: number, bobM: number, fovDeg: number, vp: { width: number; height: number }): void {
    const player = W().canalRecallGame?.player;
    const kind = this.bikeHudOn && this.bikeHudShow ? 'bike' : this.boatHudOn && this.boatHudShow ? 'boat' : null;
    if (!kind || !player) { this.bikeHudFrame = null; this.bikeHudMotion = BIKE_HUD_REST; return; }
    const input = { steerInput: Number(player.steerInput) || 0, speedPxS, headingRad: Number(player.angle) || 0, bobM, dtS };
    this.bikeHudMotion = stepBikeHudMotion(this.bikeHudMotion, input);
    // A boat does not lean into a turn or bob with pedalling: only the wheel moves.
    if (kind === 'boat') this.bikeHudMotion = { ...this.bikeHudMotion, lean: 0, bobM: 0 };
    if (bikeHudMoving(this.bikeHudMotion, input)) this.host.triggerRepaint();
    const canvas = this.host.renderer?.domElement as HTMLCanvasElement | undefined;
    this.bikeHudFrame = {
      kind, fovDeg, width: canvas?.width || vp.width, height: canvas?.height || vp.height,
      bodyBearingDeg: this.fpsYaw ?? 0, lookYawDeg: this.fpsLook.yawDeg, lookDownDeg: FPS_LOOK_DOWN_DEG + this.fpsLook.downDeg,
      cargo: this.bikeCargo,
      steer: this.bikeHudMotion.steer, lean: this.bikeHudMotion.lean, bobM: this.bikeHudMotion.bobM,
    };
  }
  private leaveFps(): void {
    this.bikeHudFrame = null; this.bikeHudMotion = BIKE_HUD_REST;
    this.fpsYaw = null; this.fpsBack = null; this.followBack = null; this.followShift = 0;
    if (this.fpsStuckId) { this.fpsStuckId = null; this._threeBuildings?.setGhosted?.('eye', []); }
  }
  /** This frame's near plane (fpsCamera.ts fpsNearDivisor); `?fpsNear=1` keeps the close one. */
  private fpsNearDivisor = FPS_NEAR_DIVISOR;
  private readonly fpsNearOpen = new URLSearchParams(typeof location === 'undefined' ? '' : location.search).get('fpsNear') !== '1';
  private solveFps(view: { subject: [number, number] }, elevation: number): FpsPose {
    const now = performance.now(), dt = this.fpsAt ? (now - this.fpsAt) / 1000 : 0;
    this.fpsAt = now;
    const gliding = W().canalRecallGame?.player?.ferryHandover ? Number(W().canalRecallGame?.camera?.targetAngle) : NaN;
    this.fpsYaw = stepFpsYaw(this.fpsYaw, ((Number.isFinite(gliding) ? gliding : this.riderAngle!) + Math.PI / 2) * 180 / Math.PI, dt, this.follow ? FOLLOW_YAW_TAU_S : undefined);
    const speed = Number(W().canalRecallGame?.player?.speed) || 0, pxPerM = 3;
    const bobM = this.fpsBob ? headBobM(Number(W().canalRecallGame?.player?.distancePx) / pxPerM || 0, speed / pxPerM) : 0;
    const vp = this.host.viewport(), maxPitchDeg = MAX_PITCH_DEG;
    if (!this.fpsLookHeld && this.fpsLookAt !== null) {
      this.fpsLook = turnFpsLook(this.fpsLook, this.fpsLookAt - this.fpsYaw, dt);
      this.host.triggerRepaint();
    } else if (!this.fpsLookHeld && (this.fpsLook.yawDeg || this.fpsLook.downDeg)) {
      this.fpsLook = releaseFpsLook(this.fpsLook, dt);
      if (this.fpsLook.yawDeg || this.fpsLook.downDeg) this.host.triggerRepaint();
    }
    const base = { rider: view.subject, bearingDeg: this.fpsYaw + this.fpsLook.yawDeg, lookDownDeg: FPS_LOOK_DOWN_DEG + this.fpsLook.downDeg, viewportHeightPx: vp.height, bobM, maxPitchDeg, eyeHeightM: this.fpsLens.eyeHeightM, fovDeg: this.fpsFov ?? this.fpsLens.fovDeg };
    const follow = this.follow ? this.followAsked ?? followLens(vp.width / Math.max(1, vp.height), this.bikeHudShow ? 'bike' : this.boatHudShow ? 'boat' : 'ferry') : null;
    if (follow) Object.assign(base, { eyeHeightM: follow.eyeHeightM, fovDeg: this.fpsFov ?? follow.fovDeg, lookDownDeg: follow.lookDownDeg + this.fpsLook.downDeg, bearingDeg: base.bearingDeg + (this.followAsked?.turnDeg ?? 0) });
    let backM = follow?.backM ?? 0, stuckId: string | null = null;
    this.fpsNearDivisor = FPS_NEAR_DIVISOR;
    const city = this._completeCity as { sampleFeatures?(limit: number): any[]; residentFeatures?(): any[] } | null;
    if (city?.sampleFeatures || city?.residentFeatures) {
      const resident = this.clearanceFeatures();
      const probe = fpsPose({ ...base });
      const aspect = vp.width / Math.max(1, vp.height);
      const reach = 0.2 + nearPlaneReachM(probe.distanceM / FPS_NEAR_DIVISOR, probe.fovDeg, aspect);
      let blockerAt = (back: number) => { const p = fpsPose({ ...base, backM: back }); return eyeInsideBuilding({ lngLat: p.eye.lngLat, altitude: elevation + p.eye.heightM }, resident, reach); };
      let wanted = clearBackM(back => !!blockerAt(back));
      if (wanted == null) {
        // The rider is inside a footprint. Off a covered passage (the road's centreline outside it), stand the eye at
        // the first clear point towards the centreline instead of ghosting the building (feedback cd7407dc).
        const road = this.riderRoadCentre();
        const out = road ? clearTowardRoad(view.subject, road, at => !!eyeInsideBuilding({ lngLat: fpsPose({ ...base, rider: at }).eye.lngLat, altitude: elevation + base.eyeHeightM }, resident, reach)) : null;
        if (out) {
          base.rider = out;
          blockerAt = (back: number) => { const p = fpsPose({ ...base, backM: back }); return eyeInsideBuilding({ lngLat: p.eye.lngLat, altitude: elevation + p.eye.heightM }, resident, reach); };
          wanted = clearBackM(back => !!blockerAt(back)) ?? 0;
          this.fpsBack = null;
        }
      }
      let next = wanted ?? (this.fpsBack ?? 0);
      // In at once, out eased and held where the eased eye would be in a wall.
      if (wanted != null && this.fpsBack != null && wanted < this.fpsBack) { next = Math.max(wanted, this.fpsBack - 0.04); if (blockerAt(next)) next = this.fpsBack; }
      backM = next; this.fpsBack = backM > 0 ? backM : null;
      // Behind the rider: as far back as no wall allows, in at once and eased back out. A rider under a building keeps
      // the first-person rule above (the eye backs out of the passage).
      const stuckAtRider = !!follow && !!blockerAt(0);
      if (follow && !stuckAtRider) {
        // Along a house front the eye steps aside towards the road rather than onto the rider.
        const from = base.rider, road = this.riderRoadCentre();
        const side = followSide(shift => {
          base.rider = road ? stepToward(from, road, shift) : from;
          return shift > 0 && blockerAt(0) ? 0 : followBackM(back => !!blockerAt(back), follow.backM);
        }, follow.backM, road ? this.followShift - Math.min(dt, 0.25) * FOLLOW_SIDE_M_S : 0);
        base.rider = road ? stepToward(from, road, side.shiftM) : from;
        this.followShift = side.shiftM;
        const room = side.roomM;
        backM = this.followBack == null ? room : Math.min(room, this.followBack + Math.min(dt, 0.25) * FOLLOW_OUT_M_S);
        this.fpsBack = null;
        if (backM < room) this.host.triggerRepaint();
      }
      // Pushed onto the rider by a wall, the eye comes down to the rider's own height on the way.
      if (follow && !stuckAtRider) base.eyeHeightM = followEyeHeightM(follow, backM);
      const at = fpsPose({ ...base, backM });
      this.fpsNearDivisor = fpsNearDivisor(at.distanceM, near => nearPlaneReachM(near, at.fovDeg, aspect), r => !!eyeInsideBuilding({ lngLat: at.eye.lngLat, altitude: elevation + at.eye.heightM }, resident, r), this.fpsNearOpen);
      if (wanted == null) {
        // The rider is inside a footprint (a covered passage): ghost it rather than lose the view.
        const f = blockerAt(0) as { properties?: Record<string, unknown>; id?: unknown } | null;
        stuckId = f ? String(f.properties?.id ?? f.id ?? '') || null : null;
        this._fpsStuckInfo = f ? { id: stuckId, top: footprintTopM(f.properties), exact: !!eyeInsideBuilding({ lngLat: fpsPose({ ...base }).eye.lngLat, altitude: elevation + this.fpsLens.eyeHeightM }, resident, 0), eye: fpsPose({ ...base }).eye.lngLat, elevation, reach } : null;
      }
      if (stuckId !== this.fpsStuckId) { this.fpsStuckId = stuckId; this._threeBuildings?.setGhosted?.('eye', stuckId ? [stuckId] : []); }
    }
    const pose = fpsPose({ ...base, backM });
    this._lastFps = { pose, backM, stuckId, elevation };
    this.followBack = follow ? backM : null;
    if (follow) this.bikeHudFrame = null; else this.stepBikeHud(dt, speed, bobM, pose.fovDeg, vp);
    return pose;
  }
  /** The closest point of the road the rider rides (lng/lat), from the game's track; null without one. */
  private riderRoadCentre(): [number, number] | null {
    const g = W().canalRecallGame, track = g?.track, player = g?.player, loader = this.loader;
    if (!track?.getNearestRoad || !player || !loader) return null;
    const road = track.getNearestRoad(player.x, player.y, player.angle);
    const points = road && track.segments?.[road.segIdx]?.points;
    const a = points?.[road.ptIdx], b = points?.[road.ptIdx + 1] ?? a;
    if (!a || !b) return null;
    const vx = b.x - a.x, vy = b.y - a.y, l2 = vx * vx + vy * vy;
    const t = l2 ? Math.max(0, Math.min(1, ((player.x - a.x) * vx + (player.y - a.y) * vy) / l2)) : 0;
    return worldToLngLat(a.x + vx * t, a.y + vy * t, loader);
  }
  /** The drawn pull-in fraction and pitch cap (null: none), and the building ghosted while the eye cannot get out. */
  private eyeFraction: number | null = null;
  private eyePitch: number | null = null;
  private eyeStuckId: string | null = null;
  /** Measurement: the last eye clearance (specs read it). */
  _lastEyeClearance: { insideId: string | null; fraction: number; pitch: number; stuck: boolean } | null = null;
  private clearEyeFor(view: { lngLat: [number, number]; zoom: number; bearing: number }, pitch: number, elevation: number): { pitch: number; zoom: number } {
    const city = this._completeCity as { sampleFeatures?(limit: number): any[]; residentFeatures?(): any[] } | null;
    if (!city?.sampleFeatures && !city?.residentFeatures) return { pitch, zoom: view.zoom };
    const resident = this.clearanceFeatures();
    const vp = this.host.viewport(), fov = this.cameraMap.camera.fovDeg, aspect = vp.width / Math.max(1, vp.height);
    const eyeAt = (p: number, f: number): Eye | null => {
      const e = new EngineCamera(() => vp, { center: view.lngLat, zoom: view.zoom + Math.log2(1 / f), bearing: view.bearing, pitch: p, elevation, maxPitch: this.cameraMap.camera.maxPitch }).eye();
      return { lngLat: [e.lng, e.lat], altitude: e.altitudeM };
    };
    const full = eyeAt(pitch, 1);
    if (!full) return { pitch, zoom: view.zoom };
    const kx = 111_320 * Math.cos(view.lngLat[1] * Math.PI / 180);
    const distance = Math.hypot((full.lngLat[0] - view.lngLat[0]) * kx, (full.lngLat[1] - view.lngLat[1]) * 111_320, full.altitude - elevation);
    const reach = (f: number) => EYE_WALL_MARGIN_M + nearPlaneReachM(f * distance / 50, fov, aspect);
    const r = clearEye(pitch, eyeAt, resident, reach);
    // In at once; out eased, and held where the eased eye would be inside a wall.
    let fraction = easePullIn(this.eyeFraction, r.fraction), capped = r.pitch < pitch ? r.pitch : Math.min(pitch, easePullIn(this.eyePitch ?? pitch, pitch));
    if ((fraction > r.fraction || capped > r.pitch) && eyeInsideBuilding(eyeAt(capped, fraction)!, resident, reach(fraction))) { fraction = this.eyeFraction ?? r.fraction; capped = this.eyePitch ?? r.pitch; }
    this.eyeFraction = fraction >= 1 ? null : fraction;
    this.eyePitch = capped >= pitch ? null : capped;
    const stuck = r.stuck ? r.insideId : null;
    if (stuck !== this.eyeStuckId) { this.eyeStuckId = stuck; this._threeBuildings?.setGhosted?.('eye', stuck ? [stuck] : []); }
    this._lastEyeClearance = { insideId: r.insideId, fraction, pitch: capped, stuck: r.stuck };
    return { pitch: capped, zoom: view.zoom + Math.log2(1 / fraction) };
  }
  private readonly coverRoute = coverRouteFlag();
  /** The route as lng/lat for the cover rule (kept when the route line is not drawn), and its source array. */
  private coverRouteCoords: CoverLngLat[] | null = null;
  private coverRouteSource: unknown = null;
  /** The road network and frame the off-route rule reads (handed over with the street highlights) and the bike's heading. */
  private coverTrack: { getNearestRoad?(x: number, y: number, angle?: number | null): { x: number; y: number; angle: number } | null } | null = null;
  private coverLoader: LoaderFrame | null = null;
  private riderAngle: number | null = null;
  private coverAhead(rider: CoverLngLat): readonly CoverLngLat[] {
    // streetVisibility.ts coverAheadPoints: the rule vector-map.js runs too (lane F4 #320).
    const track = this.coverTrack, loader = this.coverLoader;
    const onRoad = !routeAheadPoints(this.coverRouteCoords, rider) && track?.getNearestRoad && loader && loader._lastCenterLat != null
      ? (() => { const w = lngLatToWorld(rider[0], rider[1], loader); return track.getNearestRoad!(w.x, w.y, this.riderAngle); })() : null;
    return coverAheadPoints({ rider, route: this.coverRouteCoords, road: onRoad && loader ? { lngLat: worldToLngLat(onRoad.x, onRoad.y, loader), angle: onRoad.angle } : null, riderAngle: this.riderAngle });
  }

  projectWorld(worldX: number, worldY: number, loader: LoaderFrame, canvas: HTMLCanvasElement, rect: { width: number; height: number } = canvas.getBoundingClientRect()): ScreenPoint {
    const lngLat = worldToLngLat(worldX, worldY, loader);
    // The engine's own camera (WorldCamera), not the MapLibre-shaped shim: the same projection (P5 B6, ~1,600 calls/s).
    const p = this.cameraMap.camera.project(lngLat);
    // Pins stand on the relief/deck there (own ground), not at z = 0.
    // A point a whole screen outside the view stays outside it, whatever its ground's height: most street names in reach.
    const vp = this.host.viewport(), far = p.x < -vp.width || p.x > 2 * vp.width || p.y < -vp.height || p.y > 2 * vp.height;
    const lift = !far && this._ownGround?.ready ? this._ownGround.screenLift(lngLat) : null;
    if (lift) { p.x += lift[0] / 2 * vp.width; p.y -= lift[1] / 2 * vp.height; }
    const out: ScreenPoint = { x: p.x * CANVAS_W / rect.width, y: p.y * CANVAS_H / rect.height };
    // Behind the camera the point projects mirrored into the sky (the START tag, d18eca): screen labels skip it.
    if (!anchorInView(p.depth, this.cameraMap.camera.depthRange())) out.offView = true;
    return out;
  }
  screenToWorld(cssX: number, cssY: number, canvasRect: DOMRect, loader: LoaderFrame): { x: number; y: number } | null {
    if (!this.ready || !canvasRect || !loader || loader._lastCenterLat == null) return null;
    const vp = this.host.viewport();
    const hit = this.cameraMap.unproject([cssX * vp.width / canvasRect.width, cssY * vp.height / canvasRect.height]);
    return lngLatToWorld(hit.lng, hit.lat, loader);
  }
  worldToLngLat(worldX: number, worldY: number, loader: LoaderFrame): [number, number] { return worldToLngLat(worldX, worldY, loader); }
  /** The camera eye (lng/lat, metres up): the HUD street-name pass's occlusion test reads it (labels/streetLabelOcclusion.ts). */
  cameraEye(): { lng: number; lat: number; altitudeM: number } { return this.labelEye(); }
  /**
   * The eye for the label and pin sightlines (engine/labelOcclusion.ts, labels/streetLabelOcclusion.ts), metres above
   * the ground under the camera's centre. The camera's altitude is NAP (the centre's `elevation` is the rider's ground
   * height, AHN), while the footprints' heights and LABEL_ALT_M stand on the ground: on Theodorus Dobbestraat
   * (ground -2.0 m NAP, pose `postwar-row`) the first-person eye read -0.39 m, 2 m under its true 1.6 m, and on a dike
   * it read metres too high. `?labelEyeGround=0`: the NAP altitude, as before.
   */
  private labelEye(): { lng: number; lat: number; altitudeM: number } {
    const cam = this.cameraMap.camera, e = cam.eye();
    return this.labelEyeGround ? groundEye(e, cam.elevation) : e;
  }

  isWater(worldX: number, worldY: number, loader: LoaderFrame): boolean {
    if (!this._overview || !loader || loader._lastCenterLat == null) return false;
    const [lng, lat] = worldToLngLat(worldX, worldY, loader);
    return this._overview.isWater(lng, lat);
  }

  /**
   * Whether a nearer building hides a screen pin's place from the eye (game/fpsPinCull.ts, feedback 6297869b): the
   * POI labels' sightline walk (engine/labelOcclusion.ts) from the place's frontage to the eye, under its own key.
   * Null before the footprints are up.
   */
  pinSightBlocked(key: string, worldX: number, worldY: number, loader: LoaderFrame): boolean | null {
    const city = this._completeCity;
    if (!city?.residentFeatures || !loader || loader._lastCenterLat == null) return null;
    const features = city.residentFeatures();
    if (!features?.length) return null;
    const eye = this.labelEye();
    this.indexLabelOcclusion(features, [eye.lng, eye.lat], this.fastLabelIndex ? this.labelOcclusionRadiusM() : undefined);
    return this.labelOcclusion.occluded(`pin:${key}`, worldToLngLat(worldX, worldY, loader) as [number, number], eye, true);
  }

  /** Whether a world point stands inside a resident building footprint (Free Ride pins keep off facades, S5 #333);
   *  false before the footprints are up. */
  isFootprint(worldX: number, worldY: number, loader: LoaderFrame): boolean {
    const resident = this.fastClearance ? this.clearanceFeatures() : this._completeCity?.residentFeatures?.();
    if (!resident?.length || !loader || loader._lastCenterLat == null) return false;
    const at = worldToLngLat(worldX, worldY, loader) as [number, number];
    return footprintsNear(at, 1, resident).some((f: any) => footprintContains(f.geometry, at));
  }

  /** Picking: the facades' own screen-space pick (prismPick) — the nearest surface under the pixel. */
  inspectBuilding(cssX: number, cssY: number, canvasRect: DOMRect): any {
    if (!this.ready || !canvasRect) return null;
    const vp = this.host.viewport();
    const x = cssX * vp.width / canvasRect.width, y = cssY * vp.height / canvasRect.height;
    // A drawn POI label wins the click (vector-map.js inspectBuilding: `_labelOverlay.hitTest` before the surface).
    const label = this._labels.hitTest(x, y);
    // The label's text and point carry no pand, so the card had its name but not its building's year (#258): pick the
    // building under the tap and under the label's own anchor, and keep the one that holds the label's point.
    if (label) return withLabelPand(label, [this.surfaceAt(x, y), this.surfaceAt(...this.anchorOnScreen(label.lngLat))]);
    const hit = this.surfaceAt(x, y);
    return hit && Number.isFinite(hit.depth) ? { ...hit, surface: this.surfacePoint(x, y, hit.depth) } : hit;
  }
  /** Where a pick landed: lng/lat on the wall itself and metres above the street (a pick's `lngLat` is the ground beyond it). */
  private surfacePoint(x: number, y: number, depth: number): { lngLat: [number, number]; heightM: number; from: [number, number] } | undefined {
    const vp = this.host.viewport();
    const p = this._sharedFrame?.mercatorAt(x / vp.width * 2 - 1, 1 - y / vp.height * 2, depth);
    if (!p) return undefined;
    const lngLat: [number, number] = [lngOfFrameMercatorX(p.x), latOfFrameMercatorY(p.y)];
    const eye = this.cameraMap.camera.eye();
    return { lngLat, from: [eye.lng, eye.lat], heightM: p.altitudeM - (this._ownGround?.ready ? Number(this._ownGround.heightAt(lngLat)) || 0 : 0) };
  }
  /** Landmark models first; the nearer surface wins (vector-map.js inspectBuilding). Viewport px. */
  private surfaceAt(x: number, y: number): any {
    const vp = this.host.viewport();
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
    const generic = this._threeBuildings?.inspectAtScreen?.(x, y, vp.width, vp.height) ?? null;
    const tiles = (this as any)._tileBuildings?.inspectAtScreen?.(x, y, vp.width, vp.height) ?? null;
    const base = tiles && (!generic || tiles.depth < generic.depth) ? tiles : generic;
    return this.extras.pick(x, y, vp.width, vp.height, base);
  }
  /** A ground point on screen, viewport px, lifted with the own ground as `projectWorld` lifts it. */
  private anchorOnScreen(lngLat: [number, number]): [number, number] {
    const p = this.camera.project(lngLat);
    const lift = this._ownGround?.ready ? this._ownGround.screenLift(lngLat) : null;
    if (!lift) return [p.x, p.y];
    const vp = this.host.viewport();
    return [p.x + lift[0] / 2 * vp.width, p.y - lift[1] / 2 * vp.height];
  }

  // ---- vehicles ----
  setPlayerBike(player: any, loader: LoaderFrame, visible: boolean, zoomScale = 1): void {
    if (player) { this.riderAngle = Number.isFinite(player.angle) ? player.angle : null; this.coverLoader = loader; }
    const bike = this._playerBike;
    if (!bike || !player || !loader) return;
    const lngLat = worldToLngLat(player.x, player.y, loader);
    const surface = this.riderSurface();
    if (surface && visible) {
      const pose = surface.riderPose(lngLat, player.angle, bike.surfaceContactOffsets?.());
      bike.setSurfacePose?.(this.easeRiderSurface(pose.heightM) + 0.22, pose.pitch);
    }
    this.bikeHudShow = visible;
    const cam = this.cameraMap.camera;
    const frame = cam.frame();
    const bikePos = cam.enuOf(lngLat[0], lngLat[1], Number.isFinite(bike.altitudeM) ? bike.altitudeM : 0.22);
    const viewDistanceM = Math.hypot(
      bikePos[0] - frame.eye[0],
      bikePos[1] - frame.eye[1],
      bikePos[2] - frame.eye[2],
    );
    bike.zoomScale = this.followBack != null ? BIKE_REAL_SCALE : bikeViewDistanceScale(viewDistanceM, frame.focal, zoomScale) * (this.above ? ABOVE_BIKE_SCALE : 1);
    bike.update(lngLat, player.angle, visible && !this.riderHidden, player.steerInput || 0, player.distancePx || 0);
  }
  /** The rider's own vehicle is not drawn: the eye is on it (first person, or a wall has pushed the follow view that close). */
  private get riderHidden(): boolean { return this.fpsDrawn && (this.followBack ?? 0) < FOLLOW_HIDE_RIDER_M; }
  setPlayerBoat(player: any, loader: LoaderFrame, visible: boolean, zoomScale = 1): void {
    this.boatHudShow = visible;
    const boat = this._playerBoat;
    if (!boat || !player || !loader) return;
    boat.zoomScale = this.followBack != null ? 1 : this.above ? ABOVE_BOAT_SCALE : zoomScale;
    const lngLat = worldToLngLat(player.x, player.y, loader);
    const surface = this.riderSurface();
    if (surface && visible && boat.setAltitude) boat.setAltitude(this.easeRiderSurface(surface.waterLevelAt ? surface.waterLevelAt(lngLat) : surface.waterLevelM()) + 0.22);
    // First person (feedback 16a38443): the eye sits inside the hull, whose walls filled the view; drawn only from outside.
    boat.update(lngLat, player.angle, visible && !this.riderHidden, player.steerInput || 0);
  }
  setPlayerFerry(player: any, loader: LoaderFrame, visible: boolean, zoomScale = 1): void {
    const ferry = this._playerFerry;
    if (!ferry || !player || !loader) return;
    ferry.zoomScale = this.followBack != null || this.above ? 1 : zoomScale;
    const lngLat = worldToLngLat(player.x, player.y, loader);
    const surface = this.riderSurface();
    // Only while drawn: the water test ran every frame of every ride for a hidden ferry (#129); `update` below shows it.
    if (visible) ferry.setAltitude?.(surface ? surface.waterLevelAt(lngLat) + 0.22 : 0.22);
    ferry.update(lngLat, player.angle, visible && !this.riderHidden);
  }
  setPlayerTransit(player: any, loader: LoaderFrame, visible: boolean, underground = false, zoomScale = 1): void {
    this.transitShow = visible;
    const tram = this._playerTransit;
    if (!tram || !player || !loader) return;
    tram.zoomScale = zoomScale;
    const lngLat = worldToLngLat(player.x, player.y, loader);
    if (tram.setAltitude) {
      const ground = !underground && visible && this.riderSurface() ? this.easeRiderSurface(this._ownGround.heightAt(lngLat)) : 0;
      tram.setAltitude(underground ? -9 : ground + 0.22);
    }
    tram.update(lngLat, player.angle, visible);
  }
  playerScreenBox(kind: 'bike' | 'boat' | 'ferry' | 'transit'): any {
    const v = { bike: this._playerBike, boat: this._playerBoat, ferry: this._playerFerry, transit: this._playerTransit }[kind];
    return v && v.ready && v.visible ? v.screenBox || null : null;
  }
  isPlayerBikeReady(): boolean { return !!this._playerBike?.ready; }
  isPlayerBoatReady(): boolean { return !!this._playerBoat?.ready; }
  isPlayerFerryReady(): boolean { return !!this._playerFerry?.ready; }
  isPlayerTransitReady(): boolean { return !!this._playerTransit?.ready; }

  // ---- route and question street: draped on the own ground (routeRibbon) ----
  ownGroundDrapesOverlays(): boolean { return !!this._ownGround?.drapesOverlays?.(); }
  /** What `camera.whenIdle()` is still waiting on (engine/settle.ts); [] when the view is settled. */
  pendingWork(): string[] { return this.cameraMap.pendingWork(); }
  ownGroundStatus(): Record<string, unknown> { return this._ownGround ? this._ownGround.status() : { enabled: true, ready: false }; }
  elevationStatus(): Record<string, unknown> { return this.ownGroundStatus(); }

  setRoute(routePath: readonly { x: number; y: number }[] | null, loader: LoaderFrame, visible: boolean): void {
    if (!loader || loader._lastCenterLat == null) return;
    // The buildings' route-ahead prefetch (#217) follows the planned route whether or not its line is shown (the line
    // is an aid the player pays for; most rides hide it).
    if (routePath !== this.buildingsRouteRef) {
      this.buildingsRouteRef = routePath;
      this.buildingsRoute = routePath && routePath.length > 1 ? routePath.map(p => worldToLngLat(p.x, p.y, loader)) : null;
      this._threeBuildings?.setRoute?.(this.buildingsRoute);
    }
    if (routePath !== this.coverRouteSource) {
      this.coverRouteSource = routePath;
      this.coverRouteCoords = routePath && routePath.length >= 2 ? routePath.map(p => worldToLngLat(p.x, p.y, loader)) : null;
    }
    if (!visible || !routePath || routePath.length < 2) { if (this.ownGroundState.route) this.groundRoute(null); this.routeRef = null; return; }
    if (this.routeRef === routePath && this.ownGroundState.route) return;
    this.routeRef = routePath;
    this.groundRoute(routePath.map(p => worldToLngLat(p.x, p.y, loader)));
  }
  private groundRoute(coords: [number, number][] | null): void { this.ownGroundState.route = coords; this._ownGround?.setRoute(coords); }
  /** The painted arrow before the next crossing (roadArrow.ts): a new shape only when its version changes. */
  setRoadArrow(view: RoadArrowView | null, loader: LoaderFrame): void {
    if (!loader || loader._lastCenterLat == null || !this._ownGround?.setRoadArrow) return;
    if (!view) { if (this.roadArrowVersion >= 0) { this.roadArrowVersion = -1; this._ownGround.setRoadArrow(null); } return; }
    if (view.version !== this.roadArrowVersion) {
      this.roadArrowVersion = view.version;
      this._ownGround.setRoadArrow(view.paths.map(path => path.map(p => worldToLngLat(p.x, p.y, loader))));
    }
    this._ownGround.fadeRoadArrow(view.opacity, this.camView === 'chase' ? ROAD_ARROW_GHOST : 0);
  }
  private roadArrowVersion = -1;
  private buildingsRouteRef: unknown = null;
  private buildingsRoute: [number, number][] | null = null;

  setStreetHighlights(track: any, loader: LoaderFrame, _learned: Set<string>, activeName: string, activeSegmentIndex: number, routePath: unknown = null, showDestination = true): void {
    if (track && loader) { this.coverTrack = track; this.coverLoader = loader; }
    if (!showDestination && (this.destinationKey !== '' || this.ownGroundState.destination)) {
      this.destinationKey = '';
      this.ownGroundState.destination = null;
      this._ownGround?.setDestination(null);
    }
    if (!this.ready || !track || !loader) return;
    const key = `${activeName || ''}:${activeSegmentIndex}`;
    if (key !== this.activeStreetKey || routePath !== this.activeStreetRoute) {
      this.activeStreetKey = key;
      this.activeStreetRoute = routePath;
      const streets = W().CanalRecallStreets;
      const ridden = track.segments[activeSegmentIndex];
      const connected = activeName && ridden && ridden.name === activeName ? (track.getConnectedNamedSegments ? track.getConnectedNamedSegments(activeSegmentIndex) : [ridden]) : [];
      const seed = streets?.seedNearestRoute ? streets.seedNearestRoute(connected, ridden, routePath) : ridden;
      const paths = streets?.collapseParallelFragments ? streets.collapseParallelFragments(connected, seed) : connected.map((s: any) => s.points).filter((p: any) => p && p.length > 1);
      const chains = streets?.stitchOverlayPaths ? streets.stitchOverlayPaths(paths) : paths;
      const lines = chains.map((pts: any[]) => pts.map(p => worldToLngLat(p.x, p.y, loader)));
      // The draped highlight is centreline geometry only; the ground never draws a name.
      this.ownGroundState.highlight = lines.length ? lines : null;
      this._ownGround?.setHighlight(this.ownGroundState.highlight);
    }
    const finish = showDestination && track.isOpenTrack && track.finishPoint;
    const destination = finish ? worldToLngLat(finish.x, finish.y, loader) : null;
    const dkey = destination ? destination.map(v => v.toFixed(7)).join(',') : '';
    if (dkey !== this.destinationKey) { this.destinationKey = dkey; this.ownGroundState.destination = destination; this._ownGround?.setDestination(destination); }
  }

  // ---- content the game hands over ----
  /**
   * The buildings layer keeps its own packed street segments; the raw OSM ways are held only until it exists to take
   * them (24.7 MB on the ride-start heap when kept for the session, #130).
   */
  setStreetFronts(ways: unknown): void {
    if (this._threeBuildings) { this._threeBuildings.setStreets?.(ways); this.streetFronts = null; }
    else this.streetFronts = ways;
  }
  /** Per source, as vector-map.js (spoilerSources.ts: the track's names used to replace the extract's at every route start). */
  setSpoilerNames(names: string[], source = 'extract'): void {
    this.spoilerNames = this.spoilerSourcesOn ? this.spoilerSources.set(names, source) : (names || []);
  }
  private readonly spoilerSources = new SpoilerSources();
  /** `?spoilerSources=0`: the last list wins (the old behaviour). */
  private readonly spoilerSourcesOn = flag('spoilerSources', '__canalRecallSpoilerSources', true);
  _spoils(name: string): boolean { return !!name && this.spoilerNames.includes(name); }
  setMeasuredColoursOnly(on: boolean): void { this.measuredColoursOnly = !!on; this.extras.syncEnabled(); }
  /**
   * The building look: always 'photo' since 2026-11-29 (#405, every player sees the same view). Feedback notes record
   * it (feedback/browser.ts); there is no setter, no Settings row, no B key and no `?buildings3d=` look.
   */
  buildingLook(): 'photo' { return 'photo'; }
  /** The streamed buildings' features (context-restore compares them across a restore). */
  _tileFeatures: unknown[] = [];
  applyTheme(theme: string): void {
    this.theme = theme || 'clean';
    const body = W().document?.body;
    body?.classList.remove('theme-8bit', 'theme-16bit', 'theme-psx', 'theme-cyberpunk');
    if (this.theme !== 'clean') body?.classList.add(`theme-${this.theme}`);
    // Palette themes as material parameters (themePalette.ts): the overview's flat materials and the trees.
    this._overview?.setTheme(this.theme);
    this.extras?.setTheme(this.theme);
    this.host.triggerRepaint();
  }
  toggleLabels(): boolean { this._labelsVisible = !this._labelsVisible; this.host.triggerRepaint(); return this._labelsVisible; }
  setLabelsVisible(v: boolean): void { this._labelsVisible = !!v; this.host.triggerRepaint(); }
  setQuizQuietMap(quiet: boolean): void { if (this.quizQuiet !== !!quiet) { this.quizQuiet = !!quiet; this.host.triggerRepaint(); } }
  setSpoilersSuspended(suspended: boolean): void { this.spoilersSuspended = !!suspended; }

  /** The card's landmark: its building(s) lit through the facades, and the marker (look/highlightMarker.ts). */
  setActiveLandmark(landmark: any): void {
    this.activeLandmark = landmark || null;
    // A shop lights only its own front: no building, no pavement ring, no beacon.
    if (landmark?.front) {
      this.extras.setActiveLandmark(null);
      this.landmarkHighlight.apply([], null, { owner: this._threeBuildings, setHighlighted: (lit, focus) => this._threeBuildings?.setHighlighted?.(lit, focus), footprint: () => null, marker: () => {} });
      const eye = this.cameraMap.camera.eye(), { wall, heightM } = landmark.front;
      this._highlightMarker?.set({ lngLat: [(wall[0] + wall[2]) / 2, (wall[1] + wall[3]) / 2], front: { wall, heightM, from: [eye.lng, eye.lat] } });
      this.host.triggerRepaint();
      return;
    }
    const { modelLit, detailed } = this.extras.setActiveLandmark(landmark);
    let ids: string[] = [];
    if (landmark && Array.isArray(landmark.buildingIds) && landmark.buildingIds.length) ids = landmark.buildingIds.map(String);
    else if (landmark?.featureTarget?.id != null) ids = [String(landmark.featureTarget.id)];
    else if (landmark && Array.isArray(landmark.lngLat) && this._completeCity?.buildingForLandmark) {
      const id = this._completeCity.buildingForLandmark({ lng: landmark.lngLat[0], lat: landmark.lngLat[1] });
      if (id) ids = [String(id)];
    }
    if (!ids.length && landmark && Array.isArray(landmark.lngLat) && this._threeBuildings?.boatForLandmark) {
      const boat = this._threeBuildings.boatForLandmark(landmark.lngLat, landmark.type);
      if (boat) ids = [String(boat)];
    }
    // Detailed tiles light their own mesh; the streamed prisms stay plain.
    if (detailed) ids = [];
    // By value: relight() and the game re-send the same landmark (engine/landmarkHighlight.ts). A landmark model
    // lighting it (`modelLit`) still gets the marker, so it does not change what is sent.
    void modelLit;
    const tb = this._threeBuildings;
    const sent = this.landmarkHighlight.apply(ids, landmark && Array.isArray(landmark.lngLat) ? [landmark.lngLat[0], landmark.lngLat[1]] : null, {
      owner: tb,
      setHighlighted: (lit, focus) => tb?.setHighlighted?.(lit, focus),
      footprint: lit => tb?.highlightFootprint?.(lit) || null,
      marker: focus => this._highlightMarker?.set(focus),
    });
    if (sent) this.host.triggerRepaint();
  }

  /** Prominent extract landmarks as POI labels, and the neighbourhood boundaries as lines (vector-map.js setPlaces). */
  setPlaces(landmarks: any[], boundaries: any[]): void {
    this.placePois = (landmarks || []).filter(item => item.center && (item.manualPoi || item.nativeKitPoi || (item.prominenceScore || 0) >= 220))
      .map(item => ({ id: String(item.id), text: item.name, aliases: placeAliases(item), kind: 'poi' as const, priority: 5000 + (item.prominenceScore || 0), lngLat: landmarkLabelPoint(String(item.id), item.center), minZoom: 15, aerial: true }));
    this.pushPois();
    const lines: LngLatLine[] = [];
    for (const b of (boundaries || []).filter(item => item.kind === 'neighbourhood' && item.geometry)) {
      for (const polygon of b.geometry) { const ring = polygon[0]; if (ring && ring.length >= 3) lines.push(ring.map(([lat, lng]: [number, number]) => [lng, lat] as [number, number])); }
    }
    this._lines.hoods.set([{ lines, style: { color: '#8B5CF6', width: [[13, 1], [18, 2.5]], minZoom: 13, maxZoom: NEIGHBOURHOOD_LINES_MAX_ZOOM, opacity: 0.48 } }]);
  }
  setBrandedPois(pois: any[]): void {
    // Thinned like vector-map.js (thinOrientationPois): only the best cue per patch of ground.
    const thin = W().CanalRecallOrientationPois?.thinOrientationPois;
    const safe = (pois || []).filter(p => p && p.name && Array.isArray(p.center));
    this.brandedPois = (thin ? thin(safe) : safe)
      .map((p: any) => ({ id: `brand:${p.id}`, text: p.name, kind: 'poi' as const, priority: 3000 + (p.orientationScore || 0), lngLat: [p.center[1], p.center[0]] as [number, number], minZoom: 16.5 }));
    this.pushPois();
  }

  /** The just-answered name, on the road ahead of the rider (streetOverlayStyle pointsAheadOnChains). */
  setAnsweredStreetName(track: any, loader: LoaderFrame, stamp: { name: string; label?: string; segmentIndex: number; correct: boolean } | null, rider: any = null): void {
    if (!this.ready || !track || !loader) return;
    const key = stamp ? `${stamp.name}:${stamp.segmentIndex}:${stamp.correct}` : '';
    if (key === this.answeredKey) return;
    this.answeredKey = key;
    const streets = W().CanalRecallStreets;
    let points: any[] = [];
    if (stamp && rider && streets?.pointsAheadOnChains) {
      const ridden = track.segments[stamp.segmentIndex];
      const connected = ridden && ridden.name === stamp.name ? (track.getConnectedNamedSegments ? track.getConnectedNamedSegments(stamp.segmentIndex) : [ridden]) : [];
      const paths = streets.collapseParallelFragments ? streets.collapseParallelFragments(connected, ridden) : connected.map((s: any) => s.points);
      points = streets.pointsAheadOnChains(streets.stitchOverlayPaths ? streets.stitchOverlayPaths(paths) : paths, rider);
    }
    this._labels.setPoints('answered', points.map((p, i) => ({ id: `a${i}`, text: stamp!.label || stamp!.name, kind: 'street' as const, priority: 10 - i, lngLat: worldToLngLat(p.x, p.y, loader) })));
    this.host.triggerRepaint();
  }

  setFerryTerminals(track: any, loader: LoaderFrame): void {
    if (!this.ready || !track || !loader) return;
    // A stop named after the street under question drops its name until the answer (2026-12-22, stop Buiksloterweg).
    const withheld = cardWithheldNames(W().canalRecallGame ?? {}), withheldKey = withheld.join('\u0000');
    if (this.ferryTrack === track && this.ferryWithheld === withheldKey) return;
    this.ferryTrack = track;
    this.ferryWithheld = withheldKey;
    const terminals = new Map<string, any>();
    for (const segment of track.segments) if (segment.ferryLink) for (const t of [segment.ferryLink.from, segment.ferryLink.to]) terminals.set(t.id, t);
    const merge = W().CanalRecallFerry?.terminalLabels;
    const list = merge ? merge([...terminals.values()], 150 * 3) : [...terminals.values()];
    this._labels.setPoints('ferry', list.map((t: any, i: number) => ({ id: `f${i}`, text: withheld.length && textSpoils(t.name, withheld) ? '⛴' : `${t.name} ⛴`, kind: 'poi' as const, priority: 100, lngLat: worldToLngLat(t.x, t.y, loader) })));
  }

  setCycleTracks(ways: unknown[]): void {
    const lib = W().CanalRecallOrientationPois;
    const fc = lib?.cycleTrackFeatures ? lib.cycleTrackFeatures(ways || []) : null;
    const lines: LngLatLine[] = (fc?.features ?? []).filter((f: any) => f.geometry?.type === 'LineString').map((f: any) => f.geometry.coordinates);
    // Street level: the own ground draws every cycle path as red surface (BGT fietspad), and this map line is a flat
    // OSM centreline drawn at a fixed 0.15 m over relief it does not follow, so it read as a thin "floating red line"
    // across kerbs and lawns (feedback b18e9fc8, Concertgebouwplein, chase view at zoom 20.4). `?cycleLinesNear=1`
    // keeps it at every zoom, as before.
    const maxZoom = this.cycleLinesNear ? undefined : CYCLE_LINES_MAX_ZOOM;
    this._lines.cycle.set([{ lines, style: { color: lib?.CYCLE_TRACK_COLOUR || '#c0392b', width: [[12, 1], [15, 2], [18, 5]], minZoom: 12, maxZoom, opacity: typeof lib?.CYCLE_TRACK_OPACITY === 'number' ? lib.CYCLE_TRACK_OPACITY : 0.85 } }]);
  }

  setTransitNetwork(load: any, visible: boolean): void {
    const Transit = W().CanalRecallTransit;
    const byColour = new Map<string, LngLatLine[]>();
    if (visible && load?.ways?.length) {
      for (const way of load.ways) {
        if (!way.nodes || way.nodes.length < 2) continue;
        const meta = load.featureMeta && way.tags?.name ? load.featureMeta.get(way.tags.name) : null;
        const line = { name: way.tags?.name || way.id || 'line', mode: way.highway || meta?.mode || 'tram', color: meta?.color, coordinates: way.nodes.map((n: any) => [n.lon, n.lat]) };
        const fc = Transit?.transitOverlayCollection ? Transit.transitOverlayCollection([line]) : { features: [{ properties: { color: line.color || '#E11D48' }, geometry: { type: 'LineString', coordinates: line.coordinates } }] };
        for (const f of fc.features) { if (f.geometry?.type !== 'LineString') continue; const c = f.properties?.color || '#E11D48'; const l = byColour.get(c); if (l) l.push(f.geometry.coordinates); else byColour.set(c, [f.geometry.coordinates]); }
      }
    }
    this._lines.transit.set([...byColour].map(([color, lines]) => ({ lines, style: { color, width: [[11, 1.5], [15, 3], [18, 6]], opacity: 0.85 } })));
  }

  /**
   * The engine owns the loop: game.js hands its per-frame update/render as `frame`, and the driving model's fixed
   * substep as `tick` (CanalRecallUi.stepSteer at `loopStep` seconds), instead of its own requestAnimationFrame.
   */
  setLoop(sim: FrameSimulation | null): void { this.host.setSimulation(sim); }
  get loopStep(): number { return this.host.clock.dt; }
  setTreesVisible(visible: boolean): void { this.extras.setTreesVisible(visible); }
  setDetailedBuildingsVisible(visible: boolean): void { this.extras.setDetailedVisible(visible); }
  /** The flat 2D tree layer's data: the inventory trees load their own (inventory-trees-source.js). */
  setTrees(): void {}
  // Not under the flag (UNIMPLEMENTED): a no-op so the game runs.
}

/** Found numbers, by name: they are `const` in constants.js, and the indirect eval compiled a script per call, several a frame (#129). */
const GLOBAL_NUMS = new Map<string, number>();
function globalNum(name: string, fallback: number): number {
  const known = GLOBAL_NUMS.get(name);
  if (known !== undefined) return known;
  try {
    // Top-level `const` in constants.js is a global lexical binding, not a window property.
    const v = (0, eval)(`typeof ${name} === 'number' ? ${name} : undefined`);
    if (typeof v === 'number') { GLOBAL_NUMS.set(name, v); return v; }
    return fallback;
  } catch (_) { return fallback; }
}
