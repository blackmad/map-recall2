/**
 * City look: one material system for every building mesh (`?cityLook=1`).
 *
 * Before this, three parallel systems dressed buildings (docs/plans/
 * digital-twin-direction-20261013.md §2 "Look"):
 *  - the streamed city's `DataArrayTexture` bay cells (bayTextures.ts via
 *    threeBuildingsBrowser.ts `buildLookTextures`, unlit RawShaderMaterial or
 *    the lit `litFacadeMaterial.ts`);
 *  - recipe houses (buildingRecipe/recipeLook.ts: one CanvasTexture per slot,
 *    their own unlit shader or Lambert);
 *  - building types (buildingTypes/runtime.ts `mergedShaders`: recipe look
 *    with per-vertex sampler index);
 * and landmark GLBs carried their own flat materials. A landmark, a recipe
 * house and a generic extrusion never sampled the same brick under the same
 * light.
 *
 * Here there is one texture array whose layers are the bay cells followed by
 * the slot table (`SLOT_LAYERS`: brick, stucco, stone, white, door, glass,
 * pantile, slate, flat roof), one set of vertex attributes on every building
 * mesh (`layer`, `tint`, `accent`, `hidden`), and one shader in two variants:
 *  - unlit: the city's baked shade (default frame; `tint.a` on facade chunks,
 *    the same fixed light computed from the normal on GLB meshes);
 *  - lit: Lambert under the shared frame's one rig (rendererShared/lightRig.ts),
 *    diffuse only (docs/LOOK.md §Light).
 *
 * Facade chunks index the bay layers directly (`layer` = absolute layer, as
 * the chunk builder writes it). Slot meshes (recipe, landmark and building-type
 * GLBs) write the slot ordinal and the shader adds `slotBase`, because the
 * bay part of the array differs in length per Building look (196 layers for
 * photo, 256 for procedural) and the slot layers follow it.
 *
 * Inside the shared frame (one renderer) slot meshes sample the facades' own
 * array (`bindAtlas`), so it is literally one texture. In the legacy layers
 * each layer owns a WebGLRenderer, so a texture would upload once per
 * renderer; there slot meshes use a small array holding only the slot layers
 * (painted by the same code, same pixels).
 *
 * Flag off, nothing here runs: every adapter keeps its previous code path.
 */
import { drawnSlot } from '../landmarks/materialSlots.ts';
import { glassCutGlsl } from '../signFlush.js';
import { modelWallFloorOn, modelWallTint } from './modelWallFloor.ts';
import { contactShadeDefines, injectContactShade } from './contactShadeGlsl.ts';
import { injectRoofDepth, roofDepthDefines } from './roofDepth.ts';
import { installThinFade } from './thinFade.ts';
import { optOutFog } from './depthFade.ts';
import { CITY_BRICK_LIGHTNESS, CITY_ROOF, PERIOD_FROM, PHOTO_WALL_CELL_MEAN, SLOT_CELL, SLOT_TILE_M, cityTint, glassSlotTint, isMeasuredTint, type TintSource, hexToRgb, hslToRgb, rgbToHex, rgbToHsl, type MaterialSlot, type SlotCell } from './palette.ts';
import { inferMaterialSlot, isMaterialSlot, isWhiteWord, INFERRED_SLOT_SOURCE } from './materialSlotInference.ts';
import { paintBrick20Canvas, paintBrickCanvas, paintDoorCanvas, paintGlassCanvas, paintGlassTintCanvas, paintStoneCanvas, paintStuccoCanvas, paintWhiteCanvas, paintWhiteStuccoCanvas, roofCanvas } from './slotCells.ts';
import { HIGHLIGHT_GLSL, highlightDefines } from './highlight.ts';
import { WINDOW_GRID_BOX_GLSL, WINDOW_GRID_GLSL, windowGridDefaults, windowGridLook, type WindowGridLook } from './windowGridGlsl.ts';
import { chunkReturnsOn } from './chunkReturns.ts';
import { HIGH_ANISOTROPY, pageTextureParams } from './texturePolicy.ts';
import { crispLettersOn } from './crispLetters.ts';
import { FACADE_TIER_GLSL, FACADE_TIER_OFF, ROOF_LAYERS_OFF, ROOF_TIER_GLSL, cellTapsUniform, facadeTierAnisoUniform, roofTierUniform } from '../roofTier.ts';
import { SCAN_RELIEF, SCAN_WALL_DECLS, scanTexture, scanOn } from './scannedSurfaces.ts';
import { FOOT_FADE_M, FOOT_M, FOOT_PER_M, FOOT_ZERO_M, softEdgesOn } from './brickFoot.ts';
import { BAKED_SHADE_GLSL } from '../rendererShared/lightRig.ts';
import { sceneLookFrom, sceneSlotHex, type SceneLook } from './sunny.ts';
import { ruledSlotSource } from './wallRule.ts';
import { brickLiftV2Tint } from './brickLift.ts';
import { capModelBrick, fitStockBrick, readHouseWall, readStockBrick } from './wallFit.ts';
import type { ReadBrick } from './stockBrickRead.ts';
import { photoMatchedWallTint, type WallExposure } from './chunkWallExposure.ts';
import { accentGlsl, packMask } from './maskPacking.ts';
import { BOARDS_FRAGMENT, BOARDS_VERTEX } from './boards.ts';
import { CELL_DEBUG_GLSL, CELL_INSET_GLSL, WINDOW_SDF_GLSL, windowInsetGlsl, windowInsetMix, windowInsetOn, windowSdfBandUniforms, windowSdfEnabled, windowSdfGlsl, type CellDebug } from './windowSdf.ts';
import { FACADE_RECORD_GLSL, FACADE_RECORD_VERTEX_BODY, FACADE_RECORD_VERTEX_DECLS } from './facadeShader.ts';
import { WALL_UV_UNIT_M } from '../world/shellMesh.ts';
import { CLEAR_WINDOWS, PANE_MAX_M, SOFT_GLASS } from './clearWindows.js';
import { HOME_ROOMS, HOME_ROOM_SET } from './homeRooms.js';
import { TIME } from './timeOfDay.js';
import { homeArtUniforms, type HomeArtUniforms } from './homeArt.js';
import { GLASS_DEBUG_CLASSES, GLASS_FINISH_EXTRA, GLASS_REFLECT_GLSL, GLASS_VIEW_COHERENT_GLSL, GLASS_VIEW_GLSL, GLASS_HOUSE_GRID_M, glassCoherentEnabled, glassDebugEnabled, glassCostEnabled, glassCostTrack, glassReflectEnabled, glassViewEnabled, isGlassFinish, type GlassFinish } from './glassReflect.ts';
import { SHOP_INTERIOR_FRAGMENT_DECLS, SHOP_INTERIOR_VERTEX_BODY, SHOP_INTERIOR_VERTEX_DECLS } from './shopInteriorGlsl.ts';
import { paneFillDefines } from '../shopCellRooms.ts';
import { oneShopOn } from '../retailBays/flag.ts';
import { urlParams } from '../urlParams.ts';

// ---------------------------------------------------------------------------
// Flag
// ---------------------------------------------------------------------------

export const CITY_LOOK_PARAM = 'cityLook';

/**
 * On by default since 2026-10-30 (#137, decision A: level 1 after the #135 re-level). `?cityLook=0`, or
 * `window.__canalRecallCityLook = false` before the bundles run, is the opt-out that draws the legacy flat-colour path.
 */
export function cityLookEnabled(search?: string): boolean {
  try {
    const g = globalThis as any;
    if (search === undefined && g.__canalRecallCityLook === false) return false;
    if (search === undefined && g.__canalRecallCityLook === true) return true;
    return urlParams(search ?? g.location?.search ?? '').get(CITY_LOOK_PARAM) !== '0';
  } catch { return true; }
}

// ---------------------------------------------------------------------------
// The slot table: which layer each slot samples, at what scale and gain
// ---------------------------------------------------------------------------

/** Cells only the city look paints: the 20th-century brick and the smooth white render (variants, chosen per mesh). */
export type SlotVariantCell = 'brick20' | 'whiteStucco' | 'glassTint';

export type SlotLayer = {
  cell: SlotCell | 'white' | SlotVariantCell;
  /** Texture repeat in metres (glass: 0..1 per pane on authored UVs). */
  tileM: number;
  /** Clamp authored UVs to one tile (glass panes); on box-projected UVs a clamped layer takes one flat sample (BOX_PANE_UV). */
  clampUv: boolean;
  /**
   * Lit variant only: gain on the cell so its mean is ~1 and the lit wall
   * shows its tint (the brick cell is lifted to 225/255 for the baked shade;
   * look/palette.ts `litWallGain` does the same for the bay cells).
   */
  litGain: number;
  /** Lit variant only: constant sky tint added to glazing (view-independent "reflection", landmarkShading.ts). */
  skyTint: boolean;
};

/**
 * Lit city look only: the level of tinted walls and roofs under the shared rig.
 * Slot tints pass through `cityTint`, which lifts a mid-grey `#808080` brick to
 * the city's brick lightness (L 0.57), and the lifted cell is gained back to a
 * mean of 1 (`litWallGain`), so the reference brick read 117 / 107 / 78 (south /
 * west / north), above docs/LOOK.md's 95–110 sun-side band. 0.9 on the cell (sRGB,
 * before linearisation) lands it at ~105 / 97 / 70. Applied to the facade
 * chunks' tinted texels (walls and roofs: `wallGain × level`) and to the slot
 * layers they correspond to (brick, stucco, stone, roofs), so parity holds;
 * frames, paint, doors and glass (untinted in the bay cells) keep their level.
 * The unlit (default frame) variant is the city's baked look and is unchanged.
 */
export const CITY_LIT_LEVELS: Readonly<Record<SceneLook, number>> = { legacy: 0.9, sunny: 1 };
/**
 * Re-levelled against the sunny frame (lane citylook-relevel, 2026-10-30): the sunny rig's exposure is solved so a wall
 * facing the sun draws its albedo (look/sunny.ts SUNNY_EXPOSURE), so the legacy rig's 0.9 only darkened the city look
 * (flag on read 5-6 luma under flag off). In the sunny look the level is 1 and the city look's chunks and unmeasured
 * brick take the sunny wall exposure like the default look's (`litFacadeWallGain`, chunkWallExposure.ts
 * `photoMatchedWallTint`); `?look=legacy` keeps 0.9 and the plain gains.
 */
export const cityLitLevel = (look: SceneLook = sceneLookFrom()): number => CITY_LIT_LEVELS[look];
export const CITY_LIT_LEVEL = cityLitLevel();
/** The photo look's chunk wall gain (palette.ts `litWallGain`): roof slots follow the chunk roofs, which take it too. */
const LIFT = 255 / PHOTO_WALL_CELL_MEAN;
/**
 * Lit, every wall cell is gained to a mean of 1 so the wall shows its tint, as
 * the brick cell is (gallery review 2026-10-13: stone at its cell mean 228/255
 * and the level read 17–20 % under flag off on stone gates and fronts:
 * Rasphuispoort, Haarlemmerpoort, Scheepvaartmuseum). Means of the painted
 * cells in slotCells.ts.
 */
const STONE_GAIN = 255 / 228, STUCCO_GAIN = 255 / 243, WHITE_STUCCO_GAIN = 255 / 246;

/** Layer order after the bay cells. Append only: the ordinal is written into slot meshes. */
export const SLOT_LAYERS: readonly SlotLayer[] = [
  { cell: 'brick', tileM: SLOT_TILE_M.brick, clampUv: false, litGain: LIFT * CITY_LIT_LEVEL, skyTint: false },
  { cell: 'stucco', tileM: SLOT_TILE_M.stucco, clampUv: false, litGain: STUCCO_GAIN * CITY_LIT_LEVEL, skyTint: false },
  { cell: 'stone', tileM: SLOT_TILE_M.stone, clampUv: false, litGain: STONE_GAIN * CITY_LIT_LEVEL, skyTint: false },
  { cell: 'white', tileM: 1, clampUv: false, litGain: 1, skyTint: false },
  { cell: 'door', tileM: SLOT_TILE_M.door, clampUv: false, litGain: 1, skyTint: false },
  { cell: 'glass', tileM: SLOT_TILE_M.glass, clampUv: true, litGain: 1, skyTint: true },
  { cell: 'tile', tileM: SLOT_TILE_M.roofTile, clampUv: false, litGain: LIFT * CITY_LIT_LEVEL, skyTint: false },
  { cell: 'slate', tileM: SLOT_TILE_M.slate, clampUv: false, litGain: LIFT * CITY_LIT_LEVEL, skyTint: false },
  { cell: 'flat', tileM: SLOT_TILE_M.bitumen, clampUv: false, litGain: LIFT * CITY_LIT_LEVEL, skyTint: false },
  // 2026-10-13 review: variants. The 20th-century brick is painted lighter (mean BRICK20_CELL_MEAN) and keeps the
  // canal brick's gain, so it renders lighter by that ratio; the white render is gained to its mean like stucco.
  { cell: 'brick20', tileM: SLOT_TILE_M.brick, clampUv: false, litGain: LIFT * CITY_LIT_LEVEL, skyTint: false },
  { cell: 'whiteStucco', tileM: SLOT_TILE_M.stucco, clampUv: false, litGain: WHITE_STUCCO_GAIN * CITY_LIT_LEVEL, skyTint: false },
  // 2026-10-14: measured glass (`tintSource: 'measured'`): the stock pane in grey at full strength, tinted to the measured colour (palette.ts `glassTintCellValue`, `cityMeasuredGlassTint`; the L >= 0.40 floor went 2026-12-01). An authored kit glass tint samples it too (`glassSlotTint`).
  { cell: 'glassTint', tileM: SLOT_TILE_M.glass, clampUv: true, litGain: 1, skyTint: true },
];
export const SLOT_LAYER_COUNT = SLOT_LAYERS.length;

