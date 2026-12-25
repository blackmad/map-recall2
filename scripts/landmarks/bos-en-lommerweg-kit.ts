import type {BuildingTools} from './cultural-builders';
import {addPolys, band, face, flushFaces, opening, pipe, planFrame, resetFaces, sub, wall, type Col, type Face, type FR, type P2} from './modern-front-kit';
import {facePanel, ledgeStrip, letters, poly, slab} from './nearbar-kit';
import {faceRetailBay} from './hand-block-kit';
import {box} from './old-row-kit';

/**
 * Bos en Lommerweg 357 and 369: BAG panden 0363100012078174 and 0363100012130909, 1956. Two blocks of one design that meet end to end: shops
 * under three floors of homes on the street, low shop backs with the homes' terrace on them on the car park, a block of full depth at the free end.
 *
 * Plan frame (u, v): metres from the north-east corner of the BAG outline, u west along the Bos en Lommerweg, v south into the block. y = 0 is the
 * pavement (0.65 m NAP). Every wall was laid flat on the BAG outline from Gemeente Amsterdam panoramas (CC BY 4.0) of 17 June 2025
 * (recording_2025-06-17_08-04-10) and measured there; roof heights from 3DBAG LoD2.2 (CC BY 4.0).
 * INFERRED: what trees and sunblinds hide on the car park side follows the rhythm of the homes beside it; the inside of the passage.
 */
const BUFF: Col = 'brick', DARK: Col = 'greyBrick', WHITE: Col = 'stone', FRAME: Col = 'frame', IRON: Col = 'slate', YELLOW: Col = 'gold', ORANGE: Col = 'copper', BLIND: Col = 'bronze', REDDISH: Col = 'ochre', ROOF: Col = 'concrete', PLATE: Col = 'blue', TEAL: Col = 'green', BARE: Col = 'sandstone';
const SHOP = 4.2, LOW = 4.55, TOP = 13.8, EAVE = 13.5, BACK = 10.65, FL = [5.2, 8.15, 11.1];
export type Span = [number, number];
const pane = {depth: 0.13, edge: 0.08, frame: FRAME, bar: 0.08};
const mid = ([p, q]: Span) => (p + q) / 2;

/** Three floors of one window: a white frame with a deeper head, a low bar before the opening sash. */
export function stack(b: BuildingTools, F: Face, [p, q]: Span, kind: 'tall' | 'strip' | 'half' | 'small', shade = 0) {
  const w = q - p, t = mid([p, q]), h = kind === 'tall' ? 2.05 : kind === 'small' ? 1.55 : 1.8, y0 = kind === 'tall' ? 0 : kind === 'small' ? 0.1 : 0.25;
  FL.forEach((y, i) => {
    const blind = !!shade && (i + shade) % 3 === 0;
    opening(b, F, t, y + y0, w, h, {...pane, ...(blind ? {back: BLIND, edge: 0.09} : kind === 'tall' ? {colsAt: [w * 0.53]} : kind === 'small' ? {} : kind === 'half' ? {cols: 3} : {cols: 6})});
    if (kind === 'strip' && !blind) ledgeStrip(b, F.f, t, y + y0 + 0.08, 0.26, h - 0.16, 0.1, FRAME, -0.12);
    band(b, F, p - 0.03, q + 0.03, y + y0 + h - 0.02, y + y0 + h + 0.13, 0.05, FRAME);
    if (kind === 'tall' && !blind) ledgeStrip(b, F.f, p + w * 0.76, y + 0.42, w * 0.4, 0.035, 0.035, IRON, 0.02);
  });
}
/** A concrete floor with a dark panel and a rail over it, before white doors. */
export function porch(b: BuildingTools, F: Face, [p, q]: Span, y: number, d = 1.1, hang = true) {
  const w = q - p, t = mid([p, q]); opening(b, F, t, y, w - 0.1, 2.5, {depth: 0.16, edge: 0.08, frame: FRAME, bar: 0.1, colsAt: [w * 0.3, w * 0.62], bars: [1.95]});
  if (!hang) return;
  box(b, F, p, q, 0, d, y - 0.2, y - 0.02, WHITE); slab(b, F.f, t, y + 0.02, w, 0.78, 0.05, IRON, d - 0.05);
  for (const s of [p + 0.03, q - 0.03]) { slab(b, F.f, s, y + 0.02, 0.05, 0.78, d - 0.06, IRON); ledgeStrip(b, F.f, s, y + 0.8, 0.04, 0.22, 0.04, IRON, d - 0.05); }
  ledgeStrip(b, F.f, t, y + 1, w, 0.045, 0.045, IRON, d - 0.05);
}
/** The homes behind the terrace: beside every stair a window, a balcony, a window, and on to the next stair the other way round. After the last
 * full pair one more stair may have homes on its far side only. */
