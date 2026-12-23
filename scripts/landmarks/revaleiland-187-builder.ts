/**
 * DE NIEUWE HOUTHAVEN, Revaleiland (BAG pand 0363100012250187, 2019, 143 homes and the service point): five wings round a court in
 * tan brick on a dark brick foot, V-shaped bays and balconies on the side street, tapering brick balconies with glass rails, a top
 * storey in ribbed brick that steps back in notches, two bay towers and a lift shaft that stand over the roof. Every outer front read
 * off straightened Gemeente Amsterdam panoramas (2021, 2024, 2025, CC BY 4.0), heights 3DBAG; the court has the fronts' own rhythm.
 */
import type {BuildingTools} from './cultural-builders';
import type {Col, P2} from './modern-front-kit';
import {beginParts, buildMass, endParts, front, grid, placer, prow, ribs, slice, storeys, type Design, type Item, type MassWall} from './newbuild-kit';
import {wallLetters} from './houthavens-shell';
import source from './revaleiland-187-footprints.json';

const TOP = 18.1, SET = 14.75, STEP = 3.25;
const low = storeys(4.2, 6.2, STEP, 3), hiY: [number, number] = [15.2, 17.2], all = storeys(4.2, 6.2, STEP, 4);
const logY = storeys(4.05, 6.6, STEP, 4);
const BASE: Partial<Design> = {base: [3.8, 'greyBrick'], floors: [0, 4], cols: [], frame: 'white', railC: 'concrete', rail: 'glass', edge: 0.09};
const D = (items: Item[], more: Partial<Design> = {}): Design => ({wall: 'brick', floors: [0, 4], cols: [], ...BASE, items, ...more});
const logs = (ts: [number, number][], n = 4, from = 0): Item[] => grid(ts, logY.slice(from, n), {kind: 'loggia', deep: 1.5, c: 'brick', rail: 'none'});
const door = (t: number, w = 1.2): Item => ({t, w, y: [0.05, 2.7], kind: 'door', c: 'red'});
const shop = (t: number, w: number, cols = 2): Item => ({t, w, y: [0.25, 2.8], cols, bars: [0.72]});
const slits = (ts: number[], ys = all): Item[] => grid(ts.map(t => [t, 0.85]), ys, {bars: [0.3]});

type Notch = {t0: number; t1: number; d: number; mid?: number};
/** A wing: the four lower storeys and a top storey on a line that steps back in V-shaped notches. */
type Wing = {a: P2; z: P2; ia: P2; iz: P2; low: Design; /** where the foot of the wall changes: up to t, with its own base */ foot?: [number, [number, Col] | undefined][]; top: Item[]; notch: Notch[]; ribbed: [number, number][]; court: number};
const lerp = (a: P2, z: P2, t: number, o = 0): P2 => { const L = Math.hypot(z[0] - a[0], z[1] - a[1]), u: P2 = [(z[0] - a[0]) / L, (z[1] - a[1]) / L]; return [a[0] + u[0] * t - u[1] * o, a[1] + u[1] * t + u[0] * o]; };
const dist = (a: P2, z: P2) => Math.hypot(z[0] - a[0], z[1] - a[1]);
const courtOf = (L: number, y0: number, y1: number): Design => { const n = Math.max(1, Math.round(L / 6.5)); return D(Array.from({length: n}, (_, k) => k).flatMap(k => {
  const t = L * (k + 0.5) / n; return ([...storeys(0.6, 2.7, STEP, 1), ...storeys(4.2, 6.2, STEP, 4)] as [number, number][]).filter(y => y[0] > y0 && y[1] < y1).flatMap(y => [{t: t - 1.4, w: 1.5, y, cols: 2}, {t: t + 1.4, w: 1.9, y: [y[0] - 0.15, y[1] + 0.2] as [number, number], kind: 'balcony' as const, deep: 1.3, bw: 2.8, cols: 2, slab: 'brick' as const}] as Item[]); }), {base: undefined}); };

