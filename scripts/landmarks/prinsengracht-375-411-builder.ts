import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {drawHoistBeam, longBand, retailBay, type Win} from './hand-block-kit';
import {cells, faceWindow, line, pair, stripesBetween, windowKinds} from './canal-monument-row-kit';
import {crest} from './canal-gables';
import {stoop} from './canal-front-kit';
import {anchors, canalRow, oriel, puiPosts, windowRail, type CanalHouse, type RowSource} from './canal-house';
import source from './prinsengracht-375-411-footprints.json';

/**
 * Prinsengracht 375 up to 411, seen from the canal left to right. Heights off the car on the other quay, 40 m off
 * (TMX7316010203-002978_pano_0004, 20 February 2023), which agree with the 3DBAG roofs; places along the front and what trees or lamps hide
 * there off the boat of 22 January 2021 (001974_pano_0000_000601 to 000793, 19 to 24 m off); doors, cellars and puis off the street
 * cars of 2016 to 2023. 383-385 stood in scaffolding in 2020: its front is the boat's, through a bare tree.
 */
const C = {
  brown: 'brick', red: 'pink', grey: 'greyBrick', black: 'bronze', sand: 'ochre', wood: 'red', hard: 'concrete',
  stone: 'stone', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'gold',
} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), SHOP = (n: number, more = {}) => SASH(n, 1, {depth: 0.2, edge: 0.09, bar: 0.07, ...more}), FD = {frame: C.frame, dark: C.dark}, DF = {frame: C.dark};
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
/** segment-headed openings, the head rising `h` */
const seg = (cols: number[], w: number, ys: [number, number][], o: Win['o'], h = 0.16): Win[] => cells(cols, w, ys, o!, h);
const arc = (r: number, h: number, n = 14) => Array.from({length: n + 1}, (_, i): [number, number] => [r * Math.cos(Math.PI * i / n), h * Math.sin(Math.PI * i / n)]);
type F = Parameters<typeof longBand>[1];
const ring = (t: BuildingTools, f: F, s: number, y: number, r: number, h: number, band: number, d: number, col: Col, out = 0) => poly(t, f.f, s, y, [...arc(r + band, h + band), ...arc(r, h).reverse()], d, col, out);
const tag = 'w01-273';