const CELL_ORDINAL: Readonly<Record<SlotLayer['cell'], number>> = Object.fromEntries(SLOT_LAYERS.map((l, i) => [l.cell, i])) as any;

/** What picks a slot's variant layer. */
export type SlotVariantHints = {
  /** BAG construction year of the building: brick from PERIOD_FROM.school (1915, docs/LOOK.md era scheme) on is the 20th-century brick. */
  year?: number | null;
  /** The material is named for white (`white`, `cream`, `ivory`): the smooth white render rather than the grained stucco. */
  white?: boolean;
  /**
   * `measured`: the tint is a surveyed colour. Brick/accent skip the city clamp (palette.ts `cityMeasuredWallTint`) and
   * always sample the canal brick, whose mean that tint divides by (the lighter 20th-century cell drew a measured wall
   * 0.02-0.03 L light); glass samples the grey measured-glass pane in the measured colour (`cityMeasuredGlassTint`).
   */
  source?: TintSource;
  /** The white a measured tint was recorded under (the `tintWhitePoint` glTF extra), for the sunny look's exposure. */
  whitePoint?: string | null;
  /** The model's walls were matched to a photo under this exposure (street chunks, look/chunkWallExposure.ts). */
  exposure?: WallExposure | null;
  /** The material's `windowGrid` extra: the wall takes the shader window grid (WINDOW_GRID_LAYER_FLAG). */
  windowGrid?: boolean;
};

/**
 * The shader window grid (`otherWalls: 'window-grid'`, lane newbuild-kit-20261110; feedback 75242f30 "why no windows"):
 * a large house's unlisted walls stay one blank quad per panel in the GLB (no triangles added: the 12k gate), and the
 * slot ordinal carries this flag so the slot shader paints a window per bay and storey from the metre UVs. A pale frame
 * round dark glass, untinted; the wall between keeps its cell and tint. Every other slot mesh is unchanged.
 */
export const WINDOW_GRID_LAYER_FLAG = 64;
// The grid's pitch, window box and GLSL live in windowGridGlsl.ts (shared with the building-page galleries, which paint
// the same grid on the raw GLB: feedback 13fa7f).
export { WINDOW_GRID_BAY_M, WINDOW_GRID_STOREY_M, WINDOW_GRID_BOX } from './windowGridGlsl.ts';

/** Brick from this year on samples the 20th-century brick (docs/LOOK.md "One era scheme"). */
export const BRICK20_FROM = PERIOD_FROM.school;

/** The slot layer (ordinal after the bay cells) a material slot samples. Frame and paint read plain white. */
export function slotLayerOf(slot: MaterialSlot, hints: SlotVariantHints = {}): number {
  const base = slotBaseLayerOf(slot, hints);
  return hints.windowGrid && WINDOW_GRID_CELLS.has(SLOT_CELL[slot]) ? base + WINDOW_GRID_LAYER_FLAG : base;
}
/** Wall cells the window grid paints on (glass, doors, frames and roofs never take it). */
const WINDOW_GRID_CELLS: ReadonlySet<string> = new Set(['brick', 'stucco', 'stone']);
function slotBaseLayerOf(slot: MaterialSlot, hints: SlotVariantHints): number {
  const cell = SLOT_CELL[slot], measured = hints.source === 'measured';
  if (cell === 'glass' && measured) return CELL_ORDINAL.glassTint;
  if (cell === 'brick' && !measured && typeof hints.year === 'number' && hints.year >= BRICK20_FROM) return CELL_ORDINAL.brick20;
  if (cell === 'stucco' && hints.white) return CELL_ORDINAL.whiteStucco;
  return cell === 'frame' ? CELL_ORDINAL.white : CELL_ORDINAL[cell];
}

/** Shader parameters per slot layer: x = 1 / tile metres, y = clamp UVs, z = lit gain, w = sky tint. */
export function slotParams(): [number, number, number, number][] {
  return SLOT_LAYERS.map(l => [1 / l.tileM, l.clampUv ? 1 : 0, l.litGain, l.skyTint ? 1 : 0]);
}

/** Bytes of the slot layers in a colour (RGBA) + mask (RG) array pair, with mipmaps. */
export function slotLayerBytes(size: number): number {
  return Math.round(SLOT_LAYER_COUNT * size * size * 6 * 4 / 3);
}

/**
 * Light slate keeps its lightness (gallery review 2026-10-13). `cityRoofTint`
 * maps every slate onto three city tones, the lightest L 0.38 (#5a6068), and the
 * slate cell darkens by its mean (~0.8). Landmark builders paint lead, zinc and
 * pale slate roofs L 0.45–0.58 (Keizersgrachtkerk #707e86, Koningskerk #7a7d7f,
 * Van Gendt Hallen #6f7478, fire station IJsbrand #8f9698, …): they came out
 * 15–25 % darker than flag off, roof-dominated models most. Above the city
 * tones' range the authored grey stays, divided by the cell mean so cell × tint
 * lands on the authored lightness; at or below it the city tones apply as before.
 */
export const SLATE_KEEP_FROM_L = 0.38;
const SLATE_CELL_MEAN = 0.8;
/** Authored slate darker than this takes the darkest measured slate (CITY_ROOF.slate[1]); otherwise the default (slate[0]). */
export const DARK_SLATE_BELOW_L = 0.27;
/**
 * A level face of an inferred slate material is a flat roof (re-level 2026-10-30). The landmark kit paints every roof
 * `slate` #4a525d, flat decks included (Theater Amsterdam, the Stedelijk, Studio K, ARCAM's deck), so the city look drew
 * them as pitched slate. Faces whose normal is within ~14° of up sample the flat-roof cell with the bitumen tint
 * (`cityRoofTint('bitumen')`): the dark bitumen the streamed city's flat roofs take, not a pale slate.
 */
export const LEVEL_ROOF_MIN_UP = 0.97;
/**
 * Mid-grey joinery keeps its colour (gallery review 2026-10-13). `cityFrameTint`
 * pulls every frame with L ≥ 0.5 75 % towards the city's cream frame. That is
 * right for white window frames, but 122 legacy landmark models paint `frame`
 * the builders' default grey-green #9daaa8 (L 0.64), on mullions and on whole
 * claddings (ARCAM, the Faralda crane, Nieuw Dakota, the NDSM warehouse turned
 * cream, 15–25 % lighter). Only near-white frames (L ≥ 0.75) take the cream.
 */
export const FRAME_CREAM_FROM_L = 0.75;
/**
 * Dark stone keeps its lightness (gallery review 2026-10-13). `cityStoneTint`
 * floors stone at L 0.62 and mixes it 45 % into the city's pale stone: right for
 * sandstone dressings, wrong for the dark stone of 7 models (the Trippenhuis'
 * dark sandstone front #7c7870 read +19 %; Electric Ladyland, Overtoom 197, the
 * Haparandaweg blocks' dark stone bases). Below this lightness the authored
 * colour stays (the lit stone cell is gained to a mean of 1, so it shows as authored).
 */
export const STONE_KEEP_BELOW_L = 0.5;
/**
 * Grey brick stays grey (gallery review 2026-10-13). `cityWallTint` floors
 * brick saturation at 0.12 (panorama samples are hazy), which gives a neutral
 * brick whatever hue its last bits carry: 47 models' `greyBrick` #7d7871 went
 * beige, fire station IJsbrand's #696a65 olive, Anton's #525255 violet, Dirk's
 * #a4afad teal. Below this saturation the authored saturation stays; the
 * lightness lift into the city brick range still applies.
 */
export const GREY_BRICK_BELOW_S = 0.12;
/**
 * A red or brown roof named slate is a tiled or copper roof (gallery review
 * 2026-10-13: the American Hotel, Christ Church Groenburgwal, fire station
 * Dirk, Petrus en Paulus, the Ronde Lutherse Kerk dome came out slate grey).
 * Brick hue with saturation ≥ 0.2 takes the pantile
 * tint instead of a slate tone (0.15 also caught Podium Mozaïek's brown-grey
 * #655348 slate and turned it red: 0.2 keeps it slate).
 */
const isRedRoof = (h: number, s: number) => (h < 45 || h > 340) && s >= 0.2;

/**
 * The city look's tint for a slot: `cityTint` (the one palette mapping, shared
 * with the legacy recipe look) with the review corrections above. Flag off
 * never calls this.
 */
export function cityLookTint(slot: MaterialSlot, hex: string, source?: TintSource | null, look: SceneLook = sceneLookFrom(), white?: string | null, brickLift = false, modelWall = false): string {
  // A model's unmeasured brick is never drawn stronger than a photographed one (look/wallFit.ts capModelBrick).
  if (modelWall && (slot === 'brick' || slot === 'accent') && !isMeasuredTint(slot, source)) {
    const drawn = cityLookTint(slot, hex, source, look, white, brickLift);
    return capModelBrick(modelWallFloorOn() ? modelWallTint(drawn, hex) : drawn, hex);
  }
  // Sunny look: a measured wall is first brought from its crop's white point to a sunlit white (look/sunny.ts);
  // painted stone and glass keep their own rules.
  if (isMeasuredTint(slot, source)) return cityTint(slot, sceneSlotHex(slot, hex, source, look, white), source);
  if (slot === 'brick' || slot === 'accent') hex = fitStockBrick(hex);
  const rgb = hexToRgb(hex), [h, s, l] = rgbToHsl(rgb);
  if (slot === 'slate' && isRedRoof(h, s)) return cityTint('roofTile', hex);
  // brickLift v2 (look/brickLift.ts), asked for by the generic building tiles only (writeTile.ts appendBuckets; recipes and landmarks keep
  // their authored-against lift): a dark brick lifts by a small offset and may draw dark; pale, white and buff fall through.
  if ((slot === 'brick' || slot === 'accent') && brickLift) { const lifted = brickLiftV2Tint(hex); if (lifted) return lifted; }
  if ((slot === 'brick' || slot === 'accent') && s < GREY_BRICK_BELOW_S) return rgbToHex(hslToRgb([h, s, Math.min(CITY_BRICK_LIGHTNESS[1], Math.max(CITY_BRICK_LIGHTNESS[0], 0.12 + l * 0.9))]));
  if (slot === 'slate' && l > SLATE_KEEP_FROM_L) return rgbToHex(hslToRgb([h, Math.min(s, 0.12), Math.min(0.72, l / SLATE_CELL_MEAN)]));
  // Dark authored slate takes the city's default measured slate, the darkest one below DARK_SLATE_BELOW_L, never the
  // lightest (re-level 2026-10-30: `cityRoofTint`'s thresholds date from the old near-black tones and sent the landmark
  // kit's #4a525d, L 0.33, to the lightest measured slate #8c939c, +80 % luma on every landmark roof).
  if (slot === 'slate') return l < DARK_SLATE_BELOW_L ? CITY_ROOF.slate[1] : CITY_ROOF.slate[0];
  if (slot === 'frame' && l >= 0.5 && l < FRAME_CREAM_FROM_L) return rgbToHex(rgb);
  if (slot === 'stone' && l < STONE_KEEP_BELOW_L) return rgbToHex(rgb);
  return cityTint(slot, hex);
}

/**
 * A slot mesh's `tint` attribute value: the slot colour mapped into the city range, sRGB bytes. A street chunk's walls
 * (with an exposure record) take their photo-matched gain. A GLB with no exposure record does NOT take the sunny look's
 * generic gain here (chunkWallExposure.ts UNRECORDED_GAIN_SLOTS, #73): that gain matches a GLB to the default look's
 * lit facades (`litFacadeWallGain`), but the city look's facade chunks keep the plain `litWallGain`
 * (threeBuildingsBrowser.ts), so in the city look the generic gain would put recipe houses and landmarks ~6 luma over
 * the chunks they stand beside (building-look.spec "share one brick", #76). Re-levelling the city look against the
 * sunny frame must lift chunks and slots together.
 */
export function slotTintBytes(slot: MaterialSlot, hex: string, source?: TintSource | null, look: SceneLook = sceneLookFrom(), white?: string | null, exposure?: WallExposure | null, brickLift = false, modelWall = false): [number, number, number, number] {
  const tint = cityLookTint(slot, hex, source, look, white, brickLift, modelWall);
  // Since the re-level (2026-10-30) the city look's chunks take the sunny wall exposure (litFacadeWallGain), so an
  // unrecorded GLB's brick takes it too, as in the default look (#73): `photoMatchedWallTint` with no exposure record.
  const gained = photoMatchedWallTint(slot, tint, exposure ?? null, source, look);
  // The cap comes last (2026-12-22): a chunk's gain multiplies the capped colour, and its measured walls had no cap at all, so
  // brown rows drew orange (Nassaukade 145). A measured wall is held to it too: no photo of a brick wall shows more.
  const [r, g, b] = hexToRgb(modelWall && (slot === 'brick' || slot === 'accent') ? capModelBrick(gained, hex, undefined, true) : gained);
  return [r, g, b, 255];
}

// ---------------------------------------------------------------------------
// Painting the slot layers (browser: canvases)
// ---------------------------------------------------------------------------

