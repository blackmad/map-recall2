import type {BuildingTools} from './cultural-builders';
import {poly, ringSlab, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, line, windowKinds} from './canal-monument-row-kit';
import {lumps, urn} from './canal-front-kit';
import {anchors, canalRow, clawLeaves, dome, leafDoor, photoGrid, rowParts, sweptEdge, weldCorners, windowRail, type CanalHouse, type HouseGable, type RowSource} from './canal-house';
import source from './singel-133-149-footprints.json';

/**
 * Singel 133 to 149, nine narrow fronts on the odd side. 133 brown with a corbel table and keystone heads; 135 a black neck gable between carved wings;
 * 137 tall and brown under a white attic with an arched light; 139 black with a round light and two blind roundels; 141 brown with a dentilled lijst; 143 black
 * with a hipped roof; 145 a brown neck gable with blue shutters; 147 a pointed brick gable of about 1890; 149 tall, black, with a broad studio window. Heights
 * and places off the boat of 22 January 2021 (TMX7316010203-001975_pano_0000_001460 to _001464), raised to the pavement house by house (0.35 to 0.85 m) as the
 * street cars of 2021 to 2025 read the lower storeys; 149 off the car of 27 March 2023 (TMX7316010203-003013_pano_0014_000041), lowered 0.3 m.
 */
