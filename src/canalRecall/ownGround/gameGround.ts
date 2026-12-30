// The own ground in the game's riding view (`?ownGround=1`, implies
// `?sharedFrame=1`). docs/research/own-ground-20261009.md, "what remains".
//
// - Streaming: elevation-v1 1 km cells around the rider, built in the ground
//   worker (groundWorker.ts), LOD 0 within NEAR_M of the rider's cell edge,
//   LOD 1 to RADIUS_M, evicted beyond; installed one cell per frame.
// - Detail (CANAL-RECALL-7, touch devices): a cell beyond the rider's own and
//   its neighbours builds at `touch` detail (groundCell CellDetail): coarser
//   drapes, no bollards or park furniture, the same footprints. A cell that
//   becomes near again rebuilds at `full` through the ordinary LOD swap. Desktop
//   is always `full`; the level comes from `pointer: coarse`, and
//   `?groundDetail=full|touch` / `?groundNear=block|cell|all` override it.
// - Touch ring and tiles (CANAL-RECALL-7, 2026-10-29): a touch device fits the
//   resident ring to its own viewport plus a speed margin ahead (residency.ts,
//   `?groundRing=steps|view`) and cuts each heavy layer of a cell into 3×3
//   tiles that three.js frustum-culls (cellTiles.ts, `?groundTiles=1..4`).
//   iPad Westerkerk pitch 60: own-ground 875 k → ~320 k drawn triangles, the
//   picture unchanged. Desktop keeps the stepped ring and, since the same
//   day, also draws 3×3 tiles (desktop Westerkerk 1065 k → 466 k, identical).
// - Drawn as one participant of the shared three.js frame (order −10, under
//   the facades), lit and shadowed by its rig.
// - Overlays are draped ribbons on the same surface: the route line, the
//   question street's highlight (centreline geometry only, never a name),
//   and the destination's ground ring.
// - The riding surface (relief + measured decks) is also sampled here on the
//   main thread for the rider's pose and for model bases (buildings, trees,
//   landmarks), with the same data and frame the worker builds from.
// - The far ring (farRing.ts): from the air, when the view reaches past the
//   capped resident ring, 2 km blocks of flat-coloured land, water, green and
//   street bands out to FAR_MAX_M; a block's 1 km part hides while the
//   resident ring draws that cell.
//
// Renderer-agnostic on purpose: nothing here calls MapLibre. The shared frame
// supplies the camera; `GroundHost` is the thin adapter the page implements
// (repaint, hiding the basemap's own ground). THREE is injected.

import { PixelRelease } from '../rendererShared/pixelRelease';
import { shopBaseOn, shopFrontBase, type FrontPoints } from './shopBase.js';
import { RiderLevel, sameLevel } from './riderLevel.js';
import { groundFixFlags, groundFixOptions, groundTrialFlags, groundTrialOptions, trialOn } from './groundFixes.js';
import { railLightTone } from './railLight.js';
import { clampToDrawLimit, currentDrawLimit } from '../engine/drawLimit';
import { COVERED_GROUND_INSTALLS_PER_FRAME } from '../engine/startHold';
import { HIGH_ANISOTROPY, pageTextureParams } from '../look/texturePolicy.js';
import { farRailDrapeFlag, farRailFlag, installRailStripes, railMinPxFlag, railStripesFlag } from './railStripes.js';
import { GroundStore, httpFetchBytes, toLocal, fromLocal, WATER_Z, type ReliefTileLoader, type Rect } from './groundStore.js';
import { groundPatchFlag, patchRect } from './groundPatch.js';
import { BuildRetries, groundEarlyWorkersFlag, groundParallelInitFlag, groundRequeueFlag, railRetryFlag } from './groundResidency.js';
import { applyLocalToRdInto, readGroundTile } from './heightField.js';
import { baseChangedSince, takeBaseStamp, type BaseStamp } from './baseStamp.js';
import { poolReliefLoader } from './reliefDecode.js';
import { poolWorkerUrl, sharedWorkerPool } from '../engine/workerPool.js';
/** The page's worker pool runs the building worker bundle next to this one (engine/workerPool.ts). */
const POOL_WORKER_URL = typeof document !== 'undefined' ? poolWorkerUrl((document.currentScript as HTMLScriptElement | null)?.src ?? '') : '';
import { boundingSphereOf } from '../geometryBounds.js';
import { compileWithinBudget, precompileBudget, precompileStepDue } from '../rendererShared/compileBudget.js';
import { EXTRA_TONES, groundExtrasEnabled, motorSignsEnabled } from './groundExtras.js';
import { GROUND_LAYERS, PARK_RANK, type BuiltCell, type CellDetail, type GroundLayer } from './groundCell.js';
import { gpuMeshBytes, isCompact, type GpuMesh } from './compactMesh.js';
import { groundParticipant, GROUND_ORDER, ndcOf } from './sharedFrameGround.js';
import { footprintBase, frontBase, FRONT_OUT_M } from './placement.js';
import { levelRing } from './rowLevels.js';
import { modelBaseOf, modelRise } from './modelBases.js';
import { bridgeHouseSeat, bridgeHousesOn, pierMesh, ringArea, BRIDGE_HOUSE_MAX_AREA_M2, BRIDGE_HOUSE_BESIDE_M, type BridgeHouseSeat } from './bridgeHouses.js';
import { alignedAttribute } from '../rendererShared/alignedAttribute.js';
import { cutMesh, disposeTiles, setTileReach } from '../rendererShared/tiledGeometry.js';
import { cellTileGrid, type CellTile } from './cellTiles.js';
import { inTouchRing, inViewSector, residentRadius, TOUCH_SECTOR_KEEP_DEG, TOUCH_SECTOR_LOAD_DEG, TOUCH_SECTOR_STEP_DEG, touchAheadMarginM, touchResidentRadius, eyeOver, viewCornerReachM, viewFootprint, viewHalfAngleDeg, viewReachM, type ViewFootprint } from '../engine/worldStreamer.js';
import { anyPiece, piecesCover, piecesFor, piecesSpare, pieceTileGrid, PIECES_LOAD, PIECES_NEED, PIECES_SEEN, type Pieces } from './cellPieces.js';
import { farBlockCells, farBlocksWithin, farRadiusM, horizonReachM, FAR_KEEP_M, FAR_STEP_M, type BuiltFar } from './farRing.js';
import { LIFT, routeRibbon } from './streets.js';
import { ROAD_ARROW, roadArrowMesh } from './roadArrowMesh.js';
import { RouteCentre } from '../routing/routeCentre.js';
import { disc, emptyMesh, merge, type MeshArrays } from './drape.js';
import { riderPose as surfaceRiderPose, type HeightFn, type Vec2 } from './surface.js';
import { finishedFrom, finishedGroundFlag, groundSign } from './finishedGround.js';
import { GROUND_REST_MS, groundRestFlag, mayRest, REST_MESSAGE, restStore } from './groundRest.js';
import { poseHeight, type PoseIndex } from './groundV2Pose.js';
import { gardenTone, MEADOW_TONE, GROUND_LOOK_DEFAULT, groundPalette, isRoadLookId, roadLookTones, type GroundLook, type RoadLookId } from './groundLook.js';
import { asphaltGrain, herringboneBricks, KLINKER_TONES, klinkerJitter, klinkerToneFlag, klinkerTones } from './streetTextures.js';
import { SCANNED_SURFACES, fillScan, scanTexture, type ScannedSurfaceId, scanOn } from '../look/scannedSurfaces.js';
import { BRIDGE_TONES } from './bridgeKit.js';
import { bridgeSurface, CANAL_WATER, canalLookOn, canalSeconds, quaySurface, waterSurface } from './canalSurfaces.js';
import { copiesFrame, LIVELY_WATER, livelyWaterOn, livelyWaterSurface, rippleTexture } from './livelyWater.js';
import { CanalSeen, SEEN_EVERY } from './canalSeen.js';
import { QUAY } from './water.js';
import { GRASS_M, GRASS_MEAN, grassPixels } from './grassTexture.js';
import { paintNoise } from './groundNoise.js';
import { FLAT_GROUND_GAIN, keepsLift, litGain } from './groundLight.js';
import { lightLookFrom } from '../rendererShared/livelyLight.js';
import { SETT_SCAN, settScan } from '../look/settScan.js';
import { SLAB_SCAN, slabScan, TILE_SCAN, tileScan } from '../look/tileScan.js';
import { bayLinesFlag, pavingLooksFlag } from '../paving/load.js';
import { roadsFirstFlag, standInAsks, standInFate, sinkBoxes, standInWorker, STAND_IN_IN_FLIGHT, STAND_IN_SINK_M } from './roadsFirst.js';
import { RAIL_STRIPE, RAIL_TONES, railStripes, SLEEPER_TILE_M } from './railTracks.js';
import { OverviewBlend, presenceOf, transitionOn } from '../overviewTransition/blend.js';
import { groundPrefetchFlag, prefetchStep, PREFETCH_MAX_MS, PREFETCH_POLL_MS, type StartView } from './groundPrefetch.js';
import { defaultGroundWorkers, FOCUS_RANK_BASE, AFFINITY_WINDOW, dispatchTier, groundWorkersFlag, inFocusBlock, nextDispatch, PULL_DEPTH, repeatedLoad, sharedNeighbours } from './groundWorkers.js';
import { cutClone, fadeClone, groundProgram, type GroundMarking, type SurfaceEdit, sinkInBoxes, SINK_BOXES } from './groundMaterial.js';
import { MARKING_FADE_STRENGTH } from '../look/markingFade.js';
import { flatLayerTones, toneRgb, VERTEX_TOP_TONES } from '../overviewTiles/layerColours.js';
import { MotionEstimate, aheadRankXY, lookAheadEnabled } from '../streamingLookAhead.js';
import { hitchBegin, hitchEnd, hitchMark } from '../engine/hitchRecorder.js';
import { uploadCoordinator } from '../engine/uploadCoordinator.js';

export interface GroundHost {
  /** Ask for another frame. */
  repaint(): void;
  /** Hide (true) or restore (false) the basemap's own ground fills and lines. */
  setBasemapGroundHidden(hidden: boolean): void;
  /** The camera's pose now (groundPrefetch.ts): followed until the game's first `update`, so the start builds during the hold. */
  startView?(): StartView | null;
  /** The world is covered (the game's loading screen): an arriving cell installs without its dissolve, several a frame. */
  covered?(): boolean;
}

export interface OwnGroundOptions {
  workerUrl: string;
  /** Ground workers building cells side by side (groundWorkers.ts; `?groundWorkers=` else 3 on desktop (2 for a repeated load), 1 on touch; 0 = that default). */
  workers?: number;
  /** Resident radius from the rider to a cell's nearest edge, metres. */
  radiusM?: number;
  /** Largest resident radius from the air (zoomed out), metres: the radius grows from `radiusM` as the view reaches further (residency.ts viewReachM). */
  aerialRadiusM?: number;
  /** Arrival dissolve of a new cell, ms (0 = pop in). */
  fadeMs?: number;
  /** LOD 0 within this distance of a cell's nearest edge. */
  nearM?: number;
  /** Below this map zoom the ground is not drawn (overview, minimap: flat cartography). */
  minZoom?: number;
  /** Park surfaces and furniture from parks-v1 (default on; `?parks=0` or `window.__canalRecallParks = false` turns them off). */
  parks?: boolean;
  /** Railway tracks from rail-v1 (railTracks.ts; default on; `?rails=0` or `window.__canalRecallRails = false` turns them off). */
  rails?: boolean;
  /** The far ring beyond the resident cells from the air (default on). */
  far?: boolean;
  /**
   * Free each vertex/index array once three has uploaded it (default off; the
   * ride turns it on for phones). A resident cell's typed arrays (~12 MB) lived
   * on beside their GPU copy; only `layersAt`, a diagnostics walk, reads them.
   */
  releaseArrays?: boolean;
  /**
   * Draw the cut layers through their tiles only and drop the whole-mesh index (phones). Defaults to
   * `releaseArrays`; `?engine=own` on desktop releases the arrays but keeps the whole draw (spans there rewrite the
   * index once before upload and need no CPU copy after it).
   */
  tilesOnly?: boolean;
  /** Ground palette (groundLook.ts; GROUND_LOOK_DEFAULT unless given). Colour only. */
  groundLook?: GroundLook;
  /** The surveyed road partition from roads-v1 (roadSurfaces.ts). On by default (2026-10-16); `?roads=0` draws the OSM bands. */
  roads?: boolean;
  /**
   * The overview → city blend (overviewTransition/blend.ts; default on, `?transition=0` off): the ground dissolves in
   * from zoom 14 to 15.6 instead of appearing at `minZoom`.
   */
  transition?: boolean;
  /**
   * Far cells' detail level (default: from the device, `detailFlag()` above). `touch` builds every resident cell the
   * rider is not in (or beside) at the coarse level; `full` builds the desktop city everywhere. Display only.
   */
  detail?: CellDetail;
  /**
   * Which cells keep `full` detail on a touch device (default: from the page, `groundNearFlag()` above): the rider's
   * cell and its 8 neighbours, the rider's cell alone, or none.
   */
  groundNear?: 'block' | 'cell' | 'all';
  /**
   * How the resident ring follows the view (default: from the page, `groundRingFlag()` below). `steps` is the desktop
   * rule (a 900 px view, 400 m steps). `view` fits the ring to this device's viewport (its farthest visible corner,
   * 100 m steps) and reaches further only ahead of a moving rider (residency.ts, CANAL-RECALL-7). Display only.
   */
  ring?: 'steps' | 'view';
  /**
   * Cut each heavy layer of a cell into `tiles`×`tiles` sub-meshes so the ones off screen are culled (cellTiles.ts;
   * default: from the page, `groundTilesFlag()` below, 3; 1 = one mesh per layer). Display only.
   */
  tiles?: number;
  /** Tiles per side for a LOD 0, full-detail cell (cellTiles.ts cellTileGrid; default `groundNearTilesFlag()`, 6). */
  nearTiles?: number;
  /**
   * New programs the ground warm-up links per frame (rendererShared/compileBudget.ts; default: from the page,
   * `precompileBudget()`: 2 on a touch device, `Infinity` = all in the first frame on a desktop). CANAL-RECALL-7/-N.
   */
  precompilePerFrame?: number;
}

/**
 * Cell tiles per side: 3×3 on every device. Touch since 2026-10-29 (#100); desktop since the same day, after the
 * in-page before/after (scripts/gpu-load-ipad.mjs RETILE) came out pixel-identical at the Westerkerk, Damrak, Dam and
 * Leidseplein with drawn ground triangles 1.04–1.44 M → 0.35–0.47 M. `?groundTiles=1..4` (or
 * `window.__canalRecallGroundTiles`) overrides it; `?groundTiles=1` is the one-mesh-per-layer opt-out.
 */
/**
 * Tiles per side for a cell built at LOD 0 and full detail (cellTiles.ts cellTileGrid): 6, so the rider's own cell on
 * a touch device (its 1 km of kerbs, paving and bollards was ~190 k of ~285 k ground triangles per iPad frame, #129)
 * draws only the sixth-of-a-cell strips on screen. Pure culling: same pixels. `?groundNearTiles=1..8` (or
 * `window.__canalRecallGroundNearTiles`) overrides it; `?groundNearTiles=3` is the old grid (the A/B).
 */
export const NEAR_CELL_TILES = 6;
export function groundNearTilesFlag(): number {
  const g = globalThis as { __canalRecallGroundNearTiles?: number | string; location?: { search?: string } };
  const asked = Number(g.__canalRecallGroundNearTiles ?? (g.location?.search ? new URLSearchParams(g.location.search).get('groundNearTiles') : NaN));
  if (Number.isInteger(asked) && asked >= 1 && asked <= 8) return asked;
  return NEAR_CELL_TILES;
}

/**
 * Small raised detail of the full-detail cell drawn only near the rider (#129): kerbs and bollards ~150 m off are a
 * pixel or less at ride zoom, yet were a fifth of the ground triangles drawn. Tiles wholly beyond `REACH_M` (+25 m
 * hysteresis) of the rider are not drawn. `?groundReach=0` (or `window.__canalRecallGroundReach = 0`) turns it off;
 * `?groundReach=<m>` moves it.
 */
export const REACH_LAYERS: ReadonlySet<string> = new Set(['kerb', 'bollard']);
export const REACH_M = 150;
export function groundReachFlag(): number {
  const g = globalThis as { __canalRecallGroundReach?: number | string; location?: { search?: string } };
  const raw = g.__canalRecallGroundReach ?? (g.location?.search ? new URLSearchParams(g.location.search).get('groundReach') : null);
  // A query without the key gives null, and Number(null) is 0 (off): only an explicit value counts.
  const asked = raw === null || raw === undefined || raw === '' ? NaN : Number(raw);
  if (Number.isFinite(asked) && asked >= 0) return asked;
  return REACH_M;
}

function groundTilesFlag(): number {
  const g = globalThis as { __canalRecallGroundTiles?: number | string; matchMedia?: (query: string) => { matches: boolean }; location?: { search?: string } };
  const asked = Number(g.__canalRecallGroundTiles ?? (g.location?.search ? new URLSearchParams(g.location.search).get('groundTiles') : NaN));
  if (Number.isInteger(asked) && asked >= 1 && asked <= 4) return asked;
  return CELL_TILES;
}

/**
 * The ring fit on this device: `view` on a touch device (the same `pointer: coarse` test as `detailFlag()`), `steps`
 * on a desktop, unchanged. `?groundRing=steps|view` (or `window.__canalRecallGroundRing`) overrides it.
 */
function groundRingFlag(): 'steps' | 'view' {
  const g = globalThis as { __canalRecallGroundRing?: string; matchMedia?: (query: string) => { matches: boolean }; location?: { search?: string } };
  const asked = g.__canalRecallGroundRing ?? (g.location?.search ? new URLSearchParams(g.location.search).get('groundRing') : null);
  if (asked === 'steps' || asked === 'view') return asked;
  return g.matchMedia?.('(pointer: coarse)')?.matches ? 'view' : 'steps';
}

/** The page's viewport in CSS pixels (the map canvas fills it), or the iPad landscape profile outside a page. */
function viewportPx(): [number, number] {
  const g = globalThis as { innerWidth?: number; innerHeight?: number };
  return g.innerWidth && g.innerHeight ? [g.innerWidth, g.innerHeight] : [1180, 734];
}

/**
 * bridgeGaps step 3, dry way decks over land (issue #178): off by default; `?dryWayDecks=1` or
 * `window.__canalRecallDryWayDecks = true` turns it on. `?dryWayDecks=registered` (or the window value 'registered',
 * lane viaduct-decks-20261217): only the bridge ways inside a reviewed crossing record's road deck, at its levels, with
 * the register's floor caps in the relief (registeredDecks.ts); David rides the named places before any default changes.
 */
export function dryWayDecksFlag(): boolean | 'registered' {
  const g = globalThis as { __canalRecallDryWayDecks?: boolean | 'registered'; location?: { search?: string } };
  if (typeof g.__canalRecallDryWayDecks === 'boolean' || g.__canalRecallDryWayDecks === 'registered') return g.__canalRecallDryWayDecks;
  const q = g.location?.search ?? '';
  return /[?&]dryWayDecks=registered\b/.test(q) ? 'registered' : /[?&]dryWayDecks=(1|true|on)\b/.test(q);
}
/** Deck spans where a street passes under a track off the bridges (railSpans.ts, lane rails-classb): on by default; `?railSpans=0` or `window.__canalRecallRailSpans = false` builds without them (the A/B at the Piet Kranenbergpad). */
export function railSpansFlag(): boolean {
  const g = globalThis as { __canalRecallRailSpans?: boolean; location?: { search?: string } };
  if (typeof g.__canalRecallRailSpans === 'boolean') return g.__canalRecallRailSpans;
  return !/[?&]railSpans=(0|false|off)\b/.test(g.location?.search ?? '');
}
/** Dry way decks for the bridge ways over a railway track (wayDecks.ts crossesTrack, lane rails-uncover): on by default; `?railDecks=0` or `window.__canalRecallRailDecks = false` is the before (the Radarweg bridge drew no deck). */
export function railDecksFlag(): boolean {
  const g = globalThis as { __canalRecallRailDecks?: boolean; location?: { search?: string } };
  if (typeof g.__canalRecallRailDecks === 'boolean') return g.__canalRecallRailDecks;
  return !/[?&]railDecks=(0|false|off)\b/.test(g.location?.search ?? '');
}
/** Ground extras (ground-extras-v1, groundExtras.ts; lane feedback-older-20261211): pitches, plaza walls, site fences. On by default; `?groundExtras=0` or `window.__canalRecallGroundExtras = false` draws none (the before). */
export function groundExtrasFlag(): boolean {
  const g = globalThis as { location?: { search?: string }; __canalRecallGroundExtras?: unknown };
  return groundExtrasEnabled(g.location?.search ?? '', g.__canalRecallGroundExtras);
}
/** G1 / G3 signs where roads closed to bikes begin (groundExtras.ts; feedback 3364e549); `?motorSigns=0` or `window.__canalRecallMotorSigns = false`: none. */
export function motorSignsFlag(): boolean {
  const g = globalThis as { location?: { search?: string }; __canalRecallMotorSigns?: unknown };
  return motorSignsEnabled(g.location?.search ?? '', g.__canalRecallMotorSigns);
}
/** Ground v2 (lane G2a #372): the baked surface (ground-v2/, groundV2Loader.ts) over the worker build; off by default; `?groundV2=1` or `window.__canalRecallGroundV2 = true` turns it on. */
/**
 * Ground v2 G2c (lane ground-v2-g2c-20261218): `?groundV2Zone=g2c` (with `?groundV2=1`) gives a file baked on the worker's
 * surface the smaller G2c own zone (groundV2Keep.ts v2OwnZone `workerSurface`). Off by default: the G2a zone stays, as the
 * top-down cover at 8 of 15 places measured holes and lowered or lifted tops with the G2c zone (docs/ground-v2.md).
 */
export function groundV2ZoneFlag(): 'g2c' | null {
  const g = globalThis as { location?: { search?: string } };
  return /[?&]groundV2Zone=g2c\b/.test(g.location?.search ?? '') ? 'g2c' : null;
}

