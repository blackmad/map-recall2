import type {BuildingTools} from './cultural-builders';
import {poly, ringSlab, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, retailBay, type Win} from './hand-block-kit';
import {cells, faceWindow, line} from './canal-monument-row-kit';
import {crest, garland, volute} from './canal-gables';
import {cartouche, lumps, stoop} from './canal-front-kit';
import {anchors, canalRow, oriel, paneKinds, photoGrid, puiPosts, sweptEdge, windowRail, type CanalHouse, type RowSource} from './canal-house';
import source from './singel-390-408-footprints.json';

/**
 * Singel 408 down to 390, seen from the canal left to right: a white bell, a small and a tall brown bell gable, a neck gable and five
 * cornice houses, the last one under a carved crest with a globe. Places and heights off the boat of 22 January 2021
 * (TMX7316010203-001975_pano_0000_001389 to 001393), heights raised 0.4 m to the pavement; doors, stoops and shop fronts off the street cars
 * of May 2019 (001178), winter 2019-20 (001530, 001544) and early 2023 (002979, 002988, 002996).
 */
const C = {brown: 'brick', black: 'bronze', awning: 'red', red: 'copper', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = paneKinds(C.frame, C.dark), SHOP = (n: number, more = {}) => SASH(n, 1, {depth: 0.2, edge: 0.09, bar: 0.07, ...more}), E = {edge: 0.11}, FD = {frame: C.frame, dark: C.dark};
const at = (s: number, w: number, y: [number, number], o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w02-97', up = 0.4, bell = (pts: [number, number][], y: number): [number, number][] => pts.map(([x, v]) => [x, v + y]);
const keys = (t: BuildingTools, f: FR, c: number[], ys: number[]) => { for (const s of c) for (const y of ys) slab(t, f.f, s, y, 0.18, 0.32, 0.07, C.stone, 0); };
/** a white hoist dormer standing on the cornice, its lid flat */
const dormer = (t: BuildingTools, f: FR, s: number, w: number, y: number, top: number, d: number) => { slab(t, f.f, s, y, w, top - y, d + 0.05, C.stone, -d); faceWindow(t, f, s, y + 0.1, w - 0.55, top - y - 0.4, 0.05, FD); slab(t, f.f, s, top, w + 0.24, 0.16, d + 0.2, C.stone, -d); };

export function buildSingel390408(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  { // ---- 408: two bays under a white plastered bell gable, a round moulding over its light; a white hairdresser's front with small-paned lights
    const g = photoGrid(-0.6, up), c = [1.12, 2.95], L = 4.09, m = 2.12, y0 = g.y(12.0), side = bell([[1.98, 13.45], [1.5, 13.5], [1.2, 13.65], [0.98, 13.95], [0.82, 14.35], [0.66, 14.75], [0.42, 15.0], [0.15, 15.1]], up);
    houses.push({k: 0, tag, at: line([5.82, 3.06], [6.26, -1.01]), wall: C.brown, pui: [4.1, C.stone],
      wins: [...cells(c, 1.2, [g.p(4.1, 6.05), g.p(6.9, 8.65), g.p(9.5, 11.1)], SASH(2, 2, E)), ...cells([0.62, 1.42], 0.68, [[2.75, 3.6]], SASH(3, 3)), at(2.86, 1.4, [2.75, 3.6], SASH(6, 3)), at(0.62, 0.72, [0.4, 2.62], DOOR()), at(1.42, 0.68, [0.4, 2.62], SASH(1, 1)), retailBay(2.86, 1.4, [0.76, 2.62], {signs: {main: {y0: 3.7, y1: 3.96, outM: 0.09}}, door: false}), at(2.86, 1.4, [0.35, 0.68], SASH(2, 1))],
      shell: {ridge: 14.6, eaves: y0 + 0.2, depth: 14}, gable: {axis: m, neckHalf: 1, shoulderY: y0 + 0.2, footY: y0, clawTopY: 14, corniceY: 14.2, corniceH: 0.1, corniceHalf: 1, apexY: 15.4, crown: 'segment', step: {swept: true, coping: 0.05, steps: side}},
      extra: (t, f) => {
        const r = [[1.96, y0], ...side] as [number, number][]; poly(t, f.f, m, 0, [...r, ...[...r].reverse().map(([x, y]): [number, number] => [-x, y])], 0.07, C.stone, 0); sweptEdge(t, f, m, side, C.stone); longBand(t, f, 0, L, y0 - 0.02, y0 + 0.16, 0.2, C.stone); faceWindow(t, f, m, g.y(12.2), 0.72, 0.72, 0.07, FD);
        const arc = (q: number) => Array.from({length: 13}, (_, i): [number, number] => [q * Math.cos(Math.PI * i / 12), q * Math.sin(Math.PI * i / 12)]); for (const q of [0.62, 0.9]) poly(t, f.f, m, g.y(13.05), [...arc(q + 0.1), ...arc(q).reverse()], 0.07, C.stone, 0.07);
        for (const e of [-1, 1]) { slab(t, f.f, m + e * 1.75, y0 - 0.35, 0.26, 1.7, 0.16, C.stone, 0); crest(t, f.f, m + e * 1.4, g.y(12.45), 0.6, 'palmette', C.stone, 0.05); } slab(t, f.f, m, g.y(15.05), 0.42, 0.4, 0.4, C.stone, -0.35); drawHoistBeam(t, f, m, g.y(14.1), {c: C.stone, hookC: C.dark, reach: 0.7, out: 0.07, hook: {}});
        longBand(t, f, 0, L, 3.68, 3.98, 0.08, C.stone); longBand(t, f, 0, L, 3.98, 4.12, 0.24, C.stone); slab(t, f.f, 1.0, 0, 1.7, 0.34, 0.5, C.hard, 0);
      }});
  }
  { // ---- 406: the smallest, a low bell gable with a row of four casements under it
    const g = photoGrid(-0.6, up), c = [1.05, 2.8];
    houses.push({k: 1, tag, at: line([6.26, -1.01], [6.65, -5.1]), wall: C.brown,
      wins: [...cells(c, 1.2, [g.p(3.05, 4.95), g.p(5.75, 7.65)], SASH(2, 3, E)), at(1.92, 2.45, g.p(8.6, 9.85), SASH(4, 2, E)), at(0.72, 0.92, [0.15, 2.1], DOOR()), at(0.72, 0.92, [2.2, 2.7], SASH(3, 1)), at(2.6, 1.8, [0.55, 2.7], SASH(4, 3))],
      shell: {ridge: 13.0, depth: 14.2}, gable: {axis: 1.98, neckHalf: 0.72, shoulderY: g.y(11.1), footY: g.y(10.75), clawTopY: g.y(12.35), corniceY: g.y(12.8), corniceH: 0.15, corniceHalf: 0.95, apexY: g.y(13.45), crown: 'segment', hoist: g.y(12.45), bell: {feet: {kind: 'scroll', r: 0.24}, band: 0.15, crest: {kind: 'palmette', h: 0.25}, lights: [{s: 1.95, w: 0.62, y: g.p(10.85, 11.7), depth: 0.06, sill: C.stone}]}},
      extra: (t, f) => { slab(t, f.f, 0.72, 0, 1.2, 0.13, 0.4, C.hard, 0); slab(t, f.f, 2.6, 0.12, 1.9, 0.4, 0.06, C.stone, 0); }});
  }
  { // ---- 404: the lunchroom: three narrow bays with keystones, a lijst on four brackets, a red mansard with a round-headed dormer, the red awning
    const g = photoGrid(-0.4, up), c = [0.95, 2.36, 3.77], L = 4.83, m = 2.36, half = (q: number, h: number) => Array.from({length: 13}, (_, i): [number, number] => [q * Math.cos(Math.PI * i / 12), h * Math.sin(Math.PI * i / 12)]);
    houses.push({k: 2, tag, at: line([6.79, -5.08], [7.29, -9.89]), wall: C.brown, pui: [g.y(3.85), C.stone], roof: C.red,
      wins: [...cells(c, 0.95, [g.p(4.4, 6.35), g.p(7.2, 9.15), g.p(10.0, 11.9)], SASH(1, 2, E), 0.12), retailBay(2.5, 1.95, [0.6, 3.1], {signs: {}}), at(0.75, 1.0, [0.12, 3.1], SHOP(1)), at(4.15, 0.78, [0.12, 2.3], DOOR()), at(4.15, 0.78, [2.4, 3.1], SASH(1, 1))],
      shell: {ridge: g.y(14.65), eaves: g.y(13.5), run: 0.7, hip: {left: 0.5, right: 0.5}, depth: 11}, cornice: {y: [g.y(12.4), g.y(13.15), g.y(13.5)], proj: 0.42, consoles: [0.15, 1.65, 3.07, 4.68]},
      extra: (t, f) => {
        keys(t, f, c, [6.3, 9.1, 11.85].map(g.y)); slab(t, f.f, m, g.y(13.5), 1.35, 1.35, 1.6, C.stone, -1.55); faceWindow(t, f, m, g.y(13.55), 0.85, 0.95, 0.05, FD); slab(t, f.f, m, g.y(13.65), 0.05, 0.9, 0.03, C.stone, 0.15); for (const e of [-1, 1]) { poly(t, f.f, m + e * 0.67, g.y(13.5), e > 0 ? [[0, 0], [0.2, 0], [0.1, 0.5], [0.16, 0.95], [0, 1.1]] : [[0, 0], [0, 1.1], [-0.16, 0.95], [-0.1, 0.5], [-0.2, 0]], 0.2, C.stone, -0.18); }
        slab(t, f.f, m, g.y(14.85), 1.75, 0.12, 1.8, C.stone, -1.6); poly(t, f.f, m, g.y(14.97), half(0.82, 0.5), 1.6, C.stone, -1.5); slab(t, f.f, m, g.y(15.2), 0.2, 0.5, 0.25, C.stone, 0.05);
        // the awning: a sloping cloth of one piece with its hanging edge
        for (let k = 0; k < 6; k++) slab(t, f.f, L / 2, g.y(3.55) - k * 0.2, L - 0.3, 0.24, 0.2, C.awning, 0.02 + k * 0.18); slab(t, f.f, L / 2, g.y(3.55) - 1.32, L - 0.3, 0.3, 0.03, C.awning, 1.09); longBand(t, f, 0, L, g.y(3.62), g.y(3.82), 0.16, C.stone);
        anchors(t, f, [0.27, 1.66, 3.06, 4.55].flatMap(s => [6.7, 9.5].map((y): [number, number] => [s, g.y(y)])), C.iron);
      }});
  }
  { // ---- 402: a tall bell gable of grey-brown brick, two white casements in it, the hoist window lower than its neighbours; a stoop
    const g = photoGrid(-0.35, up), c = [0.93, 2.46, 4.03];
    houses.push({k: 3, tag, at: line([7.29, -9.89], [7.89, -14.64]), wall: C.brown, pui: [1.4, C.stone],
      wins: [...cells(c, 1.15, [g.p(3.65, 5.5), g.p(6.35, 8.1)], SASH(2, 2, E)), ...cells([c[0], c[2]], 1.15, [g.p(9.2, 10.65)], SASH(2, 2, E)), at(c[1], 1.15, g.p(8.85, 10.65), SASH(2, 2, E)), ...cells(c.slice(1), 1.15, [[1.6, 3.5]], SASH(1, 2, E)), at(0.88, 1.0, [0.85, 2.75], DOOR()), at(0.88, 1.0, [2.85, 3.5], SASH(1, 1)), at(2.5, 1.15, [0.35, 1.1], SASH(5, 1))],
      shell: {ridge: 14.9, depth: 14.4}, gable: {axis: 2.45, neckHalf: 0.82, shoulderY: g.y(12.45), footY: g.y(11.35), clawTopY: g.y(14.2), corniceY: g.y(14.65), corniceH: 0.15, corniceHalf: 0.98, apexY: g.y(15.35), crown: 'segment', hoist: g.y(14.7), bell: {feet: {kind: 'scroll', r: 0.24}, band: 0.16, crest: {kind: 'palmette', h: 0.45}, lights: [{s: 2.46, w: 1.1, y: g.p(11.45, 12.75), cols: 2, depth: 0.06, sill: C.stone}]}},
      extra: (t, f) => { longBand(t, f, 0, f.len, 1.3, 1.46, 0.1, C.stone); stoop(t, f.f, {t0: 0.1, t1: 1.45, top: 0.75, depth: 1.15, flights: [{t: 1.45, dir: 1, n: 4}], stone: C.hard, rail: C.iron}); anchors(t, f, [1.7, 3.25].flatMap(s => [5.8, 8.35].map((y): [number, number] => [s, g.y(y)])), C.iron); }});
  }
  { // ---- 400: the neck gable, white scrolls and a carved shell on top; the ground storey is one white wooden front
    const g = photoGrid(-0.5, up), c = [1.1, 2.76, 4.4], m = 2.76, L = 5.47;
    houses.push({k: 4, tag, at: line([7.89, -14.64], [8.57, -20.06]), wall: C.brown, pui: [g.y(4.55), C.stone],
      wins: [...cells(c, 1.12, [g.p(5.0, 7.4), g.p(8.4, 10.05)], SASH(1, 2, E)), ...cells([c[0], c[2]], 1.08, [g.p(11.0, 12.3)], SASH(2, 2, E)), at(m, 1.22, g.p(10.7, 12.3), SASH(2, 2, E)), at(1.05, 1.15, [1.4, 4.4], SASH(1, 2)), at(2.4, 1.15, [1.4, 4.4], SASH(1, 2)), at(4.45, 1.02, [0.95, 2.75], DOOR()), at(4.45, 1.02, [2.9, 4.4], SASH(1, 1)), at(2.35, 1.2, [0.35, 1.05], SASH(5, 1))],
      shell: {ridge: 15.8, depth: 14}, gable: {axis: m, neckHalf: 1.2, shoulderY: g.y(13.4), footY: g.y(12.75), clawTopY: g.y(15.4), corniceY: g.y(16.35), corniceH: 0.2, corniceHalf: 1.35, apexY: g.y(17.3), crown: 'segment', hoist: g.y(15.6), neck: {shell: true, scroll: 0.32, wingTop: 0.2, lights: [{s: m, w: 1.2, y: g.p(12.95, 14.35), cols: 2, rows: 2, depth: 0.06, sill: C.stone}]}},
      extra: (t, f) => { longBand(t, f, 0, L, g.y(4.1), g.y(4.38), 0.08, C.stone); longBand(t, f, 0, L, g.y(4.38), g.y(4.62), 0.3, C.stone); puiPosts(t, f, [[0.24, 0.3], [1.72, 0.16], [3.45, 0.66], [5.22, 0.3]], 1.15, g.y(4.1), C.stone, 0.12); longBand(t, f, 0, L, 1.12, 1.3, 0.12, C.hard); stoop(t, f.f, {t0: 3.75, t1: 5.15, top: 0.85, depth: 1.15, flights: [{t: 3.75, dir: -1, n: 4}], stone: C.hard, rail: C.iron}); }});
  }
  { // ---- 398: black, small panes everywhere, two white quatrefoils beside the attic window, a high white lijst on a row of blocks
    const g = photoGrid(-0.35, up), c = [0.93, 2.42, 4.0], L = 4.89, K = SASH(3, 4, E), foil = (q: number) => Array.from({length: 24}, (_, i): [number, number] => { const a = Math.PI * i / 12, r = q * (0.8 + 0.2 * Math.abs(Math.cos(2 * a))); return [r * Math.cos(a), r * Math.sin(a)]; });
    houses.push({k: 5, tag, at: line([8.57, -20.06], [9.19, -24.91]), wall: C.black, pui: [g.y(1.6), C.stone],
      wins: [...[g.p(1.7, 3.85), g.p(5.0, 6.8), g.p(7.75, 9.3)].flatMap(y => [at(c[0], 0.98, y, K), at(c[1], 1.2, y, K), at(c[2], 1.0, y, K)]), at(c[0], 0.98, g.p(10.25, 11.5), SASH(3, 3, E)), at(c[2], 0.98, g.p(10.25, 11.5), SASH(3, 3, E)), at(c[1], 1.2, g.p(9.95, 11.5), SASH(3, 4, E)), at(c[1], 1.2, g.p(12.05, 13.05), SASH(2, 2, E)), at(0.62, 0.8, [0.12, 1.75], DOOR()), at(1.95, 1.05, [0.15, 1.75], DOOR()), at(3.6, 1.0, [0.45, 1.7], SASH(3, 2))],
      shell: {ridge: 15.6, eaves: g.y(15.0), run: 4, depth: 13.6}, cornice: {y: [g.y(13.45), g.y(14.6), g.y(15.0)], proj: 0.5, dentils: 0.22},
      extra: (t, f) => { for (const s of [c[0] - 0.02, c[2]]) { poly(t, f.f, s, g.y(12.68), foil(0.45), 0.09, C.stone, 0); poly(t, f.f, s, g.y(12.68), foil(0.25), 0.04, C.dark, 0.09); } longBand(t, f, 0, L, g.y(1.42), g.y(1.62), 0.08, C.stone); slab(t, f.f, 2.42, g.y(14.9), 0.3, 0.45, 0.6, C.stone, -0.4); drawHoistBeam(t, f, 2.42, g.y(15.05), {c: C.stone, hookC: C.dark, reach: 0.8, hook: {}}); }});
  }
  { // ---- 396: black with white cross sashes, the door on the left, a plain white lijst with a dentil course, the hoist through it
    const g = photoGrid(-0.3, up), c = [0.92, 2.45, 3.98];
    houses.push({k: 6, tag, at: line([9.19, -24.91], [9.82, -29.82]), wall: C.black,
      wins: [...cells(c, 1.08, [g.p(3.65, 6.2), g.p(7.1, 9.1)], SASH(3, 4, E)), ...cells(c, 1.08, [g.p(10.05, 11.5)], SASH(3, 3, E)), ...cells(c.slice(1), 1.06, [[0.95, 3.0]], SASH(3, 4, E)), at(c[0], 0.98, [0.3, 2.35], DOOR()), at(c[0], 0.98, [2.45, 3.0], SASH(7, 1))],
      shell: {ridge: 15.1, eaves: g.y(13.6), run: 4, depth: 13}, cornice: {y: [g.y(12.05), g.y(13.15), g.y(13.6)], proj: 0.5, dentils: 0.2},
      extra: (t, f) => { slab(t, f.f, 2.42, g.y(13.55), 0.3, 0.75, 0.5, C.stone, -0.42); drawHoistBeam(t, f, 2.42, g.y(13.95), {c: C.stone, hookC: C.dark, reach: 0.8, hook: {}}); slab(t, f.f, c[0], 0, 1.3, 0.27, 0.45, C.hard, 0); anchors(t, f, [0.15, 1.68, 3.2, 4.8].flatMap(s => [3.3, 6.6].map((y): [number, number] => [s, g.y(y)])), C.iron); }});
  }
  { // ---- 392: 1890: brown brick with stone keys, a wooden oriel over the canal, double doors under a stone lintel, a dark mansard with a hoist dormer
    const g = photoGrid(-0.2, up), c = [1.42, 3.2, 4.95], L = 6.32, m = 3.2, K = SASH(2, 2, {frame: C.stone, edge: 0.09});
    houses.push({k: 7, tag, at: line([9.82, -29.82], [10.63, -36.09]), wall: C.brown, pui: [g.y(1.55), C.hard],
      wins: [...cells(c.slice(0, 2), 1.2, [g.p(2.1, 4.35)], K), ...cells([c[0], c[2]], 1.2, [g.p(5.5, 7.75)], K), ...cells(c, 1.2, [g.p(8.8, 10.9), g.p(12.15, 14.05)], K), ...cells([c[2] - 0.32, c[2] + 0.32], 0.5, [[1.05, 3.45]], DOOR(undefined)), ...cells([c[2] - 0.32, c[2] + 0.32], 0.5, [[4.0, 4.7]], SASH(1, 1)), ...cells(c.slice(0, 2), 1.15, [[0.45, 1.65]], SASH(5, 1))],
      shell: {ridge: g.y(17.35), eaves: g.y(15.85), run: 0.8, hip: {left: 0.7, right: 0.7}, depth: 13.4}, cornice: {y: [g.y(14.65), g.y(15.45), g.y(15.85)], proj: 0.5},
      extra: (t, f) => {
        keys(t, f, [c[0], c[2]], [4.4, 7.8].map(g.y)); keys(t, f, c, [10.95, 14.1].map(g.y)); longBand(t, f, 0.75, 2.15, g.y(4.85), g.y(5.15), 0.08, C.stone); longBand(t, f, 4.25, 5.65, g.y(4.85), g.y(5.15), 0.08, C.stone); for (const [a, z] of [[0, 0.75], [2.1, 2.52], [3.88, 4.0]]) longBand(t, f, a, z, g.y(3.4), g.y(3.6), 0.05, C.stone);
        oriel(t, f, m, 1.95, g.p(5.75, 7.95), 0.75, {wood: C.stone, frame: C.stone, dark: C.dark}, {breast: 0.75, n: 3, foot: 0.45}); for (const e of [-0.6, 0, 0.6]) slab(t, f.f, m + e, g.y(5.2), 0.4, 0.3, 0.05, C.dark, 0.75); longBand(t, f, m - 1.12, m + 1.12, g.y(8.12), g.y(8.4), 0.92, C.stone); windowRail(t, f, m, 1.7, g.y(8.45), 0.6, C.iron, {out: 0.7, bars: 10});
        slab(t, f.f, c[2], g.y(3.2), 1.75, 0.16, 0.18, C.stone, 0); slab(t, f.f, c[2], g.y(3.36), 1.95, 0.2, 0.32, C.stone, 0); slab(t, f.f, c[2], g.y(3.56), 0.16, 1.3, 0.16, C.stone, 0); for (const e of [-0.72, 0.72]) slab(t, f.f, c[2] + e, g.y(2.8), 0.2, 0.45, 0.22, C.stone, 0); longBand(t, f, 0, 4.1, g.y(1.42), g.y(1.6), 0.14, C.hard); longBand(t, f, 5.8, L, g.y(1.42), g.y(1.6), 0.14, C.hard);
        for (let k = 0; k < 4; k++) slab(t, f.f, c[2], 0, 1.4, 0.24 * (4 - k), 0.28 * (k + 1), C.hard, 0); dormer(t, f, m, 1.55, g.y(15.85), g.y(17.5), 1.7); poly(t, f.f, m, g.y(17.66), [[0.95, 0], [0.12, 0.42], [-0.12, 0.42], [-0.95, 0]], 0.5, C.stone, -0.35); slab(t, f.f, m, g.y(17.9), 0.22, 0.6, 0.5, C.stone, -0.2); drawHoistBeam(t, f, m, g.y(18.3), {c: C.stone, hookC: C.dark, reach: 0.9, hook: {}}); longBand(t, f, 0.7, L - 0.7, g.y(17.25), g.y(17.42), 0.1, C.stone);
        anchors(t, f, [0.42, 2.3, 4.08, 5.9].flatMap(s => [8.1, 11.35].map((y): [number, number] => [s, g.y(y)])), C.iron);
      }});
  }
  { // ---- 390: black, a carved white portal with a round-headed light, and on the carved lijst a crest of shells and scrolls that carries a globe
    const g = photoGrid(-0.15, up), c = [1.35, 3.25, 5.15], L = 6.31, m = 3.15, D = 1.35, r = 0.58, spring = g.y(3.95), arc = (q: number) => Array.from({length: 13}, (_, i): [number, number] => [q * Math.cos(Math.PI * i / 12), q * Math.sin(Math.PI * i / 12)]);
    houses.push({k: 8, tag, at: line([10.63, -36.09], [11.44, -42.35]), wall: C.black, pui: [g.y(1.9), C.hard],
      wins: [...cells(c.slice(1), 1.28, [g.p(2.05, 4.75)], SASH(2, 2, E)), at(c[0], 1.28, g.p(6.45, 8.3), SASH(2, 2, E)), ...cells(c.slice(1), 1.28, [g.p(5.9, 8.3)], SASH(2, 2, E)), ...cells(c, 1.28, [g.p(9.3, 10.8)], SASH(2, 2, E)), ...cells([c[0], c[2]], 1.28, [g.p(11.85, 13.2)], SASH(4, 3, E)), at(c[1], 1.28, g.p(11.6, 13.2), SASH(2, 2, E)), at(D, 1.12, [1.6, 3.9], DOOR()), ...cells(c.slice(1), 1.15, [[0.5, 1.7]], SASH(2, 2))],
      shell: {ridge: 16.6, eaves: g.y(15.3), run: 4, depth: 17}, cornice: {y: [g.y(14.15), g.y(15.0), g.y(15.35)], proj: 0.42},
      extra: (t, f) => {
        // the portal
        for (const e of [-1, 1]) { slab(t, f.f, D + e * 0.86, 1.5, 0.5, g.y(4.85) - 1.5, 0.16, C.stone, 0); slab(t, f.f, D + e * 0.86, g.y(3.65), 0.54, 0.16, 0.24, C.stone, 0); garland(t, f.f, D + e * 0.86, g.y(4.6), 0.7, 0.2, C.stone, 0.15); } poly(t, f.f, D, 0, [[-0.61, spring], ...arc(r).reverse().map(([x, y]): [number, number] => [x, y + spring]), [0.61, spring], [0.61, g.y(4.85)], [-0.61, g.y(4.85)]], 0.14, C.stone, 0); poly(t, f.f, D, spring, arc(r), 0.03, C.dark, 0); for (const a of [0.55, 1.05, 1.57, 2.09, 2.59]) poly(t, f.f, D, spring, [[-0.02 * Math.sin(a), 0.02 * Math.cos(a)], [0.02 * Math.sin(a), -0.02 * Math.cos(a)], [r * Math.cos(a) + 0.02 * Math.sin(a), r * Math.sin(a) - 0.02 * Math.cos(a)], [r * Math.cos(a) - 0.02 * Math.sin(a), r * Math.sin(a) + 0.02 * Math.cos(a)]], 0.03, C.stone, 0.03);
        slab(t, f.f, D, g.y(4.85), 2.35, 0.2, 0.26, C.stone, 0); slab(t, f.f, D, g.y(5.05), 2.55, 0.2, 0.42, C.stone, 0); cartouche(t, f.f, D, g.y(5.72), 1.15, 0.8, C.stone, 0.02); for (const e of [-1, 1] as const) { lumps(t, f.f, D + e * 0.78, g.y(5.6), 0.05, [[0, 0, 0.2, 0.8, 1.4, 0.8], [e * 0.1, 0.4, 0.13], [e * 0.22, -0.15, 0.17, 1.3, 0.7, 0.7]], C.stone); slab(t, f.f, D + e * 0.98, g.y(5.25), 0.4, 0.12, 0.3, C.stone, 0); }
        // the lijst's carving, the end blocks and the crest
        for (const e of [-1, 1] as const) { for (const [x, w] of [[0.75, 0.5], [1.35, 0.42], [1.95, 0.5], [2.5, 0.4]]) lumps(t, f.f, m + e * x, g.y(14.65), 0.05, [[0, 0, 0.17, w * 3.4, 1.2, 0.6], [e * 0.14, 0.12, 0.1], [-e * 0.14, -0.12, 0.1]], C.stone); slab(t, f.f, e < 0 ? 0.3 : L - 0.3, g.y(13.4), 0.52, 0.95, 0.2, C.stone, 0); volute(t, f.f, e < 0 ? 0.3 : L - 0.3, g.y(14.0), 0.2, e, C.stone, {out: 0.2, d: 0.08, back: 0.05}); }
        lumps(t, f.f, m, g.y(14.6), 0.05, [[0, 0, 0.36, 1, 1.05, 0.5], [0, 0.4, 0.2]], C.stone); const top: [number, number][] = [[3.05, 0], [3.0, 0.25], [2.5, 0.3], [2.0, 0.5], [1.65, 0.62], [1.4, 0.95], [1.05, 0.85], [0.8, 1.15], [0.42, 1.3], [0.36, 1.85]];
        poly(t, f.f, m, g.y(15.33), [...top, ...[...top].reverse().map(([x, y]): [number, number] => [-x, y])], 0.45, C.stone, -0.3); for (const e of [-1, 1] as const) { volute(t, f.f, m + e * 0.62, g.y(15.8), 0.34, e, C.stone, {out: 0.15, d: 0.1, back: 0.05}); volute(t, f.f, m + e * 1.35, g.y(15.62), 0.24, -e as -1 | 1, C.stone, {out: 0.15, d: 0.1, back: 0.05}); lumps(t, f.f, m + e * 2.0, g.y(15.6), 0.12, [[0, 0, 0.2, 2.2, 0.8, 0.6], [e * 0.55, -0.08, 0.14, 2, 0.8, 0.6]], C.stone); crest(t, f.f, m + e * 1.42, g.y(16.2), 0.5, 'vase', C.stone, -0.1); }
        lumps(t, f.f, m, g.y(16.0), 0.1, [[0, 0, 0.3, 1, 1.3, 0.6], [0, 0.5, 0.2, 1.3, 1, 0.6]], C.stone); lumps(t, f.f, m, g.y(17.4), -0.55, [[0, 0, 0.52]], C.dark, 14); slab(t, f.f, m, g.y(17.0), 0.5, 0.14, 0.5, C.stone, -0.36);
        longBand(t, f, 0, L, g.y(1.82), g.y(2.0), 0.1, C.hard); windowRail(t, f, c[1], 1.2, g.y(11.65), 0.75, C.iron, {out: 0.1, bars: 8}); stoop(t, f.f, {t0: 0.25, t1: 2.3, top: 1.5, depth: 1.25, flights: [{t: 2.3, dir: 1, n: 7}], stone: C.hard, rail: C.iron});
      }});
  }
  canalRow(b, source as unknown as RowSource, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
