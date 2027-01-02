import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {along, cells, line} from './canal-monument-row-kit';
import {gableSeat} from './canal-gables';
import {clipRing} from './canal-front-kit';
import {anchors, canalRow, sweptEdge, paneKinds, type CanalHouse, type RowSource} from './canal-house';
import source from './marnixstraat-291-295-footprints.json';

/**
 * Marnixstraat 291, 293 and 295: three old houses on the low bank of the Lijnbaansgracht, from before the Marnixstraat was raised in front of them.
 * 291 is small and plastered grey, with a spout gable on the street and another on the water; 293 (street) and 295 (water) stand back to back in dark
 * brick, each with a neck gable under a white pediment. Their lowest floor lies 1.3 m under the street, behind a wall with an iron railing, and level
 * with the quay at the back. The register says 1970 (their restoration).
 *
 * Fronts off panoramas of Gemeente Amsterdam (CC BY 4.0): the street of January 2019 and 2020 (TMX7316010203-001054_pano_0000_004868/9,
 * -001540_pano_0000_000209/210), the water of March 2021 and February 2023 (-002043_pano_0000_002666, -002968_pano_0000_000006); roofs 3DBAG; the
 * ground AHN dtm_05m (CC0): street 1.45 m NAP, the sunken yard 0.15 to 0.5, the quay 0.6. Heights count from 0.145 m NAP, the yard before 291.
 * INFERRED: the places of the windows along the two side walls, seen only at a slant.
 */
