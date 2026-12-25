/**
 * Libau-eiland between park and water (2024): two U-shaped blocks of five storeys in dark red and grey brick with a cream cornice and
 * upright cream stones between the windows. West: BAG panden 0363100012570379 and ...570384 (the orange pavilion of four storeys on
 * the water). East: 0363100012570386. The bridge end, the whole west front (straightened from one pano) and the water side of the
 * west block are read off Gemeente Amsterdam panoramas of 2025-09-29 (CC BY 4.0); the east block stands behind trees there and
 * repeats the west block's houses in the order its colours show, over its own outline (BAG, aerial photo).
 */
import type {BuildingTools} from './cultural-builders';
import {type Col, type FR, type P2} from './modern-front-kit';
import {beginParts, box, buildMass, endParts, grid, placer, rail, stripes, type Design, type Item, type MassWall} from './newbuild-kit';
import west from './libau-noord-west-footprints.json';
import east from './libau-noord-oost-footprints.json';

type Boxes = NonNullable<Design['boxes']>;
type C = [number, number];
/** storeys of short and of tall windows */
const S: C[] = [[4.15, 6], [7.1, 8.95], [10.05, 11.9], [13, 14.8]], TALL: C[] = [[3.5, 5.95], [6.45, 8.9], [9.4, 11.85], [12.35, 14.8]], G0: C = [0.25, 2.8];
const BASE = {floors: [0, 3.05], cols: [], thin: true, copingBack: true, railStep: 0.3, frame: 'white', edge: 0.1, railC: 'bronze', slab: 'stone', base: [0.2, 'concrete']} satisfies Partial<Design>;
const TR = {bars: [0.36], cols: 1}, TG = {bars: [0.74], cols: 1};
/** the cream cornice standing on the wall's last 70 cm */
const crown = (top: number): Boxes => [[0, 99, top - 0.72, top - 0.1, 0.05, 'stone']];
const LID: Design['coping'] = [0.1, 0.22, 'stone'];
/** upright cream stones between the storeys */
const stones = (ts: number[], h: number, top: number, w = 0.2): Boxes => ts.flatMap(t => [3.32, 6.55, 9.5, 12.45, top - 0.95 - h / 2 + 0.2].slice(0, 5).map(y => [t - w / 2, t + w / 2, y - h / 2, y + h / 2, 0.045, 'stone'] as Boxes[number]).filter(b => b[3] < top - 0.7));
const belt = (W: number): Boxes => [[0, W, 2.98, 3.1, 0.045, 'stone']];
type House = {W: number; top: number; c: Col; d: Design};
const mk = (W: number, top: number, c: Col, items: Item[], boxes: Boxes, more: Partial<Design> = {}): House => ({W, top, c, d: {...BASE, wall: c, items, boxes: [...boxes, ...crown(top).map(b => [0, W, ...b.slice(2)] as Boxes[number])], coping: LID, ...more}});

/** corner house: windows at the edges, open balconies in a recess between them */
const CORNER = (W: number, top: number, c: Col, w1: number, bal: C, w2: number): House => { const [a, z] = bal, m = (a + z) / 2;
  return mk(W, top, c, [...grid([[w1, 0.78], [w2, 0.78]], S, {cols: 1}), ...grid([[m, z - a]], [[3.25, 6], [6.3, 8.95], [9.25, 11.9], [12.2, 14.8]], {kind: 'loggia', deep: 1.3, rail: 'none', c, cols: 3}), ...grid([[w1, 0.85], [w2, 0.85], [m - 0.75, 0.85], [m + 0.75, 0.85]], [G0], TG)],
    [...belt(W), ...stones([w1 - 0.62, w1 + 0.62, w2 - 0.62, w2 + 0.62].filter(t => t > 0.2 && t < W - 0.2), 0.75, top)], {extra: (b, F) => { for (const y of [3.2, 6.25, 9.2, 12.15]) { box(b, F, a - 0.05, z + 0.05, y - 0.2, y + 0.04, 0, 0.7, 'stone'); rail(b, F, a, z, y + 0.04, 0.64, 'bars', 'bronze', true, 1.05, 0.24); } }}); };