export function groundV2Flag(): boolean {
  const g = globalThis as { __canalRecallGroundV2?: boolean; location?: { search?: string } };
  if (typeof g.__canalRecallGroundV2 === 'boolean') return g.__canalRecallGroundV2;
  return /[?&]groundV2=(1|true|on)\b/.test(g.location?.search ?? '');
}
/** BGT open ground (open-ground-v1, groundSurface.ts; lane open-ground-look 2026-11-10): on by default; `?openGround=0` or `window.__canalRecallOpenGround = false` draws it as the land again (the before). */
export function openGroundFlag(): boolean {
  const g = globalThis as { __canalRecallOpenGround?: boolean; location?: { search?: string } };
  if (typeof g.__canalRecallOpenGround === 'boolean') return g.__canalRecallOpenGround;
  return !/[?&]openGround=(0|false|off)\b/.test(g.location?.search ?? '');
}
/** Road surfaces carried across bridges (deckCarry.ts, lane R5-C1 issue #262): on by default; `?bridgeCarry=0` or `window.__canalRecallBridgeCarry = false` builds as before. */
function bridgeCarryFlag(): boolean {
  const g = globalThis as { __canalRecallBridgeCarry?: boolean; location?: { search?: string } };
  if (typeof g.__canalRecallBridgeCarry === 'boolean') return g.__canalRecallBridgeCarry;
  return !/[?&]bridgeCarry=(0|false|off)\b/.test(g.location?.search ?? '');
}
/** One red owner per junction mouth and the red on its own plane (lane R5-C1 issue #262): on by default; `?redDedupe=0` or `window.__canalRecallRedDedupe = false` restores. */
export function redDedupeFlag(): boolean {
  const g = globalThis as { __canalRecallRedDedupe?: boolean; location?: { search?: string } };
  if (typeof g.__canalRecallRedDedupe === 'boolean') return g.__canalRecallRedDedupe;
  return !/[?&]redDedupe=(0|false|off)\b/.test(g.location?.search ?? '');
}
/** Ground triangles clipped at the tunnel walls (tunnels.ts clipMeshAtCuts, R5-C2 #263): on by default; `?portalClip=0` or `window.__canalRecallPortalClip = false` restores the drape across the wall line. */
function portalClipFlag(): boolean {
  const g = globalThis as { __canalRecallPortalClip?: boolean; location?: { search?: string } };
  if (typeof g.__canalRecallPortalClip === 'boolean') return g.__canalRecallPortalClip;
  return !/[?&]portalClip=(0|false|off)\b/.test(g.location?.search ?? '');
}
/** The crossing register (crossings.ts, lane G3): reviewed records replace inferred cuts, portals and rail spans in their zones. Default ON since G3 round 2 (2026-11-12): the Carrascoplein zone is cut to the square and a level guard keeps a street-level track under a deck from becoming a span, so the Kimpoweg tram pin (check-rail-street kimpoweg-rails, user report #13) passes with it on; `?crossings=0` or `window.__canalRecallCrossings = false` restores the inference. */
export function crossingsFlag(): boolean {
  const g = globalThis as { __canalRecallCrossings?: boolean; location?: { search?: string } };
  if (typeof g.__canalRecallCrossings === 'boolean') return g.__canalRecallCrossings;
  return !/[?&]crossings=(0|false|off)\b/.test(g.location?.search ?? '');
}
/** The crossing register's covered passages (crossings.ts CrossingIndexOptions.coveredPassages, lane covered-passages-20261218 round 3): off by default, so those places draw as before the lane; `?coveredPassages=1` or `window.__canalRecallCoveredPassages = true` turns them on. */
/** The level model (levels step 2, groundStore `levels`): off by default; `?levels=1` or `window.__canalRecallLevels = true`. */
export function levelsFlag(): boolean {
  const g = globalThis as { __canalRecallLevels?: boolean; location?: { search?: string } };
  if (typeof g.__canalRecallLevels === 'boolean') return g.__canalRecallLevels;
  return /[?&]levels=(1|true|on)\b/.test(g.location?.search ?? '');
}
/** With `?levels=1`, the records' sloped levels held straight, untapered (groundStore `levelsHold`, FloorCap.held): `?levelsHold=1`. */
export function levelsHoldFlag(): boolean {
  const g = globalThis as { location?: { search?: string } };
  return /[?&]levelsHold=(1|true|on)\b/.test(g.location?.search ?? '');
}

/** With `?levels=1`, the smoothed carriageways (groundStore `levelsSmooth`): on since they are blended out over the decks' approaches (carriageSmooth.ts smoothFade, 2026-12-18); `?levelsSmooth=0` turns them off. */
export function levelsSmoothFlag(): boolean {
  const g = globalThis as { __canalRecallLevelsSmooth?: boolean; location?: { search?: string } };
  if (typeof g.__canalRecallLevelsSmooth === 'boolean') return g.__canalRecallLevelsSmooth;
  return !/[?&]levelsSmooth=(0|false|off)\b/.test(g.location?.search ?? '');
}
export function coveredPassagesFlag(): boolean {
  const g = globalThis as { __canalRecallCoveredPassages?: boolean; location?: { search?: string } };
  if (typeof g.__canalRecallCoveredPassages === 'boolean') return g.__canalRecallCoveredPassages;
  return /[?&]coveredPassages=(1|true|on)\b/.test(g.location?.search ?? '');
}
/** The portal clip across a tunnel mouth's end line and along the walls up to it (tunnels.ts PortalClipOptions.ends, #269): on by default; `?portalEnds=0` or `window.__canalRecallPortalEnds = false` restores R5-C2's clip. */
function portalEndsFlag(): boolean {
  const g = globalThis as { __canalRecallPortalEnds?: boolean; location?: { search?: string } };
  if (typeof g.__canalRecallPortalEnds === 'boolean') return g.__canalRecallPortalEnds;
  return !/[?&]portalEnds=(0|false|off)\b/.test(g.location?.search ?? '');
}
/** The water tests on the banded edge index (groundStore.ts bandedWaterTest, exact; lane R5-A #260 step 4): on by default; `?groundPlanShare=0` or `window.__canalRecallGroundPlanShare = false` restores the plain test. */
export function groundPlanShareFlag(): boolean {
  const g = globalThis as { __canalRecallGroundPlanShare?: boolean; location?: { search?: string } };
  if (typeof g.__canalRecallGroundPlanShare === 'boolean') return g.__canalRecallGroundPlanShare;
  return !/[?&]groundPlanShare=(0|false|off)\b/.test(g.location?.search ?? '');
}
/** Ground determinism (groundStore.ts `deterministic`, #260 follow-up): a cell's mesh does not depend on which cells its store prepared first; on by default; `?groundDeterministic=0` or `window.__canalRecallGroundDeterministic = false` restores first-arrival planning. */
export function groundDeterministicFlag(): boolean {
  const g = globalThis as { __canalRecallGroundDeterministic?: boolean; location?: { search?: string } };
  if (typeof g.__canalRecallGroundDeterministic === 'boolean') return g.__canalRecallGroundDeterministic;
  return !/[?&]groundDeterministic=(0|false|off)\b/.test(g.location?.search ?? '');
}
/** A long same-side wall gap in a tunnel ramp bridged where the bank carries on (tunnels.ts bridgeBankGaps, #270): on by default; `?rampGaps=0` or `window.__canalRecallRampGaps = false` restores the split ramp. */
function rampGapsFlag(): boolean {
  const g = globalThis as { __canalRecallRampGaps?: boolean; location?: { search?: string } };
  if (typeof g.__canalRecallRampGaps === 'boolean') return g.__canalRecallRampGaps;
  return !/[?&]rampGaps=(0|false|off)\b/.test(g.location?.search ?? '');
}
/** roads-v1 cells with the junction slivers merged (roadSlivers.ts, cell version 3, R5-C2 #263): on by default where the manifest publishes them; `?roadSlivers=0` or `window.__canalRecallRoadSlivers = false` reads the version-2 cells. */
function roadSliversFlag(): boolean {
  const g = globalThis as { __canalRecallRoadSlivers?: boolean; location?: { search?: string } };
  if (typeof g.__canalRecallRoadSlivers === 'boolean') return g.__canalRecallRoadSlivers;
  return !/[?&]roadSlivers=(0|false|off)\b/.test(g.location?.search ?? '');
}
/** Road surfaces across bridges without gaps (issue #178): on by default; `?bridgeGaps=0` or `window.__canalRecallBridgeGaps = false` builds the decks as before (the A/B). */
function bridgeGapsFlag(): boolean {
  const g = globalThis as { __canalRecallBridgeGaps?: boolean; location?: { search?: string } };
  if (typeof g.__canalRecallBridgeGaps === 'boolean') return g.__canalRecallBridgeGaps;
  return !/[?&]bridgeGaps=(0|false|off)\b/.test(g.location?.search ?? '');
}

/** The roads flag from the page: the BGT road surfaces are on by default since 2026-10-16 (user: "if BGT is the fix,
 *  then make it the default"); `?roads=0` or `window.__canalRecallRoads = false` draws the OSM bands. Cells without
 *  the roads-v1 extract keep the bands either way. */
function roadsFlag(): boolean {
  const g = globalThis as { __canalRecallRoads?: boolean; location?: { search?: string } };
  if (typeof g.__canalRecallRoads === 'boolean') return g.__canalRecallRoads;
  return !/[?&]roads=(0|false|off|bands)\b/.test(g.location?.search ?? '');
}

/**
 * Compact ground meshes (compactMesh.ts), on every device: desktop at the 22 road spots holds the same cells in half
 * the ground bytes (3,257 → 1,628 MB summed over 18 like-for-like spots) at the same frame time. `window.__canalRecallCompactGround = false` draws the float arrays (A/B).
 */
function compactFlag(): boolean {
  const g = globalThis as { __canalRecallCompactGround?: boolean };
  return g.__canalRecallCompactGround !== false;
}

/** The rails flag from the page: `?rails=0` or `window.__canalRecallRails = false` turns the railway tracks off. */
function railsFlag(): boolean {
  const g = globalThis as { __canalRecallRails?: boolean; location?: { search?: string } };
  if (g.__canalRecallRails === false) return false;
  return !/[?&]rails=0\b/.test(g.location?.search ?? '');
}

/**
 * The road look under review (lane road-look-continuity 2026-10-29, round 2): `?roadLook=A|B|C` (or
 * `window.__canalRecallRoadLook`) draws groundLook ROAD_LOOK_OPTIONS' tones, so the user can pick on the strip.
 * The user picked B on 2026-10-30 (issue #108), so B is the default; `?roadLook=round1` draws round 1's palette
 * (null) for before/after strips.
 */
export const ROAD_LOOK_DEFAULT: RoadLookId = 'B';
function roadLookFlag(): RoadLookId | null {
  const g = globalThis as { __canalRecallRoadLook?: string; location?: { search?: string } };
  const asked = g.__canalRecallRoadLook ?? (g.location?.search ? new URLSearchParams(g.location.search).get('roadLook') : null);
  if (asked === 'round1') return null;
  return isRoadLookId(asked) ? asked : ROAD_LOOK_DEFAULT;
}

/** The parks flag from the page: `?parks=0` or `window.__canalRecallParks = false` turns parks off. */
function parksFlag(): boolean {
  const g = globalThis as { __canalRecallParks?: boolean; location?: { search?: string } };
  if (g.__canalRecallParks === false) return false;
  return !/[?&]parks=0\b/.test(g.location?.search ?? '');
}

/**
 * The far cells' detail level on this device (CANAL-RECALL-7). A touch device (iPad, phone: `pointer: coarse`, the
 * test the page itself uses for the phone pixel ratio and the 400 m ground ring) builds the cells away from the rider
 * at `touch` detail; a desktop builds every cell at `full`, unchanged. `?groundDetail=full|touch` (or
 * `window.__canalRecallGroundDetail` before load) overrides it, so one machine can show both paths.
 */
function detailFlag(): CellDetail {
  const g = globalThis as { __canalRecallGroundDetail?: string; matchMedia?: (query: string) => { matches: boolean }; location?: { search?: string } };
  const asked = g.__canalRecallGroundDetail ?? (g.location?.search ? new URLSearchParams(g.location.search).get('groundDetail') : null);
  if (asked === 'full' || asked === 'touch') return asked;
  return g.matchMedia?.('(pointer: coarse)')?.matches ? 'touch' : 'full';
}

/**
 * Which cells a `touch` device still builds at `full` detail: `block` = the cell the rider is in and its 8
 * neighbours; `cell` = the rider's own cell only; `all` = none (every cell at the coarse level, a measurement value:
 * the floor a touch device can reach). `?groundNear=cell|all` (or `window.__canalRecallGroundNear`) is the A/B: on a
 * touch ride the resident ring is 400–800 m (six 1 km cells at the Westerkerk, all of them inside the block), so
 * `block` gives the far level nothing to build and `cell` is the one that measures the coarser city.
 */
function groundNearFlag(): 'block' | 'cell' | 'all' {
  const g = globalThis as { __canalRecallGroundNear?: string; location?: { search?: string } };
  const asked = g.__canalRecallGroundNear ?? (g.location?.search ? new URLSearchParams(g.location.search).get('groundNear') : null);
  // Default `cell` (2026-10-28): the 800 m touch ring fits inside the 3×3 block, so `block` coarsened nothing; the
  // rider's own cell at full detail looked identical at the Westerkerk and cut own-ground 18 % (CANAL-RECALL-7).
  return asked === 'block' || asked === 'all' ? asked : 'cell';
}

type LngLat = [number, number];

/** `fade`: a cell that just arrived dissolves in over FADE_MS (screen-door dither on per-cell material clones); the clones go when it ends. */
interface Fade { start: number; uniform: { value: number }; meshes: { mesh: any; original: any; clone: any }[]; warming?: { mesh: any; bytes: number }[]; bornFrame?: boolean }
/** A far block on screen: one mesh per 1 km part, keyed by the streamed cell it stands in for. */
interface FarResident { key: string; group: any; parts: Map<string, any>; triangles: number; bytes: number }
interface Resident { key: string; lod: 0 | 1; detail: CellDetail; /** cellPieces.ts; undefined: whole. */ pieces?: Pieces; /** From its finished file, so asking again is cheap. */ finished?: boolean; group: any; materials: any[]; textures: any[]; triangles: number; bytes: number; maskInfo: { x0: number; y0: number; res: number } | null; fade?: Fade }

/** The ground re-plans once the screen's outline on it has moved this far, metres (zoom or pitch). */
const FOOTPRINT_STEP_M = 30;
/** A cell held near stays near until the eye is this much further off, metres. */
const EYE_KEEP_M = 80;
/** A ring held in squares asks for every far block: any of its cells can be short of some after a turn. */
const NO_CELLS: ReadonlySet<string> = new Set();
/** A phone's page keeps every square of heights whose middle is this near, metres. */
const TOUCH_RELIEF_KEEP_M = 1500;
const RADIUS_M = 1400;
const ROAD_ARROW_OPACITY = 0.94;
const ROAD_ARROW_RIM_OPACITY = 0.5;
/** Cell tiles per side (OwnGroundOptions.tiles), and the smallest layer worth cutting (fewer draw calls for the rest). */
const CELL_TILES = 3;
const TILE_MIN_TRIANGLES = 4000;
const AERIAL_RADIUS_M = 2000;
/** A cell arriving in the ring (not an LOD swap of a resident one) dissolves in over this long. */
export const FADE_MS = 400;
const NEAR_M = 350;
const RESIDENCY_STEP_M = 60;

/** Which mask channel cuts a layer: R = water (land, parks), G = water minus decks (street bands). */
const CUT: Partial<Record<GroundLayer, 'r' | 'g'>> = {
  land: 'r', park: 'r', garden: 'r', wood: 'r', square: 'r', parking: 'r',
  lawn: 'r', bed: 'r', shrub: 'r', bark: 'r', sand: 'r', parkGravel: 'r', parkPath: 'r', pond: 'r', bare: 'r', turf: 'r', clay: 'r',
  asphalt: 'g', klinker: 'g', brick: 'g', cycle: 'g', paving: 'g', klinkerRun: 'g', pavingTile: 'g', pavingSett: 'g', pavingSlab: 'g', gravel: 'g', kerb: 'g', paint: 'g', tram: 'g', bollard: 'g',
};
/** Polygon-offset rank of coplanar ground layers (later wins), as the prototype. The kerb's stone lies in the pavement's
 *  own plane: without a rank over it the pavement drew over the stone from some metres off, in a saw-toothed end. The
 *  coping of a quay lies a centimetre over the pavement and lost its inland edge the same way (Prinsengracht 52.37535,4.88392). */
/** Materials that are objects on the ground, not the ground: lit by the rig as is (no FLAT_GROUND_GAIN). */
const UNGAINED = new Set(['hedge', 'furniture', 'bollard', 'tram', 'track']);
/** Layers painted in the pavement tone of the road look (makeMaterials `pavingMap`). */
const PAVEMENT_LAYERS = new Set(['land', 'paving', 'square']);
const OFFSET: Partial<Record<GroundLayer, number>> = { deckTop: 1, park: 1, wood: 1, square: 1, parking: 1, ...PARK_RANK, klinker: 2, brick: 2, asphalt: 2, gravel: 3, cycle: 3, paving: 3, klinkerRun: 3, pavingTile: 3, pavingSett: 3, pavingSlab: 3, kerb: 3.5, paint: 4, tram: 5, turf: 3.5, clay: 3.5, quay: 3.5 };
/** redDedupe (lane R5-C1, issue #262): the red on its own plane, two offset steps over the asphalt (paint and rails above it); `?redDedupe=0` keeps OFFSET. */
export const RED_OFFSET: Partial<Record<GroundLayer, number>> = { ...OFFSET, cycle: 4, paint: 5, tram: 6 };
/**
 * The railway bed and its rails take the offset of the highest surface they lie on (lane rails-uncover 2026-11-10,
 * feedback 0664edc9 "weird uncovering effect on rails", Kimpoweg tram reservation 4.8408,52.3861). The bed stands
 * 0.3 m over a gravel reservation, but gravel and paving carry polygonOffsetFactor -3 and the bed none: the factor
 * scales with each triangle's depth slope, which grows with distance at a riding tilt, so from some tens of metres the
 * gravel's pull beat the bed's 0.3 m and the gravel drew over the ballast and the rails in a saw-toothed edge (the
 * land grid's triangles) that travelled with the rider. With the same offset as the surface under it, plain depth
 * decides, near and far alike. `?railOffset=0` (or `window.__canalRecallRailOffset = false`) is the before.
 */
export const RAIL_OFFSET: Partial<Record<GroundLayer, number>> = { ballast: 3, track: 3 };
export function railOffsetFlag(): boolean {
  const g = globalThis as { __canalRecallRailOffset?: boolean; location?: { search?: string } };
  if (typeof g.__canalRecallRailOffset === 'boolean') return g.__canalRecallRailOffset;
  return !/[?&]railOffset=(0|false|off)\b/.test(g.location?.search ?? '');
}

/** three's `onUpload` callback (`this` is the attribute): drop the CPU copy. */
function releaseArray(this: { array: unknown }): void { this.array = null; }

/** A cell's level as one value: the LOD and the detail it was (or should be) built at. */
const levelOf = (lod: 0 | 1, detail: CellDetail): string => `${lod}:${detail}`;

/** Lane F4: building bases on the street wall with draped wall feet (default on); `?groundFronts=0` is the lowest-relief before. */
export function groundFrontsOn(): boolean {
  const g = globalThis as { __canalRecallGroundFronts?: unknown; location?: { search?: string } };
  // The query is parsed once per distinct search string (this runs per building base: a URLSearchParams each time was
  // part of the ride's allocation, desktop-perf 2026-11-27).
  const search = g.location?.search ?? '';
  if (search !== frontsQuery.search) { frontsQuery.search = search; frontsQuery.asked = search ? new URLSearchParams(search).get('groundFronts') : null; }
  const asked = g.__canalRecallGroundFronts ?? frontsQuery.asked;
  return !(asked === false || asked === 0 || asked === '0' || asked === 'false');
}
const frontsQuery: { search: string | null; asked: string | null } = { search: null, asked: null };

/**
 * `?baseMemo=0` (or `__canalRecallBaseMemo = false`): OwnGround.footprintBase recomputes every call. On (default), a
 * footprint's base is remembered per ring array while the relief tiles, the tunnel cuts and the rule are unchanged
 * (GroundField.version, GroundSurface.cutVersion): a cell that leaves and re-enters the lift radius, or a chunk built
 * again, no longer samples ~100 relief points per building again (desktop-perf 2026-11-27).
 */
export function baseMemoOn(): boolean {
  const g = globalThis as { __canalRecallBaseMemo?: unknown; location?: { search?: string } };
  if (typeof g.__canalRecallBaseMemo === 'boolean') return g.__canalRecallBaseMemo;
  const search = g.location?.search ?? '';
  if (search !== memoQuery.search) { memoQuery.search = search; memoQuery.off = /[?&]baseMemo=(0|false|off)\b/.test(search); }
  return !memoQuery.off;
}
const memoQuery: { search: string | null; off: boolean } = { search: null, off: false };

