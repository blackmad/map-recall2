import { reachPieces } from './shopFit.js';
import { splitHigh } from './look/smallPanes.js';
import { markGrand, markNoHome } from './look/homeRooms.js';
import { BOARDS_ACCENT, boardingGreen } from './look/boards.js';
import { balconyStoreys } from './houseLine/readFronts.js';
import { CURVE_EXTRAS, curvedRunEdges } from './postwarKit/curve.js';
import { lipRoomBonus, lipStyle } from './roofs/roofEdge.js';
import {envelopeFootprintFingerprint} from './surveyedBuildingEnvelope.js';
import { segmentBayM, sliceBays } from './designUnits/drawProps.js';
import type { StoopIntent } from './buildingRecipe/stoop.ts';
import { GENERIC_WINDOWS_PER_BAY, genericBayWindow, type FacadeGenericLayout } from './look/facadeRecord.js';
import { GENERIC_STOOP } from './stoopExtra.js';
import { BAKED_LID_SHADE, bakedFaceShade, bakedWallShade } from './rendererShared/lightRig.js';
import type {SurveyedMeshBinding,SurveyedMeshWallEdge} from './surveyedEnvelopeMeshBinding.js';
import { planCompoundFrontage, type CompoundFrontagePlan } from './compoundFrontageLayout.js';
import { planRegularCanalFrontage, type RegularCanalFrontagePlan } from './regularCanalFrontage.js';
import { planRepeatedTerraceFrontage, type RepeatedTerraceFrontagePlan } from './repeatedTerraceFrontage.js';
// Merged wall meshes for the three.js building layer (spike, 2026-10-02).
//
// Takes streamed building features and returns typed arrays for ONE
// BufferGeometry per group of buildings: wall quads only (roofs, cornices and
// everything else stay with MapLibre's extrusions), with
//   - UVs counted in bays (u) and storeys (v), for a REPEAT-wrapped cell
//     texture array, so texture filtering needs no `fract` in the shader;
//   - a texture-array layer per quad (style x cell kind);
//   - a per-vertex tint (wall colour x directional shade x per-building jitter);
//   - an id -> vertex range map, so one building (the answer) can be lit or
//     hidden by touching a few bytes instead of rebuilding the mesh.
// Positions are metres east / north / up from a caller-supplied origin.

import { applyHostWallOpenings, type ChunkHostOpeningConfig } from './hostWallOpenings.js';
import { type CellRect, cutColumnsOn, cutSides, cutWindowProbe, placedCutSides, wholeCellPieces, wholeColumnPieces, wholePlaced, wholeWindowsOn } from './partyWallStoreys.js';
import { deckLayout, isPassageDeck, underDeck } from './passageFloors.js';
import { BUSINESS_JOIN_M, businessRoomProbe, businessRoomsOn, businessShell, cornerKey, internalWalls, type BusinessRoom } from './businessRooms.js';
import { FlatTops, sharedWallCuts, subtractWallCuts, subtractConvex, polygonArea, type Point2, type WallCut, NEAR_COPLANAR_M } from './coplanarSurfaces.js';
import { presetOpenings, recipeBayOpenings, type DoorOpening, type Openings, type OpeningRow } from './facadeOpenings.js';
import { streetWallBuilding, frontageLayoutScale, axisUnitPlan, AXIS_UNIT_U, PROCEDURAL_RECIPE_LAYER_OFFSET, SPEC_SOUTERRAIN_GROUND_MIN, type FrontageBays, type StreetFacadeContext } from './streetFacadeRendering.js';
import { storeyDraw, storeyGuardOn, storeyPlan, storeyPlanDraws, storeyPlanProbe, storeyRejectPrior } from './houseSpec/storeyPlan.js';
import { structureGuess, structurePriorStoreys } from './houseSpec/structurePrior.js';
import { eraColumns, eraWindowsOn } from './look/eraWindows.js';
import { END_EXTRAS, NEIGHBOUR_SHARE, endLook, endWallEdges, inLights, openingsOnRun, postwarEndsOn, type EndLook, type EndOpening, type ReadEnd } from './postwarKit/endWalls.js';
import { streetOnRun, type ReadStreet, type StreetParts } from './postwarKit/readStreet.js';
import { READ_FRONT_EXTRAS, postwarFrontIds, type PostwarFront } from './postwarKit/fronts.js';
import { postwarColumns, postwarStoreys, type PostwarGrid } from './look/postwarWindows.js';
import { BAY_ENTRIES, BAY_LAYER_COUNT, bayLookFor, bayVariant } from './bayLook.js';
import { LOW_FLOOR, lowFloorsOn, lowPieces, lowSidesOf } from './look/lowFloor.js';
import { CROWN_STYLES, eavesBandM, extendTopQuads, resolveEavesBandM } from './eavesClearance.js';
/** A plain piece's foot at most this high takes the whole-repeat v lift (the drape's foot tolerance, 2 mm). */
const PLAIN_FOOT_Z_M = 0.002;
/** Whole v repeats added to a plain piece at the foot: more than the deepest drape (3.1 m of 3 m repeats) takes off. */
const PLAIN_FOOT_V_LIFT = 2;
const liftPlainV = (q: { v0?: number; v1: number; v1Left?: number; v1Right?: number }) => {
  q.v0 = (q.v0 ?? 0) + PLAIN_FOOT_V_LIFT; q.v1 += PLAIN_FOOT_V_LIFT;
  if (q.v1Left !== undefined) q.v1Left += PLAIN_FOOT_V_LIFT;
  if (q.v1Right !== undefined) q.v1Right += PLAIN_FOOT_V_LIFT;
};
/** The eaves band never squeezes a storey under this, metres (then the grid stays as it was). */
const EAVES_MIN_STOREY_M = 2.5;

/** `?alignedShellRows=0` (or `ALIGNED_SHELL_ROWS=0`): restore the unaligned single-quad touch shell wall grid. */
export function alignedShellRowsOn(): boolean {
  const g = globalThis as { __canalRecallAlignedShellRows?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallAlignedShellRows === 'boolean') return g.__canalRecallAlignedShellRows;
  return !/[?&]alignedShellRows=(0|false|off)\b/.test(g.location?.search ?? '') && g.process?.env?.ALIGNED_SHELL_ROWS !== '0';
}
import { boxPlacementFor, cellUnit, groundOpeningRect, nearestCellUnit } from './houseLine/boxCells.js';
import { cellOnBox, groundSpans, placeOnBoxes, type Placement, type WindowBox, type WindowUnit } from './houseLine/boxPlacement.js';
import { runTakesSteps, runTakesTrace } from './houseLine/rowFront.js';
import type { RowCrown } from './houseLine/crownProfile.js';
import type { ArchitecturalRecipe } from './streetAppearance.js';
import { streetCrown, type StreetCrownFront, type StreetCrownTri } from './streetCrown.js';
import { CELL_VARIANTS, CELL_LAYER_COUNT, STYLE_DIMS, cellLayer } from './facadeCells.js';
import { edgeGroundPieces, edgeLayout, HOME_MAX_M2, layoutRun, type LayoutScale, type RunLayout } from './facadeLayout.js';
import { FALLBACK_REACH_M, SegmentGrid, streetDistance } from './streetFronts.js';
import type { StreetFacing } from './streetGableEnds.js';
import { crownOnWall } from './roofs/crownOnWall.js';
import { FACADE_CORNICE_M, type FacadeStyle } from './genericFacades.js';
import type { KitPartGeometry } from './landmarkKits.js';
import type { ChainLook } from './shopfronts.js';
import type { RetailTemplate } from './retailTemplates.js';
import type { GoodsKind } from './retailGoods.js';
import { spanOnRun } from './shopSpan.js';
import { WHOLE_FRONT, closeGaps, unitCapM, wholeFrontOn, wholeWall } from './wholeFront.js';
import { SIGN_LINE_MIN_M, signLineTris } from './signLine.js';
import { PHOTO_UNIT, photoFrontInput, type PhotoPand } from './shopPhotoFronts.js';
import { clampStretch, fillRunMaxM, maxFrontageM } from './shopExtent.js';
import { houseDoorHex, spanDoorOnRun } from './spanDoors.js';
import { HOME_DOOR, doorsInWall, layHomeDoors, placeShopDoor, type HomeBay, type HomeDoorAt } from './homeDoors.js';
import { FRONT_MAX_M, retailFrontTris, retailDoor, homeDoorOpenings, wallDoorOpenings, wallDoorTris, houseDoorOpening, retailGlassSpan, retailWindowBays, doorHead, groundFloorFrontTris, frontFaceTop, FRONT as RETAIL_FRONT, storeCellLook, shopCellFillTris, oneRoomOn, roomShell, archRoomTris, type RetailFrontInput } from './retailFront.js';
import { blankChain } from './retailChainFront.js';
import { cellUnitsOn, unitOfCell } from './cellUnits.js';
import { specGlassOnEdges, specRoomsOn } from './specRooms.js';
import { CELL_PANE_SUFFIX, cellGlassSpans, clearOfDoors, cellGlassZ, shopCellRoomsOn, cellRoomCellsOn, cellPaneGoodsOn, roomGlassOn, roomClipOn, cellPaneTileId, cellRoomTileOfLocal, roomDepthIn, ROOM_JOIN_PIER_M, ROOM_MIN_DEPTH_M, CURVE_GLASS_MIN_M, CURVE_FACET_MAX_M, CURVE_TURN_MAX_DEG } from './shopCellRooms.js';
import { cornerFitOn } from './feedbackLateFlags.js';
import { extrasGridOn, noEmptyBoardOn } from './shopFixFlags.js';
import { historicPuiInput } from './retailFit/historicPui.js';
import { BLOCK_RUN_ACCENT, hostFrontRunM, runAccentHex, hostGroundFloor, hostPuiOn, shopHostOn, HOST_LONG_RUN_M } from './groundFloor/synth.js';
import { nearRoomsOn, PANE_SUFFIX } from './nearRooms.js';
import { frontEndsOn, frontToRunEnds } from './frontEnds.js';
import { cornerWrap, shopCornerWrapOn, WRAP_POINT_M, WRAP_REACH_M } from './shopCornerWrap.js';
import { MODEL_FRONT_SUFFIX, modelFrontsOn } from './modelFronts.js';
import { BAY_INSET_M, BAY_ROOM_CLEAR_M, RETAIL_BAY_SUFFIX, bayFronts } from './retailBays/mesh.js';
import { CHAMFER_FRONT_MIN_M, cornerEnd, cornerMeetOn, cornerBoardOf } from './cornerMeet.js';
import { CHAIN_UNIT_MIN_M, chainFrontOnceOn, chainUnitsBeside, chainUnitsOn } from './chainFrontOnce.js';
import { UNIT } from './groundFloor/units.js';
import { distinctUnits, freeStretch, snapToSteps, stretchHitsUnits, type UnitSeg, type WallLine } from './groundFloor/unitClear.js';
/** `shopHost`: the pand's own front's stretch when it could not keep off the units beside it (retailFrontOn sets it). */
/** The walls each building's fronts stand on, while its fronts are laid (set round retailFrontOn, read by the shop cells). */
let frontWalls: Set<unknown> | null = null;
let ownPlaced: { line: WallLine; s0: number; s1: number } | null = null;
import { beforeFront, CORNER_SNAP_M, frontGroundOn, spansOnRun, splitGroundQuad, type FrontSpan } from './frontGround.js';
import { CHAIN_TEMPLATES, TEMPLATE_LOOKS } from './retailTemplates.js';
import { CORNICE_DROP_M, CORNICE_TOP_GAP_M, corniceOverShopBoard, shopCorniceRuleOn } from './shopCornice.js';
import { shop3dInteriorsOn, shopInteriorsOn } from './shopProps/flags.js';
import { ROOM, roomTemplate } from './shopProps/interiors.js';
import { KIT_DEPTH_M, PLOT_DEPTH_M, inBay } from './roomKit/slots.js';
import { depthSpans, fitRoom } from './roomKit/fit.js';
import { roomKitOn } from './roomKit/roomKitOn.js';
import { tradeScheme } from './tradeSchemes.js';
import type { GroundFloorDraw } from './groundFloor/types.js';
import type { RedLightFront } from './groundParts/redLightFront.js';
import type { BikeClass } from './retailBikes.js';
import { bikeRoomFor, type BikeRoomRow } from './bikeRoom.js';
import { annexDoorKind, annexDoorTris, depthBehind } from './annexDoors.js';
import { clipTrisAlong, frontFitOn, frontLineBack, trimSetBackEnds } from './frontFit.js';
import { viaductFrame, viaductFrontTris, viaductRoomOpening, type ViaductFront } from './viaductFronts.js';
import { ARCH_UNIT, archRoomHead, archUnitShape, archUnitTris, type ArchUnitRow } from './archUnits.js';
import { clearOfOtherWalls, cornerWall, retailFrontCandidates, shopRunWallOn, retailPointDistM, shutsGround, frontWallLen, steppedRun } from './retailHosting.js';
import { shopRunsFor } from './shopRun.js';
import { puiInteriorUv, PUI } from './retailTemplates.js';
import { SHOP_KINDS } from './bayTextures.js';
import { wordRuns } from './blockLetters.js';
import { signatureQuads, signatureWall } from './shopSignature.js';
import earcut from 'earcut';
import { THIN_CLASS, panelThinCm, thinCm, thinPanelsOn } from './look/thinFade.js';
import { wallToneJitter } from './look/wallFamilies.js';
import { groupScaleFactor, houseScaleFactor, runBandsOn, runLayoutScale } from './look/runDesign.js';
import { remapStoneAccents, stoneAccentsOn } from './look/stoneAccents.js';
import { ExtraSink, EXTRA_BUDGET, roofExtras, buildingWallExtras, buildingDoorFeet, extraUsage, type ExtraContext } from './facadeExtras.js';
import type { FlatTri, ShadeRect } from './facadeExtraCore.js';
import { extraUndersidesOn } from './facadeExtraCore.js';
import { roofDepthOn, roofSlopeCodes } from './look/roofDepth.js';
import { CONTACT_SHADE, DOOR_RECESS, castDepth, contactShadeK, contactShadeOn, contactShadeUnder, shadeAt, sunCosOf, termsTouching, wallOpeningsDoors, wallShadeGrid, type ContactUnder, type PieceRect, type ShadeGrid, type ShadeTerm } from './wallShadeGrid.js';
import { CROWN_CODE, encodeAo, encodeCrown, encodeFoot } from './look/contactShadeGlsl.js';
import { industrialTris, type IndustrialMeshSpec } from './industrial/industrialKit.js';
import { fitRect, roofTriangles, roofTrianglesForOutline, type GableShape, type RoofDims, type RoofPlan, type RoofTri } from './roofMesh.js';
import { measuredRoofFurniture } from './roofs/roofFurniture.js';
import { BOX_H_M, BOX_HEX, BOX_L_M, BOX_W_M, FLAT_SURFACE_BUDGET, LIP_H_M, parapetLipTris, roofBoxTris, stairCorePoint } from './roofs/flatRoofSurface.js';
import type { FurnitureItem } from './roofs/roofSlots.js';
import type { FacadeRecordInput, FacadeSpecInput } from './look/facadeRecord.js';
import { WIDE_WINDOW_FACET, stripsBesideParty, bentFrontFacet, curvedFacets, curvedFrontsOn, facetSpan, facetU, mergeSteppedRuns, narrowFacetFit, narrowFacetWindowsOn, flatRecessOn, flattenRecesses, steppedFrontsOn, windowlessFacet, windowsOn, type FacetSpan, type NarrowFacetFit, shellCurveCells, straightPieces } from './bentFrontFacets.js';
import { narrowerUpperCells } from './narrowFacetCells.js';
import { SeamIndex, partyShare, sliverSeams, sliverSeamsOn } from './sliverSeams.js';
import { entranceBay, entranceRun, officeEntranceOn } from './officeEntrance.js';
import { computeWarehouseOpenings, type WarehouseOpening } from './warehouseBayLayout.js';
/** `target.push(...items)` without passing each item as an argument: a long list overflowed the worker's call stack (CANAL-RECALL-Y). */
export function appendTo<T>(target: T[], items: readonly T[]): void {
  for (const item of items) target.push(item);
}
/** Door walls this much further from the street than the nearest still count as on the nearest road (stoop wall choice). */
const STOOP_ROAD_SLACK_M = 4;

export type MeshBuilding = {
  /** Diagnostic-only, already validated exact native parent/envelope binding. */
  surveyedEnvelope?: SurveyedMeshBinding;
  streetAppearance?: StreetFacadeContext;
  recipe?: ArchitecturalRecipe;
  /** A HouseSpec's reads for the generic mesher (houseSpec/decorate.ts `specRecipe`): street-run bay count, crown, period,
   *  wall, storeys (H9), and (H11) the storey fit, window look and shop paint. */
  specRecipe?: import('./houseSpec/decorate.js').SpecRecipe;
  /** Lane PR1 (houseSpec/structurePrior.ts): a pand with no HouseSpec count takes its street runs' window columns (and,
   *  with `?structurePrior=storeys|all`, storeys) from the read houses around it. Absent (`?structurePrior=0`) = main before PR1. */
  structurePrior?: { year: number; lng: number; lat: number };
  /** Generated housing of 1945-1984 (look/postwarWindows.ts): its block's window pitch. */
  postwarGrid?: PostwarGrid;
  /** What a photo shows on its free end wall (postwarKit/endWalls.ts). */
  readEnd?: ReadEnd;
  /** Its street front as a photo shows it. */
  readStreet?: ReadStreet;
  /** Exact opening positions of the active texture, shared with 3D entrance details. */
  openings?: Openings;
  id: string;
  /** Rings of [lng, lat]; outer first, holes after. One polygon per entry. */
  polygons: number[][][][];
  heightM: number;
  minHeightM: number;
  style: FacadeStyle;
  /** The building's real period when the look lays it out as another style (facadeExtras: 19th-century dressing on a bay-look canal layout). */
  period?: FacadeStyle;
  /** Wall-extra ids the monuments register states for this pand (registerRecipe.ts); absent for pands without facts. */
  registerForce?: readonly string[];
  /** The post-1965 housing kit's colours for its forced wall components (postwarKit/kit.ts, `?postwarKit=1`). */
  postwarKit?: { balconyHex: string; pierHex: string;
    /** Round 2 (postwarKit/kit.ts): the read's erker count and plan, and its glazed stairs. Absent: as round 1. */
    erkerCount?: number; erkerPlan?: 'box' | 'canted' | 'round'; stair?: 'glazed-strip' | 'glazed-tower'; stairCount?: number;
    /** Round 2, curved fronts: this facet continues the previous (start) / next (end) facet of a curved run, so a band
     *  runs on through the joint instead of stopping short of it. */
    joinStart?: boolean; joinEnd?: boolean; curved?: boolean;
    /** Round 2b: the bearing of the wall the features were read on (components.ts onReadFace). */
    faceBearing?: number };
  /** Lane WG step 2: a stated band's height (houseSpec/routeAFields.ts), for the band-line components. */
  specBandM?: number;
  /** Route A's field-forced wall parts (houseSpec/routeAFields.ts): every wall dresses them before its dice trim. */
  specFieldsForce?: readonly string[];
  /** A described house (HouseSpec, row, kit wall, modelled front, large tier): `?narrowFacetWindows` leaves its facets plain. */
  described?: boolean;
  /** Lane 1 step e: the only wall extras this building may draw (houseLine/rowFront.ts); absent, all. */
  onlyExtras?: readonly string[];
  /** Nobody lives here (the industrial table's `office`: offices, schools, halls): no part of a home (HOME_EXTRAS). */
  notHome?: boolean;
  /** No living room behind its street windows (look/homeRooms.ts): `notHome`, and the old school blocks. */
  noRooms?: boolean;
  /** A home whose street rooms are grand ones (look/grandHomes.ts). */
  grandRooms?: boolean;
  /** House rows (lane R): the series this building draws (its extras' dice are the series'), and the series' stated
   *  wall dressing (heads per front span, cornice): the extras' `row-heads` and `row-cornice` draw it on the street run. */
  rowSeries?: string;
  rowDress?: { cornice?: string; corniceDress?: import('./houseSpec/row/types.js').RowCorniceDress; heads?: import('./houseLine/rowFront.js').RowHeadsDraw[]; stoop?: { side: 'left' | 'right' | 'centre'; steps?: false; form?: 'straight' | 'side' | 'double'; railing?: true; doorcase?: import('./houseSpec/row/types.js').RowDoorcase }; door?: { side: 'left' | 'right' | 'centre'; index?: number; bays?: number; doorcase?: import('./houseSpec/row/types.js').RowDoorcase }; balcony?: { storeys: number[]; axis: 'centre' | 'all' }; erker?: import('./houseLine/rowFront.js').RowSeriesDraw['erker']; windowShare?: number; mullionShare?: number; glazing?: import('./houseLine/rowFront.js').RowGlazingDraw; floorsM?: number[]; groundWalls?: import('./houseLine/rowFront.js').RowGroundWallDraw[]; basements?: import('./houseLine/rowFront.js').RowBasementDraw[]; warehouseBays?: import('./houseLine/rowFront.js').RowWarehouseBayDraw[]; shopFront?: { frameHex: string; side: 'left' | 'right' | 'centre' } };
  /** The house spec's stoop (threeBuildingFeatures from `specStoop`): facadeExtras draws it typed on the street wall. */
  stoop?: StoopIntent;
  /** A panorama read "no stoop" under `?stoops=1` (canalStoops.ts): the dice stoop components draw nothing. */
  noStoop?: true;
  /** Rows a street photo shows balconies on, ground = 0 ([] = seen, none; houseLine/readFronts.ts). */
  readBalconies?: readonly number[];
  /** Whether a street photo of the row shows bay windows (houseLine/readFronts.ts). Absent: the dice. */
  readBay?: boolean;
  /** Generated flats of 1945-1984 (postwarKit/fronts.ts): what the block's street front carries. */
  postwarFront?: import('./postwarKit/fronts.js').PostwarFront;
  wallHex: string;
  /** The register's (or a spec's) finish, threeBuildingFeatures from `registerFinish`: the record's wall material prior (F1). */
  registerFinish?: 'light' | 'brick';
  /** A bay look's own layers and accent colour; absent means the procedural cells. */
  layers?: { upper: number; ground: number; door: number; /** Another window cell from this upper storey up (1 = the second one), same openings (look/smallPanes.ts). */ high?: { layer: number; from: number } };
  accentHex?: string;
  /** Note 228f57ec: the pand's own shop-cell colour, which a street run longer than HOST_LONG_RUN_M keeps instead of the template front's board (accentHex). */
  blockAccentHex?: string;
  /** Paint of a shop's ground floor (bay looks): tints the shop bays' painted surface instead of the wall colour. */
  groundHex?: string;
  /** A shopfront on the street-level bays (procedural cells; the bay looks choose their own layer). */
  shop?: boolean;
  /** The ground floor is a shopfront (either look): it takes the whole frontage, no house door beside it. */
  shopfront?: boolean;
  /**
   * A signature storefront for a business the map labels: a projecting blade sign and a 3D
   * awning in the business's colour, on the wall nearest its OSM point ([lng, lat]).
   */
  signature?: { at: [number, number]; hex: string };
  /** A supermarket chain's own shopfront (fascia, logo panel, brand word) at its OSM point; replaces the signature. */
  chain?: { at: [number, number]; look: ChainLook };
  /** A shopfront template (lane retail-ground, `?retailGround=1`, retailFront.ts) at its OSM point; replaces the chain fascia. */
  /**
   * Lane shop-band-ground (`?shopRun=1`, shopRun.ts): a shop pand's anchor points [lng, lat] and the quiet ground a run
   * that holds no shop draws instead (its ground layer, ground paint and accent). Absent: every run draws the shop.
   */
  shopRun?: { anchors: Array<[number, number]>; quiet: { ground?: number; groundHex?: string; accentHex?: string } };
  /** A quiet run of a shop pand (quietShopRun): its walls still belong to a shop building. */
  quietOfShop?: true;
  /** Live retail in custom buildings (`?retailBays=1`, retailBays/): the open bays a covering model leaves for the live front. */
  retailBays?: readonly import('./retailBays/types.js').RetailBay[];
  /** Lane 2d-f (`?specRooms`, specRooms.ts): a storefront spec's open shop windows on this pand, a room behind each. */
  specGlass?: { rects: readonly import('./specRooms.js').SpecGlassStamp[]; template: RetailTemplate; word?: string; /** The spec's own glass colour (specRooms.ts SPEC_GLASS_TINT). */ glassHex?: string };
  /** A hotel's name on its house's own ground storey (hotelFront.ts): a plate, no shopfront. */
  hotelName?: { at: [number, number]; word: string; letters?: number; faces?: number };
  retailFront?: { template: RetailTemplate; at: [number, number]; /** How much street wall the shop may fill in a building of several shop addresses (shopFit.ts). */ reachM?: number; /** Every unit of the pand (wholeFront.ts closeGaps). */ unitsAll?: ReadonlyArray<{ template: RetailTemplate; s: [number, number, number, number] }>; /** Read off a photo of this shop (shopPhotoFronts.ts). */ photo?: PhotoPand; /** The homes' street doors (homeDoors.ts). */ homeDoors?: readonly HomeDoorAt[]; /** The shop's own door on a photo (homeDoors.ts placeShopDoor). */ homeShopDoor?: [number, number]; /** A photo shows the shop over the pand's whole street run (homeDoors.ts). */ homeWhole?: boolean; /** Lane shop-interiors (`?modelFronts=1`, modelFronts.ts): a bespoke model covers the pand; its board's foot (m over the ground). */ modelFront?: number; /** The board alone (modelFronts.ts). */ signOnly?: boolean; /** With signOnly: a hotel's name plate (retailFront.ts namePlate). */ plate?: boolean; word?: string; /** Lane shop-tenant-data (`?shopStale=1`): letter `word` on a fixed-word look too. */ ownWord?: boolean; /** Whose window an unlettered bay is (retailFront.ts). */ shopWord?: string; /** The node's nearest open wall carries the front (no street wall near it: retailHosting.ts). */ nearest?: boolean; /** The chain's logo on the logo layer (retailLogos.ts). */ logo?: { layer: number; rect: readonly [number, number, number, number]; aspect: number }; /** The logo layer, for the lettering cell (round 3c). */ letters?: number; /** The measured pui paint (round 4). */ paint?: string; /** Lane retail-r3: the pand's measured board (retailFront.ts RetailFrontInput.board). */ board?: { fascia: string; letters: string }; /** A bike shop's class (round 6, retailBikes.ts). */ bike?: { cls: BikeClass; fleetHex?: string }; /** The pavement before each of a bike shop's walls (bikeRoom.ts). */ bikeRoom?: BikeRoomRow[]; /** Round 7: measured awning colour (measure-awning.ts). */ awning?: string; /** Lane retail-real: the first goods and face layers (retailPages.ts). */ goods?: number; faces?: number; /** Lane retail-r2: the second goods block's layer (retailPages.ts goods2Base). */ goods2?: number; /** Lane shop-variety (default on; `?shopVariety=0` off): the first pane-filler layer (retailPages.ts VARIETY_BASE). */ variety?: number; /** Storefronts 2.0: the first ShopRoomAtlas layer (retailPages.ts shopRoomBase). */ shopRoom?: number; chain?: { fascia: string; letters: string; word: string; /** Lane shopfront-feedback-20261123: the chain's own goods kind. */ goods?: GoodsKind; /** retailChainFront.ts blankChain. */ style?: string }; /** Lane retail-real: lane R's audited window front (span [lng0, lat0, lng1, lat1] on the front line). */ redLight?: { span: [number, number, number, number] } & RedLightFront; /** Round 4: a per-pand frame colour read on a photo. */ frameHex?: string; /** Round 7: the chain's key in BRAND_STYLES (`?retailBrand=1`). */ brand?: string; /** Lane ground-floor (`?groundFloor=1`): the building's ground floor; the shop fills its openings. */ groundFloor?: GroundFloorDraw; /** Lane ground-floor: a held template drawn only for its record, with a neutral fill. */ neutral?: boolean; /** Lane r24-d (farFronts.ts): the coarse tier's far form. */ far?: boolean; /** Lane r25-d (shopSpan.ts): a business over several buildings: the whole run [lng0, lat0, lng1, lat1] on the street line. */ span?: [number, number, number, number]; /** Lane r25-h (spanDoors.ts, `?spanDoors=0`): this member's street door bay on the span line [lng0, lat0, lng1, lat1] and its leaf colour. */ spanDoor?: { at: [number, number, number, number]; hex?: string }; /** Lane r25-h (`?spanEven=0`): the span's one ground storey height, so the fascia runs level. */ spanGround?: number; /** Lane shop-host-fit (`?shopHost=1`, template-units.ts): one unit per business on the pand, its piece of street wall [lng0, lat0, lng1, lat1]; the pand's own row is the unit whose template and word match the front's. */ units?: Array<{ template: RetailTemplate; s: [number, number, number, number]; word?: string; /** Batch 2 (chainUnits): a chain unit's logo cell. */ logo?: { layer: number; rect: readonly [number, number, number, number]; aspect: number }; /** The chain's colours, as the pand row's `chain`. */ chain?: { fascia: string; letters: string; word: string; goods?: GoodsKind }; /** Lane fsq-units-20261212: an FSQ add's own unit, drawn beside the pand's row like a chain unit. */ beside?: boolean }>; /** Lane shop-host-fit (`?shopHost=1`): the pand's measured pui paint, dark or on a chain included, for its host front. */ measuredPaint?: string; /** Lane chain-fronts-specs-20261212 (storefrontSpecFit.ts): a business beside a storefront spec on its pand, drawn over exactly its own unit. */ besideSpec?: boolean; /** `shopHost`: the units drawn beside this pand's own front ([lng0, lat0, lng1, lat1] each): its corner moves keep off them (groundFloor/unitClear.ts). */ unitsBeside?: Array<[number, number, number, number]>; /** `shopHost` (David 2026-12-17): a unit drawn beside the pand's own business keeps to its own unit, else draws nothing. */ unitOwn?: boolean; /** Batch 2 (cornerMeet.ts): run to the corner at the point's end ('near'), or both ends of a chamfer piece ('both'). */ meet?: 'near' | 'both'; /** Live retail in a raised bay (retailBays/mesh.ts): the bay's floor over the pavement (RetailFrontInput.sillM). */ tall?: boolean; bayHead?: boolean; sillM?: number; /** RetailFrontInput.paveDropM. */ paveDropM?: number; /** Live retail beside a sign bay (RetailFrontInput.signBay). */ signBay?: import('./retailBays/signBay.js').SignBayIn; /** A bay piece: the narrowest front that draws (RetailFrontInput.minSpanM). */ minSpanM?: number; /** Lane bay-tenants (retailBays/mesh.ts quietFront): a multi-bay business's window bay, unlettered and doorless; its key varies the window's seed. */ bayWindow?: string; /** A bay without a street door of its own that still letters its sign (retailBays/mesh.ts). */ noDoor?: true; /** cornerMeet.ts cornerBoardOf. */ plainBoard?: true; /** How the photo divides the bay's glass (retailBays/types.ts). */ glass?: import('./retailBays/types.js').BayGlass; /** Another bay of the shop has its sign (retailBays/mesh.ts quietFront). */ quietSign?: boolean; /** Lane bay-tenants: the model bay a piece fills (RetailFrontInput.bayAt). */ bayAt?: number; /** Lane bay-tenants (RetailBay.clearM): another model's wall stands this close behind the bay; under ROOM_MIN_DEPTH_M no 3D room is cut, the glass shows the shop's pane. */ bayClearM?: number };
  /** Draw the facade extras (hoist beams, stoops, balconies, bikes, roof terraces): facadeExtras.ts. */
  extras?: boolean;
  /** Texture layer for bare wall: gable faces, chimneys, cornices. */
  plainLayer?: number;
  /** Bare walls only (a church): every row uses the plain layer and there are no doors. */
  plainWalls?: boolean;
  /** Occupied arch-infill unit under a rail viaduct (no projecting cornice, no side-wall windows). */
  underViaduct?: boolean;
  /** No facade at all (a shed, a landmark part, a building with no style): one plain quad per wall. */
  bare?: boolean;
  /** One door only, on the street wall nearest a street (utilityKiosk.ts). */
  oneDoor?: boolean;
  /** A street annex (gardenSheds.ts streetAnnexParent): its door or garage doors drawn as geometry on its one door
   *  wall (annexDoors.ts), over plain wall cells. */
  annexDoor?: boolean;
  /**
   * The mesh owns this building's top: walls run to the full height (no MapLibre
   * cornice band) and a flat roof gets a lid in this colour on the flat layer.
   * Without it, MapLibre drew band and lid as separate extrusions that hung in
   * mid-air whenever the walls were rebuilt (user report 2026-10-02).
   */
  lid?: { hex: string; flatLayer: number; /** The lid's own surface layer (roofs/flatRoofSurface.ts, `?flatRoofSurface`); absent: the flat layer. */ surfaceLayer?: number };
  /**
   * A real flat roof's surface (lane R5-E, roofs/flatRoofSurface.ts, `?flatRoofSurface`): `lip` a parapet lip of wall
   * colour around the lid, `box` a generic lift-house box at the stair core (no measured furniture). Absent: neither.
   */
  flatRoof?: { lip: boolean; box: boolean; /** Roof area (m²): the chunk's surface budget goes to the largest roofs first. */ areaM2?: number; /** The coarse tier (and the baked shell): no measured furniture, the coarse budget. */ coarse?: boolean };
  /** Overrides the per-building rhythm jitter (large tier: civic storeys, one entrance per run). */
  layoutScale?: LayoutScale;
  /** Design units (`?designUnits=1`): the segment seed every per-building dice here hashes on instead of `id`, and the
   *  member's slice of the segment frontage (m from its left end), on which its street run's bays are laid out. */
  seed?: string;
  /** Runs (`?wallRuns=1`, look/wallFamilies.ts): the pand's run seed. Set only with the flag on; the wall tone then varies
   *  ±3 % per house on the run's own ±6 % (wallToneJitter). Absent: ±10 % per house, as before. */
  wallRun?: string;
  designSlice?: { fromM: number; toM: number; moduleM: number };
  /** Design units: this member's window columns (era prior or read); the mesher fits them like a stated count. */
  designBays?: number;
  /** Design units: the segment's window pitch (m), for a member run that is not its slice. */
  designPitchM?: number;
  /** One design per run (`?runDesign=1`, look/runDesign.ts): the run seed this undescribed house draws its storey and ground
   *  scale and its crown extras from. Absent (flag off, no run, a described house): its own dice, as before. */
  runDesign?: string;
  /** `?runDesign=groups` (look/runDesign.ts designGroupOf): the seeded design group inside the run; its factor on the run's
   *  storey and ground scale and its crown extras. Unset in `?runDesign=1` (the run is the group) and for a group of one. */
  runGroup?: string;
  /** `?runDesign=houses` (look/runDesign.ts runHouseSeedOf): the run seed this house takes its storey and ground scale from,
   *  times its own factor; crown, roof and everything else stay its own. */
  runHouse?: string;
  /** A house of the run is described (genericFacades.ts constructionYearEnricher `wallRunStated`): no diced floor bands on this one. */
  runStated?: true;
  /** A buurt profile's storey-pitch scale (buurtProfiles/profiles.ts `storeyScaleOf`), applied on top of the per-building jitter; absent = 1. */
  storeyScale?: number;
  /** A plain band this tall between the top window row and the wall top (large tier). */
  parapetM?: number;
  /** A real roof for this building; its walls already stop at the eaves. */
  /** `lowPoly`: a shell's roof (threeBuildingFeatures.ts shellRoofPlan): no street crown, no street-facing gable ends. */
  roof?: { plan: RoofPlan; layers: { slope: number; plain: number; dormer: number }; roofHex: string; dims: RoofDims; lowPoly?: boolean };
  /**
   * Roof furniture measured from the orthophoto (roof-facts sidecar, roofs/roofFurniture.ts): drawn in
   * the extras chunk on a flat roof instead of the guessed roof extras. Offsets are from the outline's first vertex.
   */
  measuredRoof?: { furniture: readonly FurnitureItem[]; terrace: boolean };
  /** A garden room's glass front, joints and overhanging lid (gardenRooms.ts): flat colour, walls chunk only. */
  gardenRoom?: { tris: readonly FlatTri[] };
  /** A shop in a viaduct's arch (archUnits.ts): the glazed bay on the viaduct's face, walls chunk only. Ends in lng/lat. */
  archUnit?: ArchUnitRow;
  /** The other units under that viaduct (viaductFronts.ts): their open sides, ends in lng/lat; the tenant's room and name. */
  viaductFronts?: { fronts: ViaductFront[]; tenant?: { template: string; word?: string }; name?: string; letters?: number };
  /** The contemporary family steps this building's top storey back (contemporaryFamily.ts; threeBuildingFeatures.ts withSetbackCrown). */
  setbackCrown?: boolean;
  /**
   * The pand this part belongs to when it is drawn as a building of its own (a set-back crown, `<id>:setback`): its
   * vertices join the owner's range, so hiding, ghosting, highlighting, picking and the ground lift that address the
   * pand id reach the part too (feedback 09e7bce0: a landmark's suppressed pand left its glass crown floating).
   */
  rangeOwner?: string;
  /** The pand this piece is cut from (roofPartsMesh.ts): its dice roll on that id, so every piece is dressed as the one
   *  building. Not `seed`, which names a series shared with other houses and switches the terrace's bands off. */
  partOf?: string;
  /** The whole pand's plan (m2) on a piece of it, so that every piece is laid out as that one building. */
  planM2?: number;
  /** The industrial kit (industrial/industrialKit.ts): bare cladding walls at its own cell width, plus its bands, doors and tank parts. */
  industrial?: IndustrialMeshSpec;
};

export type Origin = { lng: number; lat: number };
export type VertexRange = { id: string; start: number; count: number };

export type Chunk = {
  /** Exact identities whose source wall opening was successfully installed. */
  hostOpeningIds?: readonly string[];
  positions: Float32Array;
  uvs: Float32Array;
  /** Texture-array layer, one byte per vertex. */
  layers: Uint8Array;
  /** RGB wall tint (colour x per-building tone); alpha is the directional shade. */
  tints: Uint8Array;
  /** RGBA accent colour (door leaf, shutters, awnings) for the bay looks; white otherwise. */
  accents: Uint8Array;
  indices: Uint32Array;
  /**
   * Thin-element fade and owner class (look/thinFade.ts, lane R3-A #230), two bytes per vertex: the triangle's
   * cross-section in cm (0 = not thin) and its THIN_CLASS. buildChunk only; absent on kit, boat and shell-stream chunks.
   */
  thin?: Uint8Array;
  ranges: VertexRange[];
  /** `?roomKit=1`: the shop rooms the shared kit draws behind this chunk's walls (roomKit/slots.ts). */
  kitRooms?: readonly import('./roomKit/slots.js').KitRoom[];
  vertexCount: number;
  quadCount: number;
  wallCount: number;
  buildingCount: number;
  /**
   * Triangles per content kind, for the GPU-load breakdown (CANAL-RECALL-7): `upper` storeys,
   * `ground`/`door` ground-floor pieces, `frontage-wall`, `parapet`, `roof-*` parts, `lid`,
   * `frontage` relief and `extras`. Display-only; the buffers are the same with or without it.
   */
  kinds?: Record<string, number>;
  /**
   * F1 record mode (`ChunkOptions.facadeRecord`, issue #380): per vertex the wall metres (u along the run from its left
   * end seen from outside, v above the pand's wall base, the run's length), the record index (the building's range
   * index in this chunk) and the wall kind (world/shellMesh.ts WALL_KINDS), plus each building's record input in range
   * order. The legacy look arrays (uvs, layers, tints, accents, thin) are zero in a record chunk.
   */
  record?: { walls: Float32Array; recs: Uint16Array; wallKinds: Uint8Array; inputs: FacadeRecordInput[] };
};

/**
 * `facadeRecord` (F1, #380; docs/plans/facade-f1-design-20261112.md §2): walls mode only. One quad per visible wall plane
 * from the wall base to its top in wall metres, no cornice/trim/frontage strips (the record draws them), roofs and lids
 * kept as kind 7, gable plates and dormer faces as the crown field (kind 6). `specFor` hands the packer a pand's resolved
 * spec (the extract's d/x/s). Absent, buildChunk is byte-identical to before F1.
 */
export type ChunkOptions = { facadeRecord?: boolean; specFor?: (id: string) => FacadeSpecInput | undefined; /** `?cellRoomCells` (shopCellRooms.ts): a cellRooms chunk builds only the cells whose glass centre is in this z20 tile. */ cellTile?: string; /** Rooms / cellRooms chunks (roomLayout.ts): buildings present only so the stores' facades lay out as in their walls chunk; they draw nothing and own no range. */ layoutOnly?: ReadonlySet<string> };
/**
 * F1 S6d: the record's wall finish when the spec states none (the spec's palette.wallMaterial still wins in the packer):
 * the register's finish (registerRecipe.ts: plaster/stone/painted read 'light', brick 'brick') at Src 1, else unset (brick).
 * The period family was measured and left out: on F4's photo-labelled pands the bay preset's smooth modern wall said
 * render on 7, right on 1, while 6 were brick. The register said render or brick on 3 and was right on 3.
 */
export function recordWallMaterial(b: Pick<MeshBuilding, 'registerFinish'>): { wallMaterial?: string; wallMaterialSrc?: 1 } {
  if (b.registerFinish === 'light') return { wallMaterial: 'stucco', wallMaterialSrc: 1 };
  if (b.registerFinish === 'brick') return { wallMaterial: 'brick', wallMaterialSrc: 1 };
  return {};
}
const REC_KIND = { front: 0, side: 1, rear: 2, party: 3, strip: 4, chamfer: 5, crown: 6, roof: 7 } as const;

const M_PER_DEG_LAT = 110_540;
const mPerDegLng = (lat: number) => 111_320 * Math.cos(lat * Math.PI / 180);

/** Top of the facade (and bottom of the plain cornice band above it). */
export const facadeTopM = (wallTopM: number) => wallTopM - FACADE_CORNICE_M;

/**
 * The wall top MapLibre's plain layer uses (`wallTopHeightExpression`):
 * pyramidal and tagged-tip roofs end the wall at their eaves. Ported to
 * plain code so the mesh stops where the extrusion does; the check script
 * evaluates the real expression on the same properties to prove it.
 */
export function wallTopHeightM(p: Record<string, unknown>): number {
  const own = plainWallTopM(p), low = typeof p.modelWallM === 'number' ? (Number(p.minHeight) || 0) + p.modelWallM : Infinity;
  // A building model stands here and its wall is lower: the plain body, which is not drawn, must not hide the side wall of
  // the house next to it above that (buildingTypes/modelHeights.ts). Under half a metre there is no gap to see.
  return low < own - 0.5 ? low : own;
}
function plainWallTopM(p: Record<string, unknown>): number {
  const num = (v: unknown, fallback: number) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);
  const height = num(p.height, 5), minHeight = num(p.minHeight, 0);
  const exposed = height - minHeight;
  const inventedTip = Math.max(3, Math.min(12, 0.35 * exposed));
  const tagged = num(p.roofHeight, 0);
  const pyramidalTip = tagged > 0 ? tagged : inventedTip;
  const eaves = (tip: number) => Math.max(minHeight, height - tip);
  if (typeof p.roofEavesHeightM === 'number' && p.roofEavesHeightM > 0) return Math.min(height, p.roofEavesHeightM);
  if (p.roofShape === 'pyramidal') return eaves(pyramidalTip);
  const flatOrUntagged = p.roofShape === undefined || p.roofShape === '' || p.roofShape === 'flat';
  const hasRoofColour = p.roofColour !== undefined && p.roofColour !== null;
  const distinct = hasRoofColour && !(p.colour !== undefined && p.colour !== null && p.roofColour === p.colour);
  if (tagged > 0 && flatOrUntagged && distinct) return eaves(tagged);
  return height;
}

/**
 * Lane PR1: a street run's structure-prior grid (houseSpec/structurePrior.ts) as a HouseSpec count, for a building the
 * decorator gave a prior (meshBuildingFor; `?structurePrior=0` off, columns by default, storeys with `=storeys|all`) and no street-appearance recipe: the guessed window
 * columns and storeys go through the same fit as a stated count (frontageLayoutScale, axisUnitPlan; storeys by the
 * nearest fit). Undefined without a prior, on a two-front corner, off the street or above the ground.
 */
/** How far (m) a street run may differ from its design-unit slice and still take the segment's bay grid. */
export const DESIGN_SLICE_TOL = { minM: 1.5, share: 0.2 } as const;
/** The run's layout scale with its bay pitch set so layoutRun draws the slice's share of the segment grid (sliceBays). */
export function designRunScale<S extends { bay: number }>(slice: { fromM: number; toM: number; moduleM: number }, runLenM: number, nominalBayM: number, scale: S): S {
  const len = slice.toM - slice.fromM;
  if (!(runLenM > 0) || Math.abs(runLenM - len) > Math.max(DESIGN_SLICE_TOL.minM, DESIGN_SLICE_TOL.share * len)) return scale;
  const bays = sliceBays(slice.fromM, slice.toM, segmentBayM(slice.moduleM, nominalBayM * scale.bay));
  return { ...scale, bay: runLenM / bays / nominalBayM };
}
/** layoutRun's seed (storey cell variants, door place): per pand and wall; a design-unit member's street front takes its
 *  segment's, so every plot of a segment repeats one storey pattern and door place (one design per segment). */
function runSeed(b: MeshBuilding, first: { x0: number; y0: number }, streetRun: boolean): number {
  return b.designSlice && b.seed && streetRun ? hash01(`${b.seed}:front`) : hash01(`${b.partOf ?? b.id}:${edgeKey(first.x0, first.y0)}`);
}
function priorBays(b: MeshBuilding, streetRun: boolean, corner: boolean, base: number, exposedM: number, widthM: number): FrontageBays | undefined {
  // Design units (`?designUnits=1`): a pre-1920 member's window columns (its read, else the era prior by plot width) go
  // through the same fit as a stated count, on its own front; a run that is not the member's slice keeps the style.
  if (b.designBays && streetRun && !b.recipe && base < 0.5) {
    const len = b.designSlice ? b.designSlice.toM - b.designSlice.fromM : widthM;
    const matches = Math.abs(widthM - len) <= Math.max(DESIGN_SLICE_TOL.minM, DESIGN_SLICE_TOL.share * len);
    const bays = matches ? b.designBays : b.designPitchM ? Math.max(1, Math.round(widthM / b.designPitchM)) : 0;
    // exact (as a house-row series' count): the 1.2 m axis floor, not MIN_COLUMN_M, so 1.7 m Ring pitches survive the fit.
    if (bays) return { bays, exact: true, axesPerCell: b.openings?.upper?.axes.length ?? 1 };
  }
  // Generated housing of 1945-1984: its block's window pitch, and storeys of one height unless a shop is under them.
  if (b.postwarGrid && !b.recipe && base < 0.5) {
    const storeys = postwarStoreys(exposedM);
    return { bays: postwarColumns(widthM, b.postwarGrid.pitchM), exact: true, axesPerCell: b.openings?.upper?.axes.length ?? 1, ...(storeys > 1 ? { storeys, exposedM, fit: 'nearest' as const, ...(b.shopfront || b.shop ? {} : { groundM: exposedM / storeys }) } : {}) };
  }
  // Off for a corner with two street fronts (a guess fitted on one-front houses), a recipe front, a back or raised run.
  if (!b.structurePrior || b.recipe || !streetRun || base >= 0.5) return undefined;
  const axesPerCell = b.openings?.upper?.axes.length ?? 1;
  // `?eraWindows`: a front with no read house to copy (a corner, a plot wider or narrower than any read) takes the
  // period's measured window pitch, not the style's nominal bay (2.2-2.5 m an axis). So does one whose copied count would
  // stretch the windows: the Bestseller corner's 16 m front took four columns, 4 m apart, from a narrower house.
  const era = (read?: number): FrontageBays | undefined => { const n = eraWindowsOn() ? eraColumns(b.style, widthM, read) : null; return n ? { bays: n, axesPerCell } : read ? { bays: read, axesPerCell } : undefined; };
  if (corner) return era();
  const g = structureGuess({ ...b.structurePrior, exposedM, widthM });
  // The storey count only with `?structurePrior=storeys|all` (held by default, the PR1 ruling).
  const storeys = g?.storeys && g.storeys >= 2 && structurePriorStoreys() ? g.storeys : null;
  if (!g || (!g.columns && !storeys)) return era();
  return { ...era(g.columns ?? undefined), axesPerCell, ...(storeys ? { storeys, exposedM, fit: 'nearest' as const } : {}) };
}
/** Which of a style's looks a building wears (shared with the roof plan so gable faces match the walls). */
/**
 * A measuring hook (house:preview's measure.json `layout`, lane H11): when set, each laid-out wall run reports its
 * storey grid (upper storeys over the ground storey) and drawn window columns. Unset in the game: no cost.
 */
export type LayoutProbeRun = { storeys: number; groundM: number; storeyM: number; bays: number; street: boolean; lengthM: number; base: number;
  /** Lane PR1 (structure priors): the layout style, window axes per cell, whether a street-appearance recipe or a
   *  HouseSpec / structure prior fitted the run, and the exposed height the grid was laid on. */
  style?: FacadeStyle; axes?: number; recipe?: boolean; fit?: 'spec' | 'prior' | null; exposedM?: number;
  /** The run's ends as seen from outside, left first, the way it looks (chunk metres), its top, and how far off its street is. */
  wall?: { left: [number, number]; right: [number, number]; topM: number; bearingDeg: number; streetM: number } };
/** Lane shop-band-ground census (scripts/retail-ground/shop-run-census.ts): each shop pand's run decision, walls mode only. */
/** Note 228f57ec census (scripts/retail-ground/block-accent-census.ts): each run that takes the pand's own colour. */
export const blockAccentProbe: { sink?: (id: string, runM: number, street: boolean) => void } = {};
/** Census hook (scripts/feedback/extras-census.ts, feedback cause 1): per template-front pand and mode, what of the house
 *  still draws inside the store's run: ground/door cells (m of wall), its trim and decal triangles, its extras triangles. */
/** A model front's board stands this far out from the BAG wall line (m), in front of the model's own face. */
export const MODEL_FRONT_OUT_M = 0.25;
export const MODEL_FRONT_MAX_M = 6;
/** Stone accents census (`?stoneAccents=1`, look/stoneAccents.ts): extras triangles each building drew and how many the remap recoloured. */
export const stoneAccentProbe: { sink?: (id: string, tris: number, changed: number, warm: number) => void } = {};
export const frontGroundProbe: { sink?: (id: string, mode: string, got: { storeM: number; cellsM: number; decals: number; extras: number }) => void; wrap?: (id: string, filledAsIs: boolean, chamferM: number) => void; /** shopCellRooms.ts cellCutPanes census: per ground quad, whole panes, panes drawn, metres of glass the cut panes add. */ cells?: (id: string, whole: number, drawn: number, addedM: number) => void } = {};
/** Lane storefront-20261217 audit hook (scripts/storefronts/front-fit-audit.ts): each front a pand draws, with the run
 *  frame it was built on, its stretch [s0, s1] of the run (run length L), the face it must cover (z0..z1) and its tris. */
export type FrontProbeRec = { /** The shop's door and its kind; without one, why (scripts/shop-doors/census.ts). */ door?: { a0: number; a1: number; kind: string }; door0?: string; name?: string; /** homeDoors.ts: the homes' doors the data holds, those on this wall, and the bays drawn (scripts/retail-ground/home-door-fit.ts). */ home?: { want: number; here: number; bays: Array<[number, number]>; wall: Array<[number, number]>; /** Drawn in a wall without a front. */ alone?: number; wrapOk: boolean; corner: boolean }; id: string; path: 'template' | 'groundFloor'; template?: string; /** Window bays with a 3D room. */ rooms?: number; /** The near-room tier it was built for. */ tier?: 'walls' | 'rooms'; e: { x0: number; y0: number; ux: number; uy: number; nx: number; ny: number }; L: number; s0: number; s1: number; z0: number; z1: number; tris: readonly SignTri[]; /** The wall cut behind it, in the run's metres. */ cuts: Array<{ a0: number; a1: number; z0: number; z1: number }>; /** The run's pieces: metres along it and how far each stands back of the front line. */ parts: Array<{ t0: number; t1: number; backM: number }>; /** Jogs of a stepped room bay cut away with it. */ jogsCut?: number; /** A span member's ends joined to the next member's front (its board runs on). */ joins?: [boolean, boolean] };
function probeCuts(parts: ReadonlyArray<{ e: Edge; t0: number }>, cuts: ReadonlyArray<{ e: Edge; cut: { a0: number; a1: number; z0: number; z1: number } }>): FrontProbeRec['cuts'] {
  return cuts.flatMap(({ e, cut }) => { const p = parts.find(q => q.e === e); return p ? [{ a0: p.t0 + cut.a0 * e.len, a1: p.t0 + cut.a1 * e.len, z0: cut.z0, z1: cut.z1 }] : []; });
}
export const frontProbe: { sink?: (r: FrontProbeRec) => void } = {};
export const shopRunProbe: { sink?: (id: string, keep: readonly boolean[], runs: ReadonlyArray<{ lenM: number; street: boolean; /** The run's longest wall: its middle [lng, lat] and outward bearing (deg). */ mid: [number, number]; bearing: number; /** The run's walls in local metres (diagnostics). */ segs?: ReadonlyArray<readonly [number, number, number, number]> }>, anchors: number, /** The anchors in the same local metres. */ points?: ReadonlyArray<readonly [number, number]>) => void } = {};
/** Census hook (wholeFront.ts): the metres past a block's front drawn as the homes' wall. */
export const homeGroundProbe: { sink?: (id: string, lenM: number) => void } = {};
export const layoutProbe: { sink?: (id: string, run: LayoutProbeRun) => void } = {};
/** Census hook (lane F): each wall facet that draws plain wall because it cannot hold a window (windowlessFacet). */
/** Reports every end wall drawn (postwarKit/endWalls.ts), for the census. */
export const endWallProbe: { sink?: (id: string, lenM: number, look: EndLook, wall: { /** The wall's ends as seen from outside, left first (chunk metres). */ left: [number, number]; right: [number, number]; topM: number }) => void } = {};
export const windowlessProbe: { sink?: (id: string, lenM: number, street: boolean, info?: { startM: number; bayM: number; row: OpeningRow; layer: number }) => void } = {};
/** Census hook (`?curvedFronts`, on by default): a narrow facet of a curve that keeps the run's grid instead of plain wall, with the
 *  windows of the upper row that land on it. */
/** Census hook (`?narrowFacetWindows`): a facet windowlessFacet blanks that draws one fitted window instead (its branch). */
export const narrowFacetProbe: { sink?: (id: string, lenM: number, street: boolean, fit: NarrowFacetFit) => void; /** A fit left plain: a neighbour's box cuts the facet. */ held?: (id: string, lenM: number) => void } = {};
/** Census hook (scripts/terraces/doors.ts): every street door the walls draw, its middle in chunk metres, the wall's outward
 *  normal and the opening's width. A cell's door reports a metre: the leaf is painted inside its bay. */
export const doorProbe: { sink?: (d: { id: string; x: number; y: number; nx: number; ny: number; widthM: number }) => void } = {};
const probeDoor = (id: string, e: Edge, a0: number, a1: number, widthM = Math.abs(a1 - a0) * e.len) => {
  const t = (a0 + a1) / 2; doorProbe.sink?.({ id, x: e.x0 + (e.x1 - e.x0) * t, y: e.y0 + (e.y1 - e.y0) * t, nx: e.nx, ny: e.ny, widthM });
};
export const curvedFacetProbe: { sink?: (id: string, lenM: number, street: boolean, windows: number) => void } = {};
export const lookVariant = (id: string) => Math.floor(hash01(`${id}:look`) * CELL_VARIANTS);

function hash01(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) / 4294967296;
}

const parseHex = (hex: string): [number, number, number] => {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return [200, 190, 175];
  const v = parseInt(m[1], 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
};

/**
 * Plain wall from `z0` to `z1` over a whole edge, at the brick's own size (5 m a cell along, 3 m up, as every other plain
 * piece). One cell was stretched over the whole height and squeezed into the edge's length: on the 0.2-1 m corners and
 * jogs between two shops the brick smeared into wood grain (David 2026-12-22, Kalverstraat beside Captain Candy and
 * Timberland: 0.34 m a cell along, 9.3 m up).
 */
export const plainWallUv = (lenM: number, z0: number, z1: number) => ({ u0: 0, u1: lenM / 5, v0: 0, v1: (z1 - z0) / 3 });
/** Puts a plain quad's brick back to scale when it is off by more than half; closer ones keep the cell grid of their row. */
export function unsmear(q: { e: { len: number }; along0: number; along1: number; z0: number; z1: number; u0: number; u1: number; v0?: number; v1: number }): void {
  const u = Math.abs(q.u1 - q.u0) * 5 / Math.max(1e-6, (q.along1 - q.along0) * q.e.len), v = Math.abs(q.v1 - (q.v0 ?? 0)) * 3 / Math.max(1e-6, q.z1 - q.z0);
  if (u / v < 1.5 && v / u < 1.5) return;
  q.u0 = q.along0 * q.e.len / 5; q.u1 = q.along1 * q.e.len / 5; q.v0 = q.z0 / 3; q.v1 = q.z1 / 3;
}

/** The baked shade under the rig's sun (rendererShared/lightRig.ts): walls facing the sun read lighter. */
export function wallShade(nx: number, ny: number): number {
  return bakedWallShade(nx, ny);
}

type Edge = { x0: number; y0: number; x1: number; y1: number; len: number; nx: number; ny: number; hole: boolean };

function ringEdges(ring: number[][], origin: Origin, hole: boolean): Edge[] {
  const kx = mPerDegLng(origin.lat);
  const pts = ring.map(([lng, lat]) => [(lng - origin.lng) * kx, (lat - origin.lat) * M_PER_DEG_LAT]);
  // GeoJSON closes the ring; drop the repeat.
  if (pts.length > 1 && pts[0][0] === pts[pts.length - 1][0] && pts[0][1] === pts[pts.length - 1][1]) pts.pop();
  if (pts.length < 3) return [];
  let area2 = 0;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) area2 += pts[j][0] * pts[i][1] - pts[i][0] * pts[j][1];
  // The solid must lie on the left of travel for an outer ring (CCW), and on
  // the left of travel for a hole too once the hole runs clockwise.
  const wantCcw = !hole;
  if ((area2 > 0) !== wantCcw) pts.reverse();
  const edges: Edge[] = [];
  for (let i = 0; i < pts.length; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length];
    const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy);
    if (len < 1e-6) continue;
    // Outward from the solid is the right-hand side of travel.
    edges.push({ x0, y0, x1, y1, len, nx: dy / len, ny: -dx / len, hole });
  }
  return edges;
}

type LidMesh = { xy: number[]; index: number[] };
/** An upward face's shade under the fixed light (matches the roof shading formula for n = up). */
const LID_SHADE = BAKED_LID_SHADE;
/** A raised part's underside (a soffit, lit only by the bounce): darker than any wall. */
const UNDERSIDE_SHADE = 0.55;
/** A part starting this high or more gets an underside (a part on a 0.3 m plinth step is not seen from below). */
export const PART_UNDERSIDE_MIN_M = 2;
/** `?partUndersides=0` (env PART_UNDERSIDES=0; in a worker only where the page forwards it): raised parts stay open below. Default on. */
export function partUndersidesOn(): boolean {
  const g = globalThis as { __canalRecallPartUndersides?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallPartUndersides === 'boolean') return g.__canalRecallPartUndersides;
  const q = g.location?.search ? /[?&]partUndersides=([01])\b/.exec(g.location.search)?.[1] : undefined;
  return (q ?? g.process?.env?.PART_UNDERSIDES) !== '0';
}

/** A flat lid over every polygon (courtyards kept open) at the wall top, as shared vertices plus earcut indices facing up. */
function lidMesh(b: MeshBuilding, origin: Origin): LidMesh | null {
  const kx = mPerDegLng(origin.lat), xy: number[] = [], index: number[] = [];
  for (const polygon of b.polygons) {
    const flat: number[] = [], holes: number[] = [];
    for (const [i, ring] of polygon.entries()) {
      const pts = ring.length > 1 && ring[0][0] === ring[ring.length - 1][0] && ring[0][1] === ring[ring.length - 1][1] ? ring.slice(0, -1) : ring;
      if (pts.length < 3) { if (i === 0) break; continue; }
      if (i > 0) holes.push(flat.length / 2);
      for (const [lng, lat] of pts) flat.push((lng - origin.lng) * kx, (lat - origin.lat) * M_PER_DEG_LAT);
    }
    if (flat.length < 6) continue;
    const offset = xy.length / 2, tri = earcut(flat, holes.length ? holes : undefined, 2);
    for (let i = 0; i < tri.length; i += 3) {
      const [a, c, d] = [tri[i], tri[i + 1], tri[i + 2]];
      const cross = (flat[c * 2] - flat[a * 2]) * (flat[d * 2 + 1] - flat[a * 2 + 1]) - (flat[c * 2 + 1] - flat[a * 2 + 1]) * (flat[d * 2] - flat[a * 2]);
      // Counter-clockwise from above, so the face points up.
      if (cross >= 0) index.push(offset + a, offset + c, offset + d); else index.push(offset + a, offset + d, offset + c);
    }
    xy.push(...flat);
  }
  return index.length ? { xy, index } : null;
}

/** `lit`: lit signage (a chain's fascia and lettering), barely dimmed on a wall facing away from the sun. */
type SignTri = { p: [number, number, number][]; hex: string; n: [number, number, number]; lit?: boolean; texture?: 'glass-block'; uv?: [number,number][]; layer?: number; accentHex?: string; ao?: number; prim?: FlatTri['prim']; /** The near-room tier (retailFront.ts FrontTri.tag). */ tag?: 'pane' | 'room' | 'cellpane' | 'cellroom' | 'front' | 'bay'; /** `?cellRoomCells` (shopCellRooms.ts): a cell pane's z20 tile. */ paneTile?: string };

/** One flat quad (corners in order) as two triangles wound to face `n`. */
function faceTris(q: [number, number, number][], n: [number, number, number], hex: string, out: SignTri[]) {
  const [A, B, C, D] = q, cr = (u: number[], w: number[]) => [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
  const c = cr([B[0] - A[0], B[1] - A[1], B[2] - A[2]], [C[0] - A[0], C[1] - A[1], C[2] - A[2]]);
  const flip = c[0] * n[0] + c[1] * n[1] + c[2] * n[2] < 0;
  out.push({ p: flip ? [A, C, B] : [A, B, C], hex, n }, { p: flip ? [A, D, C] : [A, C, D], hex, n });
}

/** Box faces (no bottom unless asked) with outward normals; frame: x along the wall, y outward, z up. */
function boxTris(e: { x0: number; y0: number; ux: number; uy: number; nx: number; ny: number }, a0: number, a1: number, o0: number, o1: number, z0: number, z1: number, hex: string, out: SignTri[], bottom = false) {
  const P = (a: number, o: number, z: number): [number, number, number] => [e.x0 + e.ux * a + e.nx * o, e.y0 + e.uy * a + e.ny * o, z];
  const face = (q: [number, number, number][], n: [number, number, number]) => faceTris(q, n, hex, out);
  const N = (a: number, o: number, z: number): [number, number, number] => [e.ux * a + e.nx * o, e.uy * a + e.ny * o, z];
  face([P(a0, o1, z0), P(a1, o1, z0), P(a1, o1, z1), P(a0, o1, z1)], N(0, 1, 0));
  face([P(a0, o0, z0), P(a1, o0, z0), P(a1, o0, z1), P(a0, o0, z1)], N(0, -1, 0));
  face([P(a0, o0, z0), P(a0, o1, z0), P(a0, o1, z1), P(a0, o0, z1)], N(-1, 0, 0));
  face([P(a1, o0, z0), P(a1, o1, z0), P(a1, o1, z1), P(a1, o0, z1)], N(1, 0, 0));
  face([P(a0, o0, z1), P(a1, o0, z1), P(a1, o1, z1), P(a0, o1, z1)], [0, 0, 1]);
  if (bottom) face([P(a0, o0, z0), P(a1, o0, z0), P(a1, o1, z0), P(a0, o1, z0)], [0, 0, -1]);
}

/** Lane shop-band-ground (shopRun.ts): a shop pand's run that holds no shop, drawn as the pand would with no shop. */
function quietShopRun(b: MeshBuilding): MeshBuilding {
  const q = b.shopRun!.quiet;
  return { ...b, shop: false, shopfront: false, quietOfShop: true, retailFront: undefined, groundHex: q.groundHex, ...(q.accentHex ? { accentHex: q.accentHex } : {}), layers: b.layers && q.ground !== undefined ? { ...b.layers, ground: q.ground } : b.layers, shopRun: undefined };
}

/**
 * A signature storefront (shopSignature.ts): a sloped canvas awning hung from the ground storey's head on the exposed
 * street wall nearest the business's point, stopping short of a turning neighbour wall, and a blade sign above it, both
 * in the business's colour, so the label on the map and the building on the street match.
 */
function signatureTris(sig: { at: [number, number]; hex: string }, street: readonly Edge[], exposed: readonly Edge[], edges: readonly Edge[], base: number, groundM: number, origin: Origin): SignTri[] {
  const kx = mPerDegLng(origin.lat), px = (sig.at[0] - origin.lng) * kx, py = (sig.at[1] - origin.lat) * M_PER_DEG_LAT;
  const wall = signatureWall(px, py, street, exposed, edges);
  if (!wall) return [];
  const out: SignTri[] = [];
  for (const { q, n, hex } of signatureQuads(px, py, wall, edges, base, groundM, sig.hex)) faceTris(q, n, hex, out);
  return out;
}

/**
 * A supermarket chain's shopfront on the street wall nearest its OSM point: a fascia board in
 * the chain's colour across the frontage (at most 24 m of a long block) just under the first
 * floor, a square logo panel with its inner mark at the end nearest the entrance point, and the
 * brand word in blocky capitals on the board. Walls run CCW with the outward normal on the
 * right of travel, so increasing distance along the wall reads left to right from the street.
 */
export function chainFrontTris(chain: NonNullable<MeshBuilding['chain']>, candidates: readonly Edge[], base: number, groundM: number, origin: Origin): SignTri[] {
  const kx = mPerDegLng(origin.lat), px = (chain.at[0] - origin.lng) * kx, py = (chain.at[1] - origin.lat) * M_PER_DEG_LAT;
  let best: Edge | null = null, bestD = Infinity;
  for (const e of candidates) {
    if (e.hole || e.len < 2.5) continue;
    const dx = e.x1 - e.x0, dy = e.y1 - e.y0, t = Math.max(0, Math.min(1, ((px - e.x0) * dx + (py - e.y0) * dy) / (e.len * e.len)));
    const d = Math.hypot(px - e.x0 - dx * t, py - e.y0 - dy * t);
    if (d < bestD) { bestD = d; best = e; }
  }
  if (!best) return [];
  const e = { x0: best.x0, y0: best.y0, ux: (best.x1 - best.x0) / best.len, uy: (best.y1 - best.y0) / best.len, nx: best.nx, ny: best.ny };
  const L = best.len, look = chain.look, out: SignTri[] = [];
  const along = Math.max(0, Math.min(L, (px - e.x0) * e.ux + (py - e.y0) * e.uy));
  const half = Math.min((L - 0.6) / 2, 12), s0 = Math.max(0.3, Math.min(L - 0.3 - 2 * half, along - half)), s1 = s0 + 2 * half;
  const top = base + Math.max(2.6, groundM) - 0.05, bottom = top - 0.7;
  boxTris(e, s0, s1, 0.02, 0.2, bottom, top, look.fascia, out, true);
  // Logo panel at the end of the board nearer the entrance, standing proud of it.
  const logoW = Math.min(1.0, (s1 - s0) * 0.3), atStart = along - s0 < s1 - along;
  const l0 = atStart ? s0 + 0.15 : s1 - 0.15 - logoW, l1 = l0 + logoW;
  const lc = (l0 + l1) / 2, zc = top - 0.35, m = logoW * 0.27;
  boxTris(e, l0, l1, 0.2, 0.3, zc - logoW / 2, zc + logoW / 2, look.logo, out, true);
  boxTris(e, lc - m, lc + m, 0.3, 0.32, zc - m, zc + m, look.mark, out);
  // The brand word, centred on the rest of the board, as flat quads just in front of it.
  const free0 = atStart ? l1 + 0.2 : s0 + 0.2, free1 = atStart ? s1 - 0.2 : l0 - 0.2;
  const { runs, width } = wordRuns(look.word);
  const cell = Math.min(0.065, (free1 - free0) / Math.max(1, width));
  if (cell >= 0.035 && runs.length) {
    const w0 = (free0 + free1) / 2 - (width * cell) / 2, zMid = (top + bottom) / 2, o = 0.205;
    const n: [number, number, number] = [e.nx, e.ny, 0];
    const P = (a: number, z: number): [number, number, number] => [e.x0 + e.ux * a + e.nx * o, e.y0 + e.uy * a + e.ny * o, z];
    for (const r of runs) {
      const a0 = w0 + r.c0 * cell, a1 = w0 + r.c1 * cell, z1 = zMid + (3.5 - r.row) * cell, z0 = z1 - cell;
      faceTris([P(a0, z0), P(a1, z0), P(a1, z1), P(a0, z1)], n, look.letters, out);
    }
  }
  for (const t of out) t.lit = true;
  return out;
}

/**
 * A template front (retailFront.ts) on the candidate wall nearest its POI, centred on the point, at most FRONT.maxSpanM.
 * Round 2: a traced door (lane 1's row-front ground boxes, specRecipe.groundBoxes) inside the front is drawn set back,
 * and `cut` is the wall rectangle the mesher removes for its recess. Round 3: an untraced front's door is recessed too.
 */
/** Lane shop-interiors-20261211: the pieces of a stepped run under the bay [c0, c1], each clipped to it, when they cover
 *  it without a gap and none is set back more than ROOM_STEP_MAX_M; otherwise null (the bay keeps its goods). */
export const ROOM_STEP_MAX_M = 0.3;
/** The same with the shared kit's rooms (roomKit/): they stand behind the front's own line and close their sides, so the
 *  wall may lie further back than the old rooms allowed (LOS, Reguliersbreestraat, 0363100012179632: 0.51 m at its end). */
export const KIT_ROOM_STEP_MAX_M = 1.3;
/** The widest gap along the run between two pieces of a bay or door that a jog between them closes (m). */
export const ROOM_JOG_GAP_M = 0.3;
/** Lane storefront-20261217: the fit fixes' switch lives in frontFit.ts (retailFront.ts reads it too). */
export { frontFitOn } from './frontFit.js';
/** The ring edges from `a`'s end to `b`'s start (a stepped run's jog between two of its parallel pieces): at most four,
 *  together no longer than the run's jog allowance (retailHosting STEP.jogM); none when the two do not meet so. */
export function jogEdges<E extends { x0: number; y0: number; x1: number; y1: number }>(ring: readonly E[], a: E, b: E, maxM = 1.5): E[] {
  const near = (x: number, y: number, p: number, q: number) => Math.abs(x - p) < 0.005 && Math.abs(y - q) < 0.005;
  const out: E[] = [];
  let at = a, len = 0;
  for (let i = 0; i < 4; i++) {
    const next = ring.find(e => e !== at && near(e.x0, e.y0, at.x1, at.y1));
    if (!next) return [];
    if (next === b) return out;
    if ((len += Math.hypot(next.x1 - next.x0, next.y1 - next.y0)) > maxM) return [];
    out.push(next); at = next;
  }
  return [];
}
export function roomPieces<P extends { t0: number; t1: number; backM: number }>(parts: readonly P[], c0: number, c1: number, stepMaxM = ROOM_STEP_MAX_M): Array<[P, number, number]> | null {
  const out: Array<[P, number, number]> = [];
  // Lane storefront-20261217 (front-fit audit: Kinkerstraat-area doors 0363100012158391, 0363100012165322): two pieces
  // a short jog apart (3DBAG's 8 to 11 cm diagonal between them) still hold a door or a bay; the jog is cut with them.
  const gapM = frontFitOn() ? ROOM_JOG_GAP_M : 0.05;
  let at = c0;
  for (const q of [...parts].sort((x, y) => x.t0 - y.t0)) {
    if (q.t1 <= at + 1e-6 || q.t0 >= c1 - 1e-6) continue;
    if (q.t0 > at + gapM || q.backM >= stepMaxM) return null;
    // Lane storefront-20261217: a piece is cut over all of its share of the bay, also where it starts behind the end of
    // the piece before it (two pieces of a 3DBAG pui overlap a few cm; the 5 cm left uncut drew a dark bar in the glass).
    const a = Math.max(at, q.t0), z = Math.min(c1, q.t1);
    if (z - a > 0.05) out.push([q, frontFitOn() ? Math.max(c0, q.t0) : a, z]);
    at = z;
    if (at >= c1 - 1e-6) break;
  }
  return at >= c1 - 0.05 && out.length ? out : null;
}

/** The homes' doors no shopfront holds, each in the street wall it stands on: leaves, surround and the wall's cut.
 *  None where a neighbour's building stands against the wall there (the low annex beside pand 0363100012155444). */
function homeDoorsAlone(doors: readonly HomeDoorAt[], id: string, candidates: readonly Edge[], ring: readonly Edge[], base: number, groundM: number, origin: Origin, far: boolean, wallCuts?: { get(e: Edge): readonly WallCut[] | undefined }): { count: number; tris: SignTri[]; cuts: Array<{ e: Edge; cut: WallCut }> } {
  const kx = mPerDegLng(origin.lat), walls = new Map<string, { run: ReturnType<typeof steppedRun<Edge>>; doors: Array<{ along: number; leaves?: 2; hex?: string; porch?: HomeDoorAt['porch'] }> }>();
  for (const d of doors) {
    const x = (d.at[0] - origin.lng) * kx, y = (d.at[1] - origin.lat) * M_PER_DEG_LAT;
    const off = (e: Edge) => { const dx = e.x1 - e.x0, dy = e.y1 - e.y0, t = Math.max(0, Math.min(1, ((x - e.x0) * dx + (y - e.y0) * dy) / (e.len * e.len))); return Math.hypot(x - e.x0 - dx * t, y - e.y0 - dy * t); };
    const wall = candidates.filter(e => !e.hole && off(e) <= HOME_DOOR.offM).sort((p, q) => off(p) - off(q))[0];
    if (!wall) continue;
    const run = steppedRun(wall, ring), key = [run.x0, run.y0, run.ux, run.uy].map(v => v.toFixed(2)).join();
    const held = walls.get(key) ?? { run, doors: [] };
    walls.set(key, held);
    held.doors.push({ along: (x - run.x0) * run.ux + (y - run.y0) * run.uy, ...(d.leaves ? { leaves: d.leaves } : {}), ...(d.hex ? { hex: d.hex } : {}), ...(d.porch ? { porch: d.porch } : {}) });
  }
  const tris: SignTri[] = [], cuts: Array<{ e: Edge; cut: WallCut }> = [];
  let count = 0;
  for (const [w, { run, doors: here }] of [...walls.values()].entries()) {
    const behind = (a0: number, a1: number): boolean => (roomPieces(run.parts, a0, a1) ?? []).some(([q, a, z]) => wallCuts?.get(q.e)?.some(c => c.other !== id && c.z0 < base + 1 && c.z1 > base + 1
      && c.a1 * q.e.len > a - q.t0 + 0.05 && c.a0 * q.e.len < z - q.t0 - 0.05));
    const bays = doorsInWall(run.len, here).filter(h => !behind(h.a0, h.a1));
    count += bays.length;
    tris.push(...wallDoorTris(bays, run, base, groundM, `${id}:alone${w}`, far));
    for (const [i, h] of wallDoorOpenings(bays, base, groundM).entries()) (roomPieces(run.parts, h.a0, h.a1) ?? []).forEach(([q, a, z], k) => {
      if (q.backM < h.depthM) cuts.push({ e: q.e, cut: { a0: (a - q.t0) / q.e.len, a1: (z - q.t0) / q.e.len, z0: base - 1, z1: h.z1, other: `${id}:home-door${w}w${i}${k ? `-${k}` : ''}` } });
    });
  }
  return { count, tris, cuts };
}

/** businessRooms.ts: whether a same-business shop window starts within BUSINESS_JOIN_M of `a` on `e` (dir +1 after it, -1
 *  before it), so the front's room leaves that side open. Set by the mesher around its front's build, else undefined. */
let frontRoomJoin: ((e: Edge, a: number, dir: -1 | 1, key: string) => boolean) | undefined;
function retailFrontOn(front: NonNullable<MeshBuilding['retailFront']>, b: MeshBuilding, candidates: readonly Edge[], ring: readonly Edge[], base: number, groundM: number, origin: Origin, streetM?: (e: Edge) => number, roomTier?: 'walls' | 'rooms', wrapOk = true, wallCuts?: { get(e: Edge): readonly WallCut[] | undefined }): { tris: SignTri[]; placed?: boolean; cut?: { e: Edge; cut: WallCut }; cuts?: Array<{ e: Edge; cut: WallCut }>; spans?: FrontSpan<Edge>[]; storeSpans?: FrontSpan<Edge>[] } {
  const kx = mPerDegLng(origin.lat), px = (front.at[0] - origin.lng) * kx, py = (front.at[1] - origin.lat) * M_PER_DEG_LAT;
  const minWallM = front.minSpanM ?? (front.meet === 'both' ? CHAMFER_FRONT_MIN_M : 2.5);
  let best: Edge | null = null, bestD = Infinity;
  for (const e of candidates) {
    // A wall drawn in short pieces counts by its whole run (retailHosting.ts frontWallLen).
    if (e.hole || frontWallLen(e, ring, minWallM) < minWallM) continue;
    const dx = e.x1 - e.x0, dy = e.y1 - e.y0, t = Math.max(0, Math.min(1, ((px - e.x0) * dx + (py - e.y0) * dy) / (e.len * e.len)));
    const d = Math.hypot(px - e.x0 - dx * t, py - e.y0 - dy * t);
    if (d < bestD) { bestD = d; best = e; }
  }
  if (!best) return { tris: [] };
  // A run found by a short piece takes its line from its longest one: a piece of a metre points a few degrees off.
  if (best.len < minWallM && shopRunWallOn()) best = steppedRun(best, ring).parts.reduce((l, p) => (p.e.len > l.len ? p.e : l), best);
  // Lane ground-floor fix round 2: a record read on a wall of spanM metres goes on the candidate wall whose run is nearest
  // that length among the walls within GF_WALL_SLACK_M of the nearest one. The shop's point often stands nearer a short
  // corner chamfer (Stach, Kerkstraat: 2.9 m beside its 7.6 m front) or a party wall over a lower neighbour (FEBO,
  // Leidsestraat: the 20 m side over its neighbour's roof, 0.2 m nearer than the 6 m front), so the front went where
  // no camera on the street sees it.
  const spanM = front.groundFloor?.spanM;
  if (spanM) {
    let pick: { e: Edge; miss: number; d: number } | null = null;
    for (const e of candidates) {
      if (e.hole || e.len < 2.5) continue;
      const dx = e.x1 - e.x0, dy = e.y1 - e.y0, t = Math.max(0, Math.min(1, ((px - e.x0) * dx + (py - e.y0) * dy) / (e.len * e.len)));
      const d = Math.hypot(px - e.x0 - dx * t, py - e.y0 - dy * t);
      if (d > bestD + GF_WALL_SLACK_M) continue;
      const miss = Math.abs(steppedRun(e, ring).len - spanM);
      if (!pick || miss < pick.miss - 0.3 || (Math.abs(miss - pick.miss) <= 0.3 && d < pick.d)) pick = { e, miss, d };
    }
    if (pick) best = pick.e;
  }
  // Round 3b: the front spans the stepped run the nearest wall belongs to (retailHosting steppedRun), on its outermost line.
  const run = steppedRun(best, ring), shift = run.parts.find(p => p.e === best)?.t0 ?? 0;
  let e = { x0: run.x0, y0: run.y0, ux: run.ux, uy: run.uy, nx: run.nx, ny: run.ny };
  // The pavement before a bike shop's wall, so its bikes stand square to it only where they fit: measured on the city's
  // map (bikeRoom.ts), else guessed from the street's centre line less half a carriageway, as the stoops do.
  const wall = best, bikePavementM = (): number | undefined => {
    if (front.template !== 'bike') return undefined;
    const measured = bikeRoomFor(front.bikeRoom, [origin.lng + (wall.x0 + wall.x1) / 2 / kx, origin.lat + (wall.y0 + wall.y1) / 2 / M_PER_DEG_LAT]);
    if (measured !== undefined) return measured;
    const d = streetM ? streetM(wall) : Infinity;
    return Number.isFinite(d) ? Math.max(0, d - GENERIC_STOOP.carriageHalfM) : undefined;
  };
  const L = run.len, along = Math.max(0, Math.min(L, (px - e.x0) * e.ux + (py - e.y0) * e.uy));
  // Lane shop-host-fit (groundFloor/synth.ts, `?hostPui=1`): one owner per ground floor. A shop pand with no photo-read
  // record gets one synthesised from its own street run, so the front fills the whole run on the ground-floor path (the
  // wall and its shop band cut behind it, one door system) instead of a 9 m box over the band. Not on a historic pui, a
  // red-light window front or a span member (spanDoors.ts still owns those).
  // Lane shop-host-fit (`?hostPui=1`, template-units.ts): a pand holding several businesses draws one host pui per
  // unit over its own piece of street wall, each lettered with its own word.
  if (front.units?.length && hostPuiOn() && !front.groundFloor && !front.redLight && !front.span && !historicPuiInput(b.id, !!(b.recipe || b.specRecipe)).host) {
    const drawn = unitFronts(front, front.units, b, candidates, ring, base, groundM, origin, roomTier);
    if (drawn) return drawn;
  }
  // Batch 2 (chainFrontOnce.ts chainUnits, `?chainUnits=0` off; note 1fcd668d, HEMA Haarlemmerplein 10): a chain unit
  // beside the pand's own business draws its own template front, board and logo over exactly its stretch, and the
  // pand's own front keeps to its own unit.
  // David 2026-12-17 (`shopHost`, default on; groundFloor/synth.ts): every business on the pand, not only a chain, draws
  // its own front over exactly its own unit (`unitOwn`), and none narrower than UNIT.minM; one front per business
  // (distinctUnits: the extract lists some twice). The pand's own front stands at
  // its own unit too: the row's point can be nearer another wall, where it ran over a neighbour's unit (178060 Pancakes).
  const everyUnit = shopHostOn();
  if (wrapOk && front.units?.length && !front.besideSpec && (chainUnitsOn() || everyUnit) && !hostPuiOn() && !front.groundFloor && !front.redLight && !front.span && !front.signOnly) {
    const kxu = mPerDegLng(origin.lat), lenOf = (u: { s: [number, number, number, number] }) => Math.hypot((u.s[2] - u.s[0]) * kxu, (u.s[3] - u.s[1]) * M_PER_DEG_LAT);
    const { own, beside } = chainUnitsBeside(front.units, front, CHAIN_TEMPLATES, everyUnit);
    const members = own ? (everyUnit && !front.photo ? distinctUnits(own, beside) : beside).filter(u => lenOf(u) >= (front.photo ? PHOTO_UNIT.minM : everyUnit ? UNIT.minM : CHAIN_UNIT_MIN_M)) : [];
    if (members.length) {
      ownPlaced = null;
      const main = retailFrontOn({ ...front, besideSpec: true, ...(everyUnit && own ? { at: [(own.s[0] + own.s[2]) / 2, (own.s[1] + own.s[3]) / 2] as [number, number], unitsBeside: members.map(u => u.s), unitsAll: front.units } : {}) }, b, candidates, ring, base, groundM, origin, streetM, roomTier, wrapOk);
      // The pand's own front could not keep off a unit (its own unit on a wall no front stands on): its business wins.
      const placed = ownPlaced as { line: WallLine; s0: number; s1: number } | null;
      const drawn = placed ? members.filter(u => !stretchHitsUnits(placed.line, placed.s0, placed.s1, [[(u.s[0] - origin.lng) * kxu, (u.s[1] - origin.lat) * M_PER_DEG_LAT, (u.s[2] - origin.lng) * kxu, (u.s[3] - origin.lat) * M_PER_DEG_LAT]])) : members;
      const parts = [main, ...drawn.map(u => retailFrontOn({ template: u.template, at: [(u.s[0] + u.s[2]) / 2, (u.s[1] + u.s[3]) / 2], ...(u.word ? { word: u.word } : {}), ...(u.logo ? { logo: u.logo } : {}), ...(u.chain ? { chain: u.chain } : {}), ...(front.letters !== undefined ? { letters: front.letters } : {}), ...(front.shopRoom !== undefined ? { shopRoom: front.shopRoom } : {}), ...(front.nearest ? { nearest: true } : {}), ...(front.photo ? { photo: front.photo } : {}), ...(front.homeDoors ? { homeDoors: front.homeDoors } : {}), ...(u.template === 'bike' && front.bikeRoom ? { bikeRoom: front.bikeRoom } : {}), units: [u], besideSpec: true, ...(everyUnit ? { unitOwn: true, unitsAll: front.units } : {}), ...(front.photo ? { minSpanM: PHOTO_UNIT.minM } : {}) }, b, front.photo ? ring : candidates, ring, base, groundM, origin, streetM, roomTier, false))];
      const cuts = parts.flatMap(r => [...(r.cut ? [r.cut] : []), ...(r.cuts ?? [])]), spans = parts.flatMap(r => r.spans ?? []), storeSpans = parts.flatMap(r => r.storeSpans ?? []);
      return { tris: parts.flatMap(r => r.tris), ...(parts.some(r => r.placed || r.tris.length) ? { placed: true } : {}), ...(cuts.length ? { cuts } : {}), ...(spans.length ? { spans } : {}), ...(storeSpans.length ? { storeSpans } : {}) };
    }
  }
  // Note 228f57ec (HEMA, Jan Pieter Heijestraat, pand 0363100012093995): a run longer than HOST_LONG_RUN_M (synth.ts) is a block's
  // frontage, not one shop's, so the host front takes RETAIL_FRONT.maxSpanM around the shop's point and does not turn
  // the corner; it filled the whole 40 m frontage round the corner.
  const hostRunM = hostFrontRunM(L - 0.04, RETAIL_FRONT.maxSpanM);
  const hostGf = !front.groundFloor && !front.signOnly && hostPuiOn() && !front.redLight && !front.span && !historicPuiInput(b.id, !!(b.recipe || b.specRecipe)).host ? hostGroundFloor({ runM: hostRunM, groundM: Math.min(Math.max(2.8, groundM), 4.6), seed: b.id, ...(hostBoardHex(front, b.id) ? { boardHex: hostBoardHex(front, b.id) } : {}) }) : null;
  const gf = front.groundFloor ?? (hostGf ? (hostRunM < L - 0.04 ? { ...hostGf, spanM: hostRunM } : hostGf) : undefined);
  if (gf) {
    const main = groundFloorFrontOn(front, gf, b, run, e, base, groundM, along, bikePavementM(), front.groundFloor ? { roomTier } : { host: true, roomTier });
    // Lane shop-host-fit: a synthesised host front wraps the corner onto the pand's other street run (note 1965242d).
    const turn = !front.groundFloor && hostRunM >= L - 0.04 && main.tris.length ? cornerWall(run, candidates.filter(c => !c.hole), ring) : null;
    if (!turn) return main;
    const run2 = steppedRun(turn, ring), gf2 = hostGroundFloor({ runM: run2.len - 0.04, groundM: Math.min(Math.max(2.8, groundM), 4.6), seed: `${b.id}:corner`, ...(hostBoardHex(front, b.id) ? { boardHex: hostBoardHex(front, b.id) } : {}) });
    if (!gf2) return main;
    const e2 = { x0: run2.x0, y0: run2.y0, ux: run2.ux, uy: run2.uy, nx: run2.nx, ny: run2.ny };
    const side = groundFloorFrontOn(front, gf2, b, run2, e2, base, groundM, run2.len / 2, undefined, { host: true, roomTier });
    return { tris: [...main.tris, ...side.tris], cuts: [...(main.cuts ?? []), ...(side.cuts ?? [])] };
  }
  // Lane r25-h (spanDoors.ts, `?spanEven=0` off): a span member's fascia and pui top from the span's one ground storey.
  for (const p of run.parts) frontWalls?.add(p.e);
  if (front.span && front.spanGround) groundM = front.spanGround;
  // A model front's board (modelFronts.ts) stays at MODEL_FRONT_MAX_M round the shop's point: the model's run is no store's.
  // Lane fb-shop-extent-20261213 (f3fd3d12 GSM West, 228f57ec HEMA): clamp single-shop default width to its trade cap.
  const tradeMaxM = maxFrontageM(front.template);
  const half = Math.min((L - 0.6) / 2, (front.signOnly ? MODEL_FRONT_MAX_M : Math.min(RETAIL_FRONT.maxSpanM, tradeMaxM)) / 2);
  let s0 = Math.max(0.3, Math.min(L - 0.3 - 2 * half, along - half)), s1 = s0 + 2 * half;
  // Lane shop-interiors-20261211 (frontGround.ts, `?frontGround=0` off; feedback cause 1): the store owns its stretch of
  // the ground storey: its unit's frontage (template-units.ts) when the pand holds several, else the pand's whole street
  // run when that fits the trade's frontage cap (fillRunMaxM; a longer run is a block's frontage, notes f3fd3d12, 228f57ec).
  let filledRun = false, filledAsIs = false;
  const s00 = s0, s10 = s1;
  const fillMaxM = fillRunMaxM(front.template);
  if ((wrapOk || front.unitOwn) && !front.signOnly && (frontGroundOn() || frontGroundProbe.sink) && !front.span && !front.redLight && !front.groundFloor) {
    const own = front.units?.length ? front.units.find(u => u.template === front.template && (u.word ?? '') === (front.word ?? '')) ?? front.units.find(u => u.template === front.template) : undefined;
    if (own) {
      const on = (lng: number, lat: number) => ((lng - origin.lng) * kx - e.x0) * e.ux + ((lat - origin.lat) * M_PER_DEG_LAT - e.y0) * e.uy;
      const off = (lng: number, lat: number) => Math.abs(((lng - origin.lng) * kx - e.x0) * e.nx + ((lat - origin.lat) * M_PER_DEG_LAT - e.y0) * e.ny);
      const pier = front.photo ? PHOTO_UNIT.pierM : 0.3, minM = front.photo ? PHOTO_UNIT.minM : UNIT.minM;
      const a = Math.max(pier, Math.min(on(own.s[0], own.s[1]), on(own.s[2], own.s[3]))), z = Math.min(L - pier, Math.max(on(own.s[0], own.s[1]), on(own.s[2], own.s[3])));
      if (z - a >= (front.unitOwn ? minM : 2) && off((own.s[0] + own.s[2]) / 2, (own.s[1] + own.s[3]) / 2) < 3) {
        const [ca, cz] = clampStretch(a, z, along, front.photo ? Infinity : wholeFrontOn() ? unitCapM(z - a, tradeMaxM) : tradeMaxM);
        s0 = ca; s1 = cz;
        // Several shops on one wall (wholeFront.ts closeGaps): no slice of shop window between two of them.
        if (wholeFrontOn() && !front.photo && front.unitsAll) [s0, s1] = closeGaps(L, s0, s1, front.unitsAll.filter(u => u.s !== own.s && Math.abs(off(u.s[0], u.s[1])) < 1.5 && Math.abs(off(u.s[2], u.s[3])) < 1.5).map(u => {
          const x = on(u.s[0], u.s[1]), y = on(u.s[2], u.s[3]), lo = Math.max(0.3, Math.min(x, y)), hi = Math.min(L - 0.3, Math.max(x, y));
          return clampStretch(lo, hi, (lo + hi) / 2, unitCapM(hi - lo, maxFrontageM(u.template)));
        }).filter(([p, q]) => q - p >= UNIT.minM));
        if (front.unitOwn || front.unitsBeside?.length) [s0, s1] = snapToSteps(run.parts, s0, s1);
      } else if (front.unitOwn) return { tris: [] };
      else if (front.unitsBeside?.length) {
        // `shopHost` (groundFloor/unitClear.ts): the own unit stands on a wall no front stands on; the row's front takes
        // the free piece of its box beside the other units, else keeps its box and they give way (ownPlaced).
        const segs = front.unitsBeside.map(([x0, y0, x1, y1]) => [(x0 - origin.lng) * kx, (y0 - origin.lat) * M_PER_DEG_LAT, (x1 - origin.lng) * kx, (y1 - origin.lat) * M_PER_DEG_LAT] as const);
        const free = freeStretch(e, s0, s1, along, segs, UNIT.minM);
        if (free) [s0, s1] = free; else ownPlaced = { line: { ...e }, s0, s1 };
      }
    } else if (!front.units?.length && L <= fillMaxM && L - 0.6 > s1 - s0) { s0 = 0.3; s1 = L - 0.3; filledRun = true; }
    // One tenant, one front (wholeFront.ts): past its trade's cap too, where the wall is one shop's.
    else if (wholeFrontOn() && front.template !== 'redLight' && !front.units?.length && L > fillMaxM && wrapOk) {
      const whole = wholeWall(L, s0, s1, tradeMaxM, (b.shopRun?.anchors ?? []).map(([lng, lat]) => ({ s: ((lng - origin.lng) * kx - e.x0) * e.ux + ((lat - origin.lat) * M_PER_DEG_LAT - e.y0) * e.uy, off: Math.abs(((lng - origin.lng) * kx - e.x0) * e.nx + ((lat - origin.lat) * M_PER_DEG_LAT - e.y0) * e.ny) })), front.reachM);
      if (whole) { [s0, s1] = whole; filledRun = true; }
    }
    // Note 838bed6c (Koffie Salon, Eerste Helmersstraat, pand 0363100012162951): a 5.3 m run the default front already
    // fills is the store's whole run too, so it wraps its corner.
    else if (!front.units?.length && L <= fillMaxM && s1 - s0 >= L - 0.6 - 1e-6) filledRun = filledAsIs = true;
  }
  // The census (scripts/feedback/extras-census.ts) measures against the store's run with the rule off too.
  const storeSpans = frontGroundProbe.sink ? spansOnRun(run.parts, s0, s1, base + groundM) : undefined;
  if (!frontGroundOn()) { s0 = s00; s1 = s10; filledRun = false; }
  // Lane r25-d (shopSpan.ts): a member of a business over several buildings fronts its whole run, joined to the next
  // member's fascia, the board lettered once on the whole run's middle.
  let spanRun: ReturnType<typeof spanOnRun> | undefined;
  if (front.span && !front.redLight) {
    const [x0, y0, x1, y1] = front.span, on = (lng: number, lat: number) => ((lng - origin.lng) * kx - e.x0) * e.ux + ((lat - origin.lat) * M_PER_DEG_LAT - e.y0) * e.uy;
    spanRun = spanOnRun(L, on(x0, y0), on(x1, y1));
    if (spanRun.s1 - spanRun.s0 >= 1.2) { s0 = spanRun.s0; s1 = spanRun.s1; } else spanRun = undefined;
  }
  // Lane r25-h (spanDoors.ts, `?spanDoors=0` off): the house's own street door in the span member's front.
  let spanDoor: { a0: number; a1: number; hex: string; wallHex?: string } | undefined;
  if (spanRun && front.spanDoor) {
    const [x0, y0, x1, y1] = front.spanDoor.at, on = (lng: number, lat: number) => ((lng - origin.lng) * kx - e.x0) * e.ux + ((lat - origin.lat) * M_PER_DEG_LAT - e.y0) * e.uy;
    const bay = spanDoorOnRun(s0, s1, on(x0, y0), on(x1, y1));
    if (bay) spanDoor = { a0: bay[0], a1: bay[1], hex: front.spanDoor.hex ?? houseDoorHex(b.id), ...(b.wallHex ? { wallHex: b.wallHex } : {}) };
  }
  // Lane shop-host-fit (`?hostPui=1`): a span member's ground floor is one host pui over its piece of the span run, its
  // house door the record's door (one door system), lettered only on the member holding the span's middle.
  if (spanRun && hostPuiOn() && !front.groundFloor && !historicPuiInput(b.id, !!(b.recipe || b.specRecipe)).host) {
    const W = s1 - s0, doorAt = spanDoor ? ((spanDoor.a0 + spanDoor.a1) / 2 - s0) / W : undefined;
    const sgf = hostGroundFloor({ runM: W, groundM: Math.min(Math.max(2.8, groundM), 4.6), seed: b.id, ...(doorAt !== undefined ? { doorAt } : {}), ...(hostBoardHex(front, b.id) ? { boardHex: hostBoardHex(front, b.id) } : {}) });
    if (sgf) {
      const member = spanRun.word === null ? { ...front, word: undefined, logo: undefined, ...(front.chain ? { chain: blankChain(front.chain, front.template) } : {}) } : front;
      return groundFloorFrontOn(member, { ...sgf, spanM: W }, b, run, e, base, groundM, (s0 + s1) / 2, bikePavementM(), { host: true, roomTier });
    }
  }
  // Lane retail-real: an audited red-light front spans its measured piece of the front line, projected on the run.
  if (front.redLight) {
    const [x0, y0, x1, y1] = front.redLight.span, on = (lng: number, lat: number) => Math.max(0, Math.min(L, ((lng - origin.lng) * kx - e.x0) * e.ux + ((lat - origin.lat) * M_PER_DEG_LAT - e.y0) * e.uy));
    const a = on(x0, y0), c = on(x1, y1);
    if (Math.abs(c - a) >= 0.8) { s0 = Math.min(a, c); s1 = Math.max(a, c); }
  }
  // Lane shop-interiors-20261211 (frontGround.ts, `?frontGround=0` off; David's corner bookshop 12-11): a front stopping
  // within CORNER_SNAP_M of a street corner slides to it, so it turns the corner rather than leaving a house pier there.
  let wrapAlong = along;
  // `shopHost` (groundFloor/unitClear.ts): on a multi-tenant pand the corner moves below keep off the other units.
  const besideSegs: UnitSeg[] | undefined = front.unitsBeside?.length ? front.unitsBeside.map(([x0, y0, x1, y1]) => [(x0 - origin.lng) * kx, (y0 - origin.lat) * M_PER_DEG_LAT, (x1 - origin.lng) * kx, (y1 - origin.lat) * M_PER_DEG_LAT] as const) : undefined;
  const s00c = s0, s10c = s1;
  if (wrapOk && !front.signOnly && frontGroundOn() && shopCornerWrapOn() && !front.span && !front.redLight && !filledRun && s1 - s0 < L - 2 * WRAP_REACH_M) {
    const d0 = s0 - 0.3, d1 = L - 0.3 - s1;
    const tryEnd = (shift: number, at: number) => cornerWrap(run, s0 + shift, s1 + shift, at, candidates, ring) ? (s0 += shift, s1 += shift, wrapAlong = at, true) : false;
    if (d0 > WRAP_REACH_M - 0.3 && d0 <= CORNER_SNAP_M && d0 <= d1) tryEnd(-d0, Math.min(along, WRAP_POINT_M));
    else if (d1 > WRAP_REACH_M - 0.3 && d1 <= CORNER_SNAP_M) tryEnd(d1, Math.max(along, L - WRAP_POINT_M));
    if (besideSegs && (s0 !== s00c || s1 !== s10c) && stretchHitsUnits(e, s0, s1, besideSegs)) { s0 = s00c; s1 = s10c; wrapAlong = along; }
  }
  // Batch 2 (cornerMeet.ts, `?cornerMeet=0` off; notes 82f80a53 STACH, df2059f4 Tea Stories): a front that wraps its
  // corner runs to the corner, the wrapped piece from it, and a chamfer between them carries its own piece.
  let meetWrap: ReturnType<typeof cornerWrap<Edge>> | undefined;
  // `shopHost`: a corner wall holding another unit is that business's: the pand's own front does not turn onto it.
  const unitOnWrap = (we: Edge) => { const r = steppedRun(we, ring); return !!besideSegs && stretchHitsUnits(r, 0, r.len, besideSegs); };
  // Lane storefront-20261217 (notes 68427cca, df2059f4; front-fit audit): a chamfer piece fronts its own edge, not the
  // stepped run that edge belongs to (a chamfer nearly parallel to a street run joined it and drew a second front over the
  // whole run, stacked on the wrapped front).
  if (front.meet === 'both') { if (frontFitOn()) { s0 = shift; s1 = shift + best.len; } else { s0 = 0; s1 = L; } }
  else if (front.meet === 'near') { if (along <= L / 2) s0 = 0; else s1 = L; }
  else if (wrapOk && cornerMeetOn() && !front.signOnly && frontGroundOn() && shopCornerWrapOn() && !front.span && !front.redLight) {
    meetWrap = cornerWrap(run, s0, s1, filledRun && Math.min(along, L - along) <= WRAP_POINT_M + CORNER_SNAP_M ? (along <= L / 2 ? Math.min(along, WRAP_POINT_M) : Math.max(along, L - WRAP_POINT_M)) : wrapAlong, candidates, ring, filledRun) ?? undefined;
    if (meetWrap && besideSegs && (unitOnWrap(meetWrap.e) || stretchHitsUnits(e, cornerEnd(run.x0, run.y0, run.ux, run.uy, L, meetWrap.at[0], meetWrap.at[1]) === 'start' ? 0 : s0, cornerEnd(run.x0, run.y0, run.ux, run.uy, L, meetWrap.at[0], meetWrap.at[1]) === 'start' ? s1 : L, besideSegs))) meetWrap = undefined;
    if (meetWrap) { if (cornerEnd(run.x0, run.y0, run.ux, run.uy, L, meetWrap.at[0], meetWrap.at[1]) === 'start') s0 = 0; else s1 = L; }
  }
  // Lane storefront-20261217 (note a9bb728f, front-fit audit): no front over a run's end piece set back behind its line.
  if (frontFitOn() && !front.signOnly && !front.redLight) { const t = trimSetBackEnds(run.parts, s0, s1); if (t && t[1] - t[0] >= 1.2) [s0, s1] = t; }
  // Note 3d969bc6 (Gravenstraat): where two outlines overlap, the wall of one is cut and the other's is drawn; the front
  // stops there too, or two shops stand in one plane.
  if (wallCuts && !front.signOnly && shopRunWallOn()) {
    const clear = clearOfOtherWalls(run.parts, wallCuts, b.id, s0, s1, along, base);
    // A wall that is wholly the neighbour's: the shop keeps its own front, but does not turn a corner onto it.
    if (clear) [s0, s1] = clear; else if (!wrapOk) return { tris: [] };
  }
  // `shopHost`: a business beside the pand's own left narrower than a usable front (UNIT.minM: door, glass and posts) is not drawn.
  if (front.unitOwn && s1 - s0 < (front.photo ? PHOTO_UNIT.minM : UNIT.minM) - 1e-6) return { tris: [] };
  // frontEnds.ts (`?frontEnds=0` off; David 2026-12-26, Cartier and Olympiaplein): no 0.3 m of house brick beside the front.
  if (frontEndsOn() && !front.signOnly && !front.span && !front.redLight && !front.meet) [s0, s1] = frontToRunEnds(s0, s1, L);
  // Lane storefront-20261217 (notes 12562a0a Tailor, e0ecf6b0 Club 204; front-fit audit): a front whose whole stretch is
  // set back stands on its own wall's line, not the run's outermost (it stood proud, over its neighbour's at the seam).
  // The pieces' set-backs below are measured from that line.
  const lineBack = frontFitOn() && !front.signOnly && !front.redLight && !front.meet ? frontLineBack(run.parts, s0, s1) : 0;
  const fparts = lineBack ? run.parts.map(p => ({ ...p, backM: p.backM - lineBack })) : run.parts;
  if (lineBack) e = { ...e, x0: e.x0 - e.nx * lineBack, y0: e.y0 - e.ny * lineBack };
  // homeDoors.ts (`?homeDoors=0` off): the front takes the narrow leftovers of its wall, and the homes' street doors stand
  // in it. A front that turns a corner keeps its ends; a wrapped or chamfer piece has no door of its own.
  let homeBays: HomeBay[] = [], wallDoors: HomeBay[] = [], homesHere = 0;
  // Round the corner the wrapped piece takes the doors the main wall does not hold (`homesElsewhere`, below).
  let homesElsewhere: readonly HomeDoorAt[] = [];
  // What a row of red-light windows keeps of its length beside the homes' doors: its audited windows shrink in number with it.
  let rowShare = 1;
  const turned = !wrapOk && !front.unitOwn;
  if (front.homeDoors && (wrapOk || front.homeDoors.length)) {
    if (!front.signOnly && !front.span && front.meet !== 'both' && !front.bayWindow) {
      const windowRow = front.template === 'redLight';
      const offWall: HomeDoorAt[] = [];
      const doors = front.homeDoors!.flatMap(d => {
        const x = (d.at[0] - origin.lng) * kx - e.x0, y = (d.at[1] - origin.lat) * M_PER_DEG_LAT - e.y0;
        const here = Math.abs(x * e.nx + y * e.ny) <= HOME_DOOR.offM;
        if (!here) offWall.push(d);
        return here ? [{ along: x * e.ux + y * e.uy, ...(d.leaves ? { leaves: d.leaves } : {}), ...(d.hex ? { hex: d.hex } : {}), ...(d.porch ? { porch: d.porch } : {}) }] : [];
      });
      homesHere = doors.length; homesElsewhere = offWall;
      // Doors that all stand on another wall leave this one as it is.
      const lay = front.homeDoors!.length && !doors.length ? { s0, s1, bays: [], wall: [] } : layHomeDoors(L, s0, s1, doors, windowRow ? { beside: true } : { fill: !front.units?.length && !meetWrap && !turned, ...(front.homeWhole ? { whole: true } : {}), ...(meetWrap || front.meet === 'near' ? { corner: s0 === 0 ? 'start' as const : 'end' as const } : {}) });
      if (windowRow) rowShare = (lay.s1 - lay.s0) / (s1 - s0);
      s0 = lay.s0; s1 = lay.s1; homeBays = lay.bays;
      // Beside the front the wall is the pand's own, unless another business stands there.
      // On a long wall only next to the front: further off the entrance is the block's own.
      if (!front.unitOwn) wallDoors = lay.wall.filter(w => (L <= 30 || Math.max(s0 - w.a1, w.a0 - s1) <= 4) && (!besideSegs || !stretchHitsUnits(e, w.a0, w.a1, besideSegs)));
    }
  }
  // The traced door, when the trace's front is this wall (its span within a quarter of the wall's length).
  const span = b.specRecipe?.frontSpanM, boxes = b.specRecipe?.groundBoxes;
  let door: { a0: number; a1: number; depthM: number } | undefined, bays: number | undefined;
  if (span && boxes?.length && Math.abs(span - best.len) < 0.25 * span) {
    const ltr = seenLeftToRight(best), mid = (s0 + s1) / 2;
    const doors = boxes.filter(o => o.kind === 'door').map(o => ({ a0: shift + (ltr ? o.a0 : 1 - o.a1) * best.len, a1: shift + (ltr ? o.a1 : 1 - o.a0) * best.len }))
      .filter(o => o.a0 >= s0 - 1e-6 && o.a1 <= s1 + 1e-6 && o.a1 - o.a0 >= 0.6 && o.a1 - o.a0 <= 2.2)
      .sort((p, q) => Math.abs((p.a0 + p.a1) / 2 - mid) - Math.abs((q.a0 + q.a1) / 2 - mid));
    if (doors[0]) door = { ...doors[0], depthM: RETAIL_FRONT.recessM };
    // Lane retail-real: the traced ground cells inside the front (a red-light front puts a door in each).
    const cells = boxes.map(o => ({ a0: shift + (ltr ? o.a0 : 1 - o.a1) * best.len, a1: shift + (ltr ? o.a1 : 1 - o.a0) * best.len }))
      .filter(o => o.a0 >= s0 - 0.3 && o.a1 <= s1 + 0.3 && o.a1 - o.a0 >= 0.6 && o.a1 - o.a0 <= 2.2).length;
    if (cells) bays = cells;
  }
  // homeDoors.ts: the shop's own door where the photo that shows the homes' doors has it.
  if (!door && homeBays.length && front.homeShopDoor && !front.units?.length) {
    const [lng, lat] = front.homeShopDoor, along = ((lng - origin.lng) * kx - e.x0) * e.ux + ((lat - origin.lat) * M_PER_DEG_LAT - e.y0) * e.uy;
    const at = placeShopDoor(along, Math.min(RETAIL_FRONT.doorM, (s1 - s0) * 0.25), s0, s1, homeBays);
    if (at) door = { a0: at[0], a1: at[1], depthM: RETAIL_FRONT.recessM };
  }
  // Round 3c: the lettering from the logo layer; each pane's interior from the building's own shop cell (puiAt) when it
  // has one.
  const shopCell = b.layers && b.layers.ground < BAY_LAYER_COUNT && (SHOP_KINDS as readonly string[]).includes(BAY_ENTRIES[b.layers.ground]?.kind ?? '') ? b.layers.ground : undefined;
  const input0 = { template: front.template, word: front.word, ...(front.quietSign ? { quietSign: true } : {}), ...(front.plainBoard ? { plainBoard: true } : {}), ...(front.ownWord ? { ownWord: true } : {}), seed: b.id, ...(front.far ? { far: true } : {}), ...(door ? { door } : {}), ...(spanRun ? { span: { word: spanRun.word, joinStart: spanRun.joinStart, joinEnd: spanRun.joinEnd } } : {}), ...(spanDoor ? { spanDoor } : {}), ...(homeBays.length ? { homeDoors: homeBays } : {}), ...(front.bayWindow ? { span: { word: null }, windowOnly: true } : {}), ...(front.noDoor ? { windowOnly: true } : {}), ...(front.glass ? { glass: front.glass } : {}), ...(front.bayAt !== undefined ? { bayAt: front.bayAt } : {}), ...(front.shopWord ? { shopWord: front.shopWord } : {}), ...(front.logo ? { logo: front.logo } : {}),
    ...(front.letters !== undefined ? { letters: front.letters } : {}), ...(front.paint ? { paint: front.paint } : {}), ...(front.board ? { board: front.board } : {}), ...(front.bike ? { bike: front.bike } : {}), ...(front.awning ? { awning: front.awning } : {}), ...(front.goods !== undefined ? { goods: front.goods } : {}), ...(front.goods2 !== undefined ? { goods2: front.goods2 } : {}), ...(front.variety !== undefined ? { variety: front.variety } : {}), ...(front.shopRoom !== undefined ? { shopRoom: front.shopRoom } : {}), ...(front.faces !== undefined ? { faces: front.faces } : {}), ...(front.chain ? { chain: front.chain } : {}), ...(bays ? { bays } : {}), ...(front.redLight ? { redLight: { ...front.redLight, ...(front.redLight.doors && rowShare < 1 ? { doors: Math.max(1, Math.round(front.redLight.doors * rowShare)) } : {}), span: undefined } } : {}), ...(front.frameHex ? { frameHex: front.frameHex } : {}), ...(shopCell !== undefined ? { interior: { layer: shopCell, rect: puiInteriorUv() } } : {}), ...(front.tall ? { tall: true } : {}), ...(front.bayHead ? { bayHead: true } : {}), ...(front.sillM ? { sillM: front.sillM } : {}), ...(front.paveDropM ? { paveDropM: front.paveDropM } : {}), ...(front.signBay ? { signBay: front.signBay } : {}), ...(front.minSpanM ? { minSpanM: front.minSpanM } : {}), ...historicPuiInput(b.id, !!(b.recipe || b.specRecipe)), ...photoFrontInput(front.photo, front.template) };
  // Lane shop-interiors (`?modelFronts=1`, modelFronts.ts): the board alone over a bespoke model, never a historic pui.
  const input: typeof input0 & { signOnly?: boolean; outM?: number } = front.signOnly ? (({ host: _host, ...rest }) => ({ ...rest, signOnly: true, ...(front.plate ? { plate: true } : { outM: MODEL_FRONT_OUT_M }) }))(input0 as typeof input0 & { host?: unknown }) : input0;
  const pavementM = bikePavementM();
  const placed0 = pavementM !== undefined ? { ...input, pavementM } : input;
  // Lane retail-pass round 2 (`?shopInteriors=1`): a room behind each window bay that lies on one flush piece of the
  // run; the wall is cut over the glass (riser top to door head) so the room shows through.
  const roomCuts: Array<{ e: Edge; cut: WallCut }> = [], rooms: number[] = [];
  if ((shopInteriorsOn() && roomTemplate(front.template) || shop3dInteriorsOn()) && !input.host && front.template !== 'redLight' && !(front.bayClearM !== undefined && front.bayClearM < ROOM_MIN_DEPTH_M)) {
    retailWindowBays(input, s0, s1).forEach(([c0, c1], bay) => {
      const p = c1 - c0 >= 0.6 ? fparts.find(q => q.t0 <= c0 + 1e-6 && q.t1 >= c1 - 1e-6 && q.backM < 0.01) : undefined;
      // Lane shop-interiors-20261211 (`?shop3dInteriors`, Coolblue Bilderdijkstraat, note 8318be3f): a bay over a stepped
      // wall (pieces set back a few cm, as 3DBAG traces a pui) is cut piece by piece, each within ROOM_STEP_MAX_M of the
      // front line, so the room shows through the whole glass. A bay on one flush piece is cut as before.
      const pieces = !p && c1 - c0 >= 0.6 && shop3dInteriorsOn() ? roomPieces(fparts, c0, c1, roomKitOn() ? KIT_ROOM_STEP_MAX_M : ROOM_STEP_MAX_M) : null;
      if (!p && !pieces) return;
      rooms.push(bay);
      const { z0, z1 } = retailGlassSpan(input, base, groundM);
      if (p) roomCuts.push({ e: p.e, cut: { a0: (c0 - p.t0) / p.e.len, a1: (c1 - p.t0) / p.e.len, z0, z1, other: `${b.id}:retail-room${bay}` } });
      else {
        pieces!.forEach(([q, a, z], k) => roomCuts.push({ e: q.e, cut: { a0: (a - q.t0) / q.e.len, a1: (z - q.t0) / q.e.len, z0, z1, other: `${b.id}:retail-room${bay}${k ? `-${k}` : ''}` } }));
        // Lane storefront-20261217 (note e8e48f37, Dirk van den Broek Tweede Nassaustraat): the jog between two pieces at
        // different depths stands inside the room behind the glass, so it is cut too; it read as a brick pier through it.
        if (frontFitOn()) for (let k = 1; k < pieces!.length; k++) jogEdges(ring, pieces![k - 1][0].e, pieces![k][0].e).forEach((j, m) => roomCuts.push({ e: j, cut: { a0: 0, a1: 1, z0, z1, other: `${b.id}:retail-room${bay}-jog${k}-${m}` } }));
      }
    });
  }
  // Lane shop-glass-20261212 (`?roomClip`, shopCellRooms.ts roomDepthIn; note 2a6c7f00): each room no deeper than the footprint.
  // businessRooms.ts: the front's first and last rooms open onto the same business's shop windows beside them.
  const roomOpen = frontRoomJoin && rooms.length ? (() => {
    const bays = retailWindowBays(input, s0, s1), key = `${front.template}|${front.word ?? ''}`;
    const end = (bay: number, side: 0 | 1) => { const c = bays[bay][side]; const p = fparts.find(q => q.t0 <= c + 1e-6 && q.t1 >= c - 1e-6); return !!p && frontRoomJoin!(p.e, c - p.t0, side ? 1 : -1, key); };
    return [end(rooms[0], 0), end(rooms[rooms.length - 1], 1)] as [boolean, boolean];
  })() : undefined;
  // The pieces of this front's own wall, and the jogs between them, are cut open: a room is measured past them.
  const own = new Set<Edge>(roomKitOn() && rooms.length ? run.parts.flatMap((q, k) => q.backM < KIT_ROOM_STEP_MAX_M ? [q.e, ...(k ? jogEdges(ring, run.parts[k - 1].e, q.e) : [])] : []) : []);
  const behind = own.size ? ring.filter(q => !own.has(q)) : ring;
  const placed = rooms.length ? { ...placed0, rooms, ...(roomOpen && (roomOpen[0] || roomOpen[1]) ? { roomOpen } : {}), ...(roomTier && shop3dInteriorsOn() ? { roomTier } : {}), ...(roomClipOn() ? { roomDepthM: (r0: number, r1: number) => roomDepthIn(e, r0, r1, behind, roomKitOn() ? PLOT_DEPTH_M : ROOM.depthM) } : {}) } : placed0;
  // `?noEmptyBoard=1` (note 4c8f913e): an unnamed front's blank band is drawn in the pand's wall colour, so it needs it.
  const tris0 = retailFrontTris(front.brand ? { ...placed, brand: front.brand, ...(b.wallHex ? { wallHex: b.wallHex } : {}) } : noEmptyBoardOn() && b.wallHex ? { ...placed, wallHex: b.wallHex, ...(front.minSpanM !== undefined ? { bandInFrame: true as const } : {}) } : placed, e, s0, s1, base, groundM);
  // Lane storefront-20261217 (frontFit.ts clipTrisAlong): nothing of the front past its run's ends, but where a span
  // member's board runs on into the next building's.
  if (wallDoors.length) tris0.push(...wallDoorTris(wallDoors, e, base, groundM, b.id, !!front.far));
  const tris: SignTri[] = frontFitOn() && !front.signOnly ? clipTrisAlong(tris0 as SignTri[], e, spanRun?.joinStart ? -Infinity : 0, spanRun?.joinEnd ? Infinity : L) : tris0;
  // Round 3: every template door stands in a recess (retailDoor), traced or not, so the wall is cut over each.
  // Lane retail-fit round 5: a historic pui on the pand's own front ('sign') adds only its name: nothing is cut.
  // Round 6: a kit pui with read doors draws them flush where the photo shows them: no recess either.
  const opening = input.host && (input.host.mode === 'sign' || input.host.front.doors?.length) ? null : retailDoor(input, s0, s1);
  // The wall is cut on the piece of the run behind the door (a piece set back further than the recess needs no cut).
  const part = opening && fparts.find(p => p.t0 <= opening.a0 + 1e-6 && p.t1 >= opening.a1 - 1e-6 && p.backM < opening.depthM);
  // Lane storefront-20261217 (notes 56d184b2, e8e48f37; front-fit audit): a door over a step of the run (no one piece
  // holds it) had no cut, so the wall stood before its recess (a brick panel, or the dark backing, where the door is). Each
  // piece it crosses is cut over its share, and the jog between two of them too.
  const doorPieces = opening && !part && frontFitOn() ? roomPieces(fparts, opening.a0, opening.a1) : null;
  if (opening && doorPieces) {
    doorPieces.forEach(([q, a, z], k) => { if (q.backM < opening.depthM) roomCuts.push({ e: q.e, cut: { a0: (a - q.t0) / q.e.len, a1: (z - q.t0) / q.e.len, z0: base - 1, z1: doorHead(base, groundM), other: `${b.id}:retail-door${k ? `-${k}` : ''}` } }); });
    for (let k = 1; k < doorPieces.length; k++) jogEdges(ring, doorPieces[k - 1][0].e, doorPieces[k][0].e).forEach((j, m) => roomCuts.push({ e: j, cut: { a0: 0, a1: 1, z0: base - 1, z1: doorHead(base, groundM), other: `${b.id}:retail-door-jog${k}-${m}` } }));
  }
  // See-through bay census fix (notes 8caeed2e, 75698eb8): in `rooms` / `cellRooms` mode, a front with 0 3D room bays
  // returns `tris = []`, but it STILL drew a front in `walls` mode (with spans, cuts and corner wraps). Keep `placed`
  // so `cellRooms` splits the ground quads identically to `walls` and never skips cell rooms or shifts them to another tile.
  const placedFront = tris.length > 0 || (roomTier === 'rooms' && s1 - s0 >= (input.minSpanM ?? 1.2) - 1e-6);
  if (!placedFront) return { tris };
  // Lane r25-h: the house door's recess is open (the wall cut over its bay, up to the pui's top).
  const house = houseDoorOpening(input, base, groundM), housePart = house && fparts.find(p => p.t0 <= house.a0 + 1e-6 && p.t1 >= house.a1 - 1e-6 && p.backM < house.depthM);
  if (house && housePart) roomCuts.push({ e: housePart.e, cut: { a0: (house.a0 - housePart.t0) / housePart.e.len, a1: (house.a1 - housePart.t0) / housePart.e.len, z0: base - 1, z1: house.z1, other: `${b.id}:span-door` } });
  // homeDoors.ts: the same for each home's door, over a stepped wall piece by piece.
  for (const [i, h] of [...homeDoorOpenings(input, base, groundM), ...wallDoorOpenings(wallDoors, base, groundM)].entries()) {
    const p = fparts.find(q => q.t0 <= h.a0 + 1e-6 && q.t1 >= h.a1 - 1e-6), pieces = p ? [[p, h.a0, h.a1] as const] : roomPieces(fparts, h.a0, h.a1) ?? [];
    pieces.forEach(([q, a, z], k) => { if (q.backM < h.depthM) roomCuts.push({ e: q.e, cut: { a0: (a - q.t0) / q.e.len, a1: (z - q.t0) / q.e.len, z0: base - 1, z1: h.z1, other: `${b.id}:home-door${i}${k ? `-${k}` : ''}` } }); });
  }
  const homeProbe: FrontProbeRec['home'] = front.homeDoors ? { want: front.homeDoors.length, here: homesHere, bays: homeBays.map(h => [h.a0, h.a1] as [number, number]), wall: wallDoors.map(h => [h.a0, h.a1] as [number, number]), wrapOk, corner: !!meetWrap } : undefined;
  if (frontProbe.sink) frontProbe.sink({ id: b.id, path: 'template', template: front.template, name: front.word ?? front.chain?.word ?? '', ...(opening ? { door: { a0: opening.a0, a1: opening.a1, kind: opening.depthM < 0.2 ? 'sliding' : 'porch' } } : { door0: input.host ? 'host' : front.signOnly ? 'sign' : input.windowOnly ? 'windowOnly' : front.template === 'redLight' ? 'redLight' : `none${front.unitOwn ? ' unit' : ''}${wrapOk ? '' : ' wrap'}${s1 - s0 < 2.6 ? ' narrow' : ''}` }), ...(homeProbe ? { home: homeProbe } : {}), rooms: rooms.length, ...(roomTier ? { tier: roomTier } : {}), ...(spanRun?.joinStart || spanRun?.joinEnd ? { joins: [!!spanRun.joinStart, !!spanRun.joinEnd] as [boolean, boolean] } : {}), e, L, s0, s1, z0: base, z1: frontFaceTop(input, base, groundM), tris, parts: fparts.map(p => ({ t0: p.t0, t1: p.t1, backM: p.backM })), jogsCut: new Set(roomCuts.filter(c => /-jog\d+-\d+$/.test(c.cut.other ?? '')).map(c => c.cut.other!.replace(/-\d+$/, ''))).size, cuts: probeCuts(fparts, [...roomCuts, ...(opening && part ? [{ e: part.e, cut: { a0: (opening.a0 - part.t0) / part.e.len, a1: (opening.a1 - part.t0) / part.e.len, z0: base - 1, z1: doorHead(base, groundM) } }] : [])]) });
  if (doorProbe.sink && !roomTier) for (const c of roomCuts) if (/:(retail|span|home)-door\d*$/.test(c.cut.other ?? '')) probeDoor(b.id, c.e, c.cut.a0, c.cut.a1);
  const roomed = roomCuts.length ? { cuts: roomCuts } : {};
  // Lane shop-interiors-20261211 (shopCornerWrap.ts, `?shopCornerWrap=0` off; note 816c73b2, HEMA Kinkerstraat 313): a
  // front reaching its run's end at a corner fronts the other street's run from the corner too.
  const spans = frontGroundOn() && (!input.host || input.host.mode === 'kit') ? spansOnRun(run.parts, s0, s1, base + groundM) : undefined;
  // homeDoors.ts: no front turns the corner onto the wall the homes' doors stand in (The Health House, Ferdinand Bolstraat 90:
  // a shop of 9 m on the long wall, the stairs in the side wall): they stand there on their own.
  const withHomes = <R extends { tris: SignTri[]; cuts?: Array<{ e: Edge; cut: WallCut }> }>(r: R): R => {
    if (!homesElsewhere.length || front.unitOwn || front.units?.length) return r;
    const alone = homeDoorsAlone(homesElsewhere, b.id, candidates, ring, base, groundM, origin, !!front.far, wallCuts);
    if (homeProbe && alone.count) homeProbe.alone = alone.count;
    return alone.count ? { ...r, tris: [...r.tris, ...alone.tris], cuts: [...(r.cuts ?? []), ...alone.cuts] } : r;
  };
  const wrapped = (r0: { tris: SignTri[]; placed?: boolean; cut?: { e: Edge; cut: WallCut }; cuts?: Array<{ e: Edge; cut: WallCut }> }) => {
    const r = { ...r0, placed: true, ...(spans ? { spans } : {}), ...(storeSpans ? { storeSpans } : {}) };
    if (!wrapOk || !shopCornerWrapOn() || front.span || front.redLight || input.host) return withHomes(r);
    const w = meetWrap ?? cornerWrap(run, s0, s1, filledRun && Math.min(along, L - along) <= WRAP_POINT_M + CORNER_SNAP_M ? (along <= L / 2 ? Math.min(along, WRAP_POINT_M) : Math.max(along, L - WRAP_POINT_M)) : wrapAlong, candidates, ring, filledRun);
    if (!w || unitOnWrap(w.e)) return withHomes(r);
    const at: [number, number] = [origin.lng + w.at[0] / kx, origin.lat + w.at[1] / M_PER_DEG_LAT];
    const r2 = retailFrontOn({ ...front, at, homeDoors: homesElsewhere.length ? homesElsewhere : undefined, ...(meetWrap ? { meet: 'near' as const } : {}) }, b, [w.e], ring, base, groundM, origin, streetM, roomTier, false, wallCuts);
    if (!r2.placed && !r2.tris.length) return withHomes(r);
    if (meetWrap) {
      // The chamfer pieces: a narrow front each, unlettered, over the whole piece; their cells are its backing.
      // A chamfer edge already on the main or the wrapped front's run is fronted by that front.
      const onRun = frontFitOn() ? new Set([...run.parts, ...steppedRun(w.e, ring).parts].map(p => p.e)) : new Set<Edge>();
      const pieces = w.chamfer.filter(c => !c.hole && c.len >= CHAMFER_FRONT_MIN_M && !onRun.has(c)).map(c => retailFrontOn({ ...front, at: [origin.lng + (c.x0 + c.x1) / 2 / kx, origin.lat + (c.y0 + c.y1) / 2 / M_PER_DEG_LAT], word: undefined, logo: undefined, units: undefined, besideSpec: undefined, homeDoors: undefined, meet: 'both', ...cornerBoardOf(front) }, b, [c], ring, base, groundM, origin, streetM, roomTier, false));
      return { tris: [...r.tris, ...r2.tris, ...pieces.flatMap(p => p.tris)], ...(r.cut ? { cut: r.cut } : {}), cuts: [...(r.cuts ?? []), ...(r2.cut ? [r2.cut] : []), ...(r2.cuts ?? []), ...pieces.flatMap(p => [...(p.cut ? [p.cut] : []), ...(p.cuts ?? [])])],
        ...(r.spans || r2.spans || pieces.some(p => p.spans) ? { spans: [...(r.spans ?? []), ...(r2.spans ?? []), ...pieces.flatMap(p => p.spans ?? [])] } : {}), ...(r.storeSpans || r2.storeSpans ? { storeSpans: [...(r.storeSpans ?? []), ...(r2.storeSpans ?? [])] } : {}) };
    }
    if (roomTier !== 'rooms' && !front.signOnly) frontGroundProbe.wrap?.(b.id, filledAsIs, w.chamfer.reduce((a, c) => a + c.len, 0));
    // Note 838bed6c (frontGround): the chamfer between the two runs is the store's too, its house cells dark backing.
    const chamfer = frontGroundOn() && w.chamfer.length ? w.chamfer.map(c => ({ e: c, a0: 0, a1: c.len, top: base + groundM })) : [];
    return { tris: [...r.tris, ...r2.tris], ...(r.cut ? { cut: r.cut } : {}), cuts: [...(r.cuts ?? []), ...(r2.cut ? [r2.cut] : []), ...(r2.cuts ?? [])], ...(r.spans || r2.spans || chamfer.length ? { spans: [...(r.spans ?? []), ...(r2.spans ?? []), ...chamfer] } : {}), ...(r.storeSpans ? { storeSpans: [...r.storeSpans, ...(r2.storeSpans ?? r2.spans ?? []), ...chamfer] } : {}) };
  };
  if (!opening || !part) return wrapped({ tris, ...roomed });
  const pl = part.e.len;
  return wrapped({ tris, cut: { e: part.e, cut: { a0: (opening.a0 - part.t0) / pl, a1: (opening.a1 - part.t0) / pl, z0: base - 1, z1: doorHead(base, groundM), other: `${b.id}:retail-door` } }, ...roomed });
}

/**
 * Lane ground-floor (`?groundFloor=1`): the front is the whole street run, its ground storey drawn from the record
 * (retailFront.ts groundFloorFrontTris) and the wall cut away behind it on every part of the run. The storey's top is the
 * record's first-floor line when it lies within GROUND_TOP_TRUST_M of the mesher's ground storey, else the mesher's.
 */
const GROUND_TOP_TRUST_M = 1.6;
/** A ground-floor record's wall may stand this much further from the shop's point than the nearest wall (m). */
export const GF_WALL_SLACK_M = 2.0;
/** A run longer than the read's wall by this factor draws the front over the read's wall length only. */
const GF_SPAN_SLACK = 1.25;
function groundFloorFrontOn(front: NonNullable<MeshBuilding['retailFront']>, gf: GroundFloorDraw, b: MeshBuilding, run: ReturnType<typeof steppedRun<Edge>>, e: { x0: number; y0: number; ux: number; uy: number; nx: number; ny: number }, base: number, groundM: number, along: number, pavementM?: number, opts?: { exact?: { s0: number; s1: number }; host?: boolean; roomTier?: 'walls' | 'rooms' }): { tris: SignTri[]; cuts?: Array<{ e: Edge; cut: WallCut }>; spans?: FrontSpan<Edge>[] } {
  const L = run.len;
  // The read's fractions are of its cut's wall (spanM); a run much longer than that (a corner block, a stepped run of
  // several fronts) draws the front over spanM around the shop's point, not stretched over the whole run.
  const span = gf.spanM && L > gf.spanM * GF_SPAN_SLACK + 0.5 ? gf.spanM : L - 0.04;
  // Lane shop-host-fit: a ground-floor unit (template-units.ts) gives its own piece of the run.
  const exact = opts?.exact, s0 = exact ? Math.max(0.02, exact.s0) : Math.max(0.02, Math.min(L - 0.02 - span, along - span / 2)), s1 = exact ? Math.min(L - 0.02, exact.s1) : s0 + span;
  if (s1 - s0 < 1.2) return { tris: [] };
  const topM = Math.max(2.6, Math.min(7, gf.groundTopM !== undefined && Math.abs(gf.groundTopM - groundM) <= GROUND_TOP_TRUST_M ? gf.groundTopM : groundM));
  const shopCell = b.layers && b.layers.ground < BAY_LAYER_COUNT && (SHOP_KINDS as readonly string[]).includes(BAY_ENTRIES[b.layers.ground]?.kind ?? '') ? b.layers.ground : undefined;
  const input = { template: front.template, word: front.word, ...(front.quietSign ? { quietSign: true } : {}), ...(front.plainBoard ? { plainBoard: true } : {}), ...(front.ownWord ? { ownWord: true } : {}), seed: b.id, ...(front.far ? { far: true } : {}), ...(front.logo ? { logo: front.logo } : {}), ...(front.letters !== undefined ? { letters: front.letters } : {}), ...(front.paint ? { paint: front.paint } : {}), ...(front.bike ? { bike: front.bike } : {}), ...(front.awning ? { awning: front.awning } : {}), ...(front.goods !== undefined ? { goods: front.goods } : {}), ...(front.goods2 !== undefined ? { goods2: front.goods2 } : {}), ...(front.variety !== undefined ? { variety: front.variety } : {}), ...(front.faces !== undefined ? { faces: front.faces } : {}), ...(front.chain ? { chain: front.chain } : {}), ...(front.frameHex ? { frameHex: front.frameHex } : {}), ...(shopCell !== undefined ? { interior: { layer: shopCell, rect: puiInteriorUv() } } : {}), ...(front.brand ? { brand: front.brand } : {}), ...(b.wallHex ? { wallHex: b.wallHex } : {}), ...(front.neutral ? { neutral: true } : {}), ...(pavementM !== undefined ? { pavementM } : {}) , ...(opts?.host ? { hostLook: true, ...(front.board ? { board: front.board } : {}), ...(front.measuredPaint ? { paint: front.measuredPaint } : {}) } : {}),
    // Lane shop-interiors-20261211 (`?shop3dInteriors`, note 816c73b2): the storey is cut whole, so each shop opening
    // carries its 3D room, tiered by the near-room tier.
    ...(shop3dInteriorsOn() ? { gfRooms: true, ...(opts?.roomTier ? { roomTier: opts.roomTier } : {}) } : {}) };
  const tris0 = groundFloorFrontTris(input, gf, e, s0, s1, base, base + topM);
  const tris: SignTri[] = frontFitOn() ? clipTrisAlong(tris0 as SignTri[], e, 0, L) : tris0;
  const placedGf = tris.length > 0 || (opts?.roomTier === 'rooms' && s1 - s0 >= 1.2 - 1e-6);
  if (!placedGf) return { tris };
  const cuts = run.parts.filter(p => p.t1 - p.t0 > 0.05 && p.backM < 0.6).map(p => ({ e: p.e, cut: { a0: Math.max(0, (Math.max(s0, p.t0) - p.t0) / p.e.len), a1: Math.min(1, (Math.min(s1, p.t1) - p.t0) / p.e.len), z0: base - 1, z1: base + topM, other: `${b.id}:ground-floor` } }));
  const spans = frontGroundOn() ? spansOnRun(run.parts, s0, s1, base + topM) : undefined;
  if (frontProbe.sink) frontProbe.sink({ id: b.id, path: 'groundFloor', template: front.template, ...(opts?.roomTier ? { tier: opts.roomTier } : {}), e, L, s0, s1, z0: base, z1: base + topM, tris, parts: run.parts.map(p => ({ t0: p.t0, t1: p.t1, backM: p.backM })), cuts: probeCuts(run.parts, cuts) });
  return { tris, cuts, ...(spans ? { spans } : {}) };
}

/** Lane shop-host-fit: the unit fronts of a several-business pand (retailFrontOn); null when no unit lands on a wall. */
function unitFronts(front: NonNullable<MeshBuilding['retailFront']>, units: NonNullable<NonNullable<MeshBuilding['retailFront']>['units']>, b: MeshBuilding, candidates: readonly Edge[], ring: readonly Edge[], base: number, groundM: number, origin: Origin, roomTier?: 'walls' | 'rooms'): { tris: SignTri[]; cuts: Array<{ e: Edge; cut: WallCut }> } | null {
  const kx = mPerDegLng(origin.lat), tris: SignTri[] = [], cuts: Array<{ e: Edge; cut: WallCut }> = [];
  const own = units.find(u => u.template === front.template && (u.word ?? '') === (front.word ?? '')) ?? units.find(u => u.template === front.template);
  for (const u of units) {
    const ax = (u.s[0] - origin.lng) * kx, ay = (u.s[1] - origin.lat) * M_PER_DEG_LAT, bx = (u.s[2] - origin.lng) * kx, by = (u.s[3] - origin.lat) * M_PER_DEG_LAT;
    const mx = (ax + bx) / 2, my = (ay + by) / 2;
    let best: Edge | null = null, bestD = Infinity;
    for (const e of candidates) {
      if (e.hole || e.len < 1.2) continue;
      const dx = e.x1 - e.x0, dy = e.y1 - e.y0, t = Math.max(0, Math.min(1, ((mx - e.x0) * dx + (my - e.y0) * dy) / (e.len * e.len)));
      const d = Math.hypot(mx - e.x0 - dx * t, my - e.y0 - dy * t);
      if (d < bestD) { bestD = d; best = e; }
    }
    if (!best || bestD > 3) continue;
    const run = steppedRun(best, ring), e = { x0: run.x0, y0: run.y0, ux: run.ux, uy: run.uy, nx: run.nx, ny: run.ny };
    const on = (x: number, y: number) => Math.max(0, Math.min(run.len, (x - e.x0) * e.ux + (y - e.y0) * e.uy));
    const s0 = Math.min(on(ax, ay), on(bx, by)), s1 = Math.max(on(ax, ay), on(bx, by)), W = s1 - s0;
    if (W < 1.2) continue;
    const member: NonNullable<MeshBuilding['retailFront']> = u === own ? front : { template: u.template, at: [(u.s[0] + u.s[2]) / 2, (u.s[1] + u.s[3]) / 2], ...(u.word ? { word: u.word } : {}), ...(u.logo ? { logo: u.logo } : {}), ...(u.chain ? { chain: u.chain } : {}), ...(front.letters !== undefined ? { letters: front.letters } : {}), ...(front.shopRoom !== undefined ? { shopRoom: front.shopRoom } : {}) };
    const boardHex = u === own ? hostBoardHex(front, b.id) : hostBoardHex(member, b.id);
    const gf = hostGroundFloor({ runM: W, groundM: Math.min(Math.max(2.8, groundM), 4.6), seed: `${b.id}:${u.s[0]}`, ...(boardHex ? { boardHex } : {}) });
    if (!gf) continue;
    const r = groundFloorFrontOn(member, { ...gf, spanM: W }, b, run, e, base, groundM, (s0 + s1) / 2, undefined, { exact: { s0, s1 }, host: true, roomTier });
    tris.push(...r.tris); if (r.cuts) cuts.push(...r.cuts);
  }
  return tris.length ? { tris, cuts } : null;
}

/** Lane shop-host-fit: a synthesised pui's board, the tenant's (a chain's own board is drawn from its chain row). */
function hostBoardHex(front: NonNullable<MeshBuilding['retailFront']>, seed: string): string | undefined {
  if (front.chain) return undefined;
  const look = TEMPLATE_LOOKS[front.template];
  return front.board?.fascia ?? front.paint ?? (look && look.board !== 'frame' && look.mount !== 'wall' ? (front.logo || front.brand || front.frameHex || front.neutral ? undefined : tradeScheme(front.template, seed, front.word)?.fascia) ?? look.fascia : undefined);
}
const edgeKey = (x: number, y: number) => `${Math.round(x * 10)},${Math.round(y * 10)}`;

/** Edges whose directions differ by less than this read as one wall (a curve or a slight kink). */
export const RUN_TURN_DEG = 25;
const COS_RUN = Math.cos(RUN_TURN_DEG * Math.PI / 180);

/**
 * A ring's visible walls grouped into runs: consecutive exposed edges that meet end to end
 * and turn by less than RUN_TURN_DEG, laid out as one facade. A hidden (party) wall or a
 * real corner ends a run.
 */
/** Sub-fronts: the party-wall break's width (m) and its shade of the pand's wall tint. */
const PARTY_BREAK_M = 0.16, PARTY_BREAK_SHADE = 0.62;
/** A party wall runs back along the edge it hides: directions within ~11 degrees of opposite (hiddenByNeighbour). */
const PARTY_BACK_COS = 0.98;
/** A record's sub-fronts (fractions left to right as seen) as spans of the run in metres, each with its wall tint. */
function subFrontSpans(subs: ReadonlyArray<{ a0: number; a1: number; wallHex?: string }>, ltr: boolean, len: number, jitter: number, wall: [number, number, number]) {
  return subs.map(f => {
    const [r, g, bl] = f.wallHex && /^#[0-9a-f]{6}$/i.test(f.wallHex) ? parseHex(f.wallHex) : wall;
    return { a0: (ltr ? f.a0 : 1 - f.a1) * len, a1: (ltr ? f.a1 : 1 - f.a0) * len, rgb: [Math.min(255, r * jitter), Math.min(255, g * jitter), Math.min(255, bl * jitter)] as [number, number, number] };
  }).sort((p, q) => p.a0 - q.a0);
}
/** How far the wall above a lower sub-front stands back (m), and how deep a sub-front's own crown roof runs. */
const STEP_NOTCH_M = 0.8, STEP_CROWN_DEPTH_M = 1.2;
type StepSpan = { a0: number; a1: number; topZ: number; crown?: RowCrown; gable?: GableShape; riseM?: number };
/** Sub-fronts with a step on the run (metres along it, the run's direction), each with its wall top in mesh z. */
/** Each edge of a run on its own bay grid (facadeLayout edgeLayout: the grid the extras draw on), numbered on from the
 *  run's start: u0 is the bays before it. */
export function rowEdgeGrid(layout: RunLayout, lens: readonly number[]): { u0: number; bays: number }[] {
  let u = 0;
  return lens.map((len, k) => { const bays = edgeLayout(layout, k, len).bays, g = { u0: u, bays }; u += bays; return g; });
}
/** House rows: a series member's step crown (raised front or stated gable) wears white stone coping and trim; the
 *  building's accent is its shopfront paint there (Kinkerstraat 65's yellow, 69's black). */
export const ROW_CROWN_TRIM_HEX = '#f1ece2';
function stepSpans(subs: ReadonlyArray<{ a0: number; a1: number; step?: { wallTopM: number; crown?: RowCrown; gable?: GableShape; riseM?: number } | null }>, ltr: boolean, len: number, base: number): StepSpan[] | null {
  if (subs.some(f => !f.step)) return null;
  return subs.map(f => ({ a0: (ltr ? f.a0 : 1 - f.a1) * len, a1: (ltr ? f.a1 : 1 - f.a0) * len, topZ: base + f.step!.wallTopM,
    ...(f.step!.crown ? { crown: f.step!.crown, gable: f.step!.gable, riseM: f.step!.riseM } : {}) })).sort((p, q) => p.a0 - q.a0);
}
/** A stepped-down span of a row member's street wall: the edge frame (mesh metres), the span along it and its own top. */
export interface RowLowStep { x0: number; y0: number; ux: number; uy: number; nx: number; ny: number; a0: number; a1: number; z: number }
/** Drop the wall extras (from index `from`) standing wholly above a stepped-down front's top in front of its span: the
 *  run's cornice, sills and frames of storeys that front does not have (Herengracht 69 under 71-73's line). */
export function rowStepLow(tris: { p: readonly (readonly number[])[] }[], from: number, steps: readonly RowLowStep[]): void {
  let w = from;
  for (let i = from; i < tris.length; i++) {
    const t = tris[i], zMin = Math.min(...t.p.map(q => q[2]));
    const cx = t.p.reduce((a, q) => a + q[0], 0) / t.p.length, cy = t.p.reduce((a, q) => a + q[1], 0) / t.p.length;
    const above = steps.some(st => { const dx = cx - st.x0, dy = cy - st.y0, a = dx * st.ux + dy * st.uy, o = dx * st.nx + dy * st.ny;
      return zMin > st.z + 0.02 && a > st.a0 + 1e-3 && a < st.a1 - 1e-3 && o > -0.2 && o < 2; });
    if (!above) tris[w++] = t as never;
  }
  tris.length = w;
}
function edgeOf(x0: number, y0: number, x1: number, y1: number): Edge {
  const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy);
  return { x0, y0, x1, y1, len, nx: dy / len, ny: -dx / len, hole: false };
}
/** A wall quad cut at the sub-front boundaries, each piece stopped at its front's top (dropped when it starts above). */
function clipToSteps<Q extends { kind: string; u0: number; u1: number; v0?: number; v1: number; z0: number; z1: number; along0: number; along1: number }>(q: Q, steps: readonly StepSpan[], s: number, len: number): Q[] {
  if (q.kind !== 'upper' && q.kind !== 'upper-wall' && q.kind !== 'parapet') return [q];
  const A0 = s + q.along0 * len, A1 = s + q.along1 * len, out: Q[] = [];
  const u = (a: number) => q.u0 + (q.u1 - q.u0) * (a - A0) / (A1 - A0), v = (z: number) => (q.v0 ?? 0) + (q.v1 - (q.v0 ?? 0)) * (z - q.z0) / (q.z1 - q.z0);
  for (const st of steps) {
    const a0 = Math.max(A0, st.a0), a1 = Math.min(A1, st.a1);
    if (a1 - a0 < 1e-6 || st.topZ <= q.z0 + 1e-3) continue;
    const z1 = Math.min(q.z1, st.topZ);
    out.push({ ...q, u0: u(a0), u1: u(a1), along0: (a0 - s) / len, along1: (a1 - s) / len, z1, v1: v(z1) });
  }
  return out;
}
/** A wall quad cut at the sub-front spans (metres along the run), each piece in its front's tint (the centrum look's
 *  houses on the grid). Only the upper wall kinds; the ground storey keeps its paint. */
function tintBySubFront<Q extends { kind: string; u0: number; u1: number; along0: number; along1: number; tint: [number, number, number, number] }>(q: Q, spans: ReadonlyArray<{ a0: number; a1: number; rgb: [number, number, number] }>, s: number, len: number): Q[] {
  if (q.kind !== 'upper' && q.kind !== 'upper-wall' && q.kind !== 'parapet') return [q];
  const A0 = s + q.along0 * len, A1 = s + q.along1 * len, out: Q[] = [];
  if (!(A1 - A0 > 1e-6)) return [q];
  const u = (a: number) => q.u0 + (q.u1 - q.u0) * (a - A0) / (A1 - A0);
  let a = A0;
  for (const sp of spans) {
    const a0 = Math.max(a, sp.a0), a1 = Math.min(A1, sp.a1);
    if (a1 - a0 < 1e-6) continue;
    if (a0 > a + 1e-6) out.push({ ...q, u0: u(a), u1: u(a0), along0: (a - s) / len, along1: (a0 - s) / len });
    out.push({ ...q, u0: u(a0), u1: u(a1), along0: (a0 - s) / len, along1: (a1 - s) / len, tint: [sp.rgb[0], sp.rgb[1], sp.rgb[2], q.tint[3]] });
    a = a1;
  }
  if (A1 > a + 1e-6) out.push({ ...q, u0: u(a), u1: u(A1), along0: (a - s) / len, along1: (A1 - s) / len });
  return out;
}
/** [a0, a1] cut at each inner sub-front boundary, the PARTY_BREAK_M around it flagged as the break. */
function splitAtBreaks(a0: number, a1: number, subs: ReadonlyArray<{ a0: number; a1: number }> | null): Array<[number, number, boolean]> {
  if (!subs || subs.length < 2) return [[a0, a1, false]];
  const cuts: Array<[number, number]> = subs.slice(1).map(f => [f.a0 - PARTY_BREAK_M / 2, f.a0 + PARTY_BREAK_M / 2]);
  const out: Array<[number, number, boolean]> = [];
  let a = a0;
  for (const [c0, c1] of cuts) {
    if (c1 <= a || c0 >= a1) continue;
    if (c0 > a) out.push([a, c0, false]);
    out.push([Math.max(a, c0), Math.min(a1, c1), true]);
    a = Math.min(a1, c1);
  }
  if (a < a1) out.push([a, a1, false]);
  return out;
}

/** Whether a wall's edge runs left to right as seen from the street in front of it (x east, y north, outward normal). */
function seenLeftToRight(e: Edge): boolean { return (e.x1 - e.x0) * -e.ny + (e.y1 - e.y0) * e.nx >= 0; }

/**
 * House rows (lane R): a series member's stated dressing on one edge of its street run. The windows are the record's
 * boxes (the box placement puts each drawn window exactly on its box), in the edge's metres and the wall's z; each
 * carries its upper storey (1 = first above the ground, by sill order) and the head dressing of its front span.
 */
/** A row front's read street door on a wall (m along it from the wall's start): its index of the ground openings as seen,
 *  else its side (as the ground door is placed); undefined when the record reads no door (the stoop keeps its stated end). */
export function stoopAt(door: { side: string; index?: number; bays?: number } | undefined, ltr: boolean, runM: number, edgeStartM: number): { at: number; exact: boolean } | undefined {
  if (!door) return undefined;
  const exact = door.index !== undefined && !!door.bays;
  const seen = exact ? (door.index! + 0.5) / door.bays! : door.side === 'left' ? 0.001 : door.side === 'right' ? 0.999 : 0.5;
  return { at: (ltr ? seen : 1 - seen) * runM - edgeStartM, exact };
}
/** A row front's read street door on a run of `bays` layout bays: its bay, and whether that bay is drawn mirrored because
 *  the read door sits on the other side of its bay from the preset's door axis `axis` (0-1 across the bay). Herengracht
 *  144: a 4.3 m front is one bay, so its read right-hand door drew at the preset's left. */
export function rowDoorBay(door: { side: string; index?: number; bays?: number }, ltr: boolean, bays: number, axis: number): { bay: number; mirror: boolean } {
  const seen = door.index !== undefined && door.bays ? (door.index + 0.5) / door.bays : door.side === 'left' ? 0.001 : door.side === 'right' ? 0.999 : 0.5;
  const f = ltr ? seen : 1 - seen, bay = Math.max(0, Math.min(bays - 1, Math.floor(f * bays))), local = f * bays - bay;
  return { bay, mirror: Math.abs(1 - axis - local) + 1e-6 < Math.abs(axis - local) };
}
function rowDressOnEdge(b: MeshBuilding, runM: number, edgeStartM: number, edgeM: number, ltr: boolean, base: number, boxed: boolean, stoopRun = true): NonNullable<ExtraContext['rowDress']> {
  const boxes = boxed ? b.specRecipe?.windowBoxes ?? [] : [], heads = b.rowDress?.heads ?? [];
  // No boxes on this run (the record has none, or the run is not the traced front): the grid's windows, the heads by
  // the edge's place on the run (headsAt in facadeOrnaments).
  // The stoop's door side as seen from the street, on this wall's own x (seenLeftToRight: left is the start).
  const st = b.rowDress?.stoop, place = st ? stoopAt(b.rowDress?.door, ltr, runM, edgeStartM) : undefined;
  // One stoop per front: on its longest street run (stoopRun), on the wall of that run its read door is on (Herengracht 132,
  // 148: a front drawn as several walls or runs drew a stoop on each).
  const stoopHere = st && stoopRun && (place === undefined || (place.at >= 0 && place.at <= edgeM));
  const stoop = { ...(st && stoopHere ? { stoop: { end: st.side === 'centre' ? 'centre' as const : (st.side === 'left') === ltr ? 'start' as const : 'end' as const, ...(st.steps === false ? { steps: false as const } : {}), ...(st.form ? { form: st.form } : {}), ...(st.railing ? { railing: true as const } : {}), ...(st.doorcase ? { doorcase: st.doorcase } : {}), ...(place ? { at: +place.at.toFixed(3), ...(place.exact ? { exact: true as const } : {}) } : {}) } } : {}), ...(b.rowDress?.door?.doorcase ? { doorcase: b.rowDress.door.doorcase } : {}), ...(b.rowDress?.balcony ? { balcony: b.rowDress.balcony } : {}), ...(b.rowDress?.erker && runM / 2 - edgeStartM > 0 && runM / 2 - edgeStartM < edgeM ? { erker: { storeys: b.rowDress.erker.storeys, kind: b.rowDress.erker.kind, ...(b.rowDress.erker.roofBalcony ? { roofBalcony: true as const } : {}), ...(b.rowDress.erker.width ? { width: b.rowDress.erker.width } : {}), ...(b.rowDress.erker.side ? { end: (b.rowDress.erker.side === 'left') === ltr ? 'start' as const : 'end' as const } : {}), at: +(runM / 2 - edgeStartM).toFixed(3) } } : {}), ...(b.rowDress?.windowShare ? { windowShare: b.rowDress.windowShare } : {}), ...(b.rowDress?.glazing ? { glazing: b.rowDress.glazing } : {}), ...(b.rowDress?.floorsM ? { floorsM: b.rowDress.floorsM } : {}), ...(b.rowDress?.groundWalls ? { groundWalls: b.rowDress.groundWalls.map(g => ({ x0: (ltr ? g.a0 : 1 - g.a1) * runM - edgeStartM, x1: (ltr ? g.a1 : 1 - g.a0) * runM - edgeStartM, hex: g.hex, top: g.top })) } : {}), ...(b.rowDress?.mullionShare ? { mullionShare: b.rowDress.mullionShare } : {}), ...(b.rowDress?.basements ? { basements: b.rowDress.basements.map(g => { const x = (a0: number, a1: number): [number, number] => [(ltr ? a0 : 1 - a1) * runM - edgeStartM, (ltr ? a1 : 1 - a0) * runM - edgeStartM]; const [x0, x1] = x(g.a0, g.a1); return { x0, x1, hex: g.hex, head: g.head, doors: g.doors.map(([p, q]) => x(p, q)) }; }) } : {}), ...(b.rowDress?.warehouseBays && (!b.specRecipe?.frontSpanM || runTakesSteps(runM, b.specRecipe.frontSpanM)) ? { warehouseBays: b.rowDress.warehouseBays.map(w => ({ x0: (ltr ? w.a0 : 1 - w.a1) * runM - edgeStartM, x1: (ltr ? w.a1 : 1 - w.a0) * runM - edgeStartM, ...(w.shutterHex ? { shutterHex: w.shutterHex } : {}), ...(w.groundShutters === false ? { groundShutters: false } : {}), ...(w.shutterStoreys ? { shutterStoreys: w.shutterStoreys } : {}), ...(w.quoins ? { quoins: true as const } : {}), ...(w.archedImposts ? { archedImposts: true as const } : {}), ...(w.hoist ? { hoist: true as const } : {}), ...(w.sideBays !== undefined ? { sideBays: w.sideBays } : {}), ...(w.groundDoorHex ? { groundDoorHex: w.groundDoorHex } : {}), ...(w.frameHex ? { frameHex: w.frameHex } : {}), ...(w.sideFrameHex ? { sideFrameHex: w.sideFrameHex } : {}), ...(w.sideShape ? { sideShape: w.sideShape } : {}), ...(w.continuousShaft ? { continuousShaft: true as const } : {}), ...(w.variant ? { variant: w.variant } : {}) })) } : {}), ...(b.rowDress?.shopFront ? { shopFront: { frameHex: b.rowDress.shopFront.frameHex, doorEnd: b.rowDress.shopFront.side === 'centre' ? 'centre' as const : (b.rowDress.shopFront.side === 'left') === ltr ? 'start' as const : 'end' as const } } : {}) };
  // A member with raised fronts hangs its heads only on the run its fronts were measured on (rowFront.ts frontSpanM).
  const off = !boxed && !!b.specRecipe?.subFronts?.some(f => f.step) && !!b.specRecipe.frontSpanM;
  if (!boxes.length) return { ...stoop, ...(b.rowDress?.cornice ? { cornice: b.rowDress.cornice } : {}), ...(b.rowDress?.corniceDress ? { corniceDress: b.rowDress.corniceDress } : {}), heads: (off ? [] : heads).map(h => ({ ...h, x0: (ltr ? h.a0 : 1 - h.a1) * runM - edgeStartM, x1: (ltr ? h.a1 : 1 - h.a0) * runM - edgeStartM })) };
  const sills = [...new Set(boxes.map(w => Math.round(w.sillM * 10) / 10))].sort((p, q) => p - q);
  const windows = boxes.flatMap(w => {
    const mid = (w.a0 + w.a1) / 2, storey = sills.indexOf(Math.round(w.sillM * 10) / 10) + 1;
    const head = heads.find(h => mid >= h.a0 - 1e-6 && mid <= h.a1 + 1e-6 && (!h.storeys || h.storeys.includes(storey)));
    const x0 = (ltr ? w.a0 : 1 - w.a1) * runM - edgeStartM, x1 = (ltr ? w.a1 : 1 - w.a0) * runM - edgeStartM;
    if (x1 <= 0.05 || x0 >= edgeM - 0.05) return [];
    return [{ x0, x1, z0: base + w.sillM, z1: base + w.headM, storey, ...(head ? { shape: head.shape, dressing: head.dressing } : {}) }];
  });
  return { ...stoop, ...(b.rowDress?.cornice ? { cornice: b.rowDress.cornice } : {}), ...(b.rowDress?.corniceDress ? { corniceDress: b.rowDress.corniceDress } : {}), windows };
}

/** The shell's one centred window per cell, as curvedFacets reads a row. */
const SHELL_CURVE_ROW = { axes: [0.5], width: 0.45, sill: 0.2, head: 0.84 };

export function wallRuns(rings: readonly (readonly Edge[])[], hidden: (e: Edge) => boolean): Array<Array<{ e: Edge }>> {
  const runs: Array<Array<{ e: Edge }>> = [];
  for (const ring of rings) {
    const n = ring.length;
    if (!n) continue;
    const joins = (a: Edge, b: Edge) => !hidden(a) && !hidden(b) && Math.hypot(a.x1 - b.x0, a.y1 - b.y0) < 0.05
      && ((a.x1 - a.x0) * (b.x1 - b.x0) + (a.y1 - a.y0) * (b.y1 - b.y0)) / (a.len * b.len) >= COS_RUN;
    // Start at an edge that does not join its predecessor, so no run wraps round the ring's start.
    // A ring that joins all the way round (a round building) is one run from edge 0.
    const start = Math.max(0, ring.findIndex((e, i) => !joins(ring[(i - 1 + n) % n], e)));
    let run: Array<{ e: Edge }> = [];
    for (let k = 0; k < n; k++) {
      const e = ring[(start + k) % n];
      if (hidden(e)) { if (run.length) runs.push(run); run = []; continue; }
      if (run.length && !joins(run[run.length - 1].e, e)) { runs.push(run); run = []; }
      run.push({ e });
    }
    if (run.length) runs.push(run);
  }
  return runs;
}

/**
 * Build one chunk. Walls shared exactly with a taller-or-equal neighbour in
 * the same chunk (party walls between terraced houses, the bulk of a canal
 * belt's edges) are skipped: nobody sees them, and they are about half the
 * vertices of a naive mesh.
 */
function sourceEdgeFor(b:MeshBuilding,e:Edge){
 const exact=(a:number,b:number)=>Math.abs(a-b)<1e-8;
 const match=b.surveyedEnvelope?.edges.find(s=>exact(s.start[0],e.x0)&&exact(s.start[1],e.y0)&&exact(s.end[0],e.x1)&&exact(s.end[1],e.y1)||exact(s.end[0],e.x0)&&exact(s.end[1],e.y0)&&exact(s.start[0],e.x1)&&exact(s.start[1],e.y1));
 if(!match)return;const reversed=!exact(match.start[0],e.x0)||!exact(match.start[1],e.y0);
 return {binding:match,segments:reversed?match.segments.map(s=>({...s,t0:1-s.t1,t1:1-s.t0,z0:s.z1,z1:s.z0})).reverse():match.segments};
}
function validatedSourceBuilding(input:MeshBuilding,origin:Origin):MeshBuilding{
 const binding=input.surveyedEnvelope;if(!binding)return input;
 const valid=binding.nativeParentId===input.id&&binding.meshOrigin.lng===origin.lng&&binding.meshOrigin.lat===origin.lat&&input.polygons.length===1&&input.polygons[0].length===1&&binding.installedFootprintFingerprint===envelopeFootprintFingerprint({type:'Polygon',coordinates:input.polygons[0]})&&input.plainLayer!==undefined&&!!input.lid;
 const edges=input.polygons.flatMap(p=>p.flatMap((ring,i)=>ringEdges(ring,origin,i>0)));
 if(!valid||edges.length!==binding.edges.length||!edges.every(e=>{const source=sourceEdgeFor(input,e);return source&&source.segments.length&&Math.abs(source.segments[0].t0)<1e-8&&Math.abs(source.segments[source.segments.length-1].t1-1)<1e-8&&source.segments.every((s,i)=>[s.t0,s.t1,s.z0,s.z1].every(Number.isFinite)&&s.t1>s.t0&&(!i||Math.abs(s.t0-source.segments[i-1].t1)<1e-8));}))return{...input,surveyedEnvelope:undefined};return input;
}
function sourceWallCutGroups(b:MeshBuilding,edges:readonly Edge[]){
 if(!b.surveyedEnvelope)return[{b,edges}];
 return edges.flatMap(e=>{const s=sourceEdgeFor(b,e)!;return s.segments.map(p=>({b:{...b,heightM:Math.min(p.z0,p.z1)},edges:[{...e,x0:e.x0+(e.x1-e.x0)*p.t0,y0:e.y0+(e.y1-e.y0)*p.t0,x1:e.x0+(e.x1-e.x0)*p.t1,y1:e.y0+(e.y1-e.y0)*p.t1,len:e.len*(p.t1-p.t0)}]}));});
}
/**
 * `mode: 'extras'` builds only the facade extras (facadeExtras.ts) of these buildings: they are a
 * separate, near-camera chunk, too many triangles to draw across the whole resident city.
 */
/** An arch unit's bay in chunk metres: along `u`, out `n`, the opening's half width, the bay's middle on the
 *  viaduct's face, the room's head and where its box's front wall stands along `n` (archUnits.ts archUnitRing). */
function archRoomFrame(row: ArchUnitRow, origin: { lng: number; lat: number }) {
  const at = ([lng, lat]: readonly [number, number]): [number, number] => [(lng - origin.lng) * mPerDegLng(origin.lat), (lat - origin.lat) * M_PER_DEG_LAT];
  const r = { ...row, a: at(row.a), b: at(row.b) }, { len, u, n, half } = archUnitShape(r);
  const mid: [number, number] = [r.a[0] + u[0] * len / 2, r.a[1] + u[1] * len / 2];
  return { u, n, half, head: archRoomHead(r), mid, backAt: r.a[0] * n[0] + r.a[1] * n[1] - ARCH_UNIT.backM };
}

/** The openings read on an end wall, each on the cell whose window is nearest its shape; a strip whose openings overlap stays plain. */
function endPlacement(read: readonly EndOpening[], b: MeshBuilding, lengthM: number, base: number, top: number): Placement | null {
  const own = b.layers && cellUnit(b.layers.upper), rect = b.layers && groundOpeningRect(b.layers.door, 'door', b.openings);
  if (!own) return null;
  const door: WindowUnit | null = !rect ? null : { layer: b.layers!.door, aspect: 0.45, margin: { l: 0, r: 0, t: 0, b: 0 }, uv: rect };
  const boxes: WindowBox[] = read.filter(o => !o.door || door).flatMap(inLights).map(o => ({ a0: o.a0, a1: o.a1, sillM: o.sillM + base, headM: o.headM + base, ...(o.door ? { kind: 'door' } : {}) }));
  // One strip of wall per column: beside one another, windows of an end wall seldom share a row.
  const columns: { a0: number; a1: number; boxes: WindowBox[] }[] = [];
  for (const box of boxes.sort((p, q) => p.a0 - q.a0)) {
    const last = columns.at(-1);
    if (last && box.a0 < last.a1 + 0.1) { last.a1 = Math.max(last.a1, box.a1); last.boxes.push(box); } else columns.push({ a0: box.a0, a1: box.a1, boxes: [box] });
  }
  const out: Placement = { windows: [], walls: [] };
  columns.forEach((column, i) => {
    const s0 = i ? (columns[i - 1].a1 + column.a0) / 2 : 0, s1 = i + 1 < columns.length ? (column.a1 + columns[i + 1].a0) / 2 : lengthM;
    const shift = <T extends { a0: number; a1: number }>(p: T, d: number): T => ({ ...p, a0: p.a0 + d, a1: p.a1 + d });
    const placed = placeOnBoxes(column.boxes.map(b => shift(b, -s0)), box => box.kind === 'door' ? door : nearestCellUnit(box, own), { lengthM: s1 - s0, z0: base, z1: top }, Infinity);
    out.walls.push(...(placed ? placed.walls.map(w => shift(w, s0)) : [{ a0: s0, a1: s1, z0: base, z1: top }]));
    if (placed) out.windows.push(...placed.windows.map(w => shift(w, s0)));
  });
  return out;
}

function probedWall(run: readonly Edge[], topM: number, streetM: (e: Edge) => number): NonNullable<LayoutProbeRun['wall']> {
  const first = run[0], last = run[run.length - 1], from: [number, number] = [first.x0, first.y0], to: [number, number] = [last.x1, last.y1], ltr = seenLeftToRight(first);
  const long = run.reduce((p, q) => (q.len > p.len ? q : p));
  return { left: ltr ? from : to, right: ltr ? to : from, topM, bearingDeg: (Math.atan2(first.nx, first.ny) * 180 / Math.PI + 360) % 360, streetM: streetM(long) };
}

/** A photographed front in the metres of one edge of its run, which starts `from` along it. */
function readOnEdge(read: StreetParts, from: number): PostwarFront {
  const shift = <T extends { a0: number; a1: number }>(o: T): T => ({ ...o, a0: o.a0 - from, a1: o.a1 - from });
  return { read: { openings: read.openings.map(shift), stairs: read.stairs.map(shift), garages: read.garages.map(shift), balconies: read.balconies.map(b => ({ ...shift(b), ...(b.door ? { door: shift(b.door) } : {}) })) } };
}

/** A unit's fronts under the viaduct in chunk metres, with the glass their room shows through. */
const viaductFrontsIn = (fronts: readonly ViaductFront[], origin: Origin) => fronts.map(f => {
  const at = ([lng, lat]: readonly [number, number]): [number, number] => [(lng - origin.lng) * mPerDegLng(origin.lat), (lat - origin.lat) * M_PER_DEG_LAT], front = { ...f, a: at(f.a), b: at(f.b) };
  return { front, opening: viaductRoomOpening(front) };
});
/** Does the ray (ox, oy) + t (dx, dy), 0 <= t <= maxT, cross segment `s`? */
function segmentHit(ox: number, oy: number, dx: number, dy: number, maxT: number, segs: ArrayLike<number>, s: number): boolean {
  const ax = segs[s * 4], ay = segs[s * 4 + 1], sx = segs[s * 4 + 2] - ax, sy = segs[s * 4 + 3] - ay, den = dx * sy - dy * sx;
  if (Math.abs(den) < 1e-9) return false;
  const qx = ax - ox, qy = ay - oy, t = (qx * sy - qy * sx) / den, u = (qx * dy - qy * dx) / den;
  return t >= 0 && t <= maxT && u >= 0 && u <= 1;
}

export function buildChunk(buildings: readonly MeshBuilding[], origin: Origin, mode: 'walls' | 'extras' | 'shell' | 'rooms' | 'cellRooms' = 'walls', streets?: Float32Array, context: readonly MeshBuilding[] = [], hostOpenings: readonly ChunkHostOpeningConfig[] = [], options: ChunkOptions = {}): Chunk {
  const recordMode = !!options.facadeRecord && mode === 'walls';
  // Contact shade (`?contactShade=1`, look/contactShadeGlsl.ts): the near chunk's walls carry their crown line and the
  // shade under projecting parts in accent.a (the foot band is the shader's), its extras' soffits.
  const shadeOn = !recordMode && (mode === 'walls' || mode === 'extras') && contactShadeOn(), shadeK = shadeOn ? contactShadeK() : 1;
  const roofDepth = roofDepthOn();
  const shadeUnder = shadeOn ? contactShadeUnder() : 'none';
  // `?wallOpenings=doors` (lane B2 pass 2): the near chunk's painted doors on generic walls become recesses.
  const doorsOn = !recordMode && mode === 'walls' && wallOpeningsDoors();
  type Prepared = { b: MeshBuilding; edges: Edge[]; top: number };
  const prepared: Prepared[] = [];
  const rings: Edge[][][] = [];
  // dx/dy: the edge's direction, so an edge is never its own party wall (hiddenByNeighbour below).
  const shared = new Map<string, { top: number; base: number; dx: number; dy: number }[]>();
  for (const input of buildings) {
    const b=validatedSourceBuilding(input,origin);
    // A lidded building owns its top, so its facade rows run to the full height (no band to leave room for).
    const top = b.lid ? b.heightM : facadeTopM(b.heightM);
    const own: Edge[][] = [];
    for (const polygon of b.polygons) polygon.forEach((ring, i) => own.push(ringEdges(ring, origin, i > 0)));
    const edges = own.flat();
    rings.push(own);
    prepared.push({ b, edges, top });
    for (const e of edges) {
      const key = `${edgeKey(e.x0, e.y0)}>${edgeKey(e.x1, e.y1)}`;
      let list = shared.get(key);
      if (!list) shared.set(key, list = []);
      list.push({ top: sourceEdgeFor(b,e)?.segments.reduce((m,s)=>Math.max(m,s.z0,s.z1),-Infinity)??b.heightM, base: b.minHeightM, dx: e.x1 - e.x0, dy: e.y1 - e.y0 });
    }
  }
  // Resident context can include the target parent at its fallback eave height.
  // It must never clip the same parent's newly source-owned facade out of existence.
  const ownIds=new Set(prepared.map(p=>p.b.id));
  const contextPrepared = context.filter(input=>!ownIds.has(input.id)).map(input=>{const b=validatedSourceBuilding(input,origin);return {b,edges:b.polygons.flatMap(p=>p.flatMap((ring,i)=>ringEdges(ring,origin,i>0)))};});
  const cutters=[...prepared,...contextPrepared].flatMap(({b,edges})=>sourceWallCutGroups(b,edges));
  // Sliver seams (sliverSeams.ts, lane faces-20261217): the mouths of a few-decimetre slit between two neighbours' footprints.
  let builtIndex: SeamIndex | null = null;
  const wallIndex = () => builtIndex ??= new SeamIndex([...prepared.map(p => ({ id: p.b.id, edges: p.edges, base: p.b.minHeightM, top: p.top, draws: p.b.plainLayer !== undefined && !p.b.surveyedEnvelope })), ...contextPrepared.map(p => ({ id: p.b.id, edges: p.edges, base: p.b.minHeightM, top: p.b.lid ? p.b.heightM : facadeTopM(p.b.heightM), draws: p.b.plainLayer !== undefined && !p.b.surveyedEnvelope }))]);
  const seamIndex = mode === 'walls' && !recordMode && sliverSeamsOn() ? wallIndex() : null;
  let sliverSeamQuads = 0;
  const wallCuts=sharedWallCuts(cutters);
  // Preserve original edge keys for source walls while using per-segment
  // source heights when this parent clips an ordinary/context neighbor.
  if(prepared.some(p=>p.b.surveyedEnvelope)){
    const direct=sharedWallCuts([...prepared.filter(p=>p.b.surveyedEnvelope),...cutters.filter(p=>!p.b.surveyedEnvelope)]);
    for(const p of prepared.filter(p=>p.b.surveyedEnvelope))for(const e of p.edges)if(direct.has(e))wallCuts.set(e,direct.get(e)!);
  }
  // A party wall is an edge some building runs back along (the reverse key, decimetre ends). Only an edge running back
  // along it (within PARTY_BACK_COS) counts: an edge under 0.1 m can have both ends in one decimetre, its reverse key is
  // its own, and it hid itself, leaving a see-through slit at the seam between two fronts (feedback 12d40e24 AH |
  // Mendoza, 65294b6d Damstraat); and the two sides of a sub-decimetre notch in one ring (6.8 cm across, 0363100012168962)
  // hid each other and left the notch open. partySeams.ts openSeams counts them.
  const hiddenByNeighbour = (e: Edge, b: MeshBuilding) => {
    const others = shared.get(`${edgeKey(e.x1, e.y1)}>${edgeKey(e.x0, e.y0)}`);
    return !!others && others.some(o => o.dx * (e.x1 - e.x0) + o.dy * (e.y1 - e.y0) <= -PARTY_BACK_COS * Math.hypot(o.dx, o.dy) * e.len && o.top >=(sourceEdgeFor(b,e)?.segments.reduce((m,s)=>Math.max(m,s.z0,s.z1),-Infinity)??b.heightM) && o.base <= b.minHeightM);
  };

  /** Another building runs back along this edge, whatever its height. */
  const partyEdge = (e: Edge) => !!shared.get(`${edgeKey(e.x1, e.y1)}>${edgeKey(e.x0, e.y0)}`)?.some(o => o.dx * (e.x1 - e.x0) + o.dy * (e.y1 - e.y0) <= -PARTY_BACK_COS * Math.hypot(o.dx, o.dy) * e.len);

  // Street side: with the streets near this chunk, a door goes only on a wall that sees a street
  // before it sees another building (streetFronts.ts). Without them, any outer wall may carry one.
  const streetGrid = streets && streets.length ? new SegmentGrid(streets) : null;
  let wallGrid: SegmentGrid | null = null;
  if (streetGrid) {
    const segs: number[] = [], owners: number[] = [];
    prepared.forEach(({ edges }, i) => { for (const e of edges) { segs.push(e.x0, e.y0, e.x1, e.y1); owners.push(i); } });
    wallGrid = new SegmentGrid(segs, 25, owners);
  }
  // The end walls of generated post-war rows and flats (postwarKit/endWalls.ts): nearly blank, and no front door while
  // another wall can carry it. A wall a neighbour stands against keeps the ordinary draw.
  let touchGrid: SegmentGrid | null = null;
  /** Another building, at least `minTopM` high, stands within half a metre along most of this edge. Many neighbours share no corner, so by reach. */
  const touched = (e: Edge, bi: number, minTopM = 0): boolean => {
    if (!touchGrid) {
      const segs: number[] = [], owners: number[] = [];
      [...prepared, ...contextPrepared].forEach(({ edges }, i) => { for (const o of edges) { segs.push(o.x0, o.y0, o.x1, o.y1); owners.push(i); } });
      touchGrid = new SegmentGrid(segs, 25, owners);
    }
    const tops = (owner: number) => owner < prepared.length ? prepared[owner].b.heightM : contextPrepared[owner - prepared.length].b.heightM;
    let hits = 0;
    for (const t of [0.2, 0.5, 0.8]) {
      const x = e.x0 + (e.x1 - e.x0) * t, y = e.y0 + (e.y1 - e.y0) * t, reach = 0.8, ox = x - e.nx * 0.3, oy = y - e.ny * 0.3;
      const near = touchGrid.near(x - reach, y - reach, x + reach, y + reach).some(s => {
        const owner = touchGrid!.owners![s];
        return owner !== bi && tops(owner) >= minTopM && segmentHit(ox, oy, e.nx, e.ny, reach, touchGrid!.segs, s);
      });
      if (near) hits++;
    }
    return hits >= 2;
  };
  const endWalls = (bi: number): Set<Edge> => {
    const { b, edges } = prepared[bi];
    if (!b.postwarGrid || b.postwarGrid.old || b.described || b.recipe || b.specRecipe || b.streetAppearance || b.notHome || b.shop || b.shopfront || b.retailFront || b.bare || b.plainWalls || b.plainLayer === undefined || !b.layers || b.minHeightM >= 0.5 || !postwarEndsOn()) return new Set();
    return endWallEdges(edges, e => touched(e, bi), e => touched(e, bi, b.heightM * NEIGHBOUR_SHARE), b.postwarGrid.ridgeDeg);
  };
  const doorWalls = (bi: number, ends: ReadonlySet<Edge> = endWalls(bi)): Set<Edge> => {
    const { b, edges } = prepared[bi];
    const outer = edges.filter(e => !e.hole && e.len >= 2.4 && !ends.has(e) && !hiddenByNeighbour(e, b));
    if (!streetGrid) return new Set(outer);
    const facing = new Set(outer.filter(e => streetDistance(e, streetGrid, wallGrid, bi) < Infinity));
    // A utility kiosk (utilityKiosk.ts) has one door: on the facing wall nearest a street.
    if (b.oneDoor && facing.size > 1) { const near = [...facing].map(e => ({ e, d: streetDistance(e, streetGrid, wallGrid, bi) })).sort((p, q) => p.d - q.d || q.e.len - p.e.len)[0].e; return new Set([near]); }
    if (facing.size || !outer.length) return facing;
    // Set back from every street (an inner-block house): one door, on the wall nearest a street.
    let best: Edge | null = null, bestD = Infinity;
    for (const e of outer) { const d = streetDistance(e, streetGrid, null, bi, FALLBACK_REACH_M); if (d < bestD) { bestD = d; best = e; } }
    return new Set(best ? [best] : []);
  };

  // Crowns: a gable roof's ornamental end goes on the street front only (streetGableEnds.ts). Rays stop at this
  // chunk's walls and at the resident context's, so a rear end does not see the next street across the courtyard.
  let crownWalls: SegmentGrid | null = null;
  const crownFacing = (bi: number): StreetFacing | undefined => {
    if (!streetGrid) return undefined;
    if (!crownWalls) {
      const segs: number[] = [], owners: number[] = [];
      prepared.forEach(({ edges }, i) => { for (const e of edges) { segs.push(e.x0, e.y0, e.x1, e.y1); owners.push(i); } });
      for (const { edges } of contextPrepared) for (const e of edges) { segs.push(e.x0, e.y0, e.x1, e.y1); owners.push(-2); }
      crownWalls = new SegmentGrid(segs, 25, owners);
    }
    const walls = crownWalls;
    return (wall, fallback) => fallback ? streetDistance(wall, streetGrid, null, bi, FALLBACK_REACH_M) : streetDistance(wall, streetGrid, walls, bi);
  };

  const CORNICE_STYLES = new Set<string>(['canal', 'c19', 'school']);
  // Owner classes for the thin fade (look/thinFade.ts): the projecting cornice strip, and surveyed roofs drawn as `trim`.
  const corniceTris = new WeakSet<object>(), surveyedRoofTris = new WeakSet<object>();
  // The flat-roof box (lane R5-E): a solid 2.2 m roof piece, not thin trim. As `trim` the thin fade dissolved it from the
  // air (U1 with ?thinFade=0 showed it; with it, not), so it owns the roof class and no thin size. The 0.25 m lip stays
  // trim: drawn solid it doubled swap-zfight's still alias (s1 383 -> 732, s3 5750 -> 9656) and its excess.
  const flatSurfaceTris = new WeakSet<object>();
  /** Contact shade: a building's parts that shade its walls (registered extras and the mesh's own cornice, ShadeRect) and its foot. */
  type WallShadeSource = { rects: ShadeRect[]; foot: number | null };
  const quadsByBuilding: Array<{ b: MeshBuilding; quads: Quad[]; walls: number; roof: StreetCrownTri[]; lid: LidMesh | null; under?: LidMesh; sign: SignTri[]; extraTris: number; recInput?: FacadeRecordInput; shade?: WallShadeSource }> = [];
  type SurfaceCandidate = { entry: number; areaM2: number; coarse: boolean; furniture: SignTri[]; lip: StreetCrownTri[]; box: StreetCrownTri[]; boxAt: [number, number, number] | null };
  const surfaceCandidates: SurfaceCandidate[] = [];
  const copingsByZ = new Map<number, [number, number][][]>();
  let lipWalls: { grid: SegmentGrid; segs: number[]; owners: number[]; bs: MeshBuilding[] } | null = null;
  const surfaceStats = { furniture: 0, lip: 0, box: 0, furnitureDropped: 0, lipDropped: 0, boxDropped: 0 };
  let signTotal = 0, extrasTotal = 0, gardenTotal = 0;
  let quadTotal = 0, wallTotal = 0, roofTotal = 0, lidVerts = 0, lidIndices = 0, underVerts = 0, underIndices = 0;
  const kxLocal = mPerDegLng(origin.lat);
  /** `shell`: the touch LOD away from the rider — one wall quad per wall, a flat lid, nothing else. */
  const shell = mode === 'shell';
  for (const [bi, { b, edges, top:buildingTop }] of prepared.entries()) {
    const quads: Quad[] = [];
    const base = b.minHeightM;
    const wallRGB = parseHex(b.wallHex), wallAccent = parseHex(b.accentHex ?? '#ffffff');
    const groundPaint = b.groundHex && b.layers ? parseHex(b.groundHex) : null;
    // Design units: one segment, one cell variant, rhythm and tone (b.seed); absent: the pand's own, as before.
    const sid = b.seed ?? b.partOf ?? b.id;
    const variant = Math.floor(hash01(`${sid}:look`) * CELL_VARIANTS);
    /** F1: the photo look's bay preset this pand paints (record mode reads its windows as priors). */
    const bayPreset = recordMode && b.layers && b.layers.upper < BAY_LAYER_COUNT && BAY_ENTRIES[b.layers.upper]?.kind === 'upper' ? bayVariant(BAY_ENTRIES[b.layers.upper]) : null;
    // No two neighbours share a rhythm: bay width, storey and ground-floor height vary per building.
    // Inside a design-unit segment the rhythm is the segment's, chosen once (b.seed).
    const ownScale = b.layoutScale ?? { bay: 0.88 + hash01(`${sid}:bay`) * 0.3, storey: (b.storeyScale ?? 1) * (0.93 + hash01(`${sid}:storey`) * 0.16), ground: 0.92 + hash01(`${sid}:ground`) * 0.2 };
    // One design per run (`?runDesign=1`, look/runDesign.ts): a run member's storey and ground scale are the run's, so its
    // floor lines meet its neighbours'; its bay width stays its own. A kit's stated scale wins; a recipe run keeps ownScale.
    // `?runDesign=groups`: a design group multiplies the run's scales by its own small factor (look/runDesign.ts).
    const runScale = b.runDesign && !b.layoutScale ? runLayoutScale(b.runDesign, b.storeyScale ?? 1) : null, gf = runScale && b.runGroup ? groupScaleFactor(b.runGroup) : null;
    // Run bands (note 85ec8220, David 2026-12-19 "are the lines supposed to be continuous now?"): a terrace that shares
    // its bands also shares its storey lines, so the windows, sills and lintels line up with them; the per-house factor
    // stays only for a house that does not take the run's bands.
    const houseRun = !runScale && b.runHouse && !b.layoutScale ? runLayoutScale(b.runHouse, b.storeyScale ?? 1) : null;
    const loneInRow = !b.runHouse && !b.recipe && !b.rowSeries && runBandsOn() && edges.some(e => !e.hole && partyEdge(e));
    const hf = houseRun && !(!b.recipe && !b.rowSeries && runBandsOn()) ? houseScaleFactor(b.partOf ?? b.id) : null;
    const scale = runScale ? { ...ownScale, ...(gf ? { storey: runScale.storey * gf.storey, ground: runScale.ground * gf.ground } : runScale) }
      : houseRun ? { ...ownScale, storey: houseRun.storey * (hf?.storey ?? 1), ground: houseRun.ground * (hf?.ground ?? 1) } : ownScale;
    const jitter = wallToneJitter(hash01(`${sid}:tone`), b.wallRun ? hash01(`${b.wallRun}:runTone`) : null);
    let walls = 0;
    const extraSink = mode === 'extras' && b.extras ? new ExtraSink(EXTRA_BUDGET.building) : null;
    // Contact shade: the walls chunk plans the extras the extras chunk will draw (same contexts, same budget), to learn
    // which parts project from which wall; the extras chunk registers its own to add the soffits.
    const shadePlan = shadeOn && mode === 'walls' && b.extras ? new ExtraSink(EXTRA_BUDGET.building) : null;
    const planSink = extraSink ?? shadePlan;
    if (shadeOn && planSink) planSink.contact = { rects: [], faces: [], base: b.minHeightM, crown: false };
    // Undersides for raised projecting parts (facadeExtraCore.ts undersideBase, note 6494c6aa); the plan mirrors the draw.
    if (planSink && extraUndersidesOn()) planSink.undersideBase = b.minHeightM;
    const shadeRects: ShadeRect[] = [];
    const wallExtraContexts: ExtraContext[] = [];
    const frontageTriangles: SignTri[] = [];
    const cornice: StreetCrownTri[] = [];
    // Step crowns (rowFront sub-fronts): kept under a planned roof too (a row's raised fronts over its mansard).
    const stepCrownTris: StreetCrownTri[] = [];
    // House rows: the spans of a series member's street wall stepped down under the run's top (a lower front), where the
    // wall extras drawn above that front's own top are taken out again (rowStepLow).
    const lowSteps: RowLowStep[] = [];
    let extraTris = 0;
    const ends = endWalls(bi), doorAllowed = doorWalls(bi, ends);
    // The pavement in front of a wall, for a spec stoop (stoopExtra.ts): wall to street centreline less half a carriageway.
    // A spec stoop goes on one wall: the door wall nearest its street (a house can have a door wall on a back street
    // too). It is forced first there and nowhere else, so no dice stoop lands on the other door walls. Like the photo
    // pipeline's pickWall (the longest wall on the nearest road), the longest door wall within STOOP_ROAD_SLACK_M of the
    // nearest: a 3 m return at a Keizersgracht corner sat 1 m nearer the centreline than the 9 m front (0363100012169111).
    const wallStreetM = (e: Edge) => streetGrid ? streetDistance(e, streetGrid, null, bi, FALLBACK_REACH_M) : Infinity;
    const stoopCands = b.stoop ? [...doorAllowed].filter(e => e.len >= 2.5).map(e => ({ e, d: wallStreetM(e) })) : [];
    const nearestM = Math.min(...stoopCands.map(c => c.d));
    const stoopWall = stoopCands.filter(c => !(c.d > nearestM + STOOP_ROAD_SLACK_M)).sort((p, q) => q.e.len - p.e.len)[0]?.e ?? null;
    const stoopFor = (e: Edge): Partial<ExtraContext> => {
      if (!b.stoop) return {};
      const others = (b.registerForce ?? []).filter(id => id !== 'stoop');
      if (e !== stoopWall) return { registerForce: others };
      const d = wallStreetM(e);
      return { stoop: b.stoop, registerForce: [...others, 'stoop'], ...(Number.isFinite(d) ? { stoopReachM: Math.max(0, d - GENERIC_STOOP.carriageHalfM) } : {}) };
    };
    // Lane shop-host-fit (`?hostPui=1`): a shop pand's street ground storey belongs to its shop front (one door system,
    // the pui's own door): no stoop, doorcase step, plinth or bench on its street walls (the ground-level extras).
    const hostGround = hostPuiOn() && !!b.retailFront && !b.retailFront.redLight && !b.retailFront.far && !historicPuiInput(b.id, !!(b.recipe || b.specRecipe)).host;
    let groundSeen = Infinity;
    const streetEdges = [...doorAllowed];
    const streetCorner = !!streetGrid && streetEdges.some((a, i) => streetEdges.slice(i + 1).some(c => a.nx * c.nx + a.ny * c.ny < .5));
    const fallbackBuilding = b.streetAppearance ? { ...b, streetAppearance: { ...b.streetAppearance, streetCorner } } : b;
    const crownFronts: StreetCrownFront[] = [];
    let recFrontM = 0;
    /** F1: the generic layout of the longest street run (the record's priors copy it: storeys, heights, windows, door). */
    let recGeneric: FacadeGenericLayout | undefined;
    const hiddenEdge = (e: Edge) => hiddenByNeighbour(e, fallbackBuilding);
    // cornerFit (feedbackLateFlags.ts, default on): the ring's next (dir 1) or previous (dir -1) wall from this edge is another street
    // wall turned away from it (a street corner), not a party wall; a short chamfer between the two is stepped over.
    const streetCornerAt = (e: Edge, dir: 1 | -1): boolean => {
      const ring = rings[bi].find(r => r.includes(e));
      if (!ring || ring.length < 3) return false;
      let i = ring.indexOf(e);
      for (let hop = 0; hop < 2; hop++) {
        i = (i + dir + ring.length) % ring.length;
        const o = ring[i];
        if (o === e || hiddenEdge(o)) return false;
        if (doorAllowed.has(o)) return e.nx * o.nx + e.ny * o.ny < 0.5;
        if (o.len > 3) return false;
      }
      return false;
    };
    // A front stepped by sub-metre jogs is one run, its jogs plain wall (bentFrontFacets.ts mergeSteppedRuns, feedback f8f282).
    const oneWall = !b.recipe && !b.specRecipe && !b.rowSeries && !b.designSlice && b.plainLayer !== undefined;
    const stepped = steppedFrontsOn() && oneWall ? mergeSteppedRuns(wallRuns(rings[bi], hiddenEdge), COS_RUN) : null;
    // A short piece a hand's width behind a level front is drawn flush with it (bentFrontFacets.ts flattenRecesses, note f46f3753).
    const runList = stepped ? stepped.runs : oneWall && flatRecessOn() ? flattenRecesses(wallRuns(rings[bi], hiddenEdge), COS_RUN, e => !!wallCuts.get(e)?.length) : wallRuns(rings[bi], hiddenEdge), stepJogs = stepped?.jogs;
    const runLengths = (run: ReadonlyArray<{ e: Edge }>) => run.map(r => stepJogs?.has(r.e) ? 0 : r.e.len);
    // House rows: a stated stoop stands on the building's longest street run only (rowDressOnEdge).
    const runLen = (r: Array<{ e: Edge }>) => r.reduce((s, { e }) => s + e.len, 0);
    const rowStoopRun = b.rowDress?.stoop ? runList.filter(r => r.some(({ e }) => doorAllowed.has(e))).sort((p, q) => runLen(q) - runLen(p))[0] : undefined;
    // An office, school or hall has one main entrance (officeEntrance.ts), not a door per street run.
    const entranceOnly = !!b.notHome && !b.recipe && !b.specRecipe && !b.shopfront && !b.retailFront && !b.oneDoor && b.minHeightM < 0.5 && officeEntranceOn();
    // facadeLayout.ts TWO_FLOORS_M: a house, by its plan; a hall of 6 m stays one floor.
    const home = b.style === 'modern' && (b.planM2 ?? Math.abs(edges.reduce((sum, e) => sum + e.x0 * e.y1 - e.x1 * e.y0, 0)) / 2) <= HOME_MAX_M2;
    const mainRun = entranceOnly ? runList[entranceRun(runList.map(run => {
      const street = run.filter(({ e }) => doorAllowed.has(e));
      return { lenM: runLen(run), streetM: Math.min(...street.map(({ e }) => wallStreetM(e))), street: street.length > 0 };
    }))] : undefined;
    // Lane shop-band-ground (`?shopRun=1`, shopRun.ts): the runs that hold a shop; the rest draw the quiet ground.
    const shopKeep = b.shopRun ? shopRunsFor(runList.map(run => ({ segs: run.map(({ e }) => [e.x0, e.y0, e.x1, e.y1] as const), street: run.some(({ e }) => doorAllowed.has(e)) })),
      b.shopRun.anchors.map(([lng, lat]) => [(lng - origin.lng) * kxLocal, (lat - origin.lat) * M_PER_DEG_LAT] as const)) : null;
    if (shopKeep && shopRunProbe.sink && mode === 'walls') shopRunProbe.sink(b.id, shopKeep, runList.map(run => { const e = run.reduce((l, r) => r.e.len > l.len ? r.e : l, run[0].e); return { lenM: run.reduce((sum, { e }) => sum + e.len, 0), street: run.some(({ e }) => doorAllowed.has(e)), mid: [origin.lng + (e.x0 + e.x1) / 2 / kxLocal, origin.lat + (e.y0 + e.y1) / 2 / M_PER_DEG_LAT] as [number, number], bearing: (Math.atan2(e.nx, e.ny) * 180 / Math.PI + 360) % 360, segs: run.map(({ e }) => [e.x0, e.y0, e.x1, e.y1] as const) }; }), b.shopRun!.anchors.length, b.shopRun!.anchors.map(([lng, lat]) => [(lng - origin.lng) * kxLocal, (lat - origin.lat) * M_PER_DEG_LAT] as const));
    // The planned roof, once (drawn below): its eaves in front of a street run set that run's band (eavesClearance.ts).
    const plannedRoof = !b.surveyedEnvelope && b.roof ? roofTrianglesForOutline(b.polygons[0]?.[0] ?? [], origin, b.roof.plan, b.heightM, b.roof.dims, kxLocal, !b.roof.lowPoly && (b.roof.plan.kind === 'gable' || b.roof.plan.streetRidge || b.roof.plan.rowDormers) ? crownFacing(bi) : undefined) : null;
    // How far the roof's eaves hang below the wall top in front of any of its walls (eavesClearance.ts).
    const roofEavesM = plannedRoof?.length ? eavesBandM(plannedRoof, runList.flatMap(r => r.map(({ e }) => e)), b.heightM) : 0;
    for (const run of runList) {
      const first = run[0].e;
      const sourceSegments=run.flatMap(({e})=>sourceEdgeFor(fallbackBuilding,e)?.segments??[]);
      const top=sourceSegments.length?Math.min(...sourceSegments.flatMap(s=>[s.z0,s.z1])):buildingTop;
      let b = fallbackBuilding.streetAppearance ? streetWallBuilding(fallbackBuilding, {
        ...first, x1: run[run.length - 1].e.x1, y1: run[run.length - 1].e.y1,
      }, origin, run.some(({ e }) => doorAllowed.has(e))) : fallbackBuilding;
      if(!b.recipe?.shopCanopy&&!run.some(({e})=>doorAllowed.has(e))&&!first.hole&&fallbackBuilding.streetAppearance?.profiles.some(p=>p.recipes.some(r=>r.recipe.shopCanopy))){
        // A front split entirely into sub-door-width facets still has its observed canopy.
        // Apply exactly the usual source/profile admission and street visibility to its run;
        // this exception accepts only a recipe carrying the explicit canopy assembly.
        const end=run[run.length-1].e,full={...first,x1:end.x1,y1:end.y1,len:Math.hypot(end.x1-first.x0,end.y1-first.y0)};
        const candidate=streetWallBuilding(fallbackBuilding,full,origin,!streetGrid||streetDistance(full,streetGrid,wallGrid,bi)<Infinity);
        if(candidate.recipe?.shopCanopy)b=candidate;
      }
      if (shopKeep && !shopKeep[runList.indexOf(run)] && !b.recipe) b = quietShopRun(b);
      // The wall beside a passage: brick, not windows looking into it (passageFloors.ts).
      if (wholeWindowsOn() && !b.recipe && b.plainLayer !== undefined && run.every(({ e }) => underDeck(wallCuts.get(e), base))) b = { ...b, plainWalls: true };
      let end: EndLook | null = null, endRead: EndOpening[] | null = null;
      if (ends.size && run.every(({ e }) => ends.has(e))) {
        const read = b.readEnd ? openingsOnRun(b.readEnd, runLen(run), top - base, seenLeftToRight(first)) : null;
        // A read wall draws what the photo shows; a jog beside it, not read, stays plain.
        end = read ? { at: [], cellM: 0 } : endLook(runLen(run), postwarStoreys(top - base), b.postwarGrid!.seed);
        if (read && read !== 'other') endRead = read;
        if (endWallProbe.sink) {
          const last = run[run.length - 1].e, from: [number, number] = [first.x0, first.y0], to: [number, number] = [last.x1, last.y1], ltr = seenLeftToRight(first);
          endWallProbe.sink(b.id, runLen(run), end, { left: ltr ? from : to, right: ltr ? to : from, topM: top - base });
        }
        b = { ...b, plainWalls: true };
      }
      // A street front a photo shows, drawn like a read end wall; its balconies and stair glass are extras (postwarKit/fronts.ts).
      const readStreet = b.readStreet && !end && !first.hole && base < 0.5 && !b.recipe && !b.shopfront && !b.shop
        ? streetOnRun(b.readStreet, { lenM: runLen(run), topM: top - base, nx: first.nx, ny: first.ny, ltr: seenLeftToRight(first) }) : null;
      if (readStreet) { end = { at: [], cellM: 0 }; endRead = readStreet.openings; b = { ...b, plainWalls: true }; }
      // Note 228f57ec (HEMA, Jan Pieter Heijestraat 0363100012093995): a block's long street run is not the front's shop; its
      // shop cells keep the pand's own colour, not the board's red end to end. A canal house's short front is unchanged.
      const multiUnitBlock = (b.retailFront?.units?.length ?? 0) > 1;
      const effectiveAccent = multiUnitBlock && b.blockAccentHex ? b.blockAccentHex : runAccentHex(b, runLen(run));
      if (b.blockAccentHex && (b.shopfront || b.shop) && effectiveAccent !== b.accentHex) {
        if (blockAccentProbe.sink && mode === 'walls') blockAccentProbe.sink(b.id, runLen(run), run.some(({ e }) => doorAllowed.has(e)));
        b = { ...b, accentHex: effectiveAccent };
      }
      // A HouseSpec's bay count fits the street run's grid (houseSpec/decorate.ts); a street-appearance recipe keeps its own.
      const parapetSpec = b.parapetM && !b.bare && top - b.parapetM - base >= 5 ? b.parapetM : 0;
      // The storey count fits street runs (H9); with H11's fit released (`storeysFit`) every ground-level run, to the nearest
      // count the clamp allows, with the stated ground height (streetFacadeRendering.ts specStoreyFit).
      // The storeys over a passage carry on from the house beside it, so they are laid out from the street (passageFloors.ts).
      const deck = wholeWindowsOn() && isPassageDeck(b.id, base) && !b.recipe && b.plainLayer !== undefined;
      const streetRun = run.some(({ e }) => doorAllowed.has(e)), fitAll = !!b.specRecipe?.storeysFit && base < 0.5;
      const specBays: FrontageBays | undefined = !b.recipe && ((streetRun && (b.specRecipe?.bays || b.specRecipe?.storeys)) || (fitAll && b.specRecipe?.storeys))
        ? { ...(streetRun && b.specRecipe!.bays ? { bays: b.specRecipe!.bays, ...(b.rowSeries ? { exact: true as const } : {}) } : {}), axesPerCell: b.openings?.upper?.axes.length ?? 1, ...(b.specRecipe!.storeys ? { storeys: b.specRecipe!.storeys, exposedM: top - parapetSpec - base, ...(b.specRecipe!.storeysFit ? { fit: 'nearest' as const, ...(b.specRecipe!.groundM ? { groundM: b.specRecipe!.groundM } : {}) } : {}) } : {}) } : priorBays(b, streetRun, streetCorner, deck ? 0 : base, top - parapetSpec - (deck ? 0 : base), run.reduce((sum, r) => sum + r.e.len, 0));
      // Lane WG (houseSpec/storeyPlan.ts): the stated count against 3DBAG's eaves, with a souterrain and a roof storey; a
      // pitch outside the period range drops the count (the style's own draws) and is logged for a second read.
      let eavesBand = 0;
      // `?storeyGuard=0` / STOREY_GUARD=0 turns the whole plan off: H9/H11's fit, byte-identical to main.
      if (storeyGuardOn() && b.specRecipe?.storeys && specBays?.storeys && specBays.exposedM) {
        const sr = b.specRecipe!, input = { wallM: specBays.exposedM, storeys: specBays.storeys, ...(sr.souterrain ? { souterrain: true } : {}), ...(sr.roofStorey ? { roofStorey: sr.roofStorey } : {}), ...(sr.eavesM ? { eavesM: sr.eavesM - base } : {}), ...(sr.corniceCrown ? { crown: 'cornice' as const } : {}), period: sr.period };
        const plan = storeyPlan(input);
        if (plan) {
          // Step 1b: only a describer's count is planned; a person's count is drawn as stated, its plan advisory.
          const advisory = !storeyPlanDraws(sr.storeysSrc);
          if (storeyPlanProbe.sink) storeyPlanProbe.sink(b.id, plan, input, advisory);
          const draw = advisory ? null : storeyDraw(plan, specBays.storeys, undefined, specBays.exposedM);
          if (draw === 'reject') {
            const exposedM = specBays.exposedM;
            delete specBays.storeys; delete specBays.exposedM; delete specBays.fit; delete specBays.groundM;
            // The prior's count when it ships (storeyRejectPrior, PR1); unset: the style's own count.
            const prior = storeyRejectPrior.storeys?.(b as { id: string }, { exposedM, widthM: run.reduce((sum, r) => sum + r.e.len, 0), base, streetRun });
            if (prior && prior >= 2) Object.assign(specBays, { storeys: prior, exposedM, fit: 'nearest' as const });
          }
          else if (draw) {
            // The wall over 3DBAG's eaves draws as the plain parapet band, so the rows stop at the eaves line (needs a plain cell).
            if (draw.bandM && b.plainLayer !== undefined && !b.bare) eavesBand = draw.bandM;
            Object.assign(specBays, { storeys: draw.storeys, fit: 'nearest' as const, exposedM: specBays.exposedM - eavesBand }, draw.groundM ? { groundM: draw.groundM } : {}, draw.souterrain ? { groundMin: SPEC_SOUTERRAIN_GROUND_MIN } : {});
          }
        }
      }
      // An odd stated count on a two-window cell: half-cell axis units (streetFacadeRendering.ts axisUnitPlan, H1c #350).
      const baseScale = b.recipe ? ownScale : scale;
      const units = specBays?.bays ? axisUnitPlan(specBays, b.openings, b.style, run.reduce((sum,r)=>sum+r.e.len,0), baseScale) : null;
      const fitted = frontageLayoutScale(b.recipe, baseScale, b.style, run.reduce((sum,r)=>sum+r.e.len,0), specBays);
      // Axis units keep the spec's storey pitch (lane H9 storeys) and ground (H11) as whole cells do.
      const runScale0 = units ? { ...units.scale, storey: fitted.storey, ground: fitted.ground } : fitted;
      // Design units: the segment's bay grid laid out once from its left end; this street run (when it is the member's
      // slice, within DESIGN_SLICE_TOL) draws the bays between the grid lines nearest its ends, so columns run on across
      // the party walls. A stated or recipe bay count wins.
      const runScaleOwn = b.designSlice && !b.designBays && streetRun && !b.recipe && !specBays?.bays ? designRunScale(b.designSlice, run.reduce((sum, r) => sum + r.e.len, 0), STYLE_DIMS[b.style].bay, runScale0) : runScale0;
      const runScale = home ? { ...runScaleOwn, home: true as const } : runScaleOwn;
      const cellU = units ? AXIS_UNIT_U : 1;
      const [r, g, bl] = b === fallbackBuilding ? wallRGB : parseHex(b.wallHex);
      const accent = b === fallbackBuilding ? wallAccent : parseHex(b.accentHex ?? '#ffffff');
      if (b.recipe) crownFronts.push({ start:[first.x0,first.y0],end:[run[run.length-1].e.x1,run[run.length-1].e.y1],normal:[first.nx,first.ny],tint:[r*jitter,g*jitter,bl*jitter],plainLayer:b.plainLayer,recipe:b.recipe,frameHex:b.recipe.frameHex??'#e6e1d4',glassHex:'#35464f' });
      if(!shell && b.surveyedEnvelope&&b.plainLayer!==undefined)for(const {e}of run)for(const s of sourceEdgeFor(b,e)!.segments){
        if(Math.max(s.z0,s.z1)-top<1e-7)continue;
        const point=(t:number,z:number):[number,number,number]=>[e.x0+(e.x1-e.x0)*t,e.y0+(e.y1-e.y0)*t,z];
        const A=point(s.t0,top),B=point(s.t1,top),C=point(s.t1,s.z1),D=point(s.t0,s.z0),uv=(p:[number,number,number]):[number,number]=>[Math.hypot(p[0]-e.x0,p[1]-e.y0)/5,p[2]/3],n:[number,number,number]=[e.nx,e.ny,0];
        for(const p of [[A,B,C],[A,C,D]]as [number,number,number][][]){if(Math.hypot(...p[0].map((v,i)=>v-p[1][i]))<1e-8||Math.hypot(...p[0].map((v,i)=>v-p[2][i]))<1e-8)continue;cornice.push({p:p as RoofTri['p'],uv:p.map(uv)as RoofTri['uv'],part:'plate',n,facadeLayer:b.plainLayer,facadeTint:[r*jitter,g*jitter,bl*jitter]});}
      }
      const paintTint = b === fallbackBuilding ? groundPaint : b.groundHex && b.layers ? parseHex(b.groundHex) : null;
      // A parapet band (large tier) only where the wall is tall enough to keep a storey under it.
      let parapet = (b.parapetM && !b.bare && top - b.parapetM - base >= 5 ? b.parapetM : 0) + eavesBand, facadeTop = top - parapet;
      if (recordMode) {
        // F1: one quad per wall plane, base to top, u in metres along the run (bays carry on round a kink), v from the base.
        const runLen = run.reduce((sum, r) => sum + r.e.len, 0), street = run.some(({ e }) => doorAllowed.has(e));
        if (street && runLen > recFrontM) {
          const g = b.bare ? null : layoutRun(b.style, runLengths(run), facadeTop - base, runSeed(b, first, streetRun), base < 0.5, runScale, run.map(r => doorAllowed.has(r.e)));
          // One cell per layout bay (cellU 1): the photo look's preset paints its own window count in it (S6c: F4 round 1 read
          // one wide window where the game drew two, "window kind" 14 -> 25).
          const per = bayPreset && b.openings?.upper.axes.length ? b.openings.upper.axes.length : GENERIC_WINDOWS_PER_BAY[b.style] ?? 1;
          recGeneric = g ? { storeys: g.storeys, groundM: g.groundM, storeyM: g.storeyM, windows: g.bays * per, doorWindow: g.doorBays.length && !(b.shopfront && g.bays < 3) && !b.plainWalls ? g.doorBays[0] * per : null, variant,
            // The photo look's bay preset (bayLook.ts) is what the legacy path paints: its head, stone, sash bars and frame.
            ...(bayPreset ? { bay: genericBayWindow(bayPreset, b.openings?.upper) } : {}) } : undefined;
        }
        if (street) recFrontM = Math.max(recFrontM, runLen);
        let s = 0;
        for (const { e } of run) {
          walls++;
          const wk = e.hole ? REC_KIND.rear : doorAllowed.has(e) ? REC_KIND.front : streetEdges.some(f => f.nx * e.nx + f.ny * e.ny < -0.5) ? REC_KIND.rear : street ? REC_KIND.front : e.len < 2.4 && streetEdges.length ? REC_KIND.chamfer : REC_KIND.side;
          if (top > base + 0.01) quads.push({ kind: 'record-wall', wk, runLen, e, u0: s, u1: s + e.len, v0: 0, v1: top - base, layer: 0, accent, z0: base, z1: top, tint: [0, 0, 0, 0], along0: 0, along1: 1 });
          s += e.len;
        }
        continue;
      }
      if (shell && !alignedShellRowsOn()) {
        // Touch devices, away from the rider (CANAL-RECALL-7): one quad per wall from the base to the top, in
        // the wall's own window cell, plus the flat lid below. Same mass, height, tint and skyline as the
        // coarse shell, without the ground-floor door/shop slices or the projecting cornice.
        const dims = STYLE_DIMS[b.style], bay = dims.bay * runScale.bay, storey = dims.storey * runScale.storey;
        const layer = (b.plainWalls || b.bare) && b.plainLayer !== undefined ? b.plainLayer : b.layers ? b.layers.upper : cellLayer(b.style, 'upper', variant);
        const tint: [number, number, number, number] = [Math.min(255, r * jitter), Math.min(255, g * jitter), Math.min(255, bl * jitter), 255];
        const edges = run.map(q => q.e);
        const curveCells = curvedFrontsOn() && !units ? shellCurveCells(edges.map(e => e.len), bay, curvedFacets(edges, bay, SHELL_CURVE_ROW)) : null;
        for (const [k, e] of edges.entries()) {
          walls++;
          const cells = curveCells?.get(k);
          quads.push({ kind: 'shell-wall', e, u0: cells ? cells[0] : 0, u1: cells ? cells[1] : units ? Math.max(cellU, e.len / bay * cellU) : Math.max(1, e.len / bay), v1: Math.max(1, (top - base) / storey), layer, accent, z0: base, z1: top, tint, along0: 0, along1: 1 });
        }
        continue;
      }
      // The eaves/crown band this run's storeys were lowered by (0: not lowered).
      let lowered = 0;
      const layout = b.bare ? null : deck ? deckLayout(layoutRun(b.style, runLengths(run), facadeTop, runSeed(b, first, streetRun), false, runScale), facadeTop - base) : layoutRun(b.style, runLengths(run), facadeTop - base, runSeed(b, first, streetRun), base < 0.5, runScale, run.map(r => doorAllowed.has(r.e)));
      // The roof's eaves and the crown extras hang in front of the wall's top: the same storeys go under them, the plain
      // band fills the rest (eavesClearance.ts). One band per building; a recipe, a stated plan and a row keep their grid.
      if (layout && b.plainLayer !== undefined && !b.recipe && !b.specRecipe && !b.rowSeries && !eavesBand && !b.plainWalls && !b.bare) {
        const openings = b.openings ?? (b.layers ? undefined : presetOpenings(b.id, b.style));
        if (layout.storeys > 0) {
          const upperM = layout.storeyM * layout.storeys;
          const band = resolveEavesBandM(roofEavesM, CROWN_STYLES.has(b.style), openings?.upper?.head ?? 0.842, openings?.upper?.sill, upperM, layout.storeys, EAVES_MIN_STOREY_M);
          if (band > 0) { layout.storeyM = (upperM - band) / layout.storeys; parapet += band; facadeTop -= band; lowered = band; }
        } else if (roofEavesM > 0 && layout.groundM > 0) {
          const band = resolveEavesBandM(roofEavesM, false, openings?.ground?.head ?? 0.842, undefined, layout.groundM, 1, EAVES_MIN_STOREY_M);
          if (band > 0) { layout.groundM -= band; parapet += band; facadeTop -= band; lowered = band; }
        }
      }
      if (layoutProbe.sink && layout) layoutProbe.sink(b.id, { storeys: layout.storeys, groundM: layout.groundM, storeyM: layout.storeyM, bays: units ? layout.bays : layout.bays * (b.openings?.upper?.axes.length ?? 1), street: run.some(({ e }) => doorAllowed.has(e)), lengthM: layout.lengthM, base, style: b.style, axes: b.openings?.upper?.axes.length ?? 1, recipe: !!b.recipe, fit: specBays ? (b.specRecipe?.bays || b.specRecipe?.storeys ? 'spec' : 'prior') : null, exposedM: facadeTop - base, wall: probedWall(run.map(r => r.e), top - base, wallStreetM) });
      if(layout&&b.recipe?.facadeAssembly==='stacked-open-balcony'&&base<.5){
        const center=(layout.bays-1)/2;
        const eligible=Array.from({length:layout.bays},(_,i)=>i).filter(i=>{
          const x=(i+.5)*layout.bayWidthM;
          return run.some((r,k)=>doorAllowed.has(r.e)&&x>=layout.edgeStartM[k]&&x<=layout.edgeStartM[k]+r.e.len);
        });
        // The same street-facing access module owns its door and vertical balcony stack.
        layout.doorBays=eligible.length?[eligible.reduce((a,c)=>Math.abs(c-center)<Math.abs(a-center)?c:a)]:[];
      }
      if (!layout) {
        // With the top owned here, a wall too short for a layout (a corner chamfer) is still walled, in bare wall.
        if ((b.lid || shell) && b.plainLayer !== undefined && top > base + 0.01) for (const { e } of run) {
          if (shell) walls++;
          quads.push({ kind: 'wall-plain', e, ...(b.industrial && b.industrial.kind !== 'utility' ? { u0: 0, u1: Math.max(1, e.len / b.industrial.wallCellM), v1: 1 } : plainWallUv(e.len, base, top)), layer: b.plainLayer, accent, z0: base, z1: top, tint: [Math.min(255, r * jitter), Math.min(255, g * jitter), Math.min(255, bl * jitter), wallShade(e.nx, e.ny) * 255], along0: 0, along1: 1 });
        }
        continue;
      }
      if (shell) {
        // Aligned touch shell (`?alignedShellRows=0` off): uses the near tier's exact ground-floor offset, whole-storey
        // pitch, bay grid and eaves/parapet band while keeping ONLY `upperLayer` (and `plainLayer`), never pulling
        // ground/shop/high texture slices into coarse shell tiles (CANAL-RECALL-7).
        const tint: [number, number, number, number] = [Math.min(255, r * jitter), Math.min(255, g * jitter), Math.min(255, bl * jitter), 255];
        if ((b.plainWalls || b.bare) && b.plainLayer !== undefined) {
          for (const { e } of run) {
            walls++;
            if (top > base + 0.01) quads.push({ kind: 'wall-plain', e, ...(b.industrial && b.industrial.kind !== 'utility' ? { u0: 0, u1: Math.max(1, e.len / b.industrial.wallCellM), v1: 1 } : plainWallUv(e.len, base, top)), layer: b.plainLayer, accent, z0: base, z1: top, tint, along0: 0, along1: 1 });
          }
          continue;
        }
        const bw = layout.bayWidthM, groundTop = base + layout.groundM;
        const paint: [number, number, number, number] = paintTint ? [paintTint[0], paintTint[1], paintTint[2], 255] : tint;
        const upperLayer = b.layers ? b.layers.upper : cellLayer(b.style, 'upper', variant);
        const edgeGrid = b.rowSeries && streetRun && run.length > 1 && run.every(r => r.e.len >= bw) ? rowEdgeGrid(layout, run.map(r => r.e.len)) : null;
        const uOf = (k: number, s: number, len: number): [number, number] => edgeGrid ? [edgeGrid[k].u0 * cellU, (edgeGrid[k].u0 + edgeGrid[k].bays) * cellU] : units ? [s / bw * cellU, (s + len) / bw * cellU] : [s / bw, (s + len) / bw];
        const runEdges = run.map(q => q.e);
        const windowRow = b.openings?.upper ?? (b.layers ? undefined : presetOpenings(b.id, b.style)?.upper);
        const curveSet = curvedFrontsOn() && layout.storeys > 0 && !units && !edgeGrid && !b.recipe && !b.designSlice && b.plainLayer !== undefined ? curvedFacets(runEdges, bw, windowRow) : null;
        const curveCells = curveSet?.size ? shellCurveCells(runEdges.map(e => e.len), bw, curveSet) : null;
        const straight = windowRow && run.length > 1 ? straightPieces(runEdges, bw, windowRow) : null;
        const partyStrips = windowRow && run.length > 1 && !units && !edgeGrid && !b.recipe && !b.designSlice && b.plainLayer !== undefined
          ? stripsBesideParty(runEdges, bw, windowRow, k => partyShare(run[k].e, b.id, wallIndex(), base + (top - base) / 2) >= 0.6) : null;
        const facetOk = !b.recipe && !units && !edgeGrid && !b.designSlice && b.plainLayer !== undefined && !layout.doorBays.length && bentFrontFacet(rings[bi], hiddenEdge, run);
        const facetOpenings = facetOk ? b.openings ?? (b.layers ? undefined : presetOpenings(b.id, b.style)) : undefined;
        const facetCellM = STYLE_DIMS[b.style].bay * runScale.bay;
        const upperFacet: FacetSpan | null = facetOk ? facetSpan(layout.lengthM, facetCellM, facetOpenings?.upper) : null;
        const groundFacet: FacetSpan | null = deck ? 'plain' : facetOk && !b.shop && !b.shopfront ? facetSpan(layout.lengthM, facetCellM, facetOpenings?.ground ?? undefined) : null;
        const sill = windowRow?.sill ?? null;
        for (const [k, e] of runEdges.entries()) {
          walls++;
          if (stepJogs?.has(e)) {
            if (top > base + 0.01) quads.push({ kind: 'wall-plain', e, ...plainWallUv(e.len, base, top), layer: b.plainLayer!, accent, z0: base, z1: top, tint, along0: 0, along1: 1 });
            continue;
          }
          const q0 = quads.length, s = layout.edgeStartM[k];
          const cells = curveCells?.get(k);
          const [eu0, eu1] = cells ? [cells[0], cells[1]] : uOf(k, s, e.len);
          const groundEnd = layout.storeys > 0 ? groundTop : facadeTop;
          const hasGround = !(deck && layout.groundM < 0.01) && groundEnd - base >= 0.01;
          const hasUpper = layout.storeys > 0 && facadeTop - groundTop >= 0.01;
          const groundPlain = groundFacet === 'plain' || partyStrips?.has(k) || (b.underViaduct && !streetRun && b.plainLayer !== undefined);
          const upperPlain = upperFacet === 'plain' || partyStrips?.has(k);
          const sameTint = paint[0] === tint[0] && paint[1] === tint[1] && paint[2] === tint[2];
          // Ground + upper in one quad with the storeys at their exact height: the ground floor is then a cell counted down
          // from its top, cut at the foot when it is lower than a storey and run on into the cell below when it is higher.
          // Only while that takes or adds bare wall (under the sill, over the head), never a piece of window.
          const spare = layout.groundM / layout.storeyM - 1;
          const footIsWall = Math.abs(layout.groundM - layout.storeyM) <= 0.05 || (windowRow ? spare <= 1 - windowRow.head && -spare <= windowRow.sill : false);
          const footV = spare > 0 ? 1 - spare : -spare;
          const canSingleQuad = hasGround && hasUpper && !groundPlain && !upperPlain && !groundFacet && !upperFacet
            && sameTint && footIsWall
            && !(!units && !edgeGrid && !b.recipe && !b.designSlice && b.plainLayer !== undefined && windowlessFacet(s, e.len, bw, windowRow) && !straight?.has(k) && !curveSet?.has(k));
          if (canSingleQuad) {
            quads.push({ kind: 'shell-wall', e, u0: eu0, u1: eu1, v0: footV, v1: (spare > 0 ? 2 : 1) + layout.storeys, layer: upperLayer, accent, z0: base, z1: facadeTop, tint, along0: 0, along1: 1 });
          } else {
            if (hasGround) {
              const gv1 = layout.storeys > 0 ? 1 : (groundEnd - base) / Math.max(0.5, layout.groundM || STYLE_DIMS[b.style].ground);
              if (groundPlain) {
                quads.push({ kind: 'ground-wall', e, u0: s / 5, u1: (s + e.len) / 5, v0: base / 3, v1: groundEnd / 3, layer: b.plainLayer!, accent, z0: base, z1: groundEnd, tint: paint, along0: 0, along1: 1 });
              } else if (groundFacet) {
                quads.push({ kind: 'shell-wall', e, u0: facetU(groundFacet, s, layout.lengthM), u1: facetU(groundFacet, s + e.len, layout.lengthM), v0: 0, v1: gv1, tint: paint, layer: upperLayer, accent, z0: base, z1: groundEnd, along0: 0, along1: 1 });
              } else {
                quads.push({ kind: 'shell-wall', e, u0: eu0, u1: eu1, v0: 0, v1: gv1, tint: paint, layer: upperLayer, accent, z0: base, z1: groundEnd, along0: 0, along1: 1 });
              }
            }
            if (hasUpper) {
              if (upperPlain) {
                quads.push({ kind: 'upper-wall', e, u0: s / 5, u1: (s + e.len) / 5, v0: groundTop / 3, v1: facadeTop / 3, layer: b.plainLayer!, accent, z0: groundTop, z1: facadeTop, tint, along0: 0, along1: 1 });
              } else if (upperFacet) {
                quads.push({ kind: 'shell-wall', e, u0: facetU(upperFacet, s, layout.lengthM), u1: facetU(upperFacet, s + e.len, layout.lengthM), v0: 0, v1: layout.storeys, layer: upperLayer, accent, z0: groundTop, z1: facadeTop, tint, along0: 0, along1: 1 });
              } else if (!units && !edgeGrid && !b.recipe && !b.designSlice && b.plainLayer !== undefined && windowlessFacet(s, e.len, bw, windowRow) && !straight?.has(k) && !curveSet?.has(k)) {
                quads.push({ kind: 'upper-wall', e, u0: s / 5, u1: (s + e.len) / 5, v0: groundTop / 3, v1: facadeTop / 3, layer: b.plainLayer, accent, z0: groundTop, z1: facadeTop, tint, along0: 0, along1: 1 });
              } else {
                quads.push({ kind: 'shell-wall', e, u0: eu0, u1: eu1, v0: 0, v1: layout.storeys, layer: upperLayer, accent, z0: groundTop, z1: facadeTop, tint, along0: 0, along1: 1 });
              }
            }
          }
          const bandUv = lowered > 0 && b.plainLayer !== undefined && extendTopQuads(quads, q0, facadeTop, facadeTop + lowered, b.plainLayer, sill);
          const bandZ0 = bandUv ? facadeTop + lowered : facadeTop;
          if (parapet && b.plainLayer !== undefined && top - bandZ0 > 1e-6) {
            quads.push({ kind: 'parapet', e, u0: eu0, u1: eu1, v0: 0, v1: (top - bandZ0) / layout.storeyM, layer: b.plainLayer, accent, z0: bandZ0, z1: top, tint, along0: 0, along1: 1 });
          } else if (top - bandZ0 > 1e-6 && quads.length > q0) {
            const last = quads[quads.length - 1];
            if (Math.abs(last.z1 - bandZ0) < 1e-6 && last.z1 - last.z0 > 1e-6) {
              const v0 = last.v0 ?? 0;
              last.v1 += (top - last.z1) * (last.v1 - v0) / (last.z1 - last.z0);
              last.z1 = top;
            }
          }
        }
        continue;
      }
      // Doors first, so the stoops and pediments the extras hang on a door follow them.
      if (b.plainWalls && b.plainLayer !== undefined) layout.doorBays.length = 0;
      // A shop fills its ground floor; only a wide front keeps a separate door to the floors above.
      if (b.shopfront && (units ? layout.bays * cellU : layout.bays) < 3) layout.doorBays.length = 0;
      // House rows: a row front's shop ground is one shopfront across the front, never a door assembly in it
      // (Kinkerstraat 92-94: a portico door was drawn in the butcher's window). The upstairs door is read, not drawn.
      if (b.shopfront && b.rowSeries) layout.doorBays.length = 0;
      if (entranceOnly && layout.doorBays.length) {
        const bay = run === mainRun ? entranceBay(layout.bays, i => {
          const x = (i + 0.5) * layout.bayWidthM;
          return run.some(({ e }, k) => doorAllowed.has(e) && x >= layout.edgeStartM[k] && x <= layout.edgeStartM[k] + e.len);
        }) : null;
        layout.doorBays = bay === null ? [] : [bay];
      }
      // A stoop front's street door is at the bel-etage over the stoop (facadeOrnaments row-stoop), not in the souterrain.
      if (b.rowSeries && b.rowDress?.stoop) layout.doorBays.length = 0;
      // A row front's street door where the record reads it (ground.doorSide / doorIndex of groundBays, as seen).
      else if (b.rowSeries && b.rowDress?.door && !b.shopfront && layout.doorBays.length) {
        const look = 'photo';
        const axis = (b.recipe ? recipeBayOpenings(b.id, b.recipe, look) : units ? units.openings : b.openings ?? presetOpenings(b.id, b.style)).door.axis;
        const placed = rowDoorBay(b.rowDress.door, seenLeftToRight(first), layout.bays, axis);
        layout.doorBays = [placed.bay];
        if (placed.mirror) layout.doorMirror = true;
      }
      const bw = layout.bayWidthM, groundTop = base + layout.groundM;
      const compound=b.recipe?.compoundFrontage&&b.layers&&b.plainLayer!==undefined&&base<.5
        &&run.every(({e})=>!e.hole&&Math.abs(e.nx-first.nx)+Math.abs(e.ny-first.ny)<1e-6)
        ?planCompoundFrontage({lengthM:layout.lengthM,baseM:base,topM:top,recipe:b.recipe.compoundFrontage,direction:compoundDirection(b,first,origin)}):undefined;
      if(compound&&mode==='walls')frontageTriangles.push(...compoundTriangles(compound,first,b));
      const regular=b.recipe?.regularCanalFrontage&&b.layers&&b.plainLayer!==undefined&&base<.5
        &&run.every(({e})=>!e.hole&&Math.abs(e.nx-first.nx)+Math.abs(e.ny-first.ny)<1e-6)
        ?planRegularCanalFrontage({lengthM:layout.lengthM,baseM:base,topM:top,recipe:b.recipe.regularCanalFrontage,direction:compoundDirection(b,first,origin)}):undefined;
      if(regular&&mode==='walls')frontageTriangles.push(...regularCanalTriangles(regular,first,b));
      const terrace=b.recipe?.repeatedTerraceFrontage&&b.layers&&b.plainLayer!==undefined&&base<.5
        &&run.every(({e})=>!e.hole&&Math.abs(e.nx-first.nx)+Math.abs(e.ny-first.ny)<1e-6)
        ?planRepeatedTerraceFrontage({lengthM:layout.lengthM,baseM:base,topM:top,recipe:b.recipe.repeatedTerraceFrontage,direction:compoundDirection(b,first,origin)}):undefined;
      if(terrace&&mode==='walls')frontageTriangles.push(...regularCanalTriangles(terrace,first,b));
      // Lane 1 step d (rowFront flag, houseLine/boxCells.ts): a record's measured window boxes on the street run. Each box
      // takes a crop of the upper cell sized so the cell's window lands on it, the rest is plain wall; null keeps the grid.
      const traceRun = runTakesTrace(layout.lengthM, b.specRecipe?.frontSpanM);
      const placed = !shell && mode === 'walls' && streetRun && traceRun && b.specRecipe?.windowBoxes?.length && b.layers && b.plainLayer !== undefined && !b.plainWalls && !compound && !regular && !terrace
        ? boxPlacementFor(seenLeftToRight(first) ? b.specRecipe.windowBoxes : b.specRecipe.windowBoxes.map(w => ({ ...w, a0: 1 - w.a1, a1: 1 - w.a0 })), b.layers.upper, layout.lengthM, base, groundTop, facadeTop) : null;
      // Sub-fronts (lane 1, rowFront): each front's span on the run (metres, the run's direction) with its own wall tint;
      // a party-wall break, PARTY_BREAK_M wide and darker, where two fronts meet. Placed fronts only.
      // The centrum look (`subFrontTint`, centrumLook/generate.ts houseSubFronts): a split pand's houses each in their own
      // wall tint on the bay grid (no placed boxes: the party walls fall on bay lines), every tier. Absent, nothing changes.
      const tintRun = !placed && streetRun && b.specRecipe?.subFrontTint && (b.specRecipe.subFronts?.length ?? 0) > 1 ? subFrontSpans(b.specRecipe.subFronts!, seenLeftToRight(first), layout.lengthM, jitter, parseHex(b.wallHex)) : null;
      const subFronts = placed && b.specRecipe?.subFronts?.length ? subFrontSpans(b.specRecipe.subFronts, seenLeftToRight(first), layout.lengthM, jitter, parseHex(b.wallHex)) : null;
      // Lane 1 (rowFront): the ground storey cut at the record's traced doors and shop windows (houseLine/boxPlacement
      // groundSpans); a front that keeps a door has it moved to the traced one, so the extras hang on the drawn door.
      const groundBoxes = b.specRecipe?.groundBoxes;
      const groundCut = !shell && mode === 'walls' && streetRun && traceRun && groundBoxes?.length && b.layers && b.plainLayer !== undefined && !b.plainWalls && !compound && !regular && !terrace
        ? groundSpans((seenLeftToRight(first) ? groundBoxes : groundBoxes.map(o => ({ ...o, a0: 1 - o.a1, a1: 1 - o.a0 }))).map(o => ({ a0: o.a0 * layout.lengthM, a1: o.a1 * layout.lengthM, kind: o.kind, sillM: o.sillM + base, headM: o.headM + base })), layout.lengthM) : null;
      // Contact shade's plan: the extras chunk lays out its contexts without the traced ground (walls only), so its doors.
      const extrasDoorBays = layout.doorBays;
      if (groundCut && layout.doorBays.length) {
        const doors = groundCut.filter(p => p.kind === 'door').map(p => Math.max(0, Math.min(layout.bays - 1, Math.floor((p.a0 + p.a1) / 2 / bw))));
        if (doors.length) layout.doorBays = [...new Set(doors)];
      }
      groundSeen = Math.min(groundSeen, layout.groundM);
      // Polygon vertices do not create additional observed stacks: one eligible facet owns
      // each continuous facade. Keep relief contained on that facet, without seam matching.
      const assemblyOwnerEdge = planSink && b.recipe?.facadeAssembly ? run.reduce((best, { e }, k) =>
        !e.hole && e.len >= 2.5 && doorAllowed.has(e) && (best < 0 || e.len > run[best].e.len + 1e-6) ? k : best, -1) : -1;
      // A canopy spans eligible continuous facets, never a rear facet, hole or hidden party wall.
      // Collinear vertices are merged by the assembly, so tessellation cannot spend its budget.
      const canopyRuns=new Map<number,NonNullable<ExtraContext['canopyFrames']>>();
      if(planSink&&b.recipe?.shopCanopy){
        let start=-1,frames:NonNullable<ExtraContext['canopyFrames']>[number][]=[];
        const finish=()=>{if(start>=0&&frames.reduce((sum,f)=>sum+f.len,0)>=2.5)canopyRuns.set(start,frames);start=-1;frames=[];};
        run.forEach(({e},k)=>{
          // The door test deliberately rejects tiny facets; a continuous canopy still owns
          // those surveyed pieces when the same street visibility test supports them.
          if(e.hole||!(doorAllowed.has(e)||e.len<2.4&&(!streetGrid||streetDistance(e,streetGrid,wallGrid,bi)<Infinity))){finish();return;}
          if(start<0)start=k;
          frames.push({x0:e.x0,y0:e.y0,ux:(e.x1-e.x0)/e.len,uy:(e.y1-e.y0)/e.len,nx:e.nx,ny:e.ny,len:e.len});
        });
        finish();
      }
      // Lane 1 (rowFront, stepped run): sub-fronts with their own wall tops and crowns (houseLine/rowFront stepCrown).
      const steps = streetRun && (traceRun || runTakesSteps(layout.lengthM, b.specRecipe?.frontSpanM)) && b.specRecipe?.subFronts?.some(f => f.step) ? stepSpans(b.specRecipe.subFronts, seenLeftToRight(first), layout.lengthM, base) : null;
      // House rows: a series member's street run round a kink paints each edge's own bay grid (edgeLayout), the grid its
      // window frames and dressings take; the run's continuous grid set the glass half a bay off the frames on the middle
      // edges (Kinkerstraat 126-138: 3.2 + 11.5 + 18.0 m, 19 axes). Only when every edge holds a bay: a short jog (90's
      // 0.5 m return) keeps the run's grid. Single-edge runs and every other building keep it.
      const edgeGrid = b.rowSeries && streetRun && run.length > 1 && run.every(r => r.e.len >= bw) && !compound && !regular && !terrace ? rowEdgeGrid(layout, run.map(r => r.e.len)) : null;
      const uOf = (k: number, s: number, len: number): [number, number] => edgeGrid ? [edgeGrid[k].u0 * cellU, (edgeGrid[k].u0 + edgeGrid[k].bays) * cellU] : units ? [s / bw * cellU, (s + len) / bw * cellU] : [s / bw, (s + len) / bw];
      // A narrow facet of a bent front (bentFrontFacets.ts, feedback 1a223c): the cell at its natural width round one
      // window, or plain wall, never the whole bay squeezed onto a 1-2 m cant.
      const facetOk = !b.recipe && !units && !edgeGrid && !b.designSlice && !b.plainWalls && !placed && !groundCut && !steps && !compound && !regular && !terrace && b.plainLayer !== undefined && !layout.doorBays.length && bentFrontFacet(rings[bi], hiddenEdge, run);
      const facetOpenings = facetOk ? b.openings ?? (b.layers ? undefined : presetOpenings(b.id, b.style)) : undefined;
      const facetCellM = STYLE_DIMS[b.style].bay * runScale.bay;
      const upperFacet: FacetSpan | null = facetOk ? facetSpan(layout.lengthM, facetCellM, facetOpenings?.upper) : null;
      const groundFacet: FacetSpan | null = deck ? 'plain' : facetOk && !b.shop && !b.shopfront ? facetSpan(layout.lengthM, facetCellM, facetOpenings?.ground ?? undefined) : null;
      // Post-1965 kit, round 2 (postwarKit/curve.ts): the facets of a curved run carry the kit's continuous parts, short
      // ones too, and run them through the joints. Only for a kit pand with geometry; absent, nothing changes.
      const curvedK = b.postwarKit ? curvedRunEdges(run.map(r => r.e)) : null;
      // `?curvedFronts` (on by default; bentFrontFacets.ts curvedFacets): the narrow facets of a curve keep the run's grid.
      const windowRow = b.openings?.upper ?? (b.layers ? undefined : presetOpenings(b.id, b.style)?.upper);
      const curveSet = curvedFrontsOn() && !compound && !regular && !terrace && layout.storeys > 0 && !units && !edgeGrid && !b.recipe && !b.designSlice && !b.plainWalls && b.plainLayer !== undefined ? curvedFacets(run.map(r => r.e), bw, windowRow) : null;
      // One flat front traced in pieces keeps its grid too: no empty column beside full ones (bentFrontFacets.ts straightPieces).
      const straight = windowRow && run.length > 1 ? straightPieces(run.map(r => r.e), bw, windowRow) : null;
      // The strip of side wall beside a party wall the neighbour covers over half its height: bare, never half a window.
      const partyStrips = windowRow && run.length > 1 && !compound && !regular && !terrace && !units && !edgeGrid && !b.recipe && !b.designSlice && !b.plainWalls && !placed && !groundCut && b.plainLayer !== undefined
        ? stripsBesideParty(run.map(r => r.e), bw, windowRow, k => partyShare(run[k].e, b.id, wallIndex(), base + (top - base) / 2) >= 0.6) : null;
      run.forEach(({ e }, k) => {
        const curved = !!curvedK?.[k];
        walls++;
        if (stepJogs?.has(e)) {
          // A jog of a stepped front: plain wall from the base to the top, no bay of its own.
          if (top > base + 0.01) quads.push({ kind: 'wall-plain', e, ...plainWallUv(e.len, base, top), layer: b.plainLayer!, accent, z0: base, z1: top, tint: [Math.min(255, r * jitter), Math.min(255, g * jitter), Math.min(255, bl * jitter), wallShade(e.nx, e.ny) * 255], along0: 0, along1: 1 });
          return;
        }
        const q0 = quads.length;
        const s = layout.edgeStartM[k];
        const exLayout = shadePlan && layout.doorBays !== extrasDoorBays ? { ...layout, doorBays: extrasDoorBays } : layout;
        if (planSink && (!b.plainWalls || end) && !e.hole && ((b.recipe?.openingGroup ? k === 0 && layout.lengthM >= 2.5 : e.len >= 2.5) || canopyRuns.has(k) || (curved && e.len >= 0.5))) wallExtraContexts.push({ id: b.partOf ?? b.id, style: b.style, wallKey: edgeKey(e.x0, e.y0), f: { x0: e.x0, y0: e.y0, ux: (e.x1 - e.x0) / e.len, uy: (e.y1 - e.y0) / e.len, nx: e.nx, ny: e.ny, len: b.recipe?.openingGroup ? layout.lengthM : e.len }, base, top, layout: b.recipe?.openingGroup ? exLayout : edgeLayout(exLayout, k, e.len, extrasGridOn() && !edgeGrid), wallHex: b.wallHex, accentHex: b.accentHex ?? '#ffffff', groundLevel: base < 0.5 && !(hostGround && doorAllowed.has(e)), period: b.period, ...(b.registerForce ? { registerForce: b.registerForce } : {}), ...(b.postwarKit ? { postwarKit: curved ? { ...b.postwarKit, curved: true, joinStart: !!curvedK![k - 1], joinEnd: !!curvedK![k + 1] } : b.postwarKit } : {}), ...(curved && e.len < 2.5 ? { onlyExtras: CURVE_EXTRAS } : {}), ...(b.notHome ? { notHome: true } : {}), ...(run === mainRun ? { registerForce: [...(b.registerForce ?? []), 'entrance-slab'] } : {}), ...(b.specBandM ? { bandM: b.specBandM } : {}), ...(b.specFieldsForce?.length ? { statedFirst: b.specFieldsForce } : {}), ...(b.onlyExtras ? { onlyExtras: b.onlyExtras } : {}), ...(end ? { onlyExtras: readStreet ? READ_FRONT_EXTRAS : END_EXTRAS } : {}), ...(b.rowSeries ? { seriesId: b.rowSeries } : b.seed ? { seriesId: b.seed } : {}), ...(b.runDesign && !b.recipe ? { crownSeed: b.runGroup ?? b.runDesign } : {}), ...(houseRun && b.runHouse && !b.recipe && !b.rowSeries && runBandsOn() ? { bandRun: { seed: b.runHouse, groundM: STYLE_DIMS[b.style].ground * houseRun.ground, storeyM: STYLE_DIMS[b.style].storey * houseRun.storey } } : loneInRow ? { loneInRow: true as const } : {}), ...(b.runStated ? { runStated: true as const } : {}), ...(b.designSlice && streetRun ? { designMember: true as const } : {}), ...(b.rowDress && streetRun ? { rowDress: rowDressOnEdge(b, layout.lengthM, layout.edgeStartM[k], e.len, seenLeftToRight(first), base, traceRun, (!b.rowDress.stoop || run === rowStoopRun) && !hostGround) } : {}), ...(partyStrips?.size ? { bareStart: partyStrips.has(k - 1), bareEnd: partyStrips.has(k + 1) } : {}), ...(hostGround && doorAllowed.has(e) ? {} : stoopFor(e)), ...(b.noStoop ? { noStoop: true as const } : {}), ...(b.readBalconies ? { readBalconies: balconyStoreys(b.readBalconies, layout.storeys) } : {}), ...(b.readBay !== undefined ? { readBay: b.readBay } : {}), ...(readStreet ? { postwarFront: readOnEdge(readStreet, layout.edgeStartM[k]), registerForce: postwarFrontIds({ read: readStreet }) } : b.postwarFront ? { postwarFront: b.postwarFront } : {}), recipe: b.recipe, runStart: k === 0, runEnd: k === run.length - 1, ...(cornerFitOn() ? { streetCornerEnds: { start: k === 0 && streetCornerAt(run[0].e, -1), end: k === run.length - 1 && streetCornerAt(run[run.length - 1].e, 1) } } : {}), assemblyOwner: b.recipe?.facadeAssembly ? k === assemblyOwnerEdge : undefined, canopyOwner: b.recipe?.shopCanopy ? canopyRuns.has(k) : undefined, canopyFrames: canopyRuns.get(k), groundFrontageActive:!!(compound||regular||terrace), openings: b.recipe ? recipeBayOpenings(b.id, b.recipe, 'photo') : units ? units.openings : b.openings, streetSide: canopyRuns.has(k) || (b.recipe?.openingGroup ? run.some(r=>doorAllowed.has(r.e)) : doorAllowed.has(e)), shopfront: !!(b.shopfront || b.shop || b.retailFront), ...(b.shopfront || b.shop || b.retailFront || b.quietOfShop ? { shopPand: true as const } : {}), roofKind: b.roof ? b.roof.plan.kind : 'flat', ...(plannedRoof && b.roof?.plan.kind === 'gable' && crownOnWall(plannedRoof, e, b.heightM) ? { crownOnWall: true as const } : {}) });
        // A projecting cornice under the flat lid: one sloped strip that catches the light and throws a shadow line.
        // Not over a shop board (shopCornice.ts, feedback 78e22104: a one-storey kiosk's cornice hid the top of its name).
        const overBoard = !!(b.retailFront || b.chain) && shopCorniceRuleOn() && corniceOverShopBoard(top, base, layout.groundM);
        if (!b.underViaduct && !b.surveyedEnvelope && !b.roof && b.plainLayer !== undefined && CORNICE_STYLES.has(b.style) && e.len >= 3.5 && !e.hole && !overBoard) {
          const z = top - CORNICE_TOP_GAP_M, out = 0.26, drop = CORNICE_DROP_M, nx = e.nx * out, ny = e.ny * out;
          const A: [number, number, number] = [e.x0, e.y0, z], B: [number, number, number] = [e.x1, e.y1, z];
          const C: [number, number, number] = [e.x1 + nx, e.y1 + ny, z - drop], D: [number, number, number] = [e.x0 + nx, e.y0 + ny, z - drop];
          const n: [number, number, number] = [e.nx * drop, e.ny * drop, out], l = Math.hypot(...n);
          const nn: [number, number, number] = [n[0] / l, n[1] / l, n[2] / l], u1 = e.len / 5;
          const c0: StreetCrownTri = { p: [A, D, C], uv: [[0, 0], [0, 0.1], [u1, 0.1]], part: 'plate', n: nn }, c1: StreetCrownTri = { p: [A, C, B], uv: [[0, 0], [u1, 0.1], [u1, 0]], part: 'plate', n: nn };
          corniceTris.add(c0); corniceTris.add(c1);
          cornice.push(c0, c1);
          // Contact shade: the cornice is a crown part on this wall (it meets the wall at z).
          if (shadeOn) shadeRects.push({ f: { x0: e.x0, y0: e.y0, ux: (e.x1 - e.x0) / e.len, uy: (e.y1 - e.y0) / e.len, nx: e.nx, ny: e.ny, len: e.len }, a0: 0, a1: e.len, z, out, crown: true });
        }
        const tint: [number, number, number, number] = [Math.min(255, r * jitter), Math.min(255, g * jitter), Math.min(255, bl * jitter), wallShade(e.nx, e.ny) * 255];
        const paint = paintTint ? [paintTint[0], paintTint[1], paintTint[2], tint[3]] as [number, number, number, number] : tint;
        // u counts bays along the whole run, so the bay grid carries on round a kink.
        if(compound||regular||terrace){
          for(const piece of (compound??regular??terrace)!.wallSegments){
            const a=Math.max(s,piece.left),end=Math.min(s+e.len,piece.left+piece.width);if(end<=a)continue;
            quads.push({ kind: 'frontage-wall', e,u0:a/5,u1:end/5,v0:piece.bottom/3,v1:(piece.bottom+piece.height)/3,tint,layer:b.plainLayer!,accent,z0:piece.bottom,z1:piece.bottom+piece.height,along0:(a-s)/e.len,along1:(end-s)/e.len});
          }
        }else if (groundCut) for (const piece of groundCut) {
          const a0 = Math.max(s, piece.a0), a1 = Math.min(s + e.len, piece.a1); if (a1 - a0 < 1e-4) continue;
          const along0 = (a0 - s) / e.len, along1 = (a1 - s) / e.len;
          if (piece.kind === 'wall') { quads.push({ kind: 'ground-wall', e, u0: a0 / 5, u1: a1 / 5, v0: base / 3, v1: groundTop / 3, layer: b.plainLayer!, accent, z0: base, z1: groundTop, tint: paint, along0, along1 }); continue; }
          // A traced opening: the cell's own opening (its door, a shop's glass, a ground window: boxCells
          // groundOpeningRect) lands on the traced box across and up; the storey's rest above and below is wall.
          const door = piece.kind === 'door', layer = door ? b.layers!.door : b.layers!.ground;
          const rect = groundOpeningRect(layer, piece.kind, b.openings);
          const fit = rect && piece.sillM !== undefined && piece.headM !== undefined ? cellOnBox(rect, { sillM: piece.sillM, headM: piece.headM }, base, groundTop) : null;
          const [c0, c1] = rect && fit ? [rect.u0, rect.u1] : [0, (piece.a1 - piece.a0) / bw];
          const u = (a: number) => c0 + (c1 - c0) * (a - piece.a0) / (piece.a1 - piece.a0);
          quads.push({ kind: door ? 'door' : 'ground', e, u0: u(a0), u1: u(a1), v0: fit?.v0, v1: fit ? fit.v1 : 1, tint: door && !b.recipe?.groundWallHex ? tint : paint, layer, accent, z0: fit ? fit.z0 : base, z1: fit ? fit.z1 : groundTop, along0, along1, ...(doorsOn && door ? { doorFlat: 'traced' as const } : {}) });
          for (const [w0, w1] of fit?.walls ?? []) quads.push({ kind: 'ground-wall', e, u0: a0 / 5, u1: a1 / 5, v0: w0 / 3, v1: w1 / 3, layer: b.plainLayer!, accent, z0: w0, z1: w1, tint: paint, along0, along1 });
        }
        if (end) {
          // Brick from the foot to the roof, with a strip of window cells at each column; a wall with none is one quad.
          const wall = (a0: number, a1: number, z0: number, z1: number) => { if (a1 - a0 > 1e-4 && z1 - z0 > 1e-4) quads.push({ kind: 'upper-wall', e, u0: a0 / 5, u1: a1 / 5, v0: z0 / 3, v1: z1 / 3, layer: b.plainLayer!, accent, z0, z1, tint, along0: (a0 - s) / e.len, along1: (a1 - s) / e.len }); };
          const placedEnd = endRead?.length ? endPlacement(endRead, b, layout.lengthM, base, top) : null;
          if (placedEnd) {
            const span = (p: { a0: number; a1: number }): [number, number] | null => { const a0 = Math.max(s, p.a0), a1 = Math.min(s + e.len, p.a1); return a1 - a0 > 1e-4 ? [a0, a1] : null; };
            for (const w of placedEnd.walls) { const at = span(w); if (at) wall(at[0], at[1], w.z0, w.z1); }
            for (const w of placedEnd.windows) {
              const at = span(w); if (!at) continue;
              const u = (a: number) => w.u0 + (w.u1 - w.u0) * (a - w.a0) / (w.a1 - w.a0), door = w.box.kind === 'door';
              quads.push({ kind: door ? 'door' : 'upper', e, u0: u(at[0]), u1: u(at[1]), v0: w.v0, v1: w.v1, layer: w.unit.layer ?? b.layers!.upper, accent, z0: w.z0, z1: w.z1, tint, along0: (at[0] - s) / e.len, along1: (at[1] - s) / e.len, placed: { along0: (at[0] - s) / e.len, along1: (at[1] - s) / e.len, z0: w.z0, z1: w.z1 }, ...(doorsOn && door ? { doorFlat: 'traced' as const } : {}) });
            }
            return;
          }
          const axes = b.openings?.upper?.axes.length ?? 1, z1 = end.groundOnly ? groundTop : facadeTop;
          let from = s;
          for (const at of end.at) {
            const a0 = at - end.cellM / 2, a1 = at + end.cellM / 2;
            if (a0 < s || a1 > s + e.len) continue;
            wall(from, a0, base, top);
            quads.push({ kind: 'upper', e, u0: 0, u1: 1 / axes, v0: 0, v1: end.groundOnly ? 1 : layout.storeys + 1, layer: b.layers!.upper, accent, z0: base, z1, tint, along0: (a0 - s) / e.len, along1: (a1 - s) / e.len });
            wall(a0, a1, z1, top);
            from = a1;
          }
          wall(from, s + e.len, base, top);
          return;
        }
        const warehousePlain = streetRun && !!b.rowDress?.warehouseBays?.length && b.plainLayer !== undefined && (!b.specRecipe?.frontSpanM || runTakesSteps(layout.lengthM, b.specRecipe.frontSpanM));
        const warehouseOps = warehousePlain && !recordMode && mode === 'walls'
          ? (() => {
              const ltrW = seenLeftToRight(first);
              const edgeWbs = b.rowDress!.warehouseBays!.map(w => ({
                ...w,
                x0: (ltrW ? w.a0 : 1 - w.a1) * layout.lengthM - s,
                x1: (ltrW ? w.a1 : 1 - w.a0) * layout.lengthM - s,
              }));
              return computeWarehouseOpenings({
                edgeLen: e.len,
                base,
                top,
                groundLevel: base < 0.5 && !(hostGround && doorAllowed.has(e)),
                storeys: layout.storeys,
                groundM: layout.groundM,
                storeyM: layout.storeyM,
                warehouseBays: edgeWbs,
              });
            })()
          : null;
        const groundWarehouseOps = warehouseOps?.filter(o => o.isGround);
        const upperWarehouseOps = warehouseOps?.filter(o => !o.isGround);
        if (warehousePlain) quads.push({ kind: 'ground-wall', e, u0: s / 5, u1: (s + e.len) / 5, v0: base / 3, v1: groundTop / 3, layer: b.plainLayer!, accent, z0: base, z1: groundTop, tint, along0: 0, along1: 1, ...(groundWarehouseOps?.length ? { warehouseOpenings: groundWarehouseOps } : {}) });
        // An exact frontage and a traced ground storey are drawn whole above. From 20 to 22 December the ordinary ground
        // storey was drawn over them too (the warehouse branch had cut the `else`): brick over basement windows and doors.
        else if (compound || regular || terrace || groundCut) { /* drawn above */ }
        else if (deck && layout.groundM < 0.01) { /* the deck starts on a floor line */ }
        else if (groundFacet === 'plain' || partyStrips?.has(k) || (b.underViaduct && !streetRun && b.plainLayer !== undefined)) quads.push({ kind: 'ground-wall', e, u0: s / 5, u1: (s + e.len) / 5, v0: base / 3, v1: groundTop / 3, layer: b.plainLayer!, accent, z0: base, z1: groundTop, tint: paint, along0: 0, along1: 1 });
        else if (groundFacet) quads.push({ kind: 'ground', e, u0: facetU(groundFacet, s, layout.lengthM), u1: facetU(groundFacet, s + e.len, layout.lengthM), v1: 1, tint: paint, layer: b.layers ? b.layers.ground : cellLayer(b.style, 'ground', variant), accent, z0: base, z1: groundTop, along0: 0, along1: 1 });
        else for (const piece of edgeGroundPieces(layout, k, e.len)) {
          // An axis-unit door samples the half of the door cell around the door, clear of its side window (units.doorU).
          const qu0 = !units ? piece.a0 / bw : piece.door ? units.doorU : piece.a0 / bw * cellU, qu1 = !units ? piece.a1 / bw : piece.door ? units.doorU + cellU * (piece.a1 - piece.a0) / bw : piece.a1 / bw * cellU;
          // A mirrored door bay (layout.doorMirror, a row front's read door): the door cell sampled right to left.
          const [pu0, pu1] = piece.door && layout.doorMirror ? [qu1, qu0] : [qu0, qu1];
          // `?wallOpenings=doors`: the painted door (the cell's own door, facadeOpenings.ts) as a rectangle on the piece.
          const doorRect = doorsOn && piece.door && !b.plainWalls ? paintedDoorRect(piece.a0 - s, piece.a1 - s, pu0, pu1, base, groundTop, cellDoor(b, units)) : null;
          // A post-war flat's closed ground storey (postwarKit/fronts.ts): bare brick between the doors, on the street side.
          if (!piece.door && streetRun && b.postwarFront?.ground && b.plainLayer !== undefined) { quads.push({ kind: 'ground-wall', e, u0: piece.a0 / 5, u1: piece.a1 / 5, v0: base / 3, v1: groundTop / 3, layer: b.plainLayer, accent, z0: base, z1: groundTop, tint: paint, along0: (piece.a0 - s) / e.len, along1: (piece.a1 - s) / e.len }); continue; }
          quads.push({ kind: piece.door ? 'door' : 'ground', e, u0: pu0, u1: pu1, v1: 1, tint: (piece.door && !b.recipe?.groundWallHex) || b.plainWalls ? tint : paint, layer: b.plainWalls && b.plainLayer !== undefined ? b.plainLayer : b.layers ? (piece.door ? b.layers.door : b.layers.ground) : cellLayer(b.style, piece.door ? 'door' : b.shop ? 'shop' : 'ground', variant), accent, z0: base, z1: groundTop, along0: (piece.a0 - s) / e.len, along1: (piece.a1 - s) / e.len, ...(doorRect ? { doorRect } : doorsOn && piece.door ? { doorFlat: 'unread' as const } : {}) });
        }
        if (warehousePlain && layout.storeys > 0) quads.push({ kind: 'upper-wall', e, u0: s / 5, u1: (s + e.len) / 5, v0: groundTop / 3, v1: facadeTop / 3, layer: b.plainLayer!, accent, z0: groundTop, z1: facadeTop, tint, along0: 0, along1: 1, ...(upperWarehouseOps?.length ? { warehouseOpenings: upperWarehouseOps } : {}) });
        else if (placed) {
          const clip = (a0: number, a1: number) => [Math.max(s, a0), Math.min(s + e.len, a1)] as const;
          const tintAt = (a: number): [number, number, number, number] => { const f = subFronts?.find(f => a >= f.a0 - 1e-6 && a <= f.a1 + 1e-6); return f ? [f.rgb[0], f.rgb[1], f.rgb[2], tint[3]] : tint; };
          for (const w of placed.windows) {
            const [a0, a1] = clip(w.a0, w.a1); if (a1 - a0 < 1e-4) continue;
            const u = (a: number) => w.u0 + (w.u1 - w.u0) * (a - w.a0) / (w.a1 - w.a0);
            quads.push({ kind: 'upper', e, u0: u(a0), u1: u(a1), v0: w.v0, v1: w.v1, layer: w.unit.layer ?? b.layers!.upper, accent, z0: w.z0, z1: w.z1, tint: tintAt((a0 + a1) / 2), along0: (a0 - s) / e.len, along1: (a1 - s) / e.len });
          }
          for (const w of placed.walls) for (const [p0, p1, party] of splitAtBreaks(w.a0, w.a1, subFronts)) {
            const [a0, a1] = clip(p0, p1); if (a1 - a0 < 1e-4) continue;
            const t = party ? [tint[0] * PARTY_BREAK_SHADE, tint[1] * PARTY_BREAK_SHADE, tint[2] * PARTY_BREAK_SHADE, tint[3]] as [number, number, number, number] : tintAt((a0 + a1) / 2);
            quads.push({ kind: 'upper-wall', e, u0: a0 / 5, u1: a1 / 5, v0: w.z0 / 3, v1: w.z1 / 3, layer: b.plainLayer!, accent, z0: w.z0, z1: w.z1, tint: t, along0: (a0 - s) / e.len, along1: (a1 - s) / e.len });
          }
        } else if ((upperFacet === 'plain' || partyStrips?.has(k)) && layout.storeys > 0) quads.push({ kind: 'upper-wall', e, u0: s / 5, u1: (s + e.len) / 5, v0: groundTop / 3, v1: facadeTop / 3, layer: b.plainLayer!, accent, z0: groundTop, z1: facadeTop, tint, along0: 0, along1: 1 });
        else if (upperFacet && upperFacet !== 'plain' && layout.storeys > 0) quads.push({ kind: 'upper', e, u0: facetU(upperFacet, s, layout.lengthM), u1: facetU(upperFacet, s + e.len, layout.lengthM), v1: layout.storeys, layer: b.layers ? b.layers.upper : cellLayer(b.style, 'upper', variant), accent, z0: groundTop, z1: facadeTop, tint, along0: 0, along1: 1 });
        // A facet narrower than one window and its piers that takes in part of one draws plain wall, not a squeezed or
        // folded window (bentFrontFacets.ts windowlessFacet, pose c19-lennep-note).
        else if (!compound&&!regular&&!terrace&&layout.storeys > 0&&!units&&!edgeGrid&&!b.recipe&&!b.designSlice&&!b.plainWalls&&b.plainLayer !== undefined&&windowlessFacet(s, e.len, bw, b.openings?.upper ?? (b.layers ? undefined : presetOpenings(b.id, b.style)?.upper))&&!straight?.has(k)&&!(curveSet?.has(k)&&(curvedFacetProbe.sink?.(b.id, e.len, doorAllowed.has(e), windowsOn(s, e.len, bw, windowRow!)), true))) {
          const upperLayer = b.layers ? b.layers.upper : cellLayer(b.style, 'upper', variant);
          // `?narrowFacetWindows` (off by default; bentFrontFacets.ts narrowFacetFit): one window that fits, centred, uv only.
          const fit = narrowFacetWindowsOn() && !b.described && !b.specRecipe && !b.rowSeries ? narrowFacetFit(e.len, bw, upperLayer, windowRow, b.layers ? narrowerUpperCells(upperLayer) : [], b.postwarGrid ? WIDE_WINDOW_FACET : undefined) : null;
          const fitQuad: Quad | null = fit ? { kind: 'upper', e, u0: fit.u0, u1: fit.u1, v1: layout.storeys, layer: fit.layer, accent, z0: groundTop, z1: facadeTop, tint, along0: 0, along1: 1 } : null;
          // Under a lowered run's band (eavesClearance.ts) the window keeps its place and the band is a quad of its own where it
          // cannot ride on the cell. A facet a neighbour's box cuts (wallCuts) stays plain: partyWallStoreys keeps whole window
          // rows by splitting the cell into a plain and a window piece.
          const bandHeld = !!fitQuad && !!wallCuts.get(e)?.length;
          if (bandHeld) narrowFacetProbe.held?.(b.id, e.len);
          if (fit && fitQuad && !bandHeld) { narrowFacetProbe.sink?.(b.id, e.len, doorAllowed.has(e), fit); quads.push(fitQuad); }
          else { windowlessProbe.sink?.(b.id, e.len, doorAllowed.has(e), { startM: s, bayM: bw, row: windowRow!, layer: upperLayer }); quads.push({ kind: 'upper-wall', e, u0: s / 5, u1: (s + e.len) / 5, v0: groundTop / 3, v1: facadeTop / 3, layer: b.plainLayer, accent, z0: groundTop, z1: facadeTop, tint, along0: 0, along1: 1 }); }
        }
        else if (!compound&&!regular&&!terrace&&layout.storeys > 0) quads.push({ kind: 'upper', e, u0: uOf(k, s, e.len)[0], u1: uOf(k, s, e.len)[1], v1: layout.storeys, layer: b.plainWalls && b.plainLayer !== undefined ? b.plainLayer : b.layers ? b.layers.upper : cellLayer(b.style, 'upper', variant), accent, z0: groundTop, z1: facadeTop, tint, along0: 0, along1: 1 });
        // A lowered run's band: the top pieces carry on up to the wall top in their own uv where they can (no triangle);
        // else, and for a stated parapet, the plain band quad (eavesClearance.ts extendTopQuads).
        const bandUv = lowered > 0 && b.plainLayer !== undefined && extendTopQuads(quads, q0, facadeTop, facadeTop + lowered, b.plainLayer, (b.openings?.upper ?? (b.layers ? undefined : presetOpenings(b.id, b.style)?.upper))?.sill ?? null);
        if (b.layers?.high && !b.plainWalls) quads.push(...quads.splice(q0).flatMap(q => splitHigh(q, b.layers!.upper, b.layers!.high!, layout.storeys)));
        const bandZ0 = bandUv ? facadeTop + lowered : facadeTop;
        if (parapet && b.plainLayer !== undefined && top - bandZ0 > 1e-6) quads.push({ kind: 'parapet', e, u0: uOf(k, s, e.len)[0], u1: uOf(k, s, e.len)[1], v1: (top - bandZ0) / layout.storeyM, layer: b.plainLayer, accent, z0: bandZ0, z1: top, tint, along0: 0, along1: 1 });
        if (tintRun) quads.push(...quads.splice(q0).flatMap(q => tintBySubFront(q, tintRun, s, e.len)));
        if (steps && b.plainLayer !== undefined) {
          // Each front's wall stops at its own top; above a lower front, a wall set STEP_NOTCH_M back up to the run's
          // top (the taller neighbour's flank closes each side), and its crown stands on its own top.
          quads.push(...quads.splice(q0).flatMap(q => clipToSteps(q, steps, s, e.len)));
          const ux = (e.x1 - e.x0) / e.len, uy = (e.y1 - e.y0) / e.len, at = (a: number): [number, number] => [e.x0 + ux * (a - s), e.y0 + uy * (a - s)];
          const shade = (f: number): [number, number, number, number] => [Math.min(255, r * jitter * f), Math.min(255, g * jitter * f), Math.min(255, bl * jitter * f), wallShade(e.nx, e.ny) * 255];
          const N = STEP_NOTCH_M, nx = e.nx * N, ny = e.ny * N;
          for (const st of steps) {
            const a0 = Math.max(s, st.a0), a1 = Math.min(s + e.len, st.a1);
            if (a1 - a0 < 1e-3) continue;
            if (st.topZ < top - 0.05) {
              if (b.rowSeries) lowSteps.push({ x0: e.x0, y0: e.y0, ux, uy, nx: e.nx, ny: e.ny, a0: a0 - s, a1: a1 - s, z: st.topZ });
              const [p0, p1] = [at(a0), at(a1)];
              const back = edgeOf(p0[0] - nx, p0[1] - ny, p1[0] - nx, p1[1] - ny);
              quads.push({ kind: 'step-notch', e: back, u0: a0 / 5, u1: a1 / 5, v0: st.topZ / 3, v1: top / 3, layer: b.plainLayer, accent, z0: st.topZ, z1: top, tint: shade(0.82), along0: 0, along1: 1 });
              if (Math.abs(a0 - st.a0) < 1e-6) quads.push({ kind: 'step-notch', e: edgeOf(p0[0], p0[1], p0[0] - nx, p0[1] - ny), u0: 0, u1: N / 5, v0: st.topZ / 3, v1: top / 3, layer: b.plainLayer, accent, z0: st.topZ, z1: top, tint: shade(0.7), along0: 0, along1: 1 });
              if (Math.abs(a1 - st.a1) < 1e-6) quads.push({ kind: 'step-notch', e: edgeOf(p1[0] - nx, p1[1] - ny, p1[0], p1[1]), u0: 0, u1: N / 5, v0: st.topZ / 3, v1: top / 3, layer: b.plainLayer, accent, z0: st.topZ, z1: top, tint: shade(0.7), along0: 0, along1: 1 });
            }
            // The crown, once, on the edge that holds the front's middle: a short gable roof whose street end is the crown.
            const mid = (st.a0 + st.a1) / 2;
            if (st.crown && mid >= s - 1e-6 && mid < s + e.len - 1e-6) {
              const W = st.a1 - st.a0, D = STEP_CROWN_DEPTH_M, [mx, my] = at(mid);
              const plan: RoofPlan = { kind: 'gable', gable: st.gable!, rowCrown: st.crown, riseM: st.riseM!, gableEnds: [true, true], streetEnds: [true, false], dormers: false, material: 'slate', tone: 0.5, seed: `${b.id}:step:${mid.toFixed(2)}`, chimney: false, accents: true, trimHex: b.rowSeries ? ROW_CROWN_TRIM_HEX : b.accentHex ?? '#f1ece2' };
              const crownTris = roofTriangles({ cx: mx - e.nx * D / 2, cy: my - e.ny * D / 2, ux: -e.nx, uy: -e.ny, len: D, wid: W, coverage: 1, maxDev: 0 }, plan, st.topZ, { bayM: bw, storeyM: layout.storeyM, cellM: 5 }) as StreetCrownTri[];
              cornice.push(...crownTris); stepCrownTris.push(...crownTris);
            }
          }
        }
      });
    }
    const clampToSource=(q:Quad):Quad[]=>{
      const source=sourceEdgeFor(b,q.e);if(!source)return[q];const out:Quad[]=[];
      for(const s of source.segments){const a=Math.max(q.along0,s.t0),end=Math.min(q.along1,s.t1);if(end-a<1e-10)continue;
        const height=(t:number)=>s.z0+(s.z1-s.z0)*(t-s.t0)/(s.t1-s.t0),breaks=[a,end];
        if(Math.abs(s.z1-s.z0)>1e-9)for(const z of[q.z0,q.z1]){const t=s.t0+(z-s.z0)*(s.t1-s.t0)/(s.z1-s.z0);if(t>a&&t<end)breaks.push(t);}breaks.sort((a,b)=>a-b);
        for(let i=1;i<breaks.length;i++){const left=breaks[i-1],right=breaks[i],zl=Math.max(q.z0,Math.min(q.z1,height(left))),zr=Math.max(q.z0,Math.min(q.z1,height(right)));if(Math.max(zl,zr)-q.z0<1e-8)continue;const u=(t:number)=>q.u0+(q.u1-q.u0)*(t-q.along0)/(q.along1-q.along0),v=(z:number)=>(q.v0??0)+(q.v1-(q.v0??0))*(z-q.z0)/(q.z1-q.z0);out.push({...q,along0:left,along1:right,u0:u(left),u1:u(right),z1Left:zl,z1Right:zr,v1Left:v(zl),v1Right:v(zr)});}
      }return out;
    };
    // Lane retail-ground: the template front, before the wall is clipped, so a traced door's recess can cut it.
    // Lane shop-interiors-20261211: the rooms mode (the near-room tier) builds the front only for its rooms.
    // The stretch [a0, a1] of a front's wall is the homes' (wholeFront.ts): the front has ended and no other of the
    // building's businesses stands there. A red-light house has window after window: those stay.
    const homesPart = (e: Edge, a0: number, a1: number): boolean => {
      const f = b.retailFront;
      if (!f || !wholeFrontOn() || f.template === 'redLight' || f.span || b.shopRun?.quiet.ground === undefined) return false;
      const ux = (e.x1 - e.x0) / e.len, uy = (e.y1 - e.y0) / e.len, kx = mPerDegLng(origin.lat);
      const local = (lng: number, lat: number): [number, number] => [(lng - origin.lng) * kx, (lat - origin.lat) * M_PER_DEG_LAT];
      const near = (p: readonly [number, number], reach: number) => { const s = (p[0] - e.x0) * ux + (p[1] - e.y0) * uy; return s > a0 - reach && s < a1 + reach && Math.abs((p[0] - e.x0) * e.nx + (p[1] - e.y0) * e.ny) <= WHOLE_FRONT.onWallM; };
      const mine = [f.at, ...(f.units ?? []).map(u => [(u.s[0] + u.s[2]) / 2, (u.s[1] + u.s[3]) / 2] as [number, number])].map(([lng, lat]) => local(lng, lat));
      return !b.shopRun.anchors.map(([lng, lat]) => local(lng, lat)).some(p => near(p, 3) && !mine.some(m => Math.hypot(m[0] - p[0], m[1] - p[1]) < 5));
    };
    const retail = (mode === 'walls' || mode === 'rooms' || mode === 'cellRooms' || (mode === 'extras' && (frontGroundOn() || !!frontGroundProbe.sink))) && b.retailFront && b.lid ? (() => {
      const exposed = edges.filter(e => !e.hole && !hiddenByNeighbour(e, b));
      // A street wall traced in pieces under the 2.4 m a door needs is still the shop's street wall when its run is wide
      // enough (retailHosting.ts frontWallLen; Spuistraat 37, note 1e6caf10).
      const ringWalls = edges.filter(e => !e.hole);
      const inPieces = (e: Edge) => e.len < 2.4 && streetGrid !== null && frontWallLen(e, ringWalls, 2.5) >= 2.5 && streetDistance(e, streetGrid, wallGrid, bi) < Infinity;
      const street = exposed.filter(e => doorAllowed.has(e) || inPieces(e));
      // Lane shops-ride-review (retailHosting.ts retailFrontCandidates, `?shopGroundWall=0` off): no front on a wall whose ground storey a neighbour shuts.
      const groundShut = (e: Edge) => !!shared.get(`${edgeKey(e.x1, e.y1)}>${edgeKey(e.x0, e.y0)}`)?.some(o => shutsGround(o, b.minHeightM));
      frontWalls = new Set();
      const rf = b.retailFront!, kxR = mPerDegLng(origin.lat);
      const keyAt = (e: Edge, a: number): string => { const fx = e.x0 + (e.x1 - e.x0) * a / e.len, fy = e.y0 + (e.y1 - e.y0) * a / e.len; const u = cellUnitsOn() && (rf.units?.length ?? 0) > 1 ? unitOfCell(fx, fy, rf.units, (lng, lat) => [(lng - origin.lng) * kxR, (lat - origin.lat) * M_PER_DEG_LAT]) : null; return u ? `${u.template}|${u.word ?? ''}` : `${rf.template}|${rf.word ?? ''}`; };
      frontRoomJoin = businessRoomsOn() && oneRoomOn() ? (e, a, dir, key) => doorAllowed.has(e) && !(rf.reachM && e.len > rf.reachM + 0.5) && quads.some(q => {
        if (q.kind !== 'ground' || q.layer !== b.layers?.ground || q.e !== e) return false;
        const q0 = Math.min(q.along0, q.along1) * e.len, q1 = Math.max(q.along0, q.along1) * e.len;
        // The front's room ends where the homes' wall begins (wholeFront.ts).
        if (homesPart(e, dir > 0 ? Math.max(q0, a + 0.05) : q0, dir > 0 ? q1 : Math.min(q1, a - 0.05))) return false;
        return dir > 0 ? q1 > a + 0.3 && q0 - a < BUSINESS_JOIN_M && keyAt(e, Math.max(q0, a) + 0.5) === key : q0 < a - 0.3 && a - q1 < BUSINESS_JOIN_M && keyAt(e, Math.min(q1, a) - 0.5) === key;
      }) : undefined;
      try { return retailFrontOn(b.retailFront!, b, retailFrontCandidates({ street, exposed, edges }, !!b.retailFront!.nearest, groundShut, e => retailPointDistM(b.retailFront!.at, e, origin)), edges.filter(e => !e.hole), b.minHeightM, groundSeen < Infinity ? groundSeen : 3.2, origin, wallStreetM, nearRoomsOn() ? (mode === 'rooms' || mode === 'cellRooms' ? 'rooms' : 'walls') : undefined, true, wallCuts); } finally { frontRoomJoin = undefined; }
    })() : null;
    // A pier is the house's wall coming down beside the shop, so it takes the wall's colour. It kept the shop cell's paint
    // (David 2026-12-22, Kalverstraat: "the extra green brick strip": green pui paint on 0.3 m of brown brick).
    const pierTint = (g: Quad): Quad['tint'] => (quads.find(w => w.e === g.e && (w.kind === 'upper' || w.kind === 'upper-wall' || w.kind === 'parapet')) ?? g).tint;
    const shopWalls = frontWalls; frontWalls = null;
    // Lane shop-interiors-20261211 (frontGround.ts, `?frontGround=0` off): the house's ground and door cells under the
    // template front become a dark backing, and a cell its end cuts becomes plain wall (a pier), so none shows round it.
    if (frontGroundOn() && retail?.spans?.length && b.plainLayer !== undefined) {
      const byEdge = new Map<Edge, Array<[number, number]>>();
      for (const sp of retail.spans) { const l = byEdge.get(sp.e); if (l) l.push([sp.a0, sp.a1]); else byEdge.set(sp.e, [[sp.a0, sp.a1]]); }
      // A piece of the run too short for a ground cell is one plain quad from the pavement to the eaves: its ground storey
      // is split off, or its brick shows through the front (Spuistraat 37's middle metre).
      if (shopRunWallOn()) for (let qi = quads.length - 1; qi >= 0; qi--) {
        const q = quads[qi], top = b.minHeightM + (groundSeen < Infinity ? groundSeen : 3.2);
        if (q.kind !== 'wall-plain' || !byEdge.has(q.e) || q.z0 > b.minHeightM + 0.01 || q.z1 <= top + 0.01) continue;
        const v0 = q.v0 ?? 0, vm = v0 + (q.v1 - v0) * (top - q.z0) / (q.z1 - q.z0);
        quads.splice(qi, 1, { ...q, kind: 'ground', z1: top, v1: vm }, { ...q, z0: top, v0: vm });
      }
      for (let qi = quads.length - 1; qi >= 0; qi--) {
        const q = quads[qi], on = (q.kind === 'ground' || q.kind === 'door') && byEdge.get(q.e);
        if (!on) continue;
        const pieces = splitGroundQuad(q.along0, q.along1, q.u0, q.u1, q.e.len, on);
        if (!pieces) continue;
        quads.splice(qi, 1, ...pieces.map(p => p.role === 'keep' ? { ...q, along0: p.along0, along1: p.along1, u0: p.u0, u1: p.u1 }
          : p.role === 'under' ? { ...q, kind: 'ground-under', along0: p.along0, along1: p.along1, u0: p.u0, u1: p.u1, layer: b.plainLayer!, tint: [28, 26, 24, q.tint[3]] as [number, number, number, number] }
          : { ...q, kind: 'ground-wall', along0: p.along0, along1: p.along1, u0: p.along0 * q.e.len / 5, u1: p.along1 * q.e.len / 5, v0: q.z0 / 3, v1: q.z1 / 3, layer: b.plainLayer!, tint: pierTint(q) }));
      }
    }
    // The painted shop cells past the shop's own width draw the house's ground storey (shopFit.ts; note 0e9cbce2).
    const reachM = b.retailFront?.reachM, houseGround = b.shopRun?.quiet;
    if (reachM && houseGround?.ground !== undefined && b.layers && retail?.spans?.length) for (let qi = quads.length - 1; qi >= 0; qi--) {
      const q = quads[qi]; if (q.kind !== 'ground' || q.layer !== b.layers.ground || q.e.hole) continue;
      const fronts = retail.spans.filter(sp => sp.e === q.e), front = fronts.length ? [Math.min(...fronts.map(sp => sp.a0)), Math.max(...fronts.map(sp => sp.a1))] as const : null;
      const dx = (b.retailFront!.at[0] - origin.lng) * mPerDegLng(origin.lat) - q.e.x0, dy = (b.retailFront!.at[1] - origin.lat) * M_PER_DEG_LAT - q.e.y0, ux = (q.e.x1 - q.e.x0) / q.e.len, uy = (q.e.y1 - q.e.y0) / q.e.len;
      const pieces = reachPieces(q, q.e.len, reachM, front, [dx * ux + dy * uy, Math.abs(dx * uy - dy * ux)]); if (!pieces.some(p => p[4])) continue;
      const paint = houseGround.groundHex ? parseHex(houseGround.groundHex) : wallRGB.map(v => Math.min(255, v * jitter)), accent = houseGround.accentHex ? parseHex(houseGround.accentHex) : q.accent;
      quads.splice(qi, 1, ...pieces.map(([along0, along1, u0, u1, beyond]) => ({ ...q, along0, along1, u0, u1, ...(beyond ? { layer: houseGround.ground!, accent, tint: [paint[0], paint[1], paint[2], q.tint[3]] as [number, number, number, number] } : {}) })));
    }
    // A short edge whose window cell is plain wall squeezed the whole cell into its width (smeared brick, plainWallUv above).
    if (b.plainLayer !== undefined && !b.industrial) for (const q of quads) if (q.layer === b.plainLayer && (q.kind === 'ground' || q.kind === 'door' || q.kind === 'upper')) unsmear(q);
    // Lane shop-interiors-20261211 (shopCellRooms.ts, `?shopCellRooms=0` off; note 816c73b2, HEMA Kinkerstraat 313): the
    // store's painted shop cells on its street walls beyond the template front take the store's pui colour (frame), and
    // each whole pane is cut out of the wall: plain dark glass in the walls chunk (a pane range), a room in the rooms chunk.
    const cellTris: SignTri[] = [], cellCuts: Array<{ e: Edge; cut: WallCut }> = [];
    // De Bogen (archRoomTris, `?archRooms=0` off): an arch shop's room reaches through its box's front wall, so the wall is
    // cut over the arch's opening, as a shop cell's is.
    const archRoom = mode === 'walls' && b.archUnit?.room ? archRoomFrame(b.archUnit, origin) : undefined;
    if (archRoom) {
      const { u, half, head, mid, backAt, n } = archRoom;
      const front = edges.find(e => !e.hole && e.nx * n[0] + e.ny * n[1] > 0.95 && Math.abs(((e.x0 + e.x1) / 2) * n[0] + ((e.y0 + e.y1) / 2) * n[1] - backAt) < 0.15);
      if (front) {
        const along = (s: number) => ((mid[0] + u[0] * s - front.x0) * (front.x1 - front.x0) + (mid[1] + u[1] * s - front.y0) * (front.y1 - front.y0)) / front.len;
        const t0 = Math.max(0, Math.min(along(-half), along(half))), t1 = Math.min(front.len, Math.max(along(-half), along(half)));
        if (t1 - t0 > 0.5) cellCuts.push({ e: front, cut: { a0: t0 / front.len, a1: t1 / front.len, z0: b.minHeightM, z1: b.minHeightM + head, other: `${b.id}:arch-room` } });
      }
    }
    // The units beside the arches (viaductFronts.ts): the same cut behind each clear window.
    const viaductFronts = mode === 'walls' && b.viaductFronts ? viaductFrontsIn(b.viaductFronts.fronts, origin) : [];
    if (b.viaductFronts?.tenant) for (const { front, opening } of viaductFronts) if (opening) {
      const { u, n, mid } = viaductFrame(front);
      for (const e of edges) {
        if (e.hole || e.nx * n[0] + e.ny * n[1] < 0.95 || Math.abs(((e.x0 + e.x1) / 2 - mid[0]) * n[0] + ((e.y0 + e.y1) / 2 - mid[1]) * n[1]) > 0.6) continue;
        const along = (s: number) => ((mid[0] + u[0] * s - e.x0) * (e.x1 - e.x0) + (mid[1] + u[1] * s - e.y0) * (e.y1 - e.y0)) / e.len, s0 = along(-opening.half), s1 = along(opening.half);
        const t0 = Math.max(0, Math.min(s0, s1)), t1 = Math.min(e.len, Math.max(s0, s1));
        if (t1 - t0 > 0.05) cellCuts.push({ e, cut: { a0: t0 / e.len, a1: t1 / e.len, z0: b.minHeightM, z1: b.minHeightM + opening.head, other: `${b.id}:viaduct-room` } });
      }
    }
    // The spec's own shop windows win their stretch of wall: a painted shop cell under one is not opened (it took the whole
    // cell behind De Aardige Pers's front, and the spec's window looked at the brick beside it).
    const specPanes = b.specGlass && b.lid && specRoomsOn() && shop3dInteriorsOn() && b.minHeightM < 0.5 ? specGlassOnEdges(b.specGlass.rects, edges.filter(e => !e.hole), origin).filter(g => !hiddenByNeighbour(g.e, b)) : [];
    if (mode !== 'extras' && (retail?.tris.length || retail?.placed) && shopCellRoomsOn() && shop3dInteriorsOn() && b.layers && b.layers.ground < BAY_LAYER_COUNT && (SHOP_KINDS as readonly string[]).includes(BAY_ENTRIES[b.layers.ground]?.kind ?? '')) {
      const f = b.retailFront!, ground = b.layers.ground;
      const input0: RetailFrontInput = { template: f.template, seed: b.id, ...(f.word ? { word: f.word } : {}), ...(f.chain ? { chain: f.chain } : {}), ...(f.brand ? { brand: f.brand } : {}), ...(f.paint ? { paint: f.paint } : {}), ...(f.board ? { board: f.board } : {}), ...(f.frameHex ? { frameHex: f.frameHex } : {}), ...(nearRoomsOn() ? { roomTier: mode === 'rooms' || mode === 'cellRooms' ? 'rooms' as const : 'walls' as const } : {}) };
      // Lane shop-glass-20261212 (`?cellPaneGoods`): the far pane paints the store's own goods, so the cells carry its goods layers.
      const input: RetailFrontInput = cellPaneGoodsOn() ? { ...input0, ...(f.goods !== undefined ? { goods: f.goods } : {}), ...(f.goods2 !== undefined ? { goods2: f.goods2 } : {}), ...(f.variety !== undefined ? { variety: f.variety } : {}), ...(f.shopRoom !== undefined ? { shopRoom: f.shopRoom } : {}) } : input0;
      // Note e83e959d (Kruidvat + UNLIMITED, pand 12236159): on a multi-unit pand, remaining painted shop cells belong
      // to the block, not the primary tenant's chain colour (Kruidvat red #c8102e ran over UNLIMITED's bay).
      const frameRgb = parseHex((f.units?.length ?? 0) > 1 ? (b.blockAccentHex ?? '#2b2724') : storeCellLook(input).frame);
      // Lane shop-glass-20261212 (shopCellRooms.ts): rooms per cell tile (`?cellRoomCells`), joined across piers
      // (`?roomGlass`), clipped to the footprint with curve facets glazed (`?roomClip`).
      const tiled = cellRoomCellsOn(), joinGap = roomGlassOn() ? ROOM_JOIN_PIER_M : undefined, clip = roomClipOn(), onlyTile = mode === 'cellRooms' && tiled ? options.cellTile : undefined;
      const ringAll = edges.filter(e => !e.hole);
      const depthClip = clip;
      // `?roomClip` (note 969841cf, the Reguliersbreestraat corner): a curve's facets are under the door walls' 2.4 m, so
      // a curved shop corner got no cells at all. A street-facing facet that turns less than CURVE_TURN_MAX_DEG off both
      // ring neighbours (a curve, not a jog) is glazed like a door wall.
      const curveFacet = (e: Edge): boolean => {
        if (!clip || e.len >= CURVE_FACET_MAX_M || e.hole || !streetGrid || streetDistance(e, streetGrid, wallGrid, bi) === Infinity) return false;
        const i = ringAll.indexOf(e), n = ringAll.length, prev = ringAll[(i - 1 + n) % n], next = ringAll[(i + 1) % n];
        const turn = (a: Edge, c: Edge) => Math.acos(Math.max(-1, Math.min(1, ((a.x1 - a.x0) * (c.x1 - c.x0) + (a.y1 - a.y0) * (c.y1 - c.y0)) / (a.len * c.len)))) * 180 / Math.PI;
        return i >= 0 && turn(prev, e) < CURVE_TURN_MAX_DEG && turn(e, next) < CURVE_TURN_MAX_DEG && !hiddenByNeighbour(prev, b) && !hiddenByNeighbour(next, b);
      };
      let cell = 0;
      const unitsOn = cellUnitsOn() && (f.units?.length ?? 0) > 1, kxU = mPerDegLng(origin.lat), toLocal = (lng: number, lat: number): [number, number] => [(lng - origin.lng) * kxU, (lat - origin.lat) * M_PER_DEG_LAT];
      // Pass 1: every glazed ground quad's panes, so one business's rooms along a wall can be joined (businessRooms.ts).
      const plan: Array<{ q: typeof quads[number]; fr: { x0: number; y0: number; ux: number; uy: number; nx: number; ny: number }; spans: Array<[number, number]>; minM: number | undefined }> = [];
      for (const q of quads) {
        if (q.kind !== 'ground' || q.layer !== ground || q.e.hole || !(doorAllowed.has(q.e) || curveFacet(q.e)) || hiddenByNeighbour(q.e, b)) continue;
        // A photo shows no shop past the units (shopPhotoFronts.ts `rest`): plain wall.
        if (f.photo?.rest === 'wall' && b.plainLayer !== undefined) { q.kind = 'ground-wall'; q.layer = b.plainLayer; q.tint = [...parseHex(b.wallHex), q.tint[3]] as [number, number, number, number]; continue; }
        // Past a front that ends on a block's wall (wholeFront.ts): the homes' wall, not more of the shop.
        if (shopWalls?.has(q.e) && b.shopRun && q.along1 !== q.along0) {
          const len = q.e.len, a0 = Math.min(q.along0, q.along1) * len, a1 = Math.max(q.along0, q.along1) * len;
          if (homesPart(q.e, a0, a1)) {
            const ground = b.shopRun.quiet;
            q.layer = ground.ground!; q.tint = [...parseHex(ground.groundHex ?? b.wallHex), q.tint[3]] as [number, number, number, number];
            if (ground.accentHex) q.accent = parseHex(ground.accentHex);
            homeGroundProbe.sink?.(b.id, a1 - a0);
            continue;
          }
        }
        // One sign line per building (signLine.ts): the shop windows beside a front carry its board on, at its height.
        if (mode === 'walls' && !f.groundFloor && !f.redLight && !f.signOnly) {
          const len = q.e.len, a0 = Math.min(q.along0, q.along1) * len, a1 = Math.max(q.along0, q.along1) * len, ground = f.span && f.spanGround ? f.spanGround : groundSeen < Infinity ? groundSeen : 3.2;
          if (a1 - a0 >= SIGN_LINE_MIN_M && b.id && !historicPuiInput(b.id, !!(b.recipe || b.specRecipe)).host) cellTris.push(...signLineTris({ ...input, ...(b.wallHex ? { wallHex: b.wallHex } : {}) }, { x0: q.e.x0, y0: q.e.y0, ux: (q.e.x1 - q.e.x0) / len, uy: (q.e.y1 - q.e.y0) / len, nx: q.e.nx, ny: q.e.ny }, a0, a1, b.minHeightM, ground, q.z0, q.z1, (f.units?.length ?? 0) > 1 ? b.blockAccentHex ?? BLOCK_RUN_ACCENT : undefined, b.id, f.template !== 'redLight' && !!shopWalls?.has(q.e)));
        }
        // The band stays the run's (runAccentHex: the store's board on a shop-sized run, the plain dark pui on a block's).
        q.tint = [frameRgb[0], frameRgb[1], frameRgb[2], q.tint[3]];
        // Note 3d969bc6: no glass or room on a stretch of wall a neighbour's overlapping outline draws (its shop has its own).
        const others = shopRunWallOn() ? (wallCuts.get(q.e) ?? []).filter(c => c.other !== b.id && c.z0 <= q.z0 + 0.3 && c.z1 >= q.z0 + 2.2) : [];
        const cutsOn = [...(retail.cut?.e === q.e ? [retail.cut.cut] : []), ...(retail.cuts?.filter(c => c.e === q.e).map(c => c.cut) ?? []), ...others];
        // homeDoors.ts (Wax Bar, Van Baerlestraat): a homes' door in the wall narrows the shop cell beside it; it does not
        // take the cell's room, which left the neighbour flat dark glass.
        const isHomeDoor = (c: WallCut) => /:home-door\d/.test(c.other ?? '');
        const taken = cutsOn.filter(c => !isHomeDoor(c)), homeDoorsOn = cutsOn.filter(isHomeDoor).map(c => [c.a0 * q.e.len, c.a1 * q.e.len] as [number, number]);
        const minM = clip && q.e.len < CURVE_FACET_MAX_M ? CURVE_GLASS_MIN_M : undefined;
        const fr = { x0: q.e.x0, y0: q.e.y0, ux: (q.e.x1 - q.e.x0) / q.e.len, uy: (q.e.y1 - q.e.y0) / q.e.len, nx: q.e.nx, ny: q.e.ny };
        const spans0 = clearOfDoors(cellGlassSpans(q.u0, q.u1, q.along0, q.along1, q.e.len, PUI.glassShare, undefined, minM), homeDoorsOn, minM).filter(([a0, a1]) => !taken.some(c => c.a1 * q.e.len > a0 - 0.05 && c.a0 * q.e.len < a1 + 0.05) && !specPanes.some(g => g.e === q.e && g.a1 > a0 && g.a0 < a1));
        // `?roomClip`: a cell whose room the footprint leaves under ROOM_MIN_DEPTH_M deep keeps its painted cell.
        // The shared kit's room needs that depth only over part of the glass: a side wall follows a slanted end (roomKit/fit.ts;
        // The Big Apple, Leidseplein, 0363100012168331: half its corner window stayed painted).
        const deep = (a0: number, a1: number): boolean => roomDepthIn(fr, a0, a1, ringAll, ROOM.depthM, q.e) >= ROOM_MIN_DEPTH_M;
        const kitFits = (a0: number, a1: number): boolean => roomKitOn() && !!fitRoom(depthSpans(a0, a1, (r0, r1) => roomDepthIn(fr, r0, r1, ringAll, KIT_DEPTH_M, q.e)), a0, a1, KIT_DEPTH_M);
        const spans = depthClip ? spans0.filter(([a0, a1]) => deep(a0, a1) || kitFits(a0, a1)) : spans0;
        if (frontGroundProbe.cells && mode === 'walls') { const whole = cellGlassSpans(q.u0, q.u1, q.along0, q.along1, q.e.len, PUI.glassShare, false).filter(([a0, a1]) => !taken.some(c => c.a1 * q.e.len > a0 - 0.05 && c.a0 * q.e.len < a1 + 0.05)); frontGroundProbe.cells(b.id, whole.length, spans.length, spans.reduce((m, [a0, a1]) => m + a1 - a0, 0) - whole.reduce((m, [a0, a1]) => m + a1 - a0, 0)); }
        if (!spans.length) continue;
        plan.push({ q, fr, spans, minM });
      }
      const unitKey = (fr: { x0: number; y0: number; ux: number; uy: number }, a: number): string => { const u = unitsOn ? unitOfCell(fr.x0 + fr.ux * a, fr.y0 + fr.uy * a, f.units, toLocal) : null; return u ? `${u.template}|${u.word ?? ''}` : `${f.template}|${f.word ?? ''}`; };
      const wallRooms = new Map<Edge, BusinessRoom[]>();
      if ((businessRoomsOn() || businessRoomProbe.sink) && oneRoomOn()) {
        for (const { q, fr, spans } of plan) { const l = wallRooms.get(q.e) ?? []; for (const [a0, a1] of spans) l.push({ a0, a1, key: unitKey(fr, (a0 + a1) / 2) }); wallRooms.set(q.e, l); }
        for (const c of retail.cuts ?? []) if (/:retail-room\d+$/.test(c.cut.other ?? '') && wallRooms.has(c.e)) { const fr = { x0: c.e.x0, y0: c.e.y0, ux: (c.e.x1 - c.e.x0) / c.e.len, uy: (c.e.y1 - c.e.y0) / c.e.len }, a0 = c.cut.a0 * c.e.len, a1 = c.cut.a1 * c.e.len; wallRooms.get(c.e)!.push({ a0, a1, key: unitKey(fr, (a0 + a1) / 2), fixed: true }); }
      }
      // The business at each end of a wall, from the ring neighbour that meets it there.
      const ringNext = (e: Edge, d: 1 | -1) => { const i = ringAll.indexOf(e), n = ringAll.length; return i < 0 ? undefined : ringAll[(i + d + n) % n]; };
      const cornerOf = (e: Edge, end: 'start' | 'end'): string | undefined => { const o = ringNext(e, end === 'start' ? -1 : 1), rs = o && wallRooms.get(o); return rs ? cornerKey(rs, o!.len, end === 'start' ? 'end' : 'start') : undefined; };
      for (const { q, fr, spans, minM } of plan) {
        const [gz0, gz1] = cellGlassZ(q.z0, q.z1, PUI.riser, PUI.glassTop);
        for (const [k, [a0, a1]] of spans.entries()) {
          cellCuts.push({ e: q.e, cut: { a0: a0 / q.e.len, a1: a1 / q.e.len, z0: gz0, z1: gz1, other: `${b.id}:cell-glass${cell}` } });
          const tile = tiled ? cellRoomTileOfLocal(fr.x0 + fr.ux * (a0 + a1) / 2, fr.y0 + fr.uy * (a0 + a1) / 2, origin) : undefined;
          if (onlyTile !== undefined && tile !== onlyTile) { cell++; continue; }
          const rooms = wallRooms.get(q.e), ri = rooms ? rooms.findIndex(o => !o.fixed && o.a0 === a0 && o.a1 === a1) : -1;
          const shell = oneRoomOn() ? (businessRoomsOn() && rooms && ri >= 0 ? businessShell(rooms, ri, q.e.len, cornerOf(q.e, 'start'), cornerOf(q.e, 'end')) : roomShell(spans, () => true, k, joinGap)) : undefined;
          if (businessRoomProbe.sink && shell && rooms && ri >= 0 && mode === 'walls') businessRoomProbe.sink(b.id, internalWalls(rooms, ri, shell.sides));
          // A curve's facet glass reaching its quad's end joins the next facet's room: no side wall at the joint.
          if (shell && minM !== undefined) { if (a0 < q.along0 * q.e.len + 0.05) shell.sides[0] = false; if (a1 > q.along1 * q.e.len - 0.05) shell.sides[1] = false; }
          const depth = depthClip ? roomDepthIn(fr, shell?.r0 ?? a0, shell?.r1 ?? a1, ringAll, roomKitOn() ? PLOT_DEPTH_M : ROOM.depthM, q.e) : undefined;
          // Note f80c544f (cellUnits.ts, `?cellUnits=0`): on a pand of several businesses the cell's room is its unit's.
          const unit = unitsOn ? unitOfCell(fr.x0 + fr.ux * (a0 + a1) / 2, fr.y0 + fr.uy * (a0 + a1) / 2, f.units, toLocal) : null;
          const cellInput = unit && !(unit.template === f.template && (unit.word ?? '') === (f.word ?? '')) ? { template: unit.template as RetailTemplate, seed: b.id, ...(unit.word ? { word: unit.word } : {}), ...(input.roomTier ? { roomTier: input.roomTier } : {}) } : input;
          const depths = depthClip && roomKitOn() ? { roomDepthM: (r0: number, r1: number) => roomDepthIn(fr, r0, r1, ringAll, PLOT_DEPTH_M, q.e) } : {};
          const tris = shopCellFillTris({ ...cellInput, ...depths }, fr, a0, a1, q.z0, gz0, gz1, cell++, shell, depth);
          if (tile !== undefined) for (const t of tris as SignTri[]) t.paneTile = tile;
          cellTris.push(...tris);
        }
      }
    }
    // Lane 2d-f (specRooms.ts, `?specRooms=0` off): a storefront spec's open shop windows. Each pane's wall is cut out and
    // filled as a store's shop cell is: plain shop glass in the walls chunk ('cellpane'), the 3D room in the cell-room tier.
    const specTris: SignTri[] = [];
    if ((mode === 'walls' || mode === 'cellRooms') && b.specGlass && b.lid && specRoomsOn() && shop3dInteriorsOn() && b.minHeightM < 0.5) {
      const ringAll = edges.filter(e => !e.hole), tiled = cellRoomCellsOn(), onlyTile = mode === 'cellRooms' && tiled ? options.cellTile : undefined;
      const input: RetailFrontInput = { template: b.specGlass.template, seed: b.id, ...(b.specGlass.word ? { word: b.specGlass.word } : {}), ...(b.specGlass.glassHex ? { glassTint: b.specGlass.glassHex } : {}), ...(nearRoomsOn() ? { roomTier: mode === 'cellRooms' ? 'rooms' as const : 'walls' as const } : {}) };
      const panes = specPanes.filter(g => !cellCuts.some(c => c.e === g.e && c.cut.a1 * g.e.len > g.a0 && c.cut.a0 * g.e.len < g.a1));
      for (const g of panes) {
        const fr = { x0: g.e.x0, y0: g.e.y0, ux: (g.e.x1 - g.e.x0) / g.e.len, uy: (g.e.y1 - g.e.y0) / g.e.len, nx: g.e.nx, ny: g.e.ny };
        const z0 = Math.max(base + 0.05, g.z0), z1 = Math.min(groundSeen < Infinity ? base + groundSeen : base + 4.5, g.z1);
        if (!(z1 - z0 > 0.5)) continue;
        cellCuts.push({ e: g.e, cut: { a0: g.a0 / g.e.len, a1: g.a1 / g.e.len, z0, z1, other: `${b.id}:spec-glass${g.k}` } });
        const tile = tiled ? cellRoomTileOfLocal(fr.x0 + fr.ux * (g.a0 + g.a1) / 2, fr.y0 + fr.uy * (g.a0 + g.a1) / 2, origin) : undefined;
        if (onlyTile !== undefined && tile !== onlyTile) continue;
        const own = panes.filter(o => o.e === g.e).map(o => [o.a0, o.a1] as [number, number]).sort((p, q) => p[0] - q[0]);
        const shell = oneRoomOn() ? roomShell(own, () => true, own.findIndex(o => o[0] === g.a0), roomGlassOn() ? ROOM_JOIN_PIER_M : undefined) : undefined;
        const depth = roomClipOn() ? roomDepthIn(fr, shell?.r0 ?? g.a0, shell?.r1 ?? g.a1, ringAll, roomKitOn() ? PLOT_DEPTH_M : ROOM.depthM, g.e) : undefined;
        const depths = roomClipOn() && roomKitOn() ? { roomDepthM: (r0: number, r1: number) => roomDepthIn(fr, r0, r1, ringAll, PLOT_DEPTH_M, g.e) } : {};
        const tris = shopCellFillTris({ ...input, ...depths }, fr, g.a0, g.a1, base, z0, z1, 200 + g.k, shell, depth) as SignTri[];
        if (tile !== undefined) for (const t of tris) t.paneTile = tile;
        specTris.push(...tris);
      }
    }
    // The front's cuts on this edge: the door's recess (`cut`) and the ground floor's or the shop rooms' (`cuts`), together.
    const cutsFor = (e: Edge): readonly WallCut[] => {
      const own = [...(retail?.cut?.e === e ? [retail.cut.cut] : []), ...(retail?.cuts?.filter(c => c.e === e).map(c => c.cut) ?? []), ...cellCuts.filter(c => c.e === e).map(c => c.cut)];
      return own.length ? [...(wallCuts.get(e) ?? []), ...own] : wallCuts.get(e) ?? [];
    };
    // Sliver seams: plain wall across each mouth of a slit to a neighbour (none: nothing pushed, the buffers as before).
    if (seamIndex && b.plainLayer !== undefined && !b.surveyedEnvelope) for (const strip of sliverSeams({ id: b.id, edges, base, top: buildingTop }, seamIndex)) {
      const tint: [number, number, number, number] = [Math.min(255, wallRGB[0] * jitter), Math.min(255, wallRGB[1] * jitter), Math.min(255, wallRGB[2] * jitter), wallShade(strip.e.nx, strip.e.ny) * 255];
      quads.push({ kind: 'wall-plain', e: strip.e, u0: 0, u1: Math.max(0.01, strip.e.len / 5), v0: strip.z0 / 3, v1: strip.z1 / 3, layer: b.plainLayer, accent: wallAccent, z0: strip.z0, z1: strip.z1, tint, along0: 0, along1: 1 });
      sliverSeamQuads++;
    }
    // Clip conflicting wall rectangles while retaining their original UV grid.
    // A window row cut part-way by a lower neighbour's box keeps only whole rows (partyWallStoreys.ts, feedback 18a9d3).
    const visibleQuads = quads.flatMap(q => (q.placed && wholeWindowsOn() ? wholePlaced : wholeCellPieces)(q, subtractWallCuts(q, cutsFor(q.e), (p, r) => {
      const u = (a: number) => p.u0 + (p.u1 - p.u0) * (a - p.along0) / (p.along1 - p.along0);
      const v = (z: number) => (p.v0 ?? 0) + (p.v1 - (p.v0 ?? 0)) * (z - p.z0) / (p.z1 - p.z0);
      return { ...p, ...r, u0: u(r.along0), u1: u(r.along1), v0: v(r.z0), v1: v(r.z1) };
    }), b.plainLayer, q.e.len, (wallCuts.get(q.e) ?? []).map(c => c.z1), wholeWindowsOn() ? (wallCuts.get(q.e) ?? []).map(c => c.z0) : undefined)).flatMap(clampToSource);
    // Likewise a window a neighbour's box cuts upright, where it starts or stops part-way along the wall.
    const perCell = (b.openings ?? presetOpenings(b.id, b.style))?.upper?.axes.length || 1;
    const boxEnds = (e: Edge) => (wallCuts.get(e) ?? []).flatMap(c => [c.a0 * e.len, c.a1 * e.len]);
    if (wholeWindowsOn() && !b.surveyedEnvelope) for (let i = visibleQuads.length - 1; i >= 0; i--) {
      const q = visibleQuads[i], ends = boxEnds(q.e);
      if (!ends.length || q.placed) continue;
      const pieces = wholeColumnPieces([q], b.plainLayer, q.e.len, ends, perCell);
      if (pieces.length !== 1 || pieces[0] !== q) visibleQuads.splice(i, 1, ...pieces);
    }
    if (cutWindowProbe.sink && !b.plainWalls && !b.recipe) for (const q of visibleQuads) if (q.layer !== b.plainLayer) for (const side of !wallCuts.get(q.e)?.length ? [] : q.placed ? placedCutSides(q, q.placed) : cutSides(q, q.e.len, boxEnds(q.e), perCell)) cutWindowProbe.sink(b.id, side);
    // A house window the shopfront's end lands in is drawn as plain wall, not half a window (partyWallStoreys.ts cutColumns).
    if (cutColumnsOn() && retail && (retail.cut || retail.cuts?.length || retail.spans?.length)) {
      // The front's ends on each edge: its cuts' ends and the ends of the wall pieces drawn behind it (ground-under/-wall).
      const ends = new Map<Edge, number[]>();
      const add = (e: Edge, a: number) => { const l = ends.get(e) ?? []; l.push(a); ends.set(e, l); };
      for (const c of [...(retail.cut ? [retail.cut] : []), ...(retail.cuts ?? [])]) { add(c.e, c.cut.a0 * c.e.len); add(c.e, c.cut.a1 * c.e.len); }
      for (const q of visibleQuads) if (q.kind === 'ground-under' || q.kind === 'ground-wall') { add(q.e, q.along0 * q.e.len); add(q.e, q.along1 * q.e.len); }
      for (let i = visibleQuads.length - 1; i >= 0; i--) {
        const q = visibleQuads[i], at = ends.get(q.e);
        if (!at) continue;
        // The rest of a ground cell its cut left plain is such a pier too (pand 12175341, blue pui paint on 0.6 m).
        const pieces = wholeColumnPieces([q], b.plainLayer, q.e.len, at)
          .map(p => p !== q && p.layer === b.plainLayer && (q.kind === 'ground' || q.kind === 'door') ? { ...p, tint: pierTint(q) } : p);
        if (pieces.length !== 1 || pieces[0] !== q) visibleQuads.splice(i, 1, ...pieces);
      }
    }
    // The window trim follows the windows the wall really draws (facadeExtraCore.ts glassCells): sills hung on plain brick
    // where a facet, a neighbour or a shopfront's end had taken the window (David 2026-12-22, Kalverstraat 219).
    if (b.plainLayer !== undefined && !b.recipe?.openingGroup && !b.rowDress?.warehouseBays?.length) for (const c of wallExtraContexts) {
      if (c.groundFrontageActive) continue;
      const { x0, y0, ux, uy, nx, ny, len } = c.f;
      let foot = Infinity;
      c.glassCells = visibleQuads.flatMap(({ kind, layer, e, along0, along1, z0, z1 }) => {
        if (e.nx * nx + e.ny * ny < 0.999 || Math.abs((e.x0 - x0) * nx + (e.y0 - y0) * ny) > 0.02) return [];
        const mid = (e.x0 + (e.x1 - e.x0) * (along0 + along1) / 2 - x0) * ux + (e.y0 + (e.y1 - e.y0) * (along0 + along1) / 2 - y0) * uy;
        if (mid > 0 && mid < len) foot = Math.min(foot, z0);
        if (layer === b.plainLayer || kind !== 'upper' && kind !== 'ground' && kind !== 'door') return [];
        const at = (t: number) => (e.x0 + (e.x1 - e.x0) * t - x0) * ux + (e.y0 + (e.y1 - e.y0) * t - y0) * uy, a = at(along0), z = at(along1);
        const lo = Math.max(0, Math.min(a, z)), hi = Math.min(len, Math.max(a, z));
        return hi > lo ? [[lo, hi, z0, z1] as const] : [];
      });
      if (foot < Infinity) c.wallFootZ = foot;
    }
    let roof: StreetCrownTri[] = cornice;
    if(b.surveyedEnvelope){
      roof.push(...b.surveyedEnvelope.roofTriangles.map(t=>{const r={...t,uv:t.p.map(p=>[p[0]/5,p[1]/5])as RoofTri['uv'],part:'trim' as const,hex:'#4a525d'};surveyedRoofTris.add(r);return r;}),...b.surveyedEnvelope.closureTriangles.map(t=>({...t,uv:t.p.map(p=>[p[0]/5,p[2]/3])as RoofTri['uv'],part:'plate' as const,facadeLayer:b.plainLayer})));
    }else if (b.roof) {
      roof = plannedRoof!;
      if (crownFronts.length&&!b.roof.plan.repeatedTerrace&&!b.roof.lowPoly) roof = streetCrown(roof,crownFronts,b.heightM,['gable','pitched','halfHipped'].includes(b.roof.plan.kind)&&!b.roof.plan.shutters);
      if (stepCrownTris.length) roof = [...roof, ...stepCrownTris];
    }
    const walled = mode === 'walls', shellMode = mode === 'shell';
    const lid = (walled || shellMode) && !b.surveyedEnvelope && b.lid && (!b.roof || !roof.length || b.roof.plan.keepLid) ? lidMesh(b, origin) : null;
    // Feedback b38d7589 (Europaboulevard, the stacked nhow RAI blocks: "I can see the sky through it"): a building part
    // that starts in the air (OSM min_height, a cantilevered block) had no floor, so from below it showed the sky through
    // its open bottom. It now gets an underside, facing down, in its wall colour (`?partUndersides=0` off).
    const under = (walled || shellMode) && !b.surveyedEnvelope && b.minHeightM > PART_UNDERSIDE_MIN_M && b.plainLayer !== undefined && partUndersidesOn() ? lidMesh(b, origin) ?? undefined : undefined;
    // Walls mode carries the signature storefront; extras mode only the extras.
    const signExposed = walled && b.signature && b.lid ? edges.filter(e => !e.hole && !hiddenByNeighbour(e, b)) : [];
    const sign: SignTri[] = [...frontageTriangles,...(walled && b.signature && b.lid ? signatureTris(b.signature, signExposed.filter(e => doorAllowed.has(e)), signExposed, edges, b.minHeightM, groundSeen < Infinity ? groundSeen : 3.2, origin) : [])];
    // A chain supermarket's fascia goes on a street wall (else any exposed wall) nearest its point.
    if (walled && b.annexDoor && b.lid) {
      const e = [...doorAllowed].find(w => !w.hole);
      if (e) sign.push(...annexDoorTris(b.id, annexDoorKind(e.len, depthBehind(e, edges.filter(w => !w.hole).map(w => [w.x0, w.y0] as [number, number])), b.heightM - b.minHeightM), e, b.minHeightM, b.heightM));
    }
    if (retail && mode !== 'extras') { appendTo(sign, retail.tris); appendTo(sign, cellTris); }
    appendTo(sign, specTris);
    // Live retail in custom buildings (`?retailBays=1`, retailBays/mesh.ts): the covering model leaves open bays; the live
    // front (or the neutral vacant front) draws into each, into `<id>:bay` (shown only while the model hides the pand).
    if (mode === 'walls' && b.retailBays?.length && b.lid) {
      for (const bf of bayFronts(b.retailBays, b.retailFront, origin)) {
        const e = bf.edge as Edge;
        // The model's lined void bounds the room, and so do the pand's walls behind it; the front wall itself, near the bay's own line, does not.
        const own = b.retailBays[bf.pandBay], voidM = Math.min(own.depthM, own.clearM ?? Infinity) - BAY_INSET_M - BAY_ROOM_CLEAR_M;
        const off = (x: number, y: number): number => Math.abs((x - e.x0) * e.nx + (y - e.y0) * e.ny), behind = edges.filter(w => !w.hole && !(off(w.x0, w.y0) < 1 && off(w.x1, w.y1) < 1));
        // The front's own frame may stand behind the bay's line (a recessed pui): the void is measured from the line.
        const drawn = inBay({ id: `${b.id}${RETAIL_BAY_SUFFIX}`, limits: (fr, r0, r1) => {
          const dx = e.x0 - fr.x0, dy = e.y0 - fr.y0, at = dx * fr.ux + dy * fr.uy, back = Math.max(0, dx * fr.nx + dy * fr.ny);
          return { a0: at + BAY_ROOM_CLEAR_M, a1: at + e.len - BAY_ROOM_CLEAR_M, depthM: Math.min(voidM - back, roomDepthIn(fr, r0, r1, behind, KIT_DEPTH_M)) };
        } },
          () => retailFrontOn({ ...bf.front, ...(bf.front.sillM === undefined && !own.side ? { bayHead: true } : {}), ...(bf.groundM > FRONT_MAX_M ? { tall: true } : {}) } as NonNullable<MeshBuilding['retailFront']>, b, [e], [e], b.minHeightM + bf.y0, bf.groundM, origin, undefined, undefined, false));
        for (const t of drawn.tris) sign.push({ ...t, tag: 'bay' });
      }
    }
    // Lane shop-interiors (`?modelFronts=1`, modelFronts.ts): a bespoke model covers the pand, so its board alone (fascia,
    // cap and name) at the model's ground-storey top, out in front of its face, into `<id>:front` (shown only while the
    // model hides the pand).
    if (mode === 'walls' && b.retailFront?.modelFront !== undefined && b.lid && modelFrontsOn()) {
      const f = b.retailFront, exposed = edges.filter(e => !e.hole && !hiddenByNeighbour(e, b)), street = exposed.filter(e => doorAllowed.has(e));
      const gM = f.modelFront! + RETAIL_FRONT.fasciaM + RETAIL_FRONT.fasciaGapM;
      const board = retailFrontOn({ ...f, signOnly: true, groundFloor: undefined, units: undefined, span: undefined, redLight: undefined }, b, retailFrontCandidates({ street, exposed, edges }, !!f.nearest, () => false, e => retailPointDistM(f.at, e, origin)), edges.filter(e => !e.hole), b.minHeightM, gM, origin);
      for (const t of board.tris) sign.push({ ...t, tag: 'front' });
    }
    else if (mode === 'walls' && b.hotelName && b.lid && !b.retailFront) {
      const exposed = edges.filter(e => !e.hole && !hiddenByNeighbour(e, b)), street = exposed.filter(e => doorAllowed.has(e));
      const plate = retailFrontOn({ template: 'hotel', ...b.hotelName, signOnly: true, plate: true }, b, retailFrontCandidates({ street, exposed, edges }, false, () => false, e => retailPointDistM(b.hotelName!.at, e, origin)), edges.filter(e => !e.hole), b.minHeightM, groundSeen < Infinity ? groundSeen : 3.2, origin);
      sign.push(...plate.tris);
    }
    // Lane chain-fronts-specs-20261212 (chainFrontOnce.ts, `?chainFrontOnce=0` off): the old chain fascia only where no
    // retail front draws the store (221 pands drew both: blocky "AH" letters and a white logo panel over the real logo).
    else if (walled && b.chain && b.lid && !(b.retailFront && chainFrontOnceOn())) {
      const exposed = edges.filter(e => !e.hole && !hiddenByNeighbour(e, b));
      const street = exposed.filter(e => doorAllowed.has(e));
      sign.push(...chainFrontTris(b.chain, street.length ? street : exposed.length ? exposed : edges, b.minHeightM, groundSeen < Infinity ? groundSeen : 3.2, origin));
    }
    if (walled && b.archUnit) {
      const at = ([lng, lat]: readonly [number, number]): [number, number] => [(lng - origin.lng) * mPerDegLng(origin.lat), (lat - origin.lat) * M_PER_DEG_LAT];
      for (const t of archUnitTris({ ...b.archUnit, a: at(b.archUnit.a), b: at(b.archUnit.b) })) sign.push({ ...t, p: t.p.map(([x, y, z]) => [x, y, z + b.minHeightM] as [number, number, number]) });
      if (archRoom && b.archUnit.room) {
        const { u, n, half, head, mid } = archRoom, fr = { x0: mid[0], y0: mid[1], ux: u[0], uy: u[1], nx: n[0], ny: n[1] };
        for (const t of archRoomTris(b.archUnit.room, b.id, fr, -half, half, head)) sign.push({ ...t, p: t.p.map(([x, y, z]) => [x, y, z + b.minHeightM] as [number, number, number]) });
      }
    }
    for (const { front, opening } of walled ? viaductFronts : []) {
      const v = b.viaductFronts!, room = opening ? v.tenant : undefined, lift = <T extends { p: [number, number, number][] }>(t: T): T => ({ ...t, p: t.p.map(([x, y, z]) => [x, y, z + b.minHeightM] as [number, number, number]) });
      for (const t of viaductFrontTris(front, room ? { ...room, word: v.name, letters: v.letters } : undefined)) sign.push(lift(t));
      if (room && opening) {
        const { u, n, mid } = viaductFrame(front);
        for (const t of archRoomTris(room, b.id, { x0: mid[0], y0: mid[1], ux: u[0], uy: u[1], nx: n[0], ny: n[1] }, -opening.half, opening.half, opening.head)) sign.push(lift(t));
      }
    }
    if (walled && b.gardenRoom) { sign.push(...b.gardenRoom.tris); gardenTotal += b.gardenRoom.tris.length; }
    if (walled && b.industrial && b.lid) sign.push(...industrialTris({ id: b.id, spec: b.industrial, wallHex: b.wallHex, edges, street: doorAllowed, hidden: e => hiddenByNeighbour(e as Edge, b), base: b.minHeightM, top: buildingTop }));
    if (shadePlan) {
      // The plan draws into a sink nobody keeps; the tuning hook sees only the extras chunk's own pass.
      const record = extraUsage.record; extraUsage.record = null;
      try { buildingWallExtras(wallExtraContexts, shadePlan); } finally { extraUsage.record = record; }
      shadeRects.push(...shadePlan.contact!.rects);
    }
    if (extraSink) {
      const t0 = extraSink.tris.length;
      const used = buildingWallExtras(wallExtraContexts, extraSink);
      // Contact shade: the added undersides join the extras (outside the budget the components were dressed in); the
      // roof extras that follow register nothing.
      if (extraSink.contact) { extraSink.tris.push(...extraSink.contact.faces); extraSink.contact = null; }
      buildingDoorFeet(wallExtraContexts, used, extraSink);
      // Lane shop-interiors-20261211 (frontGround.ts): no ground-level extra stands before a template front.
      if (retail?.spans?.length) {
        const fr = retail.spans.map(sp => ({ ...sp, f: { x0: sp.e.x0, y0: sp.e.y0, ux: (sp.e.x1 - sp.e.x0) / sp.e.len, uy: (sp.e.y1 - sp.e.y0) / sp.e.len, nx: sp.e.nx, ny: sp.e.ny } }));
        const kept = extraSink.tris.slice(t0).filter(t => !fr.some(sp => beforeFront(t.p, sp.f, sp.a0, sp.a1, sp.top)));
        extraSink.tris.length = t0; extraSink.tris.push(...kept);
      }
      if (frontGroundProbe.sink && retail?.storeSpans?.length) {
        const fr = retail.storeSpans.map(sp => ({ ...sp, f: { x0: sp.e.x0, y0: sp.e.y0, ux: (sp.e.x1 - sp.e.x0) / sp.e.len, uy: (sp.e.y1 - sp.e.y0) / sp.e.len, nx: sp.e.nx, ny: sp.e.ny } }));
        frontGroundProbe.sink(b.id, mode, { storeM: retail.storeSpans.reduce((a, sp) => a + sp.a1 - sp.a0, 0), cellsM: 0, decals: 0, extras: extraSink.tris.slice(t0).filter(t => fr.some(sp => beforeFront(t.p, sp.f, sp.a0, sp.a1, sp.top))).length });
      }
      if (lowSteps.length) rowStepLow(extraSink.tris, t0, lowSteps);
      // Roof extras on a flat roof only (a pitched roof has its own chimneys and dormers).
      if (!b.surveyedEnvelope && (!b.roof || b.roof.plan.kind === 'parapet')) {
        const outer = b.polygons[0]?.[0] ?? [];
        const rect = fitRect(outer.map(([lng, lat]) => [(lng - origin.lng) * kxLocal, (lat - origin.lat) * M_PER_DEG_LAT] as [number, number]), 40);
        // A roof read from the orthophoto gets what is on it; the guessed set only where nothing was measured.
        // `flatRoof` (lane R5-E, `?flatRoofSurface`): the measured set and the roof box are in the walls chunk, seen from the air.
        if (b.measuredRoof && outer.length) { if (!b.flatRoof) measuredRoofFurniture(b.measuredRoof, [(outer[0][0] - origin.lng) * kxLocal, (outer[0][1] - origin.lat) * M_PER_DEG_LAT], b.heightM, rect, extraSink); }
        else if (b.flatRoof?.box) { /* the generic box is drawn with the walls */ }
        // Lane 1 step e: a front record's house (onlyExtras) draws no guessed roof furniture over its measured top line.
        // A design-unit member (`?designUnits=1`) draws no guessed roof furniture either: masts and boxes on a 1900 front
        // read as invention (coordinator, 2026-11-19); a measured set still draws above.
        else if (!b.onlyExtras && !b.designSlice && rect && rect.coverage > 0.75 && rect.len > 4 && rect.wid > 4) roofExtras({ id: sid, style: b.style, rect, z: b.heightM, wallHex: b.wallHex, ...(b.notHome ? { notHome: true } : {}) }, extraSink);
      }
      extraSink.drawSides();
      // Stone accents (`?stoneAccents=1`, look/stoneAccents.ts): the unstated cream and sandstone dressings draw in stone
      // white and light grey; a stated stone front keeps sandstone, a stated recipe colour is never touched. Off: not visited.
      if (stoneAccentsOn() || stoneAccentProbe.sink) {
        const ev = { stoneFront: b.specRecipe?.finish === 'stone', stated: [b.recipe?.frameHex, b.recipe?.courseHex] };
        const warm = stoneAccentProbe.sink ? extraSink.tris.filter(t => /^#(e4d9bf|cdbb98)$/i.test(t.hex)).length : 0;
        const changed = stoneAccentsOn() ? remapStoneAccents(extraSink.tris, 0, ev) : 0;
        stoneAccentProbe.sink?.(b.id, extraSink.tris.length, changed, warm);
      }
      extraTris = extraSink.tris.length;
      appendTo(sign, extraSink.tris);
    }
    if (walled && lid && b.flatRoof) {
      // A real flat roof's surface (lane R5-E, roofs/flatRoofSurface.ts): the measured furniture (from the air too, so in
      // this chunk rather than the near-only extras), the parapet lip and the generic lift-house box, as candidates the
      // chunk's surface budget (FLAT_SURFACE_BUDGET, after this loop) admits largest roof first.
      const local = b.polygons.map(poly => poly.map(ring => ring.map(([lng, lat]) => [(lng - origin.lng) * kxLocal, (lat - origin.lat) * M_PER_DEG_LAT] as [number, number])));
      // A party wall against a roof as high (or higher) carries no lip: both buildings' edges are in `shared`, one each way.
      // Geometric neighbour test as well (integrator 2026-11-08, near-coplanar wall audit 8415/5383): a taller part's
      // wall that runs along this edge without sharing its exact vertices (a podium edge split by the tower's corners)
      // misses the key map above, and the lip's inner face 0.25 m in then stripes against that wall (same facing,
      // within NEAR_COPLANAR_M). Any wall of another building parallel to the edge within 0.5 m, overlapping it by
      // 0.5 m or more, and topping out above the lid less LIP_H_M, drops the lip on that edge.
      if (!lipWalls) {
        const segs: number[] = [], owners: number[] = [];
        const all = [...prepared.map(p => ({ b: p.b, edges: p.edges })), ...contextPrepared];
        all.forEach(({ edges: es }, i) => { for (const e of es) { segs.push(e.x0, e.y0, e.x1, e.y1); owners.push(i); } });
        lipWalls = { grid: new SegmentGrid(segs, 25, owners), segs, owners, bs: all.map(x => x.b) };
      }
      const wallBeside = (a: [number, number], c: [number, number]): boolean => {
        const { grid, segs, owners, bs } = lipWalls!;
        const dx = c[0] - a[0], dy = c[1] - a[1], len = Math.hypot(dx, dy); if (len < 1e-6) return false;
        const ux = dx / len, uy = dy / len, nx = -uy, ny = ux;
        for (const si of grid.near(Math.min(a[0], c[0]) - 0.6, Math.min(a[1], c[1]) - 0.6, Math.max(a[0], c[0]) + 0.6, Math.max(a[1], c[1]) + 0.6)) {
          const ob = bs[owners[si]]; if (ob === b || ob.id === b.id) continue;
          if (ob.heightM < b.heightM - LIP_H_M || ob.minHeightM > b.heightM) continue;
          const x0 = segs[si * 4], y0 = segs[si * 4 + 1], x1 = segs[si * 4 + 2], y1 = segs[si * 4 + 3];
          const sx = x1 - x0, sy = y1 - y0, sl = Math.hypot(sx, sy); if (sl < 1e-6) continue;
          if (Math.abs((sx * ux + sy * uy) / sl) < Math.cos(5 * Math.PI / 180)) continue;
          const d0 = (x0 - a[0]) * nx + (y0 - a[1]) * ny, d1 = (x1 - a[0]) * nx + (y1 - a[1]) * ny;
          if (Math.max(Math.abs(d0), Math.abs(d1)) > NEAR_COPLANAR_M) continue;
          const t0 = (x0 - a[0]) * ux + (y0 - a[1]) * uy, t1 = (x1 - a[0]) * ux + (y1 - a[1]) * uy;
          if (Math.min(len, Math.max(t0, t1)) - Math.max(0, Math.min(t0, t1)) >= 0.5) return true;
        }
        return false;
      };
      const exposed = (a: [number, number], c: [number, number]) => {
        if (wallBeside(a, c)) return false;
        const there = shared.get(`${edgeKey(a[0], a[1])}>${edgeKey(c[0], c[1])}`), back = shared.get(`${edgeKey(c[0], c[1])}>${edgeKey(a[0], a[1])}`);
        // Another ring running this same edge the same way (a flush nested part, a duplicate outline): one lip, not two
        // coplanar copings (integrator 2026-11-08, coplanar-surfaces audit w1193944788/w896771286). The higher roof
        // keeps it; within LIP_H_M of each other neither draws it.
        if (there && there.length > 1) {
          const tops = there.map(o => o.top).sort((x, y) => y - x);
          if (tops[0] > b.heightM + 1e-6 || tops[1] >= b.heightM - LIP_H_M) return false;
        }
        if (!there?.length || !back?.length) return true;
        return Math.min(Math.max(...there.map(o => o.top)), Math.max(...back.map(o => o.top))) < b.heightM - LIP_H_M;
      };
      const coarseTier = b.flatRoof.coarse === true, outer = local[0]?.[0] ?? [], rect = fitRect(outer, 40);
      const candidate: SurfaceCandidate = { entry: quadsByBuilding.length, areaM2: b.flatRoof.areaM2 ?? 0, coarse: coarseTier, furniture: [], lip: [], box: [], boxAt: null };
      if (b.measuredRoof && outer.length && !coarseTier) {
        const sink = new ExtraSink(400); // the detector stores at most 16 items a roof (12 triangles each with the fit margin), plus a terrace
        measuredRoofFurniture(b.measuredRoof, outer[0], b.heightM, rect, sink);
        candidate.furniture = sink.tris;
      }
      // `?roofEdge=1` (roofs/roofEdge.ts, feedback 8022e3): a dark coping, a little taller and wider; off, the wall-coloured lip.
      const lip = lipStyle(b.wallHex);
      if (b.flatRoof.lip && !b.roof) {
        const zLip = b.heightM + (lip.opts.h ?? LIP_H_M);
        let copings = copingsByZ.get(Math.round(zLip / 0.002));
        if (!copings) { copings = []; copingsByZ.set(Math.round(zLip / 0.002), copings); }
        for (const poly of local) candidate.lip.push(...parapetLipTris(poly, b.heightM, lip.hex, { exposed, copings, ...lip.opts }));
      }
      // The box's rect has no vertex cap (fitRect's 40 left most large BAG footprints without one).
      const boxRect = b.flatRoof.box && !b.measuredRoof?.furniture.length ? rect ?? fitRect(outer, Infinity) : null;
      if (boxRect) {
        const at = stairCorePoint(local[0], 1, boxRect);
        if (at) { candidate.box = roofBoxTris(at[0], at[1], boxRect.ux, boxRect.uy, BOX_L_M, BOX_W_M, b.heightM, b.heightM + BOX_H_M, BOX_HEX); candidate.boxAt = [at[0], at[1], b.heightM]; }
      }
      surfaceCandidates.push(candidate);
    }
    // Lane shop-interiors-20261211 (frontGround.ts): the house's own ground-storey trim and decals (door surround, window
    // frames and heads) do not stand before or behind the template front either.
    if (retail?.spans?.length && roof.length) {
      const fr = retail.spans.map(sp => ({ ...sp, f: { x0: sp.e.x0, y0: sp.e.y0, ux: (sp.e.x1 - sp.e.x0) / sp.e.len, uy: (sp.e.y1 - sp.e.y0) / sp.e.len, nx: sp.e.nx, ny: sp.e.ny } }));
      roof = roof.filter(t => !fr.some(sp => beforeFront(t.p, sp.f, sp.a0, sp.a1, sp.top, 1.2)));
    }
    if (frontGroundProbe.sink && retail?.storeSpans?.length && mode === 'walls') {
      const ss = retail.storeSpans, fr = ss.map(sp => ({ ...sp, f: { x0: sp.e.x0, y0: sp.e.y0, ux: (sp.e.x1 - sp.e.x0) / sp.e.len, uy: (sp.e.y1 - sp.e.y0) / sp.e.len, nx: sp.e.nx, ny: sp.e.ny } }));
      let cellsM = 0;
      for (const q of quads) if (q.kind === 'ground' || q.kind === 'door') for (const sp of ss) if (sp.e === q.e) { const lo = Math.min(q.along0, q.along1) * q.e.len, hi = Math.max(q.along0, q.along1) * q.e.len; cellsM += Math.max(0, Math.min(hi, sp.a1) - Math.max(lo, sp.a0)); }
      frontGroundProbe.sink(b.id, mode, { storeM: ss.reduce((a, sp) => a + sp.a1 - sp.a0, 0), cellsM, decals: roof.filter(t => fr.some(sp => beforeFront(t.p, sp.f, sp.a0, sp.a1, sp.top, 1.2))).length, extras: 0 });
    }
    if (mode === 'extras') { quads.length = 0; visibleQuads.length = 0; roof = []; }
    if (mode === 'rooms' || mode === 'cellRooms') { quads.length = 0; visibleQuads.length = 0; roof = []; }
    let recInput: FacadeRecordInput | undefined;
    if (recordMode) {
      // A piece a lower neighbour cut from below is the exposed strip above it (kind 4, blank brick); trim, decals and the
      // projecting cornice leave the mesh (the record draws bands and cornices); frontage, signs and the industrial kit's
      // boxes have no colour without the legacy tint, so they leave too (the design doc's §2.1 count).
      for (const q of visibleQuads) if (q.z0 > base + 0.05 && q.wk !== REC_KIND.front) q.wk = REC_KIND.strip;
      // A decal on a gable plate (its attic window's glass and frame) stays as the crown field: the plate is cut round it, so
      // without it the gable shows the sky (Marnixstraat 124-138, S6c). S7's crown instances draw the attic lights.
      roof = roof.filter(t => !corniceTris.has(t) && (t.part !== 'trim' && t.part !== 'decal' || (t.part === 'decal' && Math.hypot(t.n[0], t.n[1]) > 0.5) || surveyedRoofTris.has(t) || flatSurfaceTris.has(t)));
      sign.length = 0; extraTris = 0;
      recInput = { id: b.id, style: b.style, wallHex: b.wallHex, ...(b.wallRun ? { wallRun: b.wallRun } : {}), ...(b.specRecipe?.wallHex ? { wallLifted: true } : {}), ...(b.accentHex ? { accentHex: b.accentHex } : {}),
        ...(b.groundHex ? { groundHex: b.groundHex } : {}), ...(b.shop || b.shopfront ? { shop: true } : {}), ...(b.roof?.roofHex ?? b.lid?.hex ? { roofHex: b.roof?.roofHex ?? b.lid?.hex } : {}),
        ...(b.lid ? { lid: true } : {}), heightM: buildingTop, minHeightM: base, ...(b.specRecipe?.look ? { look: b.specRecipe.look } : {}),
        ...(recFrontM > 0 ? { frontLengthM: recFrontM } : {}), ...(recGeneric ? { generic: recGeneric } : {}), ...recordWallMaterial(b), ...(options.specFor?.(b.id) ? { spec: options.specFor(b.id) } : {}) };
    }
    // The rooms mode keeps only the rooms (no walls, roof, lid, frontage or extras).
    // The cellRooms mode keeps only a store's cell rooms (shopCellRooms.ts, the nearer cell-room tier).
    if (mode === 'rooms' || mode === 'cellRooms') { const keep = mode === 'rooms' ? 'room' : 'cellroom', kept = sign.filter(t => t.tag === keep); sign.length = 0; sign.push(...kept); extraTris = 0; }
    if ((mode === 'rooms' || mode === 'cellRooms') && options.layoutOnly?.has(b.id)) { sign.length = 0; extraTris = 0; }
    signTotal += sign.length;
    extrasTotal += extraTris;
    // The own ground drapes the wall feet after the build and their v follows (placement.ts drapeRange); a painted cell
    // holds its bottom row below its foot (look/cityLook.ts CITY_CELL_FLOOR), but plain brick carries on down. Its v is
    // raised by whole repeats so the drape never takes it under 0 (no visible change: the layer repeats every 1 in v).
    if (mode === 'walls' && !recordMode && b.plainLayer !== undefined) for (const q of visibleQuads) if (q.layer === b.plainLayer && q.z0 <= PLAIN_FOOT_Z_M) liftPlainV(q);
    // A house on a dike has a lower floor on the side where the ground is a storey down (look/lowFloor.ts).
    if (mode === 'walls' && !recordMode && base < 0.05 && !b.bare && !b.industrial && lowFloorsOn()) visibleQuads.push(...lowFloorQuads(b, visibleQuads, cellLayer(b.style, 'upper', variant), cellLayer(b.style, 'door', variant)));
    if (b.noRooms) for (const q of visibleQuads) q.accent = markNoHome(q.accent);
    else if (b.grandRooms) for (const q of visibleQuads) q.accent = markGrand(q.accent);
    quadsByBuilding.push({ b, quads: visibleQuads, walls, roof, lid, ...(under ? { under } : {}), sign, extraTris, ...(recInput ? { recInput } : {}), ...(shadeOn && mode === 'walls' ? { shade: { rects: shadeRects, foot: base < 0.5 ? base : null } } : {}) });
    quadTotal += visibleQuads.length; wallTotal += walls; roofTotal += roof.length;
    if (lid) { lidVerts += lid.xy.length / 2; lidIndices += lid.index.length; }
    if (under) { underVerts += under.xy.length / 2; underIndices += under.index.length; }
  }

  if (surfaceCandidates.length) {
    // The flat-roof surface's triangle budget (lane R5-E): a share of what the chunk already draws, spent on measured
    // furniture, then generic boxes (10 triangles, the piece that reads from the air: at U1 lips first left every box
    // out), then lips, each pass largest roof first, all-or-nothing a building.
    const base = quadTotal * 2 + roofTotal + lidIndices / 3 + signTotal;
    let room = Math.floor(base * (surfaceCandidates[0].coarse ? FLAT_SURFACE_BUDGET.coarse : FLAT_SURFACE_BUDGET.detail));
    // `?roofEdge=1` (roofs/roofEdge.ts): extra room for the lip pass only, so the copings reach most flat roofs; off, 0.
    let lipBonus = lipRoomBonus(base, surfaceCandidates[0].coarse);
    const byArea = [...surfaceCandidates].sort((a, c) => c.areaM2 - a.areaM2);
    // One box where outlines overlap: a nested or duplicate outline at the same height puts its box on the same spot
    // (coplanar box tops, coplanar-surfaces audit w1193944788/w896771286, integrator 2026-11-08). The larger roof keeps it.
    const boxesPlaced: [number, number, number][] = [];
    for (const kind of ['furniture', 'box', 'lip'] as const) for (const c of byArea) {
      // F1 record mode: furniture (flat colour) and the 0.25 m lip (trim) have no record look; the box is a roof piece.
      if (recordMode && kind !== 'box') continue;
      if (kind === 'lip' && lipBonus) { room += lipBonus; lipBonus = 0; }
      const tris = c[kind];
      if (!tris.length) continue;
      if (kind === 'box' && c.boxAt) {
        const at = c.boxAt;
        if (boxesPlaced.some(o => Math.abs(o[2] - at[2]) < BOX_H_M && Math.hypot(o[0] - at[0], o[1] - at[1]) < BOX_L_M)) { surfaceStats.boxDropped++; continue; }
        boxesPlaced.push(at);
      }
      if (tris.length > room) { surfaceStats[`${kind}Dropped`]++; continue; }
      room -= tris.length; surfaceStats[kind]++;
      const e = quadsByBuilding[c.entry];
      if (kind === 'furniture') { e.sign.push(...(tris as SignTri[])); e.extraTris += tris.length; signTotal += tris.length; extrasTotal += tris.length; }
      else { if (kind === 'box') for (const t of tris) flatSurfaceTris.add(t); e.roof.push(...(tris as StreetCrownTri[])); roofTotal += tris.length; }
    }
  }

  // Equal-height flat tops can overlap even when neither footprint contains the
  // other (Centraal's mapped parts). Give the intersection one stable owner.
  const lids = [
    ...quadsByBuilding.filter(x => x.lid).map(x => ({...x, contextOnly:false, target:x})),
    ...contextPrepared.map(p=>p.b).filter(b=>!b.surveyedEnvelope && b.lid && (!b.roof || b.roof.plan.keepLid)).map(b => ({b,lid:lidMesh(b,origin),contextOnly:true,target:null})),
  ].filter(x=>x.lid).sort((a,b)=>a.b.id.localeCompare(b.b.id));
  const prior = new FlatTops();
  // Coping tops (e.g. roofEdge h = 0.15 m) can sit flush with an adjacent roof lid at heightM + h; cut those lids cleanly.
  for (const x of quadsByBuilding) for (const t of x.roof) {
    if (t.n[2] <= 0.5) continue;
    const z = t.p[0][2], tri = t.p.map(p => [p[0], p[1]] as Point2);
    const box = [Math.min(tri[0][0], tri[1][0], tri[2][0]), Math.min(tri[0][1], tri[1][1], tri[2][1]), Math.max(tri[0][0], tri[1][0], tri[2][0]), Math.max(tri[0][1], tri[1][1], tri[2][1])];
    prior.add(z, tri, box);
  }
  lidVerts = 0; lidIndices = 0;
  for (const item of lids) {
    const original = item.lid!, xy: number[] = [], index: number[] = [];
    let changed = false;
    for (let k = 0; k < original.index.length; k += 3) {
      const tri = original.index.slice(k, k + 3).map(i => [original.xy[i * 2], original.xy[i * 2 + 1]] as Point2);
      const box = [Math.min(...tri.map(p=>p[0])), Math.min(...tri.map(p=>p[1])), Math.max(...tri.map(p=>p[0])), Math.max(...tri.map(p=>p[1]))];
      if(item.contextOnly) {
        prior.add(item.b.heightM,tri,box);
        continue;
      }
      let pieces = [tri];
      for (const other of prior.over(item.b.heightM,box)) {
        pieces = pieces.flatMap(p => subtractConvex(p, other.tri));
      }
      if(pieces.length!==1 || pieces[0]!==tri) changed=true;
      for (const p of pieces) {
        if (polygonArea(p)<1e-6) continue;
        const start=xy.length/2; xy.push(...p.flat());
        for(let j=1;j<p.length-1;j++) index.push(start,start+j,start+j+1);
      }
      // Also catch overlapping polygons/triangles within one mapped feature.
      prior.add(item.b.heightM,tri,box);
    }
    if(item.target){item.target.lid=changed?{xy,index}:original;lidVerts+=item.target.lid.xy.length/2;lidIndices+=item.target.lid.index.length;}
  }
  // A raised part's underside where it stands on a lower part's flat roof is hidden and doubles that roof (the coplanar
  // audit's 8412/5382 tower on its podium): keep only what no flat roof at the part's base covers.
  if (underIndices) {
    const tops = lids.map(x => ({ id: x.b.id, z: x.b.heightM, lid: (x.target ? x.target.lid : x.lid)! })).filter(t => t.lid);
    // Two raised parts overlapping at one base height (OSM passages, Oosterdok parts) would share an underside: the first
    // keeps it (`drawnUnders`).
    const trisOf = (m: LidMesh) => { const out: Point2[][] = []; for (let k = 0; k < m.index.length; k += 3) out.push([0, 1, 2].map(j => [m.xy[m.index[k + j] * 2], m.xy[m.index[k + j] * 2 + 1]] as Point2)); return out; };
    const drawnUnders: Array<{ z: number; tris: Point2[][] }> = [];
    underVerts = 0; underIndices = 0;
    for (const entry of quadsByBuilding) {
      const under = entry.under; if (!under) continue;
      const z = entry.b.minHeightM, below = tops.filter(t => t.id !== entry.b.id && Math.abs(t.z - z) < 0.05);
      const cover: Point2[][] = [...below.flatMap(t => trisOf(t.lid)), ...drawnUnders.filter(u => Math.abs(u.z - z) < 0.05).flatMap(u => u.tris)];
      if (!cover.length) { underVerts += under.xy.length / 2; underIndices += under.index.length; drawnUnders.push({ z, tris: trisOf(under) }); continue; }
      const xy: number[] = [], index: number[] = [];
      for (let k = 0; k < under.index.length; k += 3) {
        const tri = [0, 1, 2].map(j => [under.xy[under.index[k + j] * 2], under.xy[under.index[k + j] * 2 + 1]] as Point2);
        const bx = [Math.min(...tri.map(q => q[0])) - 0.01, Math.min(...tri.map(q => q[1])) - 0.01, Math.max(...tri.map(q => q[0])) + 0.01, Math.max(...tri.map(q => q[1])) + 0.01];
        let pieces: Point2[][] = [tri];
        for (const c of cover) {
          if (c.every(q => q[0] < bx[0]) || c.every(q => q[0] > bx[2]) || c.every(q => q[1] < bx[1]) || c.every(q => q[1] > bx[3])) continue;
          pieces = pieces.flatMap(pc => subtractConvex(pc, c));
        }
        for (const pc of pieces) {
          // A piece is part of its triangle: anything reaching outside the triangle's box is a clipping artefact.
          if (polygonArea(pc) < 1e-4 || pc.some(q => !Number.isFinite(q[0]) || !Number.isFinite(q[1]) || q[0] < bx[0] || q[0] > bx[2] || q[1] < bx[1] || q[1] > bx[3])) continue;
          // Counter-clockwise from above, like the lid; the emit pass flips every underside triangle to face down.
          let signed = 0; for (let j = 0; j < pc.length; j++) { const a = pc[j], b2 = pc[(j + 1) % pc.length]; signed += a[0] * b2[1] - b2[0] * a[1]; }
          const ring = signed < 0 ? [...pc].reverse() : pc;
          const start = xy.length / 2; xy.push(...ring.flat());
          for (let j = 1; j < pc.length - 1; j++) index.push(start, start + j, start + j + 1);
        }
      }
      if (index.length) { entry.under = { xy, index }; underVerts += xy.length / 2; underIndices += index.length; drawnUnders.push({ z, tris: trisOf(entry.under) }); } else delete entry.under;
    }
  }
  // Contact shade: each wall piece's crown line, grid or decals (quadContact); null where nothing touches it.
  if (doorProbe.sink && mode === 'walls') for (const { b, quads } of quadsByBuilding) for (const q of quads) if (q.kind === 'door' && q.z0 <= b.minHeightM + 1.6 && Math.abs(q.along1 - q.along0) * q.e.len >= 0.8) probeDoor(b.id, q.e, q.along0, q.along1, 1);
  // A lower floor stays one quad: drapeRange knows it by its four corners (look/lowFloor.ts).
  const contacts: Array<Array<QuadContact | null>> | null = shadeOn && mode === 'walls' ? quadsByBuilding.map(({ quads, shade }) => quads.map(q => shade && q.kind !== 'low-floor' && q.kind !== 'low-door' ? quadContact(q, shade.rects, shadeK, shadeUnder) : null)) : null;
  // `?wallOpenings=doors`: each door piece's recess (doorRecess); its grid replaces the piece's quad.
  const recesses: Array<Array<DoorRecess | null>> | null = doorsOn ? quadsByBuilding.map(({ quads }) => quads.map(q => doorRecess(q))) : null;
  // Stated warehouse fronts (`warehousePlain`): real 0.20–0.26 m recessed brick openings cut directly into the wall.
  const warehouseRecesses: Array<Array<WarehouseRecess | null>> | null = !recordMode && mode === 'walls'
    ? quadsByBuilding.map(({ quads }) => quads.map(q => q.warehouseOpenings?.length ? warehouseRecess(q) : null))
    : null;
  let wallVerts = quadTotal * 4, wallIndices = quadTotal * 6;
  if (recesses) for (const r of recesses.flat()) if (r) {
    wallVerts += r.grid.a.length - 4 + RECESS_VERTS;
    wallIndices += r.grid.rect!.filter(i => i < 0).length * 3 - 6 + RECESS_TRIS * 3;
  }
  if (warehouseRecesses) for (const wr of warehouseRecesses.flat()) if (wr) {
    wallVerts += wr.grid.a.length - 4 + wr.verts;
    wallIndices += wr.grid.rect!.filter(i => i < 0).length * 3 - 6 + wr.tris * 3;
  }
  if (contacts) for (const c of contacts.flat()) if (c) {
    if (c.grid) { wallVerts += c.grid.a.length - 4; wallIndices += c.grid.tris.length - 6; }
    for (const d of c.decals) { wallVerts += d.a.length; wallIndices += d.tris.length; }
  }
  // A recessed piece takes no under-part grid or decal (a patch over the opening would float in front of it).
  if (contacts && recesses) for (const [bi, row] of recesses.entries()) for (const [qk, r] of row.entries()) {
    const c = r ? contacts[bi][qk] : null;
    if (!c) continue;
    if (c.grid) { wallVerts -= c.grid.a.length - 4; wallIndices -= c.grid.tris.length - 6; c.grid = null; }
    for (const d of c.decals) { wallVerts -= d.a.length; wallIndices -= d.tris.length; }
    c.decals = [];
  }
  if (contacts && warehouseRecesses) for (const [bi, row] of warehouseRecesses.entries()) for (const [qk, wr] of row.entries()) {
    const c = wr ? contacts[bi][qk] : null;
    if (!c) continue;
    if (c.grid) { wallVerts -= c.grid.a.length - 4; wallIndices -= c.grid.tris.length - 6; c.grid = null; }
    for (const d of c.decals) { wallVerts -= d.a.length; wallIndices -= d.tris.length; }
    c.decals = [];
  }
  const vertexCount = wallVerts + roofTotal * 3 + lidVerts + underVerts + signTotal * 3;
  const positions = new Float32Array(vertexCount * 3), uvs = new Float32Array(vertexCount * 2);
  const layers = new Uint8Array(vertexCount), tints = new Uint8Array(vertexCount * 4), accents = new Uint8Array(vertexCount * 4);
  const thin = new Uint8Array(vertexCount * 2);
  const indices = new Uint32Array(wallIndices + roofTotal * 3 + lidIndices + underIndices + signTotal * 3);
  const ranges: VertexRange[] = [];
  const recWalls = recordMode ? new Float32Array(vertexCount * 3) : null, recRecs = recordMode ? new Uint16Array(vertexCount) : null, recKinds = recordMode ? new Uint8Array(vertexCount) : null;
  const recInputs: FacadeRecordInput[] = [];
  /** Record mode: one vertex's wall metres, record and kind. */
  const recPut = (at: number, u: number, vv: number, len: number, rec: number, kind: number) => { recWalls![at * 3] = u; recWalls![at * 3 + 1] = vv; recWalls![at * 3 + 2] = len; recRecs![at] = rec; recKinds![at] = kind; };
  /** Triangles per content kind (diagnostics only; not a rendering input). */
  const kinds: Record<string, number> = {};
  const addKind = (kind: string, tris: number) => { if (tris) kinds[kind] = (kinds[kind] ?? 0) + tris; };
  addKind('sliver-seam', sliverSeamQuads);
  let v = 0, q = 0, ti = wallIndices, wi = 0;
  let held: (() => void) | undefined;
  for (const [bi, { b, quads, roof, lid, under, sign, extraTris, recInput, shade }] of quadsByBuilding.entries()) {
    // Contact shade: every wall vertex of the building carries its foot (tint.a) and crown/ao (accent.a) codes.
    const contactWalls = contacts && shade ? shade : null;
    if (!quads.length && !roof.length && !lid && !sign.length) continue;
    const start = v, recIndex = recInputs.length;
    if (recordMode) recInputs.push(recInput!);
    // Crown-field u is measured from the building's first footprint vertex (wall metres stay inside Int16 x 0.02 m).
    const anchor = recordMode && b.polygons[0]?.[0]?.[0] ? [(b.polygons[0][0][0][0] - origin.lng) * kxLocal, (b.polygons[0][0][0][1] - origin.lat) * M_PER_DEG_LAT] : [0, 0];
    for (const [qk, quad] of quads.entries()) {
      const contact = contacts?.[bi][qk] ?? null, grid = contact?.grid, recess = recesses?.[bi][qk] ?? null, whRecess = warehouseRecesses?.[bi][qk] ?? null;
      const flat = quad.doorFlat ?? (quad.doorRect && !recess ? 'cut' : null);
      if (flat) kinds[`door-flat-${flat}`] = (kinds[`door-flat-${flat}`] ?? 0) + 1;
      // Contact shade: accent.a at height z, the crown line's code (look/contactShadeGlsl.ts) or 255 (none).
      const crownAt = (z: number): number => !contactWalls ? CROWN_CODE.none : (contact?.crown ? encodeCrown(contact.crown.line - z, contact.crown.sun) : null) ?? CROWN_CODE.wall;
      const footAt = (z: number): number => !contactWalls ? quad.tint[3] : contactWalls.foot === null ? 255 : encodeFoot(z - contactWalls.foot);
      if (contact) for (const d of contact.decals) {
        // An under-part decal: the wall's own layer, tint and uv rule, d.off proud; its shade in accent.a.
        addKind('contact-decal', d.tris.length / 3);
        const { e } = quad, qa0 = quad.along0 * e.len, qa1 = quad.along1 * e.len, base0 = v;
        for (let gv = 0; gv < d.a.length; gv++) {
          const a = d.a[gv], z = d.z[gv], t = (a - qa0) / (qa1 - qa0), al = quad.along0 + (quad.along1 - quad.along0) * t;
          positions[v * 3] = e.x0 + (e.x1 - e.x0) * al + e.nx * d.off; positions[v * 3 + 1] = e.y0 + (e.y1 - e.y0) * al + e.ny * d.off; positions[v * 3 + 2] = z;
          uvs[v * 2] = quad.u0 + (quad.u1 - quad.u0) * t;
          uvs[v * 2 + 1] = (quad.v0 ?? 0) + (quad.v1 - (quad.v0 ?? 0)) * (z - quad.z0) / (quad.z1 - quad.z0);
          layers[v] = quad.layer;
          tints[v * 4] = quad.tint[0]; tints[v * 4 + 1] = quad.tint[1]; tints[v * 4 + 2] = quad.tint[2]; tints[v * 4 + 3] = footAt(z);
          accents[v * 4] = quad.accent[0]; accents[v * 4 + 1] = quad.accent[1]; accents[v * 4 + 2] = quad.accent[2];
          accents[v * 4 + 3] = d.ao[gv] < 0.999 ? encodeAo(d.ao[gv]) : crownAt(z);
          thin[v * 2 + 1] = THIN_CLASS.wall;
          v++;
        }
        for (const idx of d.tris) indices[wi++] = base0 + idx;
      }
      if (recess) {
        // `?wallOpenings=doors`: the piece cut around its door (the door's cells dropped), then the recess behind it.
        const { e } = quad, qa0 = quad.along0 * e.len, qa1 = quad.along1 * e.len, g = recess.grid, r = recess.rect, D = recess.depth;
        const ux = (e.x1 - e.x0) / e.len, uy = (e.y1 - e.y0) / e.len;
        const uAt = (a: number) => quad.u0 + (quad.u1 - quad.u0) * (a - qa0) / (qa1 - qa0);
        const vAt = (z: number) => (quad.v0 ?? 0) + (quad.v1 - (quad.v0 ?? 0)) * (Math.max(quad.z0, Math.min(quad.z1, z)) - quad.z0) / (quad.z1 - quad.z0);
        // Codes off the contact walls: accent.a < 255 makes the shader read tint.a as the foot, so it says "none" (255).
        const footR = (z: number) => contactWalls ? footAt(z) : 255;
        const put = (a: number, depth: number, z: number, u: number, vv: number, acc: number) => {
          positions[v * 3] = e.x0 + ux * a - e.nx * depth; positions[v * 3 + 1] = e.y0 + uy * a - e.ny * depth; positions[v * 3 + 2] = z;
          uvs[v * 2] = u; uvs[v * 2 + 1] = vv; layers[v] = quad.layer;
          tints[v * 4] = quad.tint[0]; tints[v * 4 + 1] = quad.tint[1]; tints[v * 4 + 2] = quad.tint[2]; tints[v * 4 + 3] = acc === 255 ? quad.tint[3] : footR(z);
          accents[v * 4] = quad.accent[0]; accents[v * 4 + 1] = quad.accent[1]; accents[v * 4 + 2] = quad.accent[2]; accents[v * 4 + 3] = acc;
          thin[v * 2 + 1] = THIN_CLASS.wall;
          return v++;
        };
        const base0 = v;
        for (let gv = 0; gv < g.a.length; gv++) {
          const a = g.a[gv], z = g.z[gv];
          put(a === qa0 ? qa0 : a === qa1 ? qa1 : a, 0, z, a === qa0 ? quad.u0 : a === qa1 ? quad.u1 : uAt(a), z === quad.z0 ? quad.v0 ?? 0 : z === quad.z1 ? quad.v1 : vAt(z), contactWalls ? crownAt(z) : 255);
        }
        for (let t = 0; t < g.tris.length; t += 3) if (g.rect![t / 3] < 0) { indices[wi++] = base0 + g.tris[t]; indices[wi++] = base0 + g.tris[t + 1]; indices[wi++] = base0 + g.tris[t + 2]; }
        // A face from four corners [a, depth, z, u, v], wound so it faces `n` (east, north, up), shade `ao(z, depth)`.
        const face = (c: Array<[number, number, number, number, number]>, n: [number, number, number], ao: (z: number, d: number) => number) => {
          const p = c.map(([a, d, z]) => [e.x0 + ux * a - e.nx * d, e.y0 + uy * a - e.ny * d, z]);
          const x1 = p[1][0] - p[0][0], y1 = p[1][1] - p[0][1], z1 = p[1][2] - p[0][2], x2 = p[2][0] - p[0][0], y2 = p[2][1] - p[0][1], z2 = p[2][2] - p[0][2];
          const flip = (y1 * z2 - z1 * y2) * n[0] + (z1 * x2 - x1 * z2) * n[1] + (x1 * y2 - y1 * x2) * n[2] < 0;
          const ids = c.map(([a, d, z, u, vv]) => put(a, d, z, u, vv, encodeAo(ao(z, d))));
          const o = flip ? [ids[0], ids[3], ids[2], ids[1]] : ids;
          indices[wi++] = o[0]; indices[wi++] = o[1]; indices[wi++] = o[2]; indices[wi++] = o[0]; indices[wi++] = o[2]; indices[wi++] = o[3];
        };
        const out: [number, number, number] = [e.nx, e.ny, 0], along: [number, number, number] = [ux, uy, 0];
        // The reveal darkens into the depth (less sky the deeper), the head most; the door darker toward its head.
        const reveal = (lip: number, deep: number) => (_z: number, d: number) => lip + (deep - lip) * d / D;
        const doorAo = (z: number) => DOOR_RECESS.doorFoot + (DOOR_RECESS.doorHead - DOOR_RECESS.doorFoot) * (z - r.z0) / (r.z1 - r.z0);
        // The door, set back from the foot to its head: the painted door's uv (its foot at paintZ0), so the leaf is the door.
        const pv0 = vAt(recess.paintZ0);
        face([[r.a0, D, r.z0, uAt(r.a0), pv0], [r.a1, D, r.z0, uAt(r.a1), pv0], [r.a1, D, r.z1, uAt(r.a1), vAt(r.z1)], [r.a0, D, r.z1, uAt(r.a0), vAt(r.z1)]], out, doorAo);
        // Jambs: the wall beside the door, continued into the depth (u steps outward with depth: brick at its own scale).
        const side = (a: number, dir: number) => face([[a, 0, r.z0, uAt(a - dir * 0), vAt(r.z0)], [a, D, r.z0, uAt(a - dir * D), vAt(r.z0)], [a, D, r.z1, uAt(a - dir * D), vAt(r.z1)], [a, 0, r.z1, uAt(a), vAt(r.z1)]], [along[0] * dir, along[1] * dir, 0], reveal(DOOR_RECESS.jamb[0], DOOR_RECESS.jamb[1]));
        side(r.a0, 1); side(r.a1, -1);
        // Head (faces down) and threshold (faces up): the wall above and below the door, continued into the depth.
        face([[r.a0, 0, r.z1, uAt(r.a0), vAt(r.z1)], [r.a1, 0, r.z1, uAt(r.a1), vAt(r.z1)], [r.a1, D, r.z1, uAt(r.a1), vAt(r.z1 + D)], [r.a0, D, r.z1, uAt(r.a0), vAt(r.z1 + D)]], [0, 0, -1], reveal(DOOR_RECESS.head[0], DOOR_RECESS.head[1]));
        face([[r.a0, 0, r.z0, uAt(r.a0), vAt(r.z0)], [r.a1, 0, r.z0, uAt(r.a1), vAt(r.z0)], [r.a1, D, r.z0, uAt(r.a1), vAt(r.z0 - D)], [r.a0, D, r.z0, uAt(r.a0), vAt(r.z0 - D)]], [0, 0, 1], reveal(DOOR_RECESS.sill[0], DOOR_RECESS.sill[1]));
        addKind(quad.kind, g.rect!.filter(i => i < 0).length);
        addKind('door-recess', RECESS_TRIS);
        q++;
        continue;
      }
      if (whRecess) {
        // Stated warehouse fronts (`warehousePlain`): cut every window/door opening out of the brick wall and build
        // real 0.20–0.26 m shaded brick reveal jambs, head soffits, sill reveals, and recessed dark backs.
        const { e } = quad, qa0 = quad.along0 * e.len, qa1 = quad.along1 * e.len, g = whRecess.grid;
        const ux = (e.x1 - e.x0) / e.len, uy = (e.y1 - e.y0) / e.len;
        const uAt = (a: number) => quad.u0 + (quad.u1 - quad.u0) * (a - qa0) / (qa1 - qa0);
        const vAt = (z: number) => (quad.v0 ?? 0) + (quad.v1 - (quad.v0 ?? 0)) * (Math.max(quad.z0, Math.min(quad.z1, z)) - quad.z0) / (quad.z1 - quad.z0);
        const putWall = (a: number, depth: number, z: number, u: number, vv: number, rgb: readonly [number, number, number], layer: number, shadeAlpha: number, acc: number) => {
          positions[v * 3] = e.x0 + ux * a - e.nx * depth; positions[v * 3 + 1] = e.y0 + uy * a - e.ny * depth; positions[v * 3 + 2] = z;
          uvs[v * 2] = u; uvs[v * 2 + 1] = vv; layers[v] = layer;
          tints[v * 4] = Math.round(rgb[0]); tints[v * 4 + 1] = Math.round(rgb[1]); tints[v * 4 + 2] = Math.round(rgb[2]); tints[v * 4 + 3] = shadeAlpha;
          accents[v * 4] = quad.accent[0]; accents[v * 4 + 1] = quad.accent[1]; accents[v * 4 + 2] = quad.accent[2]; accents[v * 4 + 3] = acc;
          thin[v * 2 + 1] = THIN_CLASS.wall;
          return v++;
        };
        const base0 = v;
        for (let gv = 0; gv < g.a.length; gv++) {
          const a = g.a[gv], z = g.z[gv];
          putWall(
            a === qa0 ? qa0 : a === qa1 ? qa1 : a,
            0,
            z,
            a === qa0 ? quad.u0 : a === qa1 ? quad.u1 : uAt(a),
            z === quad.z0 ? quad.v0 ?? 0 : z === quad.z1 ? quad.v1 : vAt(z),
            [quad.tint[0], quad.tint[1], quad.tint[2]],
            quad.layer,
            footAt(z),
            contactWalls ? crownAt(z) : 255,
          );
        }
        for (let t = 0; t < g.tris.length; t += 3) if (g.rect![t / 3] < 0) {
          indices[wi++] = base0 + g.tris[t]; indices[wi++] = base0 + g.tris[t + 1]; indices[wi++] = base0 + g.tris[t + 2];
        }
        const emitReveal = (
          corners: Array<[number, number, number, number, number]>,
          n: [number, number, number],
          rgbAt: (d: number) => [number, number, number],
          layer: number,
        ) => {
          const p = corners.map(([a, d, z]) => [e.x0 + ux * a - e.nx * d, e.y0 + uy * a - e.ny * d, z]);
          const x1 = p[1][0] - p[0][0], y1 = p[1][1] - p[0][1], z1 = p[1][2] - p[0][2];
          const x2 = p[2][0] - p[0][0], y2 = p[2][1] - p[0][1], z2 = p[2][2] - p[0][2];
          const flip = (y1 * z2 - z1 * y2) * n[0] + (z1 * x2 - x1 * z2) * n[1] + (x1 * y2 - y1 * x2) * n[2] < 0;
          const shadeByte = Math.round(Math.max(0.45, bakedFaceShade(n)) * 255);
          const ids = corners.map(([a, d, z, u, vv]) => putWall(a, d, z, u, vv, rgbAt(d), layer, contactWalls ? footAt(z) : shadeByte, 255));
          const o = flip ? [ids[0], ids[3], ids[2], ids[1]] : ids;
          indices[wi++] = o[0]; indices[wi++] = o[1]; indices[wi++] = o[2];
          indices[wi++] = o[0]; indices[wi++] = o[2]; indices[wi++] = o[3];
        };
        const outN: [number, number, number] = [e.nx, e.ny, 0];
        const alongN: [number, number, number] = [ux, uy, 0];
        const brickScale = (lip: number, deep: number, D: number) => (d: number): [number, number, number] => {
          const k = lip + (deep - lip) * (d / D);
          return [quad.tint[0] * k, quad.tint[1] * k, quad.tint[2] * k];
        };
        const backLayer = b.lid?.flatLayer ?? quad.layer;
        for (const op of whRecess.openings) {
          const D = op.depth;
          const backRgb = parseHex(op.backHex);
          emitReveal(
            [[op.a0, D, op.z0, 0.5, 0.5], [op.a1, D, op.z0, 0.5, 0.5], [op.a1, D, op.z1, 0.5, 0.5], [op.a0, D, op.z1, 0.5, 0.5]],
            outN,
            () => backRgb,
            backLayer,
          );
          if (op.leftJamb) {
            emitReveal(
              [[op.a0, 0, op.z0, uAt(op.a0), vAt(op.z0)], [op.a0, D, op.z0, uAt(op.a0 - D), vAt(op.z0)], [op.a0, D, op.z1, uAt(op.a0 - D), vAt(op.z1)], [op.a0, 0, op.z1, uAt(op.a0), vAt(op.z1)]],
              [alongN[0], alongN[1], 0],
              brickScale(0.64, 0.32, D),
              quad.layer,
            );
          }
          if (op.rightJamb) {
            emitReveal(
              [[op.a1, 0, op.z0, uAt(op.a1), vAt(op.z0)], [op.a1, D, op.z0, uAt(op.a1 + D), vAt(op.z0)], [op.a1, D, op.z1, uAt(op.a1 + D), vAt(op.z1)], [op.a1, 0, op.z1, uAt(op.a1), vAt(op.z1)]],
              [-alongN[0], -alongN[1], 0],
              brickScale(0.64, 0.32, D),
              quad.layer,
            );
          }
          if (op.headSoffit) {
            emitReveal(
              [[op.a0, 0, op.z1, uAt(op.a0), vAt(op.z1)], [op.a1, 0, op.z1, uAt(op.a1), vAt(op.z1)], [op.a1, D, op.z1, uAt(op.a1), vAt(op.z1 + D)], [op.a0, D, op.z1, uAt(op.a0), vAt(op.z1 + D)]],
              [0, 0, -1],
              brickScale(0.46, 0.22, D),
              quad.layer,
            );
          }
          if (op.sillReveal) {
            emitReveal(
              [[op.a0, 0, op.z0, uAt(op.a0), vAt(op.z0)], [op.a1, 0, op.z0, uAt(op.a1), vAt(op.z0)], [op.a1, D, op.z0, uAt(op.a1), vAt(op.z0 - D)], [op.a0, D, op.z0, uAt(op.a0), vAt(op.z0 - D)]],
              [0, 0, 1],
              brickScale(0.82, 0.56, D),
              quad.layer,
            );
          }
        }
        addKind(quad.kind, g.rect!.filter(i => i < 0).length);
        addKind('warehouse-recess', whRecess.tris);
        q++;
        continue;
      }
      if (grid) {
        // Contact shade: the piece as its grid; position and uv by the single quad's linear rule, the shade in accent.a.
        addKind(quad.kind, grid.tris.length / 3);
        const { e } = quad, qa0 = quad.along0 * e.len, qa1 = quad.along1 * e.len;
        const base0 = v;
        for (let gv = 0; gv < grid.a.length; gv++) {
          // The piece's own ends keep the single quad's exact numbers, so neighbouring pieces meet on the same vertices.
          const a = grid.a[gv], z = grid.z[gv], left = a === qa0, right = a === qa1, bottom = z === quad.z0, top = z === quad.z1;
          const t = left ? quad.along0 : right ? quad.along1 : quad.along0 + (quad.along1 - quad.along0) * (a - qa0) / (qa1 - qa0);
          positions[v * 3] = e.x0 + (e.x1 - e.x0) * t; positions[v * 3 + 1] = e.y0 + (e.y1 - e.y0) * t; positions[v * 3 + 2] = z;
          uvs[v * 2] = left ? quad.u0 : right ? quad.u1 : quad.u0 + (quad.u1 - quad.u0) * (a - qa0) / (qa1 - qa0);
          uvs[v * 2 + 1] = bottom ? quad.v0 ?? 0 : top ? quad.v1 : (quad.v0 ?? 0) + (quad.v1 - (quad.v0 ?? 0)) * (z - quad.z0) / (quad.z1 - quad.z0);
          layers[v] = quad.layer;
          const k = grid.shade[gv];
          tints[v * 4] = quad.tint[0]; tints[v * 4 + 1] = quad.tint[1]; tints[v * 4 + 2] = quad.tint[2]; tints[v * 4 + 3] = footAt(z);
          accents[v * 4] = quad.accent[0]; accents[v * 4 + 1] = quad.accent[1]; accents[v * 4 + 2] = quad.accent[2]; accents[v * 4 + 3] = k < 0.999 ? encodeAo(k) : crownAt(z);
          thin[v * 2 + 1] = shell ? THIN_CLASS.shell : THIN_CLASS.wall;
          v++;
        }
        for (const idx of grid.tris) indices[wi++] = base0 + idx;
        q++;
        continue;
      }
      addKind(quad.kind, 2);
      const { e } = quad;
      // Sub-span of the wall this quad covers (a ground run is a slice).
      const ax = e.x0 + (e.x1 - e.x0) * quad.along0, ay = e.y0 + (e.y1 - e.y0) * quad.along0;
      const bx = e.x0 + (e.x1 - e.x0) * quad.along1, by = e.y0 + (e.y1 - e.y0) * quad.along1;
      const corners: Array<[number, number, number, number, number]> = [
        [ax, ay, quad.z0, quad.u0, quad.v0 ?? 0], [bx, by, quad.z0, quad.u1, quad.v0 ?? 0], [bx, by, quad.z1Right??quad.z1, quad.u1, quad.v1Right??quad.v1], [ax, ay, quad.z1Left??quad.z1, quad.u0, quad.v1Left??quad.v1],
      ];
      for (const [x, y, z, u, vv] of corners) {
        positions[v * 3] = x; positions[v * 3 + 1] = y; positions[v * 3 + 2] = z;
        uvs[v * 2] = u; uvs[v * 2 + 1] = vv;
        layers[v] = quad.layer;
        tints[v * 4] = quad.tint[0]; tints[v * 4 + 1] = quad.tint[1]; tints[v * 4 + 2] = quad.tint[2]; tints[v * 4 + 3] = footAt(z);
        accents[v * 4] = quad.accent[0]; accents[v * 4 + 1] = quad.accent[1]; accents[v * 4 + 2] = quad.accent[2]; accents[v * 4 + 3] = crownAt(z);
        thin[v * 2 + 1] = shell ? THIN_CLASS.shell : THIN_CLASS.wall;
        if (recordMode) recPut(v, u, vv, quad.runLen ?? e.len, recIndex, quad.wk ?? REC_KIND.side);
        v++;
      }
      const i = v - 4;
      indices.set([i, i + 1, i + 2, i, i + 2, i + 3], wi); wi += 6;
      q++;
    }
    if (roof.length) {
      const [wr, wg, wb] = parseHex(b.wallHex), [rr, rg, rb] = parseHex(b.roof?.roofHex ?? b.wallHex);
      // Roof depth (look/roofDepth.ts, `?roofDepth=1`): each pitched slope vertex's place on its plane in accent.a.
      const slopeCodes = roofDepth && b.roof && !recordMode ? roofSlopeCodes(roof, i => roof[i].part === 'slope' && !roof[i].hex && !surveyedRoofTris.has(roof[i]) && !flatSurfaceTris.has(roof[i])) : null;
      let slopeTri = 0;
      const jitter = wallToneJitter(hash01(`${b.id}:tone`), b.wallRun ? hash01(`${b.wallRun}:runTone`) : null), white: [number, number, number] = [255, 255, 255];
      const defaultWallTint = [wr*jitter,wg*jitter,wb*jitter];
      for (const t of roof) {
        addKind(`roof-${t.part}`, 1);
        const shade = bakedFaceShade(t.n);
        const wall = t.part === 'plate' || t.part === 'dormerFace', flat = t.part === 'trim' || t.part === 'decal';
        // Trim and decals (white stone, cornices, shutters) are flat colour on the lid's flat layer.
        const layer = flat ? (b.lid?.flatLayer ?? b.roof?.layers.slope ?? b.lid!.flatLayer) : t.part === 'plate' ? (t.facadeLayer ?? b.plainLayer ?? b.roof?.layers.plain ?? b.plainLayer!) : t.part === 'dormerFace' ? b.roof?.layers.dormer ?? b.plainLayer! : b.roof?.layers.slope ?? b.lid!.flatLayer;
        const tint = t.hex ? parseHex(t.hex) : flat ? white : wall ? t.facadeTint ?? defaultWallTint : [rr, rg, rb];
        const thinClass = shell ? THIN_CLASS.shell : surveyedRoofTris.has(t) || flatSurfaceTris.has(t) ? THIN_CLASS.roof : corniceTris.has(t) ? THIN_CLASS.cornice : flat ? THIN_CLASS.trim : wall ? THIN_CLASS.wall : THIN_CLASS.roof;
        const thinSize = thinClass === THIN_CLASS.cornice || thinClass === THIN_CLASS.trim ? thinCm(t.p[0], t.p[1], t.p[2]) : 0;
        for (let k = 0; k < 3; k++) {
          thin[v * 2] = thinSize; thin[v * 2 + 1] = thinClass;
          // Record mode: a gable plate or dormer face is the crown field (wall metres: u along its face, v above the base).
          if (recordMode) { if ((wall || t.part === 'decal') && Math.hypot(t.n[0], t.n[1]) > 0.5) { const h = Math.hypot(t.n[0], t.n[1]); recPut(v, ((t.p[k][0] - anchor[0]) * -t.n[1] + (t.p[k][1] - anchor[1]) * t.n[0]) / h, t.p[k][2] - b.minHeightM, 0, recIndex, REC_KIND.crown); } else recPut(v, 0, 0, 0, recIndex, REC_KIND.roof); }
          positions[v * 3] = t.p[k][0]; positions[v * 3 + 1] = t.p[k][1]; positions[v * 3 + 2] = t.p[k][2];
          uvs[v * 2] = t.uv[k][0]; uvs[v * 2 + 1] = t.uv[k][1];
          layers[v] = layer;
          tints[v * 4] = Math.min(255, tint[0]); tints[v * 4 + 1] = Math.min(255, tint[1]); tints[v * 4 + 2] = Math.min(255, tint[2]); tints[v * 4 + 3] = shade * 255;
          const acc = b.accentHex ? parseHex(b.accentHex) : white;
          accents[v * 4] = acc[0]; accents[v * 4 + 1] = acc[1]; accents[v * 4 + 2] = acc[2]; accents[v * 4 + 3] = slopeCodes && layer === b.roof!.layers.slope ? slopeCodes[slopeTri * 3 + k] : 255;
          indices[ti++] = v; v++;
        }
        slopeTri++;
      }
    }
    if (lid) {
      // Indexed: earcut shares the ring's vertices, a third of the cost of loose triangles.
      const [lr, lg, lb] = parseHex(b.lid!.hex), base = v, z = b.heightM;
      for (let k = 0; k < lid.xy.length; k += 2) {
        positions[v * 3] = lid.xy[k]; positions[v * 3 + 1] = lid.xy[k + 1]; positions[v * 3 + 2] = z;
        uvs[v * 2] = lid.xy[k] / 4; uvs[v * 2 + 1] = lid.xy[k + 1] / 4;
        layers[v] = b.lid!.surfaceLayer ?? b.lid!.flatLayer;
        tints[v * 4] = lr; tints[v * 4 + 1] = lg; tints[v * 4 + 2] = lb; tints[v * 4 + 3] = LID_SHADE * 255;
        accents[v * 4] = accents[v * 4 + 1] = accents[v * 4 + 2] = accents[v * 4 + 3] = 255;
        thin[v * 2 + 1] = shell ? THIN_CLASS.shell : THIN_CLASS.lid;
        if (recordMode) recPut(v, 0, 0, 0, recIndex, REC_KIND.roof);
        v++;
      }
      for (const k of lid.index) indices[ti++] = base + k;
      addKind('lid', lid.index.length / 3);
    }
    if (under) {
      // The underside of a raised part: the lid's triangles at the part's base, wound to face down, a soffit's shade.
      const [ur, ug, ub] = parseHex(b.wallHex), base = v, z = b.minHeightM;
      for (let k = 0; k < under.xy.length; k += 2) {
        positions[v * 3] = under.xy[k]; positions[v * 3 + 1] = under.xy[k + 1]; positions[v * 3 + 2] = z;
        uvs[v * 2] = under.xy[k] / 4; uvs[v * 2 + 1] = under.xy[k + 1] / 4;
        layers[v] = b.plainLayer!;
        tints[v * 4] = ur; tints[v * 4 + 1] = ug; tints[v * 4 + 2] = ub; tints[v * 4 + 3] = UNDERSIDE_SHADE * 255;
        accents[v * 4] = accents[v * 4 + 1] = accents[v * 4 + 2] = accents[v * 4 + 3] = 255;
        thin[v * 2 + 1] = shell ? THIN_CLASS.shell : THIN_CLASS.lid;
        if (recordMode) recPut(v, 0, 0, 0, recIndex, REC_KIND.roof);
        v++;
      }
      for (let k = 0; k < under.index.length; k += 3) { indices[ti++] = base + under.index[k]; indices[ti++] = base + under.index[k + 2]; indices[ti++] = base + under.index[k + 1]; }
      addKind('underside', under.index.length / 3);
    }
    const extrasFrom = sign.length - extraTris;
    // The near-room tier: a room bay's pane leaves the building's range for its own (`<id>:pane`, after it), which the
    // page hides while the rider's rooms chunk draws the room.
    const panes: SignTri[] = [], cellPanes: SignTri[] = [], boards: SignTri[] = [], bayTris: SignTri[] = [];
    // Feedback fc2db7f2: a sliver of a larger panel is not a thin element (look/thinFade.ts panelThinCm).
    const signThin = !shell && thinPanelsOn() && sign.length > 1 ? (() => { const cm = panelThinCm(sign, i => `${sign[i].hex}|${sign[i].layer ?? ''}|${sign[i].tag ?? ''}`); return new Map(sign.map((t, i) => [t, cm[i]] as const)); })() : null;
    const emitSign = (t: SignTri, si: number) => {
      // Signature storefront boxes: flat colour on the flat layer, shaded by facing and baked vertex AO.
      // Contact shade (`?contactShade=1`): an extra's `ao` (a soffit, a face meeting the wall) is folded into its colour,
      // since the lit path ignores tint.a; a frontage triangle's `ao` stays in the shade as before.
      const extraAo = si >= extrasFrom ? t.ao : undefined;
      const shade = Math.max(t.lit ? 0.9 : 0.55, bakedFaceShade(t.n)) * (extraAo === undefined ? t.ao ?? 1 : 1);
      let [sr, sg, sb] = parseHex(t.hex);
      if (extraAo !== undefined) { sr *= extraAo; sg *= extraAo; sb *= extraAo; }
      const prim = t.prim;
      const thinClass = shell ? THIN_CLASS.shell : si < extrasFrom ? THIN_CLASS.frontage : prim === 'strip' ? THIN_CLASS.extrasStrip : prim === 'box' ? THIN_CLASS.extrasBox : THIN_CLASS.extrasOther;
      const thinSize = shell || t.p.length < 3 ? 0 : signThin?.get(t) ?? thinCm(t.p[0], t.p[1], t.p[2]);
      for (const [qi,q] of t.p.entries()) {
        thin[v * 2] = thinSize; thin[v * 2 + 1] = thinClass;
        positions[v * 3] = q[0]; positions[v * 3 + 1] = q[1]; positions[v * 3 + 2] = q[2];
        uvs[v * 2] = t.uv?.[qi][0] ?? 0.5; uvs[v * 2 + 1] = t.uv?.[qi][1] ?? 0.5;
        layers[v] = t.layer ?? (t.texture === 'glass-block' ? BAY_LAYER_COUNT + PROCEDURAL_RECIPE_LAYER_OFFSET - CELL_LAYER_COUNT : b.lid!.flatLayer);
        tints[v * 4] = sr; tints[v * 4 + 1] = sg; tints[v * 4 + 2] = sb; tints[v * 4 + 3] = shade * 255;
        const acc=t.accentHex?parseHex(t.accentHex):[255,255,255];
        accents[v * 4] = acc[0]; accents[v * 4+1]=acc[1]; accents[v * 4+2]=acc[2]; accents[v * 4+3]=255;
        indices[ti++] = v; v++;
      }
    };
    for (const [si, t] of sign.entries()) { if (t.tag === 'pane') panes.push(t); else if (t.tag === 'cellpane') cellPanes.push(t); else if (t.tag === 'front') boards.push(t); else if (t.tag === 'bay') bayTris.push(t); else emitSign(t, si); }
    // A part drawn right after its owner (withSetbackCrown) extends the owner's range; anywhere else it keeps its own.
    const last = ranges[ranges.length - 1];
    if (b.rangeOwner && last?.id === b.rangeOwner && last.start + last.count === start) last.count += v - start;
    else if (!(v === start && (mode === 'rooms' || mode === 'cellRooms') && options.layoutOnly?.has(b.id))) ranges.push({ id: b.id, start, count: v - start });
    const ownRanges = () => {
      if (panes.length) { const paneStart = v; for (const t of panes) emitSign(t, 0); ranges.push({ id: `${b.id}${PANE_SUFFIX}`, start: paneStart, count: v - paneStart }); }
      if (cellPanes.length && cellPanes[0].paneTile !== undefined) {
        // `?cellRoomCells` (shopCellRooms.ts): one range per z20 tile, hidden as that tile's cellrooms chunk draws.
        const byTile = new Map<string, SignTri[]>();
        for (const t of cellPanes) { const l = byTile.get(t.paneTile!); if (l) l.push(t); else byTile.set(t.paneTile!, [t]); }
        for (const [tile, list] of byTile) { const paneStart = v; for (const t of list) emitSign(t, 0); ranges.push({ id: cellPaneTileId(b.id, tile), start: paneStart, count: v - paneStart }); }
      } else if (cellPanes.length) { const paneStart = v; for (const t of cellPanes) emitSign(t, 0); ranges.push({ id: `${b.id}${CELL_PANE_SUFFIX}`, start: paneStart, count: v - paneStart }); }
      if (boards.length) { const boardStart = v; for (const t of boards) emitSign(t, 0); ranges.push({ id: `${b.id}${MODEL_FRONT_SUFFIX}`, start: boardStart, count: v - boardStart }); }
      if (bayTris.length) { const bayStart = v; for (const t of bayTris) emitSign(t, 0); ranges.push({ id: `${b.id}${RETAIL_BAY_SUFFIX}`, start: bayStart, count: v - bayStart }); }
    };
    // The part that follows joins this building's range, so it is drawn before the ranges for the shop's panes and
    // boards: after them it kept a range of its own that nothing hid (a glass storey in the air over the model at
    // Houthavenkade 26, feedback e9b18f19).
    if (quadsByBuilding[bi + 1]?.b.rangeOwner === b.id) held = ownRanges; else { ownRanges(); held?.(); held = undefined; }
  }
  addKind('frontage', signTotal - extrasTotal - gardenTotal);
  addKind('garden-room', gardenTotal);
  addKind('extras', extrasTotal);
  // Lane R5-E diagnostics: flat roofs whose surface piece the chunk budget admitted / dropped (buildings, not triangles).
  if (surfaceCandidates.length) for (const [k, n] of Object.entries(surfaceStats)) if (n) kinds[`flat-${k}`] = n;
  const chunk = { positions, uvs, layers, tints, accents, thin, indices, ranges, vertexCount, quadCount: quadTotal + Math.ceil(roofTotal / 2), wallCount: wallTotal, buildingCount: ranges.length, kinds };
  // Record mode skips the host wall openings (kit doors cut into a wall): the record path has no cut-out yet.
  if (recordMode) return { ...chunk, record: { walls: recWalls!, recs: recRecs!, wallKinds: recKinds!, inputs: recInputs } };
  return mode === 'walls' ? applyHostWallOpenings(chunk, origin, hostOpenings) : chunk;
}


/** Contact shade: a registered part counts on a wall in its plane (normals within ~2.6 deg, planes within 5 cm). */
const SHADE_PLANE_COS = 0.999, SHADE_PLANE_M = 0.05;

/**
 * `?wallOpenings=doors`: where a door piece's painted door lies, in edge metres (`a0..a1` the piece, `u0..u1` its cell u,
 * reversed on a mirrored door bay) and heights (`z0..z1` the ground storey; the cell's v runs 0..1 over it). The door is
 * at frac(u) in [axis - width/2, axis + width/2] (facadeOpenings.ts, read off the painter); the copy with the largest
 * overlap counts. Null when it is narrower than DOOR_RECESS.minWidthM or not wholly on the piece.
 */
export function paintedDoorRect(a0: number, a1: number, u0: number, u1: number, z0: number, z1: number, door: DoorOpening): PieceRect | null {
  if (!(a1 - a0 > 1e-3) || Math.abs(u1 - u0) < 1e-6) return null;
  const c0 = door.axis - door.width / 2, c1 = door.axis + door.width / 2, lo = Math.min(u0, u1), hi = Math.max(u0, u1);
  let best: [number, number] | null = null, bestW = 0;
  for (let n = Math.floor(lo - c1); n <= Math.ceil(hi - c0); n++) {
    const p = Math.max(lo, n + c0), q = Math.min(hi, n + c1);
    if (q - p > bestW) { bestW = q - p; best = [p, q]; }
  }
  if (!best || bestW < (c1 - c0) - 1e-6) return null;
  const at = (u: number) => a0 + (a1 - a0) * (u - u0) / (u1 - u0);
  const [da0, da1] = [at(best[0]), at(best[1])].sort((x, y) => x - y);
  const r = { a0: da0, a1: da1, z0: z0 + (z1 - z0) * door.bottom, z1: z0 + (z1 - z0) * door.top };
  return r.a1 - r.a0 >= DOOR_RECESS.minWidthM && r.a0 >= a0 - 1e-6 && r.a1 <= a1 + 1e-6 && r.z1 > r.z0 + 0.5 && r.z1 <= z1 + 1e-6 ? r : null;
}

/** A flat piece of a house's wall: a stretch of brick, a window cell, a door. */
type Quad = { /** F1 record mode: wall kind and the run's length (m). */ wk?: number; runLen?: number; kind: string; accent: [number, number, number]; e: Edge; u0: number; u1: number; v1: number; v0?: number; z1Left?:number;z1Right?:number;v1Left?:number;v1Right?:number;layer: number; z0: number; z1: number; tint: [number, number, number, number]; along0: number; along1: number;
  /** `?wallOpenings=doors`: the painted door's rectangle (edge metres from e's start, heights): drawn as a recess. */
  doorRect?: PieceRect; /** A door the recess pass leaves flat, and why (counted in `kinds`). */ doorFlat?: 'traced' | 'unread';
  /** A window or door at its own place, read off a photo: the cell stands on it alone, so cut by a neighbour it goes whole. Its full
   *  size, for the cut-window check: its texture is cropped to the glass, so where that starts says nothing about a cut. */
  placed?: CellRect;
  /** Stated 3D warehouse bay openings cut directly into `warehousePlain` brick walls. */
  warehouseOpenings?: WarehouseOpening[] };

/** The quads of a house's lower floor (look/lowFloor.ts): on each wall over low ground, along the part of its foot that shows. */
function lowFloorQuads(b: MeshBuilding, quads: readonly Quad[], upper: number, door: number): Quad[] {
  const sides = lowSidesOf(b.id), out: Quad[] = [];
  if (!sides.length) return out;
  const walls = new Map<Edge, { a0: number; a1: number; q: Quad }[]>();
  for (const q of quads) {
    if (q.z0 > 0.01 || q.z1 < 1 || q.along1 - q.along0 < 1e-6 || q.e.hole) continue;
    const l = walls.get(q.e) ?? []; l.push({ a0: q.along0 * q.e.len, a1: q.along1 * q.e.len, q }); walls.set(q.e, l);
  }
  let doorOn: Edge | null = null, widest = 0;
  const spans: { e: Edge; a0: number; a1: number; dropM: number; q: Quad }[] = [];
  for (const [e, parts] of walls) {
    const drop = Math.min(...sides.filter(s => s.nx * e.nx + s.ny * e.ny >= LOW_FLOOR.sideCos).map(s => s.dropM));
    if (!Number.isFinite(drop)) continue;
    parts.sort((x, y) => x.a0 - y.a0);
    let cur = { ...parts[0] };
    const close = () => { if (cur.a1 - cur.a0 > widest) { widest = cur.a1 - cur.a0; doorOn = e; } spans.push({ e, a0: cur.a0, a1: cur.a1, dropM: drop, q: cur.q }); };
    for (const p of parts.slice(1)) if (p.a0 <= cur.a1 + 0.02) cur.a1 = Math.max(cur.a1, p.a1); else { close(); cur = { ...p }; }
    close();
  }
  const dims = STYLE_DIMS[b.style], accent = quads[0].accent;
  for (const s of spans) {
    const { e } = s, d = LOW_FLOOR.outM;
    // The wall's own brick, not a shop's paint: the upper storey's tint where the wall has one.
    const tint = (quads.find(q => q.e === e && q.kind === 'upper') ?? s.q).tint;
    const proud = { ...e, x0: e.x0 + e.nx * d, y0: e.y0 + e.ny * d, x1: e.x1 + e.nx * d, y1: e.y1 + e.ny * d };
    for (const p of lowPieces(s.a0, s.a1, s.dropM, dims.bay, e === doorOn, !quads.some(q => q.e === e && q.kind === 'door'))) out.push({ kind: p.door ? 'low-door' : 'low-floor', e: proud, u0: 0, u1: p.cells, v0: 0, v1: p.rows, layer: p.door ? b.layers?.door ?? door : b.layers?.upper ?? upper, accent: s.q.accent ?? accent, z0: p.z0, z1: p.z1, tint, along0: p.a0 / e.len, along1: p.a1 / e.len });
  }
  return out;
}

/** The door as painted in its cell (cell u, ground-storey v): an axis-unit plan's door is in unit terms, half a cell
 *  from `doorU` (streetFacadeRendering.ts axisUnitOpenings), mapped back here. */
function cellDoor(b: MeshBuilding, units: { openings: Openings; doorU: number } | null): DoorOpening {
  if (b.recipe) return recipeBayOpenings(b.id, b.recipe, 'photo').door;
  if (units) { const d = units.openings.door; return { ...d, axis: units.doorU + d.axis / 2, width: d.width / 2 }; }
  return (b.openings ?? presetOpenings(b.id, b.style)).door;
}

/** A door recess on one wall piece: the piece cut around the door (its cells inside the door dropped), and the recess:
 *  the door set back `depth` with the same layer and uv, two jambs, a head and a threshold.
 *  The opening runs down to the piece's foot (`rect.z0` = the piece's z0; `paintZ0` the painted door's foot, where the
 *  leaf's uv starts): the own ground drapes a wall's feet after the build (ownGround/placement.ts drapeRange) and moves
 *  every other vertex by the base lift, so a row of vertices just over the foot (the painted door's sill, 0.24 m) pinned
 *  the texture while the strip under it stretched down to the draped foot; Node and browser frames at Brederodestraat 67
 *  showed the wall's plinth paint as a band over the pavement along the whole door piece. */
export type DoorRecess = { grid: ShadeGrid; rect: PieceRect; depth: number; paintZ0: number };
export function doorRecess(q: { e: Edge; along0: number; along1: number; z0: number; z1: number; z1Left?: number; z1Right?: number; doorRect?: PieceRect }): DoorRecess | null {
  const r = q.doorRect, len = q.e.len;
  if (!r || q.z1Left !== undefined || q.z1Right !== undefined) return null;
  const qa0 = q.along0 * len, qa1 = q.along1 * len;
  if (r.a0 < qa0 + 1e-3 || r.a1 > qa1 - 1e-3 || r.z0 < q.z0 - 1e-6 || r.z1 > q.z1 + 1e-6) return null;
  const cut = { ...r, z0: q.z0 };
  const grid = wallShadeGrid({ a0: qa0, a1: qa1, z0: q.z0, z1: q.z1 }, [], { sunCos: 0, k: 1 }, [cut]);
  return { grid, rect: cut, depth: DOOR_RECESS.depthM, paintZ0: r.z0 };
}

export type WarehouseRecessOpening = {
  a0: number; a1: number; z0: number; z1: number; depth: number; backHex: string;
  leftJamb: boolean; rightJamb: boolean; headSoffit: boolean; sillReveal: boolean;
};
export type WarehouseRecess = { grid: ShadeGrid; openings: WarehouseRecessOpening[]; verts: number; tris: number };

/** Cut all stated warehouse bay openings out of a `warehousePlain` wall quad and prepare shaded brick reveal faces. */
export function warehouseRecess(q: { e: Edge; along0: number; along1: number; z0: number; z1: number; z1Left?: number; z1Right?: number; warehouseOpenings?: readonly WarehouseOpening[] }): WarehouseRecess | null {
  const ops = q.warehouseOpenings;
  if (!ops?.length || q.z1Left !== undefined || q.z1Right !== undefined) return null;
  const len = q.e.len, qa0 = q.along0 * len, qa1 = q.along1 * len;
  if (qa1 - qa0 < 0.1 || q.z1 - q.z0 < 0.1) return null;
  const openings: WarehouseRecessOpening[] = [];
  const rects: PieceRect[] = [];
  let verts = 0, tris = 0;
  for (const op of ops) {
    const a0 = Math.max(qa0, op.a0), a1 = Math.min(qa1, op.a1);
    const z0 = Math.max(q.z0, op.z0), z1 = Math.min(q.z1, op.z1);
    if (a1 - a0 < 0.06 || z1 - z0 < 0.06) continue;
    const leftJamb = a0 > qa0 + 1e-3;
    const rightJamb = a1 < qa1 - 1e-3;
    const headSoffit = z1 < q.z1 - 1e-3;
    const sillReveal = z0 > q.z0 + 1e-3;
    const faces = 1 + (leftJamb ? 1 : 0) + (rightJamb ? 1 : 0) + (headSoffit ? 1 : 0) + (sillReveal ? 1 : 0);
    verts += faces * 4;
    tris += faces * 2;
    openings.push({ a0, a1, z0, z1, depth: op.depth, backHex: op.backHex, leftJamb, rightJamb, headSoffit, sillReveal });
    rects.push({ a0, a1, z0, z1 });
  }
  if (!openings.length) return null;
  const grid = wallShadeGrid({ a0: qa0, a1: qa1, z0: q.z0, z1: q.z1 }, [], { sunCos: 0, k: 0 }, rects);
  return { grid, openings, verts, tris };
}

/** Contact shade, pass 2: what one wall piece carries. `crown`: its crown's line (the shader's band; null: none);
 *  `grid` (under = 'grid'): the piece cut at its under-part terms, shade per vertex in accent.a; `decals` (under = 'decal'):
 *  one small gradient patch per merged under-part run, `off` metres proud of the wall, the wall's own uv rule. */
export type QuadContact = { crown: { line: number; sun: boolean } | null; grid: ShadeGrid | null; decals: ContactDecal[] };
export type ContactDecal = { a: number[]; z: number[]; ao: number[]; tris: number[]; off: number };
/** A door recess's own geometry: the set-back door and four reveal faces, 4 vertices and 2 triangles each. */
const RECESS_VERTS = 20, RECESS_TRIS = 10;
/** Decals stand this far proud of the wall, the next overlapping one DECAL_STEP_M further. */
export const DECAL_OFF_M = 0.02, DECAL_STEP_M = 0.004;

/**
 * Contact shade (`?contactShade=1`, look/contactShadeGlsl.ts): a wall piece's crown line and its under-part shade, from
 * its building's registered parts; null when nothing touches it. The foot band is the shader's (z alone). A sloped-top
 * piece (clampToSource) takes no crown. One crown a wall frame: the lowest underside of its wide crown parts (half the
 * wall or more), the largest projection; it counts on a piece it covers half of whose top is at most CROWN_CODE.overM over it.
 */
export function quadContact(q: { e: Edge; along0: number; along1: number; z0: number; z1: number; z1Left?: number; z1Right?: number }, rects: readonly ShadeRect[], k: number, under: ContactUnder): QuadContact | null {
  if (q.z1 - q.z0 < 1e-3 || q.along1 - q.along0 < 1e-6) return null;
  const { e } = q, ux = (e.x1 - e.x0) / e.len, uy = (e.y1 - e.y0) / e.len, qa0 = q.along0 * e.len, qa1 = q.along1 * e.len;
  const unders: ShadeTerm[] = [];
  const crowns = new Map<object, { a0: number; a1: number; z: number; out: number; wide: boolean }>();
  for (const r of rects) {
    const f = r.f;
    if (f.nx * e.nx + f.ny * e.ny < SHADE_PLANE_COS || Math.abs((e.x0 - f.x0) * f.nx + (e.y0 - f.y0) * f.ny) > SHADE_PLANE_M) continue;
    const at = (a: number) => (f.x0 + f.ux * a - e.x0) * ux + (f.y0 + f.uy * a - e.y0) * uy;
    const t0 = at(r.a0), t1 = at(r.a1), a0 = Math.min(t0, t1), a1 = Math.max(t0, t1);
    if (!r.crown) { unders.push({ kind: 'under', a0, a1, z: r.z, out: r.out }); continue; }
    const wide = r.a1 - r.a0 >= 0.5 * f.len, c = crowns.get(f);
    if (!c) crowns.set(f, { a0, a1, z: r.z, out: r.out, wide });
    else {
      c.a0 = Math.min(c.a0, a0); c.a1 = Math.max(c.a1, a1); c.out = Math.max(c.out, r.out);
      if (wide && !c.wide) { c.z = r.z; c.wide = true; } else if (wide === c.wide) c.z = Math.min(c.z, r.z);
    }
  }
  const light = { sunCos: sunCosOf(e.nx, e.ny), k }, sun = light.sunCos > CONTACT_SHADE.sun.sunFacingCos;
  let crown: QuadContact['crown'] = null;
  if (q.z1Left === undefined && q.z1Right === undefined) {
    const c = [...crowns.values()].filter(c => Math.min(qa1, c.a1) - Math.max(qa0, c.a0) >= 0.5 * (qa1 - qa0) && q.z1 <= c.z + CROWN_CODE.overM)
      .sort((x, y) => Number(y.wide) - Number(x.wide) || x.z - y.z)[0];
    if (c) crown = { line: sun ? c.z - castDepth(c.out, light.sunCos) : c.z, sun };
  }
  const piece = { a0: qa0, a1: qa1, z0: q.z0, z1: q.z1 };
  const touching = under === 'none' || q.z1Left !== undefined || q.z1Right !== undefined ? [] : termsTouching(unders, piece, light);
  let grid: ShadeGrid | null = null;
  const decals: ContactDecal[] = [];
  if (touching.length && under === 'grid') {
    const g = wallShadeGrid(piece, touching, light);
    grid = g.tris.length === 6 && g.shade.every(v => v === 1) ? null : g;
  } else if (touching.length) {
    // Merge parts on one underside into runs (a balcony's slab, rail feet, flower boxes in a row), then one patch a run.
    const side = CONTACT_SHADE.under.sideM, runs: ShadeTerm[] = [];
    for (const t of [...touching].sort((x, y) => y.z - x.z || x.a0 - y.a0)) {
      const r = runs.find(r => Math.abs(r.z - t.z) < 0.01 && t.a0 <= r.a1 + 2 * side && t.a1 >= r.a0 - 2 * side);
      if (r) { r.a0 = Math.min(r.a0, t.a0); r.a1 = Math.max(r.a1, t.a1); r.out = Math.max(r.out, t.out); } else runs.push({ ...t });
    }
    for (const [i, t] of runs.entries()) {
      const reach = sun ? castDepth(t.out, light.sunCos) + CONTACT_SHADE.crownSun.featherM : Math.min(CONTACT_SHADE.under.reachMaxM, CONTACT_SHADE.under.reachPerOut * t.out);
      const zr = (sun ? [t.z - reach, t.z - reach + CONTACT_SHADE.crownSun.featherM, t.z] : [t.z - reach, t.z]).map(z => Math.max(q.z0, Math.min(q.z1, z)));
      // Hard sides: the 5 cm soft sides tripled the patch for a fade nobody sees at riding distance.
      const ar = [t.a0, t.a1].map(a => Math.max(qa0, Math.min(qa1, a)));
      const zs = zr.filter((z, j) => j === 0 || z - zr[j - 1] > 1e-4), as = ar.filter((a, j) => j === 0 || a - ar[j - 1] > 1e-4);
      if (zs.length < 2 || as.length < 2) continue;
      const d: ContactDecal = { a: [], z: [], ao: [], tris: [], off: DECAL_OFF_M + DECAL_STEP_M * i };
      for (const z of zs) for (const a of as) { d.a.push(a); d.z.push(z); d.ao.push(shadeAt([t], a, z, light)); }
      const w = as.length;
      for (let r = 0; r + 1 < zs.length; r++) for (let c = 0; c + 1 < w; c++) {
        const B = r * w + c, T = B + w;
        d.tris.push(B, B + 1, T + 1, B, T + 1, T);
      }
      if (d.ao.some(v => v < 0.999)) decals.push(d);
    }
  }
  return crown || grid || decals.length ? { crown, grid, decals } : null;
}

/** Carry the observed repeating subtype along its admitted street, across physical Pand boundaries. */
function compoundDirection(b:MeshBuilding,e:Edge,origin:Origin):1|-1 {
  const profile=b.streetAppearance?.profiles.find(p=>p.id===b.recipe?.profileId);
  if(!profile)return 1;
  const [a,c]=profile.segment,kx=111320*Math.cos(origin.lat*Math.PI/180);
  const dx=(c[0]-a[0])*kx,dy=(c[1]-a[1])*110540;
  return (e.x1-e.x0)*dx+(e.y1-e.y0)*dy<0?-1:1;
}

/** Crop glass from the active atlas, while shared geometry owns white frames and transoms. */
/** Coupled zones and their cut access belong to ordinary wall LOD, including textures. */
function compoundTriangles(plan:CompoundFrontagePlan,e:Edge,b:MeshBuilding):SignTri[] {
  const openings=recipeBayOpenings(b.id,b.recipe!,'photo');
  const upper=openings.upper,width=upper.widths?.[0]??upper.width,axis=upper.axes[0];
  const ux=(e.x1-e.x0)/e.len,uy=(e.y1-e.y0)/e.len;
  const world=([a,o,z]:number[]):[number,number,number]=>[e.x0+ux*a+e.nx*o,e.y0+uy*a+e.ny*o,z];
  const frame=b.recipe!.frameHex??'#e5e5d8';
  return plan.quads.flatMap(q=>{
    const door=q.part==='access-door',glass=q.role==='glass';
    // The stock school cell has six-over-six muntins: the former -.21..-.13
    // crop included the first vertical bar. This narrower interior retains the
    // painted glass gradient, with room for filtering at both atlas resolutions.
    // Access geometry owns the rectangular head; sample only the relief leaf,
    // below doorAt's fanlight and above the school floor band painted over its
    // lower leaf. The complete upper relief panel supplies the dark leaf detail.
    const rect=door
      ?[openings.door.axis-openings.door.width/2+14/520,openings.door.top-148/340,openings.door.width-28/520,66/340]
      :glass?[axis-width*.24,upper.sill+(upper.head-upper.sill)*.10,width*.02,(upper.head-upper.sill)*.09]:[.5,.5,0,0];
    const p=q.points.map(world),uv=q.uv.map(([u,v],i):[number,number]=>q.role==='wall'&&q.part==='shaft-body'?[q.points[i][0]/5,q.points[i][2]/3]:[rect[0]+rect[2]*u,rect[1]+rect[3]*v]);
    const n:[number,number,number]=[ux*q.normal[0]+e.nx*q.normal[1],uy*q.normal[0]+e.ny*q.normal[1],q.normal[2]];
    return [[0,1,2],[0,2,3]].map(ids=>{
      const ab=p[ids[1]].map((v,i)=>v-p[ids[0]][i]),ac=p[ids[2]].map((v,i)=>v-p[ids[0]][i]);
      const cross=[ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]];
      if(cross.reduce((sum,v,i)=>sum+v*n[i],0)<0)ids=[ids[0],ids[2],ids[1]];
      return {p:ids.map(i=>p[i]),uv:ids.map(i=>uv[i]),n,
        layer:door?b.layers!.door:glass?b.layers!.upper:q.role==='wall'?b.plainLayer!:b.lid!.flatLayer,
        hex:door?'#35413d':glass?'#ffffff':q.role==='wall'?b.wallHex:q.role==='cap'?'#454b49':frame,accentHex:door?'#35413d':frame};
    });
  });
}

/** Regular source tiers share the audited quiet glazing/dark leaf crop, while
 * physical frames own pane subdivisions and pale stone remains a solid role. */
function regularCanalTriangles(plan:RegularCanalFrontagePlan|RepeatedTerraceFrontagePlan,e:Edge,b:MeshBuilding):SignTri[] {
  const openings=recipeBayOpenings(b.id,b.recipe!,'photo');
  const upper=openings.upper,width=upper.widths?.[0]??upper.width,axis=upper.axes[0];
  const ux=(e.x1-e.x0)/e.len,uy=(e.y1-e.y0)/e.len;
  const world=([a,o,z]:number[]):[number,number,number]=>[e.x0+ux*a+e.nx*o,e.y0+uy*a+e.ny*o,z];
  const frame=b.recipe!.frameHex??'#e5e5d8';
  return plan.quads.flatMap(q=>{
    const door=q.role==='door'||q.role==='door-panel',glass=q.role==='glass';
    const rect=door?[openings.door.axis-openings.door.width/2+14/520,openings.door.top-148/340,openings.door.width-28/520,66/340]
      :glass?[axis-width*.24,upper.sill+(upper.head-upper.sill)*.10,width*.02,(upper.head-upper.sill)*.09]:[.5,.5,0,0];
    if(q.role==='door-panel'){
      // Sample quiet timber, away from doorAt's handle/frame/head glyphs.
      rect[0]=openings.door.axis-openings.door.width*.18;
      rect[1]=openings.door.top-130/340;rect[2]=openings.door.width*.08;rect[3]=12/340;
    }
    const p=q.points.map(world),uv=q.uv.map(([u,v],i):[number,number]=>q.role==='wall'?[q.points[i][0]/5,q.points[i][2]/3]:[rect[0]+rect[2]*u,rect[1]+rect[3]*v]);
    const n:[number,number,number]=[ux*q.normal[0]+e.nx*q.normal[1],uy*q.normal[0]+e.ny*q.normal[1],q.normal[2]];
    return [[0,1,2],[0,2,3]].map(ids=>{
      const ab=p[ids[1]].map((v,i)=>v-p[ids[0]][i]),ac=p[ids[2]].map((v,i)=>v-p[ids[0]][i]);
      const cross=[ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]];
      if(cross.reduce((sum,v,i)=>sum+v*n[i],0)<0)ids=[ids[0],ids[2],ids[1]];
      const colour=q.role==='sash'?(b.recipe!.sashHex??'#244c3d'):q.part==='string-course'||q.part==='segmental-lintel'?(b.recipe!.courseHex??frame):undefined;
      return {p:ids.map(i=>p[i]),uv:ids.map(i=>uv[i]),n,
        layer:door?b.layers!.door:glass?b.layers!.upper:q.role==='wall'?b.plainLayer!:b.lid!.flatLayer,
        hex:colour??(door?(q.role==='door-panel'?'#526057':'#35413d'):glass?'#ffffff':q.role==='wall'?b.wallHex:q.role==='rail'?'#35413d':q.role==='door-hardware'?'#b5b49f':frame),
        accentHex:door?(q.role==='door-panel'?'#526057':'#35413d'):frame,
        lit:!!b.recipe!.repeatedTerraceFrontage&&(q.role==='frame'||q.role==='stone'||q.role==='glass')};
    });
  });
}

/**
 * A chunk for landmark kits: pre-built triangles per part, with the layer chosen
 * by material kind (bare wall, flat colour, roof tiles) and the colour per
 * triangle. One range per part id, so a part can be hidden with the answer.
 */
export function buildKitChunk(input: readonly KitPartGeometry[], layers: { plain: number; flat: number; slope: number; fatihMasonry?: number }, merge = true): Chunk {
  // One range per part id, however many kits draw on it (NEMO's body trim and its deck forms, ffe14c15): the browser
  // keys ranges by id, so a second range of an id shadowed the first, whose triangles then never hid. `merge` false
  // (`?kitMerge=0`, landmarkKits.ts kitMergeOn): one range per entry, as before.
  const parts = merge ? mergeKitParts(input) : input;
  let tris = 0;
  for (const part of parts) tris += part.tris.length;
  const vertexCount = tris * 3;
  const positions = new Float32Array(vertexCount * 3), uvs = new Float32Array(vertexCount * 2);
  const layerArr = new Uint8Array(vertexCount), tints = new Uint8Array(vertexCount * 4), accents = new Uint8Array(vertexCount * 4).fill(255);
  const indices = new Uint32Array(vertexCount);
  const ranges: VertexRange[] = [];
  let v = 0;
  for (const part of parts) {
    if (!part.tris.length) continue;
    const start = v;
    for (const t of part.tris) {
      const [r, g, b] = parseHex(t.hex);
      const shade = bakedFaceShade(t.n);
      for (let k = 0; k < 3; k++) {
        positions[v * 3] = t.p[k][0]; positions[v * 3 + 1] = t.p[k][1]; positions[v * 3 + 2] = t.p[k][2];
        uvs[v * 2] = t.uv[k][0]; uvs[v * 2 + 1] = t.uv[k][1];
        layerArr[v] = part.id === 'NL.IMBAG.Pand.0363100012167944' && t.layer === 'plain' && layers.fatihMasonry !== undefined ? layers.fatihMasonry : layers[t.layer];
        tints[v * 4] = r; tints[v * 4 + 1] = g; tints[v * 4 + 2] = b; tints[v * 4 + 3] = shade * 255;
        if (t.boards) { accents[v * 4] = BOARDS_ACCENT[0]; accents[v * 4 + 1] = boardingGreen(t.boards); accents[v * 4 + 2] = BOARDS_ACCENT[2]; }
        indices[v] = v; v++;
      }
    }
    ranges.push({ id: part.id, start, count: v - start });
  }
  return { positions, uvs, layers: layerArr, tints, accents, indices, ranges, vertexCount, quadCount: Math.ceil(tris / 2), wallCount: 0, buildingCount: ranges.length, kinds: { kit: tris } };
}

/** `parts` with every id's triangles in one entry, in the order each id first appears (buildKitChunk). */
export function mergeKitParts(parts: readonly KitPartGeometry[]): KitPartGeometry[] {
  const byId = new Map<string, KitPartGeometry>();
  for (const part of parts) {
    const held = byId.get(part.id);
    if (held) held.tris.push(...part.tris);
    else byId.set(part.id, { ...part, tris: [...part.tris] });
  }
  return [...byId.values()];
}