function homes(b: BuildingTools, F: Face, stairs: number[], last?: number) {
  const lo = 0.25, hi = F.len - 0.25;
  for (const [k, s] of [...stairs, ...(last === undefined ? [] : [last])].entries()) {
    if (s > 0.6 && s < F.len - 0.6) FL.forEach(y => opening(b, F, s, y + 0.1, 0.66, 1.85, pane));
    for (const m of s === last ? [1] : [-1, 1]) {
      const at = (p: number, q: number): Span | null => { const r = [s + m * p, s + m * q].sort((x, y) => x - y) as Span, c: Span = [Math.max(r[0], lo), Math.min(r[1], hi)]; return c[1] - c[0] > 0.75 ? c : null; };
      const a = at(1.3, 3.3), c = at(3.42, 5.08), e = at(5.2, 7), turn = k * 2 + (m > 0 ? 1 : 0) + 1;
      if (s + m * 0.85 > 0.1 && s + m * 0.85 < F.len - 0.1) pipe(b, F, s + m * 0.85, LOW + 0.1, EAVE, WHITE);
      for (const [i, y] of FL.entries()) {
        for (const [j, r] of [a, e].entries()) if (r) { const blind = (turn + i * 2 + j * 3) % 5 < 2, w = r[1] - r[0]; opening(b, F, mid(r), y + 0.05, w, 1.9, {...pane, ...(blind ? {back: BLIND} : w > 1.4 ? {colsAt: [w * (m > 0 ? 0.6 : 0.4)]} : {})}); band(b, F, r[0] - 0.03, r[1] + 0.03, y + 1.93, y + 2.08, 0.05, FRAME); }
        if (c) porch(b, F, c, i ? y - 0.6 : LOW + 0.1, 1.1, i > 0);
      }
    }
  }
}
const rail = (b: BuildingTools, F: FR, t0: number, t1: number, y: number) => { for (const r of [0.08, 0.9]) ledgeStrip(b, F.f, (t0 + t1) / 2, y + r, t1 - t0, 0.04, 0.04, IRON, -0.12); const n = Math.round((t1 - t0) / 0.42); for (let k = 0; k <= n; k++) ledgeStrip(b, F.f, t0 + 0.03 + (t1 - t0 - 0.06) * k / n, y, 0.03, 0.92, 0.03, IRON, -0.12); };

