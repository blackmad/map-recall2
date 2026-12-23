/**
 * Four fronts on and behind the Sarphatistraat, each rebuilt between 1954 and 2002: a dark brick canal house with a hoisting beam, a double house
 * under two white scrolled gables, a glass front under a roof lid that sags in the middle, and a red brick house of 1954 with a railed top floor.
 *
 * Metres read off grids over the panoramas of 31 December 2021 and 19 March 2021, CC BY 4.0; roof heights from AHN. Guessed: rear walls of the
 * double house and the glass front, and the north side of the house of 1954.
 */
import type {BuildingTools} from './cultural-builders';
import {balcony, pipe, slab, type P2} from './modern-front-kit';
import {disc, extrude, frontFrame, pitched, span, tier, type Light} from './plain-front-kit';
import {up} from './nieuwendammerdijk-dorp-builder';
import {edgeFrame} from './outline-block-kit';

const local = (pts: P2[], o: P2): P2[] => pts.map(([p, q]) => [p - o[0], q - o[1]]), W = (p: P2): P2 => [p[0], -p[1]];
const sash = {frame: 'stone', edge: 0.09, sill: 'stone'} as const;
const arc = (t: number, y: number, r: number, a0: number, a1: number, n = 6, ry = r): P2[] => Array.from({length: n + 1}, (_, i): P2 => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [t + r * Math.cos(a), y + ry * Math.sin(a)]; });

export function buildSarphatiGrachtenpand(tools: BuildingTools) {
  const b = up(tools, -0.8, -0.51), ring = local([[-1579.26, -567.27], [-1586.68, -569.65], [-1581.92, -584.01], [-1574.51, -581.55]], [-1582.538, -573.614]), {G, F, L, at} = edgeFrame(ring, 0), P = frontFrame(W(ring[0]), W(ring[1])).G, D = edgeFrame(ring, 1).L, H = 15.0;
  const ts = [1.9, 4.0, 6.1], w = (t: number, y: number, h: number): Light => span(t - 0.72, t + 0.72, y, h, {...sash, cols: 2, bars: [h - 0.75]}), rear = (y: number): Light[] => [span(0.95, 2.15, y, 1.7, {...sash, bars: [1.2]}), span(5.45, 6.75, y, 1.7, {...sash, bars: [1.2]}), span(2.7, 4.75, y - 0.55, 2.35, {frame: 'greyBrick', cols: 2, depth: 0.7})];
  tier(b, G, [at(0, 0), at(L, 0), at(L, D - 1.6), at(0, D - 1.6)], -9, H, 'brick', {0: [w(1.9, 1.7, 2.5), w(4.0, 1.7, 2.5), ...ts.flatMap(t => [w(t, 5.8, 2.5), w(t, 9.45, 2.1), w(t, 12.5, 1.75)]), ...[1.9, 4.0].map(t => span(t - 0.7, t + 0.7, 0.15, 0.75, {frame: 'greyBrick', cols: 2, edge: 0.06})), span(5.4, 6.8, 0.05, 4.2, {frame: 'stone', back: 'greyBrick', edge: 0.08, bars: [2.95]})]}, 'slate');
  slab(b, F.f, 6.1, 3.15, 1.2, 0.95, 0.05, 'glass', -0.1); slab(b, F.f, L / 2, 0, L - 0.04, 0.12, 0.078, 'stone', 0.002); slab(b, F.f, 2.95, 1.05, 5.0, 0.2, 0.058, 'stone', 0.002);
  slab(b, F.f, L / 2, H - 0.06, L - 0.04, 0.5, 0.428, 'stone', 0.002); slab(b, F.f, L / 2, H - 0.4, L - 0.06, 0.3, 0.118, 'stone', 0.002);
  balcony(b, F, 3.05, 1.9, 0.35, 5.7, {slab: 'greyBrick', slabT: 0.1, railH: 0.95, rail: 'greyBrick'}); pipe(b, F, L - 0.2, 0.3, H - 0.5, 'greyBrick');
  // rear, white, with sunken balconies between the windows
  const back = [at(0, D - 1.6), at(L, D - 1.6), at(L, D), at(0, D)] as P2[], ys = [2.0, 5.2, 8.3, 11.5, 14.6];
  tier(b, G, back, -9, 17.2, 'stone', {2: ys.flatMap(rear)}, 'slate'); const B = G.fr(back[2], back[3]); for (const y of ys) balcony(b, B, 2.6, 2.25, 0.7, y - 0.55, {slab: 'stone', slabT: 0.22, railH: 0.95, rail: 'greyBrick'});
  extrude(b, frontFrame(W(back[2]), W(back[3])).G, [[0, 17.15], [L, 17.15], [L / 2, 18.85]], 'v', 0, 0.3, 'stone');
  // mansard with a tall hoisting dormer between two round windows
  pitched(b, P, [0.03, L - 0.03, 0.12, 3.4], H + 0.46, {kind: 'pitched', ridge: 17.5, c: 'slate', over: 0.02, run: 0.7, hipL: 0.12, hipR: 0.12}, 'slate');
  tier(b, G, [at(0.05, 1.2), at(L - 0.05, 1.2), at(L - 0.05, D - 1.55), at(0.05, D - 1.55)], H - 0.1, 17.1, 'slate', {}, 'slate'); pitched(b, P, [0.05, L - 0.05, 1.2, D - 0.3], 17.15, {kind: 'pitched', ridge: 18.8, c: 'slate', across: true, over: 0.05}, 'stone');
  const m = 4.0; tier(b, G, [at(m - 0.82, -0.12), at(m + 0.82, -0.12), at(m + 0.82, 2), at(m - 0.82, 2)], H + 0.4, 17.3, 'stone', {0: [span(0.32, 1.32, H + 0.6, 1.55, {frame: 'greyBrick', cols: 2})]}, 'slate');
  extrude(b, P, [[m - 1.0, 17.28], [m + 1.0, 17.28], ...arc(m, 17.4, 0.78, 0, 180, 8, 0.6)], 'v', -0.2, 0.4, 'stone'); slab(b, F.f, m, 17.75, 0.14, 0.2, 1.0, 'greyBrick', -0.4);
  for (const t of [1.85, 6.15]) { extrude(b, P, disc(t, H + 1.2, 0.62, 12), 'v', 0.0, 0.75, 'stone'); extrude(b, P, disc(t, H + 1.2, 0.45, 12), 'v', -0.04, 0.05, 'glass'); }
}