function slotCanvas(doc: Document, cell: SlotLayer['cell'], brick: CanvasImageSource | null): HTMLCanvasElement {
  switch (cell) {
    case 'brick': return paintBrickCanvas(doc, brick);
    case 'brick20': return paintBrick20Canvas(doc, brick);
    case 'stucco': return paintStuccoCanvas(doc);
    case 'whiteStucco': return paintWhiteStuccoCanvas(doc);
    case 'stone': return paintStoneCanvas(doc);
    case 'white': case 'frame': return paintWhiteCanvas(doc);
    case 'door': return paintDoorCanvas(doc);
    case 'glass': return paintGlassCanvas(doc);
    case 'glassTint': return paintGlassTintCanvas(doc);
    case 'tile': return roofCanvas(doc, 'tile');
    case 'slate': return roofCanvas(doc, 'slate');
    case 'flat': return roofCanvas(doc, 'flat');
  }
}

/** The slot layers' cells, drawn at their own sizes. */
export const slotCanvases = (doc: Document, brick: CanvasImageSource | null): HTMLCanvasElement[] => SLOT_LAYERS.map(layer => slotCanvas(doc, layer.cell, brick));

/**
 * The slot layers as texture-array pixels (`size` square, rows bottom-up like
 * `buildLookTextures`): colour RGBA and mask RG (r = 255: the whole cell takes
 * the tint; g = 0: no accent).
 */
export function paintSlotLayers(doc: Document, brick: CanvasImageSource | null, size: number, cells: readonly CanvasImageSource[] = slotCanvases(doc, brick)): { colour: Uint8Array; mask: Uint8Array } {
  const px = size * size, colour = new Uint8Array(px * 4 * SLOT_LAYER_COUNT), mask = new Uint8Array(px * 2 * SLOT_LAYER_COUNT);
  const scratch = doc.createElement('canvas'); scratch.width = scratch.height = size;
  const ctx = scratch.getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = 'high';
  SLOT_LAYERS.forEach((_layer, i) => {
    ctx.clearRect(0, 0, size, size);
    ctx.drawImage(cells[i], 0, 0, size, size);
    const pixels = ctx.getImageData(0, 0, size, size).data;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const from = ((size - 1 - y) * size + x) * 4, at = i * px + y * size + x;
      colour[at * 4] = pixels[from]; colour[at * 4 + 1] = pixels[from + 1]; colour[at * 4 + 2] = pixels[from + 2]; colour[at * 4 + 3] = 255;
      mask[at * 2] = 255; mask[at * 2 + 1] = 0;
    }
  });
  return { colour, mask };
}

/** The city's brick photo, from the page's folder. */
export const CITY_BRICK_PATH = 'materials/ambientcg/Bricks057/colour.jpg';

/** Decode the city's brick photo (Bricks057); null keeps the drawn bond. */
export async function loadCityBrick(doc: Document = document): Promise<HTMLImageElement | null> {
  const image = new Image();
  image.src = new URL(CITY_BRICK_PATH, doc.baseURI).href;
  try { await image.decode(); return image; } catch { return null; }
}

// ---------------------------------------------------------------------------
// Shaders
// ---------------------------------------------------------------------------

/** What a material draws. */
export type CityVariant = {
  /** Lit under the shared rig (Lambert) or the city's baked shade. */
  lit: boolean;
  /** `chunk`: streamed facade chunks (absolute layer, shade in tint.a, no normals). `slot`: GLB meshes. */
  kind: 'chunk' | 'slot';
  /** Slot meshes: `uv` = authored UVs in metres; `box` = box projection from object position (landmark GLBs have no UVs). */
  uv?: 'uv' | 'box';
  /** Drawn in highlight yellow (the active landmark); a variant, because slot materials are shared. */
  highlight?: boolean;
  /** Desaturated neighbour of the highlight (`?highlight=c`, look/highlight.ts). */
  dim?: boolean;
  /** three.js side (FrontSide 0, BackSide 1, DoubleSide 2). */
  side?: number;
  /**
   * The dark lining of an open shop bay (`canalhouseSurface: 'void'`): a backdrop. Near the camera its depth is pushed
   * back along the view ray, so the live shop's room, which runs on behind the piers from bay to bay, draws over the
   * lining's side walls; where no room stands the lining still closes the building.
   */
  lining?: boolean;
  /** Drawn without the depth fade (look/depthFade.ts): catalogue landmarks stay crisp at any distance. */
  noFade?: boolean;
  /** Facade chunks under the complementary dissolve (SWAP_SLOTS): `swapSlot` attribute, `citySwapUnder` / `cityUnder` uniforms. */
  swap?: boolean;
  /** Facade chunks: `?cellDebug=rho` paints the facade tier's texels per pixel as flat classes (look/windowSdf.ts). */
  cellDebug?: CellDebug;
  /** Facade chunks with the window table but painted windows (phones): painted windows and doors set back into the wall. */
  inset?: boolean;
  /** Facade chunks: analytic window frames, glass and muntins from the layer's window table (look/windowSdf.ts, `?windowSdf=0`). */
  windows?: boolean;
  /** Facade chunks: windows outlast the depth fade's detail blend (FAR_WINDOWS, look/windowSdf.ts `?farWindows=0`): the analytic ones with `windows`, else the painted cell. */
  farWindows?: boolean;
  /** Facade chunks: a mip bias on the cell sample (roofTier.ts CELL_LOD_BIAS, look/cellMips.ts `?cellLodBias=`). */
  lodBias?: boolean;
  /** Facade chunks: the anisotropy-aware facade tier (roofTier.ts CELL_TIER_ANISO, `?cellTierAniso=0`, lane R3-D #233). */
  aniso?: boolean;
  /** Facade chunks: the footprint prefilter of the cell sample (roofTier.ts CELL_TAPS, `?cellTaps=1`, lane R4-D #246). */
  taps?: boolean;
  /**
   * F1 (#380, `?shaderFacades=1`): a record mesh (SHEL level 3 / a record-mode chunk) drawn by the parametric facade
   * shader (look/facadeShader.ts) from the per-pand record texture. Lit chunk variants only; absent, every program is
   * the text it was before F1.
   */
  records?: boolean;
  /**
   * Reflective glass (`?glassReflect=1`, look/glassReflect.ts): a slot mesh whose material says `glassFinish:
   * 'reflective'` reflects the analytic sky with a Fresnel term instead of the constant sky tint. Lit slot variants
   * only; absent, every key, define and program is the text it was before.
   */
  reflect?: boolean;
  /**
   * Glass with a view (`?glassView=1`, look/glassReflect.ts GLASS_VIEW_GLSL): the analytic windows' glass (chunks with
   * `windows`) and the stock glass slot (slot meshes) draw the analytic view over a dark interior. Absent, the page
   * flag decides (glassViewEnabled); lit only, never with `records` or `reflect`. Off, every key, define and program is
   * the text it was before.
   */
  glassView?: boolean;
  /**
   * Coherent glass (look/glassReflect.ts GLASS_VIEW_COHERENT, the default under glassView): windows take their state and
   * covering from their front's house hash. Absent, the page flag decides (glassCoherentEnabled); `false` (or
   * `?glassCoherent=0`) is the per-window view, key suffix `|gcoh0`. Only read where the glass view's text runs.
   */
  glassCoherent?: boolean;
  /**
   * A window-grid wall's own window box and frame (windowGridGlsl.ts windowGridLook, from the material's extras: a
   * block-face return that matches its front). Per-material uniforms only: in the variant key (its own material
   * instance), never in the program key. Absent, the grid uniforms hold today's constants.
   */
  grid?: WindowGridLook;
};

export const variantKey = (v: CityVariant) => `${v.lit ? 'lit' : 'unlit'}|${v.kind}|${v.kind === 'slot' ? v.uv ?? 'uv' : '-'}|${v.highlight ? 'hl' : v.dim ? 'dim' : '-'}|${v.side ?? 0}${v.noFade ? '|nofade' : ''}${v.lining ? '|lining' : ''}${v.swap ? '|swap' : ''}${v.cellDebug ? `|dbg-${v.cellDebug}` : ''}${v.windows ? '|wsdf2' : ''}${insetOn(v) ? '|inset' : ''}${v.farWindows && v.kind === 'chunk' ? '|fwin' : ''}${v.lodBias ? '|lodb' : ''}${v.aniso ? '|aniso' : ''}${v.taps ? '|taps' : ''}${variantDefines(v).CITY_SCAN === '' ? '|scan' : ''}${recordsOn(v) ? '|frec' : ''}${reflectOn(v) ? '|grefl' : ''}${glassViewSuffix(v)}${v.grid ? `|grid:${v.grid.key}` : ''}`;
/** The reflective-glass variant applies to lit slot meshes only (the unlit path is the legacy layers' baked shade). */
export const reflectOn = (v: CityVariant): boolean => !!v.reflect && v.lit && v.kind === 'slot';
/** The record variant applies to lit facade chunks only (the unlit path has no derivative shade yet). */
export const recordsOn = (v: CityVariant): boolean => !!v.records && v.lit && v.kind === 'chunk';
/** The glass view applies to lit facade chunks with analytic windows and lit slot meshes, never with records or reflect. */
const glassViewApplies = (v: CityVariant): boolean => v.lit && !recordsOn(v) && !reflectOn(v) && (v.kind === 'slot' || !!v.windows);
export const glassViewOn = (v: CityVariant): boolean => (v.glassView ?? glassViewEnabled()) && glassViewApplies(v);
/** Step 1's debug paint (`?glassDebug=1`, temporary): the glass-view programs plus the reflect variant, painted by path. */
export const glassDebugOn = (v: CityVariant): boolean => glassDebugEnabled() && v.lit && !recordsOn(v) && (reflectOn(v) || glassViewApplies(v));
/** The view's text runs in the debug paint too (the paint needs its glass share). */
const glassViewText = (v: CityVariant): boolean => glassViewOn(v) || (glassDebugOn(v) && !reflectOn(v));
/** Coherent glass where the view's text runs (the default); off, the per-window view's text with a `|gcoh0` key. */
export const glassCoherentOn = (v: CityVariant): boolean => glassViewText(v) && (v.glassCoherent ?? glassCoherentEnabled());
const glassViewSuffix = (v: CityVariant): string => `${glassViewText(v) ? '|gview' : ''}${glassViewText(v) && !glassCoherentOn(v) ? '|gcoh0' : ''}${glassDebugOn(v) ? '|gdbg' : ''}`;

/** Openings set back into the wall (look/windowSdf.ts cellInset): facade chunks that were given the window table. */
const insetOn = (v: CityVariant): boolean => windowInsetOn() && v.kind === 'chunk' && v.lit && !recordsOn(v) && !!(v.windows || v.inset);
/** Shader defines for a variant (also what the program cache key is built from). */
export function variantDefines(v: CityVariant): Record<string, string> {
  const d: Record<string, string> = { CITY_SLOT_COUNT: String(SLOT_LAYER_COUNT) };
  if (v.kind === 'slot') d.CITY_SLOT = '';
  if (v.lining) d.CITY_LINING = '';
  if (v.swap) d.CITY_SWAP = '';
  if (v.cellDebug && v.kind === 'chunk') { d.CELL_TIER_PROBE = ''; d.CELL_DEBUG_RHO = ''; if (v.cellDebug === 'under') d.CELL_DEBUG_UNDER = ''; }
  if (v.windows && v.kind === 'chunk') { d.CELL_TIER_PROBE = ''; d.CITY_WINDOW_SDF = ''; }
  if (insetOn(v)) d.CITY_CELL_INSET = '';
  if (v.farWindows && v.kind === 'chunk') d.FAR_WINDOWS = '';
  if (v.lodBias && v.kind === 'chunk') d.CELL_LOD_BIAS = '';
  if (v.aniso && v.kind === 'chunk') d.CELL_TIER_ANISO = '';
  if (v.taps && v.kind === 'chunk') d.CELL_TAPS = '';
  // `?crispLetters=1|2` (crispLetters.ts, note 8124834c): lettering pages from their own 512 px array; no define off.
  if (v.kind === 'chunk' && crispLettersOn()) d.CRISP_LETTERS = '';
  if (recordsOn(v)) d.CITY_FACADE_RECORD = '';
  if (reflectOn(v)) d.CITY_GLASS_REFLECT = '';
  if (glassViewText(v)) d.CITY_GLASS_VIEW = '';
  if (glassDebugOn(v)) d.CITY_GLASS_DEBUG = '';
  if (v.lit) {
    // Lit (the shared frame's look): box UVs and the highlight/dim state are per-material uniforms (cityVariantUniforms),
    // so the uv/box and plain/highlight/dim variants of a kind share one program (#129 P4 registry).
    d.CITY_VARIANT_UNIFORMS = '';
    // `?scans=` (scannedSurfaces.ts): brick with relief on lit walls; a chunk needs the window table to know its brick.
    if (scanOn('brick') && !recordsOn(v) && (v.kind === 'slot' || v.windows)) d.CITY_SCAN = '';
    // The darker foot of brick models (brickFoot.ts, `?edges=0` off): a model without one has no `foot` attribute and reads 0.
    if (v.kind === 'slot' && softEdgesOn()) d.CITY_FOOT = '';
    // A model's own panes (landmarks/modelPanes.ts, `?softGlass=0` off): glass without the `pane` attribute reads width 0.
    if (SOFT_GLASS && v.kind === 'slot' && glassCoherentOn(v)) d.CITY_PANES = '';
    if (v.kind === 'slot' && slotRankOn()) d.CITY_SLOT_RANK = '';
    return { ...d, ...highlightDefines() };
  }
  if (v.kind === 'slot' && v.uv === 'box') d.CITY_BOX_UV = '';
  if (v.highlight) d.CITY_HIGHLIGHT = '';
  else if (v.dim) d.CITY_DIM = '';
  return { ...d, ...highlightDefines() };
}

