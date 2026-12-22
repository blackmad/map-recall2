/**
 * What the fronts of about 1865 to 1890 add to the row kit of amsterdam-1910-row.ts: the deep white wooden cornice on blocks, moulded
 * courses, white hood moulds over arched windows, low iron railings before tall windows, long white balconies. Each is a piece laid on the
 * finished front; a house names the ones it has.
 */
import {archRing, balcony, railing, type Col, type Look, type Pen, type Pt} from './amsterdam-1900/pieces';
import {BRICK, STONE, TRIM} from './amsterdam-1910-row';

export type Piece = (p: Pen, W: number) => void;
export const all = (...list: Piece[]): Piece => (p, W) => { for (const f of list) f(p, W); };
/** The white cornice up to the roof edge `e`, its board `h` deep, with a row of blocks (their spacing) under the gutter. */
export const cornice = (e: number, h = 0.95, gap = 0.5, over = 0.05): Piece => (p, W) => {
  p.box(-over, W + over, e - h, e - 0.3, 0, 0.08, TRIM); p.box(-over, W + over, e - h, e - h + 0.12, 0, 0.16, TRIM);
  p.run([[0.05, e - 0.34], [0.4, e - 0.3], [0.52, e - 0.08], [0.55, e + 0.03], [0, e + 0.03]], -over, W + over, TRIM);
  const n = gap ? Math.max(2, Math.round(W / gap)) : 0;
  for (let i = 0; i < n; i++) { const t = W * (i + 0.5) / n; p.box(t - 0.07, t + 0.07, Math.max(e - h + 0.14, e - 0.72), e - 0.32, 0, 0.32, TRIM); }
};
/** Moulded courses across the front at these heights. */
export const course = (ys: number[], c: Col = TRIM, h = 0.16, out = 0.1, t: Pt | null = null): Piece => (p, W) => { for (const y of ys) p.box(t ? t[0] : 0, t ? t[1] : W, y, y + h, 0, out, c); };
/** White hood moulds over shallow-arched windows: middles, width, the window's head; `reach` runs them on to each other as a string. */
export const moulds = (ts: number[], w: number, y: number, c: Col = TRIM, rise = 0.24): Piece => p => { for (const t of ts) { archRing(p, {t, w: w + 0.3, sill: y - 1, spring: y + 0.12, crown: y + 0.14 + rise}, c, {th: 0.16}); for (const s of [-1, 1]) p.box(t + s * (w / 2 + 0.24) - 0.12, t + s * (w / 2 + 0.24) + 0.12, y - 0.02, y + 0.13, 0, 0.06, c); } };
/** A low railing close before a tall window. */
export const juliet = (ts: number[], y: number, w = 1.3, k: Look = BRICK): Piece => p => { for (const t of ts) { p.box(t - w / 2, t + w / 2, y - 0.1, y, 0, 0.3, STONE); railing(p, k, t - w / 2, t + w / 2, y, 0.85, 0.28, 0.2); } };
/** A white balcony along several windows. */
export const whiteBalcony = (t: number, w: number, y: number): Piece => p => balcony(p, {...BRICK, sill: TRIM, iron: TRIM}, {t, w, top: y, corbel: 'bracket', gap: 0.24});
/** A strip of brick or stone standing out over the whole height. */
export const piers = (ts: number[], y0: number, y1: number, w = 0.5, out = 0.12, c: Col = 'brick'): Piece => p => { for (const t of ts) p.box(t - w / 2, t + w / 2, y0, y1, -0.05, out, c); };
/** Flat white lids on a moulding over square windows, or pointed ones. */
export const lids = (ts: number[], y: number, w: number, point = false): Piece => p => { for (const t of ts) { p.box(t - w / 2 - 0.22, t + w / 2 + 0.22, y + 0.22, y + 0.4, 0, 0.28, TRIM); p.box(t - w / 2 - 0.12, t + w / 2 + 0.12, y, y + 0.22, 0, 0.09, TRIM); if (point) p.slab([[t - w / 2 - 0.22, y + 0.4], [t + w / 2 + 0.22, y + 0.4], [t, y + 0.72]], 0, 0.24, TRIM); } };
/** White posts to both sides of a window. */
export const surrounds = (ts: number[], S: {sill: number; head: number}, w: number, c: Col = TRIM): Piece => p => { for (const t of ts) for (const s of [-1, 1]) p.box(t + s * (w / 2 + 0.09) - 0.09, t + s * (w / 2 + 0.09) + 0.09, S.sill - 0.1, S.head + 0.1, 0, 0.07, c); };
/** The barred windows of a half-sunk basement. */
export const basement = (ts: number[], w = 1.1, y0 = 0.3, y1 = 1.1): Piece => p => { for (const t of ts) { p.face([[t - w / 2, y0], [t + w / 2, y0], [t + w / 2, y1], [t - w / 2, y1]], [], 0.05, 'green'); p.box(t - w / 2 - 0.08, t + w / 2 + 0.08, y1, y1 + 0.1, 0, 0.08, STONE); } };
