/**
 * Libau-eiland, the "warehouses" (BAG pand 0363100012254563, 2023, 73 homes): two rows of timber-clad sheds with low pitched metal
 * roofs and wide eaves on either side of a lane, eleven houses in turn high (four storeys) and low (three), with a two-storey front
 * building and a roof terrace along the lane, and an open green cut across both rows. Black boards at the north-west corner, wine
 * red boards with white trim and the name LIBAU at the south-west. Read off Gemeente Amsterdam panoramas of 2025-09-29 (bridge
 * end, lane, north water side) and 2024-10-16 (LIBAU gable), CC BY 4.0; the south-east water side and the far ends are out of
 * reach of the car and repeat their row's rhythm. Heights and splits 3DBAG and PDOK aerial photo.
 */
import type {BuildingTools} from './cultural-builders';
import {addPolys, planFrame, type Col, type FR, type P2} from './modern-front-kit';
import {beginParts, box, buildMass, endParts, grid, placer, rail, type Design, type Item, type MassWall} from './newbuild-kit';
import {wallLetters} from './houthavens-shell';
import source from './libau-loodsen-footprints.json';
import zuid from './libau-zuid-footprints.json';

type C = [number, number];
const A: P2 = [-134.75, -169.55], U: P2 = [0.7617, 0.6479], V: P2 = [U[1], -U[0]];
/** t along the lane from the bridge (north-east), v from the north water side across the lane */
const T = (t: number, v: number): P2 => [A[0] + U[0] * t + V[0] * v, A[1] + U[1] * t + V[1] * v];
const EXT = 6.15;
type Shed = {a: number; z: number; high: boolean; c: Col; roof: Col; trim: Col; rail: 'bars' | 'glass'; railC: Col};
const NORTH: Shed[] = [
  {a: 0, z: 25.4, high: true, c: 'blue', roof: 'slate', trim: 'blue', rail: 'bars', railC: 'bronze'},
  {a: 25.4, z: 54.1, high: false, c: 'ochre', roof: 'slate', trim: 'ochre', rail: 'glass', railC: 'concrete'},
  {a: 63.7, z: 74.7, high: false, c: 'concrete', roof: 'copper', trim: 'concrete', rail: 'glass', railC: 'concrete'},
  {a: 74.7, z: 97.7, high: true, c: 'gold', roof: 'slate', trim: 'stone', rail: 'glass', railC: 'stone'},
  {a: 97.7, z: 120.5, high: false, c: 'green', roof: 'copper', trim: 'green', rail: 'glass', railC: 'concrete'},
  {a: 120.5, z: 151.5, high: true, c: 'greyBrick', roof: 'slate', trim: 'greyBrick', rail: 'bars', railC: 'bronze'}];
const SOUTH: Shed[] = [
  {a: 0, z: 24.1, high: true, c: 'brick', roof: 'slate', trim: 'stone', rail: 'bars', railC: 'bronze'},
  {a: 24.1, z: 53.9, high: false, c: 'concrete', roof: 'copper', trim: 'concrete', rail: 'glass', railC: 'concrete'},
  {a: 63.1, z: 89.4, high: true, c: 'pink', roof: 'slate', trim: 'pink', rail: 'bars', railC: 'bronze'},
  {a: 89.4, z: 111.7, high: false, c: 'ochre', roof: 'slate', trim: 'ochre', rail: 'glass', railC: 'concrete'},
  {a: 111.7, z: 141.8, high: true, c: 'blue', roof: 'slate', trim: 'blue', rail: 'bars', railC: 'bronze'}];
const base = (s: Shed): Partial<Design> => ({floors: [0, 3], cols: [], thin: true, copingBack: true, railStep: 0.26, frame: s.trim === 'stone' ? 'white' : 'bronze', railC: s.railC, slab: 'bronze', edge: 0.08,
  ...(s.trim === 'stone' ? {surround: [0.13, 0.05, 'stone'] as [number, number, Col]} : {})});
const eave = (s: Shed) => s.high ? 12.2 : 9.3, ridge = (s: Shed) => s.high ? 13.95 : 10.95;
/** board belts between the storeys */
const belts = (s: Shed, W: number, ys: number[]): NonNullable<Design['boxes']> => ys.map(y => [0, W, y - 0.07, y + 0.07, 0.045, s.trim]);
const even = (W: number, step: number, m = 1.2): number[] => { const n = Math.max(1, Math.round((W - 2 * m) / step)); return Array.from({length: n + 1}, (_, k) => m + (W - 2 * m) * k / n); };