/** A lit variant's own uniforms: `cityForce` 0 plain, 1 highlight (wins), 2 dim; `cityBoxUv` 1 for box-projected slots. */
export function cityVariantUniforms(v: CityVariant): { cityForce: { value: number }; cityBoxUv: { value: number } } & CityGridUniforms {
  return { cityForce: { value: v.highlight ? 1 : v.dim ? 2 : 0 }, cityBoxUv: { value: v.kind === 'slot' && v.uv === 'box' ? 1 : 0 }, ...cityGridUniforms(v.grid) };
}
/** The window grid's box and frame uniforms (WINDOW_GRID_BOX_GLSL): a wall's own (`grid`), else today's constants. */
export type CityGridUniforms = { cityGridBox: { value: number[] }; cityGridFrame: { value: number[] } };
export function cityGridUniforms(grid?: WindowGridLook): CityGridUniforms {
  const d = windowGridDefaults();
  return { cityGridBox: { value: grid ? [...grid.box] : d.box }, cityGridFrame: { value: grid ? [...grid.frame] : d.frame } };
}

/** The program key of a variant: lit variants differ only in uniforms beyond their kind; side is a material parameter. */
export const cityProgramKey = (v: CityVariant) => (v.lit ? `city-look-v4|lit|${v.kind}${v.lining ? '|lining' : ''}${v.swap ? '|swap' : ''}${v.cellDebug ? `|dbg-${v.cellDebug}` : ''}${v.windows ? '|wsdf2' : ''}${insetOn(v) ? '|inset' : ''}${v.farWindows && v.kind === 'chunk' ? '|fwin' : ''}${v.lodBias ? '|lodb' : ''}${v.aniso ? '|aniso' : ''}${v.taps ? '|taps' : ''}${recordsOn(v) ? '|frec' : ''}${reflectOn(v) ? '|grefl' : ''}${glassViewSuffix(v)}` : `city-look-v3|${variantKey({ ...v, side: 0, grid: undefined })}`);

const HIGHLIGHT_SRGB = 'vec3(1.0, 0.824, 0.122)';
const HIGHLIGHT_LINEAR = 'vec3(1.0, 0.637, 0.0137)';
const SKY_TINT = TIME ? `vec3(${[0.035, 0.05, 0.07].map(v => (v * TIME!.ambient).toFixed(4)).join(', ')})` : 'vec3(0.035, 0.05, 0.07)';
/**
 * CITY_GLASS_REFLECT (look/glassReflect.ts): in place of the constant sky tint, the analytic sky reflected with a
 * Fresnel term; the albedo the lights then see keeps (1 - F)(1 - metalness). `normal` and `vViewPosition` are view
 * space; viewMatrix turns them into the world (identity in the shared frame, whose world is east/north/up).
 */
const GLASS_REFLECT_EMISSIVE = /* glsl */ `else {
  vec3 cityGN = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
  vec3 cityGV = normalize((vec4(vViewPosition, 0.0) * viewMatrix).xyz);
  vec3 cityGKeep;
  totalEmissiveRadiance += cityGlassReflect(cityGN, cityGV, diffuseColor.rgb, cityGKeep) * vSlot.w;
  diffuseColor.rgb *= mix(vec3(1.0), cityGKeep, vSlot.w);
}`;

/**
 * Glass with a view (CITY_GLASS_VIEW, look/glassReflect.ts): the glass share of the pixel and the view added as radiance.
 * Slot meshes: the stock glass layer is all glass (measured glass, glassTint, keeps its cell, tint and sky tint; the
 * window grid's glass is not glass here). Chunks: the analytic windows wrote black glass and its share into cityGlassK,
 * so the colour divided by (1 - share) is the frame/wall the pixel's remainder shows, drawn in linear light.
 */
const GLASS_VIEW_SLOT_SHARE = /* glsl */ `
cityGlassK = vSlot.w > 0.5 && abs(vLayer - slotBase - ${CELL_ORDINAL.glass}.0) < 0.5 ? 1.0 : ${CLEAR_WINDOWS ? `vSlot.w > 0.5 && abs(vLayer - slotBase - ${CELL_ORDINAL.glassTint}.0) < 0.5 ? 0.75 : ` : ''}0.0;`;
const GLASS_VIEW_CHUNK_SHARE = /* glsl */ `
cityC /= max(1.0 - cityGlassK, 1e-4);`;
/**
 * The window's identity for its interior (dark room or curtain): the local position of its pane's centre (metres
 * relative to ORIGIN, invariant to camera movement — in sharedFrame, `-vViewPosition` is camera-relative and
 * `viewMatrix` is identity), from the pixel's position and the screen derivatives of position and facade uv (chunk
 * quads restart their uv, so the uv alone repeats per storey type), quantised to 0.7 m. The same derivatives give
 * where on the pane the pixel is (q -1..1, metres across, metres per pixel) and the storey (ground: the centre under
 * 3.6 m). A slot mesh's pane has no window table: one interior, hash 0.5, the pane's centre (look/glassReflect.ts
 * PANE_NONE). The derivatives are taken before the glass branch, in uniform control flow (inside a non-uniform branch
 * they are undefined by spec).
 */
/** A model's own panes: the pixel's place on its pane, with the window's hash for both the window and the house (`?softGlass=0`: no text). */
const PANES_FRAGMENT = SOFT_GLASS ? /* glsl */ `
#ifdef CITY_PANES
  if (vPane.z > 0.004) {
    cityGlassPaneM = vPane.z * ${PANE_MAX_M}.0;
    cityGlassId = fract(vPane.w * 0.973 + 0.013); cityGlassHouse = cityGlassId; cityGlassMuntin = 1.0;
    cityQa = vec4(vPane.xy, vPane.x * 0.5 * cityGlassPaneM, cityPaneStep * 0.5 * cityGlassPaneM);
    cityGlassPx = 2.0 / cityPaneStep;
  }
#endif` : '';
const glassViewEmissive = (coherent: boolean): string => /* glsl */ `
#ifndef CITY_SLOT
vec3 cityLP = vFacPos, cityVP = -vViewPosition;
vec3 cityLX = (vec4(dFdx(cityVP), 0.0) * viewMatrix).xyz, cityLY = (vec4(dFdy(cityVP), 0.0) * viewMatrix).xyz;
vec2 cityUX = dFdx(cityUv), cityUY = dFdy(cityUv);
#endif
${coherent && SOFT_GLASS ? `#ifdef CITY_PANES
float cityPaneStep = max(max(abs(dFdx(vPane.x)), abs(dFdy(vPane.x))), 1e-5);
#endif
` : ''}if (cityGlassK > 0.0) {
  float cityGlassId = 0.5, cityGround = 0.0;${coherent ? ' float cityGlassHouse = 0.5, cityGlassPaneM = 0.0;' : ''}
  vec4 cityQa = vec4(0.0);${coherent ? PANES_FRAGMENT : ''}
#ifndef CITY_SLOT
  float cityDet = cityUX.x * cityUY.y - cityUX.y * cityUY.x;
  if (abs(cityDet) > 1e-12) {
    vec3 cityPU = (cityLX * cityUY.y - cityLY * cityUX.y) / cityDet, cityPV = (cityLY * cityUX.x - cityLX * cityUY.x) / cityDet;
    vec3 cityW0 = cityLP + cityPU * cityGlassOff.x + cityPV * cityGlassOff.y;
    cityGround = cityW0.z < 3.6 ? 1.0 : 0.0;
    // The front's house: the local point of facade uv (0, 0) (its wall run's start), in plan, on a ${GLASS_HOUSE_GRID_M} m grid with an irrational offset to avoid integer-metre seams.
    vec3 cityO = cityLP - cityPU * vFacUv.x - cityPV * vFacUv.y;
    vec2 cityWallCell = floor(cityO.xy / ${GLASS_HOUSE_GRID_M.toFixed(2)} + vec2(0.317, 0.713));
    // Exact UV-cell window identity: invariant across every pixel of the pane (zero 0.7 m boundary snow).
    cityGlassId = cityGlassHash(vec3(floor(cityUv) + mod(cityWallCell, 256.0) * 19.0, cityGlassIdx + 1.0 + cityGround * 5.0));${coherent ? `
    cityGlassHouse = cityGlassHash(vec3(cityWallCell, 7.0));` : ''}
    float cityMu = length(cityPU);${coherent ? `
    cityGlassPaneM = 2.0 * cityGlassOff.z * cityMu;${HOME_ROOMS ? HOME_ROOM_SET : ''}` : ''}
    cityQa = vec4(-cityGlassOff.xy / max(cityGlassOff.zw, vec2(1e-5)), -cityGlassOff.x * cityMu, max(cityMu * length(vec2(cityUX.x, cityUY.x)), length(cityPV) * length(vec2(cityUX.y, cityUY.y))));
  }
#endif
  totalEmissiveRadiance += cityGlassView(normalize((vec4(normal, 0.0) * viewMatrix).xyz), normalize((vec4(vViewPosition, 0.0) * viewMatrix).xyz), cityGlassId, ${coherent ? 'cityGlassHouse, cityGlassPaneM, ' : ''}cityQa, cityGlassPx, cityGround, cityGlassMuntin) * cityGlassK;
}`;
const GLASS_VIEW_EMISSIVE = glassViewEmissive(false), GLASS_VIEW_COHERENT_EMISSIVE = glassViewEmissive(true);
const dbg = (i: number) => `vec4(${GLASS_DEBUG_CLASSES[i].rgb.map(c => (c / 255).toFixed(1)).join(', ')}, 1.0)`;
/**
 * Step 1's paint (CITY_GLASS_DEBUG, `?glassDebug=1`, temporary): each glass path a flat colour (GLASS_DEBUG_CLASSES).
 * The painted-cell class is a heuristic: an untinted texel in the city glass's grey-blue (g between r and b, b at most
 * 0.14 over r, luma 0.12-0.68) that the analytic windows do not cover; the cell masks carry no glass channel.
 */
const GLASS_DEBUG_PAINT = /* glsl */ `
#ifdef CITY_GLASS_DEBUG
#if defined(CITY_GLASS_REFLECT)
if (vSlot.w > 0.5) gl_FragColor = ${dbg(4)};
#elif defined(CITY_SLOT)
if (cityGlassK > 0.5) gl_FragColor = ${dbg(2)}; else if (vSlot.w > 0.5) gl_FragColor = ${dbg(3)};
#else
if (cityGlassK > 0.5) gl_FragColor = ${dbg(0)};
else if (cityM.r < 0.3 && shopRoomEmissive <= 0.001 && cityC.g >= cityC.r - 0.02 && cityC.g <= cityC.b + 0.02 && cityC.b >= cityC.r - 0.01 && cityC.b - cityC.r < 0.14 && cityLuma > 0.12 && cityLuma < 0.68) gl_FragColor = ${dbg(1)};
#endif
#endif`;

/**
 * The highlight keeps the light and the grain (review 2026-10-13: the first
 * variant drew a flat yellow, while the default highlight keeps each model's
 * own shading and adds a yellow glow). The yellow replaces the tint, not the
 * cell: brick courses, stucco, glazing (dark: windows stay readable) show
 * through at `HIGHLIGHT_GRAIN`, and the light does the rest.
 *  - lit: yellow albedo at `HIGHLIGHT_ALBEDO`
 *    plus a small glow `HIGHLIGHT_GLOW` (was 0.45, which flattened the shade side);
 *  - unlit: the baked shade's contrast is widened (`HIGHLIGHT_SHADE_GAIN`:
 *    walls 0.8–1.0 become 0.64–1.0, roofs floor at 0.6), so the faces of a yellow model separate.
 */
export const HIGHLIGHT_ALBEDO = 1.0;
export const HIGHLIGHT_GLOW = 0.2;
export const HIGHLIGHT_GRAIN = 0.75;
export const HIGHLIGHT_SHADE_GAIN = 1.8;
const glslFloat = (v: number) => (Number.isInteger(v) ? v.toFixed(1) : String(v));
/** Grain of the highlighted cell: the cell's own luminance against the lifted brick mean, softened. */
const HIGHLIGHT_GRAIN_GLSL = /* glsl */ `
float cityGrain(vec3 cell) {
  float g = clamp(dot(cell, vec3(0.299, 0.587, 0.114)) / ${glslFloat(PHOTO_WALL_CELL_MEAN / 255)}, 0.45, 1.1);
  return mix(1.0, g, ${glslFloat(HIGHLIGHT_GRAIN)});
}`;

/**
 * Complementary dissolve (lane R1-A, #223). A chunk dissolving in draws where
 * `hash < cityFade`; the mesh it replaces draws only where `hash >= under`, with `under` the same value, so no pixel
 * is drawn by both during the swap (the coplanar depth fight under a screen-locked dither the user saw as moving
 * stripes) and the replaced mesh dissolves out as its successor dissolves in (no one-frame pop at the end).
 * `under` comes per building from `citySwapUnder[swapSlot - 1]` (the coarse shells, one merged mesh over many
 * detail tiles: the slot is a per-vertex byte) or per mesh from `cityUnder` (a rebuilt chunk's old mesh). Only
 * materials of the `swap` variant (CITY_SWAP) carry it; every other program is byte-identical.
 */
