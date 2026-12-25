/**
 * Three old schools on the north side of the Zeeburgerdijk, each a mirrored front drawn once and turned round:
 *  - zeeburgerdijk-school-1900: the double school of 1900, brown brick with red arches, a tall gabled wing at each end and an arcaded
 *    parapet between them. Panden 0363100012155632 and 0363100012160858.
 *  - zeeburgerdijk-19a: the school of 1882, now the Hugo Olijfveldhuis with the Suriname Museum: brick with yellow tympana over every
 *    window, two projecting stair gables and a double entrance under one gable. Panden 0363100012160956 and 0363100012164817.
 *
 * Fronts: metre grid over city panoramas (CC BY 4.0) of 2016 to 2025. Plan and roof heights: BAG and 3DBAG. Backs are plain.
 */
import type {BuildingTools} from './cultural-builders';
import {wallLetters} from './houthavens-shell';
import {slab, type Col, type FR, type P2} from './modern-front-kit';
import {archHead, box as rect, disc, each, extrude, frontFrame, paint, pitched, plain, span, sunk, wallGable, type Light, type Plain} from './plain-front-kit';

type Strip = NonNullable<Plain['slabs']>[number];
type Half = 'left' | 'right';
/** The upper half of a disc: an arch's field over a square-headed window. */
const lunette = (t: number, y: number, r: number, ry = r): P2[] => disc(t, y, r, 16, ry).slice(0, 9);
/** A ring of `c` round an arch of radius r. */
const ring = (b: BuildingTools, F: FR, t: number, y: number, r: number, w: number, c: Col, out: number, ry = r) => {
  const p = lunette(t, y, r + w, ry + w), q = lunette(t, y, r, ry);
  for (let i = 0; i < 8; i++) paint(b, F, [q[i], p[i], p[i + 1], q[i + 1]], c, out);
};

