/**
 * Six separate buildings on the Weteringschans: Museum Plaza (1983), a white double villa between the street and the Singelgracht (nineteenth-century
 * by its looks, 1990 in the register), two houses of 2003 and 2004 with their backs to the Lijnbaansgracht, a corner house at the Weteringplein and the transformer house in the park.
 *
 * Metres are read off grids over the panoramas of January 2019 to December 2022, CC BY 4.0, and settled on AHN's surface model for the roofs.
 * Guessed: the canal bay of Museum Plaza (scaffolding on every photo), the side walls of the villa beside its bays, the back of the corner house.
 */
import type {BuildingTools} from './cultural-builders';
import {balcony, slab, type Col, type P2} from './modern-front-kit';
import {archHead, box, disc, extrude, frontFrame, lidDormer, paint, pitched, span, tier, type Light} from './plain-front-kit';
import {up} from './nieuwendammerdijk-dorp-builder';
import {edgeFrame, outlineBlock, type Item, type Look, type Range} from './outline-block-kit';

const same = (floors: string, kind: string, ...at: Range[]): Item[] => at.map(([p, q]) => [p, q, floors, kind]);
const local = (pts: P2[], o: P2): P2[] => pts.map(([p, q]) => [p - o[0], q - o[1]]);
/** The frame of edge `e` in plan: u along the wall as seen, v into the building. */
const plan = (ring: P2[], e: number) => { const [p, q] = [ring[e], ring[(e + 1) % ring.length]]; return frontFrame([p[0], -p[1]], [q[0], -q[1]]); };
/** The outline moved inwards, `d` metres per edge. */
const inset = (ring: P2[], d: number[]): P2[] => ring.map((p, i) => {
  const n = ring.length, a = ring[(i + n - 1) % n], c = ring[(i + 1) % n], w = (s: P2, t: P2, k: number) => { const L = Math.hypot(t[0] - s[0], t[1] - s[1]), u: P2 = [(t[0] - s[0]) / L, (t[1] - s[1]) / L]; return {p: [s[0] - u[1] * k, s[1] + u[0] * k] as P2, u}; };
  const A = w(a, p, d[(i + n - 1) % n]), C = w(p, c, d[i]), cr = A.u[0] * C.u[1] - A.u[1] * C.u[0], t = ((C.p[0] - A.p[0]) * C.u[1] - (C.p[1] - A.p[1]) * C.u[0]) / cr;
  return [A.p[0] + A.u[0] * t, A.p[1] + A.u[1] * t];
});
/** A grey bay with canted sides, glazed on every floor, and a railed balcony on its lid. */
function glassBay(b: BuildingTools, ring: P2[], e: number, t0: number, t1: number, y0: number, floors: number, step = 2.95) {
  const {G, F, at} = edgeFrame(ring, e), c = 0.4, d = 0.75, pts = [at(t0, 0.02), at(t0 + c, -d), at(t1 - c, -d), at(t1, 0.02)], y1 = y0 + floors * step + 0.25, w = t1 - t0 - 2 * c, s = Math.hypot(c, d + 0.02);
  const rows = Array.from({length: floors}, (_, i) => y0 + 0.75 + i * step), o = {frame: 'greyBrick', edge: 0.07, h: step - 0.85} as const;
  tier(b, G, pts, y0, y1, 'greyBrick', {0: rows.map(y => ({...o, t: s / 2, w: s - 0.24, y})), 1: rows.map(y => ({...o, t: w / 2, w: w - 0.2, y, cols: Math.round(w / 1.1), bars: [0.55]})), 2: rows.map(y => ({...o, t: s / 2, w: s - 0.24, y}))}, 'slate');
  balcony(b, F, t0 + 0.1, t1 - t0 - 0.2, d - 0.05, y1 + 0.06, {slab: 'greyBrick', slabT: 0.12, railH: 0.95, steps: 1, rLeft: c, rRight: c, rail: 'greyBrick'});
}

