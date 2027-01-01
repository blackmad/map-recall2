/**
 * Pictures on the shops' book covers and posters: one 1024 px sheet, shared by every room like the pack labels (labels.ts),
 * but a file of its own, because the label sheet is full and most streets have no bookshop. A vertex marks it with gloss,
 * glow and label together, which nothing else uses, so the goods stay one material and one draw a module.
 *
 * Every title and poster is invented (David 2026-12-25; Antigravity's image model): no real book, film, act or brand. The
 * layer asks for the sheet when it first draws a pictured module within 22 m; until then a cover is one of the shop's own
 * colours, and further off it is the picture's own average colour (`tone`).
 */
import TONES from './shopArtTones.json' with { type: 'json' };

export const SHOP_ART = 'shop-art.webp';
/** Off: covers and posters stay plain and nothing is fetched. */
export const SHOP_ART_READY: boolean = true;
/** Slot bits of a vertex that lies on this sheet. */
export const ART_BITS = 16 | 32 | 64;
export const isArt = (slot: number): boolean => (slot & ART_BITS) === ART_BITS;

/** The sheet: eight across, four rows of covers over two rows of posters twice as high. All are 2:3 on the wall, squeezed here. */
export const ART_COLS = 8, COVERS = 32;
/** The posters, in the order of the sheet. */
export const POSTER = Object.fromEntries(['jazz', 'cinema', 'koffie', 'vinyl', 'sea', 'alps', 'bloemen', 'cyclist', 'theater', 'ijs', 'barber', 'kaas', 'swimmer', 'guitar', 'wijn', 'city'].map((k, i) => [k, COVERS + i])) as Record<PosterName, number>;
export type PosterName = 'jazz' | 'cinema' | 'koffie' | 'vinyl' | 'sea' | 'alps' | 'bloemen' | 'cyclist' | 'theater' | 'ijs' | 'barber' | 'kaas' | 'swimmer' | 'guitar' | 'wijn' | 'city';
export const ART_CELLS = COVERS + Object.keys(POSTER).length;

/** A cell's corners as the two bytes a vertex holds, a few texels in from its edge so that neighbours do not bleed. */
export function artBytes(cell: number): [u0: number, u1: number, v0: number, v1: number] {
  const w = 256 / ART_COLS, c = cell % ART_COLS, r = Math.floor(cell / ART_COLS), cover = cell < COVERS, top = cover ? r * 32 : 128 + (r - COVERS / ART_COLS) * 64, h = cover ? 32 : 64;
  return [c * w + 1, c * w + w - 1, top + 1, top + h - 1];
}
/** The picture's average colour, `#rrggbb`. */
export const artTone = (cell: number): string => (TONES as string[])[cell];
