/**
 * NARVA-EILAND, the south-western rows (BAG panden 250155, 250156 on the north-west quay, 247036, 247037, 247038 on the south-east
 * quay; 2018-2019): David, 2026-12-23, "why no windows? houthavens needs a redo". Brick quay houses in a dozen designs that come
 * back in a mirrored order, between taller corner buildings with stacked loggias. North-west quay read house by house off
 * straightened Gemeente Amsterdam panoramas (2022 and 2025, CC BY 4.0), as are the three gable ends on the Narva-eiland road and
 * the bridges and the south-east quay of 247036. The inner street is seen only from its north-eastern mouth: the first five
 * houses a side are read, the others carry on in the same designs. Heights over the street; 3DBAG and BAG for the outlines.
 */
import type {BuildingTools} from './cultural-builders';
import {addPolys, type Col, type P2} from './modern-front-kit';
import {beginParts, box, buildMass, buildRow, endParts, mirror, placer, rail, type Design, type Glaze, type House, type Item, type Mass, type MassWall} from './newbuild-kit';
import {pent, type Rows} from './narva-types';
import s250155 from './narva-250155-footprints.json';
import s250156 from './narva-250156-footprints.json';
import s247036 from './narva-247036-footprints.json';
import s247037 from './narva-247037-footprints.json';
import s247038 from './narva-247038-footprints.json';

type Boxes = NonNullable<Design['boxes']>;
type Extra = NonNullable<Design['extra']>;
type Loc = (t: number, d: number) => P2;
const line = (A: P2, B: P2): Loc => { const L = Math.hypot(B[0] - A[0], B[1] - A[1]), u: P2 = [(B[0] - A[0]) / L, (B[1] - A[1]) / L]; return (t, d) => [A[0] + u[0] * t - u[1] * d, A[1] + u[1] * t + u[0] * d]; };
/** t from the north-eastern road, d from the north-west face. */
const N = line([-243.69, -64.04], [-373.33, -174.21]), S = line([-225.31, -85.86], [-347.28, -189.53]);
/** Foot of the quay walls in the water, and how far the street walls run on under the floor. */
const FOOT = -2.1, SINK = 0.6;

/* ---- the quay houses ---- */
const plain = (wall: Col, items: Item[], o: Partial<Design> = {}): Design => ({wall, floors: [0], cols: [], frame: 'frame', coping: [0.2, 0.06, 'bronze'], items, ...o});
const cellar = (W: number, w = 1.5): Item[] => { const n = Math.max(1, Math.round(W / 2.3)); return Array.from({length: n}, (_, i) => ({t: W * (i + 0.5) / n, w, y: [-1.45, -0.4] as [number, number], cols: 1})); };
/** a terrace on the head of the ground floor: a white band, a slab and a glass rail */
const terrace = (a: number, z: number, y = 4.25, out = 1.1): Extra => (b, F) => { box(b, F, a, Math.min(z, F.len - 0.03), y - 0.26, y, 0, out, 'stone'); rail(b, F, a + 0.04, Math.min(z, F.len - 0.03) - 0.04, y - 0.05, out - 0.06, 'glass', 'bronze', true, 1); };
const framed = (t: number, w: number, y: [number, number], c: Col = 'stone', p = 0.12, e = 0.2): Boxes => [[t - w / 2 - e, t - w / 2, y[0], y[1] + e, p, c], [t + w / 2, t + w / 2 + e, y[0], y[1] + e, p, c], [t - w / 2, t + w / 2, y[1], y[1] + e, p, c]];
const WH = (w = 0.09): Glaze => ({surround: [w, 0.05, 'stone']});
type Make = (W: number, wall: Col, rear?: boolean) => Design;

/** three windows over a white-framed loggia, three tall windows below */
const three: Make = (W, wall, rear) => { const ts = [0.21, 0.5, 0.79].map(u => u * W);
  return plain(wall, [...ts.flatMap((t): Item[] => [{t, w: 1.05, y: [9.95, 12.2], bars: [0.35]}, {t, w: 1.05, y: [9.23, 9.92], kind: 'panel', c: 'bronze'}, {t, w: 1.05, y: [7.65, 9.2]}, ...(rear ? [] : [{t, w: 1.1, y: [0.1, 3.3], bars: [0.35]} as Item])]),
    {t: W / 2, w: W - 1.5, y: [4.25, 6.2], cols: 4, depth: 0.5}, ...(rear ? [] : cellar(W))], {boxes: framed(W / 2, W - 1.5, [4.25, 6.2]), extra: terrace(0.05, W - 0.05)}); };
/** one great window of four panes on two storeys with boarding between */
const great = (board: Col): Make => (W, wall, rear) => { const w = Math.min(4, W - 1.3);
  return plain(wall, [...([[10, 12.3], [6.95, 9.15]] as Rows).map((y): Item => ({t: W * 0.48, w, y, cols: 4, bars: [0.38], frame: board === 'stone' ? 'white' : 'frame'})), {t: W * 0.48, w, y: [9.2, 9.95], kind: 'panel', c: board}, {t: W * 0.48, w, y: [6.25, 6.9], kind: 'panel', c: board}, {t: W * 0.48, w, y: [4.4, 6.2], cols: 4, frame: board === 'stone' ? 'white' : 'frame'},
    ...(rear ? [] : [{t: W * 0.48, w: w - 0.2, y: [0.95, 3.2], cols: 4, frame: 'white', guard: ['glass', 'bronze', 0.8]} as Item, ...cellar(W)])], {boxes: [[0.05, W - 0.05, 4.12, 4.3, 0.12, 'stone']], extra: rear ? undefined : (b, F) => rail(b, F, 0.3, W - 0.3, 4.3, 0.1, 'glass', 'bronze', false, 0.8)}); };