export function buildWeteringschansMuseumplaza(tools: BuildingTools) {
  const b = up(tools, -0.38, -0.18), ring = local([[-3069.88, -538.69], [-3074.7, -545.95], [-3080.76, -557.3], [-3058.87, -574.8], [-3045.01, -557.65]], [-3065.146, -552.813]);
  const look: Look = {rows: [[4.05, 5.35], [6.95, 8.65], [9.85, 11.6], [12.9, 14.5]], band: 5.85, first: 6.3, H: 15.1, upper: 'brick', lower: 'brick', rail: 'greyBrick', stairFrame: 'greyBrick', door: 'greyBrick', door2: 'bronze', line: false, lintel: true};
  outlineBlock(b, {name: '171823', ring, party: [3], notches: [{e: 4, t: [0, 16.7], d: 6.6, y: [6.3, 99]}], walls: {
    0: {items: [[1.8, 4.9, '', 'K'], [5.4, 8.8, '', 'X']]},
    1: {items: [...same('123', 'p', [3.55, 4.75], [10.7, 11.9]), ...same('123', 'b', [5.8, 7.3], [7.6, 9.1]), [2.1, 5.7, '', 'X'], [9.1, 12.4, '', 'X']]},
    2: {items: [...same('3', 'p', [1.2, 3.3], [10.8, 12.5], [18, 19.7], [13.9, 15.05], [15.55, 16.7]), ...same('12', 'b', [13.25, 15], [15.5, 17.15]), ...same('123', 'p', [21.8, 22.9], [24.5, 25.85], [26.3, 27.65]), ...same('1', 'p', [5.5, 7], [7.4, 8.7]), ...same('0', 'p', [1.2, 3.4]),
      [5.7, 8.7, '', 'X'], [10.9, 14.6, '', 'X'], [15.6, 19.3, '', 'X'], [24.2, 27.9, '', 'X']]},
    4: {k: 1, o: 0, items: [...same('123', 'L-', [6.9, 8.75], [9.0, 10.85], [12.8, 14.6], [14.85, 16.55]), ...same('123', 'b', [21, 24.2], [24.8, 28]), ...same('0', 'p', [6.1, 7.2], [12.3, 13.8], [17.1, 18.4]), [17.1, 18.4, '', 'V'], [12.2, 13.7, '', 'G']]}}}, look);
  const S = edgeFrame(ring, 2).F, W = edgeFrame(ring, 1).F;
  glassBay(b, ring, 2, 0.25, 3.55, 5.85, 2); glassBay(b, ring, 2, 4.3, 8.9, 8.85, 2); glassBay(b, ring, 2, 9.6, 12.6, 5.85, 2); glassBay(b, ring, 2, 16.9, 20.1, 5.85, 2); glassBay(b, ring, 0, 4.4, 8.3, 5.85, 2); glassBay(b, ring, 1, 0.35, 2.1, 5.85, 2);
  for (const t of [10.1, 14.75, 19.2]) slab(b, S.f, t, -0.4, 0.42, 6.2, 0.3, 'concrete', -0.02);
  slab(b, W.f, 1.0, -0.4, 0.42, 6.2, 0.45, 'concrete', -0.02); slab(b, W.f, 3.4, 5.86, 3.9, 0.12, 0.1, 'concrete', -0.02); slab(b, W.f, 10.3, 5.86, 3.6, 0.12, 0.1, 'concrete', -0.02); slab(b, S.f, 25.6, 5.86, 4.1, 0.12, 0.1, 'concrete', -0.02); slab(b, S.f, 14.75, 5.72, 4.2, 0.12, 0.1, 'concrete', -0.02);
  // curved roof over the entrance
  const P = plan(ring, 2).G; for (let i = 0; i < 6; i++) { const q = (j: number, r: number): P2 => [6.7 + (j - 3) * 0.78, 3.0 + 0.62 * (1 - ((j - 3) / 3) ** 2) + r]; extrude(b, P, [q(i, 0), q(i + 1, 0), q(i + 1, 0.12), q(i, 0.12)], 'v', -1.15, 0.05, 'greyBrick'); }
  // the tower over the entrance, with its curved lid
  const g = edgeFrame(ring, 2), T: P2[] = [g.at(3.6, 0), g.at(10.2, 0), g.at(10.2, 8.5), g.at(3.6, 8.5)];
  tier(b, g.G, T, 15.1, 18.55, 'brick', {0: [span(2.2, 4.3, 15.35, 1.75, {cols: 2, frame: 'greyBrick'})]}, 'slate');
  for (let i = 0; i < 6; i++) { const q = (j: number): P2 => [3.75 + j * 1.05, 19.35 + 0.8 * (1 - ((j - 3) / 3) ** 2)]; extrude(b, P, [[q(i)[0], 18.5], [q(i + 1)[0], 18.5], q(i + 1), q(i)], 'v', 0.12, 8.3, 'greyBrick'); }
  // the top floor behind its terrace, the taller end on the canal and the round stair
  const top = inset(ring, [2.2, 2.2, 2.2, 0.06, 6.9]), lights: Record<number, Light[]> = {}; [1, 2].forEach(e => { const L = edgeFrame(top, e).L, n = Math.max(1, Math.floor(L / 2.4)); lights[e] = Array.from({length: n}, (_, i) => span((i + 0.5) * L / n - 0.85, (i + 0.5) * L / n + 0.85, 15.7, 1.6, {cols: 2, frame: 'stone'})).filter(l => e !== 2 || l.t > 9.2); });
  tier(b, g.G, top, 15.0, 17.85, 'greyBrick', lights, 'slate');
  const h = edgeFrame(ring, 4); tier(b, h.G, [h.at(16.7, 0), h.at(29.2, 0), h.at(29.2, 7.5), h.at(16.7, 7.5)], 15.1, 17.8, 'brick', {0: [span(4.4, 6.4, 15.5, 1.4, {cols: 2, frame: 'stone'}), span(8.2, 10.2, 15.5, 1.4, {cols: 2, frame: 'stone'})]}, 'slate');
  // white posts, floors and rails of the balconies over the low part
  for (const y of [6.35, 9.25, 12.2, 14.85]) for (const [p, q] of [[6.75, 11.0], [12.65, 16.65]]) { slab(b, h.F.f, (p + q) / 2, y - 0.2, q - p, 0.24, 0.16, 'concrete', -6.62); if (y < 14) slab(b, h.F.f, (p + q) / 2, y + 0.9, q - p, 0.07, 0.07, 'greyBrick', -6.5); }
  for (const t of [6.8, 8.87, 10.95, 12.7, 14.72]) slab(b, h.F.f, t, 6.2, 0.2, 8.8, 0.2, 'concrete', -6.62);
  tier(b, h.G, Array.from({length: 10}, (_, i) => h.at(5.0 - 1.25 * Math.cos(i * Math.PI / 5), 5.6 - 1.25 * Math.sin(i * Math.PI / 5))), 6.2, 15.9, 'brick', {}, 'slate');
}

