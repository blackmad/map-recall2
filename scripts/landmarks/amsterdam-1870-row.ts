/**
 * What the fronts of about 1865 to 1890 add to the row kit of amsterdam-1910-row.ts: the deep white wooden cornice on blocks, moulded
 * courses, white hood moulds over arched windows, low iron railings before tall windows, long white balconies. Each is a piece laid on the
 * finished front; a house names the ones it has.
 */
import type {BuildingTools} from './cultural-builders';
import type {P2} from './hand-block-kit';
import {archRing, balcony, railing, type Col, type Hole, type Look, type Pen, type Pt, type Slope} from './amsterdam-1900/pieces';
import {BRICK, front, STONE, TRIM, type Bay, type Front} from './amsterdam-1910-row';
import {flatDormer} from './clercq-even-builder';
import type {Floor} from './clercq-84-builder';

/** What stands on a front beyond its windows. `opens`: the arched lights it draws, which the wall behind has to leave open. */
export type Piece = ((p: Pen, W: number) => void) & {opens?: Hole[]};
export const all = (...list: Piece[]): Piece => Object.assign((p: Pen, W: number) => { for (const f of list) f(p, W); }, {opens: list.flatMap(f => f.opens ?? [])});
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

/* What the two streets with the most loose houses (Weteringschans, Marnixstraat) share. */
/** A house in a street: a front with its roof edge given once. */
export type Line = Omit<Front, 'S' | 'slope'> & {S: Floor[]; e: number; slope?: Slope};
/** Storeys from their sills and heads. */
export const storeys = (s: number[], h: number[]): Floor[] => h.map((head, i) => ({sill: s[i], head, floor: s[i] - 0.1}));
/** Windows of one width at these places. */
export const at = (ts: number[], w = 1.15): Bay[] => ts.map(t => ({t, w}));
/** Houses that do not all touch: each its own two ends, the viewer's left first. */
export const loose = (b: BuildingTools, street: string, ends: [P2, P2][], list: Line[]) => list.forEach(({e, ...o}, i) => front(b, ends[i][0], ends[i][1], {k: BRICK, band: null, heads: ['arch', 'arch', 'arch', 'arch'], gutter: 'coping', slope: {eaves: e, roof: e + 0.35, lean: 1.3}, ...o, g: {street, ...o.g}}));
/** White scallop shells over the windows. */
export const shells = (ts: number[], y: number, w = 1.15): Piece => p => { for (const t of ts) { const n = 10, arc = Array.from({length: n + 1}, (_, i): Pt => { const u = Math.PI * i / n; return [t - Math.cos(u) * w * 0.52, y + 0.06 + Math.sin(u) * w * 0.5]; });
  p.face([...arc].reverse(), [], 0.05, TRIM); archRing(p, {t, w: w * 1.02, sill: y - 1, spring: y + 0.06, crown: y + 0.06 + w * 0.51}, TRIM, {th: 0.09}); } };
/** White courses between the windows, stopping short of the glass. */
export const stripes = (ts: number[], ys: number[], w = 1.3, c: Col = TRIM): Piece => (p, W) => { for (const y of ys) { let a = 0.05; for (const t of [...ts, W + w]) { const z = Math.min(W - 0.05, t - w / 2); if (z - a > 0.1) p.box(a, z, y, y + 0.16, 0, 0.05, c); a = t + w / 2; } } };
/** Corner stones, long and short by turns. */
export const quoins = (ts: number[], y0: number, y1: number, c: Col = TRIM): Piece => (p, W) => { for (const t of ts) for (let y = y0, i = 0; y < y1 - 0.2; y += 0.42, i++) p.box(Math.max(0, t - (i % 2 ? 0.2 : 0.3)), Math.min(W, t + (i % 2 ? 0.2 : 0.3)), y, y + 0.36, 0, 0.05, c); };
/** A white stone balustrade. */
export const balustrade = (t0: number, t1: number, y: number, h = 0.7, c: Col = TRIM, out = 0.12): Piece => p => { p.box(t0, t1, y, y + 0.1, 0, out, c); p.box(t0, t1, y + h - 0.12, y + h, 0, out, c); const n = Math.max(2, Math.round((t1 - t0) / 0.3)); for (let i = 0; i < n; i++) { const t = t0 + (t1 - t0) * (i + 0.5) / n; p.box(t - 0.06, t + 0.06, y + 0.1, y + h - 0.12, 0.02, out - 0.02, c); } };
/** A wide white attic storey of glass set back over the gutter. */
export const glassAttic = (t: number, w: number, n: number, y0: number, y1: number): Piece => p => flatDormer(p, BRICK, t, w, n, y0, y1);
/** A white frame round a door with a lid, or a pointed one. */
export const portal = (t: number, w: number, y: number, c: Col = TRIM, point = false): Piece => p => { for (const s of [-1, 1]) p.box(t + s * (w / 2 + 0.14) - 0.12, t + s * (w / 2 + 0.14) + 0.12, 0.3, y, 0, 0.14, c); p.box(t - w / 2 - 0.32, t + w / 2 + 0.32, y, y + 0.28, 0, 0.24, c); if (point) p.slab([[t - w / 2 - 0.3, y + 0.28], [t + w / 2 + 0.3, y + 0.28], [t, y + 0.75]], 0, 0.2, c); };