export const SWAP_SLOTS = 32;
/** A model's own panes (landmarks/modelPanes.ts); `?softGlass=0`: no text. */
const PANES_VERTEX_DECLS = SOFT_GLASS ? '\n#ifdef CITY_PANES\nattribute vec4 pane;\nvarying vec4 vPane;\n#endif' : '';
const PANES_VERTEX = SOFT_GLASS ? '\n#ifdef CITY_PANES\n  vPane = pane;\n#endif' : '';
const SWAP_VERTEX_DECLS = /* glsl */ `
#ifdef CITY_SWAP
attribute float swapSlot;
uniform vec4 citySwapUnder[${SWAP_SLOTS / 4}];
uniform float cityUnder;
flat varying float vCityUnder;
#endif`;
const SWAP_VERTEX_BODY = /* glsl */ `
#ifdef CITY_SWAP
int citySw = int(swapSlot + 0.5) - 1;
vCityUnder = citySw >= 0 ? citySwapUnder[citySw / 4][citySw % 4] : cityUnder;
#endif`;

/**
 * Where a pane cell (the clamped glass layers) is sampled on box-projected slot meshes: GLBs without authored UVs
 * (409 of the 766 drawn landmark and ordinary GLBs on 2026-11-14). The glass cell is one pane, 0..1 on authored UVs
 * (slotCells.ts `paintGlassCanvas`: sky gradient and streak); box UVs are metres, so it used to repeat every metre and a
 * 2.2 x 1.9 m window read as a stack of small generic panes (the Pontsteiger, feedback a4013653 / 10ada6d9 on 2cd2fb7,
 * "overlapping windows", "rendered with generic windows"). (0.5, 0.59) is mid-pane, clear of the streak, where the
 * gradient is near the cell's mean, so a box-UV window keeps the stock glass lightness without the repeats.
 */
export const BOX_PANE_UV: readonly [number, number] = [0.5, 0.59];

/** Shared vertex declarations (both variants). */
const VERTEX_DECLS = /* glsl */ `
#define BOX_PANE_UV vec2(${BOX_PANE_UV.map(v => v.toFixed(2)).join(', ')})
attribute float layer;
attribute vec4 tint;
attribute vec4 accent;
attribute float hidden;
uniform float slotBase;
uniform vec4 slotParams[CITY_SLOT_COUNT];
varying vec2 vFacUv;
flat varying float vLayer;
flat varying vec4 vSlot;
flat varying float vGrid;
varying vec3 vTint;
varying vec3 vAccent;
flat varying float vHighlight;
varying float vFacDist;
#ifdef CITY_FOOT
attribute float foot;
varying float vFoot;
#endif
#ifndef CITY_SLOT
varying vec3 vFacPos;
#elif defined(CITY_GLASS_VIEW)
varying vec4 vSlotPos;
#endif${PANES_VERTEX_DECLS}
#ifdef CITY_VARIANT_UNIFORMS
uniform float cityForce;
uniform float cityBoxUv;
#endif
${SWAP_VERTEX_DECLS}
${HIGHLIGHT_GLSL}
${SHOP_INTERIOR_VERTEX_DECLS}`;

/**
 * Shared vertex body: layer, UVs, tint, highlight. Box projection works in the
 * mesh's own frame (glTF: Y up, metres) scaled by the model matrix, so courses
 * stay horizontal and the brick keeps its metre scale on any placement.
 */
const VERTEX_BODY = /* glsl */ `
${SWAP_VERTEX_BODY}
vTint = tint.rgb; vAccent = accent.rgb;
vHighlight = hlState(hidden);
#ifdef CITY_VARIANT_UNIFORMS
if (cityForce > 0.5) vHighlight = cityForce;
#endif
#ifdef CITY_HIGHLIGHT
vHighlight = 1.0;
#endif
#ifdef CITY_DIM
vHighlight = 2.0;
#endif
vGrid = 0.0;
#ifdef CITY_FOOT
vFoot = foot;
#endif
#ifdef CITY_SLOT
  if (layer >= 128.0) {
    // Storefronts 2.0: direct atlas layer (ShopRoomAtlas / lettering) inside the shared slot program (0 extra programs).
    vGrid = 0.0;
    vSlot = vec4(1.0, 0.0, 1.0, 0.0);
    vLayer = layer;
    vFacUv = uv;
  } else {
  // WINDOW_GRID_LAYER_FLAG on the slot ordinal: a blank wall painted with the shader window grid (cityWindowGrid).
  vGrid = step(${WINDOW_GRID_LAYER_FLAG - 0.5}, layer);
  int cityS = int(clamp(layer - ${WINDOW_GRID_LAYER_FLAG}.0 * vGrid + 0.5, 0.0, float(CITY_SLOT_COUNT - 1)));
  vSlot = slotParams[cityS];
  vLayer = slotBase + float(cityS);
  #if defined(CITY_VARIANT_UNIFORMS)
  if (cityBoxUv > 0.5) {
    vec3 cityN = abs(normal);
    vec3 cityQ = position * length(modelMatrix[0].xyz);
    vec2 cityUv = cityN.y > max(cityN.x, cityN.z) ? cityQ.xz : (cityN.x > cityN.z ? cityQ.zy : cityQ.xy);
    vFacUv = vSlot.y > 0.5 ? BOX_PANE_UV : cityUv * vSlot.x;
    vSlot.y = 0.0;
  } else {
    vFacUv = vSlot.y > 0.5 ? uv : uv * vSlot.x;
  }
  #elif defined(CITY_BOX_UV)
    vec3 cityN = abs(normal);
    vec3 cityQ = position * length(modelMatrix[0].xyz);
    vec2 cityUv = cityN.y > max(cityN.x, cityN.z) ? cityQ.xz : (cityN.x > cityN.z ? cityQ.zy : cityQ.xy);
    vFacUv = vSlot.y > 0.5 ? BOX_PANE_UV : cityUv * vSlot.x;
    vSlot.y = 0.0;
  #else
    vFacUv = vSlot.y > 0.5 ? uv : uv * vSlot.x;
  #endif
  }
#else
  vSlot = vec4(1.0, 0.0, 1.0, 0.0);
  vLayer = layer;
  vFacUv = uv;
  vFacPos = position;${BOARDS_VERTEX}
#endif
#if defined(CITY_SLOT) && defined(CITY_GLASS_VIEW)
  // Metres from the model's own origin along the world's axes: what a pane reflects stays put as the rider moves (w: metres to the eye).
  vSlotPos = vec4((modelMatrix * vec4(position, 0.0)).xyz, length((modelViewMatrix * vec4(position, 1.0)).xyz));
#endif${PANES_VERTEX}
${SHOP_INTERIOR_VERTEX_BODY}`;

/** Suppressed vertex (hidden = 1: a landmark replaces this facade) leaves the clip volume. */
/** How far a bay's lining is pushed back near the camera (m): past the far end of a joined room. */
const LINING_PUSH_M = 14;
/** Between these distances (m) the push fades out: far off, the lining is the bay's own dark mouth again. */
const LINING_NEAR_M = 60, LINING_FAR_M = 90;
/** Only the depth moves: the point keeps its place on the screen. */
const LINING_PUSH = /* glsl */ `
#ifdef CITY_LINING
{
  vec3 lining = (modelViewMatrix * vec4(position, 1.0)).xyz;
  float liningD = max(length(lining), 0.1);
  vec4 liningClip = projectionMatrix * vec4(lining * (1.0 + ${glslFloat(LINING_PUSH_M)} * (1.0 - smoothstep(${glslFloat(LINING_NEAR_M)}, ${glslFloat(LINING_FAR_M)}, liningD)) / liningD), 1.0);
  if (gl_Position.w > 0.0 && liningClip.w > 0.0) gl_Position.z = liningClip.z / liningClip.w * gl_Position.w;
}
#endif`;
/**
 * Which of two surfaces in one plane shows (notes d8fff53b, 7fae2c25: "flicker"). Many models lay a frame, a band or a pane
 * flat on a wall (660 of 1,424, zfight-survey.ts): neither is in front, so the pair changed places as the camera moved.
 * Each slot cell has a fixed rank here, the thing laid on before what it is laid on; two tints of one cell go by lightness.
 */
const SLOT_RANK: Readonly<Record<SlotLayer['cell'], number>> = { brick: 0, brick20: 0, tile: 1, slate: 1, flat: 1, stucco: 1, whiteStucco: 1, stone: 2, glass: 3, glassTint: 3, door: 4, white: 5, frame: 5 };
/**
 * Share of its distance a face comes forward per rank: 3 mm at 30 m between a wall and the frame on it. Just over what the
 * depth buffer resolves (24 bits, near plane 0.17 m: 0.3 mm at 30 m, 1.2 mm at 60 m), because surfaces a millimetre apart
 * lie either way round (frame before glass 5,700 m2, behind it 5,800) and a larger share would swap those. A constant in
 * clip z does exactly this (z / w is linear in 1 / distance), so a flat face stays flat whatever its triangles.
 */
const SLOT_RANK_DEPTH = 2e-5;
const slotRankOn = (): boolean => !/[?&]slotRank=0\b/.test((globalThis as { location?: { search?: string } }).location?.search ?? '');
const SLOT_RANK_PUSH = /* glsl */ `
#ifdef CITY_SLOT_RANK
if (layer < 128.0) {
  const float slotRank[${SLOT_LAYER_COUNT}] = float[${SLOT_LAYER_COUNT}](${SLOT_LAYERS.map(l => glslFloat(SLOT_RANK[l.cell])).join(', ')});
  gl_Position.z += projectionMatrix[3][2] * ${SLOT_RANK_DEPTH.toExponential()} * (slotRank[int(vLayer - slotBase + 0.5)] + 0.8 * dot(tint.rgb, vec3(0.333)));
}
#endif`;
const VERTEX_HIDE = /* glsl */ `
vFacDist = length((modelViewMatrix * vec4(position, 1.0)).xyz);
${LINING_PUSH}
${SLOT_RANK_PUSH}
if (hidden > 0.5 && hidden < 1.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);`;

/**
 * Coplanar parts of a model stop flickering (David's note 4f960194, "texture tearing" on the Rijksmuseum's front: a
 * pilaster's stone and the brick behind it in one plane). 253 landmark models had such pairs, 15,500 m2, in
 * geometry-audit-baseline.json that day; the audit keeps new ones out. A slot mesh's vertex moves toward the eye by a share of its distance that grows with its
 * slot's rank, so where a trim and a wall share a plane the trim always wins. Along the view ray the picture does not
 * move, only the depth: with the eye at the origin (three's own camera, and the shared frame's eye-centred
 * `clipFromWorld`, which carries the view's rotation in the projection) that is `projectionMatrix[3][2]` times the share.
 * Never more than COPLANAR_MAX_M, less than the 2.5 cm the audit asks between two faces, so no real step inverts.
 * Shares of the same rank part by their tint. Any other projection (orthographic, or an eye elsewhere) is left alone.
 */
export const COPLANAR_RANK: Readonly<Record<SlotLayer['cell'], number>> = {
  brick: 0, brick20: 0, stucco: 0, whiteStucco: 0, tile: 0.2, slate: 0.2, flat: 0.2, stone: 1, glass: 1.5, glassTint: 1.5, door: 2, white: 2.5, frame: 2.5,
};
export const COPLANAR_SHARE = 2e-4, COPLANAR_MAX_M = 0.018;
/** The share of its distance a vertex moves toward the eye (the GLSL's rule, for the test). `mix` is the tint's 0..1. */
export function coplanarShare(cell: SlotLayer['cell'], distanceM: number, mix = 0): number {
  const top = Math.max(...Object.values(COPLANAR_RANK)) + 0.4, rank = COPLANAR_RANK[cell] + 0.4 * mix;
  return rank * Math.min(COPLANAR_SHARE, COPLANAR_MAX_M / top / Math.max(distanceM, 1e-3));
}
const VERTEX_COPLANAR = /* glsl */ `
#ifdef CITY_SLOT
if (layer < 128.0 && projectionMatrix[3][2] < 0.0 && dot(abs(projectionMatrix[3].xyw), vec3(1.0)) < 1e-3) {
  const float cityRank[CITY_SLOT_COUNT] = float[CITY_SLOT_COUNT](${SLOT_LAYERS.map(l => glslFloat(COPLANAR_RANK[l.cell])).join(', ')});
  float cityNudge = cityRank[int(vLayer - slotBase + 0.5)] + 0.4 * fract(dot(tint.rgb, vec3(3.7, 5.3, 7.9)));
  gl_Position.z += projectionMatrix[3][2] * cityNudge * min(${COPLANAR_SHARE.toFixed(6)}, ${(COPLANAR_MAX_M / 2.9).toFixed(6)} / max(vFacDist, 0.001));
}
#endif`;

