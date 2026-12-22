import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, faceWindow, line, pair, windowKinds, type FR} from './canal-monument-row-kit';
import {crest} from './canal-gables';
import {stoop} from './canal-front-kit';
import {anchors, canalRow, puiPosts, type CanalHouse, type RowSource} from './canal-house';
import source from './prinsengracht-646-652-vijzelgracht-1-7-footprints.json';

/**
 * Prinsengracht 646 up to 650, the corner house beside the bridge and its neighbours on the Vijzelgracht. One datum for the whole row: the
 * ground of 648 (0.44 m NAP); the street climbs from there to the bridge. Canal fronts: heights off the car on the other quay, 37 m off
 * (March 2023), places off the boat of 22 January 2021 (001974_pano_0000_001178, 001179), doors and cellars off the street cars of 2022 and
 * 2023. Vijzelgracht: cars 14 m off (December 2019, 10 January 2020, 22 December 2021) and 10 m off (July 2025), their heights times 0.96.
 */
const C = {brown: 'brick', dim: 'bronze', red: 'pink', wood: 'ochre', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), SHOP = (n: number, more = {}) => SASH(n, 1, {depth: 0.2, edge: 0.09, bar: 0.07, ...more}), FD = {frame: C.frame, dark: C.dark}, DF = {frame: C.dark};
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const arc = (r: number, h: number, n = 14) => Array.from({length: n + 1}, (_, i): [number, number] => [r * Math.cos(Math.PI * i / n), h * Math.sin(Math.PI * i / n)]);
const canal = 'w01-13', street = 'w02-283';

/** The white edging that follows a swept gable's sides, with its rounded head. */
function sweptEdge(t: BuildingTools, f: FR, m: number, side: [number, number][]) {
  for (const e of [-1, 1]) for (let k = 0; k < side.length - 1; k++) {
    const [x, y] = side[k], [u, v] = side[k + 1], l = Math.hypot(u - x, v - y), nx = (v - y) / l * 0.1, ny = (x - u) / l * 0.1, q: [number, number][] = [[e * x, y], [e * (x + nx), y + ny], [e * (u + nx), v + ny], [e * u, v]];
    poly(t, f.f, m, 0, e > 0 ? q : q.reverse(), 0.53, C.stone, -0.46);
  }
}
/** The white dormer of 648 and 650: swept cheeks, a pointed head, a hoist beam. */
function sweptDormer(t: BuildingTools, f: FR, s: number, y: number) {
  slab(t, f.f, s, y, 1.4, 1.75, 1.3, C.stone, -1.45); faceWindow(t, f, s, y + 0.38, 0.95, 1.25, -0.1, FD); poly(t, f.f, s, y + 1.75, [[0.82, 0], [0, 0.42], [-0.82, 0]], 1.45, C.stone, -1.45);
  for (const e of [-1, 1]) { const q: [number, number][] = [[0.68, 0], [1.22, 0], [1.3, 0.3], [1.2, 0.62], [0.98, 0.68], [0.82, 0.95], [0.78, 1.6], [0.68, 1.7]]; poly(t, f.f, s, y, e > 0 ? q : q.map(([x, v]): [number, number] => [-x, v]).reverse(), 0.16, C.stone, -0.26); }
  drawHoistBeam(t, f, s, y + 1.92, {c: C.stone, hookC: C.dark, reach: 0.9, out: 0.02, hook: {}});
}

