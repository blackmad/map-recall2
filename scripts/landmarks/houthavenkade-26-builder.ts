/**
 * HOUTHAVENKADE 26 (BAG pand 0363100012247232, 2018): one pand with a whole street block. David, 2026-12-23: "there should be a
 * custom building here with a hole/passage through". The passage is real: Houthavenkade runs under a gate building of six
 * white-banded storeys on round grey columns, between a dark brick tower and the red brick of IJ4You. Round the raised court:
 * an ochre and a dark red flat block on Haparandaweg, a grey range and a red block with deep balconies on Houthavenweg, grey
 * town houses with sloping roof frames, and three brown gabled houses on the quay. Rebuilt from straightened Gemeente Amsterdam
 * panoramas (2024-2025, CC BY 4.0) with 3DBAG heights; replaces the shell model whose gate read as a narrow black door.
 */
import type {BuildingTools} from './cultural-builders';
import {addPolys, strut, type P2} from './modern-front-kit';
import {beginParts, buildMass, buildRow, endParts, front, grid, placer, ribs, storeys, type Design, type Item, type MassWall} from './newbuild-kit';
import source from './houthavenkade-26-footprints.json';

type Boxes = NonNullable<Design['boxes']>;
const along = (a: P2, c: P2, t: number, into = 0): P2 => { const L = Math.hypot(c[0] - a[0], c[1] - a[1]), u: P2 = [(c[0] - a[0]) / L, (c[1] - a[1]) / L]; return [a[0] + u[0] * t - u[1] * into, a[1] + u[1] * t + u[0] * into]; };

// ---- Haparandaweg, t from the gate
const N0: P2 = [-578.47, 43.95], N3: P2 = [-639.39, 45.43], N1 = along(N0, N3, 30.5);
const BAYS = [3.3, 12.4, 18.4, 27.55];
const OCHRE: Design = {wall: 'ochre', floors: [0], cols: [], frame: 'frame', panel: 'bronze', sill: [0.07, 0.05, 'stone'], items: [
  ...grid([1.1, 5.5, 7.05, 8.55, 10, 14.55, 16, 20.8, 22.3, 23.75, 25.3, 29.7].map(t => [t, 0.85]), storeys(4.65, 6.25, 3, 7)),
  ...BAYS.flatMap(t => storeys(3.65, 6.55, 3.05, 7).map(y => ({t, w: 2.5, y, kind: 'bay', deep: 0.55, c: 'concrete', cols: 2, bars: [0.4]} as Item))),
  ...grid(BAYS.map(t => [t, 2.3]), [[0.12, 2.95]], {cols: 3, sill: undefined}), ...grid([[5.5, 0.9], [8.55, 0.95], [14.9, 1.7], [22.3, 0.95], [25.3, 0.9]], [[0.12, 2.95]], {bars: [0.75]}), ...grid([[7.05, 0.8], [10, 0.8], [20.8, 0.85], [29.7, 0.8]], [[0.5, 2.9]])],
  boxes: [[0, 30.5, 25.7, 26, 0.14, 'bronze']]};
const RED_BAYS = [34.7, 41.85, 49.6].map(t => t - 30.5);
const PLUM: Design = {wall: 'red', floors: [0], cols: [], frame: 'frame', panel: 'red', base: [3.35, 'concrete'], items: [
  ...grid([[1.75, 1.9], [6.35, 0.85], [8.7, 1.7], [13.9, 0.9], [16.2, 1.85], [21.35, 0.85], [23.5, 1.5], [28.9, 0.85]], storeys(3.95, 6.25, 3, 7)),
  ...grid([[26.4, 2.6]], storeys(3.9, 6.5, 3, 7), {kind: 'panel', c: 'red'}),
  ...RED_BAYS.flatMap(t => storeys(3.75, 6.6, 3.05, 7).map(y => ({t, w: 2.6, y, kind: 'bay', deep: 0.45, c: 'stone', cols: 2, bars: [0.4]} as Item))),
  ...grid([[2.4, 3], [8.6, 5.4], [13.6, 1.5], [16.5, 2.6], [21.6, 2], [27, 5]], [[25.75, 27.1]], {cols: 3}),
  ...grid([[1.6, 2], [4.7, 2.6], [8.1, 2.6], [11.3, 2.6], [14.8, 1.8], [20, 3.6], [26.5, 5]], [[0.12, 2.75]], {cols: 3}), ...grid([[17.2, 1.4], [23, 1]], [[0.12, 2.75]], {kind: 'door', c: 'bronze'})]};
