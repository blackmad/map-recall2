// One streamed cell of the own ground (pure, DOM-free; built in the ground
// worker). The same layers as the prototype page (main.ts), restricted to
// what the cell owns so neighbouring cells never draw anything twice:
//
//   land grid     the cell rectangle exactly (grid aligned to global multiples
//                 of the step, so seams share vertices' heights)
//   water, quays  the cell's water polygons and shores (elevation-v1 clips them per cell)
//   decks         measured/flat decks whose first station lies in the cell
//   streets       OSM ways whose midpoint lies in the cell (the junction graph
//                 sees the 3×3 neighbourhood, so kerbs are trimmed at seams too)
//   areas         parks/squares/parking whose bbox centre lies in the cell
//
// LOD 0 is the prototype's detail. LOD 1 (the far ring) is a 10 m land grid,
// carriageways only (no kerbs, sidewalks or paint), coarser drape and walls.
//
// Detail (CANAL-RECALL-7): a `touch` cell (a touch device, far from the rider)
// is built as LOD 0's layers — the surveyed roads, kerbs, paint, tram — with the
// land grid, the drapes, the quay wall and the kerbs at the far ring's coarser
// steps and without bollards or park furniture. Every layer keeps its footprint,
// so the seams with a `full` neighbour are unchanged.
//
// The water mask (signed distance, R = water, G = water minus decks) covers
// the cell plus what its streets and areas reach past it (capped), at 1 m
// (LOD 0) or 2 m (LOD 1).

import earcut from 'earcut';
import { FILL_SINK_VISIBLE_M, FLUSH_SINK_VISIBLE_M, landDrop, sinkUnderFlush } from './sinkUnderFlush.js';
import { trialOn, type GroundTrialFlags } from './groundFixes.js';
import { RAIL_LIGHT_M } from './railLight.js';
import { onRailway } from './underStanding.js';
import { buildWaterMask, maskDistance, maskTexels, quayWallMesh, underDeckTop, splitShoresAtRings, waterBesideZ, waterSurfaceMesh, waterZAt, type WaterGeometry } from './water.js';
import { insideRings, liftLandInRings, wetGroundShores } from './wetGroundEdges.js';
import { WET_CLEAR_M } from './wetGround.js';
import { drapeTriangles, emptyMesh, floatBoundGrid, gridHeight, merge, offHeap, onHeap, reliefGrid, refineMesh, type MeshArrays } from './drape.js';
import { buildStreets, isBridgeWay, prepareWays, resolvePriorSidewalks, LIFT, ROAD_MARK_LIFT, type LocalWay } from './streets.js';
import { bandCorridor, besideDecks, capWidths, COVERED_TOP_SINK_M, DECK_REACH_MAX_M, deckReach, deckWidths, drawnOver, flatDeckBody, floatingEnds, footprintAxis, landedWidths, topTrim, railInRoad, measuredDeckBody, measuredDeckTop, movableFrame, movableLeaves, pointInRing, bareBeside, sinkCoveredTop, TOP_KEPT, bankUnderDeck, DECK_ACROSS_MAX_M, quayUnderDeck, underDeck, type DeckBuildInfo, type WaterTest } from './decks.js';
import { crossingWays, type CrossingTest } from './railingRuns.js';
import { inLandedPlatform } from './landedPlatforms.js';
import { cutPastMask } from './maskOverhang.js';
import { foreignDecks, ownSlabHeight } from './ownDeck.js';
import { gangwayMesh, pierBankZ, pierDeckZ, pierGangways, pierMesh, pierOverWater, type PlacedPier } from './piers.js';
import { pavedAreaSurface, type OsmGroundExtract } from './osmGround.js';
import { BARRIER_BLOCKED_ROAD_CLASSES, buildGroundExtras, drawMotorRail, drawMotorSign, motorEntrySigns, motorRails, wayBarrierBlocker, type ExtraLineKind, type GroundExtrasCell, type GroundExtrasStats } from './groundExtras.js';
import { buildParks, cullCovered, decodeLine, drapeBisect, flatten, CULL_MARGIN_M, CULL_RES_M, CLEARANCE_M, CLEARANCE_FAR_M, PARK_LIFT, SURFACE_LAYER, SurfaceIndex, type ParkBuildStats, type ParksCell, type SurfaceRaster } from './parks.js';
import { COURTYARD_SURFACES, type CourtyardsCell } from './courtyards.js';
import { OPEN_GROUND_COVERS, OPEN_GROUND_DRAPE, OPEN_GROUND_LAYER, OPEN_GROUND_LIFT, type OpenGroundCell } from './groundSurface.js';
import { cycleThrough, meshCover, type ThroughStats } from './cycleThrough.js';
import { laneStrips, type StripStats } from './laneStrips.js';
import { findStopIslands, stopIslandMeshes, type Platform, type StopIslandStats } from './stopIslands.js';
import { fillPockets, POCKET_LIFT, type PocketCover, type PocketStats, type SurveyGap, SURVEY_GAP_MIN_R } from './pockets.js';
import { cutUnderDecks } from './deckCarry.js';
import { buildRoadSurfaces, deckLevelHeight, RoadIndex, surfaceLayer, surfaceLift, type RoadBuildStats } from './roadSurfaces.js';
import { dropCoveredLand, keepsLandCulled, UnderDeckQuads } from './levels/underDeckLand.js';
import { besideBanks, bridgeMouths, drawnPieces, inOpenings, nearFeet, openingRings, quayJoins, shoreBreaks, sidesteps, withoutInside, withoutSpikes } from './bridgeFeet.js';
import { onSurveyEdge } from './deckLine.js';
import { besideFaces, landEdge, openEdges, wallsAt } from './landEdge.js';
import { carryUnderBridges, cutLandUnderBridges, finerUnderDecks, type UnderBridge } from './underBridgeWater.js';
import { dropCliffs, dropSlots, runOn, sealUnderDeck, SLOT_RISE_M } from './underDeckSeal.js';
import { isDryOverpass } from './dryOverpasses.js';
import { beforeWalls, underRailWalls, type UnderRailFloor } from './underRail.js';
import { smoothFade, carriageSmoother } from './levels/carriageSmooth.js';
import { ChunkNodes } from './levels/chunks.js';
import { clearEnvelope, envelopeAt, type ClearStats, type EnvelopeRecord } from './levels/envelopes.js';
import type { RoadClass, RoadMesh } from './roadCells.js';
import { coveredTopLayer } from './coveredTop.js';
import { inWay, pillarMesh, undersides, type PlacedPillar } from './viaductPillars.js';
import { DRY_WAY_DECK, calmZones } from './wayDecks.js';
/** deckSideFine skips ground polygons within this of a deck with hole ranges (its box), metres. */
/** The layers a street, path or pavement is drawn in. */
const READ_POST_CELLS: ReadonlySet<string> = new Set(readPostCells as string[]);
/** A deck this far over the street, metres, is a viaduct over it: the street's markings stay below. */
export const MARK_BELOW_M = 2;
/** Is there a road, path or pavement of the ground level under a deck polygon here? */
export const streetBelow = (index: Pick<RoadIndex, 'onDeck' | 'findAtLevel'>, x: number, y: number): boolean => index.onDeck(x, y) && index.findAtLevel(x, y, false) >= 0;
const STREET_TOPS: readonly GroundLayer[] = ['asphalt', 'klinker', 'brick', 'cycle', 'paving', 'gravel', 'square', 'parking', 'kerb'];
/** A cell's street polygons reach at most this far (m) outside its square, for the decks they can pass under. */
const STREET_REACH_M = 300;

export const HOLE_FINE_PAD_M = 10;
/** The land under green fills is asked this densely where a fill's edge runs through (m): a strip this wide is seen. */
const GREEN_GAP_M = 0.5;
/** How far land under a green goes down where it is kept only for a strip beside it, metres (their triangles differ by up to 5 cm). */
const GREEN_SINK_M = 0.06;
/** And the corners of a grass strip under whatever covers them: roads and lawns are settled a few cm off the relief (Lelylaan). */
const STRIP_SINK_M = 0.15;
/** A road deck over land this far over the ground (metres) is one a track off the bridges passes under (groundCell railLand). */
export const RAIL_UNDER_DECK_M = 2.5;
import { ANCILLARY_CLASSES, type RoadCell } from './roadCells.js';
import type { RoadMark } from './roadMarks.js';
import { AT_GRADE_HIGHWAYS, crossingTest, onStreetTest, platformMeshes, railMeshes, type RailBuildStats, type RailPlatform, type RailWay, type StreetStrip } from './railTracks.js';
import { levelAt as railLevelAt, PLATFORM_EDGE_M, platformTest, PROFILE_PAD_M, railLevels, underRailLid, railWayKey } from './railProfile.js';
import { isStreetUnderRail, passesAtGrade, streetHalfWidth, surveyedStreets, underTest } from './railBridge.js';
import { underpassSpans, type RailSpan } from './railSpans.js';
import { CROSSINGS, crossingIndex } from './crossings.js';
import { sealTJunctions } from './tjSeal.js';
import { paveOffBanks } from './levels/slopePaving.js';
import { gradientNormals, settleLayers, SETTLE_RANK, slopeField } from './levels/settle.js';
import { seamPasses, skirtSeams, type SeamEdge, SEAM_MAX_DZ_M } from './seamTears.js';
import { raiseGreenBeds } from './greenBeds.js';
import { wholeGround } from './groundResolver.js';
import { V2_SURFACE_LAYERS } from './groundV2Loader.js';
import type { PhotoEvidence } from './photoEvidence.js';
import { bayLinePaint, type BayLine } from '../paving/bayLines.js';
import { buildSurveyMarkings, crossingStripPoints, SURVEY_MARKINGS, type SurveyMarkingStats } from './surveyMarkings.js';
import { landedStretches, raisedPast, standingReaches, type EndsNear } from './stackDecks.js';
import { deckPad, type DeckSurface, GroundSurface, type HeightFn, type Vec2 } from './surface.js';
import { surveyedUnder } from './surveyedUnder.js';
import { edgeSquares } from './edgeSquares.js';
import { splitGreenStrips } from './greenStrips.js';
import { darkLanes } from './darkLanes.js';
import { cornerPaving } from './cornerPaving.js';
import { wingLift, wingRails, type CopingPiece } from './bridgeWings.js';
import { COPING_ON, COPING_UNDER, copingBase, GREEN, PAVED, pavedTop } from './quayCap.js';
import { trueToShores } from './shoreMask.js';
import { sourceTracing, triangleSources, type GroundSource } from './sourceTrace.js';
import type { Rect } from './groundStore.js';
import { trianglesNear } from './meshBins.js';
import { RAIL_VIADUCTS, viaductMesh, type ViaductBuild } from './railViaducts.js';
import { clipRingToBox, rasterAny, rasterBoxIn, type V2Raster } from './groundV2Keep.js';
import { climbingRaised, climbingWalls } from './climbingRoads.js';
import { clipMeshAtCuts, cutCoverRing, cutMedianQuads, cutMeshes, cutMouths, wallsToDecks, cutOpenRings, locateCut, openInCut, type Cut, type PortalClipStats } from './tunnels.js';
import { bespokeBridge } from './bespokeBridges.js';
import readPostCells from '../streetPosts/readCells.json' with { type: 'json' };

export type GroundLayer =
  | 'land' | 'park' | 'wood' | 'square' | 'parking'
  | 'lawn' | 'bed' | 'shrub' | 'bark' | 'sand' | 'parkGravel' | 'parkPath' | 'pond' | 'hedge' | 'furniture'
  | 'asphalt' | 'klinker' | 'brick' | 'cycle' | 'paving' | 'gravel' | 'kerb' | 'paint' | 'tram' | 'bollard'
  | 'water' | 'quay' | 'deckBody' | 'deckTop'
  /** Courtyard green (lane road-look-continuity 2026-10-29): an OSM green fill that meets no road polygon. Appended: layer ids stay. */
  | 'garden'
  /** Railway tracks (railTracks.ts, issue #124). Appended: layer ids stay. */
  | 'ballast' | 'track'
  /** Bare unpaved ground (open-ground-v1, groundSurface.ts; lane open-ground-look 2026-11-10). Appended: layer ids stay. */
  | 'bare'
  /** Sports pitches (ground-extras-v1, groundExtras.ts; lane feedback-older-20261211): turf, clay / tartan. Appended: layer ids stay. */
  | 'turf' | 'clay'
  /** Pavements by their register material (paving/applyLooks.ts, 2026-12-22): running-bond brick, 30 cm tiles. Written after the build; appended: layer ids stay. */
  | 'klinkerRun' | 'pavingTile'
  /** Stone setts and large concrete slabs, the same way. */
  | 'pavingSett' | 'pavingSlab';

export const GROUND_LAYERS: readonly GroundLayer[] = ['land', 'park', 'wood', 'square', 'parking', 'lawn', 'bed', 'shrub', 'bark', 'sand', 'parkGravel', 'parkPath', 'pond', 'hedge', 'furniture', 'asphalt', 'klinker', 'brick', 'cycle', 'paving', 'gravel', 'kerb', 'paint', 'tram', 'bollard', 'water', 'quay', 'deckBody', 'deckTop', 'garden', 'ballast', 'track', 'bare', 'turf', 'clay', 'klinkerRun', 'pavingTile', 'pavingSett', 'pavingSlab'];

/** Transferable mesh arrays. Colours are sRGB 0..1 when present. */
export interface PackedMesh { positions: Float32Array; normals: Float32Array; uvs: Float32Array; indices: Uint32Array; colors?: Float32Array; /** The paving's look per vertex (paving/looks.ts lookBytes). */ look?: Uint8Array }

/**
 * How much detail a cell is built with (CANAL-RECALL-7). `full` is the desktop build and the near ring on every
 * device: every drape at its finest step, bollards and park furniture included. `touch` is a cell far from the rider
 * on a touch device: coarser drape steps and no small objects, with every layer's footprint unchanged (no holes at
 * the cell seams). It is a level of its own, not LOD 1: a touch cell keeps the surveyed road partition, kerbs, paint
 * and tram rails that LOD 1 drops.
 */
export type CellDetail = 'full' | 'touch';

export interface GroundMask { x0: number; y0: number; res: number; width: number; height: number; texels: Uint8Array }

export interface BuiltCell {
  key: string;
  lod: 0 | 1;
  /** The level this build used (gameGround.ts, touch devices far from the rider): see CellInput.detail. */
  detail: CellDetail;
  rect: Rect;
  layers: Partial<Record<GroundLayer, PackedMesh>>;
  /** The squares it was cut to (cellPieces.ts); undefined: the whole cell. */
  pieces?: string;
  /** Read from its finished file, not built (finishedGround.ts). */
  finished?: boolean;
  mask: GroundMask | null;
  /** Per layer, its culled tiles (cellTiles.ts layerTiles), when the worker was asked to cut them (init `tiles`); null: kept whole. */
  tiles?: Partial<Record<GroundLayer, import('./cellTiles.js').CellTile[] | null>>;
  /** Source code per triangle per layer (sourceTrace.ts), only when tracing is on (diagnostics). */
  sources?: Partial<Record<GroundLayer, Uint8Array>>;
  stats: { triangles: number; byLayer: Record<string, number>; ways: number; areas: number; decks: number; flatDecks: number; buildMs: number; bytes: number; bridges: BridgeStats; parks: (ParkBuildStats & { ms: number; fillCulled?: number; landCulled?: number }) | null; pockets?: PocketStats | null; greenLandCulled?: number; /** OSM green rings cut out of the paved area fills (areas + holes). */ greenCut?: number; /** Build time per phase, ms (diagnostics). */ phases?: Record<string, number>; /** roads-v1 (roadSurfaces.ts): what the surveyed partition drew, the land quads culled under it, the street pass's clips. */ /** Rail viaducts over streets (railViaducts.ts) the cell drew: deck, wall and floor heights. */ viaducts?: ViaductBuild[]; /** OSM green fills drawn as courtyard `garden`. */ courtyardGreens?: number; roads?: (RoadBuildStats & { landCulled: number; coveredWays: number; clipped?: Record<string, number>; decksCovered: number; /** Footway islands between parking bays drawn as street. */ parkingIslands?: number; /** Footway strips across the road at a crossing drawn as carriageway. */ crossingStrips?: number; /** Fietsstraat sections drawn grey on the photo's evidence. */ greyFiets?: number; /** Bike strips drawn as the street on the map's word (darkLanes.ts). */ greyLanes?: number; /** Road-level polygons drawn as pedestrian-zone plateaus (zonePlateaus.ts). */ zonePlateaus?: number; /** surveyMarkings.ts: what the survey-aware markings drew. */ markings?: SurveyMarkingStats | null; /** cycleThrough.ts: red bands across junction mouths. */ through?: ThroughStats | null; /** laneStrips.ts (`?laneStrips=1`): the cycle lane as strips. */ strips?: StripStats; /** stopIslands.ts (`?stopIslands=1`): tram-stop platforms raised. */ stopIslands?: StopIslandStats }) | null; courtyards?: number; /** open-ground-v1 areas the cell drew (groundSurface.ts). */ openGround?: number; /** ground-extras-v1 (groundExtras.ts): what the cell drew. */ extras?: GroundExtrasStats; /** G1 / G3 signs at the entries of roads closed to bikes. */ motorSigns?: number; /** Guardrail along them, metres. */ motorRailM?: number; /** railTracks.ts: what the cell's railway tracks drew. */ rails?: RailBuildStats; /** tunnels.ts clipMeshAtCuts: triangles split at the tunnel wall lines (R5-C2). */ portalClip?: PortalClipStats; /** seamTears.ts: seam edges that hung a skirt. */ seamSkirts?: number };
}

/** What the cell's bridges drew: deck tops, railing posts, piers, arches, abutments, movable frames (lane report, named regressions). */
export interface BridgeStats { /** The survey's pillars under these decks (viaductPillars.ts), their middles. */ pillars?: Vec2[]; tops: number; railed: number; railingPosts: number; piers: number; arches: number; abutments: number; frames: number; decks: DeckBuildInfo[]; flat: { id: string; railingPosts: number; frames: number }[]; /** Deck ends that float (decks.ts floatingEnds; flat footprints still over water past the reach): "id:end:reason". */ floating: string[]; /** Decks whose body a bespoke landmark model draws (bespokeBridges.ts): the kit drew only their top. */ bespoke?: string[]; /** Covered decks whose top took the survey's edge material (coveredTop.ts): "id:layer". */ toned?: string[]; /** Quays carried on to a bridge face (bridgeFeet.ts quayJoins). */ quayJoins?: number; /** Bridge corners where the map's land before the opening became water (bridgeFeet.ts bridgeMouths). */ mouths?: number; landEdges?: number; /** Metres of railing that run on along the quays (bridgeWings.ts). */ wingRailM?: number; /** Bridge corners with pavement carried on to the stone edge within 4 m (cornerPaving.ts). */ cornersPaved?: number; }