// the outline, counter-clockwise from the south corner
const S0: P2 = [-397.42, -145.74], S1: P2 = [-396.5, -146.55], S2: P2 = [-395.01, -146.52], E: P2 = [-339.65, -99.85], N: P2 = [-348.45, -69.6];
const M: P2 = [-391.48, -68.53], M1: P2 = [-395.49, -69.94], W0: P2 = [-428.27, -98.11], W1: P2 = [-431.9, -101], W2: P2 = [-432.93, -102.9], W3: P2 = [-432.41, -104.38];
const c1: P2 = [-408.3, -105], c2: P2 = [-392.5, -124], c3: P2 = [-360.5, -97], c4: P2 = [-361.5, -88], c5: P2 = [-387.5, -87];

const SE = D([
  ...grid([[2.4, 1], [4.1, 1]], low.slice(0, 2)), {t: 3.3, w: 2.6, y: low[2], cols: 2}, ...logs([[8, 3], [12, 2]]), ...grid([[20, 2.4], [27.1, 2.5], [30.4, 2], [37.8, 2.5], [40.9, 1.8], [49, 2], [52.1, 2.4], [59.6, 2.1]], low, {cols: 3}),
  ...logs([[23, 1.9], [34.3, 2.4], [44.3, 2], [56.2, 2]], 3), ...logs([[62.7, 2.7]]), ...slits([65.3, 67.4, 69.4], low),
  ...grid([[3.5, 1.1], [5.5, 1.1], [7.6, 1.1], [9.4, 1.1]], [[0.15, 3]], {bars: [0.75]}), shop(12.4, 1.8), {t: 15.9, w: 3.3, y: [0.1, 2.8], kind: 'door', c: 'red', cols: 2}, shop(20.2, 2.6, 3), door(23, 1.3), shop(27, 2.5), {...door(30.3, 1.9), c: 'glass'}, shop(33.8, 1.6), door(35.3), {t: 37.9, w: 2.7, y: [0.05, 2.8], kind: 'gate'}, shop(40.9, 1.8),
  door(43, 0.95), shop(44.4, 1.6), shop(48.6, 2.1), shop(52, 2.3, 3), shop(55.2, 1.7), door(56.8), shop(59.8, 3, 4), shop(62.8, 2.3), ...grid([[65.4, 0.8], [67.4, 0.8], [69.3, 0.8]], [[0.3, 2.7]], {bars: [0.7]}), {t: 71.6, w: 1.2, y: [0.05, 2.9], kind: 'door', c: 'glass'}]);
const EAST = D([...slits([2.8, 4.8, 6.8, 12.4, 14.4, 19.5, 21.5, 26.7, 28.8], low), ...logs([[9.8, 2.6], [17, 2.7], [24.1, 2.6]], 3),
  ...grid([[2.8, 0.9], [4.8, 0.9], [6.8, 0.9], [9, 0.9], [15.8, 0.9], [18, 0.9], [23.3, 0.9], [25.1, 0.9]], [[0.3, 2.7]], {bars: [0.75]}), shop(13.2, 1.8, 3), shop(20.7, 2.8, 4), shop(27.6, 2.8, 4)]);
const NORTH = D([...slits([2.4, 4.5, 9.8, 11.7, 16.8, 18.7], low), ...logs([[7.2, 2.5], [14.4, 2.5], [21.5, 2.7]], 3), ...grid([[24.6, 1.4]], low, {cols: 2}), ...logs([[28, 2], [30.9, 2]], 3), ...grid([[33.6, 1.6], [36, 1.6], [38.3, 1.6]], low, {cols: 2}), ...logs([[41.6, 1.9]], 3),
  shop(3.8, 2.4, 3), shop(6.9, 1, 1), shop(8.8, 2.6, 3), shop(12.8, 2.4, 3), shop(16.4, 2.4, 3), shop(20.6, 1.2, 1), door(22.2, 1.1), shop(24.6, 1.4), {t: 29.4, w: 4, y: [0.05, 3], kind: 'door', c: 'red', cols: 4}, ...grid([[33.6, 1.6], [36, 1.6], [38.3, 1.6]], [[0.9, 2.7]], {cols: 2})],
  {base: undefined, boxes: [[26.5, 27.3, 0, 3.1, 0.05, 'greyBrick'], [31.5, 32.3, 0, 3.1, 0.05, 'greyBrick'], [26.5, 32.3, 3.1, 3.6, 0.05, 'greyBrick']]});
