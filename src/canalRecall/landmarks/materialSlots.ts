/**
 * Legacy landmark palette name -> shared-look `materialSlot` (see `buildingRecipe/recipeLook.ts` RECIPE_SLOTS).
 *
 * `scripts/landmarks/build-manual-landmarks.ts` builds landmark GLBs from a flat colour palette (`brick`, `stone`, `glass`, `dark`, ...).
 * Every material it writes now carries `materialSlot` + `tint` extras so the shared city look (atlas brick, glass gradient, roof cells)
 * can dress it, and the audit's `materialSlotCoverage` measures it. The mapping is by what the surface is, not by how it is coloured:
 *
 *   brick, greyBrick, red      -> brick     (masonry walls; red is painted brick/terracotta in the builders)
 *   stone, sandstone, concrete -> stone     (cut stone, dressed plinths, concrete cladding)
 *   white, pink, ochre         -> stucco    (rendered / painted wall)
 *   slate, bronze, copper      -> slate     (roofs and metal roof cladding; copper roofs are the only copper in the builders)
 *   glass                      -> glass
 *   dark                       -> door      (dark window voids, doors and dark cladding share the door tint)
 *   frame                      -> frame
 *   gold, blue, green          -> accent    (gilding, enamel, painted details)
 *
 * Decals (`decal-<hex>-lit|unlit`: lettering, signage, murals) keep their own colour and take `accent`; they are a coloured print and the
 * only surface the palette cannot name.
 */
export type LandmarkSlot = 'brick' | 'stucco' | 'accent' | 'stone' | 'frame' | 'door' | 'glass' | 'roofTile' | 'slate' | 'bitumen';

export const PALETTE_SLOT: Readonly<Record<string, LandmarkSlot>> = {
  brick: 'brick', greyBrick: 'brick', red: 'brick',
  stone: 'stone', sandstone: 'stone', concrete: 'stone',
  white: 'stucco', pink: 'stucco', ochre: 'stucco',
  slate: 'slate', bronze: 'slate', copper: 'slate',
  glass: 'glass', dark: 'door', frame: 'frame',
  gold: 'accent', blue: 'accent', green: 'accent',
};

/** Slot for a builder palette colour or a `decal-...` material name; undefined for names the builders do not use. */
export function landmarkSlot(materialName: string): LandmarkSlot | undefined {
  if (materialName.startsWith('decal-')) return 'accent';
  return PALETTE_SLOT[materialName];
}

/** The material extras a landmark builder writes: `{materialSlot, tint}` where tint is the surface's `#rrggbb` colour. */
export function slotExtras(materialName: string, hex: string): {materialSlot: LandmarkSlot; tint: string} | undefined {
  const materialSlot = landmarkSlot(materialName);
  return materialSlot && /^#[0-9a-f]{6}$/i.test(hex) ? {materialSlot, tint: hex.toLowerCase()} : undefined;
}

const PALETTE_NAMES = new Set([...Object.keys(PALETTE_SLOT), 'greyBrick', 'paintBlack']);
/** Palette names an accent of real masonry goes by: soldier courses, orange-red brick courses, yellow brick patterns. */
const MASONRY_ACCENTS = new Set(['greyBrick', 'brick', 'pink', 'red', 'ochre']);

/**
 * Whether a landmark model's `accent` surface is brickwork. The city look draws the slot `accent` with the brick layer, which is right for
 * the coloured brick courses of a housing block but put brick joints on gilded letters, flags, posters, plants, lawns and enamel signs of
 * some sixty models (2026-12-23, Theater Frascati's creepers). A brick is reddish to yellow (hue 8 to 40 degrees) and never as strong as paint.
 */
export function accentIsMasonry(materialName: string, tint: string): boolean {
  if (!MASONRY_ACCENTS.has(materialName)) return false;
  const n = parseInt(tint.slice(1), 16), [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255].map(v => v / 255), hi = Math.max(r, g, b), lo = Math.min(r, g, b), d = hi - lo;
  if (d === 0 || hi !== r) return false;
  const hue = 60 * (((g - b) / d + 6) % 6), sat = d / (1 - Math.abs(hi + lo - 1));
  return hue >= 8 && hue <= 40 && sat < 0.55;
}

/** The slot a material of a model is drawn with: an accent that is not brickwork is paint, which keeps its own colour and shows no joints. */
export function drawnSlot<S extends string>(materialName: string, slot: S, tint: string): S | 'paint' {
  if (slot !== 'accent' || !(PALETTE_NAMES.has(materialName) || materialName.startsWith('decal-'))) return slot;
  return accentIsMasonry(materialName, tint) ? slot : 'paint';
}