/** a narrow window beside a box bay, and a wide window with a terrace below */
const boxbay: Make = (W, wall, rear) => { const B = Math.min(2, W * 0.42), bt = W * 0.68, wt = W * 0.29;
  return plain(wall, [...([[10, 12.1], [7.05, 9.1]] as Rows).flatMap((y): Item[] => [{t: wt, w: 1.05, y, bars: [0.35]}, {t: bt, w: B, y: [y[0] - 0.1, y[1] + 0.2], kind: 'bay', deep: 0.5, c: 'bronze', cols: 2}]), {t: bt, w: B, y: [9.33, 9.87], kind: 'panel', c: 'bronze'},
    {t: W * 0.54, w: W - 1.5, y: [4.25, 6.1], cols: 4}, ...(rear ? [] : [{t: W * 0.52, w: W - 1.4, y: [0.95, 3.2], cols: 4, guard: ['glass', 'bronze', 0.8]} as Item, ...cellar(W)])], {boxes: Array.from({length: 7}, (_, k) => [0.1, W - 0.1, 12.5 + k * 0.1, 12.55 + k * 0.1, 0.07, wall] as Boxes[0]).filter((_, k) => k % 2 === 0), extra: terrace(0.05, W - 0.05)}); };
/** a middle bay of two panes between two slits */
const slits = (c: Col): Make => (W, wall, rear) => plain(wall, [...([[9.95, 12.2], [6.7, 8.9]] as Rows).flatMap((y): Item[] => [{t: W * 0.15, w: 0.5, y}, {t: W * 0.85, w: 0.5, y}, {t: W / 2, w: 1.75, y, kind: 'bay', deep: 0.35, c, cols: 2}]), {t: W / 2, w: 1.75, y: [8.95, 9.9], kind: 'panel', c},
  {t: W / 2, w: W - 1, y: [4.15, 6.1], cols: 3, frame: c === 'stone' ? 'white' : 'frame', guard: ['glass', 'bronze', 0.8]}, ...(rear ? [] : [{t: W / 2, w: W - 0.9, y: [0.7, 3.1], cols: 3, guard: ['glass', 'bronze', 0.8]} as Item, ...cellar(W, 1.2)])], {});
/** the wide house: six small windows under brick diamonds, two storeys of projecting glass, a loggia along the ground floor */
const six: Make = (W, wall, rear) => { const ts = Array.from({length: 6}, (_, k) => W * (k + 0.72) / 6.44), w = W - 1.5;
  return plain(wall, [...ts.map((t): Item => ({t, w: 0.85, y: [10.15, 11.95], bars: [0.35]})), {t: W / 2, w: w * 0.98, y: [4.15, 6.2], cols: 7}, ...[0.14, 0.38, 0.62, 0.86].map((u): Item => ({t: 0.75 + w * u, w: w * 0.235, y: [7.15, 9.25], kind: 'bay', deep: u > 0.2 && u < 0.8 ? 0.55 : 0.3, c: 'bronze', cols: 2})),
    ...(rear ? [] : [{t: W / 2, w, y: [0.9, 3.25], kind: 'loggia', deep: 1.4, c: wall, cols: 6, rail: 'glass'} as Item, ...cellar(W)])],
  {boxes: [[0.4, W - 0.4, 9.42, 9.55, 0.6, 'stone'], [0.4, W - 0.4, 6.38, 6.52, 0.3, 'stone'], [0.4, W - 0.4, 3.75, 3.9, 0.15, 'stone'], ...ts.map(t => [t - 0.48, t + 0.48, 12.02, 13.1, 0.04, 'bronze'] as Boxes[0])],
    extra: (b, F) => addPolys(b, F.f, ts.map(t => ({pts: [[t, 12.3, 0.08], [t + 0.26, 12.56, 0.08], [t, 12.82, 0.08], [t - 0.26, 12.56, 0.08]] as [number, number, number][]})), 'ochre')}); };
