// Lane retail-r2-20261129: a chain's board in its measured colour (round 1's blind judge and David's note e285e8bf:
// Holland & Barrett's board is dark in the photos but drew white).
//
// The cause: the chain table (scripts/retail-real/build-chain-logos.ts) has no photo of a front. It reads a chain's
// board off its Commons logo: a logo opaque to its edges gives its edge colour, else a transparent mark with dark or
// saturated ink "sits on white". H&B's logo is a dark-green wordmark on transparent, so its board became #ffffff, and the
// logo cell is packed on that white. Vomar (red board in the photos) and Primera (blue) went the same way. The
// round-7 readers (retailBrandStyles.ts) measured some of these boards on 2-3 fronts each, but a reading acts only for
// the brands whose whole style won its blind (FEBO, HEMA), so the measured board colour never reached the others.
//
// Now, where a board colour has been measured and the drawn board differs from it (CHAIN_BOARD.minDiff), the board takes
// the measured colour and the name is lettered (its letters the measured ink, or the table's when they contrast, else
// white or near-black); the logo is not drawn, because its cell is painted on the old board colour. Sources, first
// that has one: MEASURED_BOARDS (this lane's pixel reads, receipts below), then BRAND_STYLES (seenIn >= 2, conf >=
// BRAND_MIN_CONF, a board mount). `?chainBoard=0` (CHAIN_BOARD=0): the table's colours and logo, as before.
import { BRAND_MIN_CONF, BRAND_STYLES, type BrandStyle } from './retailBrandStyles.js';

export const CHAIN_BOARD = {
  /** The drawn board is replaced when its RGB distance from the measured one (0..1 of the cube's diagonal) is over this. */
  minDiff: 0.2,
  /** Letters keep the table's colour when its luma differs from the board's by at least this. */
  minContrast: 0.35,
} as const;

/** Pixel reads of a chain's board on open data.amsterdam.nl panoramas (CC BY 4.0), cut by scripts/retail-ground/
 *  front-photos.ts; the median of a box inside the board. */
export const MEASURED_BOARDS: Readonly<Record<string, { fascia: string; letters: string; receipts: ReadonlyArray<{ node: number; pano: string; date: string; box: readonly [number, number, number, number]; hex: string; note?: string }> }>> = {
  'holland-and-barrett': {
    // Two of three readable fronts are a charcoal board with the white wordmark (the green & leaf); the third (2021) has
    // dark green letters on its transom glass. Board: the two boards' mean; letters: the wordmark's white.
    fascia: '#202220', letters: '#f4f4f0',
    receipts: [
      { node: 2817614204, pano: 'TMX7316010203-002410_pano_0007_000328', date: '2022-01-11', box: [300, 165, 680, 195], hex: '#2a2727', note: 'Ferdinand Bolstraat 85 (note e285e8bf)' },
      { node: 4724996015, pano: 'b_20241211_0838_Track44_Sphere_00052', date: '2024-12-11', box: [420, 168, 600, 180], hex: '#171d19' },
      { node: 3303780663, pano: 'TMX7316010203-002360_pano_0002_000034', date: '2021-12-29', box: [270, 175, 330, 215], hex: '#44433e', note: 'letters on the transom glass, no board: not counted' },
    ],
  },
};

/** One branch's board as read on its own street panorama: the chain or template key it was read for (a new tenant's front
 *  does not take it), the board and its letters, and the receipts. */
export type PandBoard = { key: string; fascia: string; letters: string; receipts: ReadonlyArray<{ node: number; pano: string; date: string; box: readonly [number, number, number, number]; hex: string; note?: string }> };