/** red house: tall windows in pairs, French windows alone, cream courses round the ground floor (and the first when `two`) */
const PAIRS = (W: number, top: number, c: Col, pairs: number[], french: number[], door: number | null, two = false): House => {
  const ts = pairs.flatMap(t => [t - 0.6, t + 0.6]), up = [...grid(ts.map(t => [t, 0.85] as C), TALL, TR), ...grid(french.map(t => [t, 1.15] as C), TALL, {frame: 'bronze', cols: 2})];
  const low: Item[] = [...grid(ts.filter(t => door === null || Math.abs(t - door) > 1.1).map(t => [t, 0.85] as C), [G0], TG), ...french.filter(t => t !== door).map(t => ({t, w: 1.2, y: G0, ...TG, cols: 2})), ...(door === null ? [] : [{t: door, w: 1.1, y: [0.05, 2.75] as C, kind: 'door' as const, c: 'pink' as const, surround: [0.16, 0.06, 'stone'] as [number, number, Col]}])];
  return mk(W, top, c, [...up, ...low], [...stripes(low.map(i => i.kind === 'door' ? {...i, w: 1.5, y: [0, 3] as C} : i), 0.02, W - 0.02, [0.45, 1.3, 2.15, 2.95], 0.18, 0.035, 'stone'), ...(two ? stripes(up, 0.02, W - 0.02, [3.75, 4.5, 5.25], 0.18, 0.035, 'stone') : []), ...stones(pairs, 0.34, top, 0.24), ...french.flatMap(t => TALL.map(y => [t - 0.6, t + 0.6, y[1] + 0.02, y[1] + 0.3, 0.035, 'stone'] as Boxes[number]))],
    {extra: (b, F) => { for (const t of french) for (const y of TALL) rail(b, F, t - 0.58, t + 0.58, y[0] + 0.02, 0.06, 'bars', 'bronze', false, 1, 0.3); }}); };
const GREY = (W: number, top: number, ts: number[], st: number[], door: number): House => mk(W, top, 'greyBrick', [...grid(ts.map(t => [t, 0.85] as C), S, {cols: 1}), ...ts.map((t, i) => i === door ? {t, w: 1, y: [0.05, 2.75] as C, kind: 'door' as const, c: 'pink' as const} : {t, w: 0.9, y: G0, ...TG})], stones(st, 0.8, top));
const LINK = (W: number, top: number): House => ({W, top, c: 'greyBrick', d: {...BASE, wall: 'greyBrick', frame: 'bronze', items: [...grid([[W / 2 + 0.1, 1.15]], TALL, {cols: 2}), {t: W / 2 + 0.1, w: 1.1, y: [0.05, 2.7], kind: 'door', c: 'pink'}], extra: (b, F) => { for (const y of TALL) rail(b, F, W / 2 - 0.48, W / 2 + 0.68, y[0] + 0.02, 0.06, 'bars', 'bronze', false, 1, 0.3); }}});
/** the short ends: pairs of windows and rows of upright stones */
const END = (W: number, top: number, c: Col, ts: number[], st: number[], more: Item[] = [], h = 0.85): Design => mk(W, top, c, [...grid(ts.map(t => [t, 0.85] as C), S, {cols: 1}), ...grid(ts.map(t => [t, 0.85] as C), [G0], TG), ...more], [...belt(W), ...stones(st, h, top)]).d;
const YARD = (W: number, top: number, c: Col, french: number[], win: number[] = []): Design => mk(W, top, c, [...grid(french.map(t => [t, 1.25] as C), [[0.3, 2.8], ...TALL], {cols: 2}), ...grid(win.map(t => [t, 0.85] as C), [G0, ...S], {cols: 1})], [], {extra: (b, F) => { for (const t of french) for (const y of TALL) rail(b, F, t - 0.62, t + 0.62, y[0] + 0.02, 0.06, 'glass', 'bronze', false, 1); }}).d;
/** galleries before the yard side: cream wall, doors and windows, white railings from house to house */
const GALLERY = (W: number, top: number, from: number, to: number): Design => { const n = Math.max(2, Math.round(W / 3.1));
  return {...BASE, wall: 'stone', items: Array.from({length: n}, (_, k) => W * (k + 0.5) / n).flatMap((t, k) => [0.15, 3.2, 6.15, 9.1, 12.05].map(y => (k % 2 ? {t, w: 1.05, y: [y, y + 2.3] as C, kind: 'door' as const, c: 'greyBrick' as const} : {t, w: 1.7, y: [y + 0.8, y + 2.3] as C, cols: 2}))).filter(i => i.y[1] < top - 0.3), coping: LID,
    extra: (b, F) => { for (const y of [3.15, 6.1, 9.05, 12]) { box(b, F, from, to, y - 0.22, y, 0, 1.45, 'concrete'); rail(b, F, from + 0.03, to - 0.03, y, 1.4, 'bars', 'stone', true, 1.1, 0.34); } }}; };