/** white stripes in the brick, over the whole height */
const stripes = (y0: number, y1: number): [number, number, Col][] => { const out: [number, number, Col][] = []; for (let y = y0; y < y1; y += 0.98) out.push([y, y + 0.32, 'stone']); return out; };
const striped = (cols: [number, number][], log?: [number, number]): Make => (W, wall, rear) => plain(wall, [...([[10.15, 11.85], [6.9, 8.95], [4.45, 6.1]] as Rows).flatMap(y => cols.map(([t, w]): Item => ({t, w, y, cols: w > 1.2 ? 2 : 1, frame: 'white'}))), ...(rear ? [] : [{t: log?.[0] ?? W / 2, w: log?.[1] ?? W - 1.2, y: [0.75, 3.2], kind: 'loggia', deep: 1.4, c: 'stone', rail: 'glass'} as Item, ...cellar(W)])], {zones: stripes(rear ? 4.5 : 3.62, 13)});
/** the apartment house beside each corner: tall white-lined windows in groups, joined over two storeys */
const flats = (cols: number[], shop: [number, number], low: number[], w = 1): Make => (W, wall, rear) => plain(wall, [...cols.flatMap((t): Item[] => [{t, w, y: [9.9, 12.35], bars: [0.33], ...WH()}, {t, w, y: [6.85, 9.05], bars: [0.33]}, {t, w, y: [6.05, 6.82], kind: 'panel', c: 'bronze'}, {t, w, y: [3.8, 6.02], bars: [0.33]}]),
  ...low.map((t): Item => ({t, w, y: rear ? [0.1, 2.6] : [0.45, 2.75], bars: [0.33], ...WH()})), {t: shop[0], w: shop[1], y: [rear ? 0.1 : 0.75, 3.1], cols: 4, guard: rear ? undefined : ['glass', 'bronze', 0.9]}, ...(rear ? [] : cellar(W, 1.3))],
{boxes: cols.flatMap(t => [[t - w / 2 - 0.09, t - w / 2, 3.7, 9.15, 0.05, 'stone'], [t + w / 2, t + w / 2 + 0.09, 3.7, 9.15, 0.05, 'stone'], [t - w / 2, t + w / 2, 9.05, 9.15, 0.05, 'stone'], [t - w / 2, t + w / 2, 3.7, 3.8, 0.05, 'stone']] as Boxes)});

/* ---- walls that take their windows from their own length ---- */
const duo = (t: number, w: number, y0: number, y1: number, z0: number, z1: number): Item[] => [{t, w, y: [y0, y1], bars: [0.33], cols: 1}, {t, w, y: [y1 + 0.03, z0 - 0.03], kind: 'panel', c: 'bronze'}, {t, w, y: [z0, z1], bars: [0.33], cols: 1}];
const lined = (ts: number[], w: number, y0: number, y1: number): Boxes => ts.flatMap(t => [[t - w / 2 - 0.09, t - w / 2, y0 - 0.09, y1 + 0.09, 0.06, 'stone'], [t + w / 2, t + w / 2 + 0.09, y0 - 0.09, y1 + 0.09, 0.06, 'stone'], [t - w / 2, t + w / 2, y1, y1 + 0.09, 0.06, 'stone'], [t - w / 2, t + w / 2, y0 - 0.09, y0, 0.06, 'stone']] as Boxes);
/** a five-storey face of a corner building: pairs of tall lined windows, stacked loggias at one end */
const corner = (wall: Col, ts: number[], log?: [number, number], o: {four?: boolean; quay?: boolean; len?: number} = {}): Design => { const w = 1, up = o.four ? [] : ts, free = ts.filter(t => !log || Math.abs(t - log[0]) > log[1] / 2 + 0.6);
  return plain(wall, [...up.flatMap(t => duo(t, w, 9.6, 11.75, 12.45, 14.75)), ...free.flatMap(t => duo(t, w, 3.1, 5.2, 5.95, 8.3)), ...ts.filter(t => !o.quay || !log || Math.abs(t - log[0]) > log[1] / 2 + 0.6).map((t): Item => ({t, w, y: [0.12, 2.3], bars: [0.8], ...WH()})),
    ...(log ? [{t: log[0], w: log[1], y: [3.3, 5.75], kind: 'loggia', deep: 1.8, c: 'stone', rail: 'glass'}, {t: log[0], w: log[1], y: [6.15, 8.6], kind: 'loggia', deep: 1.8, c: 'stone', rail: 'glass'}, ...(o.quay ? [{t: log[0], w: log[1] - 0.6, y: [0.5, 2.75], cols: 4}] : [])] as Item[] : []), ...(o.quay ? cellar(o.len ?? 6, 1.3) : [])],
  {coping: [0.14, 0.07, 'stone'], boxes: [...lined(up, w, 9.6, 14.75), ...lined(free, w, 3.1, 8.3), ...(log ? framed(log[0], log[1], [3.3, 8.6], 'stone', 0.07, 0.1) : [])]}); };

