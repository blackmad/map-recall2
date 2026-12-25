/**
 * STETTINEILAND, two short rows of water houses that mirror each other across a lane (BAG panden 0363100012252863, 864, 866, 867 and 252865, 868 to 872, 2021): red
 * brick under a tiled hip with a wide pale eave, a white glazed band along the water, narrow windows between brick piers under the eave,
 * zinc dormers, a lower part with red doors on the lane, and a tower at the water end with a wrap-round window band and a roofed
 * terrace. `row` draws one; this file is the northern row, stettineiland-south-builder.ts its mirror image with two more houses. Read from Gemeente Amsterdam panoramas
 * (2021-2024, CC BY 4.0); heights 3DBAG less the street.
 */
import type {BuildingTools} from './cultural-builders';
import source from './stettineiland-north-footprints.json';
import {addPolys, type Col, type P2} from './modern-front-kit';
import {beginParts, box, buildMass, endParts, front, grid, mirror, placer, type Design, type Item, type MassWall} from './newbuild-kit';

type Y2 = [number, number];
type Box = [number, number, number, number, number, Col];
const D = (items: Item[], boxes: Box[] = [], more: Partial<Design> = {}): Design => ({wall: 'brick', floors: [0, 4], cols: [], frame: 'white', railC: 'bronze', slab: 'concrete', door: 'red', edge: 0.09, items, boxes, ...more} as Design);
const w = (ts: number[], ww: number, ys: Y2[], more: Partial<Item> = {}): Item[] => grid(ts.map(t => [t, ww]), ys, more);
const EAVE = 8.85, LOW = 7.3, MB = 9, LB = 11.5, HW = 4.8, FIRST = 5.2;

