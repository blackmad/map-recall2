// Texture references for the shop-interior recipes (lane shop-interiors-20261211). The gallery paints each one with its
// own canvas maker of the same name (shopfronts.html); flat renderers use `avg`, a colour read off the maker's palette.

import type { TexRef } from './ir.js';

const hex = (s: string): number => parseInt(s.replace('#', '').slice(0, 6), 16) || 0;
const pick = <T>(xs: readonly T[], i: number): T => xs[(((i | 0) % xs.length) + xs.length) % xs.length];

export type BoardRows = ReadonlyArray<readonly string[]>;

export const makeBoardTex = (title: string, rows: BoardRows, bgHex = '#1e2220', fgHex = '#f2ede4', accentHex = '#c8882e'): TexRef =>
  ({ fn: 'board', args: [title, rows, bgHex, fgHex, accentHex], avg: hex(bgHex) });
export const makeMirrorTex = (): TexRef => ({ fn: 'mirror', args: [], avg: 0xb4c0c8 });
export const makeStainedGlassTex = (mood = 0): TexRef => ({ fn: 'stained', args: [mood], avg: pick([0xb06a38, 0x8a6a50], mood) });
export const makeVintagePosterTex = (style = 0): TexRef => ({ fn: 'poster', args: [style], avg: pick([0xd8bc98, 0x3a4a34, 0x8a3a2a], style) });
export const makePersianRugTex = (mood = 0): TexRef => ({ fn: 'rug', args: [mood], avg: pick([0x6e2a26, 0x2c3450], mood) });
export const makeBookSpineTex = (style = 0): TexRef => ({ fn: 'spines', args: [style], avg: pick([0x8a3a2c, 0x34507a, 0x456e4a, 0xb0904a], style) });
export const makeProductPackTex = (style = 0): TexRef => ({ fn: 'pack', args: [style], avg: pick([0xd86a4c, 0x5c8cc4, 0x6aa46a, 0x9a7c3a, 0xa478b0, 0xe89a58], style) });
/** Crust detail under a per-loaf colour (the material's hex multiplies it), so its average sits near white. */
export const makeBreadCrustTex = (): TexRef => ({ fn: 'crust', args: [], avg: 0xe8d4b4 });
export const makeAlbumCoverTex = (style = 0): TexRef => ({ fn: 'album', args: [style], avg: pick([0x4a5a5c, 0xc8603a, 0x4a3450, 0xb8c2a8], style) });
export const makeToyBoxTex = (style = 0): TexRef => ({ fn: 'toybox', args: [style], avg: pick([0xe07a50, 0x6a94c8, 0x7aa86a, 0xd8885a], style) });
export const makePaintingTex = (style = 0): TexRef => ({ fn: 'painting', args: [style], avg: pick([0x7a5a48, 0x3a3a36, 0xd8d0c0, 0x6a6a58], style) });
export const makeFlashWallTex = (): TexRef => ({ fn: 'flash', args: [], avg: 0xb8ac98 });