export class OwnGround {
  readonly root: any;
  store: GroundStore;
  enabled = true;
  ready = false;
  /** Bumped whenever more relief/decks are resident on the main thread (consumers re-query bases). */
  surfaceRevision = 0;
  /** Relief tiles the main thread holds: a base may be known as soon as its tile is here, before `surfaceRevision` moves. */
  get reliefTiles(): number { return this.ready ? this.store.reliefTileCount : 0; }
  private readonly THREE: any;
  private readonly frame: any;
  private readonly host: GroundHost;
  private readonly opts: Required<OwnGroundOptions>;
  private worker: Worker | null = null;
  /** Every ground worker (`worker` is the first; far blocks go there). Lane R5-A #260. */
  private workers: Worker[] = [];
  /** The worker each requested cell was sent to (the affinity dispatch). */
  private readonly workerOf = new Map<string, number>();
  /** Pull dispatch (groundWorkers.ts nextDispatch): the cells each worker holds, the best-first order, what to ask per cell. */
  private held: Set<string>[] = [];
  private readonly sentTo = new Map<string, number>();
  /** Cells handed to a worker with nothing else held: their full build runs now, so they get no roads stand-in. */
  private readonly startedNow = new Set<string>();
  /** Nine cells have been drawn (the first ring): from then on every wanted cell may get a stand-in. */
  private startRingDrawn = false;
  private wantedOrder: string[] = [];
  private readonly asks = new Map<string, { lod: 0 | 1; detail: CellDetail; pieces?: Pieces }>();
  /** Affinity (groundWorkers.ts sharedNeighbours): the cells whose data each worker has loaded. */
  private loadedBy: Set<string>[] = [];
  private workerReady = false;
  private readonly base: Record<string, any> = {};
  private readonly resident = new Map<string, Resident>();
  /** The keys `wantedCells` gave at the last residency update (coversRider). */
  private wantedKeys: ReadonlySet<string> = new Set();
  /** Keys of resident cells still dissolving in (empty when idle: no per-frame work). */
  private readonly fading = new Set<string>();
  /** Cell key → the level asked for (`levelOf`: LOD and detail) while its build is in flight. */
  private readonly pending = new Map<string, string>();
  private readonly installQueue: BuiltCell[] = [];
  private readonly prepared = new Set<string>();
  private readonly preparing = new Set<string>();
  private gen = 0;
  private centre: Vec2 | null = null;
  /** The view's look-at (local metres) and its cell: that cell and its neighbours build first (groundWorkers.ts). */
  private focus: Vec2 | null = null;
  private focusCell: string | null = null;
  /** Follow the camera's pose until the game's first update, asking this many cells (groundPrefetch.ts, `?groundPrefetch=0` off). */
  private readonly prefetchCells = groundPrefetchFlag();
  private gameUpdated = false;
  private prefetchTimer: ReturnType<typeof setInterval> | null = null;
  private prefetchKey: string | null = null;
  /** The ground around the rider first (groundPatch.ts): half side of the box, 0 off (`?groundPatch=0`). */
  private readonly patchHalfM = groundPatchFlag();
  /** The patches drawn, each until its whole cell has dissolved in over it; they are not `resident`. */
  private readonly patches = new Map<string, Resident>();
  private readonly patchQueue: { cell: BuiltCell; rect: Rect }[] = [];
  /** Where the stand-ins lie lower, under the patches drawn (roadsFirst.ts sinkBoxes). */
  private readonly patchRects = new Map<string, Rect>();
  private readonly sunkBoxes = { value: sinkBoxes([], SINK_BOXES) };
  /** The box to build first when `key` is asked for: a full-detail cell beside the rider with nothing drawn yet. */
  private patchFor(key: string, lod: number): Rect | null {
    if (lod !== 0 || !this.patchHalfM || this.resident.has(key) || this.patches.has(key)) return null;
    // The focus is the rider; an update without one leaves the last (the hold's camera, a kilometre off): then the centre.
    const f = this.focus, c = this.centre, at = f && c && Math.hypot(f[0] - c[0], f[1] - c[1]) < 600 ? f : c;
    return at ? patchRect(this.store.cellRect(key), at, this.patchHalfM) : null;
  }
  /** Meshes under the rider's distance limit (REACH_LAYERS of LOD 0 full-detail cells), by cell key. */
  private readonly reachMeshes = new Map<string, any[]>();
  private readonly reachM = groundReachFlag();
  private residencyAt: Vec2 | null = null;
  private zoom = 0;
  /** Current resident radius: `opts.radiusM`, grown from the air. */
  private radiusM = RADIUS_M;
  private unregister: (() => void) | null = null;
  private basemapHidden = false;
  /** clip ← local of the last main pass (for lifting canvas overlays onto the surface). */
  private clipFromLocal: Float64Array | null = null;
  private overlays: { route: any; casing: any; highlight: any; destination: any; arrow: any; arrowRim: any; arrowGhost: any } = { route: null, casing: null, highlight: null, destination: null, arrow: null, arrowRim: null, arrowGhost: null };
  private routeLine: Vec2[] | null = null;
  private arrowLines: Vec2[][] | null = null;
  /** Moves the drawn line to the middle of the surveyed street (routing/routeCentre.ts); `load` gives it the extract. */
  private routeCentre = new RouteCentre();
  private highlightLines: Vec2[][] | null = null;
  private destination: Vec2 | null = null;
  private overlayRevision = -1;
  private overlayDirty = true;
  /** When each pending build was asked for (cell load latency: request → installed). */
  private readonly requestedAt = new Map<string, number>();
  /** The last build's stats per cell key (cost per park cell: triangles per layer, build ms). */
  private readonly cellBuilds = new Map<string, BuiltCell['stats'] & { lod: 0 | 1; detail: CellDetail; railFetch?: string; groundV2?: string }>();
  /** Ground v2 G2b (`?groundV2=1`): the pose index of each LOD 0 cell drawn from its baked file (groundV2Pose.ts); empty with the flag off. */
  private readonly v2Poses = new Map<string, PoseIndex>();
  /** The worker store's rail manifest size (its `ready` message): main and worker each load cells.json. */
  private workerRailCells: number | null = null;
  /** Builds the main thread asked for and then threw away (install no longer wanted, a stale reply), by reason (#232). */
  private readonly discards = { install: 0, stale: 0, unwanted: 0, error: 0, requeued: 0 };
  /** `?groundRequeue=0` off (groundResidency.ts): a discarded install or a failed build asks again on the next frame. */
  private readonly requeueOn = groundRequeueFlag();
  /** `?railRetry=0` off (groundResidency.ts): rail fetches retried, the worker handed this store's rail manifest. */
  private readonly railRetryOn = railRetryFlag();
  private readonly retries = new BuildRetries();
  /** Far ring radius now (0: the resident ring reaches what the camera sees). */
  private farRadius = 0;
  /** The far ring's radius now, metres (0: off at this view); the far building tier follows it (engine/farShells.ts). */
  get farRadiusM(): number { return this.farRadius; }
  /** A `view` ring's extra reach ahead of the moving rider, metres (residency.ts touchAheadMarginM). */
  private aheadM = 0;
  /** A `view` ring's heading (unit vector) and half angle at the last plan; null: the whole disc (`?groundSector=0`, no heading yet, or seen from above). */
  private sector: { direction: Vec2; halfDeg: number; headingDeg: number } | null = null;
  private headingDeg: number | null = null;
  /** The screen's outline on the ground at the last plan: a touch ring then holds only the squares of a cell near it (cellPieces.ts; `?groundPieces=0`). */
  private footprint: ViewFootprint | null = null;
  private readonly piecesOn = !/[?&]groundPieces=0\b/.test((globalThis as { location?: { search?: string } }).location?.search ?? '');
  /** Metres behind the rider and up where the eye was at the last plan: near and far detail go by the distance from it, on a touch ring (`?groundEye=0`: from the rider). */
  private eye: { back: number; up: number } | null = null;
  /** The picture is drawn from the rider's own eyes (first person): `zoom` and `pitch` do not say where the eye is, so detail goes by the distance from the rider. */
  private eyeAtRider = false;
  setEyeAtRider(on: boolean): void { this.eyeAtRider = on; }
  private readonly eyeOn = !/[?&]groundEye=0\b/.test((globalThis as { location?: { search?: string } }).location?.search ?? '');
  /** Cells with part of the screen's ground missing at the last plan (cellPieces.ts). */
  private shortCells: ReadonlySet<string> = new Set();
  /** The squares last asked for, per pending cell (undefined: the whole cell). */
  private readonly askedPieces = new Map<string, Pieces | undefined>();
  private readonly sectorOn = !/[?&]groundSector=0\b/.test((globalThis as { location?: { search?: string } }).location?.search ?? '');
  private readonly far = new Map<string, FarResident>();
  private readonly farPending = new Set<string>();
  /** Far blocks with nothing to draw (outside the extracts). */
  private readonly farEmpty = new Set<string>();
  private readonly farStats = { built: 0, buildMs: [] as number[] };
  /**
   * Roads first (roadsFirst.ts, `?roadsFirst=0` off): a stand-in per wanted cell not drawn yet (the far build of that one
   * cell, every street kept), drawn until the full cell has dissolved in over it. Installed stand-ins by cell key, the
   * asks in flight (key → worker), cells with nothing to draw, built stand-ins waiting their install frame.
   */
  private readonly roadsFirstOn = roadsFirstFlag();
  private readonly standIns = new Map<string, { mesh: any; triangles: number; bytes: number }>();
  private readonly standInAsked = new Map<string, number>();
  private readonly standInEmpty = new Set<string>();
  private readonly standInQueue: BuiltFar[] = [];
  private standInGroup: any = null;
  private readonly standInStats = { asked: 0, built: 0, installed: 0, empty: 0, unneeded: 0, dropped: 0, replaced: 0, buildMs: [] as number[], inputMs: [] as number[], installMs: [] as number[], triangles: 0, firstAt: null as number | null };
  /** The overview → city blend (transition on): drawn while `blend.active`, dithered by `blendUniform`. */
  readonly blend = new OverviewBlend();
  private readonly blendUniform = { value: 1 };
  private readonly presenceUniform = { value: 1 };
  /**
   * The ground's start, page-clock ms (lane R5-A #260): `load` called, the main-thread store's indexes in, the worker's
   * init posted, the worker ready (and its own init ms), the first cell installed. `cells`: each install's split
   * (worker queue wait / data in / build / tiles, the main thread's request → install latency and install ms), last 200.
   */
  readonly startup: { /** Finished cells (finishedGround.ts): 'on', or why every cell is built here. */ finishedGround?: string; /** Ground workers created; each one's ready time (page ms). */ workers?: number; workerReady?: number[]; /** The hold's first camera-pose residency (groundPrefetch.ts) and its cell. */ prefetchAt?: number; prefetchKey?: string; loadAt?: number; storeReadyAt?: number; workerPostedAt?: number; workerReadyAt?: number; workerInitMs?: number; firstInstallAt?: number; /** The first patch around the rider (groundPatch.ts) drawn (page ms). */ patchAt?: number; cells: Record<string, unknown>[] } = { cells: [] };
  readonly stats = { cellsBuilt: 0, buildMs: [] as number[], installMs: [] as number[], latencyMs: [] as number[], errors: [] as string[], lastBuild: null as null | Record<string, unknown>, /** Times the page let go of the streets its cells were planned from (groundRest.ts restStore). */ storeRests: 0, /** Times the workers let go of their raw data (groundRest.ts). */ rests: 0 };

  constructor(THREE: any, frame: any, host: GroundHost, options: OwnGroundOptions) {
    this.THREE = THREE;
    this.frame = frame;
    this.host = host;
    this.opts = { radiusM: RADIUS_M, aerialRadiusM: AERIAL_RADIUS_M, fadeMs: FADE_MS, nearM: NEAR_M, minZoom: 15, parks: parksFlag(), rails: railsFlag(), roads: roadsFlag(), groundLook: GROUND_LOOK_DEFAULT, transition: transitionOn(), far: true, releaseArrays: false, detail: detailFlag(), groundNear: groundNearFlag(), ring: groundRingFlag(), tiles: groundTilesFlag(), nearTiles: groundNearTilesFlag(), precompilePerFrame: precompileBudget(), workers: 0, ...options, tilesOnly: options.tilesOnly ?? !!options.releaseArrays };
    this.radiusM = this.opts.radiusM;
    this.root = new THREE.Group();
    this.root.name = 'own-ground';
    this.store = new GroundStore(httpFetchBytes(''));
    this.makeMaterials();
  }

  // ------------------------------------------------------------------ lifecycle

  /** Load the extract indexes (absolute extract root URL) and start the worker. */
  async load(root: string): Promise<void> {
    this.dispose(false);
    this.startup.loadAt ??= performance.now();
    const storeOptions = { ...(groundParallelInitFlag() ? {} : { parallelInit: false }), parks: this.opts.parks, rails: this.opts.rails, roads: this.opts.roads, reliefTile: this.reliefLoader(root), prepareOnly: true, ...(groundPlanShareFlag() ? {} : { planShare: false }), ...(groundDeterministicFlag() ? {} : { deterministic: false }), ...(this.railRetryOn ? {} : { railRetry: false }), ...(bridgeGapsFlag() ? {} : { bridgeGaps: false }), ...(dryWayDecksFlag() ? { dryWayDecks: dryWayDecksFlag() } : {}), ...(railDecksFlag() ? {} : { railDecks: false }), ...(railSpansFlag() ? {} : { railSpans: false }), ...(roadSliversFlag() ? {} : { roadSlivers: false }), ...(portalEndsFlag() ? {} : { portalEnds: false }), ...(rampGapsFlag() ? {} : { rampGaps: false }), ...groundFixOptions(groundFixFlags()), ...groundTrialOptions(groundTrialFlags()), ...(crossingsFlag() ? {} : { crossings: false }), ...(coveredPassagesFlag() ? { coveredPassages: true } : {}) };
    this.ready = false;
    if (!/\/amsterdam\/?$/.test(root)) { this.store = new GroundStore(httpFetchBytes(root), storeOptions); return; }
    // The workers start with the ground (groundEarlyWorkersFlag, lane LS): their own init runs alongside the page's
    // store init and waits for the rail manifest the page hands them below. `?groundEarlyWorkers=0`: after it.
    const early = groundEarlyWorkersFlag();
    const count = groundWorkersFlag(this.opts.workers || defaultGroundWorkers(this.opts.detail, repeatedLoad()));
    this.store = new GroundStore(httpFetchBytes(root), storeOptions);
    const gen = this.gen, fetchBytes = httpFetchBytes(root);
    this.routeCentre = new RouteCentre(async path => JSON.parse(new TextDecoder().decode(await fetchBytes(path))) as unknown, () => { this.overlayDirty = true; this.host.repaint(); });
    if (early) this.startWorkers(root, true, count);
    await this.store.init();
    if (gen !== this.gen) return;
    this.startup.storeReadyAt ??= performance.now();
    if (early && this.manifestFollows) { const keys = [...this.store.railCells]; for (const worker of this.workers) worker.postMessage({ type: 'rail-manifest', keys }); }
    else if (!early) this.startWorkers(root, false, count);
    if (!this.unregister) {
      this.unregister = this.frame.register('own-ground', groundParticipant(this.root, {
        visible: (zoom: number) => this.beforeRender(zoom),
        lateRoot: () => this.standInGroup, // the cells' own shaders are built ahead (precompile)
        onMainPass: (clip: Float64Array) => { this.clipFromLocal = clip; },
        onContextRestored: () => this.contextRestored(),
      }), { order: GROUND_ORDER });
    }
    this.ready = true;
    this.residencyAt = null;
    if (this.centre) this.updateResidency();
  }

  /** Lane LS: true while the workers' init waits for the page's rail manifest (a 'rail-manifest' message). */
  private manifestFollows = false;

  private startWorkers(root: string, early: boolean, count: number): void {
    this.manifestFollows = early && this.railRetryOn && !!this.opts.rails;
    try {
      const readyMade = finishedGroundFlag();
      const init = { type: 'init', root, light: lightLookFrom(), ...(groundParallelInitFlag() ? {} : { parallelInit: false }), planShare: groundPlanShareFlag(), deterministic: groundDeterministicFlag(), parks: this.opts.parks, rails: this.opts.rails, railRetry: this.railRetryOn, ...(this.railRetryOn && this.opts.rails ? (early ? { railManifestFollows: true } : { railManifest: [...this.store.railCells] }) : {}), farRails: farRailFlag(), farRailDrape: farRailDrapeFlag(), roads: this.opts.roads, bridgeGaps: bridgeGapsFlag(), dryWayDecks: dryWayDecksFlag(), bridgeCarry: bridgeCarryFlag(), redDedupe: redDedupeFlag(), portalClip: portalClipFlag(), portalEnds: portalEndsFlag(), rampGaps: rampGapsFlag(), groundFixes: groundFixFlags(), ...(Object.keys(groundTrialFlags()).length ? { groundTrials: groundTrialFlags() } : {}), crossings: crossingsFlag(), ...(coveredPassagesFlag() ? { coveredPassages: true } : {}), ...(levelsFlag() ? { levels: true, ...(levelsSmoothFlag() ? {} : { levelsSmooth: false }), ...(levelsHoldFlag() ? { levelsHold: true } : {}) } : {}), roadSlivers: roadSliversFlag(), openGround: openGroundFlag(), ...(groundV2Flag() ? { groundV2: true, ...(groundV2ZoneFlag() ? { groundV2Zone: groundV2ZoneFlag() } : {}) } : {}), groundExtras: groundExtrasFlag(), motorSigns: motorSignsFlag(), laneAlign: !/[?&]laneAlign=(0|false|off)\b/.test((globalThis as { location?: { search?: string } }).location?.search ?? ''), berthReach: !/[?&]berthReach=(0|false|off)\b/.test((globalThis as { location?: { search?: string } }).location?.search ?? ''), railSpans: railSpansFlag(), railDecks: railDecksFlag(), pavingLooks: pavingLooksFlag() && scanOn('klinker'), bayLines: bayLinesFlag(), groundLook: this.opts.groundLook, compact: compactFlag(), detail: this.opts.detail, roadLook: roadLookFlag(), tiles: this.opts.tiles, nearTiles: this.opts.nearTiles, tileMin: TILE_MIN_TRIANGLES, ...(readyMade ? { finishedGround: readyMade } : {}) };
      // Ramps, tunnels and deck edges come planned with a cell's surface: working them out here was the longest job of a ride.
      const files = finishedFrom((init as { groundV2?: boolean }).groundV2 === true || !readyMade ? undefined : readyMade, groundSign(init), httpFetchBytes(root));
      if (files) { const opened = files.init(); this.store.plansFrom = key => opened.then(() => files.plan(key)); }
      for (let i = 0; i < count; i++) {
        const worker = new Worker(this.opts.workerUrl);
        const wi = i;
        worker.onmessage = event => this.onWorker(event.data, wi);
        worker.onerror = event => { this.stats.errors.push(`worker: ${event.message}`); };
        // Compact meshes: the same geometry in ~half the bytes (compactMesh.ts).
        worker.postMessage({ ...init, index: i, pageOrigin: performance.timeOrigin });
        this.workers.push(worker);
        this.held.push(new Set());
        this.loadedBy.push(new Set());
      }
      this.worker = this.workers[0] ?? null;
      this.startup.workerPostedAt ??= performance.now();
      this.startup.workers ??= count;
    } catch (error) {
      this.stats.errors.push(`worker unavailable: ${String(error)}`);
    }
  }

  /**
   * Relief tiles for the main-thread surface (poses, building bases, overlays) are fetched and decoded in the page's
   * worker pool (engine/workerPool.ts, ownGround/reliefDecode.ts), not on the main thread and no longer in a second
   * own-ground worker. Falls back to the main thread without a pool.
   */
  private relief: { loader: ReliefTileLoader; dispose: () => void } | null = null;
  private reliefLoader(root: string): ReliefTileLoader | undefined {
    if (typeof Worker === 'undefined') return undefined;
    this.relief?.dispose();
    this.relief = poolReliefLoader(sharedWorkerPool(POOL_WORKER_URL), root);
    const relief = this.relief;
    if (!relief) return undefined;
    // A pool worker that dies mid-tile: that tile decodes here instead.
    return (path, index, entry) => relief.loader(path, index, entry)
      .catch(() => httpFetchBytes(root)(path).then(bytes => ({ heights: readGroundTile(index, entry, bytes), bytes: bytes.byteLength })));
  }

  dispose(full = true): void {
    for (const key of [...this.resident.keys()]) this.drop(key);
    for (const key of [...this.far.keys()]) this.dropFar(key);
    for (const key of [...this.patches.keys()]) this.dropPatch(key);
    this.patchQueue.length = 0;
    this.farPending.clear();
    this.farEmpty.clear();
    this.clearStandIns();
    this.pending.clear();
    this.installQueue.length = 0;
    this.prepared.clear();
    this.prepareQueue.length = 0;
    this.prepareActive = 0;
    if (this.restTimer) { clearTimeout(this.restTimer); this.restTimer = null; }
    for (const worker of this.workers) worker.terminate();
    this.workers = [];
    this.workerOf.clear();
    this.held = [];
    this.loadedBy = [];
    this.sentTo.clear();
    this.startedNow.clear();
    this.startRingDrawn = false;
    this.asks.clear();
    this.wantedOrder = [];
    this.worker = null;
    this.relief?.dispose();
    this.relief = null;
    this.workerReady = false;
    this.stopPrefetch();
    this.gen++;
    this.canalSeen?.dispose();
    if (full) { this.unregister?.(); this.unregister = null; this.setBasemapHidden(false); this.precompiled = false; this.precompileQueue = null; }
  }