/** The back of the top storeys, over the lower part on the inner street. */
const upper = (wall: Col, W: number, y0: number, rows: Rows): MassWall => { const n = Math.max(2, Math.round(W / 2.9)); return {d: plain(wall, rows.flatMap(y => Array.from({length: n}, (_, k): Item => ({t: W * (k + 0.5) / n, w: 1, y, bars: [0.33], ...WH()}))), {coping: [0.14, 0.07, 'stone']}), from: y0}; };
const UP2: Rows = [[10.15, 11.75], [12.6, 14.75]], UP1: Rows = [[12.95, 14.6]];
type Plot = {w: number; wall: Col; make: Make; flip?: boolean; pw?: Col; /** a single storey stands before its street face */ ax?: boolean};
type Ctx = {b: BuildingTools; at: (p: P2) => P2; L: Loc};
const flipIf = (d: Design, W: number, f?: boolean) => f ? mirror(d, W) : d;
/** A run of quay houses from t0; `quay` says which face stands in the water. */
function run(c: Ctx, t0: number, plots: Plot[], d0: number, d1: number, quay: 'front' | 'rear', o: {pf?: number; pr?: number; low?: Rows; top?: number} = {}) {
  const W = plots.reduce((m, p) => m + p.w, 0), roof = o.top ?? 13.35;
  const street = (p: Plot): Design => { const d = p.make(p.w, p.wall, true), n = Math.max(2, Math.round(p.w / 2)); return p.ax || d.items?.some(i => i.y[0] < 1) ? d : {...d, items: [...(d.items ?? []), ...Array.from({length: n}, (_, i): Item => ({t: p.w * (i + 0.5) / n, w: 1.05, y: i === 0 ? [0.08, 2.55] : [0.12, 2.6], ...(i === 0 ? {kind: 'door' as const, c: 'bronze' as const} : {bars: [0.3]})}))]}; };
  endParts(c.b); // buildRow starts a new set of walls
  buildRow(c.b, c.at, {front: [c.L(t0, d0), c.L(t0 + W, d0)], rear: [c.L(t0, d1), c.L(t0 + W, d1)], left: 'plain', right: 'plain', sink: SINK, ...(quay === 'front' ? {frontFoot: FOOT} : {rearFoot: FOOT}),
    houses: plots.map((p, i): House => { const top = roof - (plots.length > 4 && i === plots.length >> 1 ? 0.08 : 0), q = flipIf(p.make(p.w, p.wall), p.w, p.flip), s = flipIf(street(p), p.w, p.flip);
      return {w: p.w, top, front: quay === 'front' ? q : s, rear: quay === 'front' ? mirror(s, p.w) : mirror(q, p.w), pent: pent(o.pf ?? (quay === 'front' ? 4 : 2), o.pr ?? (quay === 'front' ? 2 : 4), top, p.pw ?? p.wall, p.make === broad ? {rail: 'bars'} : {})}; })});
  beginParts();
}
/** The single storey that stands before the houses on the inner street, with a terrace on its roof. */
function annex(c: Ctx, t0: number, t1: number, d0: number, d1: number, wall: Col, street: 'front' | 'rear', garage = false) {
  const n = Math.max(2, Math.round((t1 - t0) / 2.4)), W = t1 - t0, d = plain(wall, garage ? [{t: W * 0.62, w: Math.min(5, W * 0.6), y: [0.08, 2.6], kind: 'gate'}, {t: W * 0.16, w: 1.1, y: [0.08, 2.5], kind: 'door'}] : Array.from({length: n}, (_, i): Item => ({t: W * (i + 0.5) / n, w: 1.15, y: [0.1, 2.9], bars: [0.3], ...(i % 2 ? {kind: 'door' as const, c: 'bronze' as const} : {})})), {coping: [0.18, 0.06, 'stone']});
  const o = 0.02, walls: MassWall[] = street === 'front' ? [d, 'plain', 'none', 'plain'] : ['none', 'plain', d, 'plain'];
  if (street === 'front') walls[0] = {d: {...d, extra: (b, F) => rail(b, F, 0.1, F.len - 0.1, 3.72, -0.16, 'glass', 'bronze', false, 0.95)}, from: 0}; else walls[2] = {d: {...d, extra: (b, F) => rail(b, F, 0.1, F.len - 0.1, 3.72, -0.16, 'glass', 'bronze', false, 0.95)}, from: 0};
  buildMass(c.b, c.at, {ring: [c.L(t0 + o, d0), c.L(t1 - o, d0), c.L(t1 - o, d1), c.L(t0 + o, d1)], top: 3.75, c: wall, walls, roof: 'concrete', sink: SINK});
}
const mass = (c: Ctx, m: Omit<Mass, 'ring'> & {ring: [number, number][]}) => buildMass(c.b, c.at, {sink: m.y0 === undefined ? SINK : m.y0 > 0 ? undefined : 0, ...m, ring: m.ring.map(([t, d]) => c.L(t, d))});