export interface CellInput {
  key: string;
  lod: 0 | 1;
  /** Detail level of this build (CellDetail above); default 'full', the desktop build. */
  detail?: CellDetail;
  rect: Rect;
  surface: GroundSurface;
  water: WaterGeometry | null;
  /** Water of the 3×3 neighbourhood (for the mask's distances at seams). */
  waterAround: WaterGeometry[];
  decks: readonly DeckSurface[];
  /** The neighbour cells' measured decks that reach into this cell: their owners draw them, the quays here still meet them. */
  decksAround?: readonly DeckSurface[];
  /** Tunnel cuts near the cell (tunnels.ts, placed on `surface`): their strips cut the land, their walls are drawn here. */
  cuts?: readonly Cut[];
  /** Every placed deck's footprint near the cell (street mask exceptions). */
  deckRingsAround: readonly Vec2[][];
  /** The cell's BGT ground polygons standing over water as a deck (wetGround.ts; also in deckRingsAround). */
  wetGround?: readonly Vec2[][];
  /** No railing beside a surveyed surface over mapped water (lane fb-bridges 2026-11-13, the Muntplein); default on, off: `?pleinRails=0`. */
  pleinRails?: boolean;
  /** Ground polygons split across a measured deck's lateral blend (roadSurfaces.ts DeckSideFine, lane fb-bridges-20261119, De Clercqstraat 3b8ca68b); default on, off: `?deckSideFine=0`. */
  deckSideFine?: boolean;
  /** Street triangles and kerbs that miss the ground by DRAPE_MISS_M are halved near the rider (roadSurfaces.ts); default on, off: `?drapeMiss=0`. */
  drapeMiss?: boolean;
  /** The land in a narrow strip between two greens is kept, as grass (edgeSquares.ts, greenStrips.ts); default on, off: `?greenStrips=0`. */
  greenStrips?: boolean;
  /** The land's water cut lifted inside the wet-ground rings (wetGroundEdges.ts liftLandInRings, lane fb-ground2-20261120, the Doelensluis 4c1344ce); default on, off: `?wetHoles=0`. */
  wetHoles?: boolean;
  /** Quay faces along the wet-ground rings' edges over open water; the OSM shore under a ring buried (wetGroundEdges.ts, lane fb-ground2-20261120, 4c1344ce); default on, off: `?wetFaces=0`. */
  wetFaces?: boolean;
  /** The coping of a quay lies on the pavement and the land as drawn (quayCap.ts); false: at the relief's height, for the count. */
  copingOnPaving?: boolean;
  /** The land's cut follows the quay walls round their corners (shoreMask.ts); false: the raster as it comes, for the count. */
  shoreCut?: boolean;
  /** Tram rails centred in their carriageway within RAIL_CENTRE_TOL_M (railCentre.ts, lane fb-bridges-20261119, Vijzelstraat 62d5a35f); default on, off: `?railCentre=0`. */
  railCentre?: boolean;
  /** A covered deck's top drawn in the survey's material at its edges (groundCell coveredTopLayer, lane fb-bridges-20261119, the Oost-Indische Huisbrug 935a6807); default on, off: `?coveredTopTone=0`. */
  coveredTopTone?: boolean;
  /** Streets under a way deck's hole ranges drape on the relief (surface.ts streetHeight, lane F1b 2026-11-14, Lelylaan 07ec0473); default on, off: `?holeStreets=0`. */
  holeStreets?: boolean;
  /** `?dryWayDecks=registered` (lane viaduct-draw 2026-12-17): each ground surface layer's T-junctions sealed after the build (tjSeal.ts); absent: as before. */
  tjSeal?: boolean;
  /** The level model (groundStore `levels`): open ground settled under the surfaces over it and the drapes lit by the ground's own slope (levels/settle.ts); absent: as before. */
  settle?: boolean;
  /** The street floors under rail bridges whose walls are drawn here (underRail.ts); absent: the bundled list. */
  underRail?: readonly UnderRailFloor[];
  /** Seam skirts (seamTears.ts, lane ground-tears-20261218, Vossiusstraat 0497d907); default on, off: `?seamSkirts=0`. */
  seamSkirts?: boolean;
  /** Sides under pavement edges no neighbour meets (seamTears.ts `free`); default on, off for a before and after. */
  freeEdges?: boolean;
  /** Green beds enclosed by paving lifted level with it (greenBeds.ts, lane green-beds-20261219); default on, off: `?greenBeds=0`. */
  greenBeds?: boolean;
  flatDecks: readonly Vec2[][];
  /** The flat footprints of the cell and its neighbours (bridgeGaps: deck polygons are drawn on them). */
  flatDecksAround?: readonly Vec2[][];
  /** Per flat deck (same order): register id and whether it is movable ('Beweegbare brug'). */
  flatDeckMeta?: readonly { id: string; movable: boolean }[];
  /** OSM piers near the cell (piers.ts, game frame): drawn as low decks where they stand over the cell's water. */
  piers?: readonly PlacedPier[];
  /** The survey's pillars in this cell and those around (viaductPillars.ts), drawn under the decks this cell draws. */
  pillars?: readonly PlacedPillar[];
  /** Landed platforms (landedPlatforms.ts, game frame): the quay wall leaves out shore segments inside them. */
  landedPlatforms?: readonly (readonly Vec2[])[];
  osm: OsmGroundExtract | null;
  osmAround: OsmGroundExtract[];
  /** The cell's parks (parks-v1), null when it has none or parks are off. */
  parks?: ParksCell | null;
  /** Parks of the 3×3 neighbourhood (a park's BGT surfaces lie in the cells of their own interior points). */
  parksAround?: readonly (ParksCell | null)[];
  /** Pave the land pockets near junctions (pockets.ts); default on at LOD 0. */
  pockets?: boolean;
  /** roads-v1: pave the survey-gap discs at junction nodes (default on; off only for the regression's pin). */
  surveyGaps?: boolean;
  /** Clip measured deck tops and faces to the water and the street bands (decks.ts deckWidths); default on. */
  clipDecks?: boolean;
  /** One width per deck side and the survey's deck polygons on every deck drawn (bridgeGaps.ts, issue #178); default on, false: the pre-fix build (`?bridgeGaps=0`). */
  bridgeGaps?: boolean;
  /** Real banks under a bridge deck keep their quay wall (decks.ts quayUnderDeck); false leaves every shore there out. */
  quayUnderDeck?: boolean;
  /** The land's edge at a bridge gets a wall wherever none stands along it (landEdge.ts); false: only the walls the map's shores and the bridges ask for. */
  closeLandEdge?: boolean;
  /** The land is cut over the water carried under the bridges (underBridgeWater.ts cutLandUnderBridges); false: the land sheet stays there. */
  cutUnderBridges?: boolean;
  /** Bridge faces and railings stand on the survey's own deck edge, in straight lines (deckLine.ts); false: on the half-metre walk's steps. */
  deckLines?: boolean;
  /** Those edges run straight past the heads of the piers (deckLine.ts level); false: round every one of them. */
  deckLevel?: boolean;
  /** Beside a bridge the quay's stone edge comes down from the bridge's in one line, with the railing on it (bridgeWings.ts); false: each at its own height, the railing on the bridge alone. */
  bridgeWings?: boolean;
  /** Beam bridges stand on the survey's pillars, up to 35 m of water without any on none (decks.ts surveyedPiers); false: a guessed pier for every 12 m of water. */
  surveyedPiers?: boolean;
  /** The quays run on to the bridges' faces and leave the arches open (bridgeFeet.ts); false: each stops where its own source does. */
  bridgeFeet?: boolean;
  /** The pavement beside a bridge runs on to the quay's stone edge (cornerPaving.ts); false: bare land between them. */
  cornerPaving?: boolean;
  /** Quays run straight on to a bridge's face where the map turns them in before its opening (bridgeFeet.ts bridgeMouths); false: the map's own way in. */
  bridgeMouths?: boolean;
  /** Road surfaces carried across bridges (deckCarry.ts, lane R5-C1 issue #262); default on (with bridgeGaps: `?bridgeGaps=0` turns both off), false: the build before it (`?bridgeCarry=0`). */
  bridgeCarry?: boolean;
  /** One red owner per junction mouth and the red on its own plane (lane R5-C1 issue #262); default on, false: before (`?redDedupe=0`). */
  redDedupe?: boolean;
  /** Lane G1 item B: the roads-v1 drape's min-area gate only for compact triangles (roadSurfaces.ts ROAD_STRIP_GATE_STEPS); default on, false: `?roadStrips=0`. */
  roadStrips?: boolean;
  /** Lane fb-night-20261130: a bridge kerb run on the deck's level only where a deck polygon is under it (roadSurfaces.ts kerbLevels); default on, false: `?kerbLevels=0`. */
  kerbLevels?: boolean;
  /** deckLevelHeight's lateral bound (roadSurfaces.ts, 0725b9c62b): a point more than 15 m off a deck's half-width never takes its level; default on, false only for the regression's before (the Korte Prinsengracht kerb pin, bridge-feedback-pins.ts FLYING_KERB). */
  deckLevelReach?: boolean;
  /** GroundStore `coveredPassages` (default off): the passage's surfaces on its floor and the street over a covered cut's roof (lane covered-passages-20261218 round 2); off, covered cuts draw as before. */
  coveredPassages?: boolean;
  /** GroundStore `levels` with `levelsSmooth` (levels step 2): ground-level carriageways on their car way's smoothed long profile (levels/carriageSmooth.ts); absent: as before. */
  levelsSmooth?: boolean;
  /** Rings the smoothing is blended out round (levels/carriageSmooth.ts smoothFade): the crossing records' decks and the model's envelopes near the cell. */
  levelsSmoothOff?: Vec2[][];
  /** GroundStore `levels` (levels step 3a): the model records' clear envelopes near the cell (levels/envelopes.ts); absent: as before. */
  levelsEnvelopes?: EnvelopeRecord[];
  /** Street trials the page moved off their defaults (groundFixes.ts GROUND_TRIALS / trialOn, lane street-fixes-20261211); absent: the defaults. */
  trials?: GroundTrialFlags;
  /** Lane fb-night-20261130: a deck's reach finds the bank where the deck's own width is on land (decks.ts deckReach `deckWidth`); default on, false: `?reachDeckWidth=0`. */
  reachDeckWidth?: boolean;
  /** Lane G1 item D: the land grid split to half steps where it floats over the relief (drape.ts floatBoundGrid); default on, false: `?floatBound=0`. */
  floatBound?: boolean;
  /**
   * Ground v2 G2b (`?groundV2=1`, groundWorker.ts): a baked surface (groundV2Loader.ts) replaces this cell's own, so the
   * surface-only passes are not built: the land grid, the OSM area fills, courtyards, open ground and the land pockets.
   * Roads and parks still run (their kerb faces, paint, hedges and furniture are overlays; the loader drops their
   * covered surface triangles). Absent (the default): the build is byte-identical.
   * A raster (groundV2Keep.ts `keep`): the worker keeps its own surface there (decks, ramps, cuts, where the baked
   * surface is dropped), so those passes are built only where the raster reaches.
   */
  bakedSurface?: boolean | V2Raster;
  /** Ground triangles across a tunnel wall line clipped there, each piece at its side's level (tunnels.ts clipMeshAtCuts, R5-C2 #263); default on, false: `?portalClip=0`. */
  portalClip?: boolean;
  /** The portal clip also across a tunnel mouth's end line and along the walls up to it (tunnels.ts PortalClipOptions.ends, #269); default on, false: `?portalEnds=0`. */
  portalEnds?: boolean;
  /** A bridge's plain top lies under the surveyed streets on it (decks.ts sinkCoveredTop); default on, false: the before. */
  coveredTops?: boolean;
  /** Sink a covered deck's top past its span under the survey's ground polygons (decks.ts COVERED_TOP_SINK_M); default on. */
  deckEnds?: boolean;
  /** The cell's surveyed road partition (roads-v1, roadSurfaces.ts), null when it has none or roads are off. */
  roads?: RoadCell | null;
  /** roads-v1 cells of the 3×3 neighbourhood (polygons live in the cell of their interior point). */
  roadsAround?: readonly (RoadCell | null)[];
  /** road-marks-v1 nodes of the 3×3 neighbourhood (roadMarks.ts): crossings, signals, give-way and stop nodes. */
  marks?: readonly RoadMark[];
  /** White paint round the parking bays, read off the aerial photo (paving/bayLines.ts); near cells only. */
  bayLines?: readonly BayLine[];
  /** rail-v1 tracks through the cell (railTracks.ts): ballast bed, rails, a slab under bridge track. */
  rails?: readonly RailWay[];
  /** The 3×3 neighbourhood's tracks (railProfile.ts solves the levels on their graph, so cells agree at a seam). */
  railsAround?: readonly RailWay[];
  /** Railway platforms of the 3×3 above ground (railTracks.ts RailPlatform): the track beside them levelled, the platforms drawn. */
  railPlatforms?: readonly RailPlatform[];
  /** Piers, girders and railings under and beside the rail decks (railBridge.ts; default on, off: the round-2 build, for measuring). */
  railBridges?: boolean;
  /** railProfile.ts levels and the never-under-the-ground floor (default on; off: the #145 build, for measuring). */
  railLevels?: boolean;
  /** rail-v1 as it shipped in build 04e3c88 (railTracks `legacy`): the rail regressions' pre-fix build only. */
  railLegacy?: boolean;
  /** Rails flat on the street they lie on or cross within the bed's reach (railTracks.ts onStreetTest; default on, false: the centreline-crossing test only, for measuring). */
  railOnStreet?: boolean;
  /** A tram in a paved street draws only its rails, no bed (railTracks.ts PAVED_RAIL); default on, false: a bed everywhere, as before 2026-12-22 (the checks' before). */
  railPaved?: boolean;
  /** A street UNDER_STREET_M or more under the bed's level passes under it, not across at grade (railTracks.ts, lane R2-A); default on, false: the before (for measuring). */
  railUnderStreets?: boolean;
  /** Short runs off the bridges between bridges levelled with them (railProfile.ts ISLAND_M, lane R2-A); default on, false: the before (for measuring). */
  railIslands?: boolean;
  /** Approaches held level up to their deck's end (railProfile.ts ABUTMENT_M, lane R2-A); default on, false: the before (for measuring). */
  railAbutments?: boolean;
  /** Registered grades (railProfile.ts RAIL_GRADE_REACH_M, `?dryWayDecks=registered`): the rail records' gradeSides, scene z. */
  railGrades?: { at: [number, number]; z: number }[];
  /** Deck spans where a street passes under a track off the bridges (railSpans.ts; default on, false: the build before lane rails-classb, for measuring). */
  /** Level crossings ramp the bed at the track's grade (railTracks.ts `ramps`, lane rails-uncover); default on, false: the before. */
  railRamps?: boolean;
  /** The deck spans' headroom, metres (railSpans.ts SPAN_HEADROOM_M; measuring only: 1.0 is lane rails-classb's rule). */
  railSpanHeadroom?: number;
  railSpans?: boolean;
  /** The crossing register applies (crossings.ts, lane G3; the store sets it when on and non-empty): rail spans in a record's zone come from the record. */
  crossings?: boolean;
  /** OSM way ids the neighbourhood's road polygons cover (roadCells coverWays): no bands for them. */
  coverWays?: readonly number[];
  /** What the orthophoto backs of the tag-driven paint (photoEvidence.ts): lane ribbons, centre dashes, grey fietsstraat sections. */
  evidence?: PhotoEvidence;
  /** roads-v1 ground drape overrides for the measurement scripts (roadSurfaces RoadBuildInput). */
  drape?: { drapeTol?: number; drapeFloatTol?: number };
  /** OSM path ways the 3×3 neighbourhood's park path polygons replace (not drawn as bands). */
  dropWays?: readonly number[];
  /** The cell's BGT courtyards (courtyards-v1), null when it has none or they are off. */
  courtyards?: CourtyardsCell | null;
  /** Courtyards of the 3×3 neighbourhood (their outer rings hide this cell's land quads too). */
  courtyardsAround?: readonly (CourtyardsCell | null)[];
  /** The cell's BGT open ground (open-ground-v1, groundSurface.ts), null when it has none or it is off. */
  openGround?: OpenGroundCell | null;
  /** Open ground of the 3×3 neighbourhood (its outer rings hide this cell's land quads too). */
  openGroundAround?: readonly (OpenGroundCell | null)[];
  /** The cell's ground extras (ground-extras-v1, groundExtras.ts: pitches, plaza walls, site fences); absent: none or off. */
  extras?: GroundExtrasCell | null;
  /** Cycle bands across junction mouths run from the fietspad's centre to its centre (cycleThrough.ts align; feedback 696a0b23); default on, off: `?laneAlign=0`. */
  laneAlign?: boolean;
  /** G1 / G3 signs where a road closed to bikes begins (groundExtras.ts motorEntrySigns); absent: `?motorSigns=0`. */
  motorSigns?: boolean;
  /** stopIslands (`?stopIslands=1`): OSM platforms near the cell (tram-platforms-v1); an island one lies on is a stop. */
  platforms?: Platform[];
  project: (lngLat: [number, number]) => Vec2;
}

/** How far the mask may extend past the cell, metres. */
const MASK_REACH_M = 150;
/** Layers whose material multiplies vertex colours that only some of their meshes carry: the rest are padded white. */
export const VERTEX_TINTED: ReadonlySet<GroundLayer> = new Set<GroundLayer>(['kerb']);
/** The roads-v1 lookup raster reaches this far past the cell (the cell's own ways and their paint seldom reach further). */
const ROAD_FAST_PAD_M = 60;
/**
 * Quay-wall stations in a `touch` cell (CANAL-RECALL-7): the wall is a bank of coping, brick and algae rows along the
 * shore; 16 m stations still follow a canal's curve at chase distance, while the near ring's is 4 m and LOD 1's 8.
 */
export const TOUCH_QUAY_STEP_M = 16;
/** Lane G1 item D: a land quad whose surface floats more than this over the relief at a half-step node is split, metres (the audit's float is 0.10 m; the fills ride 15-22 mm over the land). */
export const FLOAT_BOUND_TOL_M = 0.05;
/** Lane G1 item D: a fill's plane may stand this far over the land (its lift aside) before drapeBisect splits it, metres. */
export const FLOAT_BOUND_FILL_M = 0.06;
/** Canal-belt water surface, scene z (−0.40 m NAP under the +1.37 m NAP datum): the default where no polder level is known. */
export const CANAL_WATER_Z = -1.77;
/** Signed-distance range of the water mask (texels saturate at ±this), metres. */
export const MASK_RANGE_M = 4;
/** The land's edge is asked for its walls this near a bridge's faces, and a wall counts at this height over the water, where one looks in from a boat, m. */
const LAND_EDGE_M = 16, LOOK_IN_M = 0.6;
/** Coping cap on every quay wall, reaching this far inland over the land's cut edge (water.ts). */
export const QUAY_CAP_M = 0.35;

/** Area-weighted vertex normals (three's computeVertexNormals), here so the main thread need not. */
export function vertexNormals(positions: Float32Array, indices: Uint32Array): Float32Array {
  const n = new Float32Array(positions.length);
  for (let t = 0; t < indices.length; t += 3) {
    const a = indices[t] * 3, b = indices[t + 1] * 3, c = indices[t + 2] * 3;
    const ux = positions[b] - positions[a], uy = positions[b + 1] - positions[a + 1], uz = positions[b + 2] - positions[a + 2];
    const vx = positions[c] - positions[a], vy = positions[c + 1] - positions[a + 1], vz = positions[c + 2] - positions[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const k of [a, b, c]) { n[k] += nx; n[k + 1] += ny; n[k + 2] += nz; }
  }
  for (let k = 0; k < n.length; k += 3) {
    const l = Math.hypot(n[k], n[k + 1], n[k + 2]);
    if (l > 0) { n[k] /= l; n[k + 1] /= l; n[k + 2] /= l; } else n[k + 2] = 1;
  }
  return n;
}

export function packMesh(m: MeshArrays): PackedMesh {
  const positions = Float32Array.from(m.positions), indices = Uint32Array.from(m.indices);
  return { positions, normals: vertexNormals(positions, indices), uvs: Float32Array.from(m.uvs), indices, ...(m.colors ? { colors: Float32Array.from(m.colors) } : {}) };
}

export const packedTriangles = (m: PackedMesh) => m.indices.length / 3;
export const packedBytes = (m: PackedMesh) => m.positions.byteLength + m.normals.byteLength + m.uvs.byteLength + m.indices.byteLength + (m.colors?.byteLength ?? 0);

/** Transfer list for postMessage. */
export function cellTransferables(cell: BuiltCell): ArrayBuffer[] {
  const out: ArrayBuffer[] = [];
  for (const m of Object.values(cell.layers)) if (m) { out.push(m.positions.buffer as ArrayBuffer, m.normals.buffer as ArrayBuffer, m.uvs.buffer as ArrayBuffer, m.indices.buffer as ArrayBuffer); if (m.colors) out.push(m.colors.buffer as ArrayBuffer); if (m.look) out.push(m.look.buffer as ArrayBuffer); }
  if (cell.mask) out.push(cell.mask.texels.buffer as ArrayBuffer);
  return out;
}

/**
 * The far ring's cross-section: every band, flat (no kerbs), no paint. It
 * used to keep carriageways only, so beyond 350 m a street's cycle tracks,
 * sidewalks and separate cycle paths vanished into the land's paving: the
 * De Clercqstraat block past the Bilderdijkstraat cell seam read as an open
 * grey plaza with a ragged strip of asphalt (named regression in
 * check-ground-cells.ts).
 */
function farSection(w: LocalWay): LocalWay {
  const bands = w.section.bands.map(b => (b.raised ? { ...b, raised: 0, kerb: 'none' as const } : b));
  return { ...w, section: { ...w.section, bands, paint: [], rails: [] } };
}

/**
 * Where no survey draws the street (LOD 1 cells, and the cells without roads-v1): one grey carriageway per way
 * (lane roads-lanes 2026-10-23, R2). The painted cycle lanes join the carriageway in its own grey (BGT's rijbaan
 * holds them; the photo rarely shows them red) and the carriageway's paint goes (centre and edge lines from priors).
 * A klinker carriageway stays klinker only when its `surface` tag says so; a fietsstraat (tagged) stays red. Paths
 * keep their bands. The class-prior sidewalks stay: dropped, the De Clercqstraat LOD 1 regression read 20 % of its
 * band probes as bare land between the road and the houses (a gap is the user's first complaint, R1).
 */
export function plainSection(w: LocalWay): LocalWay {
  const own = w.section.bands[0];
  if (own?.kind !== 'carriageway') return w;
  const tagged = !!w.tags.surface || own.surface === 'cycle';
  const surface = tagged ? own.surface : 'asphalt';
  const bands = w.section.bands.map(b => (b.kind === 'carriageway' ? { ...b, surface } : b.kind === 'cycle_lane' ? { ...b, kind: 'carriageway' as const, surface } : b));
  return { ...w, section: { ...w.section, bands, paint: [] } };
}

/** The deck the bridge kit draws: without a way deck's bank climb (DeckProfile.core), else the deck itself. */
export function kitDeck(deck: DeckSurface): DeckSurface {
  const core = deck.profile.core;
  if (!core) return deck;
  return { ...deck, profile: { ...deck.profile, deck: core }, span: [Math.max(deck.span[0], core[0]), Math.min(deck.span[1], core[1])] };
}

/**
 * The ground beside a declared end, between the land grid (weight 0) and the relief where that is higher (weight 1). `uneven`: the weight of the
 * ends whose height data has steps of its own, 13 to 28 cm (52.365752, 4.842088; stackDecks.ts UNEVEN_SHARE). There relief less than NOISE_M over
 * the grid does not count, and from GRID_SMEARED_M it is the hole.
 */
export const NOISE_M = 0.1, GRID_SMEARED_M = 0.3;
export const overGridBy = (relief: number, grid: number, w: number, uneven = 0): number => {
  const e = Math.max(0, relief - grid); if (e <= 0 || w <= 0) return grid;
  const shy = e <= NOISE_M ? 0 : e >= GRID_SMEARED_M ? e : GRID_SMEARED_M * (e - NOISE_M) / (GRID_SMEARED_M - NOISE_M), u = Math.min(1, uneven / w);
  return grid + (e + (shy - e) * u) * Math.min(1, w);
};

/** How far a street this much under the land grid is lifted, metres: onto it up to 15 cm; from 30 cm less and less, and from 60 cm (a path under the bridge) not at all. */
export const liftToGrid = (under: number): number => (under <= 0 ? 0 : Math.min(under, 0.15) * Math.max(0, Math.min(1, (0.6 - under) / 0.3)));

/** The footprints of the decks standing over streets (stackDecks.ts), as far as they stand off the ground: at a landing the street is the ground's. */
const FOOT_CLEAR_M = 0.75;
function standingFeet(surface: GroundSurface): Vec2[][] {
  return surface.decks.filter(d => d.profile.heldEnds).flatMap(d => {
    const p = d.profile, up = Array.from(p.s).filter((s, i) => { const at = GroundSurface.locate(d, p.x[i], p.y[i]); return at.d !== Infinity && at.z - surface.ground(p.x[i], p.y[i]) >= FOOT_CLEAR_M; });
    return up.length > 1 ? [GroundSurface.footprint({ ...d, span: [up[0], up[up.length - 1]] })] : [];
  });
}

/** Nothing rides under a deck this low over the ground; a raised road within LANDED_FLAT_M of the ground lies on it (metres). */
export const LANDED_LOW_M = 1.5, LANDED_FLAT_M = 0.3;
/** How far the cut under a raised road runs on from a landed stretch, in under the bridge and out past the line; the lanes it is asked in. */
const LANDED_IN_M = 6, LANDED_OUT_M = 15, LANDED_LANE_M = 2;
/** The same for a square carried up onto the deck, which can be longer: 8 m at 52.419359, 4.885668, and 3 m2 of it lay over the road. */
const LANDED_CARRIED_M = 15;
/** Where the street falls this far from one station to the next, metres, it is a wall: what is cut runs on past it, or the last of the square hung down
 * it into the cycle tunnel (52.419354, 4.885717). */
const LANDED_WALL_M = 1;
/** A deck and the ground this near each other in height, metres, are no step the sky shows through: less than a kerb. */
const LAND_STEP_M = 0.1;
/** Ground that differs less than this over a square of the land grid, metres, holds no wall. */
const LAND_FLAT_M = 1;
/**
 * The rings where a raised road at a declared end is the one surface (RoadBuildInput.landedEnds): the landed stretch, and lane by lane on
 * from it where the deck is too low to pass under (a metre of pavement lay over the road at 52.421265, 4.885458) and past the line where
 * the road runs on over the flat (a wedge of it, 52.328616, 4.917091). `roads`: those further rings, for a raised carriageway alone. Of a
 * raised verge the part over a street goes elsewhere (standingFeet), and with the street cut as well there was a hole (52.315325, 4.955911).
 * `carried`: as far as the street's surface is carried up onto the deck (52.305774, 4.974994), for squares alone: the streets there also go on
 * below, and a cycle path cut so stood up into its underpass (52.39945, 4.939952).
 */
export function landedRings(surface: Pick<GroundSurface, 'height' | 'ground' | 'streetHeight'>, d: DeckSurface): { ends: Vec2[][]; roads: Vec2[][]; carried: Vec2[][] } {
  const p = d.profile, n = p.s.length, ends: Vec2[][] = [], roads: Vec2[][] = [], carried: Vec2[][] = [];
  const at = (i: number, c: number): Vec2 => { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), dx = p.x[b] - p.x[a], dy = p.y[b] - p.y[a], l = Math.hypot(dx, dy) || 1; return [p.x[i] - dy / l * c, p.y[i] + dx / l * c]; };
  const over = ([x, y]: Vec2) => surface.height(x, y) - surface.ground(x, y), overStreet = ([x, y]: Vec2) => surface.height(x, y) - surface.streetHeight(x, y);
  for (const span of landedStretches(p)) {
    ends.push(GroundSurface.footprint({ ...d, span }));
    const end = span[0] <= 0 ? 0 : n - 1, out = end ? 1 : -1, j = end - out;
    let from = end; while (from - out >= 0 && from - out < n && (end ? p.s[from - 1] >= span[0] : p.s[from + 1] <= span[1])) from -= out;
    const hl = p.edges ? Math.max(p.halfWidth[from], p.edges.left[from]) : p.halfWidth[from], hr = p.edges ? Math.max(p.halfWidth[from], p.edges.right[from]) : p.halfWidth[from];
    const k = Math.max(1, Math.ceil((hl + hr) / LANDED_LANE_M)), lanes = Array.from({ length: k + 1 }, (_, q) => hl - (hl + hr) * q / k);
    // Inward from the landed stretch while `low` holds, a lane at a time.
    const inward = (low: (q: Vec2) => number, reach: number) => { const inner = lanes.map(c => { let i = from; while (i - out >= 0 && i - out < n && Math.abs(p.s[i - out] - p.s[from]) <= reach && low(at(i - out, c)) < LANDED_LOW_M) i -= out; if (over !== low && i - out >= 0 && i - out < n && low(at(i - out, c)) - low(at(i, c)) > LANDED_WALL_M) i -= out; return at(i, c); });
      return inner.some((q, c) => Math.hypot(q[0] - at(from, lanes[c])[0], q[1] - at(from, lanes[c])[1]) > 0.1) ? [[...lanes.map(c => at(from, c)), ...inner.reverse()]] : []; };
    roads.push(...inward(over, LANDED_IN_M)); carried.push(...inward(overStreet, LANDED_CARRIED_M));
    const l = Math.hypot(p.x[end] - p.x[j], p.y[end] - p.y[j]) || 1, ux = (p.x[end] - p.x[j]) / l, uy = (p.y[end] - p.y[j]) / l;
    const outer = lanes.map(c => { const [x, y] = at(end, c); let m = 0; while (m < LANDED_OUT_M && Math.abs(over([x + ux * (m + 1), y + uy * (m + 1)])) < LANDED_FLAT_M) m++; return [x + ux * m, y + uy * m] as Vec2; });
    if (outer.some((q, c) => Math.hypot(q[0] - at(end, lanes[c])[0], q[1] - at(end, lanes[c])[1]) > 0.1)) roads.push([...lanes.map(c => at(end, c)), ...outer.reverse()]);
  }
  return { ends, roads, carried };
}