export function buildSarphatiDubbelgevel(tools: BuildingTools) {
  const b = up(tools, -0.92, -0.75), ring = local([[-1565.06, -562.44], [-1579.26, -567.27], [-1570.54, -593.52], [-1556.31, -588.79]], [-1565.056, -582.605]), {G, F, L, at} = edgeFrame(ring, 0), P = frontFrame(W(ring[0]), W(ring[1])).G, D = edgeFrame(ring, 1).L, H = 12.3;
  const left = [1.9, 4.2, 6.35], right = [9.4, 11.6, 13.8], w = (t: number, y: number, h: number): Light => span(t - 0.65, t + 0.65, y, h, {...sash, cols: 2, bars: [h - 0.7]});
  tier(b, G, ring, -9, H, 'brick', {0: [...[...left, 11.6, 13.8].map(t => w(t, 1.95, 2.4)), ...left.map(t => w(t, 5.4, 2.85)), ...[9.4, 13.8].map(t => w(t, 5.4, 2.85)), w(11.6, 5.4, 3.0), ...[...left, ...right].map(t => w(t, 9.2, 2.3)), span(8.75, 10.05, 0.1, 4.2, {frame: 'stone', back: 'stone', edge: 0.1, bars: [2.95]})],
    2: [2, 5, 9.5, 12.5].flatMap(t => [1.2, 5, 8.8].map(y => span(t - 0.6, t + 0.6, y, 2.1, {...sash, cols: 2})))}, 'slate');
  slab(b, F.f, 9.4, 3.2, 1.1, 0.95, 0.05, 'glass', -0.1); for (let i = 0; i < 6; i++) slab(b, F.f, 9.4, 0.45 + i * 0.42, 0.85, 0.08, 0.05, 'greyBrick', -0.13);
  for (const [p, q] of [[0.05, 8.6], [10.2, L - 0.05]]) slab(b, F.f, (p + q) / 2, 0, q - p, 1.85, 0.08, 'greyBrick', -0.01);
  for (const y of [5.05, 8.75]) for (const [p, q] of [[0.05, 7.45], [7.75, L - 0.05]]) slab(b, F.f, (p + q) / 2, y, q - p, 0.2, 0.07, 'sandstone', -0.01);
  for (const t of [4.2, 11.6]) { balcony(b, F, t - 1.4, 2.8, 0.75, 5.42, {slab: 'stone', slabT: 0.26, railH: 0.85, rail: 'stone'}); for (const s of [-1, 1]) slab(b, F.f, t + s * 1.05, 4.55, 0.24, 0.62, 0.5, 'stone', -0.01); }
  // white surround with a segmental hood over the right-hand balcony
  for (const s of [-1, 1]) slab(b, F.f, 11.6 + s * 0.82, 5.42, 0.3, 3.1, 0.12, 'stone', -0.01); extrude(b, P, [[10.45, 8.45], [12.75, 8.45], ...arc(11.6, 8.6, 1.15, 0, 180, 6, 0.55)], 'v', -0.16, 0.04, 'stone');
  // white bands, and the two gables: a brick stack between white scrolled wings
  slab(b, F.f, 3.75, H - 0.2, 7.4, 0.75, 0.16, 'stone', -0.02); slab(b, F.f, 11.25, H - 0.05, 7.3, 1.0, 0.16, 'stone', -0.02); slab(b, F.f, 11.25, H + 0.85, 7.4, 0.3, 0.5, 'stone', -0.02);
  const wingL = (k: number, q: P2[]): P2[] => k > 0 ? q : q.map(([t, y]): P2 => [-t, y]).reverse(), off = (q: P2[], m: number): P2[] => q.map(([t, y]) => [t + m, y]);
  for (const k of [-1, 1]) { // each wing: a low shoulder, then a hollow curve up to the stack
    const top: P2[] = [[1.25, 3.7], [1.5, 3.55], [1.75, 3.0], [2.1, 2.6], [2.6, 2.3], [3.2, 2.05], [3.62, 1.95]];
    for (let i = 0; i + 1 < top.length; i++) for (const [m, dy] of [[4.2, 0], [11.4, 0.6]] as P2[]) { const s: P2[] = [[top[i][0], 0.45 + dy], [top[i + 1][0], 0.45 + dy], [top[i + 1][0], top[i + 1][1] + dy * 0.55], [top[i][0], top[i][1] + dy * 0.55]]; extrude(b, P, off(wingL(k, s), m).map(([t, y]): P2 => [t, y + H]), 'v', 0.02, 0.36, 'stone'); }
  }
  const stack = (m: number, y0: number, y1: number, wy: number) => tier(b, G, [at(m - 1.3, -0.06), at(m + 1.3, -0.06), at(m + 1.3, 1.2), at(m - 1.3, 1.2)], y0, y1, 'brick', {0: [span(0.75, 1.85, wy, 1.85, {...sash, cols: 2, bars: [1.25]})]}, 'slate');
  stack(4.2, H + 0.4, 16.55, 12.95); slab(b, F.f, 4.2, 16.5, 2.8, 0.3, 0.22, 'stone', -0.6); for (const s of [-1, 1]) { slab(b, F.f, 4.2 + s * 1.2, 16.0, 0.42, 0.85, 0.2, 'stone', -0.4); slab(b, F.f, 4.2 + s * 1.25, 12.2, 0.42, 1.05, 0.26, 'stone', -0.02); }
  stack(11.6, H + 1.2, 16.2, 13.65); extrude(b, P, [[10.2, 16.15], [13.0, 16.15], [13.0, 16.35], ...arc(11.6, 16.4, 1.15, 0, 180, 8, 0.75), [10.2, 16.35]], 'v', -0.14, 0.5, 'stone');
  for (const [p, q] of [[0.1, 7.45], [7.6, L - 0.1]] as P2[]) pitched(b, P, [p, q, 0.45, D - 0.2], H + 0.06, {kind: 'pitched', ridge: 17.0, c: 'slate', across: true, over: 0.02}, 'brick');
}

