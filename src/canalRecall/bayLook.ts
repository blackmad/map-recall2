// Which bay textures the in-game layer uses for the `photo` look (the only
// Building look since 2026-11-29, #405) (the per-bay drawing lives in `bayTextures.ts`, from the standalone
// rendering spike). The spike builds one mesh per variant; here the variants
// are a small fixed set so they fit one texture array and one draw per tile:
// Bounded opening/trim presets plus one set of shopfronts per period.

import { SHOP_KINDS, archetypeFor, paletteFor, type Archetype, type BayKind, type BayVariant, type Look, type ShopKind } from './bayTextures.js';
import { GROUND_PAINTS, PERIOD_WALLS } from './look/palette.js';
import { brickLiftOn, brickLiftV2ProfileWall, periodWallList } from './look/brickLift.js';
import { measuredPoolDraw, measuredPoolDrawWide } from './look/measuredWallPool.js';
import { labOf, rgbOf, wallFamilyFor, wallFamilyOf } from './look/wallFamilies.js';
import { FIT_TONE, wallFitOn } from './look/wallFit.js';
import { realDoorSwatch, realLookOn } from './look/realLook.js';
import { hashSeed } from './wallBays.js';
import type { ArchitecturalRecipe } from './streetAppearance.js';
import type { FacadeStyle } from './genericFacades.js';
import { profileTraits, unitDraw, type BuurtProfile, type ProfileTraits } from './buurtProfiles/profiles.js';
import { officeFront } from './industrial/officeFronts.js';
import { modernPandWall } from './buurtProfiles/modernPandWalls.js';
import { SPANDREL_ACCENTS, modernUseFor, modernVocabulary, type ModernFacts, type ModernVocabulary } from './modernFacades.js';
import { contemporaryLookFor, newbuildFamilyEnabled, type ContemporaryLook } from './contemporaryFamily.js';
import { buurtKitEnabled } from './buurtGenerator/kitFlag.js';
import { KIT_MULLION_SHARE } from './buurtGenerator/kit/frontKit.js';
import { postwarKitEnabled } from './postwarKit/flag.js';
import { postwarKitFor, type PostwarKit, type PostwarStyle } from './postwarKit/kit.js';
import { labToRgb, rgbToLab } from './look/brickTone.js';
import { eraPreset, eraWindowsOn } from './look/eraWindows.js';
import { C19_SMALL_BASE, CANAL_FOUR_STYLE, CANAL_LARGE_STYLE, PANE_GRID_SASH, type PaneGrid, CANAL_SMALL_STYLE, panePreset, smallPanesOn, statedPanes } from './look/smallPanes.js';
import { housingBlockSeed } from './look/housingBlocks.js';
import { LATE_DARK_STYLE, POSTWAR_PRESETS, postwarWindowFor, postwarWindowsOn, unpainted } from './look/postwarWindows.js';
import { BRICK_TONE_FAMILIES, C19_CORRECTED, C19_DEFAULT_POOL, C19_KEYSTONE_OF_ARCH, brickToneHex, brickToneStrength, c19WindowsOn, statedPick, type StatedWindows } from './look/c19Windows.js';
import { MODERN_CORRECTED, MODERN_FRAME_READINGS, modernFrameStyle, modernWindowsOn } from './look/modernWindows.js';

/**
 * The contemporary family's tall preset (contemporaryFamily.ts, `?newbuildFamily=1`): two tall windows to the floor per
 * bay in dark frames, a French-balcony rail across each, on brick. Only in the array with the flag on, so the layer
 * table (and the baked shells' layer hash) is byte-identical without it.
 */
export const TALL_FRENCH_BALCONY = { windows: 2, shape: 'rect', shutters: false, paintedFrames: false, family: 'punched', openingOccupancy: .46, openingHeight: .80, sash: 'plain', trimDensity: 'restrained', lintel: 'none', frameTone: 'dark', wallMaterial: 'brick', facadeAssembly: 'french-balcony' } as const;
/**
 * The contemporary family's balcony-band preset (`?newbuildFamily=1`, BAY_STYLES.modern[10]): wide windows in dark
 * frames behind a pale balustrade band across every upper storey, for the fronts the panorama sheet shows banded
 * (contemporary-walls.json `bands`).
 */
export const BALCONY_BAND = { windows: 2, shape: 'rect', shutters: false, paintedFrames: false, family: 'punched', openingOccupancy: .74, openingHeight: .78, sash: 'plain', trimDensity: 'restrained', lintel: 'none', frameTone: 'dark', wallMaterial: 'brick', facadeAssembly: 'balcony-band' } as const;

/**
 * Buurt generator kit (`?buurtKit=1`, buurtGenerator/kitFlag.ts): the Plan Zuid casement block (Rivierenbuurt,
 * scripts/block-face/types/rivierenbuurt/rijn-1934-flat-three.json): white-framed casements under a toplight on even
 * axes in plain brick, no stone floor band, no lintel, no pale accents. `proportions` keeps the school painter's paired
 * windows and floor band (bayTextures.ts) out of these cells. The only school preset of this glazing (one toplight over
 * two leaves, painted as `t-window`), so a row whose windows are `casement-toplight` (rowSeries.ts ROW_SASH, `transom`) takes it through `sashStyle`; its door is the portiek pair
 * (bayTextures.ts portiekPair, round 3). Only in the array with the flag on.
 */
export const PLAN_ZUID_CASEMENT = { windows: 2, shape: 'rect', shutters: false, paintedFrames: false, family: 'masonry', proportions: 'wide', openingOccupancy: .71, openingHeight: .56, sash: 't-window', trimDensity: 'restrained', lintel: 'none', wallMaterial: 'brick', door: 'portiek-pair' } as const;
/** Its paired casements (Maasstraat, round 3): two lights parted by a broad white mullion (the kit's `sash`). The row's
 *  upper windows are row-glazing's (facadeOrnaments.ts, rowDress.mullionShare); this paints the same pair in the cells. */
export const PLAN_ZUID_PAIRED = { ...PLAN_ZUID_CASEMENT, sash: 'paired-transom', mullionShare: KIT_MULLION_SHARE } as const;
export const BAY_KINDS = ['upper', 'ground', 'groundDoor', ...SHOP_KINDS, 'plain'] as const satisfies readonly BayKind[];
const isShopKind = (kind: string) => (SHOP_KINDS as readonly string[]).includes(kind);
type BayStyle = Omit<BayVariant, 'kind' | 'archetype'>;

