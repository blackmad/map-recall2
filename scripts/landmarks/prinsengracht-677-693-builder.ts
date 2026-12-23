import type {BuildingTools} from './cultural-builders';
import {letters, poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {longBand, type Win} from './hand-block-kit';
import {cells, line, windowKinds} from './canal-monument-row-kit';
import {clipRing, lumps} from './canal-front-kit';
import {canalRow, dome, doorSteps, leafDoor, photoGrid, rowParts, windowRail, type CanalHouse, type RowSource} from './canal-house';
import source from './prinsengracht-677-693-footprints.json';

/**
 * Prinsengracht 677 to 693 with the Zeven Provincien: seven neck gables built as one design, each with the name of a Dutch province under its second
 * floor. 681 Overyssel, 683 Utrecht, 685 Holland, the broader 687 Gelderland in the middle between two rusticated pilasters, 689 Zeeland, 691 Vriesland
 * and 693 Groningen (one outline on the map). The doors stand in pairs, so 683 and 685, and 689 and 691, share a landing. Left of them 679, a lijst over tall
 * white cross windows on a hardstone ground floor, and 677, a bell gable with a rococo crest. Heights and places off the boat of 22 January 2021
 * (TMX7316010203-001974_pano_0000_001036 to _001040), raised 0.65 m to the pavement against the street cars of 2016 to 2023 (doors, stoops, colours).
 */
const C = {brown: 'greyBrick', black: 'bronze', red: 'red', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', hard: 'concrete', iron: 'gold', glass: 'glass', door: 'blue', gilt: 'ochre'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.07}, S = {edge: 0.12, bar: 0.05};
type P2 = [number, number];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const tag = 'w01-227', raw = source as unknown as RowSource, R = raw.nativeRings, g = photoGrid(0, 0.65);
/** the party lines on the front, from 677's left end */
const P = [R[7][13], R[6][5], R[5][4], R[4][5], R[3][5], R[2][4], R[1][4], R[0][2], R[0][8]] as P2[], both = line(P[7], P[8]), CUT = both.L / 2;
/** 691 and 693 are one outline, cut in two at the party line: outline 0 is 691, 8 is 693 */
const past = (p: number[]) => (p[0] - both.A[0]) * both.U[0] + (p[1] - both.A[1]) * both.U[1] - CUT, own = raw.surfaces.filter((_, i) => raw.surfacePand[i] === 0);
const rows: RowSource = {nativeRings: [clipRing(R[0], p => -past(p)), ...R.slice(1), clipRing(R[0], past)], surfaces: [...raw.surfaces, ...own], surfacePand: [...raw.surfacePand, ...own.map(() => 8)]};
const mid: P2 = [both.A[0] + both.U[0] * CUT, both.A[1] + both.U[1] * CUT], Q = [...P.slice(0, 8), mid, P[8]], AT = Q.slice(1).map((p, i) => line(Q[i], p));

/** What tells one of the seven apart: its outline, wall, window places, the side its door is on and the name of its province. */
type Province = {i: number; k: number; name: string; ink: Col; wall: Col; c: [number, number, number]; door: 'left' | 'right'; panes: 'cross' | 'small' | 'plain'};
const SIX: Province[] = [
  {i: 2, k: 5, name: 'OVERYSSEL', ink: C.hard, wall: C.brown, c: [1.0, 2.62, 4.32], door: 'left', panes: 'cross'},
  {i: 3, k: 4, name: 'UTRECHT', ink: C.hard, wall: C.black, c: [0.78, 2.5, 4.22], door: 'right', panes: 'plain'},
  {i: 4, k: 3, name: 'HOLLAND', ink: C.gilt, wall: C.black, c: [0.78, 2.45, 4.25], door: 'left', panes: 'small'},
  {i: 6, k: 1, name: 'ZEELAND', ink: C.gilt, wall: C.black, c: [0.72, 2.45, 4.18], door: 'right', panes: 'plain'},
  {i: 7, k: 0, name: 'VRIESLAND', ink: C.gilt, wall: C.red, c: [0.85, 2.6, 4.35], door: 'left', panes: 'plain'},
  {i: 8, k: 8, name: 'GRONINGEN', ink: C.gilt, wall: C.red, c: [0.8, 2.5, 4.12], door: 'right', panes: 'plain'},
];
const PANES: Record<Province['panes'], [number, number]> = {cross: [2, 1], small: [3, 3], plain: [2, 2]};

export function buildPrinsengracht677693(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [], {sill, cap, doorcase} = rowParts(g.y, C);
  /** the rosette blocks on either shoulder of a gable */
  const rosettes = (t: BuildingTools, f: FR, at: number[], y: number) => { for (const s of at) { slab(t, f.f, s, y, 0.62, 0.34, 0.24, C.stone, -0.2); lumps(t, f.f, s, y + 0.3, 0.05, [[0, 0, 0.24, 1, 0.9, 0.5], [-0.27, -0.12, 0.13, 1, 1, 0.5], [0.27, -0.12, 0.13, 1, 1, 0.5]], C.stone); } };
  SIX.forEach((p, n) => {
    const F = AT[p.i], w = 1.2, m = p.c[1] + 0.04, [cols, rowsN] = PANES[p.panes], o = SASH(cols, rowsN, S), side = p.door === 'left' ? 0 : 2, d = p.c[side], rest = p.c.filter((_, i) => i !== side), outer = [p.c[0], p.c[2]];
    houses.push({k: p.k, tag, at: F, wall: p.wall, pui: [0.35, C.hard],
      wins: [...cells(p.c, w, [g.p(5.12, 7.05), g.p(8.18, 9.95)], o), ...cells(outer, w, [g.p(10.78, 12.42), g.p(13.38, 14.68)], o), at(p.c[1], w, g.p(10.62, 12.42), o), at(p.c[1], w, g.p(13.2, 14.68), o),
        ...cells(rest, w, [[2.3, 4.75]], SASH(cols, 1, {...S, bars: [1.45]})), at(d, 1.0, [1.75, 3.85], DOOR()), at(d, 1.0, [4.05, 4.68], SASH(1, 1, S)), at(d, 1.0, [0.12, 1.4], DOOR()), ...cells(rest, 1.05, [[0.55, 1.45]], SASH(3, 1, DF))],
      shell: {ridge: g.y(18.2), depth: 10.6 + n * 0.2},
      gable: {axis: m, neckHalf: 1.2, shoulderY: g.y(15.78), footY: g.y(15.0), clawTopY: g.y(18.3), corniceY: g.y(18.42), corniceH: 0.3, corniceHalf: 1.5, apexY: g.y(19.4), crown: 'segment', hoist: g.y(17.85), neck: {shell: true, scroll: 0.2, wingTop: 0.13, ledge: true, lights: [{s: m, w: 1.16, y: g.p(15.4, 16.65), cols: 2, rows: p.panes === 'small' ? 2 : 1, depth: 0.06, sill: C.stone}]}},
      extra: (t, f) => {
        const L = F.L; sill(t, f, p.c, w, [5.12, 8.18]); sill(t, f, outer, w, [10.78, 13.38]); sill(t, f, [p.c[1]], w, [10.62, 13.2]); for (const s of rest) slab(t, f.f, s, 2.17, w + 0.14, 0.12, 0.12, C.stone, 0);
        for (const [a, z] of [[0, m - 1.22], [m + 1.22, L]]) longBand(t, f, a, z, g.y(15.35), g.y(15.55), 0.14, C.stone); rosettes(t, f, [0.62, L - 0.62], g.y(15.85));
        doorcase(t, f, d, 1.0, 1.75, 3.85, 4.75, p.door === 'left' ? 1 : -1); letters(t, f.f, p.name, L / 2, g.y(7.52), 0.03, 0.045, 0.02, p.ink);
      }});
  });
  { // ---- 687 Gelderland, the middle of the seven
    const F = AT[5], L = F.L, m = 3.22, c = [1.2, m, 5.24], w = 1.24, W = 1.4, o = SASH(2, 1, {...S, bars: [0.95]});
    houses.push({k: 2, tag, at: F, wall: C.black, pui: [0.35, C.hard],
      wins: [...cells([c[0], c[2]], w, [g.p(5.15, 7.05)], SASH(2, 1, {...DF, bars: [1.2]})), at(m, 1.3, g.p(4.98, 7.1), SASH(2, 1, {...DF, bars: [1.4]})), ...cells([c[0], c[2]], w, [g.p(8.18, 9.9), g.p(10.95, 12.4), g.p(13.4, 14.6)], o), at(m, W, g.p(8.15, 10.0), o), at(m, W, g.p(10.7, 12.4), SASH(1, 1, S)), at(m, W, g.p(13.2, 14.6), SASH(2, 1, S)),
        ...cells([c[0], c[2]], w, [[2.3, 4.6]], SASH(2, 1, {...DF, bars: [1.4]})), at(m, 1.15, [1.75, 3.7], DOOR()), at(m, 1.35, [3.9, 4.75], SASH(1, 1, S)), ...cells([c[0], c[2]], 1.05, [[0.55, 1.45]], SASH(3, 1, DF))],
      shell: {ridge: g.y(18.8), depth: 11.9},
      gable: {axis: m, neckHalf: 1.48, shoulderY: g.y(15.8), footY: g.y(15.0), clawTopY: g.y(18.85), corniceY: g.y(18.95), corniceH: 0.32, corniceHalf: 1.75, apexY: g.y(20.05), crown: 'segment', hoist: g.y(18.55), neck: {shell: true, scroll: 0.2, wingTop: 0.16, ledge: true, lights: [{s: m, w: 1.38, y: g.p(15.4, 16.65), cols: 1, rows: 1, depth: 0.06, sill: C.stone}]}},
      extra: (t, f) => {
        for (const s of [0.22, L - 0.22]) { // the rusticated pilasters with their corbels and the blocks on top
          slab(t, f.f, s, 0, 0.44, g.y(14.4), 0.12, C.stone, 0); for (let k = 0; k < 24; k++) slab(t, f.f, s, 0.35 + k * 0.6, 0.4, 0.54, 0.04, C.stone, 0.12);
          slab(t, f.f, s, g.y(14.4), 0.36, 0.75, 0.22, C.stone, 0); slab(t, f.f, s, g.y(15.15), 0.46, 0.2, 0.34, C.stone, 0); slab(t, f.f, s, g.y(15.8), 0.5, 1.45, 0.6, C.stone, -0.42); slab(t, f.f, s, g.y(17.25), 0.68, 0.24, 0.8, C.stone, -0.5);
        }
        for (const e of [-1, 1]) { const a = m + e * 1.5, z = e < 0 ? 0.47 : L - 0.47; longBand(t, f, Math.min(a, z), Math.max(a, z), g.y(15.35), g.y(15.55), 0.16, C.stone); poly(t, f.f, 0, g.y(15.82), [[a + e * 0.18, 0], [a + e * 0.18, 1.25], [z, 0.72], [z, 0]] as P2[], 0.24, C.stone, -0.2); for (let k = 0; k < 3; k++) slab(t, f.f, a + e * (0.36 + k * 0.3), g.y(15.95), 0.1, 0.42, 0.05, C.stone, 0.04); }
        sill(t, f, [c[0], c[2]], w, [5.15, 8.18, 10.95, 13.4]); sill(t, f, [m], W, [10.7, 13.2]); for (const s of [c[0], c[2]]) slab(t, f.f, s, 2.17, w + 0.14, 0.12, 0.12, C.stone, 0);
        for (const e of [-1, 1]) slab(t, f.f, m + e * (W / 2 + 0.09), g.y(8.1), 0.18, 1.95, 0.1, C.stone, 0); slab(t, f.f, m, g.y(10.0), W + 0.5, 0.16, 0.16, C.stone, 0);
        // the stone doorcase, and over it the framed window with its scrolls and crest
        doorcase(t, f, m, 1.35, 1.75, 3.7, 4.95, 1); slab(t, f.f, m, 0.05, 2.6, 1.6, 1.1, C.hard, 0);
        for (const e of [-1, 1]) { const x = m + e * 0.78; slab(t, f.f, x, g.y(4.85), 0.24, 2.3, 0.12, C.stone, 0); lumps(t, f.f, x + e * 0.22, g.y(5.2), 0.06, [[0, 0, 0.24, 1, 1, 0.5], [-e * 0.05, 0.42, 0.15, 1, 1.4, 0.5]], C.stone); }
        slab(t, f.f, m, g.y(7.12), 2.0, 0.16, 0.26, C.stone, 0); poly(t, f.f, m, g.y(7.28), dome(0.9, 0.5, 12), 0.16, C.stone, 0); lumps(t, f.f, m, g.y(7.45), 0.16, [[0, 0, 0.17, 1, 1, 0.5], [-0.3, -0.04, 0.12, 1, 1, 0.5], [0.3, -0.04, 0.12, 1, 1, 0.5]], C.stone);
        letters(t, f.f, 'GELDER', c[0] + 0.1, g.y(7.52), 0.03, 0.042, 0.02, C.gilt); letters(t, f.f, 'LAND', c[2] - 0.05, g.y(7.52), 0.03, 0.042, 0.02, C.gilt);
      }});
  }
  { // ---- 679: tall white cross windows over a hardstone ground floor
    const F = AT[1], L = F.L, c = [0.88, 2.72, 4.55], w = 1.3, y: [number, number, number] = [g.y(14.65), g.y(16.2), g.y(16.95)];
    houses.push({k: 6, tag, at: F, wall: C.brown, pui: [4.75, C.hard],
      wins: [...cells(c, w, [g.p(5.12, 8.3)], SASH(2, 1, {edge: 0.12, bar: 0.1, bars: [0.8, 1.6, 2.35]})), ...cells(c, w, [g.p(9.0, 11.4)], SASH(2, 1, {edge: 0.12, bar: 0.1, bars: [1.65]})), ...cells(c, w, [g.p(12.15, 13.95)], SASH(2, 1, {edge: 0.12, bar: 0.1, bars: [1.2]})), at(0.72, 0.95, [0.85, 3.2], DOOR()), at(0.72, 0.95, [3.4, 4.05], SASH(1, 1, S)), ...cells([2.5, 4.3], 1.15, [[1.55, 4.1]], SASH(2, 1, {...S, bars: [1.85]}))],
      shell: {ridge: 19.2, eaves: y[2] - 0.05, run: 2.6, depth: 11.5}, cornice: {y, proj: 0.65, dentils: 0.42},
      extra: (t, f) => { sill(t, f, c, w, [5.12, 9.0, 12.15]); for (const s of c) windowRail(t, f, s, w, g.y(9.05), 0.6, C.iron, {out: 0.1}); for (const [a, z] of [[0.3, 1.9], [2.05, 3.5], [3.65, 5.4]]) longBand(t, f, a, z, g.y(15.05), g.y(15.4), 0.09, C.stone); longBand(t, f, 0.05, L - 0.05, 4.78, 5.02, 0.5, C.iron); leafDoor(t, f, 0.72, 0.95, [0.85, 3.2], C.door); slab(t, f.f, 0.72, 0, 1.3, 0.75, 0.5, C.hard, 0); for (const s of [0.1, 1.55, 3.4, 5.25]) slab(t, f.f, s, 0, 0.3, 4.35, 0.06, C.hard, 0); slab(t, f.f, 2.75, y[2], 0.55, 0.65, 0.7, C.stone, -0.5); }});
  }
  { // ---- 677: the bell gable with its rococo crest
    const F = AT[0], L = F.L, c = [1.05, 3.05, 5.1], w = 1.42, m = 3.1;
    houses.push({k: 7, tag, at: F, wall: C.brown, pui: [2.8, C.stone],
      wins: [...cells(c, w, [g.p(6.6, 8.8), g.p(9.6, 11.4)], SASH(3, 3, S)), ...cells([c[0], c[2]], w, [g.p(12.25, 13.75)], SASH(3, 2, S)), at(m - 0.05, w, g.p(11.95, 13.75), SASH(3, 3, S)), ...cells(c.slice(0, 2), w, [[2.95, 6.05]], SASH(2, 1, {...S, bars: [0.75, 1.5, 2.25]})), at(c[2], 1.15, [2.1, 4.85], DOOR()), at(c[2], 1.15, [5.05, 6.05], SASH(1, 1, S)), at(c[0], 1.5, [0.7, 2.15], SASH(2, 1, DF)), at(c[1], 1.3, [0.7, 2.0], SASH(2, 1, DF))],
      shell: {ridge: g.y(16.6), depth: 11.7},
      gable: {axis: m, neckHalf: 1.42, shoulderY: g.y(14.35), footY: g.y(14.1), clawTopY: g.y(16.4), corniceY: g.y(17.0), corniceH: 0.18, corniceHalf: 1.72, apexY: g.y(17.9), crown: 'segment', hoist: g.y(16.75), bell: {feet: {kind: 'carved', w: 1.35, h: 0.75}, band: 0.2, crest: {kind: 'palmette', h: 0.85}, lights: [{s: m, w: 1.36, y: g.p(14.45, 15.9), cols: 3, rows: 3, depth: 0.06, sill: C.stone}]}},
      extra: (t, f) => { sill(t, f, c, w, [6.6, 9.6]); sill(t, f, [c[0], c[2]], w, [12.25]); cap(t, f, 0, 4.3, 2.7); longBand(t, f, 0, L, g.y(14.0), g.y(14.1), 0.06, C.hard); leafDoor(t, f, c[2], 1.15, [2.1, 4.85], C.door); slab(t, f.f, c[2], 4.85, 1.35, 0.2, 0.1, C.stone, 0); doorSteps(t, f, c[2], 1.3, 2.05, -1, C); }});
  }
  canalRow(b, rows, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