// ---- the school of 1900 ----
export function buildZeeburgerdijkSchool1900(tools: BuildingTools) {
  const b = sunk(tools, 0.55), g = frontFrame([-5.6, 9.0], [28.9, 7.7]), P = (t: number): P2 => g.G.A(t, 0), L = g.L, tall: Partial<Light> = {cols: 2, edge: 0.1, bar: 0.09, sill: 'sandstone'};
  const wing = (half: Half) => {
    const W = 7.1, t0 = half === 'left' ? 0 : L - W, xs = [2.1, 4.88].map(t => (half === 'left' ? t : W - t));
    const v = plain(b, {a: P(t0), c: P(t0 + W), depth: 15.4, top: 18.7, wall: 'brick', roofing: 'slate',
      front: [...xs.map((t): Light => ({t, y: 3.1, w: 2.02, h: 3.0, bars: [1.95], ...tall})), ...xs.map((t): Light => ({t, y: 7.98, w: 2.02, h: 3.0, bars: [2.05], ...tall})), ...xs.map((t): Light => ({t, y: 12.88, w: 2.02, h: 2.9, bars: [1.85], ...tall})), {t: W / 2, y: 17.05, w: 2.75, h: 1.5, at: [0.7, 2.05], edge: 0.1, sill: 'sandstone'}],
      left: half === 'left' ? each([4, 9], [3.1, 8, 12.9], {w: 1.4, h: 2.4, cols: 2}) : [], right: half === 'right' ? each([6, 11], [3.1, 8, 12.9], {w: 1.4, h: 2.4, cols: 2}) : [], back: each([2, 5], [3.1, 8, 12.9], {w: 1.8, h: 2.6, cols: 2}),
      slabs: [[W / 2, 7.72, W, 0.16, 0.12, 'sandstone'], [W / 2, 12.55, W, 0.16, 0.12, 'sandstone'], [W / 2, 6.98, W, 0.1, 0.06, 'sandstone'], ...xs.map((t): Strip => [t, 11.12, 2.3, 0.2, 0.1, 'sandstone'])],
      roof: {kind: 'pitched', ridge: 22.1, c: 'copper', across: true, over: 0.22}});
    trim(b, v.F, xs);
    ring(b, v.F, W / 2, 18.45, 1.42, 0.2, 'red', 0.055, 0.55);
    // the yellow boarded point of the gable and its dark verge
    paint(b, v.F, [[W / 2 - 1.5, 20.6], [W / 2 + 1.5, 20.6], [W / 2, 22.05]], 'ochre', 0.04); slab(b, v.F.f, W / 2, 20.45, 3.1, 0.16, 0.1, 'bronze');
    for (const s of [-1, 1]) extrude(b, v.G, [[W / 2 + s * (W / 2 + 0.24), 18.42], [W / 2, 22.04], [W / 2, 22.28], [W / 2 + s * (W / 2 + 0.24), 18.66]], 'v', -0.24, -0.1, 'bronze');
    slab(b, v.F.f, W / 2, 22.1, 0.3, 0.75, 0.14, 'bronze', -0.4);
  };
  const stair = (half: Half) => {
    const W = 2.76, t0 = half === 'left' ? 7.13 : L - 7.13 - W, y = half === 'left' ? [7.9, 12.55] : [9.4, 13.1];
    const v = plain(b, {a: P(t0), c: P(t0 + W), depth: 13, top: 17.7, wall: 'brick', roofing: 'slate',
      front: [span(0.55, 2.2, 0.62, 2.85, {cols: 2, back: 'bronze', depth: 0.4, edge: 0.07}), span(0.55, 2.2, 3.55, 1.05, {cols: 3, depth: 0.4}), ...y.map((q): Light => ({t: W / 2, y: q, w: 1.4, h: half === 'left' ? 2.2 : 1.85, cols: 2, bars: [1.1], edge: 0.1, sill: 'sandstone'}))],
      back: each([1.4], [8, 12.9], {w: 1.2, h: 2.2, cols: 2}), slabs: [[W / 2, 7.0, W, 0.14, 0.1, 'sandstone'], [W / 2, 17.55, W, 0.2, 0.14, 'sandstone']]});
    if (half === 'left') { paint(b, v.F, rect(0.6, 2.15, 4.75, 5.85), 'ochre', 0.04); for (const [k, s] of [[5.5, 'OPENBARE'], [5.2, 'LAGERE SCHOOL']] as const) wallLetters(b, v.F.f, s, W / 2, k, 0.17, 1.3, 'bronze', 0.045, 0.03); }
    ring(b, v.F, W / 2, 5.75, 0.95, 0.22, 'red', 0.055, 0.6);
    for (const q of y) ring(b, v.F, W / 2, q + (half === 'left' ? 2.3 : 1.95), 0.78, 0.18, 'red', 0.055, 0.3);
    for (const [q, n] of [[16.9, 3], [15.85, 3]]) arcade(b, v.F, 0.25, W - 0.25, q, n);
  };
  const M0 = 9.92, M1 = L - 9.92, W = M1 - M0, xs = [2.22, 4.88, W - 4.88, W - 2.22];
  const v = plain(b, {a: P(M0), c: P(M1), depth: 13, top: 17.95, wall: 'brick', roofing: 'slate', back: each([2.5, 6, 9.5, 12.5], [3.1, 8, 12.9], {w: 1.9, h: 2.6, cols: 2}),
    front: [...xs.map((t): Light => ({t, y: 3.35, w: 2.02, h: 3.0, bars: [1.95], ...tall})), ...xs.map((t): Light => ({t, y: 8.15, w: 2.02, h: 3.0, bars: [1.95], ...tall})), ...xs.map((t): Light => ({t, y: 12.98, w: 2.02, h: 2.9, bars: [1.85], ...tall}))],
    slabs: [[W / 2, 7.95, W, 0.16, 0.12, 'sandstone'], [W / 2, 12.68, W, 0.16, 0.12, 'sandstone'], [W / 2, 17.8, W, 0.2, 0.14, 'sandstone'], ...xs.map((t): Strip => [t, 11.3, 2.3, 0.2, 0.1, 'sandstone']), ...[0.65, W - 0.65].map((t): Strip => [t, 17.3, 1.0, 1.35, 0.12, 'sandstone'])]});
  trim(b, v.F, xs, 0.2); arcade(b, v.F, 1.35, W - 1.35, 17.0, 13); for (const t of xs) arcade(b, v.F, t - 1.05, t + 1.05, 7.15, 4);
  for (const h of ['left', 'right'] as const) { wing(h); stair(h); }
}
/** Red arches over the windows of the three storeys; the top one is a round head cut out of a square opening. */
function trim(b: BuildingTools, F: FR, xs: number[], up = 0) {
  for (const t of xs) { ring(b, F, t, 5.85 + up, 1.01, 0.18, 'red', 0.055, 0.35); ring(b, F, t, 11.35 + up * 0.7, 1.02, 0.18, 'red', 0.055, 0.35); archHead(b, F, t, 2.02, 15.78 + up / 2, 1.0, 'brick', 0.012); ring(b, F, t, 14.78 + up / 2, 1.02, 0.24, 'red', 0.055, 1.0); paint(b, F, rect(t - 0.16, t + 0.16, 15.8 + up / 2, 16.4 + up / 2), 'sandstone', 0.085); archHead(b, F, t, 2.02, 6.1 + up * 1.25, 0.3, 'brick', 0.012); }
}
/** A row of small dark arches in a parapet. */
function arcade(b: BuildingTools, F: FR, t0: number, t1: number, y: number, n: number) {
  const d = (t1 - t0) / n, r = d * 0.36;
  for (let i = 0; i < n; i++) { const t = t0 + (i + 0.5) * d; paint(b, F, [[t - r, y], [t + r, y], ...lunette(t, y + 0.32, r).filter((_, k) => k % 2 === 0)], 'bronze', 0.04); }
}

