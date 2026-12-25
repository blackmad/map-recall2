/**
 * WESTERDOK 4-318 (BAG pand 0363100012184746, 2007): dark brick walls of eight and four storeys round two courts, with three pale
 * boxes standing on them and reaching out over the streets.
 *
 * Read from Gemeente Amsterdam panoramas (CC BY 4.0), rectified per wall; `t` metres from the viewer's left:
 *  - canal side: recording_2025-06-17_10-16-05_00151 and _00155 (2025), TMX7316010203-001973_pano_0000_000045 (2021, over the water);
 *  - north street: recording_2025-06-17_10-16-05_00135 (2025);
 *  - Westerdoksdijk: recording_2025-06-17_09-10-34_02280, _02283, _02285, _02798 (2025);
 *  - south square: TMX7316010203-001899_pano_0000_000350 (2020), TMX7316010203-002050_pano_0001_002646 and _002650 (2021).
 * Wall lines and heights: 3DBAG shell (CC BY 4.0) in westerdok-4-footprints.json. The shell draws the three boxes as towers down to the
 * ground; on the panoramas they float, so here they have an underside at 24.6-26.8 m. Walls round the courts are not visible from a
 * street: their windows are a plain guess.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, openShop, rect, roof, type Col, type P2} from './masonry-front-kit';

const TOP = 23.3, LOW = 11.2, BRICK: Col = 'greyBrick', WHITE: Col = 'stone', PANE: Col = 'copper', TIMBER: Col = 'ochre', TEAL: Col = 'green', SLATS: Col = 'slate';
/** Sill of storey k above the ground floor. */
const Y = (k: number) => 4.8 + 2.87 * k, seq = (a: number, b: number) => Array.from({length: b - a + 1}, (_, i) => a + i);
type Win = {t: number; w: number; y0: number; y1: number; draw: (f: Front) => void; bare?: boolean; depth?: number};
const box = (w: {t: number; w: number; y0: number; y1: number}) => rect(w.t - w.w / 2, w.t + w.w / 2, w.y0, w.y1);

type Sash = {lights?: number; at?: number[]; frame?: Col; glass?: Col; depth?: number; bar?: number; foot?: number; footCol?: Col; head?: number; rail?: boolean};
/** Sash with its panes in one plane: panes side by side, a row of low panes (`foot`) or high ones (`head`), a bar railing in front. */
function sash(f: Front, x0: number, x1: number, y0: number, y1: number, s: Sash = {}) {
  const {lights = 1, frame = 'frame', glass = 'glass', depth = 0.3, bar = 0.09, foot, footCol = PANE, head, rail} = s, z = -depth;
  const xs = s.at ? [x0, ...s.at, x1] : seq(0, lights).map(i => x0 + (x1 - x0) * i / lights), ys = [y0, ...(foot ? [y0 + foot] : []), ...(head ? [y1 - head] : []), y1];
  const edges = (v: number[]) => v.map((q, i): P2 => i === 0 ? [q, q + bar] : i === v.length - 1 ? [q - bar, q] : [q - bar / 2, q + bar / 2]), H = edges(ys);
  for (const [a, c] of H) f.patch(x0, x1, a, c, z, frame);
  for (let j = 1; j < H.length; j++) { const a = H[j - 1][1], c = H[j][0], low = foot && j === 1, X = edges(low ? [x0, x1] : xs); X.forEach(([p, q], i) => { f.patch(p, q, a, c, z, frame); if (i) f.patch(X[i - 1][1], p, a, c, z, low ? footCol : glass); }); }
  if (rail) { const n = Math.round((x1 - x0) / 0.56), h = y0 + 0.9; f.patch(x0, x1, h - 0.06, h, -0.08, SLATS); f.quad([x0, h, -0.08], [x1, h, -0.08], [x1, h, -0.14], [x0, h, -0.14], SLATS); for (let i = 0; i <= n; i++) { const t = x0 + 0.03 + (x1 - x0 - 0.06) * i / n; f.patch(t - 0.02, t + 0.02, y0, h - 0.06, -0.08, SLATS); } }
}
const win = (t: number, w: number, y0: number, y1: number, s?: Sash): Win => ({t, w, y0, y1, depth: s?.depth, draw: f => sash(f, t - w / 2, t + w / 2, y0, y1, s)});
/** Narrow window over a pale glass panel. */
const slim = (ts: number[], ks: number[], w = 1.12) => ts.flatMap(t => ks.map(k => win(t, w, Y(k), Y(k) + 2.1, {foot: 0.56, bar: 0.1})));
/** Wide window over a low strip of glass. */
const wide = (t: number, w: number, ks: number[], lights = 3) => ks.map(k => win(t, w, Y(k), Y(k) + 2.1, {foot: 0.5, lights}));
/** Tall timber lights behind a bar railing. */
const french = (ts: number[], w: number, ks: number[], lights = 4, h = 2.0) => ts.flatMap(t => ks.map(k => win(t, w, Y(k), Y(k) + h, {lights, frame: TIMBER, rail: true, depth: 0.28, bar: 0.12})));
/** White concrete frame round windows and white piers: `piers` lists [left, right] of each pier. */
function framed(x0: number, x1: number, y0: number, y1: number, piers: P2[] = [], s: Sash = {}, lights = 2): Win {
  const e = 0.2;
  return {t: (x0 + x1) / 2, w: x1 - x0, y0, y1, bare: true, draw: f => {
    f.slab(rect(x0, x1, y0, y1), -0.3, 0.08, WHITE, [rect(x0 + e, x1 - e, y0 + e, y1 - e)]);
    let a = x0 + e; for (const [p, q] of [...piers, [x1 - e, x1] as P2]) { if (p - a > 0.3) sash(f, a, p, y0 + e, y1 - e, {lights: p - a > 2.6 ? lights + 1 : lights, depth: 0.3, ...s, at: s.at?.filter(x => x > a + 0.3 && x < p - 0.3)}); if (q < x1 - e + 1e-6) { f.patch(p, q, y0 + e, y1 - e, -0.04, WHITE); f.quad([p, y0 + e, -0.3], [p, y0 + e, -0.04], [p, y1 - e, -0.04], [p, y1 - e, -0.3], WHITE); f.quad([q, y0 + e, -0.04], [q, y0 + e, -0.3], [q, y1 - e, -0.3], [q, y1 - e, -0.04], WHITE); }; a = q; }
  }};
}
const plainWin = (t: number, w: number, y0: number, y1: number, c: Col): Win => ({t, w, y0, y1, draw: f => f.face(rect(t - w / 2, t + w / 2, y0, y1), [], -0.3, c)});