export function buildCell(input: CellInput): BuiltCell {
  const t0 = Date.now();
  const { key, lod, rect, surface } = input;
  /** A cell far from the rider on a touch device: coarser drapes, no bollards or furniture (CellDetail). */
  const detail: CellDetail = input.detail === 'touch' ? 'touch' : 'full';
  const touch = detail === 'touch';
  /** The finest level this build uses: LOD 0 at `full` detail. */
  const fine = lod === 0 && !touch;
  const [x0, y0, x1, y1] = rect;
  const parts: Partial<Record<GroundLayer, MeshArrays[]>> = {};
  const tracing = sourceTracing(), from: Partial<Record<GroundLayer, GroundSource[]>> = {};
  /** The OSM area fills in the street layers (squares, parking): a baked surface builds only some of them (drawnStreet). */
  const fillMeshes = new Set<MeshArrays>();
  const add = (layer: GroundLayer, mesh: MeshArrays, src: GroundSource = 'other') => { if (mesh.indices.length) { const m = tracing ? mesh : offHeap(mesh); (parts[layer] ??= []).push(m); if (src === 'osmArea') fillMeshes.add(m); if (tracing) (from[layer] ??= []).push(src); } };
  /** A step's own layers, handed over: the engine keeps a finished block's variables alive, and with them every piece. */
  const addAll = (layers: Partial<Record<string, MeshArrays>>, src: GroundSource) => { for (const l of Object.keys(layers)) { if (layers[l]) add(l as GroundLayer, layers[l]!, src); delete layers[l]; } };
  const phases: Record<string, number> = {};
  let tPhase = t0;
  const phase = (name: string) => { const now = Date.now(); phases[name] = (phases[name] ?? 0) + now - tPhase; tPhase = now; };

  // Streets: the cell's own ways, with the neighbourhood in the junction graph.
  const dropped = new Set<number>(input.dropWays ?? []);
  const seen = new Set<number>(dropped), all: LocalWay[] = [], own = new Set<number>();
  for (const extract of [input.osm, ...input.osmAround]) if (extract) for (const w of prepareWays(extract.ways, input.project)) {
    if (seen.has(w.id)) continue;
    seen.add(w.id); all.push(w);
  }
  for (const w of input.osm?.ways ?? []) if (!dropped.has(w.id)) own.add(w.id);
  const resolved = resolvePriorSidewalks(all);
  // No survey under the cell's streets (LOD 1, or a cell without roads-v1 while roads are on): plainSection.
  const unsurveyed = lod === 1 || (input.roadsAround !== undefined && !input.roads?.surfaces.length);
  const ways = lod === 0 ? (unsurveyed ? resolved.map(plainSection) : resolved) : resolved.map(w => farSection(plainSection(w)));
  const areas = input.osm?.areas ?? [];

  // Mask extent: the cell plus what its ways and areas reach (capped).
  let mx0 = x0, my0 = y0, mx1 = x1, my1 = y1;
  const grow = (p: Vec2) => { mx0 = Math.min(mx0, p[0] - 8); my0 = Math.min(my0, p[1] - 8); mx1 = Math.max(mx1, p[0] + 8); my1 = Math.max(my1, p[1] + 8); };
  for (const w of ways) if (own.has(w.id)) w.points.forEach(grow);
  for (const a of areas) for (const r of a.rings) for (const p of r) grow(input.project(p));
  for (const d of input.decks) { grow([d.profile.bbox[0], d.profile.bbox[1]]); grow([d.profile.bbox[2], d.profile.bbox[3]]); }
  mx0 = Math.max(mx0, x0 - MASK_REACH_M); my0 = Math.max(my0, y0 - MASK_REACH_M); mx1 = Math.min(mx1, x1 + MASK_REACH_M); my1 = Math.min(my1, y1 + MASK_REACH_M);
  const res = fine ? 1 : 2;
  const geoAround: WaterGeometry = { polygons: input.waterAround.flatMap(g => g.polygons), shores: input.waterAround.flatMap(g => g.shores), levels: input.waterAround.flatMap(g => g.levels ?? g.polygons.map(() => CANAL_WATER_Z)) };
  const hasWater = geoAround.polygons.length > 0;
  const mask = hasWater ? buildWaterMask(geoAround, mx0, my0, mx1, my1, res, MASK_RANGE_M, input.deckRingsAround) : null;
  // Tunnel cuts (tunnels.ts): their strips join the land's cut (the mask's R channel) as the water does at a quay; the
  // street bands (G) and the water tests (overWater) stay as they are.
  const cuts = (input.cuts ?? []).filter(c => c.bbox[2] >= mx0 && c.bbox[0] <= mx1 && c.bbox[3] >= my0 && c.bbox[1] <= my1);
  const cutRings = cuts.flatMap(cutOpenRings);
  // Covered passages (Cut.cover, lane covered-passages-20261218): the strips under their roofs. The passage's own
  // surfaces drape on its floor there (roadSurfaces RoadBuildInput.covers, the cycle bands), the street over the roof on
  // the land; the land over a roof is never culled under a road polygon (the passage's lies on the floor under it).
  const coverRings = input.coveredPassages ? cuts.map(cutCoverRing).filter((r): r is Vec2[] => !!r) : [];
  const onFloor = coverRings.length ? (f: HeightFn): HeightFn => (x, y) => { const z = surface.coverFloor(x, y); return z === z ? z : f(x, y); } : null;
  const overCover = (x: number, y: number, h: number) => coverRings.length > 0 && [[0, 0], [-h, -h], [h, -h], [-h, h], [h, h]].some(([dx, dy]) => { const z = surface.coverFloor(x + dx, y + dy); return z === z; });
  const cutMask = cutRings.length ? buildWaterMask({ polygons: cutRings.map(r => [r]), shores: cutRings.map(r => [...r, r[0]]) }, mx0, my0, mx1, my1, res, MASK_RANGE_M) : null;
  const overWater = (x: number, y: number) => !!mask && maskDistance(mask, x, y) < 0;
  const step = fine ? 5 : 10;
  // Everything flat on the land (areas, street bands) drapes on the land grid's own surface plus
  // the decks' lift, so the grid never pokes through between their vertices.
  // Lane G1 item D (`?floatBound=0` off): the land grid split to half steps where it floats over the relief (drape.ts
  // floatBoundGrid), full detail only; everything draped on the land follows the refined surface.
  // Levels step 2 (`?levels=1`, its own switch `?levelsSmooth=0`): inside the ground-level carriageways the land takes
  // the car way's smoothed long profile, flat across (levels/carriageSmooth.ts). Off: surface.ground, as before.
  const smoother = input.levelsSmooth && lod === 0 && (input.roads?.surfaces.length || input.roadsAround?.some(r => r?.surfaces.length)) ? (() => {
    const win: [number, number, number, number] = [input.rect[0] - 40, input.rect[1] - 40, input.rect[2] + 40, input.rect[3] + 40];
    const idx = new RoadIndex([input.roads, ...(input.roadsAround ?? [])], win);
    const carriage = (k: number) => idx.records[k].h === 0 && idx.drawClass(k) === 'carriage', inCarriage = (x: number, y: number) => idx.someAt(x, y, carriage);
    // Blended out over every deck's and record's approaches (smoothFade): there the decks were fitted to the relief as it is.
    const fade = smoothFade([...(input.levelsSmoothOff ?? []), ...surface.decks.map(d => Array.from(d.profile.x, (x, i) => [x, d.profile.y[i]] as Vec2))], win), sm = carriageSmoother(all, inCarriage, surface.ground, win);
    const at = (x: number, y: number): number => { const f = fade(x, y); return f > 0 ? f * sm.delta(x, y) : 0; };
    // Kept at the split land grid's nodes: the plain land and the land under decks both ask there.
    const S = step / 2, kept = new ChunkNodes(1);
    return { delta: (x: number, y: number): number => {
      const i = Math.round(x / S), j = Math.round(y / S);
      if (i * S !== x || j * S !== y) return at(x, y);
      if (kept.find(i, j)) return kept.v[kept.o];
      const { v, o } = kept;
      return v[o] = at(x, y);
    } };
  })() : null;
  const landGround = smoother ? (x: number, y: number) => surface.ground(x, y) + smoother.delta(x, y) : surface.ground;
  const bound = fine && input.floatBound !== false ? floatBoundGrid(landGround, step, FLOAT_BOUND_TOL_M) : null;
  const gridZ = bound ? bound.height : gridHeight(landGround, step), { nearFront, nearEnd } = surface;
  // Beside a declared end the grid is smeared into the hole under the bridge: the relief there. Never under the grid, or the land
  // drawn on it shows through the road in slivers. It runs out with the reach of the end: cut off there, the street stepped 30 cm (52.339031, 4.890802).
  const endZ: HeightFn = nearFront || nearEnd ? (x, y) => { if (nearFront?.(x, y)) return landGround(x, y); const g = gridZ(x, y); const w = nearEnd ? nearEnd(x, y) : 0; return w > 0 ? overGridBy(landGround(x, y), g, w, (nearEnd as EndsNear).uneven?.(x, y)) : g; } : gridZ;
  // And in front of a tunnel ramp's mouth, where the grid is smeared up from the tops of the ramp's walls (tunnels.ts cutMouths).
  const mouths = fine && !input.bakedSurface ? cutMouths(cuts, landGround) : null;
  const landZ: HeightFn = !mouths ? endZ : (x, y) => mouths.height(x, y, endZ(x, y));
  /** The fills' float bound on the refined land (parks.ts DrapeBound): their planes split where they bridge a hollow. */
  const drapeBound = bound ? { floatM: FLOAT_BOUND_FILL_M, nodeStep: step / 2 } : undefined;
  /** Beside a declared end the street never lies under the land's grid by a little: 5 to 13 cm of land showed through it in slivers (52.33894, 4.827188). */
  const overGrid = !nearEnd ? (_x: number, _y: number, z: number) => z : (x: number, y: number, z: number) => { const w = nearEnd(x, y); return w > 0 ? z + w * liftToGrid(gridZ(x, y) - z) : z; };
  // On a deck the measured surface wins (blended over the deck's lateral blend).
  const onLand = (x: number, y: number) => {
    const w = surface.gridWeight(x, y);
    // Off every deck (nearly every vertex) the riding surface is the relief: the land grid's own surface, one lookup;
    // in a tunnel cut's strip, its floor.
    if (w <= 0) { if (cuts.length) { const f = surface.cutFloor(x, y); if (f === f) return f; } return landZ(x, y); }
    const h = surface.height(x, y);
    return overGrid(x, y, w >= 1 ? h : h * w + (landZ(x, y) + h - surface.ground(x, y)) * (1 - w));
  };

  // The ground under a way deck's hole ranges (lane F1b 2026-11-14, the Lelylaan cycle path 07ec0473): the survey's ground
  // polygons and their kerbs, the street bands, the area fills, park and open-ground surfaces drape on the relief there,
  // not the deck's lift and its lateral blend (they climbed to the deck's edge in torn sheets, the lawns under it too).
  // A street polygon is drawn whole by the cell of its centre and can run on under a neighbour cell's dry way deck
  // (Ringweg-West 221205617: its cycle path, cell -4_4, was cut away under the deck of cell -3_4).
  const reachesCell = (b: readonly number[]) => b[0] < rect[2] + STREET_REACH_M && b[2] > rect[0] - STREET_REACH_M && b[1] < rect[3] + STREET_REACH_M && b[3] > rect[1] - STREET_REACH_M;
  const dryOverStreets = surface.decks.some(d => d.profile.family === DRY_WAY_DECK && !d.profile.registered && !!d.profile.under?.length && reachesCell(d.profile.bbox));
  const holeStreets = input.holeStreets !== false && (dryOverStreets || input.decks.some(d => d.profile.under));
  const onStreet = !holeStreets ? onLand : (x: number, y: number) => {
    const w = surface.streetGridWeight(x, y);
    if (w <= 0) { if (cuts.length) { const f = surface.cutFloor(x, y); if (f === f) return f; } return landZ(x, y); }
    const h = surface.streetHeight(x, y);
    return overGrid(x, y, w >= 1 ? h : h * w + (landZ(x, y) + h - surface.ground(x, y)) * (1 - w));
  };
  // The green beside a light bridge (wayDecks.ts LIGHT_DIP_M) lies on its bank. The bridge's lift reaches LIGHT_SIDE_M past
  // the footprint for the path running on to it, and took the grass there up as a berm (Jan Wilsbrug: 1 m; #523).
  const near = (d: DeckSurface, x: number, y: number) => { const b = d.profile.bbox, pad = deckPad(d.profile); return x >= b[0] - pad && x <= b[2] + pad && y >= b[1] - pad && y <= b[3] + pad; };
  const lightDecks = surface.decks.filter(d => d.profile.light && reachesCell(d.profile.bbox));
  const onGreen: HeightFn = !lightDecks.length ? onStreet : (x, y) => (lightDecks.some(d => near(d, x, y)) && !surface.decks.some(d => !d.profile.light && near(d, x, y)) ? landZ(x, y) : onStreet(x, y));

  /** The height the survey's street polygons are drawn at (the tram pass has another `onStreet`). */
  const streetTop = onStreet;

  // Land: the relief grid over the rectangle; quads deep inside a canal skipped.
  const gx0 = Math.floor(x0 / step) * step, gy0 = Math.floor(y0 / step) * step;
  // Grid on global multiples of the step, clipped to the cell by whole quads
  // whose centre is inside, so two cells never both draw a quad.
  const inCell = (x: number, y: number) => x >= x0 && x < x1 && y >= y0 && y < y1;
  const areaLayer: Record<string, GroundLayer> = { park: 'park', grass: 'park', wood: 'wood', square: 'square', paved: 'square', parking: 'parking' };
  // The BGT park surfaces (parks-v1) hide what lies under them: the OSM park fill and the land grid, where a whole
  // triangle / quad lies inside one surface (parks.ts cullCovered). The park surfaces drape at 8 m and sag a few
  // centimetres under the 5 m land grid in hollows (the Vondelpark showed land through its lawn once the fill went),
  // so the land goes too, but only under the cell's own surfaces (drawn by this build, never missing).
  const surveyed = lod === 0 && input.parksAround?.some(p => p?.surfaces.length) ? new SurfaceIndex([input.parks, ...(input.parksAround ?? [])]) : null;
  let cover: SurfaceRaster | null = null;
  if (surveyed) {
    const sb = surveyed.bounds()!, ab: [number, number, number, number] = [x0 - 10, y0 - 10, x1 + 10, y1 + 10];
    for (const a of areas) if (areaLayer[a.kind] === 'park') for (const r of a.rings) for (const q of r) { const [px, py] = input.project(q); ab[0] = Math.min(ab[0], px); ab[1] = Math.min(ab[1], py); ab[2] = Math.max(ab[2], px); ab[3] = Math.max(ab[3], py); }
    const box: [number, number, number, number] = [Math.max(sb[0], ab[0]) - 1, Math.max(sb[1], ab[1]) - 1, Math.min(sb[2], ab[2]) + 1, Math.min(sb[3], ab[3]) + 1];
    if (box[2] > box[0] && box[3] > box[1]) cover = surveyed.raster(box, CULL_RES_M);
  }
  /** The resolver goes over the finished cell (groundResolver.ts), so the passes that patch one pair of layers stay out. Not with tracing: its sources follow the triangles. */
  const whole = trialOn(input.trials, 'groundWhole') && lod === 0 && !tracing && !input.bakedSurface;
  let landCulled = 0;
  /** OSM area fills that lie under a drawn BGT polygon are not drawn (roads lane R1: the Amstelstraat fill over the rijbaan). */
  let osmRoadCulled = 0;
  // Roads (roads-v1): the surveyed partition drawn before the land, so the land can be culled under the cell's own
  // polygons as under the park surfaces (never under a deck polygon that was not drawn: roadSurfaces skipped).
  phase('prepare');
  // The neighbours' polygons within ROAD_FAST_PAD_M of the cell and wherever the cell's own ways reach (the street pass
  // asks along all of them), uncapped.
  let rb: [number, number, number, number] = [x0 - ROAD_FAST_PAD_M, y0 - ROAD_FAST_PAD_M, x1 + ROAD_FAST_PAD_M, y1 + ROAD_FAST_PAD_M];
  for (const w of ways) if (own.has(w.id)) for (const p of w.points) rb = [Math.min(rb[0], p[0] - 10), Math.min(rb[1], p[1] - 10), Math.max(rb[2], p[0] + 10), Math.max(rb[3], p[1] + 10)];
  const roadIndex = lod === 0 && (input.roads?.surfaces.length || input.roadsAround?.some(r => r?.surfaces.length)) ? new RoadIndex([input.roads, ...(input.roadsAround ?? [])], rb) : null;
  // Footway islands between parking bays draw as street (RoadIndex.parkingIslands). A fietsstraat's red is decided
  // per section in the extract (roadCells fietsstraatSection), so there is no runtime override under tram track.
  const parkingIslands = roadIndex ? roadIndex.parkingIslands() : 0;
  // Fietsstraat sections the orthophoto shows grey draw as asphalt (photoEvidence greyFiets, RoadIndex.greyFietsstraat).
  const greyFiets = roadIndex && input.evidence ? roadIndex.greyFietsstraat(input.evidence.greyFiets) : 0;
  // The survey's bike strips OSM calls black or grey are not red (darkLanes.ts, Haarlemmerstraat).
  const greyLanes = roadIndex ? roadIndex.greyLanes(darkLanes(ways)) : 0;
  // Footway strips BGT maps across the road at a mapped crossing draw as the carriageway, zebra on them (crossingStrips).
  const crossingStrips = roadIndex && SURVEY_MARKINGS ? roadIndex.crossingStrips(crossingStripPoints(ways, input.marks ?? [])) : 0;
  // Road-level pieces inside a pedestrian zone draw as its flush plateau (zonePlateaus.ts, GROUND_TRIALS `zonePlateaus`).
  // The tracks by tag: a pedestrian street's cross-section carries no rail offsets (the Leidsestraat).
  const zonePlateaus = roadIndex && trialOn(input.trials, 'zonePlateaus') ? roadIndex.zonePlateaus(ways.filter(w => (w.tags.embedded_rails ?? '').split(';').includes('tram')).map(w => w.points)) : 0;
  phase('roadIndex');
  let roads: BuiltCell['stats']['roads'] = null, stopIslandStats: StopIslandStats | null = null;
  let roadCover: SurfaceRaster | null = null, roadSkipped: ReadonlySet<number> = new Set(), lowDeck: ((k: number) => boolean) | undefined, landedCut: ((x: number, y: number) => boolean) | undefined;
  // The rows of bollards along a canal are a guess: where the street photos were read the real ones stand (street-posts-v1).
  const canalSide = fine && mask && !READ_POST_CELLS.has(`${Math.round(x0 / 1000)}_${Math.round(y0 / 1000)}`) ? (x: number, y: number) => { const d = maskDistance(mask, x, y); return d > 0 && d < MASK_RANGE_M - 0.2; } : undefined;
  // deckSideFine leaves the ground near a deck with hole ranges (a viaduct over streets) as it was: the streets under it
  // drape on the relief (holeStreets) and a finer split there sampled the deck's lateral blend (Lelylaan 07ec0473).
  const holeDeckBoxes = surface.decks.filter(d => d.profile.under?.length).map(d => d.profile.bbox);
  // carryLand: under a dry deck with streets beneath it (and a registered one) the carried road's land is the street, not
  // the lift. By place: asked of the whole cell, one registered deck laid the approach of a canal way deck 300 m off on
  // the relief, 2.9 m under its own deck end (Coentunnelcircuit 7377715, once w404740726 got a street level; #528).
  // A measured bridge over a quay street counts too (Westerdokskade under BRU0095), a canal's way deck does not: its hole ranges are its banks.
  // Except where the survey itself has a street on the ground below its deck polygon in such a range: the cycle path under
  // the Ringweg-West's bridge over the Erasmusgracht was cut away as if it were the bridge's bank (52.37512, 4.84325).
  const boxes = (decks: readonly DeckSurface[]) => decks.filter(d => reachesCell(d.profile.bbox)).map(d => d.profile.bbox);
  const passDecks = boxes(surface.decks.filter(d => d.profile.registered || (d.profile.under?.length && d.profile.family !== 'way-deck')));
  const canalBridges = roadIndex ? surface.decks.filter(d => !d.profile.registered && d.profile.under?.length && d.profile.family === 'way-deck' && surveyedUnder(d, roadIndex)) : [], canalDecks = boxes(canalBridges);
  const streetNear = (decks: readonly (readonly number[])[]): HeightFn => (x, y) => (decks.some(b => x >= b[0] - HOLE_FINE_PAD_M && x <= b[2] + HOLE_FINE_PAD_M && y >= b[1] - HOLE_FINE_PAD_M && y <= b[3] + HOLE_FINE_PAD_M) ? onStreet : onLand)(x, y);
  // rounderNear: only where the street passes below. Along the whole bridge, slopes crossed the land more in five cells.
  const underBoxes = canalBridges.flatMap(({ profile: { x, y, s, halfWidth, under } }) => (under ?? []).map(([p, q]) => {
    const b = [Infinity, Infinity, -Infinity, -Infinity];
    for (let i = 0; i < s.length; i++) if (s[Math.min(i + 1, s.length - 1)] >= p && s[Math.max(i - 1, 0)] <= q) { const w = halfWidth[i]; b[0] = Math.min(b[0], x[i] - w); b[1] = Math.min(b[1], y[i] - w); b[2] = Math.max(b[2], x[i] + w); b[3] = Math.max(b[3], y[i] + w); }
    return b;
  }));
  const streetDecks = [...passDecks, ...canalDecks], carryLand = streetNear(streetDecks);
  // The green of a bank under such a canal bridge stays cut there: drawn, it crumpled where the street's level meets the
  // lift (the tram viaduct over the Provincialeweg, 52.33184, 4.97543: 224 to 281 m2 of edge faults). The relief shows.
  const carryGreen = canalDecks.length ? streetNear(passDecks) : undefined;
  if (roadIndex && input.roads) {
    // Only the standing decks this cell loads itself: the store holds every deck its earlier cells loaded, and one far away switched
    // the kerb rule on at the Haarlemmer Houttuinen viaduct, so the cell hung on the order of building (groundDeterminism.test.ts).
    const past = raisedPast(input.roads, rect), underRaised = (d: DeckSurface) => past.length > 0 && !!d.profile.heldEnds && standingReaches(d.profile, rect, past), otherDecks = surface.decks.filter(d => !d.profile.heldEnds), standing = surface.decks.some(d => d.profile.heldEnds && standingReaches(d.profile, rect, past));
    const calm = calmZones(surface.decks.filter(d => d.profile.family === DRY_WAY_DECK && reachesCell(d.profile.bbox)));
    const landedCuts = () => { const r = surface.decks.filter(d => d.profile.landing && standingReaches(d.profile, rect, past)).map(d => landedRings(surface, d)); return { landedEnds: r.flatMap(q => q.ends), landedRoads: r.flatMap(q => q.roads), landedCarried: r.flatMap(q => q.carried) }; };
    // A ramp is judged on the ground as measured, not as let down for a street under a bridge beside it (the Wingerdweg's pavement dug into its foot, 52.390547, 4.915668).
    const measured: HeightFn = surface.floorDrop ? (x, y) => surface.ground(x, y) + Math.max(0, surface.floorDrop!(x, y)) : surface.ground;
    const climbs = fine ? climbingRaised(roadIndex, ways, measured, (x, y) => surface.deckWeight(x, y) > 0 || overWater(x, y)) : null;
    const built = buildRoadSurfaces(input.roads, roadIndex, { height: onLand, ...(climbs?.heights.size ? { climbs: climbs.heights } : {}), ...(calm ? { calm } : {}), ...(input.drapeMiss === false ? { drapeMiss: false } : {}), ...(holeStreets ? { streetHeight: onStreet } : {}), ...(holeStreets && streetDecks.length ? { carryLand, ...(carryGreen ? { carryGreen } : {}) } : {}), ...(underBoxes.length ? { rounderNear: underBoxes } : {}), deckHeight: deckLevelHeight(surface, rect, 60, input.deckLevelReach !== false, onLand, undefined, underRaised), deckHeightFor: (flat: readonly number[], tris: readonly number[]) => { const without = (not: ReadonlySet<DeckSurface>) => deckLevelHeight(surface, rect, 60, input.deckLevelReach !== false, not.size ? landZ : onLand, not, underRaised), not = foreignDecks(surface.decks, flat, tris, without); return not.size ? without(not) : null; }, ...(coverRings.length ? { covers: { rings: coverRings, floor: surface.coverFloor } } : {}), deckWeight: surface.deckWeight, ...(input.railsAround?.some(w => w.bridge) ? { onRailway: onRailway(input.railsAround) } : {}), ...(surface.decks.some(d => d.profile.landing) ? { measuredDeckWeight: surface.measuredDeckWeight, ...landedCuts() } : {}), ...(standing ? { standingFeet: standingFeet(surface), standingDeck: (x: number, y: number) => surface.deckWeight(x, y) > 0 && !otherDecks.some(d => { const at = GroundSurface.locate(d, x, y); return at.d !== Infinity && at.lateral <= at.halfWidth + deckPad(d.profile); }) } : {}), ...(input.deckSideFine !== false && lod === 0 ? { decksNear: (a: number, b: number, c: number, d: number) => surface.decksIn(a, b, c, d) && !holeDeckBoxes.some(q => q[0] <= c + HOLE_FINE_PAD_M && q[2] >= a - HOLE_FINE_PAD_M && q[1] <= d + HOLE_FINE_PAD_M && q[3] >= b - HOLE_FINE_PAD_M) } : {}), overWater, lod, ...(input.bridgeGaps !== false && input.flatDecksAround?.length ? { onFlatDeck: flatDeckTest(input.flatDecksAround) } : {}), ...(input.bridgeGaps !== false ? { bridgeGaps: true } : {}), ...(input.bridgeGaps !== false && input.bridgeCarry !== false ? { bridgeCarry: true } : {}), ...(input.redDedupe !== false ? { redDedupe: true } : {}), canalSide, dataStep: (x, y) => surface.dataStepAt(x, y), ...(input.roadStrips !== false ? { roadStrips: true } : {}), ...(input.kerbLevels !== false ? { kerbLevels: true } : {}), ...(trialOn(input.trials, 'kerbGutter') ? { kerbGutter: true } : {}), ...(trialOn(input.trials, 'kerbEnds') ? { kerbEnds: true } : {}), ...(!whole && trialOn(input.trials, 'drapeSeal') ? { drapeSeal: true } : {}), ...(touch ? { detail: 'touch' as const } : {}), ...(input.drape ?? {}) });
    addAll(built.layers, 'bgtCarriage');
    if (climbs?.heights.size) add('deckBody', climbingWalls(roadIndex, climbs, surface.ground, k => surfaceLift(roadIndex.drawClass(k), roadIndex.records[k].f === 1)), 'deck');
    // stopIslands: tram-stop platforms raised over the survey's pavement with kerb faces and a track-side line (stopIslands.ts).
    if (lod === 0 && trialOn(input.trials, 'stopIslands')) {
      const trams = ways.filter(w => (w.tags.embedded_rails ?? '').split(';').includes('tram')).map(w => w.points);
      const isl = stopIslandMeshes(roadIndex, findStopIslands(roadIndex, trams), trams, onStreet, input.platforms ?? []);
      add('paving', isl.paving, 'bgtFoot'); add('kerb', isl.kerb, 'bgtFoot'); add('paint', isl.paint, 'bgtFoot');
      stopIslandStats = isl.stats;
    }
    roadSkipped = built.skipped; lowDeck = built.lowDeck; landedCut = built.landedCut;
    roads = { ...built.stats, landCulled: 0, coveredWays: input.coverWays?.length ?? 0, decksCovered: 0, parkingIslands, crossingStrips, greyFiets, ...(greyLanes ? { greyLanes } : {}), ...(zonePlateaus ? { zonePlateaus } : {}), markings: null };
  }
  // One raster serves the street pass's point lookups (RoadIndex.prepareFast) and the land culling under the own polygons.
  phase('roads');
  if (roadIndex) roadCover = roadIndex.prepareFast([x0 - ROAD_FAST_PAD_M, y0 - ROAD_FAST_PAD_M, x1 + ROAD_FAST_PAD_M, y1 + ROAD_FAST_PAD_M]);
  phase('roadRaster');
  let roadLandCulled = 0;
  // Own polygons that were drawn, and a neighbour cell's ground polygons reaching over the cell edge (the neighbour
  // draws them; its deck polygons may have been skipped there, so only h = 0 counts).
  const roadDrawn = roadIndex ? (() => {
    const ok = new Uint8Array(roadIndex.records.length);
    // bridgeCarry: a neighbour's deck polygon drawn low over the ground (the ground under it was cut) covers the land too.
    for (let k = 0; k < ok.length; k++) ok[k] = (k < roadIndex.own ? !roadSkipped.has(k) : roadIndex.records[k].h === 0 || !!lowDeck?.(k)) ? 1 : 0;
    return (k: number) => ok[k] === 1;
  })() : null;
  // The level model: under a deck standing UNDER_DECK_LAND_M or more over the ground the survey's polygons are the deck's, so
  // they hide no land: the ground below it is drawn, where no lower street turns out to cover it (underDeckLand.ts) (the Ringweg-West fly-over stood over a hole).
  const underDeckQuads = new UnderDeckQuads(step);
  // A dry overpass stands over an open street in the default drawing too: the Westerdokskade ran into a hole there (the sky showed through).
  // So does a dry way deck over streets (wayDecks.ts passesUnder): its own polygons hid the land below, and the Ringweg-West's
  // and Ringweg-Oost's cycle paths had strips of sky beside them.
  const overpasses = input.settle ? [] : surface.decks.filter(d => isDryOverpass(d.profile.id) || (d.profile.family === DRY_WAY_DECK && !d.profile.registered && !!d.profile.under?.length && reachesCell(d.profile.bbox)));
  const landUnderDeck = (x: number, y: number, h: number) => (input.settle ? surface.decks.length > 0 && !keepsLandCulled(x, y) : overpasses.some(d => surface.streetUnder(d, x, y) && x > d.profile.bbox[0] - h && x < d.profile.bbox[2] + h && y > d.profile.bbox[1] - h && y < d.profile.bbox[3] + h)) && [[0, 0], [-h, -h], [h, -h], [-h, h], [h, h]].some(([dx, dy]) => surface.deckWeight(x + dx, y + dy) >= 1 && surface.height(x + dx, y + dy) - surface.ground(x + dx, y + dy) >= UNDER_DECK_LAND_M);
  // So does the land round such a deck's edge and on a street's floor under a rail bridge: where street and land part by
  // more than a kerb there, the sky showed through the step (underDeckSeal.ts, lane viaduct-soffit-20261219).
  const floorDrop = input.settle ? undefined : surface.floorDrop;
  // Not where a declared end lies on the street and flat, uncut streets of the ground cover the whole square: they hide the land there as elsewhere
  // (52.338135, 4.841253). Where a street is cut under the bridge's own road, or falls down a wall, the land is all there is.
  const coveredAtEnd = (d: DeckSurface, x: number, y: number, h: number): boolean => {
    if (!d.profile.landing || !roadIndex) return false;
    let lo = Infinity, hi = -Infinity;
    for (let a = -h; a <= h + 1e-6; a += h / 5) for (let b = -h; b <= h + 1e-6; b += h / 5) {
      const px = x + a, py = y + b, g = surface.ground(px, py);
      lo = Math.min(lo, g); hi = Math.max(hi, g);
      if (hi - lo > LAND_FLAT_M || (surface.deckWeight(px, py) > 0 && Math.abs(surface.height(px, py) - g) > LAND_STEP_M) || landedCut?.(px, py)) return false;
      // The margin round the square is asked below, as for every other square.
      if (Math.max(Math.abs(a), Math.abs(b)) <= step / 2 && !roadIndex.findAll(px, py).some(k => roadIndex!.records[k].h === 0 && (k >= roadIndex!.own || !roadSkipped.has(k)))) return false;
    }
    return true;
  };
  const landAtStep = (x: number, y: number, h: number) => [[0, 0], [-h, -h], [h, -h], [-h, h], [h, h]].some(([dx, dy]) => (floorDrop && floorDrop(x + dx, y + dy) > 0.05) || (overpasses.length > 0 && overpasses.some(d => x > d.profile.bbox[0] - h && x < d.profile.bbox[2] + h && y > d.profile.bbox[1] - h && y < d.profile.bbox[3] + h && surface.deckWeight(x + dx, y + dy) > 0 && !coveredAtEnd(d, x, y, h))));
  const underOwnSurface = (x: number, y: number) => {
    if (landUnderDeck(x, y, step / 2) || landAtStep(x, y, step / 2 + CULL_MARGIN_M)) { underDeckQuads.add(x, y); return false; }
    const h = step / 2 + CULL_MARGIN_M;
    if (cover && surveyed) {
      const k = cover.find(x, y);
      if (k >= 0 && k < surveyed.own && cover.uniform(x - h, y - h, x + h, y + h, k)) { landCulled++; return true; }
    }
    // Under the road partition: every texel of the quad (with the margin) on a drawn polygon, one or several (the
    // survey tiles the street, so a quad across a kerb is hidden by the two polygons either side; one polygon alone
    // left 99 % of the land under the streets, the 5 m quads rarely fit inside one pavement).
    if (roadCover && roadDrawn && !overCover(x, y, h) && roadCover.every(x - h, y - h, x + h, y + h, roadDrawn)) { roadLandCulled++; return true; }
    return false;
  };
  // The OSM green fills (park and grass areas, allotments, zoos) hide the land quads wholly inside them (ride review
  // 2026-10-14, Artis): a fill drapes at 8 m between vertices on the land grid's surface, so in a hollow of the 5 m grid
  // the land poked through it (14 % of the zoo read bare land). Nine points of the quad must lie inside one ring, and
  // none where a BGT park surface took the fill's place (that surface may be a neighbour's, not built here). A
  // neighbour's area counts too (an area is drawn whole by the cell of its bbox centre: Artis's west third lies in the
  // next cell, 54 % bare land there); at the resident ring's edge that cell may be the far ring's, or the basemap's.
  const greenAreas = [...areas, ...(input.osmAround ?? []).flatMap(o => o.areas)];
  // BGT courtyards (courtyards-v1, the cell's and its neighbours') are drawn with their holes (a hole may be a yard left
  // undrawn), so their probes must miss the holes. A ring narrower than a quad and its probes cannot hold one, so it is
  // not tested (same result, fewer tests: a Jordaan cell holds over a thousand courtyard rings).
  const courtyardRings = [input.courtyards, ...(input.courtyardsAround ?? [])].filter((c, i, all): c is CourtyardsCell => !!c && all.indexOf(c) === i)
    .flatMap(c => c.areas.map(a => { const r = a.r.map(decodeLine); return { pts: r[0], holes: r.slice(1), soil: a.k === 'sand', paved: a.k === 'paving' }; }));
  // Open ground (open-ground-v1) likewise: drawn with its holes, so the land under it goes too.
  const openRings = [input.openGround, ...(input.openGroundAround ?? [])].filter((c, i, all): c is OpenGroundCell => !!c && all.indexOf(c) === i)
    .flatMap(c => c.areas.map(a => { const r = a.r.map(decodeLine); return { pts: r[0], holes: r.slice(1), bare: OPEN_GROUND_LAYER[a.k] === 'bare', soil: OPEN_GROUND_LAYER[a.k] === 'bare' }; }));
  const drawnRings = [...greenAreas.filter(a => areaLayer[a.kind] === 'park').flatMap(a => a.rings.map(r => ({ pts: r.slice(0, -1).map(input.project), holes: [] as Vec2[][], bare: false, soil: false }))), ...courtyardRings.map(r => ({ ...r, bare: false })), ...openRings]
    .filter(r => r.pts.length >= 3).map(({ pts, holes, bare, soil }) => ({ pts, holes, bare, soil, bb: [Math.min(...pts.map(p => p[0])), Math.min(...pts.map(p => p[1])), Math.max(...pts.map(p => p[0])), Math.max(...pts.map(p => p[1]))] }))
    .filter(g => g.bb[2] > x0 && g.bb[0] < x1 && g.bb[3] > y0 && g.bb[1] < y1);
  const greenRings = drawnRings.filter(g => g.bb[2] - g.bb[0] >= step + 0.5 && g.bb[3] - g.bb[1] >= step + 0.5);
  /** The surveyed paved yards: a street from OSM alone yields to them as to the street polygons (streets.ts RoadsOption.yard). */
  const yardRings = courtyardRings.filter(q => q.paved && q.pts.length >= 3).map(({ pts, holes }) => ({ pts, holes, bare: false, soil: false, bb: [Math.min(...pts.map(q => q[0])), Math.min(...pts.map(q => q[1])), Math.max(...pts.map(q => q[0])), Math.max(...pts.map(q => q[1]))] }));
  let greenCulled = 0;
  /** The ring a point lies in (its index), or -1. Asked a few hundred thousand times a cell, so the rings are filed by 40 m square. */
  const ringAtOf = (rings: typeof greenRings) => {
    const size = 40, filed = new Map<number, number[]>(), key = (i: number, j: number) => (i + 32768) * 65536 + (j + 32768);
    for (const [n, g] of rings.entries()) {
      const from = (v: number, lo: number) => Math.floor(Math.max(v, lo) / size), to = (v: number, hi: number) => Math.floor(Math.min(v, hi) / size);
      for (let i = from(g.bb[0], x0 - size); i <= to(g.bb[2], x1 + size); i++) for (let j = from(g.bb[1], y0 - size); j <= to(g.bb[3], y1 + size); j++) (filed.get(key(i, j)) ?? filed.set(key(i, j), []).get(key(i, j))!).push(n);
    }
    return (x: number, y: number) => {
      for (const n of filed.get(key(Math.floor(x / size), Math.floor(y / size))) ?? []) {
        const g = rings[n];
        if (x < g.bb[0] || x > g.bb[2] || y < g.bb[1] || y > g.bb[3]) continue;
        if (pointInRing(g.pts, x, y) && !g.holes.some(h => pointInRing(h, x, y))) return n;
      }
      return -1;
    };
  };
  const greenAt = ringAtOf(greenRings), inGreenUnion = (x: number, y: number) => greenAt(x, y) >= 0;
  /**
   * Is part of a box no green ring's? The probes below stand 2.75 m apart, and a strip between two meadows (a path, a
   * bank) fits between them: the land under it went too, and the sky showed (2026-12-22, 52.400182, 4.809922: 108 m²).
   * Only a box that a ring's edge runs through can have one (greenEdges); it is asked every GREEN_GAP_M.
   */
  const greenEdges = greenRings.length && input.greenStrips !== false ? edgeSquares(greenRings.flatMap(g => [g.pts, ...g.holes]), step) : null;
  const greenGap = (ax: number, ay: number, bx: number, by: number): boolean => {
    if (!greenEdges?.(ax, ay, bx, by)) return false;
    const nx = Math.ceil((bx - ax) / GREEN_GAP_M), ny = Math.ceil((by - ay) / GREEN_GAP_M);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (!inGreenUnion(ax + (i + 0.5) * (bx - ax) / nx, ay + (j + 0.5) * (by - ay) / ny)) return true;
    return false;
  };
  const underGreen = (x: number, y: number) => {
    if (!greenRings.length || underDeckQuads.has(x, y)) return false;
    const h = step / 2 + 0.25, probes: Vec2[] = [];
    for (const dx of [-h, 0, h]) for (const dy of [-h, 0, h]) probes.push([x + dx, y + dy]);
    if (cover && probes.some(q => cover!.find(q[0], q[1]) >= 0)) return false;
    if (!probes.every(([px, py]) => inGreenUnion(px, py))) return false;
    if (greenGap(x - step / 2, y - step / 2, x + step / 2, y + step / 2)) return false;
    greenCulled++;
    return true;
  };
  const keepLand = (x: number, y: number) => inCell(x, y) && (!mask || maskDistance(mask, x, y) > -(step * 0.71 + 0.2)) && (!cutMask || maskDistance(cutMask, x, y) > -(step * 0.71 + 0.2)) && !underOwnSurface(x, y) && !underGreen(x, y);
  // Ground v2 (groundV2Keep.ts): only the quads near where the worker keeps its own surface.
  const v2Keep = typeof input.bakedSurface === 'object' ? input.bakedSurface : null;
  /**
   * Ground v2: the boxes a fill is drawn in (null: whole, no baked surface). The box of the worker's own zone it reaches,
   * and for the cell's own fills the parts past the cell's edge (with `step` inside it). The full build draws a fill
   * whole, and its neighbours rely on that overhang: a neighbour the worker builds (touch detail, LOD 1, no file), and a
   * baked one too, whose file was baked from its own build and has no surface there (the Piet Kranenbergpad park,
   * 3065 m² of holes without it). The loader drops the strip inside under the bake and sinks the part past the edge.
   */
  const v2Boxes = (pts: readonly Vec2[], own: boolean): [number, number, number, number][] | null => {
    if (!input.bakedSurface) return null;
    let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
    for (const q of pts) { if (q[0] < a) a = q[0]; if (q[1] < b) b = q[1]; if (q[0] > c) c = q[0]; if (q[1] > d) d = q[1]; }
    const out: [number, number, number, number][] = [];
    const k = v2Keep ? rasterBoxIn(v2Keep, a, b, c, d) : null;
    if (k) out.push([k[0] - step, k[1] - step, k[2] + step, k[3] + step]);
    if (own) {
      if (a < rect[0]) out.push([a, b, rect[0] + step, d]);
      if (c > rect[2]) out.push([rect[2] - step, b, c, d]);
      if (b < rect[1]) out.push([Math.max(a, rect[0]), b, Math.min(c, rect[2]), rect[1] + step]);
      if (d > rect[3]) out.push([Math.max(a, rect[0]), rect[3] - step, Math.min(c, rect[2]), d]);
    }
    return out;
  };
  /** Rings (outer first) cut to a box; null when the outer ring leaves nothing. */
  const clipRings = (rings: readonly (readonly Vec2[])[], box: readonly [number, number, number, number]): Vec2[][] | null => {
    const outer = clipRingToBox(rings[0], box);
    return outer.length < 3 ? null : [outer, ...rings.slice(1).map(h => clipRingToBox(h, box)).filter(h => h.length >= 3)];
  };
  const landKeep = v2Keep ? (x: number, y: number) => rasterAny(v2Keep, x - step, y - step, x + step, y + step) && keepLand(x, y) : keepLand;
  let landMesh = input.bakedSurface === true ? emptyMesh() : bound ? bound.mesh(gx0, gy0, Math.ceil(x1 / step) * step, Math.ceil(y1 / step) * step, landKeep) : reliefGrid(gx0, gy0, Math.ceil(x1 / step) * step, Math.ceil(y1 / step) * step, step, surface.ground, landKeep);
  // The land in front of a ramp's mouth on the road's own heights, or it stood through the road there.
  if (mouths) landMesh = refineMesh(landMesh, mouths.touches, (x, y) => { const f = mouths.inside(x, y) ? surface.cutFloor(x, y) : NaN; return f === f ? f : landZ(x, y); });
  if ((greenRings.length || (cover && surveyed) || (roadCover && roadDrawn)) && landMesh.indices.length) {
    const p = landMesh.positions, idx = landMesh.indices, keep: number[] = [];
    const ownPark = surveyed ? (k: number) => k < surveyed.own : null;
    for (let t = 0; t < idx.length; t += 3) {
      const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
      const ax = p[a], ay = p[a + 1], bx = p[b], by = p[b + 1], cx = p[c], cy = p[c + 1];
      const minX = Math.min(ax, bx, cx) - 0.1, maxX = Math.max(ax, bx, cx) + 0.1;
      const minY = Math.min(ay, by, cy) - 0.1, maxY = Math.max(ay, by, cy) + 0.1;
      if (underDeckQuads.has((ax + bx + cx) / 3, (ay + by + cy) / 3)) { keep.push(idx[t], idx[t + 1], idx[t + 2]); continue; }
      if (cover && ownPark && cover.every(minX, minY, maxX, maxY, ownPark)) continue;
      if (roadCover && roadDrawn && !overCover((minX + maxX) / 2, (minY + maxY) / 2, Math.max(maxX - minX, maxY - minY) / 2) && roadCover.every(minX, minY, maxX, maxY, roadDrawn)) continue;
      const mx = (ax + bx + cx) / 3, my = (ay + by + cy) / 3;
      if (greenRings.length
        && !(cover && (cover.find(ax, ay) >= 0 || cover.find(bx, by) >= 0 || cover.find(cx, cy) >= 0 || cover.find(mx, my) >= 0))
        && inGreenUnion(ax, ay) && inGreenUnion(bx, by) && inGreenUnion(cx, cy) && inGreenUnion(mx, my)
        && !greenGap(Math.min(ax, bx, cx), Math.min(ay, by, cy), Math.max(ax, bx, cx), Math.max(ay, by, cy))) continue;
      keep.push(idx[t], idx[t + 1], idx[t + 2]);
    }
    if (keep.length !== idx.length) landMesh = { ...landMesh, indices: keep };
  }
  // The land kept only for a strip between greens (greenGap) lies under those greens for the rest: both drape the same
  // relief on their own triangles, and the land's came up to 5 cm through the grass (Amstelveenseweg 52.3421, 4.85748: 2,167 m²).
  if (greenEdges && landMesh.indices.length) {
    const p = landMesh.positions, idx = landMesh.indices, sink = new Set<number>();
    for (let t = 0; t < idx.length; t += 3) {
      const vs = [idx[t], idx[t + 1], idx[t + 2]], mx = (p[vs[0] * 3] + p[vs[1] * 3] + p[vs[2] * 3]) / 3, my = (p[vs[0] * 3 + 1] + p[vs[1] * 3 + 1] + p[vs[2] * 3 + 1]) / 3;
      if (!greenEdges(Math.min(...vs.map(v => p[v * 3])), Math.min(...vs.map(v => p[v * 3 + 1])), Math.max(...vs.map(v => p[v * 3])), Math.max(...vs.map(v => p[v * 3 + 1])))) continue;
      if (underDeckQuads.has(mx, my) || !inGreenUnion(mx, my) || !vs.every(v => inGreenUnion(p[v * 3], p[v * 3 + 1]))) continue;
      for (const v of vs) sink.add(v);
    }
    if (sink.size) { const positions = Array.from(p); for (const v of sink) positions[v * 3 + 2] -= GREEN_SINK_M; landMesh = { ...landMesh, positions }; }
  }
  // What is left of it in a narrow strip between two greens is grass, not paving (greenStrips.ts).
  if (greenEdges && landMesh.indices.length) {
    const grass = greenRings.filter(g => !g.bare), kept = new Set(greenRings), other = drawnRings.filter(g => g.bare || !kept.has(g)), grassAt = ringAtOf(grass), otherAt = ringAtOf(other), soilAt = ringAtOf(drawnRings.filter(g => g.soil));
    const split = splitGreenStrips(landMesh, step, {
      green: (x, y) => grassAt(x, y) >= 0,
      covered: (x, y) => otherAt(x, y) >= 0 || (roadCover?.find(x, y) ?? -1) >= 0 || (cover?.find(x, y) ?? -1) >= 0,
      raised: (x, y) => { const k = roadCover?.find(x, y) ?? -1; return k >= 0 && !!roadIndex?.raised(k); },
      soil: (x, y) => { if (soilAt(x, y) >= 0) return true; const k = cover?.find(x, y) ?? -1; return k >= 0 && SURFACE_LAYER[surveyed!.records[k].k] === 'sand'; }, edge: greenEdges, under: (x, y) => surface.height(x, y) - STRIP_SINK_M,
    });
    landMesh = split.land;
    if (split.buried) add('land', split.buried, 'land');
    if (split.strips) add('garden', split.strips, 'land'); // under the greens (STRIP_SINK_M): where one covers it, it does not show
  }
  // Under a flush road piece the land and the grass fills go down (sinkUnderFlush.ts).
  const flushRoadAt = (x: number, y: number) => { const k = roadCover!.find(x, y); return k >= 0 && roadIndex!.records[k].f === 1 && roadIndex!.records[k].h === 0 && roadDrawn!(k); };
  const roadDrawnAt = (x: number, y: number) => { const k = roadCover!.find(x, y); return k >= 0 && roadDrawn!(k); };
  /** And where an OSM car park or square lay over a surveyed street (offStreets): the land came through the bricks there as well. */
  const inPaved = insideRings(areas.filter(a => a.kind === 'paved' || !['park', 'wood', 'garden', undefined].includes(areaLayer[a.kind])).flatMap(a => a.rings.slice(0, 1).map(r => r.slice(0, -1).map(input.project))));
  const roadGroundAt = (x: number, y: number) => { const k = roadCover!.find(x, y); return k >= 0 && roadIndex!.records[k].h === 0 && roadDrawn!(k) && (roadIndex!.records[k].f === 1 || inPaved(x, y)); };
  const underFlush = !!(roadIndex && roadCover && roadDrawn);
  // The land lies under the green as well, and a fill goes no further down than the land did, or the land would show through it.
  if (underFlush && landMesh.indices.length) landMesh = sinkUnderFlush(landMesh, roadGroundAt, (x, y) => roadDrawnAt(x, y) || (!!cover && cover.find(x, y) >= 0) || inGreenUnion(x, y), FLUSH_SINK_VISIBLE_M);
  const fillMost = underFlush ? landDrop(landMesh, gridZ, step) : undefined;
  add('land', landMesh, 'land');
  phase('land');

  // Areas.
  // A paved fill is cut where OSM green covers it. Both drape the same relief on their own triangulations, so on a
  // slope their heights cross by up to 2 cm (a square's 4 mm lift does not survive that), and at 300 m one depth
  // quantum is ~4 mm: the pair then interleaves per triangle, and the green shimmers through the paving in shards
  // that crawl as the camera moves (Rembrandtplein square, 2026-10-23). The green ring becomes a hole in the paving,
  // so there is no coplanar pair to fight over; what shows through is the green fill, or the BGT park surface that
  // replaced it (parks-v1 always draws one where its cover reaches), never the land.
  const greenCuts = greenAreas.filter(a => areaLayer[a.kind] === 'park' || areaLayer[a.kind] === 'wood')
    .flatMap(a => a.rings.slice(0, 1).map(r => r.slice(0, -1).map(input.project)))
    .filter(pts => pts.length >= 3)
    .map(pts => ({ pts, bb: [Math.min(...pts.map(p => p[0])), Math.min(...pts.map(p => p[1])), Math.max(...pts.map(p => p[0])), Math.max(...pts.map(p => p[1]))] as [number, number, number, number] }));
  /** A ring touching the paved outline would leave earcut a degenerate hole bridge; such a ring keeps its paving. */
  const HOLE_CLEARANCE_M = 0.05;
  const edgeDistance = (pts: Vec2[], x: number, y: number): number => {
    let best = Infinity;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const ax = pts[j][0], ay = pts[j][1], dx = pts[i][0] - ax, dy = pts[i][1] - ay, l2 = dx * dx + dy * dy;
      const t = l2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2)) : 0;
      best = Math.min(best, Math.hypot(x - ax - t * dx, y - ay - t * dy));
    }
    return best;
  };
  const holesIn = (layer: GroundLayer, pts: Vec2[]): Vec2[][] => {
    if (layer === 'park' || layer === 'wood' || layer === 'garden' || !greenCuts.length) return [];
    const bb: [number, number, number, number] = [Math.min(...pts.map(p => p[0])), Math.min(...pts.map(p => p[1])), Math.max(...pts.map(p => p[0])), Math.max(...pts.map(p => p[1]))];
    return greenCuts.filter(g => g.bb[0] >= bb[0] && g.bb[1] >= bb[1] && g.bb[2] <= bb[2] && g.bb[3] <= bb[3]
      && g.pts.every(([x, y]) => pointInRing(pts, x, y) && edgeDistance(pts, x, y) >= HOLE_CLEARANCE_M)).map(g => g.pts);
  };
  let parkFillCulled = 0, greenCut = 0;
  // A paved OSM fill stops where the survey has a street: a car park's asphalt came up through the bricks of the quay under it
  // wherever its own triangles ran a few centimetres higher (Oosterdok, 52.3723, 4.910186). Its rings are cut, so a triangle
  // half over a street is not kept whole, as it is by cullUnderRoads.
  const streetBoxes = roadIndex && roadDrawn ? roadIndex.records.flatMap((q, k) => {
    if (q.h !== 0 || !roadDrawn(k)) return [];
    const ring = roadIndex.ringsOf(k)[0]; if (!ring || ring.length < 3) return [];
    let bx0 = Infinity, by0 = Infinity, bx1 = -Infinity, by1 = -Infinity;
    for (const [x, y] of ring) { bx0 = Math.min(bx0, x); by0 = Math.min(by0, y); bx1 = Math.max(bx1, x); by1 = Math.max(by1, y); }
    return [{ k, bx0, by0, bx1, by1 }];
  }) : [];
  const offStreets = (layer: GroundLayer, rings: Vec2[][]): Vec2[][][] => {
    if (!roadIndex || !streetBoxes.length || layer === 'park' || layer === 'wood' || layer === 'garden') return [rings];
    let bx0 = Infinity, by0 = Infinity, bx1 = -Infinity, by1 = -Infinity;
    for (const [x, y] of rings[0]) { bx0 = Math.min(bx0, x); by0 = Math.min(by0, y); bx1 = Math.max(bx1, x); by1 = Math.max(by1, y); }
    const over = streetBoxes.filter(q => q.bx0 < bx1 && q.bx1 > bx0 && q.by0 < by1 && q.by1 > by0);
    return (over.length ? cutUnderDecks(rings, over.map(q => roadIndex.ringsOf(q.k))) : null) ?? [rings];
  };
  // Culls an OSM fill's triangles wholly under drawn roads polygons (the fill would show as wiggly patches on the survey).
  const cullUnderRoads = (m: MeshArrays): MeshArrays => {
    if (!roadCover || !roadDrawn || !m.indices.length) return m;
    const p = m.positions, keep: number[] = [];
    for (let t = 0; t < m.indices.length; t += 3) {
      const a = m.indices[t] * 3, b = m.indices[t + 1] * 3, c = m.indices[t + 2] * 3;
      const cx = (p[a] + p[b] + p[c]) / 3, cy = (p[a + 1] + p[b + 1] + p[c + 1]) / 3;
      if (roadCover.find(cx, cy) >= 0 && roadCover.every(Math.min(p[a], p[b], p[c]) - CULL_MARGIN_M, Math.min(p[a + 1], p[b + 1], p[c + 1]) - CULL_MARGIN_M, Math.max(p[a], p[b], p[c]) + CULL_MARGIN_M, Math.max(p[a + 1], p[b + 1], p[c + 1]) + CULL_MARGIN_M, roadDrawn)) { osmRoadCulled++; continue; }
      keep.push(m.indices[t], m.indices[t + 1], m.indices[t + 2]);
    }
    return keep.length === m.indices.length ? m : { ...m, indices: keep };
  };
  // Courtyard green (lane road-look-continuity 2026-10-29): an OSM park, grass or wood fill that meets no road polygon
  // within COURTYARD_ROAD_M is a block-interior garden, drawn muted (groundLook gardenTone) instead of the saturated
  // park fill that read as lawn in every courtyard against the grey corridor. Parks meet their streets and paths.
  let courtyardGreens = 0;
  const isCourtyard = (a: { rings: [number, number][][] }): boolean => {
    if (!roadIndex) return false;
    const d = COURTYARD_ROAD_M;
    for (const r of a.rings) {
      const pts = r.map(input.project);
      for (let i = 0; i + 1 < pts.length; i++) {
        const p = pts[i], q = pts[i + 1], len = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.ceil(len / 2));
        for (let k = 0; k < n; k++) {
          const x = p[0] + (q[0] - p[0]) * k / n, y = p[1] + (q[1] - p[1]) * k / n;
          if (roadIndex.findFast(x, y) >= 0 || roadIndex.findFast(x + d, y) >= 0 || roadIndex.findFast(x - d, y) >= 0 || roadIndex.findFast(x, y + d) >= 0 || roadIndex.findFast(x, y - d) >= 0) return false;
        }
      }
    }
    return true;
  };
  // In the worker's own zone (ground v2) its neighbours' fills are drawn too: the land grid is culled under them, and a
  // neighbour with a baked surface draws them only in its own zone (the Overschiestraat cap's corners, a garden of -5_-4).
  const around = <T,>(own: T[], more: T[]): T[] => v2Keep ? [...new Set([...own, ...more])] : own;
  const ownFills = new Set<unknown>(input.bakedSurface ? [...areas, ...(input.courtyards?.areas ?? []), ...(input.openGround?.areas ?? [])] : []);
  const maskBox = mask ? [mask.x0, mask.y0, mask.x0 + mask.width * mask.res, mask.y0 + mask.height * mask.res] as const : null;
  for (const a of input.bakedSurface ? around(areas, (input.osmAround ?? []).flatMap(o => o.areas)) : areas) {
    let layer = a.kind === 'paved' ? pavedAreaSurface(a) : areaLayer[a.kind];
    if (!layer) continue;
    if (layer === 'cycle' && roadIndex && greyCycleArea(roadIndex, a.rings.map(r => r.map(input.project)))) layer = 'asphalt';
    if ((layer === 'park' || layer === 'wood') && isCourtyard(a)) { layer = 'garden'; courtyardGreens++; }
    // Keep area fills clear of the ±5 mm z-fight band on slopes at full detail.
    const clearance = fine ? -0.006 : CLEARANCE_FAR_M;
    let m = emptyMesh();
    for (const r of a.rings) {
      const pts0 = r.slice(0, -1).map(input.project);
      if (pts0.length < 3) continue;
      const holes0 = holesIn(layer, pts0);
      // Ground v2: only the parts in the worker's own zone and past the cell's edge, cut to their boxes (a whole
      // Oosterdok square cost 0.8 s).
      const boxes = v2Boxes(pts0, ownFills.has(a));
      const whole = boxes ? boxes.map(b => clipRings([pts0, ...holes0], b)).filter((q): q is Vec2[][] => !!q) : [[pts0, ...holes0]];
      for (const [pts, ...holes] of whole.flatMap(q => offStreets(layer, q))) {
      const holeAt: number[] = [];
      for (let h = 0, at = pts.length; h < holes.length; h++) { holeAt.push(at); at += holes[h].length; }
      const flat = pts.concat(...holes).flatMap(p => [p[0], p[1]]);
      greenCut += holes.length;
      // Longest-edge bisection (parks.ts): the n² split cost Westerpark's cell 159k triangles of park fill on earcut slivers.
      drapeBisect(m, flat, earcut(flat, holeAt), layer === 'park' || layer === 'wood' || layer === 'garden' ? onGreen : onStreet, LIFT.area + (layer === 'square' ? 0.004 : 0), fine ? 8 : 16, clearance, fine ? 1 : 2, step, drapeBound);
      }
    }
    if (cover && (layer === 'park' || layer === 'garden')) { const r = cullCovered(m, cover); m = r.mesh; parkFillCulled += r.dropped; }
    m = cullUnderRoads(m);
    m = cutPastMask(m, maskBox, input.waterAround).mesh;
    if (underFlush && m.indices.length && (layer === 'park' || layer === 'wood' || layer === 'garden')) m = sinkUnderFlush(m, flushRoadAt, roadDrawnAt, FILL_SINK_VISIBLE_M, fillMost);
    add(layer, m, 'osmArea');
  }

  phase('areas');
  // Parks (parks-v1): BGT surfaces between the areas and the street bands, hedges, fences and furniture (parks.ts).
  let parkStats: BuiltCell['stats']['parks'] = null;
  if (input.parks) {
    const tp = Date.now();
    const built = input.parks.version === 2 ? buildParks(input.parks, onStreet, lod, overWater, touch, drapeBound, { ...(lightDecks.length ? { green: onGreen } : {}), ...(trialOn(input.trials, 'benchClear') ? { benchClear: true } : {}), ...(roadIndex ? { greyCycle: (x, y) => roadIndex.greyCycleAt(x, y) } : {}), paths: ways.filter(w => w.tags.highway && !(w.tags.tunnel && w.tags.tunnel !== 'no')).map(w => ({ points: w.points, half: w.section.halfWidth, ...(isBridgeWay(w) ? { deck: surface.height } : {}) })) }) : { layers: {}, stats: null };
    addAll(built.layers, 'park');
    if (built.stats) parkStats = { ...built.stats, ms: Date.now() - tp };
  }

  // Courtyards (courtyards-v1, courtyards.ts): BGT terrain of block interiors in the park surface layers, at their lifts,
  // holes kept (a hole is a shed or a neighbour's yard of another class); the land under them went with underGreen.
  let courtyards = 0;
  for (const a of input.bakedSurface ? around(input.courtyards?.areas ?? [], (input.courtyardsAround ?? []).flatMap(c => c?.areas ?? [])) : input.courtyards?.areas ?? []) {
    if (!COURTYARD_SURFACES.includes(a.k)) continue;
    const rings = a.r.map(decodeLine), boxes = v2Boxes(rings[0], ownFills.has(a));
    let drawn = false;
    for (const rs of boxes ? boxes.map(b => clipRings(rings, b)).filter((q): q is Vec2[][] => !!q) : [rings]) {
      const { flat, holes } = flatten(rs);
      if (flat.length < 6) continue;
      const m = emptyMesh();
      drapeBisect(m, flat, earcut(flat, holes), onGreen, PARK_LIFT[a.k], fine ? 8 : 16, fine ? CLEARANCE_M : CLEARANCE_FAR_M, fine ? 1 : 2, step, drapeBound);
      // Their grass is courtyard green too (lane road-look-continuity 2026-10-29): the muted garden, not the park's lawn.
      add(SURFACE_LAYER[a.k] === 'lawn' ? 'garden' : SURFACE_LAYER[a.k], m, 'park');
      drawn = true;
    }
    if (drawn) courtyards++;
  }

  // Open ground (open-ground-v1, groundSurface.ts; lane open-ground-look 2026-11-10): the BGT lawns, rough lots, shrubs,
  // bare earth and sand no other extract draws, which drew as the paving-grey land. The extract cut them free of the
  // OSM fills, and BGT's partition keeps them off the road polygons, so they lie on the land alone.
  let openGround = 0;
  for (const a of input.bakedSurface ? around(input.openGround?.areas ?? [], (input.openGroundAround ?? []).flatMap(c => c?.areas ?? [])) : input.openGround?.areas ?? []) {
    if (!OPEN_GROUND_COVERS.includes(a.k)) continue;
    const rings = a.r.map(decodeLine), boxes = v2Boxes(rings[0], ownFills.has(a));
    let drawn = false;
    for (const rs of boxes ? boxes.map(b => clipRings(rings, b)).filter((q): q is Vec2[][] => !!q) : [rings]) {
      const { flat, holes } = flatten(rs);
      if (flat.length < 6) continue;
      const m = emptyMesh();
      drapeBisect(m, flat, earcut(flat, holes), onGreen, OPEN_GROUND_LIFT[a.k], fine ? OPEN_GROUND_DRAPE.near.edge : OPEN_GROUND_DRAPE.far.edge, fine ? OPEN_GROUND_DRAPE.near.clearance : OPEN_GROUND_DRAPE.far.clearance, fine ? OPEN_GROUND_DRAPE.near.minEdge : OPEN_GROUND_DRAPE.far.minEdge, step, drapeBound);
      add(OPEN_GROUND_LAYER[a.k], m, 'park');
      drawn = true;
    }
    if (drawn) openGround++;
  }

  // Ground extras (ground-extras-v1, groundExtras.ts; lane feedback-older-20261211): pitches over the paving they lie on,
  // their lines, the BGT walls the plaza guard cuts at, building-site fences. Absent (`?groundExtras=0` or no extract):
  // nothing here runs, the cell is byte-identical to before.
  let extras: GroundExtrasStats | undefined;
  if (input.extras) {
    const clipLines = !touch && lod === 0 && input.extras.lines.length > 0;
    const wayBlocked = clipLines ? wayBarrierBlocker(ways.map(w => ({ points: w.points, halfWidth: w.section.halfWidth, tags: w.tags }))) : null;
    const barrierClip = clipLines
      ? {
          blocked: (x: number, y: number, kind: ExtraLineKind) => {
            if (cuts.length) { const f = surface.cutFloor(x, y); if (f === f) return true; }
            if (roadIndex && roadIndex.findAll(x, y).some(k => {
              const cls = roadIndex.drawClass(k);
              return kind === 'site' ? cls !== 'square' && BARRIER_BLOCKED_ROAD_CLASSES.has(cls) : BARRIER_BLOCKED_ROAD_CLASSES.has(cls);
            })) return true;
            return wayBlocked ? wayBlocked(x, y) : false;
          },
        }
      : undefined;
    const built = buildGroundExtras(input.extras, onStreet, touch ? 1 : lod, drapeBound, barrierClip); // a touch cell draws the fills only, as its doc says
    addAll(built.layers, 'park');
    extras = built.stats;
  }
  // Roads closed to bikes (feedback 3364e549): the G1 / G3 sign where one begins and guardrails along it, near ring only.
  let motorSigns = 0, motorRailM = 0;
  if (input.motorSigns && lod === 0) {
    const local = ways.map(w => ({ id: w.id, tags: w.tags, points: w.points, half: w.section.halfWidth }));
    const onCarriage = roadIndex ? (x: number, y: number) => roadIndex.findAll(x, y).some(k => roadIndex.drawClass(k) === 'carriage') : undefined;
    const signs = motorEntrySigns(local, own), rails = motorRails(local, own, onCarriage);
    const m = emptyMesh(true);
    // Motorway signs and guardrails belong on the above-ground carriageway, never dropped onto a tunnel cut floor below (Overschiestraat w93467504, w224504154).
    const onMotor: HeightFn = !cuts.length ? onStreet : (x, y) => {
      const w = surface.deckWeight(x, y);
      if (w <= 0) return landZ(x, y);
      const h = surface.height(x, y);
      return overGrid(x, y, w >= 1 ? h : h * w + (landZ(x, y) + h - surface.ground(x, y)) * (1 - w));
    };
    for (const sign of signs) drawMotorSign(m, sign, onMotor);
    for (const rail of rails) motorRailM += drawMotorRail(m, rail, onMotor);
    add('furniture', m, 'park');
    motorSigns = signs.length;
  }

  // Streets: bridge ways sampled finer (decks hump over metres).
  const only = (bridge: boolean) => (w: LocalWay) => own.has(w.id) && isBridgeWay(w) === bridge;
  // Canal-side pavements (kerb within 3.8 m of water; the mask saturates at MASK_RANGE_M) get Amsterdammertjes, near ring only.
  // roads-v1: covered ways emit no bands; paint, rails and fills are clipped by the polygons (streets.ts RoadsOption).
  const yardAt = yardRings.length ? ringAtOf(yardRings) : null;
  const roadsOpt = roadIndex ? { index: roadIndex, covered: new Set(input.coverWays ?? []), ...(yardAt ? { yard: (x: number, y: number) => yardAt(x, y) >= 0 } : {}), ...(input.evidence ? { evidence: input.evidence } : {}) } : undefined;
  phase('parks');
  const railCentre = input.railCentre !== false, railM = trialOn(input.trials, 'railLight') ? RAIL_LIGHT_M : undefined, surveySurface = trialOn(input.trials, 'surveySurface');
  const streets = buildStreets(ways, onStreet, { step: fine ? 3 : 6, only: only(false), canalSide, markings: lod === 0, roads: roadsOpt, railCentre, ...(railM ? { railM } : {}), ...(surveySurface ? { surveySurface } : {}) });
  phase('streets');
  // Bridge ways follow the measured deck exactly (no land under a deck over water to poke through); 0.75 m at LOD 0:
  // on a hump a 1.5 m chord sags (~9 cm on a masonry arch, ~2 cm at 0.75 m), so the bands follow the profile closer.
  // Across, a vertex every 2 m (3 m far): a deck narrower than its mapped carriageway left the band's edges on the
  // relief beside it and the band sagged under the deck top (BRU0292 by 0.15 m; +1.8 % triangles per belt cell).
  const onBridges = buildStreets(ways, surface.height, { step: lod === 0 ? 0.75 : 3, only: only(true), acrossStep: lod === 0 ? 2 : 3, markings: lod === 0, roads: roadsOpt, railCentre, ...(railM ? { railM } : {}), ...(surveySurface ? { surveySurface } : {}) });
  for (const s of ['paving', 'klinker', 'asphalt', 'cycle', 'gravel', 'kerb', 'paint', 'tram', 'bollard'] as const) { add(s, streets[s], 'band'); add(s, onBridges[s], 'band'); }
  phase('bridgeStreets');
  // Railway tracks on their own corridor (rail-v1, railTracks.ts; issue #124): flat with a street they cross at grade.
  let railStats: RailBuildStats | undefined;
  if (input.rails?.length) {
    const atGrade: [Vec2, Vec2][] = [], strips: StreetStrip[] = [];
    for (const w of ways) if (AT_GRADE_HIGHWAYS.has(w.tags.highway) && !isBridgeWay(w) && !(w.tags.tunnel && w.tags.tunnel !== 'no')) { const half = streetHalfWidth(w.section.bands); for (let i = 0; i + 1 < w.points.length; i++) { atGrade.push([w.points[i], w.points[i + 1]]); strips.push([w.points[i], w.points[i + 1], half]); } }
    // Lane R2-A: a street far under the bed's level passes under it (railTracks.ts UNDER_STREET_M), on its own relief.
    // The street's own surface: the relief, or its tunnel cut's floor (never a deck over it: bridge ways are not streets here).
    const streetZ = input.railUnderStreets === false ? undefined : (x: number, y: number) => { if (cuts.length) { const f = surface.cutFloor(x, y); if (f === f) return f; } return landZ(x, y); };
    const crossing = crossingTest(atGrade, 32, streetZ), onStreet = input.railOnStreet === false ? null : onStreetTest(strips, undefined, 32, streetZ);
    // Levels (railProfile.ts): the relief's envelope at the track's grade, bridge decks between their approaches.
    // A tunnel cut's strip keeps its measured floor (tunnels.ts): no envelope lift, no floor raise from the trench's sides.
    // The strip, not its box: a track crossing over a slot's box (the Oostertoegang busway underpass, 80a6d45966) was held
    // on the embankment's relief 2.3 m under the viaduct deck it joins at Centraal.
    const allCuts = input.cuts ?? [], measured = allCuts.length ? (x: number, y: number) => allCuts.some(c => { if (x < c.bbox[0] || x > c.bbox[2] || y < c.bbox[1] || y > c.bbox[3]) return false; const h = locateCut(c, x, y); return !!h && openInCut(c, h); }) : undefined;
    // A track off the bridges runs on the ground beneath a road deck over land, not on it (lane rails-uncover): under a
    // dry way deck (wayDecks.ts: the Radarweg over the Sloterdijk rail trench), and under any deck standing more than
    // RAIL_UNDER_DECK_M over the ground off the water (the A10 Ringweg-Zuid over the Piet Kranenbergpad track: the profile
    // climbed onto the motorway deck at +5.5 and sloped back down for 60 m, 1-2 m over the path beside it, and railSpans
    // then decked that false clearance over the path). Over water a deck carries the tram (the canal bridges).
    const railLand = (x: number, y: number) => {
      const w = surface.deckWeight(x, y);
      if (!(w > 0)) return onLand(x, y);
      if (!(surface.deckWeight(x, y, DRY_WAY_DECK) > 0) && (overWater(x, y) || !(surface.height(x, y) - surface.ground(x, y) > RAIL_UNDER_DECK_M))) return onLand(x, y);
      if (cuts.length) { const f = surface.cutFloor(x, y); if (f === f) return f; }
      return landZ(x, y);
    };
    // A street's floor under a rail bridge lowers the land beside it, never the track (the metro by Amstel station stepped 0.5 m).
    // Read off the drawn land's own grid, as the track read it before the floors.
    const drop = surface.floorDrop, levelLand = drop ? (() => {
      const whole = (x: number, y: number) => landGround(x, y) + drop(x, y), bed = bound ? floatBoundGrid(whole, step, FLOAT_BOUND_TOL_M).height : gridHeight(whole, step);
      return (x: number, y: number) => {
        const z = railLand(x, y);
        if (cuts.length) { const f = surface.cutFloor(x, y); if (f === f) return z; }
        const b = bed(x, y);
        return b - landZ(x, y) > 1e-3 ? Math.max(z, b) : z;
      };
    })() : railLand;
    const profile = input.railLevels === false || input.railLegacy ? null : railLevels(input.rails, input.railsAround ?? [], levelLand, [x0 - PROFILE_PAD_M, y0 - PROFILE_PAD_M, x1 + PROFILE_PAD_M, y1 + PROFILE_PAD_M], measured, (x, y) => surface.deckWeight(x, y) > 0.5 && railLand(x, y) === onLand(x, y), input.railPlatforms, { ...(input.railIslands === false ? { islands: false } : {}), ...(input.railAbutments === false ? { abutments: false } : {}), ...(input.railGrades?.length ? { grades: input.railGrades } : {}) });
    // A tunnel's bore (tunnels.ts slots) is a street under the tracks too, over its whole width. Its ways carry tunnel=yes,
    // which the lists below leave out: twenty side walls of raised tracks stood across the Cuyperspassage (2026-12-22).
    const bores = cuts.filter(c => c.kind === 'slot').map(c => { const n = c.x.length - 1; return { points: c.x.map((x, i): Vec2 => { const a = Math.max(0, i - 1), b = Math.min(n, i + 1), dx = c.x[b] - c.x[a], dy = c.y[b] - c.y[a], l = Math.hypot(dx, dy) || 1, off = (c.left[i] - c.right[i]) / 2; return [x - dy / l * off, c.y[i] + dx / l * off]; }), half: Math.max(...c.left.map((v, i) => (v + c.right[i]) / 2)) }; });
    const inBore = (x: number, y: number): boolean => bores.some(b => b.points.some((p, i) => {
      const q = b.points[i + 1];
      if (!q) return false;
      const dx = q[0] - p[0], dy = q[1] - p[1], l2 = dx * dx + dy * dy || 1, t = ((x - p[0]) * dx + (y - p[1]) * dy) / l2;
      return t >= 0 && t <= 1 && Math.abs((x - p[0]) * dy - (y - p[1]) * dx) <= (b.half + 0.3) * Math.sqrt(l2);
    }));
    // Under the bridge decks (railBridge.ts): water, the streets and the tracks at grade, where no pier may stand.
    // Union of PR 474 (at-grade streets and building passages) and PR 479 (low road/footway bridges, layer <= 1).
    const streetsUnder = ways.filter(w => (w.tags.highway && !isBridgeWay(w) && passesAtGrade(w.tags)) || isStreetUnderRail(w.tags as Record<string, string>)).map(w => ({ points: w.points, half: streetHalfWidth(w.section.bands) }));
    // A path mapped a layer down (layer=-1, not a tunnel) is not drawn as a street band, but no pier may stand in it either
    // (the cycle path at 4.8093,52.3880 ran into four columns, 2026-12-19).
    const sunk = new Set<number>();
    for (const e of [input.osm, ...input.osmAround]) if (e) {
      const low = e.ways.filter(w => Number(w.tags.layer) < 0 && !w.tags.bridge && !(w.tags.tunnel && w.tags.tunnel !== 'no') && !sunk.has(w.id)).map(w => (sunk.add(w.id), { ...w, tags: { ...w.tags, layer: '0' } }));
      for (const w of prepareWays(low, input.project)) streetsUnder.push({ points: w.points, half: streetHalfWidth(w.section.bands) });
    }
    streetsUnder.push(...bores);
    const under = input.railBridges === false ? undefined : underTest(overWater, streetsUnder, (input.railsAround ?? input.rails).filter(w => !w.bridge).map(w => w.points));
    // The surveyed roadway and cycle paths, which the drawn street follows: at Ganzenhoef the red path runs 3 m beside its
    // mapped line and a column stood in it. Only where this cell's rail runs reach.
    const surveyed = under ? surveyedStreets([input.roads, ...(input.roadsAround ?? [])], input.rails.map(w => w.points)) : undefined;
    // Untagged viaducts (railSpans.ts): a track off the bridges is a deck where a street or station building passage passes under its bed.
    const spans = new Map<RailWay, RailSpan[]>();
    const spanStreets = profile && input.railSpans !== false ? [...ways.filter(w => w.tags.highway && !isBridgeWay(w) && (!w.tags.tunnel || w.tags.tunnel === 'no' || w.tags.tunnel === 'building_passage')).map(w => ({ points: w.points, half: streetHalfWidth(w.section.bands), ...(w.tags.embedded_rails ? { embedded: true } : {}) })), ...bores] : [];
    // The crossing register (crossings.ts): a record's zone takes its spans from the record, not the inference.
    const register = input.crossings ? crossingIndex(CROSSINGS, input.project) : null;
    if (profile && input.railSpans !== false) for (const w of input.rails) {
      const level = profile.levels.get(w);
      if (w.bridge || !level) continue;
      const inferred = underpassSpans(w, s => railLevelAt(level, s), spanStreets, onLand, measured, input.railSpanHeadroom);
      const found = register ? register.spans(w.points, inferred, w.bridge, s => railLevelAt(level, s)) : inferred;
      if (found.length) spans.set(w, found);
    }
    const promoted = new Set([...spans.keys()].map(railWayKey));
    const spanUnder = spans.size && under ? underTest(overWater, streetsUnder, (input.railsAround ?? input.rails).filter(w => !w.bridge && !promoted.has(railWayKey(w))).map(w => w.points)) : undefined;
    const deckEnds = input.railUnderStreets === false ? null : new Set((input.railsAround ?? input.rails).filter(w => w.bridge).flatMap(w => [w.points[0], w.points[w.points.length - 1]]).map(p => `${Math.round(p[0] * 10)},${Math.round(p[1] * 10)}`));
    const meets = onStreet ? (a: Vec2, b: Vec2, za?: number, zb?: number) => { const c = crossing(a, b, za, zb), o = onStreet(a, b, za, zb); return c === false ? o : o === false ? c : typeof c === 'number' && typeof o === 'number' ? Math.max(c, o) : true; } : crossing;
    // Include pedestrian/footway building passages (e.g. Amstel Julianapassage w422954807) in openUnder so station
    // decks and platforms never drop curtain walls across them, while keeping passesAtGrade unchanged for masonry viaduct piers.
    const passageWalkways = [...ways.filter(w => w.tags.highway && !isBridgeWay(w) && w.tags.tunnel === 'building_passage' && !passesAtGrade(w.tags)).map(w => ({ points: w.points, half: streetHalfWidth(w.section.bands) })), ...bores];
    const passageUnder = passageWalkways.length ? underTest(() => false, passageWalkways, []) : undefined;
    const openUnder = under ? (x: number, y: number) => { const u = under(x, y); return u === 'road' || u === 'water' || !!surveyed?.(x, y) || passageUnder?.(x, y) === 'road'; } : undefined;
    const r = railMeshes({ ways: input.rails, /* nothing inside a plaza over the railway */ inCell: (x, y) => inCell(x, y) && !underRailLid(x, y), height: railLand, ...(drop ? { bedLand: levelLand } : {}), beforeWall: beforeWalls(input.underRail), ...(bores.length ? { inBore } : {}), ...(deckEnds?.size ? { bridgeEnd: (p: Vec2) => deckEnds.has(`${Math.round(p[0] * 10)},${Math.round(p[1] * 10)}`) } : {}), ...(spans.size ? { spans, ...(spanUnder ? { spanUnder } : {}) } : {}), atGrade: meets, ...(roadIndex && input.railPaved !== false ? { paved: (x: number, y: number) => pavedStreet(roadIndex, x, y), pavedDeck: (x: number, y: number) => (surface.deckWeight(x, y) > 0.5 && pavedStreet(roadIndex, x, y, true) ? surface.height(x, y) : pavedStreet(roadIndex, x, y) ? streetTop(x, y) : null) } : {}), far: lod === 1, ...(under && profile ? { under, ...(surveyed ? { surveyed } : {}), ...(openUnder ? { openUnder } : {}) } : {}), ...(profile ? { levels: profile.levels, ...(measured ? { measured } : {}), ...(input.railPlatforms?.length ? { onPlatform: platformTest(input.railPlatforms, PLATFORM_EDGE_M) } : {}) } : { floor: false }), ...(input.railLegacy ? { legacy: true } : {}), ...(input.railRamps === false ? { ramps: false } : {}) });
    add('ballast', r.ballast); add('track', r.track); add('deckBody', r.slab); add('deckBody', r.structure);
    // Platforms beside heavy-rail track, at the rails' level (railTracks.ts platformMeshes).
    if (profile && input.railPlatforms?.length) {
      const pm = platformMeshes(input.railPlatforms, input.rails, profile.levels, railLand, inCell, (w, s) => !!w.bridge || !!spans.get(w)?.some(sp => s >= sp.s0 && s <= sp.s1), { skip: underRailLid, ...(openUnder ? { openUnder } : {}) });
      add('deckBody', pm.mesh); r.stats.platforms = pm.stats;
    }
    railStats = profile ? { ...r.stats, profile: profile.stats } : r.stats;
    // The deck spans' triggers, the cell's own (diagnostics: probe-rails-class.ts, check-rail-street.ts).
    const spanList = [...spans.values()].flat().filter(sp => inCell(sp.at[0], sp.at[1])).map(sp => ({ at: sp.at, clear: sp.clear, length: +(sp.s1 - sp.s0).toFixed(1) }));
    if (spanList.length) railStats.spanList = spanList;
  }
  phase('rails');
  // roads-v1: markings placed from the mapped crossings and the junction graph, measured on and clipped to the
  // surveyed carriageway polygons (surveyMarkings.ts; the old band paint stays off there, streets.ts PAINT_ON_SURVEY).
  let surveyMarks: SurveyMarkingStats | null = null;
  let surveyRed: MeshArrays | null = null;
  // Markings follow the polygon they lie on: a deck-level one keeps the deck's lift, a ground one under a hole the relief.
  const onMark = !holeStreets || !roadIndex ? onLand : (x: number, y: number) => (roadIndex.onDeck(x, y) ? onLand(x, y) : onStreet(x, y));
  // Crossings, their red and the bays are placed for ground ways alone: with a street below the deck they lie on that, not on the motorway over it (52.39214, 4.8357).
  const onBelow = !holeStreets || !roadIndex ? onMark : (x: number, y: number) => (streetBelow(roadIndex, x, y) && onLand(x, y) - onStreet(x, y) > MARK_BELOW_M ? onStreet(x, y) : onMark(x, y));
  if (roadIndex && lod === 0 && SURVEY_MARKINGS) {
    const inCell = (p: Vec2) => p[0] >= x0 && p[0] < x1 && p[1] >= y0 && p[1] < y1;
    const mk = buildSurveyMarkings({ ways, ownsWay: w => own.has(w.id), ownsPoint: inCell, marks: input.marks ?? [], box: [rb[0] - 30, rb[1] - 30, rb[2] + 30, rb[3] + 30], index: roadIndex, height: onBelow, lift: { paint: ROAD_MARK_LIFT.paint, red: ROAD_MARK_LIFT.lane }, ...(input.evidence ? { evidence: input.evidence } : {}) });
    add('paint', mk.paint, 'nodePaint'); add('cycle', mk.red, 'cycleCross');
    surveyRed = mk.red;
    surveyMarks = mk.stats;
  }
  if (roadIndex && lod === 0 && input.bayLines?.length) {
    const street = new Set<unknown>(['parking', 'carriage', 'cycle']);
    add('paint', bayLinePaint(input.bayLines, (x, y) => onBelow(x, y) + ROAD_MARK_LIFT.paint, (x, y) => street.has(roadIndex.classAt(x, y))), 'nodePaint');
  }
  // The fietspad's red across the junction mouths the survey calls rijbaan (cycleThrough.ts; look over accuracy).
  let through: ThroughStats | null = null, strips: StripStats | null = null;
  if (roadIndex && lod === 0) {
    const red = emptyMesh();
    // Lane R5-C1 (#262): the red runs on across bridges (bridgeCarry); one red owner per mouth, the fietspad's width (redDedupe).
    const carryRed = input.bridgeGaps !== false && input.bridgeCarry !== false, dedupe = input.redDedupe !== false;
    if (trialOn(input.trials, 'laneStrips')) {
      // laneStrips: one strip per cycleway chain across the mouths; the bridge ways keep cycleThrough's carried bands.
      // Covered passages: no strip over a roof (a mouth there is the street over the roof; the survey's own fietspad is drawn on the passage floor).
      // A bridge's ramp over the street before it is street: counted as blend, the red stopped at every crossing there (Hoofdweg 52.3753, 4.8477).
      const blendOff = holeStreets ? (x: number, y: number) => (surface.streetDeckWeight(x, y) > 0 && !roadIndex.onDeck(x, y) && !surface.onRampRoad(x, y)) || (surface.deckWeight(x, y) > 0 && surface.streetDeckWeight(x, y) === 0) : null;
      const roofOff = coverRings.length ? (x: number, y: number) => { const z = surface.coverFloor(x, y, 1); return z === z; } : null;
      const offLimits = blendOff && roofOff ? (x: number, y: number) => blendOff(x, y) || roofOff(x, y) : blendOff ?? roofOff;
      strips = laneStrips(red, ways, roadIndex, onMark, { emits: p => p[0] >= x0 && p[0] < x1 && p[1] >= y0 && p[1] < y1, window: [x0, y0, x1, y1], ...(offLimits ? { offLimits } : {}), ...(surveyRed ? { owned: meshCover(surveyRed) } : {}) });
      if (carryRed) through = cycleThrough(red, ways, w => own.has(w.id) && isBridgeWay(w), roadIndex, onMark, { bridges: true, deckHeight: surface.height, ...(dedupe ? { bgtWidth: true, ...(surveyRed ? { owned: meshCover(surveyRed) } : {}) } : {}), ...(input.laneAlign !== false ? { align: true } : {}) });
    } else through = cycleThrough(red, ways, w => own.has(w.id), roadIndex, onFloor ? onFloor(onMark) : onMark, { ...(carryRed ? { bridges: true, deckHeight: surface.height } : {}), ...(dedupe ? { bgtWidth: true, ...(surveyRed ? { owned: meshCover(surveyRed) } : {}) } : {}), ...(input.laneAlign !== false ? { align: true } : {}) });
    add('cycle', red, 'cycleThrough');
  }
  phase('surveyMarkings');
  if (roads) {
    roads.landCulled = roadLandCulled;
    roads.markings = surveyMarks;
    roads.through = through;
    if (strips) roads.strips = strips;
    if (stopIslandStats) roads.stopIslands = stopIslandStats;
    const a = streets.stats.markings.clipped, b = onBridges.stats.markings.clipped;
    if (a && b) roads.clipped = Object.fromEntries(Object.keys(a).map(k => [k, a[k as keyof typeof a] + b[k as keyof typeof b]]));
  }

  // Water, quays, decks.
  let carried: UnderBridge | null = null;
  /** The quays wait for the bridges: they run on to the bridges' faces (bridgeFeet.ts). */
  let drawQuays: (() => void) | null = null, cutBanks: Vec2[][] | null = null;
  /** What lies under a deck as drawn: no paving over the water there, whatever the survey says beside it. */
  let deckOver: ((x: number, y: number) => boolean) | undefined;
  // wetHoles (wetGroundEdges.ts, lane fb-ground2-20261120): the land is not cut inside a wet-ground ring (a hole in a plein
  // over the water, the slivers between its polygons), only the water test (overWater) keeps the mapped water.
  const cutLand = (toWalls = input.shoreCut !== false) => {
    const atShore = mask && fine && toWalls ? { ...mask, sdf: trueToShores(mask, geoAround.shores, [x0 - 2, y0 - 2, x1 + 2, y1 + 2]) } : mask;
    const wetLand = atShore && input.wetHoles !== false && input.wetGround?.length ? { ...atShore, sdf: liftLandInRings(atShore, input.wetGround, roadIndex ? { covered: (x, y) => roadIndex.findAll(x, y).length > 0, clear: (x, y) => !(input.closeLandEdge !== false && (deckOver?.(x, y) || (input.bridgeWings !== false && roadIndex.findAll(x, y).some(k => roadIndex.records[k].h > 0)))) && surface.ground(x, y) - waterZAt(input.waterAround, x, y, CANAL_WATER_Z) >= WET_CLEAR_M } : undefined) } : atShore;
    // The quay heads just put back spill half a metre past the walls beside them on the one metre raster: cut to the shore again, but for the heads.
    if (wetLand && wetLand !== atShore && fine && toWalls) wetLand.sdf = trueToShores(wetLand, geoAround.shores, [x0 - 2, y0 - 2, x1 + 2, y1 + 2], insideRings(input.wetGround!));
    return wetLand && carried && input.cutUnderBridges !== false ? { ...wetLand, sdf: cutLandUnderBridges(wetLand, carried.rings, cutBanks ?? carried.shores) } : wetLand;
  };
  const feetAround: DeckBuildInfo[] = [];
  if (input.water) {
    add('water', waterSurfaceMesh(input.water, CANAL_WATER_Z), 'water');
    // No municipal quay wall under a bridge deck (its arches) or across a landed platform (the Homomonument's steps bring their own walls).
    const decksHere = [...input.decks, ...(input.bridgeFeet !== false ? input.decksAround ?? [] : [])];
    const underDecks = decksHere.length ? underDrawnDeck(underDeck(decksHere), input.deckRingsAround) : undefined, onPlatform = inLandedPlatform(input.landedPlatforms ?? []);
    deckOver = underDecks;
    // wetFaces (wetGroundEdges.ts, lane fb-ground2-20261120): the OSM shore under a wet-ground ring is buried, and the
    // ring's own edges over open water get the quay face (the Doelensluis terrace, 4c1344ce).
    const wetFaces = input.wetFaces !== false && !!input.wetGround?.length, inWet = wetFaces ? insideRings(input.wetGround!) : null;
    const banks = decksHere.length ? bankUnderDeck(decksHere) : null;
    const quayStep = fine ? 4 : touch ? TOUCH_QUAY_STEP_M : 8;
    // The coping lies on the pavement and the land as drawn: at the relief's height it was buried along half of the quays (quayCap.ts).
    const drawnAs = (ls: readonly GroundLayer[]) => ls.flatMap(l => parts[l] ?? []);
    // A baked surface has no pavement here to lie on: at the relief's height there, as before.
    const coping = (shores: readonly Vec2[][]) => (input.copingOnPaving === false || input.bakedSurface ? undefined : copingBase(drawnAs(COPING_ON), drawnAs(COPING_UNDER), shores, surface.height));
    const mapShores = input.bridgeFeet === false ? input.water.shores : input.water.shores.map((l, k) => withoutSpikes(l, (a, b, c) => { const z = input.water!.shoreLevels?.[k] ?? CANAL_WATER_Z; for (const t of [[a, b, c], [a, c, b]]) add('water', { positions: t.flatMap(q => [q[0], q[1], z]), uvs: t.flatMap(q => [q[0], q[1]]), indices: [0, 1, 2] }, 'water'); }));
    const wholeShores = wetFaces ? splitShoresAtRings(mapShores, input.wetGround!) : mapShores, carry = !!underDecks && input.quayUnderDeck !== false;
    const quayShores = carry ? finerUnderDecks(wholeShores, underDecks!) : wholeShores;
    // Under a deck: a shore the canal goes on behind is left out, a bank gets its wall up into the deck (decks.ts quayUnderDeck).
    const quayUnder: ReturnType<typeof quayUnderDeck> | undefined = carry ? quayUnderDeck(underDecks!, overWater) : underDecks, underTop = underDeckTop(surface.height, surface.ground);
    drawQuays = () => {
      const levelAt = input.bridgeWings === false ? (x: number, y: number) => waterZAt(input.waterAround, x, y, CANAL_WATER_Z) : waterBesideZ(input.waterAround, CANAL_WATER_Z);
      const feet = carry && input.bridgeFeet !== false ? [...bridges.decks, ...feetAround].flatMap(d => (d.feet ? [d.feet] : [])) : [], streetAt = roadIndex ? (x: number, y: number) => roadIndex.findAll(x, y).some(k => roadIndex.records[k].h === 0) : undefined, opened = openingRings(feet, streetAt), atFoot = nearFeet(feet);
      // The quay runs straight on to the bridge's face; the map's own way in to the bridge, before its opening, is water.
      const mouths = input.bridgeMouths === false ? [] : bridgeMouths(feet, mapShores, streetAt, input.piers?.length ? insideRings(input.piers.map(p => p.ring)) : undefined);
      for (const { ring, bank } of mouths) { opened.rings.push(ring); opened.banks.push(bank); }
      const inOpening = inOpenings(opened.rings), besideBank = besideBanks(mouths.map(q => q.bank));
      if (mouths.length && parts.deckTop) parts.deckTop = parts.deckTop.map(m => offHeap(withoutInside(m, mouths.map(q => q.ring))));
      bridges.mouths = mouths.filter(({ ring: [q] }) => inCell(q[0], q[1])).length;
      // What a rider may ride along where a railing or a raised stone edge would stand beside a bridge.
      const wingWays = ways.filter(w => !w.tags.tunnel || w.tags.tunnel === 'no').map(w => ({ points: w.points, half: w.section.halfWidth }));
      const wingEnds = input.bridgeWings === false ? [] : feet.flatMap(f => f.wings ?? []), copingLaid: CopingPiece[] = [], wing = wingEnds.length || (feet.length && input.cornerPaving !== false) ? { lift: wingLift(wingEnds, wingWays), drawn: (c: CopingPiece) => { copingLaid.push(c); } } : undefined;
      // Cut alike for the walls and for the joins: whether a piece is drawn is asked at its middle.
      const banksOf = feet.length ? finerUnderDecks(quayShores, atFoot) : quayShores;
      const leftOut = (x: number, y: number, nx: number, ny: number) => onPlatform(x, y) || inOpening(x, y) || (!!inWet?.(x, y) && (atFoot(x, y) ? 'under' : true)) || (quayUnder?.(x, y, nx, ny) ?? false);
      const underStreet = (x: number, y: number, nx: number, ny: number) => !!banks?.(x, y, nx, ny) || (!!roadIndex && streetOver(roadIndex, x, y, nx, ny));
      const kept = banks ? (x: number, y: number, nx: number, ny: number) => !onPlatform(x, y) && !inWet?.(x, y) && !inOpening(x, y) && banks(x, y, nx, ny) : undefined;
      add('quay', quayWallMesh({ polygons: [], shores: banksOf, shoreLevels: input.water!.shoreLevels }, surface.height, CANAL_WATER_Z, quayStep, QUAY_CAP_M, leftOut, underStreet, kept, coping(banksOf), underTop, wing), 'quay');
      if (carry) {
        carried = carryUnderBridges({ shores: banksOf, shoreLevels: input.water!.shoreLevels }, (x, y, nx, ny) => quayUnder!(x, y, nx, ny) === true && !banks?.(x, y, nx, ny), overWater, CANAL_WATER_Z, DECK_ACROSS_MAX_M);
        if (opened.rings.length) carried.shores = finerUnderDecks(carried.shores, () => true);
        add('water', carried.water, 'water');
        if (opened.rings.length) {
          for (const r of opened.rings) {
            const x = (r[0][0] + r[2][0]) / 2, y = (r[0][1] + r[2][1]) / 2;
            if (inCell(x, y)) add('water', waterSurfaceMesh({ polygons: [[r]], shores: [] }, levelAt(r[0][0], r[0][1])), 'water');
          }
          carried.rings.push(...opened.rings);
          cutBanks = [...carried.shores, ...opened.banks];
        }
        if (carried.shores.length) add('quay', quayWallMesh({ polygons: [], shores: carried.shores, shoreLevels: carried.shoreLevels }, surface.height, CANAL_WATER_Z, quayStep, 0, (x, y) => (inOpening(x, y) ? true : 'under'), undefined, undefined, undefined, underTop), 'quay');
      }
      let wetEdges: Vec2[][] = [];
      if (wetFaces) {
        // Tiny h ≥ 1 BGT quay overhangs/landings (< 12 m², e.g. the 3.5 m² pad beside Torensluis) carry no bridge kit
        // body underneath; letting them suppress wetGroundShores punches a vertical sky gap into the quay wall behind them.
        const ringArea = (r: readonly Vec2[]) => {
          let a = 0;
          for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * r[i][1] - r[i][0] * r[j][1];
          return Math.abs(a) * 0.5;
        };
        const onDeckRing = insideRings(input.deckRingsAround.filter(r => ringArea(r) >= 12));
        const open = (x: number, y: number) => overWater(x, y) && !onDeckRing(x, y) && !(roadIndex && roadIndex.findAll(x, y).some(k => roadIndex.records[k].h === 0 || ringArea(roadIndex.ringsOf(k)[0]) >= 12)) && !onPlatform(x, y);
        const shores = wetGroundShores(input.wetGround!, open);
        wetEdges = shores;
        if (shores.length) add('quay', quayWallMesh({ polygons: [], shores, shoreLevels: shores.map(l => levelAt(l[0][0], l[0][1])) }, surface.height, CANAL_WATER_Z, Math.min(quayStep, 2), QUAY_CAP_M, (x, y) => !!underDecks?.(x, y) || (mouths.length > 0 && (inOpening(x, y) || besideBank(x, y))), undefined, undefined, coping(shores), undefined, wing), 'quay');
      }
      if (carry && input.bridgeFeet !== false) {
        const walls = [...drawnPieces(banksOf, (x, y, nx, ny) => leftOut(x, y, nx, ny) !== true || !!kept?.(x, y, nx, ny)), ...drawnPieces(carried?.shores ?? [], (x, y) => !inOpening(x, y))];
        const joins = [
          ...mouths.map(({ bank }): Vec2[] => bank), ...quayJoins(feet, [...walls, ...mouths.map(({ bank }) => bank)], (x, y) => !!mask && maskDistance(mask, x, y) > 1.5),
          ...shoreBreaks(banksOf, atFoot, (x, y) => overWater(x, y) && !inWet?.(x, y)), ...sidesteps(wetEdges, walls),
        ].filter(([a, b]) => { const x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2; return inCell(x, y) && !inOpening(x, y); });
        if (joins.length) add('quay', quayWallMesh({ polygons: [], shores: joins, shoreLevels: joins.map(l => levelAt(l[0][0], l[0][1])) }, surface.height, CANAL_WATER_Z, quayStep, QUAY_CAP_M, undefined, underStreet, undefined, coping(joins), undefined, wing), 'quay');
        bridges.quayJoins = joins.length;
        // And wherever the land's edge still has no wall, whatever the reason (landEdge.ts).
        if (feet.length && input.closeLandEdge !== false) {
          const near = besideFaces(feet.flatMap(f => [[f.face[0][0], f.face[0][1]], [f.face[1][0], f.face[1][1]], [f.face[0][0], f.face[1][0]], [f.face[0][1], f.face[1][1]]] as [Vec2, Vec2][]), LAND_EDGE_M);
          // On the raster's own edge: a wall that follows the corrected one doubles the quay's own beside a bridge.
          const rawCut = cutLand(false);
          const seen = (x: number, y: number) => near(x, y) || !!underDecks?.(x, y), edges = rawCut ? landEdge(rawCut, seen) : [];
          const drawn = (['quay', 'deckBody'] as const).flatMap(l => (parts[l] ?? []).flatMap(m => wallsAt(m, (x, y) => levelAt(x, y) + LOOK_IN_M, seen)));
          const open = openEdges(edges, drawn).filter(l => { const m = l[l.length >> 1]; return inCell(m[0], m[1]) && !onPlatform(m[0], m[1]); });
          if (open.length) add('quay', quayWallMesh({ polygons: [], shores: open, shoreLevels: open.map(l => levelAt(l[0][0], l[0][1])) }, surface.height, CANAL_WATER_Z, quayStep, QUAY_CAP_M, (x, y) => (underDecks?.(x, y) ? 'under' : mouths.length > 0 && besideBank(x, y)), underStreet, undefined, coping(open), underTop, wing), 'quay');
          bridges.landEdges = open.length;
        }
        const rails = wingRails(wingEnds, copingLaid, inCell, wingWays);
        if (rails.posts) { add('deckBody', rails.mesh, 'deck'); bridges.wingRailM = rails.metres; }
        if (roadIndex && copingLaid.length && input.cornerPaving !== false) {
          // Against the pavement as it is drawn, edge and height: its edge can lie a hand off the survey's and up to 25 cm over the ridden height, and its side showed as a dark tear.
          const laid = copingLaid.filter(c => inCell((c.a[0] + c.b[0]) / 2, (c.a[1] + c.b[1]) / 2)), along = laid.map((c): Vec2[] => [[c.a[0], c.a[1]], [c.b[0], c.b[1]]]), top = pavedTop(drawnAs(PAVED), along), green = pavedTop(drawnAs(GREEN), along), pave = pavedTop(drawnAs(['paving']), along);
          const corners = feet.flatMap(f => f.face.flat()), paved = cornerPaving(laid, corners, QUAY_CAP_M, (x, y) => (Math.abs(top(x, y) - surface.height(x, y)) < 0.5 ? roadIndex.meshAt(x, y) : null), top, (x, y) => green(x, y) > -Infinity, (x, y) => { const z = pave(x, y); return z > -Infinity && z >= top(x, y) - 1e-3; });
          bridges.cornersPaved = corners.filter(c => inCell(c[0], c[1]) && Object.values(paved).some(m => m.positions.some((v, i, P) => i % 3 === 0 && Math.hypot(v - c[0], P[i + 1] - c[1]) < 4))).length;
          addAll(paved, 'deck');
        }
      }
    };
  }
  // Piers and pontoons over the water (piers.ts, feedback ee2b30): only their parts over the cell's own water.
  if (input.water && input.piers?.length) {
    const parts = input.piers.flatMap(p => {
      const bankZ = pierBankZ(p.ring, surface.height, overWater);
      return pierOverWater(p, [input.water!], CANAL_WATER_Z, input.rect).map(q => ({ ...q, floating: p.floating, jetty: p.jetty, bankZ }));
    });
    if (parts.length) {
      const m = pierMesh(parts, !fine);
      for (const g of pierGangways(input.piers, input.water.shores, overWater)) {
        // The cell its shore end lies in draws it.
        if (input.rect && (g.to[0] < input.rect[0] || g.to[0] >= input.rect[2] || g.to[1] < input.rect[1] || g.to[1] >= input.rect[3])) continue;
        const l = Math.hypot(g.to[0] - g.from[0], g.to[1] - g.from[1]), z1 = surface.height(g.to[0] + (g.to[0] - g.from[0]) / l * 0.5, g.to[1] + (g.to[1] - g.from[1]) / l * 0.5);
        const z0 = pierDeckZ(g.pier.floating, waterZAt(input.waterAround, g.from[0], g.from[1], CANAL_WATER_Z), pierBankZ(g.pier.ring, surface.height, overWater), g.pier.jetty);
        if (Number.isFinite(z1)) gangwayMesh(g, z0, z1, m);
      }
      add('deckTop', m.top, 'deck'); add('deckBody', m.body, 'deck');
    }
  }
  const bridges: BridgeStats = { tops: 0, railed: 0, railingPosts: 0, piers: 0, arches: 0, abutments: 0, frames: 0, decks: [], flat: [], floating: [] };
  // The street bands of the bridge ways: on land the deck top stays under them (decks.ts deckWidths, ride review J6).
  const clip = input.clipDecks !== false, onBridgeBand = bandCorridor(ways.filter(isBridgeWay).map(w => ({ points: w.points, half: w.section.halfWidth })));
  // No parapet on a street or path crossing its line (railingRuns.ts crossingWays; a deck measured along the canal).
  const crossing = crossingWays(ways.filter(isBridgeWay).map(w => ({ points: w.points, half: w.section.halfWidth })));
  // roads-v1: where the survey's deck polygons (h ≥ 1) cover a measured deck, they are the visible deck out to the
  // parapet; the deck top keeps to the road's half-width under them (no sides), so no grey slab shows beside the road.
  const roadsOnDeck = (deck: DeckSurface): boolean => {
    if (!roadIndex?.hasDecks) return false;
    const p = deck.profile;
    let hit = 0;
    for (const f of [0.3, 0.5, 0.7]) { const i = p.s.findIndex(s => s >= p.deck[0] + (p.deck[1] - p.deck[0]) * f); if (i >= 0 && roadIndex.onDeck(p.x[i], p.y[i])) hit++; }
    return hit >= 2;
  };
  // Water under a surveyed plein is not open water beside a deck (wetGround.ts): the Muntsluis (BRU0001), a 7 m strip
  // inside the 60 m Muntplein, drew its parapets as a green wireframe triangle on the plein (user 2026-10-30).
  const wetRings = (input.wetGround ?? []).map(r => ({ r, box: r.reduce((b, [x, y]) => [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)], [Infinity, Infinity, -Infinity, -Infinity]) }));
  const openWater = wetRings.length ? (x: number, y: number) => overWater(x, y) && !wetRings.some(({ r, box }) => x >= box[0] && x <= box[2] && y >= box[1] && y <= box[3] && pointInRing(r, x, y)) : overWater;
  // No railing where the edge reads as water-side but the survey draws a surface just outside it (user 2026-11-10 at the Muntplein, "what are these gates
  // about?": the Muntsluis and the way decks inside the 60 m plein over the Singel drew railing stubs across the tram
  // tracks and the cycle path; the water mask runs on under the plein, and the BGT polygons there stand at ground or deck
  // level beside them). railingRuns.ts waterOutside `plein`, railRuns breaks the run there.
  const plein: WaterTest | undefined = roadIndex && input.pleinRails !== false ? (x, y) => roadIndex.findAll(x, y).length > 0 : undefined;
  // Where the survey draws a street, path or pavement: a bridge's plain top goes under it (decks.ts sinkCoveredTop).
  const streetOn = roadIndex && input.coveredTops !== false ? (x: number, y: number) => roadIndex.findAll(x, y).length > 0 : undefined;
  // Drawn street surfaces (including OSM bands and park paths not in the survey) over the cell's decks, so deckTop
  // sinks under them and below roads drawn slightly under the riding surface.
  let drawnStreet: ((x: number, y: number) => number) | undefined;
  if (input.coveredTops !== false && (input.decks.length || input.flatDecks.length)) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const d of input.decks) { const b = d.profile.bbox; x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[2]); y1 = Math.max(y1, b[3]); }
    for (const ring of input.flatDecks) for (const [px, py] of ring) { x0 = Math.min(x0, px); y0 = Math.min(y0, py); x1 = Math.max(x1, px); y1 = Math.max(y1, py); }
    if (x0 <= x1) {
      const box = [x0 - 15, y0 - 15, x1 + 15, y1 + 15] as const, tops: readonly GroundLayer[] = STREET_TOPS.filter(l => l !== 'kerb');
      const over = drawnOver(tops.flatMap(l => (parts[l] ?? []).filter(m => !fillMeshes.has(m))), box);
      // The OSM squares and parking by their outlines, not their meshes: a baked surface builds only the part of them past
      // the cell's edge, and the bridge tops stood otherwise there than in the full build (groundV2Runtime.test.ts G2b).
      const fills = areas.flatMap(a => {
        const layer = a.kind === 'paved' ? pavedAreaSurface(a) : areaLayer[a.kind];
        if (!layer || !tops.includes(layer)) return [];
        return a.rings.map(r => r.slice(0, -1).map(input.project)).filter(pts => pts.length >= 3).map(pts => ({
          pts, holes: holesIn(layer, pts), lift: LIFT.area + (layer === 'square' ? 0.004 : 0),
          bb: [Math.min(...pts.map(p => p[0])), Math.min(...pts.map(p => p[1])), Math.max(...pts.map(p => p[0])), Math.max(...pts.map(p => p[1]))],
        })).filter(({ bb }) => bb[0] <= box[2] && bb[2] >= box[0] && bb[1] <= box[3] && bb[3] >= box[1]);
      });
      drawnStreet = !fills.length ? over : (x, y) => {
        let z = over(x, y);
        for (const { pts, holes, lift, bb } of fills) if (x >= bb[0] && x <= bb[2] && y >= bb[1] && y <= bb[3] && pointInRing(pts, x, y) && !holes.some(h => pointInRing(h, x, y))) z = Math.max(z, onStreet(x, y) + lift);
        return z;
      };
    }
  }
  // Where no street is drawn beside the ones on the dry way decks (decks.ts sinkCoveredTop `bare`).
  const dryBoxes = streetOn ? input.decks.filter(d => d.profile.family === DRY_WAY_DECK).map(d => d.profile.bbox) : [];
  const bare = dryBoxes.length ? bareBeside(STREET_TOPS.flatMap(l => parts[l] ?? []), [0, 1, 2, 3].map(k => (k < 2 ? Math.min(...dryBoxes.map(b => b[k])) - 5 : Math.max(...dryBoxes.map(b => b[k])) + 5)), surface.height) : undefined;
  // A bridge's kit and its top end on the survey's own edge, in straight lines (deckLine.ts). Not a viaduct's over dry land: its streets
  // are fitted to the walk's width, and the paving beside them showed through the wider top (Hoogoorddreef, 3_-7).
  const onSurvey = (deck: DeckSurface, w: ReturnType<typeof deckWidths>) => (roadIndex?.hasDecks && input.deckLines !== false && deck.profile.family !== DRY_WAY_DECK ? onSurveyEdge(deck.profile, w, (x, y) => roadIndex.onDeck(x, y), input.deckLevel !== false) : w);
  // Over dry land only: beside a bridge over water the deck next to it is a bridge of its own, with its own railing (BRU2275).
  const dryDecks = [...input.decks, ...(input.decksAround ?? [])].filter(d => d.profile.family === DRY_WAY_DECK && !d.profile.overFlat);
  // Over dry land a deck is no wider than the survey's road where that lies on the ground beside it (decks.ts landedWidths).
  const trimmed = (deck: DeckSurface, w: ReturnType<typeof deckWidths>) => (roadIndex && deck.profile.family === DRY_WAY_DECK ? landedWidths(deck, w, (x, y) => roadIndex.findAll(x, y).length > 0, (x, y) => roadIndex.onDeck(x, y)) : w);
  const bodyOf = (deck: DeckSurface, reach: [number, number], info: DeckBuildInfo[]) => {
    const p = deck.profile, mid = p.x.length >> 1, beside = p.family === DRY_WAY_DECK ? besideDecks(deck, dryDecks) : null, inRoad = p.landing && roadIndex ? railInRoad(deck, (x, y) => roadIndex.findAll(x, y).some(k => { const c = roadIndex.drawClass(k); return c === 'carriage' || c === 'cycle' || c === 'parking'; })) : null, noRail: CrossingTest = beside || inRoad ? (x, y, d, dry) => !!beside?.(x, y) || !!inRoad?.(x, y) || crossing(x, y, d, dry) : crossing;
    const widths = clip ? onSurvey(deck, deckWidths(deck, overWater)) : undefined;
    return measuredDeckBody(deck, surface.ground, openWater, waterZAt(input.waterAround, p.x[mid], p.y[mid], CANAL_WATER_Z), surface.height, info, lod === 0, reach, widths && trimmed(deck, widths), noRail, plein, { ...(input.bridgeWings !== false && input.bridgeFeet !== false ? { wings: true } : {}), ...(input.pillars && input.surveyedPiers !== false ? { surveyedPiers: input.pillars.some(({ centre: [x, y] }) => overWater(x, y) && underDeck([deck], 0, 0)(x, y)) ? 'some' : 'none' } : {}), ...(trialOn(input.trials, 'beltArches') ? { beltArches: true } : {}), ...(trialOn(input.trials, 'classicSpan') ? { classicSpan: true } : {}) });
  };
  for (const placed of input.bridgeFeet !== false && lod === 0 ? input.decksAround ?? [] : []) {
    if (placed.profile.overFlat || placed.profile.family === DRY_WAY_DECK || bespokeBridge(placed.profile.id)) continue;
    const deck = kitDeck(placed);
    bodyOf(deck, deckReach(deck, overWater, input.reachDeckWidth !== false).reach, feetAround);
  }
  /** Ways on the ground: no pillar stands in one. */
  const waysBelow = input.pillars?.length ? all.filter(w => !isBridgeWay(w) && !w.tags.tunnel && !(Number(w.tags.layer) > 0)).map(w => w.points) : [];
  /** Pillars that carry a deck already. */
  const carrying = new Set<number>();
  for (const placed of input.decks) {
    // An overFlat way deck (wayDecks.ts WAY_END_DIP_M) only lifts the surface: its flat footprint draws the bridge on it.
    if (placed.profile.overFlat) continue;
    // A way deck's bank climb (DeckProfile.core, wayDecks.ts BANK_CLIMB_MAX_M) is road on an embankment, not bridge: the
    // kit (body, parapets, top) keeps to the bridge itself; the surface carries the road up the bank.
    const deck = kitDeck(placed);
    const xs = deck.profile.x, ys = deck.profile.y, mid = xs.length >> 1;
    const reachWidth = input.reachDeckWidth !== false;
    const { reach } = deckReach(deck, overWater, reachWidth);
    const onEdge = (w: ReturnType<typeof deckWidths>) => onSurvey(deck, w);
    for (const f of floatingEnds(deck, overWater, surface.height, surface.ground, reachWidth)) bridges.floating.push(`${deck.profile.id}:${f.end}:${f.reason}`);
    const bespoke = !!bespokeBridge(deck.profile.id);
    if (bespoke) (bridges.bespoke ??= []).push(deck.profile.id);
    // A dry way deck (bridgeGaps step 3) has no kit: the survey draws its surface, the structure under it is not modelled.
    // A registered one (registeredDecks.ts, `?dryWayDecks=registered`) has: its parapets stand over the streets under it.
    // So has one with streets passing under it (wayDecks.ts passesUnder): the rider below looks up at its underside.
    else if (deck.profile.family !== 'dry-way-deck' || deck.profile.registered || deck.profile.under) {
      const body = bodyOf(deck, reach, bridges.decks);
      add('deckBody', body, 'deck');
      const [bx0, by0, bx1, by1] = deck.profile.bbox, near = (input.pillars ?? []).filter(({ centre: [x, y] }) => x > bx0 - 5 && x < bx1 + 5 && y > by0 - 5 && y < by1 + 5 && !carrying.has(x * 1e5 + y));
      if (near.length) {
        // In the water a bridge has the piers of its kit; a viaduct's slab has none.
        const kit = bridges.decks[bridges.decks.length - 1], kitPiers = !!kit?.piers, { mesh, drawn } = pillarMesh(near, undersides(body), (x, y) => (overWater(x, y) ? Math.min(surface.ground(x, y), CANAL_WATER_Z) : surface.ground(x, y)), q => !(kitPiers && (kit.kind === 'arch' || overWater(q.centre[0], q.centre[1]))) && !inWay(waysBelow, q));
        for (const { centre: [x, y] } of drawn) carrying.add(x * 1e5 + y);
        if (drawn.length) { add('deckBody', mesh, 'deck'); (bridges.pillars ??= []).push(...drawn.map(p => p.centre)); }
      }
    }
    // A bespoke model (bespokeBridges.ts) carries its own deck slab to its parapets: the top keeps to the road's half-width,
    // so the register outline's sides (BRU0236: 4 m north of the OSM/BGT bridge) never overhang the model's face.
    const covered = roadsOnDeck(deck);
    if (covered && roads) roads.decksCovered++;
    const fullWidths = bespoke ? { left: deck.profile.halfWidth, right: deck.profile.halfWidth } : covered ? (deck.profile.edges ? onEdge(deckWidths(deck, overWater)) : capWidths(deck, { left: deck.profile.halfWidth, right: deck.profile.halfWidth })) : clip ? deckWidths(deck, overWater, onBridgeBand) : undefined;
    const topWidths = fullWidths && !bespoke ? topTrim(fullWidths, trimmed(deck, fullWidths)) : fullWidths;
    // Past the measured deck, on the way to a declared end (DeckProfile.landing), the street is the ground's own: only the body runs on
    // under it. A deck top there lay just under the grass and gardens beside the road.
    const land = deck.profile.landing, topReach: [number, number] = land ? [Math.max(reach[0], land[0]), Math.min(reach[1], deck.profile.s[deck.profile.s.length - 1] - land[1])] : reach;
    const top = measuredDeckTop(deck, surface.height, lod === 0 ? 4 : 2, lod === 0 ? 2 : 4, topReach, topWidths, covered && input.deckEnds !== false ? COVERED_TOP_SINK_M : 0);
    // coveredTopTone (coveredTop.ts, lane fb-bridges-20261119): a covered top in the material the survey draws at the deck's
    // edges. Not on a deck with streets under its hole ranges (a viaduct: its top in a road layer counts as a street over the relief).
    const topLayer = covered && !bespoke && !deck.profile.under && roadIndex && topWidths && input.coveredTopTone !== false ? (coveredTopLayer(deck.profile, topWidths, roadIndex, (c, m) => surfaceLayer(c as RoadClass, m as RoadMesh)) as GroundLayer | null) : null;
    if ((streetOn || drawnStreet) && !TOP_KEPT.has(deck.profile.id)) sinkCoveredTop(top, streetOn ?? (() => false), surface.height, deck.profile.family === DRY_WAY_DECK ? bare : undefined, drawnStreet, deck.profile.family !== DRY_WAY_DECK);
    if (top.indices.length) { add(topLayer ?? 'deckTop', topLayer ? { positions: top.positions, uvs: top.uvs, indices: top.indices } : top, 'deck'); bridges.tops++; if (topLayer) (bridges.toned ??= []).push(`${deck.profile.id}:${topLayer}`); }
  }
  (drawQuays as (() => void) | null)?.();
  for (const d of bridges.decks) { bridges.railingPosts += d.railingPosts; bridges.piers += d.piers; bridges.arches += d.arches; bridges.abutments += d.abutments; if (d.railingPosts) bridges.railed++; }
  // Bridge ways near the flat footprints give their crossing axis (movable frames).
  const bridgeLines = ways.filter(isBridgeWay).map(w => w.points);
  // The OSM ways that say where a bridge moves (bridge=movable): the leaves of a movable footprint (decks.ts movableLeaves).
  const movableLines = ways.filter(w => w.tags.bridge === 'movable' || !!w.tags['bridge:movable']).map(w => w.points);
  input.flatDecks.forEach((ring, k) => {
    const through = bridgeLines.filter(l => l.some(q => pointInRing(ring, q[0], q[1])) || l.some((q, i) => i > 0 && pointInRing(ring, (q[0] + l[i - 1][0]) / 2, (q[1] + l[i - 1][1]) / 2)));
    const axis = footprintAxis(ring, through).u, movingThrough = movableLines.filter(l => through.includes(l));
    const height = ownSlabHeight(ring, surface.height, surface.ground);
    const { top, body, railingPosts, floating } = flatDeckBody(ring, height, overWater, 0.02, 0.45, { railings: lod === 0, axis, movableWays: movingThrough, crossing, ...(plein ? { plein } : {}), ...(streetOn ? { covered: streetOn } : {}), ...(drawnStreet ? { drawn: drawnStreet } : {}) });
    if (floating) bridges.floating.push(`${input.flatDeckMeta?.[k]?.id ?? 'flat'}:${floating} end(s) over water past ${DECK_REACH_MAX_M} m`);
    const bespoke = bespokeBridge(input.flatDeckMeta?.[k]?.id);
    if (bespoke) (bridges.bespoke ??= []).push(input.flatDeckMeta![k].id);
    add('deckTop', top, 'deck'); if (!bespoke) add('deckBody', body, 'deck');
    const posts = bespoke ? 0 : railingPosts;
    bridges.tops++; bridges.railingPosts += posts; if (posts) bridges.railed++;
    let frames = 0;
    if (input.flatDeckMeta?.[k]?.movable && !bespoke) {
      const frame = movableFrame(ring, height, through, 0.02, lod === 0, movableLeaves(ring, axis, movingThrough));
      add('deckBody', frame.mesh, 'deck'); frames = frame.units; bridges.frames += frames;
    }
    bridges.flat.push({ id: input.flatDeckMeta?.[k]?.id ?? '', railingPosts: posts, frames });
  });

  // Rail viaducts over streets (railViaducts.ts, issue #57): the deck over the passage, the abutment walls and their
  // blocks back into the track bed, piers. The cell holding the passage's centre draws it.
  const viaducts: ViaductBuild[] = [];
  for (const v of RAIL_VIADUCTS) {
    const r = v.ring.map(input.project), cx = r.reduce((s, p) => s + p[0], 0) / r.length, cy = r.reduce((s, p) => s + p[1], 0) / r.length;
    if (!inCell(cx, cy)) continue;
    const built = viaductMesh(v, input.project, surface.ground, lod);
    add('deckBody', built.body, 'deck'); add('deckTop', built.deckTop, 'deck'); add('land', built.top, 'land');
    viaducts.push(built.info);
  }

  if (input.rails?.length || input.railsAround?.length) { const w = underRailWalls(inCell, surface.datumNAP, input.underRail); if (w.indices.length) add('deckBody', w, 'deck'); }
  // Tunnel cuts: walls, parapets and portals (deckBody, vertex-coloured), the floor under the bands (asphalt).
  const tracksOver = (input.railsAround ?? input.rails ?? []).filter(w => w.kind !== 'tram').map(w => w.points);
  for (const c of cuts) {
    const m = cutMeshes(wallsToDecks(c, tracksOver), inCell);
    add('deckBody', m.walls, 'deck'); add('asphalt', m.floor, 'band'); if (m.foot.indices.length) add('paving', m.foot, 'band');
    // The verges between merged carriageways (tunnels.ts cutMedianQuads): grass on the land, which lies on the floors.
    const quads = cutMedianQuads(c, inCell);
    if (quads.length) {
      const g = emptyMesh();
      for (const q of quads) drapeBisect(g, q.flatMap(p => [p[0], p[1]]), [0, 1, 2, 0, 2, 3], onStreet, LIFT.area, fine ? 8 : 16, fine ? CLEARANCE_M : CLEARANCE_FAR_M, fine ? 1 : 2, step);
      add('park', g, 'osmArea');
    }
  }

  drawnStreet = undefined; // its lookup over the street's triangles, 25 MB in town
  phase('waterDecks');
  // Land pockets near junctions (pockets.ts): bare land every layer around encloses, paved under the bands. Near ring only.
  let pockets: PocketStats | null = null;
  if (lod === 0 && input.pockets !== false && !input.bakedSurface) {
    const cover: PocketCover<PocketSurface>[] = (Object.keys(parts) as GroundLayer[]).filter(l => !NOT_COVER.has(l)).map(l => ({ meshes: parts[l]!, as: POCKET_VOTE[l] ?? null }));
    // roads-v1: a junction on the survey seeds no pocket (the polygons tile it; a pocket fill there was a pavement
    // wedge). A gap in the survey near the node shows the land the survey leaves there (a berm, a tree pit).
    const seeds = [...streets.junctionPoints, ...onBridges.junctionPoints].filter(p => !roadIndex || roadIndex.findFast(p[0], p[1]) < 0);
    // A junction node in a gap of the survey (a plein such as the Nieuwmarkt, filed as terrain, not wegdeel): its
    // covered ways draw no bands there, so the pocket pass paves the bare land within the junction's reach again
    // (pockets.ts SurveyGap; probe-survey-gaps.ts). Only where the survey is around: a node off it keeps its bands.
    const gaps: SurveyGap[] = [];
    if (roadIndex && input.surveyGaps !== false) streets.junctionPoints.forEach((p, i) => {
      if (roadIndex.find(p[0], p[1]) >= 0 || p[0] < rect[0] || p[0] >= rect[2] || p[1] < rect[1] || p[1] >= rect[3]) return;
      const r = Math.max(SURVEY_GAP_MIN_R, streets.junctionReach[i] ?? 0);
      if (r > 0 && [[r, 0], [-r, 0], [0, r], [0, -r]].some(([dx, dy]) => roadIndex.find(p[0] + dx, p[1] + dy) >= 0)) gaps.push({ p, r });
    });
    // Version-2 surfaces (verges, islands, squares) that the partition drew leave no pocket (roadCells ANCILLARY_CLASSES).
    const ancillaryDrawn = roadIndex && roadDrawn ? (x: number, y: number): boolean => { const k = roadIndex.findFast(x, y); return k >= 0 && roadDrawn(k) && ANCILLARY_CLASSES.includes(roadIndex.drawClass(k)); } : undefined;
    const occupied = ancillaryDrawn && roadIndex!.records.some(r => ANCILLARY_CLASSES.includes(r.c)) ? ancillaryDrawn : undefined;
    const r = fillPockets(cover, rect, seeds, onStreet, POCKET_LIFT, { gaps, occupied });
    for (const [s, m] of Object.entries(r.meshes)) add(s as PocketSurface, m as MeshArrays, 'pocket');
    pockets = r.stats;
  }

  phase('pockets');
  const clipCuts = lod === 0 && input.portalClip !== false ? cuts : [];
  const portalClip: PortalClipStats = { split: 0, pieces: 0, dropped: 0, failed: 0 };
  const clipOpts = { ends: input.portalEnds !== false };
  const packed: Partial<Record<GroundLayer, PackedMesh>> = {}, sources: Partial<Record<GroundLayer, Uint8Array>> = {};
  const byLayer: Record<string, number> = {};
  let triangles = 0, bytes = 0;
  const built: Partial<Record<GroundLayer, MeshArrays>> = {};
  // Levels step 3a: the lower sections' clear envelopes (levels/envelopes.ts), lod 0 with a road survey only.
  const envAt = input.levelsEnvelopes?.length && roadIndex ? envelopeAt(input.levelsEnvelopes, (x, y) => { const k = roadIndex.findAll(x, y).find(q => roadIndex.records[q].h === 0); return k === undefined ? null : roadIndex.drawClass(k); }) : null;
  const envStats: ClearStats = { dropped: 0, lowered: 0 };
  for (const layer of GROUND_LAYERS) {
    const list = parts[layer];
    if (!list?.length) continue;
    let m = list.length === 1 ? onHeap(list[0]) : merge(list);
    // Tunnel walls (R5-C2): no ground triangle hangs across a wall line; the land's and the fills' pieces inside the
    // strip go (the cut mask discards them there anyway), the street surfaces' pieces lie on the floor.
    if (clipCuts.length && !NO_PORTAL_CLIP.has(layer)) m = clipMeshAtCuts(m, clipCuts, landZ, CUT_CHANNEL[layer] !== 0, portalClip, clipOpts);
    if (envAt && !tracing) m = clearEnvelope(m, layer, envAt, envStats);
    // The kerb material is vertex-coloured (roadSurfaces KERB_SHADOW_M): a kerb mesh without colours (OSM bands only) is white.
    if (VERTEX_TINTED.has(layer) && !m.colors) m = { ...m, colors: new Array(m.positions.length).fill(1) };
    // tjSeal (registered decks): the polygons' drapes share their borders' split points (not with tracing: the per-triangle
    // sources follow the unsealed lists).
    if (input.tjSeal && !tracing && SEALED_LAYERS.has(layer)) m = sealTJunctions(m);
    // The passes below read them and write copies; only the settled ground is changed in place.
    built[layer] = input.settle || trialOn(input.trials, 'groundSettle') ? m : offHeap(m);
    // The pieces are merged: a near cell in town holds 150 MB of them, and the page's workers share one 4 GB heap.
    if (!tracing) { list.length = 0; delete parts[layer]; }
  }
  // The slope field of the level model's ground (and the standalone ?groundSettle=1 trial): paving off banks (levels only),
  // layer settling, and continuous relief-gradient normals below.
  const settleGround = !!input.settle || trialOn(input.trials, 'groundSettle');
  const slope = settleGround && !tracing ? slopeField(surface.ground) : null;
  // Under a deck: more than half way from the ground up to it is the deck's own drawing, the rest lies under it (levels/underDeckLand.ts).
  let wholeLand = built.land; const lowUnderDeck = (x: number, y: number, z: number) => !(surface.deckWeight(x, y) > 0) || z < (surface.height(x, y) + surface.ground(x, y)) / 2;
  const noted = (x: number, y: number) => underDeckQuads.has(x, y);
  // At a declared end the deck lies on the street: there half way up is a matter of millimetres, and pieces of good road went as slots (52.288653, 4.947013).
  const clearUnder = (x: number, y: number) => !(surface.deckWeight(x, y) > 0) || surface.height(x, y) - surface.ground(x, y) >= FOOT_CLEAR_M;
  // With tracing the per-triangle sources follow the undropped lists; the level model settles its own street pieces.
  const sealDecks = !input.settle && underDeckQuads.size > 0, onDeck = (x: number, y: number, z: number) => surface.deckWeight(x, y) > 0 && surface.height(x, y) - z >= SLOT_RISE_M;
  if (sealDecks && !tracing) { dropCliffs(built, noted, lowUnderDeck, surface.ground); dropSlots(built, noted, (x, y, z) => clearUnder(x, y) && lowUnderDeck(x, y, z), onDeck); }
  dropCoveredLand(built, underDeckQuads, lowUnderDeck);
  // The pieces a street only partly covers come back under its edge, or the sky shows along it (underDeckSeal.ts).
  if (underDeckQuads.size > 0) sealUnderDeck(built, wholeLand, noted, lowUnderDeck);
  wholeLand = undefined;
  if (sealDecks && !tracing && lod === 0) runOn(built, ways, inCell, noted, lowUnderDeck);
  if (input.settle && slope && lod === 0 && !input.bakedSurface) paveOffBanks(built, slope, ways.map(w => w.points));
  // Open ground settled under the surfaces over it (levels/settle.ts), before the skirts so they close what it opens.
  // Not with tracing (the per-triangle sources follow the unsplit lists), nor on a baked surface (one partition already).
  if (settleGround && lod === 0 && !tracing && !input.bakedSurface) settleLayers(built, rect);
  // Green beds in the paving come up level with it (greenBeds.ts), before the skirts so they close what is left; near cells only (12 cm is not seen from afar).
  const bedsFrom = input.greenBeds !== false && lod === 0 && !touch && !input.bakedSurface ? raiseGreenBeds(built, rect).from : null;
  const restBy = new Map<GroundLayer, SeamEdge[]>();
  // Seam skirts (seamTears.ts, lane ground-tears-20261218, Vossiusstraat 0497d907): a piece standing over its neighbour
  // across a seam with no face between hangs a strip of its own material down to it, so no slit shows the sky.
  // With tracing too (the traced build stays byte-identical): each skirt triangle takes its edge's triangle's source.
  let seamSkirts = 0;
  const skirtsBy = new Map<GroundLayer, SeamEdge[]>();
  // A surface pass (the bake's layers only): skipped with a baked surface, and never on an overlay layer such as ballast,
  // so every overlay stays byte-identical between the full and the baked-surface build (groundV2Runtime.test G2b).
  if (input.seamSkirts !== false && !input.bakedSurface && !whole) {
    // From here the layers are only read, or copied with their skirts.
    for (const layer of GROUND_LAYERS) if (built[layer]) built[layer] = offHeap(built[layer]!);
    const seams = seamPasses(built);
    // And the pavements no neighbour meets (over a car park or a yard): near cells only, 10 cm is not seen from afar.
    const listed = new Set(seams.first.list.map(e => `${e.layer}:${e.u}:${e.v}`));
    const free = lod === 0 && input.freeEdges !== false ? seams.free(built).filter(e => !listed.has(`${e.layer}:${e.u}:${e.v}`) && (e.depth <= SEAM_MAX_DZ_M || surface.onRamp(e.x, e.y))) : [];
    for (const e of [...seams.first.list, ...free]) if (V2_SURFACE_LAYERS.has(e.layer)) (skirtsBy.get(e.layer) ?? skirtsBy.set(e.layer, []).get(e.layer)!).push(e);
    for (const [layer, list] of skirtsBy) { built[layer] = offHeap(skirtSeams(built[layer]!, list)); seamSkirts += list.length; }
    // Settled ground and lifted beds: a second pass closes what the first one's own ends left (the splits under a cover meet unsplit edges).
    if ((settleGround && !tracing) || bedsFrom?.size) {
      for (const e of seams.after(new Set([...skirtsBy.values()].flat()), built)) if (V2_SURFACE_LAYERS.has(e.layer)) (restBy.get(e.layer) ?? restBy.set(e.layer, []).get(e.layer)!).push(e);
      for (const [layer, list] of restBy) { built[layer] = offHeap(skirtSeams(built[layer]!, list)); seamSkirts += list.length; }
    }
  }
  for (const layer of GROUND_LAYERS) {
    const m = built[layer];
    if (!m) continue;
    const p = packMesh(m);
    delete built[layer];
    if (slope && SETTLE_RANK[layer] !== undefined) gradientNormals(p, slope);
    packed[layer] = p;
    if (tracing) {
      const laid = triangleSources(parts[layer]!, from[layer] ?? []), moved = bedsFrom?.get(layer), src = moved ? Uint8Array.from(moved, t => laid[t]) : laid, skirts = skirtsBy.get(layer);
      const hung = skirts ? Uint8Array.from([...src, ...skirts.flatMap(e => [src[e.tri], src[e.tri]])]) : src, rest = restBy.get(layer);
      sources[layer] = rest ? Uint8Array.from([...hung, ...rest.flatMap(e => [hung[e.tri], hung[e.tri]])]) : hung;
    }
    byLayer[layer] = packedTriangles(p);
    triangles += byLayer[layer];
    bytes += packedBytes(p);
  }
  const wetLand = cutLand();
  const landMask = cutMask ? { ...cutMask, sdf: wetLand ? cutMask.sdf.map((d, k) => Math.min(d, wetLand.sdf[k])) : cutMask.sdf, sdfStreets: mask ? mask.sdfStreets : new Float32Array(cutMask.sdf.length).fill(MASK_RANGE_M) } : wetLand;
  const maskOut: GroundMask | null = landMask ? { x0: landMask.x0, y0: landMask.y0, res: landMask.res, width: landMask.width, height: landMask.height, texels: maskTexels(landMask) } : null;
  if (maskOut) bytes += maskOut.texels.byteLength;
  if (whole) {
    phase('pack');
    Object.assign(packed, wholeGround(packed, rect, maskOut));
    triangles = bytes = 0; for (const [l, p] of Object.entries(packed) as [GroundLayer, PackedMesh][]) { byLayer[l] = packedTriangles(p); triangles += byLayer[l]; bytes += packedBytes(p); }
    if (maskOut) bytes += maskOut.texels.byteLength;
    phase('whole');
  }
  phase('pack');
  return {
    key, lod, detail, rect, layers: packed, mask: maskOut, ...(tracing ? { sources } : {}),
    stats: { triangles, byLayer, ways: [...own].length, areas: areas.length, decks: input.decks.length, flatDecks: input.flatDecks.length, buildMs: Date.now() - t0, bytes, bridges, parks: parkStats ? { ...parkStats, fillCulled: parkFillCulled, landCulled } : null, pockets, greenLandCulled: greenCulled, greenCut, courtyardGreens, roads, phases, courtyards, ...(openGround ? { openGround } : {}), ...(extras ? { extras } : {}), ...(motorSigns ? { motorSigns } : {}), ...(motorRailM ? { motorRailM: Math.round(motorRailM) } : {}), ...(viaducts.length ? { viaducts } : {}), ...(railStats ? { rails: railStats } : {}), ...(portalClip.split ? { portalClip } : {}), ...(seamSkirts ? { seamSkirts } : {}) },
  };
}

