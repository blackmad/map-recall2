import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {longBand, type Win} from './hand-block-kit';
import {cells, faceWindow, line, windowKinds} from './canal-monument-row-kit';
import {clipRing, lumps, stoop} from './canal-front-kit';
import {anchors, canalRow, onOnePlane, photoGrid, puiPosts, windowRail, type CanalHouse, type RowSource} from './canal-house';
import source from './prinsengracht-382-398-footprints.json';

/**
 * Prinsengracht 382 to 398. 396-398 is a new-build pair: a stack of white-framed French windows under a set-back storey, and a brick tower with loading
 * doors down its middle; 394 a low red house under an orange-tiled attic, two doors in one white frame; 392 and 390 twins of about 1890, one brown and one
 * yellow, balcony doors in the middle bay, a toothed cornice and a slate attic with pointed dormers; 384-386 low and dark grey over an old pui; 382 a brown
 * gable with swept sides. Places and heights off the boat of 22 January 2021 (TMX7316010203-001974_pano_0000_000932 to _000935), raised 0.75 m to the
 * 3DBAG roofs. The ground floors of 392, 390 and 382 show plain glass.
 */
const C = {plum: 'brick', red: 'ochre', brown: 'red', yellow: 'greyBrick', black: 'bronze', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', pan: 'pink', hard: 'concrete', iron: 'gold', glass: 'glass', door: 'blue', awning: 'green'} as const satisfies Record<string, Col>;
const {SASH, DOOR, SHOP} = windowKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.07}, S = {edge: 0.12, bar: 0.05};
type P2 = [number, number];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const sills = (t: BuildingTools, f: FR, c: number[], w: number, ys: number[], col: Col) => { for (const y of ys) for (const s of c) slab(t, f.f, s, g.y(y) - 0.13, w + 0.14, 0.12, 0.12, col, 0); };
const tag = 'w01-94', g = photoGrid(0, 0.75), raw = source as unknown as RowSource, front = (k: number, a: number, z: number) => line(raw.nativeRings[k][a] as P2, raw.nativeRings[k][z] as P2);
const pair = front(0, 8, 1), low = front(1, 0, 4), flat = onOnePlane(raw, [{k: 0, at: pair}, {k: 1, at: low}]), CUT = 5.45;
/** 396-398 in two along its front: outline 0 is the white stack, 1 the tower, the others follow. */
const past = (p: number[]) => (p[0] - pair.A[0]) * pair.U[0] + (p[1] - pair.A[1]) * pair.U[1] - CUT, OF = [0, 0, 1, 2, 3, 4, 5];
const rows: RowSource = {
  nativeRings: [clipRing(flat.nativeRings[0], p => -past(p)), clipRing(flat.nativeRings[0], past), ...flat.nativeRings.slice(1)],
  surfaces: OF.flatMap(k => flat.surfaces.filter((_, i) => flat.surfacePand[i] === k)), surfacePand: OF.flatMap((k, h) => flat.surfaces.filter((_, i) => flat.surfacePand[i] === k).map(() => h)),
};
/** A dormer under a pointed white lid, a hoist beam in it: the twins' and, plainer, the low house's. */
const pointed = (t: BuildingTools, f: FR, s: number, y: number, w: number, h: number, rise: number, back: number, beam: boolean) => {
  slab(t, f.f, s, y, w, h, back, C.stone, -back - 0.05); slab(t, f.f, s, y + 0.2, w - 0.46, h - 0.5, 0.05, C.glass, -0.05); slab(t, f.f, s, y + 0.2, 0.07, h - 0.5, 0.05, C.stone, 0);
  slab(t, f.f, s, y + h, w + 0.4, 0.13, back + 0.25, C.stone, -back - 0.05); poly(t, f.f, s, y + h + 0.13, [[w / 2 + 0.2, 0], [0, rise], [-w / 2 - 0.2, 0]], back + 0.2, C.stone, -back - 0.05);
  if (beam) slab(t, f.f, s, y + h + 0.16, 0.14, 0.18, 0.75, C.iron, 0.15);
};