/** Curated building styles per archetype (window count, head shape, shutters, painted frames). */
export const BAY_STYLES: Record<Archetype, readonly BayStyle[]> = {
  // Canal houses: tall white-framed sashes under flat lintels; shutters only beside ground-floor windows.
  canal: [
    { windows: 2, shape: 'rect', shutters: false, paintedFrames: false, family: 'masonry', openingOccupancy: .55, openingHeight: .62, sash: 'plain', trimDensity: 'restrained', lintel: 'none' },
    { windows: 2, shape: 'rect', shutters: false, paintedFrames: false, family: 'masonry', openingOccupancy: .55, openingHeight: .62, sash: 'transom', trimDensity: 'restrained', lintel: 'none' },
    { windows: 2, shape: 'rect', shutters: false, paintedFrames: false, family: 'masonry', openingOccupancy: .55, openingHeight: .62, sash: 'transom', trimDensity: 'restrained', lintel: 'none', frameTone: 'dark' },
    { windows: 2, shape: 'rect', shutters: false, paintedFrames: false },
    { windows: 2, shape: 'rect', shutters: true, paintedFrames: false },
    { windows: 3, shape: 'rect', shutters: false, paintedFrames: true },
    { windows: 2, shape: 'rect', shutters: false, paintedFrames: true },
    { windows: 2, shape: 'rect', shutters: false, paintedFrames: false, family: 'masonry', proportions: 'tall', frameTone: 'dark', lintel: 'flat' },
    { windows: 2, shape: 'rect', shutters: false, paintedFrames: false, family: 'masonry', proportions: 'tall', paleAccents: true, lintel: 'flat' },
    { windows: 2, shape: 'rect', shutters: false, paintedFrames: false, family: 'masonry', openingOccupancy: .55, openingHeight: .68, sash: 'paired-transom', trimDensity: 'restrained', lintel: 'none' },
      { windows: 1, shape: 'rect', shutters: false, paintedFrames: false, family: 'masonry', openingOccupancy: .56, openingHeight: .70, sash: 'paired-transom', trimDensity: 'restrained', lintel: 'none', openingGroup: 'canal-return', groundAssembly: 'tall-commercial' },
    ...([2, 3] as const).flatMap(windows => ([undefined, 'tall-side-entry', 'tall-commercial'] as const).flatMap(groundAssembly => (['rect', 'segmental'] as const).map(shape => ({
      windows, shape, shutters: false, paintedFrames: false,
      family: 'masonry' as const, openingOccupancy: .62, openingHeight: .70,
      sash: 'paired-transom' as const, trimDensity: 'restrained' as const, lintel: 'none' as const,
      openingGroup: windows === 2 ? 'canal-two' as const : 'canal-three' as const, groundAssembly,
    })))),
  ],
  // 1860-1914: rectangular sashes under flat or segmental masonry heads.
  c19: [
    { windows: 2, shape: 'rect', shutters: false, paintedFrames: false, family: 'masonry', openingOccupancy: .55, openingHeight: .70, sash: 'plain', trimDensity: 'restrained', lintel: 'flat' },
    { windows: 2, shape: 'rect', shutters: false, paintedFrames: false, family: 'masonry', openingOccupancy: .55, openingHeight: .70, sash: 'transom', trimDensity: 'restrained', lintel: 'flat' },
    { windows: 2, shape: 'rect', shutters: false, paintedFrames: false, family: 'masonry', openingOccupancy: .55, openingHeight: .70, sash: 'transom', trimDensity: 'restrained', lintel: 'flat', paleAccents: true },
    { windows: 2, shape: 'rect', shutters: false, paintedFrames: false, family: 'masonry', openingOccupancy: .55, openingHeight: .70, sash: 'transom', trimDensity: 'restrained', lintel: 'arch', paleAccents: true },
    { windows: 2, shape: 'rect', shutters: false, paintedFrames: false, family: 'masonry', openingOccupancy: .55, openingHeight: .70, sash: 'transom', trimDensity: 'restrained', lintel: 'none', frameTone: 'dark' },
    { windows: 2, shape: 'rect', shutters: false, paintedFrames: false, lintel: 'arch' },
    { windows: 2, shape: 'rect', shutters: false, paintedFrames: false },
    { windows: 2, shape: 'rect', shutters: false, paintedFrames: false, family: 'masonry', proportions: 'tall', paleAccents: true, lintel: 'arch' },
    { windows: 2, shape: 'rect', shutters: false, paintedFrames: false, family: 'masonry', proportions: 'balanced', paleAccents: true, lintel: 'flat' },
    { windows: 2, shape: 'rect', shutters: false, paintedFrames: false, family: 'masonry', proportions: 'tall', frameTone: 'dark', lintel: 'flat' },
    { windows: 3, shape: 'rect', shutters: false, paintedFrames: false, family: 'masonry', openingOccupancy: .615, openingHeight: .70, sash: 'transom', trimDensity: 'restrained', lintel: 'arch', paleAccents: true, frameTone: 'dark', entranceAssembly: 'raised-pilaster' },
    { windows: 3, shape: 'rect', shutters: false, paintedFrames: false, family: 'masonry', openingOccupancy: .615, openingHeight: .70, sash: 'transom', trimDensity: 'restrained', lintel: 'flat', paleAccents: false, frameTone: 'dark', entranceAssembly: 'raised-plain' },
    { windows: 1, shape: 'rect', shutters: false, paintedFrames: false, family: 'masonry', openingOccupancy: .32, openingHeight: .78, sash: 'paired-transom', trimDensity: 'restrained', lintel: 'flat', paleAccents: false, facadeAssembly: 'stacked-iron-balcony' },
  ],
  school: [
    { windows: 2, shape: 'rect', shutters: false, paintedFrames: false },
    { windows: 2, shape: 'rect', shutters: false, paintedFrames: true },
    ...(buurtKitEnabled() ? [PLAN_ZUID_CASEMENT, PLAN_ZUID_PAIRED] : []),
  ],
  modern: [
    { windows: 2, shape: 'rect', shutters: false, paintedFrames: false, family: 'punched', openingOccupancy: .65, openingHeight: .52, sash: 'plain', trimDensity: 'restrained', lintel: 'none', wallMaterial: 'brick' },
    { windows: 2, shape: 'rect', shutters: false, paintedFrames: false, family: 'punched', openingOccupancy: .65, openingHeight: .52, sash: 'plain', trimDensity: 'restrained', lintel: 'none', frameTone: 'dark', wallMaterial: 'brick' },
    { windows: 2, shape: 'rect', shutters: false, paintedFrames: false, family: 'punched', openingOccupancy: .65, openingHeight: .52, sash: 'plain', trimDensity: 'restrained', lintel: 'none' },
    { windows: 2, shape: 'rect', shutters: false, paintedFrames: false, family: 'punched', openingOccupancy: .65, openingHeight: .52, sash: 'plain', trimDensity: 'restrained', lintel: 'none', frameTone: 'dark' },
    { windows: 2, shape: 'rect', shutters: false, paintedFrames: false, family: 'punched', proportions: 'balanced', lintel: 'none' },
    { windows: 2, shape: 'rect', shutters: false, paintedFrames: false, family: 'punched', proportions: 'wide', lintel: 'none', frameTone: 'dark' },
    { windows: 1, shape: 'rect', shutters: false, paintedFrames: false, family: 'ribbon' },
    { windows: 1, shape: 'rect', shutters: false, paintedFrames: false, family: 'curtain' },
    { windows: 3, shape: 'rect', shutters: false, paintedFrames: false, family: 'punched', openingOccupancy: .57, openingHeight: .70, sash: 'paired-transom', trimDensity: 'restrained', lintel: 'none', wallMaterial: 'smooth', facadeAssembly: 'stacked-open-balcony' },
    ...(newbuildFamilyEnabled() ? [TALL_FRENCH_BALCONY, BALCONY_BAND, POSTWAR_PRESETS[LATE_DARK_STYLE]] : []),
  ],
};
const ARCHETYPES = Object.keys(BAY_STYLES) as Archetype[];
/**
 * Lane C (`?c19Windows=1`, look/c19Windows.ts): the five legacy c19 presets (indices 5-9) paint the corrected window, trim
 * and head set in place, keeping their indices and trait signatures, so the layer table keeps its length and every
 * selection below (which reads BAY_STYLES) picks the same index as before. Read once at load, as the cell table is.
 * Off: every preset as listed.
 */
// Lane C pass 2 (`?modernWindows=1`, look/modernWindows.ts): modern presets 0-3 likewise, in place.
const C19_FIX = c19WindowsOn();
const MODERN_FIX = modernWindowsOn();
// Lane street-look (`?eraWindows=1`, look/eraWindows.ts): the pre-1945 presets at their period's measured window shape, in place.
const ERA_FIX = eraWindowsOn();
// Lane post-war housing (`?postwarWindows=1`, look/postwarWindows.ts): modern presets 4 and 5 are the post-war cells.
const POSTWAR_FIX = postwarWindowsOn();
export const listedPreset = (archetype: Archetype, style: number): BayStyle => (C19_FIX && archetype === 'c19' && C19_CORRECTED[style]) || (MODERN_FIX && archetype === 'modern' && MODERN_CORRECTED[style]) || (POSTWAR_FIX && archetype === 'modern' && POSTWAR_PRESETS[style]) || BAY_STYLES[archetype][style];
// Small panes (`?smallPanes=1`, look/smallPanes.ts): the pale-block canal preset paints large panes, in place.
const PANES_FIX = smallPanesOn();
const panedPreset = (archetype: Archetype, style: number): BayStyle => PANES_FIX ? panePreset(archetype, style, listedPreset(archetype, style)) : listedPreset(archetype, style);
export const bayPreset = (archetype: Archetype, style: number): BayStyle => ERA_FIX ? eraPreset(archetype, style, panedPreset(archetype, style)) : panedPreset(archetype, style);