export function buildPrinsengracht375411(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  { // ---- 375: brown brick, segment heads cut into a deep white cornice of 1882, slate mansard with a pedimented dormer, the dark carved pui
    const c = [1.1, 2.8, 4.45], rows: [number, number][] = [[4.98, 7.15], [8.1, 9.95], [11.0, 12.9]];
    houses.push({k: 11, tag, at: line([-11.54, -70.0], [-11.82, -64.35]), wall: C.brown, pui: [4.75, C.black],
      wins: [...seg(c, 1.25, rows, SASH(2, 2, DF)), ...c.map(s => at(s, 1.2, [0.7, 3.6], SASH(2, 2, {...DF, depth: 0.2}), {head: {spring: 3.05, segmental: true}}))],
      shell: {ridge: 16.0, eaves: 14.4, run: 0.7, rear: 14}, cornice: {y: [13.3, 14.05, 14.45], proj: 0.45},
      extra: (t, f) => {
        for (const s of [0.24, 1.95, 3.63, 5.34]) slab(t, f.f, s, 12.55, s === 0.24 || s === 5.34 ? 0.46 : 0.42, 0.8, 0.07, C.stone, 0); longBand(t, f, 0, f.len, 13.08, 13.32, 0.08, C.stone); for (const s of c) ring(t, f, s, 12.72, 0.63, 0.18, 0.2, 0.1, C.stone);
        for (const [y0, y1] of [[7.6, 7.8], [10.45, 10.65]]) longBand(t, f, 0, f.len, y0, y1, 0.07, C.hard); for (const s of c) for (const [y0] of rows) slab(t, f.f, s, y0 - 0.12, 1.42, 0.12, 0.1, C.stone, 0);
        slab(t, f.f, 2.8, 14.45, 1.4, 1.65, 1.55, C.stone, -1.5); faceWindow(t, f, 2.8, 14.65, 0.9, 1.15, 0.05, FD); poly(t, f.f, 2.8, 16.1, [[1.0, 0], [0, 0.8], [-1.0, 0]], 1.8, C.stone, -1.5); slab(t, f.f, 2.8, 16.02, 2.1, 0.1, 0.35, C.stone, 0);
        longBand(t, f, 0, f.len, 4.1, 4.4, 0.12, C.black); longBand(t, f, 0, f.len, 4.6, 4.8, 0.28, C.black); for (const s of [0.22, 1.95, 3.63, 5.4]) slab(t, f.f, s, 0.06, 0.34, 4.05, 0.13, C.black, 0);
      }});
  }
  { // ---- 377: red brick of 1890 laced with white stone, a stepped gable under a round white head, the brown wooden cafe front
    const c = [1.0, 2.85, 4.7], wins = [...cells([1.0, 4.7], 1.2, [pair(4.85, 7.2), pair(7.95, 10.2), pair(11.6, 13.2)], SASH(2, 2, DF)), ...cells([2.85], 1.5, [pair(4.85, 7.2), pair(7.95, 10.4), pair(11.6, 13.3)], SASH(2, 2, DF))];
    houses.push({k: 10, tag, at: line([-11.82, -64.35], [-12.29, -58.47]), wall: C.red, pui: [4.2, C.wood],
      wins: [...wins, at(1.6, 1.9, [0.12, 3.0], SASH(2, 1, {...DF, back: C.wood, depth: 0.22})), retailBay(4.15, 2.3, [1.1, 3.0], {signs: {main: {y0: 3.86, y1: 4.16, outM: 0.08}}}), ...cells([0.95, 2.1, 3.25, 4.35, 5.3], 0.8, [pair(3.2, 3.8)], SASH(3, 1, {frame: C.wood}))],
      shell: {ridge: 15.2, eaves: 13.7, rear: 14}, 
      gable: {axis: 2.93, neckHalf: 1, shoulderY: 13.7, footY: 13.65, clawTopY: 15, corniceY: 15, corniceH: 0.1, corniceHalf: 1, apexY: 15.8, crown: 'segment', step: {steps: [[2.9, 14.0], [2.45, 14.3], [2.0, 14.6], [1.5, 14.9], [1.05, 15.2]], coping: 0.09}},
      extra: (t, f) => {
        stripesBetween(t, f, [[5.4, 5.6], [6.4, 6.6], [8.5, 8.7], [9.4, 9.6], [12.2, 12.4]], wins, C.stone); for (const [y0, y1, p] of [[4.4, 4.62, 0.14], [7.4, 7.62, 0.12], [11.1, 11.3, 0.14], [13.5, 13.66, 0.12]]) longBand(t, f, 0, f.len, y0, y1, p, C.stone);
        for (const w of wins) { slab(t, f.f, w.s, w.y[1] + 0.03, 0.22, 0.32, 0.12, C.stone, 0); for (const e of [-1, 1]) slab(t, f.f, w.s + e * (w.w / 2 + 0.05), w.y[1] - 0.02, 0.26, 0.24, 0.08, C.stone, 0); slab(t, f.f, w.s, w.y[0] - 0.12, w.w + 0.2, 0.12, 0.1, C.stone, 0); }
        poly(t, f.f, 2.93, 15.29, arc(1.02, 0.55), 0.4, C.stone, -0.36); poly(t, f.f, 2.93, 15.29, arc(0.78, 0.38), 0.05, C.red, 0.04); slab(t, f.f, 2.93, 14.0, 1.5, 0.75, 0.08, C.stone, 0);
        longBand(t, f, 0, f.len, 3.95, 4.2, 0.35, C.wood); longBand(t, f, 0, f.len, 3.0, 3.14, 0.12, C.wood); slab(t, f.f, 1.6, 3.14, 2.2, 0.12, 0.5, C.wood, 0);
      }});
  }
  { // ---- 379: black brick with a flat raised-ended top, the red brick coach-house storey: one great arch and a small arched door
    const c = [1.2, 2.88, 4.55], rows: [number, number][] = [[5.15, 7.5], [8.75, 10.65], [11.9, 13.75]];
    houses.push({k: 9, tag, at: line([-12.29, -58.47], [-12.62, -52.88]), wall: C.black, pui: [4.3, C.red],
      wins: [...seg(c, 1.22, rows, SASH(2, 2), 0.12), at(2.2, 3.1, [0.12, 2.0], SASH(4, 1, {...DF, back: C.dark})), at(2.2, 3.1, [2.4, 3.98], SASH(2, 1, DF), {head: {spring: 2.45}}), at(4.75, 0.85, [0.12, 2.0], DOOR()), at(4.75, 0.85, [2.4, 3.65], SASH(1, 2, DF), {head: {spring: 3.2}})],
      shell: {ridge: 15.55, eaves: 15.5, run: 3, rear: 14},
      extra: (t, f) => { longBand(t, f, 0, f.len, 15.45, 15.62, 0.12, C.black); for (const s of [0.3, f.len - 0.3]) slab(t, f.f, s, 15.6, 0.62, 0.35, 0.5, C.black, -0.4); drawHoistBeam(t, f, 2.88, 15.3, {c: C.stone, hookC: C.dark, reach: 0.8, out: 0.05, hook: {}});
        longBand(t, f, 0, f.len, 4.2, 4.4, 0.1, C.hard); slab(t, f.f, 2.2, 2.02, 3.2, 0.36, 0.05, C.stone, 0); slab(t, f.f, 4.75, 2.02, 0.95, 0.36, 0.05, C.stone, 0); for (const s of c) for (const [y0] of rows) { slab(t, f.f, s, y0 - 0.12, 1.4, 0.12, 0.1, C.stone, 0); windowRail(t, f, s, 1.15, y0 + 0.25, 0.22, C.stone, {out: 0.08, bars: 1}); }
        ring(t, f, 2.2, 2.45, 1.6, 1.58, 0.24, 0.06, C.red); }});
  }
  { // ---- 381: black walls round a white wooden front of about 1900: a canted bay over two storeys, a balcony on it, a broad white point on top
    const m = 2.79, side = [1.22, 4.36];
    houses.push({k: 8, tag, at: line([-12.62, -52.88], [-12.96, -47.23]), wall: C.black,
      wins: [at(m, 4.1, [0.15, 5.05], SASH(3, 2, {...DF, depth: 0.35})), ...cells(side, 1.15, [pair(6.2, 7.95), pair(9.35, 11.1), pair(12.4, 14.0)], SASH(2, 2, {...DF, depth: 0.13})), at(m, 1.5, [12.2, 14.0], SASH(2, 2, DF)),
        ...cells([1.35, 4.23], 1.05, [pair(15.15, 16.1)], SASH(2, 1, DF)), ...cells([2.36, 3.22], 0.75, [pair(15.0, 16.75)], SASH(1, 2, DF))].filter(w => w.y[1] < 15),
      shell: {ridge: 17.8, across: true, acrossOnFront: true, rear: 14},
      gable: {axis: m, neckHalf: 1, shoulderY: 14.45, footY: 14.4, clawTopY: 17.8, corniceY: 17.8, corniceH: 0.1, corniceHalf: 1, apexY: 18, crown: 'triangle', hoist: 17.0, step: {swept: true, coping: 0.06, steps: [[2.77, 14.5], [2.77, 16.05], [0.06, 17.85]]}},
      extra: (t, f) => {
        // the white field round the side windows, the bay before the middle ones
        for (const [y0, y1] of [[5.45, 6.1], [8.05, 9.25], [11.2, 12.3], [14.1, 14.45]]) longBand(t, f, 0.45, f.len - 0.45, y0, y1, 0.09, C.stone); for (const s of [0.52, 1.92, 3.66, 5.06]) for (const [y0, y1] of [[6.1, 8.05], [9.25, 11.2], [12.3, 14.1]]) slab(t, f.f, s, y0, 0.16, y1 - y0, 0.09, C.stone, 0);
        for (const [y, d] of [[6.35, 0.8], [9.4, 0.8]]) oriel(t, f, m, 1.75, [y, y + 1.6], d, {wood: C.stone, frame: C.stone, dark: C.dark}, {breast: y < 7 ? 0.65 : 1.15, foot: y < 7 ? 0.45 : 0.02, n: 3}); slab(t, f.f, m, 11.16, 1.9, 0.75, 0.75, C.stone, 0);
        windowRail(t, f, m, 1.8, 11.95, 0.95, C.iron, {out: 0.75, bars: 16}); for (const e of [-1, 1]) for (let k = 0; k < 4; k++) slab(t, f.f, m + e * 0.88, 11.95, 0.022, 0.95, 0.022, C.iron, 0.12 + 0.17 * k);
        poly(t, f.f, m, 0, [[2.72, 14.5], [2.72, 16.0], [0, 17.8], [-2.72, 16.0], [-2.72, 14.5]], 0.06, C.stone, 0); for (const e of [-1, 1]) poly(t, f.f, m, 0, e > 0 ? [[2.95, 15.95], [2.95, 16.2], [0, 18.1], [0, 17.85]] : [[0, 17.85], [0, 18.1], [-2.95, 16.2], [-2.95, 15.95]], 0.5, C.stone, -0.2);
        for (const s of [1.4, 4.18]) faceWindow(t, f, s, 15.15, 1.0, 0.9, 0.06, FD); for (const s of [2.37, 3.21]) faceWindow(t, f, s, 15.0, 0.75, 1.75, 0.06, FD);
        longBand(t, f, 0, f.len, 5.2, 5.42, 0.14, C.black);
      }});
  }
  { // ---- 383-385: a pair of flats of 1889 in red brick and white stone, two arched doors either side of a round-headed window, a stone bay, a pinnacled dormer
    const m = 2.83, side = [1.05, 4.62], wins = [...cells(side, 1.1, [pair(5.4, 7.5), pair(8.85, 10.9)], SASH(1, 2, DF)), at(m, 1.4, [8.85, 11.0], SASH(2, 2, DF))];
    houses.push({k: 7, tag, at: line([-12.96, -47.23], [-13.32, -41.58]), wall: C.red, pui: [4.25, C.sand],
      wins: [...wins, ...side.map(s => at(s, 0.95, [0.35, 2.45], {...DOOR(), back: C.wood} as Win['o'])), ...side.map(s => at(s, 0.95, [2.55, 3.35], SASH(1, 1, DF), {head: {spring: 2.95}})), at(m, 1.65, [1.0, 3.5], SASH(2, 2, DF), {head: {spring: 2.95, segmental: true}})],
      shell: {ridge: 14.0, eaves: 12.3, run: 1.6, rear: 13}, cornice: {y: [11.5, 11.95, 12.3], proj: 0.4, dentils: 0.38},
      extra: (t, f) => {
        stripesBetween(t, f, [[4.9, 5.08], [6.0, 6.18], [6.8, 6.98], [9.3, 9.48], [10.2, 10.38], [11.1, 11.28]], wins, C.stone); longBand(t, f, 0, f.len, 8.1, 8.32, 0.12, C.stone); longBand(t, f, 0, f.len, 4.1, 4.32, 0.16, C.sand); for (const y of [0.9, 1.5, 2.1, 2.7]) stripesBetween(t, f, [[y, y + 0.05]], houses[houses.length - 1].wins.filter(w => w.y[0] < 3), C.hard);
        for (const w of wins) { slab(t, f.f, w.s, w.y[1] + 0.03, w.w + 0.3, 0.22, 0.12, C.stone, 0); slab(t, f.f, w.s, w.y[0] - 0.13, w.w + 0.24, 0.13, 0.12, C.stone, 0); } for (const s of side) ring(t, f, s, 2.95, 0.5, 0.42, 0.18, 0.1, C.stone); ring(t, f, m, 2.95, 0.85, 0.56, 0.2, 0.12, C.stone);
        oriel(t, f, m, 1.7, [5.45, 7.55], 0.75, {wood: C.stone, frame: C.stone, dark: C.dark}, {breast: 0.7, foot: 0.4}); slab(t, f.f, m, 7.7, 1.8, 0.3, 0.7, C.stone, 0);
        longBand(t, f, 0, f.len, 12.65, 12.78, 0.16, C.stone); for (let k = 0; k < 12; k++) { const s = 0.24 + k * (f.len - 0.48) / 11; if (Math.abs(s - m) > 0.95) slab(t, f.f, s, 12.3, 0.13, 0.36, 0.12, C.stone, 0); }
        slab(t, f.f, m, 12.3, 1.7, 1.75, 1.6, C.red, -1.5); faceWindow(t, f, m, 12.6, 1.0, 1.2, 0.1, FD); for (const e of [-1, 1]) { slab(t, f.f, m + e * 0.78, 12.3, 0.2, 1.75, 0.18, C.stone, 0); slab(t, f.f, m + e * 0.78, 14.05, 0.13, 0.6, 0.13, C.stone, 0.02); }
        slab(t, f.f, m, 14.05, 1.9, 0.14, 1.75, C.stone, -1.55); poly(t, f.f, m, 14.19, [[0.8, 0], [0.45, 0.35], [0.4, 0.8], [0, 1.35], [-0.4, 0.8], [-0.45, 0.35], [-0.8, 0]], 0.35, C.stone, -0.2); slab(t, f.f, m, 14.35, 0.45, 0.4, 0.05, C.red, 0.15);
      }});
  }
  { // ---- 397: red-brown brick, segment heads, the white lijst bent up round the hoist door under a round white gable; arched cellar shops
    const c = [1.1, 2.95, 4.8], m = 2.95;
    houses.push({k: 6, tag, at: line([-13.32, -41.58], [-13.62, -35.71]), wall: C.red,
      wins: [...seg(c, 1.28, [[5.9, 7.95], [8.8, 10.8]], SASH(2, 2)), ...seg(c.slice(0, 2), 1.3, [[2.95, 4.9]], SASH(1, 2)), at(4.8, 1.4, [1.98, 4.0], SASH(2, 1, {...DF, back: C.wood})), ...seg([4.8], 1.4, [[4.1, 4.9]], SASH(2, 1, DF)), ...seg([1.0, 2.75], 1.35, [[0.12, 2.15]], SASH(2, 1, {...DF, depth: 0.24}), 0.3)],
      shell: {ridge: 15.2, eaves: 13.0, rear: 13}, cornice: {y: [11.75, 12.6, 13.0], proj: 0.45, consoles: [0.3, 5.6]},
      extra: (t, f) => {
        slab(t, f.f, m, 11.7, 2.3, 1.5, 0.5, C.stone, 0); poly(t, f.f, m, 13.2, arc(1.15, 1.2), 0.5, C.stone, 0); ring(t, f, m, 13.2, 1.15, 1.2, 0.2, 0.72, C.stone, -0.1); slab(t, f.f, m, 13.2, 2.3, 1.0, 1.6, C.stone, -1.55); for (const e of [-1, 1]) poly(t, f.f, m + e * 1.3, 13.0, e > 0 ? [[-0.05, 0], [0.75, 0], [0.3, 0.2], [0.05, 0.7], [-0.05, 0.8]] : [[0.05, 0.8], [-0.05, 0.7], [-0.3, 0.2], [-0.75, 0], [0.05, 0]], 0.35, C.stone, 0.05);
        faceWindow(t, f, m, 11.85, 1.15, 1.35, 0.5, {frame: C.stone, dark: C.dark}); poly(t, f.f, m, 13.35, arc(0.75, 0.65), 0.05, C.stone, 0.5); crest(t, f.f, m, 14.55, 0.5, 'palmette', C.stone, 0.3);
        longBand(t, f, 0, f.len, 2.55, 2.75, 0.08, C.hard); anchors(t, f, [0.25, 2.03, 3.88, 5.6].flatMap(s => [[s, 5.4], [s, 8.4], [s, 11.2]] as [number, number][]), C.iron); for (const s of c) for (const y of [5.78, 8.68]) slab(t, f.f, s, y, 1.45, 0.12, 0.1, C.stone, 0);
        stoop(t, f.f, {t0: 3.95, t1: 5.65, top: 1.88, depth: 1.05, flights: [{t: 3.95, dir: -1, n: 5}], stone: C.hard, rail: C.iron});
      }});
  }
  // ---- 399 and 401: mirrored flats of about 1975 in grey brick and concrete, a white framed strip of glass and dark panels beside open balconies
  const flats = (k: number, a: [number, number], z: [number, number], strip: number, loggia: number) => {
    const floors = [5.25, 8.1, 10.95], pw = 1.65;
    houses.push({k, tag, at: line(a, z), wall: C.grey,
      wins: [...floors.map(y => at(loggia, 2.05, [y + 1.05, y + 2.55], SASH(2, 1, {frame: C.dark, depth: 0.6, back: C.dark}))), at(loggia, 2.05, [2.95, 4.75], SASH(2, 2, {depth: 0.5})), at(loggia, 1.9, [0.12, 2.6], SASH(2, 1, {...DF, depth: 0.7})), ...floors.map(y => at(strip, pw, [y + 0.15, y + 2.85], SASH(2, 3, {edge: 0.1, bar: 0.09, depth: 0.1}))), at(strip, 1.85, [2.2, 4.8], SASH(2, 3, {edge: 0.1, bar: 0.09, depth: 0.1}))],
      shell: {ridge: 14.95, eaves: 14.9, run: 3, rear: 14},
      extra: (t, f) => {
        for (const y of [5.0, 14.1]) longBand(t, f, 0, f.len, y, y + 0.2, 0.12, C.stone); for (const y of floors) { slab(t, f.f, loggia, y + 0.12, 2.15, 0.88, 0.12, C.hard, 0); slab(t, f.f, loggia, y + 1.0, 2.2, 0.06, 0.18, C.stone, 0); slab(t, f.f, loggia, y + 2.58, 2.3, 0.2, 0.08, C.stone, 0); }
        // dark panels in the strip, one before every floor and one beside it
        for (const y of floors) { slab(t, f.f, strip + pw / 4, y + 0.28, pw / 2 - 0.2, 0.78, 0.03, C.iron, -0.08); slab(t, f.f, strip - pw / 4, y + 0.28, pw / 2 - 0.2, 0.78, 0.03, C.iron, -0.08); slab(t, f.f, strip + pw / 4, y + 1.12, pw / 2 - 0.2, 0.7, 0.03, C.iron, -0.08); }
        longBand(t, f, 0, f.len, 14.85, 15.0, 0.1, C.stone); slab(t, f.f, strip, 14.95, 2.1, 1.05, 5, C.stone, -5.6); faceWindow(t, f, strip, 15.1, 1.6, 0.75, -0.6, FD); slab(t, f.f, loggia, 14.95, 2.6, 0.95, 4.5, C.grey, -6.2);
        slab(t, f.f, loggia, 2.65, 2.2, 0.25, 0.3, C.stone, 0);
      }});
  };
  flats(5, [-13.62, -35.71], [-13.93, -30.16], 2.35, 4.35);
  flats(4, [-13.93, -30.16], [-14.24, -24.61], 3.4, 1.4);
  { // ---- 403: brown brick, french windows behind low rails, the white lijst with a hoist beam, a white pilastered pui on a stoop
    const c = [0.95, 2.72, 4.55];
    houses.push({k: 3, tag, at: line([-14.24, -24.61], [-14.64, -18.98]), wall: C.brown, pui: [5.0, C.stone],
      wins: [...cells(c, 1.25, [pair(5.5, 7.9), pair(8.8, 10.7), pair(11.25, 12.95)], SASH(2, 2, {frame: C.frame})), ...cells([0.95, 2.62], 1.2, [pair(1.95, 4.75)], SASH(2, 2, DF)), at(4.35, 1.15, [1.75, 3.75], DOOR()), at(4.35, 1.15, [3.88, 4.75], SASH(1, 1, DF)), ...cells([0.95, 2.6], 1.1, [pair(0.4, 1.4)], SHOP(2, DF))],
      shell: {ridge: 16.6, eaves: 15.5, rear: 14}, cornice: {y: [13.95, 15.05, 15.55], proj: 0.5},
      extra: (t, f) => { longBand(t, f, 0, f.len, 1.55, 1.75, 0.12, C.hard); slab(t, f.f, f.len / 2, 0.06, f.len, 1.5, 0.04, C.hard, 0); puiPosts(t, f, [[0.17, 0.26], [1.78, 0.32], [3.5, 0.32], [f.len - 0.17, 0.26]], 1.75, 4.85, C.stone, 0.12); longBand(t, f, 0, f.len, 4.98, 5.22, 0.35, C.stone);
        for (const s of c) for (const y of [5.6, 8.9, 11.35]) windowRail(t, f, s, 1.2, y, 0.45, C.iron, {out: 0.1, bars: 2}); drawHoistBeam(t, f, 2.75, 15.75, {c: C.stone, hookC: C.dark, reach: 1.0, out: 0.1, hook: {}}); slab(t, f.f, 3.5, 3.9, 0.22, 0.45, 0.4, C.iron, 0.1);
        anchors(t, f, [1.83, 3.65].flatMap(s => [[s, 8.4], [s, 11.0], [s, 13.4]] as [number, number][]), C.iron); stoop(t, f.f, {t0: 3.55, t1: 5.4, top: 1.65, depth: 1.1, flights: [{t: 3.55, dir: -1, n: 5}], stone: C.hard, rail: C.iron}); }});
  }
  { // ---- 405: brown brick, white casements, a stepped white lijst; the print shop's white fascia and awning
    const c = [1.25, 3.05, 4.85], rows: [number, number][] = [[4.55, 6.25], [7.5, 9.4], [10.6, 12.3]];
    houses.push({k: 2, tag, at: line([-14.64, -18.98], [-15.15, -13.07]), wall: C.brown, pui: [4.05, C.stone],
      wins: [...cells(c, 1.32, rows, SASH(2, 2, {edge: 0.11, bar: 0.08})), at(2.05, 3.3, [0.55, 2.9], SHOP(3, DF)), at(4.75, 1.1, [0.12, 2.35], SASH(2, 1, {...DF, back: C.dark})), at(4.75, 1.1, [2.45, 3.0], SASH(2, 1))],
      shell: {ridge: 14.35, eaves: 14.3, run: 3, rear: 12.5}, cornice: {y: [13.2, 13.95, 14.4], proj: 0.45},
      extra: (t, f) => { longBand(t, f, 0, f.len, 3.98, 4.12, 0.14, C.hard); longBand(t, f, 0, f.len, 13.55, 13.65, 0.2, C.stone); anchors(t, f, [0.3, 2.15, 3.95, 5.65].flatMap(s => [[s, 6.9], [s, 9.95]] as [number, number][]), C.iron); for (const s of c) for (const [y0] of rows) slab(t, f.f, s, y0 - 0.12, 1.5, 0.12, 0.09, C.stone, 0);
        slab(t, f.f, 0.2, 0.06, 0.3, 3.0, 0.08, C.stone, 0); }});
  }
  { // ---- 407-409: two houses behind one brown front, cross-barred sashes left and white casements right, the lijst a step higher there over three attic lights
    const l = [1.15, 3.05], r = [5.25, 6.75, 8.25];
    houses.push({k: 1, tag, at: line([-15.1, -13.07], [-15.81, -3.65]), wall: C.brown, pui: [2.6, C.hard],
      wins: [...cells(l, 1.25, [pair(5.95, 7.6), pair(8.7, 10.4), pair(11.45, 13.15)], SASH(2, 2, DF)), ...cells(r, 1.12, [pair(2.85, 4.9), pair(6.2, 7.75), pair(8.8, 10.5), pair(11.5, 13.1)], SASH(2, 2, {edge: 0.12, bar: 0.1})), at(3.05, 1.2, [2.8, 4.9], SASH(2, 2, DF)),
        at(1.1, 1.15, [1.95, 4.1], {...DOOR(), back: C.wood} as Win['o']), at(1.1, 1.15, [4.2, 4.9], SASH(1, 1, DF)), at(2.9, 1.25, [1.0, 2.05], SHOP(2, DF)), at(5.05, 1.0, [0.12, 2.25], DOOR()), ...cells([6.7, 8.35], 1.15, [pair(0.95, 2.1)], SHOP(2))],
      shell: {ridge: 15.6, eaves: 14.6, run: 3.5, rear: 14.5}, cornice: {y: [13.6, 14.25, 14.65], proj: 0.4, t: [0, 4.35]},
      extra: (t, f) => {
        slab(t, f.f, (4.35 + f.len) / 2, 13.6, f.len - 4.35, 1.3, 0.3, C.stone, -0.22); longBand(t, f, 4.35, f.len, 13.6, 13.78, 0.18, C.stone); longBand(t, f, 4.35, f.len, 14.8, 15.2, 0.4, C.stone); for (const s of r) faceWindow(t, f, s, 14.08, 1.05, 0.52, 0.09, FD); slab(t, f.f, (4.35 + f.len) / 2, 14.6, f.len - 4.9, 0.55, 2.2, C.slate, -2.25);
        longBand(t, f, 0, f.len, 2.42, 2.62, 0.08, C.hard); drawHoistBeam(t, f, 3.0, 14.1, {c: C.stone, hookC: C.dark, reach: 0.9, out: 0.1, hook: {}}); for (const s of [...l, ...r]) for (const y of [5.83, 8.58, 11.33]) if (s < 4 || y < 6 || y > 6) slab(t, f.f, s, s > 4 && y < 6 ? 6.08 : s > 4 && y < 9 ? 8.68 : s > 4 ? 11.38 : y, 1.4, 0.12, 0.09, C.stone, 0);
        for (const s of [2.9]) windowRail(t, f, s, 1.2, 1.05, 0.95, C.iron, {out: 0.05, bars: 8}); for (const s of [6.7, 8.35]) windowRail(t, f, s, 1.1, 1.0, 1.05, C.iron, {out: 0.05, bars: 7});
        stoop(t, f.f, {t0: 0.3, t1: 1.95, top: 1.85, depth: 1.1, flights: [{t: 1.95, dir: 1, n: 5}], stone: C.hard, rail: C.iron});
      }});
  }
  { // ---- 411: red brick between eared white window surrounds, a white lijst, a slate mansard with one broad dormer, the cream shop front
    const c = [1.42, 3.68], rows: [number, number][] = [[4.4, 6.9], [8.2, 10.6]];
    houses.push({k: 0, tag, at: line([-15.81, -3.65], [-16.32, 1.43]), wall: C.red, pui: [4.15, C.stone],
      wins: [...cells(c, 1.35, rows, SASH(2, 2, DF)), retailBay(1.35, 1.75, [1.05, 2.9], {signs: {main: {y0: 3.76, y1: 4.08, outM: 0.1}}}), at(3.05, 1.1, [0.12, 2.9], DOOR()), at(4.4, 0.9, [1.05, 2.9], SHOP(1, DF))],
      shell: {ridge: 14.55, eaves: 12.05, run: 0.75, rear: 13}, cornice: {y: [11.05, 11.75, 12.1], proj: 0.5, dentils: 0.42},
      extra: (t, f) => {
        for (const s of c) for (const [y0, y1] of rows) { for (const e of [-1, 1]) { slab(t, f.f, s + e * 0.8, y0 - 0.1, 0.24, y1 - y0 + 0.15, 0.09, C.stone, 0); slab(t, f.f, s + e * 0.92, y1 - 0.45, 0.2, 0.45, 0.09, C.stone, 0); } slab(t, f.f, s, y1 + 0.02, 2.05, 0.3, 0.12, C.stone, 0); slab(t, f.f, s, y1 + 0.32, 1.5, 0.12, 0.18, C.stone, 0); slab(t, f.f, s, y0 - 0.25, 1.85, 0.17, 0.14, C.stone, 0); }
        for (const s of c) slab(t, f.f, s, 7.35, 1.5, 0.6, 0.07, C.stone, 0); longBand(t, f, 0, f.len, 3.9, 4.15, 0.3, C.stone); longBand(t, f, 0.1, f.len - 0.1, 3.05, 3.5, 0.7, C.iron);
        slab(t, f.f, 2.55, 12.1, 3.3, 1.75, 1.0, C.stone, -0.95); for (const s of [1.6, 3.5]) faceWindow(t, f, s, 12.25, 1.05, 1.35, 0.05, FD); slab(t, f.f, 2.55, 12.2, 0.75, 1.5, 0.05, C.slate, 0.05); slab(t, f.f, 2.55, 13.85, 3.5, 0.12, 1.2, C.stone, -1.0);
      }});
  }
  canalRow(b, source as unknown as RowSource, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.slate});
}
