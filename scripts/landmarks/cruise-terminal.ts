import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {letterBoxes, rod} from './figure-kit';
import {put, slab, type Frame} from './nearbar-kit';

/**
 * The Passenger Terminal Amsterdam (HOK / Larry Malcic, 2000), the west half of the IJ-toren's pand: a wave-shaped glass hall
 * on a base of red tiles, with the glazed entrance on Piet Heinkade under its suspended canopy and the brick head building
 * towards the tower. Read off six street panoramas of 2025-06-17 (recording_2025-06-17_09-10-34_01422 to _01452) over the
 * 3DBAG roof heights. The merged 3DBAG shell drew the hall as grey facets over a blank orange wall (feedback 507f1877).
 *
 * Everything is placed in the building's own axes: `a` runs along Piet Heinkade (east, bearing 106), `d` towards it (south),
 * both in metres from the model's anchor.
 */
const TURN = 16.2 * Math.PI / 180, C = Math.cos(TURN), S = Math.sin(TURN);
const SOUTH: Frame = {origin: [0, 0], tangent: [C, S], n: [-S, C]};
const at = (a: number, y: number, d: number) => new T.Vector3(a * C - d * S, y, a * S + d * C);
/** A surface's extent in the building's axes. */
export function terminalPlan(ring: readonly (readonly number[])[]) {
  const a = ring.map(p => p[0] * C + p[2] * S), d = ring.map(p => -p[0] * S + p[2] * C);
  return {a0: Math.min(...a), a1: Math.max(...a), d0: Math.min(...d), d1: Math.max(...d)};
}

/** Light grey steel: canopies, poles and louvres stand clear of the walls, where the opening checks would read `white` or `dark` as window trim. */
const STEEL = 'concrete';
/** The street front's plane, the base's top (the terrace) and the hall's two glass walls. */
const FRONT = 26.3, TOP = 11.3, HALL_S = 22, HALL_N = -20;
/** The hall's outline from its west foot over the crown to its low east end: the west end leans out like a hull. */
export const HALL: readonly (readonly [number, number])[] = [
  [-93.6, TOP], [-95.2, 12.6], [-96.2, 14.4], [-96.4, 16.2], [-95.8, 18], [-94, 19.9], [-91.2, 21.7], [-87.5, 23.4], [-82.5, 24.7], [-77, 25.2], [-71.5, 24.9],
  [-61, 23], [-50, 20.7], [-39.5, 18.4], [-29, 16.3], [-19, 15.1],
];
/** Where the glass shell of the west end passes into the louvred roof. */
const SHELL_TO = 7;
/** The outline's height over the terrace at `a`, on the roof side. */
export function hallTop(a: number): number {
  const west = HALL.findIndex((_, i) => i > 0 && HALL[i][0] > HALL[i - 1][0]) - 1;
  for (let i = west; i + 1 < HALL.length; i++) if (a <= HALL[i + 1][0]) { const f = (a - HALL[i][0]) / (HALL[i + 1][0] - HALL[i][0]); return HALL[i][1] + Math.max(0, f) * (HALL[i + 1][1] - HALL[i][1]); }
  return HALL[HALL.length - 1][1];
}
/** The outline's west and east end at height `y`. */
export function hallSpan(y: number): [number, number] {
  const xs: number[] = [];
  const ring = [...HALL, [HALL[HALL.length - 1][0], TOP] as const];
  for (let i = 0; i + 1 < ring.length; i++) { const [a, p] = ring[i], [c, q] = ring[i + 1]; if ((p <= y) !== (q <= y)) xs.push(a + (c - a) * (y - p) / (q - p)); }
  return [Math.min(...xs), Math.max(...xs)];
}

function mesh(b: BuildingTools, tris: T.Vector3[], colour: string) {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(tris.flatMap(p => [p.x, p.y, p.z]), 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(tris.flatMap(() => [0, 0]), 2));
  g.setIndex(tris.map((_, i) => i));
  g.computeVertexNormals();
  b.add(g, colour as never);
}