type Frame = (t: number, v: number) => P2;
const frame = (A: P2, B: P2): Frame => { const L = Math.hypot(B[0] - A[0], B[1] - A[1]), U: P2 = [(B[0] - A[0]) / L, (B[1] - A[1]) / L]; return (t, v) => [A[0] + U[0] * t - U[1] * v, A[1] + U[1] * t + U[0] * v]; };
/** the row along the park: every house its own volume, sides only where it rises over its neighbour */
function parkRow(b: BuildingTools, at: (p: P2) => P2, T: Frame, hs: House[], D: number, left: MassWall, right: MassWall, rear: (a: number, z: number, h: House) => MassWall) {
  let t = 0;
  hs.forEach((h, i) => { const over = (o?: House): MassWall => o && h.top > o.top + 0.02 ? {d: 'plain', from: o.top} : 'none';
    buildMass(b, at, {ring: [T(t, 0), T(t + h.W, 0), T(t + h.W, D), T(t, D)], top: h.top, c: h.c, roof: 'concrete', walls: [h.d, i === hs.length - 1 ? right : over(hs[i + 1]), rear(t, t + h.W, h), i ? over(hs[i - 1]) : left]}); t += h.W; });
}
const clip = (d: Design, a: number, z: number): Design => ({...d, items: d.items!.filter(i => i.t - i.w / 2 > a + 0.05 && i.t + i.w / 2 < z - 0.05).map(i => ({...i, t: i.t - a})),
  boxes: d.boxes!.filter(x => x[1] > a && x[0] < z && (x[1] - x[0] > 1 || x[0] >= a && x[1] <= z)).map(x => [Math.max(0, x[0] - a), Math.min(z - a, x[1] - a), ...x.slice(2)] as Boxes[number])});

/** a leg down to the water: its outer wall runs on in the plane of the park row's end */
function leg(b: BuildingTools, at: (p: P2) => P2, T: Frame, t0: number, t1: number, v0: number, v1: number, top: number, c: Col, w: {outer: Design; water: Design; yard: Design; outerLeft: boolean}) {
  const len = v1 - v0, o = w.outerLeft ? clip(w.outer, 0, len) : clip(w.outer, v0, v1);
  buildMass(b, at, {ring: [T(t0, v0), T(t1, v0), T(t1, v1), T(t0, v1)], top, c, roof: 'concrete', walls: ['none', w.outerLeft ? w.yard : o, w.water, w.outerLeft ? o : w.yard]});
}
const RED: Col = 'red', BROWN: Col = 'brick';
const loggia = (t: number, w: number): Item[] => grid([[t, w]], [[3.3, 5.7], [6.3, 8.65], [9.25, 11.6], [12.2, 14.55]], {kind: 'loggia', deep: 1.5, c: 'brick', cols: 2});

