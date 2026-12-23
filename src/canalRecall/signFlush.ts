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

/**
 * A name lettered on glass with a furnished room behind it: this board colour is cut away, so the letters stand on the
 * glass instead of on dark plates (roomKit; A Sense Of, Willemsstraat). No board is pure magenta.
 */
export const GLASS_CUT_HEX = '#ff00ff';
/** The cut in the facade fragment shaders, on the sampled masks `m` (x the board, y the ink). */
export const glassCutGlsl = (m: string): string => `if (vTint.r > 0.99 && vTint.g < 0.01 && vTint.b > 0.99) { if (${m}.r > 0.5) discard; ${m}.r = 0.0; }`;

/** The look-atlas cache stamp under the flag (the pages differ, so a flag-off visit's stored atlas must not be read). */
export const flushStamp = (stamp: string | null, flush = signFlushOn()): string | null => (stamp && flush ? `${stamp}~signFlush` : stamp);

// Lane shops-onesource-20261211 (the same plate on logo boards): a chain logo page (build-chain-logos.ts) packs each logo
// on a cell of its board's colour, painted into the atlas as is with no mask, so the ground around a logo drew 1.0 x board
// beside the board slab's 0.9 x board x wall gain: a lighter plate round every logo on a pale board (KPN, vanHaren's
// neighbours). With the flag a chain page's ground texels (within LOGO_GROUND_TOL of their cell's board, read off the
// cell's padding) go in the wall channel at the flat cell's luminance, and the logo quad's tint is its board, so the
// ground draws exactly as the board does; the mark's own texels keep their colours, unmasked, as before.

/** build-chain-logos.ts PAD: the board-coloured margin round each packed logo, px on the 512 px page. */
export const CHAIN_CELL_PAD = 3;
/** A texel within this sum of channel differences from its cell's board is ground (PNG pages: the ground is exact;
 *  this takes the anti-aliased edge's outer half with it). */
export const LOGO_GROUND_TOL = 40;

type Rgb = [number, number, number];
/** One chain-page texel: its colour bytes and RG mask. `board` is its cell's board (null outside every cell). */
export function logoTexel(rgb: Rgb, board: Rgb | null, flush = signFlushOn()): { rgb: Rgb; r: number; g: number } {
  if (!flush || !board || Math.abs(rgb[0] - board[0]) + Math.abs(rgb[1] - board[1]) + Math.abs(rgb[2] - board[2]) > LOGO_GROUND_TOL) return { rgb, r: 0, g: 0 };
  return { rgb: [FLAT_CELL_MEAN, FLAT_CELL_MEAN, FLAT_CELL_MEAN], r: 255, g: 0 };
}

/** A logo quad's tint: its board under the flag (the ground texels take it), else white as before. */
export const logoTint = (board: string, flush = signFlushOn()): string => (flush ? board : '#ffffff');

/** The cells of chain page `page` (0-based), padding included, in page px: [x0, y0, x1, y1], y down. */
export function chainPageCells(logos: Readonly<Record<string, readonly [number, number, number, number, number]>>, page: number): Array<[number, number, number, number]> {
  const out: Array<[number, number, number, number]> = [];
  for (const [p, x, y, w, h] of Object.values(logos)) if (p === page) out.push([x - CHAIN_CELL_PAD, y - CHAIN_CELL_PAD, x + w + CHAIN_CELL_PAD, y + h + CHAIN_CELL_PAD]);
  return out;
}

/** The 2 x 4 logo cells of primary logo atlas page 0 (7 logos; cell 7 is the glyph cell) or page 1 (3 logos), in page px. */
export function logoAtlasCells(page: 0 | 1, count: number, pageSize = 512): Array<[number, number, number, number]> {
  const cols = 2, rows = 4, cw = pageSize / cols, ch = pageSize / rows;
  const out: Array<[number, number, number, number]> = [];
  for (let i = 0; i < count; i++) {
    if (page === 0 && i === 7) continue;
    const x0 = (i % cols) * cw, y0 = Math.floor(i / cols) * ch;
    out.push([x0, y0, x0 + cw, y0 + ch]);
  }
  return out;
}

/** Each texel's cell board on a page drawn at `size` px (RGBA rows, y down): the cells scaled from `pageSize`, each
 *  board the per-channel median of the ring one texel inside the cell's edge (the padding, which the downscale blurs
 *  at its very edge; a logo touching its edge is outvoted). Returns the boards and a texel -> board index map (-1: none). */
export function cellBoardMap(pixels: ArrayLike<number>, size: number, cells: ReadonlyArray<readonly [number, number, number, number]>, pageSize = 512): { boards: Rgb[]; at: Int32Array } {
  const at = new Int32Array(size * size).fill(-1), boards: Rgb[] = [], k = size / pageSize;
  for (const c of cells) {
    const x0 = Math.ceil(c[0] * k), y0 = Math.ceil(c[1] * k), x1 = Math.floor(c[2] * k), y1 = Math.floor(c[3] * k);
    if (x1 - x0 < 3 || y1 - y0 < 3) continue;
    const ring: Rgb[] = [];
    for (let y = y0 + 1; y < y1 - 1; y++) for (let x = x0 + 1; x < x1 - 1; x++) {
      if (x !== x0 + 1 && y !== y0 + 1 && x !== x1 - 2 && y !== y1 - 2) continue;
      const i = (y * size + x) * 4; ring.push([pixels[i], pixels[i + 1], pixels[i + 2]]);
    }
    const board = [0, 1, 2].map(ch => ring.map(p => p[ch]).sort((a, b) => a - b)[ring.length >> 1]) as Rgb;
    const idx = boards.push(board) - 1;
    for (let y = y0; y < y1; y++) at.fill(idx, y * size + x0, y * size + x1);
  }
  return { boards, at };
}
