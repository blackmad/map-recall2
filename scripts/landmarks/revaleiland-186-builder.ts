/**
 * REVALEILAND, the red block on the quay (BAG pand 0363100012250186, 2020, 96 homes): red brick in the manner of the Amsterdam School,
 * dark string courses, white windows, twin glazed bays that rise as two shafts in the middle of each front, ribbed top blocks with slit
 * windows between roof terraces, two of them with a rounded shoulder, wine-red loggias with brick balcony boxes, a white window box round
 * the north corner and a white shop front round the south one. All four fronts read off straightened Gemeente Amsterdam panoramas
 * (2021-2025, CC BY 4.0), heights 3DBAG less the quay (its ground is the water); the court has the fronts' rhythm (inferred).
 */
import type {BuildingTools} from './cultural-builders';
import {addPolys, type P2} from './modern-front-kit';
import {beginParts, box, buildMass, endParts, front, grid, placer, prow, ribs, slice, type Design, type Item, type MassWall} from './newbuild-kit';
import source from './revaleiland-186-footprints.json';

const SET = 14.7, TOP = 17.9, SHAFT = 19.6;
const R: [number, number][] = [[4.98, 6.85], [7.95, 9.75], [10.85, 12.7]], R1 = R.slice(0, 1), R23 = R.slice(1), SLIT: [number, number] = [15.05, 16.55], TW: [number, number] = [14.95, 16.6];
const L3: [number, number][] = [[4.98, 7.1], [7.9, 10.1], [10.85, 13.1]];
type Spec = {a: P2; z: P2; ia: P2; iz: P2; /** windows on all three storeys, on the first, on the second and third */ all: [number, number][]; one: [number, number][]; two: [number, number][];
  /** loggias [middle, width, storeys, middle of the brick box] */ log: [number, number, 'all' | 'one' | 'two', number][]; ground: Item[];
  /** where the foot changes, up to t */ foot: [number, 'dark' | 'red' | 'shop'][]; bays: [number, number][]; twins: [number, number];
  /** top blocks: from, to, kind, a rounded shoulder at its left (-1) or right (1) end */ blocks: [number, number, 'ribs' | 'plain', (-1 | 1)?][]; top: Item[]};
const D = (items: Item[], more: Partial<Design> = {}): Design => ({wall: 'brick', floors: [0, 4], cols: [], frame: 'white', edge: 0.1, railC: 'white', items, ...more} as Design);
const w2 = (list: [number, number][], ys: [number, number][]): Item[] => grid(list, ys, {bars: [0.42]}).map(i => ({...i, cols: i.w > 2.6 ? 3 : i.w > 1.3 ? 2 : 1}));
const slits = (t0: number, n: number): Item[] => Array.from({length: n}, (_, k) => ({t: t0 + 1.17 * k, w: 0.52, y: SLIT, edge: 0.07}));
const gw = (ts: number[], w = 1.7): Item[] => ts.map(t => ({t, w, y: [0.95, 3.35] as [number, number], cols: w > 1.3 ? 2 : 1, bars: [0.3]}));
const door = (t: number, c: 'red' | 'ochre' | 'slate' | 'glass', w = 0.95): Item => ({t, w, y: [0.04, 2.85], kind: 'door', c, frame: c === 'slate' ? 'white' : 'white'});
const pui = (list: [number, number][]): Item[] => list.map(([t, w]) => ({t, w, y: [0.12, 3.5] as [number, number], cols: 2, bars: [0.7], frame: 'bronze'}));

const E: P2 = [-205.87, 13.96], N: P2 = [-243.57, 59.43], W: P2 = [-292.93, 17.34], S0: P2 = [-255.83, -26.49], S1: P2 = [-253.67, -26.7];
const n0: P2 = [-242.6, 58.25], n1: P2 = [-244.75, 58.42], iN: P2 = [-246.5, 36], iE: P2 = [-226.5, 15], iS: P2 = [-246, -7], iW: P2 = [-271, 16];
const Lof = (a: P2, z: P2) => Math.hypot(z[0] - a[0], z[1] - a[1]);
const on = (a: P2, z: P2, t: number, o = 0): P2 => { const L = Lof(a, z), u: P2 = [(z[0] - a[0]) / L, (z[1] - a[1]) / L]; return [a[0] + u[0] * t - u[1] * o, a[1] + u[1] * t + u[0] * o]; };