export function buildPrinsengracht646652Vijzelgracht17(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  { // ---- Prinsengracht 646: dark brown neck gable of about 1740 with carved wings and a crest, blue-grey cellar storey
    const c = [0.95, 2.6, 4.2], m = 2.6;
    houses.push({k: 0, tag: canal, at: line([5.52, -10.22], [0.41, -11.4]), wall: C.dim, pui: [2.0, C.hard],
      wins: [...cells(c, 1.05, [pair(5.05, 7.0), pair(7.65, 9.4)], SASH(2, 2)), ...cells(c.slice(0, 2), 1.05, [pair(2.1, 4.4)], SASH(2, 2)), at(4.2, 1.0, [1.85, 3.65], DOOR()), at(4.2, 1.0, [3.78, 4.4], SASH(1, 1)), at(0.95, 1.05, [0.12, 1.5], DOOR()), at(2.35, 1.05, [0.85, 1.5], SASH(3, 1))],
      shell: {ridge: 14.0, rear: 11}, gable: {axis: m, neckHalf: 1.05, shoulderY: 10.45, footY: 10.35, clawTopY: 12.9, corniceY: 13.3, corniceH: 0.2, corniceHalf: 1.3, apexY: 14.15, crown: 'segment', hoist: 12.9,
        neck: {scroll: 0.36, wingTop: 0.2, ledge: true, crest: {kind: 'palmette', h: 0.5}, lights: [{s: m, w: 1.0, y: [10.5, 11.6], cols: 2}]}},
      extra: (t, f) => { longBand(t, f, 0, f.len, 1.95, 2.08, 0.08, C.hard); slab(t, f.f, 3.35, 3.3, 0.22, 0.45, 0.28, C.iron, 0); stoop(t, f.f, {t0: 3.55, t1: 4.95, top: 1.75, depth: 1.05, flights: [{t: 3.55, dir: -1, n: 6}], stone: C.hard, rail: C.iron}); }});
  }
  { // ---- 648: brown brick, narrow lights beside a wide one on the top storey, white lijst, the swept dormer
    const c = [1.05, 2.72, 4.45];
    houses.push({k: 1, tag: canal, at: line([0.41, -11.4], [-4.88, -12.65]), wall: C.brown,
      wins: [...cells(c, 1.3, [pair(5.3, 7.1)], SASH(3, 2)), at(1.05, 0.95, [7.7, 9.0], SASH(2, 2)), at(2.72, 1.35, [7.7, 9.0], SASH(3, 2)), at(4.45, 0.95, [7.7, 9.0], SASH(2, 2)), ...cells(c.slice(0, 2), 1.25, [pair(2.6, 4.75)], SASH(3, 3)), at(4.6, 1.0, [2.15, 3.95], DOOR()), at(4.6, 0.95, [4.15, 4.8], SASH(2, 1)), at(1.0, 1.1, [0.12, 1.85], DOOR()), at(2.6, 1.1, [1.35, 1.9], SASH(2, 1))],
      shell: {ridge: 13.95, eaves: 9.65, rear: 9}, cornice: {y: [9.1, 9.4, 9.65], proj: 0.4},
      extra: (t, f) => { sweptDormer(t, f, 2.72, 9.75); slab(t, f.f, 4.6, 4.0, 1.35, 0.12, 0.25, C.stone, 0); for (const s of [0.4]) slab(t, f.f, s, 12.4, 0.75, 1.9, 0.8, C.brown, -3.4); stoop(t, f.f, {t0: 3.95, t1: 5.25, top: 2.05, depth: 1.05, flights: [{t: 3.95, dir: -1, n: 7}], stone: C.hard, rail: C.iron}); }});
  }
  { // ---- 650: its twin, the door on the left in a white frame with an arched light
    const c = [1.0, 2.72, 4.4];
    houses.push({k: 2, tag: canal, at: line([-4.88, -12.65], [-10.11, -13.86]), wall: C.brown, pui: [2.45, C.hard],
      wins: [...cells(c, 1.25, [pair(5.4, 7.0)], SASH(3, 2)), at(1.0, 0.95, [7.65, 8.95], SASH(2, 2)), at(2.72, 1.3, [7.65, 8.95], SASH(3, 2)), at(4.4, 0.95, [7.65, 8.95], SASH(2, 2)), ...cells(c.slice(1), 1.2, [pair(2.65, 4.65)], SASH(3, 3)), at(0.95, 0.95, [2.0, 3.8], DOOR()), at(0.95, 0.95, [3.92, 4.6], SASH(1, 1), {head: {spring: 4.2}}), at(2.4, 0.95, [0.5, 2.0], DOOR()), at(4.2, 0.95, [0.5, 2.0], DOOR())],
      shell: {ridge: 14.0, eaves: 9.65, rear: 9}, cornice: {y: [9.1, 9.4, 9.65], proj: 0.4},
      extra: (t, f) => { sweptDormer(t, f, 2.72, 9.75); puiPosts(t, f, [[0.3, 0.24], [1.6, 0.24]], 1.95, 4.7, C.stone, 0.15); longBand(t, f, 0.14, 1.76, 4.7, 4.86, 0.2, C.stone); longBand(t, f, 0.08, 1.82, 4.86, 5.0, 0.36, C.stone); longBand(t, f, 0, f.len, 2.4, 2.52, 0.08, C.hard); stoop(t, f.f, {t0: 0.25, t1: 1.75, top: 1.85, depth: 1.05, flights: [{t: 1.75, dir: 1, n: 6}], stone: C.hard, rail: C.iron}); }});
  }
  { // ---- the corner house (Prinsengracht 652, Vijzelgracht 7): red-brown brick, the swept gable of the 1700s on the Vijzelgracht, small panes all over, the brown wooden bar front round the corner
    const c = [0.9, 2.4], m = 2.67, side: [number, number][] = [[2.62, 11.1], [2.2, 11.2], [1.8, 11.55], [1.5, 12.05], [1.28, 12.7], [1.14, 13.5], [1.1, 14.45]];
    houses.push({k: 3, tag: canal, at: line([-10.11, -13.86], [-19.09, -15.94]), wall: C.red, shell: null,
      wins: [...cells(c, 1.12, [pair(2.15, 3.65), pair(4.35, 5.75), pair(6.85, 8.05)], SASH(4, 4)), at(3.9, 0.7, [6.85, 8.05], SASH(2, 2)), at(3.9, 0.9, [3.45, 4.75], DOOR()), at(3.9, 0.9, [4.85, 5.75], SASH(1, 1)), at(3.85, 1.0, [0.1, 1.75], DOOR()), at(7.1, 1.5, [1.6, 4.85], SHOP(2, {frame: C.wood}))],
      cornice: {y: [9.1, 9.35, 9.6], proj: 0.32},
      extra: (t, f) => {
        slab(t, f.f, 1.5, 9.8, 0.85, 1.0, 1.1, C.stone, -1.4); faceWindow(t, f, 1.5, 9.88, 0.68, 0.85, -0.25, FD); poly(t, f.f, 1.5, 10.8, [[0.5, 0], [0, 0.3], [-0.5, 0]], 1.2, C.stone, -1.45);
        for (const s of [6.05, 8.15]) slab(t, f.f, s, 0.06, 0.3, 5.0, 0.14, C.wood, 0); slab(t, f.f, 7.1, 0.06, 1.8, 1.45, 0.08, C.wood, 0); longBand(t, f, 5.85, f.len, 5.05, 5.25, 0.16, C.wood); longBand(t, f, 5.75, f.len, 5.25, 5.45, 0.4, C.wood);
        slab(t, f.f, 7.9, 5.8, 0.6, 0.5, 0.05, C.stone, 0); poly(t, f.f, 7.9, 5.92, [[0.2, 0], [0.22, 0.2], [0.1, 0.24], [-0.2, 0.22], [-0.24, 0]], 0.03, C.wood, 0.05); slab(t, f.f, 5.2, 7.3, 0.5, 0.35, 0.3, C.iron, 0);
        // the white boxed stair up to the door
        poly(t, f.f, 0, 0.06, [[5.0, 0], [5.0, 3.35], [4.45, 3.35], [4.45, 0]], 1.05, C.stone, 0); poly(t, f.f, 0, 0.06, [[6.55, 0], [6.55, 1.35], [5.0, 3.35], [5.0, 0]], 1.05, C.stone, 0); slab(t, f.f, 3.9, 3.2, 1.15, 0.2, 1.05, C.stone, 0); slab(t, f.f, 3.36, 0.06, 0.09, 3.25, 1.05, C.stone, 0);
      }});
    houses.push({k: 3, tag: street, at: line([-19.09, -15.94], [-20.26, -10.73]), wall: C.red,
      wins: [at(1.05, 0.82, [8.65, 10.3], SASH(3, 4)), at(m, 1.32, [8.65, 10.3], SASH(4, 4)), at(4.28, 0.82, [8.65, 10.3], SASH(3, 4)), ...cells([1.68, 3.68], 1.36, [pair(5.9, 7.95)], SASH(4, 4)), at(1.0, 1.5, [1.15, 4.75], SHOP(1, {frame: C.wood})), at(2.68, 1.3, [0.12, 4.75], DOOR(2.3)), at(4.35, 1.5, [1.15, 4.75], SHOP(1, {frame: C.wood}))],
      shell: {ridge: 14.0, eaves: 9.6, across: true, acrossOnFront: true, rear: 9.6},
      gable: {axis: m, neckHalf: 1.1, shoulderY: 11.05, footY: 10.95, clawTopY: 14, corniceY: 14.45, corniceH: 0.3, corniceHalf: 1.3, apexY: 15.5, crown: 'segment', hoist: 13.9, step: {swept: true, coping: 0.05, steps: side, lights: [{s: m, w: 1.2, y: [11.3, 12.55]}]}},
      extra: (t, f) => {
        sweptEdge(t, f, m, side); slab(t, f.f, m, 14.45, 2.5, 0.2, 0.62, C.stone, -0.46); slab(t, f.f, m, 14.65, 2.75, 0.14, 0.78, C.stone, -0.5); poly(t, f.f, m, 14.79, arc(1.3, 0.55), 0.55, C.stone, -0.45); poly(t, f.f, m, 14.79, [...arc(1.36, 0.63), ...arc(1.2, 0.47).reverse()], 0.75, C.stone, -0.5);
        for (const s of [0.34, f.len - 0.34]) slab(t, f.f, s, 9.55, 0.52, 1.5, 0.44, C.red, -0.45); // the front runs up past the canal side's eaves
        for (const e of [-1, 1]) crest(t, f.f, m + e * 2.4, 11.15, 0.4, 'vase', C.stone, 0.0);
        for (const s of [0.13, 1.88, 3.47, f.len - 0.13]) slab(t, f.f, s, 0.06, 0.24, 5.0, 0.14, C.wood, 0); for (const s of [1.0, 4.35]) slab(t, f.f, s, 0.06, 1.5, 1.0, 0.08, C.wood, 0); longBand(t, f, 0, f.len, 5.05, 5.25, 0.16, C.wood); longBand(t, f, 0, f.len + 0.05, 5.25, 5.45, 0.4, C.wood);
      }});
  }
  { // ---- Vijzelgracht 5: two bays, a high white cornice, the tiled mansard between white parapets with a carved dormer
    const c = [1.2, 3.02];
    houses.push({k: 4, tag: street, at: line([-20.26, -10.73], [-21.12, -6.8]), wall: C.brown, pui: [4.15, C.stone],
      wins: [...cells(c, 1.28, [pair(4.65, 6.7), pair(7.3, 9.2), pair(9.8, 11.2)], SASH(2, 2, {frame: C.frame})), at(1.25, 1.55, [1.2, 3.85], SHOP(1)), at(3.1, 1.5, [0.3, 2.95], DOOR(2.9)), at(3.1, 1.5, [3.05, 3.85], SASH(2, 1))],
      shell: {ridge: 14.2, eaves: 12.8, run: 0.9, rear: 11}, cornice: {y: [11.75, 12.3, 12.8], proj: 0.4},
      extra: (t, f) => {
        for (const s of [0.27, 3.75]) { slab(t, f.f, s, 12.75, 0.36, 0.6, 1.0, C.stone, -1.03); poly(t, f.f, s, 13.35, [[0.17, 0], [0.17, 0.75], [-0.17, 0.75], [-0.17, 0]], 0.5, C.stone, -1.05); }
        slab(t, f.f, 2.02, 12.8, 1.25, 1.15, 1.2, C.stone, -1.15); faceWindow(t, f, 2.02, 12.86, 0.9, 0.95, 0.05, FD); poly(t, f.f, 2.02, 13.95, [[0.75, 0], [0, 0.35], [-0.75, 0]], 1.3, C.stone, -1.15); for (const e of [-1, 1]) poly(t, f.f, 2.02 + e * 0.62, 12.8, e > 0 ? [[0, 0], [0.3, 0], [0.08, 0.4], [0, 1.1]] : [[0, 1.1], [-0.08, 0.4], [-0.3, 0], [0, 0]], 0.2, C.stone, -0.15);
        drawHoistBeam(t, f, 2.02, 14.3, {c: C.stone, hookC: C.dark, reach: 0.9, out: 0.1, hook: {}}); longBand(t, f, 0, f.len, 4.1, 4.35, 0.3, C.stone);
      }});
  }
  { // ---- Vijzelgracht 3: brown neck gable of the 1700s under a pediment, small panes, narrow lights beside a wide one
    const c = [0.78, 2.1, 3.42], m = 2.1, side: [number, number][] = [[2.0, 11.65], [1.6, 11.8], [1.28, 12.2], [1.02, 12.75], [0.86, 13.3], [0.8, 13.85]];
    houses.push({k: 6, tag: street, at: line([-21.12, -6.8], [-21.98, -2.88]), wall: C.brown, pui: [4.15, C.stone],
      wins: [...[7.3, 10.1].map(y => at(c[0], 0.78, [y, y === 7.3 ? 9.1 : 11.15], SASH(2, 3))), ...[7.3, 10.1].map(y => at(c[2], 0.78, [y, y === 7.3 ? 9.1 : 11.15], SASH(2, 3))), at(m, 1.2, [7.3, 9.1], SASH(3, 3)), at(m, 1.2, [9.7, 11.15], SASH(3, 3)), ...cells([1.2, 3.02], 1.2, [pair(4.65, 6.5)], SASH(4, 3)), at(0.95, 1.15, [1.2, 3.85], SHOP(1)), at(2.17, 0.85, [0.3, 3.85], DOOR(2.9)), at(3.3, 1.15, [1.2, 3.85], SHOP(1))],
      shell: {ridge: 13.8, rear: 11},
      gable: {axis: m, neckHalf: 0.8, shoulderY: 11.6, footY: 11.5, clawTopY: 13.8, corniceY: 13.85, corniceH: 0.2, corniceHalf: 1.0, apexY: 14.5, crown: 'triangle', hoist: 13.35, step: {swept: true, coping: 0.05, steps: side, lights: [{s: m, w: 0.78, y: [11.85, 12.75]}]}},
      extra: (t, f) => { sweptEdge(t, f, m, side); slab(t, f.f, m, 13.85, 1.85, 0.22, 0.66, C.stone, -0.46); slab(t, f.f, m, 14.07, 2.05, 0.1, 0.78, C.stone, -0.5); poly(t, f.f, m, 14.17, [[1.0, 0], [0, 0.42], [-1.0, 0]], 0.7, C.stone, -0.48); for (const e of [-1, 1]) crest(t, f.f, m + e * 1.78, 11.72, 0.38, 'vase', C.stone, 0.0); longBand(t, f, 0, f.len, 4.1, 4.35, 0.3, C.stone); anchors(t, f, [[1.44, 6.95], [2.76, 6.95], [1.44, 9.45], [2.76, 9.45]], C.iron); }});
  }
  { // ---- Vijzelgracht 1: stepped gable of about 1900, three round-headed lights under one white hood mould, tall cross windows, a grey showroom front
    const c = [1.35, 3.2, 5.05], m = 3.2;
    houses.push({k: 5, tag: street, at: line([-21.98, -2.88], [-23.4, 3.27]), wall: C.brown, pui: [4.65, C.hard],
      wins: [...cells(c, 1.36, [pair(4.9, 7.95)], SASH(2, 2, {edge: 0.1, bar: 0.09})), at(m, 1.5, [9.42, 11.72], SASH(4, 4), {head: {spring: 10.97}}), at(m - 1.3, 0.84, [9.42, 11.3], SASH(3, 4), {head: {spring: 10.88}}), at(m + 1.3, 0.84, [9.42, 11.3], SASH(3, 4), {head: {spring: 10.88}}), at(1.1, 1.1, [0.3, 3.75], SHOP(1, DF)), at(3.0, 2.4, [0.3, 3.75], SHOP(2, DF)), at(4.95, 1.2, [0.3, 3.75], DOOR(2.5))],
      shell: {ridge: 13.6, rear: 10.5},
      gable: {axis: m, neckHalf: 1, shoulderY: 11.85, footY: 11.8, clawTopY: 14, corniceY: 14, corniceH: 0.1, corniceHalf: 0.5, apexY: 14.2, crown: 'triangle', step: {coping: 0.09, steps: [[3.05, 11.95], [2.6, 12.35], [2.05, 12.85], [1.48, 13.3], [0.92, 13.75], [0.4, 14.15]]}},
      extra: (t, f) => {
        longBand(t, f, 0, f.len, 8.55, 8.75, 0.09, C.hard); longBand(t, f, 0, f.len, 9.25, 9.38, 0.1, C.stone); longBand(t, f, 0, f.len, 4.55, 4.7, 0.16, C.hard); longBand(t, f, 0.3, f.len - 0.3, 3.95, 4.5, 0.1, C.hard);
        const ring = (s: number, y: number, r: number, a0: number, a1: number) => { for (let k = 0; k < 8; k++) { const p = a0 + (a1 - a0) * k / 8, q = a0 + (a1 - a0) * (k + 1) / 8, v = (a: number, z: number): [number, number] => [z * Math.cos(a), z * Math.sin(a)]; poly(t, f.f, s, y, [v(p, r), v(p, r + 0.11), v(q, r + 0.11), v(q, r)], 0.12, C.stone, 0); } };
        ring(m, 11.15, 1.15, 0.6, Math.PI - 0.6); ring(m + 1.45, 10.75, 0.82, 0, 1.75); ring(m - 1.45, 10.75, 0.82, Math.PI - 1.75, Math.PI); anchors(t, f, [0.3, 2.27, 4.12, 6.0].map(s => [s, 8.4] as [number, number]), C.iron);
        slab(t, f.f, m, 14.24, 0.05, 0.55, 0.05, C.iron, -0.25); for (const y of [14.4, 14.62]) slab(t, f.f, m, y, 0.42, 0.04, 0.04, C.iron, -0.25);
      }});
  }
  // Vijzelgracht 3 and 5 are one pand: two rings along the seam between their fronts
  const row = source as unknown as RowSource, rings = [...row.nativeRings], own = row.surfaces.map((s, i) => [s, row.surfacePand[i]] as const).filter(([, k]) => k === 4);
  rings[4] = [[-11.63, -7.09], [-11.27, -8.71], [-20.26, -10.73], [-21.12, -6.8], [-12.16, -4.76]]; rings.push([[-12.16, -4.76], [-21.12, -6.8], [-21.98, -2.88], [-10.52, -0.3], [-9.99, -2.65], [-9.64, -4.2]]);
  canalRow(b, {...row, nativeRings: rings, surfaces: [...row.surfaces, ...own.map(([s]) => s)], surfacePand: [...row.surfacePand, ...own.map(() => 6)]}, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
