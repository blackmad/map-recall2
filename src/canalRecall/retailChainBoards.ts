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