const FRONTS: Spec[] = [
  {a: E, z: n0, ia: iE, iz: iN, bays: [[9.85, 2.4], [49.2, 2.3]], twins: [27.75, 30.75], foot: [[8.3, 'dark'], [57.6, 'red']],
    all: [[0.7, 1], [3.6, 1], [6.1, 2], [12.5, 0.95], [15.8, 2], [19.6, 3], [23, 1.9], [25.7, 0.85], [32.8, 0.85], [35.3, 2.2], [39, 2.9], [43.2, 2], [46.4, 0.9]], one: [], two: [[52.4, 2.2]], log: [[52.4, 2.3, 'one', 52.4]],
    blocks: [[0, 14.2, 'ribs'], [21.2, 38, 'ribs'], [45.8, 99, 'plain', -1]], top: [...slits(1.4, 11), ...slits(22.3, 3), ...slits(33.1, 4), ...w2([[48.4, 2.1], [50.8, 0.9], [54.4, 3]], [TW])],
    ground: [...pui([[2.4, 1.9], [5.7, 1.5]]), door(9.4, 'glass'), door(11.6, 'ochre'), door(13.1, 'red'), {t: 17.7, w: 6.6, y: [0.03, 2.35], kind: 'gate'}, ...gw([22.9, 26]), door(27.95, 'red'), door(30.4, 'ochre', 1.2), ...gw([32.6, 35.6]), door(37.8, 'slate'), ...gw([39.7, 42.5]), door(44.2, 'slate'), door(45.7, 'red'), door(47.4, 'ochre', 1.2), door(49.6, 'glass', 1), door(51.4, 'slate'), ...gw([54.9, 56.4], 0.85)]},
  {a: n1, z: W, ia: iN, iz: iW, bays: [], twins: [29.2, 32.5], foot: [[99, 'red']],
    all: [[19.2, 1], [22, 1.9], [24.7, 1.9], [27.6, 0.8], [34.3, 0.9], [37.4, 1.9], [40.3, 2], [43.1, 0.9]], one: [[6.4, 2], [11.7, 1.9], [50.7, 1.4], [56.2, 1.7], [58.5, 0.9], [60.8, 1.9]], two: [[4, 2.2], [8.3, 3], [54.7, 3], [60, 4]],
    log: [[8.7, 2.3, 'one', 8.7], [14.2, 2.4, 'one', 14.2], [12.9, 4.4, 'two', 14.2], [17.3, 2.4, 'all', 17.3], [45.1, 2.3, 'all', 45.1], [48.6, 2.4, 'one', 48.6], [49.4, 4.2, 'two', 48.6], [53.9, 2.1, 'one', 53.9]],
    blocks: [[0, 9.4, 'plain', 1], [22.3, 39.7, 'ribs'], [51.9, 99, 'plain']], top: [...w2([[3.3, 3], [54.7, 3], [60, 4]], [TW]), ...slits(24.2, 3), ...slits(34.9, 4)],
    ground: [...gw([2.2, 3.9, 6, 7.5], 0.85), door(9.1, 'slate'), ...gw([11.3, 12.9], 0.85), door(14.5, 'slate'), door(16.5, 'slate'), ...gw([18.3, 20.7]), door(22.7, 'slate'), ...gw([24.9, 27.4]), door(30.1, 'ochre', 1.2), door(32.6, 'red'), ...gw([34.4, 37.7]), door(39.7, 'slate'), ...gw([41.6, 44.2]), door(46.2, 'slate'), door(48, 'slate'), ...gw([49.5, 51.1], 0.85), door(53.2, 'slate'), ...gw([54.7, 56.3, 58.5, 60.2, 62], 0.85)]},
  {a: W, z: S0, ia: iW, iz: iS, bays: [], twins: [27.8, 30.95], foot: [[51.1, 'red'], [99, 'shop']],
    all: [[15.8, 2], [19.6, 3], [23.2, 1.9], [25.7, 0.85], [33, 0.85], [35.8, 2], [39.3, 3], [43, 2], [54.1, 2]], one: [[3.6, 3.1]], two: [[2.9, 2], [6.6, 2]], log: [[6.7, 2.3, 'one', 6.7], [11, 4.8, 'all', 10], [47.8, 4.9, 'all', 49]],
    blocks: [[0, 14.3, 'plain'], [21.3, 37.6, 'ribs'], [46, 99, 'plain', -1]], top: [...w2([[2.9, 2], [6.6, 2], [9, 1], [12.2, 2], [47.6, 2], [50, 1], [54.4, 3]], [TW]), ...slits(22.4, 4).slice(0, 3), ...slits(33.2, 4)],
    ground: [...gw([2.3, 3.9], 0.9), door(7.4, 'slate'), door(9.3, 'glass', 0.8), door(11.5, 'ochre', 1.1), door(13, 'red'), door(14.6, 'slate'), ...gw([16.5, 19]), door(20.7, 'slate'), ...gw([22.9, 26]), door(28.2, 'ochre', 1.1), door(30.7, 'red'), ...gw([32.9, 35.9]), door(38.2, 'slate'), ...gw([40.3, 43.5]), door(45.6, 'red'), door(47.3, 'ochre', 1.1), door(49.4, 'glass'), {t: 53.7, w: 4.4, y: [0.45, 2.8], cols: 4, frame: 'bronze'}]},
  {a: S1, z: E, ia: iS, iz: iE, bays: [], twins: [29, 32.1], foot: [[8.5, 'shop'], [19.6, 'dark'], [41, 'red'], [99, 'dark']],
    all: [[3.1, 1.9], [7.7, 3.1], [18.7, 0.9], [21.4, 2], [24.4, 2], [27, 0.85], [34.1, 0.85], [36.9, 2], [39.9, 2], [42.7, 1], [54, 2], [58.6, 3.1], [62, 1]], one: [], two: [], log: [[12.4, 4.5, 'all', 13.5], [16.7, 2.4, 'all', 16.7], [44.8, 2.2, 'all', 44.8], [48.6, 4.6, 'all', 47.7]],
    blocks: [[0, 8, 'plain', 1], [22, 39, 'ribs'], [50, 99, 'ribs']], top: [...w2([[2.6, 3.4]], [TW]), ...slits(23.6, 3), ...slits(34.4, 4), ...slits(51.2, 10)],
    ground: [{t: 3.3, w: 5.4, y: [0.45, 2.8], cols: 5, frame: 'bronze'}, {t: 7.3, w: 1.7, y: [0.45, 2.8], cols: 2, frame: 'bronze'}, ...pui([[11, 1.9], [13.8, 1.8], [16.7, 1.9]]), door(21.7, 'red', 1.2), ...gw([24.2, 26.8]), door(29.2, 'red'), door(31.9, 'ochre', 1.1), ...gw([34.2, 37.1]), door(39.7, 'red', 1.2), ...pui([[44.6, 1.5], [46.6, 1.5], [50, 1.7], [52, 1.5], [54.4, 1.9], [57.2, 1.6], [59.9, 1.9]])]},
];
const STRINGS = [4.75, 7.72, 10.62];
const ys = (k: 'all' | 'one' | 'two') => k === 'all' ? L3 : k === 'one' ? L3.slice(0, 1) : L3.slice(1);
const lowOf = (s: Spec, L: number): Design => D([...w2(s.all, R), ...w2(s.one, R1), ...w2(s.two, R23), ...s.log.flatMap(([t, w, k]) => grid([[t, w]], ys(k), {kind: 'loggia', deep: 1.8, c: 'pink', rail: 'glass', railH: 0.85})), ...s.ground],
  {soffit: 'pink', gate: 'red', boxes: [...STRINGS, 13.75].map(y => [0, L, y, y + 0.11, 0.05, 'slate'] as [number, number, number, number, number, 'slate'])});