/** Inside one of the unmeasured (flat) deck footprints (bridgeGaps: the survey's deck polygons are drawn on them). */
function flatDeckTest(rings: readonly (readonly Vec2[])[]): (x: number, y: number) => boolean {
  const boxed = rings.map(r => ({ r, b: r.reduce((b, [x, y]) => [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)], [Infinity, Infinity, -Infinity, -Infinity]) }));
  return (x, y) => boxed.some(({ r, b }) => x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3] && pointInRing(r as Vec2[], x, y));
}

/** Layers the portal clip leaves alone (tunnels.ts clipMeshAtCuts): structures, water, solid furniture, rails. */
const NO_PORTAL_CLIP: ReadonlySet<GroundLayer> = new Set<GroundLayer>(['deckBody', 'deckTop', 'water', 'quay', 'bollard', 'furniture', 'hedge', 'track', 'ballast']);

/** A deck this far over the ground hides no land under it, metres. */
const UNDER_DECK_LAND_M = 1.5;

/** Layers that do not hide the land from above (vertical faces, thin marks on bands, the land itself). */
const NOT_COVER: ReadonlySet<GroundLayer> = new Set<GroundLayer>(['land', 'kerb', 'bollard', 'furniture', 'hedge', 'deckBody', 'paint', 'tram', 'track']);

