/**
 * The west side of the Sint Antoniesbreestraat: two long buildings of 1980 and 1983 on the street that the metro works had cleared. One design runs
 * through both: brick house fronts with a broad five-light window on every floor, a round yellow balcony in a slit beside it, blue glass stairs set back
 * between every two houses with a hoisting beam over them, and one blue attic along the whole row. The south corner is a blue house with green
 * pipes and yellow bands; three old fronts on the Nieuwe Hoogstraat side and two old gables stand in the row.
 *
 * Metres read off grids over the panoramas of 18 March 2021, 2 May 2018 and 9 May 2019, CC BY 4.0, scaled on AHN roof heights. Guessed: the yard
 * sides and the walls round the little court behind the corner.
 */
import type {BuildingTools} from './cultural-builders';
import {balcony, slab, type Col, type P2} from './modern-front-kit';
import {disc, extrude, frontFrame, pitched, span, tier, type Light} from './plain-front-kit';
import {up} from './nieuwendammerdijk-dorp-builder';
import {edgeFrame} from './outline-block-kit';

const W = (p: P2): P2 => [p[0], -p[1]], ROWS = [2.4, 5.2, 8.0, 10.85], EAVE = 12.85, ATTIC = 15.85;
const old = {frame: 'stone', edge: 0.09, sill: 'stone'} as const;
export const arc = (t: number, y: number, r: number, a0: number, a1: number, n = 6, ry = r): P2[] => Array.from({length: n + 1}, (_, i): P2 => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [t + r * Math.cos(a), y + ry * Math.sin(a)]; });

/** A street line from `a` to `c` with the tools to draw on it: `t` along the line, `v` behind it. */
export function streetLine(b: BuildingTools, a: P2, c: P2) {
  const {G, L, at} = edgeFrame([a, c, [a[0], a[1] + 1]], 0), P = frontFrame(W(a), W(c)).G, fr = (p: P2, q: P2) => G.fr(at(...p), at(...q));
  return {L, P, F: fr([0, 0], [L, 0]), fr, at, body: (ring: P2[], y0: number, y1: number, c2: Col, lights: Record<number, Light[]> = {}, roof: Col = 'slate') => tier(b, G, ring.map(p => at(...p)), y0, y1, c2, lights, roof),
    box: (t0: number, t1: number, v0: number, v1: number): P2[] => [[t0, v0], [t1, v0], [t1, v1], [t0, v1]]};
}
type Line = ReturnType<typeof streetLine>;