export function buildWeteringschansVilla(tools: BuildingTools) {
  const b = up(tools, -0.82, -0.15), ring = local([[-3188.23, -509.11], [-3200.81, -499.25], [-3208.59, -509.18], [-3196.01, -519.04]], [-3202.5, -512.5]);
  const {G, at} = edgeFrame(ring, 0), {G: P, L} = plan(ring, 0), D = edgeFrame(ring, 1).L, H = 15.2, W = {frame: 'stone', edge: 0.1, sill: 'stone'} as const;
  const xs: Range[] = [[1.1, 2.35], [3.6, 4.9], [6.15, 7.45], [8.5, 9.8], [11.05, 12.35], [13.6, 14.85]], w = (y0: number, y1: number, bar: number, at2 = xs): Light[] => at2.map(([p, q]) => span(p, q, y0, y1 - y0, {...W, bars: [bar]}));
  const side = (y0: number, y1: number): Light[] => [span(1.5, 2.9, y0, y1 - y0, {...W, cols: 2, bars: [y1 - y0 - 0.7]}), span(D - 2.9, D - 1.5, y0, y1 - y0, {...W, cols: 2, bars: [y1 - y0 - 0.7]})];
  // rusticated foot, white street front, brick behind it
  tier(b, G, ring, -9, 5.55, 'stone', {0: [...w(2.3, 4.75, 1.6, [xs[0], xs[1], xs[4], xs[5]]), ...[xs[2], xs[3]].map(([p, q]) => span(p, q, 1.25, 3.55, {frame: 'bronze', back: 'bronze', cols: 2, bars: [2.6], depth: 0.35}))],
    1: side(1.6, 4.5), 2: [span(2.1, 3.5, 1.4, 3.0, {...W, cols: 2, bars: [2.2]}), span(12.5, 13.9, 1.4, 3.0, {...W, cols: 2, bars: [2.2]})], 3: side(1.6, 4.5)}, 'slate');
  tier(b, G, [at(0, 0), at(L, 0), at(L, 0.7), at(0, 0.7)], 5.55, H, 'stone', {0: [...w(6.3, 9.0, 1.8), ...w(10.65, 12.8, 1.4)]}, 'slate');
  tier(b, G, [at(0.03, 0.7), at(L - 0.03, 0.7), at(L - 0.03, D), at(0.03, D)], 5.55, H, 'brick', {1: [...side(6.2, 8.9), ...side(10.5, 12.7)].map(l => ({...l, t: l.t - 0.7})), 2: [6.0, 10.6].flatMap((y, i) => [span(2.1, 3.5, y, i ? 2.3 : 2.9, {...W, cols: 2, bars: [i ? 1.6 : 2.1]}), span(12.5, 13.9, y, i ? 2.3 : 2.9, {...W, cols: 2, bars: [i ? 1.6 : 2.1]})]), 3: [...side(6.2, 8.9), ...side(10.5, 12.7)]}, 'slate');
  const all = [0, 1, 2, 3].map(e => edgeFrame(ring, e));
  // ledges, quoins, and the heavy cornice on brackets
  for (const [i, {F, L: l}] of all.entries()) {
    slab(b, F.f, l / 2, 5.42, l + 0.24, 0.3, 0.14, 'stone'); slab(b, F.f, l / 2, 14.0, l + 0.1, 0.87, 0.07, 'stone'); slab(b, F.f, l / 2, 14.85, l + 1.3, 0.38, 0.65, 'stone');
    const n = Math.round(l / 1.35); for (let k = 0; k <= n; k++) slab(b, F.f, 0.2 + k * (l - 0.4) / n, 14.42, 0.2, 0.44, 0.45, 'stone');
    for (const y of [0.55, 1.1, 4.95]) slab(b, F.f, l / 2, y, l + 0.02, 0.09, 0.02, 'stone', 0.01);
    if (i) for (const t of i === 2 ? [0.36, l - 0.36] : i === 1 ? [l - 0.36] : [0.36]) slab(b, F.f, t, 5.7, 0.72, 8.4, 0.05, 'stone', -0.01);
  }
  const A = all[0].F, C = all[2].F, Pc = plan(ring, 2).G;
  slab(b, A.f, L / 2, 9.75, L + 0.1, 0.3, 0.2, 'stone'); for (const [p, q] of xs) { for (const t of [p - 0.2, q + 0.2]) slab(b, A.f, t, 6.1, 0.24, 3.65, 0.08, 'stone'); slab(b, A.f, (p + q) / 2, 12.95, 1.75, 0.2, 0.14, 'stone'); }
  for (const i of [1, 4]) { const m = (xs[i][0] + xs[i][1]) / 2; extrude(b, P, [...Array.from({length: 7}, (_, k): P2 => [m + 0.95 * Math.cos(k * Math.PI / 6), 10.05 + 0.5 * Math.sin(k * Math.PI / 6)])], 'v', -0.18, 0.05, 'stone'); }
  // steps to the two front doors
  for (let i = 0; i < 5; i++) extrude(b, P, box(5.8, 10.2, -0.5, 1.2 - i * 0.24), 'v', -0.35 * (i + 1), 0.02 - 0.35 * i, 'greyBrick');
  // the stair front on the canal: white, with arched windows two by two
  const g2 = all[2], K: P2[] = [g2.at(5.15, 0.02), g2.at(5.15, -0.45), g2.at(11.05, -0.45), g2.at(11.05, 0.02)], ar = [[2.05, 2.95], [3.7, 4.6]] as Range[];
  const kf = tier(b, g2.G, K, -9, 14.1, 'stone', {1: [...ar.map(([p, q]) => span(p, q, 1.5, 1.3, {frame: 'bronze', cols: 2, sill: 'stone'})), ...[4.1, 8.5].flatMap(y => ar.map(([p, q]) => span(p, q, y, 2.7, {frame: 'stone', sill: 'stone', bars: [1.9]}))), ...[5.2, 9.2].flatMap(y => [span(0.75, 1.0, y, 0.8, {edge: 0.04}), span(5.2, 5.45, y, 0.8, {edge: 0.04})])]}, 'slate')[1];
  for (const y of [4.1, 8.5]) { for (const [p, q] of ar) archHead(b, kf, (p + q) / 2, q - p, y + 2.7, 0.45, 'stone', -0.03); slab(b, kf.f, 3.33, y - 0.25, 3.7, 0.16, 0.16, 'stone'); for (const t of [1.75, 3.33, 4.9]) slab(b, kf.f, t, y - 0.09, 0.26, 3.0, 0.1, 'stone'); }
  slab(b, kf.f, 2.95, 12.4, 4.2, 0.35, 0.3, 'stone');
  for (const t of [2.8, 13.2]) { balcony(b, C, t - 1.0, 2.0, 0.75, 5.95, {slab: 'stone', slabT: 0.2, railH: 0.95, rail: 'greyBrick'}); slab(b, C.f, t, 9.15, 2.3, 0.28, 0.2, 'stone'); for (const s of [-1, 1]) slab(b, C.f, t + s * 0.88, 6.1, 0.3, 7.6, 0.1, 'stone', -0.01); }
  // white bays in the side walls
  for (const [e, t0] of [[1, 2.95], [3, D - 6.35]] as [number, number][]) { const s = all[e]; tier(b, s.G, [s.at(t0 + 0.3, 0.02), s.at(t0 + 0.3, -1.3), s.at(t0 + 3.1, -1.3), s.at(t0 + 3.1, 0.02)], -9, 9.6, 'stone', {1: [1.6, 6.2].map(y => span(0.35, 2.45, y, 2.7, {...W, cols: 3, bars: [2.0]}))}, 'slate'); slab(b, s.F.f, t0 + 1.7, 9.38, 3.1, 0.3, 1.45, 'stone', -0.02); }
  pitched(b, P, [0.15, L - 0.15, 0.15, D - 0.15], H, {kind: 'pitched', ridge: 18.35, c: 'slate', over: 0.05, run: 1.35, hipL: 1.35, hipR: 1.35}, 'slate');
  slab(b, A.f, L / 2, 18.2, L - 2.9, 0.22, 0.2, 'stone', -1.6); slab(b, C.f, L / 2, 18.2, L - 2.9, 0.22, 0.2, 'stone', -1.6);
  for (const t of [4.25, 11.7]) lidDormer(b, P, {t, y: H, w: 1.75, h: 2.75, v: 0.35, back: 1.6}); for (const t of [2.8, 13.2]) lidDormer(b, Pc, {t, y: H, w: 1.75, h: 2.75, v: 0.35, back: 1.6});
}