const COURT = (L: number, n: number, y0: number, k: number): Design => ({wall: 'greyBrick', floors: [0], cols: [], frame: 'frame', railC: 'bronze', slab: 'concrete', items: Array.from({length: n}, (_, i) => storeys(y0, y0 + 2.2, 3, k).map(y => (i % 3 === 1 ? {t: L * (i + 0.5) / n, w: 2.6, y, kind: 'balcony', bw: 3.4, deep: 1.5, rail: 'glass'} : {t: L * (i + 0.5) / n, w: 1.6, y: [y[0] + 0.5, y[1]]}) as Item)).flat()});
const TOWER_W: Design = {wall: 'brick', floors: [0], cols: [], frame: 'frame', coping: [0.2, 0.05, 'bronze'], items: [...grid([[1.5, 0.8], [3.35, 0.8], [5.1, 0.8]], storeys(4.3, 6.6, 2.97, 8)), {t: 3.2, w: 3, y: [0.15, 2.7], cols: 3}]};

// ---- Houthavenweg (west)
const W0: P2 = [-639.64, 34.08], W9: P2 = [-640.72, -10.83], W = (t: number, into = 0) => along(W0, W9, t, into);
const RANGE: Design = {wall: 'greyBrick', floors: [0], cols: [], frame: 'frame', items: [
  ...[[2.9, 0], [6.95, 0]].flatMap(([t]) => [[4.35, 6.75], [7.45, 9.85]].map(y => ({t, w: 1.8, y, kind: 'bay', deep: 0.5, c: 'gold', cols: 2} as Item))),
  ...grid([[1, 0.85], [5, 0.85], [9.2, 0.95], [11.7, 0.95]], [[4.15, 6.35], [7.2, 9.45]], {cols: 1, bars: [0.35]}), ...grid([[1, 0.9], [9.2, 1]], [[2.45, 3.25]]), {t: 5, w: 0.9, y: [0.06, 2.3], kind: 'door', c: 'bronze'}, ...grid([[1.4, 1], [7, 1.2], [9.2, 1], [11.7, 1]], [[0.4, 2]])],
  boxes: [3.5, 6.75, 9.95].map(y => [0, 13.2, y, y + 0.3, 0.08, 'stone'] as Boxes[number])};
/** The end that waits for the building on the Haparandaweg: dark panels, no openings (photo 22 October 2024). */
const PANEL: Design = {wall: 'bronze', floors: [0], cols: [], frame: 'frame', items: []};
const ROWS = storeys(4.4, 6.65, 2.98, 4);
const SHOPS: Design = {wall: 'red', floors: [0], cols: [], frame: 'frame', railC: 'bronze', panel: 'concrete', coping: [0.2, 0.05, 'bronze'], items: [
  ...grid([[1.2, 1], [10.3, 1], [13.6, 1.75], [16.2, 1], [19.2, 1]], ROWS, {guard: ['bars', 'bronze', 0.95]}), ...grid([[23.2, 1.7]], ROWS, {kind: 'loggia', deep: 1.4, c: 'red'}),
  ...grid([[2.2, 2.9], [7.4, 1.1], [11, 2.1], [15.6, 5.2], [21.9, 5.3]], [[2, 3.6]], {kind: 'panel', c: 'concrete'}), ...grid([[2.2, 2.8], [7.4, 1], [11, 2], [15.6, 5.1], [21.9, 5.2]], [[0.35, 1.9]], {frame: 'bronze'})]};
const DECKS: Design = {wall: 'red', floors: [0], cols: [], frame: 'frame', railC: 'concrete', slab: 'concrete', railStep: 0.16, coping: [0.2, 0.05, 'bronze'], items: [
  ...grid([[4.2, 6], [11.9, 6]], storeys(4.45, 6.8, 3.1, 4), {kind: 'balcony', bw: 7.2, deep: 2.1, cols: 5}), ...grid([[4.2, 6.6], [11.9, 6.6]], [[0.2, 2.2]], {cols: 5, frame: 'bronze'}), ...grid([[4.2, 6.6], [11.9, 6.6]], [[2.35, 3.5]], {kind: 'panel', c: 'stone'})]};

