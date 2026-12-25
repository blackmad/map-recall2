/**
 * REVALEILAND, the block between the Revaleiland and Memeleiland streets (BAG pand 0363100012253889, 2023, 110 homes), redone 2026-12-23
 * (it was an old 3DBAG shell with patches). Grey-brown brick round a raised court: two rounded corners of curved brick parapets on
 * concrete columns, a quay front of proud bays with recessed brick balconies over a concrete colonnade, a street front with an open
 * gallery between concrete fins, a green-side front with long steel balconies, a side front in a concrete grid, and open balconies
 * hung on two sharp corners. Read off straightened Gemeente Amsterdam panoramas (2024-2025, CC BY 4.0), heights 3DBAG (CC BY 4.0).
 */
import type {BuildingTools} from './cultural-builders';
import {strut, type P2} from './modern-front-kit';
import {beginParts, box, buildMass, endParts, front, grid, placer, prow, rail, slice, storeys, type Design, type Item, type MassWall} from './newbuild-kit';
import source from './revaleiland-121-footprints.json';

const TOP = 16.8, SET = 13.7, FOOT = 3.3, ST = 3.08;
const Y = storeys(4.6, 6.3, ST, 3), Y4: [number, number] = [13.95, 15.6], ALL: [number, number][] = [...Y, Y4];
/** the parapet bands of the balcony stacks, from the first floor up */
const BANDS: [number, number][] = [[3.3, 4.85], [6.4, 7.93], [9.5, 11.01], [12.55, 14.1], [15.65, TOP]];
const dist = (a: P2, z: P2) => Math.hypot(z[0] - a[0], z[1] - a[1]);
const on = (a: P2, z: P2, t: number, o = 0): P2 => { const L = dist(a, z), u: P2 = [(z[0] - a[0]) / L, (z[1] - a[1]) / L]; return [a[0] + u[0] * t - u[1] * o, a[1] + u[1] * t + u[0] * o]; };
const D = (items: Item[], more: Partial<Design> = {}): Design => ({wall: 'brick', floors: [0, 4], cols: [], frame: 'frame', railC: 'green', door: 'dark', gate: 'bronze', edge: 0.09, items, ...more});
const win = (ts: number[], w: number, ys: [number, number][], cols = 1): Item[] => grid(ts.map(t => [t, w]), ys, {cols});
/** the narrow windows with a dark strip under them */
const slits = (ts: number[], ys: [number, number][]): Item[] => ts.flatMap(t => ys.map(([a, z]): Item => ({t, w: 0.9, y: [a - 0.3, z], bars: [0.17]})));
const glazed = (piers: number[]): Item[] => piers.slice(1).map((p, k): Item => ({t: (p + piers[k]) / 2, w: p - piers[k] - 0.5, y: [0.1, 3], cols: Math.max(2, Math.round((p - piers[k]) / 1.1)), bars: [0.78], frame: 'bronze', ...(k % 4 === 2 ? {c: 'dark', kind: 'door'} as const : {})}));
const pierBoxes = (piers: number[]): NonNullable<Design['boxes']> => [...piers.map(p => [p - 0.24, p + 0.24, 0, 3.2, 0.12, 'concrete'] as [number, number, number, number, number, 'concrete']), [piers[0] - 0.2, piers[piers.length - 1] + 0.24, 3.2, 3.55, 0.16, 'concrete']];

const E: P2 = [-266.24, -37.36], N: P2 = [-304.35, 7.61], W0: P2 = [-347.27, -28.81], W1: P2 = [-348.71, -33.26], S0: P2 = [-332.35, -89.38], S1: P2 = [-328.6, -90.46];
const NWC: P2[] = [[-347.75, -29.35], [-348.75, -31.9]], SWC: P2[] = [[-332, -90.1], [-331.1, -90.87], [-329.6, -91]];
const cN: P2 = [-308, -17], cW: P2 = [-334, -36.5], cS: P2 = [-324.5, -67.5], cE: P2 = [-287, -40];