/** A shore counts as under a deck this far beside the survey's deck, m. */
const DECK_BESIDE_M = 1;
/**
 * `underDeck` where the survey has a deck. A measured deck's corridor is as wide on both sides as its widest part and reached
 * up to 5 m past it over open water; the quay had no wall there and the sky showed under the pavement (Prins Hendrikkade
 * 52.37805,4.90490). A corridor with none of the survey's decks in it is taken as it is.
 */
export function underDrawnDeck(under: (x: number, y: number) => boolean, rings: readonly (readonly Vec2[])[]): (x: number, y: number) => boolean {
  const boxed = rings.filter(r => r.length > 2).map(r => { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const [x, y] of r) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return { on: insideRings([r]), a, b, c, d }; });
  return (x, y) => {
    if (!under(x, y)) return false;
    const by = boxed.filter(q => x > q.a - DECK_NEAR_M && x < q.c + DECK_NEAR_M && y > q.b - DECK_NEAR_M && y < q.d + DECK_NEAR_M);
    const m = DECK_BESIDE_M;
    return !by.length || by.some(q => q.on(x, y) || q.on(x + m, y) || q.on(x - m, y) || q.on(x, y + m) || q.on(x, y - m));
  };
}
const DECK_NEAR_M = 8;
/** Does the survey's street run on over a shore here: a street surface 0.6 m on both sides of it, for wheels (or the pavement beside them)? */
export function streetOver(roads: RoadIndex, x: number, y: number, nx: number, ny: number): boolean {
  const on = (s: number) => roads.findAll(x + nx * s, y + ny * s).some(k => { const c = roads.drawClass(k); return c === 'carriage' || c === 'cycle' || c === 'foot' || c === 'parking'; });
  return on(0.6) && on(-0.6);
}