/** Black rail before a French window. */
const rail = (b: BuildingTools, F: ReturnType<typeof edgeFrame>['F'], p: number, q: number, y: number, h = 1.0) => { slab(b, F.f, (p + q) / 2, y + h - 0.06, q - p + 0.24, 0.06, 0.05, 'greyBrick', 0.1); slab(b, F.f, (p + q) / 2, y, q - p + 0.24, 0.05, 0.05, 'greyBrick', 0.1); const n = Math.round((q - p) / 0.22); for (let i = 0; i <= n; i++) slab(b, F.f, p - 0.1 + i * (q - p + 0.2) / n, y + 0.04, 0.025, h - 0.1, 0.025, 'greyBrick', 0.11); for (const t of [p - 0.1, q + 0.1]) slab(b, F.f, t, y + 0.02, 0.05, 0.05, 0.14, 'greyBrick'); };

export function buildWeteringschansHuis2004(tools: BuildingTools) {
  const b = up(tools, -0.93, -0.17), ring = local([[-2585.4, -747.79], [-2573.89, -748.62], [-2572.37, -734.67], [-2584.27, -733.8]], [-2576.204, -738.768]);
  const {G, F, L} = edgeFrame(ring, 0), N = edgeFrame(ring, 2), P = plan(ring, 0).G, Q = plan(ring, 2).G, H = 14.05, W = {frame: 'stone', edge: 0.09, sill: 'stone'} as const, fl = [4.7, 7.75, 10.75];
  const front: Light[] = [...([[0.3, 1.6], [2.3, 3.6], [7.3, 8.5], [9.15, 10.4]] as Range[]).map(([p, q]) => span(p, q, 1.3, 2.2, {...W, cols: 3, bars: [1.55]})), span(4.8, 6.0, 0.06, 3.3, {frame: 'greyBrick', depth: 0.7, cols: 3, bars: [2.3]}),
    ...fl.flatMap(y => [span(0.3, 3.5, y, 2.0, {...W, at: [0.35, 1.2, 2.0, 2.85], bars: [1.35]}), span(4.7, 6.0, y, 2.0, {...W, cols: 2, bars: [1.35]}), ...([[7.2, 8.5], [9.1, 10.4]] as Range[]).map(([p, q]) => span(p, q, y - 0.42, 2.42, {frame: 'stone', edge: 0.09, cols: 2, bars: [1.75]}))])];
  const back: Light[] = [...([[0.5, 2.5], [3.5, 5.4], [6.5, 8.2], [9.4, 11.3]] as Range[]).map(([p, q]) => span(p, q, 0.5, 2.6, {...W, cols: 3})), ...[4.4, 7.6, 10.8].flatMap((y, i) => [span(0.9, 2.3, y, 2.05, {...W, cols: 2}), span(9.7, 11.1, y, 2.05, {...W, cols: 2}), span(3.4, 5.5, y - 0.45 - i * 0.02, 2.45, {frame: 'stone', cols: 3}), span(6.4, 8.5, y - 0.45 - i * 0.02, 2.45, {frame: 'stone', cols: 3})])];
  tier(b, G, ring, -9, H, 'brick', {0: front, 2: back}, 'slate');
  // stone bands, the cornice right of the gable, the arched porch
  for (const y of [3.75, 6.95, 9.98]) slab(b, F.f, L / 2, y, L - 0.04, 0.22, 0.07, 'stone'); slab(b, F.f, L / 2, -0.4, L - 0.04, 1.5, 0.05, 'stone');
  slab(b, F.f, 7.55, 13.05, L - 3.65, 0.5, 0.06, 'stone'); slab(b, F.f, 7.55, 13.75, L - 3.65, 0.36, 0.3, 'stone');
  for (const s of [-1, 1]) extrude(b, P, [[5.4 + s * 0.68, -0.4], [5.4 + s * 1.1, -0.4], [5.4 + s * 1.05, 2.0], [5.4 + s * 0.8, 3.9], [5.4 + s * 0.62, 3.9]].map(p => p as P2), 'v', -0.16, 0.04, 'stone');
  slab(b, F.f, 5.4, 3.42, 1.5, 0.5, 0.16, 'stone');
  for (const y of fl) for (const [p, q] of [[7.2, 8.5], [9.1, 10.4]]) rail(b, F, p, q, y - 0.36);
  // the brick gable with rounded shoulders
  extrude(b, P, [[0.02, H - 0.3], [3.62, H - 0.3], [3.58, 14.6], [3.4, 15.6], [3.0, 16.6], [0.62, 16.6], [0.24, 15.6], [0.06, 14.6]], 'v', -0.06, 3.2, 'brick');
  paint(b, {f: F.f, len: L}, [[0.98, 13.9], [2.68, 13.9], [2.6, 15.0], [2.25, 16.05], [1.4, 16.05], [1.05, 15.0]], 'stone', 0.1); paint(b, {f: F.f, len: L}, [[1.15, 14.05], [2.5, 14.05], [2.42, 15.0], [2.12, 15.9], [1.53, 15.9], [1.22, 15.0]], 'glass', 0.145);
  slab(b, F.f, 1.82, 14.05, 0.09, 1.85, 0.05, 'stone', 0.14);
  pitched(b, P, [0.05, L - 0.05, 0.1, edgeFrame(ring, 1).L - 0.1], H, {kind: 'pitched', ridge: 16.4, c: 'slate', over: 0.02, run: 1.0}, 'slate');
  for (const t of [5.35, 7.75, 9.7]) lidDormer(b, P, {t, y: H - 0.05, w: 1.5, h: 1.75, v: 0.25, back: 1.4});
  // round balconies over the canal, the glass penthouse above them
  for (const y of [3.8, 7.0, 10.25, 13.6]) balcony(b, N.F, 2.6, 7.0, 1.6, y, {slab: 'greyBrick', slabT: 0.3, railH: 0.95, steps: 4, rLeft: 1.5, rRight: 1.5, rail: 'greyBrick'});
  tier(b, N.G, [N.at(3.2, -0.14), N.at(8.8, -0.14), N.at(8.8, 2.4), N.at(3.2, 2.4)], 13.7, 16.75, 'stone', {0: [span(0.15, 5.45, 14.25, 2.15, {frame: 'stone', cols: 5, depth: 0.08})]}, 'slate');
  for (const t of [1.7, 10.4]) lidDormer(b, Q, {t, y: H + 0.05, w: 1.5, h: 1.95, v: 0.25, back: 1.4});
}

