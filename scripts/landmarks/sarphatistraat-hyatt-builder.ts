/**
 * The Hyatt Regency on the Sarphatistraat: a grid of yellow brick from 2017 whose window bays are splayed to one side and the other in turn, and west of
 * it the three old fronts it swallowed: a mansion with striped corners under a mossy roof, a warehouse with loose glass boxes stuck in its brick, and
 * a dark house with a white cornice.
 *
 * Metres read off grids over the panoramas of 31 December 2021, 19 March 2021, 23 March 2022 and 26 January 2021 (from the water), CC BY 4.0; roof
 * heights from AHN. Guessed: the yard on the west and the depth of the two green courts on the canal side.
 */
import type {BuildingTools} from './cultural-builders';
import {addPolys, slab, type Col, type FR, type P2} from './modern-front-kit';
import {archHead, disc, extrude, frontFrame, lidDormer, pitched, span, tier, type Light} from './plain-front-kit';
import {up} from './nieuwendammerdijk-dorp-builder';
import {edgeFrame} from './outline-block-kit';

const O: P2 = [-1384.351, -513.694], BAY = 3.65, ROWS: P2[] = [[0.3, 3.45], [4.05, 6.3], [6.85, 9.25], [9.85, 11.95], [12.55, 14.8]], EAVE = 15.35, KNEE = 18.7;