const court = (L: number, y0: number): Design => { const n = Math.max(1, Math.round(L / 6)); return D(Array.from({length: n}, (_, k) => L * (k + 0.5) / n).flatMap(t => (y0 > 9 ? [TW] : R).flatMap((y): Item[] => [{t: t - 1.4, w: 1.9, y, cols: 2, bars: [0.42]}, {t: t + 1.5, w: 1.8, y: [y[0] - (y0 > 9 ? 0 : 0.2), y[1]], ...(y0 > 9 ? {} : {kind: 'balcony' as const, bw: 2.7, deep: 1.2, slab: 'brick' as const, rail: 'glass' as const}), cols: 2}]))); };

export function buildRevaleiland186(_w: number, _d: number, b: BuildingTools) {
  const at = placer(source.anchor);
  beginParts();
  for (const s of FRONTS) {
    const L = Lof(s.a, s.z), low = lowOf(s, L), F = front(at, s.a, s.z), foot = s.foot.map(([t, k], i) => ({t0: i ? s.foot[i - 1][0] : 0, t1: Math.min(t, L), k})).filter(f => f.t1 > f.t0);
    buildMass(b, at, {ring: [...foot.map(f => on(s.a, s.z, f.t0)), s.z, s.iz, s.ia], top: SET, c: 'brick', walls: [
      ...foot.map(f => slice(low, f.t0, f.t1, f.k === 'red' ? {base: [0.85, 'greyBrick']} : f.k === 'dark' ? {base: [4.3, 'greyBrick']} : {base: [3.4, 'sandstone'], zones: [[3.4, 4.3, 'greyBrick']]})), 'none', {d: court(Lof(s.iz, s.ia), 0), from: 3.4}, 'none']});
    // the top storey: blocks to the front, terraces between them
    const ring: P2[] = [], walls: MassWall[] = [], T = D(s.top), blocks = s.blocks.map(([a, z, ...r]) => [a, Math.min(z, L), ...r] as Spec['blocks'][number]);
    blocks.forEach(([a, z], i) => {
      ring.push(on(s.a, s.z, a), on(s.a, s.z, z)); walls.push(slice(T, a, z, {coping: [0.14, 0.05, 'slate']}));
      const nx = blocks[i + 1]; if (!nx) return;
      const len = nx[0] - z, k = Math.max(1, Math.round(len / 3.4));
      ring.push(on(s.a, s.z, z, 3)); ring.push(on(s.a, s.z, nx[0], 3));
      walls.push('plain', D(Array.from({length: k}, (_, m) => ({t: len * (m + 0.5) / k, w: 2.4, y: [14.85, 17.1] as [number, number], cols: 3}))), 'plain');
    });
    ring.push(s.iz, s.ia); walls.push('none', court(Lof(s.iz, s.ia), SET), 'none');
    buildMass(b, at, {ring, y0: SET - 0.01, top: TOP, c: 'brick', walls});
    for (const [a, z, k, sh] of blocks) {
      if (k === 'ribs') ribs(b, F, a + 0.05, z - 0.05, SET + 0.1, TOP - 0.16, 0.585, 0.16, 0.07, 'brick', [...s.top.map((i): [number, number, number, number] => [i.t - i.w / 2, i.t + i.w / 2, i.y[0], i.y[1]]), ...s.twins.map((t): [number, number, number, number] => [t - 1.6, t + 1.6, 14, 18])]);
      if (sh) { // a rounded shoulder: a quarter ellipse beside the block, as deep as the terrace
        const t0 = sh < 0 ? a : z, r = 2, H = TOP - SET, pt = (i: number): [number, number] => [t0 + sh * r * Math.sin(Math.PI / 2 * i / 6), SET + H * Math.cos(Math.PI / 2 * i / 6)];
        for (let i = 0; i < 6; i++) { const [p, y] = pt(i), [q, z2] = pt(i + 1), o = -2.99;
          addPolys(b, F.f, [{pts: sh > 0 ? [[t0, SET, 0], [q, z2, 0], [p, y, 0]] : [[t0, SET, 0], [p, y, 0], [q, z2, 0]]} as never, {pts: sh > 0 ? [[p, y, 0], [q, z2, 0], [q, z2, o], [p, y, o]] : [[q, z2, 0], [p, y, 0], [p, y, o], [q, z2, o]]}], 'brick'); }
      }
    }
    // glass on the terrace parapets
    blocks.slice(1).forEach(([a], i) => { const z0 = blocks[i][1] + (blocks[i][3] === 1 ? 2 : 0), a1 = a - (blocks[i + 1][3] === -1 ? 2 : 0); prow(b, F, [[z0, -0.3], [z0, -0.2], [a1, -0.2], [a1, -0.3]], SET, SET + 0.12, 'slate', {rail: 'glass', railC: 'slate', railH: 0.85}); });
    // glazed bays: singles on three storeys, the twins up to the shafts over the roof
    const G3: [number, number][] = [[5.05, 6.95], [7.98, 9.9], [10.88, 12.85]], g = {frame: 'white' as const, edge: 0.1, cols: 2, bars: [0.4]};
    for (const [t, w] of s.bays) prow(b, F, [[t - w / 2, 0], [t - w / 2, 0.6], [t + w / 2, 0.6], [t + w / 2, 0]], 4, 13.4, 'brick', {glaze: G3, margin: 0.06, g});
    for (const t of s.twins) { const h = 1.18;
      prow(b, F, [[t - h, 0], [t - h, 0.62], [t + h, 0.62], [t + h, 0]], 4, TOP, 'brick', {glaze: [...G3, [14.75, 17.6]], margin: 0.06, g}); prow(b, F, [[t - 0.09, 0.62], [t - 0.09, 0.74], [t + 0.09, 0.74], [t + 0.09, 0.62]], 14.75, 18.3, 'stone');
      const p = (u: number, o: number) => on(s.a, s.z, u, o); buildMass(b, at, {ring: [p(t - h, -0.62), p(t + h, -0.62), p(t + h, 2.4), p(t - h, 2.4)], y0: TOP - 0.01, top: SHAFT, c: 'brick', walls: ['plain', 'plain', 'plain', 'plain'], soffit: 'brick'}); }
    // the brick boxes of the loggias
    for (const [t, w, k, m] of s.log) for (const [y] of ys(k)) { const h = Math.min(1.22, w / 2 + 0.05); prow(b, F, [[m - h, 0], [m - h, 0.62], [m + h, 0.62], [m + h, 0]], y - 0.95, y - 0.02, 'brick', {top: 'white'}); prow(b, F, [[m - h - 0.04, 0], [m - h - 0.04, 0.66], [m + h + 0.04, 0.66], [m + h + 0.04, 0]], y - 0.1, y + 0.04, 'stone', {rail: 'glass', railC: 'stone', railH: 0.75}); }
  }
  // the rounded north and south corners, one window a storey
  const corner = (pts: P2[], inner: P2, k: number, foot: Partial<Design>, rows: [number, number][]) => { for (const [y0, y1] of [[0, SET], [SET - 0.01, TOP]]) buildMass(b, at, {ring: [...pts, inner], y0, top: y1, c: 'brick', walls: [...pts.slice(0, -1).map((p, i): MassWall => { const L = Lof(p, pts[i + 1]); return y0 ? {...D([]), coping: [0.14, 0.05, 'slate']} as Design : D([...(i === k ? grid([[L / 2, L - 0.3]], rows) : []), ...(foot.zones && L > 0.7 ? [{t: L / 2, w: L - 0.12, y: [0.45, 2.8] as [number, number], frame: 'bronze' as const}] : [])], {...foot, boxes: [...STRINGS, 13.75].map(y => [0, L, y, y + 0.11, 0.05, 'slate'] as [number, number, number, number, number, 'slate'])}); }), 'none', 'none']}); };
  corner([n0, [-243.1, 58.75], [-244.1, 58.85], n1], iN, 1, {base: [0.85, 'greyBrick']}, R23);
  corner([S0, [-255.4, -26.88], [-254.2, -27], S1], iS, 1, {base: [3.4, 'sandstone'], zones: [[3.4, 4.3, 'greyBrick']]}, R);
  // the white window box round the north corner
  const e = (t: number, o: number) => on(E, N, t, o), n = (t: number, o: number) => on(N, W, t, o), LE = Lof(E, N), cx: P2 = [N[0] + 0.05, N[1] + 0.68];
  buildMass(b, at, {ring: [e(LE - 3.15, -0.45), cx, n(6.2, -0.45), n(6.2, 0), n(1.2, 0), [-243.6, 58.6], e(LE - 1.2, 0), e(LE - 3.15, 0)], y0: 4.2, top: 7.25, c: 'sandstone', roof: 'sandstone', soffit: 'sandstone', walls: [D([{t: 1.8, w: 1.95, y: [4.95, 6.75], cols: 2, bars: [0.33, 0.66]}], {wall: 'sandstone'}), D([{t: 1, w: 0.9, y: [4.75, 6.8], bars: [0.33, 0.66]}, {t: 4.6, w: 2.9, y: [4.75, 6.8], cols: 3, bars: [0.33, 0.66]}], {wall: 'sandstone'}), 'plain', 'none', 'none', 'none', 'none', 'none']});
  buildMass(b, at, {ring: [iN, iW, iS, iE], top: 3.4, c: 'brick', roof: 'green', walls: ['none', 'none', 'none', 'none']});
  endParts(b);
}