export function buildLibauNoordWest(_w: number, _d: number, b: BuildingTools) {
  const at = placer(west.anchor), T = frame([-118.58, -106.05], [-159.2, -140.52]), L = 53.28, D = 9.8, V = 20;
  beginParts();
  const row = [CORNER(6.9, 16, BROWN, 1.2, [1.95, 4.95], 6.15), PAIRS(17.2, 15.65, RED, [1.65, 7.2, 10.25, 15.9], [4.35, 13], 4.35), LINK(2.8, 15.5), GREY(10, 16.3, [1, 2.3, 4, 5.1, 6.4, 8.1, 9.4], [1.62, 3.35, 7.05, 8.75], 4), PAIRS(9, 15.65, RED, [1.55, 4.45, 7.35], [], 4.45, true), CORNER(7.38, 16.5, BROWN, 1, [1.9, 5], 6.2)];
  const sw = END(V, 16.5, BROWN, [2.35, 3.6, 7.9, 9.1, 10.75, 12, 16.6, 17.8], [0.5, 2.98, 5.8, 8.5, 11.35, 14.2, 17.2, 19.5]);
  const ne = END(V, 16, BROWN, [2.2, 3.4, 8, 9.2, 11, 12.2, 16.4, 17.6], [0.5, 2.8, 5.8, 8.6, 11.6, 14.2, 17, 19.5]);
  parkRow(b, at, T, row, D, clip(ne, V - D, V), clip(sw, 0, D), (a, z, h) => a < 0.1 ? 'none' : z > L - 0.1 ? 'none' : GALLERY(h.W, h.top, a < 7 ? 0.8 : 0, z > 45 ? h.W - 0.9 : h.W));
  leg(b, at, T, L - 8.3, L, D, V, 16.5, BROWN, {outer: sw, outerLeft: false, water: END(8.3, 16.5, BROWN, [1.1, 2.25, 4.6, 5.75], [0.4, 1.68, 3.5, 5.18, 6.5], [...loggia(7.35, 1.3)]), yard: YARD(V - D, 16.5, 'ochre', [4.6], [8.4])});
  leg(b, at, T, 0, 7.7, D, V, 16, BROWN, {outer: ne, outerLeft: true, water: {...YARD(7.7, 16, 'ochre', [5.9], [3.9]), items: [...YARD(7.7, 16, 'ochre', [5.9], [3.9]).items!, ...loggia(1.7, 2.3)]}, yard: YARD(V - D, 16, 'ochre', [4.3], [9.2])});
  // the parts of the end houses behind the row, up to the legs' own width
  buildMass(b, at, {ring: [T(L - 8.3, D - 0.03), T(L - 7.38, D - 0.03), T(L - 7.38, D), T(L - 8.3, D)], y0: 15.6, top: 16.5, c: BROWN, walls: ['plain', 'none', 'none', 'none']});
  // the pavilion on the water
  const p0 = 21.7, p1 = 30.7, top = 13.4, four: C[] = [[0.3, 2.75], [3.5, 5.75], [6.45, 8.7], [9.4, 11.65]], glass = (ts: number[]): Design['extra'] => (bb, F) => { for (const t of ts) for (const y of four.slice(1)) rail(bb, F, t - 0.45, t + 0.45, y[0] + 0.02, 0.05, 'glass', 'bronze', false, 0.95); };
  const cap: Partial<Design> = {coping: LID}, tops = (ts: number[], W: number): Boxes => [...belt(W), [0, W, top - 0.8, top - 0.1, 0.05, 'stone'], ...ts.map(t => [t - 0.1, t + 0.1, top - 1.45, top - 0.8, 0.045, 'stone'] as Boxes[number])];
  const water: Design = {...BASE, ...cap, wall: 'ochre', items: grid([[1.3, 0.95], [3.4, 0.95], [5.55, 0.95], [7.7, 0.95]], four, {cols: 1}), boxes: tops([1.3, 3.4, 5.55, 7.7], 9), extra: glass([1.3, 3.4, 5.55, 7.7])};
  const flank = (m: (t: number) => number): Design => ({...BASE, ...cap, wall: 'ochre', items: [...grid([[m(1.7), 1.1]], four, {cols: 1}), {t: m(8), w: 1.2, y: four[0], cols: 1}, ...grid([[m(8), 1.2]], four.slice(1), {kind: 'balcony', bw: 3.4, shift: m(0) > 5 ? 0.7 : -0.7, deep: 1.5, cols: 1, slab: 'stone'})], boxes: tops([m(1.7), m(4), m(6.5), m(8.8)], 9.8)});
  buildMass(b, at, {ring: [T(p0, D + 1.5), T(p1, D + 1.5), T(p1, V), T(p0, V)], top, c: 'ochre', roof: 'concrete', walls: [{...BASE, wall: 'ochre', items: grid([[2.4, 1], [6.6, 1]], four, {cols: 1})}, flank(t => t - 0.5), water, flank(t => 9.8 - t)]});
  buildMass(b, at, {ring: [T(25, 12), T(29, 12), T(29, 16), T(25, 16)], y0: top - 0.01, top: 14.8, c: 'ochre', walls: ['plain', 'plain', 'plain', 'plain']});
  endParts(b);
}