/**
 * Lane shops-onesource-20261211 (David 2026-12-11, "each FEBO should use the board colour measured from its own street
 * photo where we have a reading, with red on white as the default where we don't"): per-pand boards, keyed by the bare
 * BAG pand id, read as MEASURED_BOARDS (scripts/retail-ground/front-photos.ts crops of data.amsterdam.nl panoramas,
 * CC BY 4.0; `box` x0,y0,x1,y1 in the 900x560 crop; `hex` the box's median). The decided board is the receipt's colour
 * for a dark board (the shade is the board's), the brand red #d62026 for a red one (shaded reads run #4b282a-#c66368)
 * and #ffffff for a white or pale one. Any chain or template may carry rows; `pandBoardFor` reads them. FEBO's 33 OSM nodes:
 * 11 read (below); not read: Linnaeusstraat 92 (a terrace banner, no board), node 332661076 (letters on a glass band),
 * node 2862834197 (hosted on an OSM way, no BAG pand), Korte Niezel (letters on stone, in shade), and the rest no
 * usable facing panorama or no FEBO in the crop.
 */
export const MEASURED_PAND_BOARDS: Readonly<Record<string, PandBoard>> = {
  // Leidsestraat 94: charcoal board, red letters; the white blade with its red F.
  '0363100012169543': { key: 'febo', fascia: '#3e4d54', letters: '#d62026', receipts: [{ node: 2138577015, pano: 'recording_2025-07-14_05-25-22_01744', date: '2025-07-14', box: [360, 180, 420, 192], hex: '#3e4d54' }] },
  // Nieuwendijk 220: charcoal board, lit red letters (the letters' glow reddens the left; the right panel reads olive-grey
  // under the street light). David: charcoal, as the Leidsestraat.
  '0363100012175392': { key: 'febo', fascia: '#3e4d54', letters: '#d62026', receipts: [
    { node: 2721722766, pano: 'b_20250120_0926_Track02_Sphere_00047', date: '2025-01-20', box: [338, 228, 350, 252], hex: '#8a5e43', note: 'left of the letters, their red glow' },
    { node: 2721722766, pano: 'b_20250120_0926_Track02_Sphere_00047', date: '2025-01-20', box: [420, 228, 465, 250], hex: '#6e7055', note: 'right panel under the yellow street light' },
  ] },
  // Nieuwendijk 50: a white stone pui, red letters on the glass.
  '0363100012179066': { key: 'febo', fascia: '#ffffff', letters: '#d62026', receipts: [{ node: 2721522226, pano: 'recording_2025-06-16_03-46-32_00566', date: '2025-06-16', box: [270, 98, 410, 110], hex: '#687579', note: 'white stone band in shade' }] },
  // Reguliersbreestraat 38: a dark board with yellow letters (letters' brightest 15 %: #fef562).
  '0363100012179883': { key: 'febo', fascia: '#373a2b', letters: '#f6d300', receipts: [{ node: 1719407868, pano: 'b_20241211_0954_Track19_Sphere_00082', date: '2024-12-11', box: [480, 225, 540, 250], hex: '#373a2b' }] },
  '0363100012063398': { key: 'febo', fascia: '#ffffff', letters: '#d62026', receipts: [{ node: 1655708908, pano: '2025_09_23_11_51_50_00166', date: '2025-09-23', box: [200, 160, 330, 190], hex: '#747975', note: 'pale band under a bright sky' }] },
  '0363100012120520': { key: 'febo', fascia: '#d62026', letters: '#ffffff', receipts: [{ node: 2357186494, pano: 'recording_2025-09-26_12-26-58_00329', date: '2025-09-26', box: [650, 183, 710, 197], hex: '#a85254' }] },
  '0363100012160298': { key: 'febo', fascia: '#433d40', letters: '#d62026', receipts: [{ node: 2452238287, pano: 'recording_2025-06-30_05-16-46_00408', date: '2025-06-30', box: [395, 148, 425, 172], hex: '#433d40' }] },
  '0363100012142634': { key: 'febo', fascia: '#ffffff', letters: '#d62026', receipts: [{ node: 2814628237, pano: 'recording_2025-07-30_12-07-02_00533', date: '2025-07-30', box: [365, 197, 400, 215], hex: '#fafefe' }] },
  '0363100012165329': { key: 'febo', fascia: '#d62026', letters: '#ffffff', receipts: [{ node: 515047742, pano: 'recording_2025-07-14_07-34-51_01542', date: '2025-07-14', box: [405, 170, 445, 200], hex: '#a0474a' }] },
  '0363100012149043': { key: 'febo', fascia: '#d62026', letters: '#ffffff', receipts: [{ node: 5904842346, pano: 'recording_2025-06-17_12-33-25_00014', date: '2025-06-17', box: [380, 183, 420, 200], hex: '#4b282a', note: 'red board under an arcade, in shade' }] },
  '0363100012082629': { key: 'febo', fascia: '#d62026', letters: '#ffffff', receipts: [{ node: 866314036, pano: 'recording_2025-07-14_08-27-06_02553', date: '2025-07-14', box: [430, 178, 465, 195], hex: '#c66368' }] },
};