export function buildSarphatiGolfdak(tools: BuildingTools) {
  const b = up(tools, -1.18, -0.85), ring = local([[-1700.28, -607.18], [-1706.45, -609.21], [-1701.13, -625.15], [-1695.01, -623.14]], [-1701.62, -614.813]), {G, F, L, at} = edgeFrame(ring, 0), P = frontFrame(W(ring[0]), W(ring[1])).G, D = edgeFrame(ring, 1).L;
  const glass = (y: number, h: number, i: number): Light => span(0.12, L - 0.12, y, h, {frame: 'greyBrick', edge: 0.09, at: i % 2 ? [1.2, 2.5, 3.7, 5.0] : [1.9, 2.5, 4.4, 5.1], depth: 0.14});
  tier(b, G, ring, 4.0, 15.2, 'concrete', {0: [glass(4.9, 1.85, 0), glass(7.7, 1.75, 1), glass(10.35, 1.85, 0), glass(13.1, 1.8, 1)], 2: [5.0, 7.8, 10.5].flatMap(y => [span(0.9, 2.5, y, 1.7, {...sash, cols: 2}), span(3.8, 5.4, y, 1.7, {...sash, cols: 2})])}, 'slate');
  for (const y of [4.0, 6.78, 9.48, 12.22]) { slab(b, F.f, L / 2, y, L - 0.1, 0.9, 0.12, 'concrete', -0.01); for (let i = 0; i < 16; i++) slab(b, F.f, 0.35 + i * (L - 0.7) / 15, y + 0.05, 0.12, 0.8, 0.05, 'greyBrick', 0.11); }
  balcony(b, F, 1.3, 3.0, 0.45, 4.95, {slab: 'greyBrick', slabT: 0.12, railH: 0.9, rail: 'greyBrick'});
  // shop front standing back under the first floor
  tier(b, G, [at(0.05, 0.9), at(L - 0.05, 0.9), at(L - 0.05, D - 0.05), at(0.05, D - 0.05)], -9, 4.0, 'greyBrick', {0: [span(0.2, 1.7, 0.05, 3.5, {frame: 'greyBrick', cols: 2, bars: [2.5]}), span(2.0, L - 0.3, 0.3, 3.3, {frame: 'stone', cols: 3, bars: [1.1, 2.2], shop: true, edge: 0.07})]}, 'slate');
  for (const t of [0.12, L - 0.12]) slab(b, F.f, t, 0, 0.24, 4.02, 0.9, 'concrete', -0.92);
  // the roof lid: level on top, sagging underneath
  const n = 8; for (let i = 0; i < n; i++) { const x = (k: number) => -0.1 + k * (L + 0.2) / n, y = (k: number) => 15.25 - 0.95 * Math.sin(k * Math.PI / n); extrude(b, P, [[x(i), y(i)], [x(i + 1), y(i + 1)], [x(i + 1), 15.6], [x(i), 15.6]], 'v', -0.55, 0.02, 'slate'); }
  tier(b, G, [at(0.02, 0.02), at(L - 0.02, 0.02), at(L - 0.02, 4.0), at(0.02, 4.0)], 15.15, 15.66, 'slate', {}, 'slate'); tier(b, G, [at(0.02, 3.8), at(L - 0.02, 3.8), at(L - 0.02, 13.6), at(0.02, 13.6)], 15.1, 18.0, 'concrete', {0: [span(0.6, L - 0.6, 15.95, 1.7, {frame: 'greyBrick', cols: 4})], 2: [span(0.6, L - 0.6, 15.6, 1.9, {frame: 'greyBrick', cols: 4})]}, 'slate');
}