/* ---- the north-west row ---- */
export function buildNarva250155(_w: number, _d: number, b: BuildingTools) {
  const c: Ctx = {b, at: placer(s250155.anchor), L: N};
  beginParts();
  // the corner on the road (ends read from 7 m)
  mass(c, {ring: [[0, 0], [6.2, 0], [6.2, 12], [0, 12]], y0: FOOT, top: 16.1, c: 'brick', walls: [corner('brick', [1.55, 3.15], [2.8, 4.6], {quay: true, len: 6.2}), {d: 'plain', from: 13.3}, upper('brick', 6.2, 9.5, UP2), corner('brick', [1.5, 3.35, 6.3, 8.1, 10.15], [10.3, 2.5])]});
  mass(c, {ring: [[0, 12], [6.2, 12], [6.2, 14.3], [0, 14.3]], top: 9.55, c: 'brick', walls: ['none', 'plain', {...corner('brick', [], [3.1, 4.6], {four: true}), items: [...(corner('brick', [], [3.1, 4.6], {four: true}).items ?? []), {t: 3.1, w: 3.6, y: [0.1, 2.5], cols: 4}]}, corner('brick', [0.95], undefined, {four: true})]});
  run(c, 6.2, [{w: 10.8, wall: 'brick', make: flats([0.95, 2.6, 6.6, 8.2, 9.8], [8.1, 4.2], [0.95, 2.6])}], 0, 16.5, 'front', {pr: 2.7});
  run(c, 17, [{w: 4.9, wall: 'pink', make: boxbay, ax: true}, {w: 5.6, wall: 'pink', make: great('stone'), ax: true}, {w: 5.7, wall: 'ochre', make: three, pw: 'stone'}, {w: 9.8, wall: 'red', make: six, ax: true}, {w: 5.6, wall: 'green', make: great('stone')}, {w: 5.7, wall: 'greyBrick', make: boxbay},
    {w: 5.5, wall: 'red', make: three, pw: 'stone'}, {w: 5.7, wall: 'ochre', make: boxbay}, {w: 10, wall: 'pink', make: striped([[1.8, 1.6], [4, 0.9], [6.2, 1], [8.6, 1.7]], [5, 8.6]), ax: true}, {w: 5.9, wall: 'green', make: three, pw: 'stone', ax: true}, {w: 4.9, wall: 'ochre', make: slits('bronze'), ax: true}], 0, 13.8, 'front');
  annex(c, 17, 27.7, 13.8, 16.5, 'greyBrick', 'rear'); annex(c, 32.3, 43.9, 13.8, 16.5, 'red', 'rear'); annex(c, 64.8, 75.6, 13.8, 16.5, 'pink', 'rear'); annex(c, 75.6, 86.3, 13.8, 16.5, 'green', 'rear');
  run(c, 86.3, [{w: 10.7, wall: 'green', make: flats([1.4, 3, 4.6, 8.6, 10.05], [3, 4.4], [8.6, 10.05])}], 0, 16.2, 'front', {pr: 2.7});
  // the corner on the bridge, cut along the path
  const R: [number, number][] = [[97, 0], [101, 0], [106.35, 12], [97, 12]];
  mass(c, {ring: R, y0: FOOT, top: 16.1, c: 'green', walls: [corner('green', [2], undefined, {quay: true, len: 4}), {d: corner('green', [4.6, 6.2, 9.4, 11.2], [1.9, 2.8]), from: FOOT}, upper('green', 9.35, 9.5, UP2), {d: 'plain', from: 13.3}]});
  mass(c, {ring: [[97, 12], [106.35, 12], [107.2, 13.9], [97, 13.9]], top: 9.55, c: 'green', walls: ['none', 'plain', {...corner('green', [6.9, 8.7], [2.8, 4.4], {four: true})}, 'plain']});
  endParts(b);
}
export function buildNarva250156(_w: number, _d: number, b: BuildingTools) {
  const c: Ctx = {b, at: placer(s250156.anchor), L: N};
  beginParts();
  const st = stripes(0.68, 16), win = (y: [number, number], ...ts: [number, number][]): Item[] => ts.map(([t, w]) => ({t, w, y, cols: w > 1.2 ? 2 : 1, frame: 'white'}));
  const TOP: [number, number] = [12.95, 14.9], U3: [number, number] = [10.3, 12], U1: [number, number] = [4.3, 5.8];
  const A: Design = plain('pink', [...win(TOP, [1.05, 1.4], [4.45, 0.9], [6.45, 0.8]), ...win(U3, [1.05, 1.4], [4.45, 0.9], [6.45, 0.8]), ...win(U1, [1.8, 1.5], [4.45, 0.9], [6.45, 0.8]), {t: 4.4, w: 6.8, y: [6.6, 8.95], kind: 'loggia', deep: 1.6, c: 'stone', rail: 'glass'}, {t: 4.4, w: 6.8, y: [0.6, 2.85], kind: 'loggia', deep: 1.6, c: 'stone', rail: 'glass'}, ...cellar(8.8)], {zones: st});
  const side = (four = false): Design => plain('pink', [...(four ? [] : win(TOP, [2, 1], [5, 1], [8, 1], [11, 1])), ...win(U3, [2, 1], [5, 1], [8, 1], [11, 1]), ...win([7.2, 9], [5, 1], [8, 1], [11, 1]), ...win(U1, [5, 1], [8, 1], [11, 1]), ...win([1, 2.9], [2, 1], [5, 1], [8, 1], [11, 1])], {zones: st});
  // the slanted end on the path; seen from the bridge
  mass(c, {ring: [[107.5, 0], [116.3, 0], [116.3, 13.8], [113.7, 13.8]], y0: FOOT, top: 16.1, c: 'pink', walls: [A, {d: 'plain', from: 13.3}, plain('pink', win([4.3, 5.8], [1.3, 1]), {zones: st}), {d: side(), from: FOOT}]});
  run(c, 116.3, [{w: 5.7, wall: 'pink', make: striped([[1.25, 0.9], [3.5, 1.8]], [2.7, 3.6])}, {w: 4.2, wall: 'pink', make: slits('stone'), ax: true}, {w: 6.1, wall: 'blue', make: great('bronze'), ax: true}, {w: 10, wall: 'ochre', make: six, ax: true}, {w: 5.6, wall: 'green', make: three, pw: 'stone'}, {w: 4.9, wall: 'brick', make: boxbay}], 0, 13.8, 'front');
  annex(c, 120.9, 132.3, 13.8, 16.5, 'pink', 'rear'); annex(c, 132.4, 143.3, 13.8, 16.5, 'greyBrick', 'rear');
  run(c, 152.8, [{w: 10.9, wall: 'red', make: flats([1.6, 3.3, 4.95, 8.8, 10.2], [3.2, 4.3], [8.8, 10.2])}], 0, 16.5, 'front', {pr: 2.7});
  mass(c, {ring: [[163.7, 0], [170.1, 0], [170.1, 12], [163.7, 12]], y0: FOOT, top: 16.1, c: 'red', walls: [corner('red', [3.4, 5.1], [3.75, 4.8], {quay: true, len: 6.4}), {d: corner('red', [1.9, 3.9, 6.6, 8.4, 10.3], [1.6, 2.6]), from: FOOT}, upper('red', 6.4, 9.5, UP2), {d: 'plain', from: 13.3}]});
  mass(c, {ring: [[163.7, 12], [170.1, 12], [170.1, 14.3], [163.7, 14.3]], y0: FOOT, top: 9.55, c: 'red', walls: ['none', {d: corner('red', [1.15], undefined, {four: true}), from: FOOT}, corner('red', [], [3.2, 4.6], {four: true}), 'plain']});
  endParts(b);
}