type Entry = { archetype: Archetype; style: number; kind: (typeof BAY_KINDS)[number]; layer: number; restrainedShop?: boolean; originalMasonry?: boolean; smooth?: boolean; /** The style's window with a grid of small panes (look/smallPanes.ts). */ smallPanes?: boolean; /** Its window with counted panes. */ grid?: PaneGrid };
/**
 * A restrained shopfront (bayTextures.ts `quietShopAt`) reads its kind twice: the bar's fascia ink and the valance of
 * the mapped cafe/restaurant kinds. Every other kind paints the same pixels, colour and mask, in every look (pinned by
 * contemporaryFamilyOn.test.ts), so with the contemporary family on the seven restrained kinds share three cells per
 * archetype, each named by the kind that owns it (shopCafe, shopBar, shopWindow): 16 layers freed for the family's 6.
 * The procedural array is CELL_LAYER_COUNT cells, four roofs, the bay cells and the glass-block cell, and stood at
 * exactly 256 byte layers before (paintLookAtlas.ts lookAtlasLayers). Flag off: one cell per kind, the layer table and
 * the baked shells' hash (world/shellLayers.ts) as before.
 */
const RESTRAINED_SHOP_CELL: Record<ShopKind, ShopKind> = { groundShop: 'shopCafe', shopCafe: 'shopCafe', shopBar: 'shopBar', shopWindow: 'shopWindow', shopDeli: 'shopWindow', shopFlorist: 'shopWindow', shopBike: 'shopWindow' };
const sharedRestrainedShops = newbuildFamilyEnabled() || buurtKitEnabled();
// Shop cells are shared by period and art direction, not every opening preset.
// Share only cells whose painter output is identical. Upper cells do not draw
// ground assemblies; side-entry ground and groundDoor both paint the same door.
// The buurt kit's Plan Zuid presets (round 10 budget): their upper storeys are their own cells, their ground storeys are
// the school's generic ground and door cells (style 0), so the kit adds 2 byte layers, not 6, and the procedural array
// stays within 256 (64 + 191 + 1; measuredWallPool.test.ts). The kit draws its rows' entrances itself (roofKit.ts).
const KIT_GROUND_SHARED = new Set<object>([PLAN_ZUID_CASEMENT, PLAN_ZUID_PAIRED]);
/** Which preset's cell a style's ground storey shows. The array is full: the six banded new-build fronts share the ground
 *  storey of the late dark window (both wide and dark-framed), and both take preset 1's dark door. */
const groundStyle = (archetype: Archetype, style: number, kind: BayKind): number =>
  archetype !== 'modern' || style < 10 ? style : kind === 'groundDoor' ? 1 : kind === 'ground' ? LATE_DARK_STYLE : style;
function cellKey(archetype: Archetype, style: number, kind: BayKind, restrainedShop = false): string {
  if ((kind === 'ground' || kind === 'groundDoor') && style !== 0 && KIT_GROUND_SHARED.has(BAY_STYLES[archetype][style])) return cellKey(archetype, 0, kind, restrainedShop);
  style = groundStyle(archetype, style, kind);
  const variant = { ...bayPreset(archetype, style) };
  if (kind === 'plain') return `${archetype}|plain|${variant.wallMaterial ?? (archetype === 'modern' ? 'smooth' : 'brick')}`;
  if (isShopKind(kind)) return `${archetype}|${restrainedShop && sharedRestrainedShops ? RESTRAINED_SHOP_CELL[kind as ShopKind] : kind}|${restrainedShop}`;
  if (kind === 'upper') delete variant.groundAssembly;
  if (kind === 'groundDoor' && variant.groundAssembly === 'tall-side-entry') kind = 'ground';
  return `${archetype}|${kind}|${JSON.stringify(variant)}`;
}
const entries: Omit<Entry, 'layer'>[] = [];
const cellLayers = new Map<string, number>();
/** The 1860-1914 window with small panes: an upper cell only; ground storeys, doors and bare walls are its base style's. */
let C19_SMALL_LAYER = -1;
/** The canal windows of six and nine panes (look/smallPanes.ts PaneGrid): upper cells only, on the large-paned preset's walls. */
const GRID_SLOT: Partial<Record<number, PaneGrid>> = { 17: 'six', 18: 'nine' };
const GRID_LAYER: Record<PaneGrid, number> = { six: -1, nine: -1 };
for (const archetype of ARCHETYPES) for (const [style] of BAY_STYLES[archetype].entries()) for (const kind of BAY_KINDS) {
  if (isShopKind(kind) && style !== 0) continue;
  const key = cellKey(archetype, style, kind);
  // A door cell paints no shutters, so canal preset 4 takes preset 3's (smallPanes.test.ts compares the pixels). The array
  // is full: the slot this frees holds the small-paned 1860-1914 window, and every other layer keeps its index.
  if (archetype === 'canal' && style === 4 && kind === 'groundDoor') { cellLayers.set(key, cellLayers.get(cellKey('canal', 3, kind))!); C19_SMALL_LAYER = entries.length; entries.push({ archetype: 'c19', style: C19_SMALL_BASE, kind: 'upper', smallPanes: true }); continue; }
  // So do the doors of canal presets 17 and 18 (three windows over the door of 11 and 12): their slots hold the counted grids.
  const grid = archetype === 'canal' && kind === 'groundDoor' ? GRID_SLOT[style] : undefined;
  if (grid) { cellLayers.set(key, cellLayers.get(cellKey('canal', style - 6, kind))!); GRID_LAYER[grid] = entries.length; entries.push({ archetype, style: CANAL_LARGE_STYLE, kind: 'upper', grid }); continue; }
  if (!cellLayers.has(key)) { cellLayers.set(key, entries.length); entries.push({ archetype, style: groundStyle(archetype, style, kind), kind }); }
}
for (const archetype of ARCHETYPES) for (const kind of SHOP_KINDS) {
  const key = cellKey(archetype, 0, kind, true);
  if (cellLayers.has(key)) continue;
  cellLayers.set(key, entries.length);
  entries.push({ archetype, style: 0, kind: sharedRestrainedShops ? RESTRAINED_SHOP_CELL[kind] : kind, restrainedShop: true });
}
// A source-supported brick wall must not inherit the smooth modern fallback
// from an absent construction year. This cell contains original generated pixels.
export const FATIH_MASONRY_LAYER = entries.length;
entries.push({ archetype: 'school', style: 0, kind: 'plain', originalMasonry: true });
/**
 * Painted fronts (lane W2, 2026-11-12): smooth render cells for an unmeasured canal or c19 pand whose measured-pool draw is
 * a painted wall (look/measuredWallPool.ts; white, cream or pale-grey stucco). The kit drew every pre-1945 bay in brick, so
 * a painted front could only be a pale tint on brick courses, which reads as dirty brick. One preset per archetype (plain
 * transom sashes, no trim) in smooth wall: upper, ground, door and plain, appended after the masonry cell so no earlier
 * layer moves. The procedural array has 10 spare byte layers with newbuildFamily on (64 + 181 + 1 = 246 of 256); these take 8. The school
 * archetype has no painted cell (no room): its pale draws stay a tint on brick.
 */
export const PAINTED_BASE_STYLE: Partial<Record<Archetype, number>> = { canal: 1, c19: 1 };
const PAINTED_KINDS = ['upper', 'ground', 'groundDoor', 'plain'] as const;
const paintedLayerIndex = new Map<string, number>();
// Only with the shared restrained shop cells (newbuildFamily, default on), which free 16 layers: `?newbuildFamily=0` keeps 191
// bay cells and exactly 256 procedural layers, so it has no painted cells (a painted draw stays a tint on brick).
if (sharedRestrainedShops) for (const archetype of ['canal', 'c19'] as const) for (const kind of PAINTED_KINDS) {
  paintedLayerIndex.set(`${archetype}|${kind}`, entries.length);
  entries.push({ archetype, style: PAINTED_BASE_STYLE[archetype]!, kind, smooth: true });
}
/** The painted (smooth render) cells of an archetype, or null when the kit has none for it. */
export function paintedLayers(archetype: Archetype): Record<(typeof PAINTED_KINDS)[number], number> | null {
  if (PAINTED_BASE_STYLE[archetype] === undefined || !paintedLayerIndex.size) return null;
  return Object.fromEntries(PAINTED_KINDS.map(k => [k, paintedLayerIndex.get(`${archetype}|${k}`)!])) as Record<(typeof PAINTED_KINDS)[number], number>;
}
export const BAY_ENTRIES: readonly Entry[] = entries.map((e, layer) => ({ ...e, layer }));
export const BAY_LAYER_COUNT = BAY_ENTRIES.length;