export function buildPrinsengracht382398(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  { // ---- 398: the white stack
    const F = {...pair, L: CUT, B: [pair.A[0] + pair.U[0] * CUT, pair.A[1] + pair.U[1] * CUT] as P2}, c = [2.7, 4.05], w = 1.05, m = 3.375, top = g.y(12.5), ys: P2[] = [[2.75, 3.95], [4.75, 6.75], [7.5, 9.45], [10.1, 11.85]];
    houses.push({k: 0, tag, at: F, wall: C.plum, wins: [...cells(c, w, ys.map(([a, z]) => g.p(a, z)), SASH(1, 1, S)), at(3.3, 3.2, [0.1, 1.55], DOOR())], shell: {ridge: top + 0.05, eaves: top, run: 0.4, depth: 12},
      extra: (t, f) => {
        ys.forEach(([a, z], i) => {
          for (const s of [1.88, 4.87]) { slab(t, f.f, s, g.y(a) + 0.63, 0.5, z - a - 0.62, 0.08, C.glass, 0); slab(t, f.f, s, g.y(a) - 0.12, 0.56, 0.75, 0.1, C.stone, 0); } slab(t, f.f, m, g.y(a) - 0.12, 0.2, z - a + 0.2, 0.1, C.stone, 0);
          longBand(t, f, 1.6, 5.15, g.y(z) + 0.02, g.y(z) + 0.18, 0.12, C.stone); if (i) { longBand(t, f, 1.6, 5.15, g.y(a) - 0.32, g.y(a) - 0.12, 0.14, C.stone); for (const s of c) windowRail(t, f, s, w, g.y(a) + 0.05, 0.75, C.iron, {out: 0.12, bars: 8}); }
        });
        slab(t, f.f, m, 1.7, 3.6, 1.62, 0.16, C.stone, 0); slab(t, f.f, 5.35, 0.1, 0.1, top - 0.4, 0.1, C.stone, 0);
        longBand(t, f, 0, CUT, top - 0.08, top + 0.05, 0.08, C.hard); windowRail(t, f, 3.4, 3.6, top + 0.08, 0.9, C.iron, {out: 0, bars: 18});
        slab(t, f.f, CUT / 2, top, CUT - 0.1, 2.75, 7, C.stone, -8.4); slab(t, f.f, CUT / 2, top + 2.75, CUT, 0.12, 7.2, C.hard, -8.5); for (const s of [2.35, 4.2]) { slab(t, f.f, s, top + 0.1, 1.6, 2.1, 0.06, C.glass, -1.42); slab(t, f.f, s, top + 0.1, 0.07, 2.1, 0.08, C.hard, -1.4); }
      }});
  }
  { // ---- 396: the brick tower
    const L = pair.L - CUT, A: P2 = [pair.A[0] + pair.U[0] * CUT, pair.A[1] + pair.U[1] * CUT], F = {...pair, A, L}, c = [1.32, 3.9], m = 2.6, w = 0.95, top = g.y(14.1), ys: P2[] = [[1.1, 2.75], [3.75, 5.55], [6.3, 8.2], [9.0, 10.8], [11.7, 13.3]], mid: P2[] = [[3.1, 5.05], [5.8, 7.7], [8.45, 10.35]];
    const O = SASH(2, 1, {...S, bars: [0.5]});
    houses.push({k: 1, tag, at: F, wall: C.plum, wins: [...cells(c, w, ys.map(([a, z]) => g.p(a, z)), O), ...cells([m], 0.85, mid.map(([a, z]) => g.p(a, z)), SASH(1, 1, S)), at(m, 0.85, g.p(1.4, 2.55), SASH(1, 1, S)), at(m, 0.85, g.p(11.75, 13.0), SASH(1, 1, S))], shell: {ridge: top + 0.05, eaves: top, run: 0.4, depth: 12.2},
      extra: (t, f) => {
        for (const [a, z] of mid) { windowRail(t, f, m, 0.9, g.y(a) + 0.04, 0.85, C.iron, {out: 0.12, bars: 8}); slab(t, f.f, m, g.y(z), 0.98, 0.42, 0.07, C.stone, 0); } slab(t, f.f, m, g.y(13.02), 0.98, top - g.y(13.02) - 0.1, 0.07, C.stone, 0);
        for (const [, z] of ys) for (const s of c) slab(t, f.f, s, g.y(z), w + 0.1, 0.13, 0.08, C.stone, 0); sills(t, f, c, w, ys.map(v => v[0]), C.stone);
        longBand(t, f, 0, L, top - 0.08, top + 0.05, 0.08, C.hard); slab(t, f.f, m, top + 0.1, 0.14, 0.18, 1.0, C.hard, -0.4);
      }});
  }
  { // ---- 394: low, an orange attic, two doors in one white frame
    const F = low, c = [1.12, 3.02, 4.92], w = 1.16, y: [number, number, number] = [g.y(10.45), g.y(11.05), g.y(11.4)], P = 1.05;
    houses.push({k: 2, tag, at: F, wall: C.red, roof: C.pan,
      wins: [...cells(c, w, [g.p(5.2, 7.1), g.p(8.0, 9.85)], SASH(2, 1, {...S, bars: [1.35]})), ...cells([c[0], c[1] - 0.15], w, [g.p(2.0, 4.25)], SASH(3, 4, {edge: 0.1, bar: 0.035})), ...cells([4.32, 5.4], 0.8, [[P + 0.05, 3.55]], DOOR()), ...cells([4.32, 5.4], 0.8, [[3.75, 4.75]], SASH(1, 1, S)), ...cells([c[0], c[1] - 0.15], 0.95, [[0.35, 1.5]], SASH(2, 2, DF))],
      shell: {ridge: 13.35, eaves: y[2] - 0.05, run: 0.9, depth: 11}, cornice: {y, proj: 0.5},
      extra: (t, f) => {
        sills(t, f, c, w, [5.2, 8.0], C.stone); sills(t, f, [c[0], c[1] - 0.15], w, [2.0], C.dark); puiPosts(t, f, [[3.76, 0.22], [4.86, 0.2], [5.96, 0.22]], P, 4.85, C.stone, 0.14); longBand(t, f, 3.6, 6.12, 4.85, 5.03, 0.2, C.stone); longBand(t, f, 3.55, 6.16, 5.03, 5.17, 0.34, C.stone);
        for (const s of [4.32, 5.4]) slab(t, f.f, s, P + 0.1, 0.66, 2.35, 0.03, C.door, -0.13); lumps(t, f.f, 2.95, g.y(4.75), 0.02, [[0, 0, 0.26, 1, 1.1, 0.4]], C.stone);
        stoop(t, f.f, {t0: 3.7, t1: F.L - 0.05, top: P, depth: 1.15, flights: [{t: 3.7, dir: -1, n: 5}], stone: C.hard, rail: C.iron});
        pointed(t, f, c[1], y[2], 1.5, 1.35, 0.45, 1.3, false); anchors(t, f, [7.45, 10.2].flatMap(v => [0.25, 2.07, 3.97, 5.9].map((s): P2 => [s, g.y(v)])), C.iron);
      }});
  }
  /** 392 and 390: twins, but for the brick and the pui */
  const twin = (k: number, F: CanalHouse['at'], wall: Col, c: [number, number, number], pui: Win[], dress: (t: BuildingTools, f: FR) => void) => {
    const w = 1.12, y: [number, number, number] = [g.y(13.5), g.y(13.62), g.y(14.05)], top = g.y(15.35), side = [c[0], c[2]], D: P2[] = [[4.72, 7.05], [7.45, 9.85], [10.25, 12.7]], P = g.y(4.55);
    houses.push({k, tag, at: F, wall, wins: [...cells(side, w, [g.p(5.15, 7.05), g.p(8.05, 9.85), g.p(10.85, 12.7)], SASH(2, 1, {...DF, bars: [1.3]})), ...cells([c[1]], w, D.map(([a, z]) => g.p(a, z)), SASH(2, 1, {...DF, bars: [1.75]})), ...pui],
      shell: {ridge: top + 0.25, eaves: y[2] - 0.05, run: 0.75, depth: 11}, cornice: {y, proj: 0.42},
      extra: (t, f) => {
        dress(t, f); sills(t, f, side, w, [5.15, 8.05, 10.85], C.hard); for (const [, z] of D) for (const s of c) slab(t, f.f, s, g.y(z), w + 0.12, 0.1, 0.06, C.stone, 0);
        for (const [a] of D) { slab(t, f.f, c[1], g.y(a) - 0.12, 1.4, 0.1, 0.36, C.hard, 0); windowRail(t, f, c[1], 1.36, g.y(a), 0.85, C.iron, {out: 0.32, bars: 9}); }
        for (let i = 0; i < 24; i++) slab(t, f.f, (F.L * (i + 0.5)) / 24, y[0] - 0.24, 0.12, 0.24, 0.12, wall, 0);
        longBand(t, f, 0, F.L, P - 0.4, P - 0.14, 0.1, C.stone); longBand(t, f, 0, F.L, P - 0.14, P, 0.32, C.stone);
        pointed(t, f, c[1], y[2], 1.5, 2.05, 0.6, 1.4, true); slab(t, f.f, F.L / 2, top + 0.18, F.L, 0.16, 0.5, C.stone, -1.3);
      }});
  };
  twin(3, front(2, 3, 0), C.brown, [1.2, 3.1, 4.95], [at(0.75, 0.85, [0.12, 2.75], DOOR()), at(0.75, 0.85, [3.0, 4.35], SASH(1, 1, S)), at(3.7, 4.3, [0.95, 2.95], SHOP(3, [], C.frame)), at(3.7, 4.3, [3.05, 4.35], SHOP(4, [], C.frame))],
    (t, f) => { for (const s of [0.16, 1.36, 6.16]) slab(t, f.f, s, 0.1, 0.22, 4.8, 0.12, C.stone, 0); slab(t, f.f, 3.7, 0.1, 4.4, 0.78, 0.08, C.stone, 0); poly(t, f.f, 3.7, 0, [[2.35, 4.62], [-2.35, 4.62], [-2.35, 4.5], [2.35, 4.5]], 0.7, C.awning, 0); slab(t, f.f, 3.7, 4.28, 4.7, 0.24, 0.05, C.awning, 0.66); });
  twin(4, front(3, 4, 0), C.yellow, [1.1, 2.95, 4.75], [at(1.05, 1.3, [0.75, 4.45], SHOP(1, [2.35], C.door)), at(2.95, 1.9, [0.12, 4.45], SHOP(2, [2.9], C.door)), at(4.85, 1.3, [0.75, 4.45], SHOP(1, [2.35], C.door))],
    (t, f) => { for (const s of [0.18, 1.85, 4.05, 5.75]) slab(t, f.f, s, 0.1, s === 0.18 || s === 5.75 ? 0.26 : 0.16, 4.8, 0.12, s === 0.18 || s === 5.75 ? C.stone : C.door, 0); for (const s of [1.05, 4.85]) slab(t, f.f, s, 0.1, 1.3, 0.6, 0.07, C.door, 0); });
  { // ---- 384-386: low, dark grey, the old pui
    const F = front(4, 7, 0), c = [1.42, 3.34, 5.26], w = 1.26, y: [number, number, number] = [g.y(9.9), g.y(10.42), g.y(10.75)], P = g.y(4.45);
    houses.push({k: 5, tag, at: F, wall: C.black,
      wins: [...cells(c, w, [g.p(5.2, 6.85), g.p(7.75, 9.4)], SASH(3, 1, {...S, bars: [1.05]})), ...cells([1.05, 5.55], 1.0, [g.p(2.5, 4.15)], SASH(2, 1, S)), at(3.3, 2.2, g.p(2.5, 4.15), SASH(4, 1, S)), at(3.3, 2.2, [0.85, 2.95], SASH(4, 1, S)), at(1.05, 0.95, [0.12, 2.7], DOOR()), at(5.55, 0.95, [0.12, 2.7], DOOR())],
      shell: {ridge: 13.2, eaves: y[2] - 0.05, run: 3.2, depth: 11.2}, cornice: {y, proj: 0.4},
      extra: (t, f) => {
        sills(t, f, c, w, [5.2, 7.75], C.stone); for (const s of [0.24, 1.9, 4.7, F.L - 0.24]) { slab(t, f.f, s, 0.1, 0.3, P - 0.1, 0.12, C.black, 0); slab(t, f.f, s, P - 0.02, 0.46, 0.36, 0.26, C.stone, 0); } longBand(t, f, 0, F.L, P, P + 0.12, 0.14, C.stone);
        for (const s of [1.05, 5.55]) { slab(t, f.f, s, 2.75, 1.05, 0.2, 0.12, C.stone, 0); slab(t, f.f, s, 0.14, 0.78, 2.4, 0.03, C.door, -0.13); }
        poly(t, f.f, 2.6, y[2] - 0.1, [[1.35, 0], [0, 1.75], [-1.35, 0]], 2.4, C.stone, -3.6); slab(t, f.f, 5.45, y[2] - 0.1, 0.8, 3.5, 0.75, C.plum, -2.6); slab(t, f.f, 5.45, y[2] + 3.4, 0.94, 0.14, 0.9, C.hard, -2.68);
      }});
  }
  { // ---- 382: brown, a gable with swept sides
    const F = front(5, 6, 0), m = F.L / 2, c = [m - 2.0, m, m + 2.0], w = 1.26, sh = g.y(13.2), side: [number, number][] = [[m - 0.03, sh], [m - 0.12, sh + 0.35], [2.55, g.y(14.05)], [1.9, g.y(14.75)], [1.35, g.y(15.45)], [1.12, g.y(16.05)], [1.12, g.y(16.6)], [0.75, g.y(16.85)]], P = g.y(3.42);
    houses.push({k: 6, tag, at: F, wall: C.plum, roof: C.pan,
      wins: [...cells(c, w, [g.p(3.85, 5.85), g.p(6.9, 8.9)], SASH(3, 4, {edge: 0.11, bar: 0.035})), ...cells(c, w, [g.p(9.95, 11.9)], SASH(3, 4, {edge: 0.11, bar: 0.035})), at(1.3, 1.95, [0.8, 2.75], SHOP(1, [], C.frame)), at(1.3, 1.95, [2.85, 3.5], SASH(6, 1, {edge: 0.08, bar: 0.04})), at(2.95, 0.85, [0.12, 2.75], DOOR()), at(2.95, 0.85, [2.85, 3.5], SASH(2, 1, S)), at(4.15, 0.95, [0.8, 3.5], SASH(3, 5, {edge: 0.09, bar: 0.035})), at(5.75, 0.85, [0.12, 2.75], DOOR()), at(5.75, 0.85, [2.85, 3.5], SASH(1, 1, S))],
      shell: {ridge: g.y(16.0), depth: 11.6},
      gable: {axis: m, neckHalf: 1.12, shoulderY: sh, clawTopY: g.y(16.05), corniceY: g.y(16.6), corniceH: 0.1, corniceHalf: 1.12, apexY: g.y(16.85), footY: g.y(12.6), step: {steps: side, swept: true, coping: 0.13, lights: []}},
      extra: (t, f) => {
        faceWindow(t, f, m, g.y(13.0), 0.86, 1.2, 0, {frame: C.stone, dark: C.glass}); slab(t, f.f, m, g.y(13.08), 0.05, 1.2, 0.03, C.stone, 0.1); slab(t, f.f, m, g.y(15.1), 0.34, 0.34, 1.0, C.stone, 0); slab(t, f.f, m, g.y(14.9), 0.13, 0.2, 0.8, C.dark, 0);
        for (const e of [-1, 1]) lumps(t, f.f, m + e * (m - 0.32), sh + 0.3, 0, [[0, 0, 0.32, 1, 1, 0.5]], C.hard); sills(t, f, c, w, [3.85, 6.9, 9.95], C.stone);
        longBand(t, f, 0, F.L, P - 0.42, P - 0.14, 0.1, C.stone); longBand(t, f, 0, F.L, P - 0.14, P, 0.32, C.stone); for (const s of [0.17, 2.4, 3.52, 4.95, F.L - 0.17]) slab(t, f.f, s, 0.1, 0.2, P - 0.5, 0.1, C.stone, 0); for (const [s, q] of [[1.3, 1.95], [4.15, 0.95]]) slab(t, f.f, s, 0.1, q, 0.65, 0.06, C.hard, 0);
        for (const v of [6.0, 9.0]) for (const s of [0.3, (c[0] + c[1]) / 2, (c[1] + c[2]) / 2, F.L - 0.3]) slab(t, f.f, s, g.y(v), 0.05, 0.6, 0.05, C.iron, 0);
      }});
  }
  canalRow(b, rows, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