/** The yellow stairs to the terrace: a landing that swings out of the wall, a flight down in a coat of yellow strips, a second flight back under it. */
export function stairs(b: BuildingTools, F: Face, t0: number) {
  const W = 6.1, o = 1.45, HI = 4.55, LO = 2.35, a = t0 + 2.4, c = t0 + 4.5, end = t0 + W;
  const at = (t: number) => t < a ? HI : t > c ? LO : HI + (LO - HI) * (t - a) / (c - a);
  opening(b, F, t0 + 2.5, 0, 4.4, 3.85, {depth: 1.7, edge: 0, back: YELLOW, reveal: YELLOW}); opening(b, F, t0 + 5.45, 0.05, 1.0, 2.15, {depth: 0.14, edge: 0.07, frame: FRAME, back: WHITE});
  // floors: landing, steps, landing; then the flight back to the pavement
  const curve = Array.from({length: 7}, (_, k): [number, number] => [t0 + 1.45 - 1.45 * Math.cos(k * Math.PI / 12), 1.45 * Math.sin(k * Math.PI / 12)]);
  const deck = (pts: [number, number][], y: number) => { addPolys(b, F.f, [{pts: pts.map(([t, q]) => [t, y, q] as [number, number, number])}, {pts: pts.map(([t, q]) => [t, y - 0.16, q] as [number, number, number]).reverse()}], WHITE); pts.forEach(([t, q], i) => { const [s, r] = pts[(i + 1) % pts.length]; addPolys(b, F.f, [{pts: [[t, y - 0.16, q], [t, y, q], [s, y, r], [s, y - 0.16, r]].reverse() as [number, number, number][]}], WHITE); }); };
  deck([...curve, [a, o], [a, 0]], HI);
  for (let k = 0; k < 12; k++) box(b, F, a + (c - a) * k / 12, a + (c - a) * (k + 1) / 12, 0.05, o - 0.06, HI - (HI - LO) * (k + 1) / 12 - 0.16, HI - (HI - LO) * (k + 1) / 12 + 0.02, WHITE);
  box(b, F, c, end - 0.03, 0.05, o - 0.06, LO - 0.16, LO, WHITE);
  for (let k = 0; k < 13; k++) box(b, F, c - (k + 1) * 0.24, c - k * 0.24, -1.25, -0.2, LO - (k + 1) * 0.18 - 0.14, LO - (k + 1) * 0.18, BARE);
  for (const y of [0.45, 0.95]) for (let k = 0; k < 6; k++) ledgeStrip(b, F.f, c - (k + 0.5) * 0.52, LO - (k + 0.5) * 0.39 + y - 0.1, 0.5, 0.05, 0.05, BARE, -0.2);
  // the coat: strips on the outer edge, from the wall round the landing and back to the wall at the foot
  const path: [number, number][] = [...curve, [a, o], [c, o], [end, o], [end, 0.02]]; let left = 0;
  path.slice(1).forEach((q, i) => {
    const p = path[i], len = Math.hypot(q[0] - p[0], q[1] - p[1]), n: [number, number] = [-(q[1] - p[1]) / len, (q[0] - p[0]) / len], S = (e: number, y: number, out = 0): [number, number, number] => [p[0] + (q[0] - p[0]) * e / len + n[0] * out, y, p[1] + (q[1] - p[1]) * e / len + n[1] * out], base = (e: number) => at(S(e, 0)[0]) - 0.32;
    const strip = (e0: number, e1: number, l: number, h: number, out: number) => { const f = [S(e0, base(e0) + l, out), S(e1, base(e1) + l, out), S(e1, base(e1) + h, out), S(e0, base(e0) + h, out)]; addPolys(b, F.f, [{pts: f}, {pts: [...f].reverse()}], YELLOW); };
    for (let e = left; e < len; e += 0.15) strip(e, Math.min(e + 0.095, len), 0, 1.5, 0.03);
    left = (Math.ceil((len - left) / 0.15) * 0.15 + left) - len; strip(0, len, 0, 0.12, 0); strip(0, len, 1.36, 1.5, 0);
  });
}

export type Shop = {span: Span; front: string; paint?: string};
export type RowSpec = {
  /** The frame: north-east corner, the unit vectors along the street and into the block, and the length and depth of the outline. */
  O: P2; U: P2; V: P2; L: number; D: number;
  small: Span[]; talls: Span[]; strips: Span[]; halves: Span[];
  /** The homes' stairs along the street (u): the middle of every strip of windows. */
  stairs: number[];
  /** The glazed link over the open passage. */
  link?: Span;
  /** The end of full depth: `east` (u 0 to 10) or `west`. */
  /** A stair on the terrace side with homes only between it and the full-depth part. */
  lastStair?: number;
  deep: 'east' | 'west';
  /** Yellow stairs on the car park side (t from the west). */
  spirals: number[];
};
const DEEP = 10;