// ---- the school of 1882 ----
export function buildZeeburgerdijk19a(tools: BuildingTools) {
  const b = sunk(tools, 1.0), g = frontFrame([-16.9, 5.35], [37.1, 2.38]), G = g.G, L = g.L, D = 17, EAVE = 12.15;
  const tympana = (F: FR, ts: number[], w: number, tops: number[]) => { for (const t of ts) for (const y of tops) { paint(b, F, lunette(t, y + 0.12, w / 2 - 0.02, 0.62), 'ochre', 0.04); ring(b, F, t, y + 0.12, w / 2, 0.2, 'red', 0.055, 0.66); paint(b, F, rect(t - 0.13, t + 0.13, y + 0.72, y + 1.1), 'ochre', 0.085); } };
  const bands = (w: number, out = 0.04): Strip[] => [[w / 2, 2.0, w, 0.14, out + 0.03, 'sandstone'], [w / 2, 7.0, w, 0.12, out, 'ochre'], [w / 2, EAVE - 0.28, w, 0.26, 0.3, 'sandstone']];
  const windows = (ts: number[], w: number): Light[] => [...ts.map((t): Light => ({t, y: 2.35, w, h: 3.1, cols: 2, bars: [2.2], edge: 0.1, sill: 'sandstone'})), ...ts.map((t): Light => ({t, y: 7.3, w, h: 2.95, cols: 2, bars: [2.05], edge: 0.1, sill: 'sandstone'}))];
  const back = (w: number) => each(Array.from({length: Math.floor(w / 2.7)}, (_, i) => 1.4 + i * 2.7), [2.35, 7.3], {w: 1.4, h: 2.7, cols: 2});
  for (const half of ['left', 'right'] as const) {
    const at = (p: number, q: number, out = 0): [P2, P2] => (half === 'left' ? [G.A(p, -out), G.A(q, -out)] : [G.A(L - q, -out), G.A(L - p, -out)]), m = (ts: number[], w: number) => (half === 'left' ? ts : ts.map(t => w - t));
    // the end house with its stepped dormer gable
    const [a0, a1] = at(0, 8.05, 0.35), A = m([1.85, 4.0, 6.15], 8.05), side = each([3.2, 7.2, 11.2], [2.35, 7.3], {w: 1.4, h: 2.9, cols: 2});
    const e = plain(b, {a: a0, c: a1, depth: D, top: EAVE, wall: 'brick', roofing: 'slate', front: windows(A, 1.42), back: back(8), left: half === 'left' ? side : [], right: half === 'right' ? side : [], slabs: bands(8.05)});
    tympana(e.F, A, 1.42, [5.45, 10.25]);
    wallGable(b, e.G, {t0: 2.3, t1: 5.7, y0: EAVE, eave: 14.2, apex: 15.9, back: 4.4, wall: 'brick', roof: 'copper', lights: [1.2, 2.2].map((t): Light => ({t, y: 12.4, w: 0.55, h: 1.1, edge: 0.07}))});
    for (const [w, y, h] of [[1.25, 15.5, 0.95], [0.75, 16.4, 0.55]]) slab(b, e.F.f, 4.0, y, w, h, 0.1, 'brick', -0.35);
    slab(b, e.F.f, 4.0, 16.95, 0.95, 0.14, 0.14, 'sandstone', -0.4);
    // the two plain stretches of three windows
    for (const [p, q, xs] of [[8.08, 13.7, [1.05, 2.8, 4.55]], [18.25, 23.68, [0.95, 2.7, 4.45]]] as [number, number, number[]][]) {
      const w = q - p, ts = m(xs, w), [c0, c1] = at(p, q), v = plain(b, {a: c0, c: c1, depth: D, top: EAVE, wall: 'brick', roofing: 'slate', front: windows(ts, 1.3), back: back(w), slabs: bands(w)});
      tympana(v.F, ts, 1.3, [5.45, 10.25]);
    }
    // the stair gable standing out
    const [s0, s1] = at(13.73, 18.22, 2.6), W = Math.hypot(s1[0] - s0[0], s1[1] - s0[1]), u = plain(b, {a: s0, c: s1, depth: D, top: 16.6, wall: 'brick', roofing: 'slate',
      front: [{t: W / 2, y: 2.35, w: 1.0, h: 4.1, bars: [2.9], edge: 0.1, sill: 'sandstone'}, {t: W / 2, y: 8.7, w: 1.0, h: 3.9, bars: [2.7], edge: 0.1, sill: 'sandstone'}, {t: W / 2, y: 14.95, w: 0.9, h: 1.35, edge: 0.09}],
      slabs: [[W / 2, 2.0, W, 0.14, 0.07, 'sandstone'], ...[4.4, 7.0, 9.6, 12.0].map((y): Strip => [W / 2, y, W, 0.12, 0.04, 'ochre'])].filter(s => s[1] < 2.2 || s[1] === 7.0) as Strip[], roof: {kind: 'pitched', ridge: 18.9, c: 'copper', across: true, over: 0.12}});
    ring(b, u.F, W / 2, 12.75, 0.95, 0.26, 'ochre', 0.04, 1.25); ring(b, u.F, W / 2, 6.5, 0.55, 0.2, 'ochre', 0.04, 0.4);
    for (const y of [3.6, 4.6, 5.6, 8.9, 9.9, 10.9, 11.9]) for (const t of [0.28, W - 0.28]) paint(b, u.F, rect(t - 0.24, t + 0.24, y, y + 0.22), 'ochre', 0.04);
    for (const s of [-1, 1]) extrude(b, u.G, [[W / 2 + s * (W / 2 + 0.14), 16.45], [W / 2, 18.92], [W / 2, 19.12], [W / 2 + s * (W / 2 + 0.14), 16.65]], 'v', -0.2, -0.05, 'sandstone');
  }
  // the double entrance under one gable
  const p = 23.71, w = L - 2 * p, ts = [w / 2 - 1.45, w / 2 + 1.45], v = plain(b, {a: G.A(p, -0.3), c: G.A(L - p, -0.3), depth: D, top: 13.0, wall: 'brick', roofing: 'slate', back: back(w),
    front: [...ts.map((t): Light => ({t, y: 7.45, w: 1.5, h: 3.05, cols: 2, bars: [2.1], edge: 0.1, sill: 'sandstone'})), {t: ts[0], y: 1.1, w: 1.45, h: 2.0, cols: 2, back: 'green', depth: 0.45}, {t: ts[1], y: 1.1, w: 1.45, h: 2.0, cols: 2, back: 'sandstone', depth: 0.45}, ...ts.map((t): Light => ({t, y: 3.75, w: 1.45, h: 1.5, cols: 2, depth: 0.45}))],
    slabs: [[w / 2, 7.0, w, 0.12, 0.04, 'ochre'], ...ts.flatMap((t): Strip[] => [[t - 0.95, 1.05, 0.26, 3.5, 0.3, 'sandstone'], [t + 0.95, 1.05, 0.26, 3.5, 0.3, 'sandstone'], [t, 3.15, 1.5, 0.5, 0.12, 'green']])]});
  tympana(v.F, ts, 1.5, [10.5]);
  for (const t of ts) { archHead(b, v.F, t, 1.45, 5.25, 0.7, 'brick'); ring(b, v.F, t, 4.55, 0.74, 0.3, 'sandstone', 0.05); extrude(b, v.G, [[t - 1.3, 5.3], [t, 6.75], [t + 1.3, 5.3], [t + 1.3, 5.55], [t, 7.0], [t - 1.3, 5.55]], 'v', -0.16, -0.045, 'sandstone'); }
  wallLetters(b, v.F.f, 'SURINAME', ts[0], 3.42, 0.17, 1.2, 'stone', 0.13, 0.03); wallLetters(b, v.F.f, 'MUSEUM', ts[0], 3.2, 0.17, 1.0, 'stone', 0.13, 0.03);
  wallGable(b, v.G, {t0: 0.05, t1: w - 0.05, y0: 13.0, eave: 13.9, apex: 17.3, back: 6, wall: 'brick', roof: 'copper', boards: 'sandstone', lights: [-0.55, 0.55].map((k): Light => ({t: w / 2 - 0.05 + k, y: 13.15, w: 0.75, h: 1.6, cols: 1, bars: [1.1], edge: 0.08}))});
  ring(b, v.F, w / 2, 14.8, 1.15, 0.26, 'ochre', 0.04, 0.9);
  // one long roof with a flat top behind the gables
  pitched(b, G, [0.1, L - 0.1, 0.05, D - 0.5], EAVE + 0.02, {kind: 'pitched', ridge: 16.4, c: 'copper', run: 5, hipL: 5, hipR: 5, over: 0}, 'brick');
}
