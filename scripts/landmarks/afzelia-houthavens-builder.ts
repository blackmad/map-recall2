/**
 * AFZELIA (BAG pand 0363100012253602, 2021, 41 homes): five spout gables between two brick end blocks at the Houthavens. Two reddish
 * gables with wide blue-grey corner lights, three dark ones with pale sills and cream reveals, a red-brown block with stacked loggias,
 * an open corner and its name on the wall, a dark brown block at the far end, and black steel galleries on the garden side. Read from
 * Gemeente Amsterdam panoramas (2021-2024, CC BY 4.0); heights 3DBAG less the street (its ground is 3.1 m lower). The north-east wall
 * has no photo and carries the window rhythm of the block.
 */
import type {BuildingTools} from './cultural-builders';
import {addPolys, type Col, type P2} from './modern-front-kit';
import {beginParts, box, buildMass, buildRow, endParts, front, grid, placer, prow, type Design, type House, type Item} from './newbuild-kit';
import {wallLetters} from './houthavens-shell';
import source from './afzelia-houthavens-footprints.json';

/** a along the street from the north corner, b back towards the garden */
const q = (a: number, b: number): P2 => [-311 - 0.7615 * a + 0.6482 * b, 139.75 - 0.6482 * a - 0.7615 * b];
type Y2 = [number, number];
type Box = [number, number, number, number, number, Col];
const D = (wall: Col, items: Item[], boxes: Box[] = [], more: Partial<Design> = {}): Design => ({wall, floors: [0, 4], cols: [], frame: 'frame', railC: 'bronze', slab: 'bronze', door: 'bronze', gate: 'bronze', edge: 0.08, items, boxes, ...more} as Design);
const w = (ts: number[], ww: number, ys: Y2[], more: Partial<Item> = {}): Item[] => grid(ts.map(t => [t, ww]), ys, more);
const F1 = 3.05, up = (a: number, z: number, n = 4): Y2[] => Array.from({length: n}, (_, k) => [a + k * F1, z + k * F1]);
const S = up(4.45, 6.05), BIG = up(3.75, 6.05), SILL: [number, number, Col] = [0.1, 0.08, 'stone'];
const LEN = 65.3, A1 = 12.05, A2 = 53.4, GW = (A2 - A1) / 5, DEEP = 11.5, BACK = 20.2;

const RED1 = D('pink', [...w([2.05], 2.5, BIG, {cols: 2, bars: [0.4]}), ...w([4.95, 6.8], 1, S), ...w([1.9, 3.5], 1, [[0.05, 2.5]], {kind: 'door', c: 'bronze'}), {t: 5.9, w: 2.2, y: [0.05, 2.6], cols: 2, bars: [0.75]}], [0, 1, 2].map((k): Box => [2.9, 5.1, 6.25 + k * F1, 6.5 + k * F1, 0.05, 'concrete']));
const RED2 = D('pink', [...w([2.35], 2.5, BIG.slice(1), {cols: 2, bars: [0.4]}), ...w([1.05, 3], 1, [S[0]]), ...w([5.1, 6.9], 1, S), {t: 1.9, w: 2, y: [0.05, 2.7], cols: 2, bars: [0.75]}, {t: 3.8, w: 1, y: [0.05, 2.7], kind: 'door', c: 'bronze'}, {t: 6.2, w: 2.8, y: [0.05, 2.7], cols: 3, bars: [0.75]}], [0, 1, 2].map((k): Box => [3.1, 5.3, 6.25 + k * F1, 6.5 + k * F1, 0.05, 'concrete']));
const DARK = D('greyBrick', [...w([1.05, 7.05], 1.05, up(4.4, 6.1), {frame: 'white', edge: 0.12, sill: SILL}), ...w([3.05], 0.95, S), ...w([4.85], 1.1, up(3.85, 6.05), {bars: [0.3]}), {t: 1.75, w: 2.3, y: [0.05, 2.95], cols: 2, bars: [0.78]}, {t: 3.75, w: 1, y: [0.05, 2.95], kind: 'door', c: 'bronze'}, {t: 6, w: 2.7, y: [0.05, 2.95], cols: 3, bars: [0.78]}],
  [[0.35, 7.9, 3.15, 3.5, 0.12, 'stone'], ...[1, 2, 3].map((k): Box => [2.4, 5.5, 3.38 + k * F1, 3.62 + k * F1, 0.35, 'stone'])]);