// the quay front, t from the rounded corner
const PIERS = [6.2, 10.3, 14.5, 18.8, 23.2, 27.3, 31, 34.6, 39.2, 42.5, 46.4, 50.1, 53.9, 57.9, 62, 65.4];
const GAPS: [number, number][] = [[23.2, 27.3], [31.8, 34.3], [39.9, 41.9], [46, 50], [55, 57.9], [62.8, 65.7]], BAYS: [number, number][] = [[18.4, 23.2], [27.3, 31.8], [34.3, 39.9], [41.9, 46], [50, 55], [57.9, 62.8]];
const ENDS = [67.3, 69.3, 71.8, 74.4, 76.4];
const SE = D([...grid([[6, 4.2], [12.9, 4.2]], Y, {cols: 4}), ...grid([[9.7, 1.9], [16.7, 2.4]], Y, {cols: 2}), ...grid([[21.1, 1.6], [29.2, 2.1], [37.2, 2.3], [44.4, 2.1], [52.5, 1.6], [60.2, 2.1]], Y.map(([a, z]) => [a - 0.25, z]), {cols: 2, bars: [0.14]}),
  ...GAPS.flatMap(([a, z]) => BANDS.slice(0, 3).map(([, y], k): Item => ({t: (a + z) / 2, w: z - a - 0.06, y: [y, BANDS[k + 1][0] + 0.12], kind: 'loggia', deep: 1.9, c: 'brick', rail: 'none'}))),
  ...slits(ENDS, Y), ...grid([[80, 2.9]], BANDS.slice(0, 3).map(([, y], k) => [y + 0.03, BANDS[k + 1][0] - 0.03]), {cols: 3}), {t: 4.1, w: 3.2, y: [0.1, 3], cols: 3, bars: [0.78], frame: 'bronze'}, ...glazed(PIERS),
  {t: 67.4, w: 2.8, y: [0.05, 3], kind: 'door', c: 'glass', frame: 'bronze'}, {t: 71.2, w: 3.1, y: [0.05, 2.9], kind: 'gate'}, {t: 75.8, w: 1.1, y: [0.4, 2.2]}, {t: 79.9, w: 2.4, y: [0.05, 2.9], kind: 'door', c: 'glass', frame: 'bronze'}], {boxes: pierBoxes([2.2, ...PIERS])});
// the street front, t from the east corner
const HIGH = [2.1, 4, 8, 9.9, 11.9, 54.8, 56.8], FINS = [18.6, 22.5, 26.4, 30.3, 34.3, 38.2, 42.1, 46.1];
const NE = D([...slits(HIGH, Y.slice(1)), ...win([...HIGH, 13.9, 15.8, 17.7, 19.7, 21.5, 23.6, 25.6, 27.5, 29.4, 31.5, 33.4, 35.2, 37.2, 39.2, 41.2, 43.1, 45, 47, 49, 50.9], 0.9, [Y[0]]),
  ...[[7.93, 9.7], [11.01, 12.8]].map(([a, z]): Item => ({t: 32.4, w: 34.2, y: [a, z], kind: 'loggia', deep: 1.8, c: 'brick', rail: 'none', cols: 18})),
  {t: 5, w: 2, y: [0.95, 3.1], cols: 2, frame: 'bronze'}, {t: 8.8, w: 1.8, y: [0.05, 3.1], kind: 'door', c: 'glass', frame: 'bronze'}, {t: 13, w: 1.8, y: [0.05, 3.1], kind: 'door', c: 'glass', frame: 'bronze'}, {t: 16.7, w: 2.3, y: [0.95, 3.1], cols: 2, frame: 'bronze'}, {t: 20.6, w: 2, y: [0.05, 3.1], kind: 'door', c: 'glass', frame: 'bronze'},
  {t: 24.7, w: 3.4, y: [0.05, 3.1], kind: 'gate', depth: 0.6}, {t: 28.9, w: 1.3, y: [0.05, 3.1], kind: 'gate'}, {t: 32, w: 1.8, y: [0.95, 3.1], cols: 2, frame: 'bronze'}, {t: 36, w: 2.6, y: [0.05, 3.1], kind: 'door', c: 'glass', frame: 'bronze'}, {t: 39.8, w: 1.7, y: [0.95, 3.1], cols: 2, frame: 'bronze'}, {t: 41.7, w: 1, y: [0.95, 3.1], frame: 'bronze'}, {t: 44.4, w: 1.6, y: [0.05, 3.1], kind: 'door', c: 'glass', frame: 'bronze'}, {t: 49.9, w: 2.4, y: [0.05, 3.1], kind: 'door', c: 'glass', frame: 'bronze'}, {t: 55.7, w: 2, y: [0.95, 3.1], cols: 2, frame: 'bronze'}]);