/** A straight wall between two heights with its openings; openings wholly inside are cut. */
function facade(b: BuildingTools, p: P2, q: P2, y0: number, y1: number, wins: Win[], c: Col = BRICK): Front {
  const f = new Front(b, p, q); f.face(rect(0, f.len, y0, y1), wins.map(box), 0, c);
  for (const w of wins) { if (!w.bare) f.rim(box(w), -(w.depth ?? 0.3), 0, c, true); w.draw(f); }
  return f;
}
/** Guessed windows of a wall no street sees whole. */
function guess(len: number, y0: number, y1: number, frame: Col = 'frame'): Win[] {
  const n = Math.floor((len - 1.2) / 7), out: Win[] = [];
  for (let k = 0; k < 10; k++) { const a = Y(k) + 0.45, z = a + 1.45; if (a < y0 + 0.4 || z > y1 - 0.5) continue; for (let i = 0; i < n; i++) out.push(win(len / 2 + (i - (n - 1) / 2) * 7, 3.6, a, z, {lights: 1, frame, depth: 0.2, bar: 0.1})); if (y0 < 1) for (const w of out) w.draw = f => f.face(box(w), [], -0.2, 'glass'); }
  return out;
}
const court = (b: BuildingTools, p: P2, q: P2, y0: number, y1: number, c: Col = BRICK) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); facade(b, p, q, y0, y1, guess(l, y0, y1), c); };
const cap = (b: BuildingTools, ring: P2[], y: number, c: Col = 'bronze') => roof(b, ring.map(([x, z]) => [x, y, z]), c);

