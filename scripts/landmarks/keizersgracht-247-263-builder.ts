import type {BuildingTools} from './cultural-builders';
import {letters, poly, ringSlab, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {longBand, type Win} from './hand-block-kit';
import {cells, faceWindow, line, windowKinds} from './canal-monument-row-kit';
import {clipRing, lumps, stoop, urn} from './canal-front-kit';
import {canalRow, dome, doorSteps, leafDoor, onOnePlane, photoGrid, puiPosts, windowRail, type CanalHouse, type RowSource} from './canal-house';
import source from './keizersgracht-247-263-footprints.json';

/**
 * Keizersgracht 247 to 263, nine fronts. 247 a neck gable between carved wings, 249 its broad neighbour in one outline on the map; 251 with SI DEUS PRO
 * NOBIS QUIS CONTRA NOS on its frieze; 253 near black with two tall white cross windows a storey over a stone ground floor; 255 brown; 257 near black with
 * round-headed windows under orange tiles; 259 brown with a tall white dormer; 261 and 263 broad fronts, 261 with an attic over its lijst, 263 with a
 * scrolled crown. Places and heights off the boat of 22 January 2021 (TMX7316010203-001975_pano_0000_000193 to _000198), raised 0.75 m to the pavement;
 * party lines and doors checked on the car across the water of 20 March 2023 (TMX7316010203-003006_pano_0000_000195) and street cars of 2016 to 2023.
 */
const C = {black: 'bronze', brown: 'greyBrick', taupe: 'red', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', pan: 'pink', hard: 'concrete', iron: 'gold', glass: 'glass', door: 'blue'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.07}, S = {edge: 0.12, bar: 0.05};
type P2 = [number, number];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w02-273', raw = source as unknown as RowSource, R = raw.nativeRings, g = photoGrid(0, 0.75);
/** the party lines on the front, from 247's left end */
const P = [R[7][6], R[7][15], R[5][2], R[4][10], R[3][9], R[2][1], R[1][4], R[0][9], R[0][13]] as P2[], AT = P.slice(1).map((p, i) => line(P[i], p)), CUT = 5.12;
const flat = onOnePlane(raw, AT.map((l, i) => ({k: 7 - i, at: l, tol: 1.5}))), both = AT[0];
/** 247 and 249 are one outline, cut in two at the party line: outline 7 is 247, 8 is 249 */
const past = (p: number[]) => (p[0] - both.A[0]) * both.U[0] + (p[1] - both.A[1]) * both.U[1] - CUT, own = flat.surfaces.filter((_, i) => flat.surfacePand[i] === 7);
const rows: RowSource = {nativeRings: [...flat.nativeRings.slice(0, 7), clipRing(flat.nativeRings[7], p => -past(p)), clipRing(flat.nativeRings[7], past)], surfaces: [...flat.surfaces, ...own], surfacePand: [...flat.surfacePand, ...own.map(() => 8)]};
const mid: P2 = [both.A[0] + both.U[0] * CUT, both.A[1] + both.U[1] * CUT];

export function buildKeizersgracht247263(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  const sill = (t: BuildingTools, f: FR, c: number[], w: number, ys: number[], col: Col = C.stone) => { for (const y of ys) for (const s of c) slab(t, f.f, s, g.y(y) - 0.13, w + 0.14, 0.12, 0.12, col, 0); };
  const cap = (t: BuildingTools, f: FR, a: number, z: number, y: number) => longBand(t, f, a, z, y, y + 0.18, 0.12, C.hard);
  /** white casings round dark sashes, as on 255 to 261 */
  const cased = (t: BuildingTools, f: FR, c: number[], w: number, ys: P2[]) => { for (const [a, z] of ys) for (const s of c) for (const e of [-1, 1]) slab(t, f.f, s + e * (w / 2 + 0.06), a, 0.12, z - a, 0.06, C.stone, 0); };
  /** a door in its white case: posts, frieze and lid from `foot` to `top`, the leaf and its light */
  const doorcase = (t: BuildingTools, f: FR, s: number, w: number, foot: number, leaf: number, top: number, side: -1 | 1) => {
    puiPosts(t, f, [[s - w / 2 - 0.26, 0.42], [s + w / 2 + 0.26, 0.42]], foot - 0.05, top, C.stone, 0.2); slab(t, f.f, s, top, w + 1.0, 0.32, 0.24, C.stone, 0); slab(t, f.f, s, top + 0.32, w + 1.3, 0.16, 0.46, C.stone, 0);
    slab(t, f.f, s, leaf, w + 0.1, 0.18, 0.08, C.stone, 0); leafDoor(t, f, s, w, [foot, leaf], C.door); doorSteps(t, f, s, w + 0.5, foot - 0.05, side, C);
  };
  { // ---- 247: the neck gable
    const F = line(P[0], mid), c = [1.05, 2.6, 4.15], w = 1.14, m = 2.6;
    houses.push({k: 7, tag, at: F, wall: C.black, pui: [1.75, C.hard],
      wins: [...cells(c, w, [g.p(5.95, 8.2)], SASH(1, 1, {...S, bars: [1.45]})), ...cells(c, w, [g.p(9.25, 10.8)], SASH(2, 1, S)), ...cells([c[0], c[2]], w, [g.p(11.65, 12.95)], SASH(1, 1, S)), at(m, w, g.p(11.5, 12.95), SASH(2, 1, S)), ...cells(c.slice(1), w, [[2.1, 5.4]], SASH(1, 1, {...S, bars: [2.0]})), at(c[0], 1.05, [1.95, 3.85], DOOR()), at(c[0], 1.05, [4.05, 5.4], SASH(1, 1, S)), ...cells(c.slice(1), 0.95, [[0.6, 1.5]], SASH(3, 1, DF))],
      shell: {ridge: g.y(15.8), depth: 11.6},
      gable: {axis: m, neckHalf: 1.12, shoulderY: g.y(13.6), footY: g.y(13.35), clawTopY: g.y(15.7), corniceY: g.y(15.8), corniceH: 0.2, corniceHalf: 1.32, apexY: g.y(16.7), crown: 'segment', hoist: g.y(15.45), neck: {shell: true, scroll: 0.42, wingTop: 0.24, ledge: true, lights: [{s: m, w: 1.1, y: g.p(13.72, 14.75), cols: 2, rows: 1, depth: 0.06, sill: C.stone}]}},
      extra: (t, f) => { sill(t, f, c, w, [5.95, 9.25]); sill(t, f, [c[0], c[2]], w, [11.65]); cap(t, f, 1.7, CUT, 1.7); urn(t, f.f, m, g.y(16.7), 0.8, C.stone, -0.15); leafDoor(t, f, c[0], 1.05, [1.95, 3.85], C.door); doorSteps(t, f, c[0], 1.05, 1.9, 1, C); }});
  }
  { // ---- 249: broad, a white doorcase
    const F = line(mid, P[1]), L = F.L, c = [1.35, 3.7, 6.05], w = 1.34, y: [number, number, number] = [g.y(13.95), g.y(15.15), g.y(15.7)];
    houses.push({k: 8, tag, at: F, wall: C.black, pui: [1.75, C.hard],
      wins: [...cells(c, w, [g.p(5.85, 8.25)], SASH(2, 1, {...S, bars: [1.5]})), ...cells(c, w, [g.p(9.25, 10.9)], SASH(2, 1, {...S, bars: [1.0]})), ...cells(c, w, [g.p(11.5, 13.2)], SASH(2, 1, {...S, bars: [1.05]})), ...cells(c.slice(1), 1.3, [[2.1, 5.4]], SASH(2, 1, {...S, bars: [2.15]})), at(c[0], 1.0, [1.95, 3.9], DOOR()), at(c[0], 1.0, [4.1, 5.35], SASH(1, 1, S)), ...cells(c.slice(1), 1.2, [[0.6, 1.5]], SASH(2, 1, DF))],
      shell: {ridge: 17.1, eaves: y[2] - 0.05, run: 3, depth: 11.4}, cornice: {y, proj: 0.5},
      extra: (t, f) => { sill(t, f, c, w, [5.85, 9.25, 11.5]); windowRail(t, f, c[1], w, g.y(5.9), 0.9, C.iron, {out: 0.12}); cap(t, f, 2.4, L, 1.7); doorcase(t, f, c[0], 1.0, 1.95, 3.9, 5.4, 1); faceWindow(t, f, c[1], y[0] + 0.45, 1.0, 0.5, 0.06, {frame: C.stone, dark: C.glass}); }});
  }
  { // ---- 251: the frieze with its motto
    const F = AT[1], L = F.L, c = [0.98, 2.57, 4.16], w = 1.1, y: [number, number, number] = [g.y(14.1), g.y(15.2), g.y(15.7)];
    houses.push({k: 6, tag, at: F, wall: C.black, pui: [1.75, C.hard],
      wins: [...cells(c, w, [g.p(5.95, 8.25)], SASH(1, 1, {...S, bars: [1.5]})), ...cells(c, w, [g.p(9.4, 10.9)], SASH(2, 1, S)), ...cells([c[0], c[2]], w, [g.p(12.0, 13.5)], SASH(2, 1, {...S, bars: [0.95]})), at(c[1], w, g.p(11.8, 13.5), SASH(1, 1, S)), ...cells(c.slice(0, 2), w, [[2.1, 5.35]], SASH(1, 1, {...S, bars: [2.0]})), at(c[2], 1.05, [1.6, 3.6], DOOR()), at(c[2], 1.05, [3.8, 5.35], SASH(1, 1, S)), ...cells(c.slice(0, 2), 0.95, [[0.5, 1.45]], SASH(3, 1, DF))],
      shell: {ridge: 17.8, eaves: y[2] - 0.05, run: 2.6, depth: 11.7}, cornice: {y, proj: 0.5, dentils: 0.3},
      extra: (t, f) => { sill(t, f, c, w, [5.95, 9.4]); sill(t, f, [c[0], c[2]], w, [12.0]); letters(t, f.f, 'SI DEUS PRO NOBIS QUIS CONTRA NOS', L / 2, y[0] + 0.32, 0.07, 0.023, 0.02, C.iron); cap(t, f, 0, 3.4, 1.7); leafDoor(t, f, c[2], 1.05, [1.6, 3.6], C.door); slab(t, f.f, c[2], 3.6, 1.2, 0.2, 0.1, C.stone, 0); doorSteps(t, f, c[2], 1.05, 1.55, -1, C); slab(t, f.f, c[1] + 0.1, y[2] + 0.1, 0.3, 0.6, 0.6, C.stone, -0.4); for (const e of [0.14, L - 0.14]) slab(t, f.f, e, y[2], 0.24, 1.05, 1.1, C.stone, -1.3); }});
  }
  { // ---- 253: two tall white cross windows a storey
    const F = AT[2], L = F.L, c = [1.62, 4.05], w = 1.56, y: [number, number, number] = [g.y(16.25), g.y(17.15), g.y(17.7)], W = {edge: 0.14, bar: 0.13};
    houses.push({k: 5, tag, at: F, wall: C.black, pui: [3.45, C.hard],
      wins: [...cells(c, w, [g.p(2.9, 6.05)], SASH(2, 1, {...W, bars: [1.95]})), ...cells(c, w, [g.p(7.15, 10.1)], SASH(2, 1, {...W, bars: [0.98, 1.95]})), ...cells(c, w, [g.p(11.15, 13.05)], SASH(2, 2, W)), ...cells(c, w, [g.p(14.35, 15.85)], SASH(4, 1, {edge: 0.13, bar: 0.05, bars: [0.85]})), at(1.4, 1.45, [1.15, 2.95], SASH(2, 1, DF)), at(3.75, 1.15, [0.2, 2.35], DOOR()), at(3.75, 1.15, [2.5, 2.95], SASH(1, 1, S)), at(5.0, 0.45, [1.15, 2.95], SASH(1, 1, DF))],
      shell: {ridge: y[2] + 0.1, eaves: y[2] - 0.05, run: 0.5, depth: 11.3}, cornice: {y, proj: 0.6, consoles: Array.from({length: 9}, (_, i) => 0.3 + (L - 0.6) * i / 8)},
      extra: (t, f) => { sill(t, f, c, w, [7.15, 11.15, 14.35]); longBand(t, f, 0, L, 3.35, 3.55, 0.16, C.hard); for (const v of [0.75, 1.35, 1.95]) longBand(t, f, 0, 0.6, v, v + 0.03, 0.03, C.iron); for (let i = 0; i < 6; i++) slab(t, f.f, 0.8 + 0.24 * i, 1.15, 0.03, 1.8, 0.03, C.iron, 0.02); leafDoor(t, f, 3.75, 1.15, [0.2, 2.35], C.iron); for (const e of [-1, 1]) slab(t, f.f, 3.75 + e * 0.66, 0.1, 0.14, 2.95, 0.07, C.stone, 0); slab(t, f.f, 2.1, y[2], 0.24, 0.5, 0.4, C.stone, 0); }});
  }
  { // ---- 255: brown, rosettes and a light in the frieze
    const F = AT[3], L = F.L, c = [1.12, 3.0, 4.88], w = 1.26, y: [number, number, number] = [g.y(15.75), g.y(17.0), g.y(17.6)];
    houses.push({k: 4, tag, at: F, wall: C.brown, pui: [2.6, C.hard],
      wins: [...cells(c, w, [g.p(6.15, 8.5)], SASH(2, 1, {...DF, bars: [1.5]})), ...cells(c, w, [g.p(9.65, 11.6)], SASH(2, 1, {...DF, bars: [1.2]})), ...cells([c[0], c[2]], w, [g.p(12.85, 14.95)], SASH(2, 1, {...S, bars: [1.3]})), at(c[1], w, g.p(12.6, 14.95), SASH(2, 1, {...S, bars: [1.5]})), ...cells(c.slice(1), w, [g.p(2.1, 5.1)], SASH(3, 1, {...DF, bars: [1.7]})), at(c[0], 1.1, [2.3, 4.2], DOOR()), at(c[0], 1.1, [4.4, 5.85], SASH(1, 1, S)), ...cells(c.slice(1), 1.1, [[1.05, 2.15]], SASH(5, 1, DF))],
      shell: {ridge: 20.0, eaves: y[2] - 0.05, run: 3, depth: 11.6}, cornice: {y, proj: 0.55, dentils: 0.28},
      extra: (t, f) => { cased(t, f, c, w, [g.p(6.15, 8.5), g.p(9.65, 11.6)]); cased(t, f, c.slice(1), w, [g.p(2.1, 5.1)]); sill(t, f, c, w, [6.15, 9.65]); sill(t, f, [c[0], c[2]], w, [12.85]); faceWindow(t, f, c[1], y[0] + 0.3, 1.15, 0.45, 0.06, {frame: C.stone, dark: C.glass}); for (const e of [-1, 1]) { ringSlab(t, f.f, c[1] + e * 1.35, y[0] + 0.6, 0.1, 0.24, 0.06, C.stone, 0.06, 10); lumps(t, f.f, c[1] + e * 1.35, y[0] + 0.6, 0.06, [[0, 0, 0.1, 1, 1, 0.6]], C.stone); }
        cap(t, f, 1.95, L, 2.55); leafDoor(t, f, c[0], 1.1, [2.3, 4.2], C.door); slab(t, f.f, c[0], 4.2, 1.25, 0.2, 0.1, C.stone, 0); doorSteps(t, f, c[0], 1.1, 2.25, 1, C); slab(t, f.f, c[1] - 0.4, y[2] + 0.35, 0.36, 0.55, 0.9, C.stone, -0.7); }});
  }
  /** three broad bays, white casings with a curved head, the door in its case on the right */
  const curved = (c: number[], w: number, ys: P2[], o: Win['o']) => cells(c, w, ys, o, 0.16);
  { // ---- 257: near black, orange tiles
    const F = AT[4], L = F.L, c = [1.62, 4.35, 7.05], w = 1.62, y: [number, number, number] = [g.y(16.0), g.y(17.35), g.y(17.95)], ys: P2[] = [g.p(6.0, 8.95), g.p(10.0, 12.55), g.p(13.35, 15.45)];
    houses.push({k: 3, tag, at: F, wall: C.black, roof: C.pan, pui: [1.85, C.hard],
      wins: [...ys.flatMap(([a, z]) => curved(c, w, [[a, z]], SASH(2, 1, {...S, bars: [(z - a) * 0.66]}))), ...curved(c.slice(0, 2), w, [[2.1, 5.5]], SASH(2, 1, {...S, bars: [2.35]})), at(c[2], 1.1, [1.75, 3.95], DOOR()), at(c[2], 1.1, [4.15, 5.35], SASH(1, 1, S)), ...cells(c.slice(0, 2), 1.4, [[0.5, 1.5]], SASH(5, 1, DF))],
      shell: {ridge: 20.6, eaves: y[2] - 0.05, run: 3.2, depth: 12.5}, cornice: {y, proj: 0.65, dentils: 0.34, consoles: [0.25, L / 2, L - 0.25]},
      extra: (t, f) => { sill(t, f, c, w, [6.0, 10.0, 13.35]); cap(t, f, 0, 5.9, 1.8); doorcase(t, f, c[2], 1.1, 1.75, 3.95, 5.4, -1); for (const e of [0.2, L - 0.2]) slab(t, f.f, e, y[2], 0.22, 1.35, 1.6, C.black, -1.7); }});
  }
  { // ---- 259: brown, a tall white dormer
    const F = AT[5], L = F.L, c = [1.65, 4.27, 6.95], w = 1.58, y: [number, number, number] = [g.y(15.05), g.y(16.3), g.y(16.85)], ys: P2[] = [g.p(5.65, 8.6), g.p(9.5, 11.7), g.p(12.45, 14.55)], D = y[2];
    houses.push({k: 2, tag, at: F, wall: C.brown, pui: [1.85, C.hard],
      wins: [...ys.flatMap(([a, z]) => curved(c, w, [[a, z]], SASH(2, 1, {...S, bars: [(z - a) * 0.66]}))), ...curved(c.slice(0, 2), w, [[2.1, 5.3]], SASH(1, 1, {...S, bars: [2.2]})), at(c[2], 1.05, [1.65, 3.85], DOOR()), at(c[2], 1.05, [4.05, 5.1], SASH(1, 1, S)), ...cells(c.slice(0, 2), 1.35, [[0.5, 1.45]], SASH(5, 1, DF))],
      shell: {ridge: 19.4, eaves: D - 0.05, run: 3, depth: 11.4}, cornice: {y, proj: 0.6, dentils: 0.3},
      extra: (t, f) => {
        sill(t, f, c, w, [5.65, 9.5, 12.45]); cap(t, f, 0, 5.8, 1.8); doorcase(t, f, c[2], 1.05, 1.65, 3.85, 5.15, -1);
        const m = c[1] + 0.25; slab(t, f.f, m, D, 2.0, 2.0, 2.6, C.stone, -2.7); slab(t, f.f, m, D + 0.35, 1.15, 1.35, 0.05, C.glass, -0.1); slab(t, f.f, m, D + 0.35, 0.07, 1.35, 0.05, C.stone, -0.05); for (const e of [-1, 1]) poly(t, f.f, m + e * 1.0, D, e > 0 ? [[0, 0], [0.55, 0], [0.3, 0.35], [0.12, 0.9], [0, 1.4]] : [[0, 1.4], [-0.12, 0.9], [-0.3, 0.35], [-0.55, 0], [0, 0]], 0.3, C.stone, -0.4);
        slab(t, f.f, m, D + 2.0, 2.3, 0.18, 2.8, C.stone, -2.7); poly(t, f.f, m, D + 2.18, [[1.15, 0], [0, 0.5], [-1.15, 0]], 2.75, C.stone, -2.7);
        for (const e of [0.6, L - 0.6]) slab(t, f.f, e, D, 0.7, 1.9, 0.8, C.brown, -2.9);
      }});
  }
  { // ---- 261: an attic over the lijst
    const F = AT[6], L = F.L, c = [1.6, 4.35, 7.1], w = 1.56, y: [number, number, number] = [g.y(16.5), g.y(17.75), g.y(18.25)], ys: P2[] = [g.p(7.25, 9.95), g.p(10.75, 13.05), g.p(13.9, 15.85)], A = y[2];
    houses.push({k: 1, tag, at: F, wall: C.taupe, pui: [1.95, C.hard],
      wins: [...ys.flatMap(([a, z]) => cells(c, w, [[a, z]], SASH(1, 1, {...S, bars: [(z - a) * 0.62]}))), ...cells(c.slice(0, 2), w, [[2.3, 6.5]], SASH(2, 1, {...S, bars: [1.35, 2.7]})), at(c[2], 1.15, [1.65, 4.45], DOOR()), at(c[2], 1.15, [4.65, 6.3], SASH(3, 3, {...DF, bar: 0.03})), ...cells(c.slice(0, 2), 1.3, [[0.6, 1.4]], SASH(4, 1, DF))],
      shell: {ridge: 20.6, eaves: A - 0.05, run: 3.2, depth: 11.7}, cornice: {y, proj: 0.6, consoles: [0.3, 1.6 - 1.05, 1.6 + 1.35, 5.72, L - 0.3]},
      extra: (t, f) => { sill(t, f, c, w, [7.25, 10.75, 13.9]); cap(t, f, 0, 5.9, 1.9); doorcase(t, f, c[2], 1.15, 1.65, 4.45, 6.35, -1); for (const e of [-1, 1]) slab(t, f.f, c[2] + e * 0.86, 6.0, 0.3, 0.6, 0.42, C.stone, 0); slab(t, f.f, L / 2, A, L - 0.15, 0.95, 0.4, C.stone, -0.4); slab(t, f.f, L / 2, A + 0.95, L, 0.15, 0.6, C.stone, -0.48); for (const s of [0.4, 2.98, 5.72, L - 0.4]) slab(t, f.f, s, A, 0.5, 0.95, 0.07, C.stone, 0); slab(t, f.f, 5.0, A + 1.1, 0.4, 0.75, 0.4, C.stone, -0.5); lumps(t, f.f, 5.72 - 2.74, y[0] - 0.1, 0.06, [[0, 0, 0.2, 1, 1.5, 0.6]], C.stone); slab(t, f.f, 5.72, 4.7, 0.36, 0.65, 0.36, C.iron, 0.2); }});
  }
  { // ---- 263: a scrolled crown, a basement storey in grey stone
    const F = AT[7], L = F.L, m = L / 2, c = [1.5, m, L - 1.5], w = 1.62, y: [number, number, number] = [g.y(16.9), g.y(18.15), g.y(18.85)], A = y[2], P0 = 3.0;
    houses.push({k: 0, tag, at: F, wall: C.taupe, pui: [P0, C.hard],
      wins: [...cells(c, w, [g.p(8.15, 10.8)], SASH(2, 1, {...DF, bars: [1.75]})), ...cells([c[0], c[2]], w, [g.p(11.9, 13.65)], SASH(3, 2, S)), at(m, w, g.p(11.45, 13.65), SASH(3, 2, S)), ...cells([c[0], c[2]], w, [g.p(14.55, 15.95)], SASH(2, 1, S)), at(m, w, g.p(14.3, 15.95), SASH(2, 1, S)), ...cells(c, w, [[3.25, 7.05]], SASH(2, 1, {...DF, bars: [2.55]})), at(1.5, 1.4, [0.15, 2.55], DOOR()), at(m, 1.05, [0.15, 1.95], DOOR()), at(L - 1.5, 1.4, [1.05, 2.2], SASH(2, 1, S))],
      shell: {ridge: 21.0, eaves: A - 0.05, run: 3.4, depth: 12.4}, cornice: {y, proj: 0.65, consoles: [0.35, 2.4, L - 2.4, L - 0.35]},
      extra: (t, f) => {
        cased(t, f, c, w, [g.p(8.15, 10.8), [3.25, 7.05]]); for (const s of c) windowRail(t, f, s, w, g.y(8.2), 0.55, C.iron, {out: 0.1}); sill(t, f, c, w, [8.15]); sill(t, f, [c[0], c[2]], w, [11.9, 14.55]); longBand(t, f, 0, L, P0 - 0.05, P0 + 0.14, 0.2, C.hard);
        for (const e of [-1, 1]) slab(t, f.f, 1.5 + e * 0.35, 0.25, 0.6, 2.1, 0.03, C.door, -0.13); leafDoor(t, f, m, 1.05, [0.15, 1.95], C.door); for (const e of [-1, 1]) slab(t, f.f, m + e * 0.63, 0.1, 0.2, 2.1, 0.1, C.stone, 0); slab(t, f.f, m, 2.2, 1.75, 0.22, 0.22, C.hard, 0); slab(t, f.f, m, 2.42, 1.95, 0.1, 0.36, C.hard, 0);
        poly(t, f.f, m, A, [[2.1, 0], [2.1, 0.3], [1.75, 0.5], [1.6, 0.95], [1.2, 1.1], ...dome(1.02, 0.65, 8).map(([x, v]): P2 => [x, v + 1.25]), [-1.2, 1.1], [-1.6, 0.95], [-1.75, 0.5], [-2.1, 0.3], [-2.1, 0]], 0.5, C.stone, -0.42); poly(t, f.f, m, A + 1.2, [...dome(1.18, 0.8, 10), ...dome(0.95, 0.58, 10).reverse()], 0.3, C.stone, 0);
        slab(t, f.f, m, y[0] + 0.1, 2.0, A + 0.5 - y[0], 0.68, C.stone, 0); poly(t, f.f, m, y[0] + 0.5, [[0.6, 0], ...dome(0.6, 0.5, 8).map(([x, v]): P2 => [x, v + 1.1]), [-0.6, 0]], 0.05, C.glass, 0.68); slab(t, f.f, m, y[0] + 0.5, 0.06, 1.58, 0.04, C.stone, 0.73); for (const e of [-1, 1]) { lumps(t, f.f, m + e * 1.55, A + 0.4, 0.06, [[0, 0, 0.26, 1, 1, 0.5]], C.stone); urn(t, f.f, m + e * (m - 0.4), A, 0.8, C.stone, -0.1); }
      }});
  }
  canalRow(b, rows, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
