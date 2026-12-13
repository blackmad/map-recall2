// The wall colour a street chunk draws head-on for a house palette, before the look's exposure: what
// scripts/look/build-chunk-wall-exposure.ts (and face-wall-exposure.ts) compare with the strip wall as `stripOverDrawn`.
//
// A measured wall (`palette.wallTint: "measured"` or `wallMaterial: "painted-brick"`) exports `tintSource: measured`
// (buildingRecipe/oudWest.ts `markPaintedBrick`), so the look draws `cityMeasuredWallTint` (the colour itself over the
// brick cell, no city brick clamp) and normalises it by its own recorded white. Until 2026-10-29 the exposure check read
// such a wall through `cityWallTint` (L clamped to 0.3-0.6, S floored at 0.12), so a pale or grey measured wall counted
// as off-tone when it was drawn exactly (Oud-West kit, #98).
import { BRICK_CELL_MEAN, MEASURED_TINT_SOURCE, cityTint, hexToRgb } from './palette.ts';
import { sceneSlotHex } from './sunny.ts';
import { photoMatchedWallTint, type WallExposure } from './chunkWallExposure.ts';

export interface DrawnWallPalette { brick: string; wallMaterial?: string; wallTint?: string }

/** Whether the palette's wall is drawn as a measured tint. */
export const isMeasuredWall = (p: DrawnWallPalette) => p.wallTint === 'measured' || p.wallMaterial === 'painted-brick';

/** The wall tint the look draws for this palette (`brick` already a hex swatch). */
export function drawnWallTint(p: DrawnWallPalette): string {
  if (p.wallMaterial === 'stucco') return cityTint('stucco', p.brick);
  return cityTint('brick', p.brick, isMeasuredWall(p) ? MEASURED_TINT_SOURCE : undefined);
}

/** Rec. 709 luma (sRGB bytes) of the wall drawn head-on: the tint times the brick cell mean (the texture it multiplies). */
export function drawnWallLuma(p: DrawnWallPalette): number {
  const [r, g, b] = hexToRgb(drawnWallTint(p));
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) * (p.wallMaterial === 'stucco' ? 1 : BRICK_CELL_MEAN);
}

/**
 * The wall tint a street chunk draws in the sunny look, head-on and facing the light, before the cell texture
 * (recipeLook.ts `materialFor`): a measured wall at its sunlit exposure (sunny.ts `sceneSlotHex` with the palette's
 * `whitePoint`), any other wall through cityTint and the chunk's strip exposure (chunkWallExposure.ts
 * `photoMatchedWallTint`). Lane row-palette-tone-20261212 compares this with the panorama's eye-level wall.
 */
export function drawnChunkWallHex(p: DrawnWallPalette & { whitePoint?: string }, exposure: WallExposure | null | undefined): string {
  const slot = p.wallMaterial === 'stucco' ? 'stucco' : 'brick', measured = slot === 'brick' && isMeasuredWall(p);
  const src = measured ? MEASURED_TINT_SOURCE : undefined;
  return photoMatchedWallTint(slot, cityTint(slot, sceneSlotHex(slot, p.brick, src, 'sunny', measured ? p.whitePoint ?? null : null), src), exposure, src, 'sunny');
}

/** Rec. 709 luma of `drawnChunkWallHex` times the cell it multiplies (the brick cell mean; stucco 1). */
export function drawnChunkWallLuma(p: DrawnWallPalette & { whitePoint?: string }, exposure: WallExposure | null | undefined): number {
  const [r, g, b] = hexToRgb(drawnChunkWallHex(p, exposure));
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) * (p.wallMaterial === 'stucco' ? 1 : BRICK_CELL_MEAN);
}
