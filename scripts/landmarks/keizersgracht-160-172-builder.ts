import type {BuildingTools} from './cultural-builders';
import {poly, ringSlab, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, faceWindow, line, windowKinds, type FR} from './canal-monument-row-kit';
import {crest} from './canal-gables';
import {stoop} from './canal-front-kit';
import {anchors, canalRow, framedDoor, puiPosts, sweptEdge, windowRail, type CanalHouse, type RowSource} from './canal-house';
import source from './keizersgracht-160-172-footprints.json';

/**
 * Leliegracht 36 on the corner and Keizersgracht 172 down to 160, seen from the canal left to right. Heights off the cars on the other quay
 * (TMX7316010203-001543_pano_0000, 8 January 2020, and 002045, March 2021), 43 to 45 m off, against the 3DBAG eaves; places along the front off
 * the boat of 22 January 2021 (001975_pano_0000_000241); doors, stoops and awnings off the street cars of 2019 to 2025.
 */
const C = {brown: 'brick', red: 'pink', black: 'bronze', wood: 'ochre', shutter: 'red', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), FD = {frame: C.frame, dark: C.dark}, DF = {frame: C.dark}, door = {stone: C.stone, hard: C.hard, iron: C.iron};
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const arc = (r: number, h: number, n = 14) => Array.from({length: n + 1}, (_, i): [number, number] => [r * Math.cos(Math.PI * i / n), h * Math.sin(Math.PI * i / n)]);
const sills = (t: BuildingTools, f: FR, ss: number[], ys: number[], w: number) => { for (const s of ss) for (const y of ys) slab(t, f.f, s, y - 0.12, w + 0.12, 0.12, 0.09, C.stone, 0); };
const leaf = (t: BuildingTools, f: FR, s: number, y: [number, number], w = 0.36) => slab(t, f.f, s, y[0], w, y[1] - y[0], 0.05, C.shutter, 0);
/** A white dormer under a triangular head, scrolled cheeks beside it. */
function dormer(t: BuildingTools, f: FR, s: number, y: number, w: number, h: number, back: number) {
  slab(t, f.f, s, y, w, h, back, C.stone, 0.04 - back); faceWindow(t, f, s, y + 0.1, w - 0.6, h - 0.35, 0.04, FD);
  slab(t, f.f, s, y + h, w + 0.35, 0.12, back + 0.15, C.stone, 0.04 - back); poly(t, f.f, s, y + h + 0.12, [[w / 2 + 0.17, 0], [0, 0.42], [-w / 2 - 0.17, 0]], back, C.stone, 0.08 - back);
}

