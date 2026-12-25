import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, dormer, faceWindow, line, pair, windowKinds} from './canal-monument-row-kit';
import {stoop} from './canal-front-kit';
import {anchors, archMouth, canalRow, cantedBalcony, oriel, photoGrid, puiPosts, windowRail, type CanalHouse, type RowSource} from './canal-house';
import source from './prinsengracht-533-551-footprints.json';

/**
 * Runstraat 33 on the corner and Prinsengracht 533 up to 551, seen from the canal left to right. Read off TMX7316010203-001974_pano_0000_000762 to
 * 000917 (a boat, 22 January 2021) and 000205_pano_0000_000999 to 001010 (17 March 2017), 18 to 27 m off: one grid a house, lifted between
 * 0.3 and 1.1 m onto the 3DBAG ridges; the corner's Runstraat side off 002989_pano_0011_000003 (6 March 2023); doors and shops off the
 * street cars of 2016 to 2025. The quay climbs 0.6 m to the Runstraat bridge.
 */
const C = {
  brown: 'brick', red: 'pink', black: 'bronze', ivy: 'green', hard: 'concrete',
  stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold',
} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), SHOP = (n: number, more = {}) => SASH(n, 1, {depth: 0.2, edge: 0.09, bar: 0.07, ...more}), FD = {frame: C.frame, dark: C.dark};
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
type F = Parameters<typeof longBand>[1];
const arc = (r: number, h: number, n = 12) => Array.from({length: n + 1}, (_, i): [number, number] => [r * Math.cos(Math.PI * i / n), h * Math.sin(Math.PI * i / n)]);

