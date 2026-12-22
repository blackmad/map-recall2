import type {BuildingTools} from './cultural-builders';
import {poly, ringSlab, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, line, windowKinds, type FR} from './canal-monument-row-kit';
import {crest, garland} from './canal-gables';
import {stoop} from './canal-front-kit';
import {anchors, canalRow, ovalLight, photoGrid, puiPosts, sweptEdge, type CanalHouse, type RowSource} from './canal-house';
import source from './keizersgracht-574-590-footprints.json';

/**
 * Keizersgracht 590 down to 574, seen from the canal left to right. Places and heights off the boat of 22 January 2021
 * (TMX7316010203-001975_pano_0000_000101 to 000105), heights raised 0.35 m to the pavement by the car on the other quay (001530_pano_0003_001074,
 * 20 December 2019) and the 3DBAG ridges; doors, cellars and gables off the street cars of 2017 to 2023.
 */
const C = {brown: 'brick', red: 'pink', stucco: 'ochre', black: 'bronze', orange: 'red', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), DF = {frame: C.dark};
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const arc = (r: number, h: number, n = 14) => Array.from({length: n + 1}, (_, i): [number, number] => [r * Math.cos(Math.PI * i / n), h * Math.sin(Math.PI * i / n)]);
const tag = 'w02-43', g = photoGrid(0, 0.35);

/** The door of a canal house in its white frame: posts, an entablature in two steps, the ring in its light, a stoop. */
function framedDoor(t: BuildingTools, f: FR, s: number, w: number, foot: number, top: number, side: -1 | 1, ring?: number) {
  puiPosts(t, f, [[s - w / 2 - 0.14, 0.24], [s + w / 2 + 0.14, 0.24]], foot - 0.05, top, C.stone, 0.14); longBand(t, f, Math.max(0, s - w / 2 - 0.3), s + w / 2 + 0.3, top, top + 0.18, 0.2, C.stone); longBand(t, f, Math.max(0, s - w / 2 - 0.38), s + w / 2 + 0.38, top + 0.18, top + 0.32, 0.36, C.stone);
  if (ring) ringSlab(t, f.f, s, ring, 0.27, 0.33, 0.04, C.iron, -0.14);
  stoop(t, f.f, {t0: Math.max(0.05, s - w / 2 - 0.35), t1: s + w / 2 + 0.35, top: foot - 0.1, depth: 1.15, flights: [{t: side > 0 ? s + w / 2 + 0.35 : s - w / 2 - 0.35, dir: side, n: 6}], stone: C.hard, rail: C.iron});
}
/** The carved swept gable that 582 and 580 share: edging and hanging garlands, vases on the shoulders, a moulded round head, two oval lights. */
function twinGable(t: BuildingTools, f: FR, m: number, side: [number, number][], oval: boolean) {
  sweptEdge(t, f, m, side, C.stone);
  for (const e of [-1, 1]) {
    garland(t, f.f, m + e * 1.5, 16.6, 1.5, 0.26, C.stone, 0.0, e * 0.2); crest(t, f.f, m + e * 2.68, 13.8, 0.6, 'vase', C.stone, 0.02);
    if (oval) ovalLight(t, f, m + e * 1.9, g.y(13.0), C, 0.95); else { ringSlab(t, f.f, m + e * 1.95, g.y(12.9), 0.24, 0.38, 0.08, C.stone, 0); poly(t, f.f, m + e * 1.95, g.y(12.9), Array.from({length: 12}, (_, i): [number, number] => [0.25 * Math.cos(Math.PI * i / 6), 0.25 * Math.sin(Math.PI * i / 6)]), 0.045, C.iron, 0); }
  }
  slab(t, f.f, m, 17.3, 2.8, 0.2, 0.62, C.stone, -0.46); slab(t, f.f, m, 17.5, 3.05, 0.14, 0.8, C.stone, -0.5); poly(t, f.f, m, 17.64, arc(1.45, 0.42), 0.55, C.stone, -0.45); poly(t, f.f, m, 17.64, [...arc(1.52, 0.5), ...arc(1.36, 0.35).reverse()], 0.76, C.stone, -0.5);
}
const SIDE: [number, number][] = [[2.98, 13.7], [2.4, 14.15], [1.85, 14.85], [1.5, 15.7], [1.34, 16.5], [1.3, 17.3]];

