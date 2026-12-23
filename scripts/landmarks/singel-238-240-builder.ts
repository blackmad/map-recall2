import type {BuildingTools} from './cultural-builders';
import {poly, ringSlab, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, retailBay, type Win} from './hand-block-kit';
import {cells, faceWindow, line, windowKinds} from './canal-monument-row-kit';
import {crest, garland} from './canal-gables';
import {stoop} from './canal-front-kit';
import {anchors, canalRow, puiPosts, sweptEdge, windowRail, type CanalHouse, type RowSource} from './canal-house';
import source from './singel-238-240-footprints.json';

/**
 * Singel 240 on the corner of the Raadhuisstraat and 238 beside it. Heights off the car across the junction, 16 to 20 m off
 * (TMX7316010203-002045_pano_0001_003140 and 003087, 17 March 2021) against the 3DBAG roofs; places and doors off the street cars of January 2019
 * (001050_pano_0000_000293) and March 2023 (002988_pano_0028_000161).
 */
const C = {brown: 'brick', white: 'ochre', wood: 'red', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), SHOP = (n: number, more = {}) => SASH(n, 1, {depth: 0.2, edge: 0.09, bar: 0.07, ...more}), FD = {frame: C.frame, dark: C.dark}, DF = {frame: C.dark}, E = {edge: 0.13};
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});

/** The hardstone shop front that turns the corner: piers with carved capitals, a cornice, a row of small-paned lights over the window. */
function pui(t: BuildingTools, f: FR, piers: number[], a: number, z: number) {
  for (const s of piers) { slab(t, f.f, s, 0.06, 0.36, 5.1, 0.16, C.hard, 0); slab(t, f.f, s, 4.6, 0.46, 0.5, 0.26, C.hard, 0); slab(t, f.f, s, 3.0, 0.42, 0.3, 0.24, C.hard, 0); }
  longBand(t, f, a, z, 5.15, 5.4, 0.18, C.hard); longBand(t, f, a, z, 5.4, 5.6, 0.42, C.stone); longBand(t, f, a + 0.1, z - 0.1, 3.05, 3.3, 0.14, C.stone);
}

