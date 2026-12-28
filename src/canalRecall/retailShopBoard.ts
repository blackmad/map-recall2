/**
 * Lane retail-r3-20261129: an independent shop's own board colour, read off its street panorama.
 *
 * Round 2's blind judges: every template draws one board colour, while the photos show jewellers with red (Gotu Lobi,
 * Kenneth) or light boards (Topkapi), laundries with cream ones (Clean Center), fishmongers with red or navy boards and
 * white letters. scripts/retail-ground/measure-board.ts rectifies the pand's street wall out of up to four facing
 * panoramas (data.amsterdam.nl, CC BY 4.0; measure-pui.ts's pick and rectification) and hands each one's rows here:
 *   1. the board zone BOARD_ZONE (over the glass, under the first-floor sills) is scanned row by row; a run starts at a
 *      row with at least BOARD_GATE.rowShare of its pixels within BOARD_GATE.rowDE (OKLab) of its median and continues
 *      through rows with at least BOARD_GATE.lineShare of their pixels near the run's colour (a line of big letters);
 *   2. a run from BOARD_GATE.minM to maxM tall is a candidate; its colour is the mean of its pixels near its median;
 *   3. a candidate as near the wall above (BOARD_ZONE.wall, its largest cluster when that holds wallShare) as wallDE
 *      is the wall itself (letters on brick or render) and is dropped; so is one with no lettering (a cluster of its
 *      other pixels, inkDE from the board, holding inkShare of it): a white render band under a red board is not it;
 *      and so is a dark or mid-grey neutral one (L < BOARD_PALE_L, chroma < colourC): transom glass, render, a shutter
 *      or a stone lintel read the same, and the dark templates draw a dark board anyway;
 *   4. of the candidates left a coloured one (chroma >= colourC) outranks a neutral one, then the highest: a board heads
 *      the shopfront, the transom glass and a render band lie under it. Its lettering cluster is its ink.
 * A pand's board stands when at least two panoramas read one within BOARD_GATE.agreeDE of each other (a parked van or a
 * shutter rarely stands in two captures); else the template's colour stays.
 * Pure; no I/O.
 */
import { clusters, drawnPaint, labHex, oklab, type Lab } from './retailPuiPaint.js';

/** Metres over the street: the board zone, and the wall band over it that a board must differ from. */
export const BOARD_ZONE = { z0: 2.3, z1: 4.7, wall: [5.1, 6.6] as const, inset: 0.1, ppm: 20 } as const;
export const BOARD_GATE = { rowDE: 0.06, rowShare: 0.5, lineShare: 0.25, minM: 0.3, maxM: 1.3, inkDE: 0.14, inkShare: 0.04, wallDE: 0.06, wallShare: 0.45, colourC: 0.07, darkL: 0.4, agreeDE: 0.09, valid: 0.85, leaf: 0.08 } as const;

const dE = (p: Lab, q: Lab) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
const median3 = (px: Lab[]): Lab => {
  const m = (c: 0 | 1 | 2) => { const v = px.map(p => p[c]).sort((a, b) => a - b); return v[v.length >> 1]; };
  return [m(0), m(1), m(2)];
};
const mean3 = (px: Lab[]): Lab => { const s: Lab = [0, 0, 0]; for (const p of px) { s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; } return [s[0] / px.length, s[1] / px.length, s[2] / px.length]; };

export type BoardRead = { board: Lab; ink: Lab | null; z0: number; z1: number; share: number; inkShare: number } | { none: string };

/**
 * One panorama's read: `rows` the board zone's rows top to bottom (each its pixels in OKLab, leaves and pixels outside the
 * cut already dropped), `rowZ` each row's height over the street, `wall` the band above's pixels.
 */