export function buildWeteringschansHuis2003(tools: BuildingTools) {
  const b = up(tools, -0.96, -0.2), ring = local([[-2623.49, -744.16], [-2615.34, -744.81], [-2613.7, -728.9], [-2622.95, -728.0], [-2624.04, -736.29], [-2622.71, -736.42]], [-2620.946, -736.732]);
  const {G, F, L, at} = edgeFrame(ring, 0), N = edgeFrame(ring, 2), P = plan(ring, 0).G, Q = plan(ring, 2).G, H = 13.75, W = {frame: 'stone', edge: 0.1, sill: 'greyBrick'} as const, xs: Range[] = [[3.45, 4.45], [5.05, 6.0], [6.6, 7.6]];
  const body: P2[] = [at(0, 0.5), at(2.85, 0.5), at(2.85, 0), ...ring.slice(1)]; // room for the tower
  tier(b, G, body, -9, H, 'brick', {2: [...xs.map(([p, q]): Range => [p - 2.85, q - 2.85]).flatMap(([p, q]) => [span(p, q, 0.15, 3.05, {frame: 'stone', edge: 0.1, bars: [2.3], shop: true}), span(p, q, 3.6, 2.3, {frame: 'stone', cols: 2, edge: 0.1}), span(p, q, 7.4, 1.55, {...W, cols: 2}), span(p, q, 10.35, 1.55, {...W, cols: 2})])],
    4: [...[3.95, 6.95, 9.95].flatMap(y => [span(0.65, 1.65, y + 0.1, 1.75, {...W, cols: 2}), span(6.8, 7.8, y + 0.1, 1.75, {...W, cols: 2}), span(2.6, 3.95, y - 0.1, 2.1, {frame: 'stone', cols: 2}), span(4.4, 5.75, y - 0.1, 2.1, {frame: 'stone', cols: 2})])]}, 'slate');
  for (const [p, q] of xs) { rail(b, F, p, q, 3.55); for (const y of [7.32, 10.27]) slab(b, F.f, (p + q) / 2, y, q - p + 0.2, 0.22, 0.03, 'greyBrick', 0.09); }
  slab(b, F.f, 5.65, 13.25, L - 3.25, 0.5, 0.07, 'copper'); for (const y of [1.55, 2.95]) for (const [p, q] of [[2.95, 3.35], [4.55, 4.95], [6.1, 6.5], [7.7, L - 0.05]]) slab(b, F.f, (p + q) / 2, y, q - p, 0.55, 0.05, 'greyBrick');
  // the tower in patterned brick, its round window and flat lid
  const T: P2[] = [at(-0.07, 0.6), at(-0.07, -0.14), at(2.9, -0.14), at(2.9, 0.6)], tf = tier(b, G, T, -9, 16.3, 'sandstone', {1: [span(1.05, 1.95, 0.1, 2.2, {frame: 'stone', back: 'stone', depth: 0.07, cols: 1, bars: [1.6]}), span(0.72, 2.2, 3.55, 2.35, {frame: 'stone', cols: 2, edge: 0.1, depth: 0.07}), span(0.72, 2.2, 6.6, 2.35, {frame: 'stone', cols: 2, edge: 0.1, depth: 0.07}), span(0.72, 2.2, 9.65, 2.2, {frame: 'stone', cols: 2, edge: 0.1, depth: 0.07})]}, 'slate')[1];
  for (const y of [3.5, 6.55, 9.6]) rail(b, tf, 0.72, 2.2, y);
  paint(b, tf, disc(1.46, 14.25, 1.02, 20), 'copper', 0.045); paint(b, tf, disc(1.46, 14.25, 0.88, 20), 'glass', 0.09); slab(b, tf.f, 1.46, 13.42, 0.13, 1.66, 0.04, 'stone', 0.09);
  paint(b, tf, disc(1.46, 2.85, 0.27, 12), 'bronze', 0.09); slab(b, tf.f, 1.46, 2.42, 2.9, 0.86, 0.045, 'greyBrick'); for (let y = 4.0; y < 13; y += 0.62) for (const t of [0.35, 2.55]) slab(b, tf.f, t, y, 0.5, 0.1, 0.035, 'stone', 0.006);
  tier(b, G, [at(-0.1, 2.2), at(-0.1, -0.3), at(3.0, -0.3), at(3.0, 2.2)], 16.75, 16.92, 'greyBrick', {}, 'slate'); tier(b, G, [at(0.3, 1.8), at(0.3, 0.1), at(2.6, 0.1), at(2.6, 1.8)], 13.6, 16.8, 'greyBrick', {}, 'slate');
  // the roof behind: skylights towards the street, grey attic with round windows and a brick arch towards the canal
  const D = edgeFrame(ring, 1).L; extrude(b, P, [[0.6, H - 0.05], [2.4, 15.7], [D - 0.04, 15.7], [D - 0.04, H - 0.05]], 'u', 2.95, L - 0.1, 'slate'); extrude(b, P, [[2.0, H - 0.05], [2.4, 15.7], [D - 0.04, 15.7], [D - 0.04, H - 0.05]], 'u', 0.1, 2.95, 'slate');
  for (const t of [1.05, 7.3]) { extrude(b, Q, disc(t, 14.35, 0.62, 16), 'v', -0.01, 0.4, 'stone'); extrude(b, Q, disc(t, 14.35, 0.48, 16), 'v', -0.05, 0.4, 'glass'); }
  // brick front under a round arch, with two pairs of doors
  tier(b, N.G, [N.at(2.0, 0.6), N.at(2.0, -0.2), N.at(6.35, -0.2), N.at(6.35, 0.6)], 12.6, 14.75, 'brick', {1: [span(0.6, 1.95, 12.75, 1.9, {frame: 'stone', cols: 2, edge: 0.12}), span(2.4, 3.75, 12.75, 1.9, {frame: 'stone', cols: 2, edge: 0.12})]}, 'slate');
  const arch = (r: number): P2[] => Array.from({length: 9}, (_, i): P2 => [4.175 + (2.175 + r) * Math.cos(i * Math.PI / 8), 14.72 + (0.6 + r) * Math.sin(i * Math.PI / 8)]);
  extrude(b, Q, arch(0), 'v', -0.2, 0.6, 'brick'); for (let i = 0; i < 8; i++) extrude(b, Q, [arch(0)[i], arch(0.14)[i], arch(0.14)[i + 1], arch(0)[i + 1]], 'v', -0.3, 0.6, 'stone');
  for (const y of [3.75, 6.75, 9.75]) balcony(b, N.F, 2.1, 4.0, 1.3, y, {slab: 'greyBrick', slabT: 0.2, railH: 0.95, rail: 'greyBrick'}); rail(b, {f: {...N.F.f, origin: [N.F.f.origin[0] + N.F.f.n[0] * 0.2, N.F.f.origin[1] + N.F.f.n[1] * 0.2]}, len: N.L}, 2.6, 5.75, 12.8);
  // the glazed room at the foot of the canal side
  tier(b, N.G, [N.at(0.05, 0.2), N.at(0.05, -1.05), N.at(N.L - 0.1, -1.05), N.at(N.L - 0.1, 0.2)], -9, 3.65, 'stone', {1: [span(0.35, 7.4, 0.75, 2.2, {frame: 'stone', cols: 8, edge: 0.12}), span(7.9, 8.9, 0.6, 2.4, {frame: 'stone'})]}, 'slate');
}

