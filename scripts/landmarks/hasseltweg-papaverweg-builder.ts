/**
 * The car hall of 1993 with its dark two-storey front on the Johan van Hasseltweg, and the workshop of 1961 with a green gable on the
 * Papaverweg.
 *
 * Metres read off grids over the panoramas of 2019 to 2021, CC BY 4.0, scaled on the 3DBAG roofs and the BAG outlines. Heights are game
 * heights, so each model is lifted to the ground at its origin. Guessed: the hall's sides on its own yard, and the workshop's yard side
 * beyond the first ten metres.
 */
import type {BuildingTools} from './cultural-builders';
import {pipe, slab, type P2} from './modern-front-kit';
import {pitched, span, type Light} from './plain-front-kit';
import {up} from './nieuwendammerdijk-dorp-builder';
import {each, lineAt, side} from './amsteldijk-stirumstraat-builder';

const dark = {frame: 'greyBrick', edge: 0.08} as const, pale = {frame: 'stone', edge: 0.1} as const;

export function buildModernHasseltweg51(tools: BuildingTools) {
  const b = up(tools, -0.35, 0), s = lineAt(b, [-379.858, 2212.269])([-376.81, 2226.17], [-394.99, 2237.81]), LOW = 4.75, TOP = 7.3;
  // the hall in pale metal: two dark gates under a glass canopy, small square windows elsewhere
  const small = (...ts: number[]): Light[] => ts.map(t => span(t, t + 1.15, 0.65, 1.0, dark));
  const H: P2[] = [[0.02, 0], [21.59, 0], [21.55, 27.58], [10.31, 27.58], [10.3, 29.59], [-4.3, 29.57], [-4.31, 33.08], [-28.63, 33.15], [-28.63, 13.3], [-22.4, 13.8], [-10.2, 2.35], [0.02, 2.3]];
  s.body(H, -9, LOW, 'concrete', {0: [span(0.35, 1.4, -0.3, 2.3, {...pale, back: 'stone', edge: 0.06}), span(2.1, 5.6, -0.3, 4.1, {...dark, cols: 4, bars: [0.9, 1.8, 2.7], back: 'greyBrick', depth: 0.4}), span(5.95, 9.3, -0.3, 4.1, {...dark, cols: 4, bars: [0.9, 1.8, 2.7], back: 'greyBrick', depth: 0.4}), ...small(12.7, 15.2, 17.7)],
    1: [span(3.6, 8.2, -0.3, 2.8, {...dark, back: 'greyBrick', cols: 1, depth: 0.2}), ...small(12, 18.5)], 4: [span(2.0, 6.0, -0.3, 3.0, {...dark, back: 'greyBrick', cols: 1, depth: 0.2}), ...small(8.5)], 6: [span(6, 11, -0.3, 2.9, {...dark, back: 'greyBrick', cols: 1, depth: 0.2}), ...small(18.0)], 7: small(1.2, 3.6, 16.2, 18.5)});
  slab(b, s.F.f, 5.75, 4.22, 11.3, 0.12, 1.1, 'glass', -0.05); for (const t of [0.3, 3.0, 5.75, 8.5, 11.2]) slab(b, s.F.f, t, 4.3, 0.1, 0.14, 1.16, 'red', -0.03);
  for (const i of [0, 1, 7]) { const l = side(b, s, H[i], H[i + 1]); slab(b, l.F.f, l.L / 2, LOW - 0.14, l.L - 0.02, 0.22, 0.07, 'greyBrick', -0.02); for (let t = 1.0; t < l.L - 0.5; t += 1.9) { if (i === 0 && t < 10) continue; slab(b, l.F.f, t, 1.75, 0.03, LOW - 1.95, 0.04, 'greyBrick', -0.01); } }
  // the front in dark brick with a strip of windows right under a deep dark eave
  const D: P2[] = [[-14.4, -8.45], [0, -8.45], [0, 2.28], [-10.25, 2.28], [-22.45, 13.72], [-28.75, 13.2], [-28.82, 5.95]];
  const strip = (L: number, n: number): Light[] => each(n, i => span(0.3 + i * (L - 0.6) / n + 0.07, 0.3 + (i + 1) * (L - 0.6) / n - 0.07, 4.2, 1.65, {...dark, cols: 2, bars: [1.3]})), sq = (...ts: number[]): Light[] => ts.map(t => span(t, t + 1.0, 0.45, 1.1, {...dark, cols: 1}));
  s.body(D, -9, 6.35, 'brick', {0: [...strip(14.4, 6), ...sq(3.7, 6.0)], 1: [span(0.4, 1.6, 4.2, 1.65, dark), ...strip(8.3, 3).map(l => ({...l, t: l.t + 1.75})).filter(l => l.t < 9.6), span(4.2, 5.3, -0.25, 2.3, {...pale, back: 'greyBrick'})], 5: [...strip(7.25, 3), ...sq(2.0, 4.0)], 6: [...strip(20.4, 8), ...sq(5.1, 7.2)]});
  const c: P2 = [-13, 2]; s.body(D.map(([t, v]): P2 => { const L = Math.hypot(t - c[0], v - c[1]); return [t + (t - c[0]) / L * 0.8, v + (v - c[1]) / L * 0.8]; }), 6.33, TOP, 'greyBrick', {}, 'bitumen');
}