export function buildCruiseTerminal(b: BuildingTools) {
  const box = (a0: number, a1: number, y0: number, y1: number, d0: number, d1: number, colour: string) =>
    put(b, SOUTH, new T.BoxGeometry(a1 - a0, y1 - y0, d1 - d0).translate(0, (y1 - y0) / 2, (d1 - d0) / 2), (a0 + a1) / 2, y0, d0, colour);
  const beam = (p: T.Vector3, q: T.Vector3, r: number, colour: string, seg = 4) => b.add(rod(p, q, r, seg), colour as never);
  /** A glazed field on a plane facing the street: glass, uprights and rails standing off it. */
  const glazing = (a0: number, a1: number, y0: number, y1: number, d: number, cols: number, rails: readonly number[], bar: string, glass = 'glass', w = 0.09) => {
    slab(b, SOUTH, (a0 + a1) / 2, y0, a1 - a0, y1 - y0, 0.06, glass, d);
    for (let i = 0; i <= cols; i++) slab(b, SOUTH, a0 + w / 2 + (a1 - a0 - w) * i / cols, y0, w, y1 - y0, 0.2, bar, d);
    for (const y of rails) slab(b, SOUTH, (a0 + a1) / 2, y - w / 2, a1 - a0, w, 0.13, bar, d);
  };

  // ---- the base ----
  box(-102, -57, 0, TOP, -24.6, FRONT, 'brick');
  box(-57, -23.6, 0, TOP, -24.6, FRONT - 0.3, 'slate');
  box(-23.6, -17, 0, TOP, -24.6, FRONT, 'brick');
  box(-17, 13.8, 0, TOP, -11, FRONT, 'brick');
  box(-101.8, -17, TOP, TOP + 0.12, -24.4, FRONT - 0.35, 'concrete');
  box(-17, 13.6, TOP, TOP + 0.12, -10.8, FRONT - 0.35, 'concrete');

  // West part: a brick corner, then one long band of glass over the brick with its shops.
  glazing(-96.4, -65.1, 7.6, 10.7, FRONT, 16, [10.05], 'dark');
  slab(b, SOUTH, (-96.4 - 57) / 2, 10.7, 39.4, 0.68, 0.12, STEEL, FRONT);
  for (const [a0, a1] of [[-96, -91.2], [-90.2, -85.8]]) { slab(b, SOUTH, (a0 + a1) / 2, 5.3, a1 - a0, 0.6, 0.04, 'dark', FRONT); slab(b, SOUTH, (a0 + a1) / 2, 5.25, a1 - a0, 0.08, 0.12, 'concrete', FRONT); }
  slab(b, SOUTH, -93.5, 0, 16.6, 0.7, 0.06, 'dark', FRONT);
  for (const a of [-82.6, -76.4, -70.2]) {
    glazing(a - 2.3, a + 2.3, 3.75, 5.15, FRONT, 2, [], 'dark');
    slab(b, SOUTH, a, 2.95, 4.6, 0.62, 0.2, 'slate', FRONT);
    glazing(a - 2.3, a + 2.3, 0.35, 2.85, FRONT, 4, [2.2], 'dark');
  }
  // The walkway in front of the glass band, hung with a strip of coloured pictures.
  slab(b, SOUTH, -78.8, 6.35, 25.6, 0.22, 2.4, STEEL, FRONT);
  slab(b, SOUTH, -78.8, 7.55, 25.6, 0.07, 0.08, STEEL, FRONT + 2.34);
  const strip = ['pink', 'gold', 'green', 'red', 'bronze', 'gold', 'green', 'pink'], bays = 16, wide = 25.6 / bays;
  for (let i = 0; i < bays; i++) {
    const a = -91.6 + wide * (i + 0.5);
    slab(b, SOUTH, a, 6.6, wide - 0.1, 0.42, 0.05, strip[i % 8], FRONT + 2.36); slab(b, SOUTH, a, 7.02, wide - 0.1, 0.42, 0.05, strip[(i * 3 + 2) % 8], FRONT + 2.36);
    if (i % 2 === 0) beam(at(a, 5.4, FRONT), at(a, 6.4, FRONT + 2.2), 0.06, STEEL);
  }

  // The glass stair tower standing out of the front, in a pale steel grid.
  {
    const a0 = -64.9, a1 = -58.7, d1 = 29.7, y0 = 2.7, y1 = 16.6, bar = 0.11;
    box(a0 + 0.15, a1 - 0.15, 0, y0, FRONT, d1 - 0.2, 'brick'); slab(b, SOUTH, (a0 + a1) / 2, 0, a1 - a0 - 0.2, 0.8, 0.05, 'dark', d1 - 0.2);
    box(a0 + 0.05, a1 - 0.05, y0, y1 - 0.05, HALL_S, d1 - 0.05, 'glass');
    for (let i = 0; i <= 4; i++) box(a0 + (a1 - a0 - bar) * i / 4, a0 + (a1 - a0 - bar) * i / 4 + bar, y0, y1, d1 - 0.08, d1 + 0.03, STEEL);
    for (const [e, f] of [[a0 - 0.02, a0 + 0.09], [a1 - 0.09, a1 + 0.02]]) for (const d of [23.6, 25.6, 27.6]) box(e, f, d < FRONT ? TOP : y0, y1, d, d + bar, STEEL);
    for (let k = 0; k <= 7; k++) { const y = y0 + (y1 - y0 - bar) * k / 7, d0 = y < TOP ? FRONT : HALL_S; box(a0 - 0.03, a1 + 0.03, y, y + bar, d1 - 0.06, d1 + 0.05, STEEL); for (const [e, f] of [[a0 - 0.03, a0 + 0.06], [a1 - 0.06, a1 + 0.03]]) box(e, f, y, y + bar, d0, d1 - 0.06, STEEL); }
    // The stairs behind the glass, as pale flights just under its face.
    for (let k = 0; k < 4; k++) { const y = 3.4 + k * 3.2, w = k % 2 ? -1 : 1; beam(at(-61.8 - w * 2.2, y, d1 - 0.05), at(-61.8 + w * 2.2, y + 2.6, d1 - 0.05), 0.1, STEEL); }
  }

  // The entrance: glass from the pavement to the terrace, a canopy hung from it on rods, the name standing on its edge.
  glazing(-57, -23.6, 0.1, 10.7, FRONT - 0.3, 14, [2.7, 5.2, 7.9], 'dark');
  slab(b, SOUTH, -40.3, 10.7, 33.4, 0.68, 0.42, STEEL, FRONT - 0.3);
  for (const a of [-41.4, -33.8]) glazing(a - 1.85, a + 1.85, 0.05, 2.6, FRONT - 0.05, 4, [2.55], STEEL);
  slab(b, SOUTH, -37.5, 5.1, 20, 0.16, 4.7, STEEL, FRONT);
  slab(b, SOUTH, -37.5, 4.95, 20.2, 0.36, 0.12, STEEL, FRONT + 4.7);
  for (const a of [-43.8, -37.5, -31.2]) for (const s of [-1, 1]) beam(at(a, 9.1, FRONT), at(a + 2.7 * s, 5.25, FRONT + 4.5), 0.05, STEEL);
  for (const g of letterBoxes('PASSENGER TERMINAL AMSTERDAM', 0.95, 16.5, 0.14)) put(b, SOUTH, g.scale(1, 1.55, 1), -37.5, 5.88, FRONT + 4.66, STEEL);

  // The head building towards the tower: five window groups over shop glass, thin sunshades over both.
  for (let i = 0; i < 5; i++) {
    const a = -18.4 + 6.65 * i, w = 5.3;
    glazing(a - w / 2, a + w / 2, 8.15, 10.45, FRONT, 4, [], 'dark');
    slab(b, SOUTH, a, 10.62, w + 0.5, 0.1, 1.1, STEEL, FRONT);
    slab(b, SOUTH, a, 6.72, w + 0.5, 0.1, 1.1, STEEL, FRONT);
    if (!i) { glazing(a - w / 2, a + w / 2, 5.1, 6.6, FRONT, 4, [], 'dark'); slab(b, SOUTH, a + 1.4, 0, 1.6, 2.6, 0.08, 'dark', FRONT); continue; }
    glazing(a - w / 2, a + w / 2, 5.0, 6.55, FRONT, 2, [], 'dark'); slab(b, SOUTH, a, 4.1, w, 0.8, 0.14, 'slate', FRONT);
    glazing(a - w / 2, a + w / 2, 0.4, 4.0, FRONT, 4, [2.6], 'dark');
  }

  // The terrace's glass balustrade.
  for (const [a0, a1] of [[-102, -65], [-58.6, 13.6]]) { slab(b, SOUTH, (a0 + a1) / 2, TOP, a1 - a0, 1.05, 0.06, 'frame', FRONT - 0.3); slab(b, SOUTH, (a0 + a1) / 2, TOP + 1.02, a1 - a0, 0.08, 0.14, STEEL, FRONT - 0.34); }

  // ---- the hall ----
  const N = HALL.length, east = HALL[N - 1][0], foot: [number, number] = [east, TOP];
  for (const [d, s] of [[HALL_S, 1], [HALL_N, -1]] as const) {
    const tris: T.Vector3[] = [], shape = [...HALL, foot].map(([a, y]) => new T.Vector2(a, y));
    for (const [i, j, k] of T.ShapeUtils.triangulateShape(shape, [])) {
      const [p, q, r] = [shape[i], shape[j], shape[k]], ccw = (q.x - p.x) * (r.y - p.y) - (r.x - p.x) * (q.y - p.y) > 0;
      for (const v of ccw === (s > 0) ? [p, q, r] : [p, r, q]) tris.push(at(v.x, v.y, d));
    }
    mesh(b, tris, 'glass');
  }
  /** A closed sheet over the outline's points i0..i1: `lift` over the hall's own skin, `thick` deep. */
  const quad = (i: number, d0: number, d1: number, y = 0): T.Vector3[] => { const [[a, p], [c, q]] = [HALL[i], HALL[i + 1]]; return [at(a, p + y, d0), at(a, p + y, d1), at(c, q + y, d1), at(a, p + y, d0), at(c, q + y, d1), at(c, q + y, d0)]; };
  const flat = (p: T.Vector3, q: T.Vector3, r: T.Vector3, v: T.Vector3) => [p, q, r, p, r, v];
  mesh(b, [...Array.from({length: N - 1}, (_, i) => quad(i, HALL_N, HALL_S)).flat(),
    ...flat(at(east, TOP, HALL_S), at(east, TOP, HALL_N), at(east, HALL[N - 1][1], HALL_N), at(east, HALL[N - 1][1], HALL_S)),
    ...flat(at(HALL[0][0], TOP, HALL_N), at(east, TOP, HALL_N), at(east, TOP, HALL_S), at(HALL[0][0], TOP, HALL_S))], 'glass');
  {
    const n0 = HALL_N - 0.5, n1 = HALL_S + 0.5, lift = 0.22, under = 0.05, roof: T.Vector3[] = [], [a0, y0] = HALL[SHELL_TO], y1 = HALL[N - 1][1];
    for (let i = SHELL_TO; i + 1 < N; i++) {
      const [[a, p], [c, q]] = [HALL[i], HALL[i + 1]], low = quad(i, n0, n1, under);
      roof.push(...quad(i, n0, n1, lift), low[0], low[2], low[1], low[3], low[5], low[4]);
      roof.push(...flat(at(a, p + under, n1), at(c, q + under, n1), at(c, q + lift, n1), at(a, p + lift, n1)), ...flat(at(c, q + under, n0), at(a, p + under, n0), at(a, p + lift, n0), at(c, q + lift, n0)));
    }
    roof.push(...flat(at(a0, y0 + under, n0), at(a0, y0 + under, n1), at(a0, y0 + lift, n1), at(a0, y0 + lift, n0)), ...flat(at(east, y1 + under, n1), at(east, y1 + under, n0), at(east, y1 + lift, n0), at(east, y1 + lift, n1)));
    mesh(b, roof, 'slate');
  }
  // The pale tube along both edges of the outline.
  for (const d of [HALL_S + 0.2, HALL_N - 0.2]) for (let i = 0; i + 1 < N; i++) beam(at(HALL[i][0], HALL[i][1] - 0.1, d), at(HALL[i + 1][0], HALL[i + 1][1] - 0.1, d), 0.24, STEEL, 6);
  // The glass walls' grid: uprights every 4.2 m with a finer one between, rails every 2.6 m.
  for (let a = -92.4, i = 0; a < east; a += 2.1, i++) { const w = i % 2 ? 0.07 : 0.16; for (const s of [HALL_S, HALL_N - 0.12]) box(a - w / 2, a + w / 2, TOP, hallTop(a) - 0.1, s, s + 0.12, 'dark'); }
  for (let y = 13.7; y < 24.5; y += 2.3) { const [a0, a1] = hallSpan(y); for (const s of [HALL_S, HALL_N - 0.1]) box(a0 + 0.1, a1 - 0.1, y - 0.05, y + 0.05, s, s + 0.1, 'dark'); }
  // The shell's ribs, across and along.
  for (let i = 1; i <= SHELL_TO; i++) beam(at(HALL[i][0], HALL[i][1], HALL_N), at(HALL[i][0], HALL[i][1], HALL_S), 0.07, 'dark');
  for (let d = HALL_N + 4.2; d < HALL_S - 1; d += 4.2) for (let i = 0; i < SHELL_TO; i++) beam(at(HALL[i][0], HALL[i][1], d), at(HALL[i + 1][0], HALL[i + 1][1], d), 0.06, 'dark');
  // The sun louvres on the roof's edge, and bars across the roof.
  for (let a = -87; a < east; a += 1.5) {
    const y = hallTop(a), g = new T.BoxGeometry(0.75, 0.08, 2.6); g.rotateZ(Math.atan2(hallTop(a + 0.5) - hallTop(a - 0.5), 1) - 0.35);
    put(b, SOUTH, g, a, y + 0.5, HALL_S - 0.7, STEEL);
  }
  for (let a = -84; a < east; a += 6.3) box(a - 0.12, a + 0.12, hallTop(a) - 0.1, hallTop(a) + 0.34, HALL_N, HALL_S - 2.2, STEEL);

  // East of the hall the roof runs on as an open steel frame over the terrace, round a closed plant room.
  box(-15, -4.8, TOP, 14.4, -3, 11.3, 'slate');
  for (let y = TOP + 0.5; y < 14.2; y += 0.55) slab(b, SOUTH, -9.9, y, 10.2, 0.12, 0.14, STEEL, 11.3);
  const low = (a: number) => 15 - (a - east) * 0.075;
  for (const d of [-8, -1, 6, 13, 20]) {
    beam(at(east, low(east), d), at(11, low(11), d), 0.14, STEEL);
    for (const a of [-3, 11]) beam(at(a, TOP, d), at(a, low(a), d), 0.1, STEEL);
  }
  for (const a of [-12, -3, 4, 11]) beam(at(a, low(a) + 0.12, -8), at(a, low(a) + 0.12, 20), 0.09, STEEL);

  // ---- the forecourt ----
  // The car park's glass pavilion and its six bent ventilation pipes, three to a side.
  box(-43.8, -36.6, 0, 3.2, 37.8, 42.2, 'glass'); box(-44, -36.4, 3.2, 3.42, 37.6, 42.4, STEEL);
  for (let i = 0; i <= 6; i++) for (const d of [37.72, 42.18]) { const a = -43.8 + 7.1 * i / 6; box(a, a + 0.1, 0, 3.2, d, d + 0.1, 'dark'); }
  for (const [a0, side] of [[-46.4, -1], [-27.6, 1]] as const) for (let i = 0; i < 3; i++) {
    const d = 38.6 + i * 1.35, R = 0.75, r = 0.52, stem = at(a0, 0, d);
    b.add(new T.CylinderGeometry(r, r, 4.1, 12, 1, true).translate(stem.x, 2.05, stem.z), STEEL as never);
    const bend = new T.TorusGeometry(R, r, 10, 6, Math.PI / 2); bend.translate(-R, 0, 0); if (side > 0) bend.rotateY(Math.PI);
    put(b, SOUTH, bend, a0, 4.1, d, STEEL);
    const mouth = new T.CylinderGeometry(r + 0.16, r, 0.6, 12, 1, true).rotateZ(-side * Math.PI / 2); put(b, SOUTH, mouth, a0 + side * (R + 0.3), 4.1 + R, d, STEEL);
    const dark = new T.CircleGeometry(r + 0.02, 12).rotateY(side * Math.PI / 2); put(b, SOUTH, dark, a0 + side * (R + 0.35), 4.1 + R, d, 'slate');
  }
  // Flagpoles before the head building.
  const flags = [['pink', 'gold', 'green'], ['red', STEEL, 'bronze'], ['bronze', 'bronze', 'bronze'], ['red', 'slate', 'red'], ['gold', 'gold', 'red'], ['green', 'gold', 'green']];
  flags.forEach((stripes, i) => {
    const a = -21.5 + i * 5.7, d = i % 2 ? 36.2 : 35;
    beam(at(a, 0, d), at(a, 12.2, d), 0.09, STEEL, 6);
    stripes.forEach((colour, k) => {
      const y1 = 11.9 - k * 0.72, wave = [0, 0.16, -0.08, 0.1], tris: T.Vector3[] = [];
      for (let j = 0; j < 3; j++) {
        const p = (q: number, y: number) => at(a + 0.1 + q * 1.15, y - q * 0.16, d + wave[q]);
        const v = [p(j, y1 - 0.72), p(j + 1, y1 - 0.72), p(j + 1, y1), p(j, y1)];
        tris.push(v[0], v[1], v[2], v[0], v[2], v[3], v[0], v[2], v[1], v[0], v[3], v[2]);
      }
      mesh(b, tris, colour);
    });
  });
}