const C = {brick: 'brick', grey: 'ochre', hard: 'concrete', white: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold', glass: 'glass'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = paneKinds(C.dark, C.dark);
type P2 = [number, number];
const tag = 'w03-289', S = source as unknown as RowSource, R = S.nativeRings;
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
/** the outlines' corners: 291 [canal north, street north, street south, canal south], 293 and 295 share its long south wall */
const A = {en: R[0][6] as P2, wn: R[0][2] as P2, ws: R[0][3] as P2, es: R[0][5] as P2, ws2: R[1][2] as P2, es2: R[2][4] as P2};
const street291 = line(A.wn, A.ws), street293 = line(A.ws, A.ws2), canal295 = line(A.es2, A.es), canal291 = line(A.es, A.en), MID = R[1][3] as P2, south = [line(A.ws2, MID), line(MID, A.es2)];
/** 291 has a gable on either end: its outline is cut across at mid depth, a half for the street and a half for the water */
const MID0: P2 = [(A.wn[0] + A.en[0]) / 2, (A.wn[1] + A.en[1]) / 2];
const half = (q: -1 | 1) => clipRing(R[0], p => q * ((p[0] - MID0[0]) * street291.N[0] + (p[1] - MID0[1]) * street291.N[1]));
const ROW: RowSource = {...S, nativeRings: [half(1), R[1], R[2], half(-1)], surfaces: [...S.surfaces, ...S.surfaces.filter((_, i) => S.surfacePand[i] === 0)], surfacePand: [...S.surfacePand, ...S.surfacePand.filter(k => k === 0).map(() => 3)]};
const north = [line(A.en, MID0), line(MID0, A.wn)];
/** how far the quay and the sunken yard before 293 lie over the yard before 291 */
const QUAY = 0.45, YARD = 0.35, STREET = 1.36;

/** White casing and sill round an opening whose sash is dark. */
const cased = (t: BuildingTools, f: FR, wins: Win[]) => {
  for (const o of wins) {
    for (const e of [-1, 1]) slab(t, f.f, o.s + e * (o.w / 2 + 0.05), o.y[0], 0.11, o.y[1] - o.y[0], 0.05, C.white, 0);
    slab(t, f.f, o.s, o.y[1] - 0.01, o.w + 0.21, 0.12, 0.05, C.white, 0); slab(t, f.f, o.s, o.y[0] - 0.13, o.w + 0.3, 0.14, 0.12, C.white, 0);
  }
};
/** a front's straight gable between flat shoulders, its chimney-like top, as half widths off the axis */
const SPOUT: P2[] = [[1.62, 5.5], [0.35, 7.95], [0.35, 8.52]];
const spout = (m: number, light: {s: number; y: P2; w: number}): CanalHouse['gable'] => ({axis: m, neckHalf: 0.35, shoulderY: 5.5, footY: 5.3, clawTopY: 7.95, corniceY: 8.5, corniceH: 0.06, corniceHalf: 0.39, apexY: 8.56, crown: 'segment',
  step: {swept: true, coping: 0.08, steps: SPOUT, cut: [{s: light.s, w: light.w, y: light.y, cols: 2, rows: 2, frame: C.dark, depth: 0.06}]}});

/** The dark flat stone on the spout's top, and the zinc hopper with its pipe where the gutter between 291 and 293 comes out at `s`. */
const spoutDress = (t: BuildingTools, f: FR, m: number, s: number, foot: number) => {
  slab(t, f.f, m, 8.46, 0.92, 0.16, 0.64, C.hard, -0.55);
  slab(t, f.f, s, 5.02, 0.34, 0.36, 0.24, C.white, 0.01); slab(t, f.f, s, foot, 0.1, 5.04 - foot, 0.1, C.white, 0.02);
};
/** The neck gable both brick fronts wear: hollow shoulders, a white frieze, and a pediment with the hoist beam in it. */
function pediment(t: BuildingTools, f: FR, m: number, half: number) {
  // the brick neck with its hollow sides, standing on the wall
  const claw: P2[] = Array.from({length: 7}, (_, k) => { const a = Math.PI / 2 * k / 6; return [1.58 + (half - 1.58) * (1 - Math.sin(a)), 9.5 + 0.95 * (1 - Math.cos(a))]; });
  sweptEdge(t, f, m, claw, C.hard);
  slab(t, f.f, m, 10.42, 3.24, 0.42, 0.52, C.white, -0.44); slab(t, f.f, m, 10.8, 3.62, 0.1, 0.64, C.white, -0.44);
  poly(t, f.f, m, 10.88, [[-1.74, 0], [1.74, 0], [0, 1.02]], 0.46, C.white, -0.42);
  for (const e of [-1, 1]) { const q: P2[] = [[e * 1.9, 0], [e * 1.9, 0.12], [0, 1.2], [0, 1.05]]; poly(t, f.f, m, 10.84, e < 0 ? q.reverse() : q, 0.66, C.white, -0.44); }
  drawHoistBeam(t, f, m, 11.25, {c: C.iron, hookC: C.iron, reach: 0.7, out: 0.04, hook: {}});
}
const neck = (m: number, half: number): CanalHouse['gable'] => {
  const side: P2[] = Array.from({length: 7}, (_, k): P2 => { const a = Math.PI / 2 * k / 6; return [1.58 + (half - 1.58) * (1 - Math.sin(a)), 9.5 + 0.95 * (1 - Math.cos(a))]; });
  return {axis: m, neckHalf: 1.58, shoulderY: 9.5, footY: 8.05, clawTopY: 10.45, corniceY: 10.45, corniceH: 0.1, corniceHalf: 1.58, apexY: 10.6, crown: 'segment',
    step: {swept: true, coping: 0.01, steps: side, cut: [{s: m, w: 0.96, y: [8.35, 9.78], cols: 2, rows: 2, frame: C.dark, depth: 0.12}]}};
};
/** The casing of the light that is cut through the gable. */
const gableCasing = (t: BuildingTools, f: FR, s: number, w: number, y: P2) => cased(t, f, [{s, w, y}]);

export function buildMarnixstraat291295(_w: number, _d: number, b: BuildingTools) {
  const houses: CanalHouse[] = [], seat = (l: typeof street291, y: number) => [gableSeat(along(l, -0.3), along(l, l.L + 0.3), y)];
  const m291 = 2.1, mc = 1.86, W = 1.38;
  { // ---- 291, the street: a white wooden front below, one window over it, one in the gable
    const wins = [at(m291 + 0.03, 1.32, [2.6, 4.4], SASH(3, 3)), at(1.12, 1.6, [0.1, 2.08], SASH(3, 3)), at(3.0, 1.42, [1.4, 2.08], SASH(3, 1)), at(2.62, 0.66, [0.06, 1.3], DOOR()), at(3.38, 0.66, [0.06, 1.3], DOOR())];
    houses.push({k: 0, tag, at: street291, wall: C.grey, wins, gable: spout(m291, {s: m291, w: 0.66, y: [5.45, 6.28]}),
      shell: {ridge: 8.2, eaves: 5.5, depth: 30, steps: seat(street291, 5.3)},
      extra: (t, f) => {
        cased(t, f, wins.slice(0, 1)); gableCasing(t, f, m291, 0.66, [5.45, 6.28]); spoutDress(t, f, m291, f.len - 0.2, 2.44);
        drawHoistBeam(t, f, m291, 7.25, {c: C.iron, hookC: C.iron, hood: {}, hook: {}});
        longBand(t, f, 0.05, f.len - 0.05, 2.1, 2.34, 0.08, C.white); longBand(t, f, 0, f.len, 2.34, 2.42, 0.16, C.white);
        for (const [s, w] of [[0.2, 0.24], [2.1, 0.17], [3.83, 0.22]] as P2[]) slab(t, f.f, s, 0, w, 2.12, 0.08, C.white, 0); slab(t, f.f, 3.0, 1.29, 1.5, 0.1, 0.07, C.white, 0);
      }});
  }
  { // ---- 291, the water
    const wins = [at(mc - 0.05, 1.28, [QUAY + 0.1, 2.05], SASH(3, 3)), at(mc - 0.05, 1.02, [2.95, 4.7], SASH(2, 3))];
    houses.push({k: 3, tag, at: canal291, wall: C.grey, wins, shell: {ridge: 8.2, eaves: 5.5, depth: 30, steps: seat(canal291, 5.3)}, gable: spout(mc, {s: mc, w: 0.66, y: [5.45, 6.28]}),
      extra: (t, f) => { cased(t, f, wins); gableCasing(t, f, mc, 0.68, [5.45, 6.28]); spoutDress(t, f, mc, 0.2, 0.1); }});
  }
  { // ---- 291, along the garden
    const wins = [[at(1.25, 1.2, [0.95, 2.35], SASH(2, 3)), at(7.4, 0.85, [3.35, 4.45], SASH(2, 2))], [at(4.3, 0.85, [3.35, 4.45], SASH(2, 2))]];
    north.forEach((l, i) => houses.push({k: i ? 0 : 3, tag, at: l, wall: C.grey, wins: wins[i], shell: null, extra: (t, f) => { cased(t, f, wins[i]); longBand(t, f, i ? 0 : 0.3, f.len - (i ? 0.3 : 0), 5.22, 5.46, 0.12, C.white); }}));
  }
  const brick = (k: number, l: typeof street293, y0: number, low: (c: number[]) => Win[], more: (t: BuildingTools, f: FR, c: number[]) => void): CanalHouse => {
    const m = l.L / 2, c = [m - 1.06, m + 1.06], up = cells(c, W, [[2.95, 4.95], [5.72, 7.75]], SASH(3, 3)), lows = low(c);
    return {k, tag, at: l, wall: C.brick, wins: [...up, ...lows], gable: neck(m, m), shell: {ridge: 11.9, eaves: 9.08, depth: 30},
      extra: (t, f) => {
        cased(t, f, up); cased(t, f, lows); gableCasing(t, f, m, 0.96, [8.35, 9.78]); pediment(t, f, m, m); more(t, f, c);
        anchors(t, f, [0.28, m, l.L - 0.28].flatMap(s => [[s, 2.5], [s, 5.35]] as P2[]).concat([[m - 1.3, 9.3], [m + 1.3, 9.3]]), C.iron);
        slab(t, f.f, m, y0 - 0.02, l.L, 0.14, 0.03, C.hard, 0);
      }};
  };
  houses.push(brick(1, street293, YARD, c => [at(c[0], 1.34, [YARD + 0.1, 2.08], SASH(3, 3)), at(c[1] - 0.32, 0.8, [YARD, 2.08], DOOR()), at(c[1] + 0.47, 0.62, [YARD + 0.15, 2.08], SASH(2, 3))], () => {}));
  houses.push(brick(2, canal295, QUAY, c => [at(c[0] - 0.38, 0.72, [QUAY + 0.15, 2.18], SASH(2, 3)), at(c[0] + 0.42, 0.74, [QUAY, 2.18], DOOR()), at(c[1], 1.34, [QUAY + 0.15, 2.18], SASH(3, 3))], () => {}));
  { // ---- the long wall of 293 and 295 on the gardens: the windows begin behind the birch
    const c = [8.2, 10.3, 12.4, 14.5, 16.6], half = south[0].L;
    south.forEach((l, i) => {
      const own = cells(c.filter(s => (s < half) === (i === 0)).map(s => s - i * half), 0.9, [[3.05, 4.9], [5.85, 7.65]], SASH(2, 3));
      houses.push({k: i + 1, tag, at: l, wall: C.brick, wins: own, shell: null, extra: (t, f) => { cased(t, f, own); longBand(t, f, i ? 0 : 0.5, f.len - (i ? 0.5 : 0), 8.82, 9.06, 0.14, C.white); }});
    });
  }
  canalRow(b, ROW, houses, {stone: C.white, frame: C.frame, dark: C.dark, roof: C.tile});
  areaWall(b);
}

/** The wall that holds the street up before the sunken yard, with its iron railing: RD corners off AHN dtm_05m, north to south. */
function areaWall(b: BuildingTools) {
  const [x0, y0] = source.anchorRD, edge: P2[] = ([[120233.5, 487514.6], [120231.9, 487510.1], [120230.5, 487506.2], [120228.8, 487501.6]] as P2[]).map(([x, y]) => [x - x0, y0 - y]);
  for (let k = 0; k + 1 < edge.length; k++) {
    const l = line(edge[k], edge[k + 1]), f = {origin: l.A, tangent: l.U, n: l.N} as FR['f'], n = Math.round(l.L / 1.75), m = l.L / 2;
    slab(b, f, m, -0.4, l.L, STREET + 0.32, 0.28, C.brick, -0.28); slab(b, f, m, STREET - 0.08, l.L, 0.2, 0.36, C.hard, -0.32);
    // the pavement's last flags before the wall: the ground's 2 m grid rounds its edge off, and the street sank 0.3 m against the wall
    slab(b, f, m, STREET - 0.45, l.L + 0.1, 0.5, 1.2, C.hard, 0.02);
    for (const y of [0.55, 1.02]) slab(b, f, m, STREET + y, l.L, 0.045, 0.045, C.iron, -0.16);
    for (let j = k ? 1 : 0; j <= n; j++) { const s = Math.min(l.L - 0.04, Math.max(0.04, l.L * j / n)); slab(b, f, s, STREET + 0.1, 0.07, 1.0, 0.07, C.iron, -0.175); for (const [y, w] of [[0.12, 0.13], [0.5, 0.11], [1.1, 0.12]]) slab(b, f, s, STREET + y, w, w, w, C.iron, -0.14 - w / 2); }
  }
}