export function buildLibauNoordOost(_w: number, _d: number, b: BuildingTools) {
  const at = placer(east.anchor), T = frame([-75.15, -69.14], [-109.19, -98.07]), L = 44.67, D = 8.8, V = 20;
  beginParts();
  const row = [CORNER(6.9, 16, BROWN, 1.2, [1.95, 4.95], 6.15), PAIRS(9, 15.65, RED, [1.55, 4.45, 7.35], [], 4.45, true), GREY(10, 16.3, [1, 2.3, 4, 5.1, 6.4, 8.1, 9.4], [1.62, 3.35, 7.05, 8.75], 4), PAIRS(11.4, 15.65, RED, [1.65, 7.2, 10], [4.35], 4.35), CORNER(7.37, 16.5, BROWN, 1, [1.9, 5], 6.2)];
  const sw = END(V, 16.5, BROWN, [3, 4.2, 9.4, 10.6, 15.8, 17], [0.7, 3.6, 7, 10, 13, 16.4, 19.3], [], 0.35);
  const ne = END(V, 16, BROWN, [2.2, 3.4, 7.8, 9, 12, 13.2, 16.6, 17.8], [0.5, 2.8, 5.8, 8.6, 11.6, 14.2, 17, 19.5]);
  parkRow(b, at, T, row, D, clip(ne, V - D, V), clip(sw, 0, D), (a, z, h) => a < 0.1 || z > L - 0.1 ? 'none' : GALLERY(h.W, h.top, a < 7 ? 0.8 : 0, z > 37 ? h.W - 1.4 : h.W));
  leg(b, at, T, L - 7.4, L, D, V, 16.5, BROWN, {outer: sw, outerLeft: false, water: END(7.4, 16.5, BROWN, [1.1, 2.25, 4.9, 6.05], [0.4, 1.68, 3.6, 5.48, 7]), yard: YARD(V - D, 16.5, 'brick', [], [2.4])});
  // the wing beside it, down on the water, over a dark link
  const wing = 6.1;
  buildMass(b, at, {ring: [T(L - 13.5, V - 5.4), T(L - 7.4, V - 5.4), T(L - 7.4, V), T(L - 13.5, V)], top: 16.45, c: BROWN, roof: 'concrete', walls: [YARD(wing, 16.45, 'ochre', [], [2]), 'none', {...END(wing, 16.45, BROWN, [3.4, 4.6], [2.5, 4, 5.6], loggia(1.35, 1.7))}, YARD(5.4, 16.45, 'ochre', [2.7])]});
  leg(b, at, T, 0, 7.6, D, V, 16, BROWN, {outer: ne, outerLeft: true, water: {...YARD(7.6, 16, 'ochre', [5.9], [3.9]), items: [...YARD(7.6, 16, 'ochre', [5.9], [3.9]).items!, ...loggia(1.7, 2.3)]}, yard: YARD(V - D, 16, 'ochre', [4.3], [9.2])});
  endParts(b);
}