export function buildSarphatiHyatt(tools: BuildingTools) {
  const b = up(tools, -0.09, -0.02), A = ([[-1353.66, -492.34], [-1402.4, -508.3], [-1420.77, -514.4], [-1441.11, -521.23], [-1436.2, -535.8], [-1432.7, -546.6], [-1429.8, -554.0], [-1423.62, -546.88], [-1361.89, -526.53], [-1349.04, -506.28]] as P2[]).map(([p, q]): P2 => [p - O[0], q - O[1]]);
  const edge = (e: number) => edgeFrame(A, e), {G, L: L0, at: n} = edge(0), s = edge(7).at, W = (p: P2): P2 => [p[0], -p[1]];
  const deep = (p: P2, q: P2, floors: number[], first = 0, skip: number[] = []) => { // the bays of one wall: openings, and the splayed brick side of each
    const F: FR = G.fr(p, q), k = Math.max(1, Math.round(F.len / BAY)), d = F.len / k, ls: Light[] = [], sides: (() => void)[] = [];
    for (const r of floors) for (let i = 0; i < k; i++) {
      if (skip.includes(i) && r === 0) continue;
      const [y0, y1] = ROWS[r], t0 = i * d + 0.42, t1 = (i + 1) * d - 0.42, right = (i + r + first) % 2 === 0, w = t1 - t0;
      ls.push(span(t0, t1, y0, y1 - y0, {frame: 'greyBrick', edge: 0.07, depth: 0.6, cols: 1, at: [right ? w * 0.36 : w * 0.64]}));
      const c = right ? t1 : t0, e = right ? t1 - 0.85 : t0 + 0.85, P = frontFrame(W(p), W(q)).G;
      sides.push(() => { // a wedge of brick from the front's edge to the glass
        const X = (t: number, v: number): P2 => { const a = P.A(t, v); return [a[0], -a[1]]; }, ring: P2[] = right ? [X(e, 0.52), X(c + 0.03, 0.06), X(c + 0.03, 0.52)] : [X(c - 0.03, 0.06), X(e, 0.52), X(c - 0.03, 0.52)];
        tier(b, G, ring, y0 + 0.02, y1 - 0.02, 'brick', {}, 'brick');
      });
    }
    return {ls, done: () => { sides.forEach(f => f()); for (const r of floors) slab(b, F.f, F.len / 2, ROWS[r][1] + 0.04, F.len - 0.04, r === 4 ? 0.5 : 0.48, 0.058, 'brick', 0.002); }};
  };
  const wing = (ring: P2[], y0: number, y1: number, floors: number[], walls: number[], skip: Record<number, number[]> = {}) => { const ws = walls.map(e => [e, deep(ring[e], ring[(e + 1) % ring.length], floors, e, skip[e])] as const); tier(b, G, ring, y0, y1, 'brick', Object.fromEntries(ws.map(([e, w]) => [e, w.ls])), 'slate'); for (const [, w] of ws) w.done(); };
  const back = n(L0, 14.6), west = s(0, 18.6);
  wing([A[7], A[8], A[9], A[0], A[1], back, west], -9, 6.55, [0, 1], [0, 1, 2, 3], {3: [9, 10, 11]});
  const bar = [A[9], A[0], A[1], back], w1 = [s(0, 0), s(13, 0), s(13, 18.9), s(0, 18.9)], w2 = [s(24, 0), s(41.5, 0), s(41.5, 18.9), s(24, 18.9)], w3 = [s(50.5, 0), A[8], A[9], s(50.5, 18.9)] as P2[];
  wing(bar, 6.55, EAVE, [2, 3, 4], [0, 1]); wing(w1, 6.55, EAVE, [2, 3, 4], [0]); wing(w2, 6.55, EAVE, [2, 3, 4], [0]); wing(w3, 6.55, EAVE, [2, 3, 4], [0, 1]);
  // green tiles on the sides of the two courts
  for (const [p, q] of [[s(13, 0.3), s(13, 18.2)], [s(24, 18.2), s(24, 0.3)], [s(41.5, 0.3), s(41.5, 18.2)], [s(50.5, 18.2), s(50.5, 0.3)]] as [P2, P2][]) { const f = G.fr(p, q); slab(b, f.f, f.len / 2, 6.6, f.len, EAVE - 6.7, 0.05, 'green', 0); for (let i = 0; i < 4; i++) for (const y of [7.4, 10.4, 13.0]) slab(b, f.f, 2.5 + i * 4.2, y, 1.3, 1.7, 0.09, 'glass', 0); }
  // sloping brick roof with a skylight over every bay
  const lid = (p: P2, q: P2, depth: number, sky: boolean, o: {l?: number; r?: number} = {}) => { const {G: P, L} = frontFrame(W(p), W(q)); pitched(b, P, [0, L, 0, depth], EAVE + 0.04, {kind: 'pitched', ridge: KNEE, c: 'brick', over: 0.12, run: 2.4, hipL: o.l ?? 2.4, hipR: o.r ?? 2.4}, 'brick'); const k = Math.round(L / BAY), d = L / k; if (sky) for (let i = 1; i < k - 1; i++) { const m = (i + 0.5) * d, F = G.fr(p, q).f; const y = (v: number) => EAVE + 0.04 + (KNEE - EAVE - 0.04) * (v + 0.12) / 2.52; extrudeSky(m, F, y); } };
  const extrudeSky = (t: number, F: FR['f'], y: (v: number) => number) => { const w = 1.15, v0 = 0.55, v1 = 1.95, P3 = (dt: number, v: number, up2: number): [number, number, number] => [t + dt, y(v) + up2, -v]; const quad = [P3(-w, v0, 0.09), P3(w, v0, 0.09), P3(w, v1, 0.09), P3(-w, v1, 0.09)]; sheet(b, F, quad, 0.16, 'greyBrick'); sheet(b, F, [P3(-w + 0.09, v0 + 0.08, 0.2), P3(w - 0.09, v0 + 0.08, 0.2), P3(w - 0.09, v1 - 0.08, 0.2), P3(-w + 0.09, v1 - 0.08, 0.2)], 0.03, 'glass'); };
  lid(A[0], A[1], 14.6, true); lid(w1[0], w1[1], 20, true); lid(w2[0], w2[1], 20, true); lid(w3[0], A[8], 20, true);
  tier(b, G, [n(8, 5), n(46, 5), n(46, 11.5), n(8, 11.5)] as P2[], KNEE - 0.1, 20.4, 'greyBrick', {}, 'slate');
  // dark canopies over the two entrances
  const N = edge(0).F, E9 = edge(9).F; slab(b, N.f, 38.3, 3.62, 10.9, 0.5, 2.178, 'greyBrick', 0.002); for (const t of [34.2, 38.3, 42.4]) slab(b, N.f, t, 0.05, 1.8, 3.2, 0.048, 'glass', 0.002); slab(b, E9.f, 7.35, 3.62, 3.4, 0.42, 1.178, 'greyBrick', 0.002);

  // the mansion: striped corners, a white middle with an arched door, dormers, and a mossy upper roof
  const M = edge(1), m = M.at, FM = M.F, PM = frontFrame(W(A[1]), W(A[2])).G, w = (t: number, y: number, h: number): Light => span(t - 0.62, t + 0.62, y, h, {frame: 'stone', edge: 0.08, cols: 2, bars: [h - 0.75], sill: 'stone'}), xs = [4.4, 6.75, 13.1, 15.4];
  tier(b, G, [m(0.02, 0), m(M.L, 0), m(M.L, 10.5), m(0.02, 10.5)], -9, 10.7, 'red', {0: [...xs.flatMap(t => [w(t, 1.5, 2.85), w(t, 6.0, 2.65)]), span(9.15, 10.65, 6.0, 2.65, {frame: 'stone', cols: 2, bars: [1.9], edge: 0.08}), span(9.15, 10.65, 0.3, 4.2, {frame: 'greyBrick', cols: 2, bars: [2.5], depth: 0.35}), w(18.1, 6.0, 2.65)]}, 'slate');
  for (const t of xs) for (const y of [4.35, 8.65]) archHead(b, FM, t, 1.24, y, 0.2, 'red', 0.012);
  archHead(b, FM, 9.9, 1.5, 4.5, 0.7, 'stone', 0.012);
  slab(b, FM.f, 8.62, 0, 1.0, 5.1, 0.108, 'stone', 0.002); slab(b, FM.f, 11.18, 0, 1.0, 5.1, 0.108, 'stone', 0.002); slab(b, FM.f, 9.9, 4.55, 1.56, 0.55, 0.108, 'stone', 0.002); slab(b, FM.f, M.L / 2, 5.1, M.L - 0.06, 0.3, 0.148, 'stone', 0.002);
  for (const t of [8.95, 10.85]) slab(b, FM.f, t, 5.8, 0.3, 3.15, 0.078, 'stone', 0.002); slab(b, FM.f, 9.9, 8.7, 1.6, 0.26, 0.078, 'stone', 0.002);
  for (const t of [1.25, 2.35, 17.1, 18.95]) for (let y = 0.9; y < 9.1; y += 0.62) if (y < 4.8 || y > 5.4) slab(b, FM.f, t, y, t > 18 ? 0.55 : 0.75, 0.3, 0.048, 'stone', 0.002);
  slab(b, FM.f, M.L / 2, 9.35, M.L - 0.06, 0.9, 0.108, 'stone', 0.002); slab(b, FM.f, M.L / 2, 10.3, M.L - 0.06, 0.4, 0.478, 'stone', 0.002); slab(b, FM.f, M.L / 2, 0, M.L - 0.06, 0.85, 0.058, 'stone', 0.002);
  pitched(b, PM, [0.05, M.L - 0.05, 0, 9], 10.76, {kind: 'pitched', ridge: 12.0, c: 'slate', over: 0.05, run: 1.6, hipL: 0.9, hipR: 0.9}, 'slate');
  for (const t of [4.4, 6.75, 9.9, 13.1, 15.4]) { lidDormer(b, PM, {t, y: 10.8, w: t === 9.9 ? 1.75 : 1.5, h: 1.27, v: -0.04, back: 1.7}); extrude(b, PM, disc(t, 12.0, t === 9.9 ? 0.85 : 0.72, 12, 0.32), 'v', -0.16, 0.5, 'stone'); }
  const moss: P2[] = [m(1.2, 2.6), m(18.4, 2.6), m(18.4, 10.4), m(1.2, 10.4)]; tier(b, G, moss, 10.8, 14.75, 'green', {0: [2.0, 5.3, 9.4, 13.2].map((t, i) => span(t - (i % 2 ? 0.7 : 0.35), t + (i % 2 ? 0.7 : 0.35), 12.3, 1.35, {frame: 'greyBrick', edge: 0.07}))}, 'green');

  // the warehouse with loose glass boxes
  const V = edge(2), v = V.at, FV = V.F, K = 12.9, boxes: [number, number, number, number][] = [[0.9, 2.7, 1.4, 3.5], [5.6, 7.2, 1.7, 3.3], [9.4, 11.3, 1.0, 2.95], [4.6, 6.1, 4.7, 6.3], [8.7, 10.1, 4.35, 5.8], [1.6, 3.1, 7.6, 9.1], [5.6, 7.05, 7.6, 9.15], [9.8, 11.2, 7.2, 8.65], [1.7, 3.2, 10.5, 12.0], [4.6, 6.1, 10.5, 12.0], [9.1, 10.5, 10.3, 11.85], [1.0, 2.3, 13.35, 14.85], [5.1, 6.6, 13.35, 14.95], [9.8, 11.3, 13.45, 15.0]];
  tier(b, G, [v(0, 0), v(K, 0), v(K, 14), v(0, 14)], -9, 16.4, 'red', {0: boxes.map(([p, q, y0, y1]) => span(p + 0.12, q - 0.12, y0 + 0.12, y1 - y0 - 0.24, {frame: 'greyBrick', edge: 0.04, depth: 0.08}))}, 'slate');
  const cage = (p: number, q: number, y0: number, y1: number, out: number, from = -0.02) => { for (const t of [p + 0.06, q - 0.06]) slab(b, FV.f, t, y0, 0.12, y1 - y0, out, 'greyBrick', from); for (const y of [y0, y1 - 0.12]) slab(b, FV.f, (p + q) / 2, y, q - p - 0.22, 0.12, out, 'greyBrick', from); };
  for (const [p, q, y0, y1] of boxes) cage(p, q, y0, y1, 0.32);
  for (const [p, q, y0] of [[1.1, 2.8, 15.5], [5.5, 7.1, 16.1], [10.3, 12.1, 15.8]] as [number, number, number][]) { const r = [v(p, -0.3), v(q, -0.3), v(q, 2.2), v(p, 2.2)] as P2[]; tier(b, G, r, y0, 17.95, 'greyBrick', {0: [span(0.2, q - p - 0.2, y0 + 0.2, 17.55 - y0, {frame: 'greyBrick', edge: 0.05})]}, 'slate'); }
  for (const t of [0.45, 3.7, 8.05, 12.45]) slab(b, FV.f, t, 6.2, 0.5, 9.0, 0.058, 'red', 0.002); slab(b, FV.f, K / 2, 15.2, K - 0.06, 0.26, 0.108, 'red', 0.002); slab(b, FV.f, K / 2, 6.35, K - 0.06, 0.2, 0.078, 'red', 0.002); slab(b, FV.f, K / 2, 16.15, K - 0.06, 0.3, 0.228, 'greyBrick', 0.002);
  pitched(b, frontFrame(W(A[2]), W(A[3])).G, [0.05, K - 0.05, 0.1, 13.9], 16.46, {kind: 'pitched', ridge: 17.6, c: 'slate', over: 0.05, run: 2.4, hipL: 0.8, hipR: 0.8}, 'slate');

  // the dark house with a white cornice
  const c = [14.3, 16.65, 19.4], dw = (t: number, y: number, h: number): Light => span(t - K - 0.62, t - K + 0.62, y, h, {frame: 'stone', edge: 0.08, cols: 1, bars: [h - 0.85], sill: 'bronze'}), DF = G.fr(v(K, 0), v(V.L, 0)), dl = V.L - K;
  tier(b, G, [v(K, 0), v(V.L, 0), v(V.L, 14), v(K, 14)], -9, 13.3, 'bronze', {0: [...c.flatMap(t => [dw(t, 6.25, 2.85), dw(t, 10.35, 2.45)]), dw(c[1], 1.8, 3.1), dw(c[2], 1.8, 3.1), span(c[0] - K - 0.65, c[0] - K + 0.65, 0.3, 4.55, {frame: 'stone', edge: 0.12, bars: [2.95], depth: 0.25}), ...[c[1], c[2]].map(t => span(t - K - 0.65, t - K + 0.65, 0.12, 0.8, {frame: 'greyBrick', cols: 2, edge: 0.06}))]}, 'slate');
  slab(b, DF.f, c[0] - K, 0.35, 1.05, 2.8, 0.05, 'greyBrick', -0.2);
  for (const t of c) for (const y of [4.9, 9.1, 12.8]) slab(b, DF.f, t - K, y + 0.02, 0.24, 0.32, 0.108, 'stone', 0.002); for (const t of c) for (const y of [6.25, 10.35]) slab(b, DF.f, t - K, y - 0.34, 1.4, 0.22, 0.088, 'bronze', 0.002);
  slab(b, DF.f, dl / 2, 13.25, dl - 0.02, 1.1, 0.128, 'stone', 0.002); slab(b, DF.f, dl / 2, 14.3, dl - 0.02, 0.4, 0.528, 'stone', 0.002);
  tier(b, G, [v(K + 0.03, 0.16), v(V.L, 0.16), v(V.L, 13.9), v(K + 0.03, 13.9)], 13.2, 14.6, 'bronze', {}, 'slate');
  const PV = frontFrame(W(A[2]), W(A[3])).G; pitched(b, PV, [K + 0.05, V.L - 0.02, 0.1, 13.8], 14.66, {kind: 'pitched', ridge: 16.9, c: 'slate', over: 0.02, run: 1.4, hipL: 0.1, hipR: 0.1}, 'slate');
  for (const t of c) lidDormer(b, PV, {t, y: 14.72, w: 1.5, h: 1.78, v: 0.03, back: 1.8}); extrude(b, PV, disc(c[1], 16.45, 0.8, 12, 0.55), 'v', -0.1, 0.6, 'stone');

  // the low yard on the west
  tier(b, G, [A[4], A[5], A[6], A[7], s(0, 16.2), v(V.L - 0.08, 13.8)] as P2[], -9, 3.95, 'red', {1: [span(1.0, 6.5, 0.2, 2.8, {frame: 'greyBrick', cols: 4})], 2: [span(2.0, 7.4, 0.2, 2.8, {frame: 'greyBrick', cols: 4})]}, 'slate');
}

/** A thin slab in a front's own metres (along, up, out): the four corners of its top face, `th` thick. */
function sheet(b: BuildingTools, F: FR['f'], q: [number, number, number][], th: number, c: Col) {
  const low = q.map(([t, y, o]): [number, number, number] => [t, y - th, o]);
  addPolys(b, F, [{pts: q}, ...q.map((p, i) => { const j = (i + 1) % 4; return {pts: [low[i], low[j], q[j], p]}; })], c);
}