const fragmentDecls = (windowSdf: string) => /* glsl */ `
precision highp sampler2DArray;
uniform sampler2DArray cells;
uniform sampler2DArray masks;
uniform float cityFade;
uniform float wallGain;
${ROOF_TIER_GLSL}
${FACADE_TIER_GLSL}
${CELL_DEBUG_GLSL}${CELL_INSET_GLSL}
${windowSdf}
${WINDOW_GRID_GLSL}
${WINDOW_GRID_BOX_GLSL}
varying vec2 vFacUv;
flat varying float vLayer;
flat varying vec4 vSlot;
flat varying float vGrid;
varying vec3 vTint;
varying vec3 vAccent;
flat varying float vHighlight;
varying float vFacDist;
#ifdef CITY_FOOT
varying float vFoot;
float footK = 0.0;
#endif
#ifndef CITY_SLOT
varying vec3 vFacPos;
#endif
#ifdef CITY_SWAP
flat varying float vCityUnder;
#endif
${HIGHLIGHT_GRAIN_GLSL}
${HIGHLIGHT_GLSL}
${SHOP_INTERIOR_FRAGMENT_DECLS}`;
const FRAGMENT_DECLS = fragmentDecls(WINDOW_SDF_GLSL);
/**
 * Glass with a view (CITY_GLASS_VIEW): the glass share of the pixel (cityGlassK: the analytic windows' coverage on a
 * chunk, 1 on a stock glass slot) and its window's hash, ahead of the window code that writes them.
 */
const glassViewFragmentDecls = (view: string) => /* glsl */ `
uniform highp float slotBase;
float cityGlassK = 0.0;
vec4 cityGlassOff = vec4(0.0, 0.0, 1.0, 1.0);
float cityGlassPx = 1e3;
float cityGlassMuntin = 0.0;
float cityGlassIdx = 0.0;
${SOFT_GLASS ? '#ifdef CITY_PANES\nvarying vec4 vPane;\n#endif' : ''}
${view}
${fragmentDecls(windowSdfGlsl(true))}`;
const GLASS_VIEW_FRAGMENT_DECLS = glassViewFragmentDecls(GLASS_VIEW_GLSL), GLASS_VIEW_COHERENT_FRAGMENT_DECLS = glassViewFragmentDecls(GLASS_VIEW_COHERENT_GLSL);

const FRAGMENT_FADE = /* glsl */ `
if (HL_GHOST(vHighlight)) discard;
#ifdef CITY_SWAP
float cityHash = fract(dot(floor(gl_FragCoord.xy), vec2(0.754877666, 0.569840296)));
if (cityFade < 1.0 && cityHash >= cityFade) discard;
// The complement of a replacement dissolving in over (or out from) this mesh: where it draws, this one does not.
if (cityHash < vCityUnder) discard;
#else
if (cityFade < 1.0 && fract(dot(floor(gl_FragCoord.xy), vec2(0.754877666, 0.569840296))) >= cityFade) discard;
#endif`;

/** Cell × tint × accent, the same arithmetic as the facade shader of 2026-10-02. */
const FRAGMENT_CELL = /* glsl */ `
#ifdef CITY_SLOT
vec2 cityUv = vSlot.y > 0.5 ? clamp(vFacUv, 0.0, 1.0) : vFacUv;
#else
vec2 cityUv = cellFootUv(vFacUv, vLayer);
#endif
vec3 cityP = vec3(cityUv, vLayer);
vec3 cityC; vec2 cityM;
float shopRoomEmissive = 0.0;
float cityG = 1.0;
if (isShopRoomLayer(vLayer)) {
  shopInteriorSample(vFacUv, vLayer, vTint, vAccent, cityC, shopRoomEmissive);
  cityM = vec2(0.0, 0.0);
  cityG = cityGrain(cityC);
} else if (isShopGoodsLayer(vLayer)) {
  shopGoodsParallaxSample(vFacUv, vLayer, cityC, shopRoomEmissive);
  cityM = vec2(0.0, 0.0);
  cityG = cityGrain(cityC);
} else {
#ifdef CITY_SLOT
vec4 cityCC = texture(cells, cityP); vec2 cityMM = texture(masks, cityP).rg;
cityC = cityCC.rgb; cityM = vec2(cityMM.r, ${accentGlsl('cityMM', 'cityCC')});
if (vGrid > 0.5) cityWindowGridBox(vFacUv / vSlot.x, cityC, cityM);
#else
cellTierSample(cityP, vFacDist, cityC, cityM);
#ifdef CITY_CELL_INSET
cellInset(vFacUv, vLayer, cityC, cityM);
#endif
#ifdef CITY_WINDOW_SDF
windowSdf(cityUv, vLayer, 1.0 - cellFar, wsGlassGain(vTint * (wallGain * ${glslFloat(CITY_LIT_LEVEL * PHOTO_WALL_CELL_MEAN / 255)})), cityC, cityM);
#endif
cityC = roofTierColour(cityC, cityUv, vLayer, vFacDist);
#endif
#ifdef CITY_SCAN
#ifdef CITY_SLOT
float scanSlot = vLayer - scanSlotBase;
scanWall(cityC, cityM.r * (1.0 - vGrid), abs(scanSlot - ${CELL_ORDINAL.brick.toFixed(1)}) < 0.5 || abs(scanSlot - ${CELL_ORDINAL.brick20.toFixed(1)}) < 0.5 ? 1.0 : 0.0, textureLod(cells, cityP, 12.0).r);
#else
scanWall(cityC, cityM.r, texelFetch(windowTable, ivec2(0, int(vLayer + 0.5)), 0).z, ${glslFloat(PHOTO_WALL_CELL_MEAN / 255)});
#endif
#endif
#ifdef CITY_FOOT
if (vFoot > 0.5) footK = cityM.r * (1.0 - vGrid) * (1.0 - smoothstep(-0.006, 0.006, vFoot / ${glslFloat(FOOT_PER_M)} - ${glslFloat(FOOT_ZERO_M + FOOT_M)})) * (1.0 - smoothstep(${FOOT_FADE_M.map(glslFloat).join(', ')}, vFacDist));
#endif
cityG = cityGrain(cityC);
${glassCutGlsl('cityM')}
cityC *= mix(vec3(1.0), vTint, cityM.r) * mix(vec3(1.0), vAccent, cityM.g);
#ifndef CITY_SLOT${BOARDS_FRAGMENT}
#endif
}`;

const UNLIT_VERTEX = /* glsl */ `
uniform mat3 enuFromWorld;
${VERTEX_DECLS}
varying float vShade;
void main() {
${VERTEX_BODY}
#ifdef USE_INSTANCING
  mat4 cityModel = modelMatrix * instanceMatrix;
  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
#else
  mat4 cityModel = modelMatrix;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
#endif
#ifdef CITY_SLOT
  // The city's fixed light (threeBuildingMesh.ts wallShade and the roof formula), from the ENU normal.
  vec3 n = normalize(enuFromWorld * (mat3(cityModel) * normal));
${BAKED_SHADE_GLSL}
  vShade = shade;
#else
  vShade = tint.a;
#endif
${VERTEX_HIDE}
}`;

const UNLIT_FRAGMENT = /* glsl */ `
precision highp float;
${FRAGMENT_DECLS}
varying float vShade;
void main() {
${FRAGMENT_FADE}
${FRAGMENT_CELL}
  if (HL_PAINT(vHighlight)) {
    float hlShade = clamp(1.0 - (1.0 - vShade) * ${glslFloat(HIGHLIGHT_SHADE_GAIN)}, 0.6, 1.0);
    gl_FragColor = vec4(${HIGHLIGHT_SRGB} * cityG * hlShade, 1.0);
    return;
  }
  cityC = hlDesat(cityC, vHighlight);
  gl_FragColor = vec4(cityC * vShade + cityC * shopRoomEmissive * 0.45, 1.0);
#ifdef CELL_DEBUG_RHO
  gl_FragColor = vec4(cellDebugColour(vLayer), 1.0);
#endif
}`;

// --- F1 record variant (CITY_FACADE_RECORD) -----------------------------------------------------------------------
// A record mesh has no layer/tint/accent/uv: its look is the pand's record (look/facadeShader.ts). The rest of the
// chunk pipeline is kept: hidden/highlight/dim/ghost, the swap complement, the depth and city fades, the wall gain.
const RECORD_VERTEX_DECLS = /* glsl */ `
attribute float hidden;
flat varying float vHighlight;
varying float vFacDist;
#ifndef CITY_SLOT
varying vec3 vFacPos;
#endif
#ifdef CITY_VARIANT_UNIFORMS
uniform float cityForce;
uniform float cityBoxUv;
#endif
${SWAP_VERTEX_DECLS}
${HIGHLIGHT_GLSL}
${FACADE_RECORD_VERTEX_DECLS}`;
const RECORD_VERTEX_BODY = /* glsl */ `
${SWAP_VERTEX_BODY}
vHighlight = hlState(hidden);
#ifdef CITY_VARIANT_UNIFORMS
if (cityForce > 0.5) vHighlight = cityForce;
#endif
${FACADE_RECORD_VERTEX_BODY}`;
const RECORD_FRAGMENT_DECLS = /* glsl */ `
uniform float cityFade;
uniform float wallGain;
${FACADE_RECORD_GLSL}
flat varying float vHighlight;
varying float vFacDist;
#ifndef CITY_SLOT
varying vec3 vFacPos;
#endif
#ifdef CITY_SWAP
flat varying float vCityUnder;
#endif
${HIGHLIGHT_GRAIN_GLSL}
${HIGHLIGHT_GLSL}`;
const RECORD_FRAGMENT_CELL = /* glsl */ `
vec3 cityC; vec2 cityM;
float shopRoomEmissive = 0.0;
cityC = facadeRecordColour(cityM);
float cityG = cityGrain(cityC);`;
/** The record variant's own uniforms: the shared record texture, this mesh's first row, the S6 knobs, the wall unit. */
export type FacadeRecordUniforms = { facadeRecords: { value: any }; recBase: { value: number }; facadeKnobs: { value: number[] }; wallUnit: { value: number } };
export const createFacadeRecordUniforms = (texture: any = null): FacadeRecordUniforms => ({ facadeRecords: { value: texture }, recBase: { value: 0 }, facadeKnobs: { value: [1, 1, 1, 0] }, wallUnit: { value: WALL_UV_UNIT_M } });

/** The uniforms every city-look material reads (shared objects: rebinding one updates every material using it). */
export type CityLookUniforms = {
  cells: { value: any };
  masks: { value: any };
  slotBase: { value: number };
  slotParams: { value: any[] };
  cityFade: { value: number };
  /** Lit chunks: gain on wall-masked bay texels (look/palette.ts `litWallGain`). */
  wallGain: { value: number };
  /** `[lo, hi)` layers of the pantile and slate cells of the chunk atlas (roofTier.ts); lo < 0 = off. Slot meshes never set it. */
  roofLayers: { value: number[] };
  roofTier: { value: number[] };
  cellTier: { value: number[] };
  /** Unlit slot meshes: world → east/north/up for the baked shade (set per model in the legacy layers). */
  enuFromWorld: { value: any };
  /** CITY_SWAP: the complement's `under` per swap slot (SWAP_SLOTS floats, 0 = draw everywhere). */
  citySwapUnder: { value: Float32Array };
  /** CITY_SWAP: the complement's `under` for vertices without a slot (a rebuilt chunk's old mesh clones it). */
  cityUnder: { value: number };
  /** CITY_WINDOW_SDF: the look's window table (look/windowTable.ts), texelFetch by layer. */
  windowTable: { value: any };
  /** CITY_WINDOW_SDF: 1 draws the analytic windows, 0 the painted cell (A/B in one page). */
  windowSdfMix: { value: number };
  /** CITY_WINDOW_SDF: the band-limit knobs (look/windowSdf.ts WINDOW_SDF_BAND; x = 0 is round two's shader). */
  windowSdfBand: { value: number[] };
  windowSdfShape: { value: number[] };
  /** CELL_LOD_BIAS: the facade cell sample's mip bias. */
  cellLodBias: { value: number };
  /** CELL_TIER_ANISO: the anisotropy the cells texture was given (<= 0: the major-axis rule in the same program). */
  cellAniso: { value: number };
  /** CELL_TIER_ANISO: (flatten on the effective footprint, fade where the filter undersamples, fade band from, to). */
  cellAnisoRule: { value: number[] };
  /** CELL_TAPS: (threshold texels/px, taps, spread px, grad scale), roofTier.ts. */
  cellTaps: { value: number[] };
  /** CELL_TAPS: the analytic windows' edge filter widening where the taps are on. */
  cellTapsSdf: { value: number };
  /** Storefronts 2.0: `[lo, hi)` layers of the ShopRoomAtlas parallax interior layers; `[-1, -1]` = off. */
  shopRoomRange: { value: number[] };
  /** Sharp rooms: the first of their own layers (one room family each, shopRoomAtlas.ts shopRoomsSharpOn); -1 = the 2x2 pages. */
  shopRoomSharp: { value: number };
  /** Storefronts 2.0: `[goodsLo, goodsHi, varietyLo, goods2Hi]` layers wrapped in 3D parallax room + Fresnel glass. */
  shopGoodsRanges: { value: number[] };
  /** CRISP_LETTERS (crispLetters.ts): the 512 px lettering pages and their place in the atlas (logo, 2, type offset, n). */
  letterCells: { value: any };
  letterMasks: { value: any };
  letterMap: { value: number[] };
  /** CITY_SCAN: the scanned brick (scannedSurfaces.ts), one texture for every material of the page. */
  brickScan: { value: any };
  /** The window grid's box and frame (cityGridUniforms); a grid material's own override these. */
  cityGridBox: { value: number[] };
  cityGridFrame: { value: number[] };
  /** The pictures in the living rooms (homeArt.ts), one sheet for every material of the page. */
} & HomeArtUniforms;