/** Is a cycle path that OSM draws as an area grey where the road survey has the path? By majority: its outline is not the survey's (Haarlemmerweg 52.3868,4.80345). */
export function greyCycleArea(roads: RoadIndex, rings: readonly (readonly Vec2[])[]): boolean {
  let grey = 0, red = 0;
  for (const r of rings) {
    const xs = r.map(p => p[0]), ys = r.map(p => p[1]), inside = insideRings([r as Vec2[]]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), step = Math.max(1, Math.sqrt((x1 - x0) * (y1 - y0) / 2500));
    for (let x = x0 + step / 2; x < x1; x += step) for (let y = y0 + step / 2; y < y1; y += step) if (inside(x, y) && roads.classAt(x, y) === 'cycle') { if (roads.greyCycleAt(x, y)) grey++; else red++; }
  }
  return grey > red;
}

type PocketSurface = 'asphalt' | 'klinker' | 'paving';
/** Does a ground-level street surface of the survey (`bridge`: one on a deck) with a hard top lie here (railTracks.ts `paved`)? Its gravel tram beds, verges and grass are not. */
export function pavedStreet(roads: RoadIndex, x: number, y: number, bridge = false): boolean {
  const h = roads.heightAt(x, y, bridge);
  if (h === null || (bridge ? h < 1 : h !== 0)) return false;
  const c = roads.classAt(x, y, bridge), k = roads.meshAt(x, y, bridge);
  return c !== 'verge' && c !== 'berm' && c !== 'island' && k !== 'gravel' && k !== 'grass';
}