export function buildKeizersgracht160172(_w: number, _d: number, b: BuildingTools) {
  const row = source as unknown as RowSource, houses: CanalHouse[] = [];
  { // ---- Leliegracht 36, the corner house: a black swept gable with white claws and a shell on its head, small panes, a white pui
    const c = [0.95, 2.65, 4.35], m = 2.7, side: [number, number][] = [[2.55, 12.62], [2.0, 12.82], [1.55, 13.25], [1.27, 13.9], [1.18, 14.5], [1.2, 14.95]];
    houses.push({k: 0, tag: 'w01-210', at: line([-6.209, 1.467], [-1.447, 4.091]), wall: C.black, pui: [4.0, C.stone],
      wins: [...cells(c, 1.22, [[4.7, 6.75], [7.55, 9.5]], SASH(3, 4, {edge: 0.11})), ...cells(c, 1.22, [[10.3, 11.95]], SASH(3, 3, {edge: 0.11})), ...cells([0.95, 4.4], 1.3, [[1.05, 3.7]], SASH(3, 5)), at(2.65, 1.35, [0.45, 2.6], DOOR()), at(2.65, 1.35, [2.72, 3.65], SASH(1, 1))],
      shell: {ridge: 14.7, eaves: 10.95, across: true, acrossOnFront: true, depth: 8.55},
      gable: {axis: m, neckHalf: 1.2, shoulderY: 12.55, footY: 12.3, clawTopY: 14.9, corniceY: 14.95, corniceH: 0.2, corniceHalf: 1.35, apexY: 15.6, crown: 'segment', hoist: 14.35, step: {swept: true, coping: 0.05, steps: side, lights: [{s: m, w: 0.85, y: [12.45, 13.65]}]}},
      extra: (t, f) => {
        sweptEdge(t, f, m, side, C.stone); for (const e of [-1, 1]) { leaf(t, f, m + e * 0.72, [12.5, 13.75]); crest(t, f.f, m + e * 2.3, 12.75, 0.75, 'palmette', C.stone, 0.03); }
        poly(t, f.f, m, 14.95, [...arc(1.22, 0.62)], 0.5, C.black, -0.45); poly(t, f.f, m, 14.95, [...arc(1.36, 0.76), ...arc(1.16, 0.56).reverse()], 0.62, C.stone, -0.48); crest(t, f.f, m, 15.3, 0.85, 'palmette', C.stone, 0.12); for (const e of [-1, 1]) slab(t, f.f, m + e * 1.32, 14.8, 0.3, 0.22, 0.62, C.stone, -0.48);
        longBand(t, f, 0, f.len, 3.95, 4.12, 0.14, C.stone); longBand(t, f, 0, f.len, 4.12, 4.25, 0.3, C.stone); slab(t, f.f, f.len - 0.3, 10.9, 0.5, 1.35, 0.3, C.black, -0.76); puiPosts(t, f, [[0.14, 0.24], [1.78, 0.2], [3.52, 0.2], [5.25, 0.26]], 0.5, 3.95, C.stone, 0.1); for (const s of [0.95, 4.4]) slab(t, f.f, s, 0.06, 1.35, 0.72, 0.05, C.iron, 0.02);
        ringSlab(t, f.f, 2.65, 3.18, 0.3, 0.36, 0.04, C.stone, -0.14); for (const e of [-1, 1]) slab(t, f.f, 2.65 + e * 0.47, 3.15, 0.26, 0.05, 0.04, C.stone, -0.14); slab(t, f.f, 2.65, 0.06, 1.7, 0.34, 0.5, C.hard, 0);
        anchors(t, f, [1.8, 3.5].flatMap(s => [[s, 6.95], [s, 9.75]] as [number, number][]), C.iron); sills(t, f, c, [4.7, 7.55, 10.3], 1.22);
      }});
  }
  { // ---- its long side on the Keizersgracht: blind brick between small-paned windows, the pui turning the corner, a door in a white frame, two dormers
    const c = [1.95, 5.7, 7.65];
    houses.push({k: 0, tag: 'w02-119', at: line([-1.447, 4.091], [2.725, -3.339]), wall: C.black, shell: null,
      wins: [...cells(c, 1.42, [[4.7, 6.75], [7.55, 9.5]], SASH(3, 4, {edge: 0.11})), ...cells([0.85, 2.2], 0.9, [[1.1, 3.7]], SASH(2, 5)), at(5.7, 1.42, [1.3, 3.9], SASH(4, 5, {edge: 0.11})), at(7.6, 0.95, [0.9, 2.75], DOOR()), at(7.6, 0.95, [2.87, 3.85], SASH(1, 1))],
      cornice: {y: [10.1, 10.6, 10.98], proj: 0.45},
      extra: (t, f) => {
        const e = [0.06, 0.4, 1.3, 1.75, 2.65, 2.95]; for (let k = 0; k < 6; k += 2) slab(t, f.f, (e[k] + e[k + 1]) / 2, 0.06, e[k + 1] - e[k], 3.9, 0.08, C.stone, 0); longBand(t, f, 0.06, 2.95, 3.72, 3.98, 0.08, C.stone); longBand(t, f, 0.06, 3.05, 3.98, 4.2, 0.26, C.stone); longBand(t, f, 0.4, 1.3, 0.06, 1.05, 0.07, C.stone); longBand(t, f, 1.75, 2.65, 0.06, 1.05, 0.07, C.stone);
        framedDoor(t, f, 7.6, 0.95, 0.9, 3.92, -1, door, 3.35); slab(t, f.f, 4.35, 3.9, 0.08, 0.08, 0.6, C.iron, 0); slab(t, f.f, 4.35, 3.35, 0.28, 0.5, 0.28, C.iron, 0.42); slab(t, f.f, 3.95, 2.75, 0.8, 0.5, 0.05, C.stone, 0);
        for (const s of [3.8, 7.45]) dormer(t, f, s, 11.0, 0.95, 0.95, 1.3); anchors(t, f, [[4.65, 7.0], [4.65, 9.8], [6.67, 7.0], [6.67, 9.8]], C.iron); sills(t, f, c, [4.7, 7.55], 1.42);
      }});
  }
  { // ---- 172: brown brick with crosses of iron, a broad white lijst, a dormer with scrolled cheeks before the flat top storey
    const c = [0.7, 2.15, 3.7];
    houses.push({k: 1, tag: 'w02-119', at: line([2.725, -3.339], [5.04, -7.33]), wall: C.brown,
      wins: [...cells(c, 1.08, [[5.0, 6.9], [7.9, 9.75], [10.6, 12.0]], SASH(1, 2)), ...cells(c.slice(0, 2), 1.12, [[1.5, 4.1]], SASH(1, 2)), at(c[2], 1.05, [1.0, 3.15], DOOR()), at(c[2], 1.05, [3.27, 4.1], SASH(1, 1)), ...cells(c.slice(0, 2), 0.95, [[0.15, 0.95]], SASH(2, 1, DF))],
      shell: {ridge: 15.2, eaves: 13.65, run: 1.4, rear: 13}, cornice: {y: [12.45, 13.15, 13.65], proj: 0.5},
      extra: (t, f) => {
        anchors(t, f, [1.42, 2.92].flatMap(s => [[s, 7.25], [s, 10.05]] as [number, number][]), C.iron); sills(t, f, c, [5.0, 7.9, 10.6], 1.08); sills(t, f, c.slice(0, 2), [1.5], 1.12);
        dormer(t, f, 2.35, 13.65, 1.35, 1.4, 1.3); for (const e of [-1, 1]) poly(t, f.f, 2.35 + e * 0.67, 13.65, e > 0 ? [[-0.02, 0], [0.4, 0], [0.3, 0.3], [0.12, 0.6], [0.06, 1.25], [-0.02, 1.35]] : [[0.02, 1.35], [-0.06, 1.25], [-0.12, 0.6], [-0.3, 0.3], [-0.4, 0], [0.02, 0]], 0.2, C.stone, -0.2);
        slab(t, f.f, 3.7, 0.06, 1.3, 0.84, 0.75, C.hard, 0); slab(t, f.f, 3.7, 0.06, 1.3, 0.55, 1.05, C.hard, 0); slab(t, f.f, 3.7, 0.06, 1.3, 0.27, 1.35, C.hard, 0);
      }});
  }
  { // ---- 170: the red step gable of about 1890: white bands and wedges over a triple window, shallow arches, a black shop front with a small-paned light
    const c = [1.45, 3.65], m = 2.55, w = 1.36;
    houses.push({k: 2, tag: 'w02-119', at: line([5.04, -7.33], [7.61, -11.79]), wall: C.red, pui: [4.5, C.iron],
      wins: [...cells(c, w, [[4.85, 6.85]], SASH(2, 2, {edge: 0.11})), at(m, 0.98, [7.95, 9.4], SASH(1, 1, {edge: 0.1})), ...cells([m - 0.86, m + 0.86], 0.6, [[8.15, 9.4]], SASH(1, 1, {edge: 0.1})), at(2.5, 2.1, [0.2, 2.65], DOOR(undefined, DF)), at(2.5, 2.1, [2.8, 3.6], SASH(7, 2)), ...cells([0.85, 4.15], 0.8, [[0.2, 2.65]], DOOR(undefined, DF)), ...cells([0.85, 4.15], 0.8, [[2.8, 3.6]], SASH(3, 2))],
      shell: {ridge: 11.8, eaves: 9.4, across: true, acrossOnFront: true, rear: 9, depth: 10.8},
      gable: {axis: m, neckHalf: 0.45, shoulderY: 10.0, footY: 9.95, clawTopY: 13, corniceY: 13, corniceH: 0.1, corniceHalf: 0.5, apexY: 13.6, crown: 'triangle', step: {coping: 0.12, steps: [[2.1, 10.25], [1.68, 10.75], [1.25, 11.65], [0.84, 12.6], [0.42, 13.5]], lights: [{s: m, w: 0.78, y: [10.1, 11.25]}]}},
      extra: (t, f) => {
        for (const s of c) { poly(t, f.f, s, 6.88, [...arc(0.92, 0.72), ...arc(0.68, 0.34).reverse()], 0.05, C.red, 0); poly(t, f.f, s, 6.88, arc(0.66, 0.32), 0.045, C.hard, 0); } for (const s of [0.42, m, 4.7]) slab(t, f.f, s, 6.85, 0.5, 0.42, 0.08, C.stone, 0);
        for (const y of [5.85, 5.2]) for (const [a, z] of [[0.02, 0.72], [2.18, 2.92], [4.38, f.len - 0.02]]) longBand(t, f, a, z, y, y + 0.13, 0.04, C.stone); longBand(t, f, 0, f.len, 4.62, 4.8, 0.16, C.stone); longBand(t, f, 0, f.len, 7.62, 7.8, 0.14, C.stone);
        for (const y of [8.3, 8.95]) for (const [a, z] of [[0.02, 1.2], [3.9, f.len - 0.02]]) longBand(t, f, a, z, y, y + 0.14, 0.04, C.stone); longBand(t, f, 0, f.len, 9.85, 10.0, 0.14, C.stone);
        for (const k of [-3, -2, -1, 0, 1, 2, 3]) { const u = k * 0.36, v = k * 0.46; poly(t, f.f, m, 9.45, [[u + 0.08, 0], [v + 0.11, 0.38], [v - 0.11, 0.38], [u - 0.08, 0]], 0.05, C.stone, 0); }
        leaf(t, f, m - 0.72, [10.15, 11.3], 0.4); slab(t, f.f, m, 11.42, 0.34, 0.26, 0.08, C.stone, 0); slab(t, f.f, m, 13.6, 0.3, 0.55, 0.3, C.red, -0.36); slab(t, f.f, m, 14.12, 0.46, 0.12, 0.44, C.stone, -0.43);
        longBand(t, f, 0.05, f.len - 0.05, 3.75, 4.3, 0.12, C.dark); longBand(t, f, 0, f.len, 4.3, 4.5, 0.3, C.iron); slab(t, f.f, 2.5, 0.2, 1.9, 2.35, 0.05, C.stone, -0.18); puiPosts(t, f, [[0.2, 0.28], [1.35, 0.14], [3.65, 0.14], [4.93, 0.28]], 0.06, 3.75, C.iron, 0.12);
      }});
  }
  { // ---- 168: brown brick, four storeys of large sashes, a slate mansard between white edges with a pedimented dormer
    const c = [0.76, 2.25, 3.75];
    houses.push({k: 3, tag: 'w02-119', at: line([7.61, -11.79], [9.87, -15.69]), wall: C.brown,
      wins: [...cells(c, 1.12, [[4.95, 6.95], [8.05, 10.0], [11.0, 12.95]], SASH(1, 2, {edge: 0.1})), ...cells(c.slice(0, 2), 1.15, [[1.3, 3.7]], SASH(1, 2)), at(c[2], 1.0, [0.75, 2.65], DOOR()), at(c[2], 1.0, [2.77, 3.65], SASH(1, 1)), ...cells(c.slice(0, 2), 0.95, [[0.15, 0.85]], SASH(2, 1, DF))],
      shell: {ridge: 16.2, eaves: 14.4, run: 0.75, rear: 14.5}, cornice: {y: [13.35, 14.0, 14.4], proj: 0.5},
      extra: (t, f) => {
        sills(t, f, c, [4.95, 8.05, 11.0], 1.12); sills(t, f, c.slice(0, 2), [1.3], 1.15); dormer(t, f, 2.25, 14.4, 1.4, 1.45, 1.2);
        for (const e of [-1, 1]) poly(t, f.f, 2.25, 14.4, e > 0 ? [[1.92, 0], [2.2, 0], [1.82, 1.75], [1.62, 1.75]] : [[-2.2, 0], [-1.92, 0], [-1.62, 1.75], [-1.82, 1.75]], 0.12, C.stone, -0.36); slab(t, f.f, f.len / 2, 16.12, f.len - 0.9, 0.16, 0.24, C.stone, -0.86);
        slab(t, f.f, 3.75, 0.06, 1.25, 0.62, 0.55, C.hard, 0); slab(t, f.f, 3.75, 0.06, 1.25, 0.32, 0.85, C.hard, 0);
      }});
  }
  { // ---- 166: black brick, a plain white lijst, the oak door in a white frame with a deep cornice on its railed stoop
    const c = [0.82, 2.35, 3.86];
    houses.push({k: 4, tag: 'w02-119', at: line([9.87, -15.69], [12.18, -19.84]), wall: C.black, pui: [1.15, C.hard],
      wins: [...cells(c, 1.1, [[4.85, 6.8], [7.5, 9.1], [9.8, 11.2]], SASH(1, 2)), ...cells(c.slice(0, 2), 1.12, [[1.35, 4.0]], SASH(1, 2)), at(c[2], 1.0, [1.2, 3.0], DOOR()), at(c[2], 1.0, [3.12, 4.0], SASH(1, 1)), ...cells(c.slice(0, 2), 0.95, [[0.15, 0.95]], SASH(2, 1, DF))],
      shell: {ridge: 14.0, eaves: 12.65, run: 3, rear: 11.5}, cornice: {y: [11.55, 12.2, 12.65], proj: 0.45},
      extra: (t, f) => {
        sills(t, f, c, [4.85, 7.5, 9.8], 1.1); sills(t, f, c.slice(0, 2), [1.35], 1.12); framedDoor(t, f, 3.86, 1.0, 1.2, 4.1, -1, door); slab(t, f.f, 3.86, 1.24, 0.84, 1.68, 0.05, C.wood, -0.18); slab(t, f.f, 3.1, 3.35, 0.2, 0.42, 0.26, C.iron, 0); longBand(t, f, 0, 2.95, 1.05, 1.2, 0.08, C.hard); slab(t, f.f, 1.58, 4.35, 0.9, 0.12, 0.08, C.stone, 0); slab(t, f.f, 1.58, 4.4, 0.24, 0.26, 0.12, C.stone, 0);
      }});
  }
  { // ---- 164: four broad bays of black brick, a low white attic above the lijst, a carved door frame under a bracketed cornice, black awnings
    const c = [1.05, 3.5, 5.95, 8.3], side = [c[0], c[2], c[3]];
    houses.push({k: 5, tag: 'w02-119', at: line([12.18, -19.84], [16.81, -28.36]), wall: C.black, pui: [1.5, C.hard],
      wins: [...cells(c, 1.48, [[5.4, 7.95], [8.85, 10.7]], SASH(2, 2, {edge: 0.13})), ...cells(c, 1.3, [[12.72, 13.12]], SASH(2, 1, DF)), ...cells(side, 1.4, [[1.75, 4.25]], SASH(1, 1)), at(c[1], 1.15, [1.25, 3.3], DOOR()), at(c[1], 1.15, [3.42, 4.45], SASH(1, 1)), ...cells(side, 1.15, [[0.25, 1.05]], SASH(2, 1, DF))],
      shell: {ridge: 15.2, eaves: 13.6, run: 3, rear: 13},
      extra: (t, f) => {
        const e = [0, ...c.flatMap(s => [s - 0.65, s + 0.65]), f.len]; for (let k = 0; k < e.length; k += 2) longBand(t, f, e[k], e[k + 1], 12.4, 13.4, 0.06, C.stone); longBand(t, f, 0, f.len, 12.4, 12.62, 0.12, C.stone); longBand(t, f, 0, f.len, 13.14, 13.45, 0.1, C.stone); longBand(t, f, 0, f.len, 13.45, 13.62, 0.34, C.stone);
        longBand(t, f, 0, f.len, 11.25, 11.4, 0.14, C.stone); longBand(t, f, 0, f.len, 11.4, 12.05, 0.07, C.stone); longBand(t, f, 0, f.len, 12.05, 12.22, 0.36, C.stone); longBand(t, f, 0, f.len, 12.22, 12.4, 0.55, C.stone); for (const s of [0.2, 9.5]) slab(t, f.f, s, 11.42, 0.24, 0.62, 0.28, C.stone, 0);
        for (const s of c) windowRail(t, f, s, 1.35, 5.55, 0.4, C.iron, {out: 0.1, bars: 5}); sills(t, f, c, [5.4, 8.85], 1.48);
        for (const s of side) { slab(t, f.f, s, 3.55, 1.75, 0.95, 0.42, C.dark, 0.02); slab(t, f.f, s, 3.35, 1.75, 0.85, 0.36, C.dark, 0.44); slab(t, f.f, s, 1.35, 1.35, 0.26, 0.26, C.hard, 0); }
        puiPosts(t, f, [[2.62, 0.42], [4.38, 0.42]], 1.2, 4.65, C.stone, 0.26); longBand(t, f, 2.35, 4.65, 4.65, 4.9, 0.3, C.stone); for (let k = 0; k < 9; k++) slab(t, f.f, 2.45 + k * 0.2625, 4.9, 0.12, 0.14, 0.46, C.stone, 0); longBand(t, f, 2.2, 4.8, 5.04, 5.2, 0.62, C.stone); slab(t, f.f, 3.5, 1.3, 1.0, 1.95, 0.05, C.wood, -0.18);
        poly(t, f.f, 3.5, 3.94, [[0.36, 0], [0.09, 0.09], [0, 0.4], [-0.09, 0.09], [-0.36, 0], [-0.09, -0.09], [0, -0.4], [0.09, -0.09]], 0.04, C.stone, -0.14); for (const s of [2.2, 4.8]) { slab(t, f.f, s, 3.5, 0.3, 0.6, 0.3, C.iron, 0.16); slab(t, f.f, s, 3.75, 0.08, 0.08, 0.2, C.iron, 0); }
        stoop(t, f.f, {t0: 2.4, t1: 4.6, top: 1.15, depth: 1.3, flights: [{t: 2.4, dir: -1, n: 6}], stone: C.hard, rail: C.iron}); longBand(t, f, 0, f.len, 1.4, 1.52, 0.06, C.hard);
      }});
  }
  { // ---- 162: a palace front of about 1885 in red brick and white stone: round-headed windows, piers on every storey, a pediment with a ball
    const c = [1.5, 3.6, 5.67, 7.77], w = 1.24, m = 4.635, mid: [number, number] = [2.5, 6.77];
    const piers = [0.32, 2.55, m, 6.72, 8.95];
    houses.push({k: 6, tag: 'w02-119', at: line([16.81, -28.36], [21.38, -36.42]), wall: C.red, pui: [4.75, C.stone],
      wins: [...cells([c[0], c[2], c[3]], w, [[1.65, 3.85]], SASH(1, 2, DF)), at(c[1], 1.4, [0.65, 4.1], DOOR(2.6), {head: {spring: 3.4, segmental: true}}), ...cells(c, w, [[5.3, 7.75]], SASH(2, 1, {...DF, bar: 0.06})).map(q => ({...q, head: {spring: 7.145, segmental: true}})), ...cells(c, w, [[9.05, 11.1], [12.65, 14.15]], SASH(2, 1, {...DF, bar: 0.06})), ...cells([5.67, 7.77], 1.1, [[0.2, 0.85]], SASH(2, 1, DF))],
      shell: {ridge: 16.4, eaves: 15.9, run: 2, rear: 14}, cornice: {y: [14.75, 15.55, 15.95], proj: 0.5, dentils: 0.26},
      extra: (t, f) => {
        // three stone cornices between the storeys, each breaking forward over the two middle bays
        for (const [y, h] of [[4.72, 0.42], [8.15, 0.7], [11.65, 0.75]]) { longBand(t, f, 0, f.len, y, y + h * 0.55, 0.1, C.stone); longBand(t, f, 0, f.len, y + h * 0.55, y + h, 0.32, C.stone); longBand(t, f, mid[0], mid[1], y, y + h * 0.55, 0.2, C.stone); longBand(t, f, mid[0] - 0.05, mid[1] + 0.05, y + h * 0.55, y + h + 0.03, 0.46, C.stone); }
        for (let k = 0; k < 30; k++) slab(t, f.f, 0.2 + k * (f.len - 0.4) / 29, 8.36, 0.15, 0.17, k * 0.3057 > 2.3 && k * 0.3057 < 6.55 ? 0.3 : 0.2, C.stone, 0);
        // brick piers with white blocks, capitals under every cornice
        for (const s of piers) for (const [y0, y1] of [[5.18, 8.15], [8.9, 11.65], [12.45, 14.75]]) { slab(t, f.f, s, y0, 0.46, y1 - y0, 0.08, C.red, 0); slab(t, f.f, s, y0, 0.54, 0.3, 0.13, C.stone, 0); slab(t, f.f, s, y1 - 0.34, 0.54, 0.34, 0.14, C.stone, 0); for (const u of [0.34, 0.6]) slab(t, f.f, s, y0 + (y1 - y0) * u, 0.48, 0.22, 0.13, C.stone, 0); }
        for (const s of c) {
          poly(t, f.f, s, 7.13, [...arc(0.86, 0.86), ...arc(0.66, 0.66).reverse()], 0.09, C.stone, 0); for (const e of [-1, 1]) slab(t, f.f, s + e * 0.75, 7.0, 0.24, 0.15, 0.12, C.stone, 0); slab(t, f.f, s, 7.82, 0.26, 0.4, 0.16, C.stone, 0);
          for (const [y0, y1] of [[9.05, 11.1], [12.65, 14.15]]) { slab(t, f.f, s, y1 + 0.02, w + 0.1, 0.16, 0.08, C.stone, 0); slab(t, f.f, s, y1 + 0.02, 0.28, 0.42, 0.16, C.stone, 0); for (const e of [-1, 1]) slab(t, f.f, s + e * 0.7, y0 + 0.75, 0.14, 0.2, 0.06, C.stone, 0); }
        }
        // the ground storey: courses cut in the stone, lion heads over door and window
        for (const y of [1.5, 2.1, 2.7, 3.3, 3.95]) for (const [a, z] of [[0.02, 0.84], [2.16, 2.85], [4.35, 5.0], [6.34, 7.1], [8.44, f.len - 0.02]]) longBand(t, f, a, z, y, y + 0.5, 0.06, C.stone);
        poly(t, f.f, c[1], 3.4, [...arc(1.0, 1.0), ...arc(0.72, 0.72).reverse()], 0.1, C.stone, 0); for (const s of [c[1], c[2]]) slab(t, f.f, s, 4.32, 0.3, 0.38, 0.24, C.stone, 0); longBand(t, f, 4.5, f.len, 1.05, 1.25, 0.1, C.stone); slab(t, f.f, c[1], 0.7, 1.24, 1.85, 0.05, C.wood, -0.18); ringSlab(t, f.f, c[1], 3.42, 0.3, 0.36, 0.04, C.iron, -0.14); slab(t, f.f, c[1], 0.06, 1.9, 0.5, 0.45, C.hard, 0);
        // the pediment
        poly(t, f.f, m, 15.95, [[2.6, 0], [0, 1.2], [-2.6, 0]], 0.5, C.stone, -0.35); for (const e of [-1, 1]) poly(t, f.f, m, 15.95, e > 0 ? [[2.75, 0], [2.75, 0.14], [0, 1.34], [0, 1.12]] : [[0, 1.12], [0, 1.34], [-2.75, 0.14], [-2.75, 0]], 0.85, C.stone, -0.35);
        crest(t, f.f, m, 17.2, 0.7, 'vase', C.stone, 0.1); slab(t, f.f, m, 17.85, 0.04, 0.8, 0.04, C.iron, 0.05); slab(t, f.f, m + 0.1, 18.25, 0.4, 0.14, 0.03, C.iron, 0.05);
      }});
  }
  { // ---- 160: five storeys of black brick, every window in a broad white surround, a dentilled lijst with a hoist block, a hipped tile roof
    const c = [0.92, 2.65, 4.4], E = {edge: 0.17, bar: 0.05}, seg = {spring: 4.55, segmental: true};
    houses.push({k: 7, tag: 'w02-119', at: line([21.38, -36.42], [24.12, -41.3]), wall: C.black, pui: [1.3, C.hard],
      wins: [...cells(c, 1.4, [[5.6, 7.6]], SASH(2, 1, E)), ...cells([c[0], c[2]], 1.4, [[8.4, 10.2], [11.1, 12.6], [13.4, 14.85]], SASH(2, 2, E)), at(c[1], 1.4, [8.1, 10.2], SASH(2, 1, E)), at(c[1], 1.4, [10.95, 12.6], SASH(2, 1, E)), at(c[1], 1.4, [13.2, 14.85], SASH(2, 1, E)), ...cells(c.slice(0, 2), 1.35, [[1.55, 4.75]], SASH(1, 2, {edge: 0.15})).map(q => ({...q, head: seg})), at(c[2], 1.2, [1.0, 3.4], DOOR()), at(c[2], 1.2, [3.5, 4.75], SASH(1, 1), {head: seg}), ...cells(c.slice(0, 2), 1.0, [[0.2, 1.0]], SASH(2, 1, DF))],
      shell: {ridge: 17.6, eaves: 16.85, run: 1.2, rear: 15, hip: {left: 1.0, right: 1.0}}, cornice: {y: [15.05, 16.25, 16.85], proj: 0.6, dentils: 0.32},
      extra: (t, f) => {
        for (const s of c) for (const e of [-1, 1]) slab(t, f.f, s + e * 0.74, 1.4, 0.16, 3.4, 0.06, C.stone, 0); for (const s of c) longBand(t, f, s - 0.84, s + 0.84, 4.78, 4.98, 0.12, C.stone); sills(t, f, c, [5.6], 1.4); for (const s of c) for (const y of s === c[1] ? [8.1, 10.95, 13.2] : [8.4, 11.1, 13.4]) slab(t, f.f, s, y - 0.12, 1.52, 0.12, 0.09, C.stone, 0);
        for (const e of [-1, 1]) ringSlab(t, f.f, c[2] + e * 0.24, 4.1, 0.2, 0.25, 0.04, C.iron, -0.14); slab(t, f.f, 3.52, 3.6, 0.2, 0.42, 0.26, C.iron, 0); slab(t, f.f, 2.8, 16.85, 0.4, 0.85, 0.5, C.stone, -0.5); drawHoistBeam(t, f, 2.8, 17.3, {c: C.stone, hookC: C.dark, reach: 0.9, hook: {}});
        stoop(t, f.f, {t0: 3.6, t1: 5.2, top: 0.9, depth: 1.15, flights: [{t: 3.6, dir: -1, n: 5}], stone: C.hard, rail: C.iron}); longBand(t, f, 0, 3.55, 1.18, 1.34, 0.08, C.hard);
      }});
  }
  // 3DBAG draws the corner's cellar steps as a wing before the wall on the Keizersgracht: the outline goes straight on instead
  const rings = row.nativeRings.map((r, k) => k ? r : [[2.725, -3.339], [-1.959, -6.004], [-6.209, 1.467], [-1.447, 4.091]]);
  canalRow(b, {...row, nativeRings: rings}, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