export const bayVariant = (e: Entry): BayVariant => {
  const v = { archetype: e.archetype, kind: e.kind, ...bayPreset(e.archetype, e.style) };
  if (e.smooth) return { ...v, wallMaterial: 'smooth' };
  if (e.smallPanes) return { ...v, sash: 'six-over-six' };
  if (e.grid) return { ...v, sash: PANE_GRID_SASH[e.grid] };
  if (isShopKind(e.kind)) return { ...v, trimDensity: e.restrainedShop ? 'restrained' : undefined };
  return v;
};
export const bayLayer = (archetype: Archetype, style: number, kind: (typeof BAY_KINDS)[number], restrainedShop = false): number =>
  cellLayers.get(cellKey(archetype, isShopKind(kind) ? 0 : style, kind, restrainedShop))!;

/** The layout style (cell dimensions) each archetype uses. */
export const ARCHETYPE_LAYOUT: Record<Archetype, FacadeStyle> = { canal: 'canal', c19: 'c19', school: 'school', modern: 'modern' };

const DEFAULT_STYLE_INDICES = Object.fromEntries(ARCHETYPES.map(archetype => [archetype, BAY_STYLES[archetype].flatMap((v, i) => v.openingOccupancy === undefined && (!v.family || v.family === 'masonry' || v.family === 'punched') ? [i] : [])])) as Record<Archetype, number[]>;
// Keys contain only finite preset decisions, never building ids or raw evidence.
const recipeStyles = new Map<string, number[]>();
/** Deterministic, bounded recipe compilation. No canvas or layer is allocated per building. */
export function bayStyleForRecipe(id: string, archetype: Archetype, recipe?: ArchitecturalRecipe): number {
  const styles = BAY_STYLES[archetype], h = hashSeed(id);
  if (!recipe) {
    // Construction date alone is not evidence for continuous ribbon glazing.
    const candidates = DEFAULT_STYLE_INDICES[archetype];
    return candidates[(h >>> 4) % candidates.length];
  }
  const proportion = recipe.windowProportions ?? (recipe.windowWidth && recipe.windowWidth > 0.3 ? 'wide' : recipe.windowHeight && recipe.windowHeight < 0.5 ? 'balanced' : 'tall');
  const dark = recipe.frameColor === 'dark' || !!recipe.frameHex && parseInt(recipe.frameHex.slice(1, 3), 16) < 100;
  const pale = recipe.paleAccents ?? ((recipe.trim?.lintels ?? 0) > 0.65 || (recipe.trim?.quoins ?? 0) > 0.5);
  const lintel = recipe.lintel ?? ((recipe.trim?.arches ?? 0) > 0.5 ? 'arch' : 'flat');
  const sash = recipe.sash ?? (recipe.family === 'punched' ? 'plain' : 'transom'), trim = recipe.trimDensity ?? 'restrained';
  const material = recipe.wallMaterial ?? (archetype === 'modern' ? 'smooth' : 'brick');
  const key = `${recipe.openingGroup ?? 'none'}|${recipe.groundAssembly ?? 'none'}|${recipe.windowHead ?? 'flat'}|${archetype}|${recipe.facadeAssembly ?? 'none'}|${recipe.entranceAssembly ?? 'none'}|${material}|${recipe.family}|${proportion}|${dark}|${pale}|${lintel}|${sash}|${trim}`;
  const cached = recipeStyles.get(key);
  if (cached) return cached[(h >>> 4) % cached.length];
  const scored = styles.filter((_, i) => archetype !== 'modern' || i !== LATE_DARK_STYLE).map((v, i) => ({ i, score: ((v.shape === 'segmental') === (recipe.windowHead === 'segmental') ? 8000 : 0) + ((v.openingGroup ?? 'none') === (recipe.openingGroup ?? 'none') ? 4000 : 0) + ((v.groundAssembly ?? 'none') === (recipe.groundAssembly ?? 'none') ? 2000 : 0) + ((v.entranceAssembly ?? 'none') === (recipe.entranceAssembly ?? 'none') ? 1000 : 0) + ((v.facadeAssembly ?? 'none') === (recipe.facadeAssembly ?? 'none') ? 1000 : 0) + ((v.wallMaterial ?? (archetype === 'modern' ? 'smooth' : 'brick')) === material ? 25 : 0) + ((v.sash ?? 'six-over-six') === sash ? 50 : 0) + (v.trimDensity === trim ? 40 : 0) + ((v.family ?? 'masonry') === recipe.family ? 100 : 0) +
    ((v.proportions ?? 'tall') === proportion ? 8 : 0) + (!!v.paleAccents === pale ? 12 : 0) +
    ((v.frameTone === 'dark') === dark ? 10 : 0) + ((v.lintel ?? 'flat') === lintel ? 6 : 0) }));
  const max = Math.max(...scored.map(v => v.score)), ties = scored.filter(v => v.score === max);
  const indices = ties.map(v => v.i);
  recipeStyles.set(key, indices);
  return indices[(h >>> 4) % indices.length];
}

/**
 * The presets a buurt profile chooses among (GitHub #102): every plain masonry (or, for modern, punched) preset, i.e.
 * the defaults plus the measured-proportion presets, but none tied to an observed assembly (opening groups, ground,
 * entrance and facade assemblies), which only a street survey may claim.
 */
const PROFILE_STYLE_INDICES = Object.fromEntries(ARCHETYPES.map(archetype => [archetype, BAY_STYLES[archetype].flatMap((v, i) =>
  !(archetype === 'modern' && i === LATE_DARK_STYLE) && !v.openingGroup && !v.groundAssembly && !v.entranceAssembly && !v.facadeAssembly && (archetype === 'modern' ? v.family === 'punched' : !v.family || v.family === 'masonry') ? [i] : [])])) as Record<Archetype, number[]>;
const traitStyles = new Map<string, number[]>();
/** The four window traits a preset shows (bayStyleForTraits scores against these). */
export function styleTraits(v: { paleAccents?: boolean; frameTone?: string; shape?: string; lintel?: string; proportions?: string }): { pale: boolean; dark: boolean; arch: boolean; tall: boolean } {
  return { pale: !!v.paleAccents, dark: v.frameTone === 'dark', arch: v.shape === 'segmental' || v.lintel === 'arch', tall: (v.proportions ?? 'tall') === 'tall' };
}
/**
 * The preset that shows `traits` and is otherwise closest to the ladder's preset `from` (lane WG step 3, field
 * independence): the traits score as bayStyleForTraits weighs them, then every other look key the two share (sash,
 * painted frames, shutters, windows per bay, trim, proportions, materials) breaks the tie, so a stated head trades
 * nothing else it does not have to. Deterministic: the lowest index wins a full tie.
 */
export function nearestStyle(archetype: Archetype, traits: { pale: boolean | null; dark: boolean | null; arch: boolean | null; tall: boolean | null }, from: number, bays?: number): number {
  const styles = BAY_STYLES[archetype], base = styles[from] as Record<string, unknown>;
  const all = [...new Set([...PROFILE_STYLE_INDICES[archetype], ...DEFAULT_STYLE_INDICES[archetype], from])];
  // A stated bay count keeps to the presets whose window cell divides it (as bayStyleForTraits does).
  const fitting = bays ? all.filter(i => bays % (styles[i].windows || 1) === 0) : [];
  const pool = fitting.length ? fitting : all;
  const keys = [...new Set(Object.keys(base).concat(...pool.map(i => Object.keys(styles[i]))))].filter(k => !['paleAccents', 'frameTone', 'shape', 'lintel', 'proportions'].includes(k));
  let best = pool[0], bestScore = -Infinity;
  for (const i of pool.sort((a, b) => a - b)) {
    const v = styles[i] as Record<string, unknown>, t = styleTraits(v);
    const traitScore = (traits.pale === null ? 0 : t.pale === traits.pale ? 12 : 0) + (traits.dark === null ? 0 : t.dark === traits.dark ? 10 : 0)
      + (traits.tall === null ? 0 : t.tall === traits.tall ? 8 : 0) + (traits.arch === null ? 0 : t.arch === traits.arch ? 6 : 0);
    const same = keys.filter(k => v[k] === base[k]).length;
    const score = traitScore * 100 + same;
    if (score > bestScore) { best = i; bestScore = score; }
  }
  return best;
}
/**
 * Lane 1 step d (rowFront flag): the preset whose window is closest to a front record's measured window, among the
 * dressed masonry presets (sized openings, no assembly, no pale blocks): its height share of the storey first, then
 * the widest opening (the photo's sashes fill 60-70 % of a bay; the legacy cells' 44 % read small), the dark-frame trait,
 * and a window count that divides the measured bays. Until lane 2's traced boxes, the atlas has no free layers for a
 * sized-to-measure cell, so this is the nearest drawn window.
 */
