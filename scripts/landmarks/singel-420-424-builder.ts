import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, retailBay, type Win} from './hand-block-kit';
import {cells, faceWindow, line} from './canal-monument-row-kit';
import {volute} from './canal-gables';
import {lumps} from './canal-front-kit';
import {anchors, canalRow, lijst, paneKinds, photoGrid, sweptEdge, windowRail, type CanalHouse, type RowSource} from './canal-house';
import source from './singel-420-424-footprints.json';

/**
 * Singel 424 down to 420 with their backs in the lanes: the cream corner house of the Heisteeg under a tiled mansard, a cream gable with swept
 * sides, a black-brown house with a scrolled hoist dormer, and behind them on the Heisteeg the pointed gable of a warehouse with red shutters.
 * Places and heights: the canal fronts off the boat of 22 January 2021 (TMX7316010203-001975_pano_0000_001387) and the picture over the canal of
 * 30 January 2023 (002947_pano_0001_000119), the Heisteeg off the cars of 8 January 2020 (001544_pano_0000_000675) and 17 March 2021
 * (002045_pano_0001_001906). The pavement climbs to the bridge here, so each picture is brought down to the doorsteps.
 */
const C = {cream: 'pink', black: 'bronze', brown: 'brick', shutter: 'red', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = paneKinds(C.frame, C.dark), SHOP = (n: number) => SASH(n, 1, {depth: 0.2, edge: 0.09, bar: 0.07}), FD = {frame: C.frame, dark: C.dark}, E = {edge: 0.1}, DF = {frame: C.dark, edge: 0.07};
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w03-53', lane = 'w01-150', court = 'w02-331', far = photoGrid(0, -1.5), boat = photoGrid(0, -0.6), lanes = photoGrid(0, -0.2);
const sills = (t: BuildingTools, f: FR, c: number[], w: number, ys: number[], col: Col) => { for (const y of ys) for (const s of c) slab(t, f.f, s, y - 0.13, w + 0.16, 0.12, 0.1, col, 0); };
/** a pointed white dormer over the cornice */
const dormer = (t: BuildingTools, f: FR, s: number, w: number, y: number, top: number, d = 1.6) => { slab(t, f.f, s, y, w, top - y, d + 0.05, C.stone, -d); faceWindow(t, f, s, y + 0.1, w - 0.36, top - y - 0.28, 0.05, FD); slab(t, f.f, s, top, w + 0.22, 0.1, d + 0.18, C.stone, -d); poly(t, f.f, s, top + 0.1, [[w / 2 + 0.1, 0], [0, 0.5], [-w / 2 - 0.1, 0]], d + 0.12, C.stone, -d + 0.02); };

export function buildSingel420424(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [], W1: [number, number] = [-6.45, 7.03], corner: [number, number] = [8.58, -1.62], roofLine: [number, number, number] = [11.5, 11.85, 12.15];
  { // ---- 424 on the canal: three arched bays with white bands and small heads between them, a dark fascia over the shop
    const c = [1.0, 2.8, 4.6], L = 5.65, w = 1.05;
    houses.push({k: 0, tag, at: line(corner, [5.08, -6.06]), wall: C.cream, pui: [1.2, C.black],
      wins: [...cells(c, w, [far.p(6.55, 8.7)], SASH(1, 2, DF), 0.22), ...cells(c, w, [far.p(9.85, 11.9)], SASH(1, 2, DF)), at(1.95, 2.45, [1.35, 3.6], SHOP(2)), at(4.5, 0.85, [0.2, 2.55], DOOR()), at(4.5, 0.85, [2.7, 3.55], SASH(1, 1, DF))],
      shell: {ridge: 13.55, eaves: 12.1, run: 0.9, hip: {left: 0.9}, depth: 16}, cornice: {y: roofLine, proj: 0.45, consoles: [0.2, 1.9, 3.7, L - 0.2]},
      extra: (t, f) => {
        dormer(t, f, 2.8, 1.45, 12.15, 13.7); longBand(t, f, 0, L, far.y(5.35), far.y(5.75), 0.16, C.black); longBand(t, f, 0, L, far.y(5.75), far.y(5.95), 0.42, C.black); longBand(t, f, 0, L, far.y(6.25), far.y(6.5), 0.12, C.stone); longBand(t, f, 0, L, far.y(9.5), far.y(9.75), 0.12, C.stone);
        const gaps: [number, number][] = [[0, 0.4], [1.6, 2.2], [3.4, 4.0], [5.2, L]]; for (const [a, z] of gaps) { for (const y of [7.0, 7.9, 10.3, 11.2]) longBand(t, f, a, z, far.y(y), far.y(y) + 0.16, 0.05, C.stone); lumps(t, f.f, (a + z) / 2, far.y(9.05), 0.05, [[0, 0, 0.17, 1, 1.3, 0.8], [0, 0.22, 0.12, 1.4, 0.7, 0.8]], C.iron); } for (const s of c) lumps(t, f.f, s, far.y(9.1), 0.05, [[0, 0, 0.12, 0.9, 1.6, 0.8]], C.stone); for (const s of [0.36, 3.55]) slab(t, f.f, s, 1.3, 0.34, 2.45, 0.08, C.stone, 0);
      }});
  }
  { // ---- 424 on the Heisteeg: the shop turns the corner, two blind windows, then four bays with railed French windows and a glazed roof room
    const c = [2.02, 6.12, 10.07, 15.67], L = 17.35, m = 8.12, w = 1.02;
    houses.push({k: 0, tag: lane, at: line(W1, corner), wall: C.cream, shell: null,
      wins: [...cells(c, w, [lanes.p(5.1, 7.05), lanes.p(8.4, 10.25)], SASH(2, 2, DF)), ...cells([m], 1.3, [lanes.p(5.0, 7.05), lanes.p(8.3, 10.25)], SASH(2, 2, DF)), ...cells([c[0], c[1], m, c[2]], w, [lanes.p(1.3, 3.35)], SASH(1, 2, DF)), at(15.1, 2.35, [1.35, 3.6], SHOP(2))],
      cornice: {y: roofLine, proj: 0.45},
      extra: (t, f) => {
        for (const [s, z] of [[4.5, 13.55], [13.85, 13.55]]) dormer(t, f, s, 1.25, 12.15, z); slab(t, f.f, 8.6, 12.15, 3.8, 1.45, 1.75, C.stone, -1.7); for (const k of [-1, 1]) faceWindow(t, f, 8.6 + k * 0.9, 12.25, 1.6, 1.2, 0.05, FD); slab(t, f.f, 8.6, 13.6, 4.2, 0.14, 1.95, C.stone, -1.7);
        longBand(t, f, 12.85, L, 3.85, 4.25, 0.16, C.black); longBand(t, f, 12.85, L, 4.25, 4.45, 0.42, C.black); longBand(t, f, 13.0, L, 0, 1.2, 0.08, C.black); for (const s of [13.45, 16.8]) slab(t, f.f, s, 1.3, 0.5, 2.45, 0.08, C.stone, 0);
        for (const y of [0.9, 4.3]) longBand(t, f, 0, 12.7, y, y + 0.12, 0.07, C.cream); longBand(t, f, 0, 7.3, 8.02, 8.12, 0.07, C.cream); longBand(t, f, 8.9, L, 8.02, 8.12, 0.07, C.cream); longBand(t, f, 0, L, 11.15, 11.25, 0.07, C.cream); sills(t, f, [c[0], c[1], c[2], c[3]], w, [4.9], C.stone);
        for (const [y, z] of [[5.05, 7.2], [8.3, 10.4]]) { slab(t, f.f, 13.5, y, 1.25, z - y, 0.05, C.cream, 0); slab(t, f.f, 13.5, z, 1.4, 0.09, 0.1, C.cream, 0); } for (const y of [4.82, 8.12]) windowRail(t, f, m, 1.5, y, 0.95, C.stone, {out: 0.12, bars: 12}); slab(t, f.f, 11.75, 0, 0.09, 11.4, 0.1, C.stone, 0);
      }});
  }
  { // ---- 422: cream brick, its gable swept up to a little pointed head, block feet, a loft window between two slits
    const c = [0.95, 2.6, 4.25], m = 2.6, L = 5.32, w = 1.12, half: [number, number][] = [[2.62, 12.2], [2.1, 12.18], [2.05, 11.85], [1.75, 11.9], [1.45, 12.1], [1.2, 12.45], [1.08, 12.9], [1.18, 12.95], [1.18, 13.08], [0.98, 13.12], [0.98, 13.6]];
    houses.push({k: 1, tag, at: line([5.08, -6.06], [1.97, -10.37]), wall: C.cream,
      wins: [...cells(c, w, [boat.p(4.45, 6.5), boat.p(7.4, 9.4)], SASH(1, 2, E), 0.16), ...c.slice(0, 2).map((s, i) => retailBay(s, 1.18, [0.8, 2.9], i ? {signs: {}, door: false} : {signs: {main: {y0: 3.06, y1: 3.36, outM: 0.05}}, door: false})), at(c[2], 0.85, [0.12, 2.25], DOOR()), at(c[2], 0.85, [2.38, 2.9], SASH(1, 1), {head: {spring: 2.78, segmental: true}})],
      shell: {ridge: 13.0, depth: 14}, gable: {axis: m, neckHalf: 0.98, shoulderY: 11.8, footY: 9.7, clawTopY: 13.0, corniceY: 13.5, corniceH: 0.1, corniceHalf: 1.0, apexY: 14.1, crown: 'segment', hoist: 13.0, step: {swept: true, coping: 0.05, steps: half}},
      extra: (t, f) => {
        faceWindow(t, f, m, 9.85, 1.12, 1.75, 0, FD); slab(t, f.f, m, 9.95, 0.05, 1.55, 0.04, C.frame, 0.12); slab(t, f.f, m, 11.05, 0.95, 0.06, 0.04, C.frame, 0.12); for (const s of [0.85, 4.35]) faceWindow(t, f, s, 9.95, 0.42, 0.75, 0, FD); sweptEdge(t, f, m, half, C.cream); longBand(t, f, 0, L, 9.63, 9.8, 0.12, C.stone);
        slab(t, f.f, m, 13.55, 2.15, 0.14, 0.6, C.cream, -0.45); poly(t, f.f, m, 13.69, [[1.05, 0], [0, 0.5], [-1.05, 0]], 0.55, C.cream, -0.45); longBand(t, f, 0, L, 3.45, 3.65, 0.16, C.black); longBand(t, f, 0, L, 3.65, 3.8, 0.34, C.black); sills(t, f, c, w, [boat.y(4.45), boat.y(7.4)], C.stone); sills(t, f, c.slice(0, 2), 1.18, [0.8], C.stone); anchors(t, f, [0.2, 1.8, 3.42, 5.1].flatMap(s => [6.35, 9.25].map((y): [number, number] => [s, y])), C.iron); for (const s of [1.75, 3.4]) anchors(t, f, [[s, 11.35]], C.iron);
      }});
  }
  { // ---- 420: black-brown brick with cream window frames, a deep lijst that the hoist dormer breaks through, scrolls down its sides
    const c = [1.02, 2.72, 4.42], m = 2.72, L = 5.58, w = 1.12;
    houses.push({k: 2, tag, at: line([1.97, -10.37], [-0.17, -15.53]), wall: C.black,
      wins: [...cells(c, w, [boat.p(4.4, 6.4), boat.p(7.1, 8.65)], SASH(2, 2, E)), ...cells(c.slice(0, 2), w, [[0.7, 3.05]], SASH(1, 2, E)), at(c[2], 0.95, [0.35, 2.4], DOOR()), at(c[2], 0.95, [2.52, 3.05], SASH(1, 1))],
      shell: {ridge: 10.75, eaves: 9.5, run: 0.8, depth: 12}, cornice: {y: [8.4, 9.15, 9.5], proj: 0.5, dentils: 0.3, t: [0, m - 0.72]},
      extra: (t, f) => {
        // the lijst goes on behind the dormer's other side
        lijst(t, f, {y: [8.4, 9.15, 9.5], proj: 0.5, dentils: 0.3, t: [m + 0.72, L]}, C.stone); slab(t, f.f, m, 8.4, 1.42, 2.22, 1.2, C.stone, -1.1); faceWindow(t, f, m, 8.72, 1.05, 1.7, 0.1, {frame: C.stone, dark: C.dark}); slab(t, f.f, m, 8.8, 0.05, 1.5, 0.04, C.stone, 0.22); slab(t, f.f, m, 10.62, 1.9, 0.14, 1.5, C.stone, -1.05); poly(t, f.f, m, 10.76, [[0.75, 0], [0.5, 0.3], [-0.5, 0.3], [-0.75, 0]], 1.35, C.stone, -1.0); lumps(t, f.f, m, 10.95, 0.35, [[0, 0, 0.18, 1, 1, 0.7]], C.stone);
        for (const e of [-1, 1] as const) { poly(t, f.f, m + e * 0.7, 9.5, ([[0, 0], [0.75, 0], [0.7, 0.3], [0.4, 0.45], [0.25, 0.85], [0, 1.05]] as [number, number][]).map(([x, y]) => [e * x, y]), 0.3, C.stone, 0.2); volute(t, f.f, m + e * 1.15, 9.78, 0.2, e, C.stone, {out: 0.5, d: 0.08, back: 0.05}); } drawHoistBeam(t, f, m, 10.85, {c: C.stone, hookC: C.dark, reach: 0.8, out: 0.35, hook: {}}); sills(t, f, c, w, [boat.y(4.4), boat.y(7.1)], C.black); slab(t, f.f, c[2], 0, 1.5, 0.3, 0.7, C.hard, 0); longBand(t, f, 0, 3.6, 0, 0.35, 0.1, C.hard);
      }});
    houses.push({k: 2, tag: court, at: line([-0.17, -15.53], [-13.49, -8.04]), wall: C.black, shell: null, wins: [...cells([2.0, 5.0, 8.0, 11.0], 1.0, [[3.8, 5.6], [6.5, 8.0]], SASH(2, 2, E)), ...cells([5.0, 11.0], 1.0, [[0.9, 2.9]], SASH(2, 2, E)), at(8.0, 0.95, [0.12, 2.4], DOOR())], cornice: {y: [9.05, 9.3, 9.5], proj: 0.16, colour: C.black}});
  }
  { // ---- the warehouse on the Heisteeg: a pointed gable, an arched hatch with red shutters on every floor, small barred lights beside them
    const m = 3.42, h = 3.85, half: [number, number][] = [[3.4, 12.0], [0.5, 15.75], [0.5, 16.05]];
    houses.push({k: 3, tag: lane, at: line([-12.38, 10.45], W1), wall: C.brown,
      wins: [...([[1.3, 3.55], [4.55, 6.65], [7.4, 9.3]] as [number, number][]).map((y): Win => at(h, 1.02, y, SASH(1, 2, E), {head: {spring: y[1] - 0.45}})), ...cells([5.92], 0.66, [[2.4, 3.65], [5.3, 6.65], [8.25, 9.45]], SASH(1, 2, DF)), ...cells([1.75], 0.8, [[0.12, 0.75]], SASH(2, 1, DF))],
      shell: {ridge: 15.3, depth: 14}, gable: {axis: m, neckHalf: 0.5, shoulderY: 11.95, footY: 10.6, clawTopY: 15.8, corniceY: 16.0, corniceH: 0.1, corniceHalf: 0.6, apexY: 16.2, crown: 'segment', step: {swept: true, coping: 0.06, steps: half}},
      extra: (t, f) => {
        faceWindow(t, f, m + 0.1, 12.65, 0.95, 1.4, 0, FD); poly(t, f.f, h, 10.75, [[0.51, 0], [0.51, 0.72], ...Array.from({length: 9}, (_, i): [number, number] => [0.51 * Math.cos(Math.PI * (i + 1) / 10), 0.72 + 0.4 * Math.sin(Math.PI * (i + 1) / 10)]), [-0.51, 0.72], [-0.51, 0]], 0.05, C.frame, 0); poly(t, f.f, h, 10.83, [[0.42, 0], [0.42, 0.63], ...Array.from({length: 9}, (_, i): [number, number] => [0.42 * Math.cos(Math.PI * (i + 1) / 10), 0.63 + 0.33 * Math.sin(Math.PI * (i + 1) / 10)]), [-0.42, 0.63], [-0.42, 0]], 0.05, C.dark, 0.05);
        for (const [y, z] of [[1.3, 3.55], [4.55, 6.65], [7.4, 9.3], [10.75, 11.95]]) { for (const e of [-1, 1]) { slab(t, f.f, h + e * 1.14, y, 0.98, z - y - 0.12, 0.07, C.shutter, 0.02); for (const v of [0.2, 0.75]) slab(t, f.f, h + e * 1.14, y + (z - y) * v, 0.9, 0.06, 0.04, C.iron, 0.09); } slab(t, f.f, h, y - 0.14, 1.3, 0.13, 0.12, C.stone, 0); }
        anchors(t, f, [0.45, 6.5].flatMap(s => [4.2, 7.0, 10.0].map((y): [number, number] => [s, y])), C.iron); slab(t, f.f, m, 16.05, 1.25, 0.14, 0.6, C.stone, -0.45); drawHoistBeam(t, f, h - 0.3, 14.7, {c: C.brown, hookC: C.dark, reach: 0.9, out: 0.05, hook: {}});
      }});
  }
  const row = source as unknown as RowSource, q: [number, number] = [-10.86, -3.34], r: [number, number] = [-8.28, 1.25];
  const rings = [[r, W1, corner, [5.08, -6.06]], [r, [5.08, -6.06], [1.97, -10.37], [-8.23, -4.78], q], row.nativeRings[2], [[-18.57, -5.18], [-12.38, 10.45], W1, r, q, [-11.71, -4.87], [-13.49, -8.04]]] as number[][][];
  canalRow(b, {nativeRings: rings, surfaces: rings.flatMap(() => row.surfaces), surfacePand: rings.flatMap((_, k) => row.surfaces.map(() => k))}, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