let brickScanShared: any;
/** The page's one scanned brick, or null with the flag off (nothing is fetched). */
function brickScanTexture(THREE: any): any {
  if (!scanOn('brick') || typeof Image === 'undefined') return null;
  return brickScanShared ??= scanTexture(THREE, 'brick', HIGH_ANISOTROPY, () => {});
}

export function createCityUniforms(THREE: any, init: Partial<CityLookUniforms> = {}): CityLookUniforms {
  return {
    cells: init.cells ?? { value: null },
    masks: init.masks ?? { value: null },
    slotBase: init.slotBase ?? { value: 0 },
    slotParams: init.slotParams ?? { value: slotParams().map(p => new THREE.Vector4(...p)) },
    cityFade: init.cityFade ?? { value: 1 },
    wallGain: init.wallGain ?? { value: 1 },
    roofLayers: init.roofLayers ?? { value: ROOF_LAYERS_OFF },
    roofTier: init.roofTier ?? { value: roofTierUniform() },
    cellTier: init.cellTier ?? { value: FACADE_TIER_OFF },
    enuFromWorld: init.enuFromWorld ?? { value: new THREE.Matrix3() },
    citySwapUnder: init.citySwapUnder ?? { value: new Float32Array(SWAP_SLOTS) },
    cityUnder: init.cityUnder ?? { value: 0 },
    windowTable: init.windowTable ?? { value: null },
    ...(windowInsetOn() ? { windowInsetMix } : {}),
    windowSdfMix: init.windowSdfMix ?? { value: 1 },
    cellLodBias: init.cellLodBias ?? { value: 0 },
    cellAniso: init.cellAniso ?? { value: facadeTierAnisoUniform(HIGH_ANISOTROPY).cellAniso },
    cellAnisoRule: init.cellAnisoRule ?? { value: facadeTierAnisoUniform(HIGH_ANISOTROPY).cellAnisoRule },
    cellTaps: init.cellTaps ?? { value: cellTapsUniform().cellTaps },
    cellTapsSdf: init.cellTapsSdf ?? { value: cellTapsUniform().cellTapsSdf },
    shopRoomRange: init.shopRoomRange ?? { value: [-1, -1] },
    shopRoomSharp: init.shopRoomSharp ?? { value: -1 },
    shopGoodsRanges: init.shopGoodsRanges ?? { value: [-1, -1, -1, -1] },
    letterCells: init.letterCells ?? { value: null },
    letterMasks: init.letterMasks ?? { value: null },
    brickScan: init.brickScan ?? { value: brickScanTexture(THREE) },
    letterMap: init.letterMap ?? { value: [-1, 0, 0, 0] },
    // Touch devices draw painted windows and so no rooms: they don't fetch the sheet.
    ...homeArtUniforms(THREE, HOME_ROOMS && windowSdfEnabled(!!(globalThis as any).matchMedia?.('(pointer: coarse)').matches)),
    ...cityGridUniforms(),
    ...windowSdfBandUniforms(),
    ...(init.windowSdfBand ? { windowSdfBand: init.windowSdfBand } : {}),
    ...(init.windowSdfShape ? { windowSdfShape: init.windowSdfShape } : {}),
  };
}

/** Attribute values used when a mesh does not carry the attribute (GLB meshes: no accent, never hidden). */
const DEFAULT_ATTRIBUTES = { accent: [1, 1, 1, 1], hidden: [0], color: [1, 1, 1], uv: [0, 0], uv1: [0, 0], swapSlot: [0], foot: [0] };

/** What the foot multiplies brick by (linear): a good deal darker, a touch cooler. */
const FOOT_TINT_GLSL = 'vec3(0.58, 0.55, 0.56)';

/** Mark shared by every city-look material (and the recipe look's, so landmark disposal leaves them). */
export const CITY_LOOK_SHARED = 'recipeLookShared';

/**
 * A city-look material. `uniforms` are shared objects (pass the same ones to
 * make materials follow one atlas). Facade chunks get flat shading (no normal
 * attribute); slot meshes use their normals.
 */