/** The preset nearest `from` (frame tone, heads, accents, opening height) that paints `sash`; `from` when none does. */
export function sashStyle(archetype: Archetype, from: number, sash: NonNullable<BayVariant['sash']>, bays?: number): number {
  const styles = BAY_STYLES[archetype], base = styles[from] as BayVariant;
  const paints = (v: Pick<BayVariant, 'sash'>) => (v.sash ?? 'six-over-six') === sash || (sash === 'transom' && v === PLAN_ZUID_CASEMENT);
  if (paints(base)) return from;
  const plain = styles.flatMap((v, i) => paints(v) && !v.facadeAssembly && !v.entranceAssembly && !v.openingGroup && !v.groundAssembly
    && (!v.family || v.family === 'masonry') ? [i] : []);
  // Presets whose window count divides the stated bays first; a row's exact bays split cells into axis units anyway
  // (streetFacadeRendering.ts axisUnitPlan), so any plain preset that paints the glazing will do.
  const fitting = bays ? plain.filter(i => bays % (styles[i].windows || 1) === 0) : plain, pool = fitting.length ? fitting : plain;
  if (!pool.length) return from;
  const score = (i: number) => { const v = styles[i] as BayVariant; return ((v.frameTone ?? 'pale') === (base.frameTone ?? 'pale') ? 0 : 4) + ((v.lintel ?? 'flat') === (base.lintel ?? 'flat') ? 0 : 2) + (!!v.paleAccents === !!base.paleAccents ? 0 : 2) + ((v.windows || 1) === (base.windows || 1) ? 0 : 1) + Math.abs((v.openingHeight ?? 0.7) - (base.openingHeight ?? 0.7)) * 5; };
  return pool.reduce((best, i) => score(i) < score(best) ? i : best, pool[0]);
}
/** The nearest preset that paints no lintel (house rows' stated joinery: the record draws the window and its head). */
export function plainHeadStyle(archetype: Archetype, from: number, bays?: number): number {
  const styles = BAY_STYLES[archetype], base = styles[from] as BayVariant;
  if ((base.lintel ?? 'flat') === 'none') return from;
  const plain = styles.flatMap((v, i) => (v.lintel ?? 'flat') === 'none' && !v.facadeAssembly && !v.entranceAssembly && !v.openingGroup && !v.groundAssembly
    && (!v.family || v.family === 'masonry') && (!bays || bays % (v.windows || 1) === 0) ? [i] : []);
  if (!plain.length) return from;
  const score = (i: number) => { const v = styles[i] as BayVariant; return ((v.sash ?? 'six-over-six') === (base.sash ?? 'six-over-six') ? 0 : 3) + ((v.frameTone ?? 'pale') === (base.frameTone ?? 'pale') ? 0 : 4) + (!!v.paleAccents === !!base.paleAccents ? 0 : 2) + ((v.windows || 1) === (base.windows || 1) ? 0 : 1) + Math.abs((v.openingHeight ?? 0.7) - (base.openingHeight ?? 0.7)) * 5; };
  return plain.reduce((best, i) => score(i) < score(best) ? i : best, plain[0]);
}
export function rowFrontStyle(archetype: Archetype, windowH: number, dark: boolean, bays?: number): number | null {
  const styles = BAY_STYLES[archetype];
  const pool = styles.flatMap((v, i) => v.openingOccupancy !== undefined && v.openingHeight !== undefined && !v.paleAccents && !v.facadeAssembly && !v.entranceAssembly && !v.openingGroup && !v.groundAssembly
    && (!v.family || v.family === 'masonry') && (!bays || bays % (v.windows || 1) === 0) ? [i] : []);
  if (!pool.length) return null;
  const score = (i: number) => { const v = styles[i]; return Math.abs(v.openingHeight! - windowH) * 10 - v.openingOccupancy! * 2 + ((v.frameTone === 'dark') === dark ? 0 : 1) + (v.sash === 'transom' ? -0.05 : 0); };
  return pool.reduce((best, i) => score(i) < score(best) ? i : best, pool[0]);
}
const hasTrait = (t: ProfileTraits) => t.pale !== null || t.dark !== null || t.arch !== null || t.tall !== null;

/**
 * Lane C (`?c19Windows=1`): a generic c19 pand (photo look, no recipe, no HouseSpec, row or design-unit look) draws among
 * the corrected presets only: by the buurt profile's drawn traits when it drew any (scored as bayStyleForTraits does, on
 * the presets' unchanged trait signatures; ties drawn in the pool's shares), else from the pool in the photographed
 * head shares (look/c19Windows.ts C19_DEFAULT_POOL).
 */
export function c19GenericStyle(id: string, traits: ProfileTraits | null): number {
  const h = hashSeed(id);
  if (!traits || !hasTrait(traits)) return C19_DEFAULT_POOL[(h >>> 4) % C19_DEFAULT_POOL.length];
  const score = (i: number) => {
    const t = styleTraits(BAY_STYLES.c19[i]);
    return (traits.pale === null ? 0 : t.pale === traits.pale ? 12 : 0) + (traits.dark === null ? 0 : t.dark === traits.dark ? 10 : 0)
      + (traits.tall === null ? 0 : t.tall === traits.tall ? 8 : 0) + (traits.arch === null ? 0 : t.arch === traits.arch ? 6 : 0);
  };
  const best = Math.max(...C19_DEFAULT_POOL.map(score)), ties = C19_DEFAULT_POOL.filter(i => score(i) === best);
  const pick = ties[(h >>> 4) % ties.length];
  // Pass 4: a buurt's pale-and-arched opinion chooses the arch; the keystone is drawn at its own read share of arched
  // windows (C19_KEYSTONE_OF_ARCH), else the plain brick arch, so a pale buurt is not keystoned on every run.
  return pick === 7 && unitDraw(id, 'keystone') >= C19_KEYSTONE_OF_ARCH ? 5 : pick;
}

/** The presets that best match a profiled building's drawn traits (white accents, dark frames, arched heads, tall sashes). */
/** `bays` (a HouseSpec's stated window columns, lane H11): only presets whose window count divides it, when any does, so the
 *  look never forces a 3-window cell on a 2-bay front (or 2-window cells on 3 bays). Absent = every plain preset, as before. */
export function bayStyleForTraits(id: string, archetype: Archetype, traits: ProfileTraits, bays?: number): number {
  const fitting = bays ? PROFILE_STYLE_INDICES[archetype].filter(i => bays % (BAY_STYLES[archetype][i].windows || 1) === 0) : [];
  const pool = fitting.length ? fitting : PROFILE_STYLE_INDICES[archetype];
  const key = `${archetype}|${traits.pale}|${traits.dark}|${traits.arch}|${traits.tall}${fitting.length ? `|w${bays}` : ''}`;
  let indices = traitStyles.get(key);
  if (!indices) {
    const scored = pool.map(i => {
      const v = BAY_STYLES[archetype][i];
      const arch = v.shape === 'segmental' || v.lintel === 'arch', tall = (v.proportions ?? 'tall') === 'tall';
      return { i, score: (traits.pale === null ? 0 : (!!v.paleAccents === traits.pale ? 12 : 0)) + (traits.dark === null ? 0 : ((v.frameTone === 'dark') === traits.dark ? 10 : 0))
        + (traits.tall === null ? 0 : (tall === traits.tall ? 8 : 0)) + (traits.arch === null ? 0 : (arch === traits.arch ? 6 : 0)) };
    });
    const max = Math.max(...scored.map(v => v.score));
    indices = scored.filter(v => v.score === max).map(v => v.i);
    traitStyles.set(key, indices);
  }
  return indices[(hashSeed(id) >>> 4) % indices.length];
}

/** Everything the mesh builder needs from a feature for a bay look. */
/** `periodWall`: the measured period wall the `?walls=measured` enricher stamped (photo look only; look/measuredWalls.ts). */
/**
 * `profile`: the buurt profile at the building (buurtProfiles/profiles.ts), photo look only and never over a recipe:
 * its era's measured wall colours, white-accent, frame, head and proportion shares pick the wall and the preset; with
 * no construction year its dominant era picks the archetype; its shop share replaces the one-in-three guess when the
 * shopfront extract is absent. Without a profile (or for another look) every pick is as before.
 */
/**
 * `modern`: the facts the modern vocabulary (modernFacades.ts) reads beyond year and height. Photo look, no recipe, a
 * dated post-1945 building: the era x use rule picks the preset and the wall instead of the hash and the buurt
 * profile (whose eras were measured on pre-1945 fronts). Absent: every pick is as before.
 */