const NW = D([...grid([[2.7, 1.6], [5.2, 1.6], [7.8, 1.6], [18, 1.6], [20.7, 1.6], [30, 1.6]], low, {cols: 2}), ...logs([[11, 1.7], [14, 2]], 3), ...logs([[24, 1.9], [27, 1.9]], 3), ...grid([[37.6, 2.5], [41.3, 2.4]], [[0.8, 2.8], ...logY.slice(0, 2)], {kind: 'loggia', deep: 1.5, c: 'brick', rail: 'glass'}), ...logs([[37.6, 2.5], [41.3, 2.4]], 3, 2),
  ...grid([[2.7, 1.9], [5.2, 1.6], [7.8, 2.2], [18, 2.2], [20.7, 1.6], [30, 1.9]], [[1, 2.7]], {cols: 3}), {t: 12.5, w: 4, y: [0.05, 3], kind: 'door', c: 'red', cols: 4}, {t: 25.6, w: 4, y: [0.05, 3], kind: 'door', c: 'red', cols: 4}, {t: 33.3, w: 2.1, y: [0.05, 2.8], kind: 'door', c: 'red'}],
  {base: [0.6, 'greyBrick'], boxes: [[10, 10.45, 0.6, 3.1, 0.05, 'greyBrick'], [14.55, 15, 0.6, 3.1, 0.05, 'greyBrick'], [10, 15, 3.1, 3.6, 0.05, 'greyBrick'], [23.1, 23.55, 0.6, 3.1, 0.05, 'greyBrick'], [27.65, 28.1, 0.6, 3.1, 0.05, 'greyBrick'], [23.1, 28.1, 3.1, 3.6, 0.05, 'greyBrick']]});
const SWL = 54.2, SWT: [number, number][] = [[9.2, 2.3], [21, 2.3], [33.3, 2.3], [45.2, 2.3]], V = [[13.4, 16.8], [25.4, 28.9], [37.4, 40.6]];
const PAIR: [number, number][] = [8.1, 10.2, 19.9, 21.9, 32.3, 34.4, 44.2, 46.3].map(t => [t, 1.35]);
const SW = D([...grid([[2.4, 0.85], [48.4, 0.9], [51.3, 0.85], [52.7, 0.85]], low), ...grid([[5.1, 1.4]], low, {cols: 2}), ...grid(SWT, low.slice(0, 2), {cols: 3}), ...grid(PAIR, low.slice(2), {cols: 2}), ...grid(V[1].map(t => [t, 2.3]), low.slice(0, 2), {cols: 3}),
  ...grid([...SWT, ...V.flat().map((t): [number, number] => [t, 2.3])], [[0.95, 2.75]], {cols: 3}), ...grid([[2.4, 0.8], [5.1, 1.4], [51.2, 0.9]], [[0.4, 2.7]], {bars: [0.7]}), ...V.flat().map((t): Item => ({t, w: 2.2, y: logY[2], kind: 'loggia', deep: 1.4, c: 'brick', rail: 'none'}))],
  {base: [0.8, 'greyBrick']});
const FOOT = (L: number, ts: number[]): Item[] => ts.filter(t => t < L).map(t => ({t, w: 0.8, y: [0.4, 2.8] as [number, number], bars: [0.7]}));

