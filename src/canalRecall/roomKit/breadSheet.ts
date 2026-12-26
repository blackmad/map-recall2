/**
 * The crust of the bread (David 2026-12-25 of the first scanned loaves: "do these look like bread?"). They held one colour a
 * corner, so the photo of the crust was gone. Now each kind has a photo of its whole top on one 1024 px sheet, and a smooth
 * shape under it. Both come from scripts/room-kit/scan-bread.ts.
 *
 * A loaf is seen from its foot's middle: every direction over the shelf meets its skin once, and those directions, folded
 * out to a square (the half octahedron), are both its corners' grid and its picture. So nothing is stretched, and the plainer
 * levels take fewer lines of the same grid.
 */
import { isArt } from './shopArt.js';

export const BREAD_SHEET = 'bread.webp', SHEET_COLS = 4;
/** In the order of the sheet, row by row. */
export const BREADS = ['tiger', 'tinWhite', 'tinBrown', 'baguette', 'croissant', 'farmer', 'sesame', 'whiteRoll', 'seedRoll', 'bun', 'cheeseRoll', 'oat', 'weave', 'crumb'] as const;
export type BreadName = Exclude<typeof BREADS[number], 'weave' | 'crumb'>;
/** Lines each way over a loaf at the window, across the street, down the street. */
export const LINES: Record<'loaf' | 'small', readonly [number, number, number]> = { loaf: [13, 7, 4], small: [10, 6, 3] };

/** A vertex's two bytes on the sheet for place (a, b), 0..1 each way, on a kind's picture; a texel and a half in from its edge. */
export function breadBytes(cell: number, a: number, b: number): [u: number, v: number] {
  const w = 256 / SHEET_COLS; return [cell % SHEET_COLS * w + 1 + Math.round(a * (w - 2)), Math.floor(cell / SHEET_COLS) * w + 1 + Math.round(b * (w - 2))];
}
/** The direction (z up, length free) that place (a, b) of the square stands for; its rim is the horizon. */
export function skyOf(a: number, b: number): [number, number, number] {
  const p = a * 2 - 1, q = b * 2 - 1, x = (p + q) / 2, y = (q - p) / 2, z = 1 - Math.abs(x) - Math.abs(y), l = Math.hypot(x, y, z) || 1;
  return [x / l, y / l, z / l];
}
/** Slot bits: the shop-art mark (shopArt.ts) on the palette's darkest column, which no cover uses. */
export const BREAD_COL = 15;
export const isBread = (slot: number): boolean => isArt(slot) && (slot & 15) === BREAD_COL;
