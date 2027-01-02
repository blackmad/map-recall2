import { photoPandOf } from './shopPhotoFronts.js';
import { withRoofParts } from './roofPartsMesh.js';
import { roofPartsOn } from './roofParts.js';
import { lowJutsOf, withLowJuts } from './lowJuts/draw.js';
import { cutLowJuts } from './lowJuts/table.js';
import { towersOnWalls } from './towerPodium.js';
import { tradeScheme } from './tradeSchemes.js';
import { chainUnitsOn } from './chainFrontOnce.js';
import { smoothJaggedPolygons } from './jaggedCurves.js';
import { cutFrontStepsPolygons, STEPS_BUILT_BEFORE, STEPS_STREET_M } from './frontSteps.js';
import { STEP_BUILT_BEFORE, straightenJoggedPolygons } from './joggedFronts.js';
import { HOME_PORCHES, type HomePorch } from './homeDoors.js';
import { hotelPlainSkips } from './hotelFront.js';
import { PAINTED_TEMPLATE, paintedShopColour, paintedShopsOn } from './paintedShops.js';
import { specRoomsOn, type SpecGlassStamp } from './specRooms.js';
import { specFitOn } from './storefrontSpecFit.js';
import { groundFloorOf, groundFloorOn } from './groundFloor/extract.js';
import { paintedFrontWall } from './look/paintedFrontsWall.ts';
import { BLOCK_RUN_ACCENT, hostPuiOn, shopHostOn } from './groundFloor/synth.js';
import { unitNameKey, unitsNotRowedElsewhere, type RowAt } from './groundFloor/unitClear.js';
import { logoFor, retailLogoLayer } from './retailLogos.js';
import { CHAIN_LOGO_BASE, GOODS_BASE, TYPE_BASE, VARIETY_BASE, goods2Base, retailBrandOn, retailRealOn, shopRoomBase } from './retailPages.js';
import { retailIndie2On } from './retailIndie2.js';
import { SHOP_BOARD } from './retailR3.js';
import { farFrontsOn } from './farFronts.js';
import { shopBoardOf } from './retailShopBoard.js';
import { chainFrontParts } from './retailChainLook.js';
import { shopVarietyOn } from './shopVariety.js';
import { BRAND_STYLES } from './retailBrandStyles.js';
import { RETAIL_CHAINS, chainOfWord, chainOwnFront, unitChainKey } from './retailChains.js';
import { chainLogo } from './retailChainLogos.js';
import {envelopeFootprintFingerprint} from './surveyedBuildingEnvelope.js';
import { structurePriorOn, STRUCTURE_PRIOR_TABLE } from './houseSpec/structurePrior.js';
import type { StoopIntent } from './buildingRecipe/stoop.ts';
import type {SurveyedMeshBinding} from './surveyedEnvelopeMeshBinding.js';
// Streamed building features -> mesh buildings -> a chunk, for the three.js building layer.
// CPU only (no DOM), so it runs in the chunk worker as well as on the main thread.

import type { ChunkHostOpeningConfig } from './hostWallOpenings.js';
import { CELL_LAYER_COUNT, STYLE_DIMS, cellLayer } from './facadeCells.js';
import { ROOF_CELL_M } from './roofCells.js';
import { designUnitOf } from './designUnits/drawProps.js';
import { planOnOutline, replanTerraceRoof, roofPlanForFeature, roofTrianglesForOutline, roofTrianglesForOutlineUncut, type RoofDims, type RoofPlan } from './roofMesh.js';
import { sourceVisualRoof } from './sourceVisualRoof.js';
import { BAY_LAYER_COUNT, BAY_STYLES, FATIH_MASONRY_LAYER, bayLayer, bayLookFor, bayPreset } from './bayLook.js';
import { ROW_FRONT_EXTRAS, rowFrontShopHex, type RowHeadsDraw, type RowGlazingDraw, type RowGroundWallDraw, type RowBasementDraw, type RowWarehouseBayDraw } from './houseLine/rowFront.js';
import { segmentPoolDraw, wallVarietyOn } from './look/measuredWallPool.js';
import { wallRunsOn } from './look/wallFamilies.js';
import { unifyComplexWalls, type ComplexPart } from './look/wallRows.js';
import { runDesignOf, runHouseSeedOf } from './look/runDesign.js';
import { paletteFor } from './bayTextures.js';
import { statedWindowsOfProps, C19_CORRECTED } from './look/c19Windows.js';
import { SPEC_SHOP_KIND } from './houseSpec/decorate.js';
import { fieldsDraw, ownFields, specFieldsOn, type RouteAFields } from './houseSpec/routeAFields.js';
import { PERIOD_WALLS, BARE_WALL_HEX, DEFAULT_FACADE_WALL_HEX, DEFAULT_SHOP_SIGN_HEX, FLAT_ROOF_GREYS, LOOK_VARIANTS, ROOF_SLOT_TONES, hexToRgb, roofTone, type BuildingLook } from './look/palette.js';
import { decodeFurniture, MIN_CONFIDENCE, roofSlotHex } from './roofs/roofSlots.js';
import { furnitureOnOutline } from './roofs/roofFurniture.js';
import { FLAT_LID_EXPOSURE, flatRoofPriorHex, flatRoofToneEnabled, lowConfidenceReading, mappedTowardPrior, roofStampConfident, scaleHex } from './roofs/flatRoofTone.js';
import { BOX_MIN_M2, LIP_MIN_M2, flatRoofSurfaceEnabled, flatRoofSurfaceLayer } from './roofs/flatRoofSurface.js';
import { isRoofSlot } from './roofs/roofFacts.js';
import { largeTierSystem, plinthHex } from './largeBuildingTier.js';
import type { Look, ShopKind } from './bayTextures.js';
import { isGrandHome } from './look/grandHomes.js';
import { alignedShellRowsOn, buildChunk, lookVariant, wallTopHeightM, type Chunk, type ChunkOptions, type MeshBuilding } from './threeBuildingMesh.js';
import { FACADE_STYLES, footprintAreaM2, type FacadeStyle } from './genericFacades.js';
import { profilesNearBuilding } from './streetFacadeRendering.js';
import { bayVariantOpenings, proceduralOpenings } from './facadeOpenings.js';
import type { StreetAppearanceProfile } from './streetAppearance.js';
import { SUPERMARKET_CHAINS, type RedLightRow } from './shopfronts.js';
import { appendAllotmentHouses, isAllotmentHouse } from './allotmentHouses.js';
import { SHED_LID_HEX, eavesOf, isGardenShed, isHolidayCabin, isStreetShed, ringAreaM2, shedHeightM, shedWallHex, mappedWallHex, streetAnnexOn, streetAnnexParent, wallMeasured } from './gardenSheds.js';
import { MODERN_STYLE, postwarBrickColour } from './modernFacades.js';
import { asShopKiosk, shopKioskIds, shopKioskOn } from './shopKiosk.js';
import { asUtilityKiosk, kioskIds, kioskTriangles, utilityKioskOn } from './utilityKiosk.js';
import { SegmentGrid, streetDistance } from './streetFronts.js';
import { frontWall } from './look/frontWalls.js';
import { prewarWall } from './look/prewarWalls.js';
import { postwarWall } from './look/postwarWalls.js';
import { annexesOn, annexHostOf, houseNear } from './look/annexes.js';
import { archRoomsOn, archUnitOf, archUnitRing } from './archUnits.js';
import { VIADUCT_FRONT_HEX, viaductFrontsOf } from './viaductFronts.js';
import { fromLocal, toLocal } from './ownGround/groundStore.js';
import { ccwRing, gardenRoomDesign, gardenRoomGlassHex, gardenRoomLidHex, gardenRoomRule, gardenRoomTriangles, glassEdge, mainHouse, nearestStreetPoint, partyWalls, HOUSE_REACH_M, type Neighbour, type Pt } from './gardenRooms.js';
import { GARDEN_ROOM_TONES } from './look/palette.js';
import { buurtProfileAt } from './buurtProfiles/data.js';
import { SETBACK_CLADDING_HEX, SETBACK_INSET_M, SETBACK_STOREY_M, insetRing } from './contemporaryFamily.js';
import { deckFloorM, isPassageDeck } from './passageFloors.js';
import { wholeWindowsOn } from './partyWallStoreys.js';
import { postwarStoreys } from './look/postwarWindows.js';
import { parseReadEnd } from './postwarKit/endWalls.js';
import { parseReadStreet, postwarStreetsOn } from './postwarKit/readStreet.js';
import { DECK, levelRunBands, longestWallM, postwarFrontFor, postwarFrontIds, postwarFrontsOn, withClosedGround } from './postwarKit/fronts.js';
import { profileWallBeatsMaterial, storeyScaleOf } from './buurtProfiles/profiles.js';
import { levelWallHex } from './look/paletteLevel.js';
import { officeFront } from './industrial/officeFronts.js';
import { fitWallHex } from './look/wallFit.js';
import { heldBrickWall } from './houseSpec/wallColour.js';
import { periodWallList } from './look/brickLift.js';
import { hashSeed } from './wallBays.js';
import { UTILITY, industrialKitEnabled, industrialMeshSpec, industrialWallHex } from './industrial/industrialKit.js';
import { isRoofSlab, ROOF_SLAB_HEX } from './roofSlab.js';
import { readHallLook } from './industrial/hallLook.js';
import { applyGlazing, glazingOf } from './glassParts.js';
import { applyHouthavensCommercial, houthavensCommercialEnabled, shouldUseHouthavensCommercial } from './houthavensCommercial.js';
import { pavilionFrontOf } from './pavilionFronts.js';
import { CHAIN_TEMPLATES, REAL_ONLY_TEMPLATES, RETAIL_HELD, RETAIL_TEMPLATES, TEMPLATE_LOOKS, realAccepted, retailGroundOn, type RetailTemplate } from './retailTemplates.js';
import { frontBoardHex, retailNotesOn } from './retailNotes.js';
import { SHOP_RUN_EXEMPT, shopRunOn } from './shopRun.js';
import { paintOverGuess } from './retailPuiPaint.js';
import { terraceSeedOf, withTerraceSeeds } from './terraceRows.js';
import { kitRoofEdge, lipMinAreaM2 } from './roofs/roofEdge.js';
import { bikeFromCode } from './retailBikes.js';
import { isBikeRoom } from './bikeRoom.js';
import { postwarExtraIds, type PostwarKit } from './postwarKit/kit.js';
import { handReadWall } from './buurtProfiles/modernPandWalls.js';
import { pandAreaOf, pandAtOf, wholePandId } from './splitPands.js';

/** The Building look: photo for every player (look/palette.ts, #405). */
import { bendChunk, builtAsOne, crookedAmount, crookedHouses, type Crooked, type OldHouse } from './crooked/crooked.js';
export type { BuildingLook };
/**
 * The shopfront the decorator stamped (`shopKind`, or `shopQuiet` for none); undefined without the extract. Undefined
 * draws NO shop: the old random third (hashShop, bayLook's hash draw) put shops on warehouses (shopGate.ts, 2026-11-10).
 */
const shopfrontOf = (p: Record<string, unknown>): ShopKind | 'quiet' | undefined => {
  const kind = shopfrontKindOf(p);
  // Lane 1 step e (rowFront flag): a front record's shop is the plain shop window, no awning, terrace or produce.
  return typeof p.rowFront === 'string' && kind && kind !== 'quiet' ? 'shopWindow' : kind;
};
const shopfrontKindOf = (p: Record<string, unknown>): ShopKind | 'quiet' | undefined =>
  // A HouseSpec's stated ground storey (houseSpec/decorate.ts `specShop`, lane H11) outranks the OSM-based extract: a quiet
  // front drops the extract's shop, a shop keeps the extract's kind or draws the plain shop window. Absent = as before.
  p.specShop === false ? 'quiet' : typeof p.shopKind === 'string' ? p.shopKind as ShopKind : p.specShop === true ? SPEC_SHOP_KIND : p.shopQuiet ? 'quiet' : undefined;
/** The texture set a look draws from (look/palette.ts `LOOK_VARIANTS`). */
export type Feature = { type: 'Feature'; properties: Record<string, unknown>; geometry: unknown };
/** One fixed origin for the whole city: float32 metres stay sub-millimetre within 10 km. */
export const ORIGIN = { lng: 4.9, lat: 52.37 };

export const asPolygons = (geometry: unknown): number[][][][] => {
  const g = geometry as { type?: string; coordinates?: unknown } | null;
  if (!g || !g.coordinates) return [];
  return g.type === 'Polygon' ? [g.coordinates as number[][][]] : g.type === 'MultiPolygon' ? g.coordinates as number[][][][] : [];
};

const roofHexFor = (look: BuildingLook, plan: RoofPlan) => roofTone(look, plan.material, plan.tone);

/** The roof-facts stamp (roofs/roofFacts.ts) as a display colour, texture cell and measured furniture; null without one. */
function measuredRoofOf(p: Record<string, unknown>, look: BuildingLook): { hex: string; cell: 'tile' | 'slate' | 'flat'; furniture?: MeshBuilding['measuredRoof'] } | null {
  // A low-confidence stamp (sidecar at --min-confidence=0.2) only biases the flat-roof prior (applyFlatRoof).
  if (!isRoofSlot(p.roofSlot) || !roofStampConfident(p, MIN_CONFIDENCE)) return null;
  const rgb = typeof p.roofMeasured === 'string' && /^#[0-9a-f]{6}$/i.test(p.roofMeasured) ? hexToRgb(p.roofMeasured) : null;
  const base = roofSlotHex(p.roofSlot, rgb), hex = base;
  const encoded = typeof p.roofFurniture === 'string' && p.roofFurniture ? p.roofFurniture.split(',').map(Number) : [];
  const furniture = encoded.length || p.roofTerrace ? { furniture: decodeFurniture(encoded), terrace: p.roofTerrace === true } : undefined;
  return { hex, cell: ROOF_SLOT_TONES[p.roofSlot].cell, furniture };
}

/**
 * Lane R5-E (#265): an unmeasured, unmapped flat roof takes its build-year band's prior (`?flatRoofTone=0` keeps the
 * hashed slot base), and a flat lid gets its own surface layer, a parapet lip from LIP_MIN_M2 and a generic roof box
 * from BOX_MIN_M2 without measured furniture (`?flatRoofSurface=0` keeps the shared flat cell and nothing on top).
 */
function applyFlatRoof(building: MeshBuilding, p: Record<string, unknown>, look: BuildingLook, id: string, measured: ReturnType<typeof measuredRoofOf>, mapped: boolean, cells: BuildingLook, areaM2: number): void {
  if (!building.lid) return;
  if (flatRoofToneEnabled()) {
    const year = p.constructionYear === null || p.constructionYear === undefined || !Number.isFinite(Number(p.constructionYear)) ? null : Number(p.constructionYear);
    const prior = flatRoofPriorHex(id, year, measured ? null : lowConfidenceReading(p, MIN_CONFIDENCE), MIN_CONFIDENCE);
    const priorHex = prior;
    let hex = building.lid.hex;
    if (!measured && !mapped) hex = priorHex;
    else if (!measured && mapped) hex = mappedTowardPrior(hex, priorHex);
    // The lid's render gain (1.135 at U1) is a look-cells figure.
    hex = scaleHex(hex, FLAT_LID_EXPOSURE);
    building.lid = { ...building.lid, hex };
  }
  if (!flatRoofSurfaceEnabled()) return;
  const surfaceLayer = flatRoofSurfaceLayer();
  if (surfaceLayer !== null) building.lid = { ...building.lid, surfaceLayer };
  // A design-unit member or stated warehouse row sits behind its cornice/gable with no guessed generic roof box.
  const noRoofBox = !!designUnitOf(p) || !!(p.rowDress as { warehouseBays?: unknown[] } | undefined)?.warehouseBays?.length;
  building.flatRoof = { lip: areaM2 >= lipMinAreaM2(LIP_MIN_M2) && !noRoofBox, box: areaM2 >= BOX_MIN_M2 && !building.measuredRoof?.furniture.length && !noRoofBox, areaM2 };
}

/**
 * The large-building tier (largeBuildingTier.ts): a civic facade system from the shared cells,
 * civic storey heights, one entrance per street run, a parapet band, no shopfront guesses.
 */