/** the side on the water, t from the viewer's left */
const WATER = (s: Shed, W: number): Design => {
  const it: Item[] = [];
  if (s.c === 'gold') { // light boards: triple windows in regular rows, a slim stair window between
    for (const y of [[3.6, 5.2], [6.45, 8.05], [9.35, 10.95]] as C[]) it.push(...grid([[4.6, 2.5], [W - 4.6, 2.5]], [y], {cols: 3}), {t: W / 2, w: 0.9, y});
    it.push(...grid([[4.6, 3], [W - 4.6, 3]], [[0.2, 2.7]], {cols: 3}), ...grid([[1.4, 0.9], [W - 1.4, 0.9], [W / 2, 1]], [[0.4, 2.6]]), ...grid([[1.4, 0.8], [W - 1.4, 0.8], [8.2, 0.8], [W - 8.2, 0.8]], [[3.6, 5.2], [6.45, 8.05], [9.35, 10.95]]));
  } else if (s.high) {
    const m = (d: number) => W - d * W / 25.4; // read from the bridge end
    it.push(...grid([[m(3.2), 2.2]], [[6.35, 8.4], [9.2, 11.2]], {cols: 2}), ...grid([[m(20.5), 2.2]], [[6.35, 8.4], [9.2, 11.2]], {cols: 2}), {t: m(8), w: 1.1, y: [6.1, 8.4]}, {t: m(15.7), w: 1, y: [9.1, 11.3]}, {t: m(13), w: 1, y: [6.1, 8.4]}, ...grid([[m(10.6), 0.55], [m(18), 0.55]], [[3.5, 4.6], [6.6, 7.7], [9.6, 10.7]]),
      ...grid([1.8, 3.8, 6, 8.1, 13.9, 16, 20.6, 22, 23.7].map(d => [m(d), 0.72] as C), [[2.95, 5.3]]), {t: m(3.2), w: 2.9, y: [0.2, 2.6], cols: 3}, {t: m(8), w: 1.3, y: [0.1, 2.6]}, {t: m(13.8), w: 1.5, y: [0.1, 2.6], cols: 2}, {t: m(20.9), w: 2.3, y: [0.1, 2.6], cols: 2}, {t: m(10.6), w: 0.6, y: [0.7, 1.9]});
  } else { const ts = even(W, 2.25);
    it.push(...grid(ts.map(t => [t, 0.85] as C), [[3.1, 5.45], [6.75, 8.4]]), ...grid(even(W, 4.5, 2.4).map(t => [t, 2.6] as C), [[0.15, 2.6]], {cols: 3})); }
  return {...base(s), wall: s.c, floors: [0, 3], cols: [], base: s.c === 'ochre' ? [2.85, 'pink'] : s.c === 'concrete' ? [0.4, 'greyBrick'] : undefined, items: it, boxes: belts(s, W, s.high ? [2.8, 5.85, 8.85] : [2.85, 5.85])} as Design;
};
/** the lane side above the terrace of the front building: glazing with hung balconies, slim windows between; `d` counts from the bridge end */
const LANE_UP = (s: Shed, W: number, m: (d: number) => number, open: boolean, shut = false): Design => {
  const top: C = [9.35, 11.25], mid: C = [6.35, 8.5], it: Item[] = [], bal = s.c === 'brick' ? {rail: 'solid' as const, railC: 'bronze' as const, railH: 1.15} : {rail: 'bars' as const, railC: 'bronze' as const};
  if (s.high) { for (const d of [4.9, W - 5.2]) it.push({t: m(d), w: 3, y: top, kind: 'balcony', bw: 3.9, deep: 1.7, cols: 3, ...bal}, {t: m(d), w: 3, y: mid, cols: 3}); it.push(...grid(even(W - 14.5, 1.95, 0).map(d => [m(d + 7.6), 0.75] as C), [[9.6, 11.1], [6.7, 8.2]])); }
  else it.push(...grid(even(W, 4.6, 2.3).map(d => [m(d), 2.7] as C), [[6.4, 8.55]], {cols: 3}), ...grid(even(W, 4.6, 2.3).slice(1).map(d => [m(d) + 2.2 * (m(1) > m(0) ? -1 : 1), 0.7] as C), [[6.8, 8.4]]));
  if (open) it.push(...grid([[m(1.25), 0.95]], [[3.6, 5.3], [6.55, 8.3], [9.45, 11.1]]), {t: m(1.25), w: 1.5, y: [0.05, 2.6], kind: 'door', c: 'bronze', surround: undefined});
  if (shut) it.push(...grid([[m(W - 1.3), 0.95]], (s.high ? [[0.4, 2.5], [3.6, 5.3]] : [[0.4, 2.5], [3.6, 5.3]]) as C[]));
  return {...base(s), wall: s.c, floors: [0, 3], cols: [], items: it, boxes: s.c === 'brick' ? [] : belts(s, W, s.high ? [9] : [])} as Design;
};
/** the two-storey front building on the lane */
const LANE_LOW = (s: Shed, W: number, m: (d: number) => number, end: boolean): Design => {
  const it: Item[] = [], bx: NonNullable<Design['boxes']> = [];
  if (s.c === 'brick') it.push(...grid([[m(1.7), 1.35], [m(4.1), 1.2]], [[3.5, 5.3]], {cols: 2}), ...grid([6.3, 8, 9.7, 11.3, 13, 14.6, 15.9, 17.6, 19.4].map(d => [m(d), 0.75] as C), [[3.7, 5.3]]), {t: m(1.7), w: 2, y: [0.35, 2.7], kind: 'gate'}, {t: m(4.6), w: 1.9, y: [0.35, 2.7], kind: 'gate'}, {t: m(8), w: 2, y: [0.1, 2.75], cols: 3, bars: [0.35, 0.68]}, {t: m(11.4), w: 3.2, y: [0.05, 2.7], kind: 'gate', surround: undefined}, ...grid([[m(15.4), 1], [m(18.6), 1]], [[0.1, 2.6]], {cols: 1}));
  else if (s.c === 'blue' && end) it.push(...grid([[m(2), 1.25], [m(4.5), 1.25], [m(14.6), 1.2], [m(17.2), 1.2], [m(20.3), 1.2]], [[3.15, 5.45]], {cols: 2}), ...grid([[m(7), 0.6], [m(8.6), 0.6], [m(11.8), 0.6]], [[3.6, 4.9]]), ...grid([[m(2.2), 1.2], [m(5), 1.5], [m(14.8), 1.5], [m(18), 1.3], [m(20.6), 1]], [[0.1, 2.5]], {cols: 2}), {t: m(10), w: 1.9, y: [0.05, 2.5], kind: 'door', c: 'dark'});
  else { const ds = even(W, 2.05, 1); it.push(...grid(ds.map(d => [m(d), 0.8] as C), [[3.5, 5.2]]), ...even(W, 4.1, 1.9).flatMap((d): Item[] => [{t: m(d), w: 1.1, y: [0.05, 2.45], kind: 'door', c: 'bronze'}, {t: m(d) + 1.75, w: 1.6, y: [0.5, 2.5], cols: 2}])); }
  if (s.c === 'blue' && end) bx.push([m(10) - 1.35, m(10) - 1.0, 0, 3.4, 0.5, 'bronze'], [m(10) + 1.0, m(10) + 1.35, 0, 3.4, 0.5, 'bronze'], [m(10) - 1, m(10) + 1, 2.95, 3.4, 0.5, 'bronze']);
  return {...base(s), wall: s.c, floors: [0, 3], cols: [], items: it, boxes: [...bx, ...(s.c === 'brick' ? [] : belts(s, W, [2.85]))], coping: [0.28, 0.07, s.c === 'brick' ? 'stone' : s.trim]} as Design;
};
/** the gable walls */
const GABLE = (s: Shed, W: number, kind: 'black' | 'libau' | 'far' | 'cut', flip: boolean): Design => {
  const m = (t: number) => flip ? W - t : t, hi = s.high ? 3 : 2, y = [3.6, 6.6, 9.5].slice(0, hi);
  const it: Item[] = kind === 'black' ? grid([[m(2.45), 1.35]], [[2.05, 4.45], [5, 7.4], [8.05, 10.4]], {cols: 2, bars: [0.33]})
    : kind === 'libau' ? grid([[1.95, 0.95], [4.55, 0.95], [7.2, 0.95]], [[4.25, 5.3], [7.3, 8.35], [10.3, 11.3]])
    : [...grid([[m(2.2), 1.5], [m(6.6), 1.5]], y.map(v => [v, v + 1.75] as C), {cols: 2}), {t: m(2.2), w: 1.5, y: [0.4, 2.5], cols: 2}, ...(kind === 'cut' ? [{t: m(6.6), w: 1.1, y: [0.05, 2.4] as C, kind: 'door' as const, c: 'bronze' as const}] : [])];
  const shut: NonNullable<Design['boxes']> = kind === 'libau' ? it.map(i => [i.t - 1.35, i.t - 0.63, i.y[0], i.y[1], 0.05, 'concrete']) : [];
  return {...base(s), wall: s.c, floors: [0, 3], cols: [], items: it, base: kind === 'libau' ? [0.3, 'greyBrick'] : undefined,
    boxes: [...shut, ...(kind === 'libau' ? [[0, 0.3, 0, eave(s), 0.05, 'stone'], [W - 0.3, W, 0, eave(s), 0.05, 'stone']] as NonNullable<Design['boxes']> : belts(s, W, kind === 'black' ? [1.95, 4.8, 7.75] : s.high ? [2.8, 5.85, 8.85] : [2.85, 5.85]))]} as Design;
};