export function buildWeteringschansHuisWeteringplein(tools: BuildingTools) {
  const b = up(tools, 0.05, 0.02), ring = local([[-2337.23, -747.11], [-2330.49, -745.45], [-2332.7, -737.27], [-2339.31, -738.99]], [-2333.107, -743.949]);
  const {G, F, L} = edgeFrame(ring, 0), P = plan(ring, 0).G, W = {frame: 'stone', edge: 0.11, sill: 'stone'} as const, xs: Range[] = [[0.6, 1.85], [2.7, 3.95], [4.7, 5.95]];
  tier(b, G, ring, -9, 4.15, 'bronze', {0: [span(0.7, 1.75, 0.06, 3.45, {frame: 'stone', back: 'greyBrick', bars: [2.25], depth: 0.25}), span(2.85, 6.1, 1.05, 2.05, {frame: 'stone', edge: 0.1, shop: true})], 2: [span(1, 2.2, 0.9, 2, {...W, cols: 2}), span(4, 5.2, 0.9, 2, {...W, cols: 2})]}, 'slate');
  tier(b, G, ring, 4.15, 11.7, 'brick', {0: [...xs.map(([p, q], i) => span(p, q, 4.9, 2.35, {...W, bars: [1.6], cols: i === 1 ? 2 : 1})), ...xs.map(([p, q]) => span(p, q, 8.2, 2.05, {...W, bars: [1.45]}))], 2: [4.9, 8.2].flatMap(y => [span(1, 2.2, y, 2, {...W, cols: 2}), span(4, 5.2, y, 2, {...W, cols: 2})])}, 'slate');
  slab(b, F.f, L / 2, 4.05, L + 0.06, 0.2, 0.12, 'bronze'); slab(b, F.f, L / 2, 10.95, L + 0.06, 0.4, 0.08, 'stone'); slab(b, F.f, L / 2, 11.4, L + 0.3, 0.32, 0.4, 'stone');
  balcony(b, F, 2.4, 1.9, 0.65, 4.8, {slab: 'bronze', slabT: 0.16, railH: 0.75, rail: 'greyBrick'});
  pitched(b, P, [0, L, 0, edgeFrame(ring, 1).L], 11.68, {kind: 'pitched', ridge: 15.9, c: 'slate', over: 0.08, hipR: 2.6}, 'brick');
  lidDormer(b, P, {t: 3.3, y: 12.1, w: 1.35, h: 1.75, v: 0.75, back: 1.6}); extrude(b, P, box(L - 0.75, L - 0.3, 12.2, 14.9), 'v', 2.6, 3.4, 'brick');
}