/** One brick house of the row over t0..t1: the slit with its balconies on the left, broad windows on the right. `open`: an arcade below, else a brick ground floor. */
function house(b: BuildingTools, s: Line, t0: number, t1: number, depth: number, open: boolean, ground: Light[] = []) {
  const m = t0 + 1.05, w = t1 - m, ring: P2[] = [[t0, 1.1], [m, 1.1], [m, 0], [t1, 0], [t1, depth], [t0, depth]], rows = open ? ROWS.slice(1) : ROWS, foot = open ? 4.15 : -9, y1 = EAVE;
  const five = (y: number): Light => span(0.12, w - 0.22, y, 1.65, {frame: 'greyBrick', at: [w * 0.24, w * 0.47, w * 0.7], edge: 0.08});
  s.body(ring, foot, y1, 'brick', {0: rows.map(y => span(0.12, 0.93, y - 0.45, 2.0, {frame: 'greyBrick', edge: 0.07})), 2: [...rows.map(five), ...ground]});
  for (const y of rows) { slab(b, s.F.f, m + w / 2, y + 1.68, w - 0.03, 0.17, 0.07, 'stone', -0.01); if (y > 3) balcony(b, s.F, t0 + 0.06, 0.95, 1.6, y - 0.42, {o0: -1.04, slab: 'sandstone', slabT: 0.36, railH: 1.0, steps: 4, rLeft: 0.46, rRight: 0.46, rail: 'ochre'}); }
  s.body(s.box(t0 - 0.12, t0 + 0.05, 0.02, 1.2), open ? 4.15 : -9, y1 - 0.02, 'brick');
  slab(b, s.F.f, (t0 + t1) / 2, y1 + 0.02, t1 - t0 - 0.04, 0.3, 0.6, 'greyBrick', -0.7);
  if (!open) return;
  s.body(s.box(t0 + 0.02, t1 - 0.02, 2.6, depth), -9, 4.12, 'brick', {0: [span(0.35, 1.45, 0.1, 2.9, {frame: 'greyBrick', bars: [2.2]}), span(1.75, t1 - t0 - 0.35, 0.5, 2.6, {frame: 'greyBrick', cols: 3, bars: [1.9], shop: true})]});
  slab(b, s.F.f, m + w / 2, 3.05, w - 0.1, 1.06, 0.14, 'greyBrick', -0.2); slab(b, s.F.f, m + w / 2, 3.25, w * 0.72, 0.42, 0.06, 'stone', -0.02);
  for (const t of [t0 + 0.1, t1 - 0.18]) s.body(s.box(t - 0.17, t + 0.17, -0.01, 0.4), -9, 4.13, 'concrete');
}
/** The blue glass stair between two houses, set back, with its door under a blue canopy and the hoisting beam over it. */
function stairs(b: BuildingTools, s: Line, t0: number, t1: number, depth: number) {
  const w = t1 - t0, F = s.fr([t0, 0.95], [t1, 0.95]);
  s.body(s.box(t0 - 0.02, t1 + 0.02, 0.95, depth), -9, EAVE - 0.03, 'blue', {0: [3.75, 6.55, 9.4].flatMap(y => [span(0.2, w * 0.52, y, 2.2, {frame: 'blue', cols: 2, bars: [0.75]}), span(w * 0.6, w - 0.2, y, 2.2, {frame: 'blue', cols: 2, bars: [1.45]})]).concat([span(0.3, w - 0.3, 0.06, 2.6, {frame: 'bronze', back: 'bronze', cols: 2, bars: [2.1]})])});
  slab(b, F.f, w / 2, 2.95, w - 0.1, 0.32, 0.9, 'blue', -0.02); for (const y of [6.1, 8.95]) slab(b, F.f, w / 2, y, w - 0.1, 0.24, 0.14, 'pink', -0.01);
  const t = (t0 + t1) / 2 + 0.25; extrude(b, s.P, [[1.0, 11.9], [1.0, 12.25], [-2.0, 14.7], [-2.15, 14.4]], 'u', t - 0.12, t + 0.12, 'greyBrick');
}
/** The blue attic over the whole row, one light after another. */
function attic(b: BuildingTools, s: Line, t0: number, t1: number, depth: number) {
  const w = t1 - t0, n = Math.round(w / 4.7);
  s.body(s.box(t0, t1, 0.75, depth), EAVE - 0.08, ATTIC - 0.3, 'blue', {0: Array.from({length: n}, (_, i) => span(i * w / n + 0.2, (i + 1) * w / n - 0.2, 13.45, 1.45, {frame: 'blue', cols: 5, edge: 0.07})), 2: Array.from({length: n}, (_, i) => span(i * w / n + 0.4, (i + 1) * w / n - 0.4, 13.45, 1.45, {frame: 'blue', cols: 3}))});
  s.body(s.box(t0 - 0.02, t1 + 0.02, 0.45, depth + 0.06), ATTIC - 0.28, ATTIC, 'pink', {}, 'slate');
}
/** Windows of a yard side nobody walks along. */
export const yard = (L: number, ys: number[]): Light[] => ys.flatMap(y => Array.from({length: Math.max(1, Math.floor(L / 3.4))}, (_, i, n = Math.max(1, Math.floor(L / 3.4))) => span((i + 0.5) * L / n - 0.85, (i + 0.5) * L / n + 0.85, y, 1.55, {frame: 'greyBrick', cols: 2})));