const C = {brown: 'greyBrick', black: 'bronze', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', hard: 'concrete', iron: 'gold', glass: 'glass', door: 'blue', pale: 'pink'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.07}, S = {edge: 0.12, bar: 0.05};
type P2 = [number, number];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const src = source as unknown as RowSource, tag = 'w01-302';
/** 135 without the stoop the map draws as part of it: the steps are drawn as steps */
const raw = weldCorners({...src, nativeRings: src.nativeRings.map((r, k) => k === 7 ? [r[0], ...r.slice(8)] : r)}, 0.12), R = raw.nativeRings;
const P = [R[8][0], R[7][0], R[6][0], R[5][1], R[4][0], R[3][1], R[2][0], R[1][0], R[0][0], R[0][3]] as P2[], AT = P.slice(1).map((p, i) => line(P[i], p));
const house = (dy: number) => { const g = photoGrid(0, dy); return {g, ...rowParts(g.y, C)}; };
/** straight steps up to a door */
const steps = (t: BuildingTools, f: Parameters<typeof longBand>[1], s: number, w: number, top: number, out = 0.4) => { const n = Math.max(2, Math.round(top / 0.2)), h = top / n; for (let k = 0; k < n; k++) slab(t, f.f, s, h * k, w, h, out + (n - 1 - k) * 0.24, C.hard, 0); };

export function buildSingel133149(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  { // ---- 133
    const {g, sill, cap, cased} = house(0.35), F = AT[0], L = F.L, c = [1.1, 2.85, 4.55], w = 1.2, y: [number, number, number] = [g.y(14.1), g.y(15.05), g.y(15.55)];
    houses.push({k: 8, tag, at: F, wall: C.brown, pui: [2.9, C.hard],
      wins: [...cells(c.slice(1), w, [g.p(2.7, 4.8)], SASH(1, 1, {...S, bars: [1.45]}), 0.08), ...cells(c, w, [g.p(5.85, 8.1), g.p(9.1, 11.05)], SASH(1, 1, {...S, bars: [1.5]}), 0.08), ...cells(c, w, [g.p(11.95, 13.55)], SASH(1, 1, {...S, bars: [1.05]}), 0.08), ...cells([0.72, 1.48], 0.7, [[2.0, 4.5]], DOOR()), at(c[1], 1.15, [0.95, 2.15], SASH(2, 1, DF)), at(c[2], 1.15, [0.25, 2.15], DOOR())],
      shell: {ridge: g.y(16.2), eaves: y[2] - 0.05, run: 2.4, depth: 10.6}, cornice: {y, proj: 0.55, consoles: [0.2, L / 2, L - 0.2]},
      extra: (t, f) => {
        sill(t, f, c, w, [5.85, 9.1, 11.95]); cap(t, f, 0, L, 2.8); longBand(t, f, 0, L, 5.72, 5.84, 0.18, C.brown); for (let k = 0; k < 23; k++) slab(t, f.f, 0.15 + k * (L - 0.3) / 22, 5.5, 0.12, 0.24, 0.12, C.brown, 0); for (const s of c) lumps(t, f.f, s, 5.4, 0.06, [[0, 0.05, 0.14, 0.9, 1.2, 0.9], [0, -0.18, 0.1, 0.8, 1.2, 0.8]], C.stone);
        cased(t, f, [1.1], 1.55, [[2.0, 4.95]]); slab(t, f.f, 1.1, 4.95, 1.9, 0.16, 0.08, C.stone, 0); slab(t, f.f, 1.1, 2.0, 0.14, 2.95, 0.05, C.stone, 0); for (const s of [0.72, 1.48]) leafDoor(t, f, s, 0.7, [2.0, 4.2], C.door, 0.2); steps(t, f, 1.1, 1.9, 1.95); anchors(t, f, [0.22, 1.98, 3.7, L - 0.2].flatMap(s => [8.6, 11.55, 13.85].map((v): P2 => [s, g.y(v)])), C.iron); drawHoistBeam(t, f, L / 2, g.y(14.7), {c: C.stone, hookC: C.dark, hook: {}});
      }});
  }
  { // ---- 135: the carved neck gable
    const {g, sill, cap, doorcase} = house(0.35), F = AT[1], L = F.L, m = 2.5, c = [0.98, m, 4.02], w = 1.08;
    const gable: HouseGable = {axis: m, neckHalf: 1.0, shoulderY: g.y(14.75), footY: g.y(14.35), clawTopY: g.y(16.95), corniceY: g.y(17.0), corniceH: 0.2, corniceHalf: 1.22, apexY: g.y(18.05), crown: 'segment', hoist: g.y(16.35), neck: {scroll: 0.24, wingTop: 0.2, ledge: true, shell: true, crest: {kind: 'palmette', h: 0.3}, lights: [{s: m, w: 1.05, y: g.p(14.5, 15.65), cols: 2, rows: 1, depth: 0.06, sill: C.stone}]}};
    houses.push({k: 7, tag, at: F, wall: C.black, pui: [2.15, C.pale],
      wins: [...cells(c.slice(0, 2), w, [g.p(2.35, 5.65)], SASH(2, 1, {...S, bars: [1.75]})), ...cells(c, w, [g.p(6.7, 8.8), g.p(9.5, 11.5)], SASH(2, 2, S)), ...cells([c[0], c[2]], w, [g.p(12.35, 13.65)], SASH(2, 1, {...S, bars: [0.75]})), at(m, w, g.p(12.1, 13.65), SASH(2, 1, {...S, bars: [0.8]})), at(c[2], 0.95, [2.1, 5.5], DOOR()), ...cells(c.slice(0, 2), 1.0, [[0.6, 1.65]], SASH(2, 1, DF))],
      shell: {ridge: g.y(16.9), depth: 10.9}, gable,
      extra: (t, f) => { clawLeaves(t, f, gable, 5, C.stone); for (const s of [0.22, L - 0.22]) urn(t, f.f, s, g.y(14.85), 0.5, C.stone, -0.18); sill(t, f, c, w, [6.7, 9.5]); sill(t, f, [c[0], c[2]], w, [12.35]); sill(t, f, [m], w, [12.1]); cap(t, f, 0, 3.3, 2.05); doorcase(t, f, c[2], 0.8, 2.1, 4.4, 5.75, -1); slab(t, f.f, 1.75, g.y(6.15), 0.7, 0.26, 0.06, C.stone, 0); }});
  }
  { // ---- 137: the white attic
    const {g, sill, cap, cased} = house(0.7), F = AT[2], L = F.L, m = L / 2, c = [0.92, m, L - 0.92], w = 1.1, y: [number, number, number] = [g.y(14.95), g.y(16.55), g.y(16.95)], A = y[2];
    houses.push({k: 6, tag, at: F, wall: C.brown, pui: [2.0, C.pale],
      wins: [...cells(c.slice(1), 1.18, [g.p(1.5, 5.65)], SASH(1, 1, {...S, bars: [1.95]})), ...cells(c, w, [g.p(6.9, 9.05), g.p(9.8, 11.8)], SASH(2, 1, {...S, bars: [1.3]})), ...cells([c[0], c[2]], w, [g.p(12.75, 14.1)], SASH(2, 1, {...S, bars: [0.8]})), at(m, w, g.p(12.45, 14.1), SASH(2, 1, S)), at(c[0], 1.05, [1.55, 3.7], DOOR()), at(c[0], 1.05, [3.85, 6.3], SASH(2, 1, S)), ...cells(c.slice(1), 1.05, [[0.6, 1.45]], SASH(2, 1, DF))],
      shell: {ridge: A + 0.7, eaves: A - 0.05, run: 2, depth: 11.2}, cornice: {y, proj: 0.5, t: [0, m - 0.72]},
      extra: (t, f) => {
        const [y0, y1] = y; longBand(t, f, m + 0.72, L, y0, y0 + 0.14, 0.12, C.stone); longBand(t, f, m + 0.72, L, y0 + 0.14, y1, 0.06, C.stone); longBand(t, f, m + 0.72, L, y1, y1 + 0.16, 0.33, C.stone); longBand(t, f, m + 0.72, L, y1 + 0.16, A, 0.5, C.stone);
        slab(t, f.f, m, y0, 1.44, A - y0, 0.07, C.stone, 0); slab(t, f.f, m, y0 + 0.16, 0.92, 0.9, 0.05, C.glass, 0.07); poly(t, f.f, m, y0 + 1.06, dome(0.46, 0.46), 0.05, C.glass, 0.07); slab(t, f.f, m, y0 + 0.16, 0.05, 1.3, 0.04, C.stone, 0.12); slab(t, f.f, m, y0 + 1.04, 0.92, 0.05, 0.04, C.stone, 0.12); poly(t, f.f, m, y0 + 1.06, [...dome(0.64, 0.64), ...dome(0.46, 0.46).reverse()], 0.14, C.stone, 0.07);
        poly(t, f.f, m, A - 0.3, dome(1.05, 0.98), 0.9, C.stone, -0.82); poly(t, f.f, m, A - 0.3, [...dome(1.16, 1.08), ...dome(0.92, 0.84).reverse()], 1.32, C.stone, -0.84); slab(t, f.f, m, A + 0.36, 0.15, 0.17, 1.1, C.iron, 0.08);
        for (const s of [0.92, L - 0.92]) { slab(t, f.f, s, y0 + 0.5, 0.95, 0.6, 0.04, C.glass, 0.06); slab(t, f.f, s, y0 + 0.5, 0.05, 0.6, 0.03, C.stone, 0.1); } for (const s of [0.2, m - 0.8, m + 0.8, L - 0.2]) lumps(t, f.f, s, y0 - 0.02, 0.08, [[0, 0, 0.15, 0.8, 1.6, 0.9]], C.stone);
        sill(t, f, c, w, [6.9, 9.8]); sill(t, f, [c[0], c[2]], w, [12.75]); sill(t, f, [m], w, [12.45]); cap(t, f, 1.6, L, 1.95); leafDoor(t, f, c[0], 1.05, [1.55, 3.7], C.door, 0.22); cased(t, f, [c[0]], 1.05, [[1.55, 6.3]]); cased(t, f, c.slice(1), 1.18, [g.p(1.5, 5.65)]); steps(t, f, c[0], 1.4, 1.5);
      }});
  }
  { // ---- 139: a round light between blind roundels
    const {g, sill, cap} = house(0.7), F = AT[3], L = F.L, m = L / 2, c = [0.92, m, L - 0.92], w = 1.12, y: [number, number, number] = [g.y(13.0), g.y(14.0), g.y(14.4)];
    houses.push({k: 5, tag, at: F, wall: C.black, pui: [2.3, C.pale],
      wins: [...cells(c, w, [g.p(1.8, 4.3)], SASH(1, 1, {...S, bars: [1.65]})), ...cells(c, w, [g.p(5.5, 7.7)], SASH(1, 1, {...S, bars: [1.4]}), 0.08), ...cells(c, w, [g.p(8.95, 11.25)], SASH(1, 1, {...S, bars: [1.5]}), 0.08), at(c[0], 1.0, [0.15, 1.75], DOOR()), ...cells(c.slice(1), 1.1, [[0.2, 1.75]], SASH(2, 1, DF))],
      shell: {ridge: g.y(14.9), eaves: y[2] - 0.05, run: 2, depth: 10.8}, cornice: {y, proj: 0.6, dentils: 0.38},
      extra: (t, f) => { sill(t, f, c, w, [5.5, 8.95]); cap(t, f, 0, L, 2.2); for (const s of [c[0], c[2]]) { ringSlab(t, f.f, s, g.y(12.25), 0.27, 0.34, 0.03, C.black, 0, 14); poly(t, f.f, s, g.y(12.25), Array.from({length: 14}, (_, i): P2 => [0.26 * Math.cos(Math.PI * i / 7), 0.26 * Math.sin(Math.PI * i / 7)]), 0.045, C.dark, 0); } poly(t, f.f, m, g.y(12.3), Array.from({length: 14}, (_, i): P2 => [0.2 * Math.cos(Math.PI * i / 7), 0.2 * Math.sin(Math.PI * i / 7)]), 0.03, C.glass, 0.02); ringSlab(t, f.f, m, g.y(12.3), 0.17, 0.32, 0.08, C.stone, 0, 14); for (const [a, h] of [[0.36, 0.05], [0.05, 0.36]] as P2[]) slab(t, f.f, m, g.y(12.3) - h / 2, a, h, 0.03, C.stone, 0.055); drawHoistBeam(t, f, m, g.y(13.6), {c: C.stone, hookC: C.dark, hook: {}}); anchors(t, f, [0.2, 1.65, L - 1.65, L - 0.2].map((s): P2 => [s, g.y(8.3)]), C.iron); leafDoor(t, f, c[0], 1.0, [0.15, 1.75], C.door, 0.22); }});
  }
  { // ---- 141: a dentilled lijst with a hatch
    const {g, sill, cased} = house(0.7), F = AT[4], L = F.L, m = L / 2, c = [0.95, m, L - 0.9], w = 1.1, y: [number, number, number] = [g.y(12.85), g.y(13.75), g.y(14.1)];
    houses.push({k: 4, tag, at: F, wall: C.brown,
      wins: [...cells(c.slice(1), w, [g.p(1.45, 4.2)], SASH(3, 1, {...DF, bars: [2.0], bar: 0.04})), at(c[0], 1.05, [1.55, 4.15], DOOR()), at(c[0], 1.05, [4.28, 4.92], SASH(1, 1, S)), ...cells(c, w, [g.p(5.05, 7.2)], SASH(2, 1, {...DF, bars: [1.35]})), ...cells(c, w, [g.p(8.1, 9.75), g.p(10.55, 12.05)], SASH(1, 1, {...S, bars: [0.95]})), ...cells(c.slice(1), 1.0, [[0.4, 1.75]], SASH(2, 1, DF))],
      shell: {ridge: g.y(14.9), eaves: y[2] - 0.05, run: 2, depth: 11}, cornice: {y, proj: 0.55, dentils: 0.3},
      extra: (t, f) => { slab(t, f.f, m, g.y(13.1), 0.78, 0.34, 0.05, C.dark, 0.06); sill(t, f, c, w, [5.05, 8.1, 10.55]); cased(t, f, c, w, [g.p(5.05, 7.2)]); cased(t, f, c.slice(1), w, [g.p(1.45, 4.2)]); longBand(t, f, 1.6, L, 1.95, 2.1, 0.14, C.stone); leafDoor(t, f, c[0], 1.05, [1.55, 4.15], C.door, 0.22); cased(t, f, [c[0]], 1.05, [[1.55, 4.92]]); steps(t, f, c[0], 1.35, 1.5); slab(t, f.f, 1.72, 4.7, 0.22, 0.5, 0.26, C.iron, 0.08); anchors(t, f, [0.2, 1.68, 3.05, L - 0.15].flatMap(s => [7.6, 10.1].map((v): P2 => [s, g.y(v)])), C.iron); }});
  }
  { // ---- 143: hipped roof and a chimney
    const {g, sill, cap} = house(0.85), F = AT[5], L = F.L, c = [1.05, 2.78], w = 1.18, y: [number, number, number] = [g.y(13.95), g.y(14.85), g.y(15.25)];
    houses.push({k: 3, tag, at: F, wall: C.black, pui: [3.3, C.hard],
      wins: [...cells(c, w, [g.p(2.5, 5.15), g.p(5.95, 8.2)], SASH(2, 1, {...S, bars: [1.65]})), ...cells(c, w, [g.p(8.95, 10.95), g.p(11.8, 13.45)], SASH(2, 2, S)), at(1.05, 1.4, [0.8, 2.5], SASH(1, 1, S)), at(2.95, 1.1, [0.15, 2.5], DOOR())],
      shell: {ridge: g.y(16.7), eaves: y[2] - 0.05, run: 2.6, depth: 10.6}, cornice: {y, proj: 0.5},
      extra: (t, f) => { sill(t, f, c, w, [5.95, 8.95, 11.8]); cap(t, f, 0, L, 3.15); leafDoor(t, f, 2.95, 1.1, [0.15, 2.5], C.hard, 0.22); slab(t, f.f, 0.35, y[2] - 0.1, 0.5, 1.5, 0.5, C.brown, -1.3); slab(t, f.f, 0.35, y[2] + 1.4, 0.6, 0.1, 0.6, C.hard, -1.35); }});
  }
  { // ---- 145: neck gable, shutters
    const {g, sill, cased} = house(0.8), F = AT[6], L = F.L, m = L / 2, c = [1.02, 2.88], w = 1.28, side: P2[] = [[1.92, g.y(12.5)], [1.6, g.y(12.58)], [1.25, g.y(12.85)], [1.0, g.y(13.3)], [0.88, g.y(13.9)], [0.9, g.y(14.45)], [0.98, g.y(14.75)]];
    houses.push({k: 2, tag, at: F, wall: C.brown,
      wins: [...cells(c, w, [g.p(6.3, 8.15)], SASH(3, 1, {...S, bars: [1.2]})), ...cells([0.62, 3.29], 0.82, [g.p(9.4, 10.45)], SASH(3, 2, S)), at(m, 1.12, g.p(8.95, 10.45), SASH(2, 3, S)), at(1.02, 1.28, [2.4, 5.95], SASH(4, 5, DF)), at(2.9, 0.98, [1.75, 3.9], DOOR()), at(2.9, 0.98, [4.05, 5.9], SASH(2, 1, S)), at(1.05, 0.95, [0.15, 1.95], DOOR())],
      shell: {ridge: g.y(14.1), depth: 11.4},
      gable: {axis: m, neckHalf: 0.9, shoulderY: g.y(12.5), footY: g.y(11.25), clawTopY: g.y(14.6), corniceY: g.y(14.8), corniceH: 0.1, corniceHalf: 1.0, apexY: g.y(15.0), crown: 'segment', step: {swept: true, coping: 0.1, steps: side, lights: [{s: m, w: 1.0, y: g.p(11.45, 12.65)}]}},
      extra: (t, f) => {
        for (const e of [-1, 1]) for (let k = 0; k < side.length - 1; k++) { const [x, v] = side[k], [u, z] = side[k + 1], q: P2[] = [[e * (x - 0.05), v - 0.12], [e * (x + 0.05), v + 0.06], [e * (u + 0.12), z + 0.03], [e * (u - 0.08), z]]; poly(t, f.f, m, 0, e > 0 ? q : q.reverse(), 0.55, C.stone, -0.46); }
        slab(t, f.f, m, g.y(14.8), 2.12, 0.18, 0.66, C.stone, -0.46); lumps(t, f.f, m, g.y(15.06), -0.05, [[0, 0, 0.17, 1.5, 0.9, 0.8], [-0.3, -0.03, 0.12, 1, 0.8, 0.8], [0.3, -0.03, 0.12, 1, 0.8, 0.8]], C.stone); for (const s of [0.24, L - 0.24]) { slab(t, f.f, s, g.y(12.5), 0.42, 0.3, 0.4, C.stone, -0.32); urn(t, f.f, s, g.y(12.8), 0.6, C.stone, -0.12); }
        slab(t, f.f, m, g.y(11.53), 0.84, 1.05, 0.04, C.glass, 0.11); slab(t, f.f, m, g.y(12.1), 0.84, 0.05, 0.04, C.stone, 0.15); for (const e of [-1, 1]) slab(t, f.f, m + e * 0.72, g.y(11.5), 0.36, 1.1, 0.05, C.door, 0.01); lumps(t, f.f, m, g.y(13.75), 0.04, [[0, 0, 0.15, 0.9, 1.3, 0.7]], C.stone); drawHoistBeam(t, f, m, g.y(14.1), {c: C.stone, hookC: C.dark, hook: {}});
        sill(t, f, c, w, [6.3]); sill(t, f, [0.62, 3.29], 0.82, [9.4]); sill(t, f, [m], 1.12, [8.95, 11.45]); cased(t, f, [1.02], 1.28, [[2.4, 5.95]]); slab(t, f.f, 1.02, 5.95, 1.55, 0.14, 0.08, C.stone, 0); longBand(t, f, 0, 2.2, 2.15, 2.32, 0.14, C.stone); cased(t, f, [2.9], 0.98, [[1.75, 5.9]]); leafDoor(t, f, 2.9, 0.98, [1.75, 3.9], C.door, 0.22); leafDoor(t, f, 1.05, 0.95, [0.15, 1.95], C.door, 0.22); steps(t, f, 2.9, 1.35, 1.7);
      }});
  }
  { // ---- 147: the pointed brick gable
    const {g, sill} = house(0.85), F = AT[7], L = F.L, m = 2.08, c = [1.2, 2.96], w = 1.15, side: P2[] = [[1.98, g.y(13.15)], [1.72, g.y(13.2)], [0.42, g.y(15.75)], [0.42, g.y(16.25)]];
    houses.push({k: 1, tag, at: F, wall: C.brown,
      wins: [...cells(c, w, [g.p(2.35, 4.45)], SASH(1, 1, {...S, bars: [1.45]})), ...cells(c, w, [g.p(5.85, 7.65), g.p(8.65, 10.3)], SASH(1, 1, {...S, bars: [1.2]}), 0.1), at(0.98, 0.8, [0.1, 2.05], DOOR()), at(2.95, 1.7, [0.4, 2.0], SASH(2, 1, S))],
      shell: {ridge: g.y(15.6), depth: 10.9},
      gable: {axis: m, neckHalf: 0.42, shoulderY: g.y(13.15), footY: g.y(11.85), clawTopY: g.y(16.1), corniceY: g.y(16.25), corniceH: 0.1, corniceHalf: 0.5, apexY: g.y(16.7), crown: 'segment', step: {swept: true, coping: 0.08, steps: side, lights: [{s: m, w: 0.98, y: g.p(12.0, 13.25)}]}},
      extra: (t, f) => {
        for (const e of [-1, 1]) { const q: P2[] = [[e * 1.72, g.y(13.2)], [e * 1.84, g.y(13.26)], [e * 0.54, g.y(15.83)], [e * 0.42, g.y(15.75)]]; poly(t, f.f, m, 0, e > 0 ? q : q.reverse(), 0.55, C.brown, -0.46); slab(t, f.f, m + e * 1.84, g.y(12.95), 0.3, 0.34, 0.5, C.brown, -0.4); } slab(t, f.f, m, g.y(16.32), 0.42, 0.42, 0.44, C.brown, -0.44);
        slab(t, f.f, m, g.y(12.08), 0.82, 1.1, 0.04, C.glass, 0.11); slab(t, f.f, m, g.y(12.08), 0.05, 1.1, 0.04, C.stone, 0.15); slab(t, f.f, m, g.y(12.75), 0.82, 0.05, 0.04, C.stone, 0.15); poly(t, f.f, m, g.y(13.35), [...dome(0.72, 0.72), ...dome(0.54, 0.54).reverse()], 0.14, C.brown, 0); lumps(t, f.f, m, g.y(13.55), 0.02, [[0, 0, 0.16, 1.2, 0.9, 0.6]], C.stone); drawHoistBeam(t, f, m, g.y(14.6), {c: C.dark, hookC: C.dark, hook: {}, hood: {}});
        // the wide arch over the second floor, the sunk wall under it, carved fields over the ground floor
        poly(t, f.f, m, g.y(10.75), [...dome(1.85, 0.72, 16), ...dome(1.68, 0.56, 16).reverse()], 0.16, C.brown, 0); for (const s of [0.16, L - 0.16]) slab(t, f.f, s, 2.4, 0.3, g.y(10.8) - 2.4, 0.14, C.brown, 0);
        for (const s of c) { poly(t, f.f, s, g.y(4.62), dome(0.56, 0.52), 0.03, C.hard, 0); poly(t, f.f, s, g.y(4.6), [...dome(0.72, 0.66), ...dome(0.57, 0.53).reverse()], 0.1, C.brown, 0); lumps(t, f.f, s, g.y(4.85), 0.03, [[0, 0, 0.17, 1, 1, 0.5], [-0.26, -0.08, 0.1, 1, 1, 0.5], [0.26, -0.08, 0.1, 1, 1, 0.5]], C.stone); slab(t, f.f, s, g.y(4.5), w + 0.12, 0.1, 0.1, C.stone, 0); }
        lumps(t, f.f, m, g.y(4.85), 0.05, [[0, 0, 0.12, 0.8, 1.6, 0.8]], C.iron); sill(t, f, c, w, [2.35, 5.85, 8.65]); longBand(t, f, 0, L, 2.3, 2.5, 0.16, C.brown); leafDoor(t, f, 0.98, 0.8, [0.1, 2.05], C.door, 0.22); for (const v of [0.42, 0.55, 0.68]) slab(t, f.f, 2.95, v, 1.7, 0.03, 0.03, C.iron, 0.12);
      }});
  }
  { // ---- 149: tall and black, the studio window
    const {g, sill, cap} = house(-0.3), F = AT[8], L = F.L, m = L / 2, c = [0.95, 2.78], w = 1.2, side: P2[] = [[1.95, g.y(17.6)], [0.05, g.y(18.4)]];
    houses.push({k: 0, tag, at: F, wall: C.black, pui: [3.55, C.pale],
      wins: [...cells(c, w, [g.p(3.8, 6.2), g.p(7.15, 9.65), g.p(10.6, 12.7)], SASH(2, 1, {...S, bars: [1.65]})), at(m - 0.1, 2.95, g.p(13.6, 15.45), SASH(4, 1, {...S, bars: [0.55]})), at(0.98, 1.15, [0.7, 2.5], SASH(1, 1, {...S, bars: [1.1]})), at(2.8, 1.1, [0.15, 2.45], DOOR())],
      shell: {ridge: g.y(18.0), depth: 11.5},
      gable: {axis: m, neckHalf: 0.05, shoulderY: g.y(17.6), footY: g.y(16.45), clawTopY: g.y(18.3), corniceY: g.y(18.4), corniceH: 0.1, corniceHalf: 0.1, apexY: g.y(18.5), crown: 'segment', step: {swept: true, coping: 0.05, steps: side, lights: [{s: m, w: 0.62, y: g.p(16.6, 17.6)}]}},
      extra: (t, f) => {
        for (const e of [-1, 1]) { const q: P2[] = [[e * 1.97, g.y(17.5)], [e * 1.97, g.y(17.66)], [0, g.y(18.5)], [0, g.y(18.32)]]; poly(t, f.f, m, 0, e > 0 ? q : q.reverse(), 0.76, C.stone, -0.52); } slab(t, f.f, m, g.y(16.67), 0.48, 0.86, 0.04, C.glass, 0.11); slab(t, f.f, m, g.y(17.2), 0.48, 0.05, 0.04, C.stone, 0.15);
        drawHoistBeam(t, f, m, g.y(18.05), {c: C.stone, hookC: C.dark, hook: {}}); sill(t, f, c, w, [7.15, 10.6]); sill(t, f, [m - 0.1], 2.95, [13.6]); cap(t, f, 0, L, 3.4); for (const s of [0.15, 1.85, L - 0.15]) { slab(t, f.f, s, 2.9, 0.28, 0.75, 0.16, C.pale, 0); } longBand(t, f, 0, L, 2.68, 2.8, 0.1, C.pale); for (const s of [0.95, 2.8]) poly(t, f.f, s, 3.0, [[0.5, 0], [0.3, 0.2], [-0.3, 0.2], [-0.5, 0]], 0.03, C.hard, 0); leafDoor(t, f, 2.8, 1.1, [0.15, 2.45], C.door, 0.22); windowRail(t, f, 0.98, 1.4, 0.6, 0.5, C.iron, {out: 0.3, bars: 8}); anchors(t, f, [0.15, 1.86, L - 0.15].flatMap(s => [6.7, 10.1, 13.15].map((v): P2 => [s, g.y(v)])), C.iron); slab(t, f.f, 3.6, 2.9, 0.2, 0.5, 0.26, C.iron, 0.2);
      }});
  }
  canalRow(b, raw, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