/** `A` the water corner on the street, `W` the water corner at the far end, n houses; `flip` when the lane lies on the other hand */
export function row(b: BuildingTools, at: (p: P2) => P2, A: P2, W: P2, n: number, flip: boolean) {
  const L = Math.hypot(W[0] - A[0], W[1] - A[1]), u: P2 = [(W[0] - A[0]) / L, (W[1] - A[1]) / L], v: P2 = flip ? [u[1], -u[0]] : [-u[1], u[0]], T = FIRST + HW * (n - 1);
  const p = (a: number, d: number): P2 => [A[0] + u[0] * a + v[0] * d, A[1] + u[1] * a + v[1] * d];
  const mass = (ring: [number, number][], walls: MassWall[], y0: number, top: number, more: {c?: Col; roof?: Col; soffit?: Col} = {}) => {
    const c = more.c ?? 'brick', k = ring.length;
    if (!flip) { buildMass(b, at, {ring: ring.map(r => p(...r)), y0, top, c, roof: more.roof, soffit: more.soffit, walls}); return; }
    const len = (i: number) => Math.hypot(ring[(i + 1) % k][0] - ring[i][0], ring[(i + 1) % k][1] - ring[i][1]);
    const turn = (x: MassWall, i: number): MassWall => typeof x === 'string' ? x : 'from' in x ? {d: x.d === 'plain' ? 'plain' : mirror(x.d, len(i)), from: x.from} : mirror(x, len(i));
    buildMass(b, at, {ring: [...ring].reverse().map(r => p(...r)), y0, top, c, roof: more.roof, soffit: more.soffit, walls: ring.map((_, j) => { const i = (2 * k - 2 - j) % k; return turn(walls[i], i); })});
  };
  /** a plate or post standing free: a0..a1, d0..d1 */
  const slab = (a0: number, a1: number, d0: number, d1: number, y0: number, y1: number, c: Col) => { const H = flip ? front(at, p(a1, d0), p(a0, d0)) : front(at, p(a0, d0), p(a1, d0)); box(b, H, 0, a1 - a0, y0, y1, d0 - d1, 0, c); };
  const starts = Array.from({length: n}, (_, k) => k ? FIRST + HW * (k - 1) : 0.4);

  // the water front of the houses: French windows, the white glazed band, narrow lights between piers
  const bandEnd = T - 3.4, water: Item[] = [], wb: Box[] = [[0, bandEnd, 2.93, 3.13, 0.2, 'concrete'], [0, bandEnd, 5.37, 5.57, 0.2, 'concrete'], [0, T - 0.3, 6.6, 6.76, 0.1, 'concrete']];
  for (const s of starts) {
    const last = s + 4 > bandEnd;
    water.push(...w([s + 1.15, s + 3.4], 1.6, [[0.05, 2.5]], {cols: 2}), ...w([0.6, 1.7, 2.8, 3.9].map(t => s + t), 0.55, [[6.85, 8.55]], {depth: 0.3}));
    if (last) water.push({t: s + 0.65, w: 1, y: [3.2, 5.3]}); else { water.push(...w([s + 1.1, s + 3.2], 1.9, [[3.2, 5.3]])); wb.push([s + 2.06, s + 2.24, 3.13, 5.37, 0.12, 'concrete'], [s + 4.2, s + 4.42, 3.13, 5.37, 0.12, 'concrete'], [s + 4.6, s + 4.76, 3.13, 5.37, 0.12, 'concrete']); }
    if (s > 1) wb.push([s - 0.06, s + 0.06, 0, 2.9, 0.1, 'bronze'], [s - 0.06, s + 0.06, 5.6, 6.58, 0.1, 'bronze'], [s - 0.06, s + 0.06, 6.78, 8.8, 0.1, 'bronze']);
  }
  const street = D([...w([2.65], 1.95, [[1, 2.4], [3.95, 5.15]], {cols: 2, frame: 'white'}), {t: 7.5, w: 2, y: [3.2, 5.3], cols: 2}, ...w([6, 6.9, 7.8], 0.5, [[6.85, 8.55]], {depth: 0.3})], [[6.2, MB, 2.93, 3.13, 0.2, 'concrete'], [6.2, MB, 5.37, 5.57, 0.2, 'concrete'], [6.2, 6.4, 3.13, 5.37, 0.12, 'concrete'], [8.6, 8.75, 3.13, 5.37, 0.12, 'concrete'], [5.6, MB, 6.6, 6.76, 0.1, 'concrete'], [1.55, 3.75, 0.85, 0.98, 0.1, 'concrete'], [1.55, 3.75, 3.8, 3.93, 0.1, 'concrete']]);
  mass([[0, 0], [T, 0], [T, MB], [0, MB]], [D(water, wb), 'none', {d: 'plain', from: LOW - 0.1}, street], 0, EAVE);

  // the hipped roof with its wide pale eave
  const f = {origin: [0, 0], tangent: [1, 0], n: [0, 1]} as Parameters<typeof addPolys>[1], poly = (pts: [number, number, number][], c: Col) => { const q = pts.map(([a, d, y]): [number, number, number] => { const g = at(p(a, d)); return [g[0], y, g[1]]; }); addPolys(b, f, [{pts: flip ? q.reverse() : q}], c); };
  const o = -0.95, back = MB + 0.35, y = EAVE + 0.32, R = 13.7, hip = 4.4, mid = 4.2, e: [number, number][] = [[o, back], [o, o], [T, o]];
  poly([[o, o, EAVE], [T, o, EAVE], [T, 0, EAVE], [0, 0, EAVE]], 'concrete'); poly([[o, o, EAVE], [0, 0, EAVE], [0, MB, EAVE], [o, back, EAVE]], 'concrete'); poly([[o, back, EAVE], [0, MB, EAVE], [T, MB, EAVE], [T, back, EAVE]], 'concrete');
  for (const [P, Q] of [[e[1], e[0]], [e[2], e[1]], [e[0], [T, back] as [number, number]]]) poly([[...P, EAVE], [...Q, EAVE], [...Q, y], [...P, y]], 'concrete');
  poly([[o, o, y], [T, o, y], [T, mid, R], [hip, mid, R]], 'slate'); poly([[o, back, y], [o, o, y], [hip, mid, R]], 'slate'); poly([[T, back, y], [o, back, y], [hip, mid, R], [T, mid, R]], 'slate');
  const on = (d: number, lift: number) => y + (R - y) * (d - o) / (mid - o) + lift;
  for (const s of starts.slice(1)) {
    mass([[s + 1.35, 1.1], [s + 2.5, 1.1], [s + 2.5, 3.6], [s + 1.35, 3.6]], [D(w([0.575], 0.75, [[11.15, 12.2]]), [], {wall: 'bronze'}), 'plain', 'plain', 'plain'], 10.6, 12.55, {c: 'bronze', roof: 'bronze'});
    poly([[s + 2.75, 2.1, on(2.1, 0.07)], [s + 4.7, 2.1, on(2.1, 0.07)], [s + 4.7, 3.9, on(3.9, 0.07)], [s + 2.75, 3.9, on(3.9, 0.07)]], 'blue');
  }

  // the lower part on the lane: a red door, a tall light and two small ones a house, the cut corner under a flat eave
  const TA = L - 1.4, lane: Item[] = [], lb: Box[] = [];
  for (let k = 0; k < n; k++) { const s = k * HW; if (k < n - 1) { lane.push(...w([s + 0.95, s + 3.85], 0.95, [[4.05, 5.2]]), { t: s + 2.35, w: 1, y: [3.2, 5.25]}, {t: s + 1, w: 0.75, y: [0.05, 2.55], kind: 'panel', c: 'white'}, {t: s + 2.4, w: 0.65, y: [0.3, 2.55]}, {t: s + 3.9, w: 0.85, y: [0.05, 2.55], kind: 'door', c: 'red'}); lb.push([s + HW - 0.05, s + HW + 0.05, 0, 5.4, 0.08, 'bronze']); } else lane.push({t: s + 0.95, w: 0.95, y: [4.05, 5.2]}, {t: s + 2.4, w: 0.9, y: [3.2, 5.25]}, {t: s + 0.9, w: 0.9, y: [0.05, 2.55], kind: 'panel', c: 'white'}, {t: s + 2.4, w: 0.65, y: [0.3, 2.55]}); }
  mass([[T, MB], [T, LB], [1.6, LB], [0, MB + 0.75], [0, MB]], ['none', D(lane, lb), D([{t: 0.72, w: 1, y: [0.05, 2.45], kind: 'door', c: 'red'}, {t: 0.9, w: 1.1, y: [3.1, 5.3]}]), D([{t: 0.38, w: 0.45, y: [0.5, 2.4]}]), 'none'], 0, 5.5, {roof: 'concrete'});
  mass([[T, MB], [T, LB], [0, LB], [0, MB]], ['none', D([]), D([]), 'none'], 5.68, LOW, {soffit: 'concrete', roof: 'stone'});
  slab(2.04, T, LB - 0.3, LB + 0.18, 5.48, 5.7, 'concrete'); slab(-0.4, 1.95, MB + 0.02, LB + 0.35, 5.46, 5.72, 'concrete'); slab(-0.12, 1.7, MB + 0.02, LB + 0.1, 2.56, 2.72, 'concrete');

  // the tower at the water end and its lower back
  const X = L - T, B = 8.8, end = D([{t: 3.45, w: 6.2, y: [0.05, 2.5], cols: 5}, ...w([2.1, 3.45, 4.8, 6.15], 1.05, [[6.85, 8.35]]), ...w([0.45, 8.3], 0.5, [[6.85, 8.35]])], [[0, 7.2, 2.55, 2.72, 0.3, 'concrete'], [0, B, 6.62, 6.78, 0.1, 'concrete'], [0, 7, 0, 0.12, 1, 'concrete']]);
  mass([[T, 0], [L, 0], [L, B], [T, B]], [D([{t: 1.4, w: 2, y: [0.05, 2.5], cols: 2}, {t: 5.3, w: 4.3, y: [0.05, 2.5], cols: 3}, {t: 1.95, w: 1.1, y: [6.85, 8.3]}, {t: X - 0.85, w: 1.1, y: [6.85, 8.3]}], [[0.2, X, 2.55, 2.72, 0.3, 'concrete'], [2.55, 3.05, 0, 2.55, 0.1, 'concrete'], [X - 1.6, X, 6.62, 6.78, 0.1, 'concrete']]), end, 'plain', {d: 'plain', from: EAVE - 0.1}], 0, 9.3, {roof: 'stone'});
  mass([[T - 0.32, -0.55], [T, -0.55], [T, 1.4], [T - 0.32, 1.4]], ['plain', 'plain', 'plain', 'plain'], 5.95, 14.1, {roof: 'concrete', soffit: 'concrete'});
  // the white window band round the corner
  const ribbon = (len: number, m: number): Item[] => Array.from({length: m}, (_, k) => ({t: len * (k + 0.5) / m, w: len / m - 0.24, y: [3.85, 5.15] as Y2, frame: 'frame' as Col}));
  const a0 = bandEnd + 0.15, hang = L - a0 + 0.35; mass([[a0, -0.35], [L + 0.35, -0.35], [L + 0.35, B], [L, B], [L, 0], [a0, 0]], [D(ribbon(hang, 9), [], {wall: 'concrete'}), D(ribbon(B + 0.35, 7), [], {wall: 'concrete'}), 'plain', 'none', 'none', 'plain'], 3.6, 5.45, {c: 'concrete', roof: 'concrete', soffit: 'concrete'});
  // roofed terrace on top
  const G: Y2 = [9.45, 11.8], g2 = L - 2.1, g1 = T + 3.5;
  mass([[T, 0], [g1, 0], [g1, 2], [g2, 2], [g2, B], [T, B]], ['plain', D([{t: 1.05, w: 1.6, y: G, cols: 2}]), D([{t: (g2 - g1) / 2, w: g2 - g1 - 0.3, y: G, cols: 2}]), D([{t: 3.4, w: 6.2, y: G, cols: 5}]), 'plain', {d: 'plain', from: EAVE}], 9.29, 12.05);
  mass([[T, 0], [L - 0.35, 0], [L - 0.35, B], [T, B]], [D([], Array.from({length: 4}, (_, k): Box => [g1 - T + 0.5 + k * 0.95, g1 - T + 0.75 + k * 0.95, 12.45, 12.7, 0.08, 'concrete'])), D([], Array.from({length: 9}, (_, k): Box => [0.4 + k * 0.95, 0.65 + k * 0.95, 12.45, 12.7, 0.08, 'concrete'])), 'plain', 'plain'], 12.04, 13.4);
  slab(g1 - 0.3, L + 1.2, -1.2, B + 0.4, 12.06, 12.3, 'concrete'); slab(g1 - 0.2, L + 0.3, -0.3, B + 0.05, 9.14, 9.36, 'concrete');
  for (const [a, d] of [[L - 0.2, 0.2], [L - 0.2, 3], [L - 0.2, 5.8], [L - 0.2, B - 0.2]] as [number, number][]) slab(a - 0.07, a + 0.07, d - 0.07, d + 0.07, 9.4, 12.08, 'white');
  slab(g1, L + 0.2, -0.2, -0.16, 9.4, 10.4, 'canopyGlass'); slab(L + 0.16, L + 0.2, -0.16, B, 9.4, 10.4, 'canopyGlass');
  // the lower back of the tower, with its doors on the lane
  mass([[T, B], [TA, B], [TA, 12], [T, 12]], ['none', D([...w([1.6], 0.75, [[1, 2.5], [3.9, 5.4]], {bars: [0.7]})]), D([...w([0.55, 1.6], 0.75, [[1, 2.5], [3.9, 5.4]], {bars: [0.7]}), {t: 2.75, w: 0.95, y: [0.05, 2.6], kind: 'door', c: 'red'}, {t: 3.75, w: 1, y: [3.95, 5.4]}], [[4.35, 5.6, 3.85, 5.5, 0.1, 'concrete'], [4.9, 5.4, 0.05, 2.6, 0.06, 'white']]), {d: 'plain', from: 0}], 0, LOW, {roof: 'stone'});
}

export function buildStettineilandNorth(_w: number, _d: number, b: BuildingTools) {
  beginParts(); row(b, placer(source.anchor), [-485.62, -58.63], [-503.22, -73.07], 3, false); endParts(b);
}