/**
 * `spec`: a HouseSpec's stated window look (houseSpec/decorate.ts SpecLook, lane H11): each stated trait replaces the buurt
 * profile's draw for it and the preset is picked by bayStyleForTraits among the plain presets, as a profile's would be. Never
 * over a recipe or the modern vocabularies; absent (or no trait stated) = every pick as before.
 */
/**
 * `described` (lane C): the caller knows the pand is described elsewhere (a landmark kit wall, a hand-modelled front, the
 * large tier, a HouseSpec), so neither `?c19Windows=1`'s generic draw nor `?brickTone` touches it. Default false.
 */
/**
 * `run` (`?wallRuns=1`, look/wallFamilies.ts): the pand's run seed (party-wall row or Ordekaart segment, the facts tiles'
 * `rows`) and the run's measured brick, if any: the family draw takes the run's, not the pand's. Absent: as before.
 */
/**
 * `at` (lng, lat): where the building stands, for the measured wall pool (look/measuredWallPool.ts, lane W1, `?wallPool=0`):
 * photo look, no recipe or modern vocabulary, a pre-1945 archetype with enough measured neighbours: their wall replaces
 * the profile's and the period palette's swatch (and outranks a material prior as a profile wall does). Absent = as before.
 */
/** BAY_STYLES.modern index of a post-1965 kit preset (postwarKit/kit.ts styleFor); the tall preset only with newbuildFamily. */
export function postwarStyleIndex(s: PostwarStyle): number {
  const index = { brick: 0, brickDark: 1, smooth: 2, smoothDark: 3, ribbon: 6, tall: 9 }[s];
  return s === 'tall' && BAY_STYLES.modern.length <= 9 ? 1 : index;
}

/** Lane E: the brick-tone family of a wall the finish rule moved to brick (a modern swatch by its own family). */
const BRICK_STYLES = new Set(['brick', 'brickDark']);
const SWATCH_TONE: Record<string, string> = { 'brick-red': 'red-brick', 'brick-buff': 'buff-brick', 'brick-dark': 'dark-brick' };
/**
 * The tone of a moved front's wall: brickToneHex at strength `s` by its family, but chroma never below the photographed
 * brick's floor (C/L 0.38, look/c19Windows.ts BRICK_TONE: Kinkerstraat red 0.38-0.46, the strips' brown 0.44), nor below
 * its own chroma where that is already lower. The pools and runs are photographed readings (C/L median 0.35 and 0.31):
 * the full keep would take them to 0.19, a grey-brown; the swatches (median 0.50, red 0.96) come down to the band.
 */