type End = 'black' | 'libau' | 'far' | 'cut';
type Opt = {/** the front building stands back from the end: metres at the start and the end of a run of sheds */ notch?: (i: number, end: boolean) => number};
/** the drawing of rows of sheds in a frame of its own: t along the lane, v across it */
function yard(b: BuildingTools, at: (p: P2) => P2, T: (t: number, v: number) => P2, opt: Opt = {}) {
  const g = planFrame([0, 0], [1, 0], [0, 1]), fr = (p: P2, q: P2): FR => g.fr(at(p), at(q));
  const F0 = {origin: [0, 0], tangent: [1, 0], n: [0, 1]} as FR['f'];
  const poly = (v: [P2, number][], c: Col) => addPolys(b, F0, [{pts: v.map(([p, y]) => { const q = at(p); return [q[0], y, q[1]] as [number, number, number]; })}], c);
  /** one shed: main volume v0..v1 (the lane at `lane`), gable roof, front building from the lane line to `ext` */
  const shed = (s: Shed, prev: Shed | undefined, next: Shed | undefined, v0: number, v1: number, laneHigh: boolean, ext: number, ends: [End | null, End | null], n0: number, n1: number) => {
    const W = s.z - s.a, E = eave(s), R = ridge(s), mid = (v0 + v1) / 2, D = v1 - v0, open = n0 > 0;
    const lane = LANE_UP(s, W, laneHigh ? d => d : d => W - d, open, n1 > 0), water = WATER(s, W), a = s.a, z = s.z;
    const step = (o: Shed | undefined): MassWall => o && eave(o) < E ? {d: 'plain', from: eave(o)} : 'none';
    const lw: MassWall = open || n1 ? lane : {d: lane, from: EXT - 0.01};
    buildMass(b, at, {ring: [T(a, v0), T(a, v1), T(z, v1), T(z, v0)], top: E, c: s.c, roof: 'slate', walls: [ends[0] ? GABLE(s, D, ends[0], false) : step(prev), laneHigh ? lw : water, ends[1] ? GABLE(s, D, ends[1], true) : step(next), laneHigh ? water : lw]});
    for (const [t, F] of [[a, fr(T(a, v0), T(a, v1))], [z, fr(T(z, v1), T(z, v0))]] as [number, FR][]) { const o = t === a ? prev : next; if (!o || eave(o) < E) addPolys(b, F.f, [{pts: [[0, E, 0], [D, E, 0], [D / 2, R, 0]]}], s.c); }
    // the roof: two metal slopes with wide eaves, 18 cm thick, standing out over the open gables
    const oh = 0.85, sl = (R - E) / (D / 2), g0 = a - (!prev || eave(prev) < E ? (prev ? 0.35 : 0.8) : 0), g1 = z + (!next || eave(next) < E ? (next ? 0.35 : 0.8) : 0), k = 0.18, yE = E - oh * sl, yR = R;
    for (const [v, dir] of [[v0 - oh, -1], [v1 + oh, 1]] as C[]) {
      poly([[T(g0, v), yE + k], [T(g1, v), yE + k], [T(g1, mid), yR + k], [T(g0, mid), yR + k]], s.roof);
      poly([[T(g0, v), yE], [T(g1, v), yE], [T(g1, v), yE + k], [T(g0, v), yE + k]], s.trim === 'stone' ? 'stone' : 'bronze');
      const w = dir < 0 ? v0 : v1; poly([[T(g0, v), yE], [T(g1, v), yE], [T(g1, w), E], [T(g0, w), E]], s.trim === 'stone' ? 'concrete' : 'bronze');
      for (const [t, on] of [[g0, g0 < a], [g1, g1 > z]] as [number, boolean][]) if (on) { poly([[T(t, v), yE], [T(t, mid), yR], [T(t, mid), yR + k], [T(t, v), yE + k]], s.trim === 'stone' ? 'stone' : 'bronze'); poly([[T(t, v), yE], [T(t, mid), yR], [T(t < a ? a : z, mid), yR], [T(t < a ? a : z, v), yE]], s.trim === 'stone' ? 'concrete' : 'bronze'); }
    }
    // the front building with its terrace
    const e0 = a + n0, e1 = z - n1, x0 = laneHigh ? v1 : ext, x1 = laneHigh ? ext : v0, we = e1 - e0, low = LANE_LOW(s, we, laneHigh ? d => d : d => we - d, s.a === 0), side = (on: boolean): MassWall => on ? {...base(s), wall: s.c, floors: [0, 3], cols: [], items: [], coping: [0.28, 0.07, s.c === 'brick' ? 'stone' : s.trim]} as Design : 'none';
    buildMass(b, at, {ring: [T(e0, x0), T(e0, x1), T(e1, x1), T(e1, x0)], top: EXT, c: s.c, roof: 'concrete', walls: [side(!!ends[0]), laneHigh ? low : 'none', side(!!ends[1]), laneHigh ? 'none' : low]});
    const LF = laneHigh ? fr(T(e0, ext), T(e1, ext)) : fr(T(e1, ext), T(e0, ext));
    if (s.c !== 'brick') for (let i = 0, n = Math.ceil(LF.len / 8); i < n; i++) rail(b, LF, 0.08 + i * (LF.len - 0.16) / n, (i + 1) * (LF.len - 0.16) / n, EXT + 0.06, -0.12, s.rail, s.railC, false, 0.95, 0.24);
  };
  const row = (r: Shed[], v0: number, v1: number, laneHigh: boolean, ext: number, first: 'black' | 'libau') => r.forEach((s, i) => { const p = r[i - 1], n = r[i + 1], jp = p && Math.abs(p.z - s.a) < 0.1 ? p : undefined, jn = n && Math.abs(n.a - s.z) < 0.1 ? n : undefined;
    shed(s, jp, jn, v0, v1, laneHigh, ext, [jp ? null : i ? 'cut' : first, jn ? null : i === r.length - 1 ? 'far' : 'cut'], jp ? 0 : opt.notch?.(i, false) ?? (i ? 0 : 2.45), jn ? 0 : opt.notch?.(i, true) ?? 0); });
  return {row, fr};
}