/** the garden side: French windows and a door on every gallery */
const REAR = (wall: Col): Design => D(wall, [...w([1.7, 6.5], 1.9, [[0.1, 2.7], ...up(3.4, 5.9)], {cols: 2}), ...w([4.15], 1, [[0.1, 2.5], ...up(3.4, 5.8)], {kind: 'door', c: 'glass'})]);

// the red-brown block: loggias, a tall glazed entrance, an open corner to the garden
const CW: Y2[] = [[3.2, 5.5], [6.2, 8.5], [9.15, 11.45], [12.15, 14.2]], LG: Y2[] = [[3.2, 5.6], [6.15, 8.6], [9.1, 11.6], [12, 14.3]], SM: Y2[] = [[1.3, 2.5], [4.3, 5.5], [7.3, 8.5], [10.25, 11.45], [13.1, 14.3]];
const CB = 2.1, CA = 2.6, LOWT = 12.8, TOP = 15.9;
const SWEST = D('brick', [...w([2.05], 1.25, CW, {bars: [0.2]}), {t: 2.05, w: 1.6, y: [0.05, 2.5], cols: 2}, ...w([4.75], 0.5, SM), ...LG.map((y): Item => ({t: 7.05, w: 2.7, y, kind: 'loggia', deep: 1.8, c: 'pink', rail: 'bars', railC: 'green'})), {t: 6.6, w: 1.1, y: [0.4, 2.5]}, ...w([11.75, 13.35, 15], 0.95, CW.slice(1), {bars: [0.2]}), {t: 13.35, w: 4.2, y: [0.05, 5.35], cols: 4, bars: [0.5], frame: 'green'}, ...w([17.25], 0.5, SM.slice(1))],
  [...LG.map(([y]): Box => [5.6, 8.5, y - 0.28, y - 0.02, 0.06, 'concrete']), [3.2, 3.32, 0, 15.8, 0.1, 'bronze']]);
const SWN = D('brick', [...w([1.6, 3.4, 5.15], 0.85, S), ...w([8.1, 10.4], 1.1, up(3.95, 6.05), {bars: [0.22]}), ...w([1.7], 1.1, [[0.05, 2.6]], {kind: 'door', c: 'bronze'}), {t: 4.4, w: 2.2, y: [0.3, 2.6], cols: 2}, {t: 9.2, w: 3, y: [0.05, 2.6], cols: 3, bars: [0.8]}], [[6.7, 6.95, 0, 15.8, 0.1, 'brick']]);
const SWE = D('brick', [...w([1.1], 0.5, SM.slice(1)), ...w([3.4], 0.95, CW, {bars: [0.2]}), {t: 3.4, w: 1, y: [0.1, 2.5]}]), LOWE = D('brick', [...w([1.05, 2.95], 0.95, CW.slice(0, 3), {bars: [0.2]}), ...w([1.05, 2.95], 1, [[0.1, 2.5]])]);

// the dark brown block at the far end
const NEN = D('ochre', [...w([1.75], 1.9, BIG, {cols: 2, bars: [0.3]}), ...w([4.75, 6.1, 8.6, 9.95], 0.85, S), ...w([1.75], 1.5, [[0.05, 2.7]], {cols: 2, bars: [0.8]}), ...w([5.4], 1.1, [[0.05, 2.6]], {kind: 'door', c: 'bronze'}), {t: 9.3, w: 2.2, y: [0.3, 2.7], cols: 2}], [[3.2, 3.42, 0, 15.8, 0.1, 'ochre'], [7.25, 7.47, 0, 15.8, 0.1, 'ochre'], [11.2, 11.42, 0, 15.8, 0.1, 'ochre']]);
const NEE = D('ochre', [1.45, 5.05, 8.65, 12.25, 15.85].flatMap((t): Item[] => [...w([t - 0.35, t + 1.05], 0.85, S), {t: t + 0.35, w: 2, y: [0.3, 2.6], cols: 2}]), [3.45, 7.05, 10.65, 14.25, 17.75].map((t): Box => [t - 0.15, t + 0.15, 0, 15.8, 0.12, 'ochre']));
const NECOURT = D('ochre', [...w([2.2, 6.4], 2.1, up(4.1, 5.6, 3), {cols: 2}), {t: 2.6, w: 3, y: [0.1, 2.7], cols: 3}, {t: 6.5, w: 2.4, y: [0.1, 2.7], cols: 2}]);
const NES_LOW = D('ochre', [...w([1.2, 2.6], 0.9, up(4.2, 6, 3)), ...w([1.9], 1.9, [[0.3, 2.6]], {cols: 2})]), NES = D('ochre', [...w([1.7, 3.1], 0.9, up(4.2, 6)), ...w([2.4], 1.9, [[0.3, 2.6]], {cols: 2})]);