export function buildSarphatiHuis1954(tools: BuildingTools) {
  const b = up(tools, -0.97, -0.8), ring = local([[-1520.05, -515.66], [-1513.44, -513.44], [-1518.53, -498.08], [-1525.16, -500.27]], [-1520.654, -503.974]), {G, F, L, at} = edgeFrame(ring, 0), D = 13.7, H = 11.9;
  const ts = [1.0, 3.1, 5.25], w = (t: number, y: number, h: number): Light => span(t - 0.7, t + 0.7, y, h, {...sash, bars: [h - 0.45]}), box = [at(0, 0), at(L, 0), at(L, D), at(0, D)] as P2[];
  tier(b, G, box, -9, H, 'brick', {0: [w(1.0, 0.55, 1.9), w(3.1, 0.55, 1.9), ...ts.flatMap(t => [w(t, 3.6, 1.85), w(t, 6.6, 1.85), w(t, 9.65, 1.8)]), span(4.75, 5.9, 0.05, 2.35, {frame: 'ochre', back: 'ochre', edge: 0.1}), span(5.98, 6.3, 0.05, 2.35, {frame: 'ochre', edge: 0.06})], 2: [1.6, 5.2].flatMap(t => [0.8, 3.6, 6.6, 9.5].map(y => w(t, y, 1.8)))}, 'slate');
  slab(b, F.f, 5.4, 2.55, 2.2, 0.16, 0.75, 'stone', -0.02); slab(b, F.f, L / 2, H - 0.22, L - 0.04, 0.24, 0.12, 'stone', -0.01);
  tier(b, G, [at(0.06, 1.3), at(L - 0.06, 1.3), at(L - 0.06, D - 0.1), at(0.06, D - 0.1)], H - 0.05, 14.3, 'stone', {0: [span(0.45, 2.4, H + 0.3, 1.7, {frame: 'stone', cols: 2, edge: 0.08}), span(3.0, 6.0, H + 0.3, 1.7, {frame: 'stone', cols: 3, edge: 0.08})]}, 'slate');
  tier(b, G, [at(-0.02, -0.1), at(L + 0.02, -0.1), at(L + 0.02, D), at(-0.02, D)], 14.32, 14.65, 'stone', {}, 'slate');
  for (const y of [H + 0.12, H + 0.85]) slab(b, F.f, L / 2, y, L - 0.06, 0.06, 0.06, 'stone', -0.12); for (let i = 0; i <= 26; i++) slab(b, F.f, 0.08 + i * (L - 0.16) / 26, H, 0.04, 0.9, 0.045, 'stone', -0.11);
  tier(b, G, [at(0.2, D - 0.1), at(L - 0.2, D - 0.1), at(L - 0.2, 16.1), at(0.2, 16.1)], -9, 3.3, 'stone', {2: [span(0.8, 5.6, 0.2, 2.6, {frame: 'greyBrick', cols: 4})]}, 'slate');
}