export const MOVED_BRICK_CL_FLOOR = 0.38;
export function movedBrickTone(hex: string, s: number, swatchFamily?: string): string {
  const toned = brickToneHex(hex, s, movedBrickFamily(hex, swatchFamily));
  if (toned === hex) return hex;
  const [L0, a0, b0] = rgbToLab(rgbOf(hex)), [L, a, b] = rgbToLab(rgbOf(toned)), C = Math.hypot(a, b);
  const floor = Math.min(Math.hypot(a0, b0), MOVED_BRICK_CL_FLOOR * L0);
  if (C >= floor || C === 0) return toned;
  const k = floor / C;
  return '#' + labToRgb([L, a * k, b * k]).map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
}
export function movedBrickFamily(hex: string, swatchFamily?: string): string {
  if (swatchFamily && SWATCH_TONE[swatchFamily]) return SWATCH_TONE[swatchFamily];
  const f = wallFamilyOf(rgbOf(hex));
  return BRICK_TONE_FAMILIES.includes(f) ? f : labOf(hex).L < 36 ? 'dark-brick' : 'brown-brick';
}
export function bayLookFor(id: string, year: number | null, heightM: number, look: Look, shopfront?: ShopKind | 'quiet', recipe?: ArchitecturalRecipe, periodWall?: string, profile?: BuurtProfile | null, modern?: Pick<ModernFacts, 'footprintM2' | 'buildingType'> & { at?: readonly [number, number] }, spec?: { pale?: boolean; dark?: boolean; arch?: boolean; tall?: boolean; bays?: number; windowH?: number; painted?: boolean; sash?: 'plain' | 'transom' | 'paired-transom' | 'six-over-six'; plainHead?: boolean }, at?: readonly [number, number], pandId?: string | null, run?: { seed: string; hex?: string | null } | null, described = false, statedWindows?: StatedWindows | null) {
  const buurt = !recipe && look === 'photo' && profile ? profile : null;
  const archetype: Archetype = recipe?.facadeAssembly === 'stacked-iron-balcony' ? 'c19' : recipe ? (recipe.family === 'masonry' ? (recipe.period === 'c19' || recipe.period === 'school' ? recipe.period : 'canal') : 'modern')
    : year === null && buurt?.dominantEra && heightM < 28 ? buurt.dominantEra : archetypeFor(id, year, heightM);
  // The contemporary family (`?newbuildFamily=1`): measured new-build walls and window shapes, every textured look.
  const contemporary: ContemporaryLook | null = modern && !recipe && archetype === 'modern' ? contemporaryLookFor({ id, year, heightM, use: modernUseFor({ id, year, heightM, ...modern }), at: modern.at, run: run?.seed ?? null }) : null;
  const vocab: ModernVocabulary | null = !contemporary && modern && !recipe && look === 'photo' && archetype === 'modern' ? modernVocabulary({ id, year, heightM, ...modern }, buurt?.eras.modern, modernPandWall(id), run?.seed ?? null, undefined, buurt?.code ?? null, officeFront(id)) : null;
  // The post-1965 housing kit (`?postwarKit=1`, postwarKit/kit.ts): a dated 1965+ housing block this lane read takes its
  // read (wall, preset, features); one with a brick-only panorama measurement takes that wall colour only, in today's preset
  // (its brick or smooth twin when the material changes). No evidence, or off: null, nothing changes.
  const postwarAll: PostwarKit | null = modern && !recipe && !spec && look === 'photo' && archetype === 'modern' && postwarKitEnabled()
    ? postwarKitFor({ id, year, heightM, use: modernUseFor({ id, year, heightM, ...modern }) }) : null;
  // Round 2: a features-only kit (no wall evidence) keeps today's wall, preset and material; only its extras change.
  const postwar = postwarAll?.wall ? postwarAll : null;
  const postwarRead = postwar?.wallSource === 'read';
  const todayStyle = contemporary ? contemporary.styleIndex : vocab ? vocab.styleIndex : null;
  const todayPainted = contemporary ? contemporary.painted : vocab ? vocab.family.endsWith('paint') || vocab.family === 'render' || vocab.family === 'concrete' : null;
  const postwarStyle = (k: PostwarKit) => k.style ? postwarStyleIndex(k.style) : todayStyle !== null && todayPainted === k.painted ? todayStyle : postwarStyleIndex(k.painted ? 'smooth' : 'brick');
  const era = vocab || contemporary ? undefined : buurt?.eras[archetype], drawn = era ? profileTraits(id, era) : null;
  const stated = !recipe && !vocab && !contemporary && spec && (spec.pale !== undefined || spec.dark !== undefined || spec.arch !== undefined || spec.tall !== undefined);
  // A stated trait replaces only itself (lane WG step 3, field independence): every trait the spec leaves unstated keeps
  // what the ladder's own preset (the pick without a spec) shows, so a stated flat head no longer drops that preset's
  // white frames or dark sashes. When the ladder's preset already shows every stated trait, it stays.
  const ladderStyle = stated ? (drawn && hasTrait(drawn) ? bayStyleForTraits(id, archetype, drawn) : bayStyleForRecipe(id, archetype, recipe)) : -1;
  const ladder = stated ? styleTraits(BAY_STYLES[archetype][ladderStyle]) : null;
  const keepLadder = !!ladder && (['pale', 'dark', 'arch', 'tall'] as const).every(k => spec![k] === undefined || spec![k] === ladder[k])
    && (!spec!.bays || spec!.bays % (BAY_STYLES[archetype][ladderStyle].windows || 1) === 0);
  const traits = stated ? { wall: drawn?.wall ?? null, pale: spec!.pale ?? ladder!.pale, dark: spec!.dark ?? ladder!.dark, arch: spec!.arch ?? ladder!.arch, tall: spec!.tall ?? ladder!.tall } : drawn;
  // The measured wall pool (lane W1) and its variety draw (lane W2): a painted draw takes the painted preset's smooth cells.
  const h = hashSeed(id);
  // realLook walls (look/realLook.ts, default off): beyond the pool's 600 m, the same draw over the nearest measured walls out to 3 km.
  // Wall families v4 (look/wallFamilies.ts, lane wall-colour-20261130; `?palette=v3` is the chain below): the pand's own
  // measured panorama wall, else a family drawn with its area x period's measured shares. It replaces the pool's grey
  // reads, the buurt profile's swatch and the period palette for an unmeasured pre-1945 pand.
  const family = look === 'photo' && !recipe && !vocab && !contemporary && !postwar ? wallFamilyFor(id, pandId ?? null, year, archetype, at, run?.seed, run?.hex) : null;
  const draw = family ? { hex: family.hex, painted: family.painted } : at && look === 'photo' && !recipe && !vocab && !contemporary && !postwar ? (measuredPoolDraw(at[0], at[1], archetype, h >>> 7) ?? (realLookOn('walls') ? measuredPoolDrawWide(at[0], at[1], archetype, h >>> 7) : null)) : null;
  // Lane WC (`?wallFinish=1`): a spec'd render, painted or stone front (spec.painted) takes the same smooth cells.
  const ownStyle = () => postwar ? postwarStyle(postwar) : contemporary ? contemporary.styleIndex : vocab ? vocab.styleIndex : keepLadder ? ladderStyle : ladder ? nearestStyle(archetype, traits!, ladderStyle, spec!.bays) : traits && (traits.pale !== null || traits.dark !== null || traits.arch !== null || traits.tall !== null) ? bayStyleForTraits(id, archetype, traits, stated ? spec!.bays : undefined) : bayStyleForRecipe(id, archetype, recipe);
  // The smooth cells exist for one plain style only (PAINTED_BASE_STYLE): a spec'd front whose own style carries white
  // accents or arched heads keeps its brick cells rather than lose the accents (kit gap: no smooth cells with accents).
  const specSmooth = spec?.painted && !recipe && !vocab && !contemporary && !((s: BayVariant | undefined) => s?.paleAccents || s?.lintel === 'arch')(BAY_STYLES[archetype][ownStyle()] as BayVariant | undefined);
  const painted = draw?.painted || specSmooth ? paintedLayers(archetype) : null;
  const measuredStyle = spec?.windowH !== undefined && !recipe && !vocab && !contemporary ? rowFrontStyle(archetype, spec.windowH, !!spec.dark, spec.bays) : null;
  // Lane C (`?c19Windows=1`): a generic c19 pand draws among the corrected presets (c19GenericStyle). Off: as before.
  const c19Generic = C19_FIX && archetype === 'c19' && look === 'photo' && !recipe && !spec && !described;
  // Pass 3: one window design per run. A pand stamped with a wall run (its party-wall row or Ordekaart segment) draws its
  // traits and its preset on the run's seed, so every house of the run shows one head, sash and size. No run: the pand.
  const c19Pick = () => run?.seed ? c19GenericStyle(run.seed, era ? profileTraits(run.seed, era) : null) : c19GenericStyle(id, traits);
  const ownPick = measuredStyle !== null ? measuredStyle : painted ? PAINTED_BASE_STYLE[archetype]! : c19Generic ? c19Pick() : ownStyle();
  // Lane C pass 2 (`?modernWindows=1`): a generic pre-1995 pand on a dark-frame modern preset takes its light twin unless
  // its block keeps the grey-blue (look/modernWindows.ts modernFrameStyle). Off, or any described pand: as drawn. The block
  // is the footprint's (modernBlockSeed), never a wall run's: post-1945 pands draw the same with ?wallRuns on and off.
  const picked = MODERN_FIX && archetype === 'modern' && look === 'photo' && !recipe && !spec && !described && pandId !== null && measuredStyle === null && !painted
    ? modernFrameStyle(ownPick, year, housingBlockSeed(id, year, heightM, at ?? modern?.at), id) : ownPick;
  // House rows (lane R): a stated glazing (the row record's window kind, houseLine/rowSeries.ts) picks the nearest preset
  // that paints it (Weteringschans: the 1880s T-window, large panes under a transom light, not six-over-six).
  const sashed = spec?.sash && !recipe && !vocab && !contemporary && !painted ? sashStyle(archetype, picked, spec.sash, spec.bays) : picked;
  const headed = spec?.plainHead && !recipe && !vocab && !contemporary && !painted ? plainHeadStyle(archetype, sashed, spec.bays) : sashed;
  // Generated housing of 1945-2004 (look/postwarWindows.ts): its complex's post-war cell and wall grid. A front whose frame
  // was read off a photo, a kit read, an office or shop use, and anything described keep their pick. Presets 4 and 5 now paint those
  // cells, so any other pick of them takes its smooth twin (2, 3).
  const postwarWindow = POSTWAR_FIX && archetype === 'modern' && look === 'photo' && vocab?.use === 'housing' && !postwarRead && !recipe && !spec && !described && pandId !== null && measuredStyle === null && !painted && !MODERN_FRAME_READINGS.has(id.replace(/^NL\.IMBAG\.Pand\./, ''))
    ? postwarWindowFor(headed, year, housingBlockSeed(id, year, heightM, at ?? modern?.at), id) : null;
  // Lane C pass 4c (`?c19Windows`): the repainted c19 cells are shared, so a described front keeps the preset that still says
  // what it states (look/c19Windows.ts statedPick: head first, then the lights). Off, or nothing stated: as picked.
  const worded = C19_FIX && archetype === 'c19' && look === 'photo' && statedWindows && !recipe && !vocab && !contemporary && !painted && measuredStyle === null
    ? statedPick(headed, statedWindows).style : postwarWindow ? postwarWindow.style : POSTWAR_FIX && archetype === 'modern' ? unpainted(headed) : headed;
  // Small panes (`?smallPanes=1`, look/smallPanes.ts): what the front's photo says. The cell has a flat head and two windows.
  const panesOpen = PANES_FIX && look === 'photo' && !recipe && !vocab && !contemporary && !painted && measuredStyle === null && !spec?.sash;
  const photoPanes = panesOpen ? statedPanes(statedWindows?.kind) : null;
  const flatHead = !statedWindows?.head || statedWindows.head === 'flat';
  const smallC19 = panesOpen && archetype === 'c19' && C19_FIX && photoPanes === 'small' && flatHead && !(spec?.bays && spec.bays % 2);
  const canalPaint = panesOpen && archetype === 'canal' && photoPanes ? (bayPreset('canal', worded).sash ?? 'six-over-six') === 'six-over-six' ? 'small' : 'large' : null;
  const cells = panesOpen && archetype === 'canal' ? statedWindows?.cells : undefined;
  const grid: PaneGrid | undefined = cells === 'six' || cells === 'nine' ? cells : undefined;
  // Fewer panes on the higher floors: their cell beside the main storey's, so both must have the same openings (two plain windows).
  const high = cells && statedWindows?.high ? statedWindows.high : undefined;
  const style = smallC19 ? C19_SMALL_BASE : grid ? CANAL_LARGE_STYLE : high && cells === 'small' ? CANAL_SMALL_STYLE : cells === 'four' ? CANAL_FOUR_STYLE : canalPaint && canalPaint !== photoPanes ? photoPanes === 'small' ? CANAL_SMALL_STYLE : CANAL_LARGE_STYLE : worded;
  // The preset the same pand draws with the window flags at 0 (no corrected cells, no c19 or frame re-pick, no stated pick):
  // its openings decide every wall extra that is not window trim (facadeOpenings Openings.zeros), so the flags add or
  // remove no erker, balcony or canopy. Absent when the flags are off or change nothing about the preset.
  const zStyle = (C19_FIX || MODERN_FIX || ERA_FIX || PANES_FIX || POSTWAR_FIX) ? (() => {
    const zPick = measuredStyle !== null ? measuredStyle : painted ? PAINTED_BASE_STYLE[archetype]! : ownStyle();
    const zSashed = spec?.sash && !recipe && !vocab && !contemporary && !painted ? sashStyle(archetype, zPick, spec.sash, spec.bays) : zPick;
    return spec?.plainHead && !recipe && !vocab && !contemporary && !painted ? plainHeadStyle(archetype, zSashed, spec.bays) : zSashed;
  })() : style;
  const zerosVariant = zStyle !== style || bayPreset(archetype, style) !== BAY_STYLES[archetype][style] ? (() => {
    const z = { archetype, ...BAY_STYLES[archetype][zStyle] } as BayVariant, now = { archetype, ...bayPreset(archetype, style) } as BayVariant;
    return JSON.stringify(z) === JSON.stringify(now) ? null : z;
  })() : null;
  // Without the extract: a third of buildings (or the buurt's measured share), picking among the original four shopfronts.
  const shop = (recipe?.facadeAssembly || recipe?.entranceAssembly || recipe?.openingGroup) && !shopfront ? false : shopfront ? shopfront !== 'quiet'
    : (buurt?.shopfrontShare ?? buurt?.shopShare) !== undefined ? unitDraw(id, 'shop') < (buurt!.shopfrontShare ?? buurt!.shopShare!) : (h >>> 13) % 3 === 0;
  const shopKind = shopfront && shopfront !== 'quiet' ? shopfront : SHOP_KINDS[(h >>> 17) % 4];
  const palette = paletteFor(id, archetype, look);
  const walls = periodWallList(look, archetype, PERIOD_WALLS[look][archetype]);
  if (walls) palette.wall = walls[(hashSeed(id) >>> 7) % walls.length];
  if (traits?.wall) palette.wall = brickLiftOn() && look === 'photo' ? brickLiftV2ProfileWall(traits.wall) : traits.wall;
  const poolWall = draw?.hex ?? null;
  if (poolWall) palette.wall = poolWall;
  // realLook doors (look/realLook.ts, default off): the photo look's accent (door leaf, shutters, painted frames) in the
  // measured shares of the HouseSpec door colours; a modern vocabulary's or a recipe's own accent still wins.
  if (look === 'photo' && !recipe && !contemporary && realLookOn('doors')) palette.accent = realDoorSwatch(h >>> 11);
  if (vocab) { palette.wall = vocab.wall; if (vocab.accent) palette.accent = vocab.accent; }
  if (contemporary) palette.wall = contemporary.wall;
  // A kit ribbon front takes a pale spandrel (modernFacades.ts SPANDREL_ACCENTS), never the period's red or teal accent.
  if (postwar) palette.wall = postwar.wall!;
  if (postwarRead) palette.accent = postwar!.style === 'ribbon' ? SPANDREL_ACCENTS[1] : paletteFor(id, archetype, look).accent;
  if (periodWall && look === 'photo') palette.wall = periodWall;
  if (recipe?.wallHex) palette.wall = recipe.wallHex;
  // Lane C (`?brickTone=<s>`, look/c19Windows.ts brickToneHex): a drawn (not measured) brick family's swatch, on a pand
  // no recipe or HouseSpec describes, less chroma and a browner hue at strength s, its lightness kept. 0 (default): as before.
  // A described house (a monument's gable, a trade) whose wall nothing states drew the raw swatch until the refit
  // (look/wallFit.ts, `?wallFit=0`): scarlet beside corrected neighbours, one canal-belt house in five.
  const tone = brickToneStrength();
  if (tone > 0 && look === 'photo' && family && !family.painted && (family.source === 'family' || family.source === 'run-family') && BRICK_TONE_FAMILIES.includes(family.family)
    && !recipe && ((!spec && !described) || wallFitOn()) && palette.wall === family.hex) palette.wall = brickToneHex(palette.wall, tone, family.family, wallFitOn() ? FIT_TONE : undefined);
  // Lane E (`?wallSurface=1`): a front the finish rule moved to brick takes the same tone correction on its wall, whatever
  // the colour's source (era swatch, pool wall, contemporary wall, run median): a swatch by its own family, any other
  // colour by the brick family it classifies to (wallFamilies.ts wallFamilyOf; a paint reading as dark or brown brick by
  // lightness, as wallFamilyFor does). Fronts brick today, and the flag off, never reach this.
  const movedWall = vocab?.finishFrom !== undefined && BRICK_STYLES.has(vocab.style) ? vocab.wall
    : contemporary?.finishFrom !== undefined && !contemporary.painted ? contemporary.wall : null;
  if (tone > 0 && movedWall && palette.wall === movedWall) palette.wall = movedBrickTone(movedWall, tone, vocab?.family);
  // A shop's ground floor is painted, and the paint is its own colour, not the brick's.
  const paints = GROUND_PAINTS[look];
  return {
    archetype, style, ...(vocab && !postwarRead ? { modern: vocab } : {}), ...(postwarAll ? { postwar: postwarAll } : {}), ...(contemporary ? { contemporary } : {}), variant: { archetype, ...bayPreset(archetype, style), ...(smallC19 ? { sash: 'six-over-six' as const } : grid ? { sash: PANE_GRID_SASH[grid] } : {}) }, ...((poolWall ?? traits?.wall) && !periodWall && !recipe?.wallHex ? { profileWall: (poolWall ?? traits!.wall)! } : {}), layout: ARCHETYPE_LAYOUT[archetype], wallHex: palette.wall, accentHex: recipe?.openingGroup ? (recipe.frameHex ?? '#f1ede2') : palette.accent,
    groundHex: recipe?.groundWallHex ? recipe.groundWallHex : shop ? paints[(h >>> 21) % paints.length] : undefined,
    layers: painted
      ? { upper: painted.upper, ground: shop ? bayLayer(archetype, style, shopKind) : painted.ground, door: painted.groundDoor }
      : { upper: smallC19 ? C19_SMALL_LAYER : grid ? GRID_LAYER[grid] : bayLayer(archetype, style, 'upper'), ground: bayLayer(archetype, style, shop && !recipe?.openingGroup && !(recipe?.facadeAssembly === 'stacked-open-balcony' && (shopKind === 'shopWindow' || shopKind === 'groundShop')) ? shopKind : 'ground', !!recipe && recipe.trimDensity !== 'ornate'), door: bayLayer(archetype, style, 'groundDoor'), ...(high && high.cells !== 'small' ? { high: { layer: high.cells === 'six' || high.cells === 'nine' ? GRID_LAYER[high.cells] : bayLayer('canal', high.cells === 'four' ? CANAL_FOUR_STYLE : CANAL_LARGE_STYLE, 'upper'), from: high.from } } : {}) },
    plain: painted ? painted.plain : bayLayer(archetype, style, 'plain'),
    // Lane E (`?wallSurface=1`): the finish rule moved a post-war style to its twin. A bare wall (a shed, no facade) paints
    // its own mapped colour, not the vocabulary's, so the mesher keeps today's plain cell for it (plainKept).
    ...(!painted && (contemporary?.finishFrom ?? vocab?.finishFrom) !== undefined && (style === (contemporary ?? vocab)!.styleIndex || postwarWindow) ? (() => {
      // Today's cells (the style before the move): a pand whose own stated colour is not a brick colour keeps them in the
      // mesher (threeBuildingFeatures.ts layersKept), as an own measured wall keeps today's draw.
      // A post-war house keeps the wide window either way: a stated white wall is no reason for the narrow one.
      const was = (contemporary?.finishFrom ?? vocab?.finishFrom)!, kept = postwarWindow ? postwarWindowFor(was, year, housingBlockSeed(id, year, heightM, at ?? modern?.at), id)?.style : undefined, cell = kept ?? was;
      return { plainKept: bayLayer(archetype, was, 'plain'), wallKept: { plain: bayLayer(archetype, cell, 'plain'), grid: kept !== undefined }, layersKept: { upper: bayLayer(archetype, cell, 'upper'), ground: bayLayer(archetype, cell, shop && !recipe?.openingGroup && !(recipe?.facadeAssembly === 'stacked-open-balcony' && (shopKind === 'shopWindow' || shopKind === 'groundShop')) ? shopKind : 'ground', !!recipe && recipe.trimDensity !== 'ornate'), door: bayLayer(archetype, cell, 'groundDoor') } };
    })() : {}),
    ...(painted ? { painted: true as const, quietGround: painted.ground } : {}),
    // `?wallRuns=1`: the run governed this wall (a pre-1945 family draw given a run). Post-war vocabularies, recipes and
    // kits never take a run's wall, so they keep their own tone too (byte-identical to the flag off).
    ...(family && run ? { wallRun: true as const } : {}),
    // Lane C pass 3b: the pick is the corrected c19 set's own draw (c19GenericStyle), so its head dresses the extras.
    ...(c19Generic && measuredStyle === null && !painted ? { c19Generic: true as const } : {}),
    ...(zerosVariant ? { zerosVariant } : {}),
    ...(postwarWindow ? { postwarGrid: postwarWindow.grid } : {}),
  };
}