const IN = 1.05;
export function buildRow(b: BuildingTools, r: RowSpec, extras: (R: Row, F: {end: FR; south: FR; endUp: Face; southUp: Face}) => void) {
  resetFaces(); const {fr, capUp, capDown} = planFrame(r.O, r.U, r.V), {L, D} = r, N = fr([0, 0], [L, 0]), east = r.deep === 'east';
  const [hu0, hu1] = east ? [DEEP, L] : [0, L - DEEP], [d0, d1] = east ? [0, DEEP] : [L - DEEP, L];
  // the street: homes over a white band, shops below it
  const parts: Span[] = r.link ? [[0, r.link[0]], [r.link[1], L]] : [[0, L]];
  for (const [p, q] of parts) {
    const F = face(sub(N, p, q - p), SHOP, EAVE, BUFF), has = ([x, y]: Span) => x >= p && y <= q, off = ([x, y]: Span): Span => [x - p, y - p];
    r.talls.filter(has).forEach(s => stack(b, F, off(s), 'tall')); r.strips.filter(has).forEach(s => stack(b, F, off(s), 'strip')); r.halves.filter(has).forEach(s => stack(b, F, off(s), 'half')); r.small.filter(has).forEach(s => stack(b, F, off(s), 'small'));
    band(b, F, 0.02, q - p - 0.02, SHOP, 4.62, 0.07, WHITE);
  }
  for (const t of r.talls.map(mid)) slab(b, N.f, t, EAVE - 0.42, 0.09, 0.42, 0.5, IRON);
  const R = {fr, N, L, D};
  // the white eave, round the free end
  const eave = (F: FR, t0: number, t1: number) => box(b, F, t0, t1, 0, 0.45, EAVE, TOP, WHITE, ROOF), [e0, e1] = east ? [-0.45, 0] : [0, 0.45];
  eave(N, r.deep === 'east' ? e0 : 0, L + (east ? 0 : e1)); eave(fr([L, BACK], [0, BACK]), east ? 0 : DEEP + 0.45, L - (east ? DEEP + 0.45 : 0));
  // the free end: a wall to the street, the south end of the full-depth part, and its wall on the terrace
  const endF = east ? fr([0, D], [0, 0]) : fr([L, 0], [L, D]), southD = east ? fr([d1, D], [d0, D]) : fr([d1, D], [d0, D]), inner = east ? fr([DEEP, BACK], [DEEP, D]) : fr([L - DEEP, D], [L - DEEP, BACK]);
  eave(endF, 0, D); eave(southD, -0.45, DEEP + 0.45); eave(inner, east ? 0.45 : 0, D - BACK - (east ? 0 : 0.45));
  const E1 = face(endF, SHOP, EAVE, BUFF), S1 = face(southD, SHOP, EAVE, BUFF), I1 = face(inner, LOW, EAVE, BUFF); for (const F of [E1, S1]) band(b, F, 0.02, F.len - 0.02, SHOP, 4.62, 0.07, WHITE);
  stack(b, I1, [2.1, 3.2], 'small');
  // the homes behind the terrace
  const H = face(fr([hu1, BACK], [hu0, BACK]), LOW, EAVE, BUFF); homes(b, H, r.stairs.map(u => hu1 - u).sort((p, q) => p - q), r.lastStair === undefined ? undefined : hu1 - r.lastStair);
  // the low shop backs: white cornice, railing, terrace
  const low = fr([hu1, D], [hu0, D]); box(b, low, 0, hu1 - hu0, -0.3, 0.12, 4.1, 4.85, WHITE);
  { let t = 0; for (const s of [...r.spirals.map(x => x - (L - hu1)), hu1 - hu0 + 3]) { rail(b, low, t, Math.min(s, hu1 - hu0), 4.85); t = s + 2.4; } }
  capUp(b, [[hu0, BACK], [hu1, BACK], [hu1, D - 0.3], [hu0, D - 0.3]], LOW, ROOF); capUp(b, east ? [[0, 0], [L, 0], [L, BACK], [DEEP, BACK], [DEEP, D], [0, D]] : [[0, 0], [L, 0], [L, D], [L - DEEP, D], [L - DEEP, BACK], [0, BACK]], TOP, ROOF);
  // the wall both blocks share
  const party = east ? L : 0, p2 = (v: number): P2 => [party, v]; wall(b, east ? fr(p2(0), p2(BACK)) : fr(p2(BACK), p2(0)), 0, TOP, BUFF); wall(b, east ? fr(p2(BACK), p2(D)) : fr(p2(D), p2(BACK)), 0, LOW, DARK);
  if (r.link) {
    // three glazed floors a metre back over an open passage
    const [p, q] = r.link, K = face(fr([p, IN], [q, IN]), SHOP, EAVE, WHITE), w = (q - p) / 4;
    for (const y of FL) for (let k = 0; k < 4; k++) opening(b, K, w * (k + 0.5), y - 0.25, w - 0.12, 2.5, {...pane, bars: [0.6, 2], colsAt: k % 2 ? [0.5] : [w - 0.65]});
    for (const [u, s] of [[p, 1], [q, -1]]) { wall(b, s > 0 ? fr([u, 0], [u, IN]) : fr([u, IN], [u, 0]), SHOP, TOP, BUFF); wall(b, s > 0 ? fr([u, 0], [u, D]) : fr([u, D], [u, 0]), 0, SHOP, WHITE); }
    capDown(b, [[p, IN], [q, IN], [q, D - 0.3], [p, D - 0.3]], SHOP, WHITE); capDown(b, [[p, 0], [q, 0], [q, IN], [p, IN]], EAVE, WHITE);
    for (const v of [1.3, 6, BACK, 15.6]) { const c = fr([p + 3.3, v], [p + 3.65, v]); box(b, c, 0, 0.35, -0.35, 0, 0, SHOP, WHITE); }
  }
  extras(R, {end: endF, south: southD, endUp: E1, southUp: S1}); flushFaces(b);
}
export type Row = {fr: (p: P2, q: P2) => FR; N: FR; L: number; D: number};