function applyLargeTier(building: MeshBuilding, p: Record<string, unknown>, look: BuildingLook, id: string): NonNullable<MeshBuilding['shopRun']>['quiet'] | undefined {
  let quiet: NonNullable<MeshBuilding['shopRun']>['quiet'] | undefined;
  const wall = typeof p.largeTierWall === 'string' ? p.largeTierWall : building.wallHex;
  const archetype = (['c19', 'school', 'modern'] as const).find(a => a === p.largeTier) ?? 'modern';
  const system = largeTierSystem(id, archetype, wall, Number(p.height) || building.heightM);
  const set = look;
  const nominal = STYLE_DIMS[system.layout];
  const bayLook = set as Look;
  building.style = system.layout;
  // A real shop in the building (shopfronts extract) keeps its shop windows; otherwise a ground floor of windows.
  const front = shopfrontOf(p);
  const shopCell = !system.tuned && front && front !== 'quiet' ? front : system.groundShop;
  const ground = shopCell ? bayLayer(system.archetype, 0, shopCell) : bayLayer(system.archetype, system.style, 'ground');
  building.layers = { upper: bayLayer(system.archetype, system.style, 'upper'), ground, door: bayLayer(system.archetype, system.style, 'groundDoor') };
  building.plainLayer = bayLayer(system.archetype, system.style, 'plain');
  building.openings = bayVariantOpenings({ archetype: system.archetype, kind: 'upper', ...bayPreset(system.archetype, system.style) }, bayLook);
  // Lane C: a repainted shared cell keeps the zeros openings for the extras that are not window trim (Openings.zeros).
  const zerosPreset = BAY_STYLES[system.archetype][system.style];
  if (zerosPreset && zerosPreset !== bayPreset(system.archetype, system.style)) building.openings = { ...building.openings, zeros: bayVariantOpenings({ archetype: system.archetype, kind: 'upper', ...zerosPreset }, bayLook) };
  building.accentHex = paletteFor(id, system.archetype, bayLook).accent;
  building.wallHex = wall;
  // A darker plinth under the window grid (the shop paint keeps its own colour).
  building.groundHex = shopCell ? undefined : plinthHex(wall);
  // Lane shop-band-ground (`?shopRun=1`): a real shop's runs that hold no shop draw the ground of windows.
  if (shopCell && shopCell !== system.groundShop) quiet = { ground: bayLayer(system.archetype, system.style, 'ground'), groundHex: plinthHex(wall), accentHex: building.accentHex };
  building.shop = false;
  building.layoutScale = { bay: system.bayM / nominal.bay, storey: system.storeyM / nominal.storey, ground: system.groundM / nominal.ground, doorEvery: 1000 };
  building.parapetM = system.parapetM;
  return quiet;
}