// the green side, t from the north corner
const NWT = [...Array.from({length: 23}, (_, k) => 6.6 + 2 * k)], RUNS: [number, number][] = [[5.3, 7.36], [7.84, 15.36], [15.84, 23.36], [23.84, 31.36], [31.84, 39.36], [39.84, 47.36]];
const NW = D([...win(NWT, 0.95, Y.map(([a, z]) => [a - 0.85, z])), ...grid([[2.6, 3.6]], BANDS.slice(0, 3).map(([, y], k) => [y + 0.03, BANDS[k + 1][0] - 0.03]), {cols: 3}), {t: 1.9, w: 1.9, y: [0.05, 2.95], kind: 'door', c: 'glass', frame: 'bronze'}, {t: 5.8, w: 1.9, y: [0.1, 2.95], cols: 2, frame: 'bronze'},
  ...[8.8, 16.8, 24.8, 32.8, 40.8].map((t): Item => ({t, w: 1.3, y: [0.05, 2.95], kind: 'door', c: 'glass', frame: 'bronze'})), ...[13, 21, 29, 37, 45].map((t): Item => ({t, w: 2.3, y: [0.1, 2.95], cols: 2, frame: 'bronze'})), {t: 49.6, w: 2.2, y: [0.1, 2.95], cols: 2, frame: 'bronze'}]);
// the side street, t from the north-west corner: the concrete grid, then wide windows
const CELL = 2.64, G0 = 8.9, CELLS = 11, WP = [...Array.from({length: 12}, (_, k) => G0 + CELL * k), 40.6, 47.8, 55];
const WEST = D([...Array.from({length: CELLS}, (_, k) => G0 + CELL * (k + 0.5)).flatMap(t => win([t], 1.25, Y.map(([a, z]) => [a - 0.05, z]), 1)), ...grid([[6.6, 2.2]], Y, {cols: 2}), ...grid([[42.4, 2.1], [45.6, 2.8], [49.6, 2.9], [53, 2.7]], Y, {cols: 3}),
  {t: 6.7, w: 3.2, y: [0.1, 3], cols: 3, frame: 'bronze'}, ...glazed(WP)], {boxes: pierBoxes(WP)});

const hang = [14.13, 15.62] as [number, number];
type WingDef = {a: P2; z: P2; ia: P2; iz: P2; d: Design; top: Item[]; notch?: [number, number, number]; skip?: [number, number]};
const WINGS: WingDef[] = [
  {a: S1, z: E, ia: cS, iz: cE, d: SE, notch: [18.4, 65.7, 4.4], skip: [2.4, 0], top: [...grid([[6, 4.2], [12.9, 4.2]], [Y4], {cols: 4}), ...grid([[9.7, 1.9], [16.7, 1.9]], [Y4], {cols: 2}), ...slits(ENDS, [[14.1, 15.6]]), {t: 80, w: 2.9, y: hang, cols: 3}]},
  {a: E, z: N, ia: cE, iz: cN, d: NE, notch: [15.2, 49.6, 4], top: slits(HIGH, [[14.1, 15.6]])},
  {a: N, z: W0, ia: cN, iz: cW, d: NW, skip: [0, 2.6], top: [...win(NWT, 0.95, [Y4]), {t: 2.6, w: 3.6, y: hang, cols: 3}]},
  {a: W1, z: S0, ia: cW, iz: cS, d: WEST, skip: [2.6, 3.3], top: [...Array.from({length: CELLS}, (_, k): Item => ({t: G0 + CELL * (k + 0.5), w: 1.25, y: Y4})), ...grid([[6.6, 2.2]], [Y4], {cols: 2}), ...grid([[42.4, 2.1], [45.6, 2.8], [49.6, 2.9], [53, 2.7]], [Y4], {cols: 3})]},
];
/** The court has the fronts' own rhythm: a window and a balcony a home (inferred). */
const court = (L: number, ys: [number, number][]): Design => { const n = Math.max(1, Math.round(L / 6.4)); return D(Array.from({length: n}, (_, k) => L * (k + 0.5) / n).flatMap(t => ys.flatMap((y): Item[] => [{t: t - 1.5, w: 1.4, y, cols: 2}, {t: t + 1.3, w: 1.9, y: [y[0] > SET ? 14.05 : y[0] - 0.4, y[1]], kind: 'balcony', bw: 2.7, deep: 1.3, cols: 2, slab: 'white'}])), {wall: 'white'}); };