const WINGS: Wing[] = [
  {a: S2, z: E, ia: c2, iz: c3, low: SE, notch: [{t0: 24.2, t1: 33.2, d: 2.4}, {t0: 45.6, t1: 54.6, d: 2.4}], ribbed: [[18.2, 24.2], [33.2, 45.6], [54.6, 60.9]], court: 0,
    top: [{t: 3.3, w: 2.6, y: hiY, cols: 2}, {t: 8, w: 3, y: [14.9, 17.4], kind: 'loggia', c: 'brick', rail: 'none'}, {t: 12, w: 2, y: [14.9, 17.4], kind: 'loggia', c: 'brick', rail: 'none'}, ...grid([[19.7, 1.9], [22.8, 1.8], [35, 1.7], [38.1, 1.9], [41.2, 1.8], [44, 1.7], [56.5, 1.8], [59.5, 1.8]], [hiY], {cols: 2}), {t: 62.7, w: 2.7, y: [14.9, 17.4], kind: 'loggia', c: 'brick', rail: 'none'}, ...slits([65.3, 67.4, 69.4], [hiY])]},
  {a: E, z: N, ia: c3, iz: c4, low: EAST, notch: [], ribbed: [], court: 0, top: [...slits([2.8, 4.8, 6.8, 12.4, 14.4, 19.5, 21.5, 26.7, 28.8], [hiY]), ...grid([[9.8, 2.6], [17, 2.7], [24.1, 2.6]], [[14.9, 17.4]], {kind: 'loggia', c: 'brick', rail: 'none'})]},
  {a: N, z: M, ia: c4, iz: c5, low: NORTH, foot: [[23.3, [3.8, 'greyBrick']], [99, undefined]], notch: [{t0: 26.6, t1: 32.2, d: 2.3}], ribbed: [[23.6, 26.6], [32.2, 40.4]], court: 0, top: [...slits([2.4, 4.5, 9.8, 11.7, 16.8, 18.7], [hiY]), ...grid([[24.9, 1.4], [33.8, 1.6], [36, 1.6], [38.3, 1.6]], [hiY], {cols: 2}), ...grid([[7.2, 2.5], [14.4, 2.5], [21.5, 2.7], [41.6, 1.9]], [[14.9, 17.4]], {kind: 'loggia', c: 'brick', rail: 'none'})]},
  {a: M1, z: W0, ia: c5, iz: c1, low: NW, notch: [{t0: 9.7, t1: 15.6, d: 2.3}, {t0: 22.7, t1: 28.4, d: 2.3}], ribbed: [[0.1, 9.7], [15.6, 22.7], [28.4, 31.2]], court: 0, top: [...grid([[2.7, 1.6], [5.2, 1.6], [7.8, 1.6], [18, 1.6], [20.7, 1.6], [30, 1.6]], [hiY], {cols: 2}), ...grid([[37.6, 2.5], [41.3, 2.4]], [[14.9, 17.4]], {kind: 'loggia', c: 'brick', rail: 'none'})]},
  {a: W3, z: S0, ia: c1, iz: c2, low: SW, foot: [[5.95, [3.8, 'greyBrick']], [48.9, [0.8, 'greyBrick']], [99, [3.8, 'greyBrick']]], notch: [], ribbed: [[7, 47.3]], court: 0, top: [...grid([[2.4, 0.85], [48.4, 0.9], [51.3, 0.85], [52.7, 0.85]], [hiY]), ...grid([[5.1, 1.4], ...PAIR], [hiY], {cols: 2}), ...V.flat().map((t): Item => ({t, w: 2.2, y: [14.9, 17.4], kind: 'loggia', c: 'brick', rail: 'none'}))]},
];