/** House rows: a feature's `rowDress` (houseLine/rowFront.ts rowDressOf), validated. */
type RowSide = 'left' | 'right' | 'centre';
const rowSideOf = (v: unknown): RowSide | null => v === 'left' || v === 'right' || v === 'centre' ? v : null;
function rowDressOf(v: unknown): { omitExtras?: string[]; cornice?: string; corniceDress?: import('./houseSpec/row/types.js').RowCorniceDress; heads?: RowHeadsDraw[]; extras?: string[]; stoop?: { side: RowSide; steps?: false; form?: 'straight' | 'side' | 'double'; railing?: true; doorcase?: import('./houseSpec/row/types.js').RowDoorcase }; door?: { side: RowSide; index?: number; bays?: number; doorcase?: import('./houseSpec/row/types.js').RowDoorcase }; balcony?: { storeys: number[]; axis: 'centre' | 'all' }; erker?: { storeys: number[]; kind: 'box' | 'canted'; roofBalcony?: true; width?: 'full'; side?: 'left' | 'right' }; windowShare?: number; mullionShare?: number; glazing?: RowGlazingDraw; floorsM?: number[]; groundWalls?: RowGroundWallDraw[]; basements?: RowBasementDraw[]; warehouseBays?: RowWarehouseBayDraw[]; shopFront?: { frameHex: string; side: RowSide } } | null {
  if (!v || typeof v !== 'object') return null;
  const ws = (v as { windowShare?: unknown }).windowShare, windowShare = typeof ws === 'number' && ws > 0.3 && ws < 0.95 ? { windowShare: ws } : {};
  const ms = (v as { mullionShare?: unknown }).mullionShare, mullionShare = typeof ms === 'number' && ms > 0 && ms < 0.6 ? { mullionShare: ms } : {};
  const d = v as { cornice?: unknown; heads?: unknown; extras?: unknown; stoop?: { side?: unknown }; door?: { side?: unknown; index?: unknown; bays?: unknown }; balcony?: { storeys?: unknown; axis?: unknown } };
  const doorcaseOf = (dc: { material?: unknown; top?: unknown; fanlight?: unknown; door?: unknown } | undefined) => dc && (dc.material === 'stone' || dc.material === 'timber') ? { doorcase: { material: dc.material as 'stone' | 'timber', ...(dc.top === 'entablature' || dc.top === 'pediment' || dc.top === 'segmental' ? { top: dc.top as 'entablature' | 'pediment' | 'segmental' } : {}), ...(dc.fanlight === false || dc.fanlight === 'diamond' || dc.fanlight === 'oval' || dc.fanlight === 'oval-spoked' ? { fanlight: dc.fanlight as false | 'diamond' | 'oval' | 'oval-spoked' } : {}), ...((dc as { span?: unknown }).span === 'ground' || (dc as { span?: unknown }).span === 'frame' ? { span: (dc as { span: 'ground' | 'frame' }).span } : {}), ...(typeof (dc as { entresol?: unknown }).entresol === 'number' ? { entresol: (dc as { entresol: number }).entresol } : {}), ...((dc as { tiers?: unknown }).tiers === 2 ? { tiers: 2 as const } : {}), ...(dc.door === 'black' || (typeof dc.door === 'string' && /^#[0-9a-f]{6}$/i.test(dc.door)) ? { door: dc.door as string } : {}) } } : {};
  const doorSide = rowSideOf(d.door?.side), door = doorSide ? { side: doorSide, ...(typeof d.door?.index === 'number' && typeof d.door?.bays === 'number' && d.door.bays > 0 ? { index: d.door.index, bays: d.door.bays } : {}), ...doorcaseOf((d.door as { doorcase?: { material?: unknown } } | undefined)?.doorcase) } : null;
  // A stated erker (lane R round 24): its rows, plan and roof balcony; malformed or absent, none.
  const er = (v as { erker?: { storeys?: unknown; kind?: unknown; roofBalcony?: unknown; width?: unknown; side?: unknown } }).erker;
  const erker = er && Array.isArray(er.storeys) && er.storeys.length && er.storeys.every(k => Number.isInteger(k) && (k as number) >= 0) ? { storeys: er.storeys as number[], kind: er.kind === 'canted' ? 'canted' as const : 'box' as const, ...(er.roofBalcony === true ? { roofBalcony: true as const } : {}), ...(er.width === 'full' ? { width: 'full' as const } : {}), ...(er.side === 'left' || er.side === 'right' ? { side: er.side as 'left' | 'right' } : {}) } : null;
  const balcony = d.balcony && Array.isArray(d.balcony.storeys) && d.balcony.storeys.every(k => typeof k === 'number') ? { storeys: d.balcony.storeys as number[], axis: d.balcony.axis === 'all' ? 'all' as const : 'centre' as const } : null;
  const sf = (v as { shopFront?: { frameHex?: unknown; side?: unknown } }).shopFront, sfSide = rowSideOf(sf?.side);
  const shopFront = sf && typeof sf.frameHex === 'string' && /^#[0-9a-f]{6}$/i.test(sf.frameHex) && sfSide ? { shopFront: { frameHex: sf.frameHex, side: sfSide } } : {};
  const gz = (v as { glazing?: { kind?: unknown; frameM?: unknown; barM?: unknown; panes?: unknown } }).glazing;
  const glazing = gz && typeof gz.kind === 'string' && typeof gz.frameM === 'number' && typeof gz.barM === 'number' ? { glazing: { kind: gz.kind, frameM: gz.frameM, barM: gz.barM, ...(typeof gz.panes === 'number' ? { panes: gz.panes } : {}) } } : {};
  const fl = (v as { floorsM?: unknown }).floorsM, floorsM = Array.isArray(fl) && fl.length && fl.every(x => typeof x === 'number' && Number.isFinite(x)) ? { floorsM: fl as number[] } : {};
  // Stated basement fronts (row-basement), each validated.
  const bs = (v as { basements?: unknown }).basements, basements = Array.isArray(bs) ? (bs as RowBasementDraw[]).filter(b => b && Number.isFinite(b.a0) && Number.isFinite(b.a1) && typeof b.hex === 'string' && /^#[0-9a-f]{6}$/i.test(b.hex)).map(b => ({ a0: b.a0, a1: b.a1, hex: b.hex, head: b.head === 'segmental' ? 'segmental' as const : 'round' as const, doors: Array.isArray(b.doors) ? b.doors.filter(d => Array.isArray(d) && d.length === 2 && d.every(Number.isFinite)).map(d => [d[0], d[1]] as [number, number]) : [] })) : [];
  // Stated warehouse loading-door bays (row-warehouse-bay), each validated.
  const hexOk = (s: unknown) => typeof s === 'string' && /^#[0-9a-f]{6}$/i.test(s) ? s.toLowerCase() : undefined;
  const wbs = (v as { warehouseBays?: unknown }).warehouseBays, warehouseBays = Array.isArray(wbs) ? (wbs as RowWarehouseBayDraw[]).filter(w => w && Number.isFinite(w.a0) && Number.isFinite(w.a1) && w.a1 > w.a0).map(w => ({
    a0: w.a0, a1: w.a1,
    ...(hexOk(w.shutterHex) ? { shutterHex: hexOk(w.shutterHex) } : {}),
    ...(w.groundShutters === false ? { groundShutters: false } : {}),
    ...(Array.isArray(w.shutterStoreys) && w.shutterStoreys.every(k => Number.isInteger(k) && k >= 0) ? { shutterStoreys: w.shutterStoreys } : {}),
    ...(w.quoins === true ? { quoins: true as const } : {}),
    ...(w.archedImposts === true ? { archedImposts: true as const } : {}),
    ...(w.hoist === true ? { hoist: true as const } : {}),
    ...(typeof w.sideBays === 'number' && Number.isInteger(w.sideBays) && w.sideBays >= 0 && w.sideBays <= 4 ? { sideBays: w.sideBays } : {}),
    ...(hexOk(w.groundDoorHex) ? { groundDoorHex: hexOk(w.groundDoorHex) } : {}),
    ...(hexOk(w.frameHex) ? { frameHex: hexOk(w.frameHex) } : {}),
    ...(hexOk(w.sideFrameHex) ? { sideFrameHex: hexOk(w.sideFrameHex) } : {}),
    ...(w.sideShape === 'square' ? { sideShape: 'square' as const } : {}),
    ...(w.continuousShaft === true ? { continuousShaft: true as const } : {}),
    ...(w.variant === 'modern-split' ? { variant: 'modern-split' as const } : {}),
  })) : [];
  const gws = (v as { groundWalls?: unknown }).groundWalls, groundWalls = Array.isArray(gws) ? (gws as RowGroundWallDraw[]).filter(g => g && Number.isFinite(g.a0) && Number.isFinite(g.a1) && typeof g.hex === 'string' && /^#[0-9a-f]{6}$/i.test(g.hex)).map(g => ({ a0: g.a0, a1: g.a1, hex: g.hex, top: g.top === 'plain' || g.top === 'scrolled' ? g.top : 'ledge' as const })) : [];
  const steps = d.stoop && (d.stoop as { steps?: unknown }).steps === false ? { steps: false as const } : {};
  // The flight's form and railing as the ground states them (house rows stoops, Herengracht 130, 148).
  const sf0 = (d.stoop as { form?: unknown; railing?: unknown } | undefined), stoopForm = sf0?.form === 'straight' || sf0?.form === 'side' || sf0?.form === 'double' ? { form: sf0.form as 'straight' | 'side' | 'double' } : {};
  const stoopRail = sf0?.railing === true ? { railing: true as const } : {};
  const dc = (d.stoop as { doorcase?: { material?: unknown; top?: unknown; fanlight?: unknown } } | undefined)?.doorcase;
  const doorcase = doorcaseOf(dc);
  const side: 'left' | 'right' | 'centre' | null = d.stoop && (d.stoop.side === 'left' || d.stoop.side === 'right' || d.stoop.side === 'centre') ? d.stoop.side : null;
  const heads = Array.isArray(d.heads) ? (d.heads as RowHeadsDraw[]).filter(h => h && Number.isFinite(h.a0) && Number.isFinite(h.a1) && typeof h.dressing === 'string') : [];
  const extras = Array.isArray(d.extras) ? (d.extras as unknown[]).filter((x): x is string => typeof x === 'string') : [];
  const om = (v as { omitExtras?: unknown }).omitExtras, omitExtras = Array.isArray(om) ? om.filter((x): x is string => typeof x === 'string') : [];
  // A stated timber cornice (RowDesign.corniceDress), its parts validated one by one.
  const cd = (v as { corniceDress?: Record<string, unknown> }).corniceDress;
  const corniceDress = cd && typeof cd === 'object' ? { corniceDress: {
    ...(typeof cd.paint === 'string' && /^(#[0-9a-f]{6}|white|cream|grey)$/i.test(cd.paint) ? { paint: cd.paint } : {}),
    ...(cd.supports === 'modillions' || cd.supports === 'consoles' || cd.supports === 'dentils' || cd.supports === 'none' ? { supports: cd.supports as 'modillions' | 'consoles' | 'dentils' | 'none' } : {}),
    ...(cd.frieze === 'plain' || cd.frieze === 'attic-lights' || cd.frieze === 'panels' ? { frieze: cd.frieze as 'plain' | 'attic-lights' | 'panels' } : {}),
    ...(cd.centre === 'pediment' || cd.centre === 'segmental' || cd.centre === 'balustrade' ? { centre: cd.centre as 'pediment' | 'segmental' | 'balustrade' } : {}),
    ...(typeof cd.centreShare === 'number' && cd.centreShare > 0.1 && cd.centreShare <= 1 ? { centreShare: cd.centreShare } : {}),
  } } : {};
  const out = { ...(omitExtras.length ? { omitExtras } : {}), ...(typeof d.cornice === 'string' ? { cornice: d.cornice } : {}), ...corniceDress, ...(heads.length ? { heads } : {}), ...(extras.length ? { extras } : {}), ...(side ? { stoop: { side, ...steps, ...stoopForm, ...stoopRail, ...doorcase } } : {}), ...(door ? { door } : {}), ...(balcony ? { balcony } : {}), ...(erker ? { erker } : {}), ...windowShare, ...mullionShare, ...glazing, ...floorsM, ...(groundWalls.length ? { groundWalls } : {}), ...(basements.length ? { basements } : {}), ...(warehouseBays.length ? { warehouseBays } : {}), ...shopFront };
  return Object.keys(out).length ? out : null;
}

/** Lane WG step 2: route A's fields (houseSpec/routeAFields.ts), unless `?specFields=0`. */
const fieldsOf = (p: Record<string, unknown>): RouteAFields | undefined => (specFieldsOn() ? ownFields(specRecipeOf(p)?.fields) : undefined);
/** The window look the bay pick takes: H11's stated look (held), then route A's head (flat/segmental) and the street
 *  template's pale surround; absent fields leave it as before. */
/** House rows: the series' look (houseLine/rowFront.ts RowSeriesDraw.look), validated. */
/** House rows: the wall band a row cornice takes over the storeys (m), by cornice kind. */
const ROW_CORNICE_BAND_M: Record<string, number> = { simple: 0.35, bracketed: 0.7, heavy: 0.75, frieze: 0.45, 'attic-frieze': 0.9 };
type RowSash = 'plain' | 'transom' | 'paired-transom' | 'six-over-six';
const ROW_SASHES: readonly RowSash[] = ['plain', 'transom', 'paired-transom', 'six-over-six'];
function rowLookOf(p: Record<string, unknown>): { bays: number; year?: number | null; heightM?: number | null; seed?: string; whiteFrames?: boolean; sash?: RowSash } | null {
  const v = p.rowLook as { bays?: unknown; year?: unknown; heightM?: unknown } | undefined;
  if (!v || typeof v !== 'object' || !(Number.isInteger(v.bays) && (v.bays as number) > 0)) return null;
  const num = (x: unknown) => typeof x === 'number' && Number.isFinite(x) ? x : null;
  return { bays: v.bays as number, year: num(v.year), heightM: num(v.heightM), ...(typeof (v as { seed?: unknown }).seed === 'string' ? { seed: (v as { seed: string }).seed } : {}), ...(typeof (v as { whiteFrames?: unknown }).whiteFrames === 'boolean' ? { whiteFrames: (v as { whiteFrames: boolean }).whiteFrames } : {}), ...(ROW_SASHES.includes((v as { sash?: RowSash }).sash as RowSash) ? { sash: (v as { sash: RowSash }).sash } : {}) };
}
function specLookOf(p: Record<string, unknown>): { pale?: boolean; dark?: boolean; arch?: boolean; tall?: boolean; bays?: number; windowH?: number; painted?: boolean; sash?: RowSash; plainHead?: boolean } | undefined {
  const r = specRecipeOf(p), draw = fieldsDraw(fieldsOf(p));
  // Lane WC (`?wallFinish=1`): a spec'd render, painted or stone finish takes the painted preset's smooth cells (bayLook).
  const painted = r?.finish ? { painted: true } : {};
  const extra = { ...(draw.arch !== undefined && r?.look?.arch === undefined ? { arch: draw.arch } : {}), ...(draw.pale !== undefined && r?.look?.pale === undefined ? { pale: draw.pale } : {}) };
  // Lane 1 step e (rowFront flag, houseLine/rowFront.ts): a front record's house takes no block surrounds (the pale
  // presets' alternating masonry blocks) unless a record states them; it states none yet.
  // House rows (lane R): a series member's window look is the series' (its preset seeded by the series id); a per-pand
  // spec look (a D1 reading of this building alone) does not move it.
  if (typeof p.rowFront === 'string' && typeof p.rowSeries === 'string') {
    const windowH = Number((r as { windowH?: number } | undefined)?.windowH), rl = rowLookOf(p), perFront = rl?.bays;
    // The series' white joinery is the light-sash trait (dark: false); unstated keeps the preset's own.
    // arch: false: the painted cells keep square heads; a stated segmental or round head draws its own glass under the
    // arch (houseLine/headGrammar.ts), so an unstated preset arch never appears (Weteringschans 168096/168042 top row).
    // Stated joinery (row-sash, round 5): the record draws the window, so the preset paints no lintel blocks over it (they
    // stood over the arched glass on Herengracht 71); a stated head dressing draws its own (row-heads).
    const plainHead = !!(p.rowDress as { glazing?: unknown } | undefined)?.glazing;
    return { pale: false, arch: false, ...(plainHead ? { plainHead: true } : {}), ...(rl?.sash ? { sash: rl.sash } : {}), ...(rl?.whiteFrames !== undefined ? { dark: !rl.whiteFrames } : {}), ...(perFront ? { bays: perFront } : r?.bays ? { bays: r.bays } : {}), ...(Number.isFinite(windowH) && windowH > 0 ? { windowH } : {}) };
  }
  if (typeof p.rowFront === 'string') {
    const windowH = Number((r as { windowH?: number } | undefined)?.windowH);
    return { ...r?.look, ...extra, pale: false, ...(r?.bays ? { bays: r.bays } : {}), ...(Number.isFinite(windowH) && windowH > 0 ? { windowH } : {}), ...painted };
  }
  if (!r?.look && !Object.keys(extra).length && !r?.finish) return undefined;
  // The spec's bay count narrows the preset pool only under H11's stated look: a route A field changes its own trait, not the pool.
  return { ...r?.look, ...extra, ...(r?.look ? { bays: r?.bays } : {}), ...painted };
}
/** A HouseSpec's reads (houseSpec/decorate.ts `specRecipe`), when the decorator wrote one. */
const specRecipeOf = (p: Record<string, unknown>): NonNullable<MeshBuilding['specRecipe']> | undefined =>
  p.specRecipe && typeof p.specRecipe === 'object' && !Array.isArray(p.specRecipe) ? p.specRecipe as NonNullable<MeshBuilding['specRecipe']> : undefined;

/** The `?walls=measured` stamp (genericFacades.ts constructionYearEnricher), when present and well formed. */
/** The run stamp (`?wallRuns=1`, genericFacades.ts constructionYearEnricher from the facts tiles' `rows`/`runWalls`). */
const wallRunOf = (p: Record<string, unknown>): { seed: string; hex: string | null } | null => typeof p.wallRun === 'string' && p.wallRun
  ? { seed: p.wallRun, hex: typeof p.wallRunHex === 'string' && /^#[0-9a-f]{6}(:\d)?$/i.test(p.wallRunHex) ? p.wallRunHex : null } : null;
const periodWallOf = (p: Record<string, unknown>): string | undefined => typeof p.periodWallHex === 'string' && /^#[0-9a-f]{6}$/i.test(p.periodWallHex) ? p.periodWallHex : undefined;

/**
 * Where the measured wall pool looks for a pand's neighbours: its outer ring's vertex mean, as the pool table's points are
 * (scripts/house-specs/measured-wall-pool.ts), with the variety draw on (lane W2); the first vertex as lane W1 shipped
 * with `?wallVariety=0`.
 */
function poolPointOf(polygons: ReturnType<typeof asPolygons>, first: readonly number[] | undefined): readonly [number, number] | undefined {
  if (!first) return undefined;
  const ring = polygons[0]?.[0];
  if (!wallVarietyOn() || !ring?.length) return [first[0], first[1]];
  return [ring.reduce((s, q) => s + q[0], 0) / ring.length, ring.reduce((s, q) => s + q[1], 0) / ring.length];
}
/**
 * Batch 2 (chainFrontOnce.ts chainUnits): what a chain's unit draws, as the pand's own row draws its chain: the logo cell
 * of a chain template (ah, hema, ...), and for a chain under its type's template ('@mediamarkt', or a unit lettered with
 * the chain's exact name) its board and letter colours, its name and its logo. Before 2026-12-22 the second kind drew its
 * name in the template's plain look beside the pand's own branded row.
 */
function unitChainLook(template: string, word: string | undefined, id: string): { word?: string; logo?: UnitLogo; chain?: UnitChain } {
  const chainKey = unitChainKey(template, word), layer = retailLogoLayer(), row = chainKey ? RETAIL_CHAINS[chainKey] : undefined;
  if (!row && !(CHAIN_TEMPLATES as readonly string[]).includes(template)) return {};
  const parts = chainFrontParts(row ? chainKey : null, template, { pand: id }), cl = parts.logoKey ? chainLogo(parts.logoKey) : null;
  const logo = cl ? { rect: cl.rect, aspect: cl.aspect, page: CHAIN_LOGO_BASE + cl.page } : parts.ownBoard || parts.boardFix ? null : logoFor(template as RetailTemplate);
  const c = parts.retailChain;
  return {
    ...(row ? { word: row.word } : {}),
    ...(c ? { chain: { fascia: parts.boardFix?.fascia ?? c.fascia, letters: parts.boardFix?.letters ?? c.letters, word: c.word, ...(c.goods ? { goods: c.goods } : {}) } } : {}),
    ...(logo && layer !== null ? { logo: { layer: layer + logo.page, rect: logo.rect, aspect: logo.aspect } } : {}),
  };
}
type UnitLogo = { layer: number; rect: readonly [number, number, number, number]; aspect: number };
type UnitChain = NonNullable<NonNullable<NonNullable<MeshBuilding['retailFront']>['units']>[number]['chain']>;
/**
 * The outline a pand draws with: a round corner filed as a zigzag as its arc (jaggedCurves.ts), a flat front filed as short
 * steps, or an old house's with one small step, as one line (joggedFronts.ts), and without the stone steps before an old
 * house's door (frontSteps.ts, where the chunk's `streets` are known). Not where walls were read
 * or traced edge by edge (a street survey's `profiles` name their houses, and match them by wall), and never a corner
 * another of `pool` (the chunk's features and its context) stands on.
 */
export function drawnOutline(feature: Feature, pool: readonly Feature[], profiles: readonly StreetAppearanceProfile[] = [], streets: SegmentGrid | null = null): number[][][][] {
  const p = feature.properties, whole = asPolygons(feature.geometry), filed = cutLowJuts(whole, lowJutsOf(p, whole));
  if (p.kitWall || p.largeTier || p.frontCarrier || p.streetAppearance || p.rowFront || p.rowSeries || p.archUnit) return filed;
  if (profiles.some(s => s.buildingIds?.includes(String(p.id)) || s.frontages?.some(front => front.buildingId === p.id))) return filed;
  let near: number[][][][][] | undefined;
  const neighbours = () => near ??= neighboursOf(filed, p.id, pool);
  // A described house draws its corners as filed, but a flat front filed as short steps held no window at all.
  const year = Number(p.constructionYear), house = streets && year > 0 && year < STEPS_BUILT_BEFORE ? cutFrontStepsPolygons(filed, (a, b) => wallSeesStreet(a, b, streets), (a, b) => !builtAgainst(a, b, neighbours())) : filed;
  if (p.specRecipe) return house; // read wall by wall, on the front as it stands behind its steps
  const straight = straightenJoggedPolygons(house, neighbours, isOldHouse(p));
  return p.houseSpec ? straight : smoothJaggedPolygons(straight, neighbours);
}
/**
 * Front steps taken off a building with parts of different height (roofParts.ts), whose pieces are drawn as they were cut:
 * drawnOutline does it for the others. Prinsengracht 309 kept its steps as a blind brick tower (David, 27 December 2026).
 */
export function withoutPieceSteps(pieces: MeshBuilding[], feature: Feature, pool: readonly Feature[], streets: SegmentGrid | null): MeshBuilding[] {
  const p = feature.properties, year = Number(p.constructionYear);
  if (pieces.length < 2 || !streets || !(year > 0 && year < STEPS_BUILT_BEFORE)) return pieces;
  let near: number[][][][][] | undefined;
  return pieces.map((b, i) => {
    // The building's other pieces are neighbours too: a step between two of them is no flight in the street.
    const others = () => [...(near ??= neighboursOf(asPolygons(feature.geometry), p.id, pool)), ...pieces.filter((_, k) => k !== i).map(o => o.polygons)];
    const polygons = cutFrontStepsPolygons(b.polygons, (from, to) => wallSeesStreet(from, to, streets), (from, to) => !builtAgainst(from, to, others()));
    return polygons === b.polygons ? b : { ...b, polygons: polygons.map(([ring, ...holes], k) => [ring === b.polygons[k]?.[0] ? ring : joinedFront(ring, others()), ...holes]) };
  });
}
/** Corners the steps leave within 5 cm of a straight front, taken out: each short stretch between two is too narrow for a window. A corner another outline stands on stays. */
function joinedFront(ring: number[][], others: readonly number[][][][][]): number[][] {
  const held = new Set(others.flat(3).map(String)), out = ring.slice(0, -1);
  for (let i = 0; i < out.length && out.length > 3;) {
    const [a, c, b] = [out[(i + out.length - 1) % out.length], out[i], out[(i + 1) % out.length]];
    const ux = (b[0] - a[0]) * KX_ORIGIN, uy = (b[1] - a[1]) * KY_ORIGIN, vx = (c[0] - a[0]) * KX_ORIGIN, vy = (c[1] - a[1]) * KY_ORIGIN, len = Math.hypot(ux, uy) || 1, along = (ux * vx + uy * vy) / len;
    if (!held.has(String(c)) && along > 0 && along < len && Math.abs(ux * vy - uy * vx) / len < 0.05) out.splice(i, 1); else i++;
  }
  return [...out, out[0]];
}
/** Whether another building stands within 0.3 m of the middle of the wall from a to b (degrees, the house on its left). */
export function builtAgainst(a: number[], b: number[], others: readonly number[][][][][]): boolean {
  const dx = (b[0] - a[0]) * KX_ORIGIN, dy = (b[1] - a[1]) * KY_ORIGIN, len = Math.hypot(dx, dy) || 1;
  const x = (a[0] + b[0]) / 2 + dy / len * 0.3 / KX_ORIGIN, y = (a[1] + b[1]) / 2 - dx / len * 0.3 / KY_ORIGIN;
  return others.some(polygons => polygons.some(([ring]) => {
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) if ((ring[i][1] > y) !== (ring[j][1] > y) && x < (ring[j][0] - ring[i][0]) * (y - ring[i][1]) / (ring[j][1] - ring[i][1]) + ring[i][0]) inside = !inside;
    return inside;
  }));
}
/** Whether the wall from a to b (degrees, the house on its left) looks at a street close by. */
export function wallSeesStreet(a: number[], b: number[], streets: SegmentGrid): boolean {
  const [[x0, y0], [x1, y1]] = [a, b].map(([lng, lat]) => [(lng - ORIGIN.lng) * KX_ORIGIN, (lat - ORIGIN.lat) * KY_ORIGIN]), len = Math.hypot(x1 - x0, y1 - y0);
  return len > 0 && streetDistance({ x0, y0, x1, y1, nx: (y1 - y0) / len, ny: (x0 - x1) / len, len }, streets, null, -1, STEPS_STREET_M) < Infinity;
}
/** The houses among `features` that are bent, and how (crooked/crooked.ts). None without the flag. */
export function crookedIn(features: readonly Feature[], pool: readonly Feature[], streets: SegmentGrid | null, beside?: Set<string>): Map<string, Crooked> {
  const amount = crookedAmount();
  if (!amount || !streets) return new Map();
  const plain = (f: Feature): OldHouse[] => {
    const p = f.properties, ring = asPolygons(f.geometry)[0]?.[0];
    if (!ring) return [];
    const straight = !!(p.modelled || builtAsOne(Number(p.constructionYear), p.wallRun) || p.kitWall || p.kitRoof || p.largeTier || p.frontCarrier || p.industrial || p.gardenShed || Number(p.minHeight) > 0);
    return [{ id: String(p.id), straight, year: Number(p.constructionYear) || null, heightM: Number(p.height) || 0, ring: ring.slice(0, -1).map(([lng, lat]) => [(lng - ORIGIN.lng) * KX_ORIGIN, (lat - ORIGIN.lat) * KY_ORIGIN] as const) }];
  };
  return crookedHouses(features.flatMap(plain), pool.flatMap(plain), streets, amount, beside);
}
/** Built before the brick styles that really step a house front (joggedFronts.ts). An unknown year is not old. */
export const isOldHouse = (p: { constructionYear?: unknown }): boolean => Number(p.constructionYear) > 0 && Number(p.constructionYear) < STEP_BUILT_BEFORE;
/** The outlines of `pool` (not `id`'s own) whose box touches that of `filed`, in the pool's order. */
export function neighboursOf(filed: number[][][][], id: unknown, pool: readonly Feature[]): number[][][][][] {
  const [x0, y0, x1, y1] = lngLatBox(filed), pad = 1e-5, boxes = poolBoxes(pool), out: number[][][][][] = [];
  for (let i = 0, at = 0; i < pool.length; i++, at += 4) {
    if (boxes[at] <= x1 + pad && boxes[at + 2] >= x0 - pad && boxes[at + 1] <= y1 + pad && boxes[at + 3] >= y0 - pad && pool[i].properties.id !== id) out.push(asPolygons(pool[i].geometry));
  }
  return out;
}
/** The boxes of a chunk's features, measured once per list: every house of the chunk asks the same list for its neighbours. */
const POOL_BOXES = new WeakMap<readonly Feature[], Float64Array>();
function poolBoxes(pool: readonly Feature[]): Float64Array {
  const held = POOL_BOXES.get(pool);
  if (held && held.length === pool.length * 4) return held;
  const boxes = new Float64Array(pool.length * 4);
  pool.forEach((f, i) => boxes.set(lngLatBox(asPolygons(f.geometry)), i * 4));
  POOL_BOXES.set(pool, boxes);
  return boxes;
}
function lngLatBox(polygons: number[][][][]): [number, number, number, number] {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const polygon of polygons) for (const [x, y] of polygon[0] ?? []) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  return [x0, y0, x1, y1];
}
export function meshBuildingFor(feature: Feature, look: BuildingLook, coarse = false, sourceRoofPlan?: RoofPlan, outline?: number[][][][]): MeshBuilding | null {
  const p = feature.properties;
  const polygons = outline ?? asPolygons(feature.geometry);
  const minHeightM = Number(p.minHeight) || 0;
  const heightM = wallTopHeightM(p);
  if (!polygons.length || !Number.isFinite(heightM)) return null;
  const id = String(p.id ?? '');
  // Design units (`?designUnits=1`, designUnits/draw.ts): a segment member hashes every per-building prior on its
  // segment's seed and lays its bays out on its slice of the segment's frontage. Absent: `sid` is the pand id.
  // Post-war terraces outside the profiled buurten (`?terraceRows=1`, terraceRows.ts): the row's seed. Absent: the pand id.
  const design = designUnitOf(p), pandId = wholePandId(p), sid = design ? design.seed : terraceSeedOf(p) ?? pandId;
  let building: MeshBuilding;
  let archetype: string | undefined, plain: number, roofBase: number, layout: FacadeStyle, profileWall: string | undefined, spandrelAccent: string | undefined, quietGround: number | undefined, postwar: PostwarKit | undefined;
  const year = p.constructionYear === null || p.constructionYear === undefined || !Number.isFinite(Number(p.constructionYear)) ? null : Number(p.constructionYear);
  const pandAt = pandAtOf(p), at = pandAt ?? polygons[0]?.[0]?.[0];
  const profile = at ? buurtProfileAt(at[0], at[1]) : null;
  // House rows (lane R): a series member's bay preset is the series' (one preset per series, seeded by its id).
  // The series' look (rowLook): its year, cornice line and bays per front, and no positional pool draw.
  const rowLook = rowLookOf(p);
  const lookYear = rowLook ? rowLook.year ?? year : year;
  // Runs (`?wallRuns=1`, look/wallFamilies.ts): a pand's party-wall row or segment draws one wall; a house-row series or a
  // design unit keeps its own seed. Off (or no stamp): null, every draw as before.
  // A house with its own spec wall (houseSpec/decorate.ts specRecipe.wallHex) keeps drawing it, as today: no run.
  const wallRun = wallRunsOn() && !rowLook && !design && !specRecipeOf(p)?.wallHex ? wallRunOf(p) : null;
  const bay = bayLookFor(rowLook?.seed ?? (typeof p.rowSeries === 'string' ? p.rowSeries : sid), lookYear, rowLook?.heightM ?? (Number(p.height) || heightM), look as Look, shopfrontOf(p) ?? 'quiet', undefined, periodWallOf(p), rowLook ? null : profile,
    lookYear !== null && lookYear >= 1945 ? { footprintM2: pandAreaOf(p) ?? footprintAreaM2(feature.geometry), buildingType: typeof p.buildingType === 'string' ? p.buildingType : p.industrial === 'office' ? 'office' : null, at: at ? [at[0], at[1]] as const : undefined } : undefined,
    design?.look || design?.bays ? { ...design.look, ...(design.bays ? { bays: design.bays } : {}), ...specLookOf(p) } : specLookOf(p), rowLook ? undefined : design ? design.at : pandAt ?? poolPointOf(polygons, at), rowLook || design ? null : pandId, wallRun,
    // Lane C: kit walls, hand-modelled fronts, the large tier and HouseSpec pands keep their draw under ?c19Windows / ?brickTone.
    !!(p.kitWall || p.frontCarrier || p.largeTier || p.specRecipe || p.houseSpec),
    // Lane C pass 4c: what the HouseSpec front states about its windows (houseSpec/decorate.ts stamps it only with the flags on).
    rowLook || design ? null : statedWindowsOfProps(p));
  archetype = bay.archetype; profileWall = bay.profileWall; spandrelAccent = bay.modern?.accent; postwar = bay.postwar;
  // Design units: every unpainted member draws its segment's mid-range brick from the measured pool (one per segment,
  // never the darkest tones; measuredWallPool.ts segmentPoolDraw), whatever its own profile or period wall said.
  const segWall = design?.at && !specLookOf(p)?.painted ? segmentPoolDraw(design.at[0], design.at[1], bay.archetype, design.seed) : null;
  if (segWall) profileWall = segWall;
  building = { id, polygons, heightM, minHeightM, style: bay.layout, wallHex: segWall ?? bay.wallHex, accentHex: bay.accentHex, layers: bay.layers, groundHex: bay.groundHex };
  // A described house (HouseSpec, row front or series, kit wall, hand-modelled front, large tier): rules that guess at
  // openings leave it alone (`?narrowFacetWindows`, bentFrontFacets.ts narrowFacetFit).
  if (p.kitWall || p.frontCarrier || p.largeTier || p.specRecipe || p.houseSpec || typeof p.rowFront === 'string' || typeof p.rowSeries === 'string') building.described = true;
  // The run's tone only where the run drew the wall (bay.wallRun); a post-war, recipe or kit wall keeps its own tone.
  if (wallRun && bay.wallRun) building.wallRun = wallRun.seed;
  // Lane retail-look round 3c (`?retailGround=1`): bay.groundHex here is the shop grammar's guess (no recipe is passed),
  // so a pale one goes dark; a measured paint (spec shopHex, row-front trace, a street recipe's groundWallHex) wins later.
  // With the measured ridge, so an end wall is told from a front (postwarKit/endWalls.ts).
  if (bay.postwarGrid) building.postwarGrid = typeof p.roofRidgeDeg === 'number' ? { ...bay.postwarGrid, ridgeDeg: p.roofRidgeDeg } : bay.postwarGrid;
  if (building.postwarGrid && typeof p.readEnd === 'string') { const end = parseReadEnd(p.readEnd); if (end) building.readEnd = end; }
  // Over a passage the building starts on one of its own floor lines (passageFloors.ts).
  if (building.postwarGrid && wholeWindowsOn() && isPassageDeck(id, minHeightM)) building.minHeightM = deckFloorM(heightM, postwarStoreys(heightM), minHeightM);
  const storeyScale = storeyScaleOf(profile?.eras[bay.archetype], STYLE_DIMS[bay.layout].storey);
  if (storeyScale !== 1) building.storeyScale = storeyScale;
  // One design per run (`?runDesign=1`, look/runDesign.ts): an undescribed run member's storey and ground scale and crown
  // extras are its run's (the mesher reads it). Off, no run or described: unset, as before.
  // `?runDesign=groups`: also the house's seeded design group (scale factor and crown); a group of one draws nothing here.
  const runDesign = runDesignOf(p, feature.geometry);
  if (runDesign) { building.runDesign = runDesign.run; if (runDesign.group !== runDesign.run) building.runGroup = runDesign.group; }
  // `?runDesign=houses`: only the storey and ground scale (the run's times the house's own factor); nothing else changes.
  const runHouse = runHouseSeedOf(p);
  if (runHouse) building.runHouse = runHouse;
  if (runHouse && p.wallRunStated === true) building.runStated = true;
  building.openings = bayVariantOpenings({ ...bay.variant, kind: 'upper' }, look as Look);
  // Lane C pass 3b (`?c19Windows=1`): a generic c19 pand's head design rides on its openings to the extras.
  const c19Design = bay.c19Generic ? C19_CORRECTED[bay.style] : undefined;
  if (c19Design?.head) building.openings = { ...building.openings, c19Head: { head: c19Design.head, ...(c19Design.keystone ? { keystone: true as const } : {}) } };
  // Lane C: the openings this pand draws with the window flags at 0, for every wall extra that is not window trim.
  if (bay.zerosVariant) building.openings = { ...building.openings, zeros: bayVariantOpenings({ ...bay.zerosVariant, kind: 'upper' }, look as Look) };
  plain = bay.plain; roofBase = BAY_LAYER_COUNT; layout = bay.layout; building.plainLayer = bay.plain;
  quietGround = bay.quietGround ?? bayLayer(bay.archetype, bay.style, 'ground');
  if ((FACADE_STYLES as readonly string[]).includes(String(p.facadeStyle)) && p.facadeStyle !== bay.layout) building.period = p.facadeStyle as FacadeStyle;
  if (bay.contemporary?.setback) building.setbackCrown = true;
  // A HouseSpec's reads (houseSpec/decorate.ts): the street run's bay count, crown and period, and a wall colour
  // measured on a street photo. Absent unless the spec extract stamped the pand (`?houseSpecs=0` = absent).
  const specRecipe = specRecipeOf(p);
  if (specRecipe) building.specRecipe = specRecipe;
  // Lane PR1: a pre-war photo-look pand with no stated storeys or bays guesses its street runs' grid from the read houses
  // around it (houseSpec/structurePrior.ts; the mesher applies it per run). `?structurePrior=0`: nothing set.
  if (structurePriorOn() && !design && !specRecipe?.storeys && !specRecipe?.bays && !p.kitWall && !p.largeTier && !p.frontCarrier && !p.gardenShed) {
    const year = Number(p.constructionYear), at = polygons[0]?.[0];
    if (p.constructionYear !== null && p.constructionYear !== undefined && Number.isFinite(year) && year < STRUCTURE_PRIOR_TABLE.maxYear && at?.length && (building.style === 'canal' || building.style === 'c19' || building.style === 'school')) {
      building.structurePrior = { year, lng: at.reduce((s, q) => s + q[0], 0) / at.length, lat: at.reduce((s, q) => s + q[1], 0) / at.length };
    }
  }
  if (p.registerFinish === 'light' || p.registerFinish === 'brick') building.registerFinish = p.registerFinish;
  // A spec'd shopfront's measured paint (H11) on the shop's ground storey, in the look's palette.
  if (specRecipe?.shopHex && building.groundHex && shopfrontOf(p) !== 'quiet') building.groundHex = specRecipe.shopHex;
  // Lane retail-look round 4 (`?retailGround=1`): the pui paint measured on a street panorama (measure-pui.ts, stamped by
  // decorateShopTemplate) outranks both the guess and the spec's shop read.
  const puiPaint = retailGroundOn() && typeof p.puiPaint === 'string' ? p.puiPaint : undefined;
  // Round 5b: a dark reading only replaces a pale guess (retailPuiPaint.ts paintOverGuess).
  if (puiPaint && building.groundHex && shopfrontOf(p) !== 'quiet') building.groundHex = paintOverGuess(building.groundHex, puiPaint, p.puiDark === 1);
  // A sourced hex color survives PHOTO decoration; material-only hues remain explicitly display priors.
  let sourcedWall: string | undefined;
  if (look === 'photo') {
    // A buurt profile's measured wall (bayLook.ts) outranks a city-wide material-family hue of the same family.
    const materialPrior = profileWall && profileWallBeatsMaterial(p.material, profileWall) ? undefined : p.facadeMaterialColourPrior;
    const sourced = [specRecipe?.wallHex, p.facadeMappedColour, p.sideColourSource === 'measured-accepted' ? p.sideColour : undefined, materialPrior].find(v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v));
    if (sourced) building.wallHex = String(sourced);
    sourcedWall = sourced ? String(sourced) : undefined;
    // Lane E (`?wallSurface=1`): the finish rule moved this front to brick, but the pand's own stated colour (drawn above)
    // is not a brick colour (a neutral grey or a paint): today's cells, as an own measured wall keeps today's draw.
    if (sourced && bay.layersKept && !postwarBrickColour(String(sourced))) {
      building.layers = bay.layersKept; if (!bay.wallKept?.grid) delete building.postwarGrid;
      if (bay.wallKept && building.plainLayer === bay.plain) building.plainLayer = bay.wallKept.plain;
    }
    // A wall the pale-warm guard held keeps its period colour, in a brick family (wallColour.ts heldBrickWall, H9g).
    if (specRecipe?.heldBrick && p.sideColourSource !== 'measured-accepted' && archetype) building.wallHex = heldBrickWall(building.wallHex, periodWallList('photo', archetype, PERIOD_WALLS.photo[archetype as keyof typeof PERIOD_WALLS.photo]), hashSeed(sid) >>> 7);
    // `?paintedFronts=1` (look/paintedFrontsWall.ts): a front the panoramas read as painted keeps that paint over a spec's
    // or mapped colour (bayLook drew it on the painted cells through wallFamilyFor). Off, or not read: null, as before.
    const paint = !rowLook && !design && (archetype === 'canal' || archetype === 'c19' || archetype === 'school') ? paintedFrontWall(id) : null;
    if (paint) building.wallHex = paint.hex;
  }
  const front = shopfrontOf(p);
  building.shopfront = front ? front !== 'quiet' : false;
  // A named business's own colour goes on its sign and awning (the cells' accent), and a
  // labelled business gets its signature storefront.
  // Not on a modern ribbon or curtain front: the accent paints its spandrel bands, which a brand red striped (#117).
  // Lane shop-band-ground (`?shopRun=1`): the ground a run that holds no shop draws, as the pand would with no shop.
  let quietRun: NonNullable<MeshBuilding['shopRun']>['quiet'] | undefined = shopRunOn() ? { ...(quietGround !== undefined ? { ground: quietGround } : {}), ...(building.accentHex ? { accentHex: building.accentHex } : {}) } : undefined;
  if (building.shopfront && typeof p.shopColour === 'string' && !spandrelAccent) building.accentHex = p.shopColour;
  // A hand-modelled front (frontCarrier) replaces the generated signature.
  if (building.shopfront && Array.isArray(p.shopSignature) && !p.frontCarrier) building.signature = { at: p.shopSignature as [number, number], hex: typeof p.shopColour === 'string' ? p.shopColour : DEFAULT_SHOP_SIGN_HEX };
  // A chain supermarket: its own fascia, logo panel and brand word (shopfronts.ts SUPERMARKET_CHAINS).
  const chain = Array.isArray(p.shopChain) ? p.shopChain as [string, number, number] : null;
  if (building.shopfront && chain && SUPERMARKET_CHAINS[chain[0]] && !p.frontCarrier) building.chain = { at: [chain[1], chain[2]], look: SUPERMARKET_CHAINS[chain[0]] };
  // Lane retail-ground (`?retailGround=1`): a shopfront template stamped from the template extract (shopfronts.ts
  // decorateShopTemplate, which only runs with the extract installed, which only the flag's loader installs).
  // Lane chain-fronts-specs-20261212 (storefrontSpecFit.ts, `?specFit=0` off): a storefront spec's pand draws its other
  // businesses' template over their own stretches (the decorator stamps `shopBesideSpec` only with the flag on).
  const besideSpec = p.shopBesideSpec === 1 && specFitOn();
  // Lane 2d-f (paintedShops.ts, `?paintedShops=0` off): a painted-only shop's template row draws only with the flag on and
  // while the pand is a shop (a HouseSpec's quiet ground storey keeps it quiet).
  const template = Array.isArray(p.shopTemplate) && !(p.shopPainted !== undefined && (!paintedShopsOn() || !building.shopfront)) ? p.shopTemplate as [string, number, number, string?, (0 | 1)?, RedLightRow?] : null;
  // Lane r25-d (shopSpan.ts, `?shopSpan=0` off: the decorator stamps nothing): the whole run of a business over several buildings.
  const isSpan = (v: unknown): v is [number, number, number, number] => Array.isArray(v) && v.length === 4 && v.every(Number.isFinite);
  // Lane retail-real: lane R's De Wallen audit on a red-light row (shopfronts.ts RedLightRow): closed or not a window
  // draws no template under retailReal; a measured window front draws over its own span.
  const redRow = retailRealOn() && template?.[0] === 'redLight' ? template[5] : undefined;
  // Lane retail-real: a chain's row carries '@<key>' as its word (retailChains.ts); its type template draws only with
  // retailReal on, under the chain's colours and logo.
  const chainKey = chainOfWord(template?.[3]), chainRow = chainKey ? RETAIL_CHAINS[chainKey] : undefined;
  // A chain under a template whose real look has not won (REAL_ACCEPTED) draws as round n would: the template with its
  // name lettered, no chain colours or logo.
  // Lane shops-onesource-20261211: decided in retailChainLook.ts chainFrontParts, which the Shopfronts gallery reads too.
  const parts = template ? chainFrontParts(chainKey, template[0], { pand: id }) : undefined, retailChain = parts?.retailChain, chainWord = parts?.chainWord;
  // Live retail in custom buildings (`?retailBays=1`, shopfronts.ts stamps it only then): the covering model's open bays.
  if (Array.isArray(p.retailBays) && p.retailBays.length) building.retailBays = p.retailBays as NonNullable<typeof building.retailBays>;
  // A hotel keeps its house's own ground storey (hotelFront.ts), unless its model opens windows onto the lobby (note b155bb16).
  const plainHotel = !!template && hotelPlainSkips(template[0]) && !building.retailBays;
  // Its name still stands on that ground storey (David 2026-12-25 of the hotels: "there's ... nothing there?").
  if (plainHotel && template?.[3]?.trim() && !chainKey && !building.retailFront) {
    const letters = retailLogoLayer(), faces = letters !== null && retailRealOn() ? letters + TYPE_BASE : null;
    building.hotelName = { at: [template[1], template[2]], word: template[3].trim(), ...(letters !== null ? { letters } : {}), ...(faces !== null ? { faces } : {}) };
  }
  if (template && !redRow?.x && !(chainKey && !chainRow) && retailGroundOn() && (RETAIL_TEMPLATES as readonly string[]).includes(template[0]) && (!RETAIL_HELD.includes(template[0]) || (retailRealOn() && realAccepted(template[0]))) && (!p.frontCarrier || besideSpec) && !plainHotel
    // Lane chain-logos2: an own-front chain (CHAINS_OWN_FRONT) draws its real-only type template whether or not it won.
    && (!(REAL_ONLY_TEMPLATES as readonly string[]).includes(template[0]) || (retailRealOn() && (realAccepted(template[0]) || !!(retailChain && chainOwnFront(chainKey!)))))) {
    // Lane retail-r2 (`?chainBoard=0` off, retailChainBoards.ts): a chain whose board was measured in a colour its table
    // board is not draws the measured board, lettered, with no logo (the logo cell is painted on the table's board).
    const boardFix = parts?.boardFix;
    const logoLayer = retailLogoLayer(), cl = parts?.logoKey ? chainLogo(parts.logoKey) : null;
    const logo = cl ? { rect: cl.rect, aspect: cl.aspect, page: CHAIN_LOGO_BASE + cl.page } : boardFix || parts?.ownBoard ? null : logoFor(template[0] as RetailTemplate);
    // Lane retail-r3-20261129 (`?shopBoard=0` off): the pand's own board measured on its panorama (retailShopBoard.ts).
    // Lane shops-onesource-20261211: a branch's own read board (MEASURED_PAND_BOARDS) first.
    const shopBoard = parts?.ownBoard ?? (SHOP_BOARD.on() ? shopBoardOf(p.shopBoard, h => h) : undefined);
    building.retailFront = { template: template[0] as RetailTemplate, at: [template[1], template[2]], ...(template[3] && !chainKey ? { word: template[3], ...(p.shopOwnWord === 1 ? { ownWord: true } : {}) } : chainWord ? { word: chainWord } : {}), ...(retailChain ? { chain: { fascia: boardFix?.fascia ?? retailChain.fascia, letters: boardFix?.letters ?? retailChain.letters, word: retailChain.word, ...(retailChain.goods ? { goods: retailChain.goods } : {}) } } : {}), ...(redRow?.s ? { redLight: { span: redRow.s, ...(redRow.d ? { doors: redRow.d } : {}), ...(redRow.t ? { tube: redRow.t } : {}), ...(redRow.c ? { curtains: redRow.c } : {}), ...(redRow.f ? { frameHex: redRow.f } : {}) } } : {}), ...(template[4] === 1 ? { nearest: true } : {}), ...(logo && logoLayer !== null ? { logo: { layer: logoLayer + logo.page, rect: logo.rect, aspect: logo.aspect } } : {}), ...(logoLayer !== null ? { letters: logoLayer } : {}), ...(logoLayer !== null && retailRealOn() ? { shopRoom: logoLayer + shopRoomBase() } : {}), ...(logoLayer !== null && retailRealOn() && realAccepted(template[0]) ? { goods: logoLayer + GOODS_BASE, faces: logoLayer + TYPE_BASE, ...(shopVarietyOn() ? { variety: logoLayer + VARIETY_BASE } : {}), ...(retailIndie2On() ? { goods2: logoLayer + goods2Base() } : {}) } : {}), ...(puiPaint && p.puiDark !== 1 && !retailChain ? { paint: puiPaint } : {}), ...(shopBoard && !retailChain ? { board: shopBoard } : {}), ...(bikeFromCode(p.bikeShop) ? { bike: bikeFromCode(p.bikeShop)! } : {}), ...(isBikeRoom(p.bikeRoom) ? { bikeRoom: p.bikeRoom } : {}), ...(retailChain?.awning ? { awning: retailChain.awning } : {}), ...(retailChain?.frame ? { frameHex: retailChain.frame } : {}), ...(typeof p.shopAwning === 'string' && /^#[0-9a-f]{6}$/i.test(p.shopAwning) ? { awning: p.shopAwning } : {}), ...(retailBrandOn() && (chainKey ?? template[0]) in BRAND_STYLES ? { brand: chainKey ?? template[0] } : {}), ...(isSpan(p.shopSpan) ? { span: p.shopSpan } : {}),
      // Lane r25-h (spanDoors.ts; the decorator stamps these only with `?spanDoors` / `?spanEven` on).
      ...(isSpan(p.shopSpan) && Array.isArray(p.shopSpanDoor) && isSpan(p.shopSpanDoor.slice(0, 4)) ? { spanDoor: { at: p.shopSpanDoor.slice(0, 4) as [number, number, number, number], ...(typeof p.shopSpanDoor[4] === 'string' && /^#[0-9a-f]{6}$/i.test(p.shopSpanDoor[4]) ? { hex: p.shopSpanDoor[4] } : {}) } } : {}),
      // homeDoors.ts (the decorator stamps it only with `?homeDoors` on).
      ...(typeof p.shopReach === 'number' ? { reachM: p.shopReach } : {}),
      ...(Array.isArray(p.shopHomeDoors) && !isSpan(p.shopSpan) ? { homeDoors: (p.shopHomeDoors as unknown[]).flatMap(d => Array.isArray(d) && typeof d[0] === 'number' && typeof d[1] === 'number' ? [{ at: [d[0], d[1]] as [number, number], ...(d[2] === 2 ? { leaves: 2 as const } : {}), ...(typeof d[3] === 'string' && /^#[0-9a-f]{6}$/i.test(d[3]) ? { hex: d[3] } : {}), ...(HOME_PORCHES.includes(d[4] as HomePorch) ? { porch: d[4] as HomePorch } : {}) }] : []), ...(Array.isArray(p.shopHomeShopDoor) && p.shopHomeShopDoor.length === 2 && p.shopHomeShopDoor.every(Number.isFinite) ? { homeShopDoor: p.shopHomeShopDoor as [number, number] } : {}), ...(p.shopHomeWhole === 1 ? { homeWhole: true } : {}) } : {}),
      ...(isSpan(p.shopSpan) && typeof p.shopSpanGround === 'number' && p.shopSpanGround > 0 ? { spanGround: p.shopSpanGround } : {}),
      // Lane shop-host-fit (`?hostPui=1`): the pand's measured pui paint for its host front even when it reads dark or the
      // shop is a chain (the template path keeps neither: a chain draws its brand, a dark read the dark default).
      ...(puiPaint && hostPuiOn() ? { measuredPaint: puiPaint } : {}),
      // Lane shop-host-fit (shopfronts.ts stamps them on a multi-unit pand; `?hostPui=1` on every pand): one unit per business.
      ...(Array.isArray(p.shopUnits) && !isSpan(p.shopSpan) ? { units: (p.shopUnits as unknown[]).flatMap(u => Array.isArray(u) && typeof u[0] === 'string' && isSpan(u.slice(1, 5)) ? [{ template: u[0] as RetailTemplate, s: u.slice(1, 5) as [number, number, number, number], ...(typeof u[5] === 'string' && u[5] ? { word: u[5] } : {}), ...(u[6] === 1 ? { beside: true } : {}), ...((chainUnitsOn() || shopHostOn()) && !hostPuiOn() ? unitChainLook(u[0] as string, typeof u[5] === 'string' ? u[5] : undefined, id) : {}) }] : []) } : {}),
      ...(isSpan(p.shopSpan) && !retailChain?.frame && typeof p.shopSpanFrame === 'string' && /^#[0-9a-f]{6}$/i.test(p.shopSpanFrame) ? { frameHex: p.shopSpanFrame } : {}) };
    // Lane 2d-h (paintedShops.ts, only with `?paintedShops` on: `shopPainted` is stamped then): a painted-only shop's own
    // colour, which the painted look drew on its band and its signature's awning, goes on the template's board (a
    // measured board or a logo keeps its own) and on an awning where the signature drew one or the template has one.
    const painted = p.shopPainted !== undefined ? paintedShopColour(p.shopColour, Array.isArray(p.shopSignature) || !!TEMPLATE_LOOKS[template[0] as RetailTemplate]?.awning) : null;
    if (painted) {
      if (!building.retailFront.board && !building.retailFront.logo) building.retailFront.board = painted.board;
      if (painted.awning) building.retailFront.awning = painted.awning;
    }
    // Lane ground-floor (`?groundFloor=1`): the building's own ground floor, the shop in its openings.
    const gf = groundFloorOn() ? groundFloorOf(p.groundFloor) : undefined;
    if (gf && !redRow?.s) building.retailFront.groundFloor = gf;
    // Lane shop-interiors (`?modelFronts=1`, shopfronts.ts stamps it only then): a bespoke model covers the pand.
    if (typeof p.modelFront === 'number') building.retailFront.modelFront = p.modelFront;
    if (besideSpec) building.retailFront.besideSpec = true;
    const photo = photoPandOf(id);
    if (photo) building.retailFront.photo = photo;
    delete building.signature;
    // David's note e285e8bf (retailNotes.ts): the pand's other shop cells take the front's board colour, not the hashed sign colour.
    if (retailNotesOn() && building.accentHex && !spandrelAccent) {
      // Note 228f57ec: a street run longer than HOST_LONG_RUN_M is a block's frontage, one shop of many; the mesher draws
      // its shop cells in the plain dark pui (groundFloor/synth.ts BLOCK_RUN_ACCENT), not the front's board end to end
      // and not the hashed sign colour (an orange base line ran along the 98 m Bazel front in the spot check).
      building.blockAccentHex = BLOCK_RUN_ACCENT;
      const f = building.retailFront;
      // Note e83e959d (Kruidvat + UNLIMITED bike shop, pand 12236159): on a multi-unit pand, never flood the other
      // businesses' shop cells with the primary shop's brand fascia colour (Kruidvat red over UNLIMITED).
      building.accentHex = (f.units?.length ?? 0) > 1 ? BLOCK_RUN_ACCENT : frontBoardHex({ chainFascia: f.chain?.fascia, paint: f.board?.fascia ?? f.paint, hasLogo: !!f.logo, lookFascia: (f.logo || f.brand || f.frameHex || f.neutral ? undefined : tradeScheme(f.template, building.id, f.word)?.fascia) ?? TEMPLATE_LOOKS[f.template].fascia });
    }
  } else if (template && !redRow && (!p.frontCarrier || besideSpec) && !plainHotel && retailGroundOn() && groundFloorOn() && (RETAIL_TEMPLATES as readonly string[]).includes(template[0])) {
    // Lane ground-floor fix round: a pand whose template is held or not accepted still draws its ground-floor record,
    // with a neutral shop fill (retailFront.ts `neutral`) and its name lettered on a dark board.
    const gf = groundFloorOf(p.groundFloor), letters = retailLogoLayer();
    if (gf) {
      building.retailFront = { template: template[0] as RetailTemplate, at: [template[1], template[2]], ...(chainRow ? { word: chainRow.word } : template[3] && !chainKey ? { word: template[3] } : {}), ...(template[4] === 1 ? { nearest: true } : {}), ...(letters !== null ? { letters } : {}), neutral: true, groundFloor: gf };
      delete building.signature;
    }
  }
  // Lane 2d-f (specRooms.ts, `?specRooms=0` off): a storefront spec's open shop windows, each a room in this pand, of the
  // pand's own template (its business's row), else the template its painted kind stands for. Beside another business's front
  // (`shopBesideSpec`) the row is that business's: a restaurant's window showed the bakery's bread next door.
  if (specRoomsOn() && typeof p.frontCarrier === 'string' && Array.isArray(p.frontGlass) && p.frontGlass.length) {
    const own = !besideSpec && Array.isArray(p.shopTemplate) && (RETAIL_TEMPLATES as readonly string[]).includes(String(p.shopTemplate[0])) ? String(p.shopTemplate[0]) : undefined;
    const rects = (p.frontGlass as unknown[]).filter((r): r is SpecGlassStamp => Array.isArray(r) && r.length === 6 && r.every(Number.isFinite));
    if (rects.length) building.specGlass = { rects, template: (own ?? PAINTED_TEMPLATE[p.shopKind as ShopKind] ?? 'famGoods') as RetailTemplate, word: p.frontCarrier, ...(typeof p.frontGlassHex === 'string' && /^#[0-9a-f]{6}$/i.test(p.frontGlassHex) ? { glassHex: p.frontGlassHex } : {}) };
  }
  if (p.largeTier && typeof p.facade === 'string') { const q = applyLargeTier(building, p, look, pandId); if (quietRun) quietRun = q; }
  if (typeof p.facade !== 'string' || !p.facadeStyle) {
    // No facade (a shed, a landmark part, a building with no style or colour): bare walls in its mapped colour.
    building.bare = true;
    const mappedWall = [p.sideColour, p.colour, p.color].find(v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)) as string | undefined;
    building.wallHex = mappedWall ?? BARE_WALL_HEX;
    // Lane E (`?wallSurface=1`): its own colour, so not the post-war finish rule's twin cell (bayLook.ts plainKept).
    if (bay.plainKept !== undefined && building.plainLayer === bay.plain) building.plainLayer = bay.plainKept;
  }
  // The mesh owns the top: walls to full height and, for a flat roof, a lid in the mapped roof
  // colour (or a neutral bitumen/gravel grey when the roof colour just repeats the wall's).
  const mapped = typeof p.roofColour === 'string' && p.roofColour !== p.colour ? p.roofColour : null;
  // A roof read from the orthophoto (roof-facts sidecar) outranks the mapped tag and the grey prior.
  const measured = measuredRoofOf(p, look);
  building.lid = { hex: measured?.hex ?? mapped ?? FLAT_ROOF_GREYS[lookVariant(sid) % FLAT_ROOF_GREYS.length], flatLayer: roofBase + 3 };
  if (measured?.furniture) building.measuredRoof = { ...measured.furniture, furniture: furnitureOnOutline(measured.furniture.furniture, asPolygons(feature.geometry)[0]?.[0]?.[0], polygons) };
  // A real flat roof (no planned pitched roof): lane R5-E's tone and surface (roofs/flatRoofTone.ts, flatRoofSurface.ts).
  if ((!p.roofPlanned || p.roofShape === 'parapet') && !p.kitRoof && !p.kitWall) applyFlatRoof(building, p, look, sid, measured, !!mapped, look, footprintAreaM2(feature.geometry));
  // `?roofEdge=1` (roofs/roofEdge.ts): a flat kit roof (the generic school, feedback 8022e3's building) takes the edge band only.
  else if (!building.flatRoof && (p.kitRoof || p.kitWall)) { const edge = kitRoofEdge(!building.roof, footprintAreaM2(feature.geometry)); if (edge) building.flatRoof = edge; }
  if (p.gardenShed || p.utilityKiosk || p.streetShed) {
    // `streetShed`: a shed on a street with no house near it (a transformer house in a field) in the same weathered colours.
    // A back-garden shed (gardenSheds.ts): bare walls in a weathered muted colour, a tarred flat lid, nothing else.
    building.bare = true; building.wallHex = shedWallHex(id); building.lid = { hex: SHED_LID_HEX, flatLayer: roofBase + 3 };
    if (bay.plainKept !== undefined && building.plainLayer === bay.plain) building.plainLayer = bay.plainKept;
    building.shop = false; building.shopfront = false; building.signature = undefined; building.chain = undefined; building.retailFront = undefined;
    if (p.gardenRoom) {
      // A garden room (gardenRooms.ts): flat-colour slat or black walls, the measured (or EPDM) lid. The glass,
      // joints and fascia come from buildFeatureChunk, which knows the neighbours.
      const year = p.constructionYear === null || p.constructionYear === undefined || !Number.isFinite(Number(p.constructionYear)) ? null : Number(p.constructionYear);
      building.wallHex = gardenRoomDesign(id, year).wallHex;
      building.plainLayer = roofBase + 3;
      building.lid = { hex: gardenRoomLidHex(p, measured?.hex ?? null, look), flatLayer: roofBase + 3 };
    }
  }
  if (p.kitWall) {
    // A landmark kit's walls: its own stone or brick colour, bare or in a window grid; never hosts kit storefronts.
    building.wallHex = String(p.kitWallHex ?? building.wallHex);
    building.plainWalls = p.kitWall === 'plain' || p.kitWall === 'flat';
    building.shop = false; building.shopfront = false; building.signature = undefined; building.chain = undefined; building.retailFront = undefined;
    if (id === 'NL.IMBAG.Pand.0363100012167944' && look === 'photo') building.plainLayer = FATIH_MASONRY_LAYER;
    if (p.kitWall === 'flat') { building.bare = true; building.plainLayer = roofBase + 3; }
  }
  if (p.roofPlanned && !coarse) {
    // The decorator's own plan, recomputed from the same feature (pure), so the two agree.
    let plan = sourceRoofPlan ?? roofPlanForFeature(feature);
    if (plan) {
      if (outline) plan = planOnOutline(plan, asPolygons(feature.geometry)[0]?.[0]?.[0], polygons[0]?.[0]?.[0]);
      const dims = STYLE_DIMS[layout];
      // A measured pitched slot picks the cell (pantile or slate) and the tint; other slots keep the planned tone.
      // A row roof (rowRoof: rowDormers set) keeps its stated material: the stamp's pantile drew Herengracht 51's slate red.
      if (measured?.cell && measured.cell !== 'flat' && !plan.rowDormers) plan = { ...plan, material: measured.cell };
      // Where dormers are a choice (not a mansard's or a school roof's own), 3DBAG's roof parts decide, not the dice.
      if (typeof p.roofDormer === 'boolean' && (plan.kind === 'pitched' || plan.kind === 'hipped' || plan.kind === 'gable' || plan.kind === 'halfHipped')) plan = { ...plan, dormers: p.roofDormer };
      // A row roof is its series' slate (roofMesh.ts ROW_SLATE_TONE), never a per-pand measured stamp; a buurt kit row its
      // series' tile as the panorama measured it (buurtGenerator/kit/roofKit.ts roofHex).
      building.roof = { plan, roofHex: plan.buurtKit?.roofHex ? (plan.buurtKit.roofHex) : measured?.cell && measured.cell !== 'flat' && !plan.rowDormers ? measured.hex : roofHexFor(look, plan), dims: { bayM: dims.bay, storeyM: dims.storey, cellM: ROOF_CELL_M },
        layers: { slope: roofBase + (plan.material === 'tile' ? 0 : 1), plain, dormer: roofBase + 2 } };
      if(plan.repeatedTerrace){
        // One observed material family also owns exposed returns and roof-side closures.
        building.wallHex=plan.repeatedTerrace.wallHex??building.wallHex;
        building.shop=false;building.shopfront=false;building.signature=undefined;building.chain=undefined;building.retailFront=undefined;
      }
    }
  }
  // The industrial kit (industrial/industrialKit.ts): tanks, silos and sheds the industrial table names lose the house
  // grammar; offices on an estate keep their windows but not a guessed shopfront. Without the stamp, nothing changes.
  // What the photo shows beats the register (industrial/officeFronts.ts): an office that is a hall with hardly a window
  // is drawn as one, and a shed or workshop with rows of windows keeps them; each in its own wall colour.
  const isShed = p.industrial === 'shed' || p.industrial === 'works';
  const read = (isShed || p.industrial === 'office' && !building.shopfront) && !p.largeTier ? officeFront(String(p.id)) : null;
  const industrial = typeof p.industrial === 'string' && !p.kitWall && !p.frontCarrier && !p.gardenShed && industrialKitEnabled()
    ? !read ? p.industrial : !read.hall ? 'office' : isShed ? p.industrial : 'works' : null;
  if (industrial === 'office') {
    building.notHome = true;
    if (!building.shopfront && !p.largeTier) { building.shop = false; if (building.layers && quietGround !== undefined) building.layers = { ...building.layers, ground: quietGround }; building.groundHex = undefined; }
  } else if (industrial === 'tank' || industrial === 'silo' || industrial === 'shed' || industrial === 'works' || industrial === 'greenhouse' || industrial === 'utility') {
    const cells = look, tone = (hex: string) => hex;
    building.bare = true; building.plainWalls = false;
    const brickHall = !!read?.brick && look === 'photo';
    building.wallHex = brickHall ? fitWallHex(read!.wall) : (industrial === 'greenhouse' ? null : sourcedWall) ?? read?.wall ?? tone(industrialWallHex(pandId, industrial));
    const surface = brickHall ? bayLayer('modern', MODERN_STYLE.brick, 'plain') : (industrial === 'shed' || industrial === 'works') && flatRoofSurfaceEnabled() ? flatRoofSurfaceLayer() : null;
    // A utility house is brick: it keeps the plain wall cell of its style.
    if (industrial !== 'utility' || building.plainLayer === undefined) building.plainLayer = surface ?? roofBase + 3;
    building.layers = undefined; building.groundHex = undefined; building.openings = undefined; building.parapetM = undefined; building.layoutScale = undefined;
    building.shop = false; building.shopfront = false; building.signature = undefined; building.chain = undefined; building.retailFront = undefined;
    if (industrial === 'tank') { building.roof = undefined; building.flatRoof = undefined; building.measuredRoof = undefined; }
    building.industrial = industrialMeshSpec(pandId, industrial, heightM - minHeightM, footprintAreaM2(feature.geometry), tone, brickHall);
    if (industrial === 'utility') { building.roof = undefined; building.flatRoof = undefined; building.measuredRoof = undefined; building.lid = { hex: UTILITY.slab, flatLayer: roofBase + 3 }; }
    if (industrial === 'greenhouse') { building.roof = undefined; building.flatRoof = undefined; building.measuredRoof = undefined; building.lid = { hex: building.industrial.glass!, flatLayer: roofBase + 3 }; }
    // A hall a street photo was read for: its own wall colour and bands, and no guessed doors.
    const seen = industrial === 'shed' ? readHallLook(p.hallLook) : null;
    if (seen) { building.wallHex = seen.wall; building.industrial.look = seen; }
  }
  if (!building.bare && isRoofSlab(p, minHeightM, heightM)) {
    building.bare = true; building.plainWalls = false; building.wallHex = ROOF_SLAB_HEX; building.plainLayer = roofBase + 3;
    building.layers = undefined; building.groundHex = undefined; building.openings = undefined; building.parapetM = undefined; building.layoutScale = undefined;
    building.shop = false; building.shopfront = false; building.signature = undefined; building.chain = undefined; building.retailFront = undefined;
  }
  // Facade extras for every faced building.
  // Never on a landmark kit's walls: church hosts drew hoist beams and stray strips (user 2026-10-03).
  if ((building.notHome || p.largeTier === 'school') && !building.shop && !building.shopfront) building.noRooms = true;
  else if (at && isGrandHome(pandId, at[0], at[1])) building.grandRooms = true;
  building.extras = !building.bare && !p.kitWall && !p.largeTier && !p.underViaduct;
  // Occupied units under a rail viaduct (e.g. Haarlemmer Houttuinen "De Bogen"): flat-topped, no pitched roof or
  // parapet lip poking into the viaduct soffit, and a cohesive muted brick/infill tone.
  if (p.underViaduct) {
    building.underViaduct = true;
    building.roof = undefined;
    building.flatRoof = { lip: false, box: false, areaM2: footprintAreaM2(feature.geometry) };
    building.lid = { hex: '#2e2b29', flatLayer: roofBase + 3 };
    building.parapetM = undefined;
    building.noStoop = true;
    if (look === 'photo' && !p.kitWall && !sourcedWall) building.wallHex = '#4b3d37';
    if (!building.shopfront && !building.shop && !building.retailFront && !building.chain && !p.kitWall && !p.largeTier) {
      building.style = 'modern';
      building.accentHex = '#2f2d2b';
      building.layers = {
        upper: bayLayer('modern', 0, 'upper'),
        ground: bayLayer('modern', 0, 'ground'),
        door: bayLayer('modern', 0, 'groundDoor'),
      };
      building.plainLayer = bayLayer('modern', 0, 'plain');
      building.openings = bayVariantOpenings({ archetype: 'modern', kind: 'upper', ...bayPreset('modern', 0) }, look);
    }
  }
  // Lane shop-band-ground (`?shopRun=1`, shopRun.ts): the shop's anchor points (its businesses, template, chain and
  // signature); the mesher keeps the shop ground on the runs they pick and draws `quiet` on the rest.
  if (quietRun && (building.shopfront || building.shop) && !SHOP_RUN_EXEMPT.has(id) && !building.bare && !p.frontCarrier && !p.kitWall && !p.gardenShed) {
    const pt = (v: unknown): v is [number, number] => Array.isArray(v) && v.length >= 2 && Number.isFinite(v[0]) && Number.isFinite(v[1]);
    const anchors = [...(Array.isArray(p.shopAnchors) ? p.shopAnchors : []), building.retailFront?.at, building.chain?.at, building.signature?.at].filter(pt).map(v => [Number(v[0]), Number(v[1])] as [number, number]);
    building.shopRun = { anchors, quiet: quietRun };
  }
  // The post-1965 housing kit (`?postwarKit=1`, postwarKit/kit.ts): the read's balconies, arcade and erkers on the street
  // walls, forced like register parts. Never on a spec'd, row, design-unit, kit or glazed pand. Off: postwar is undefined.
  if (postwar && building.extras && !specRecipe && !design && typeof p.rowFront !== 'string' && !p.frontCarrier && !industrial) {
    const ids = postwarExtraIds(postwar);
    if (ids.length) {
      building.registerForce = [...(building.registerForce ?? []), ...ids];
      building.postwarKit = { balconyHex: postwar.balconyHex, pierHex: postwar.painted ? '#e4e0d6' : levelWallHex(building.wallHex),
        ...(postwar.erkerCount ? { erkerCount: postwar.erkerCount, erkerPlan: postwar.erkerPlan } : {}), ...(postwar.stair ? { stair: postwar.stair, stairCount: postwar.stairCount ?? 1 } : {}), ...(postwar.faceBearing !== undefined ? { faceBearing: postwar.faceBearing } : {}) };
    }
  }
  // A piece of a building (splitPands.ts): the tone, the cell variant and the extras are drawn once for the building.
  if (pandId !== id && !design) building.seed = pandId;
  if (design) { building.seed = design.seed; building.designSlice = { fromM: design.fromM, toM: design.toM, moduleM: design.moduleM }; if (design.bays) building.designBays = design.bays; if (design.bayPitchM) building.designPitchM = design.bayPitchM; }
  if (Array.isArray(p.registerForce) && p.registerForce.length && building.extras) building.registerForce = p.registerForce as string[];
  // Balconies read from a street photo (houseLine/readFronts.ts): the read decides instead of the dice, on the read rows.
  // A described house, a row record, a design unit and the post-1965 kit state their own.
  if (Array.isArray(p.readBalconies) && building.extras && !specRecipe && !design && typeof p.rowFront !== 'string' && !postwar && !industrial) {
    building.readBalconies = p.readBalconies as number[];
    if (building.readBalconies.some(r => r > 0) && !building.registerForce?.includes('iron-balconies')) building.registerForce = [...(building.registerForce ?? []), 'iron-balconies'];
  }
  // Bay windows read from the row's photo (same table): on the houses that have them, and no diced ones anywhere in the row.
  if (typeof p.readBay === 'boolean' && building.extras && !specRecipe && !design && typeof p.rowFront !== 'string' && !postwar && !industrial) {
    building.readBay = p.readBay;
    if (p.readBay) building.registerForce = [...(building.registerForce ?? []), 'read-bay'];
  }
  // Generated flats of 1945-2004 (postwarKit/fronts.ts): the block's balcony stacks, floor bands and window panels. A read
  // balcony or a 1965+ kit read keeps its own.
  if (building.postwarGrid && building.extras && !building.postwarKit && !p.gardenShed && postwarFrontsOn()) {
    // One draw per terrace: its houses differ a little in height or year, and a band or panel must not stop at a party wall.
    const year = Number(p.constructionYear), storeys = postwarStoreys(heightM - minHeightM), seed = typeof p.wallRun === 'string' && p.wallRun ? p.wallRun : building.postwarGrid.seed;
    const drawn = building.postwarGrid.old ? {} : postwarFrontFor(year, storeys, seed, longestWallM(polygons) >= DECK.lengthM);
    const front = building.shop || building.shopfront || minHeightM > 0.5 || building.postwarGrid.old || building.plainLayer === undefined ? drawn : withClosedGround(drawn, year, storeys, seed);
    if (building.readBalconies) { delete front.balcony; delete front.front; delete front.frontHex; }
    if (front.balcony && building.postwarGrid.casement) front.casement = true;
    // A photographed street front (postwarKit/readStreet.ts): drawn on its own wall, without the bands the block drew.
    const read = typeof p.readStreet === 'string' && !building.shop && !building.shopfront && !building.readBalconies && building.plainLayer !== undefined && postwarStreetsOn() ? parseReadStreet(p.readStreet) : null;
    if (read) { building.readStreet = read; delete front.bands; }
    building.postwarFront = front;
    const ids = postwarFrontIds(front);
    if (ids.length) building.registerForce = [...(building.registerForce ?? []), ...ids];
  }
  // A spec-stated stoop (houseSpec/decorate.ts specStoop, K-stoep #360): the extras draw it typed, first, on the door
  // wall nearest the street (threeBuildingMesh.ts stoopFor).
  if (p.specStoop && typeof p.specStoop === 'object' && building.extras) building.stoop = p.specStoop as StoopIntent;
  // `?stoops=1` (canalStoops.ts): a panorama read "no stoop" (decorate.ts specNoStoop) draws no dice stoop either.
  else if (p.specNoStoop === true && building.extras) building.noStoop = true;
  // Lane WG step 2 (houseSpec/routeAFields.ts): stated bands force the band-line components at the stated height.
  if (fieldsOf(p) && building.extras) {
    const draw = fieldsDraw(fieldsOf(p));
    const force = draw.force.filter(id => !building.registerForce?.includes(id));
    if (force.length) building.registerForce = [...(building.registerForce ?? []), ...force];
    if (draw.bandM && draw.force.length) building.specBandM = draw.bandM;
    if (draw.force.length) building.specFieldsForce = draw.force;
  }
  // Lane 1 step e (rowFront flag): subtract before adding. A front record's house draws only the plain extras
  // (ROW_FRONT_EXTRAS) and what a register or spec states; its shopfront takes the photo's colour muted, never a guessed brand colour.
  if (typeof p.rowFront === 'string') {
    // Window boxes (step d): the placed cell crops carry their own frame and sill; the grid's sill and frame extras would
    // cross the glass of a window that is not on the grid.
    const boxed = !!specRecipeOf(p)?.windowBoxes?.length;
    if (building.extras) building.onlyExtras = [...ROW_FRONT_EXTRAS.filter(id => !boxed || (id !== 'window-sills' && id !== 'white-window-frames')), ...(building.registerForce ?? []), ...(building.specFieldsForce ?? []), ...(p.rowFrontHoist ? ['hoist-beam'] : [])];
    // House rows (lane R): a series member's stated dressing (heads, cornice) dresses first, its dice seeded by the series.
    // The series record is the description: a per-pand spec's forced parts give way to what the series states
    // (`rowDress.extras`: bands and the like, read for the series), the register's stated parts stay.
    const dress = rowDressOf(p.rowDress);
    if (building.extras && typeof p.rowSeries === 'string') {
      building.rowSeries = p.rowSeries;
      // The series cornice's band: the storey cells stop under it so the top storey keeps its head dressing and the
      // frieze sits above (Kinkerstraat 100-106: the block course ran under the consoles).
      const band = ROW_CORNICE_BAND_M[String(dress?.cornice ?? 'none')] ?? 0;
      if (band > 0) building.parapetM = band;
      const isWarehouse = !!dress?.warehouseBays?.length;
      const ids = [...(!isWarehouse && dress?.heads?.length ? ['row-heads'] : []), ...(dress?.cornice ? ['row-cornice'] : []), ...(dress?.extras ?? []), ...(dress?.erker ? ['row-erker'] : [])];
      const register = Array.isArray(p.registerForce) ? p.registerForce as string[] : [];
      if (dress) building.rowDress = dress;
      building.registerForce = [...register, ...ids];
      building.specFieldsForce = ids;
      delete building.specBandM;
      building.onlyExtras = [...ROW_FRONT_EXTRAS.filter(id => (!boxed && !isWarehouse || (id !== 'window-sills' && id !== 'white-window-frames' && (!isWarehouse || id !== 'door-surround'))) && !dress?.omitExtras?.includes(id)), ...register, ...ids, ...(p.rowFrontHoist ? ['hoist-beam'] : [])];
    }
    // A generated row that says nothing of bays or balconies takes the ones its street photo shows (houseLine/readFronts.ts).
    if (building.extras && (p.specRecipe as { guessedFront?: unknown } | undefined)?.guessedFront === true && !building.rowDress?.erker) {
      const parts = [...(p.readBay === true ? ['read-bay'] : []), ...(Array.isArray(p.readBalconies) && p.readBalconies.length ? ['iron-balconies'] : [])];
      if (p.readBay === true) building.readBay = true;
      if (parts.length) { building.readBalconies = (p.readBalconies as number[] | undefined) ?? []; building.registerForce = [...(building.registerForce ?? []), ...parts]; building.onlyExtras = [...(building.onlyExtras ?? []), ...parts]; }
    }
    if (building.shopfront || building.shop) {
      // The photo's shopfront colour, muted (the row keeps its variety); none read: the plain dark band.
      const traced = (specRecipeOf(p) as { fasciaHex?: unknown } | undefined)?.fasciaHex;
      const hex = typeof traced === 'string' && /^#[0-9a-f]{6}$/i.test(traced) ? traced : rowFrontShopHex(specRecipeOf(p)?.shopHex ?? (p.houseSpec as { shopHex?: unknown } | undefined)?.shopHex);
      building.accentHex = hex; building.signature = undefined; building.chain = undefined; if (building.layers) building.groundHex = hex;
    }
  }
  
  // The city-wide palette level (look/paletteLevel.ts, `?paletteLevel=0` for the before): generic photo-look walls only; a
  // landmark kit, a large recipe and a bare shed keep their authored colour.
  if (look === 'photo' && !p.kitWall && !p.kitWallHex && !p.largeTier && !building.bare) {
    building.wallHex = levelWallHex(building.wallHex);
    // The brick refit (look/wallFit.ts, `?wallFit=0`): walls the generator chose; one somebody read or authored keeps its colour.
    if (!rowLook && !design && !p.frontCarrier && !p.rowSeries && !p.facadeMappedColour && !specRecipe?.wallHex && !wallMeasured(p) && officeFront(String(p.id))?.brick !== false) building.wallHex = fitWallHex(building.wallHex);
  }
  // An OSM glass or mirror part (skybridge, oriel, atrium; glassParts.ts) is a curtain wall, not a blue slab. Absent tag = as before.
  const glazing = glazingOf(p);
  // A Museumplein pavilion the panoramas read as glazed on every side (pavilionFronts.ts, `?pavilions=0` off).
  const pavilion = glazing ? undefined : pavilionFrontOf(id);
  if (glazing && !p.kitWall && !p.gardenShed && !p.frontCarrier && !(industrial && industrial !== 'office')) applyGlazing(building, glazing, look, p.colour);
  else if (pavilion && !p.kitWall && !p.gardenShed && !p.frontCarrier && !industrial && applyGlazing(building, pavilion.material, look, undefined, pavilion)) {
    if (pavilion.retail && building.retailFront) building.retailFront = { ...building.retailFront, board: { fascia: pavilion.retail.board.fascia, letters: pavilion.retail.board.letters } };
  }
  else if (!p.kitWall && !p.gardenShed && !p.frontCarrier && !p.largeTier && !p.specRecipe && !p.houseSpec && typeof p.rowFront !== 'string' && houthavensCommercialEnabled()
    && shouldUseHouthavensCommercial({ buurtCode: profile?.code, year: lookYear, heightM: heightM - minHeightM, buildingType: typeof p.buildingType === 'string' ? p.buildingType : null, industrial })) {
    applyHouthavensCommercial(building, id, heightM - minHeightM, look, sourcedWall);
  }
  if (p.utilityKiosk && !p.gardenRoom) Object.assign(building, asUtilityKiosk(building, id, roofBase + 3));
  if (p.shopKiosk) Object.assign(building, asShopKiosk(building, roofBase + 3));
  if (isUnderHaarlemmerViaductArch(polygons, minHeightM, building.heightM)) {
    building.heightM = Math.min(building.heightM, VIADUCT_ARCH_MAX_H_M);
    building.roof = undefined;
    building.measuredRoof = undefined;
    building.flatRoof = undefined;
    building.parapetM = undefined;
    building.setbackCrown = false;
  }
  if (p.underViaduct) { setInArch(building, id); setUnderViaduct(building, id, roofBase + 3); }
  return building;
}

/** A unit under the viaduct without an arch of its own (viaductFronts.ts): bare pale walls, the photographed fronts on its open sides. */
function setUnderViaduct(building: MeshBuilding, id: string, flatLayer: number): void {
  const fronts = viaductFrontsOf(id);
  if (!fronts) return;
  const f = building.retailFront, name = f?.word, letters = retailLogoLayer(), word = f?.chain?.word ?? f?.word;
  building.viaductFronts = {
    fronts: fronts.map(q => ({ ...q, a: fromLocal(...q.a), b: fromLocal(...q.b) })),
    ...(archRoomsOn() ? { tenant: { template: f?.template ?? 'famServices', ...(word ? { word } : {}) } } : {}),
    ...(name && letters !== null ? { name, letters } : {}),
  };
  building.bare = true; building.plainWalls = false; building.wallHex = VIADUCT_FRONT_HEX.panel; building.plainLayer = flatLayer;
  building.layers = undefined; building.groundHex = undefined; building.openings = undefined; building.layoutScale = undefined;
  building.shop = false; building.shopfront = false; building.signature = undefined; building.chain = undefined; building.retailFront = undefined;
  building.extras = false;
}

/** A shop in a brick viaduct's arch (archUnits.ts): its box steps back behind the viaduct's face and the glazed bay is its front. */
function setInArch(building: MeshBuilding, id: string): void {
  const row = archUnitOf(id);
  if (!row) return;
  const f = building.retailFront, name = f?.word, letters = retailLogoLayer();
  // `?archRooms=0` off (retailFront.ts archRoomTris): the shop's room stands in the arch, an unnamed unit's a plain shop.
  const word = f?.chain?.word ?? f?.word, room = archRoomsOn() ? { room: { template: f?.template ?? 'clothes', ...(word ? { word } : {}) } } : {};
  building.archUnit = { ...row, a: fromLocal(...row.a), b: fromLocal(...row.b), brick: bayLayer('c19', 0, 'plain'), ...(name && letters !== null ? { name, letters } : {}), ...room };
  building.polygons = building.polygons.map(poly => poly.map(ring => archUnitRing(row, ring.map(([lng, lat]) => toLocal(lng, lat))).map(([x, y]) => fromLocal(x, y))));
  // The bay is the whole front: no shopfront, sign or facade relief on the box behind it.
  building.shop = false; building.shopfront = false; building.signature = undefined; building.chain = undefined; building.retailFront = undefined;
  building.extras = false;
}

const VIADUCT_ARCH_MAX_H_M = 3.45;
function isUnderHaarlemmerViaductArch(polygons: ReturnType<typeof asPolygons>, minHeightM: number, heightM: number): boolean {
  if (minHeightM >= 2.5 || heightM >= 6.0) return false;
  const pt = polygons[0]?.[0]?.[0];
  return !!pt && pt[0] >= 4.8840 && pt[0] <= 4.8905 && pt[1] >= 52.3824 && pt[1] <= 52.3858;
}


/**
 * The contemporary family's set-back top storey (contemporaryFamily.ts): the body stops a storey short under its own
 * flat lid (the terrace), and the top storey stands SETBACK_INSET_M in from the outer walls, glazed in the curtain
 * cell under anthracite panel cladding. Only for a faced flat-roofed building the family marked, with a clean inset
 * outline (insetRing); anything else draws as before.
 */
export function withSetbackCrown(b: MeshBuilding, look: BuildingLook): MeshBuilding[] {
  if (!b.setbackCrown || b.bare || b.roof || !b.lid || !b.layers || b.surveyedEnvelope || b.polygons.length !== 1) return [b];
  const top = b.heightM, bodyTop = top - SETBACK_STOREY_M;
  if (bodyTop - b.minHeightM < 2 * SETBACK_STOREY_M) return [b];
  const inset = insetRing(b.polygons[0][0], SETBACK_INSET_M);
  if (!inset) return [b];
  const cladding = SETBACK_CLADDING_HEX;
  const body: MeshBuilding = { ...b, heightM: bodyTop, setbackCrown: false, measuredRoof: undefined, flatRoof: b.flatRoof ? { ...b.flatRoof, box: false } : undefined };
  const crown: MeshBuilding = {
    ...b, id: `${b.id}:setback`, rangeOwner: b.id, polygons: [[inset]], minHeightM: bodyTop, heightM: top, setbackCrown: false,
    wallHex: cladding, accentHex: cladding, groundHex: undefined, layers: { upper: bayLayer('modern', 7, 'upper'), ground: bayLayer('modern', 7, 'upper'), door: bayLayer('modern', 7, 'upper') },
    shop: false, shopfront: false, signature: undefined, chain: undefined, retailFront: undefined, retailBays: undefined, shopRun: undefined, specGlass: undefined, extras: false, streetAppearance: undefined, gardenRoom: undefined,
    flatRoof: b.flatRoof ? { ...b.flatRoof, lip: false } : undefined, period: undefined,
  };
  return [body, crown];
}

/** `gardenRoom: rule` for a shed that is a garden room (gardenRooms.ts), nothing otherwise. */
const gardenRoomMark = (f: Feature): { gardenRoom?: string } => {
  const ring = asPolygons(f.geometry)[0]?.[0], rule = ring ? gardenRoomRule(f.properties, ringAreaM2(ring)) : null;
  return rule ? { gardenRoom: rule } : {};
};
type RoomContext = { items: Array<{ id: string; ring: Pt[]; areaM2: number; box: [number, number, number, number] }> };
const KX_ORIGIN = 111_320 * Math.cos(ORIGIN.lat * Math.PI / 180), KY_ORIGIN = 110_540;
const localRing = (ring: number[][]): Pt[] => ccwRing(ring.map(([lng, lat]) => [(lng - ORIGIN.lng) * KX_ORIGIN, (lat - ORIGIN.lat) * KY_ORIGIN] as Pt));
const ringArea = (r: readonly Pt[]) => Math.abs(r.reduce((s, a, i) => { const b = r[(i + 1) % r.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2);

/** Every pand's outer rings in local metres, for the garden rooms' party walls and main house. */
function gardenRoomContext(features: readonly Feature[]): RoomContext {
  const items: RoomContext['items'] = [];
  for (const f of features) for (const polygon of asPolygons(f.geometry)) {
    if (!polygon[0] || polygon[0].length < 4) continue;
    const ring = localRing(polygon[0]);
    const xs = ring.map(p => p[0]), ys = ring.map(p => p[1]);
    items.push({ id: String(f.properties.id ?? ''), ring, areaM2: ringArea(ring), box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] });
  }
  return { items };
}

/** One garden room's extra triangles (gardenRooms.ts), from its outline, its neighbours and the chunk's streets. */
function gardenRoomTrisFor(f: Feature, building: MeshBuilding, look: BuildingLook, ctx: RoomContext, streets: SegmentGrid | null) {
  const polygons = asPolygons(f.geometry);
  if (polygons.length !== 1 || !polygons[0][0] || polygons[0][0].length < 4) return [];
  const id = String(f.properties.id ?? ''), ring = localRing(polygons[0][0]);
  const xs = ring.map(p => p[0]), ys = ring.map(p => p[1]), r = HOUSE_REACH_M;
  const box = [Math.min(...xs) - r, Math.min(...ys) - r, Math.max(...xs) + r, Math.max(...ys) + r];
  const neighbours: Neighbour[] = ctx.items.filter(n => n.id !== id && n.box[0] <= box[2] && n.box[2] >= box[0] && n.box[1] <= box[3] && n.box[3] >= box[1]);
  const party = partyWalls(ring, neighbours);
  const house = mainHouse(ring, ringArea(ring), neighbours, streets);
  const year = f.properties.constructionYear === null || f.properties.constructionYear === undefined || !Number.isFinite(Number(f.properties.constructionYear)) ? null : Number(f.properties.constructionYear);
  const tone = (hex: string) => hex;
  return gardenRoomTriangles({ ring, heightM: building.heightM, glass: glassEdge(ring, party, house, house ? nearestStreetPoint(ring, streets) : null), party, design: gardenRoomDesign(id, year), lidHex: building.lid?.hex ?? GARDEN_ROOM_TONES.lidEpdm, frameHex: tone(GARDEN_ROOM_TONES.frame), fasciaHex: tone(GARDEN_ROOM_TONES.fascia), glassHex: gardenRoomGlassHex(look) });
}

/**
 * Shell roofs (lane R1-A, #223): a coarse or touch shell under a planned roof stops its walls at
 * the eaves and carries the detail path's planned roof, low-poly (no dormers, chimneys, white trim, shutters, turned
 * street ridges or ornamental crowns; a shaped gable becomes a plain one) in the same measured or planned roof colour.
 * Before, it was a full-height box under a flat lid (often a grey prior), so the detail chunk replacing it two to five
 * blocks out changed grey lid → pitched coloured roof in one frame (the user's S1 pop-in at the Hoftuin).
 */
export const shellRoofPlan = (plan: RoofPlan): RoofPlan => ({
  ...plan, kind: SHELL_ROOF_KIND[plan.kind] ?? plan.kind, dormers: false, chimney: false, accents: false, shutters: false, streetRidge: undefined, streetEnds: undefined, secondFront: undefined, sourceCrownFront: undefined,
  gable: 'plain', clipToOutline: plan.clipToOutline, pieces: plan.pieces?.map(p => ({ ...p, plan: shellRoofPlan(p.plan) })),
});
/**
 * #257 (user shots 2026-11-08, the Stadhouderskade by the Hobbemastraat and the Geldersekade): where the detail cuts
 * a planned roof at the walls (roofMesh planBuildingRoof `clipToOutline`: a fitted box over a skewed wall, or an
 * irregular block roofed from its fitted box), the shell used to drop the cut and drew the whole box, up to 22 m of
 * roof beyond walls that stop at the eaves. The cut costs triangles (each slope is cut per outline triangle), and a
 * third of the planned roofs carry it for an eaves line a few decimetres out, invisible from a shell's distance; so a
 * shell cuts only where its uncut box stands more than this far past the walls.
 */
export const SHELL_ROOF_HANG_CLIP_M = 1;
const KX_SHELL = 111_320 * Math.cos(ORIGIN.lat * Math.PI / 180), KY_SHELL = 110_540;
/** How far (m) the roof of `plan` built uncut over `outer` (lng/lat) stands past the outline at most, from above. */
export function roofHangM(outer: readonly number[][], plan: RoofPlan, dims: RoofDims): number {
  const ring = outer.map(([lng, lat]) => [(lng - ORIGIN.lng) * KX_SHELL, (lat - ORIGIN.lat) * KY_SHELL]);
  if (ring.length > 1 && ring[0][0] === ring[ring.length - 1][0] && ring[0][1] === ring[ring.length - 1][1]) ring.pop();
  const inside = (x: number, y: number) => { let r = false; for (let a = 0, b = ring.length - 1; a < ring.length; b = a++) if ((ring[a][1] > y) !== (ring[b][1] > y) && x < (ring[b][0] - ring[a][0]) * (y - ring[a][1]) / (ring[b][1] - ring[a][1]) + ring[a][0]) r = !r; return r; };
  const toWall = (x: number, y: number) => { let d = Infinity; for (let a = 0; a < ring.length; a++) { const p = ring[a], q = ring[(a + 1) % ring.length], dx = q[0] - p[0], dy = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy || 1))); d = Math.min(d, Math.hypot(x - p[0] - t * dx, y - p[1] - t * dy)); } return d; };
  let hang = 0;
  for (const t of roofTrianglesForOutlineUncut(outer, ORIGIN, plan, 0, dims, KX_SHELL)) for (const [x, y] of t.p) if (!inside(x, y)) hang = Math.max(hang, toWall(x, y));
  return hang;
}
/** The shell's roof plan for a building: shellRoofPlan, cut at the walls only where the uncut roof hangs past them (#257). */
export function shellRoofPlanFor(outer: readonly number[][], plan: RoofPlan, dims: RoofDims): RoofPlan {
  const low = shellRoofPlan(plan);
  return low.clipToOutline && roofHangM(outer, low, dims) <= SHELL_ROOF_HANG_CLIP_M ? { ...low, clipToOutline: false } : low;
}
/** Two-pitch and broken roofs read as a hip from a shell's distance (a mansard's kink is a few pixels); 6–9× fewer triangles. */
const SHELL_ROOF_KIND: Partial<Record<RoofPlan['kind'], RoofPlan['kind']>> = { mansard: 'hipped', mansardHip: 'hipped', school: 'hipped', halfHipped: 'hipped', sawtooth: 'pitched' };
/** A parapet roof is flat behind its parapet: the shell's lid at the same height already draws it. */
const shellRoofed = (plan: RoofPlan) => plan.kind !== 'parapet';
export type FeatureChunkOptions = { /** Coarse/touch shells get their planned roof, low-poly (shellRoofPlan). */ shellRoofs?: boolean;
  /** F1 (#380): the record-mode chunk (threeBuildingMesh ChunkOptions); absent, byte-identical. */ facadeRecord?: boolean; specFor?: ChunkOptions['specFor'];
  /** `?cellRoomCells` (shopCellRooms.ts): a cellRooms chunk's z20 tile (ChunkOptions.cellTile). */ cellTile?: string };
/** roomLayout.ts: a feature added to a rooms / cellRooms list only so its neighbours lay out as in their walls chunk. */
export const ROOM_LAYOUT_ONLY = 'roomLayoutOnly';

/** Lane r24-d (farFronts.ts, `?farFronts=0` off): a coarse-tier building's shopfront in its far form. */
export function farFront(b: MeshBuilding, mode: 'walls' | 'extras' | 'coarse' | 'shell' | 'rooms' | 'cellRooms', on = farFrontsOn()): MeshBuilding {
  return on && mode === 'coarse' && b.retailFront ? { ...b, retailFront: { ...b.retailFront, far: true } } : b;
}

/**
 * A street annex (gardenSheds.ts streetAnnexParent): its wall colour is its own when measured, else the parent's when
 * measured, else its own palette guess (`*not-measured`), else the parent's (`ownHex`, `parentMeasured`, `guessHex`). Plain
 * wall cells in the parent's style, and its door or garage doors as geometry on its one street wall (annexDoors.ts;
 * the atlas has no door-alone or garage cell). With its parent outside the chunk or bare: its own walls, the doors.
 */
export type AnnexOf = { parent: string; ownHex?: string; parentMeasured?: boolean; guessHex?: string;
  /** `?annexes` (look/annexes.ts): a box against its host house. It takes the host's wall colour, tone and cell variant (its
   *  seed and wall run), period and plain cell, no door, a flat lid at its own height. */
  linked?: boolean };
export function annexDressed(b: MeshBuilding, annex: AnnexOf | undefined, all: readonly MeshBuilding[], hosts?: ReadonlyMap<string, MeshBuilding>): MeshBuilding {
  if (!annex) return b;
  if (annex.linked) {
    const host = all.find(x => x.id === annex.parent) ?? hosts?.get(annex.parent);
    if (!host || host.bare || host.plainLayer === undefined) return b;
    const plain = host.plainLayer;
    return { ...b, wallHex: host.wallHex, style: host.style, ...(host.period ? { period: host.period } : {}), seed: host.seed ?? host.id, ...(host.wallRun ? { wallRun: host.wallRun } : {}),
      bare: false, plainWalls: true, plainLayer: plain, layers: { upper: plain, ground: plain, door: plain }, extras: false, groundHex: undefined };
  }
  const doors = { ...b, oneDoor: true, annexDoor: true, extras: false };
  const parent = all.find(x => x.id === annex.parent);
  if (!parent || parent.bare || parent.plainLayer === undefined) return doors;
  const plain = parent.plainLayer;
  return { ...doors, wallHex: annex.ownHex ?? (annex.parentMeasured === false ? annex.guessHex ?? parent.wallHex : parent.wallHex), style: parent.style, ...(parent.period ? { period: parent.period } : {}), bare: false, plainWalls: true, plainLayer: plain, layers: { upper: plain, ground: plain, door: plain } };
}

/** A chunk for a group of streamed features in one look. */
/** `streets`: flat street segments near the chunk, metres from ORIGIN (streetFronts.ts); doors then go only on the street side. */
function withoutRowedUnits(built: MeshBuilding[], pool: readonly Feature[]): MeshBuilding[] {
  const rows: RowAt[] = [], seen = new Set<string>();
  for (const f of pool) {
    const t = f.properties.shopTemplate, id = String(f.properties.id);
    if (!Array.isArray(t) || typeof t[3] !== 'string' || !t[3] || seen.has(id)) continue;
    seen.add(id); rows.push({ id, key: unitNameKey({ template: String(t[0]), word: t[3] }), lng: Number(t[1]), lat: Number(t[2]) });
  }
  return built.map(b => {
    const rf = b.retailFront;
    if (!rf?.units || rf.units.length < 2) return b;
    const own = rows.find(r => r.id === b.id)?.key ?? '';
    const units = unitsNotRowedElsewhere(b.id, rf.units, rows, own);
    return units.length === rf.units.length ? b : { ...b, retailFront: { ...rf, units } };
  });
}

export function buildFeatureChunk(features: readonly Feature[], look: BuildingLook, mode: 'walls' | 'extras' | 'coarse' | 'shell' | 'rooms' | 'cellRooms' = 'walls', streets?: Float32Array, profiles: readonly StreetAppearanceProfile[] = [], contextFeatures: readonly Feature[] = [], hostOpenings: readonly ChunkHostOpeningConfig[] = [], surveyedEnvelopes: ReadonlyMap<string,SurveyedMeshBinding> = new Map(), chunkOptions: FeatureChunkOptions = {}): Chunk {
  features = towersOnWalls(features, contextFeatures, wallTopHeightM);
  const garden = features.filter(f => isAllotmentHouse(f) || isHolidayCabin(f));
  // Garden sheds draw as low muted boxes in the near tier and not at all beyond it (gardenSheds.ts). Without the
  // chunk's streets nothing is classified, so a street kiosk is never dropped for want of a street file.
  const shedStreets = streets?.length ? new SegmentGrid(streets) : null;
  // `?utilityKiosk=0` off (utilityKiosk.ts): a small low freestanding pand draws as a painted box with a flat roof.
  const kiosks = utilityKioskOn() ? kioskIds(features, contextFeatures, ORIGIN, eavesOf, ringAreaM2) : null;
  // `?shopKiosk=0` off (shopKiosk.ts): a kiosk that sells something is a painted box, not a small brick house.
  const stalls = shopKioskOn() ? shopKioskIds(features, contextFeatures, ORIGIN, eavesOf, ringAreaM2) : null;
  // Street annexes (gardenSheds.ts streetAnnexParent, `?streetAnnex=0` off): a shed-sized pand against a much taller
  // building, by a street, is not a shed: it takes its parent's wall and one door (annexDressed below).
  const annexOn = streetAnnexOn(), annexOf = new Map<string, AnnexOf>();
  let annexPool: Feature[] | undefined;
  // `?annexes` (look/annexes.ts): a garden shed or facade-less box built against a taller generic-route pand is that
  // pand's annex: its host's wall, tone and plain cell (annexDressed). Off, or with no such host: as before.
  const linkOn = annexesOn(), hostBuildings = new Map<string, MeshBuilding>();
  const linkAnnex = (f: Feature, shed: boolean): boolean => {
    const p = f.properties, streetShed = !shed && isStreetShed(f, shedStreets);
    // Coarse chunks drop garden sheds; a shed stays dropped there rather than turn into a far annex.
    if (!linkOn || (shed && mode === 'coarse') || (!shed && !streetShed && (typeof p.facade === 'string' || p.facadeStyle))) return false;
    if (p.kitWall || p.kitRoof || p.frontCarrier || p.largeTier || p.industrial || p.monumentGable || p.rowWallOnly || p.shopTemplate || p.shopKind || p.shopSignature || p.shopChain) return false;
    if (shed && gardenRoomMark(f).gardenRoom) return false;
    const pool = annexPool ??= [...features, ...contextFeatures];
    // A shed on a street stands free of its house, but it was built with it: the same brick.
    const host = annexHostOf(f, pool, ORIGIN) ?? (streetShed ? houseNear(f, pool, ORIGIN) : null), hf = host ? pool.find(x => String(x.properties.id) === host) : undefined;
    if (!host || !hf || hf.properties.kitWall || hf.properties.largeTier || hf.properties.frontCarrier) return false;
    const hb = hostBuildings.get(host) ?? meshBuildingFor(hf, look);
    if (!hb || hb.bare || hb.industrial || hb.plainLayer === undefined) return false;
    hostBuildings.set(host, hb);
    annexOf.set(String(p.id), { parent: host, linked: true });
    return true;
  };
  const marked = withTerraceSeeds(features.filter(f => !isAllotmentHouse(f) && !isHolidayCabin(f)).map(f => kiosks?.has(String(f.properties.id)) && !isGardenShed(f, shedStreets, ORIGIN) ? { ...f, properties: { ...f.properties, utilityKiosk: true } } : stalls?.has(String(f.properties.id)) ? { ...f, properties: { ...f.properties, shopKiosk: true } } : f).map(f => { if (!isGardenShed(f, shedStreets, ORIGIN)) { if (!linkAnnex(f, false) && isStreetShed(f, shedStreets)) return { ...f, properties: { ...f.properties, streetShed: true } }; return f; } const parent = annexOn ? streetAnnexParent(f, annexPool ??= [...features, ...contextFeatures], shedStreets, ORIGIN) : null; if (parent) { const hex = mappedWallHex(f.properties), pf = annexPool!.find(x => String(x.properties.id) === parent); annexOf.set(String(f.properties.id), { parent, ...(hex && wallMeasured(f.properties) ? { ownHex: hex } : {}), ...(hex && !wallMeasured(f.properties) ? { guessHex: hex } : {}), parentMeasured: !pf || wallMeasured(pf.properties) }); return f; } if (linkAnnex(f, true)) return f; return { ...f, properties: { ...f.properties, gardenShed: true, height: shedHeightM(f.properties), ...gardenRoomMark(f) } }; }), (lng, lat) => !!buurtProfileAt(lng, lat), contextFeatures, replanTerraceRoof);
  // Garden rooms need their neighbours (party walls, the main house): only built when the chunk has one.
  const roomContext = mode === 'walls' && marked.some(f => f.properties.gardenRoom) ? gardenRoomContext([...marked, ...contextFeatures]) : null;
  const featureById = new Map<string, Feature>();
  for (const f of marked) featureById.set(String(f.properties.id), f);
  const outlinePool = [...features, ...contextFeatures];
  const builtRaw = marked.filter(f => !(mode === 'coarse' && f.properties.gardenShed)).map(f => {
    const flat = mode === 'coarse' || mode === 'shell';
    // Shell roofs: the same roof decision as the detail chunk (its visual roof from the street profiles included).
    const shellRoof = flat && !!chunkOptions.shellRoofs && !f.properties.gardenShed && !f.properties.kitRoof;
    // House rows: a series member's roof is its series' (no surveyed visual roof in place of it).
    const visualRoof = (!flat || shellRoof) && profiles.length && typeof f.properties.rowSeries !== 'string' ? sourceVisualRoof(f, profiles) : undefined;
    const building = meshBuildingFor(visualRoof?.feature ?? f, look, flat && !shellRoof, visualRoof?.plan, surveyedEnvelopes.has(String(f.properties.id)) || (f.properties.roofParts && roofPartsOn()) ? undefined : drawnOutline(visualRoof?.feature ?? f, outlinePool, profiles, shedStreets));
    if (building && mode === 'walls' && f.properties.utilityKiosk && !f.properties.gardenRoom) {
      const outer = asPolygons(f.geometry)[0]?.[0], ring = outer && outer.length >= 4 ? localRing(outer) : null;
      if (ring) building.gardenRoom = { tris: kioskTriangles(ring, building.heightM, String(f.properties.id), nearestStreetPoint(ring, shedStreets)) };
    }
    if (building && roomContext && f.properties.gardenRoom) building.gardenRoom = { tris: gardenRoomTrisFor(f, building, look, roomContext, shedStreets) };
    if(building){
      const binding=surveyedEnvelopes.get(building.id),geometry=f.geometry as {type?:string;coordinates?:number[][][]};
      // House rows: a series member draws its series' roof storey, not 3DBAG's surveyed envelope over its wall top.
      if(binding&&typeof f.properties.rowSeries!=='string'&&binding.nativeParentId===building.id&&geometry.type==='Polygon'&&binding.installedFootprintFingerprint===envelopeFootprintFingerprint(geometry as {type:'Polygon';coordinates:number[][][]})&&binding.nativeMetadata.aggregateHeightM===Number(f.properties.height)&&binding.nativeMetadata.constructionYear===Number(f.properties.constructionYear)&&binding.meshOrigin.lng===ORIGIN.lng&&binding.meshOrigin.lat===ORIGIN.lat)building.surveyedEnvelope=binding;
    }
    if (building && shellRoof && building.roof && !building.surveyedEnvelope && shellRoofed(building.roof.plan)) {
      // Walls (and their windows) stop at the eaves under the low-poly planned roof, in the detail's roof colour.
      building.roof = { ...building.roof, plan: shellRoofPlanFor(building.polygons[0]?.[0] ?? [], building.roof.plan, building.roof.dims), lowPoly: true };
      building.extras = false;
    } else if (building && (mode === 'coarse' || mode === 'shell')) {
      // Keep textured windows and ground-floor doors at every distance. Simplify
      // roofs and omit relief; a plain shell made normal street views look empty.
      // A church host's raw maximum can be its towers. Its semantic kit eaves
      // must survive coarse LOD or a full-height capped shell buries the roof.
      building.heightM = f.properties.kitRoof ? wallTopHeightM(f.properties) : Number(f.properties.height) || building.heightM;
      if (isUnderHaarlemmerViaductArch(building.polygons, building.minHeightM, building.heightM)) building.heightM = Math.min(building.heightM, VIADUCT_ARCH_MAX_H_M);
      building.roof = undefined;
      building.extras = false;
      if (building.flatRoof) building.flatRoof = { ...building.flatRoof, coarse: true };
      // Continue into local facade context below: coarse LOD drops relief and
      // shaped roofs, while its existing cheap window cells keep the street rhythm.
    }
    // The centrum look (`?centrumLook=1`, centrumLook/generate.ts): far off, a look front's gable is its outline, a plain
    // point at its rise with no attic lights, stone, dress or steps (the full crown stays on the detail tier); with the
    // full crowns the look cost 85 % more shell triangles at Prins Hendrikkade. Absent the stamp, nothing changes.
    if (building && flat && f.properties.centrumLook === true && building.specRecipe?.subFronts?.some(sf => sf.step?.crown)) building.specRecipe = { ...building.specRecipe, subFronts: building.specRecipe.subFronts.map(sf => sf.step?.crown ? { ...sf, step: { ...sf.step, crown: { shape: 'point' as const, riseM: sf.step.crown.riseM, attic: 0 }, gable: 'plain' as const } } : sf) };
    if (building && (mode !== 'shell' || alignedShellRowsOn()) && profiles.length && !f.properties.kitWall && !f.properties.frontCarrier && !f.properties.largeTier && !f.properties.gardenShed && !building.industrial) {
      const localProfiles = profilesNearBuilding(profiles, building.polygons);
      if (!localProfiles.length) return building;
      const p = f.properties;
      const sourcedWall = [p.facadeMappedColour, p.sideColourSource === 'measured-accepted' ? p.sideColour : undefined].find(value => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value));
      const mappedWallHex = look === 'photo' ? sourcedWall as string | undefined : undefined;
      building.streetAppearance = { profiles: localProfiles, look, sourceHeightM: Number(f.properties.height) || building.heightM, year: p.constructionYear == null || !Number.isFinite(Number(p.constructionYear)) ? null : Number(p.constructionYear), mappedWallHex, shopfront: shopfrontOf(p), periodWallHex: periodWallOf(p) };
    }
    return building;
  }).filter((b): b is MeshBuilding => !!b).map((b, _i, all) => annexOf.size ? annexDressed(b, annexOf.get(b.id), all, hostBuildings) : b);
  // Multi-part building complex wall-colour coherence (feedback e42dc759): touching same-year parts share one brick colour.
  const complexOverrides = look === 'photo' && builtRaw.length >= 2 ? unifyComplexWalls(builtRaw.map((b): ComplexPart => {
    const p = featureById.get(b.id)?.properties ?? {};
    const yr = p.constructionYear == null || !Number.isFinite(Number(p.constructionYear)) ? null : Number(p.constructionYear);
    const authored = !!(p.kitWall || p.largeTier || p.frontCarrier || p.rowSeries || p.facadeMappedColour || specRecipeOf(p)?.wallHex || wallMeasured(p) || b.recipe?.wallHex || frontWall(b.id) || prewarWall(b.id) || postwarWall(b.id));
    const eligible = !b.bare && !b.industrial && !p.gardenShed && !p.utilityKiosk && !p.streetShed && (b.polygons[0]?.[0]?.length ?? 0) >= 3;
    return { id: b.id, ring: b.polygons[0]?.[0] ?? [], year: yr, heightM: b.heightM, style: b.style, wallHex: b.wallHex, ...(b.wallRun ? { wallRun: b.wallRun } : {}), authored, eligible, ...(handReadWall(wholePandId(p)) ? { fixed: true } : {}) };
  }), ORIGIN.lat) : null;
  const builtWalls = complexOverrides?.size ? builtRaw.map(b => { const ov = complexOverrides.get(b.id); return ov ? { ...b, wallHex: ov.wallHex, ...(ov.wallRun ? { wallRun: ov.wallRun } : {}) } : b; }) : builtRaw;
  // A terrace of post-war houses shares its floor bands, or has none (postwarKit/fronts.ts).
  const builtLevel = builtWalls.some(b => b.postwarFront) ? levelRunBands<MeshBuilding>(builtWalls, b => { const run = featureById.get(b.id)?.properties.wallRun; return typeof run === 'string' && run ? run : null; }, b => postwarStoreys(b.heightM - b.minHeightM)) : builtWalls;
  // `shopHost` (groundFloor/unitClear.ts): a unit naming the business a pand nearby draws as its own row is that pand's.
  const built = shopHostOn() && !hostPuiOn() && builtLevel.some(b => (b.retailFront?.units?.length ?? 0) > 1) ? withoutRowedUnits(builtLevel, [...marked, ...contextFeatures]) : builtLevel;
  // Old houses out of true (crooked/crooked.ts, `?crooked=1`): the mesher draws their party walls, and they are bent when built.
  const beside = new Set<string>(), crooked = crookedIn(outlinePool, outlinePool, shedStreets, beside);
  if (crooked.size) for (const b of built) { const c = crooked.get(b.id); if (c || beside.has(b.id)) b.sides = c?.front ?? true; if (c?.joints.length) b.joints = c.joints; }
  const layoutOnly = new Set(mode === 'rooms' || mode === 'cellRooms' ? features.filter(f => f.properties[ROOM_LAYOUT_ONLY] === true).map(f => String(f.properties.id)) : []);
  const chunk = buildChunk(built.flatMap(b => { const f = featureById.get(b.id); return f ? withLowJuts(withoutPieceSteps(withRoofParts(b, f.properties), f, outlinePool, shedStreets), f.properties, asPolygons(f.geometry)) : [b]; }).flatMap(b => b.setbackCrown ? withSetbackCrown(b, look) : [b]).map(b => farFront(b, mode)), ORIGIN, mode === 'coarse' ? 'walls' : mode, streets, contextFeatures.flatMap(f=>{const roofed=(mode==='coarse'||mode==='shell')&&!!chunkOptions.shellRoofs&&!f.properties.gardenShed&&!f.properties.kitRoof;const b=meshBuildingFor(f,look,(mode==='coarse'||mode==='shell')&&!roofed);if(b){const binding=surveyedEnvelopes.get(b.id),g=f.geometry as {type?:string;coordinates?:number[][][]};if(binding&&typeof f.properties.rowSeries!=='string'&&binding.nativeParentId===b.id&&g.type==='Polygon'&&binding.installedFootprintFingerprint===envelopeFootprintFingerprint(g as {type:'Polygon';coordinates:number[][][]})&&binding.nativeMetadata.aggregateHeightM===Number(f.properties.height)&&binding.nativeMetadata.constructionYear===Number(f.properties.constructionYear)&&binding.meshOrigin.lng===ORIGIN.lng&&binding.meshOrigin.lat===ORIGIN.lat)b.surveyedEnvelope=binding;}if(b&&(mode==='coarse'||mode==='shell')&&!(roofed&&b.roof&&shellRoofed(b.roof.plan))){b.heightM=f.properties.kitRoof?wallTopHeightM(f.properties):Number(f.properties.height)||b.heightM;b.roof=undefined;}return b?withLowJuts(withRoofParts(b,f.properties),f.properties,asPolygons(f.geometry)):[];}), hostOpenings, chunkOptions.facadeRecord ? { facadeRecord: true, ...(chunkOptions.specFor ? { specFor: chunkOptions.specFor } : {}) } : chunkOptions.cellTile || layoutOnly.size ? { ...(chunkOptions.cellTile ? { cellTile: chunkOptions.cellTile } : {}), ...(layoutOnly.size ? { layoutOnly } : {}) } : {});
  bendChunk(chunk, crooked);
  // F1 record mode: allotment houses are appended in the legacy layout only (no record arrays for them yet).
  if (!garden.length || mode === 'extras' || mode === 'rooms' || mode === 'cellRooms' || chunk.record) return chunk;
  const flatLayer = (BAY_LAYER_COUNT) + 3;
  return appendAllotmentHouses(chunk, garden, ORIGIN, flatLayer, mode === 'coarse' || mode === 'shell');
}