export function buildWesterdok4(_w: number, _d: number, b: BuildingTools) {
  const A29: P2 = [-42.92, -58.82], A40: P2 = [-52, 53.16], A24: P2 = [36.08, -52.41], A50: P2 = [38.26, 30.21];
  const on = (p: P2, q: P2) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return (t: number): P2 => [p[0] + (q[0] - p[0]) * t / l, p[1] + (q[1] - p[1]) * t / l]; };
  const w = on(A29, A40), n = on(A24, A29), s = on(A40, A50), WL = Math.hypot(9.08, 111.98), SL = Math.hypot(90.26, 22.95);
  const all = seq(0, 5), shift = (ws: Win[], d: number): Win[] => ws.map(x => ({...x, t: x.t - d, draw: f => x.draw(new Front(b, f.at(-d), f.at(1 - d)))}));
  /** Part t0..t1 of a street front given in that front's own metres. */
  const part = (line: (t: number) => P2, t0: number, t1: number, y1: number, make: (d: number) => Win[]) => facade(b, line(t0), line(t1), 0, y1, make(t0));

  // --- canal side -----------------------------------------------------------------------------------------------------------------------------------
  const c4 = [2.6, 6.1, 9.7, 13.2];
  part(w, 0, 15, TOP, () => [...french(c4, 2.6, all, 3), ...c4.map(t => win(t, 2.4, 0.35, 3.85, {frame: WHITE, head: 1.1, bar: 0.12}))]);
  {
    const f = part(w, 15, 28.9, LOW, d => [...shift(french([16.7, 20.3, 23.9, 27.4], 2.5, [0, 1], 3), d), {t: 4.6, w: 8.6, y0: 0.05, y1: 3.75, draw: () => {}}, win(11.4, 4.4, 0.05, 3.75, {lights: 3, head: 1.0})]);
    // passage: a deep dark drive with a door at its end; bars before the glass beside it
    const h = {t: 4.6, w: 8.6, y0: 0.05, y1: 3.75}; f.rim(box(h), -3, -0.3, BRICK, true); f.face(box(h), [], -3, 'concrete'); f.box(6.2, 7.4, 0.05, 2.5, -3, -2.92, 'bronze');
    for (let i = 0; i < 15; i++) f.box(9.3 + i * 0.3, 9.36 + i * 0.3, 0.05, 2.7, -0.2, -0.14, SLATS); f.box(9.2, 13.6, 2.7, 2.78, -0.2, -0.12, SLATS);
  }
  const pairA = (y0: number, y1: number, d: number) => [framed(30.0 - d, 36.4 - d, y0, y1, [[33.7 - d, 34.4 - d]]), framed(37.3 - d, 43.6 - d, y0, y1, [[39.95 - d, 40.65 - d]])];
  part(w, 28.9, 44, TOP, d => [...all.flatMap(k => pairA(Y(k) + 0.1, Y(k) + 2.0, d)), framed(1.1, 7.5, 0.1, 4.15, [], {lights: 5, foot: undefined, head: 1.2}), framed(8.4, 14.7, 0.1, 4.15, [], {at: [9.5, 10.7, 11.7, 12.7, 13.6], foot: undefined, head: 1.2})]);
  part(w, 44, 57.6, LOW, d => [...[0, 1].flatMap(k => [framed(44.7 - d, 51 - d, Y(k) + 0.1, Y(k) + 2.0, [[47.3 - d, 48.05 - d]]), framed(51.9 - d, 57.1 - d, Y(k) + 0.1, Y(k) + 2.0, [[54.1 - d, 54.8 - d]])]), framed(0.7, 10.7, 0.1, 4.15, [], {at: [1.9, 3.1, 4.3, 5.6, 6.8, 8.2, 9.5], head: 1.2}), plainWin(12.1, 2.0, 0.1, 4.15, WHITE)]);
  {
    // long front: t from 57.6; the photo's wall metres run from t 38.95
    const at = (x: number) => x + 38.95 - 57.6;
    // balconies in two staggered sets, each before a wide glazed door
    const BAL: [number, number][] = [...[34.3, 41.6, 48.8].flatMap(x => [1, 3, 5].map(k => [x + 1.6, k] as [number, number])), ...[37.9, 45.2, 52.6].flatMap(x => [2, 4].map(k => [x + 1.6, k] as [number, number]))].map(([x, k]) => [at(x), k]);
    const narrow = [20.6, 22.4, 27.8, 29.5, 31.2, 33.0, 34.9, 36.6, 41.8, 43.6, 49.0, 50.7, 56.4, 58.2, 60.3, 62.1, 64.0, 65.7, 67.5].map(at), broad = [24.95, 39.2, 46.3, 53.4].map(at);
    const free = (t: number, k: number, half: number) => !BAL.some(([x, j]) => j === k && Math.abs(x - t) < 1.45 + half + 0.25);
    const up: Win[] = [...narrow.flatMap(t => all.filter(k => free(t, k, 0.56)).flatMap(k => slim([t], [k]))), ...broad.flatMap(t => all.filter(k => free(t, k, 1.35)).flatMap(k => wide(t, 2.7, [k])))];
    const lobby: Win = {t: at(32.4), w: 10.4, y0: 0.05, y1: 3.75, draw: () => {}}, garage: Win = {t: at(43.6), w: 8, y0: 0.05, y1: 3.4, draw: () => {}};
    const f = facade(b, w(57.6), w(WL), 0, TOP, [...up, ...BAL.map(([x, k]) => win(x, 2.7, Y(k) - 0.1, Y(k) + 2.1, {lights: 3, frame: 'frame'})), win(at(20.6), 1.12, 0.3, 3.9, {head: 1}), win(at(22.4), 1.12, 0.3, 3.9, {head: 1}), win(at(24.95), 2.7, 0.3, 3.9, {lights: 3, head: 1}), lobby, garage,
      ...[55.2, 63.3].map(x => framed(at(x), at(x + 7.9), 0.3, 3.9, [[at(x + 3.75), at(x + 4.15)]], {glass: 'concrete', frame: 'concrete', lights: 1}))]);
    f.rim(box(lobby), -2.2, -0.3, WHITE, true); sash(f, lobby.t - 5.2, lobby.t + 5.2, 0.05, 3.75, {lights: 7, head: 1, foot: 0.9, footCol: 'concrete', depth: 2.2});
    f.column(at(36.8), -0.55, 0.05, 3.75, 0.22, WHITE, 10);
    f.rim(box(garage), -1.6, -0.3, BRICK, true); f.face(box(garage), [], -1.6, 'bronze'); for (let i = 1; i < 6; i++) f.box(garage.t - 4, garage.t + 4, 0.55 * i, 0.55 * i + 0.05, -1.6, -1.54, SLATS);
    for (const [x, k] of BAL) balcony(f, x - 1.6, x + 1.6, Y(k) - 0.12, 2.3);
  }

  // --- north street ----------------------------------------------------------------------------------------------------------------------------------
  const lowN = seq(0, 10).map(i => 16.1 + 3.55 * i), tw = [58.4, 61.9, 65.5, 68.9, 72.1];
  part(n, 0, 13.17, TOP, () => [...french([5.95], 2.4, all, 4, 1.6), ...french([9.2, 11.6], 1.6, all, 3, 1.6), plainWin(5.6, 2.4, 0.1, 3.5, 'bronze'), plainWin(10.0, 4.4, 0.1, 3.5, 'bronze')]);
  part(n, 13.17, 56.68, LOW, d => [...shift(french(lowN, 2.3, [0, 1], 4, 1.6), d), plainWin(15.3 - d, 2.3, 0.1, 3.5, 'bronze'), ...lowN.slice(1).map((t, i) => win(t - d, 2.4, i % 3 === 1 ? 0.1 : 0.55, 3.8, {frame: WHITE, bar: 0.14, at: [t - d + (i % 2 ? 0.45 : -0.45)], head: i % 3 === 1 ? 1.1 : undefined}))]);
  part(n, 56.68, Math.hypot(79, 6.41), TOP, d => [...shift(french(tw, 2.3, all, 4, 1.6), d), ...[...tw, 75.6].map((t, i) => win(t - d, 2.4, 0.55, 3.8, {frame: WHITE, bar: 0.14, at: [t - d + (i % 2 ? 0.45 : -0.45)]}))]);

  // --- Westerdoksdijk: the wall bends, so it is built in flat lengths that meet at piers -----------------------------------------------------------------
  {
    const up5 = seq(1, 5), shopY = [0.12, 5.35] as const, tealShop = (t: number, wd: number, at: number[]) => win(t, wd, shopY[0], shopY[1], {glass: TEAL, at, head: 2.6, bar: 0.12, depth: 0.45});
    const E1: P2[] = [[38.26, 30.21], [37.13, 24.98], [36.02, 18.4], [35.05, 12.3], [34.3, 6.06]];
    const louvre = (f: Front, t: number, wd: number) => { for (let i = 0; i < 4; i++) f.box(t - wd / 2, t + wd / 2, 5.62 + i * 0.22, 5.74 + i * 0.22, 0, 0.06, SLATS); };
    louvre(facade(b, E1[0], E1[1], 0, TOP, [...slim([2.0, 3.95], up5, 1.2), tealShop(2.95, 3.1, [3.4])]), 2.95, 3.1);
    louvre(facade(b, E1[1], E1[2], 0, TOP, [...slim([1.5, 3.25, 5.0], up5), tealShop(3.3, 4.6, [4.4])]), 3.3, 4.6);
    for (const i of [2, 3]) { const m = 3.1, f = facade(b, E1[i], E1[i + 1], 0, TOP, [...slim([m - 1.6, m, m + 1.6], [2, 5]), ...wide(m, 4.3, [1, 3, 4], 5), tealShop(m, 4.3, [m + (i === 2 ? 1 : 0.9)])]); louvre(f, m, 4.3); }
    // white frames in two lengths under the hovering box
    const E2: P2[] = [[33.35, -1.25], [33.0, -8.9], [33.08, -16.4], [33.15, -22.9]];
    [0, 1, 2].forEach(i => {
      const l = Math.hypot(E2[i + 1][0] - E2[i][0], E2[i + 1][1] - E2[i][1]), two = i < 2, a = 0.5, z = l - 0.5, m = l / 2;
      facade(b, E2[i], E2[i + 1], 0, TOP, [...up5.flatMap(k => two ? [framed(a, m - 0.35, Y(k) + 0.1, Y(k) + 2.05, [[a + 1.35, a + 1.95]]), framed(m + 0.35, z, Y(k) + 0.1, Y(k) + 2.05, [[m + 1.7, m + 2.3]])] : [framed(a, z, Y(k) + 0.1, Y(k) + 2.05, [[2.4, 3.2]])]), framed(a, z, 0.12, 5.2, [], {at: seq(1, two ? 5 : 3).map(j => a + 0.2 + (z - a - 0.4) * j / (two ? 6 : 4)), foot: undefined, head: 1.5})]);
    });
    const E3: P2[] = [[33.15, -22.9], [33.4, -32.0], [34.0, -37.4], [34.75, -43.6], [36.08, -52.41]];
    facade(b, E3[0], E3[1], 0, TOP, [...french([2.45, 7.0], 3.8, up5, 5), win(4.7, 8.4, 0.2, 5.1, {lights: 7, head: 2.0, foot: 0.9, footCol: 'bronze', depth: 0.4})]);
    facade(b, E3[1], E3[2], 0, TOP, [...french([2.6], 3.8, up5, 5), win(2.6, 4.3, 0.2, 5.1, {lights: 4, head: 2.0, foot: 1.3, footCol: 'concrete', depth: 0.4})]);
    facade(b, E3[2], E3[3], 0, TOP, [...french([3.1], 4.8, up5, 7), win(3.1, 4.8, 0.6, 5.1, {lights: 2, frame: WHITE, bar: 0.18, head: 1.2, foot: 0.8, footCol: WHITE, depth: 0.4})]);
    facade(b, E3[3], E3[4], 0, TOP, [...french([4.0], 6.4, up5, 8), win(4.0, 6.4, 0.12, 5.1, {at: [3.15, 4.4], frame: WHITE, bar: 0.18, head: 1.2, foot: 0.8, footCol: 'glass', depth: 0.4})]);
  }

  // --- south square ----------------------------------------------------------------------------------------------------------------------------------
  const lowRow = (f: Front, t0: number, t1: number) => { f.box(t0, t1, 3.75, 4.1, 0, 0.14, WHITE); };
  const PIER = (i: number) => 3.2 + 4.1 * i, SW = 20.2, S2 = 31.2;
  /** Ground floor between white piers: open shops at `open`, glazed ones elsewhere. */
  const arcade = (i0: number, i1: number, d: number, open: number[]) => seq(i0, i1).flatMap(i => { const x = PIER(i) + 0.5 - d; return open.includes(i) ? [{t: x + 1.55, w: 3.1, y0: 0.4, y1: 3.2, bare: true, draw: (f: Front) => openShop(f, x, x + 3.1, [0.4, 3.2], BRICK)}] : [win(x + 1.55, 3.1, 0.12, 3.5, {lights: 2, at: [x + 1.9], head: 0.6, bar: 0.1})]; });
  const piers = (f: Front, i0: number, i1: number, d: number) => { for (const i of seq(i0, i1)) f.box(PIER(i) - 0.32 - d, PIER(i) + 0.32 - d, 0, 3.75, 0, 0.14, WHITE); };
  {
    const f = part(s, 0, SW, TOP, () => [...slim([0.95, 2.7, 8.9, 10.75, 16.95, 18.75], all), ...wide(5.75, 2.9, all), ...wide(13.8, 2.9, all), ...arcade(0, 3, 0, [0, 1, 2]), win(1.45, 1.9, 0.12, 3.5, {head: 0.6})]);
    lowRow(f, 0, SW); piers(f, 0, 3, 0);
    const g = part(s, SW, S2, LOW, d => [...shift(slim([21, 22.9, 25.2, 27, 29.15, 30.65 - 0.2], [0, 1]), d), win(1.7, 2.9, 0.12, 3.5, {lights: 2, head: 0.6}), ...arcade(5, 5, d, []), win(29.7 - d, 2.4, 0.12, 3.5, {lights: 2, head: 0.6})]);
    lowRow(g, 0, S2 - SW); piers(g, 5, 6, SW);
    // the café's long awning over the pavement
    for (const [x0, x1] of [[13.7, 24.5], [24.7, 35.6]] as P2[]) { const a = new Front(b, s(x0), s(x1)), l = a.len, k: [number, number][] = [[0.14, 3.75], [2.6, 2.95], [2.6, 2.8], [0.14, 3.6]]; a.run(k, 0, l, 'bronze'); }
    // three open balconies on the step above the low wing
    const st = new Front(b, s(SW), s(24)); for (const y of [13.4, 16.27, 19.14]) { st.box(0, 3.35, y, y + 0.25, -4.5, 0, 'concrete'); rail(st, 0.05, 3.3, y + 0.25, -0.1); }
    st.box(3.35, 3.6, LOW, 21.2, -4.5, -0.12, WHITE);
  }
  {
    const D = S2, V0 = 47.9 - D, V1 = 68.9 - D, hi = seq(2, 5), stack: [number, number, number[]][] = [[35.2, 38.6, hi], [43.5, 47.0, hi], [50.9, 54.4, hi], [57.8, 61.3, hi], [65.7, 69.1, hi], [73.7, 77.3, seq(1, 5)], [83, 87.1, seq(1, 5)]];
    const hole: Win = {t: (V0 + V1) / 2, w: V1 - V0, y0: 3.3, y1: 9.3, bare: true, draw: () => {}}, big = (t: number, y0: number, y1: number, c: Col, h: number) => win(t - D, 2.8, y0, y1, {glass: c, head: h, bar: 0.12, depth: 0.4, foot: y0 < 1 ? 1.9 : undefined, footCol: 'bronze'});
    const f = part(s, S2, SL, TOP, d => [...shift([...slim([32.7, 34.5], all), ...slim([36, 37.9], [0, 1]), ...slim([40.2, 42.0], hi), ...wide(41.1, 3.0, [0, 1]), ...slim([44.2, 46.0], [0, 1]), ...slim([48.4, 50.1, 55.3, 57.0 - 0.1, 62.75, 64.5], hi), ...slim([70.5, 72.2, 78.1, 79.6, 81.75, 87.9, 89.9], seq(1, 5)), ...stack.flatMap(([a, z, ks]) => ks.map(k => win((a + z) / 2, 2.8, Y(k) - 0.1, Y(k) + 2.1, {lights: 2})))], d), hole,
      big(71.4, 0.15, 6.7, TEAL, 2.3), big(75.3, 0.15, 6.7, TEAL, 2.3), big(78.8, 0.15, 6.7, TEAL, 2.3), big(84.5, 2.1, 6.7, TEAL, 2.4), big(88.3, 2.1, 6.7, TEAL, 2.4),
      win(33.4 - D, 2.9, 0.12, 3.5, {lights: 2, head: 0.6}), win(37.5 - D, 2.6, 0.12, 3.5, {lights: 2, head: 0.6})]);
    lowRow(f, 0, 39 - D); for (const t of [31.7, 35.5, 39 - 0.35]) f.box(t - 0.32 - D, t + 0.32 - D, 0, 3.75, 0, 0.14, WHITE);
    for (const [a, z, ks] of stack) for (const k of ks) { const y = Y(k) - 0.12; f.prism(rect(a - D, z - D, y - 0.25, y), 0, 1.75, 'bronze'); tray(f, a - D, z - D, y, 1.75, 1.0, BRICK); }
    // terrace behind the wall: a white house, round columns, the court beyond
    const dp = -7, cutIn = (ring: P2[], hs: P2[][], o: number, c: Col) => { f.face(ring, hs, o, c); for (const h of hs) { f.rim(h, o - 0.2, o, c, true); f.face(h, [], o - 0.2, 'glass'); } };
    f.rim(box(hole), dp, 0, WHITE, true); cutIn(box(hole), seq(0, 3).map(i => rect(V0 + 8.6 + i * 3, V0 + 10.9 + i * 3, 5, 6)), dp, 'bronze');
    const hs = rect(V0 + 0.6, V0 + 7.8, 3.3, 9.3); f.rim(hs, dp, -2.4, WHITE); cutIn(hs, [[1.4, 7.6, 2.6, 0.9], [1.4, 4.3, 2.8, 1.9], [5.6, 8.1, 1.1, 0.4], [5.6, 4.9, 1.1, 0.5]].map(([x, y, ww, h]) => rect(V0 + x, V0 + x + ww, y, y + h)), -2.4, WHITE);
    for (const [x, o] of [[14.6, -2.2], [13.2, -4.6], [18.2, -4.2]]) f.column(V0 + x, o, 3.3, 9.3, 0.24, WHITE, 10);
    rail(f, V0 + 0.05, V1 - 0.05, 3.3, -0.1); for (let i = 0; i < 9; i++) f.box(V1 - 2.6 + i * 0.24, V1 - 2.54 + i * 0.24, 0.05, 3.1, 0, 0.06, 'concrete');
  }

  // --- roofs and the walls round the courts --------------------------------------------------------------------------------------------------------------
  const wn = n(56.68), e1: P2 = n(13.17), a1: P2 = [-21.6, -42.05], a0 = w(15), e2: P2 = [21.85, -38.5], b0 = w(28.9), b1: P2 = [-23.5, -28.2], c0 = w(44), c1: P2 = [-24.6, -13.1], d0 = w(57.6), d1: P2 = [-24.7, 0.6];
  const j0 = on(c0, c1)(9.95), j1 = on(d0, d1)(10.05);
  cap(b, [A29, a0, a1, wn], TOP); court(b, a0, a1, LOW, TOP); court(b, a1, wn, LOW, TOP);
  cap(b, [wn, a1, e2, e1], LOW); court(b, a1, e2, 0, LOW);
  const g0: P2 = [20.2, -17.35], g1: P2 = [19.4, -2.35], E0: P2 = [33.35, -1.25];
  { const ring: P2[] = [A24, e1, g0, g1, E0, [33.0, -8.9], [33.08, -16.4], [33.15, -22.9], [33.4, -32.0], [34.0, -37.4], [34.75, -43.6]]; capFlat(b, ring, TOP); }
  court(b, e1, g0, 0, TOP); court(b, g0, g1, 0, TOP); court(b, g1, E0, 0, TOP);
  const i0: P2 = [-35.2, -43.05], i1: P2 = [-36.35, -29.25]; cap(b, [a0, b0, i1, i0], LOW); court(b, i1, i0, 0, LOW);
  cap(b, [b0, c0, c1, b1], TOP); court(b, b1, b0, LOW, TOP); court(b, c0, j0, LOW, TOP); court(b, j0, c1, 0, TOP); court(b, c1, b1, LOW - 0.6, TOP); court(b, i0, a1, 0, LOW); court(b, b1, i1, 0, LOW);
  cap(b, [b1, c1, [-9.8, -11.9], [20.0, -9.6], [20.7, -24.7]], LOW - 0.6); court(b, [20.7, -24.7], b1, 0, LOW - 0.6); court(b, c1, [-9.8, -11.9], 0, LOW - 0.6); court(b, [-9.8, -11.9], [20.0, -9.6], 0, LOW - 0.6); facade(b, [20.0, -9.6], [20.7, -24.7], 0, LOW - 0.6, []);
  cap(b, [c0, d0, j1, j0], LOW); court(b, j1, j0, 0, LOW);
  const k0: P2 = [-25.3, 15.3], k1: P2 = [-38.9, 14.6], k2: P2 = [-40, 28.4], k3: P2 = [-39.6, 35.2], k4: P2 = [-31.1, 33.0], sw = s(SW), se = s(S2), m0: P2 = [-21, 30.3];
  capFlat(b, [d0, A40, sw, k4, k3, k2, k1, k0, d1], TOP); court(b, d0, j1, LOW, TOP); court(b, j1, d1, 0, TOP); court(b, d1, k0, LOW, TOP); court(b, k0, k1, 0, TOP); court(b, k1, k2, 0, TOP); court(b, k2, k3, 0, TOP); court(b, k3, k4, 0, TOP); court(b, k4, sw, LOW, TOP);
  cap(b, [sw, se, m0, k4], LOW); court(b, m0, k4, 0, LOW); court(b, se, m0, LOW, TOP);
  const r0: P2 = [19.2, 4.55], r1: P2 = [17.7, 21.4], r2: P2 = [2, 25.4], E3: P2 = [34.3, 6.06];
  capFlat(b, [se, A50, [37.13, 24.98], [36.02, 18.4], [35.05, 12.3], E3, r0, r1, r2, m0], TOP); court(b, E3, r0, 0, TOP); court(b, r0, r1, 0, TOP); court(b, r1, r2, 0, TOP); court(b, r2, m0, 0, TOP);
  cap(b, [d1, k0, [18.05, 17.4], r0], LOW); court(b, r0, d1, 0, LOW); court(b, k0, [18.05, 17.4], 0, LOW);
  // stair heads and roof planting beds seen from above
  for (const [x, z, a, c] of [[-38, -52, 5, 4], [28, -44, 5, 7], [-34, -21, 4, 4], [-34, 8, 7, 5], [24, 14, 8, 5], [8, 33, 6, 4]]) b.box(x, TOP, z, a, 1.6, c, 'concrete');
  for (const [x, z, a, c] of [[0, -46, 26, 5], [-12, 8, 20, 5], [-8, -20, 16, 4]]) b.box(x, z === -20 ? LOW - 0.6 : LOW, z, a, 0.35, c, 'pink');

  // --- three boxes over the roofs -------------------------------------------------------------------------------------------------------------------------
  // north: zinc sheets with small windows, its east part standing on the ground
  {
    const p: P2[] = [[-35.4, -53.2], [-36.4, -40.7], [7, -37.2], [8, -49.7]], y0 = 26.8, y1 = 38.2, core = 18, rows = (ks: number[]) => ks.map(k => 35.2 - k * 3.13), ZINC: Col = 'blue';
    const wn = (ts: number[], ks: number[], ww: number, l: number) => ts.flatMap(t => rows(ks).map(y => win(t, ww, y, y + 1.55, {lights: l, frame: 'frame', bar: 0.09, depth: 0.2})));
    const L = Math.hypot(43.4, 3.5), N = new Front(b, p[3], p[0]), fr = [2.6, 6.7, 10.1, 14.2, 18.4, 22.5, 26.7, 30.8, 35, 39.6].map(t => t);
    // front in one sheet: the solid part runs down behind the wing
    const ring: P2[] = [[0, LOW], [core, LOW], [core, y0], [L, y0], [L, y1], [0, y1]], wins = [...wn(fr, [0, 1, 2], 2.6, 3), ...wn(fr.slice(0, 4), [3, 4, 5, 6], 2.6, 3)];
    N.face(ring, wins.map(box), 0, ZINC); for (const x of wins) { N.rim(box(x), -(x.depth ?? 0.3), 0, ZINC, true); x.draw(N); }
    const u = on(p[3], p[0]), v = on(p[2], p[1]), c0 = u(core), c1 = v(core);
    facade(b, p[0], p[1], y0, y1, [...wn([3.2], [0, 1, 2], 2.6, 3), ...wn([8.9], [0, 1, 2], 3.0, 3)], ZINC);
    const S = new Front(b, p[1], p[2]), sw2 = wn(fr.map(t => L - t), [0, 1, 2], 2.6, 3), sring: P2[] = [[L - core, 0], [L, 0], [L, y1], [0, y1], [0, y0], [L - core, y0]]; S.face(sring, sw2.map(box), 0, ZINC); for (const x of sw2) { S.rim(box(x), -(x.depth ?? 0.3), 0, ZINC, true); x.draw(S); }
    facade(b, p[2], p[3], 0, y1, wn([3, 9.4], [0, 1, 2], 2.6, 3), ZINC); facade(b, c0, c1, 0, y0, [], ZINC); under(b, [c0, p[0], p[1], c1], y0, 'bronze'); cap(b, p, y1);
    for (const t of [40.5]) { const q = new Front(b, u(t), v(t)); q.column(6, 0, TOP, y0, 0.3, WHITE, 10); }
    seams(N, 0, L, y0, y1, 4.15, ZINC, 4.6);
  }
  // east: ribbed pale metal with white-framed windows, two to a wall length
  {
    const p: P2[] = [[-10.9, -4.75], [37.3, -0.85], [38.45, -15.95], [-9.7, -19.75]], y0 = 24.6, y1 = 35.65, PALE: Col = 'sandstone', rows = [26.85, 29.85, 32.8], core = 18;
    const row = (l: number, m: number, ys: number[], off = 0) => ys.flatMap(y => seq(0, m - 1).map(i => { const a = off + 0.75 + i * (l - 0.5) / m, z = a + (l - 0.5) / m - 1; return framed(a, z, y, y + 1.75, z - a > 5.2 ? [[a + 2.4, a + 3.2]] : [], {}, 3); }));
    const side = (P: P2, Q: P2, left: boolean) => { const f = new Front(b, P, Q), L = f.len, ring: P2[] = left ? [[0, 0], [core, 0], [core, y0], [L, y0], [L, y1], [0, y1]] : [[L - core, 0], [L, 0], [L, y1], [0, y1], [0, y0], [L - core, y0]], ws = row(L, 7, rows); f.face(ring, ws.map(box), 0, PALE); for (const x of ws) x.draw(f); };
    side(p[0], p[1], true); side(p[2], p[3], false);
    facade(b, p[1], p[2], y0, y1, row(15.1, 2, rows), PALE); facade(b, p[3], p[0], 0, y1, row(15.05, 2, [...rows, 23.9, 20.9, 17.9, 14.9]), PALE);
    const q0 = on(p[0], p[1])(core), q1 = on(p[3], p[2])(core); facade(b, q0, q1, 0, y0, [], PALE); under(b, [q1, q0, p[1], p[2]], y0, PALE); cap(b, p, y1);
    // the recessed glazed foot on the brick roof
    const f0 = new Front(b, [21.5, -4.4], [31.4, -3.6]), f1 = new Front(b, [31.4, -3.6], [32.1, -14.2]), f2 = new Front(b, [32.1, -14.2], [21.9, -15]); for (const f of [f0, f1, f2]) sash(f, 0, f.len, TOP, y0, {lights: 5, depth: 0});
    b.box(8, y1, -10.5, 24, 0.9, 5, 'concrete');
  }
  // south: bands of pale stone and long rows of glass, open corners at the square
  {
    const p: P2[] = [[-15.25, 47.4], [-0.2, 48.6], [2.95, 10.4], [-12.1, 9.15]], y0 = 25.4, y1 = 36.6, C: Col = 'concrete', rows = [27.55, 30.6, 33.6];
    const wall = (P: P2, Q: P2, a: number, z: number, lights: number, yb = y0) => { const l = Math.hypot(Q[0] - P[0], Q[1] - P[1]), f = facade(b, P, Q, yb, y1, rows.flatMap(y => { const m = Math.ceil((l - a - z) / 11), q = (l - a - z) / m; return seq(0, m - 1).map(i => win(a + q * (i + 0.5), q - 0.12, y, y + 1.5, {lights: Math.round(lights / m), depth: 0.4, bar: 0.12})); }), C); for (const y of [26.5, 29.6, 32.65, 35.7]) f.box(0, l, y, y + 0.08, 0, 0.06, SLATS); return f; };
    wall(p[0], p[1], 0.7, 0.7, 7); wall(p[1], p[2], 0.7, 5, 12); wall(p[2], p[3], 2, 2, 6); wall(p[3], p[0], 5, 0.7, 12); under(b, [p[3], p[0], p[1], p[2]], y0, 'bronze'); cap(b, p, y1); b.box(-5.5, y1, 24, 6, 1, 14, 'pink');
    // the stair and lift core it stands on
    const k: P2[] = [[-11, 31.5], [0.2, 32.4], [1.9, 12.1], [-9.3, 11.2]]; k.forEach((q, i) => facade(b, q, k[(i + 1) % 4], 0, y0, [], C));
  }
}

