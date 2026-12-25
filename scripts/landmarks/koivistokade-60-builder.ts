/**
 * KOIVISTOKADE 60-82 (BAG pand 0363100012252692, 2022): dark glass offices with black decks and rails that run right round the
 * building at three heights, a floor and a half of glass between the second and the third, a thin wide roof, a recessed
 * entrance on the Koivistokade and black gates along the Rigakade side. Read from straightened Gemeente Amsterdam panoramas of
 * 2021-2025 (CC BY 4.0) with 3DBAG heights; replaces a shell with blank walls. Tenants' names are left out.
 */
import type {BuildingTools} from './cultural-builders';
import type {P2} from './modern-front-kit';
import {beginParts, box, buildMass, deck, endParts, front, offset, placer, ribs, type Design, type Item} from './newbuild-kit';
import source from './koivistokade-60-footprints.json';

const N: P2 = [-844.96, 335.53], W: P2 = [-874.5, 313.1], S: P2 = [-855.9, 290.2], E: P2 = [-828.2, 310.16], RING = [N, W, S, E];
const band = (L: number, y0: number, y1: number, pane: number, bars: number[] = [], from = 0.25): Item[] => { const n = Math.max(1, Math.round((L - from * 2) / 7)), s = (L - from * 2) / n; return Array.from({length: n}, (_, k) => ({t: from + s * (k + 0.5), w: s - 0.16, y: [y0, y1], cols: Math.max(2, Math.round(s / pane)), bars})); };
const design = (ground: Item[], L: number, gates: [number, number, number][] = []): Design => ({wall: 'brick', floors: [0], cols: [], frame: 'dark', edge: 0.07, depth: 0.14, items: [
  ...ground, ...band(L, 7.75, 10.35, 1.4, [0.5]), ...band(L, 11.35, 17.5, 1.25, [0.45])],
  extra: (b, F) => { for (const [t0, t1, y] of gates) ribs(b, F, t0, t1, 0.05, y, 0.45, 0.09, 0.06, 'bronze'); }});
const range = (a: number, z: number, y0: number, y1: number, pane: number, bars: number[] = []): Item[] => band(z - a, y0, y1, pane, bars, 0.1).map(i => ({...i, t: i.t + a}));
const NW = design([...range(0.3, 16, 3, 6.6, 1.3, [0.5]), {t: 21.4, w: 5.8, y: [0.06, 6.6], kind: 'hollow', deep: 3.4, c: 'brick'}, ...range(25, 36.8, 0.15, 6.6, 1.2, [0.42])], 37.1, [[0.3, 16, 2.75]]);
const SW = design([...range(0.3, 9.6, 0.15, 6.6, 0.95), ...range(10, 29.2, 4.05, 6.6, 1.3)], 29.5, [[10, 29.2, 3.8]]);
const SE = design(range(0.3, 33.8, 4.2, 6.6, 1.3), 34.15);
const NE: Design = {wall: 'brick', floors: [0], cols: [], frame: 'dark', edge: 0.07, depth: 0.14, items: band(30.4, 13.4, 17.5, 1.25, [0.45])};

export function buildKoivistokade60(_w: number, _d: number, b: BuildingTools) {
  const at = placer(source.anchor), top = offset(RING, -1.3), F = front(at, N, W); beginParts();
  buildMass(b, at, {ring: RING, top: 18, c: 'brick', walls: [NW, SW, SE, NE]});
  const len = (r: P2[], i: number) => Math.hypot(r[i][0] - r[(i + 1) % 4][0], r[i][1] - r[(i + 1) % 4][1]);
  buildMass(b, at, {ring: top, y0: 18.4, top: 22.7, c: 'brick', walls: [0, 1, 2, 3].map(i => ({wall: 'brick', floors: [0], cols: [], frame: 'dark', edge: 0.07, depth: 0.14, items: band(len(top, i), 18.65, 22.2, 1.4, [0.72])}) as Design)});
  // decks: the first two pass over the neighbour's wall, so they stop at the north-east side
  const K = (o: number): P2[] => { const r = offset(RING, o), u: P2 = [(W[0] - N[0]) / 37.09, (W[1] - N[1]) / 37.09], q: P2 = [(S[0] - E[0]) / 34.15, (S[1] - E[1]) / 34.15], n: P2 = [-u[1], u[0]]; const out: P2 = [Math.sign(n[0] * (N[0] - S[0]) + n[1] * (N[1] - S[1])) * n[0], Math.sign(n[0] * (N[0] - S[0]) + n[1] * (N[1] - S[1])) * n[1]]; return [[N[0] + out[0] * o + u[0] * 0.1, N[1] + out[1] * o + u[1] * 0.1], r[1], r[2], [E[0] - out[0] * o + q[0] * 0.1, E[1] - out[1] * o + q[1] * 0.1]]; };
  const R = {rail: 'bars' as const, railC: 'bronze' as const, h: 1.1, step: 0.22, edges: [0, 1, 2]};
  deck(b, at, K(1.5), 6.85, 7.45, 'bronze', R); deck(b, at, K(1.7), 10.6, 11.15, 'bronze', R); deck(b, at, offset(RING, 1.5), 17.85, 18.45, 'bronze', {...R, edges: undefined}); deck(b, at, offset(RING, 1.7), 22.7, 23.45, 'bronze', {roof: 'slate'});
  // the entrance: a glass screen at the back of the recess and its light number panel; the plant room; the ledge on the Rigakade side
  box(b, F, 18.7, 24.1, 0.06, 6.4, -3.35, -3.25, 'glass'); for (const t of [18.7, 20.4, 22.2, 24]) box(b, F, t, t + 0.08, 0.06, 6.4, -3.25, -3.18, 'frame'); box(b, F, 18.7, 24.1, 2.6, 2.72, -3.25, -3.18, 'frame');
  const u = (t: number, v: number): P2 => { const a = (v: number, p: P2, q: P2): P2 => [p[0] + (q[0] - p[0]) * v, p[1] + (q[1] - p[1]) * v]; return a(v, a(t, N, W), a(t, E, S)); };
  buildMass(b, at, {ring: [u(0.43, 0.24), u(0.72, 0.24), u(0.72, 0.7), u(0.43, 0.7)], y0: 23.4, top: 26.7, c: 'concrete', roof: 'stone', walls: ['plain', 'plain', 'plain', 'plain']});
  const G = front(at, S, E); box(b, G, 0.4, 33.6, 0, 4, 0, 1.25, 'bronze'); box(b, G, 0.4, 33.6, 4, 4.12, 0, 1.35, 'concrete');
  endParts(b);
}