/* ---- the south-east row ---- */
const F5: [number, number] = [12.05, 14.25], F4: [number, number] = [9.05, 11], F3: [number, number] = [6.05, 8.3], F2: [number, number] = [3.05, 5.1], F1: [number, number] = [0.12, 2.15];
const cas = (y: [number, number], ...ts: [number, number, Col?][]): Item[] => ts.flatMap(([t, w, brick]): Item[] => [{t, w, y, cols: w > 1.3 ? 2 : 1, bars: [0.36]}, ...(brick ? [{t: t + (w + 0.95) / 2, w: 0.86, y, kind: 'panel' as const, c: brick}] : [])]);
/** the corner house: windows of two widths in a brick checker, box bays, a loggia (read from 8 m on the north-eastern road) */
const checker = (wall: Col, brick: Col, five: boolean, o: {quay?: boolean; low?: boolean} = {}): Design => plain(wall, [...(five ? cas(F5, [1.75, 1.9], [4.5, 1.9], [7.9, 0.95], [10.1, 1.95]) : []), ...cas(F4, [1.75, 1.9], [4.05, 0.95, brick], [7.3, 1.95], [10.5, 0.95]),
  ...cas(F3, [1.75, 1.9], [7.9, 0.95]), {t: 4.55, w: 1.95, y: [6, 8.5], kind: 'bay', deep: 0.7, c: wall, cols: 2}, {t: 10.1, w: 1.95, y: [6, 8.4], kind: 'loggia', deep: 1.2, c: wall, rail: 'glass'}, ...cas(F2, [1.75, 1.9], [4.05, 0.95, brick], [7.3, 1.95], [10.5, 0.95]), ...cas(F1, [1.75, 1.9], [4.5, 1.9], [7.9, 0.95], [10.1, 1.95]), ...(o.quay ? cellar(11.5) : [])], {coping: [0.3, 0.05, 'bronze']});
const pairs = (wall: Col, W: number, rows: Rows, brick?: Col, quay = false): Design => { const n = Math.max(1, Math.round(W / 2.8)); return plain(wall, [...rows.flatMap((y, r) => Array.from({length: n}, (_, k) => k).flatMap(k => { const t = W * (k + 0.5) / n; return brick && (k + r) % 2 && r ? cas(y, [t - 0.45, 0.95, brick]) : cas(y, [t, 1.85]); })), ...(quay ? cellar(W) : [])], {coping: [0.3, 0.05, 'bronze']}); };
/** two or three windows a storey */
const plainhouse = (n: number, w: number, o: {balcony?: boolean; brick?: Col; frame?: Col; cols?: number} = {}): Make => (W, wall, rear) => plain(wall, [...([[9.05, 11.2], [6.05, 8.2], [3.1, 5.3]] as Rows).flatMap((y, r) => Array.from({length: n}, (_, k): Item => ({t: W * (k + 0.5) / n, w, y, cols: o.cols ?? (w > 1.3 ? 2 : 1), bars: [0.34], frame: o.frame ?? 'frame', ...(o.balcony && r === 1 && k === n - 1 ? {kind: 'balcony' as const, deep: 1.2, bw: w + 0.5, slab: 'stone' as const, rail: 'glass' as const} : {guard: ['glass', 'bronze', 0.85, 0.07]})}))),
  ...(rear ? [] : [...Array.from({length: n}, (_, k): Item => ({t: W * (k + 0.5) / n, w, y: [0.12, 2.35], cols: o.cols ?? (w > 1.3 ? 2 : 1), frame: o.frame ?? 'frame'})), ...cellar(W)])]);