export function buildAfzeliaHouthavens(_w: number, _d: number, b: BuildingTools) {
  const at = placer(source.anchor), gable = (coping: Col) => ({h: 4.25, tip: 0.9, coping});
  buildRow(b, at, {front: [q(A1, 0), q(A2, 0)], rear: [q(A1, DEEP), q(A2, DEEP)], left: 'none', right: 'none', houses: [RED1, RED2, DARK, DARK, DARK].map((f): House => ({w: GW, top: 15.6, front: f, rear: REAR(f.wall), gable: gable(f.wall === 'pink' ? 'pink' : 'concrete')}))});
  beginParts();
  // relief arches in the gables, the spouts on top
  const F = front(at, q(A1, 0), q(A2, 0));
  for (let h = 0; h < 5; h++) {
    const m = GW * (h + 0.5), arc = Array.from({length: 11}, (_, k) => Math.PI * k / 10);
    for (let k = 0; k < 10; k++) addPolys(b, F.f, [{pts: ([[1.3, k], [1.3, k + 1], [1.05, k + 1], [1.05, k]] as [number, number][]).map(([r, j]) => [m + r * Math.cos(arc[j]), 15.75 + r * Math.sin(arc[j]), 0.05]) as [number, number, number][]}], h < 2 ? 'ochre' : 'bronze');
    box(b, F, m - 0.5, m + 0.5, 19.8, 20.15, -0.5, 0.12, h < 2 ? 'pink' : 'concrete');
  }
  // the galleries of the garden side on black steel posts
  const R = front(at, q(A2, DEEP), q(A1, DEEP));
  for (let h = 0; h < 5; h++) {
    for (let k = 0; k < 4; k++) prow(b, R, [[h * GW + 0.02, 0], [h * GW + 0.02, 1.9], [(h + 1) * GW - 0.02, 1.9], [(h + 1) * GW - 0.02, 0]], 3.1 + k * F1, 3.3 + k * F1, 'bronze', {rail: 'bars', railC: 'bronze'});
    for (const t of [0.12, GW / 2]) box(b, R, h * GW + t - 0.09, h * GW + t + 0.09, 0, 13.4, 1.95, 2.13, 'bronze');
  }
  // the red-brown block with its open corner
  const low = 3.8, W0 = q(LEN, 0), e = (a: number, v: number) => q(a, v), DN: Design = D('brick', [...w([1.05], 1.5, [[2.75, 5.5], [6, 8.5], [9, 11.5], [12, 14.2]], {cols: 2, frame: 'green'})]);
  buildMass(b, at, {ring: [W0, e(LEN, BACK - CB), e(LEN - CA, BACK - CB), e(LEN - CA, BACK), e(A2 + low, BACK), e(A2 + low, DEEP), e(A2, DEEP), e(A2, 0)], top: TOP, c: 'brick', walls: [SWEST, D('brick', w([1.4], 1.9, [[2.75, 5.5], [6, 8.5], [9, 11.5], [12, 14.2]], {cols: 2, frame: 'green'})), DN, SWE, {d: 'plain', from: LOWT}, 'none', {d: 'plain', from: 15.5}, SWN]});
  buildMass(b, at, {ring: [e(A2 + low, BACK), e(A2, BACK), e(A2, DEEP), e(A2 + low, DEEP)], top: LOWT, c: 'brick', roof: 'stone', walls: [LOWE, D('brick', [...w([2, 6.2], 1.4, CW.slice(0, 3), {cols: 2}), ...w([2, 6.2], 1.4, [[0.2, 2.5]], {cols: 2})]), 'none', 'none']});
  const corner = [e(LEN, BACK - CB), e(LEN, BACK), e(LEN - CA, BACK), e(LEN - CA, BACK - CB)];
  buildMass(b, at, {ring: corner, top: 2.6, c: 'brick', walls: [D('green', w([1.05], 1.7, [[0.6, 2.4]], {cols: 2, frame: 'green'})), D('green', w([1.3], 2.2, [[0.6, 2.4]], {cols: 2, frame: 'green'})), 'none', 'none']});
  const cornerSlabs = (c: P2[], face: Col) => { for (const y of [5.75, 8.75, 11.75]) { buildMass(b, at, {ring: c, y0: y - 0.28, top: y, c: face, roof: face, soffit: face, walls: ['plain', 'plain', 'none', 'none']}); } for (const y of [2.6, 5.75, 8.75, 11.75]) for (const k of [0, 1]) { const H = front(at, c[k], c[k + 1]); for (let t = 0.08; t < H.len; t += 0.24) box(b, H, t - 0.02, t + 0.02, y, y + 1, -0.09, -0.05, 'green'); box(b, H, 0.04, H.len - 0.02, y + 1, y + 1.06, -0.1, -0.04, 'green'); } };
  cornerSlabs(corner, 'concrete');
  buildMass(b, at, {ring: corner, y0: 14.4, top: TOP, c: 'brick', soffit: 'concrete', walls: ['plain', 'plain', 'none', 'none']});
  // raised parapets with a stepped brick cornice, the name between them
  const H = front(at, W0, e(LEN, BACK)), J = front(at, e(LEN, BACK), e(A2, BACK));
  for (const [t0, t1] of [[3.35, 10.6], [16.4, BACK]]) { buildMass(b, at, {ring: [e(LEN, t0), e(LEN, t1), e(LEN - 1.6, t1), e(LEN - 1.6, t0)], y0: TOP - 0.01, top: 17, c: 'brick', walls: ['plain', 'plain', 'plain', 'plain']}); box(b, H, t0, t1, 16.55, 16.75, 0, 0.1, 'brick'); box(b, H, t0, t1, 16.75, 17.02, 0, 0.2, 'concrete'); }
  buildMass(b, at, {ring: [e(LEN - 1.6, 18.6), e(LEN - 1.6, BACK), e(LEN - 4.6, BACK), e(LEN - 4.6, 18.6)], y0: TOP - 0.01, top: 17, c: 'brick', walls: ['none', 'plain', 'plain', 'plain']}); box(b, J, 0, 4.6, 16.75, 17.02, 0, 0.2, 'concrete');
  for (const [t0, t1] of [[0, 3.35], [10.6, 16.4]]) box(b, H, t0, t1, 15.65, 15.92, 0, 0.12, 'concrete');
  wallLetters(b, H.f, 'AFZELIA', 13.4, 14.75, 0.55, 3.6, 'white', 0.03, 0.05);
  // the dark brown block, open at its garden corner too
  const c2 = [e(CA, BACK), e(0, BACK), e(0, BACK - CB), e(CA, BACK - CB)], lo = 4.4;
  buildMass(b, at, {ring: [e(A1, 0), e(A1, DEEP), e(A1 - lo, DEEP), e(A1 - lo, BACK), e(CA, BACK), e(CA, BACK - CB), e(0, BACK - CB), e(0, 0)], top: TOP, c: 'ochre', walls: [{d: 'plain', from: 15.5}, 'none', {d: D('ochre', []), from: LOWT}, NES, D('ochre', w([1.05], 1.5, [[2.75, 5.5], [6, 8.5], [9, 11.5], [12, 14.2]], {cols: 2})), D('ochre', w([1.3], 1.9, [[2.75, 5.5], [6, 8.5], [9, 11.5], [12, 14.2]], {cols: 2})), NEE, NEN]});
  buildMass(b, at, {ring: [e(A1, DEEP), e(A1, BACK), e(A1 - lo, BACK), e(A1 - lo, DEEP)], top: LOWT, c: 'ochre', roof: 'stone', walls: [NECOURT, NES_LOW, 'none', 'none']});
  buildMass(b, at, {ring: c2, top: 2.6, c: 'ochre', walls: [D('ochre', w([1.3], 1.9, [[0.5, 2.3]], {cols: 2})), D('ochre', w([1.05], 1.5, [[0.5, 2.3]], {cols: 2})), 'none', 'none']});
  cornerSlabs(c2, 'stone');
  buildMass(b, at, {ring: c2, y0: 14.4, top: TOP, c: 'ochre', soffit: 'concrete', walls: ['plain', 'plain', 'none', 'none']});
  for (const [A, B] of [[e(0, 0), e(A1, 0)], [e(0, BACK), e(0, 0)]] as [P2, P2][]) { const K = front(at, A, B); box(b, K, 0, K.len, 15.65, 15.92, 0, 0.14, 'ochre'); }
  endParts(b);
}