/** Upturned brick or metal sides of a balcony: front and two ends, 16 cm thick, closed. */
function tray(f: Front, t0: number, t1: number, y: number, out: number, h: number, c: Col) {
  f.box(t0, t1, y, y + h, out - 0.16, out, c); for (const t of [t0, t1 - 0.16]) f.box(t, t + 0.16, y, y + h, 0, out - 0.16, c);
}
/** Canal balcony: timber underside, bar rails at the sides, a slatted dark box across the end. */
function balcony(f: Front, t0: number, t1: number, y: number, out: number) {
  f.prism(rect(t0, t1, y - 0.22, y), 0, out, 'gold'); f.prism(rect(t0 - 0.02, t1 + 0.02, y - 0.35, y + 1.15), out, out + 0.45, SLATS);
  for (const t of [t0, t1 - 0.05]) { f.box(t, t + 0.05, y + 1.0, y + 1.07, 0, out, SLATS); for (let i = 1; i < 5; i++) { const o = out * i / 5; f.box(t, t + 0.05, y, y + 1.0, o, o + 0.04, SLATS); } }
}
/** Bar railing along a wall at depth o. */
function rail(f: Front, t0: number, t1: number, y: number, o: number) {
  f.box(t0, t1, y + 0.95, y + 1.02, o, o + 0.06, SLATS); const n = Math.round((t1 - t0) / 0.45); for (let i = 0; i <= n; i++) { const t = t0 + 0.02 + (t1 - t0 - 0.04) * i / n; f.box(t - 0.02, t + 0.02, y, y + 0.95, o, o + 0.04, SLATS); }
}
/** Standing seams on sheet metal. */
function seams(f: Front, t0: number, t1: number, y0: number, y1: number, pitch: number, c: Col, from: number) { for (let t = t0 + from; t < t1 - 0.3; t += pitch) f.box(t - 0.05, t + 0.05, y0 + 0.02, y1 - 0.02, 0, 0.06, c); }
/** A flat roof on a ring that is not convex. */
function capFlat(b: BuildingTools, ring: P2[], y: number) { for (const k of triangulate(ring)) roof(b, k.map(i => [ring[i][0], y, ring[i][1]]), 'bronze'); }
/** The underside of a box, facing down. */
function under(b: BuildingTools, ring: P2[], y: number, c: Col) { const f = new Front(b, [0, 0], [1, 0]); for (const k of triangulate(ring)) { const [p, q, r] = k.map(i => ring[i]), d = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]), v = d > 0 ? [p, q, r] : [p, r, q]; f.tris(v.map(([x, z]) => [x, y, z]), c); } }
function triangulate(ring: P2[]): number[][] { return T.ShapeUtils.triangulateShape(ring.map(p => new T.Vector2(...p)), []); }