export function createCityLookMaterial(THREE: any, variant: CityVariant, uniforms: CityLookUniforms): any {
  // `?glassCost=1` (debug, measuring only): a material the glass view applies to reads the flag when it compiles, so
  // glassCostSet flips it in a held page (look/glassReflect.ts glassCostEnabled). Off, `now()` is the variant as given.
  const costLive = !!variant.lit && variant.glassView === undefined && glassViewApplies(variant) && glassCostEnabled();
  const now = (): CityVariant => (costLive ? { ...variant, glassView: glassViewEnabled() } : variant);
  // Lane shop-glass-20261212 (`?paneFill`, shopCellRooms.ts): the shop panes' parallax rooms shallow enough to fill the glass.
  const defines = { ...variantDefines(variant), ...paneFillDefines() };
  const side = variant.side ?? THREE.FrontSide;
  let material: any;
  let recordUniforms: FacadeRecordUniforms | undefined;
  if (!variant.lit) {
    material = new THREE.ShaderMaterial({ uniforms: variant.grid ? { ...uniforms, ...cityGridUniforms(variant.grid) } : uniforms, defines, vertexShader: UNLIT_VERTEX, fragmentShader: UNLIT_FRAGMENT, side });
  } else {
    material = new THREE.MeshLambertMaterial({ side, flatShading: variant.kind === 'chunk' });
    const records = recordsOn(variant);
    // Contact shade (look/contactShadeGlsl.ts, `?contactShade=1`): lit facade chunks only; off, no define and no text.
    const contact = variant.kind === 'chunk' && !records ? contactShadeDefines() : {};
    // Roof depth (look/roofDepth.ts, `?roofDepth=1`): likewise lit facade chunks only; off, no define and no text.
    const roofDepth = variant.kind === 'chunk' && !records ? roofDepthDefines() : {};
    material.defines = { ...(material.defines ?? {}), ...defines, ...contact, ...roofDepth };
    const own = records ? { ...cityVariantUniforms(variant), ...createFacadeRecordUniforms() } : cityVariantUniforms(variant);
    if (records) recordUniforms = own as unknown as FacadeRecordUniforms;
    const vDecls = records ? RECORD_VERTEX_DECLS : VERTEX_DECLS, vBody = records ? RECORD_VERTEX_BODY : VERTEX_BODY;
    const fCell = records ? RECORD_FRAGMENT_CELL : windowInsetGlsl() + FRAGMENT_CELL;
    material.onBeforeCompile = (shader: any) => {
      const v = now(), reflect = reflectOn(v), view = glassViewText(v), debug = glassDebugOn(v), coherent = glassCoherentOn(v);
      const fDecls = (records ? RECORD_FRAGMENT_DECLS : view ? (coherent ? GLASS_VIEW_COHERENT_FRAGMENT_DECLS : GLASS_VIEW_FRAGMENT_DECLS) : FRAGMENT_DECLS) + (reflect ? GLASS_REFLECT_GLSL : '');
      for (const key of Object.keys(uniforms) as (keyof CityLookUniforms)[]) shader.uniforms[key] = uniforms[key];
      Object.assign(shader.uniforms, own);
      if ('CITY_SCAN' in defines) shader.uniforms.scanSlotBase = uniforms.slotBase;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>${vDecls}`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>${vBody}`)
        .replace('#include <project_vertex>', `#include <project_vertex>${VERTEX_HIDE}${VERTEX_COPLANAR}`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>${fDecls}
float cityLuma;`)
        .replace('#include <dithering_fragment>', `#include <dithering_fragment>
#ifdef CELL_DEBUG_RHO
gl_FragColor = vec4(cellDebugColour(vLayer), 1.0);
#endif${debug ? GLASS_DEBUG_PAINT : ''}`)
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>${FRAGMENT_FADE}`)
        .replace('#include <map_fragment>', `${fCell}
#ifdef CITY_SLOT
cityC *= vSlot.z;${view ? GLASS_VIEW_SLOT_SHARE : ''}
#else
cityC *= mix(1.0, wallGain * ${glslFloat(CITY_LIT_LEVEL)}, cityM.r);${view ? GLASS_VIEW_CHUNK_SHARE : ''}
#endif
cityLuma = dot(cityC, vec3(0.299, 0.587, 0.114));
diffuseColor.rgb *= HL_PAINT(vHighlight) ? ${HIGHLIGHT_LINEAR} * ${glslFloat(HIGHLIGHT_ALBEDO)} * pow(cityG, 2.2) : pow(hlDesat(cityC, vHighlight), vec3(2.2));${view ? `
diffuseColor.rgb *= 1.0 - cityGlassK;` : ''}
#ifdef CITY_SCAN
diffuseColor.rgb = scanApply(diffuseColor.rgb, scanS, scanK);
#endif
#ifdef CITY_FOOT
if (!(HL_PAINT(vHighlight))) diffuseColor.rgb *= mix(vec3(1.0), ${FOOT_TINT_GLSL}, footK);
#endif`)
        // After three's own declarations: it reads vViewPosition.
        .replace('#include <lights_lambert_pars_fragment>', `#include <lights_lambert_pars_fragment>\n${SCAN_WALL_DECLS}`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
#ifdef CITY_SCAN
normal = scanBend(normal, -vViewPosition, scanUv, scanS, ${glslFloat(SCAN_RELIEF.brick)} * scanK);
#endif`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
if (HL_PAINT(vHighlight)) totalEmissiveRadiance += ${HIGHLIGHT_LINEAR} * ${glslFloat(HIGHLIGHT_GLOW)};
#ifdef CITY_SLOT
${reflect ? GLASS_REFLECT_EMISSIVE : `else totalEmissiveRadiance += ${SKY_TINT} * vSlot.w${view ? ' * (1.0 - cityGlassK)' : ''};`}
#else
// Storefronts 2.0 parallax room emissive lamps + bay glazing constant sky tint.
else if (shopRoomEmissive > 0.001) totalEmissiveRadiance += pow(cityC, vec3(2.2)) * ${TIME ? `(shopRoomEmissive + vec3(${TIME.shop.map(glslFloat).join(', ')}))` : 'shopRoomEmissive'};
else totalEmissiveRadiance += ${SKY_TINT} * (1.0 - smoothstep(0.06, 0.2, cityLuma)) * (1.0 - cityM.r)${view ? ' * (1.0 - cityGlassK)' : ''};
#endif${view ? (coherent ? GLASS_VIEW_COHERENT_EMISSIVE : GLASS_VIEW_EMISSIVE) : ''}`);
      if ('CITY_CONTACT_SHADE' in contact) injectContactShade(shader);
      if ('CITY_ROOF_DEPTH' in roofDepth) injectRoofDepth(shader);
    };
    const programKey = cityProgramKey(variant);
    material.customProgramCacheKey = costLive ? () => cityProgramKey(now()) : () => programKey;
    if (costLive) glassCostTrack(material, () => {
      // In place: clones share this defines object (fadeClone, facadeRecordClone); the caller bumps every material.
      delete material.defines.CITY_GLASS_VIEW; Object.assign(material.defines, variantDefines(now())); material.needsUpdate = true;
    });
    // ThreeBuildings reads and writes these like a ShaderMaterial's uniforms.
    material.uniforms = uniforms;
  }
  material.defaultAttributeValues = { ...DEFAULT_ATTRIBUTES };
  material.name = `city-look/${variantKey(variant)}`;
  material.userData = { cityLook: true, cityVariant: { ...variant }, [CITY_LOOK_SHARED]: true };
  if (recordUniforms) material.userData.facadeRecordUniforms = recordUniforms;
  // Lane P3 (#328): fog off, or with the draw limit's landmark haze the limit's ramp only (look/depthFade.ts optOutFog).
  if (variant.noFade) optOutFog(material);
  // Thin-element fade and the owner view (look/thinFade.ts, lane R3-A #230; `?thinFade=0`): facade chunks only.
  return variant.kind === 'chunk' ? installThinFade(material, !!variant.lit) : material;
}

// ---------------------------------------------------------------------------
// Dressing GLB meshes: attributes + the shared material
// ---------------------------------------------------------------------------

/** Why a material is left as it is (inference skips it). */
export function slotIneligible(material: any): string | null {
  if (!material) return 'no material';
  if (material.isMeshBasicMaterial || material.userData?.unlit) return 'unlit (decal / emissive sign)';
  if (material.transparent || (material.opacity ?? 1) < 1) return 'transparent';
  if (material.vertexColors) return 'vertex colours';
  if (material.map) return 'own texture';
  return null;
}

/** Slot + tint a material declares, or (when `infer`) what its name and colour say. Null = leave it. */
/** A window-grid material's own box and frame (its extras, windowGridLook), when it carries them. */
const gridOf = (ud: Record<string, unknown>): { grid?: WindowGridLook } => { const grid = windowGridLook(ud); return grid ? { grid } : {}; };
export function slotForMaterial(material: any, infer: boolean, glassReflect: boolean = glassReflectEnabled()): { slot: MaterialSlot; tint: string; inferred: boolean; source?: TintSource; white?: string; windowGrid?: true; grid?: WindowGridLook; glassFinish?: GlassFinish } | null {
  const ud = material?.userData ?? {};
  // Letters cut from the sign font's texture (build-manual-landmarks.ts `sign()`): a slot would drop the texture and draw
  // each word as a solid block (Melkweg, Meervaart, Muziekgebouw; found 2026-12-22 on Jan van Galenstraat).
  if (ud.signLabel) return null;
  // `?glassReflect=1`: a material tagged reflective glass is glass whatever slot it falls back to without the flag
  // (Room Mate Aitana's curtain wall is a pale `paint` panel today because flat glass read as dark cladding).
  if (glassReflect && isGlassFinish(ud[GLASS_FINISH_EXTRA]) && isMaterialSlot(ud.materialSlot) && typeof ud.tint === 'string') {
    const inferred = ud.materialSlotSource === INFERRED_SLOT_SOURCE;
    const glass = glassSlotTint('glass', ud.tint, ud.materialSlot === 'glass' && ud.tintSource === 'measured' ? 'measured' : undefined, inferred || ud.materialSlot !== 'glass');
    return { slot: 'glass', tint: glass.tint, inferred, ...(glass.source ? { source: glass.source } : {}), glassFinish: ud[GLASS_FINISH_EXTRA] };
  }
  if (isMaterialSlot(ud.materialSlot) && typeof ud.tint === 'string') {
    // Inferred extras written into a GLB only take part under the flag (they are, here).
    // The wall rule (wallRule.ts, `?wallRule=1`) reads a record or measured wall tint as measured.
    // Glass: an authored kit glass colour is drawn like a measured one, never lighter than the stock pane (palette.ts `glassSlotTint`).
    const inferred = ud.materialSlotSource === INFERRED_SLOT_SOURCE;
    if (drawnSlot(material.name ?? '', ud.materialSlot, ud.tint) !== ud.materialSlot) return { slot: 'paint', tint: ud.tint, inferred };
    const ruled = glassSlotTint(ud.materialSlot, ud.tint, ruledSlotSource(ud.materialSlot, ud.tint, ud.tintSource === 'measured' ? 'measured' : undefined), inferred);
    const measured = ruled.source === 'measured';
    return { slot: ud.materialSlot, tint: ruled.tint, inferred, ...(measured ? { source: 'measured' as const } : {}), ...(measured && typeof ud.tintWhitePoint === 'string' ? { white: ud.tintWhitePoint } : {}), ...(ud.windowGrid === true && (ud.chunkReturn !== true || chunkReturnsOn()) ? { windowGrid: true as const, ...gridOf(ud) } : {}) };
  }
  if (!infer || slotIneligible(material) || !material.color) return null;
  const tint = '#' + material.color.getHexString();
  const inferred = inferMaterialSlot(material.name, tint);
  return { slot: inferred.slot, tint: inferred.tint, inferred: true };
}

/** Write `layer` (slot ordinal) and `tint` on a geometry; false when it already carries different ones. */
export function setSlotAttributes(THREE: any, geometry: any, slot: MaterialSlot, hex: string, hints: SlotVariantHints = {}): boolean {
  const n = geometry.getAttribute('position')?.count ?? 0;
  const layer = slotLayerOf(slot, hints), tint = slotTintBytes(slot, hex, hints.source, undefined, hints.whitePoint, hints.exposure, false, true);
  const prior = geometry.getAttribute('layer'), priorTint = geometry.getAttribute('tint');
  if (prior && priorTint) {
    const same = prior.getX(0) === layer && Math.round(priorTint.getX(0) * 255) === tint[0] && Math.round(priorTint.getY(0) * 255) === tint[1] && Math.round(priorTint.getZ(0) * 255) === tint[2];
    return same;
  }
  geometry.setAttribute('layer', new THREE.BufferAttribute(new Uint8Array(n).fill(layer), 1, false));
  // One vertex's four bytes as one number: a call a vertex cost a tenth of an arriving model.
  const tints = new Uint8Array(n * 4), one = new Uint8Array(4);
  one.set(tint);
  new Uint32Array(tints.buffer).fill(new Uint32Array(one.buffer)[0]);
  geometry.setAttribute('tint', new THREE.BufferAttribute(tints, 4, true));
  return true;
}

/**
 * Inferred slate: level faces (normal within LEVEL_ROOF_MIN_UP of the model's up, glTF +Y in `root`'s frame) take the
 * flat-roof layer and the bitumen tint. Returns the number of vertices moved. Needs a normal attribute.
 */
export function levelFacesAsFlatRoof(THREE: any, root: any, mesh: any, geometry: any, hex: string, hints: SlotVariantHints = {}): number {
  const normal = geometry.getAttribute('normal'), layer = geometry.getAttribute('layer'), tint = geometry.getAttribute('tint');
  if (!normal || !layer || !tint) return 0;
  const [r, g, b] = slotTintBytes('bitumen', hex, hints.source);
  root.updateWorldMatrix(true, true);
  const rel = new THREE.Matrix4().copy(root.matrixWorld).invert().multiply(mesh.matrixWorld);
  const nm = new THREE.Matrix3().getNormalMatrix(rel), v = new THREE.Vector3();
  const flat = slotLayerOf('bitumen', hints);
  let moved = 0;
  for (let i = 0; i < normal.count; i++) {
    v.set(normal.getX(i), normal.getY(i), normal.getZ(i)).applyMatrix3(nm).normalize();
    if (v.y < LEVEL_ROOF_MIN_UP) continue;
    layer.setX(i, flat); tint.setXYZW(i, r / 255, g / 255, b / 255, 1);
    moved++;
  }
  if (moved) { layer.needsUpdate = true; tint.needsUpdate = true; }
  return moved;
}

export type CityLookOptions = {
  document?: Document;
  /** Decoded brick photo; undefined = load Bricks057, null = drawn bond. */
  brick?: CanvasImageSource | null;
  anisotropy?: number;
  /** Side of the slot-only array (default 256; 128 on touch devices). */
  size?: number;
};

export interface CityLook {
  /** Shared by every slot material: rebinding `cells`/`masks`/`slotBase` moves them all to another atlas. */
  readonly uniforms: CityLookUniforms;
  /** Resolves once the slot-only atlas is painted (slot meshes are never drawn black). */
  readonly ready: Promise<void>;
  /** One material per variant, cached. */
  material(variant: CityVariant): any;
  /**
   * Dress every slot-tagged mesh under `root` (with `infer`, untagged
   * landmark materials take the slot their name and colour say). Returns the
   * number of meshes changed.
   */
  dress(root: any, options: { lit: boolean; infer?: boolean; year?: number | null; wallExposure?: WallExposure | null; /** stockBrickRead.ts */ readBrick?: ReadBrick | null }): number;
  /** The same mesh's material with the highlight on or off. */
  highlighted(material: any, on: boolean): any;
  /** The same mesh's material desaturated (style c's neighbours) or not. */
  dimmed(material: any, on: boolean): any;
  /**
   * Shared frame: sample the facades' array (bay cells + slot layers starting
   * at `slotBase`) instead of the slot-only one. `null` returns to the own one.
   */
  /** `?crispLetters` (crispLetters.ts): the 512 px lettering arrays, or null (letters from the atlas). */
  bindLetters(letters: { colour: any; mask: any; map: readonly number[] } | null): void;
  bindAtlas(atlas: { colour: any; mask: any; slotBase: number } | null): void;
  /** Bytes of the textures this look itself holds (the slot-only atlas, until bound). */
  textureBytes(): number;
}

const REGISTRY_KEY = '__canalRecallCityLookShared';

/**
 * The page's city look (one per three.js namespace; bundles each carry this
 * code, so the instance lives on a global and every bundle gets the same one).
 */
export function getCityLook(THREE: any, options: CityLookOptions = {}): CityLook {
  const g = globalThis as any;
  const registry: Map<any, CityLook> = g[REGISTRY_KEY] ??= new Map();
  let look = registry.get(THREE);
  if (!look) registry.set(THREE, look = createCityLook(THREE, options));
  return look;
}

/** A fresh city look (tests and headless pages; the game uses `getCityLook`). */
export function createCityLook(THREE: any, options: CityLookOptions = {}): CityLook {
  const doc = options.document ?? (globalThis as any).document as Document;
  // Touch devices draw the facades at half resolution (threeBuildingsBrowser.ts); the slot array follows.
  const size = options.size ?? ((globalThis as any).matchMedia?.('(pointer: coarse)').matches ? 128 : 256);
  const uniforms = createCityUniforms(THREE);
  const materials = new Map<string, any>();
  let own: { colour: any; mask: any } | null = null;
  let bound = false;
  const arrayTexture = (data: Uint8Array, format: any) => {
    const t = new THREE.DataArrayTexture(data, size, size, SLOT_LAYER_COUNT);
    t.format = format; t.type = THREE.UnsignedByteType;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = true; t.anisotropy = options.anisotropy ?? pageTextureParams('slotCells', HIGH_ANISOTROPY).anisotropy; t.unpackAlignment = 1; t.needsUpdate = true;
    t.userData = { bytes: data.byteLength, [CITY_LOOK_SHARED]: true };
    return t;
  };
  const ready = (async () => {
    if (!doc) return; // node (tests): materials and attributes only, no atlas
    const brick = options.brick !== undefined ? options.brick : await loadCityBrick(doc);
    const { colour, mask } = paintSlotLayers(doc, brick, size);
    const packed = packMask(colour, mask);
    own = { colour: arrayTexture(packed.colour, THREE.RGBAFormat), mask: arrayTexture(packed.mask, packed.channels === 1 ? THREE.RedFormat : THREE.RGFormat) };
    if (!bound) { uniforms.cells.value = own.colour; uniforms.masks.value = own.mask; uniforms.slotBase.value = 0; }
  })();
  const material = (variant: CityVariant) => {
    const key = variantKey(variant);
    let m = materials.get(key);
    if (!m) materials.set(key, m = createCityLookMaterial(THREE, variant, uniforms));
    return m;
  };
  return {
    uniforms,
    ready,
    material,
    dress(root, { lit, infer = false, year = null, wallExposure = null, readBrick = null }) {
      let changed = 0;
      root.traverse((o: any) => {
        if (!o.isMesh || Array.isArray(o.material) || o.material?.userData?.cityLook) return;
        const found = slotForMaterial(o.material, infer);
        if (!found) return;
        const isWall = found.slot === 'brick' || found.slot === 'accent', house = isWall ? readHouseWall(found.tint, readBrick) : null;
        if (house) Object.assign(found, { tint: house, source: null, white: null });
        else if (!found.source && isWall) found.tint = readStockBrick(found.tint, readBrick);
        let geometry = o.geometry;
        if (!geometry?.getAttribute('position')) return;
        const hasUv = !!geometry.getAttribute('uv');
        if (!hasUv && !geometry.getAttribute('normal')) geometry.computeVertexNormals();
        // Variants: the BAG year picks the brick; an inferred white material takes the smooth render.
        const hints: SlotVariantHints = { year, white: found.inferred && isWhiteWord(o.material.name), source: found.source,
          ...(found.white ? { whitePoint: found.white } : {}), ...(wallExposure && !house ? { exposure: wallExposure } : {}), ...(found.windowGrid ? { windowGrid: true } : {}) };
        if (!setSlotAttributes(THREE, geometry, found.slot, found.tint, hints)) {
          // A geometry shared with another material: give this mesh its own attributes.
          geometry = o.geometry = geometry.clone();
          geometry.deleteAttribute('layer'); geometry.deleteAttribute('tint');
          setSlotAttributes(THREE, geometry, found.slot, found.tint, hints);
        }
        if (found.inferred && found.slot === 'slate' && !found.source) levelFacesAsFlatRoof(THREE, root, o, geometry, found.tint, hints);
        const previous = o.material;
        o.material = material({ lit, kind: 'slot', uv: hasUv ? 'uv' : 'box', side: previous.side, ...(previous.userData?.canalhouseSurface === 'void' && oneShopOn() ? { lining: true } : {}), ...(found.glassFinish === 'reflective' && lit ? { reflect: true } : {}), ...(found.grid && found.windowGrid && WINDOW_GRID_CELLS.has(SLOT_CELL[found.slot]) ? { grid: found.grid } : {}) });
        o.userData.citySlot = { slot: found.slot, tint: found.tint, ...(found.source ? { source: found.source } : {}), ...(found.glassFinish ? { glassFinish: found.glassFinish } : {}), inferred: found.inferred, from: previous.name, layer: slotLayerOf(found.slot, hints) };
        if (!previous.userData?.[CITY_LOOK_SHARED]) previous.dispose();
        changed++;
      });
      return changed;
    },
    highlighted(current, on) {
      const v = current?.userData?.cityVariant as CityVariant | undefined;
      if (!v) return current;
      return material({ ...v, highlight: on, dim: false });
    },
    dimmed(current, on) {
      const v = current?.userData?.cityVariant as CityVariant | undefined;
      if (!v) return current;
      return material({ ...v, highlight: false, dim: on });
    },
    bindLetters(letters) {
      // `?crispLetters` (crispLetters.ts): the 512 px lettering pages; until they are painted the map is off and the
      // shader's branch never takes, so letters come from the atlas as before.
      uniforms.letterCells.value = letters?.colour ?? null; uniforms.letterMasks.value = letters?.mask ?? null;
      uniforms.letterMap.value = letters ? [...letters.map] : [-1, 0, 0, 0];
    },
    bindAtlas(atlas) {
      bound = !!atlas;
      if (atlas) {
        uniforms.cells.value = atlas.colour; uniforms.masks.value = atlas.mask; uniforms.slotBase.value = atlas.slotBase;
      } else if (own) {
        uniforms.cells.value = own.colour; uniforms.masks.value = own.mask; uniforms.slotBase.value = 0;
      }
    },
    textureBytes() {
      return own && !bound ? Math.round((own.colour.userData.bytes + own.mask.userData.bytes) * 4 / 3) : 0;
    },
  };
}