// ---- the quay
const S0: P2 = W9, S1: P2 = [-581.46, -12.26], S = (t: number, into = 0) => along(S0, S1, t, into);
const E0: P2 = S1, E9: P2 = [-552.04, 12.7], E = (t: number, into = 0) => along(E0, E9, t, into);
const TOWN = (w: number): Design => ({wall: 'greyBrick', floors: [0], cols: [], frame: 'white', items: [{t: w / 2, w: w - 1.2, y: [0.15, 3], cols: 4, bars: [0.7]}, ...grid([[w / 2, w - 1.2]], [[3.95, 6.1], [6.95, 9.15]], {cols: 4, bars: [0.4]})]});
const TOWN_TOP = (w: number): Design => ({wall: 'greyBrick', floors: [0], cols: [], frame: 'white', items: [{t: w / 2, w: w - 1.2, y: [10.1, 12.6], cols: 4}]});
const CORNER = (ts: number[], w: number): Design => ({wall: 'greyBrick', floors: [0], cols: [], frame: 'white', railC: 'bronze', items: [...grid(ts.map(t => [t, w]), [[4.5, 6.65], [7.35, 9.45]], {cols: 5, bars: [0.4]}), ...grid(ts.map(t => [t, w]), [[0.15, 3.75]], {cols: 5, bars: [0.68]}), ...grid(ts.map(t => [t, w]), [[10.35, 12.75]], {kind: 'loggia', deep: 1.5})]});
const MAROON: Design = {wall: 'red', floors: [0], cols: [], frame: 'bronze', panel: 'concrete', coping: [0.25, 0.08, 'bronze'], items: [
  ...grid([[1.75, 1.7], [4.75, 2.4], [7.9, 2.3]], [[3.7, 5.95], [6.7, 8.95]], {surround: [0.1, 0.04, 'bronze'], cols: 2}), ...grid([[1.75, 1.7], [7.9, 2.3]], [[0.4, 2.9]], {surround: [0.1, 0.04, 'bronze'], cols: 2, bars: [0.6]}), ...grid([[4.1, 1.05], [5.4, 1.05]], [[0.06, 2.6]], {kind: 'door', c: 'stone'})]};
const BROWN: Design = {wall: 'pink', floors: [0], cols: [], frame: 'stone', items: [
  {t: 1.6, w: 1.25, y: [0.08, 2.45], kind: 'door', c: 'concrete'}, {t: 4.05, w: 1.9, y: [0.08, 2.45], cols: 2}, {t: 2.85, w: 4.1, y: [3.8, 6], cols: 4, guard: ['bars', 'bronze', 0.95]}, {t: 1.5, w: 0.8, y: [6.85, 8.95]}, {t: 3.95, w: 1.7, y: [7.5, 8.6], cols: 2}, {t: 1.4, w: 1.2, y: [10.35, 11.4]}, {t: 3.9, w: 0.8, y: [9.7, 11.85]}]};
const GABLE_SIDE: Design = {wall: 'pink', floors: [0], cols: [], frame: 'stone', items: [{t: 2.3, w: 1.7, y: [7.2, 8.4], cols: 2}, {t: 8.3, w: 0.85, y: [10.1, 12.3], bars: [0.4]}, {t: 9.2, w: 2, y: [4, 6.35], cols: 2}, {t: 6.6, w: 2.3, y: [1.45, 2.35], cols: 3}, {t: 2.4, w: 1.6, y: [1.2, 2.3], cols: 2}, {t: 4.6, w: 0.9, y: [4.1, 6.1]}]};

// ---- the tower beside the gate and the low wall before it, t along the south-east street from the quay
const T0: P2 = E9, T9: P2 = [-570.18, 34.17], T = (t: number, into = 0) => along(T0, T9, t, into);
const SMALL: [number, number][] = [[1.35, 0.95], [4, 0.95]];
const TOWER_E: Design = {wall: 'brick', floors: [0], cols: [], frame: 'stone', items: [
  ...grid(SMALL, [[5.1, 6.6], [8.15, 9.65], [11.2, 12.7], [14.2, 15.7]]), ...grid([[1.75, 0.8], [3.6, 0.95]], [[16.9, 19], [19.9, 22]], {bars: [0.35]}), ...grid([[1.75, 0.8], [4.2, 0.95]], [[23, 25.1], [26, 28.1]], {bars: [0.35]}), {t: 3.9, w: 5.6, y: [0.1, 2.75], kind: 'hollow', deep: 2, c: 'dark'}],
  boxes: ([[0, 4.7, 15.95, 16.45], [0, 4.7, 19.15, 19.6], [0, 5.9, 22.15, 22.65], [0, 5.9, 25.3, 25.75], [0, 5.9, 28.35, 28.8], [4.2, 4.7, 16.45, 19.15], [4.2, 4.7, 19.6, 22.15], [5.35, 5.9, 22.65, 25.3], [5.35, 5.9, 25.75, 28.35], [0, 0.6, 16.45, 19.15], [0, 0.6, 19.6, 22.15]] as [number, number, number, number][]).map(q => [...q, 0.06, 'stone'] as Boxes[number])};
