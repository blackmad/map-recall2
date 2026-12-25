/**
 * The workshop of 1961 with a cream office end and a green gable on the Papaverweg.
 *
 * Metres read off grids over the panoramas of 2019 to 2021, CC BY 4.0, scaled on the 3DBAG roofs and the BAG outlines. Heights are game
 * heights, so each model is lifted to the ground at its origin. Guessed: the workshop's yard side
 * beyond the first ten metres.
 */
import type {BuildingTools} from './cultural-builders';
import {pipe, slab, type P2} from './modern-front-kit';
import {pitched, span, type Light} from './plain-front-kit';
import {up} from './nieuwendammerdijk-dorp-builder';
import {each, lineAt, side} from './amsteldijk-stirumstraat-builder';

const dark = {frame: 'greyBrick', edge: 0.08} as const, pale = {frame: 'stone', edge: 0.1} as const;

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