/** The office tower's lower wing on Piet Heinkade: blue glass in pale bands, its front leaning out over the glazed entrance. */
export function buildTowerWing(b: BuildingTools) {
  const box = (a0: number, a1: number, y0: number, y1: number, d0: number, d1: number, colour: string) =>
    put(b, SOUTH, new T.BoxGeometry(a1 - a0, y1 - y0, d1 - d0).translate(0, (y1 - y0) / 2, (d1 - d0) / 2), (a0 + a1) / 2, y0, d0, colour);
  const banded = (a0: number, a1: number, d0: number, d1: number, y0: number, y1: number, storey: number, bay: number) => {
    box(a0, a1, y0, y1, d0, d1, 'blue'); box(a0 + 0.1, a1 - 0.1, y1, y1 + 0.3, d0, d1 - 0.1, 'dark');
    for (let y = y0; y < y1 - 0.6; y += storey) for (const [z, h] of [[0, 0.62], [0.85, 0.42]]) box(a0 - 0.07, a1 + 0.07, y + z, y + z + h, d0 + 1, d1 + 0.07, 'frame');
    const n = Math.round((a1 - a0) / bay), m = Math.round((d1 - d0) / bay);
    for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; box(a - 0.05, a + 0.05, y0, y1, d1, d1 + 0.13, 'dark'); }
    for (let i = 1; i < m; i++) { const d = d0 + (d1 - d0) * i / m; for (const [e, f] of [[a0 - 0.13, a0], [a1, a1 + 0.13]]) box(e, f, y0, y1, d - 0.05, d + 0.05, 'dark'); }
  };
  box(13.75, 26.9, 0, 20.4, -6.9, -0.45, 'blue');
  banded(13.7, 18, -0.5, 24.4, 0, 31.4, 2.35, 1.45);
  banded(18, 27.05, -0.5, 26, 7.3, 31.4, 3.45, 1.8);
  // The entrance below: a dark frame, tall glass set back, and the building's two letters.
  box(18, 27, 0, 7.3, -0.4, 23.5, 'slate'); slab(b, SOUTH, 22.5, 0.1, 8.8, 7, 0.1, 'glass', 23.5);
  for (let i = 0; i <= 6; i++) { const a = 18.2 + 8.6 * i / 6; slab(b, SOUTH, a, 0.1, 0.12, 6.9, 0.22, 'dark', 23.5); }
  for (const y of [2.8, 5]) slab(b, SOUTH, 22.5, y, 8.7, 0.12, 0.16, 'dark', 23.5);
  box(18, 27.05, 6.95, 7.3, 23.6, 26.1, 'slate'); for (const a of [18.3, 26.75]) box(a - 0.25, a + 0.25, 0, 7, 25.4, 25.9, 'slate');
  for (const g of letterBoxes('UP', 1.5, 3, 0.16)) for (const k of [0, 0.14]) put(b, SOUTH, g.clone().scale(1.25, 1.25, 1), 21.6 + k, 5.1 + k / 2, 23.75 + k / 10, STEEL);
  slab(b, SOUTH, 23.2, 2.7, 3.4, 0.35, 1.4, STEEL, 23.6);
}