export function buildAntoniesBlauw(tools: BuildingTools) {
  const b = up(tools, 0.13, 0.58), O: P2 = [-2151.977, 498.211], w0 = (p: number, q: number): P2 => [p - O[0], q - O[1]], s = streetLine(b, w0(-2143.9, 477.3), w0(-2148.6, 530.3)), D = 12.0;

  for (const [p, q] of [[19.15, 23.8], [23.92, 28.5], [31.25, 35.8], [35.92, 40.55], [43.35, 48.2]]) house(b, s, p, q, D, true);
  stairs(b, s, 28.55, 31.2, D); stairs(b, s, 40.6, 43.3, D); attic(b, s, 19.1, 48.3, D - 0.05);
  // the old bell gable at the north end, with its cream shop front
  const g = 50.85, gw = (t: number, y: number, h: number): Light => span(t - 48.5 - 0.5, t - 48.5 + 0.5, y, h, {...old, bars: [h - 0.7]});
  s.body([[48.5, 0], [53.2, 0], [57.0, 8.0], [48.5, 9.5]], -9, 11.6, 'red', {0: [...[49.35, 50.85, 52.35].flatMap(t => [gw(t, 4.35, 1.95), gw(t, 7.35, 1.85)]), gw(g, 9.9, 1.6), span(0.3, 1.45, 0.1, 3.0, {frame: 'stone', back: 'greyBrick', bars: [2.2]}), span(1.75, 4.4, 0.45, 2.75, {frame: 'stone', cols: 3, bars: [1.9], shop: true})], 1: yard(8.8, [4.4, 7.4])}, 'slate');
  slab(b, s.F.f, g, 3.55, 4.6, 0.38, 0.22, 'stone', -0.01);
  const bell: P2[] = [[2.32, 0], [2.32, 0.55], [1.75, 0.95], [1.25, 1.75], [1.0, 2.6], [0.95, 3.1]];
  for (let i = 0; i + 1 < bell.length; i++) { const [[p, y0], [q, y1]] = [bell[i], bell[i + 1]]; if (y1 - y0 > 0.01) extrude(b, s.P, [[g - p, 11.58 + y0], [g + p, 11.58 + y0], [g + q, 11.58 + y1], [g - q, 11.58 + y1]], 'v', 0, 0.35, 'red'); for (const k of [-1, 1]) if (p !== q) extrude(b, s.P, [[g + k * (p + 0.06), 11.6 + y0], [g + k * (p - 0.12), 11.6 + y0], [g + k * (q - 0.12), 11.6 + y1], [g + k * (q + 0.06), 11.6 + y1]], 'v', -0.07, 0.36, 'stone'); }
  extrude(b, s.P, [[g - 1.05, 14.66], [g + 1.05, 14.66], ...arc(g, 14.7, 0.95, 0, 180, 6, 0.7)], 'v', -0.1, 0.4, 'stone'); slab(b, s.F.f, g, 13.9, 0.16, 0.24, 1.1, 'greyBrick', -0.2);
  extrude(b, s.P, [[g - 0.42, 12.4], [g + 0.42, 12.4], [g + 0.42, 13.3], [g - 0.42, 13.3]], 'v', -0.05, 0.05, 'stone'); for (const k of [-1, 1]) extrude(b, s.P, disc(g + k * 1.5, 10.8, 0.36, 10, 0.5), 'v', -0.07, 0.05, 'stone');
  pitched(b, s.P, [48.6, 53.1, 0.36, 7.6], 11.64, {kind: 'pitched', ridge: 14.3, c: 'slate', across: true, over: 0.02}, 'red');

  // the blue house on the corner: yellow bands, green pipes, a tall bay at its north end
  const FL = [4.75, 7.5, 10.25, 13.0], bays = [[0.15, 2.7], [3.05, 5.1], [5.45, 7.5], [7.85, 9.9]], grid = (t0: number, t1: number, n = 3): Light[] => FL.map(y => span(t0 + 0.1, t1 - 0.1, y + 0.3, 2.05, {frame: 'blue', cols: n, bars: [0.6, 1.6], edge: 0.07}));
  const S1: P2 = [2.9, 6.4], S0: P2 = [-0.2, 0.2], sl = Math.hypot(3.1, 6.2), ring: P2[] = [S0, [13.1, 0], [14.7, 1.1], [15.3, 4.2], [15.3, 9.2], [5.6, 9.5], S1];
  const shop = (t: number, w = 1.3): Light[] => [span(t, t + w, 2.42, 1.3, {frame: 'ochre', edge: 0.13})];
  s.body(ring, -9, 2.32, 'bronze', {0: [1.3, 3.65, 6.0, 8.3].map(t => span(t + 0.85, t + 1.25, 0.06, 2.1, {frame: 'ochre', back: 'ochre'})).concat([span(10.9, 12.8, 0.06, 2.15, {frame: 'greyBrick', cols: 2})]), 5: [span(0.6, 3.5, 0.05, 2.1, {frame: 'greyBrick', back: 'greyBrick', depth: 1.4})], 6: [span(0.5, 1.5, 0.5, 1.7, {frame: 'ochre', edge: 0.12}), span(2.3, 3.7, 0.1, 2.15, {frame: 'ochre', edge: 0.12}), span(4.6, 6.3, 0.5, 1.7, {frame: 'ochre', cols: 2, edge: 0.12})]});
  s.body(ring, 2.32, 4.2, 'greyBrick', {0: [1.2, 3.55, 5.9, 8.2, 10.6].flatMap(t => shop(t)), 6: [...shop(0.5, 1.0), ...shop(2.3, 1.4), ...shop(4.6, 1.7)]});
  s.body(ring, 4.2, ATTIC - 0.28, 'blue', {0: [...bays.flatMap(([p, q]) => grid(p + 0.2, q + 0.2)), ...grid(10.5, 13.05, 2).slice(0, 1)], 1: grid(0.05, 1.85, 2), 2: grid(0.1, 3.05), 5: grid(0.4, 3.7), 6: [[0.25, 2.1], [2.5, 4.3], [4.7, 6.7]].flatMap(([p, q]) => grid(p, q))});
  const faces: [P2, P2, number][] = [[S0, [13.1, 0], 0], [[13.1, 0], [14.7, 1.1], 1], [[14.7, 1.1], [15.3, 4.2], 1], [S1, S0, 0]];
  for (const [p, q, from] of faces) { const F = s.fr(p, q); for (const [i, y] of [4.22, ...FL.slice(1).map(v => v - 0.14), ATTIC - 0.5].entries()) if (i >= from) slab(b, F.f, F.len / 2, y, F.len - 0.02, i ? 0.2 : 0.5, 0.08, 'ochre', -0.01); }
  const gp = (F: ReturnType<Line['fr']>, t: number) => { const f = F.f; slab(b, f, t, 4.3, 0.2, 12.1, 0.3, 'green', -0.01); };
  for (const t of [2.95, 5.38, 7.78, 10.2]) gp(s.F, t); const SF = s.fr(S1, S0); for (const t of [2.3, 4.5]) gp(SF, t); gp(SF, sl - 0.12);
  s.body([[-0.05, 0.35], [13.0, 0.12], [14.6, 1.2], [15.2, 4.2], [15.2, 9.1], [5.6, 9.4], [3.0, 6.4]].map(p => p as P2), ATTIC - 0.3, ATTIC, 'pink', {}, 'slate');
  const bay: P2[] = [[10.35, -0.55], [12.6, -0.55], [13.3, 0.35], [13.3, 1.2], [10.35, 1.2]];
  s.body(bay, 7.3, 16.6, 'blue', {0: FL.slice(1).map(y => span(0.12, 2.13, y + 0.25, 2.2, {frame: 'blue', cols: 2, bars: [0.65]})).concat([span(0.12, 2.13, 15.75, 0.6, {frame: 'blue', cols: 2})]), 1: FL.slice(1).map(y => span(0.1, 1.04, y + 0.25, 2.2, {frame: 'blue', bars: [0.65]}))});
  { const F = s.fr(bay[0], bay[1]); for (const y of [7.3, 10.1, 12.85, 15.5]) { slab(b, F.f, 1.12, y, 2.2, 0.2, 0.07, 'ochre', -0.01); const E = s.fr(bay[1], bay[2]); slab(b, E.f, 0.57, y, 1.1, 0.2, 0.07, 'ochre', -0.01); } s.body([[10.25, -0.75], [12.7, -0.75], [13.5, 0.3], [13.5, 1.2], [10.25, 1.2]], 16.62, 16.85, 'pink', {}, 'slate'); gp(F, 2.2); }
  balcony(b, s.F, 10.7, 2.3, 0.75, 4.75, {slab: 'sandstone', slabT: 0.25, railH: 1.0, rail: 'ochre'}); extrude(b, s.P, [[1.0, 15.4], [1.0, 15.75], [-2.0, 18.2], [-2.15, 17.9]], 'u', 11.3, 11.54, 'greyBrick');
  slab(b, SF.f, 5.5, 3.95, 1.9, 0.22, 1.1, 'ochre', -0.02);

  // brick walls round the little court, with the way through behind it
  s.body([[5.5, 9.3], [15.25, 4.3], [18.95, 3.4], [19.4, 11.9], [23.4, 12.1], [24.3, 14], [22, 20], [12, 17]], -9, 14.0, 'brick', {1: [2.4, 5.2, 8.0, 10.85].map(y => span(0.5, 3.2, y, 1.6, {frame: 'greyBrick', cols: 3})), 3: yard(4, [5.2, 8.0, 10.85]), 4: []});
  // the Nieuwe Hoogstraat side: three old fronts and a brick corner with a glass bay
  const n = streetLine(b, w0(-2174.0, 490.0), w0(-2154.3, 481.2)), ow = (t0: number, t: number, wd: number, y: number, h: number): Light => span(t - t0 - wd / 2, t - t0 + wd / 2, y, h, {...old, bars: [h - 0.7]});
  const front = (t0: number, t1: number, H: number, c: Col, ts: number[], wd: number, rows: P2[], extra: Light[] = []) => n.body(n.box(t0, t1, 0, 8.6), -9, H, c, {0: [...ts.flatMap(t => rows.map(([y, h]) => ow(t0, t, wd, y, h))), ...extra], 2: yard(t1 - t0, [4.8, 7.6])});
  const cream = (t0: number, t1: number, y: number): Light[] => [span(0.3, 1.25, 0.1, y - 0.5, {frame: 'stone', back: 'greyBrick', bars: [y - 1.3]}), span(1.55, t1 - t0 - 0.35, 0.4, y - 0.8, {frame: 'stone', cols: 3, bars: [y - 1.6], shop: true})];
  front(0.02, 5.45, 11.7, 'red', [1.1, 2.75, 4.4], 0.95, [[4.6, 1.9], [7.4, 1.85]], cream(0, 5.4, 3.7)); slab(b, n.F.f, 2.73, 3.65, 5.3, 0.4, 0.25, 'stone', -0.01); slab(b, n.F.f, 2.73, 10.2, 5.4, 1.2, 0.12, 'stone', -0.01); slab(b, n.F.f, 2.73, 11.38, 5.42, 0.34, 0.5, 'stone', -0.03);
  pitched(b, n.P, [0.05, 5.42, 0.02, 8.5], 11.74, {kind: 'pitched', ridge: 13.6, c: 'slate', over: 0.02, run: 1.6, hipL: 0.1, hipR: 0.1}, 'red'); n.body(n.box(1.9, 3.55, -0.05, 1.8), 11.72, 13.35, 'stone', {0: [span(0.35, 1.3, 11.95, 1.2, {frame: 'greyBrick'})]}); extrude(b, n.P, [[1.75, 13.37], [3.7, 13.37], ...arc(2.725, 13.4, 0.9, 0, 180, 6, 0.55)], 'v', -0.15, 0.6, 'stone');
  front(5.5, 9.97, 11.5, 'brick', [6.4, 7.75, 9.1], 0.92, [[3.9, 2.0], [6.5, 1.9], [9.2, 1.8]], cream(5.5, 9.97, 3.4)); slab(b, n.F.f, 7.74, 3.3, 4.3, 0.36, 0.22, 'stone', -0.01);
  { const c = 7.74; for (const k of [-1, 1]) { extrude(b, n.P, [[c + k * 1.0, 11.52], [c + k * 2.2, 11.52], [c + k * 2.2, 12.2], [c + k * 1.75, 13.0], [c + k * 1.0, 13.3]], 'v', 0, 0.35, 'stone'); slab(b, n.F.f, c + k * 0.93, 11.5, 0.3, 2.85, 0.1, 'stone', -0.02); }
    n.body(n.box(c - 1.02, c + 1.02, -0.02, 2.0), 11.45, 14.35, 'brick', {0: [span(0.55, 1.49, 11.95, 1.35, {...old})]}); extrude(b, n.P, [[c - 1.25, 14.36], [c + 1.25, 14.36], [c + 1.25, 14.55], ...arc(c, 14.6, 1.05, 0, 180, 6, 0.55), [c - 1.25, 14.55]], 'v', -0.18, 0.5, 'stone'); slab(b, n.F.f, c, 13.75, 0.15, 0.22, 1.1, 'greyBrick', -0.3); }
  pitched(b, n.P, [5.55, 9.92, 0.36, 8.5], 11.54, {kind: 'pitched', ridge: 14.3, c: 'slate', across: true, over: 0.02}, 'brick');
  front(10.02, 14.85, 13.7, 'red', [11.05, 12.45, 13.85], 1.0, [[4.75, 1.95], [7.65, 1.8], [10.5, 1.85]], cream(10, 14.85, 4.0)); slab(b, n.F.f, 12.43, 13.55, 4.8, 0.4, 0.55, 'stone', -0.03); slab(b, n.F.f, 12.43, 3.95, 4.7, 0.4, 0.22, 'stone', -0.01);
  n.body(n.box(14.9, 21.5, 0, 8.6), -9, 4.2, 'stone', {0: [span(0.35, 1.6, 0.6, 2.7, {frame: 'stone', cols: 2, bars: [1.9], shop: true}), span(2.0, 3.6, 0.6, 2.7, {frame: 'stone', cols: 2, bars: [1.9], shop: true}), span(4.4, 5.6, 0.1, 2.6, {frame: 'greyBrick'})]});
  const cf = [6.0, 9.0]; n.body(n.box(14.9, 21.5, 0, 8.6), 4.2, 11.6, 'brick', {0: cf.map(y => span(0.3, 4.1, y, 1.5, {frame: 'greyBrick', cols: 5})), 1: cf.map(y => span(1, 4, y, 1.5, {frame: 'greyBrick', cols: 3}))});
  for (const y of [5.75, 7.6, 8.75, 10.6]) slab(b, n.F.f, 17.0, y, 4.1, 0.16, 0.07, 'stone', -0.01);
  n.body(n.box(19.3, 21.4, -0.6, 0.3), 4.6, 11.9, 'pink', {0: [5.3, 8.4].map(y => span(0.12, 1.98, y, 2.3, {frame: 'greyBrick', cols: 2, bars: [0.8]}))});
  n.body(n.box(14.95, 21.45, 1.3, 8.5), 11.55, 14.1, 'brick', {0: [span(0.4, 6.1, 11.95, 1.75, {frame: 'greyBrick', cols: 6})]}); n.body(n.box(14.9, 21.6, 0.7, 8.62), 14.12, 14.4, 'greyBrick', {}, 'slate');
  // the lower back of the row
  s.body([[30.3, 11.95], [48.4, 11.95], [57.6, 8.8], [59.5, 12.1], [37, 24.4], [33.1, 20]], -9, 4.7, 'brick', {3: yard(25, [1.6])}); s.body(s.box(32.5, 48.2, 11.9, 15.4), 4.65, 10.35, 'brick', {2: yard(15.7, [5.2, 8.0])});
}

