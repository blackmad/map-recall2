// Lane shop-small-fixes-20261211, cluster R5 (`?signFlush=1`; notes da412b73 Le Smash and c11953ae Ikaria Food, "what's
// with the two-tone sign?"). A fascia board is a flat-colour slab on the roof atlas's flat cell (roofCells.ts 'flat':
// luminance 0.9 with a faint mottle, wall-tint mask 255), so it draws 0.9 x board x the wall gain the lit shaders put on
// wall-masked texels (litFacadeMaterial `wallGain`, nodeFrame chunkMaterial). Its letters were quads on a lettering page
// whose ground was white (1.0) with the board's colour in the accent channel, which takes no wall gain: the ground drew
// 1.0 x board, so every word sat on a plate a step lighter than its board (about 11 % on the legacy material, 2-7 % on
// the lit ones, more after tone mapping on pale boards). With the flag the lettering pages carry the ground in the wall
// channel at the flat cell's own luminance and the letters in the accent channel, and a word quad's tint is the board,
// its accent the ink: the ground then draws exactly as the board does, in every material. Off: byte-identical.
import { signFlushOn } from './shopFixFlags.js';

/** The flat cell's mean luminance byte (roofCells.ts: 0.9 x 255, the mottle centred on it). */
export const FLAT_CELL_MEAN = 230;

/** One lettering texel from its glyph coverage (0-255): the colour byte and the RG mask. */
export function letterTexel(cover: number, flush = signFlushOn()): { colour: number; r: number; g: number } {
  if (!flush) return { colour: 255, r: cover, g: 255 - cover };
  // The ground at the flat cell's luminance; a letter's full coverage at white, so the ink keeps its own colour.
  return { colour: Math.round(FLAT_CELL_MEAN + ((255 - FLAT_CELL_MEAN) * cover) / 255), r: 255 - cover, g: cover };
}

/** A word quad's tint and accent: the letters' ink and the board's colour, in the channels the page carries them in. */
export function wordColours(ink: string, board: string, flush = signFlushOn()): { hex: string; accentHex: string } {
  return flush ? { hex: board, accentHex: ink } : { hex: ink, accentHex: board };
}

/** The look-atlas cache stamp under the flag (the pages differ, so a flag-off visit's stored atlas must not be read). */
export const flushStamp = (stamp: string | null, flush = signFlushOn()): string | null => (stamp && flush ? `${stamp}~signFlush` : stamp);
