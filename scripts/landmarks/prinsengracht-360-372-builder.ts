import type {BuildingTools} from './cultural-builders';
import {letters, poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {longBand, type Win} from './hand-block-kit';
import {cells, line, windowKinds} from './canal-monument-row-kit';
import {clipRing, lumps} from './canal-front-kit';
import {anchors, archMouth, canalRow, lidDormer, photoGrid, sweptEdge, windowRail, type CanalHouse, type RowSource} from './canal-house';
import source from './prinsengracht-360-372-footprints.json';

/**
 * Prinsengracht 360 to 372. 370-372 is one new-build block of two salmon brick towers with a glazed stair set back between them, French windows behind
 * white rails; 366-368 a black house under a tiled gable whose brick steps out in white-capped corbels; 364 plain, three bays and a tiled attic; 362 a
 * narrow new warehouse with loading balconies; 360 an old warehouse with a spout gable, arched loading doors one over the other. Places and heights off the
 * boat of 22 January 2021 (TMX7316010203-001974_pano_0000_000902 and _000904), raised 0.4 m to the pavement; the shop at 366 shows plain glass.
 */
const C = {salmon: 'ochre', black: 'brick', brown: 'red', tan: 'greyBrick', old: 'bronze', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', pan: 'pink', hard: 'concrete', iron: 'gold', glass: 'glass', door: 'blue', awning: 'green'} as const satisfies Record<string, Col>;
const {SASH, DOOR, SHOP} = windowKinds(C.frame, C.dark), DF = {frame: C.dark, edge: 0.07}, S = {edge: 0.12, bar: 0.05};
type P2 = [number, number];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const sills = (t: BuildingTools, f: FR, c: number[], w: number, ys: number[], col: Col) => { for (const y of ys) for (const s of c) slab(t, f.f, s, g.y(y) - 0.13, w + 0.14, 0.12, 0.12, col, 0); };
const tag = 'w01-95', g = photoGrid(0, 0.4), src = source as unknown as RowSource, R = src.nativeRings, front = (k: number, a: number, z: number) => line(R[k][a] as P2, R[k][z] as P2);
/** 370-372 in two along its front, at the deepest corner of the stair's recess: outline 0 is 372, 1 is 370, the others follow. */
const whole = front(0, 5, 0), cut = (R[0][8][0] - whole.A[0]) * whole.U[0] + (R[0][8][1] - whole.A[1]) * whole.U[1];
const past = (p: number[]) => (p[0] - whole.A[0]) * whole.U[0] + (p[1] - whole.A[1]) * whole.U[1] - cut, OF = [0, 0, 1, 2, 3, 4];
const rows: RowSource = {
  nativeRings: [clipRing(R[0], p => -past(p)), clipRing(R[0], past), ...R.slice(1)],
  surfaces: OF.flatMap(k => src.surfaces.filter((_, i) => src.surfacePand[i] === k)), surfacePand: OF.flatMap((k, h) => src.surfaces.filter((_, i) => src.surfacePand[i] === k).map(() => h)),
};

export function buildPrinsengracht360372(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [];
  const FLOORS: P2[] = [[1.5, 3.55], [4.15, 6.3], [6.85, 9.05], [9.7, 11.8], [12.4, 14.5]];
  const tower = (t: BuildingTools, f: FR, m: number, w: number, n: number, top: number, bands: number[]) => {
    for (const [y0, y1] of FLOORS.slice(0, n)) { windowRail(t, f, m, w + 0.1, g.y(y0) + 0.04, 0.95, C.stone, {out: 0.12, bars: 20}); slab(t, f.f, m, g.y(y1), w + 0.1, 0.09, 0.05, C.stone, 0); for (const q of [-0.18, 0.17]) slab(t, f.f, m + q * w, g.y(y0), 0.1, y1 - y0, 0.04, C.stone, -0.1); }
    for (const y of bands) longBand(t, f, 0, f.len, g.y(y), g.y(y) + 0.15, 0.06, C.stone);
    longBand(t, f, 0, f.len, top - 0.08, top + 0.05, 0.08, C.hard);
  };
  { // ---- 372: the tall tower
    const F = front(0, 5, 6), m = 2.5, w = 3.3, top = g.y(15.3);
    houses.push({k: 0, tag, at: F, wall: C.salmon, wins: FLOORS.map(([y0, y1]) => at(m, w, g.p(y0, y1), SASH(1, 1, S))), shell: {ridge: top + 0.05, eaves: top, run: 0.4, depth: 12},
      extra: (t, f) => { tower(t, f, m, w, 5, top, [3.65, 6.4]); slab(t, f.f, m, top - 0.1, 0.14, 0.9, 0.14, C.hard, -0.5); }});
  }
  { // the stair between the towers: glass in grey frames, a grey door at its foot
    const F = front(0, 7, 8), m = F.L / 2;
    houses.push({k: 0, tag, at: F, wall: C.salmon, shell: null, wins: [at(m, F.L - 0.5, [0.12, 2.5], DOOR()), ...cells([m], F.L - 0.5, [[2.75, 5.2], [5.35, 7.8], [7.95, 10.4], [10.55, 12.9]], SASH(3, 3, {edge: 0.08, bar: 0.05}))]});
  }
  { // ---- 370: a storey lower, a roof storey set back behind a rail
    const F = front(0, 9, 0), m = 2.7, w = 3.05, top = g.y(12.65);
    houses.push({k: 1, tag, at: F, wall: C.salmon, wins: FLOORS.slice(0, 4).map(([y0, y1]) => at(m, w, g.p(y0, y1), SASH(1, 1, S))), shell: {ridge: top + 0.05, eaves: top, run: 0.4, depth: 12.2},
      extra: (t, f) => {
        tower(t, f, m, w, 4, top, [3.65]); windowRail(t, f, F.L / 2, F.L - 0.2, top + 0.1, 0.5, C.stone, {out: 0.0, bars: 26});
        slab(t, f.f, F.L / 2, top, F.L - 0.3, 1.45, 7, C.salmon, -8.4); slab(t, f.f, F.L / 2, top + 1.45, F.L - 0.2, 0.12, 7.2, C.hard, -8.5); slab(t, f.f, 1.8, top + 0.15, 2.7, 1.15, 0.06, C.glass, -1.42); for (let k = 0; k < 4; k++) slab(t, f.f, 0.5 + 0.87 * k, top + 0.1, 0.09, 1.25, 0.1, C.stone, -1.42);
        slab(t, f.f, F.L - 0.13, 0.1, 0.13, top - 0.9, 0.13, C.stone, 0); slab(t, f.f, F.L - 0.13, top - 0.95, 0.26, 0.32, 0.22, C.stone, 0);
      }});
  }
  { // ---- 366-368: black, white bands, corbelled steps under the tiled gable
    const F = front(1, 0, 1), m = F.L / 2, c = [m - 1.85, m, m + 1.85], w = 1.2, sh = g.y(13.75), top = g.y(16.95), st: [number, number][] = [[3.0, 13.75], [2.62, 14.05], [2.24, 14.4], [1.88, 14.75], [1.5, 15.1]];
    const ys: P2[] = [[4.3, 6.2], [7.35, 9.35], [10.3, 12.2]];
    houses.push({k: 2, tag, at: F, wall: C.black, roof: C.pan, pui: [g.y(3.45), C.stone],
      wins: [...cells(c, w, ys.map(([a, z]) => g.p(a, z)), SASH(1, 1, S)), at(0.75, 0.95, [0.12, 2.15], DOOR()), at(0.75, 0.95, [2.35, 3.3], SASH(1, 1, S)), at(3.95, 4.2, [0.55, 2.35], SHOP(3, [], C.frame)), at(3.95, 4.2, [2.45, 3.3], SHOP(1, [], C.dark))],
      shell: {ridge: top - 0.35, depth: 11.4},
      gable: {axis: m, neckHalf: 0.25, shoulderY: sh, clawTopY: top, corniceY: top, corniceH: 0.1, corniceHalf: 0.3, apexY: top + 0.4, footY: g.y(13.1),
        step: {steps: [[m - 0.03, sh], [0.24, top], [0.24, top + 0.3]], swept: true, lights: []}},
      extra: (t, f) => {
        sweptEdge(t, f, m, [[m - 0.03, sh], [0.24, top]], C.stone);
        // the wall under the tiles: five steps a side, a white cap on each, the loft doors in the middle
        poly(t, f.f, m, 0, [...st.flatMap(([x, y], i): P2[] => [[x, i ? g.y(st[i - 1][1]) : g.y(13.12)], [x, g.y(y)]]), ...[...st].reverse().flatMap(([x, y], j): P2[] => [[-x, g.y(y)], [-x, j < st.length - 1 ? g.y(st[st.length - 2 - j][1]) : g.y(13.12)]])], 0.1, C.black, 0);
        st.forEach(([x, y], i) => { for (const e of [-1, 1]) { const q = i < 4 ? st[i + 1][0] : 0.62; slab(t, f.f, m + e * (x + q) / 2, g.y(y) - (i === 4 ? 0.02 : 0.1), x - q + 0.05, i === 4 ? 0.2 : 0.18, 0.16, C.stone, 0); } });
        slab(t, f.f, m, g.y(13.35), 1.16, 1.6, 0.05, C.stone, 0.1); slab(t, f.f, m, g.y(13.47), 0.92, 1.36, 0.1, C.glass, 0.12); slab(t, f.f, m, g.y(13.47), 0.09, 1.36, 0.05, C.stone, 0.22); slab(t, f.f, m, g.y(13.85), 0.92, 0.05, 0.05, C.stone, 0.22);
        slab(t, f.f, m, g.y(15.9), 0.32, 0.3, 0.75, C.stone, 0); slab(t, f.f, m, g.y(15.72), 0.13, 0.18, 0.6, C.dark, 0);
        poly(t, f.f, m, g.y(13.0), [[0.42, -0.14], [0.42, 0.14], [0.3, 0.26], [-0.3, 0.26], [-0.42, 0.14], [-0.42, -0.14], [-0.3, -0.26], [0.3, -0.26]], 0.14, C.stone, 0);
        // white bands between the windows, at the heads and at the sashes' meeting rails; keystones
        const ends: P2[] = [[0, c[0] - w / 2], [c[0] + w / 2, c[1] - w / 2], [c[1] + w / 2, c[2] - w / 2], [c[2] + w / 2, F.L]];
        for (const y of [5.5, 6.32, 8.5, 9.38, 11.5, 12.32]) for (const [a, z] of ends) longBand(t, f, a, z, g.y(y), g.y(y) + (y % 1 === 0.5 ? 0.12 : 0.2), 0.07, C.stone);
        for (const y of [6.2, 9.35, 12.2]) for (const s of c) { const h = y === 9.35 ? 0.22 : 0.45; poly(t, f.f, s, g.y(y), Array.from({length: 11}, (_, i): P2 => [(w / 2 + 0.1) * Math.cos(Math.PI * i / 10), h * Math.sin(Math.PI * i / 10)]), 0.05, C.iron, 0); if (h > 0.3) slab(t, f.f, s, g.y(y) + h - 0.02, 0.18, 0.22, 0.12, C.stone, 0); }
        sills(t, f, c, w, [4.3, 7.35, 10.3], C.stone); longBand(t, f, 0, F.L, g.y(3.3), g.y(3.48), 0.2, C.stone);
        poly(t, f.f, 3.95, 0, [[2.25, 3.42], [-2.25, 3.42], [-2.25, 3.3], [2.25, 3.3]], 0.75, C.awning, 0); slab(t, f.f, 3.95, 3.08, 4.5, 0.24, 0.05, C.awning, 0.72); letters(t, f.f, 'PRINSENRIJK', 3.95, 2.72, 0.02, 0.05, 0.02, C.stone);
        anchors(t, f, [6.75, 9.75, 12.75].flatMap(y => [0.5, (c[0] + c[1]) / 2, (c[1] + c[2]) / 2, F.L - 0.5].map((s): P2 => [s, g.y(y)])), C.iron);
      }});
  }
  { // ---- 364: three bays, a cream lijst, a tiled attic with its dormer
    const F = front(2, 0, 1), c = [1.15, 2.73, 4.31], w = 1.2, y: [number, number, number] = [g.y(12.35), g.y(13.0), g.y(13.3)];
    houses.push({k: 3, tag, at: F, wall: C.brown,
      wins: [...cells(c, w, [g.p(3.8, 5.95), g.p(6.8, 9.0), g.p(9.85, 12.0)], SASH(1, 1, {...S, bars: [1.4]})), at(0.7, 0.82, [0.12, 2.35], DOOR()), at(0.7, 0.82, [2.6, 3.15], SASH(1, 1, S)), at(3.4, 2.9, [0.12, 3.15], SHOP(3, [2.2], C.dark))],
      shell: {ridge: 15.2, eaves: y[2] - 0.05, run: 1.1, depth: 11}, cornice: {y, proj: 0.4},
      extra: (t, f) => { sills(t, f, c, w, [3.8, 6.8, 9.85], C.stone); lidDormer(t, f, c[1], y[2] - 0.02, 1.35, 1.1, {stone: C.stone, fill: C.glass, dark: C.dark}, {rise: 0.35, foot: 0.3, bars: [2, 1], beam: 0.6}); for (const e of [0.12, F.L - 0.12]) slab(t, f.f, e, y[2], 0.2, 0.95, 1.4, C.stone, -1.45); anchors(t, f, [6.4, 9.4].flatMap(v => [0.3, 1.94, 3.52, 5.15].map((s): P2 => [s, g.y(v)])), C.iron); }});
  }
  { // ---- 362: a narrow new warehouse, a loading balcony at every floor
    const F = front(3, 0, 1), m = F.L / 2, c = [0.55, F.L - 0.55], top = g.y(14.0), ys: P2[] = [[3.5, 5.0], [6.25, 7.65], [8.9, 10.35], [11.7, 13.15]];
    houses.push({k: 4, tag, at: F, wall: C.tan,
      wins: [...cells(c, 0.5, ys.map(([a, z]) => g.p(a, z + 0.1)), SASH(1, 2, DF), 0.08), ...cells([m], 1.3, ys.map(([a, z]) => g.p(a - 0.65, z)), SASH(2, 3, DF)), at(1.6, 2.55, [0.1, 2.75], SASH(4, 3, {edge: 0.09})), at(3.35, 0.62, [0.12, 2.1], DOOR()), at(3.35, 0.62, [2.2, 2.75], SASH(1, 1, DF))],
      shell: {ridge: top + 0.05, eaves: top, run: 0.4, depth: 11.6},
      extra: (t, f) => {
        for (const [a, z] of ys) { windowRail(t, f, m, 1.36, g.y(a) - 0.68, 1.15, C.stone, {out: 0.16, bars: 9}); slab(t, f.f, m, g.y(z), 1.4, 0.2, 0.08, C.stone, 0); slab(t, f.f, m, g.y(a) - 0.78, 1.4, 0.1, 0.16, C.stone, 0); }
        sills(t, f, c, 0.5, ys.map(v => v[0]), C.hard); longBand(t, f, 0, F.L, 2.86, 3.02, 0.16, C.stone); longBand(t, f, 0, F.L, top - 0.06, top + 0.06, 0.06, C.hard);
        slab(t, f.f, 3.35, 0.14, 0.52, 1.9, 0.03, C.door, -0.13); slab(t, f.f, m, g.y(13.45), 0.14, 0.18, 0.95, C.iron, 0);
      }});
  }
  { // ---- 360: the old warehouse
    const F = front(4, 0, 1), m = F.L / 2, sh = g.y(12.3), top = g.y(15.2), door: P2[] = [[1.7, 3.25], [4.2, 6.45], [7.45, 9.4], [10.15, 12.15]], side: P2[] = [[2.05, 3.2], [5.35, 6.5], [8.25, 9.4], [11.0, 11.6]], c = [m - 2.3, m + 2.3];
    houses.push({k: 5, tag, at: F, wall: C.old, roof: C.pan,
      wins: [...cells([m], 1.4, door.map(([a, z]) => g.p(a, z)), SASH(2, 2, {frame: C.dark, edge: 0.09}), 0.5), ...cells(c, 0.6, side.map(([a, z]) => g.p(a, z)), SASH(2, 3, {frame: C.dark, edge: 0.05, bar: 0.03})), at(m, 1.4, [0.15, 1.8], SASH(2, 2, S)), ...cells([m - 1.95, m + 1.95], 0.8, [[0.12, 1.85]], DOOR(), 0.38)],
      shell: {ridge: top - 0.1, depth: 11.2},
      gable: {axis: m, neckHalf: 0.5, shoulderY: sh, clawTopY: top, corniceY: top, corniceH: 0.1, corniceHalf: 0.5, apexY: top + 1, footY: g.y(12.2), step: {steps: [[m - 0.03, sh], [0.48, top], [0.48, g.y(15.95)]], swept: true, coping: 0.12, lights: []}},
      extra: (t, f) => {
        sweptEdge(t, f, m, [[m - 0.03, sh], [0.48, top], [0.48, g.y(15.95)]], C.stone);
        archMouth(t, f, m, g.y(12.75), g.y(13.55), 0.42, {ring: C.old, dark: C.glass}, {band: 0.14, out: 0.06}); slab(t, f.f, m, g.y(12.64), 1.05, 0.1, 0.12, C.stone, 0); slab(t, f.f, m, g.y(12.75), 0.05, 1.15, 0.03, C.dark, 0.04);
        slab(t, f.f, m, g.y(14.55), 0.36, 0.36, 1.1, C.stone, 0); slab(t, f.f, m, g.y(14.35), 0.14, 0.2, 0.9, C.dark, 0);
        for (const e of [-1, 1]) lumps(t, f.f, m + e * (m - 0.32), sh + 0.15, 0, [[0, 0, 0.36, 1, 0.95, 0.5]], C.stone);
        for (const [a] of door.slice(1)) windowRail(t, f, m, 1.44, g.y(a) + 0.04, 0.9, C.iron, {out: 0.1, bars: 10}); sills(t, f, [m], 1.4, door.map(v => v[0]), C.stone); sills(t, f, c, 0.6, side.map(v => v[0]), C.hard);
        for (const y of [4.0, 7.2, 10.0]) for (const s of [0.35, m - 1.2, m + 1.2, F.L - 0.35]) slab(t, f.f, s, g.y(y), 0.06, 0.85, 0.05, C.iron, 0); for (const e of [-1, 1]) slab(t, f.f, m + e * 1.1, g.y(13.2), 0.05, 0.75, 0.05, C.iron, 0);
      }});
  }
  canalRow(b, rows, houses, {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