export function buildSingel238240(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  { // ---- 240, the Singel front: two bays of brown brick, a high white lijst with two lying attic lights
    const c = [1.35, 3.58];
    houses.push({k: 0, tag: 'w02-103', at: line([4.5, 3.35], [5.71, -2.23]), wall: C.brown, pui: [5.35, C.hard],
      wins: [...cells(c, 1.42, [[6.1, 8.8], [9.55, 12.15], [13.1, 14.5]], SASH(2, 2, E)), retailBay(2.45, 2.05, [0.6, 3.0], {signs: {main: {y0: 3.06, y1: 3.34, outM: 0.08}}}), at(2.45, 2.05, [3.4, 5.0], SASH(4, 2, {edge: 0.09})), at(4.4, 0.86, [0.12, 2.35], DOOR()), at(4.4, 0.86, [2.45, 3.0], SASH(1, 1)), at(4.4, 0.86, [3.4, 5.0], SASH(2, 2)), at(0.62, 0.55, [3.4, 5.0], SASH(1, 2)), at(0.62, 0.55, [0.5, 3.0], SASH(1, 1))],
      shell: {ridge: 16.9, eaves: 14.56, across: true, acrossOnFront: true, depth: 16},
      extra: (t, f) => {
        slab(t, f.f, f.len / 2, 14.62, f.len - 0.02, 2.3, 0.45, C.brown, -0.4); slab(t, f.f, f.len / 2 + 0.2, 13.75, f.len - 0.45, 2.7, 2.9, C.tile, -3.3);
        longBand(t, f, 0, f.len, 15.1, 15.3, 0.18, C.stone); longBand(t, f, 0, f.len, 15.3, 16.35, 0.08, C.stone); longBand(t, f, 0, f.len, 16.35, 16.6, 0.3, C.stone); longBand(t, f, 0, f.len, 16.6, 17.0, 0.55, C.stone); for (const s of c) { slab(t, f.f, s, 15.6, 1.35, 0.4, 0.05, C.dark, 0.08); slab(t, f.f, s, 15.6, 0.07, 0.4, 0.04, C.stone, 0.13); }
        pui(t, f, [0.16, 1.15, 3.76, 5.3], 0, f.len); slab(t, f.f, 4.4, 0.16, 0.7, 2.1, 0.05, C.wood, -0.18); slab(t, f.f, 2.45, 0.06, 2.1, 0.5, 0.08, C.hard, 0); anchors(t, f, [0.35, 2.46, 5.25].flatMap(s => [[s, 9.15], [s, 12.6]] as [number, number][]), C.iron);
      }});
  }
  { // ---- its long white side on the Raadhuisstraat: tall black sashes, three small stair windows, a hoist dormer, the wall sweeping up to the front
    const c = [1.15, 4.95, 7.6, 11.35], L = 13.34, rows: [number, number][] = [[6.75, 9.4], [10.2, 12.8]];
    houses.push({k: 0, tag: 'w01-189', at: line([-8.67, 1.2], [4.5, 3.35]), wall: C.white, shell: null,
      wins: [...cells(c, 1.42, rows, SASH(2, 2, DF)), ...cells(c.slice(0, 3), 1.42, [[2.6, 5.8]], SASH(2, 2, DF)), ...cells([2.95], 0.8, [[3.1, 4.0], [5.75, 6.7], [8.45, 9.3]], SASH(2, 1, DF)), ...cells([1.2, 4.6], 1.9, [[0.3, 1.55]], SASH(3, 1, DF)), at(6.65, 0.85, [0.12, 1.85], DOOR(undefined, )), retailBay(10.3, 2.45, [0.6, 3.0], {signs: {main: {y0: 3.06, y1: 3.34, outM: 0.08}}}), at(10.3, 2.45, [3.4, 5.0], SASH(5, 2, {edge: 0.09})), at(12.65, 0.7, [3.4, 5.0], SASH(1, 2)), at(12.65, 0.7, [0.5, 3.0], SASH(1, 1))],
      extra: (t, f) => {
        for (const s of c) for (const y of s < 11 ? [2.6, 6.75, 10.2] : [6.75, 10.2]) slab(t, f.f, s, y - 0.13, 1.6, 0.13, 0.1, C.hard, 0); longBand(t, f, 0, 9.85, 13.5, 13.7, 0.16, C.stone); longBand(t, f, 0, 10.0, 13.7, 13.92, 0.36, C.stone); for (const [p, q] of [[0, 4.25], [5.75, 9.85]]) longBand(t, f, p, q, 13.92, 14.62, 0.08, C.tile);
        poly(t, f.f, 0, 0, [[9.85, 13.7], [L - 0.01, 13.7], [L - 0.01, 17.0], [12.2, 16.95], [11.7, 16.65], [11.2, 16.2], [10.7, 16.0], [9.85, 15.9]], 0.4, C.white, -0.4); slab(t, f.f, 5.0, 13.93, 1.5, 2.07, 1.8, C.stone, -1.65); faceWindow(t, f, 5.0, 14.05, 0.95, 1.6, 0.15, FD); slab(t, f.f, 5.0, 16.0, 1.8, 0.16, 2.1, C.stone, -1.7); slab(t, f.f, 5.0, 16.16, 0.4, 0.95, 0.5, C.stone, -0.4); drawHoistBeam(t, f, 5.0, 16.7, {c: C.stone, hookC: C.dark, reach: 1.0, out: 0.1, hook: {}});
        crest(t, f.f, 9.4, 11.1, 0.8, 'vase', C.hard, 0.05); slab(t, f.f, 9.4, 10.95, 0.4, 0.16, 0.3, C.hard, 0); slab(t, f.f, 8.5, 5.7, 0.1, 8.0, 0.1, C.hard, 0); anchors(t, f, [2.95, 6.3, 9.55, 12.9].flatMap(s => [[s, 9.8], [s, 13.15]] as [number, number][]), C.iron); pui(t, f, [8.75, 11.85, 13.18], 8.55, L);
      }});
  }
  { // ---- 238: a tall brown bell gable of three bays, garlands beside its top light, the hoist doors in one white frame of two storeys
    const c = [1.12, 3.02, 4.86], m = 2.98, w = 1.3, side: [number, number][] = [[2.72, 16.35], [2.3, 16.7], [1.85, 17.3], [1.5, 18.1], [1.32, 18.9], [1.28, 19.7]];
    houses.push({k: 1, tag: 'w02-103', at: line([5.71, -2.23], [7.04, -8.03]), wall: C.brown, pui: [1.75, C.hard],
      wins: [...cells(c, w, [[5.3, 8.5], [9.45, 11.75]], SASH(1, 2, E)), ...cells([c[0], c[2]], w, [[12.4, 14.15]], SASH(2, 1, E)), at(m, w, [12.3, 14.0], SASH(2, 1, E)), at(m, w, [14.4, 16.05], SASH(2, 2, E)), ...cells(c.slice(0, 2), w, [[2.05, 4.6]], SASH(1, 2, E)), at(c[2], 1.1, [1.85, 3.7], DOOR()), at(c[2], 1.1, [3.82, 4.6], SASH(1, 1)), at(1.15, 1.35, [0.12, 1.5], DOOR()), at(2.75, 1.1, [0.25, 1.5], SASH(1, 1))],
      shell: {ridge: 18.6, eaves: 15.2, across: true, acrossOnFront: true, depth: 14},
      gable: {axis: m, neckHalf: 1.28, shoulderY: 16.3, footY: 16.2, clawTopY: 19.7, corniceY: 19.75, corniceH: 0.2, corniceHalf: 1.5, apexY: 20.4, crown: 'segment', hoist: 18.95, step: {swept: true, coping: 0.05, steps: side, lights: [{s: m, w: 0.7, y: [17.35, 18.4]}]}},
      extra: (t, f) => {
        sweptEdge(t, f, m, side, C.stone); for (const e of [-1, 1]) { crest(t, f.f, m + e * 2.55, 16.4, 0.7, 'palmette', C.stone, 0.03); garland(t, f.f, m + e * 0.9, 19.3, 1.5, 0.24, C.stone, 0.0, e * 0.06); slab(t, f.f, m + e * (w / 2 + 0.08), 12.05, 0.14, 4.2, 0.07, C.stone, 0); } slab(t, f.f, m, 14.02, 1.3, 0.36, 0.07, C.stone, 0); slab(t, f.f, m, 16.08, 1.46, 0.16, 0.07, C.stone, 0); slab(t, f.f, m, 11.98, 1.5, 0.3, 0.07, C.stone, 0);
        const arc = (r: number, h: number) => Array.from({length: 15}, (_, i): [number, number] => [r * Math.cos(Math.PI * i / 14), h * Math.sin(Math.PI * i / 14)]);
        slab(t, f.f, m, 19.7, 2.9, 0.2, 0.66, C.stone, -0.48); poly(t, f.f, m, 19.9, arc(1.4, 0.55), 0.5, C.brown, -0.45); poly(t, f.f, m, 19.9, [...arc(1.52, 0.66), ...arc(1.34, 0.48).reverse()], 0.7, C.stone, -0.5);
        windowRail(t, f, m, 1.15, 14.5, 0.75, C.iron, {out: 0.1, bars: 9}); for (const s of [c[0], c[2]]) windowRail(t, f, s, 1.15, 12.5, 0.35, C.iron, {out: 0.1, bars: 9}); anchors(t, f, [0.15, 2.07, 3.95, 5.8].flatMap(s => [[s, 9.0], [s, 12.0]] as [number, number][]), C.iron); longBand(t, f, 0, f.len, 1.62, 1.8, 0.1, C.hard);
        ringSlab(t, f.f, c[2], 4.2, 0.22, 0.28, 0.04, C.iron, -0.14); puiPosts(t, f, [[c[2] - 0.66, 0.16], [c[2] + 0.66, 0.16]], 1.8, 4.7, C.stone, 0.08); stoop(t, f.f, {t0: 4.05, t1: 5.7, top: 1.75, depth: 1.25, flights: [{t: 4.05, dir: -1, n: 7}], stone: C.hard, rail: C.iron});
      }});
  }
  // over the shop the corner stands out beyond the slanted door the outline follows: the two street lines meet in one corner instead
  const rings = [[[4.5, 3.35], [5.71, -2.23], [-6.12, -4.24], [-7.6, -4.48], [-8.67, 1.2]], [[7.04, -8.03], [-10.67, -11.03], [-11.48, -6.25], [-7.97, -5.66], [-7.6, -4.48], [-6.12, -4.24], [5.71, -2.23]]] as number[][][];
  canalRow(b, {...(source as unknown as RowSource), nativeRings: rings}, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