export function buildRevaleiland121(_w: number, _d: number, b: BuildingTools) {
  const at = placer(source.anchor);
  beginParts();
  for (const w of WINGS) {
    const L = dist(w.a, w.z), [s0, s1] = w.skip ?? [0, 0], a = on(w.a, w.z, s0), z = on(w.a, w.z, L - s1), ia2 = s0 ? [on(w.a, w.z, s0, 2.2)] : [], iz2 = s1 ? [on(w.a, w.z, L - s1, 2.2)] : [];
    const cheek = (yes: number, y0: number): MassWall[] => yes ? [{d: 'plain', from: y0}] : [];
    // walls: front, (cheek), none, court, none, (cheek)
    buildMass(b, at, {ring: [a, z, ...iz2, w.iz, w.ia, ...ia2], top: SET, c: 'brick', walls: [slice(w.d, s0, L - s1), ...cheek(s1, FOOT), 'none', {d: court(dist(w.iz, w.ia), Y), from: 3.8}, 'none', ...cheek(s0, FOOT)]});
    const T = (t0: number, t1: number) => slice(D(w.top), t0, t1), n = w.notch;
    const ring: P2[] = [a], walls: MassWall[] = [];
    if (n) {
      ring.push(on(w.a, w.z, n[0]), on(w.a, w.z, n[0], n[2]), on(w.a, w.z, n[1], n[2]), on(w.a, w.z, n[1]));
      const len = n[1] - n[0], k = Math.round(len / 3.9); walls.push(T(s0, n[0]), 'plain', D(Array.from({length: k}, (_, i) => ({t: len * (i + 0.5) / k, w: 2.7, y: [13.85, 15.9] as [number, number], cols: 3}))), 'plain', T(n[1], L - s1));
    } else walls.push(T(s0, L - s1));
    ring.push(z, ...iz2, w.iz, w.ia, ...ia2); walls.push(...cheek(s1, SET), 'none', court(dist(w.iz, w.ia), [Y4]), 'none', ...cheek(s0, SET));
    buildMass(b, at, {ring, y0: SET - 0.01, top: TOP, c: 'brick', walls});
  }
  buildMass(b, at, {ring: [cN, cW, cS, cE], top: 3.8, c: 'brick', roof: 'green', walls: ['none', 'none', 'none', 'none']});
  // the two rounded corners: shop glass below, four curved parapets and a roof band over open loggias, concrete columns between
  for (const [c, prev, next, inner] of [[NWC, WINGS[2], WINGS[3], cW], [SWC, WINGS[3], WINGS[0], cS]] as [P2[], WingDef, WingDef, P2][]) {
    const Lp = dist(prev.a, prev.z), p = on(prev.a, prev.z, Lp - prev.skip![1]), p2 = on(prev.a, prev.z, Lp - prev.skip![1], 2.2), q = on(next.a, next.z, next.skip![0]), q2 = on(next.a, next.z, next.skip![0], 2.2), ring = [p, ...c, q], none = ['none', 'none', 'none'] as MassWall[];
    const pane = (y0: number, y1: number) => ring.slice(0, -1).map((r, i): MassWall => { const L = dist(r, ring[i + 1]); return D((L > 1.05 ? [L * 0.27, L * 0.73] : [L / 2]).flatMap(t => ([[y0, y1 - 0.66], [y1 - 0.58, y1]] as [number, number][]).map(y => ({t, w: L > 2 ? L * 0.46 - 0.4 : L > 1.05 ? L * 0.46 - 0.08 : L - 0.16, y, cols: 1, frame: 'bronze', edge: 0.06}))), {wall: L > 2 ? 'concrete' : 'bronze'}); });
    buildMass(b, at, {ring: [...ring, q2, p2], top: FOOT, c: 'concrete', walls: [...pane(0.25, 2.95), ...none]});
    for (const [y0, y1] of BANDS) buildMass(b, at, {ring: [...ring, q2, p2], y0: y0 + (y0 < 4 ? -0.01 : 0), top: y1, c: 'brick', roof: y1 === TOP ? 'slate' : 'brick', soffit: 'concrete', walls: [...ring.slice(0, -1).map((): MassWall => 'plain'), ...none]});
    const L = dist(p2, q2);
    for (const [y0, y1] of [[FOOT, SET], [SET - 0.01, TOP]]) buildMass(b, at, {ring: [p2, q2, inner], y0, top: y1, c: 'brick', walls: [D(BANDS.slice(0, 4).map(([, y], k): Item => ({t: L / 2, w: L - 0.8, y: [y + 0.02, BANDS[k + 1][0] - 0.03], cols: 4})).filter(i => (i.y[0] > SET) === (y0 > FOOT))), 'none', 'none']});
    const mid = (i: number): P2 => { const r = ring[i], f = 0.35 / dist(r, inner); return at([r[0] + (inner[0] - r[0]) * f, r[1] + (inner[1] - r[1]) * f]); };
    for (const i of [1, Math.floor(ring.length / 2), ring.length - 2]) { const [x, zz] = mid(i); for (let k = 0; k < 4; k++) strut(b, [x, BANDS[k][1] - 0.02, zz], [x, BANDS[k + 1][0] + 0.02, zz], 0.19, 'concrete', 8); }
  }
  const FS = front(at, S1, E), FN = front(at, E, N), FG = front(at, N, W0), FW = front(at, W1, S0);
  // the quay front: brick parapets before the loggias, one end further out, and the bays' parapets over the terrace with a beam between
  GAPS.forEach(([a, z], i) => { for (const [y0, y1] of BANDS.slice(0, 3)) prow(b, FS, i % 2 ? [[a + 0.03, 0], [a + 0.03, 0.8], [z - 0.03, 0.35], [z - 0.03, 0]] : [[a + 0.03, 0], [a + 0.03, 0.35], [z - 0.03, 0.8], [z - 0.03, 0]], y0 + (y0 < 4 ? 0.3 : 0), y1, 'stone'); box(b, FS, a, z, 14.25, 14.45, -0.35, -0.15, 'bronze'); });
  for (const [a, z] of BAYS) { const p = (t: number, o: number) => on(S1, E, t, o); buildMass(b, at, {ring: [p(a, 0), p(z, 0), p(z, 1.1), p(a, 1.1)], y0: SET - 0.01, top: 14.7, c: 'brick', roof: 'bronze', walls: ['plain', 'plain', 'plain', 'plain']}); }
  // open balconies on the two sharp corners
  for (const [F, t0, t1] of [[FS, 78.1, 81.88], [FG, 0.02, 5.1]] as [typeof FS, number, number][]) for (const [y0, y1] of BANDS) prow(b, F, [[t0, 0], [t0, 1.3], [t1, 1.3], [t1, 0]], y0, y1, 'stone', {top: y1 === TOP ? 'slate' : 'stone'});
  // concrete fins of the gallery
  for (const t of FINS) { box(b, FN, t - 0.14, t + 0.14, 6.9, SET, 0, 0.42, 'concrete'); box(b, FN, t - 0.14, t + 0.14, SET, 16.2, -0.5, 0.42, 'concrete'); }
  // long steel balconies on the green side
  for (const [a, z] of RUNS) for (const [y] of Y) { box(b, FG, a, z, y - 1.08, y - 0.88, 0, 1, 'concrete'); rail(b, FG, a + 0.04, z - 0.04, y - 0.88, 0.96, 'bars', 'green'); }
  for (const t of [7.6, 15.6, 23.6, 31.6, 39.6, 47.6]) box(b, FG, t - 0.2, t + 0.2, 0, 12.2, 0, 0.5, 'brick');
  // the concrete grid of the side street
  const g1 = G0 + CELL * CELLS;
  for (let k = 0; k <= CELLS; k++) box(b, FW, G0 + CELL * k - 0.1, G0 + CELL * k + 0.1, 4.3, 15.95, 0, 0.42, 'concrete');
  for (const y of [4.08, 7, 10.08, 13.16, 15.95]) box(b, FW, G0 - 0.1, g1 + 0.1, y, y + 0.22, 0, 0.45, 'concrete');
  endParts(b);
}