export function buildLibauLoodsen(_w: number, _d: number, b: BuildingTools) {
  const at = placer(source.anchor);
  beginParts();
  const {row, fr} = yard(b, at, T);
  row(NORTH, 0, 9.1, true, 10.7, 'black');
  row(SOUTH, 24, 33.1, false, 22.4, 'libau');
  // the lean-to roof over the garage door of the red shed, on three posts
  const C0 = fr(T(24.1, 22.4), T(2.45, 22.4)), c0 = 24.1 - 16.2, c1 = 24.1 - 8.9;
  addPolys(b, C0.f, [{pts: [[c0, 2.95, 2], [c1, 2.95, 2], [c1, 3.42, 0.02], [c0, 3.42, 0.02]]}, {pts: [[c0, 2.8, 2], [c1, 2.8, 2], [c1, 2.95, 2], [c0, 2.95, 2]]}, {pts: [[c0, 2.8, 2], [c1, 2.8, 2], [c1, 3.27, 0.02], [c0, 3.27, 0.02]]}], 'slate');
  for (const t of [c0 + 0.15, (c0 + c1) / 2, c1 - 0.35]) box(b, C0, t, t + 0.2, 0, 2.82, 1.7, 1.9, 'bronze');
  // LIBAU on the gable
  wallLetters(b, fr(T(0, 24), T(0, 33.1)).f, 'LIBAU', 4.55, 1.65, 1.25, 4.1, 'stone', 0, 0.05);
  endParts(b);
}

/**
 * The next pair of sheds, south of the road bridge (BAG panden 0363100100091376 and ...091377, 2023): the black corner shed again,
 * a light grey low one, an open cut of 11 m, then a light grey bay and a red-brown high shed. Read off panoramas of 2025-06-17
 * (bridge end, water side) and 2025-09-29 (lane side); 3DBAG measured them half built, so the heights are those of the photos.
 */
export function buildLibauZuid(_w: number, _d: number, b: BuildingTools) {
  const B: P2 = [-124.76, -204.47], at = placer(zuid.anchor), T2 = (t: number, v: number): P2 => [B[0] - U[0] * t - V[0] * v, B[1] - U[1] * t - V[1] * v];
  beginParts();
  const {row} = yard(b, at, T2, {notch: (i, end) => i === 3 && end ? 0 : 2.5});
  row([{...NORTH[0], a: 0, z: 22.75}, {...SOUTH[1], a: 22.75, z: 38.15}, {...SOUTH[1], a: 49.2, z: 54}, {...SOUTH[2], a: 54, z: 84.3}], 0, 9, true, 10.5, 'black');
  endParts(b);
}