export function buildKeizersgracht574590(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  { // ---- 590: broad black front of five bays, a hardstone ground storey, the white attic storey above its cornice under dark tiles
    const c = [1.1, 3.3, 5.52, 8.1, 10.35], w = 1.42;
    houses.push({k: 0, tag, at: line([14.2, -5.15], [5.54, -13.32]), wall: C.black, pui: [g.y(2.4), C.hard],
      wins: [...cells(c, w, [g.p(2.5, 5.1), g.p(5.95, 8.0)], SASH(2, 2)), ...cells(c.filter((_, i) => i !== 1), w, [g.p(8.9, 10.5)], SASH(2, 2)), at(c[1], w, g.p(8.6, 10.5), SASH(2, 2)), ...cells(c, w, [g.p(12.35, 13.05)], SASH(2, 1)), ...cells(c.filter((_, i) => i !== 1), 1.35, [[0.75, 2.2]], SASH(2, 2, DF)), at(c[1], 1.3, [0.12, 2.2], DOOR())],
      shell: {ridge: 16.4, eaves: g.y(13.4), run: 2.5, rear: 13},
      extra: (t, f) => {
        // the white attic lies on the wall between the two cornices, cut round its windows
        const e = [0, ...c.flatMap(s => [s - w / 2, s + w / 2]), f.len]; for (let k = 0; k < e.length; k += 2) longBand(t, f, e[k], e[k + 1], g.y(12.05), g.y(13.15), 0.06, C.stone); longBand(t, f, 0, f.len, g.y(12.0), g.y(12.35), 0.06, C.stone); longBand(t, f, 0, f.len, g.y(13.05), g.y(13.25), 0.06, C.stone);
        longBand(t, f, 0, f.len, g.y(13.25), g.y(13.4), 0.3, C.stone); longBand(t, f, 0, f.len, g.y(11.15), g.y(11.75), 0.14, C.stone); longBand(t, f, 0, f.len, g.y(11.75), g.y(11.88), 0.3, C.stone); longBand(t, f, 0, f.len, g.y(11.88), g.y(12.02), 0.46, C.stone);
        for (const s of [0.18, 2.2, 4.4, 6.8, 9.2, 11.7]) slab(t, f.f, s, 0.06, 0.34, 2.45, 0.09, C.hard, 0); longBand(t, f, 0, f.len, g.y(2.2), g.y(2.4), 0.16, C.hard);
        for (const s of [3.0, 8.4]) { slab(t, f.f, s, g.y(13.4), 0.24, 0.65, 0.4, C.stone, -0.5); drawHoistBeam(t, f, s, g.y(13.95), {c: C.stone, hookC: C.dark, reach: 0.6, hook: {}}); }
      }});
  }
  { // ---- 586: white stuccoed front, tall ground-floor windows under cornices of their own, dark shutters at the hoist windows, a straight lijst
    const c = [1.25, 3.2, 5.12], side = [c[0], c[2]];
    houses.push({k: 1, tag, at: line([5.54, -13.32], [0.99, -17.63]), wall: C.stucco, pui: [g.y(1.6), C.hard],
      wins: [...cells(c, 1.08, [g.p(1.8, 5.4)], SASH(2, 4)), ...cells(c, 1.08, [g.p(6.65, 8.8)], SASH(2, 3)), ...cells(side, 1.08, [g.p(9.7, 11.3), g.p(12.15, 13.5)], SASH(2, 2)), at(c[1], 1.08, g.p(9.5, 11.3), SASH(2, 2)), at(c[1], 1.1, g.p(11.95, 13.5), DOOR(undefined, {frame: C.stone})), at(4.6, 1.05, [0.12, 1.8], DOOR()), ...cells([1.05, 2.8], 1.05, [[0.75, 1.75]], SASH(2, 1))],
      shell: {ridge: 16.2, eaves: g.y(15.45), run: 3, rear: 13}, cornice: {y: [g.y(14.5), g.y(15.1), g.y(15.45)], proj: 0.5},
      extra: (t, f) => {
        for (const s of c) { longBand(t, f, s - 0.72, s + 0.72, g.y(5.62), g.y(5.78), 0.1, C.stone); longBand(t, f, s - 0.8, s + 0.8, g.y(5.78), g.y(5.9), 0.24, C.stone); for (const e of [-1, 1]) slab(t, f.f, s + e * 0.65, g.y(1.7), 0.14, 3.92, 0.06, C.stone, 0); for (const y of [1.68, 9.52, 12.0]) slab(t, f.f, s, g.y(y) - (y > 9 && s === c[1] ? 0.22 : 0), 1.2, 0.12, 0.09, C.stone, 0); }
        longBand(t, f, 0, f.len, g.y(6.32), g.y(6.5), 0.14, C.stone); longBand(t, f, 0, f.len, g.y(1.5), g.y(1.62), 0.1, C.hard); slab(t, f.f, c[1], g.y(15.45), 0.5, 0.75, 0.45, C.stone, -0.5); drawHoistBeam(t, f, c[1], g.y(15.9), {c: C.stone, hookC: C.dark, reach: 0.9, hook: {}});
      }});
  }
  { // ---- 584: brown brick, the door in a tall white frame with an iron rosette in its light, a white cornice, the oval stone dormer in red tiles
    const c = [1.2, 3.05, 4.92];
    houses.push({k: 2, tag, at: line([0.99, -17.63], [-3.46, -21.83]), wall: C.brown, pui: [g.y(1.6), C.hard], roof: C.orange,
      wins: [...cells(c, 1.32, [g.p(6.6, 8.8), g.p(9.65, 11.2)], SASH(2, 2)), ...cells(c.slice(1), 1.32, [g.p(1.85, 5.85)], SASH(1, 2)), at(1.0, 1.1, g.p(1.75, 3.95), DOOR()), at(1.0, 1.1, g.p(4.1, 5.8), SASH(1, 1)), at(3.1, 1.15, [0.2, 1.7], DOOR(undefined, DF)), at(4.95, 1.2, [0.2, 1.75], DOOR(undefined, DF))],
      shell: {ridge: 16.0, eaves: g.y(13.25), run: 1.6, rear: 12}, cornice: {y: [g.y(12.05), g.y(12.85), g.y(13.25)], proj: 0.45},
      extra: (t, f) => {
        framedDoor(t, f, 1.0, 1.1, g.y(1.75), g.y(5.95), 1); for (let k = 0; k < 6; k++) ringSlab(t, f.f, 1.0 + 0.27 * Math.cos(k * Math.PI / 3 + 0.5), g.y(4.95) + 0.5 * Math.sin(k * Math.PI / 3 + 0.5), 0.13, 0.19, 0.04, C.iron, -0.14, 8);
        const e = (r: number, h: number) => Array.from({length: 20}, (_, i): [number, number] => [r * Math.cos(Math.PI * i / 10), h * Math.sin(Math.PI * i / 10)]);
        poly(t, f.f, 3.1, g.y(14.2), e(0.74, 0.95), 1.6, C.stone, -1.55); poly(t, f.f, 3.1, g.y(14.2), e(0.56, 0.78), 0.06, C.dark, 0.05); for (const s of [-1, 1]) poly(t, f.f, 3.1, g.y(13.25), s > 0 ? [[0.3, 0], [0.95, 0], [0.82, 0.35], [0.7, 0.7], [0.4, 0.5]] : [[-0.4, 0.5], [-0.7, 0.7], [-0.82, 0.35], [-0.95, 0], [-0.3, 0]], 0.2, C.stone, -0.12);
        slab(t, f.f, 3.1, g.y(15.05), 0.24, 0.85, 0.4, C.stone, -0.3); slab(t, f.f, 3.1, g.y(15.9), 0.36, 0.12, 0.5, C.stone, -0.35); slab(t, f.f, 5.4, g.y(13.3), 0.55, 2.2, 0.8, C.brown, -1.9); anchors(t, f, [[2.12, g.y(9.2)], [3.98, g.y(9.2)]], C.iron);
      }});
  }
  { // ---- 582: brown swept gable of about 1740 with carved garlands, two oval lights in cartouches, three tall windows between lanterns
    const c = [1.32, 3.11, 4.9], m = 3.11;
    houses.push({k: 3, tag, at: line([-3.46, -21.82], [-7.96, -26.08]), wall: C.brown, pui: [g.y(1.7), C.hard],
      wins: [...cells(c, 1.3, [g.p(1.95, 5.9)], SASH(2, 5, {edge: 0.12})), ...cells(c, 1.3, [g.p(6.65, 9.1)], SASH(2, 3, {edge: 0.12})), ...cells(c, 1.3, [g.p(9.75, 11.3)], SASH(2, 2, {edge: 0.12})), at(m, 1.25, g.p(12.4, 13.6), SASH(2, 2, {edge: 0.12})), at(c[0], 1.1, [0.12, 1.85], DOOR()), ...cells(c.slice(1), 1.15, [[0.7, 1.85]], SASH(2, 2))],
      shell: {ridge: 16.6, eaves: 13.7, rear: 13},
      gable: {axis: m, neckHalf: 1.3, shoulderY: 13.65, footY: 13.6, clawTopY: 17, corniceY: 17.3, corniceH: 0.3, corniceHalf: 1.5, apexY: 18.1, crown: 'segment', hoist: 16.7, step: {swept: true, coping: 0.05, steps: SIDE, lights: [{s: m, w: 0.85, y: g.p(14.5, 15.6)}]}},
      extra: (t, f) => { twinGable(t, f, m, SIDE, true); longBand(t, f, 0, f.len, g.y(1.55), g.y(1.72), 0.12, C.hard); for (const s of [0.3, 5.92]) { slab(t, f.f, s, 3.1, 0.1, 0.1, 0.4, C.iron, 0); slab(t, f.f, s, 3.2, 0.26, 0.5, 0.26, C.iron, 0.22); } }});
  }
  { // ---- 580: its neighbour of the same years: shallow arched heads, round lights in rings beside the attic window
    const c = [1.08, 3.09, 5.1], m = 3.09, seg = (y: number) => ({spring: g.y(y), segmental: true});
    houses.push({k: 4, tag, at: line([-7.96, -26.08], [-12.46, -30.33]), wall: C.brown, pui: [g.y(1.75), C.hard],
      wins: [...cells(c, 1.28, [g.p(2.05, 5.6)], SASH(2, 5, {edge: 0.12})).map(q => ({...q, head: seg(5.42)})), ...cells(c, 1.28, [g.p(6.6, 9.0)], SASH(2, 3, {edge: 0.12})).map(q => ({...q, head: seg(8.82)})), ...cells(c, 1.3, [g.p(9.7, 11.3)], SASH(2, 2, {edge: 0.12})), at(m, 1.25, g.p(12.05, 13.55), SASH(2, 3, {edge: 0.12})), at(c[2], 1.1, [0.12, 1.85], DOOR()), ...cells(c.slice(0, 2), 1.2, [[0.7, 1.85]], SASH(2, 2))],
      shell: {ridge: 16.7, eaves: 13.7, rear: 13, depth: 10.6},
      gable: {axis: m, neckHalf: 1.3, shoulderY: 13.65, footY: 13.6, clawTopY: 17, corniceY: 17.3, corniceH: 0.3, corniceHalf: 1.5, apexY: 18.1, crown: 'segment', hoist: 16.7, step: {swept: true, coping: 0.05, steps: SIDE, lights: [{s: m, w: 0.85, y: g.p(14.5, 15.6)}]}},
      extra: (t, f) => { twinGable(t, f, m, SIDE, false); longBand(t, f, 0, f.len, g.y(1.6), g.y(1.78), 0.12, C.hard); slab(t, f.f, 4.12, 3.1, 0.1, 0.1, 0.4, C.iron, 0); slab(t, f.f, 4.12, 3.2, 0.26, 0.5, 0.26, C.iron, 0.22); }});
  }
  { // ---- 578: narrow black house of five storeys under a high dentilled lijst, the door in a white frame beside one broad window
    const c = [0.86, 2.46, 4.05];
    houses.push({k: 5, tag, at: line([-12.46, -30.33], [-16.05, -33.71]), wall: C.black, pui: [g.y(1.6), C.hard],
      wins: [...cells(c, 1.0, [g.p(5.75, 8.15)], SASH(2, 3)), ...cells(c, 1.0, [g.p(8.9, 10.45), g.p(13.2, 14.1)], SASH(2, 2)), ...cells([c[0], c[2]], 1.0, [g.p(11.1, 12.7)], SASH(2, 2)), at(c[1], 1.0, g.p(10.9, 12.7), SASH(2, 2)), at(0.92, 0.98, g.p(1.6, 3.45), DOOR()), at(0.92, 0.98, g.p(3.6, 4.75), SASH(1, 1)), at(3.4, 1.65, g.p(1.7, 4.8), SASH(2, 2)), at(3.75, 1.0, [0.2, 1.6], SASH(2, 2))],
      shell: {ridge: 17.2, eaves: g.y(16.25), run: 3, rear: 13}, cornice: {y: [g.y(14.55), g.y(15.6), g.y(16.25)], proj: 0.55, dentils: 0.2},
      extra: (t, f) => { framedDoor(t, f, 0.92, 0.98, g.y(1.6), g.y(4.82), 1, g.y(4.18)); drawHoistBeam(t, f, c[1], g.y(15.1), {c: C.stone, hookC: C.dark, reach: 1.0, hook: {}}); }});
  }
  { // ---- 576: red-brown brick on a rusticated foot, shallow arched heads, a high lijst on four tall brackets
    const c = [0.9, 2.42, 3.95];
    houses.push({k: 6, tag, at: line([-16.05, -33.71], [-19.61, -37.08]), wall: C.red, pui: [g.y(1.55), C.hard],
      wins: [...cells(c, 1.06, [g.p(1.65, 4.7)], SASH(2, 4)), ...cells(c, 1.06, [g.p(5.8, 7.85)], SASH(2, 3)), ...cells(c, 1.06, [g.p(8.65, 10.25)], SASH(2, 2)), ...cells([c[0], c[2]], 1.06, [g.p(11.15, 12.5)], SASH(2, 2)), at(c[1], 1.06, g.p(10.85, 12.5), SASH(2, 2)), ...cells(c, 1.02, [g.p(13.2, 14.15)], SASH(2, 2)), ...cells(c.slice(0, 2), 1.0, [[0.6, 1.75]], SASH(4, 1)), at(c[2], 1.0, [0.12, 1.75], DOOR())],
      shell: {ridge: 17.3, eaves: g.y(16.4), run: 3, rear: 13}, cornice: {y: [g.y(14.6), g.y(15.8), g.y(16.4)], proj: 0.55, consoles: [0.2, 1.68, 3.2, 4.68]},
      extra: (t, f) => { longBand(t, f, 0, f.len, g.y(1.42), g.y(1.6), 0.12, C.hard); anchors(t, f, [0.15, 1.66, 3.18, 4.75].flatMap(s => [[s, g.y(5.2)], [s, g.y(8.2)], [s, g.y(10.55)]] as [number, number][]), C.iron); drawHoistBeam(t, f, c[1], g.y(15.1), {c: C.stone, hookC: C.dark, reach: 1.0, hook: {}}); }});
  }
  { // ---- 574: slender brown neck gable under a square dentilled lid, garlands down its neck, a broad small-paned window beside the white door
    const c = [0.9, 2.46, 4.0], m = 2.46;
    houses.push({k: 7, tag, at: line([-19.61, -37.08], [-23.1, -40.39]), wall: C.brown, pui: [g.y(1.6), C.stone],
      wins: [...cells(c, 0.95, [g.p(6.0, 8.25)], SASH(3, 4, {edge: 0.11})), ...[[9.25, 10.5], [11.55, 12.8]].flatMap(y => cells([c[0], c[2]], 0.9, [g.p(y[0], y[1])], SASH(2, 2, {edge: 0.11}))), at(m, 1.0, g.p(8.8, 10.5), SASH(3, 3, {edge: 0.11})), at(m, 1.0, g.p(11.05, 12.8), SASH(3, 3, {edge: 0.11})), at(3.35, 2.05, g.p(1.8, 4.85), SASH(5, 4)), at(0.92, 0.98, g.p(1.6, 3.15), DOOR()), at(0.92, 0.98, g.p(3.3, 4.8), SASH(1, 1)), at(4.0, 1.15, [0.12, 1.6], DOOR()), at(2.65, 0.9, [0.5, 1.6], SASH(3, 1))],
      shell: {ridge: 16.0, rear: 12},
      gable: {axis: m, neckHalf: 1.2, shoulderY: g.y(13.45), footY: g.y(13.35), clawTopY: 16.2, corniceY: 16.35, corniceH: 0.2, corniceHalf: 1.4, apexY: 17.0, crown: 'triangle', hoist: 15.9, step: {swept: true, coping: 0.04, steps: [[1.32, 13.9], [1.26, 14.8], [1.2, 16.35]], lights: [{s: m, w: 0.95, y: g.p(13.65, 14.7)}]}},
      extra: (t, f) => {
        for (const e of [-1, 1]) { slab(t, f.f, m + e * 1.85, g.y(13.42), 1.15, 0.14, 0.62, C.stone, -0.5); crest(t, f.f, m + e * 2.12, g.y(13.56), 0.5, 'vase', C.stone, 0.02); garland(t, f.f, m + e * 1.38, 16.2, 2.0, 0.24, C.stone, 0.0, e * 0.12); poly(t, f.f, m, g.y(13.56), e > 0 ? [[1.28, 0], [1.9, 0], [1.6, 0.35], [1.46, 0.9], [1.28, 1.5]] : [[-1.28, 1.5], [-1.46, 0.9], [-1.6, 0.35], [-1.9, 0], [-1.28, 0]], 0.4, C.stone, -0.42); }
        slab(t, f.f, m, 16.35, 2.7, 0.3, 0.6, C.stone, -0.45); for (let k = 0; k < 13; k++) slab(t, f.f, m - 1.3 + k * 2.6 / 12, 16.65, 0.1, 0.14, 0.72, C.stone, -0.45); slab(t, f.f, m, 16.65, 2.75, 0.14, 0.62, C.stone, -0.45); slab(t, f.f, m, 16.79, 3.1, 0.2, 0.95, C.stone, -0.5);
        framedDoor(t, f, 0.92, 0.98, g.y(1.6), g.y(4.9), 1, g.y(4.05));
      }});
  }
  canalRow(b, source as unknown as RowSource, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