/** The street floor between u0 and u1 in one colour, with its live shops. */
export function shopWall(b: BuildingTools, R: Row, u0: number, u1: number, c: Col, shops: Shop[]): Face {
  const F = face(sub(R.N, u0, u1 - u0), 0, SHOP, c);
  for (const s of shops) faceRetailBay(b, F, s.span[0] - u0, s.span[1] - u0, [0.12, 4.08], {front: s.front, paint: s.paint ?? '#2c3346'});
  return F;
}
/** Sanitas: white frames, a white board over every pane, an orange strip across the glass, the name on some boards. */
export function clinicWindows(b: BuildingTools, F: Face, t0: number, t1: number, n: number, named: number[]) {
  const w = (t1 - t0) / n;
  for (let k = 0; k < n; k++) {
    const t = t0 + w * (k + 0.5); opening(b, F, t, 0.35, w - 0.12, 2.6, {depth: 0.16, edge: 0.07, frame: FRAME}); ledgeStrip(b, F.f, t, 1.62, w - 0.28, 0.3, 0.05, ORANGE, -0.16); ledgeStrip(b, F.f, t, 1.95, w - 0.28, 0.9, 0.04, BARE, -0.16);
    facePanel(b, F.f, t, 3.05, w - 0.12, 0.95, WHITE, 0.05); if (named.includes(k)) letters(b, F.f, 'SANITAS', t, 3.38, 0.05, 0.036, 0.03, PLATE, 0.0365);
  }
}

/** The car park side of the low shop backs, a stretch between u1 (west) and u0: a white frame on the wall, the homes' terrace on top. */
export function backWall(b: BuildingTools, R: Row, u0: number, u1: number, c: Col, posts: number[]): Face {
  const F = face(R.fr([u1, R.D], [u0, R.D]), 0, 4.1, c); for (const t of posts) slab(b, F.f, t, 0, 0.3, 4.1, 0.08, WHITE); return F;
}
export {BUFF, DARK, WHITE, FRAME, IRON, ORANGE, BLIND, REDDISH, PLATE, TEAL, BARE, SHOP, FL, pane};