/** What a pocket bordered by a layer becomes (pockets.ts): street surfaces vote for themselves, cycle paths and squares for paving; water, parks and decks for nothing. */
const POCKET_VOTE: Partial<Record<GroundLayer, PocketSurface>> = { asphalt: 'asphalt', klinker: 'klinker', brick: 'klinker', paving: 'paving', cycle: 'paving', square: 'paving', gravel: 'paving' };

/** Park surfaces rank between the OSM areas (1) and the street bands (2+), as their lifts do (parks.ts PARK_LIFT). */
export const PARK_RANK: Partial<Record<GroundLayer, number>> = { lawn: 1.2, garden: 1.2, bed: 1.4, shrub: 1.4, bark: 1.4, sand: 1.5, pond: 1.5, parkGravel: 1.7, parkPath: 1.7, bare: 1.3 };
/** Polygon-offset rank of coplanar layers (gameGround.ts OFFSET): later wins a tie. */
/** An OSM green fill with no road polygon within this of its outline is a courtyard (drawn as `garden`). */
export const COURTYARD_ROAD_M = 3;
/** The layers tjSeal seals: the ground surfaces (groundAudit.ts SURFACE_RANK) less the land grid, the rail bed and the deck top. */
// The ground layers the T-junction seal runs on: the green and bare ground and the cycle paths, where the pale scratch
// lines along deck sides showed (Jan van Galenstraat: park, garden, cycle). The paved layers stay as built: sealing them
// made coincident faces (Carrascoplein +12 m2 z-fight) for no visible crack.
const SEALED_LAYERS: ReadonlySet<GroundLayer> = new Set<GroundLayer>(['bare', 'sand', 'garden', 'shrub', 'bark', 'bed', 'lawn', 'park', 'wood', 'turf', 'clay', 'cycle']);