const TOWER_S: Design = {wall: 'brick', floors: [0], cols: [], frame: 'stone', railC: 'concrete', slab: 'stone', items: [...storeys(8.4, 10.8, 3, 7).map((y, k) => ({t: 11, w: 3, y, kind: 'balcony', bw: 4.4 - (k % 2) * 0.6, shift: 0.1, deep: 2, rail: 'glass', cols: 2} as Item)), ...grid([[2, 1], [5.5, 1.6]], storeys(5.3, 7.2, 3, 8))]};
const LOW: Design = {wall: 'brick', floors: [0], cols: [], frame: 'stone', coping: [0.12, 0.05, 'stone'], items: [...grid([[1.1, 1.4], [4.1, 1.4], [7.2, 1.4]], [[5.1, 6.5]], {cols: 2}), {t: 1.1, w: 1.35, y: [0.06, 2.6], cols: 2}, {t: 4.1, w: 1.3, y: [0.06, 2.6], cols: 2}, {t: 7.4, w: 1.9, y: [0.06, 2.7], kind: 'door', c: 'concrete'}]};

// ---- the gate over the road
const GW0: P2 = [-561.23, 58.26], GW9: P2 = [-578.29, 43.75], GE0: P2 = [-570.18, 34.17], GE9: P2 = [-553.09, 48.68], Y0 = 6.55, STEP = 3.14, OUT = 0.95;
const louvre = (cols: (k: number) => [number, number][], tall: number[], kind: 'window' | 'loggia'): Design => {
  const items: Item[] = [];
  for (let k = 0; k < 6; k++) { const y = Y0 + 0.5 + k * STEP; items.push(...cols(k).map(([t, w]) => ({t, w, y: [y, y + 2.05] as [number, number], cols: w > 1.2 ? 2 : 1}))); items.push(...tall.map(t => ({t, w: 2.95, y: [y, y + 2.45] as [number, number], cols: 3, ...(kind === 'loggia' ? {kind, deep: 1.7, c: 'concrete' as const, rail: 'glass' as const, railC: 'concrete' as const} : {bars: [0.5]})}))); }
  return {wall: 'concrete', floors: [0], cols: [], frame: 'frame', items, boxes: Array.from({length: 7}, (_, k) => [0, 22.5, Y0 + k * STEP, Y0 + k * STEP + (k === 6 ? 0.6 : 0.48), OUT, 'stone'] as Boxes[number]),
    extra: (b, F) => { for (let k = 0; k < 6; k++) { const y = Y0 + 0.5 + k * STEP; ribs(b, F, 0.1, F.len - 0.1, y, y + 2.55, 0.24, 0.07, 0.06, 'concrete', items.map(i => [i.t - i.w / 2 - 0.05, i.t + i.w / 2 + 0.05, i.y[0], i.y[1]] as [number, number, number, number])); } }};
};
const GATE_W = louvre(k => k < 2 ? [[1.4, 0.75], [8.6, 0.8], [10.4, 0.8], [13.6, 1.7], [21, 0.75]] : k < 4 ? [[2.2, 0.75], [10, 1.75], [13.6, 1.7], [20.4, 0.75]] : [[1.4, 0.75], [9.1, 1.7], [12.2, 0.75], [14.1, 0.75], [20.9, 0.75]], [5.3, 17.35], 'window');
const GATE_E = louvre(k => k < 2 ? [[1.35, 0.65], [8.8, 1.7], [12.05, 0.8], [13.95, 0.8], [21.5, 0.7]] : k < 4 ? [[2, 0.65], [8.8, 1.65], [12.5, 1.7], [20.7, 0.7]] : [[1.35, 0.65], [8.4, 0.75], [10.3, 0.75], [13.5, 1.75], [21.6, 0.75]], [4.85, 17.6], 'loggia');