export function buildRevaleiland187(_w: number, _d: number, b: BuildingTools) {
  const at = placer(source.anchor);
  beginParts();
  for (const w of WINGS) {
    const L = dist(w.a, w.z);
    const cuts = (w.foot ?? [[99, w.low.base]]).map(([t, base], k, all) => ({t0: k ? all[k - 1][0] : 0, t1: Math.min(t, L), base})) as {t0: number; t1: number; base?: [number, Col]}[];
    buildMass(b, at, {ring: [...cuts.map(c => lerp(w.a, w.z, c.t0)), w.z, w.iz, w.ia], top: SET, c: 'brick', walls: [...cuts.map(c => cuts.length === 1 ? w.low : slice(w.low, c.t0, c.t1, {base: c.base})), 'none', courtOf(dist(w.iz, w.ia), 0, SET), 'none']});
    // the top storey: its front steps back in notches with one slanted cheek, a door and a window behind each terrace
    const ring: P2[] = [w.a], walls: MassWall[] = []; let from = 0;
    const seg = (t: number) => { walls.push(D(w.top.filter(i => i.t > from && i.t < t).map(i => ({...i, t: i.t - from})), {base: undefined})); };
    for (const n of w.notch) {
      const m = (n.t0 + n.t1) / 2, p1 = lerp(w.a, w.z, n.t0), p2 = lerp(w.a, w.z, m - 1.2, n.d), p3 = lerp(w.a, w.z, m + 1.2, n.d), p4 = lerp(w.a, w.z, n.t1);
      seg(n.t0); ring.push(p1, p2, p3, p4);
      const cheek = dist(p1, p2); walls.push(D([{t: cheek / 2, w: 2, y: [14.95, 17.2], cols: 2}], {base: undefined, wall: 'ochre'}), D([{t: 1.2, w: 1.6, y: [14.95, 17.2], cols: 2}], {base: undefined, wall: 'ochre'}), D([{t: cheek / 2, w: 2, y: [14.95, 17.2], cols: 2}], {base: undefined, wall: 'ochre'}));
      from = n.t1;
      const T = front(at, p1, p4);
      prow(b, T, [[0, 0], [0.3, 0.12], [n.t1 - n.t0 - 0.3, 0.12], [n.t1 - n.t0, 0]], SET - 0.3, SET + 0.08, 'brick', {rail: 'glass', railC: 'concrete'});
    }
    seg(L); ring.push(w.z, w.iz, w.ia); walls.push('none', courtOf(dist(w.iz, w.ia), SET, TOP), 'none');
    buildMass(b, at, {ring, y0: SET - 0.01, top: TOP, c: 'brick', walls});
    const F = front(at, w.a, w.z), low2 = w.low === SW ? 10.9 : SET + 0.1;
    const skip = [...w.top, ...(w.low.items ?? [])].map((i): [number, number, number, number] => [i.t - i.w / 2, i.t + i.w / 2, i.y[0], i.y[1]]);
    for (const [a, z] of w.ribbed) ribs(b, F, a, z, low2, TOP + 0.12, 0.42, 0.14, 0.07, 'ochre', w.low === SW ? [...skip, ...V.map(([t, u]): [number, number, number, number] => [t - 1.45, u + 1.45, 9, 18.3])] : skip);
    // the balconies: a brick slab that tapers to the wall under a glass rail
    const slab = (t: number, ww: number, y: number, lean = 0) => prow(b, F, [[t - ww / 2 - 0.35, 0], [t - ww / 2 + (lean < 0 ? 0.5 : -0.35), 1.02], [t + ww / 2 + (lean > 0 ? -0.5 : 0.35), 1.02], [t + ww / 2 + 0.35, 0]], y - 0.62, y, 'brick', {rail: 'glass', railC: 'concrete'});
    if (w.low !== SW) for (const i of [...(w.low.items ?? []), ...w.top]) if (i.kind === 'loggia' && i.rail === 'none') {
      const flat = w.low === SE && i.t < 13 && i.y[0] < 10;
      if (flat) prow(b, F, [[i.t - i.w / 2, 0], [i.t - i.w / 2, 0.06], [i.t + i.w / 2, 0.06], [i.t + i.w / 2, 0]], i.y[0] - 0.1, i.y[0], 'brick', {rail: 'glass', railC: 'concrete'});
      else slab(i.t, i.w, i.y[0], w.low === SE ? (Math.round(i.t) % 2 ? 1 : -1) : 0);
    }
  }
  // the rounded corners and the splay in flat facets, in the same two tiers as the wings
  const corner = (a: P2, z: P2, c: P2, d: Design) => { for (const [y0, y1] of [[0, SET], [SET - 0.01, TOP]]) buildMass(b, at, {ring: [a, z, c], y0, top: y1, c: 'brick',
    walls: [{...d, base: y0 ? undefined : d.base, items: d.items!.filter(i => (i.y[0] > SET) === (y0 > 0))}, 'none', 'none']}); };
  const facet = (a: P2, z: P2, c: P2) => { const L = dist(a, z); corner(a, z, c, D(L > 1.3 ? [...grid([[L / 2, Math.min(1, L - 0.4)]], [...all.slice(0, 3), hiY]), ...FOOT(L, [L / 2])] : [])); };
  facet(S0, S1, c2); facet(S1, S2, c2); facet(W1, W2, c1); facet(W2, W3, c1);
  corner(W0, W1, c1, D([...grid([[1.3, 1.1], [3.4, 1.3]], [...low, hiY]), ...FOOT(dist(W0, W1), [1.2, 3.4])]));
  const LM = dist(M, M1);
  corner(M, M1, c5, D([{t: 2.1, w: 3.3, y: [0.9, 2.8], cols: 3}, ...grid([[LM / 2, 3.2]], [...logY.slice(0, 3), [14.9, 17.4]], {kind: 'loggia', c: 'brick', rail: 'none'})]));
  const FM = front(at, M, M1); for (const y of [...logY.slice(0, 3).map(q => q[0]), 14.9]) prow(b, FM, [[0.15, 0], [0.5, 1.02], [LM - 0.5, 1.02], [LM - 0.15, 0]], y - 0.62, y, 'brick', {rail: 'glass', railC: 'concrete'});
  // the side street's V-shaped bays: glazed on two storeys with V balconies over them; the middle pair has balconies only
  const F = front(at, W3, S0);
  V.forEach((p, k) => p.forEach(t => {
    const v: [number, number][] = [[t - 1.42, 0], [t - 1.42, 0.12], [t, 1.15], [t + 1.42, 0.12], [t + 1.42, 0]];
    if (k !== 1) prow(b, F, v, 3.35, 10.3, 'brick', {glaze: [[4.5, 6.3], [7.75, 9.6]], g: {frame: 'white', edge: 0.24, depth: 0.12}, margin: 0.1});
    for (const y of [logY[2][0], 14.9]) prow(b, F, v, y - (y < 12 && k !== 1 ? 0.25 : 0.75), y, 'brick', {rail: k === 2 ? 'glass' : 'solid', railC: 'concrete', railH: 0.85});
  }));
  for (const t of V) { const m = (t[0] + t[1]) / 2; prow(b, F, [[m - 0.05, 0], [m - 0.05, 0.16], [m + 0.05, 0.16], [m + 0.05, 0]], 0, 17.9, 'bronze'); }
  // the bay towers and the shafts over the roof
  const SF = front(at, S2, E), NF = front(at, M1, W0), nf = front(at, N, M);
  const bay = storeys(4.35, 6.75, STEP, 4), tall = {glaze: bay, g: {frame: 'white' as const, edge: 0.12, bars: [0.28]}, margin: 0.12};
  prow(b, SF, [[14.02, 0], [14.02, 0.72], [15.86, 1.46], [17.68, 0.73], [17.68, 0]], 3.2, 19.5, 'brick', {...tall});
  prow(b, NF, [[31.4, 0], [31.4, 0.5], [33.2, 1.47], [35, 0.75], [35.4, 0]], 3.2, 19.5, 'brick', {...tall});
  const cap = (Fr: typeof SF, t0: number, t1: number) => { prow(b, Fr, [[t0, -3], [t0, 0], [t1, 0], [t1, -3]], TOP, 19.5, 'brick', {top: 'slate'}); prow(b, Fr, [[t1, -3], [t0, -3]], TOP, 19.5, 'brick'); };
  cap(SF, 14.02, 17.68); cap(SF, 61, 64.4); cap(NF, 31.4, 35.4); cap(nf, 19.7, 23.6);
  wallLetters(b, SF.f, 'SERVICEPUNT NIEUWE HOUTHAVEN', 28.3, 3.15, 0.36, 8.2, 'white', 0, 0.05);
  endParts(b);
}