export const DRAW_RANK: Partial<Record<GroundLayer, number>> = { deckTop: 1, park: 1, wood: 1, square: 1, parking: 1, ...PARK_RANK, klinker: 2, brick: 2, asphalt: 2, gravel: 3, cycle: 3, paving: 3, klinkerRun: 3, pavingTile: 3, pavingSett: 3, pavingSlab: 3, paint: 4, tram: 5, ballast: 3, track: 3, turf: 3.5, clay: 3.5 };
/** Mask channel that cuts a layer (gameGround.ts CUT): 0 = R (water), 1 = G (water minus decks). */
export const CUT_CHANNEL: Partial<Record<GroundLayer, 0 | 1>> = { land: 0, park: 0, garden: 0, wood: 0, square: 0, parking: 0, lawn: 0, bed: 0, shrub: 0, bark: 0, sand: 0, parkGravel: 0, parkPath: 0, pond: 0, bare: 0, turf: 1, clay: 1, asphalt: 1, klinker: 1, brick: 1, cycle: 1, paving: 1, klinkerRun: 1, pavingTile: 1, pavingSett: 1, pavingSlab: 1, gravel: 1, kerb: 1, paint: 1, tram: 1, bollard: 1 };

/** Topmost first; within 2 cm the higher draw rank wins, as the polygon offsets make it on screen. */
export function compareHits(p: { layer: GroundLayer; z: number }, q: { layer: GroundLayer; z: number }): number {
  return Math.abs(p.z - q.z) > 0.02 ? q.z - p.z : (DRAW_RANK[q.layer] ?? 0) - (DRAW_RANK[p.layer] ?? 0);
}

/**
 * What a camera straight above sees at (x, y) in one built cell: every
 * triangle under the point, the mask discard applied as the shader does
 * (bilinear, < 0.5 discards), topmost first, ties within 2 cm to the higher
 * draw rank. For named regressions; a cell asked often is binned (meshBins.ts).
 */
export function layersAt(cell: BuiltCell, x: number, y: number): { top: GroundLayer | null; hits: { layer: GroundLayer; z: number; cut: boolean }[] } {
  const hits: { layer: GroundLayer; z: number; cut: boolean; rank: number }[] = [];
  for (const layer of GROUND_LAYERS) {
    const m = cell.layers[layer];
    if (!m) continue;
    const pos = m.positions, idx = m.indices;
    trianglesNear(m, x, y, t => {
      const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
      if (Math.max(pos[a], pos[b], pos[c]) < x || Math.min(pos[a], pos[b], pos[c]) > x || Math.max(pos[a + 1], pos[b + 1], pos[c + 1]) < y || Math.min(pos[a + 1], pos[b + 1], pos[c + 1]) > y) return;
      const d = (pos[b + 1] - pos[c + 1]) * (pos[a] - pos[c]) + (pos[c] - pos[b]) * (pos[a + 1] - pos[c + 1]);
      if (Math.abs(d) < 1e-12) return;
      const u = ((pos[b + 1] - pos[c + 1]) * (x - pos[c]) + (pos[c] - pos[b]) * (y - pos[c + 1])) / d;
      const v = ((pos[c + 1] - pos[a + 1]) * (x - pos[c]) + (pos[a] - pos[c]) * (y - pos[c + 1])) / d;
      if (u < 0 || v < 0 || u + v > 1) return;
      const ch = CUT_CHANNEL[layer];
      const cut = ch !== undefined && !!cell.mask && maskChannelAt(cell.mask, x, y, ch) < 0.5;
      hits.push({ layer, z: u * pos[a + 2] + v * pos[b + 2] + (1 - u - v) * pos[c + 2], cut, rank: DRAW_RANK[layer] ?? 0 });
    });
  }
  hits.sort(compareHits);
  return { top: hits.find(h => !h.cut && h.layer !== 'water')?.layer ?? null, hits: hits.map(({ layer, z, cut }) => ({ layer, z: +z.toFixed(3), cut })) };
}

/** Bilinear mask channel (0..1) at a scene point, as the GPU's LinearFilter samples it; 1 (land) outside. */
export function maskChannelAt(m: GroundMask, x: number, y: number, ch: 0 | 1): number {
  const fx = (x - m.x0) / m.res - 0.5, fy = (y - m.y0) / m.res - 0.5;
  if (fx <= -0.5 || fy <= -0.5 || fx >= m.width - 0.5 || fy >= m.height - 0.5) return 1;
  const i = Math.max(0, Math.min(m.width - 2, Math.floor(fx))), j = Math.max(0, Math.min(m.height - 2, Math.floor(fy)));
  const u = Math.max(0, Math.min(1, fx - i)), v = Math.max(0, Math.min(1, fy - j)), t = m.texels, a = (j * m.width + i) * 2 + ch, b = a + m.width * 2;
  return ((t[a] * (1 - u) + t[a + 2] * u) * (1 - v) + (t[b] * (1 - u) + t[b + 2] * u) * v) / 255;
}