export function buildHouthavenkade26(_w: number, _d: number, b: BuildingTools) {
  const at = placer(source.anchor), inn = 16.5;
  beginParts();
  const R0: P2 = [-579.4, 27], R1 = along(N0, N3, 30.5, inn), R2: P2 = [-639.8, 27.5];
  // the ochre block with its dark set-back top, the dark red block with the tower on its west end
  buildMass(b, at, {ring: [N0, N1, R1, R0], top: 26.05, c: 'ochre', walls: [OCHRE, 'none', COURT(29.5, 10, 5, 7), 'none']});
  const u0 = along(N0, N3, 0.05, 2.4), u1 = along(N0, N3, 30.5, 2.4), u2 = along(N0, N3, 30.5, 12.8), u3 = along(N0, N3, 0.05, 12.8), top: Design = {wall: 'bronze', floors: [0], cols: [], frame: 'frame', items: Array.from({length: 9}, (_, k) => ({t: 30.4 * (k + 0.5) / 9, w: 2.2, y: [26.35, 28] as [number, number], cols: 2}))};
  buildMass(b, at, {ring: [u0, u1, u2, u3], y0: 26.04, top: 28.6, c: 'bronze', walls: [top, 'none', top, 'none']});
  buildMass(b, at, {ring: [N1, N3, [-639.51, 40.07], [-636.8, 39.97], [-636.92, 34.05], W0, R2, R1], top: 28.75, c: 'brick', walls: [PLUM, PANEL, 'plain', PANEL, 'plain', TOWER_W, {...COURT(30.3, 10, 5, 7), wall: 'red'}, {d: 'plain', from: 26.05}]});
  // the tower arm down to the raised court
  const A1 = T(20.5), A2: P2 = [-575.3, 19.3], A3: P2 = [-579.5, 25.5];
  buildMass(b, at, {ring: [T9, N0, R0, A3, A2, A1], top: 29.1, c: 'brick', walls: ['plain', {d: 'plain', from: 26.05}, 'plain', COURT(7.5, 2, 5, 7), {...TOWER_S}, TOWER_E]});
  buildMass(b, at, {ring: [T(11.5), A1, T(20.5, 1), T(11.5, 1)], top: 8, c: 'brick', walls: [LOW, 'none', {d: 'plain', from: 4.4}, 'none']});
  // Houthavenweg
  buildMass(b, at, {ring: [W(6.55), W(19.7), W(19.7, 8), W(6.55, 8)], top: 10.8, c: 'greyBrick', walls: [RANGE, 'none', {d: COURT(13.1, 5, 4.6, 2), from: 4.4}, 'none']});
  buildMass(b, at, {ring: [W(19.7), W9, S(15.9), S(15.9, 24.9)], top: 16.8, c: 'red', walls: [SHOPS, DECKS, {...COURT(24.9, 8, 4.9, 4), wall: 'red'}, {d: 'plain', from: 4.4}]});
  // the grey town houses with their sloping roof frames, two flat ones, the corner
  for (let k = 0; k < 4; k++) {
    const t = 21.9 + k * 5.45, w = 5.45, f = front(at, S(t), S(t + w)), y = 9.95;
    buildMass(b, at, {ring: [S(t), S(t + w), S(t + w, 11.6), S(t, 11.6)], top: y, c: 'greyBrick', walls: [TOWN(w), 'none', {d: {...TOWN(w), items: [{t: w / 2, w: w - 1.6, y: [4.7, 6.6], cols: 3}, {t: w / 2, w: w - 1.6, y: [7.2, 9.2], cols: 3}]}, from: 4.4}, k ? 'none' : 'plain']});
    buildMass(b, at, {ring: [S(t, 4), S(t + w, 4), S(t + w, 11.6), S(t, 11.6)], y0: y - 0.01, top: 13.6, c: 'greyBrick', walls: [TOWN_TOP(w), k === 3 ? 'plain' : 'none', {...TOWN_TOP(w)}, k ? 'none' : 'plain']});
    // the frame: a post at each side, a beam that climbs from left to right, closed all round
    const o = 0, d = -0.4, poly = (p: [number, number][]) => { const n = p.length; addPolys(b, f.f, [{pts: p.map(([a, h]) => [a, h, o])}, {pts: p.slice().reverse().map(([a, h]) => [a, h, d])}, ...p.map((q, i) => { const r = p[(i + 1) % n]; return {pts: [[q[0], q[1], o], [q[0], q[1], d], [r[0], r[1], d], [r[0], r[1], o]] as [number, number, number][]}; })], 'greyBrick'); };
    poly([[0.02, y], [0.62, y], [0.62, 11.75], [0.02, 11.55]]); poly([[w - 0.62, y], [w - 0.02, y], [w - 0.02, 14.2], [w - 0.62, 13.95]]); poly([[0.02, 11.55], [w - 0.02, 13.55], [w - 0.02, 14.2], [0.02, 12.2]]);
  }
  buildMass(b, at, {ring: [S(43.7), S(54.6), S(54.6, 11.6), S(43.7, 11.6)], top: 10.8, c: 'greyBrick', walls: [{...TOWN(5.45), items: [...TOWN(5.45).items!, ...TOWN(5.45).items!.map(i => ({...i, t: i.t + 5.45}))], coping: [0.15, 0.05, 'bronze']}, 'none', {d: COURT(10.9, 4, 4.7, 2), from: 4.4}, 'none']});
  const C2 = E(11.9), C3 = E(11.9, 10), C4 = S(54.6, 11.6);
  buildMass(b, at, {ring: [S(54.6), S1, C2, C3, C4], top: 13.7, c: 'greyBrick', walls: [CORNER([2.35], 3.4), CORNER([3.1, 8.95], 4.3), {d: 'plain', from: 10.8}, {d: COURT(11, 4, 4.8, 3), from: 4.4}, {d: 'plain', from: 10.8}]});
  buildMass(b, at, {ring: [C2, E(21.5), E(21.5, 10), C3], top: 10.8, c: 'red', walls: [MAROON, 'none', {d: COURT(9.6, 3, 4.7, 2), from: 4.4}, 'none']});
  buildRow(b, at, {front: [E(21.5), E9], rear: [E(21.5, 11.5), along(E0, E9, 38.6, 11.5)], roof: 'slate', left: 'plain', right: GABLE_SIDE, houses: [0, 1, 2].map(() => ({w: 5.7, top: 12.7, front: BROWN, rear: {...BROWN, items: grid([[1.6, 1.4], [4.1, 1.6]], [[4.9, 7], [7.8, 9.8]], {cols: 2})}, gable: {h: 2.8, tip: 0.2, coping: 'bronze' as const}}))});
  // the raised court
  const none: MassWall = 'none';
  buildMass(b, at, {ring: [S(15.9), S(21.9), S(21.9, 11.6), S(43.7, 11.6), C4, C3, E(21.5, 10), E(38.6, 11.5), T(20.5, 1), A2, A3, R1, R2, W(19.7, 8), S(15.9, 24.9)], top: 4.4, c: 'greyBrick', roof: 'green', walls: [{wall: 'greyBrick', floors: [0], cols: [], frame: 'bronze', items: [{t: 3, w: 4.6, y: [0.3, 3], cols: 4}], coping: [0.15, 0.05, 'stone']}, none, none, none, none, none, none, none, none, none, none, none, none, none, none]});
  // the gate, its columns, and the slice of red brick at its far end
  buildMass(b, at, {ring: [along(GW0, GW9, 0, OUT), along(GW0, GW9, 22.4, OUT), along(GE0, GE9, 0, OUT), along(GE0, GE9, 22.42, OUT)], y0: Y0, top: 25.95, c: 'concrete', soffit: 'concrete', walls: [GATE_W, 'plain', GATE_E, 'plain']});
  for (const t of [7.2, 17.1]) for (const [i, d] of [1.4, 4.6, 7.8, 11].entries()) { const lean = i === 0 ? (t < 10 ? -1 : 1) * 0.9 : 0, p = at(along(GE0, GE9, t - lean, d)), q = at(along(GE0, GE9, t + lean * 0.3, d)); strut(b, [q[0], 0, q[1]], [p[0], Y0 + 0.02, p[1]], 0.24, 'concrete', 8); }
  buildMass(b, at, {ring: [[-553.35, 49], [-551.14, 50.86], [-554.93, 55.28], [-557.15, 53.42]], top: 28.6, c: 'red', walls: [{wall: 'red', floors: [0], cols: [], frame: 'frame', items: grid([[1.45, 1.1]], storeys(4, 6.1, 3, 8))}, 'plain', 'plain', 'plain']});
  endParts(b);
}