export function buildModernPapaverweg36(tools: BuildingTools) {
  const b = up(tools, -0.07, 0), s = lineAt(b, [-1636.553, 3352.408])([-1657.15, 3329.95], [-1648.21, 3324.28]), W = 10.59, D = 59.99, EAVE = 5.75, cut = 8.3;
  const w = (p: number, q: number, y: number, h: number): Light => span(p, q, y, h, {...dark, cols: 2, sill: 'stone'});
  // the cream office end: three windows upstairs, barred ones and the door below
  s.body([[0, 0], [W, 0], [W, cut], [0, cut]], -9, EAVE, 'stone', {0: [w(1.05, 2.85, 3.1, 1.7), span(4.4, 6.0, 3.1, 1.65, {...pale, cols: 2, sill: 'stone'}), w(7.45, 9.25, 3.1, 1.7), w(0.95, 1.8, 1.15, 1.0), w(2.3, 3.1, 1.15, 1.0), span(4.85, 5.85, -0.3, 2.1, {...dark, back: 'greyBrick'}), w(7.25, 8.05, 1.15, 1.0), w(8.55, 9.4, 1.15, 1.0)],
    1: [w(1.4, 3.3, 3.1, 1.7), w(1.8, 2.8, 0.6, 1.4), w(5.6, 7.4, 3.1, 1.7)], 3: [w(1.2, 3.0, 3.1, 1.7), w(5.4, 7.2, 3.1, 1.7), w(5.7, 6.7, 1.05, 1.1)]});
  // the workshop behind: ribbed metal under one long strip of windows
  const n = 21, L = D - cut, strip = each(n, i => span(0.2 + i * (L - 0.4) / n + 0.06, 0.2 + (i + 1) * (L - 0.4) / n - 0.06, 4.35, 0.95, {...pale, cols: 2})), B: P2[] = [[0.04, cut], [W - 0.04, cut], [W + 0.1, D], [0.14, D]];
  s.body(B, -9, EAVE, 'concrete', {1: strip, 3: strip, 2: [span(2.8, 7.6, -0.3, 3.9, {...pale, back: 'stone', cols: 1, bars: [1.0, 2.0, 3.0], depth: 0.2})]});
  for (const i of [1, 3]) { const l = side(b, s, B[i], B[(i + 1) % 4]); slab(b, l.F.f, l.L / 2, 4.12, l.L - 0.05, 0.1, 0.06, 'stone', -0.02); for (let t = 0.6; t < l.L - 0.2; t += 1.2) slab(b, l.F.f, t, -0.3, 0.05, 4.4, 0.05, 'greyBrick', -0.012); for (const t of [6, 18.5, 31, 43.5]) pipe(b, l.F, t, 0.1, EAVE - 0.15, 'stone'); }
  // one low roof over both, with green ribbed boards in the gable and a green verge
  pitched(b, s.P, [0, W, 0, D], EAVE - 0.02, {kind: 'pitched', ridge: 8.65, c: 'slate', across: true, over: 0.35}, 'green');
  for (let i = 0; i < 17; i++) { const t = 0.75 + i * (W - 1.5) / 16, top = EAVE + 2.75 * (1 - Math.abs(t - W / 2) / (W / 2)); if (top - EAVE > 0.4) slab(b, s.F.f, t, EAVE + 0.05, 0.05, top - EAVE - 0.18, 0.05, 'greyBrick', -0.012); }
  slab(b, s.F.f, W / 2, EAVE - 0.12, W + 0.1, 0.16, 0.1, 'greyBrick', -0.03);
}