  /**
   * A new renderer after a WebGL context loss. With `releaseArrays` (phones) the installed cells and far blocks
   * have no CPU copy to upload again: drop them and let residency ask the worker for them anew. Builds still in
   * flight or queued keep their arrays and install as usual. Otherwise three re-uploads what is resident.
   */
  private contextRestored(): void {
    this.precompiled = false;
    if (!this.opts.releaseArrays) { this.host.repaint(); return; }
    for (const key of [...this.resident.keys()]) this.drop(key);
    for (const key of [...this.far.keys()]) this.dropFar(key);
    for (const key of [...this.patches.keys()]) this.dropPatch(key);
    this.pixels.restore();
    this.clearStandIns();
    this.residencyAt = null;
    if (this.centre && this.ready) this.updateResidency();
    this.host.repaint();
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) this.setBasemapHidden(false);
    this.host.repaint();
  }

  /** The camera's heading, degrees clockwise from north; call before `update`. A `view` ring then holds what lies that way (worldStreamer.ts inViewSector). */
  setHeading(deg: number | null | undefined): void { this.headingDeg = typeof deg === 'number' && Number.isFinite(deg) ? deg : null; }

  /** The rider's position (lng/lat) and the map zoom; call once per camera sync. */
  update(lngLat: LngLat, zoom: number, pitchDeg = 60, focus?: LngLat | null): void {
    // The first game update plans the whole ring (the hold asked only the first few, groundPrefetch.ts).
    if (!this.gameUpdated) { this.gameUpdated = true; this.stopPrefetch(); this.residencyAt = null; }
    if (this.piersDirty) this.syncBridgePiers();
    this.place(lngLat, zoom, pitchDeg, focus);
  }

  /**
   * Until the game's first update, follow the camera's pose (groundPrefetch.ts): the workers are ready ~2 s before the
   * ride is revealed and the camera already sits at the start pose, so the start neighbourhood builds during the hold.
   */
  private startPrefetch(): void {
    if (!this.prefetchCells || this.gameUpdated || this.prefetchTimer || typeof this.host.startView !== 'function') return;
    const until = performance.now() + PREFETCH_MAX_MS;
    this.prefetchTimer = setInterval(() => {
      if (this.gameUpdated || performance.now() > until) { this.stopPrefetch(); return; }
      if (!this.ready) return;
      let view: StartView | null = null;
      try { view = this.host.startView?.() ?? null; } catch { view = null; }
      const local = view ? toLocal(view.lngLat[0], view.lngLat[1]) : null;
      const key = local && Number.isFinite(local[0]) && Number.isFinite(local[1]) ? this.store.cellAt(local[0], local[1]) : null;
      const step = prefetchStep(view, key, this.prefetchKey, this.opts.minZoom);
      this.prefetchKey = step.nextKey;
      if (!step.use || !view) return;
      this.startup.prefetchAt ??= performance.now();
      this.startup.prefetchKey ??= key ?? undefined;
      this.place(view.lngLat, view.zoom, view.pitch, view.lngLat);
    }, PREFETCH_POLL_MS);
  }

  private stopPrefetch(): void {
    if (this.prefetchTimer) clearInterval(this.prefetchTimer);
    this.prefetchTimer = null;
  }

  private place(lngLat: LngLat, zoom: number, pitchDeg = 60, focus?: LngLat | null): void {
    this.zoom = zoom;
    this.centre = toLocal(lngLat[0], lngLat[1]);
    if (focus && this.ready) {
      this.focus = toLocal(focus[0], focus[1]);
      const cell = this.store.cellAt(this.focus[0], this.focus[1]);
      if (cell !== this.focusCell) { this.focusCell = cell; this.residencyAt = null; }
    }
    if (this.lookAheadOn ??= lookAheadEnabled()) this.motion.update(lngLat[0], lngLat[1], performance.now());
    let reach: number, radius: number;
    if (this.opts.ring === 'view') {
      const [w, h] = viewportPx();
      reach = viewCornerReachM(zoom, pitchDeg, lngLat[1], w, h);
      radius = touchResidentRadius(reach, this.opts.radiusM, this.opts.aerialRadiusM);
      // The ahead margin follows the speed in steps, so a steady ride does not re-plan every frame.
      const ahead = this.lookAheadOn ? Math.round(touchAheadMarginM(this.motion.speed) / 50) * 50 : 0;
      if (ahead !== this.aheadM) { this.aheadM = ahead; this.residencyAt = null; }
      const heading = this.sectorOn && pitchDeg > 20 ? this.headingDeg : null, was = this.sector;
      if (heading === null) { if (was) { this.sector = null; this.residencyAt = null; } }
      else if (!was || Math.abs(((heading - was.headingDeg) % 360 + 540) % 360 - 180) >= TOUCH_SECTOR_STEP_DEG) {
        const a = heading * Math.PI / 180;
        this.sector = { direction: [Math.sin(a), Math.cos(a)], halfDeg: viewHalfAngleDeg(zoom, pitchDeg, lngLat[1], w, h), headingDeg: heading };
        this.residencyAt = null;
      } else was.halfDeg = viewHalfAngleDeg(zoom, pitchDeg, lngLat[1], w, h);
      const eye = this.eyeOn && this.sector && !this.eyeAtRider ? eyeOver(zoom, pitchDeg, lngLat[1], h) : null, stood = this.eye;
      if (!eye !== !stood || (eye && stood && Math.hypot(eye.back - stood.back, eye.up - stood.up) > FOOTPRINT_STEP_M)) { this.eye = eye; this.residencyAt = null; }
      // Only from finished files: a page that builds its own ground would build the cell again for every other view.
      const print = this.piecesOn && this.sector && this.startup.finishedGround === 'on' ? viewFootprint(zoom, pitchDeg, lngLat[1], w, h) : null, had = this.footprint;
      if (!print !== !had || (print && had && Math.max(Math.abs(print.back - had.back), Math.abs(print.backHalf - had.backHalf), Math.abs(Math.min(print.ahead, radius) - Math.min(had.ahead, radius)), Math.abs(print.aheadHalf - had.aheadHalf)) > FOOTPRINT_STEP_M)) { this.footprint = print; this.residencyAt = null; }
    } else {
      reach = viewReachM(zoom, pitchDeg, lngLat[1]);
      radius = residentRadius(reach, this.opts.radiusM, this.opts.aerialRadiusM);
    }
    if (radius !== this.radiusM) { this.radiusM = radius; this.residencyAt = null; }
    // The far ring follows the horizon (farRing.ts farReachM, lane R2-B #229): a pitched view that shows it asks for the ring.
    let far = this.opts.far ? farRadiusM(horizonReachM(reach, zoom, pitchDeg, lngLat[1]), radius) : 0;
    // `?drawLimit` (engine/drawLimit.ts, lane P2 #325): nothing past the opaque haze is built (the far shells follow).
    const limit = currentDrawLimit();
    if (far && limit) far = Math.max(radius, clampToDrawLimit(far, limit, limit.eyeToCentreM, FAR_STEP_M));
    if (far !== this.farRadius) { this.farRadius = far; this.residencyAt = null; }
    if (!this.ready) return;
    if (this.requeueOn && this.retries.size && this.retries.due(performance.now())) this.residencyAt = null;
    if (!this.residencyAt || Math.hypot(this.centre[0] - this.residencyAt[0], this.centre[1] - this.residencyAt[1]) >= RESIDENCY_STEP_M) this.updateResidency();
  }

  private covered(): boolean { try { return !!this.host.covered?.(); } catch { return false; } }

  private visibleAtZoom(zoom: number): boolean {
    if (!this.enabled || !this.ready) return false;
    return this.opts.transition ? this.blend.active : zoom >= this.opts.minZoom;
  }

  /** Per frame, from the shared frame's main pass. */
  /** Seconds the canal ripples have drifted (canalSurfaces.ts); a page nothing moves on draws no frame for them. */
  private readonly canalTime = { value: 0 };
  /** The canal water (livelyWater.ts): the frame its ripples smear, whether water was drawn since the last copy, and whether water reads the shore's distance. */
  private canalSeen: CanalSeen | null = null;
  private waterDrawn = false;
  private waterFrames = 0;
  private shoreWater = false;
  /** After the frame, before it is shown (ownWorldView's `post`): the next frame's water smears what this one drew. */
  afterFrame(renderer: any, width: number, height: number): void {
    if (!this.canalSeen || !this.waterDrawn) return;
    this.waterDrawn = false;
    if (this.waterFrames++ % SEEN_EVERY) return;
    this.canalSeen.take(renderer, width, height, this.frame.camera, this.root);
  }
  private beforeRender(zoom: number): boolean {
    this.canalTime.value = canalSeconds();
    this.zoom = zoom;
    // Not in the first moments after a covering card goes (sharedFrame.warmupDue, #109): the first draw compiles then.
    if (typeof this.frame?.warmupDue === 'function' && !this.frame.warmupDue()) { if (!this.precompiled || this.precompileQueue) this.host.repaint(); }
    else if (!this.precompiled) this.precompile();
    else if (this.precompileQueue) this.precompileStep();
    if (this.opts.transition) {
      this.blendUniform.value = this.blend.update(zoom);
      this.presenceUniform.value = presenceOf(this.blendUniform.value);
      this.setGroundTransparent(this.presenceUniform.value < 1);
    }
    const visible = this.visibleAtZoom(zoom);
    // One cell per frame: geometry upload is the cost, not the build (that is in the worker).
    // Under the loading screen several (startHold.ts COVERED_GROUND_INSTALLS_PER_FRAME): nobody sees the frame's hitch.
    // Roads-first stand-ins (roadsFirst.ts): one a frame beside the cell install (a stand-in is a few thousand triangles).
    const isCovered = this.covered();
    for (let n = isCovered ? COVERED_GROUND_INSTALLS_PER_FRAME : 1; n > 0 && this.standInQueue.length; n--) this.installStandIn(this.standInQueue.shift()!);
    // The patch around the rider goes before any whole cell (groundPatch.ts), and takes the frame's one install.
    const patched = this.patchQueue.length > 0;
    while (this.patchQueue.length) this.installPatch(this.patchQueue.shift()!);
    for (let n = isCovered ? COVERED_GROUND_INSTALLS_PER_FRAME : patched ? 0 : 1; n > 0 && this.installQueue.length; n--) {
      const next = this.installQueue[0];
      const totalBytes = next.stats?.bytes ?? 0;
      const stageLayers = !isCovered && !this.resident.has(next.key) && this.opts.fadeMs > 0 && totalBytes > 2 * 1024 * 1024 && this.stageGroundLayersOn();
      const firstFrameBytes = stageLayers ? Math.min(2 * 1024 * 1024, totalBytes) : totalBytes;
      if (!uploadCoordinator().tryConsume(firstFrameBytes, isCovered)) break;
      this.installQueue.shift();
      this.install(next);
    }
    if (this.installQueue.length || this.standInQueue.length) this.host.repaint();
    this.tickFades();
    if (this.reachMeshes.size) {
      const c = this.centre, reach = c ? { x: c[0], y: c[1], r: this.reachM, h: 25 } : null;
      for (const meshes of this.reachMeshes.values()) for (const m of meshes) setTileReach(m, reach);
    }
    if (visible && (this.overlayDirty || this.overlayRevision !== this.surfaceRevision)) { hitchBegin(); this.rebuildOverlays(); hitchEnd('ribbon-rebuild'); }
    this.setBasemapHidden(visible && this.coversRider());
    return visible && this.resident.size + this.patches.size > 0;
  }

  /**
   * The route, highlight and destination are drawn draped on the ground this frame. The game's flat canvas
   * lines (projected at z = 0, a frame behind the map) must not draw then: they read as a second, drifting line.
   */
  drapesOverlays(): boolean { return this.visibleAtZoom(this.zoom) && this.resident.size > 0 && this.coversRider(); }

  /**
   * Every ground cell under the local rect is resident and fully dissolved in, so whatever flat layer lies beneath
   * (the engine overview, engine/overviewLayer.ts) cannot show there. Sampled every 250 m (cells are ~1 km). False
   * while the ground is hidden at this zoom or a cell has no data.
   */
  /** Cells asked for and not yet installed; 0 when the ground has caught up with the view or is not drawn at this zoom. */
  get loadingCells(): number {
    // The hold's prefetch (groundPrefetch.ts) is not loading the game waits on: before the game's first update nothing
    // was asked, and settle.ts's ownGround check then held the loading screen for the prefetched cells (the reveal came
    // 1.7 s later, 3 of 3 runs, 2026-11-08).
    if (!this.gameUpdated && this.prefetchCells) return 0;
    return this.visibleAtZoom(this.zoom) ? this.pending.size + this.installQueue.length : 0;
  }

  coversRect(x0: number, y0: number, x1: number, y1: number): boolean {
    if (!this.ready || !this.visibleAtZoom(this.zoom) || !this.resident.size) return false;
    // Dissolving in with the overview → city blend (presence < 1, a screen-door ground): what lies beneath still shows
    // through. Counting it as covered let the engine overview discard its flat fill under a ground that was 4 % drawn
    // (zoom 14.1 → 14.2: ΔE > 20 on 70 % of the view, mean luma −35; overview-transition.spec.ts under own).
    if (this.presenceUniform.value < 1) return false;
    const step = 250, nx = Math.max(1, Math.ceil((x1 - x0) / step)), ny = Math.max(1, Math.ceil((y1 - y0) / step));
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) {
      const key = this.store.cellAt(x0 + (x1 - x0) * i / nx, y0 + (y1 - y0) * j / ny);
      if (!this.resident.has(key) || this.fading.has(key)) return false;
    }
    return true;
  }

  /**
   * The rider's cell and those of its 8 neighbours the ring wants are drawn: the basemap's ground underneath is
   * redundant. With the 1400 m desktop ring that is all 8; the phone ring (a few hundred metres, the chase view's
   * reach) wants only the neighbours near the rider.
   */
  private coversRider(): boolean {
    if (!this.centre || !this.ready) return false;
    const key = this.store.cellAt(this.centre[0], this.centre[1]);
    return GroundStore.neighbours(key).every(k => this.resident.has(k) || !this.store.covers(k) || !this.wantedKeys.has(k)) && this.resident.has(key);
  }

  private setBasemapHidden(hidden: boolean): void {
    if (hidden === this.basemapHidden) return;
    this.basemapHidden = hidden;
    this.host.setBasemapGroundHidden(hidden);
  }

  // ------------------------------------------------------------------ residency

  private rectDistance(r: Rect, p: Vec2): number {
    const dx = Math.max(r[0] - p[0], 0, p[0] - r[2]), dy = Math.max(r[1] - p[1], 0, p[1] - r[3]);
    return Math.hypot(dx, dy);
  }

  /** The rider's motion (look-ahead), from the positions `update` is given. */
  private readonly motion = new MotionEstimate();
  private lookAheadOn: boolean | undefined;

  /**
   * Cells wanted now with their LOD and detail level, best first: nearest ahead of the rider (streamingLookAhead.ts
   * aheadRankXY on the cell's nearest point), so the cells the rider is riding into build before the ones it left
   * behind; nearest first while standing or with `?lookAhead=0`. The LOD still follows the plain distance. A `touch`
   * device wants the rider's cell and the cells beside it (the block, or only the rider's with `groundNear`) at `full`
   * detail, every other resident cell at `touch` (CANAL-RECALL-7): the ground around the rider stays exactly as it
   * looks on a desktop.
   */
  wantedCells(): { key: string; lod: 0 | 1; detail: CellDetail; d: number }[] {
    if (!this.centre || !this.ready) return [];
    const [x, y] = this.centre, R = this.radiusM, size = this.store.elevation.cellSizeM;
    const direction = this.lookAheadOn ? this.motion.direction : null;
    const out: { key: string; lod: 0 | 1; detail: CellDetail; d: number; rank: number }[] = [];
    const view = this.opts.ring === 'view', ahead = view && direction ? this.aheadM : 0;
    const span = Math.ceil((R + ahead) / size) + 1;
    const [cx, cy] = this.store.cellAt(x, y).split('_').map(Number);
    for (let dy = -span; dy <= span; dy++) for (let dx = -span; dx <= span; dx++) {
      const key = `${cx + dx}_${cy + dy}`;
      if (!this.store.covers(key)) continue;
      const rect = this.store.cellRect(key), d = this.rectDistance(rect, this.centre);
      const near: [number, number] = [Math.max(rect[0], Math.min(rect[2], x)), Math.max(rect[1], Math.min(rect[3], y))];
      if (view ? !inTouchRing(d, d > 1e-6 && direction ? ((near[0] - x) * direction[0] + (near[1] - y) * direction[1]) / d : 0, R, ahead) : d > R) continue;
      if (view && this.footprint) {
        if (d > 0 && !anyPiece(this.pieces(rect, PIECES_LOAD)!)) continue;
      } else if (view && this.sector && d > this.opts.radiusM) {
        const { direction: looking, halfDeg } = this.sector, held = this.resident.has(key) || this.pending.has(key);
        if (!inViewSector(rect, this.centre, looking, halfDeg + (held ? TOUCH_SECTOR_KEEP_DEG : TOUCH_SECTOR_LOAD_DEG), R + ahead)) continue;
      }
      const own = dx === 0 && dy === 0, beside = Math.abs(dx) <= 1 && Math.abs(dy) <= 1;
      const fine = this.opts.groundNear === 'all' ? false : own || (this.opts.groundNear === 'block' && beside);
      const seenFrom = this.eyeDistance(rect), close = (seenFrom ?? d) <= this.opts.nearM + (seenFrom !== null && this.resident.get(key)?.lod === 0 ? EYE_KEEP_M : 0);
      out.push({ key, lod: close ? 0 : 1, detail: this.opts.detail === 'touch' && (!fine || (seenFrom !== null && !close)) ? 'touch' : 'full', d, rank: this.focus && inFocusBlock(key, this.focusCell) ? FOCUS_RANK_BASE + this.rectDistance(rect, this.focus) : direction ? aheadRankXY(this.centre, near, direction) : d });
    }
    return out.sort((a, b) => a.rank - b.rank || a.d - b.d);
  }

  /** Metres from the eye to the nearest ground of a cell; null where detail goes by the distance from the rider. */
  private eyeDistance(rect: Rect): number | null {
    if (!this.eye || !this.sector || !this.centre) return null;
    const { direction: [x, y] } = this.sector, at: Vec2 = [this.centre[0] - x * this.eye.back, this.centre[1] - y * this.eye.back];
    return Math.hypot(this.rectDistance(rect, at), this.eye.up);
  }

  /** The squares of a cell the view wants, with `margin`; undefined: all of it. */
  private pieces(rect: Rect, margin: typeof PIECES_NEED): Pieces | undefined {
    return this.footprint && this.sector && this.centre ? piecesFor(rect, this.centre, this.sector.headingDeg, this.footprint, margin, this.radiusM + this.aheadM) : undefined;
  }

  private updateResidency(): void {
    if (!this.centre) return;
    this.residencyAt = [this.centre[0], this.centre[1]];
    let wanted = this.wantedCells();
    // During the hold (groundPrefetch.ts) only the best-ranked few: the hold's own tiers load meanwhile.
    if (!this.gameUpdated && this.prefetchCells && wanted.length > this.prefetchCells) wanted = wanted.slice(0, this.prefetchCells);
    const keep = new Set(wanted.map(w => w.key));
    this.wantedKeys = keep;
    for (const key of [...this.resident.keys()]) if (!keep.has(key)) this.drop(key);
    for (const key of [...this.patches.keys()]) if (!keep.has(key)) this.dropPatch(key);
    for (const key of [...this.pending.keys()]) if (!keep.has(key)) { this.pending.delete(key); this.asks.delete(key); this.discards.unwanted++; this.retries.forget(key); }
    for (let i = this.installQueue.length - 1; i >= 0; i--) if (!keep.has(this.installQueue[i].key)) this.installQueue.splice(i, 1);
    const short = new Set<string>();
    for (const w of wanted) {
      // Main-thread surface for poses, bases and overlays: relief + decks of every wanted cell. Not during the hold
      // (groundPrefetch.ts): the page is still loading on this thread; the game's first update prepares them.
      if (this.gameUpdated || !this.prefetchCells) this.prepareMain(w.key);
      const have = this.resident.get(w.key);
      const want = levelOf(w.lod, w.detail);
      const rect = this.store.cellRect(w.key), need = this.pieces(rect, PIECES_NEED), pieces = this.pieces(rect, PIECES_LOAD);
      if (this.footprint) { const seen = this.pieces(rect, PIECES_SEEN)!; if (anyPiece(seen) && !(have && piecesCover(have.pieces, seen))) short.add(w.key); }
      if ((have && levelOf(have.lod, have.detail) === want && piecesCover(have.pieces, need) && !(have.finished && piecesSpare(have.pieces, pieces))) || (this.pending.get(w.key) === want && piecesCover(this.askedPieces.get(w.key), need))) continue;
      // Built and waiting its frame to install (no longer pending, not yet resident): not asked again (R5-A #260: the
      // hold's camera cell, arrived just as the game's first update re-planned, was built twice, 1.5 s of a worker).
      if (this.installQueue.some(c => c.key === w.key && levelOf(c.lod, c.detail) === want && piecesCover(c.pieces, need))) continue;
      // A cell that becomes near again (or that the ring wants at another LOD) rebuilds through this same path: one
      // request, then the install swaps the whole cell, so two levels are never on screen together.
      if (!this.pending.has(w.key)) this.workerOf.delete(w.key);
      this.pending.set(w.key, want);
      this.askedPieces.set(w.key, pieces);
      this.requestedAt.set(`${w.key}:${want}`, performance.now());
      // Pull: the cell waits here until a worker has room (dispatch below).
      this.asks.set(w.key, { lod: w.lod, detail: w.detail, ...(pieces ? { pieces } : {}) });
    }
    // Cells with something on the screen that is not there yet go first; the far ring stands in under them (syncFar).
    if (short.size) wanted = [...wanted.filter(w => short.has(w.key)), ...wanted.filter(w => !short.has(w.key))];
    if (short.size || this.shortCells.size) { this.shortCells = short; this.syncFar(); }
    this.wantedOrder = wanted.map(w => w.key);
    // Full builds first, then stand-ins for the wanted cells no worker has taken yet.
    this.dispatch();
    if (this.roadsFirstOn) this.askStandIns(keep);
    // Relief far behind is dropped on both sides (decks keep their placed heights).
    const keepM = this.radiusM + 2200;
    const evict = { type: 'evict', x: this.centre[0], y: this.centre[1], keepM, keep: [...keep].flatMap(k => GroundStore.neighbours(k)) };
    for (const worker of this.workers) worker.postMessage(evict);
    this.evictHeights(keepM);
    const around = new Set([...keep].flatMap(k => GroundStore.neighbours(k)));
    this.store.forgetCells(around);
    // The workers forget the same cells (the evict message above).
    for (const loaded of this.loadedBy) for (const k of [...loaded]) if (!around.has(k)) loaded.delete(k);
    this.updateFar(this.footprint ? NO_CELLS : keep);
  }

  /** Pull (groundWorkers.ts): hand the best-ranked waiting cells to the workers with room. */
  private dispatch(): void {
    if (!this.workers.length) return;
    const affinity = (key: string, wi: number) => sharedNeighbours(key, this.loadedBy[wi]);
    for (const [key, wi] of nextDispatch(this.wantedOrder, this.pending, this.sentTo, this.held.map(h => h.size), PULL_DEPTH, AFFINITY_WINDOW, affinity, key => dispatchTier(key, this.asks.get(key)?.lod, this.focusCell))) {
      const ask = this.asks.get(key);
      if (!ask) continue;
      this.asks.delete(key);
      for (const n of GroundStore.neighbours(key)) this.loadedBy[wi].add(n);
      const patch = this.patchFor(key, ask.lod);
      // One with a patch does get a stand-in at once: around and under the patch the overview's water showed on the streets.
      if (!this.held[wi].size && !patch) this.startedNow.add(key);
      this.held[wi].add(key);
      this.sentTo.set(key, wi);
      this.workerOf.set(key, wi);
      this.workers[wi].postMessage({ type: 'build', key, lod: ask.lod, detail: ask.detail, gen: this.gen, ...(ask.pieces ? { pieces: ask.pieces } : {}), ...(patch ? { patch } : {}) });
    }
  }

  /** groundRest.ts: the workers drop their raw data once nothing has been out for a while. */
  private restTimer: ReturnType<typeof setTimeout> | null = null;
  private restSoon(): void {
    if (!groundRestFlag(this.opts.detail === 'touch')) return;
    if (this.restTimer) clearTimeout(this.restTimer);
    this.restTimer = setTimeout(() => {
      this.restTimer = null;
      if (!this.preparing.size) this.stats.storeRests += restStore(this.store) ? 1 : 0;
      if (!mayRest({ finished: this.startup.finishedGround, cells: this.pending.size + this.sentTo.size, far: this.farPending.size, standIns: this.standInAsked.size })) return;
      for (const worker of this.workers) worker.postMessage(REST_MESSAGE);
      for (const loaded of this.loadedBy) loaded.clear();
      this.stats.rests++;
    }, GROUND_REST_MS);
  }

  /** A worker answered for `key` (built, or failed): its slot is free. */
  private release(key: string | undefined, wi: number | undefined): void {
    if (key == null || wi == null) return;
    this.startedNow.delete(key);
    if (this.held[wi]?.delete(key) && this.sentTo.get(key) === wi) this.sentTo.delete(key);
  }

  /** Far blocks: ask for the ones the far radius reaches that the resident ring does not wholly draw; drop distant ones. */
  private updateFar(resident: ReadonlySet<string>): void {
    if (!this.centre) return;
    const cellRect = (k: string) => this.store.cellRect(k), centreCell = this.store.cellAt(this.centre[0], this.centre[1]), size = this.store.elevation.cellSizeM;
    const keepR = this.farRadius ? this.farRadius + FAR_KEEP_M : 0;
    const kept = new Set(farBlocksWithin(this.centre, centreCell, keepR, size, cellRect).map(b => b.key));
    for (const key of [...this.far.keys()]) if (!kept.has(key)) this.dropFar(key);
    for (const key of [...this.farPending]) if (!kept.has(key)) this.farPending.delete(key);
    for (const { key } of farBlocksWithin(this.centre, centreCell, this.farRadius, size, cellRect)) {
      if (this.far.has(key) || this.farPending.has(key) || this.farEmpty.has(key)) continue;
      const cells = farBlockCells(key).filter(k => this.store.covers(k));
      if (!cells.length) { this.farEmpty.add(key); continue; }
      if (cells.every(k => resident.has(k))) continue;
      this.farPending.add(key);
      this.worker?.postMessage({ type: 'far', key, gen: this.gen });
    }
  }

  private installFar(b: BuiltFar): void {
    const THREE = this.THREE, t0 = performance.now();
    this.dropFar(b.key);
    if (!this.base.far) { this.base.far = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 }); this.base.far.color.multiplyScalar(FLAT_GROUND_GAIN); this.blendMaterial(this.base.far, 'vertex'); }
    const group = new THREE.Group(), parts = new Map<string, any>();
    group.name = `own-ground/far/${b.key}`;
    group.matrixAutoUpdate = false;
    for (const p of b.parts) {
      const mesh = new THREE.Mesh(this.geometry(p.mesh), this.base.far);
      mesh.name = `far/${p.key}`;
      mesh.matrixAutoUpdate = false;
      // Under the resident ring's ground (drawn first) and never in the shadow pass.
      mesh.renderOrder = -1;
      parts.set(p.key, mesh);
      group.add(mesh);
    }
    this.root.add(group);
    this.far.set(b.key, { key: b.key, group, parts, triangles: b.stats.triangles, bytes: b.stats.bytes });
    this.farStats.built++;
    this.farStats.buildMs.push(b.stats.buildMs);
    this.stats.installMs.push(performance.now() - t0);
    hitchMark('ground-install', t0, performance.now() - t0, b.stats.bytes, b.key);
    this.syncFar();
    this.host.repaint();
  }

  private dropFar(key: string): void {
    const f = this.far.get(key);
    if (!f) return;
    this.root.remove(f.group);
    for (const m of f.parts.values()) m.geometry.dispose();
    this.far.delete(key);
  }

  /**
   * Bumped on every residency change (a cell installed, dropped, or done dissolving: each ends in syncFar), so a
   * reader of coversRect (engine/overviewLayer.ts) knows when its answer may have changed.
   */
  coverRevision = 0;

  /** A far part hides once the resident ring draws its cell (after the cell's dissolve). */
  private syncFar(): void {
    this.coverRevision++;
    // A patch around the rider goes with its stand-in: once the whole cell has dissolved in, or the ring drops the cell.
    for (const key of [...this.patches.keys()]) {
      const r = this.resident.get(key);
      if (standInFate(this.wantedKeys.has(key), !!r, !!r?.fade) === 'drop') this.dropPatch(key);
    }
    // Roads first: a stand-in goes once its cell has dissolved in over it (the far part of that cell stays hidden under it).
    if (this.standIns.size) for (const key of [...this.standIns.keys()]) {
      const r = this.resident.get(key);
      const waits = GroundStore.neighbours(key).some(k => this.wantedKeys.has(k) && this.store.covers(k) && !this.resident.has(k));
      const fate = standInFate(true, !!r, !!r?.fade, waits), mesh = this.standIns.get(key)!.mesh;
      if (fate === 'drop') { this.dropStandIn(key); this.standInStats.replaced++; } else if (fate === 'sink' && mesh.position.z === 0) { mesh.position.z = -STAND_IN_SINK_M; mesh.updateMatrix(); mesh.updateMatrixWorld(true); }
    }
    for (const f of this.far.values()) for (const [key, mesh] of f.parts) {
      const r = this.resident.get(key);
      mesh.visible = (!r || !!r.fade || (r.pieces !== undefined && this.shortCells.has(key))) && !this.standIns.has(key);
    }
  }

  // ------------------------------------------------------------------ roads first (roadsFirst.ts)

  /** Ask a stand-in for every wanted cell not drawn yet, best first; drop the ones the ring no longer wants. */
  private askStandIns(keep: ReadonlySet<string>): void {
    for (const key of [...this.standIns.keys()]) if (!keep.has(key)) { this.dropStandIn(key); this.standInStats.dropped++; }
    for (const key of [...this.standInAsked.keys()]) if (!keep.has(key)) this.standInAsked.delete(key);
    for (let i = this.standInQueue.length - 1; i >= 0; i--) if (!keep.has(this.standInQueue[i].key)) this.standInQueue.splice(i, 1);
    if (!this.workers.length) return;
    const queued = new Set(this.standInQueue.map(b => b.key));
    // At the start (warm data, the hold prefetch), a cell whose full build an idle worker took gets no stand-in: asking
    // for all of them put the stand-ins' data-in ahead of the first ring, which came in ~0.5-1 s later. After the first
    // ring (a jump, a cold area: a cell on an idle worker still took ~2.8 s) every wanted cell gets one.
    if (!this.startRingDrawn && this.resident.size >= 9) this.startRingDrawn = true;
    const asks = standInAsks(this.wantedOrder, key => this.resident.has(key) || (!this.startRingDrawn && this.startedNow.has(key)) || this.standIns.has(key) || this.standInAsked.has(key) || this.standInEmpty.has(key) || queued.has(key), STAND_IN_IN_FLIGHT - this.standInAsked.size);
    for (const key of asks) {
      const loads = this.workers.map(() => 0);
      for (const wi of this.standInAsked.values()) loads[wi]++;
      const wi = standInWorker(loads);
      this.standInAsked.set(key, wi);
      this.standInStats.asked++;
      this.workers[wi].postMessage({ type: 'roads', key, gen: this.gen });
    }
  }

  private onStandIn(msg: any): void {
    const key: string | undefined = msg.type === 'roads' ? msg.key : msg.roads;
    if (msg.gen !== this.gen || key == null || !this.standInAsked.delete(key)) return;
    // A slot is free: the next best-ranked cell not drawn yet (after this reply is handled).
    queueMicrotask(() => { if (this.wantedKeys.size) this.askStandIns(this.wantedKeys); });
    if (msg.type === 'error') { this.stats.errors.push(`roads ${key}: ${msg.message}`.slice(0, 400)); return; }
    if (!msg.far) { this.standInEmpty.add(key); this.standInStats.empty++; return; }
    this.standInStats.built++;
    if (typeof msg.buildMs === 'number') this.standInStats.buildMs.push(msg.buildMs);
    if (typeof msg.inputMs === 'number') this.standInStats.inputMs.push(msg.inputMs);
    // Its cell already in (and dissolved): nothing to stand in for.
    const r = this.resident.get(key);
    if (r && !r.fade) { this.standInStats.unneeded++; return; }
    this.standInQueue.push(msg.far as BuiltFar);
    this.host.repaint();
  }

  private installStandIn(b: BuiltFar): void {
    const r = this.resident.get(b.key);
    if ((r && !r.fade) || !this.wantedKeys.has(b.key)) { this.standInStats.unneeded++; return; }
    const THREE = this.THREE, t0 = performance.now();
    this.dropStandIn(b.key);
    if (!this.base.standIn) {
      // The far ring's material, drawn behind the full ground where both are (a cell dissolving in over its stand-in).
      this.base.standIn = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 4 });
      this.base.standIn.color.multiplyScalar(FLAT_GROUND_GAIN);
      this.blendMaterial(this.base.standIn, 'vertex');
      sinkInBoxes(this.base.standIn, this.sunkBoxes, STAND_IN_SINK_M);
    }
    if (!this.standInGroup) { this.standInGroup = new THREE.Group(); this.standInGroup.name = 'own-ground/roads-first'; this.standInGroup.matrixAutoUpdate = false; this.root.add(this.standInGroup); }
    const part = b.parts[0];
    if (!part) { this.standInEmpty.add(b.key); return; }
    const mesh = new THREE.Mesh(this.geometry(part.mesh), this.base.standIn);
    mesh.name = `roads-first/${b.key}`;
    mesh.matrixAutoUpdate = false;
    mesh.renderOrder = -1;
    this.standInGroup.add(mesh);
    this.standIns.set(b.key, { mesh, triangles: b.stats.triangles, bytes: b.stats.bytes });
    this.standInStats.installed++;
    this.standInStats.triangles += b.stats.triangles;
    this.standInStats.firstAt ??= Math.round(performance.now());
    this.standInStats.installMs.push(performance.now() - t0);
    hitchMark('ground-install', t0, performance.now() - t0, b.stats.bytes, `roads:${b.key}`);
    this.syncFar();
    this.host.repaint();
  }

  private dropStandIn(key: string): void {
    const s = this.standIns.get(key);
    if (!s) return;
    this.standInGroup?.remove(s.mesh);
    s.mesh.geometry.dispose();
    this.standIns.delete(key);
  }

  private clearStandIns(): void {
    for (const key of [...this.standIns.keys()]) this.dropStandIn(key);
    this.standInAsked.clear();
    this.standInEmpty.clear();
    this.standInQueue.length = 0;
  }

  /** Whether a roads-first stand-in is drawn for cell `key` (measurement: scripts/perf/roads-sampler.js). */
  roadsFirstAt(key: string): boolean { return this.standIns.has(key); }

  /** The stand-ins so far: asked, built, installed, empty, thrown away, replaced by their cell; build and install ms. */
  roadsFirstStats(): Record<string, unknown> {
    const s = this.standInStats, med = (a: number[]) => { const v = [...a].sort((x, y) => x - y); return v.length ? Math.round(v[v.length >> 1] * 10) / 10 : null; };
    return { on: this.roadsFirstOn, asked: s.asked, built: s.built, installed: s.installed, empty: s.empty, unneeded: s.unneeded, dropped: s.dropped, replaced: s.replaced, drawn: this.standIns.size, inFlight: this.standInAsked.size, firstAt: s.firstAt, buildMsMedian: med(s.buildMs), inputMsMedian: med(s.inputMs), inputMsMax: s.inputMs.length ? Math.max(...s.inputMs) : null, installMsMedian: med(s.installMs), installMsMax: s.installMs.length ? Math.round(Math.max(...s.installMs) * 10) / 10 : null, trianglesMean: s.installed ? Math.round(s.triangles / s.installed) : null };
  }

  /** The page's own relief far from the rider goes. A phone keeps it near the rider and under the cells it wants: half a megabyte a square kilometre. */
  private evictHeights(keepM: number): void {
    if (!this.centre) return;
    const [x, y] = this.centre, gone = this.opts.ring === 'view' ? this.store.evictRelief(x, y, TOUCH_RELIEF_KEEP_M, this.wantedKeys) : this.store.evictRelief(x, y, keepM);
    if (gone) for (const key of [...this.prepared]) if (!this.wantedKeys.has(key)) this.prepared.delete(key);
    for (let i = this.prepareQueue.length - 1; i >= 0; i--) if (!this.wantedKeys.has(this.prepareQueue[i])) this.prepareQueue.splice(i, 1);
  }

  private readonly prepareQueue: string[] = [];
  private prepareActive = 0;

  private pacePrepareMainOn(): boolean {
    const g = globalThis as { __canalRecallPacePrepareMain?: boolean; location?: { search?: string } };
    if (typeof g.__canalRecallPacePrepareMain === 'boolean') return g.__canalRecallPacePrepareMain;
    const q = g.location?.search ?? '';
    if (/[?&]pacePrepareMain=(0|false|off)\b/.test(q)) return false;
    if (/[?&]pacePrepareMain=(1|true|on)\b/.test(q)) return true;
    return this.opts.detail === 'touch';
  }

  private prepareMain(key: string): void {
    if (this.prepared.has(key) || this.preparing.has(key) || this.prepareQueue.includes(key)) return;
    const hurried = this.covered() || uploadCoordinator().hurried() || typeof requestAnimationFrame !== 'function' || !this.pacePrepareMainOn();
    if (hurried) {
      this.runPrepareMain(key, false);
      return;
    }
    this.prepareQueue.push(key);
    this.pumpPrepareMain();
  }

  private pumpPrepareMain(): void {
    if (this.prepareActive > 0 || !this.prepareQueue.length) return;
    while (this.prepareQueue.length) {
      const next = this.prepareQueue.shift()!;
      if (this.prepared.has(next) || this.preparing.has(next) || !this.wantedKeys.has(next)) continue;
      this.runPrepareMain(next, true);
      return;
    }
  }

  private runPrepareMain(key: string, paced: boolean): void {
    this.preparing.add(key);
    if (paced) this.prepareActive++;
    this.store.prepareCell(key).then(() => {
      this.prepared.add(key);
      this.surfaceRevision++;
      this.host.repaint();
    }).catch(error => this.stats.errors.push(`prepare ${key}: ${String(error)}`)).finally(() => {
      this.preparing.delete(key);
      if (paced) this.prepareActive = Math.max(0, this.prepareActive - 1);
      // Cells asked for before the view was known arrive when nobody wants them any more.
      if (this.opts.ring === 'view' && !this.preparing.size && !this.prepareQueue.length) this.evictHeights(0);
      this.restSoon();
      if (paced && this.prepareQueue.length) {
        if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => setTimeout(() => this.pumpPrepareMain(), 0));
        else setTimeout(() => this.pumpPrepareMain(), 0);
      }
    });
  }

  private onWorker(msg: any, wi?: number): void {
    this.restSoon();
    // The patch around the rider (groundPatch.ts): drawn while the cell is still pending; the whole cell replaces it.
    if (msg.type === 'patch') {
      const cell = msg.cell as BuiltCell;
      if (msg.gen === this.gen && this.pending.has(cell.key) && !this.resident.has(cell.key)) {
        (cell as BuiltCell & { arrival?: unknown }).arrival = { at: performance.now(), patch: true, ...(msg.timing && typeof msg.timing === 'object' ? msg.timing as object : {}) };
        this.patchQueue.push({ cell, rect: msg.rect as Rect });
        this.host.repaint();
      }
      return;
    }
    if (msg.type === 'cell' || (msg.type === 'error' && msg.key)) {
      this.release(msg.type === 'cell' ? msg.cell?.key : msg.key, wi);
      // After this reply is handled (installed, failed or stale): the freed slot takes the next cell.
      queueMicrotask(() => this.dispatch());
    }
    if (msg.type === 'ready') { this.startup.workerReadyAt ??= performance.now(); (this.startup.workerReady ??= [])[msg.index ?? 0] = Math.round(performance.now()); this.startPrefetch(); if (typeof msg.finishedGround === 'string') this.startup.finishedGround = msg.finishedGround; if (typeof msg.initMs === 'number') this.startup.workerInitMs ??= msg.initMs; this.workerReady = true; this.workerRailCells = typeof msg.railCells === 'number' ? msg.railCells : null; return; }
    if (msg.type === 'roads' || (msg.type === 'error' && msg.roads)) { this.onStandIn(msg); return; }
    if (msg.type === 'error' && msg.far) { this.stats.errors.push(`far ${msg.far}: ${msg.message}`.slice(0, 400)); this.farPending.delete(msg.far); return; }
    if (msg.type === 'far') {
      if (msg.gen !== this.gen || !this.farPending.delete(msg.key)) return;
      if (msg.far) this.installFar(msg.far as BuiltFar); else this.farEmpty.add(msg.key);
      return;
    }
    if (msg.type === 'error') { this.stats.errors.push(`${msg.key ?? ''}: ${msg.message}`.slice(0, 400)); if (msg.key) { this.pending.delete(msg.key); this.discards.error++; if (this.requeueOn) this.retries.fail(msg.key, performance.now()); } return; }
    if (msg.type !== 'cell' || msg.gen !== this.gen) return;
    const cell = msg.cell as BuiltCell;
    // Cut to squares asked for before the view turned on: the newer ask is on its way. One the worker had to build comes whole.
    if (this.pending.get(cell.key) !== levelOf(cell.lod, cell.detail) || (cell.pieces !== undefined && cell.pieces !== this.askedPieces.get(cell.key))) { this.discards.stale++; return; }
    this.pending.delete(cell.key);
    this.retries.forget(cell.key);
    this.stats.cellsBuilt++;
    this.stats.buildMs.push(cell.stats.buildMs);
    this.stats.lastBuild = { key: cell.key, lod: cell.lod, detail: cell.detail, ...cell.stats };
    this.cellBuilds.set(cell.key, { ...cell.stats, lod: cell.lod, detail: cell.detail, ...(typeof msg.railFetch === 'string' ? { railFetch: msg.railFetch } : {}), ...(typeof msg.groundV2 === 'string' ? { groundV2: msg.groundV2 } : {}) });
    if (msg.pose) this.v2Poses.set(cell.key, msg.pose as PoseIndex); else if (this.v2Poses.size) this.v2Poses.delete(cell.key);
    (cell as BuiltCell & { arrival?: unknown }).arrival = { at: performance.now(), ...(msg.timing && typeof msg.timing === 'object' ? msg.timing as object : {}) };
    cell.finished = msg.railFetch === 'finished';
    this.installQueue.push(cell);
    this.host.repaint();
  }

  // ------------------------------------------------------------------ meshes

  /** On a touch ring the ground's textures let their pictures go once uploaded (pixelRelease.ts, `?texturePixels=1` keeps them). */
  private get pixels(): PixelRelease { return this.pixelRelease ??= new PixelRelease(!!this.opts.releaseArrays && !!this.opts.tilesOnly && !/[?&]texturePixels=1\b/.test((globalThis as { location?: { search?: string } }).location?.search ?? '')); }
  private pixelRelease: PixelRelease | null = null;
  private canvasTexture(size: number, metres: number, paint: (g: CanvasRenderingContext2D, s: number) => void): any {
    const THREE = this.THREE;
    const painted = () => { const c = document.createElement('canvas'); c.width = c.height = size; paint(c.getContext('2d')!, size); return c; };
    const t = this.pixels.after(new THREE.CanvasTexture(painted()), (x: any) => { x.image = painted(); x.needsUpdate = true; });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
    // Anisotropy from the one texture policy (look/texturePolicy.ts): 16 on desktop `high` (rails, kerbs and pavers at
    // the chase camera's grazing angle), 4 everywhere else and under `?texturePolicy=0`; three clamps it to the GPU's.
    t.anisotropy = pageTextureParams('ground', HIGH_ANISOTROPY).anisotropy; t.repeat.set(1 / metres, 1 / metres);
    return t;
  }

  /** `?railStripes=0` / `?railMinPx=0` (railStripes.ts): read once, when the materials are made. */
  private readonly railStripes = { stripes: railStripesFlag(), minPx: railMinPxFlag() };

  /** Base materials (as the prototype page); cut layers are cloned per cell with that cell's mask. */
  private makeMaterials(): void {
    const THREE = this.THREE;
    const { street: STREET_GROUND, tones: G } = groundPalette(this.opts.groundLook);
    const look = roadLookFlag(), lookTones = roadLookTones(STREET_GROUND, look), asphaltBase = lookTones.asphalt;
    let seed = 99;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    // One ImageData per texture, pixel for pixel the fillRect-per-block painter (groundNoise.ts).
    const noise = (g: CanvasRenderingContext2D, s: number, base: readonly number[], spread: number, grain = 2) => paintNoise(g, s, base, spread, grain, rnd);
    const pavers = (base: readonly number[], joint: string, metres: number, w: number, h: number) => this.canvasTexture(512, metres, (g, s) => {
      g.fillStyle = joint; g.fillRect(0, 0, s, s);
      const pw = s * w / metres, ph = s * h / metres;
      for (let row = 0, y = 0; y < s; row++, y += ph) for (let x = row % 2 ? -pw / 2 : 0; x < s; x += pw) {
        const v = (rnd() - 0.5) * 26;
        g.fillStyle = `rgb(${base[0] + v},${base[1] + v * 0.9},${base[2] + v * 0.8})`;
        g.fillRect(x + 1.5, y + 1.5, pw - 3, ph - 3);
      }
    });
    const grain = (g: CanvasRenderingContext2D, s: number, base: readonly number[], amp: { fine: number; stones: number; mottle: number }, seed: number) => {
      const off = asphaltGrain(s, amp, 8, seed), img = g.createImageData(s, s);
      for (let i = 0; i < off.length; i++) for (let c = 0; c < 3; c++) img.data[i * 4 + c] = Math.max(0, Math.min(255, Math.round(base[c] + off[i])));
      for (let i = 0; i < off.length; i++) img.data[i * 4 + 3] = 255;
      g.putImageData(img, 0, 0);
    };
    const std = (o: Record<string, unknown>) => new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0, ...o });
    // Lawn: faint mowing stripes, 1.25 m wide (half the 5 m tile at 256 px).
    const gardenGreen = levelsFlag() || trialOn(groundTrialFlags(), 'groundSettle') ? gardenTone(G.lawn, MEADOW_TONE.grey, MEADOW_TONE.darker) : gardenTone(G.lawn);
    const stripes = (g: CanvasRenderingContext2D, s: number) => { g.fillStyle = 'rgba(255,255,255,0.05)'; for (let x = 0; x < s; x += s / 4) g.fillRect(x, 0, s / 8, s); };
    // Leaf dabs: `n` round clumps of `rgb`, radius rMin..rMax px, a little darker or lighter each.
    const dabs = (g: CanvasRenderingContext2D, s: number, rgb: readonly number[], n: number, rMin: number, rMax: number) => {
      for (let i = 0; i < n; i++) {
        const v = (rnd() - 0.5) * 30, r = rMin + rnd() * (rMax - rMin), x = rnd() * s, y = rnd() * s;
        g.fillStyle = `rgb(${rgb[0] + v},${rgb[1] + v},${rgb[2] + v})`;
        for (const [dx, dy] of [[0, 0], [s, 0], [-s, 0], [0, s], [0, -s]]) { g.beginPath(); g.arc(x + dx, y + dy, r, 0, Math.PI * 2); g.fill(); }
      }
    };
    // Shared by the layers drawn as one level (paving and the OSM squares; asphalt and the OSM car parks).
    const pavingMap = pavers(lookTones.pavement, lookTones.pavementJoint ?? STREET_GROUND.pavement.joint, 2.1, 0.21, 0.105);
    const asphaltMap = this.canvasTexture(512, 4, (g, s) => grain(g, s, asphaltBase, { fine: 16, stones: 26, mottle: 2.5 }, 1));
    const M: Record<string, any> = {
      // Under a road look option the bare land draws the pavement (groundLook ROAD_LOOK_OPTIONS: beside a lighter pavement
      // the land's own tone is the seam at a junction).
      land: std({ map: look ? pavingMap : pavers(G.land.base, G.land.joint, 3, 0.3, 0.3) }),
      // Klinker carriageways: herringbone in mixed tones (streetTextures.ts), so a brick street never reads as cycle-path red.
      klinker: std({ map: this.canvasTexture(512, 2, (g, s) => {
        // `?klinkerTone=muted` (streetTextures klinkerTones, feedback 3802ecd9): one brick per street, brightness-led.
        const units = 20, px = s / units, base = lookTones.klinker, mode = klinkerToneFlag(), tones = klinkerTones(mode), jit = klinkerJitter(mode);
        g.fillStyle = STREET_GROUND.klinker.joint; g.fillRect(0, 0, s, s);
        for (const b of herringboneBricks(units, KLINKER_TONES.length)) {
          const t = tones[b.tone], v = (rnd() - 0.5) * jit;
          g.fillStyle = `rgb(${base[0] * t[0] + v},${base[1] * t[1] + v},${base[2] * t[2] + v})`;
          g.fillRect(b.x * px + 1.2, b.y * px + 1.2, b.w * px - 2.4, b.h * px - 2.4);
        }
      }), roughness: 0.9 }),
      // Inritten and parking bays of klinker (roads-v1 driveway / parking): the same herringbone, a muted grey brick
      // near the pavement, the tone mix halved (road look v2: the saturated klinker slabs read as wedges on the photo).
      brick: std({ map: this.canvasTexture(512, 2, (g, s) => {
        const units = 20, px = s / units, base = STREET_GROUND.brick.base;
        g.fillStyle = STREET_GROUND.brick.joint; g.fillRect(0, 0, s, s);
        for (const b of herringboneBricks(units, KLINKER_TONES.length)) {
          const t = KLINKER_TONES[b.tone].map(v => 1 + (v - 1) * 0.5), v = (rnd() - 0.5) * 12;
          g.fillStyle = `rgb(${base[0] * t[0] + v},${base[1] * t[1] + v},${base[2] * t[2] + v})`;
          g.fillRect(b.x * px + 1.2, b.y * px + 1.2, b.w * px - 2.4, b.h * px - 2.4);
        }
      }), roughness: 0.92 }),
      // Asphalt and the red cycle paths (issue #63): fine aggregate grain at ~8 mm a texel with sparse stones and a soft
      // 0.5 m mottle (streetTextures asphaltGrain, mean 0), mipmapped, so it is texture up close and the flat base at
      // chase distance (no shimmer: the mips average to the base). The red path's grain is subtler.
      asphalt: std({ map: asphaltMap }),
      cycle: std({ map: this.canvasTexture(512, 4, (g, s) => grain(g, s, [...STREET_GROUND.cycle.base], { fine: 10, stones: 14, mottle: 1.5 }, 2)), roughness: 0.85 }),
      // Pavements: grey-rose klinkers in stretcher bond (Amsterdam's gebakken klinker trottoir).
      paving: std({ map: pavingMap }),
      gravel: std({ map: this.canvasTexture(256, 4, (g, s) => noise(g, s, G.gravel, 30, 2)) }),
      // Vertex-tinted: white is the kerb tone, roadSurfaces KERB_SHADOW_TINT its shadow line (groundCell VERTEX_TINTED).
      kerb: std({ color: STREET_GROUND.kerb, roughness: 0.9, vertexColors: true }),
      paint: std({ color: STREET_GROUND.paint, roughness: 0.6 }),
      // Dark grooves (issue #52): the tram rails, matte (the kerbs' shadow lines take the same tone, roadSurfaces kerbShadowTint).
      // railLight (lane street-leftovers-20261211, `?railLight=1`): halfway from the groove to the asphalt (railLight.ts).
      tram: std({ color: trialOn(groundTrialFlags(), 'railLight') ? `rgb(${railLightTone(lookTones.rail, asphaltBase).join(',')})` : look ? `rgb(${lookTones.rail.join(',')})` : STREET_GROUND.rail, roughness: 0.9 }),
      // Railway tracks (railTracks.ts, issue #124): grey-brown ballast with concrete sleepers every 0.6 m across the bed's
      // top (u across, v along the track, one SLEEPER_TILE_M tile), the shoulders sampling the gravel column at u ≈ 0.
      ballast: std({ map: this.canvasTexture(256, SLEEPER_TILE_M, (g, s) => {
        noise(g, s, RAIL_TONES.ballast, 30, 2);
        const px = s / SLEEPER_TILE_M, sl = RAIL_TONES.sleeper;
        for (let y = 0; y < SLEEPER_TILE_M - 0.01; y += SLEEPER_TILE_M / 5) {
          const v = (rnd() - 0.5) * 10;
          // Under the rail stripe layer (railStripes.ts) the shader draws the sleepers; the draw is skipped, not the
          // random number, so every texture painted after this one stays the same.
          if (this.railStripes.stripes) continue;
          g.fillStyle = `rgb(${sl[0] + v},${sl[1] + v},${sl[2] + v})`;
          g.fillRect(0.25 * px, (y + 0.17) * px, (SLEEPER_TILE_M - 0.5) * px, 0.26 * px);
        }
        if (this.railStripes.stripes) return;
        // The rails as dark stripes along the track (issue #145): continuous at chase distance, under the ridge rails up close.
        g.fillStyle = `rgb(${RAIL_STRIPE.tone.join(',')})`;
        for (const [u0, u1] of railStripes()) g.fillRect(u0 * px, 0, (u1 - u0) * px, s);
      }), roughness: 1 }),
      track: std({ color: `rgb(${RAIL_TONES.track.join(',')})`, roughness: 0.55, metalness: 0.2 }),
      bollard: std({ color: STREET_GROUND.bollard, roughness: 0.7 }),
      park: std({ map: this.canvasTexture(256, 6, (g, s) => noise(g, s, G.park, 30, 3)), roughness: 1 }),
      wood: std({ map: this.canvasTexture(256, 6, (g, s) => noise(g, s, G.wood, 34, 3)), roughness: 1 }),
      // One material per level (lane road-look-continuity 2026-10-29): the OSM squares and paved areas draw the
      // pavement's paving (they were a fourth pale grey, 198,187,169, against the pavement's 183,174,161), and the OSM
      // car parks the carriageway's asphalt (126,125,120 was a seventh grey, darker than the road beside it).
      square: std({ map: pavingMap }),
      parking: std({ map: asphaltMap }),
      quay: std({ vertexColors: true }),
      deckBody: std({ vertexColors: true, roughness: 0.85 }),
      deckTop: std({ vertexColors: true, roughness: 0.85 }),
      // Matte water (user 2026-10-13 'do not need this reflection'); the mood pass's bluer tone (GROUND_TONES.water).
      water: std({ color: G.water, roughness: 0.65, envMapIntensity: 0.5 }),
      // Parks (parks.ts): textured surfaces, ponds like the canals, one vertex-coloured mesh each for hedges and furniture.
      lawn: std({ map: this.canvasTexture(256, 5, (g, s) => { noise(g, s, G.lawn, 18, 2); stripes(g, s); }), roughness: 1 }),
      // Courtyard green (groundCell COURTYARD_ROAD_M): the muted garden tone, no mowing stripes.
      // With ?levels=1 or ?groundSettle=1: open-ground meadows lose the grey-green cast (groundLook MEADOW_TONE).
      garden: std({ map: this.canvasTexture(256, 5, (g, s) => noise(g, s, gardenGreen, 18, 2)), roughness: 1 }),
      bed: std({ map: this.canvasTexture(256, 3, (g, s) => { noise(g, s, G.bed.soil, 24, 2); dabs(g, s, G.bed.leaf, 260, 3, 7); }), roughness: 1 }),
      shrub: std({ map: this.canvasTexture(256, 6, (g, s) => { noise(g, s, G.shrub.base, 22, 3); dabs(g, s, G.shrub.leaf, 160, 6, 14); }), roughness: 1 }),
      bark: std({ map: this.canvasTexture(256, 2, (g, s) => noise(g, s, G.bark, 40, 3)), roughness: 1 }),
      sand: std({ map: this.canvasTexture(256, 3, (g, s) => noise(g, s, G.sand, 22, 2)), roughness: 1 }),
      parkGravel: std({ map: this.canvasTexture(256, 3, (g, s) => noise(g, s, G.parkGravel, 34, 2)), roughness: 1 }),
      parkPath: std({ map: this.canvasTexture(256, 4, (g, s) => noise(g, s, G.parkPath, 16)), roughness: 0.92 }),
      pond: std({ color: G.pond, roughness: 0.6, envMapIntensity: 0.5 }),
      hedge: std({ vertexColors: true, roughness: 1, side: THREE.DoubleSide }),
      furniture: std({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }),
      // Bare unpaved ground (open-ground-v1, groundSurface.ts): earth and grit, painted last so every texture before it
      // keeps its random stream.
      bare: std({ map: this.canvasTexture(256, 4, (g, s) => { noise(g, s, G.bare.base, 26, 2); dabs(g, s, G.bare.grit, 220, 1, 3); }), roughness: 1 }),
      // Sports pitches (ground-extras-v1, groundExtras.ts): turf and clay in the orthophoto's tones, painted after `bare`
      // so every texture before them keeps its random stream.
      turf: std({ map: this.canvasTexture(256, 6, (g, s) => noise(g, s, [...EXTRA_TONES.turf], 10, 2)), roughness: 1 }),
      clay: std({ map: this.canvasTexture(256, 4, (g, s) => noise(g, s, [...EXTRA_TONES.clay], 12, 2)), roughness: 1 }),
    };
    // `?scans=` (look/scannedSurfaces.ts): the brick streets and bays take one scanned herringbone with relief, in their
    // own colours. Set after the table, so every painted texture keeps its random stream; the two painted ones are never uploaded.
    const scanned = scanOn('klinker') ? ['klinker', 'brick', 'klinkerRun', 'pavingTile', 'pavingSett', 'pavingSlab'] : [];
    if (scanned.length) {
      const scan = (id: ScannedSurfaceId) => this.pixels.after(scanTexture(THREE, id, pageTextureParams('ground', HIGH_ANISOTROPY).anisotropy, () => this.host.repaint()), (t: any) => fillScan(t, id, () => this.host.repaint()));
      const map = scan('klinker');
      map.repeat.setScalar(1 / SCANNED_SURFACES.klinker.metres);
      // Pavements by the city's paving register (paving/looks.ts): brick in running bond, concrete tiles. Their colour
      // comes with each surface; the palette's pavement stands in for a surface without one.
      const anisotropy = pageTextureParams('ground', HIGH_ANISOTROPY).anisotropy, run = scan('klinkerRun');
      run.repeat.set(1 / SCANNED_SURFACES.klinkerRun.metres, 1 / SCANNED_SURFACES.klinkerRun.across);
      const drawn = (pixels: () => Uint8Array, { px, metres }: { px: number; metres: number }) => {
        const t = this.pixels.after(new THREE.DataTexture(pixels(), px, px, THREE.RGBAFormat), (x: any) => { x.image = { data: pixels(), width: px, height: px }; x.needsUpdate = true; });
        Object.assign(t, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy, needsUpdate: true });
        t.repeat.setScalar(1 / metres);
        return t;
      };
      for (const [layer, map] of [['klinkerRun', run], ['pavingTile', drawn(tileScan, TILE_SCAN)], ['pavingSett', drawn(settScan, SETT_SCAN)], ['pavingSlab', drawn(slabScan, SLAB_SCAN)]] as const) M[layer] = std({ map, color: `rgb(${lookTones.pavement.map(Math.round).join(',')})` });
      for (const layer of ['klinker', 'brick']) { M[layer].map.dispose(); M[layer].map = map; M[layer].color.set(`rgb(${(layer === 'klinker' ? lookTones.klinker : STREET_GROUND.brick.base).map(Math.round).join(',')})`); }
    }
    // Grass (grassTexture.ts): one picture of blades, each kind in its own tone. After the table, as the scans.
    {
      const px = globalThis.matchMedia?.('(pointer: coarse)')?.matches ? 512 : 1024, map = new THREE.DataTexture(grassPixels(px), px, px, THREE.RGBAFormat);
      Object.assign(map, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, colorSpace: THREE.SRGBColorSpace, anisotropy: pageTextureParams('ground', HIGH_ANISOTROPY).anisotropy, needsUpdate: true });
      map.repeat.setScalar(1 / GRASS_M);
      for (const [layer, tone] of Object.entries({ lawn: G.lawn, park: G.park, wood: G.wood, garden: gardenGreen })) { M[layer].map.dispose(); M[layer].map = map; M[layer].color.set(`rgb(${tone.map(Math.round).join(',')})`).multiplyScalar(1 / GRASS_MEAN); }
    }
    for (const [layer, k] of Object.entries({ ...(redDedupeFlag() ? RED_OFFSET : OFFSET), ...(railOffsetFlag() ? RAIL_OFFSET : {}) })) Object.assign(M[layer], { polygonOffset: true, polygonOffsetFactor: -k!, polygonOffsetUnits: -2 * k! });
    // Level sunlit ground draws its palette luminance (groundLight.ts); objects standing on it keep the rig's light as the buildings do.
    for (const [layer, m] of Object.entries(M)) if (!UNGAINED.has(layer)) m.color.multiplyScalar(FLAT_GROUND_GAIN);
    // The overview → city blend: every ground material (not the draped overlays below) is present early and takes its
    // colour from the flat palette tone the basemap draws (`flat`), so the shaded ground crossfades over the flat one.
    // The basemap's tones are look/sunny.ts `groundTokens` (basemapPalette.ts); the ground fades from the same strings.
    // One table with the overview tiles (overviewTiles/layerColours.ts), so the flat map and the fading ground agree.
    const flat = flatLayerTones(groundPalette(this.opts.groundLook)) as Record<string, readonly number[] | string | 'vertex'>;
    // The livelier light lifts every tone; the pale and the coloured layers go back to their own (groundLight.ts litGain).
    // Paving, bare land and squares are painted in the road look's pavement, bridge decks in their vertex tone.
    for (const [layer, m] of Object.entries(M)) {
      if (UNGAINED.has(layer) || keepsLift(layer)) continue;
      const base = PAVEMENT_LAYERS.has(layer) ? lookTones.pavement : layer === 'deckTop' ? VERTEX_TOP_TONES.deckTop : flat[layer];
      if (!base || base === 'vertex') continue;
      const [r, g, b] = litGain(toneRgb(base));
      m.color.r *= r; m.color.g *= g; m.color.b *= b;
    }
    // Lever 2 of the #161 design note (look/markingFade.ts, `?markingFade=1`): far paint and cycle-path red fade into the
    // asphalt's albedo (its texture averages to the base tone; the material colour carries the ground gain).
    const asphaltAlbedo = new THREE.Color(`rgb(${asphaltBase.map(Math.round).join(',')})`).multiplyScalar(UNGAINED.has('asphalt') ? 1 : FLAT_GROUND_GAIN).toArray();
    // Canal water and quay walls (canalSurfaces.ts, `?canalLook=0`: one flat colour each).
    const surfaces: Record<string, SurfaceEdit> = {};
    if (canalLookOn()) {
      const brick = this.pixels.after(scanTexture(THREE, 'brick', pageTextureParams('ground', HIGH_ANISOTROPY).anisotropy, () => this.host.repaint()), (t: any) => fillScan(t, 'brick', () => this.host.repaint()));
      surfaces.water = surfaces.pond = waterSurface(this.canalTime);
      surfaces.quay = quaySurface({ value: brick }, QUAY);
      surfaces.deckBody = bridgeSurface({ value: brick }, BRIDGE_TONES);
      M.water.color.set(CANAL_WATER.body); M.pond.color.set(CANAL_WATER.body);
      // The water of livelyWater.ts instead (`?water=0`: the one above).
      if (livelyWaterOn()) {
        if (copiesFrame()) this.canalSeen = new CanalSeen(THREE);
        this.shoreWater = true;
        surfaces.water = surfaces.pond = livelyWaterSurface(this.canalTime, { value: rippleTexture(THREE, pageTextureParams('ground', HIGH_ANISOTROPY).anisotropy) }, this.canalSeen?.uniforms ?? null);
        M.water.color.set(LIVELY_WATER.body); M.pond.color.set(LIVELY_WATER.body);
      }
      for (const layer of ['water', 'pond']) { M[layer].roughness = 1; M[layer].envMapIntensity = 0; }
    }
    const marking = (layer: string) => (layer in MARKING_FADE_STRENGTH ? { tone: asphaltAlbedo, strength: MARKING_FADE_STRENGTH[layer as keyof typeof MARKING_FADE_STRENGTH] } : null);
    for (const [layer, m] of Object.entries(M)) this.blendMaterial(m, flat[layer] ?? 'vertex', marking(layer), scanned.includes(layer), layer === 'paint', surfaces[layer] ?? null);
    // Rails as their own layer on the bed (railStripes.ts, lane R1-B #224); off: the baked tile above, nothing installed.
    installRailStripes(M.ballast, this.railStripes);
    // Overlays: the game's own route / active-street colours (vector-map.js), draped.
    const overlay = (color: string, k: number, o: Record<string, unknown> = {}) => new THREE.MeshBasicMaterial({ color, polygonOffset: true, polygonOffsetFactor: -k, polygonOffsetUnits: -2 * k, ...o });
    M.routeCasing = overlay('#03121c', 5, { transparent: true, opacity: 0.75, depthWrite: false, fog: false });
    // The route band stays clear of the depth fade haze (look/depthFade.ts): the corridor is what the rider reads.
    M.route = overlay('#38BDF8', 6, { transparent: true, opacity: 0.9, depthWrite: false, fog: false });
    M.highlight = overlay('#38BDF8', 7, { transparent: true, opacity: 0.96, depthWrite: false });
    M.destination = overlay('#f97316', 7, { transparent: true, opacity: 0.85, depthWrite: false });
    // The painted arrow before a crossing: road paint, but clear of haze and night, because the rider steers by it.
    M.roadArrowRim = overlay('#10181d', 7, { transparent: true, opacity: ROAD_ARROW_RIM_OPACITY, depthWrite: false, fog: false });
    M.roadArrow = overlay('#ffffff', 8, { transparent: true, opacity: ROAD_ARROW_OPACITY, depthWrite: false, fog: false });
    M.roadArrowGhost = overlay('#ffffff', 8, { transparent: true, opacity: 0, depthWrite: false, depthTest: false, fog: false, visible: false });
    Object.assign(this.base, M);
  }

  /**
   * Every ground program a cell can use (each layer's base; a cut or dissolving clone shares its program),
   * compiled once when the frame first draws (the base materials hold them for the session). Before this,
   * each arriving cell compiled its dissolve programs in the frame it first drew, and released them when
   * its dissolve ended, so the next cell compiled them again: ~90 program links in the first seconds of a
   * ride and three's first-use link waits inside MapLibre's frame (docs/perf-motion-stutter-20261016.md).
   * Same materials and cache keys as the cells', so the cells reuse these programs.
   */
  private precompiled = false;
  /** A touch device's warm-up still to compile (one mesh per material variant), and where it resumes. */
  private precompileQueue: { meshes: any[]; next: number; lastStep: number | null } | null = null;
  private precompile(): void {
    const renderer = this.frame?.renderer;
    if (!renderer || typeof this.frame.compile !== 'function') return;
    this.precompiled = true;
    const THREE = this.THREE;
    // The cells' attribute set (geometry()): normals and uvs are part of a program's key, colours where a layer uses them.
    const plain = new THREE.BufferGeometry();
    plain.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
    plain.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(9), 3));
    plain.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(6), 2));
    const coloured = plain.clone();
    coloured.setAttribute('color', new THREE.BufferAttribute(new Float32Array(9), 3));
    const group = new THREE.Group();
    // The route band, street highlight and destination ring are laid mid-ride; warm them first so touch queues finish them before 7 s.
    const bare = new THREE.BufferGeometry().setAttribute('position', plain.getAttribute('position'));
    for (const name of ['route', 'highlight', 'destination']) if (this.base[name]) group.add(new THREE.Mesh(bare, this.base[name]));
    for (const layer of GROUND_LAYERS) {
      const base = this.base[layer];
      if (!base) continue;
      // One per layer: a cut or dissolving clone shares its base's program (groundMaterial.ts).
      const mesh = new THREE.Mesh(base.vertexColors ? coloured : plain, base);
      mesh.receiveShadow = true;
      mesh.castShadow = layer === 'deckBody' || layer === 'hedge' || layer === 'furniture';
      group.add(mesh);
    }
    group.updateMatrixWorld(true);
    this.canalSeen?.compile(object => this.frame.compile(object));
    const budget = this.opts.precompilePerFrame ?? Infinity;
    if (!(budget < Infinity)) { this.frame.compile(group); return; }
    // Touch: a few new programs per frame instead of ~21 links in one task (the burst a Firefox Android GPU
    // process died in, twice, CANAL-RECALL-7/-N). A cell that arrives first compiles what it needs itself.
    this.precompileQueue = { meshes: [...group.children], next: 0, lastStep: null };
    this.precompileStep();
  }

  private precompileStep(): void {
    const q = this.precompileQueue, renderer = this.frame?.renderer;
    if (!q || !renderer) return;
    const now = performance.now();
    if (!precompileStepDue(now, q.lastStep)) { this.host.repaint(); return; }
    q.lastStep = now;
    q.next = compileWithinBudget(q.meshes, q.next, this.opts.precompilePerFrame ?? Infinity, mesh => this.frame.compile(mesh), () => renderer.info?.programs?.length ?? 0);
    if (q.next >= q.meshes.length) this.precompileQueue = null;
    else this.host.repaint();
  }

  /** A clone of a base material that discards fragments over water by this cell's mask (same program as the base). */
  private cutMaterial(layer: GroundLayer, uniforms: Record<string, { value: unknown }>): any {
    return cutClone(this.base[layer], uniforms as any, CUT[layer]!);
  }

  /**
   * While the ground is becoming present (presence < 1) its materials alpha-blend over the flat basemap (a smooth
   * crossfade: a screen-door dither re-randomised under the moving camera and read as sparkle, ~6 % of the view per
   * 0.1 zoom). Opaque again once present, so the ride itself draws exactly as before. Toggled only on the crossing.
   */
  private groundTransparent = false;
  private setGroundTransparent(on: boolean): void {
    if (on === this.groundTransparent) return;
    this.groundTransparent = on;
    const all = new Set<any>();
    for (const [layer, m] of Object.entries(this.base)) if (!['routeCasing', 'route', 'highlight', 'destination', 'roadArrow', 'roadArrowRim', 'roadArrowGhost'].includes(layer)) all.add(m);
    for (const r of [...this.resident.values(), ...this.patches.values()]) {
      for (const m of r.materials) all.add(m);
      for (const f of r.fade?.meshes ?? []) all.add(f.clone);
    }
    for (const m of all) { m.transparent = on; m.needsUpdate = true; }
  }

  /**
   * Patch a base ground material with the ground's shader edits (groundMaterial.ts): the dissolve always, and for the
   * overview blend (transition on) its alpha is the presence
   * (`presenceOf(b)`, blended only while `setGroundTransparent`), and its output colour mixes from `flat` (the palette tone the basemap draws, sRGB; 'vertex' =
   * its own vertex colour) to the lit, textured ground by `b`.
   */
  private blendMaterial(m: any, flat: readonly number[] | string | 'vertex', marking: GroundMarking | null = null, scan = false, bays = false, surface: SurfaceEdit | null = null): void {
    if (!this.opts.transition) { groundProgram(m, null, marking, scan, bays, surface); return; }
    const rgb = flat === 'vertex' ? 'vertex' : typeof flat === 'string' ? new this.THREE.Color(flat).convertLinearToSRGB().toArray() : (flat as number[]).map(v => v / 255);
    groundProgram(m, { blend: this.blendUniform, presence: this.presenceUniform, flat: rgb }, marking, scan, bays, surface);
  }

  /**
   * A per-cell clone of `source` that dissolves by `fade.value` (0 → 1): a screen-door dither discard, so no blending
   * (no sorting against the map's own layers) and no change to the depth buffer. The dissolve is compiled into every
   * ground program (groundMaterial.ts), so the clone shares the source's program and only swaps the uniform.
   */
  private fadeMaterial(source: any, fade: { value: number }): any {
    return fadeClone(source, fade);
  }

  private stageGroundLayersOn(): boolean {
    const g = globalThis as { __canalRecallStageGroundLayers?: boolean; location?: { search?: string } };
    if (typeof g.__canalRecallStageGroundLayers === 'boolean') return g.__canalRecallStageGroundLayers;
    return !/[?&]stageGroundLayers=(0|false|off)\b/.test(g.location?.search ?? '');
  }

  /** Advance the dissolve of arriving cells; nothing runs (and nothing repaints) when no cell is fading. */
  private tickFades(): void {
    if (!this.fading.size) return;
    const now = performance.now();
    const coord = uploadCoordinator();
    for (const key of [...this.fading]) {
      const r = this.resident.get(key), f = r?.fade;
      if (!r || !f) { this.fading.delete(key); continue; }
      if (f.warming?.length) {
        if (f.bornFrame) { f.bornFrame = false; f.start = now; continue; }
        let warmed = 0;
        while (f.warming.length) {
          const next = f.warming[0];
          if (warmed > 0 && warmed + next.bytes > 2 * 1024 * 1024) break;
          if (!coord.tryConsume(next.bytes)) break;
          f.warming.shift()!.mesh.visible = true;
          warmed += next.bytes;
        }
        f.start = now;
        f.uniform.value = 0;
        continue;
      }
      const t = Math.min(1, (now - f.start) / this.opts.fadeMs);
      f.uniform.value = t;
      if (t >= 1) {
        for (const { mesh, original, clone } of f.meshes) { mesh.material = original; clone.dispose(); }
        r.fade = undefined;
        this.fading.delete(key);
        this.syncFar();
      }
    }
    this.host.repaint();
  }

  private geometry(p: GpuMesh): any {
    const g = this.packedGeometry(p);
    if (this.opts.releaseArrays) {
      // `count` stays; the bounding sphere is already set; nothing marks these
      // attributes for re-upload, so the CPU copy has no reader after this.
      for (const attribute of [...Object.values(g.attributes), g.index] as any[]) (attribute?.isInterleavedBufferAttribute ? attribute.data : attribute)?.onUpload(releaseArray);
    }
    return g;
  }

  /**
   * One layer's geometries: the whole mesh, or with `tiles` > 1 one per tile (cellTiles.ts) over the same vertex
   * buffers, each with its own index and bounding sphere so three.js culls the tiles off screen. A tile's fade clone
   * and material are the layer's; the dispose in drop() runs over every tile.
   */
  /**
   * Cut a layer mesh into `tiles`×`tiles` culled tiles over its own buffers (rendererShared/tiledGeometry.ts); the
   * shared frame draws it whole or through the tiles per frame. With `releaseArrays` (phones) the tiles are the only
   * draw: the mesh's own index is dropped instead of kept on the CPU for a whole draw.
   */
  private tile(mesh: any, tiles?: CellTile[] | null, n = this.opts.tiles): void {
    if (n <= 1) return;
    const tilesOnly = this.opts.tilesOnly;
    // A phone keeps no CPU copy of a whole index (`tilesOnly`); spans rewrite the index in place and need none.
    // `tiles`: cut in the worker (cellTiles.ts layerTiles, the same partition), so only the wrapping runs here.
    if (cutMesh(this.THREE, mesh, n, TILE_MIN_TRIANGLES, { release: !!this.opts.releaseArrays, tilesOnly, tiles }) && tilesOnly && mesh.userData.tiles?.length) mesh.geometry.setIndex(null);
  }

  private packedGeometry(p: GpuMesh): any {
    const THREE = this.THREE;
    const g = new THREE.BufferGeometry();
    if (isCompact(p)) {
      // The uv is the position's x, y (compactMesh.ts): one GPU buffer, two views. Normals and linear colours normalised.
      const shared = new THREE.InterleavedBuffer(p.positions, 3);
      g.setAttribute('position', new THREE.InterleavedBufferAttribute(shared, 3, 0));
      // A track's bed keeps its own uv (compactMesh UV_LAYERS: sleepers across, rails along the track).
      g.setAttribute('uv', p.uvs ? new THREE.BufferAttribute(p.uvs, 2) : new THREE.InterleavedBufferAttribute(shared, 2, 0));
      // `?alignVertices=1`: on 4-byte steps (rendererShared/alignedAttribute.ts).
      g.setAttribute('normal', alignedAttribute(THREE, p.normals, 3, true));
      if (p.colors) g.setAttribute('color', alignedAttribute(THREE, p.colors, 3, true));
      if (p.look) g.setAttribute('surfaceLook', new THREE.BufferAttribute(p.look, 4, true));
      g.setIndex(new THREE.BufferAttribute(p.indices, 1));
      const sphere = boundingSphereOf(p.positions);
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(...sphere.center), sphere.radius);
      return g;
    }
    g.setAttribute('position', new THREE.BufferAttribute(p.positions, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(p.normals, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(p.uvs, 2));
    if (p.look) g.setAttribute('surfaceLook', new THREE.BufferAttribute(p.look, 4, true));
    if (p.colors) {
      // Vertex colours are authored in sRGB; three expects linear.
      const c = p.colors;
      for (let i = 0; i < c.length; i++) c[i] = Math.pow(c[i], 2.2);
      g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    }
    g.setIndex(new THREE.BufferAttribute(p.indices, 1));
    // three's computeBoundingSphere, without its per-vertex attribute accessors (geometryBounds.ts).
    const sphere = boundingSphereOf(p.positions);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(...sphere.center), sphere.radius);
    return g;
  }

  private install(cell: BuiltCell): void {
    if (!this.wantedCells().some(w => w.key === cell.key && w.lod === cell.lod && w.detail === cell.detail)) {
      this.discards.install++;
      // The ring changed between request and install (a cell crossed NEAR_M, the radius stepped): ask for what it wants
      // now on the next frame, not after the next 60 m move (a stationary rider kept the old LOD or no cell, #232).
      if (this.requeueOn) { this.residencyAt = null; this.discards.requeued++; this.host.repaint(); }
      return;
    }
    const t0 = performance.now();
    // A cell swapping its LOD or its detail keeps the picture (same colours): only a cell new to the ring fades in.
    // Not under the loading screen: a dissolve nobody sees only kept settle.ts's ownGround check waiting (startHold.ts).
    const arriving = !this.resident.has(cell.key) && this.opts.fadeMs > 0 && !this.covered();
    this.drop(cell.key);
    const { resident, bytes } = this.mount(cell, arriving);
    this.resident.set(cell.key, resident);
    if (this.shortCells.has(cell.key) && this.footprint && piecesCover(cell.pieces, this.pieces(cell.rect, PIECES_SEEN))) { const rest = new Set(this.shortCells); rest.delete(cell.key); this.shortCells = rest; }
    if (resident.fade) this.fading.add(cell.key);
    this.syncFar();
    this.stats.installMs.push(performance.now() - t0);
    hitchMark('ground-install', t0, performance.now() - t0, bytes, cell.key);
    const asked = this.requestedAt.get(`${cell.key}:${levelOf(cell.lod, cell.detail)}`);
    if (asked !== undefined) { this.stats.latencyMs.push(performance.now() - asked); this.requestedAt.delete(`${cell.key}:${levelOf(cell.lod, cell.detail)}`); }
    this.noteInstall(cell, t0, asked);
    this.frame.invalidateShadows?.();
    this.host.repaint();
  }

  /** The start's record of one install (`startup.cells`). */
  private noteInstall(cell: BuiltCell, t0: number, asked: number | undefined): void {
    const now = performance.now(), arrival = (cell as BuiltCell & { arrival?: { at: number } }).arrival;
    this.startup.firstInstallAt ??= now;
    const { at: arrivedAt, ...timing } = arrival ?? { at: undefined };
    this.startup.cells.push({ key: cell.key, lod: cell.lod, detail: cell.detail, installedAt: Math.round(now), latencyMs: asked === undefined ? null : Math.round(now - asked), ...timing, queuedMs: arrivedAt == null ? null : Math.round(t0 - arrivedAt), installMs: Math.round(now - t0) });
    if (this.startup.cells.length > 200) this.startup.cells.shift();
  }

  /** The patch around the rider (groundPatch.ts): drawn until its whole cell is in, never `resident`. */
  private installPatch({ cell, rect }: { cell: BuiltCell; rect: Rect }): void {
    if (this.resident.has(cell.key) || !this.wantedKeys.has(cell.key)) return;
    const t0 = performance.now();
    this.dropPatch(cell.key);
    const { resident, bytes } = this.mount(cell, false, true);
    this.patches.set(cell.key, resident);
    this.patchRects.set(cell.key, rect);
    this.sunkBoxes.value = sinkBoxes(this.patchRects.values(), SINK_BOXES);
    this.startup.patchAt ??= Math.round(performance.now());
    hitchMark('ground-install', t0, performance.now() - t0, bytes, `patch:${cell.key}`);
    this.noteInstall(cell, t0, this.requestedAt.get(`${cell.key}:${levelOf(cell.lod, cell.detail)}`));
    this.frame.invalidateShadows?.();
    this.host.repaint();
  }

  private dropPatch(key: string): void {
    const p = this.patches.get(key);
    if (!p) return;
    this.patches.delete(key);
    this.patchRects.delete(key);
    this.sunkBoxes.value = sinkBoxes(this.patchRects.values(), SINK_BOXES);
    this.release3d(p);
  }

  /** A built cell's meshes and materials, on the scene; `arriving`: dissolving in. */
  private mount(cell: BuiltCell, arriving: boolean, patch = false): { resident: Resident; bytes: number } {
    const THREE = this.THREE;
    const group = new THREE.Group();
    group.name = `own-ground/${cell.key}/lod${cell.lod}${cell.detail === 'touch' ? '-touch' : ''}`;
    const materials: any[] = [], textures: any[] = [];
    let uniforms: Record<string, { value: unknown }> | null = null;
    if (cell.mask) {
      const tex = this.pixels.once(new THREE.DataTexture(cell.mask.texels, cell.mask.width, cell.mask.height, THREE.RGFormat, THREE.UnsignedByteType));
      tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = false; tex.unpackAlignment = 2; tex.needsUpdate = true;
      try { this.frame?.renderer?.initTexture?.(tex); } catch { /* context unavailable */ }
      textures.push(tex);
      uniforms = { waterMask: { value: tex }, maskOrigin: { value: new THREE.Vector2(cell.mask.x0, cell.mask.y0) }, maskSize: { value: new THREE.Vector2(cell.mask.width * cell.mask.res, cell.mask.height * cell.mask.res) } };
    }
    let triangles = 0, bytes = 0, initialBytes = 0;
    const stageWarming = arriving && !patch && !this.covered() && (cell.stats?.bytes ?? 0) > 2 * 1024 * 1024 && this.stageGroundLayersOn();
    const fade: Fade | undefined = arriving ? { start: performance.now(), uniform: { value: 0 }, meshes: [], ...(stageWarming ? { warming: [], bornFrame: true } : {}) } : undefined;
    for (const layer of GROUND_LAYERS) {
      const p = cell.layers[layer];
      if (!p) continue;
      const layerBytes = gpuMeshBytes(p as GpuMesh);
      let material = this.base[layer];
      if (uniforms && CUT[layer]) { material = this.cutMaterial(layer, uniforms); materials.push(material); }
      else if (uniforms && this.shoreWater && layer === 'water') { material = cutClone(this.base[layer], uniforms as any, 'keep'); materials.push(material); }
      const original = material;
      if (fade) material = this.fadeMaterial(original, fade.uniform);
      const mesh = new THREE.Mesh(this.geometry(p), material);
      if (fade) fade.meshes.push({ mesh, original, clone: material });
      mesh.name = layer;
      mesh.matrixAutoUpdate = false;
      mesh.receiveShadow = true;
      // Deck bodies, hedges and park furniture stand up; the rest is ground.
      mesh.castShadow = layer === 'deckBody' || layer === 'hedge' || layer === 'furniture';
      mesh.renderOrder = layer === 'water' || layer === 'quay' ? 0 : layer === 'land' ? 1 : 2;
      this.tile(mesh, cell.tiles ? cell.tiles[layer] ?? null : undefined, pieceTileGrid(cellTileGrid(this.opts.tiles, this.opts.nearTiles, cell.lod, cell.detail), cell.pieces));
      if (this.canalSeen && layer === 'water') for (const o of [mesh, ...(mesh.userData.tiles ?? [])]) { const before = o.onBeforeRender; o.onBeforeRender = (...a: unknown[]) => { this.waterDrawn = true; before.apply(o, a); }; }
      if (!patch && this.reachM > 0 && cell.lod === 0 && cell.detail === 'full' && REACH_LAYERS.has(layer)) this.reachMeshes.set(cell.key, [...(this.reachMeshes.get(cell.key) ?? []), mesh]);
      if (fade?.warming) {
        if (initialBytes === 0 || initialBytes + layerBytes <= 2 * 1024 * 1024) initialBytes += layerBytes;
        else { mesh.visible = false; fade.warming.push({ mesh, bytes: layerBytes }); }
      }
      group.add(mesh);
      triangles += p.indices.length / 3;
      bytes += layerBytes;
    }
    group.matrixAutoUpdate = false;
    this.root.add(group);
    return { resident: { key: cell.key, lod: cell.lod, detail: cell.detail, pieces: cell.pieces, finished: cell.finished, group, materials, textures, triangles, bytes, maskInfo: cell.mask ? { x0: cell.mask.x0, y0: cell.mask.y0, res: cell.mask.res } : null, fade }, bytes };
  }

  private drop(key: string): void {
    const r = this.resident.get(key);
    if (!r) return;
    this.reachMeshes.delete(key);
    this.fading.delete(key);
    this.release3d(r);
    this.resident.delete(key);
    this.v2Poses.delete(key);
    this.syncFar();
  }

  private release3d(r: Resident): void {
    this.root.remove(r.group);
    for (const f of r.fade?.meshes ?? []) f.clone.dispose();
    r.group.traverse((o: any) => { if (o.isMesh && !o.userData?.tile) o.geometry.dispose(); });
    for (const o of [...r.group.children]) disposeTiles(o);
    for (const m of r.materials) m.dispose();
    for (const t of r.textures) t.dispose();
  }

  // ------------------------------------------------------------------ surface queries

  /** Riding-surface height (scene z, metres above +1.37 NAP ≈ the old street level) under a lng/lat. */
  heightAt(lngLat: LngLat, heading?: Vec2): number {
    if (!this.ready) return 0;
    const [x, y] = toLocal(lngLat[0], lngLat[1]);
    return heading ? this.store.surface.heightForHeading(x, y, heading) : this.store.surface.height(x, y);
  }

  /** Relief only (no decks) under a lng/lat, or undefined while it is not resident. */
  groundAt(lngLat: LngLat): number | undefined {
    if (!this.ready) return undefined;
    const [x, y] = toLocal(lngLat[0], lngLat[1]);
    return this.store.hasRelief(x, y) ? this.store.surface.ground(x, y) : undefined;
  }

  /**
   * A footprint's base, or undefined while the relief there is not resident. Lane F4 (feedback 2026-11-13, the
   * Kinkerbrug approach): the street wall's level (placement.ts frontBase), the wall feet draped to the relief by the
   * lifts (`footHeight`); `?groundFronts=0` keeps the prototype's rule, the lowest relief along it (nothing floats, but
   * a street over its yards buried the ground floor).
   */
  /**
   * `?basesIdleSkip` (baseStamp.ts): what every footprint base reads besides its ring, now; null while not ready. A
   * consumer that took one keeps a base whose box `baseChangedSince` says is unchanged, without asking footprintBase.
   */
  baseStamp(): BaseStamp | null { return this.ready ? takeBaseStamp(this.store, groundFrontsOn(), bridgeHousesOn()) : null; }
  /** Whether a footprint base within the local box (own ground metres) may differ from what it was at `stamp`. */
  baseChangedSince(stamp: BaseStamp | null | undefined, x0: number, y0: number, x1: number, y1: number): boolean {
    return !this.ready || baseChangedSince(stamp, this.store, groundFrontsOn(), bridgeHousesOn(), x0, y0, x1, y1, this.stampRd);
  }
  private readonly stampRd = new Float64Array(2);

  footprintBase(ring: readonly LngLat[], fronts0: readonly LngLat[] | null = null): number | null | undefined {
    if (!this.ready || ring.length < 3) return undefined;
    // Lane r24-c (note c361c847): a booth on or beside a bridge deck sits on the deck top (bridgeHouses.ts).
    if (bridgeHousesOn()) { const seat = this.bridgeHouse(ring); if (seat) return seat.base; }
    const at = shopBaseOn() ? fronts0 : null, atKey = at?.length ?? 0;
    if (!baseMemoOn()) return this.computeFootprintBase(ring, null, at);
    const store = this.store, fronts = groundFrontsOn(), field = store.field;
    const v0 = field.version, v1 = store.surface.cutVersion, v2 = store.surface.fallbackZ;
    const hit = this.baseMemo.get(ring);
    // Good while no relief tile under it changed (tiles land and leave all ride long, mostly elsewhere), the cuts and
    // the fallback are the ones it was taken with, and the store is the same.
    if (hit && hit.at === atKey && hit.cuts === v1 && hit.fallback === v2 && hit.fronts === fronts && hit.store === store && hit.surface === store.surface && hit.f === field
      && (hit.field === v0 || !field.changedSince(hit.field, hit.box[0], hit.box[1], hit.box[2], hit.box[3]))) {
      hit.field = v0;
      this.baseMemoStats.hits++;
      return hit.base;
    }
    const box = new Float64Array(4);
    const base = this.computeFootprintBase(ring, box, at);
    this.baseMemoStats.misses++;
    // Not resident yet (undefined) is not remembered: it changes as tiles land without a version a ring could miss.
    if (base !== undefined) this.baseMemo.set(ring, { at: atKey, field: v0, cuts: v1, fallback: v2, fronts, store, surface: store.surface, f: field, base, box });
    return base;
  }
  /**
   * A footprint's bridge-house seat (bridgeHouses.ts), or null. Remembered per ring once its water and relief are
   * resident, against the number of decks placed (a deck placed later asks again). A 'pier' seat registers its pier
   * (drawn by syncBridgePiers) and every seat its box, inside which the wall feet do not drape (footHeight).
   */
  private bridgeHouse(ring: readonly LngLat[]): BridgeHouseSeat | null {
    const decks = this.store.surface.decks, hit = this.bridgeMemo.get(ring);
    if (hit && hit.decks === decks.length && hit.store === this.store) return hit.seat;
    const local = ring.map(p => toLocal(p[0], p[1]) as Vec2);
    if (local.length > 1 && local[0][0] === local[local.length - 1][0] && local[0][1] === local[local.length - 1][1]) local.pop();
    const remember = (seat: BridgeHouseSeat | null) => { this.bridgeMemo.set(ring, { decks: decks.length, store: this.store, seat }); return seat; };
    if (local.length < 3 || Math.abs(ringArea(local)) > BRIDGE_HOUSE_MAX_AREA_M2) return remember(null);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [x, y] of local) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    const pad = BRIDGE_HOUSE_BESIDE_M + 1;
    if (!this.store.surface.decksIn(x0 - pad, y0 - pad, x1 + pad, y1 + pad)) return remember(null);
    // Not yet resident: the relief rule answers for now, and the next call asks again.
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    if (this.store.wetAt(cx, cy) === undefined || !local.every(p => this.store.hasRelief(p[0], p[1]))) return null;
    const store = this.store;
    const seat = bridgeHouseSeat(local, { wet: (x, y) => store.wetAt(x, y) === true, decks, waterZ: (x, y) => store.waterZ(x, y) }, frontBase(local, store.surface.ground).base);
    if (seat) {
      const key = `${cx.toFixed(1)},${cy.toFixed(1)}`;
      if (!this.bridgeHouses.has(key)) {
        this.bridgeHouses.set(key, { local, seat, box: [x0 - 0.3, y0 - 0.3, x1 + 0.3, y1 + 0.3] });
        if (seat.kind === 'pier') this.piersDirty = true;
      }
    }
    return remember(seat);
  }
  private bridgeMemo = new WeakMap<readonly LngLat[], { decks: number; store: GroundStore; seat: BridgeHouseSeat | null }>();
  /** Bridge houses seen so far, by centroid (local metres): their seats, outlines and boxes (bridgeHouse). */
  private readonly bridgeHouses = new Map<string, { local: Vec2[]; seat: BridgeHouseSeat; box: [number, number, number, number] }>();
  private piersDirty = false;
  private pierMeshObj: any = null;
  /** Bridge houses seen so far, for diagnostics and the e2e (centroid lng/lat, seat). */
  bridgeHouseList(): { at: LngLat; seat: BridgeHouseSeat }[] {
    return [...this.bridgeHouses.values()].map(h => {
      const cx = h.local.reduce((t, p) => t + p[0], 0) / h.local.length, cy = h.local.reduce((t, p) => t + p[1], 0) / h.local.length;
      return { at: fromLocal(cx, cy) as LngLat, seat: h.seat };
    });
  }
  /** The piers under the 'pier' bridge houses: one vertex-coloured mesh, rebuilt when a new one registers. */
  private syncBridgePiers(): void {
    if (!this.piersDirty || !this.THREE) return;
    this.piersDirty = false;
    const THREE = this.THREE;
    if (this.pierMeshObj) { this.root.remove(this.pierMeshObj); this.pierMeshObj.geometry.dispose(); this.pierMeshObj = null; }
    const m = emptyMesh(true);
    for (const h of this.bridgeHouses.values()) if (h.seat.kind === 'pier') pierMesh(h.local, h.seat, m);
    if (!m.indices.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(m.positions), 3));
    // Vertex colours are authored in sRGB; three expects linear (as packedGeometry).
    g.setAttribute('color', new THREE.BufferAttribute(Float32Array.from(m.colors!, c => Math.pow(c, 2.2)), 3));
    g.setIndex(new THREE.BufferAttribute(Uint32Array.from(m.indices), 1));
    g.computeVertexNormals();
    g.computeBoundingSphere();
    const material = this.base.deckBody ?? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 });
    const mesh = new THREE.Mesh(g, material);
    mesh.name = 'bridge-house-piers';
    mesh.castShadow = true; mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    this.root.add(mesh);
    this.pierMeshObj = mesh;
    this.frame?.invalidateShadows?.();
  }

  private baseMemo = new WeakMap<readonly LngLat[], { at: number; field: number; cuts: number; fallback: number; fronts: boolean; store: GroundStore; surface: unknown; f: unknown; base: number | null; box: Float64Array }>();
  /** footprintBase memo hits and misses (diagnostics, the desktop-power probe). */
  readonly baseMemoStats = { hits: 0, misses: 0 };
  /** `box` (when given) gets the RD extent the base read: the footprint's, widened past the outside samples. */
  private computeFootprintBase(ring: readonly LngLat[], box: Float64Array | null, at: readonly LngLat[] | null): number | null | undefined {
    const local = levelRing(ring.map(p => toLocal(p[0], p[1])));
    if (box) {
      const rd = new Float64Array(2), m = this.store.surface.localToRd;
      box[0] = box[1] = Infinity; box[2] = box[3] = -Infinity;
      for (const p of local) {
        applyLocalToRdInto(m, p[0], p[1], rd);
        box[0] = Math.min(box[0], rd[0]); box[1] = Math.min(box[1], rd[1]); box[2] = Math.max(box[2], rd[0]); box[3] = Math.max(box[3], rd[1]);
      }
      // frontBase samples FRONT_OUT_M outside the walls; the local → RD fit is metres to within millimetres here.
      const pad = FRONT_OUT_M + 2;
      box[0] -= pad; box[1] -= pad; box[2] += pad; box[3] += pad;
    }
    // Outside the relief extract: street level for good (null), not "later".
    if (!this.store.reliefCovered(local[0][0], local[0][1])) return null;
    if (!local.every(p => this.store.hasRelief(p[0], p[1]))) return undefined;
    if (!groundFrontsOn()) return footprintBase(local, this.store.surface.ground).base;
    const base = frontBase(local, this.store.surface.ground).base;
    return at ? shopFrontBase(local, at.map(p => toLocal(p[0], p[1]) as Vec2), base, this.store.surface.ground, (at as FrontPoints).buryM, (at as FrontPoints).level) : base;
  }

  /**
   * The relief a building's wall foot drapes to (placement.ts drapeRange), in the own ground's local metres (the
   * building chunks' frame); null with `?groundFronts=0` (no drape). Unresident relief reads NaN (the foot stays at its base).
   */
  get footHeight(): HeightFn | null {
    if (!groundFrontsOn()) return null;
    return this.footHeightFn ??= (x: number, y: number) => {
      // A bridge house's wall feet stay at its base: the deck or its pier is under them, not the relief (lane r24-c).
      if (this.bridgeHouses.size && bridgeHousesOn()) for (const h of this.bridgeHouses.values()) { const b = h.box; if (x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3]) return NaN; }
      return this.store.hasRelief(x, y) ? this.store.surface.ground(x, y) : NaN;
    };
  }
  private footHeightFn: HeightFn | null = null;

  /** A point model's base: the lowest relief in a square of `halfM` around it (landmarks: 3 m). */
  pointBase(lngLat: LngLat, halfM = 0): number | undefined {
    if (!this.ready) return undefined;
    const [x, y] = toLocal(lngLat[0], lngLat[1]);
    if (!this.store.reliefCovered(x, y)) return 0;
    if (!this.store.hasRelief(x, y)) return undefined;
    if (!halfM) return this.store.surface.ground(x, y);
    let z = Infinity;
    for (const dx of [-halfM, 0, halfM]) for (const dy of [-halfM, 0, halfM]) z = Math.min(z, this.store.surface.ground(x + dx, y + dy));
    return z;
  }

  /** A hand-built model's base at its anchor: pointBase with its correction (modelBases.ts); `at`: the height of its floor there (a shop front inside it). */
  modelBase(id: string | undefined, anchor: LngLat, halfM: number, at?: LngLat): number | undefined {
    const base = this.pointBase(anchor, halfM), m = base === undefined ? undefined : modelBaseOf(id);
    if (base === undefined || !m) return base;
    const [ax, ay] = toLocal(anchor[0], anchor[1]), [x, y] = at ? toLocal(at[0], at[1]) : [ax, ay];
    return base + modelRise(m, x - ax, y - ay);
  }
  /** The slope such a model stands at: metres up per metre east and north. */
  modelSlope(id: string): readonly [number, number] | null { const m = modelBaseOf(id); return m && (m.gx || m.gy) ? [m.gx, m.gy] : null; }

  /**
   * A street-furniture base: the riding surface (a measured deck's top, a tunnel cut's floor), never below the relief.
   * The pavement planes' own lift over it (roadSurfaces SIDEWALK_TOP) is added by the furniture adapter
   * (streetFurniture/models.ts RIDE_BASE_LIFT_M, user 2026-11-07).
   */
  surfaceBase(lngLat: LngLat): number | undefined {
    if (!this.ready) return undefined;
    const [x, y] = toLocal(lngLat[0], lngLat[1]);
    if (!this.store.reliefCovered(x, y)) return 0;
    if (!this.store.hasRelief(x, y)) return undefined;
    // On a pier over the water (piers.ts, feedback ee2b30): its deck, not the relief the DTM interpolates over the water.
    const pier = this.store.pierTopAt(x, y);
    if (pier !== undefined) return pier;
    return Math.max(this.store.surface.ground(x, y), this.store.surface.height(x, y));
  }

  // CanalElevation-compatible surface for vector-map.js's rider code.

  /** The rider's own level (riderLevel.ts): which decks are over his head. `?riderLevel=0`: the old heading rule. */
  private readonly riderLevel: RiderLevel | null = /[?&]riderLevel=(0|false|off)\b/.test((globalThis as { location?: { search?: string } }).location?.search ?? '') ? null : new RiderLevel();
  /** Whether the way under the rider is tagged a bridge; the game sets it from the road network. */
  riderOnBridge: boolean | undefined;
  /** Is a way on the rider's level at a point? A bridge way is measured on its deck, any other on the ground under it. */
  wayOnRiderLevel(lngLat: LngLat, bridge: boolean): boolean {
    if (!this.ready || !this.riderLevel) return true;
    const [x, y] = toLocal(lngLat[0], lngLat[1]), z = this.riderLevel.zNear(x, y);
    if (z === null || !this.store.hasRelief(x, y)) return true;
    return sameLevel(bridge ? this.store.surface.height(x, y) : this.store.surface.streetHeight(x, y), z);
  }

  /** Height and pitch for a vehicle with rear/front contacts, facing the game's `angle` (east = 0, clockwise-negative north). */
  riderPose(lngLat: LngLat, angle: number, contacts?: [number, number]): { heightM: number; pitch: number } {
    if (!this.ready) return { heightM: 0, pitch: 0 };
    const [x, y] = toLocal(lngLat[0], lngLat[1]);
    const dir: Vec2 = [Math.cos(angle), -Math.sin(angle)];
    const wheelbase = contacts ? Math.abs(contacts[1] - contacts[0]) : 1.2;
    const mid = contacts ? (contacts[0] + contacts[1]) / 2 : 0;
    const surface = this.store.surface;
    const h2 = (wheelbase || 1.2) / 2, cx = x + dir[0] * mid, cy = y + dir[1] * mid;
    let height: HeightFn = this.riderLevel
      ? this.riderLevel.heightFn(surface, cx, cy, dir, [[cx + dir[0] * h2, cy + dir[1] * h2], [cx - dir[0] * h2, cy - dir[1] * h2]], this.riderOnBridge)
      : (px, py) => surface.heightForHeading(px, py, dir);
    // Ground v2 G2b: off every deck, cut and pier the rider stands on the drawn baked surface (its pose index); the
    // surface's own height where no index covers the point (water, a cell not baked or not resident at LOD 0).
    if (this.v2Poses.size) {
      const own = height;
      height = (px, py) => {
        const p = this.v2Poses.get(this.store.cellAt(px, py));
        if (!p || surface.deckWeight(px, py) > 0) return own(px, py);
        const cut = surface.cutFloor(px, py); if (cut === cut) return own(px, py);
        if (this.store.pierTopAt(px, py) !== undefined) return own(px, py);
        const z = poseHeight(p, px, py);
        return z === z ? z : own(px, py);
      };
    }
    const pose = surfaceRiderPose(height, cx, cy, dir, wheelbase || 1.2);
    this.riderLevel?.settle(cx, cy, pose.z);
    return { heightM: pose.z, pitch: pose.pitch };
  }

  /**
   * Screen shift (normalised device units) that moves a flat (z = 0)
   * projection of a lng/lat onto the riding surface there: the canvas
   * overlays (destination pin, question-feature marker) project through
   * MapLibre at street level and add this. Both ends use the last main
   * pass's matrix, so a frame of lag moves only the small difference, not
   * the point. Null while the ground is hidden or the lift is negligible.
   */
  screenLift(lngLat: LngLat): [number, number] | null {
    if (!this.clipFromLocal || !this.visibleAtZoom(this.zoom) || !this.resident.size) return null;
    const [x, y] = toLocal(lngLat[0], lngLat[1]);
    if (!this.store.hasRelief(x, y)) return null;
    const z = this.store.surface.height(x, y);
    if (Math.abs(z) < 0.03) return null;
    const a = ndcOf(this.clipFromLocal, x, y, 0), b = ndcOf(this.clipFromLocal, x, y, z);
    return a && b ? [b[0] - a[0], b[1] - a[1]] : null;
  }

  /** Canal water level (scene z). */
  waterLevelM(): number { return this.ready ? WATER_Z : 0; }
  /** Water surface (scene z) at a point: the polder level on resident water, else the canal level. */
  waterLevelAt(lngLat: LngLat): number { if (!this.ready) return 0; const [x, y] = toLocal(lngLat[0], lngLat[1]); return this.store.waterZ(x, y); }
  applyTheme(): void { this.host.repaint(); }

  // ------------------------------------------------------------------ overlays

  /** The navigation route (lng/lat polyline), or null to hide it. */
  setRoute(line: readonly LngLat[] | null): void {
    this.routeLine = line && line.length > 1 ? line.map(p => toLocal(p[0], p[1])) : null;
    this.overlayDirty = true; this.host.repaint();
  }

  /**
   * The question street's centrelines (lng/lat), or null. Geometry only: the
   * ground never draws a street name, so this cannot reveal the answer's name.
   */
  setHighlight(lines: readonly (readonly LngLat[])[] | null): void {
    this.highlightLines = lines && lines.length ? lines.filter(l => l.length > 1).map(l => l.map(p => toLocal(p[0], p[1]))) : null;
    this.overlayDirty = true; this.host.repaint();
  }

  /** The destination's ground contact ring, or null. */
  setDestination(lngLat: LngLat | null): void {
    const next = lngLat ? toLocal(lngLat[0], lngLat[1]) : null;
    if (next && this.destination && Math.hypot(next[0] - this.destination[0], next[1] - this.destination[1]) < 0.1) return;
    this.destination = next;
    this.overlayDirty = true; this.host.repaint();
  }

  /** The painted arrow before the next crossing (roadArrow.ts), one line or two (lng/lat), or null. Its own mesh: it bends often. */
  setRoadArrow(lines: readonly (readonly LngLat[])[] | null): void {
    this.arrowLines = lines?.length ? lines.map(l => l.map(p => toLocal(p[0], p[1]))) : null;
    if (this.ready) this.rebuildRoadArrow();
    this.host.repaint();
  }

  /** `ghost`: 0..1, how much of it shows through the trees over it (the view from above, where they hide the road). */
  fadeRoadArrow(opacity: number, ghost = 0): void {
    const { roadArrow, roadArrowRim, roadArrowGhost } = this.base;
    if (!roadArrow || (roadArrow.userData.shown === opacity && roadArrow.userData.ghost === ghost)) return;
    Object.assign(roadArrow.userData, { shown: opacity, ghost });
    roadArrowGhost.opacity = ghost * opacity;
    roadArrowGhost.visible = ghost > 0;
    roadArrow.opacity = ROAD_ARROW_OPACITY * opacity;
    roadArrowRim.opacity = ROAD_ARROW_RIM_OPACITY * opacity;
    this.host.repaint();
  }

  private rebuildRoadArrow(): void {
    const lines = this.arrowLines ?? [], H = this.store.surface.height;
    this.setOverlay('arrowRim', roadArrowMesh(lines, H, LIFT.route + 0.015, ROAD_ARROW.casing), this.base.roadArrowRim, 7);
    const paint = roadArrowMesh(lines, H, LIFT.route + 0.025);
    this.setOverlay('arrow', paint, this.base.roadArrow, 8);
    this.setOverlay('arrowGhost', paint, this.base.roadArrowGhost, 9);
  }

  private rebuildOverlays(): void {
    this.overlayDirty = false;
    this.overlayRevision = this.surfaceRevision;
    const H = this.store.surface.height;
    const routeNear = this.routeLine ? this.clipToResident(this.routeLine).map(l => this.routeCentre.line(l)) : [];
    this.setOverlay('casing', merge(routeNear.map(l => routeRibbon(l, H, 2.6, LIFT.route - 0.01))), this.base.routeCasing, 3);
    this.setOverlay('route', merge(routeNear.map(l => routeRibbon(l, H, 1.6, LIFT.route))), this.base.route, 4);
    const lights = this.highlightLines ? this.highlightLines.flatMap(l => this.clipToResident(l)) : [];
    this.setOverlay('highlight', merge(lights.map(l => routeRibbon(l, H, 3.2, LIFT.route + 0.005))), this.base.highlight, 5);
    let ring = emptyMesh();
    if (this.destination) {
      const m = emptyMesh();
      disc(m, this.destination, 3.2, H, LIFT.route + 0.01, 28);
      ring = m;
    }
    this.setOverlay('destination', ring, this.base.destination, 6);
    this.rebuildRoadArrow();
  }

  /** Polyline pieces within the resident radius (the rest is drawn when we get there). */
  private clipToResident(line: readonly Vec2[]): Vec2[][] {
    if (!this.centre) return [];
    const R = this.radiusM + 200, [cx, cy] = this.centre, out: Vec2[][] = [];
    let cur: Vec2[] = [];
    for (const p of line) {
      if (Math.hypot(p[0] - cx, p[1] - cy) <= R) cur.push(p);
      else if (cur.length) { if (cur.length > 1) out.push(cur); cur = []; }
    }
    if (cur.length > 1) out.push(cur);
    return out;
  }

  private setOverlay(name: keyof OwnGround['overlays'], data: MeshArrays, material: any, order: number): void {
    const THREE = this.THREE;
    const old = this.overlays[name];
    if (old) { this.root.remove(old); old.geometry.dispose(); this.overlays[name] = null; }
    if (!data.indices.length) return;
    const positions = Float32Array.from(data.positions), indices = Uint32Array.from(data.indices);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    g.setIndex(new THREE.BufferAttribute(indices, 1));
    g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g, material);
    mesh.name = `overlay:${name}`;
    mesh.renderOrder = 10 + order;
    mesh.matrixAutoUpdate = false;
    this.root.add(mesh);
    this.overlays[name] = mesh;
  }

  // ------------------------------------------------------------------ diagnostics

  /**
   * What the camera sees from straight above at a game-frame point (default:
   * the rider): every resident ground triangle under it, with the water-mask
   * discard applied as the shader does, topmost first. Ties within 2 cm go to
   * the higher polygon-offset rank (the draw order of coplanar layers).
   * Diagnostics and named regressions only (walks every triangle).
   */
  layersAt(x?: number, y?: number): { top: string | null; hits: { layer: string; z: number; cut: boolean }[] } {
    if (x === undefined || y === undefined) { if (!this.centre) return { top: null, hits: [] }; [x, y] = this.centre; }
    const hits: { layer: string; z: number; cut: boolean; rank: number }[] = [];
    for (const r of this.resident.values()) {
      const mask = r.textures[0]?.image as { data: Uint8Array; width: number; height: number } | undefined;
      const uniforms = r.maskInfo;
      r.group.traverse((o: any) => {
        if (!o.isMesh || o.userData?.tile) return; // a tile repeats its owner's triangles
        const layer = o.name as GroundLayer, pos = o.geometry.attributes.position.array as Float32Array, idx = o.geometry.index.array as Uint32Array;
        if (!pos || !idx) return; // released after upload (releaseArrays)
        for (let t = 0; t < idx.length; t += 3) {
          const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
          const d = (pos[b + 1] - pos[c + 1]) * (pos[a] - pos[c]) + (pos[c] - pos[b]) * (pos[a + 1] - pos[c + 1]);
          if (Math.abs(d) < 1e-9) continue;
          const u = ((pos[b + 1] - pos[c + 1]) * (x! - pos[c]) + (pos[c] - pos[b]) * (y! - pos[c + 1])) / d;
          const v = ((pos[c + 1] - pos[a + 1]) * (x! - pos[c]) + (pos[a] - pos[c]) * (y! - pos[c + 1])) / d;
          if (u < 0 || v < 0 || u + v > 1) continue;
          const z = u * pos[a + 2] + v * pos[b + 2] + (1 - u - v) * pos[c + 2];
          let cut = false;
          const channel = CUT[layer];
          if (channel && mask && uniforms) {
            const i = Math.floor((x! - uniforms.x0) / uniforms.res), j = Math.floor((y! - uniforms.y0) / uniforms.res);
            if (i >= 0 && j >= 0 && i < mask.width && j < mask.height) cut = mask.data[(j * mask.width + i) * 2 + (channel === 'r' ? 0 : 1)] < 128;
          }
          hits.push({ layer, z, cut, rank: OFFSET[layer] ?? RAIL_OFFSET[layer] ?? 0 });
        }
      });
    }
    hits.sort((p, q) => (Math.abs(p.z - q.z) > 0.02 ? q.z - p.z : q.rank - p.rank));
    const top = hits.find(h => !h.cut && h.layer !== 'water')?.layer ?? null;
    return { top, hits: hits.map(({ layer, z, cut }) => ({ layer, z: +z.toFixed(3), cut })) };
  }

  /** The streamed cell key under a lng/lat. */
  cellKeyAt(lngLat: LngLat): string | null {
    if (!this.ready) return null;
    const [x, y] = toLocal(lngLat[0], lngLat[1]);
    return this.store.cellAt(x, y);
  }

  /** One cell's last build: LOD, triangles (total and per layer), build ms, park stats. Diagnostics. */
  cellStats(key: string): Record<string, unknown> | null {
    const b = this.cellBuilds.get(key);
    if (!b) return null;
    return { lod: b.lod, detail: b.detail, triangles: b.triangles, byLayer: b.byLayer, buildMs: b.buildMs, bytes: b.bytes, parks: b.parks, hasParks: this.store.parkCells.has(key), roads: b.roads ?? null, hasRoads: this.store.roadCells.has(key), flatBridges: b.bridges.flat, hasRails: this.store.railCells.has(key), railFetch: b.railFetch ?? null, rails: b.rails ?? null, groundV2: b.groundV2 ?? null, v2Pose: this.v2Poses.has(key) };
  }

  status(): Record<string, unknown> {
    let triangles = 0, bytes = 0;
    const cells: Record<string, number> = {}, details: Record<string, CellDetail> = {};
    for (const r of this.resident.values()) { triangles += r.triangles; bytes += r.bytes; cells[r.key] = r.lod; details[r.key] = r.detail; }
    const median = (a: number[]) => { const s = [...a].sort((x, y) => x - y); return s.length ? +s[s.length >> 1].toFixed(1) : null; };
    return {
      enabled: this.enabled, ready: this.ready, workerReady: this.workerReady, visible: this.visibleAtZoom(this.zoom), transition: this.opts.transition, blend: this.blend.value, basemapHidden: this.basemapHidden, radiusM: this.radiusM, zoom: this.zoom, roads: this.opts.roads ? this.store.roadCells.size : false, detail: this.opts.detail, groundNear: this.opts.groundNear, ring: this.opts.ring, aheadM: this.aheadM,
      cells, details, pending: Object.fromEntries(this.pending), queued: this.installQueue.length,
      // Lane R5-A #260 step 1: the ground workers and the cells pending on each (far blocks all go to worker 0).
      workers: this.workers.length, focusCell: this.focusCell, workerPending: this.held.map(h => [...h]), pull: true, triangles, geometryMB: +(bytes / 1048576).toFixed(1),
      reliefTiles: this.store.reliefTileCount, decks: this.ready ? this.store.surface.decks.length : 0, surfaceRevision: this.surfaceRevision,
      built: this.stats.cellsBuilt, buildMsMedian: median(this.stats.buildMs), installMsMedian: median(this.stats.installMs),
      latencyMsMedian: median(this.stats.latencyMs), latencyMsMax: this.stats.latencyMs.length ? Math.round(Math.max(...this.stats.latencyMs)) : null, lastBuild: this.stats.lastBuild,
      downloadedKB: Object.fromEntries(Object.entries(this.store.loadedBytes).map(([k, v]) => [k, Math.round(v / 1024)])),
      overlays: Object.fromEntries(Object.entries(this.overlays).map(([k, m]) => [k, m ? m.geometry.index.count / 3 : 0])),
      far: {
        radiusM: this.farRadius, blocks: this.far.size, pending: this.farPending.size, built: this.farStats.built, buildMsMedian: median(this.farStats.buildMs),
        parts: [...this.far.values()].reduce((n, f) => n + f.parts.size, 0), partsShown: [...this.far.values()].reduce((n, f) => n + [...f.parts.values()].filter(m => m.visible).length, 0),
        triangles: [...this.far.values()].reduce((n, f) => n + f.triangles, 0), geometryMB: +([...this.far.values()].reduce((n, f) => n + f.bytes, 0) / 1048576).toFixed(1),
      },
      ...(this.roadsFirstOn ? { roadsFirst: this.roadsFirstStats() } : {}),
      errors: this.stats.errors.slice(-5),
      // Lane R3-C #232: both rail manifests (main, worker) and the builds thrown away, by reason.
      rail: { manifest: this.store.railCells.size, workerManifest: this.workerRailCells, discards: { ...this.discards }, retrying: this.retries.size, loadErrors: this.store.loadErrors.slice(-5) },
    };
  }
}