/** A branch's own measured board for a front of chain or template `key`, or undefined. `pand` is a BAG pand id, bare or
 *  with its NL.IMBAG.Pand. prefix. */
export function pandBoardFor(pand: string | null | undefined, key: string | null | undefined, table: Readonly<Record<string, PandBoard>> = MEASURED_PAND_BOARDS): { fascia: string; letters: string } | undefined {
  if (!pand || !key) return undefined;
  const row = table[pand.replace(/^NL\.IMBAG\.Pand\./, '')];
  return row && row.key === key ? { fascia: row.fascia, letters: row.letters } : undefined;
}

const HEX = /^#[0-9a-f]{6}$/i;
const rgb = (h: string) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const luma = (h: string) => { const [r, g, b] = rgb(h); return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255; };
export const rgbDiff = (a: string, b: string) => { const p = rgb(a), q = rgb(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) / (255 * Math.sqrt(3)); };

/** The measured board (and its ink) for a chain, or undefined. */
export function measuredBoard(key: string, styles: Readonly<Record<string, BrandStyle>> = BRAND_STYLES): { fascia: string; letters?: string; source: 'pixels' | 'readers' } | undefined {
  const m = MEASURED_BOARDS[key];
  if (m) return { fascia: m.fascia, letters: m.letters, source: 'pixels' };
  const s = styles[key];
  if (!s || s.seenIn < 2 || s.conf < BRAND_MIN_CONF || s.mount === 'wall' || !s.fascia || !HEX.test(s.fascia)) return undefined;
  return { fascia: s.fascia, ...(HEX.test(s.letters) ? { letters: s.letters } : {}), source: 'readers' };
}

/** The chain's board and letters drawn in its measured colours, or undefined when nothing is measured or the table's
 *  board already matches. A fix drops the logo (its cell is painted on the table's board). */
export function chainBoardFix(key: string, chain: { fascia: string; letters: string }, styles?: Readonly<Record<string, BrandStyle>>): { fascia: string; letters: string } | undefined {
  const m = measuredBoard(key, styles);
  if (!m || rgbDiff(m.fascia, chain.fascia) <= CHAIN_BOARD.minDiff) return undefined;
  const ok = (ink: string | undefined) => !!ink && HEX.test(ink) && Math.abs(luma(ink) - luma(m.fascia)) >= CHAIN_BOARD.minContrast;
  const letters = ok(m.letters) ? m.letters! : ok(chain.letters) ? chain.letters : luma(m.fascia) > 0.5 ? '#1d1d1b' : '#ffffff';
  return { fascia: m.fascia, letters };
}

export function chainBoardEnabled(search?: string | null, env?: string | null): boolean {
  const q = search ? /[?&]chainBoard=([01])\b/.exec(search)?.[1] : undefined;
  const v = q ?? (env === '0' || env === '1' ? env : undefined);
  return v === undefined ? true : v === '1';
}
let cached: boolean | undefined;
export function chainBoardOn(): boolean {
  const g = globalThis as { __canalRecallChainBoard?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallChainBoard === 'boolean') return g.__canalRecallChainBoard;
  return (cached ??= chainBoardEnabled(g.location?.search ?? null, g.process?.env?.CHAIN_BOARD ?? null));
}