export function buildWeteringschansTrafohuisje(tools: BuildingTools) {
  const b = up(tools, 0.1, 0.08), ring = local([[-2997.12, -656.9], [-2999.04, -659.26], [-2997.98, -660.12], [-2999.23, -661.66], [-3000.29, -660.8], [-3002.22, -663.16], [-2997.5, -667.02], [-2992.39, -660.76]], [-2998.413, -660.706]), {G} = edgeFrame(ring, 0), H = 3.75;
  const sash = (t: number): Light => span(t - 0.5, t + 0.5, 0.98, 1.7, {frame: 'concrete', cols: 2, bars: [0.55, 1.1], sill: 'greyBrick', edge: 0.1}), all = [ring[0], ring[5], ring[6], ring[7]];
  tier(b, G, ring, -9, H, 'concrete', {0: [sash(1.5)], 2: [span(0.4, 1.55, 0.06, 2.5, {back: 'greyBrick', frame: 'concrete', cols: 2, bars: [2.0]})], 4: [sash(1.5)], 5: [sash(3.05)], 6: [sash(2.2), sash(5.9)], 7: [sash(3.05)]}, 'slate');
  const dress = (F: ReturnType<typeof edgeFrame>['F'], L: number, ts: number[]) => { slab(b, F.f, L / 2, 0, L + 0.08, 0.72, 0.05, 'greyBrick', 0); slab(b, F.f, L / 2, H - 0.62, L + 0.1, 0.1, 0.07, 'stone', -0.01); for (const t of ts) slab(b, F.f, t, 2.82, 1.3, 0.14, 0.1, 'stone', -0.01); };
  dress(edgeFrame(ring, 0).F, 3.04, [1.5]); dress(edgeFrame(ring, 4).F, 3.05, [1.5]); dress(edgeFrame(ring, 5).F, 6.1, [3.05]); dress(edgeFrame(ring, 6).F, 8.08, [2.2, 5.9]); dress(edgeFrame(ring, 7).F, 6.1, [3.05]);
  // two columns before the recessed door, one cornice over all, and a low hipped roof with its vent
  const W = edgeFrame(all, 0); for (const t of [3.2, 4.85]) { slab(b, W.F.f, t, 0, 0.36, 0.74, 0.34, 'greyBrick', -0.3); slab(b, W.F.f, t, 0.7, 0.26, H - 0.75, 0.26, 'stone', -0.26); }
  tier(b, G, inset(all, [-0.32, -0.32, -0.32, -0.32]), H - 0.02, H + 0.3, 'stone', {}, 'slate');
  const P = plan(all, 0).G; pitched(b, P, [0, W.L, 0, 6.1], H + 0.34, {kind: 'pitched', ridge: H + 0.85, c: 'slate', hipL: 2.6, hipR: 2.6, over: 0.24}, 'stone');
  tier(b, G, [W.at(W.L / 2 - 0.35, 2.7), W.at(W.L / 2 + 0.35, 2.7), W.at(W.L / 2 + 0.35, 3.4), W.at(W.L / 2 - 0.35, 3.4)], H + 0.6, H + 1.15, 'greyBrick', {}, 'slate');
}