/** three slits joined by white panels over a white-framed window */
const slim: Make = (W, wall, rear) => { const ts = [0.21, 0.5, 0.79].map(u => u * W); return plain(wall, [...ts.flatMap((t): Item[] => [{t, w: 0.85, y: [9.05, 11.2], frame: 'white'}, {t, w: 0.85, y: [7.75, 9.02], kind: 'panel', c: 'stone'}, {t, w: 0.85, y: [6.55, 7.72], frame: 'white'}]), {t: W * 0.55, w: W * 0.62, y: [3.15, 5.1], cols: 3, guard: ['glass', 'bronze', 0.8, 0.07]}, ...(rear ? [] : [{t: W * 0.52, w: W * 0.7, y: [0.12, 2.2], cols: 4, frame: 'white'} as Item, ...cellar(W)])], {boxes: [...framed(W * 0.55, W * 0.62, [3.15, 5.1]), [W * 0.24, W * 0.86, 2.95, 3.15, 0.12, 'stone']]}); };
/** wide glass of four panes on each storey */
const broad: Make = (W, wall, rear) => plain(wall, [...([[8.95, 11.1], [5.95, 8.2], [2.95, 5.35]] as Rows).map((y): Item => ({t: W / 2, w: W - 1.1, y, cols: Math.max(4, Math.round(W / 1.2)), guard: ['glass', 'bronze', 0.85, 0.07]})), ...(rear ? [] : [{t: W / 2, w: W - 1.1, y: [0.12, 2.35], cols: 4} as Item, ...cellar(W)])]);
/** the bridge corner on the quay: a loggia, slits, a loggia or a two-storey white frame, tall slits */
const bridge = (wall: Col, W: number, frame2: boolean, quay = true): Design => { const n = frame2 ? 4 : 3, ts = Array.from({length: n}, (_, k) => W * (k + 0.75) / (n + 0.5)), w = 0.95;
  return plain(wall, [{t: W / 2, w: W - 1.2, y: [12.35, 14.6], kind: 'loggia', deep: 1.5, c: 'bronze', rail: 'glass'},
    ...(frame2 ? [...ts.flatMap((t): Item[] => duo(t, 0.85, 6.2, 8.2, 8.95, 11.2)), {t: W / 2, w: W - 1.4, y: [2.95, 5.1], kind: 'loggia', deep: 1.5, c: 'bronze', rail: 'glass'} as Item, {t: W / 2, w: W - 1.4, y: [0.1, 2.6], kind: 'loggia', deep: 1.5, c: 'bronze', rail: 'glass'} as Item]
      : [...ts.map((t): Item => ({t, w, y: [9.1, 11.35], ...WH(0.11)})), {t: W / 2, w: W - 1.2, y: [6.35, 8.4], kind: 'loggia', deep: 1.5, c: 'bronze', rail: 'glass'} as Item, ...ts.flatMap((t): Item[] => duo(t, w, 0.3, 2.4, 3.2, 5.4))]), ...(quay ? cellar(W) : [])],
  {coping: [0.14, 0.07, 'stone'], boxes: [...framed(W / 2, W - 1.2, [12.35, 14.6]), ...(frame2 ? framed(W / 2, W - 1.4, [0.1, 5.1]) : [...framed(W / 2, W - 1.2, [6.35, 8.4]), ...lined(ts, w, 0.3, 5.4)])]}); };
/** The other faces of a bridge corner: slits in pairs, joined two by two. */
const bridgeSide = (wall: Col, W: number, five = true): Design => { const n = Math.max(1, Math.round(W / 2.6)), ts = Array.from({length: n}, (_, k) => W * (k + 0.5) / n); return plain(wall, [...ts.flatMap((t): Item[] => [...duo(t, 0.95, 0.3, 2.4, 3.2, 5.4), ...duo(t, 0.95, 6.3, 8.3, 9.1, 11.3), ...(five ? [{t, w: 0.95, y: [12.35, 14.5]} as Item] : [])])], {coping: undefined, boxes: [...lined(ts, 0.95, 0.3, 5.4), [0.02, W, 15.76, 15.93, 0.07, 'stone']]}); };

/** Two designs on one wall, the second from `at` on. */
const beside = (a: Design, z: Design, at: number): Design => ({...a, items: [...(a.items ?? []), ...(z.items ?? []).map(i => ({...i, t: i.t + at}))], boxes: [...(a.boxes ?? []), ...(z.boxes ?? []).map(([p, q, ...o]) => [p + at, q + at, ...o] as Boxes[0])]});