export function readBoard(rows: Lab[][], rowZ: number[], wall: Lab[], ppm: number = BOARD_ZONE.ppm): BoardRead {
  const G = BOARD_GATE;
  const meds = rows.map(r => (r.length >= 8 ? median3(r) : null));
  // A row through lettering is less uniform; it still joins a run while its median stays the board's (share >= lineShare).
  const share = rows.map((r, j) => { const m = meds[j]; return m ? r.filter(p => dE(p, m) <= G.rowDE).length / r.length : 0; });
  const w = wall.length >= 50 ? clusters(wall, 3).sort((p, q) => q.share - p.share)[0] : undefined;
  const why: string[] = [];
  let best: { j: number; k: number; board: Lab; ink: Lab | null; near: number; inkShare: number } | null = null;
  for (let j = 0; j < rows.length; j++) {
    if (share[j] < G.rowShare) continue;
    let k = j;
    const near = (r: Lab[]) => r.length ? r.filter(p => dE(p, meds[j]!) <= G.rowDE).length / r.length : 0;
    while (k + 1 < rows.length && near(rows[k + 1]) >= G.lineShare) k++;
    // Every row may start a run (a dark lintel row over a red board must not swallow it): runs overlap.
    const hM = (k - j + 1) / ppm, at = j;
    if (hM < G.minM) continue;
    if (hM > G.maxM) { why.push(`band ${hM.toFixed(2)} m: a wall`); continue; }
    const px = rows.slice(at, k + 1).flat(), m = meds[at]!, close = px.filter(p => dE(p, m) <= G.rowDE), board = mean3(close);
    // A dark neutral band is as likely the transom glass as a board, and the dark templates draw it already: no read.
    if (board[0] < G.darkL && Math.hypot(board[1], board[2]) < G.colourC) { why.push(`band at ${rowZ[k].toFixed(1)} m dark (glass or board)`); continue; }
    // A mid grey neutral band is render, a shutter or a stone lintel far more often than a board (the 32-pand check
    // sheet, artifacts/retail-r3: 11 of 12 mid-grey reads were not the board): no read. A board reads coloured or pale.
    if (board[0] < BOARD_PALE_L && Math.hypot(board[1], board[2]) < G.colourC) { why.push(`band at ${rowZ[k].toFixed(1)} m grey (render or shutter)`); continue; }
    // The wall itself (letters on brick or render, no board) reads nothing.
    if (w && w.share >= G.wallShare && dE(w.lab, board) <= G.wallDE) { why.push('the wall above reads the same'); continue; }
    // A board carries lettering: the band's other pixels, a cluster of them at least inkShare of the band.
    const rest = px.filter(p => dE(p, board) >= G.inkDE);
    const c = rest.length / px.length >= G.inkShare ? clusters(rest, 2).sort((p, q) => q.share - p.share)[0] : undefined;
    const inkShare = c ? c.share * rest.length / px.length : 0;
    if (inkShare < G.inkShare) { why.push(`band at ${rowZ[k].toFixed(1)} m unlettered`); continue; }
    // A coloured candidate outranks a neutral one (glass and render are neutral; a red or blue board is a board), then
    // the higher (a board heads the shopfront; the transom glass and a render band lie under it).
    const cand = { j: at, k, board, ink: c!.lab, near: close.length / px.length, inkShare }, C = (l: Lab) => +(Math.hypot(l[1], l[2]) >= G.colourC);
    if (!best || C(board) > C(best.board) || (C(board) === C(best.board) && at < best.j)) best = cand;
  }
  if (!best) return { none: why[0] ?? 'no uniform band' };
  return { board: best.board, ink: best.ink, z0: +rowZ[best.k].toFixed(2), z1: +rowZ[best.j].toFixed(2), share: +best.near.toFixed(3), inkShare: +best.inkShare.toFixed(3) };
}

/** A white or cream board in a panorama's shade reads from about L 0.6; the check sheet's neutral reads at 0.55-0.62 were
 *  render or a neighbour as often as a board (2 of 5), so a neutral read counts from 0.62 (Clean Center's 0.60 is lost). */
export const BOARD_PALE_L = 0.62;
/** The drawn colour of a read (the panoramas expose a shop street dim: retailPuiPaint.ts drawnPaint's lifts). */
export function drawnBoard(lab: Lab): string {
  const C = Math.hypot(lab[1], lab[2]), hex = labHex(lab);
  if (lab[0] >= BOARD_PALE_L && C <= 0.06) return drawnPaint('pale', hex);
  if (C >= 0.07 && lab[0] >= 0.22) return drawnPaint('colour', hex);
  if (lab[0] < 0.42) return drawnPaint('dark', hex);
  return labHex([Math.min(0.85, lab[0] * 1.1), lab[1], lab[2]]);
}

const luma = (h: string) => { const n = parseInt(h.slice(1), 16); return (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255; };
export const BOARD_MIN_CONTRAST = 0.35;
/** The letters on a measured board: the read ink when it contrasts, else the template's, else near-white or near-black. */
export function boardLetters(board: string, ink: string | null, templateLetters: string): string {
  const ok = (h: string | null) => !!h && /^#[0-9a-f]{6}$/i.test(h) && Math.abs(luma(h) - luma(board)) >= BOARD_MIN_CONTRAST;
  return ok(ink) ? ink! : ok(templateLetters) ? templateLetters : luma(board) > 0.5 ? '#1d1d1b' : '#f4f1ea';
}

/** Two or more reads within BOARD_GATE.agreeDE of the first agreeing pair: their mean board and the first ink; else null. */
export function agreeBoards(reads: Array<{ board: Lab; ink: Lab | null }>): { board: Lab; ink: Lab | null; agree: number } | null {
  for (let i = 0; i < reads.length; i++) {
    const with_ = reads.filter(r => dE(r.board, reads[i].board) <= BOARD_GATE.agreeDE);
    if (with_.length >= 2) return { board: mean3(with_.map(r => r.board)), ink: with_.find(r => r.ink)?.ink ?? null, agree: with_.length };
  }
  return null;
}

export { oklab };
/** The extract's encoding: "#board/#letters". */
export const encodeBoard = (fascia: string, letters: string) => `${fascia}/${letters}`;
/** "#board/crayons": every letter its own colour, as on a daycare's board (Fantasieland, Overtoom 215, panorama 2025-07). */
export const CRAYONS = ['#d8402f', '#e87a22', '#2f7fc4', '#3f9a4a', '#c93a7a', '#7a4fa0'] as const;
/** A stamped `shopBoard` property in the look's palette (`tone`), or undefined. */
export function shopBoardOf(v: unknown, tone: (hex: string) => string = h => h): { fascia: string; letters: string; hues?: readonly string[] } | undefined {
  const m = typeof v === 'string' ? /^(#[0-9a-f]{6})\/(#[0-9a-f]{6}|crayons)$/i.exec(v) : null;
  return m ? { fascia: tone(m[1]), letters: m[2] === 'crayons' ? CRAYONS[0] : m[2], ...(m[2] === 'crayons' ? { hues: CRAYONS } : {}) } : undefined;
}