export function buildAntoniesNoord(tools: BuildingTools) {
  const b = up(tools, 0.13, 0.62), O: P2 = [-2154.71, 552.072], w0 = (p: number, q: number): P2 => [p - O[0], q - O[1]], s = streetLine(b, w0(-2148.8, 532.4), w0(-2151.3, 569.8)), D = 13.6;
  const grille = span(0.35, 3.3, 0.35, 1.3, {frame: 'greyBrick', back: 'greyBrick', cols: 3}), door = (w: number): Light[] => [span(0.35, w - 0.5, 0.1, 2.1, {frame: 'stone', cols: 4, edge: 0.08})];
  for (const [i, [p, q]] of [[6.15, 11.0], [13.5, 18.65], [18.78, 23.35], [27.05, 31.0], [31.12, 35.2]].entries()) house(b, s, p, q, D, false, i === 0 || i === 1 ? [grille] : door(q - p - 1.05));
  stairs(b, s, 11.05, 13.45, D); stairs(b, s, 23.4, 27.0, D); attic(b, s, 6.0, 35.25, D - 0.05);
  // the old gable at the south end: three broad windows on each floor and a cream shop front
  const c = 2.85, gw = (t: number, y: number, h: number): Light => span(t - 0.62, t + 0.62, y, h, {...old, cols: 2, bars: [h - 0.75]}), rows: P2[] = [[5.0, 2.2], [8.0, 2.0], [10.75, 1.8]];
  s.body(s.box(0.02, 5.75, 0, 9.5), -9, 13.0, 'red', {0: [...[1.0, 2.85, 4.7].flatMap(t => rows.map(([y, h]) => gw(t, y, h))), span(0.35, 3.2, 0.6, 3.0, {frame: 'stone', cols: 3, bars: [2.1], shop: true}), span(3.75, 5.35, 0.2, 3.4, {frame: 'stone', cols: 2, bars: [2.4], shop: true})], 3: yard(9.5, [5, 8]), 2: yard(5.7, [5, 8, 10.8])});
  s.body(s.box(5.7, 6.08, 1.0, 9.6), -9, EAVE - 0.06, 'brick');
  slab(b, s.F.f, c, 3.85, 5.6, 0.62, 0.2, 'stone', -0.01); for (const t of [0.18, 3.48, 5.55]) slab(b, s.F.f, t, 0, 0.24, 3.85, 0.12, 'stone', -0.01);
  const neck: P2[] = [[2.82, 0], [2.7, 0.5], [2.05, 0.8], [1.5, 1.4], [1.2, 2.2], [1.12, 2.7]];
  for (let i = 0; i + 1 < neck.length; i++) { const [[p, y0], [q, y1]] = [neck[i], neck[i + 1]]; extrude(b, s.P, [[c - p, 12.98 + y0], [c + p, 12.98 + y0], [c + q, 12.98 + y1], [c - q, 12.98 + y1]], 'v', 0, 0.35, 'red'); for (const k of [-1, 1]) extrude(b, s.P, [[c + k * (p + 0.06), 13 + y0], [c + k * (p - 0.14), 13 + y0], [c + k * (q - 0.14), 13 + y1], [c + k * (q + 0.06), 13 + y1]], 'v', -0.07, 0.36, 'stone'); }
  extrude(b, s.P, [[c - 1.2, 15.66], [c + 1.2, 15.66], ...arc(c, 15.7, 1.05, 0, 180, 6, 0.75)], 'v', -0.1, 0.4, 'stone'); extrude(b, s.P, [[c - 0.5, 13.45], [c + 0.5, 13.45], [c + 0.5, 14.4], [c - 0.5, 14.4]], 'v', -0.05, 0.05, 'stone'); slab(b, s.F.f, c, 14.8, 0.16, 0.24, 1.2, 'greyBrick', -0.2);
  pitched(b, s.P, [0.1, 5.65, 0.36, 9.4], 13.04, {kind: 'pitched', ridge: 15.6, c: 'slate', across: true, over: 0.02}, 'red');
  // the pale glass tower on the north corner
  const T = s.box(35.3, 37.45, -0.5, 6.7), fl = [4.3, 7.2, 10.1, 13.0], pane = (w: number, n: number): Light[] => fl.map(y => span(0.12, w - 0.12, y + 0.75, 2.0, {frame: 'greyBrick', cols: n}));
  s.body(s.box(35.25, 37.4, 0.05, 13.6), -9, 4.05, 'brick', {0: [span(0.5, 1.5, 1.5, 1.1, old)], 1: [span(1.0, 3.0, 1.5, 1.2, {...old, cols: 2}), span(5, 7, 1.5, 1.2, {...old, cols: 2})]});
  s.body(T, 4.05, 16.0, 'pink', {0: pane(2.15, 2), 1: [...pane(3.4, 3), ...fl.map(y => span(4.2, 6.9, y + 0.75, 2.0, {frame: 'greyBrick', cols: 3}))]}); s.body(s.box(35.0, 37.8, -0.85, 6.9), 16.03, 16.3, 'greyBrick', {}, 'slate');
  { const F = s.fr(T[0], T[1]), E = s.fr(T[1], T[2]); for (const y of fl) { slab(b, F.f, 1.075, y - 0.2, 2.13, 0.16, 0.06, 'stone', -0.01); slab(b, E.f, 3.6, y - 0.2, 7.1, 0.16, 0.06, 'stone', -0.01); } }
  s.body([[35.2, 6.72], [37.35, 6.72], [37.35, 13.5], [35.2, 13.5]], 4.0, ATTIC - 0.1, 'brick', {1: [5.2, 8.0, 10.85].flatMap(y => [span(1, 2.8, y, 1.6, {frame: 'greyBrick', cols: 2}), span(4, 5.8, y, 1.6, {frame: 'greyBrick', cols: 2})])});
  // yard wings
  s.body([[14, 13.55], [37.3, 13.55], [38.6, 7.1], [45.8, 17.8], [27.3, 25], [23.6, 18.4], [19.7, 14.4]], -9, 4.6, 'brick', {2: yard(12.9, [1.5]), 3: yard(19, [1.5])});

}