export function buildNarva247038(_w: number, _d: number, b: BuildingTools) {
  const c: Ctx = {b, at: placer(s247038.anchor), L: S};
  beginParts();
  mass(c, {ring: [[0, 4.6], [11.5, 4.6], [11.5, 16.5], [0, 16.5]], y0: FOOT, top: 15.4, c: 'red', walls: [upper('red', 11.5, 12.6, UP1), {d: 'plain', from: FOOT}, checker('red', 'brick', true, {quay: true}), {d: checker('red', 'brick', true), from: FOOT}]});
  mass(c, {ring: [[0, 0], [11.5, 0], [11.5, 4.6], [0, 4.6]], top: 12.65, c: 'red', walls: [mirror(checker('red', 'brick', false), 11.6), 'plain', 'none', pairs('red', 4.6, [F4, F3, F2, F1])]});
  run(c, 11.5, [{w: 4.2, wall: 'brick', make: plainhouse(1, 1.4), ax: true}, {w: 5.2, wall: 'pink', make: plainhouse(2, 1.35, {frame: 'white', balcony: true}), pw: 'stone', ax: true}, {w: 7.6, wall: 'ochre', make: broad}], 2.9, 15.5, 'rear', {top: 12.5});
  annex(c, 11.55, 22.3, 0, 2.9, 'green', 'front', true);
  mass(c, {ring: [[28.5, 2.9], [33.05, 2.9], [43, 15.5], [28.5, 15.5]], y0: FOOT, top: 15.9, c: 'green', walls: [{d: bridgeSide('green', 4.55), from: FOOT}, {d: bridgeSide('green', 16.05), from: FOOT}, beside(bridge('green', 6.6, false), pairs('green', 7.9, [F5, F4, F3, F2, F1], undefined, true), 6.6), {d: 'plain', from: 12.4}]});
  endParts(b);
}
export function buildNarva247037(_w: number, _d: number, b: BuildingTools) {
  const c: Ctx = {b, at: placer(s247037.anchor), L: S};
  beginParts();
  // the corner on the open side of the square: the red checker house again (seen from the inner street)
  mass(c, {ring: [[58.9, 4.6], [70.4, 4.6], [70.4, 16.5], [58.9, 16.5]], y0: FOOT, top: 15.4, c: 'pink', walls: [upper('pink', 11.5, 12.6, UP1), {d: 'plain', from: FOOT}, checker('pink', 'brick', true, {quay: true}), {d: checker('pink', 'brick', true), from: FOOT}]});
  mass(c, {ring: [[58.9, 0], [70.4, 0], [70.4, 4.6], [58.9, 4.6]], top: 12.65, c: 'pink', walls: [mirror(checker('pink', 'brick', false), 11.6), 'plain', 'none', pairs('pink', 4.6, [F4, F3, F2, F1])]});
  run(c, 70.4, [{w: 5.1, wall: 'red', make: slim, pw: 'stone'}, {w: 5.4, wall: 'ochre', make: plainhouse(2, 1.8, {balcony: true}), pw: 'stone'}, {w: 5.3, wall: 'brick', make: broad}, {w: 5, wall: 'pink', make: slim}, {w: 5.6, wall: 'greyBrick', make: broad}, {w: 5.4, wall: 'brick', make: plainhouse(2, 1.8)}, {w: 5.2, wall: 'pink', make: plainhouse(2, 1.8, {balcony: true, frame: 'white'})}, {w: 4.6, wall: 'green', make: plainhouse(2, 1.3, {balcony: true}), pw: 'stone'}], 2.9, 15.4, 'rear', {top: 12.5});
  mass(c, {ring: [[112, 2.9], [114.9, 2.9], [120.55, 15.4], [112, 15.4]], y0: FOOT, top: 15.9, c: 'ochre', walls: [{d: bridgeSide('ochre', 2.9), from: FOOT}, {d: bridgeSide('ochre', 13.7), from: FOOT}, bridge('ochre', 8.55, true), {d: 'plain', from: 12.4}]});
  endParts(b);
}
export function buildNarva247036(_w: number, _d: number, b: BuildingTools) {
  const c: Ctx = {b, at: placer(s247036.anchor), L: S};
  beginParts();
  mass(c, {ring: [[121.5, 2.5], [133.5, 2.5], [133.5, 16.5], [127.45, 16.5]], y0: FOOT, top: 15.9, c: 'red', walls: [{d: bridgeSide('red', 12), from: FOOT}, {d: 'plain', from: FOOT}, bridge('red', 6.05, false), {d: bridgeSide('red', 14.8), from: FOOT}]});
  run(c, 133.5, [{w: 4.8, wall: 'brick', make: broad}, {w: 5.3, wall: 'ochre', make: plainhouse(2, 1.8, {balcony: true, frame: 'frame'}), flip: true, pw: 'stone'}, {w: 4.9, wall: 'pink', make: slim}], 2.9, 15.4, 'rear', {top: 12.5});
  // the corner on the park, dark brick with panels of yellow brick set in a lattice (quay front read from 60 m)
  const quay: Design = pairs('green', 6.3, [F5, F4, F3, F2, F1], undefined, true);
  mass(c, {ring: [[153.8, 4.6], [160.1, 4.6], [160.1, 16.5], [153.8, 16.5]], y0: FOOT, top: 15.9, c: 'green', walls: [upper('green', 6.3, 12.6, UP1), {d: mirror(checker('green', 'ochre', true), 11.9), from: FOOT}, quay, {d: 'plain', from: 12.4}]});
  mass(c, {ring: [[148.5, 0], [160.1, 0], [160.1, 4.6], [148.5, 4.6]], top: 12.65, c: 'green', walls: [checker('green', 'ochre', false), pairs('green', 4.6, [F4, F3, F2, F1]), 'none', 'plain']});
  mass(c, {ring: [[148.5, 4.6], [153.8, 4.6], [153.8, 16.5], [148.5, 16.5]], y0: FOOT, top: 12.6, c: 'green', walls: ['none', 'none', pairs('green', 5.3, [F4, F3, F2, F1], 'ochre', true), 'plain']});
  mass(c, {ring: [[148.5, 4.6], [153.8, 4.6], [153.8, 12.5], [148.5, 12.5]], y0: 12.59, top: 15.4, c: 'green', walls: [upper('green', 5.3, 12.59, UP1), 'none', plain('green', [{t: 2.65, w: 4, y: [12.75, 14.9], cols: 4}]), 'plain']});
  endParts(b);
}