export function buildPrinsengracht533551(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  { // ---- Runstraat 33: black house, its neck gable over the Runstraat shop, tiled roof and long white lijst on the canal
    houses.push({k: 8, tag: 'w01-273', at: line([4.93, -48.18], [1.57, -48.42]), wall: C.black, pui: [4.25, C.black],
      wins: [...cells([0.9, 2.45], 1.0, [pair(4.65, 6.35), pair(7.05, 8.6)], SASH(2, 2)), at(1.68, 2.6, [1.55, 3.7], SHOP(3, {frame: C.dark}))],
      shell: {ridge: 13.0, eaves: 9.9, across: true, acrossOnFront: true, rear: 9.9},
      gable: {axis: 1.68, neckHalf: 0.95, shoulderY: 11.0, footY: 8.85, clawTopY: 12.8, corniceY: 12.9, corniceH: 0.16, corniceHalf: 1.12, apexY: 13.75, crown: 'segment', hoist: 12.5,
        neck: {scroll: 0.2, shell: true, ledge: false, lights: [{s: 1.68, w: 2.3, y: [9.15, 10.5], cols: 4}, {s: 1.68, w: 0.9, y: [11.1, 12.2], depth: 0.06}] as never}},
      extra: (t, f) => { longBand(t, f, 0, f.len, 4.0, 4.25, 0.3, C.black); puiPosts(t, f, [[0.15, 0.2], [f.len - 0.15, 0.2]], 0.06, 4.0, C.black, 0.12); for (let k = 0; k < 7; k++) slab(t, f.f, 0.3 + k * 0.45, 4.2, 0.35, 0.2 + 0.06 * (k % 3), 0.42, C.ivy, 0); }});
    const g = photoGrid(0, 0.1);
    houses.push({k: 8, tag: 'w01-273', at: line([-0.43, -47.22], [-0.83, -40.13]), wall: C.black, pui: [1.15, C.hard], shell: null,
      wins: [...cells([4.8, 6.35], 1.25, [g.p(4.7, 6.2), g.p(6.95, 8.4)], SASH(2, 2)), at(1.45, 1.0, [2.1, 3.55], SHOP(2, {frame: C.dark})), ...cells([4.8, 6.35], 1.15, [pair(2.1, 3.55)], SHOP(2, {frame: C.dark}))],
      cornice: {y: [9.15, 9.6, 9.95], proj: 0.45},
      extra: (t, f) => {
        // the stair porch between the two parts of the front, closed to the street line
        slab(t, f.f, 2.85, 0.06, 1.08, 9.3, 1.06, C.black, -1.04); faceWindow(t, f, 2.85, 5.25, 0.5, 0.7, 0.02, FD); faceWindow(t, f, 2.85, 7.5, 0.5, 0.7, 0.02, FD); faceWindow(t, f, 2.95, 1.3, 0.78, 2.3, 0.02, FD);
        for (const [s, w] of [[1.1, 2.1], [5.3, 3.2]]) { slab(t, f.f, s, 0.06, w, 1.15, 1.15, C.black, 0); slab(t, f.f, s, 1.2, w + 0.1, 0.1, 1.2, C.hard, 0); faceWindow(t, f, s, 0.35, w * 0.6, 0.65, 1.15, FD); }
        for (let k = 0; k < 4; k++) slab(t, f.f, 2.95, 0.06, 0.95, 1.1 - 0.27 * k, 0.28, C.hard, 0.28 * k);
        for (let k = 0; k < 5; k++) slab(t, f.f, 5.9 + 0.17 * k, 1.28, 0.24, 0.24 + 0.08 * (k % 2), 0.4, C.ivy, 0.5);
        dormer(t, f, 3.3, 10.0, 1.05, 1.25, C.stone, FD); drawHoistBeam(t, f, 3.3, 11.75, {c: C.stone, hookC: C.dark, reach: 0.9, out: 0.1, hook: {}});
      }});
  }
  { // ---- 533: dark brick, three sashes a storey, a small neck gable between vases, the cream pui with two doors
    const g = photoGrid(0, 0.6), c = [0.95, 2.35, 3.75];
    houses.push({k: 7, tag: 'w01-273', at: line([0.38, -40.06], [0.22, -35.46]), wall: C.brown, pui: [4.6, C.stone],
      wins: [...cells(c, 1.02, [g.p(4.4, 6.6), g.p(7.3, 9.2), g.p(10.0, 11.5)], SASH(2, 2)), at(0.72, 0.72, [0.45, 3.0], DOOR()), at(0.72, 0.72, [3.15, 4.25], SASH(1, 1)), at(1.98, 1.05, [0.45, 3.0], DOOR()), at(1.98, 1.05, [3.15, 4.25], SASH(1, 1)), at(3.6, 1.4, [1.45, 3.0], SHOP(1)), at(3.6, 1.4, [3.15, 4.25], SHOP(1))],
      shell: {ridge: 14.2, rear: 10},
      gable: {axis: 2.4, neckHalf: 0.72, shoulderY: 12.75, clawTopY: 14.35, corniceY: 14.45, corniceH: 0.14, corniceHalf: 0.92, apexY: 15.15, crown: 'segment', hoist: 14.1,
        neck: {scroll: 0.3, crest: {kind: 'palmette', h: 0.5}, lights: [{s: 2.4, w: 0.85, y: [12.8, 13.75]}]}},
      extra: (t, f) => { longBand(t, f, 0, f.len, 4.35, 4.62, 0.22, C.stone); poly(t, f.f, 1.98, 4.6, arc(0.7, 0.16), 0.22, C.stone, 0); puiPosts(t, f, [[0.17, 0.26], [1.27, 0.26], [2.72, 0.26], [f.len - 0.14, 0.2]], 0.3, 4.35, C.stone, 0.1); longBand(t, f, 0, f.len, 0.1, 0.42, 0.06, C.hard); }});
  }
  { // ---- 535: black painted brick under a broad white lijst that arches over the attic light; small-paned windows, a stoop
    const g = photoGrid(0, 0.9);
    houses.push({k: 6, tag: 'w01-273', at: line([0.17, -35.46], [-0.27, -31.18]), wall: C.black, pui: [1.95, C.hard],
      wins: [...cells([1.35, 3.15], 1.2, [g.p(4.65, 6.75), g.p(7.4, 9.05)], SASH(2, 4)), at(1.5, 1.5, g.p(1.4, 3.75), SASH(3, 4)), at(3.45, 0.98, [1.75, 3.75], DOOR()), at(3.45, 0.98, [3.85, 4.6], SASH(1, 1)), at(0.9, 1.05, [0.3, 1.45], SHOP(2)), at(2.25, 0.8, [0.3, 1.45], SHOP(2))],
      shell: {ridge: 12.65, eaves: 11.75, rear: 10}, cornice: {y: [10.55, 11.4, 11.75], proj: 0.4, t: [0.04, 4.26]},
      extra: (t, f) => {
        poly(t, f.f, 2.2, 11.7, arc(0.95, 0.85), 0.42, C.stone, -0.1); poly(t, f.f, 2.2, 11.7, [...arc(1.05, 1.0), ...arc(0.85, 0.75).reverse()], 0.5, C.stone, 0); slab(t, f.f, 2.2, 10.75, 1.15, 0.95, 0.42, C.stone, 0);
        slab(t, f.f, 2.2, 10.85, 0.72, 0.85, 0.03, C.dark, 0.42); poly(t, f.f, 2.2, 11.7, arc(0.36, 0.34), 0.03, C.iron, 0.42);
        stoop(t, f.f, {t0: 2.75, t1: 4.15, top: 1.68, depth: 1.1, flights: [{t: 2.75, dir: -1, n: 6}], stone: C.hard, rail: C.iron}); slab(t, f.f, 2.62, 4.35, 0.22, 0.42, 0.28, C.iron, 0);
      }});
  }
  // ---- 543 and 537: twins of 1900 in brown brick, one bay of balconies or an oriel, one narrow stair bay over an arched porch
  const twin = (k: number, a: [number, number], z: [number, number], dy: number, bay: number, stair: number, kind: 'oriel' | 'balcony') => {
    const g = photoGrid(0, dy), ori = kind === 'oriel', up: [number, number][] = ori ? [g.p(8.35, 10.05), g.p(11.35, 12.45)] : [g.p(5.1, 6.85), g.p(8.0, 9.85), g.p(11.2, 13.0)];
    const slots = ori ? g.p(3.25, 4.35) : g.p(2.65, 3.75), thin: [number, number][] = ori ? [g.p(5.7, 7.3), g.p(8.7, 10.4)] : [g.p(5.25, 7.1), g.p(8.3, 10.0), g.p(11.7, 12.6)];
    houses.push({k, tag: 'w01-273', at: line(a, z), wall: C.brown, pui: [ori ? 1.5 : 1.3, C.hard],
      wins: [...cells([bay], 2.05, [g.p(ori ? 2.65 : 2.3, 4.25), ...up], SASH(3, 2)), ...cells([stair], 0.62, thin, SASH(1, 2)), ...[-0.62, 0, 0.62].map(d => at(stair + d, 0.42, slots, SHOP(1, {frame: C.hard}))),
        ...(ori ? [at(stair - 0.32, 0.45, g.p(12.0, 13.15), SASH(1, 2)), at(stair + 0.32, 0.45, g.p(12.0, 13.15), SASH(1, 2))] : []), at(bay, 2.0, [0.35, 2.55], SHOP(3))],
      shell: {ridge: 19.0, eaves: 15.75, run: 4, rear: 15.7},
      extra: (t, f) => {
        archMouth(t, f, stair, 0.1, 2.35, 0.8, {ring: C.brown, dark: C.dark}, {band: 0.3, out: 0.06}); for (let n = 0; n < 6; n++) slab(t, f.f, stair, 0.1 + 0.26 * n, 1.55, 0.13, 0.05, C.hard, 0.04);
        slab(t, f.f, stair, slots[1] + 0.02, 2.0, 0.2, 0.05, C.hard, 0); slab(t, f.f, stair, slots[0] - 0.22, 2.0, 0.2, 0.08, C.hard, 0);
        for (const [y0, y1] of thin) { slab(t, f.f, stair, y1 + 0.02, 0.95, 0.24, 0.05, C.hard, 0); slab(t, f.f, stair, y0 - 0.16, 0.85, 0.14, 0.08, C.hard, 0); }
        slab(t, f.f, bay, 2.62, 2.2, 0.24, 0.05, C.hard, 0);
        if (ori) {
          oriel(t, f, bay, 2.35, g.p(5.85, 7.2), 0.85, {wood: C.stone, frame: C.stone, dark: C.dark}, {foot: 1.0});
          poly(t, f.f, bay, g.y(7.36), [[-1.35, 0], [1.35, 0], [1.15, 0.75], [-1.15, 0.75]], 0.95, C.tile, 0); windowRail(t, f, bay, 2.1, g.y(8.35), 0.8, C.iron, {out: 0.85, bars: 14}); for (const e of [-1, 1]) slab(t, f.f, bay + e * 1.05, g.y(9.1), 0.035, 0.035, 0.85, C.iron, 0);
          slab(t, f.f, bay, g.y(10.3), 2.7, 0.09, 0.8, C.stone, 0); cantedBalcony(t, f, bay, 2.6, g.y(11.25), 0.8, {slab: C.stone, rail: C.iron}); slab(t, f.f, bay, g.y(13.45), 2.8, 0.09, 0.8, C.stone, 0);
          poly(t, f.f, bay, g.y(12.45), arc(1.02, 0.75), 0.04, C.dark, 0); poly(t, f.f, bay, g.y(12.45), [...arc(1.1, 0.83), ...arc(1.0, 0.73).reverse()], 0.09, C.frame, 0); slab(t, f.f, bay + 2.5, g.y(14.0), 1.8, 0.45, 0.06, C.stone, 0);
        } else {
          for (const y of [4.95, 7.85, 11.05]) cantedBalcony(t, f, bay, 2.75, g.y(y), 0.95, {slab: C.stone, rail: C.iron}, {foot: 0.55});
          for (const e of [-1, 1]) slab(t, f.f, bay + e * 0.62, g.y(7.0), 0.14, 0.75, 0.5, C.stone, 0); slab(t, f.f, bay, g.y(13.45), 2.75, 0.28, 0.75, C.tile, 0);
          // the stair turret over the eaves, a pair of slits and a tiled cap
          slab(t, f.f, stair + 0.1, 15.6, 2.2, 1.7, 2.4, C.brown, -2.4); slab(t, f.f, stair + 0.1, 17.3, 2.4, 0.14, 2.6, C.stone, -2.5); poly(t, f.f, stair + 0.1, 17.44, [[-1.2, 0], [1.2, 0], [0, 0.55]], 2.5, C.tile, -2.45);
          for (const e of [-0.35, 0.35]) faceWindow(t, f, stair + e, 15.75, 0.45, 0.95, 0.02, FD);
        }
        const y = 15.75; slab(t, f.f, bay, y, 1.25, 1.75, 2.2, C.stone, -2.1); faceWindow(t, f, bay, y + 0.15, 0.95, 1.3, 0.1, FD); slab(t, f.f, bay, y + 1.75, 1.7, 0.16, 2.6, C.stone, -2.1); drawHoistBeam(t, f, bay, y + 1.98, {c: C.stone, hookC: C.dark, reach: 1.1, out: 0.1, hook: {}});
        longBand(t, f, 0, f.len, 15.6, 15.75, 0.12, C.hard);
      }});
  };
  twin(5, [-0.3, -30.97], [-0.61, -25.55], 1.1, 3.72, 1.05, 'balcony');
  twin(4, [-0.61, -25.55], [-0.92, -20.13], 0.8, 1.35, 3.95, 'oriel');
  { // ---- 545: red brick of 1880 striped white, segment heads on keystones, the arched porch beside an arched window, a mansard with a brick dormer
    const g = photoGrid(0, 1), c = [1.0, 2.65, 4.3], rows = [g.p(3.4, 5.4), g.p(6.45, 8.5), g.p(9.5, 11.35)];
    houses.push({k: 3, tag: 'w01-273', at: line([-0.92, -20.13], [-1.24, -14.9]), wall: C.red, pui: [0.75, C.hard],
      wins: [...cells(c, 1.15, rows, SASH(1, 2)), at(1.1, 1.05, [0.35, 2.55], {...DOOR(), cols: 2}), at(3.65, 1.95, [0.95, 2.55], SHOP(3))],
      shell: {ridge: 16.0, eaves: 13.85, run: 1.0, rear: 15.7}, cornice: {y: [13.0, 13.5, 13.85], proj: 0.4, dentils: 0.4},
      extra: (t, f) => {
        for (const [y0, y1] of rows) { longBand(t, f, 0, f.len, y0 - 0.26, y0 - 0.06, 0.1, C.stone); for (const s of c) { slab(t, f.f, s, y1 + 0.04, 0.24, 0.42, 0.12, C.stone, 0); for (const e of [-1, 1]) slab(t, f.f, s + e * 0.72, y1 - 0.2, 0.28, 0.22, 0.07, C.stone, 0); } }
        longBand(t, f, 0, f.len, 3.8, 4.0, 0.2, C.stone); for (const [s, r] of [[1.1, 0.62], [3.65, 1.08]]) { poly(t, f.f, s, 2.6, arc(r - 0.03, r * 0.72), 0.04, C.dark, 0); poly(t, f.f, s, 2.6, [...arc(r + 0.22, r * 0.72 + 0.22), ...arc(r, r * 0.72).reverse()], 0.09, C.stone, 0); slab(t, f.f, s, 2.6 + r * 0.72 - 0.03, 0.24, 0.42, 0.14, C.stone, 0); }
        for (const s of [0.24, 2.15, 5.0]) slab(t, f.f, s, 2.4, 0.4, 0.22, 0.12, C.stone, 0); anchors(t, f, [[1.82, 9.2], [3.48, 9.2]], C.iron);
        const s = 2.62; slab(t, f.f, s, 13.85, 2.3, 1.75, 1.4, C.red, -1.35); slab(t, f.f, s, 15.6, 2.6, 0.2, 1.6, C.stone, -1.4); faceWindow(t, f, s, 14.05, 1.3, 1.35, 0.06, FD); for (const e of [-1, 1]) slab(t, f.f, s + e * 0.95, 14.0, 0.2, 1.5, 0.05, C.stone, 0.05);
      }});
  }
  { // ---- 547: broad brown front, three sashes a storey, the ivy round its ground floor, a three-part dormer behind the lijst
    const g = photoGrid(0, 1.1), c = [1.3, 3.35, 5.4];
    houses.push({k: 2, tag: 'w01-273', at: line([-1.22, -14.81], [-1.67, -7.82]), wall: C.brown, pui: [1.0, C.hard],
      wins: [...cells(c, 1.42, [g.p(3.85, 6.05), g.p(6.95, 9.15)], SASH(2, 2)), ...cells([1.3, 3.8], 1.48, [pair(1.15, 3.7)], SASH(2, 2)), at(5.95, 0.95, [0.4, 2.75], DOOR()), at(5.95, 0.95, [2.88, 3.65], SASH(1, 1))],
      shell: {ridge: 14.2, eaves: 11.9, rear: 11}, cornice: {y: [10.75, 11.4, 11.9], proj: 0.5, dentils: 0.5},
      extra: (t, f) => {
        for (const [s, w, h] of [[2.15, 1.25, 1.2], [4.75, 1.25, 1.2], [3.45, 1.35, 1.75]]) { slab(t, f.f, s, 11.95, w, h, 2.2, C.stone, -2.4); faceWindow(t, f, s, 12.1, w - 0.35, h - 0.32, -0.2, FD); slab(t, f.f, s, 11.95 + h, w + 0.16, 0.12, 2.4, C.stone, -2.45); } drawHoistBeam(t, f, 3.45, 14.0, {c: C.stone, hookC: C.dark, reach: 0.9, out: -0.1, hook: {}});
        // ivy: overlapping clumps up the piers and along the top of the ground storey
        const clump = (s: number, y: number, w: number, h: number, n: number) => slab(t, f.f, s, y, w, h, 0.12 + 0.05 * (n % 3), C.ivy, 0);
        [0.28, 2.55, 5.05].forEach((s, i) => { for (let k = 0; k < 6; k++) clump(s + 0.06 * ((k + i) % 3 - 1), 0.5 + k * 0.6, 0.42 + 0.06 * (k % 2), 0.62, k); }); for (let k = 0; k < 13; k++) clump(0.3 + k * 0.52, 3.86 + 0.05 * (k % 3), 0.54, 0.5 + 0.08 * (k % 2), k);
      }});
  }
  { // ---- 549: plain black front of 1910 with a flat top, the wide garage glass
    const g = photoGrid(0, 0.8), c = [0.95, 2.5, 4.05];
    houses.push({k: 1, tag: 'w01-273', at: line([-1.64, -7.62], [-1.93, -2.65]), wall: C.black,
      wins: [...cells(c, 1.22, [g.p(2.95, 5.15), g.p(6.25, 8.45), g.p(9.4, 11.7)], SASH(1, 2, {frame: C.frame})), at(3.3, 2.8, [0.35, 2.6], SHOP(3)), at(1.25, 0.9, [0.1, 2.55], DOOR()), at(0.4, 0.45, [0.9, 2.5], SHOP(1))],
      shell: {ridge: 13.45, eaves: 13.4, run: 2, depth: 6.4, rear: 4},
      extra: (t, f) => { longBand(t, f, 0, f.len, 13.3, 13.55, 0.12, C.stone); slab(t, f.f, 2.5, 6.4, 1.75, 0.22, 0.09, C.stone, 0); longBand(t, f, 0, f.len, 2.72, 2.84, 0.08, C.iron); for (let k = 0; k < 7; k++) slab(t, f.f, 2.1 + k * 0.42, 0.06, 0.46, 0.55 + 0.12 * (k % 2), 0.5, C.ivy, 0); }});
  }
  { // ---- 551: the smallest house of 1650, two storeys, a wide white lijst, the glazed shop front with its two doors
    const g = photoGrid(0, 1.1);
    houses.push({k: 0, tag: 'w01-273', at: line([-1.76, -2.53], [-2.01, 1.82]), wall: C.black, pui: [3.8, C.stone],
      wins: [...cells([1.28, 3.15], 1.2, [g.p(3.05, 4.75)], SASH(2, 2)), at(1.3, 1.95, [1.65, 3.5], SASH(2, 2)), at(1.3, 1.95, [0.45, 1.5], SHOP(2)), at(2.8, 0.7, [0.65, 2.8], DOOR()), at(2.8, 0.7, [2.9, 3.5], SASH(1, 1)), at(3.75, 0.72, [0.65, 2.8], DOOR()), at(3.75, 0.72, [2.9, 3.5], SASH(1, 1))],
      shell: {ridge: 8.9, eaves: 7.3, run: 1.6, rear: 8.4}, cornice: {y: [6.45, 6.9, 7.3], proj: 0.5},
      extra: (t, f) => { longBand(t, f, 0, f.len, 3.6, 3.82, 0.2, C.stone); dormer(t, f, 2.15, 7.35, 1.35, 1.25, C.stone, FD); for (let k = 0; k < 3; k++) slab(t, f.f, 3.25, 0.06, 1.75, 0.58 - 0.19 * k, 0.28, C.hard, 0.28 * k); for (const s of [0.35, 1.9]) for (let k = 0; k < 3; k++) slab(t, f.f, s, 0.06 + 0.3 * k, 0.5 - 0.12 * k, 0.32, 0.42 - 0.1 * k, C.ivy, 0.02); }});
  }
  canalRow(b, source as unknown as RowSource, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
