import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {archSlab, poly, put, slab, type Frame} from './nearbar-kit';
import {strut, type Col, type FR} from './modern-front-kit';
import {longBand, retailBay, type Front, type P2, type Win} from './hand-block-kit';
import {front, line, windowKinds, type Line} from './canal-monument-row-kit';
import {archBand, at, quayRow, type RowSource} from './quay-row-kit';
import {hipBoxes, joinShells, lump, prisms, raiseBoxes, sides, type HipBox} from './hip-block-kit';
import source from './muntplein-2-4-footprints.json';

/**
 * The block between the Muntplein, the Rokin and the Kalverstraat: a brown brick shop palace with stone window heads, an openwork parapet
 * and two round stair towers, a glass department-store front of the 1960s with a brick stair shaft beside it, and two dark red brick
 * ends banded in ochre stone. Street fronts are measured on straightened municipal panoramas of 2018 to 2022; roof levels come from the
 * national height scan.
 */
const C = {brick: 'brick', red: 'pink', ochre: 'ochre', stone: 'stone', white: 'sandstone', grey: 'concrete', dark: 'dark', glassy: 'blue', copper: 'green', frame: 'frame', roof: 'slate', black: 'bronze'} as const satisfies Record<string, Col>;
const {SASH} = windowKinds(C.frame, C.dark);
type V2 = [number, number];
const TOP = 21.7, ROWS: V2[] = [[6.7, 9.35], [10.6, 13.05], [14.45, 16.85], [18.1, 19.95]];

/** An open shop window: the live layer fills it with the shop's own front, room and name (David's yes of 2026-12-26). */
const open = (s: number, w: number, top: number): Win => retailBay(s, w, [0.15, top]);
/** A shop opening or a door, glazed. */
const shop = (s: number, w: number, y: V2, cols: number, bar?: number, head?: number): Win => at(s, w, y, {depth: 0.3, edge: 0.09, bar: 0.07, cols, rows: 1, bars: bar ? [bar - y[0]] : undefined, frame: head ? C.frame : C.black, sill: false}, head ? {head: {spring: head, segmental: true}} as Partial<Win> : {});

// ---- the brown brick palace
/** A window column: middle and width. */
const sash = (list: V2[]): Win[] => list.flatMap(([s, w]) => ROWS.map(y => at(s, w, y, {...SASH(1, 1), bars: [(y[1] - y[0]) * 0.68], sill: false})));
type Palace = {cols: V2[]; arches: V2[]; doors?: number[]; piers?: [boolean, boolean]};
function palace(tag: string, L: Line, p: Palace): Front {
  const doors = (p.doors ?? []).map(s => at(s, 0.95, [0.35, 3.6], {depth: 0.3, back: C.dark, frame: C.frame, cols: 1, rows: 1, bars: [2.3], sill: false}));
  return front(tag, L, [[99, C.brick]], [...sash(p.cols), ...p.arches.flatMap(([s, w]) => [open(s, w, 3.5), shop(s, w, [3.65, 5.15], 3, undefined, 4.35)]), ...doors], (t, F) => {
    longBand(t, F, 0, F.len, 6.0, 6.14, 0.06, C.brick);
    for (const [s, w] of p.cols) for (const y of ROWS) { slab(t, F.f, s, y[0] - 0.13, w + 0.2, 0.13, 0.12, C.brick, 0); archBand(t, F, s, y[1] + 0.02, w + 0.3, 0.14, C.brick, 0.2, 0.05); for (const g of [-1, 1]) slab(t, F.f, s + g * (w / 2 + 0.05), y[1] - 0.22, 0.22, 0.36, 0.07, C.stone, 0); }
    // the shop arches on stone feet
    for (const [s, w] of p.arches) { archBand(t, F, s, 4.35, w + 0.5, 1.05, C.brick, 0.34, 0.1); for (const g of [-1, 1]) { slab(t, F.f, s + g * (w / 2 + 0.2), 0, 0.36, 4.0, 0.12, C.stone, 0); slab(t, F.f, s + g * (w / 2 + 0.24), 3.9, 0.46, 0.5, 0.2, C.stone, 0); } slab(t, F.f, s, 3.3, w - 0.06, 0.55, 0.06, C.black, -0.12); }
    for (const s of p.doors ?? []) { slab(t, F.f, s, 3.62, 1.35, 0.35, 0.16, C.stone, 0); poly(t, F.f, s, 3.97, [[-0.6, 0], [0.6, 0], [0, 0.75]], 0.12, C.stone, 0); for (const g of [-1, 1]) slab(t, F.f, s + g * 0.62, 0, 0.26, 3.62, 0.09, C.stone, 0); }
    // the openwork parapet: dark holes between small stone uprights under a cap
    longBand(t, F, 0, F.len, 20.35, 20.5, 0.14, C.stone); longBand(t, F, 0, F.len, 20.5, 21.35, 0.04, C.black); const n = Math.round(F.len / 0.42); for (let k = 0; k < n; k++) { slab(t, F.f, (k + 0.5) * F.len / n, 20.5, 0.2, 0.85, 0.12, C.stone, 0); }
    longBand(t, F, 0, F.len, 21.35, 21.5, 0.2, C.stone); longBand(t, F, 0, F.len, 21.5, TOP + 0.1, 0.28, C.brick);
    for (const [on, s] of [[p.piers?.[0], 0.45], [p.piers?.[1], F.len - 0.45]] as [boolean, number][]) if (on) { slab(t, F.f, s, 20.1, 0.85, 2.1, 0.22, C.brick, 0); slab(t, F.f, s, 22.2, 1.0, 0.16, 0.34, C.stone, 0); lump(t, F, s, 7.6, 0.32, 0.6, 0.42, C.stone, 0); slab(t, F.f, s, 6.7, 0.5, 0.35, 0.4, C.stone, 0); }
  });
}
/** A round stair tower with a green cone: lights on three floors, an open belfry and an arched door, all facing `n`. */
function tower(b: BuildingTools, o: P2, n: P2, r: number, top = 25.4) {
  const f: Frame = {origin: o, tangent: [-n[1], n[0]], n: [n[0], n[1]]}; f.tangent = [n[1], -n[0]];
  strut(b, [o[0], 0, o[1]], [o[0], top, o[1]], r, C.brick, 14); for (const [y, h, d] of [[4.0, 0.3, 0.16], [16.6, 0.25, 0.14], [top - 0.1, 0.3, 0.2]]) strut(b, [o[0], y, o[1]], [o[0], y + h, o[1]], r + d, C.stone, 14);
  const k = Math.sqrt(r * r - 0.45 * 0.45); archSlab(b, f, 0, 0.1, 1.35, 3.3, 0.4, C.black, k - 0.28, 6); archSlab(b, f, 0, 0.1, 0.95, 2.95, 0.06, C.glassy, k + 0.12, 6);
  for (const y of [5.6, 9.95, 14.0]) { archSlab(b, f, 0, y, 0.86, 2.0, 0.24, C.stone, k - 0.16, 6); archSlab(b, f, 0, y + 0.1, 0.64, 1.78, 0.04, C.glassy, k + 0.08, 6); slab(b, f, 0, y + 1.05, 0.64, 0.07, 0.03, C.stone, k + 0.12); }
  for (let i = -1; i <= 1; i++) { const a = i * Math.PI / 3, c = Math.cos(a), s = Math.sin(a), m: P2 = [n[0] * c - n[1] * s, n[0] * s + n[1] * c], g: Frame = {origin: o, tangent: [m[1], -m[0]], n: m}; archSlab(b, g, 0, 22.4, 0.66, 2.3, 0.2, C.stone, k - 0.12, 6); archSlab(b, g, 0, 22.5, 0.46, 2.1, 0.03, C.black, k + 0.08, 6); }
  put(b, f, new T.ConeGeometry(r + 0.3, 2.7, 10).translate(0, 1.35, 0), 0, top + 0.2, 0, C.copper); put(b, f, new T.SphereGeometry(0.14, 6, 5), 0, top + 2.95, 0, C.copper);
}

// ---- the glass store front
const TIERS: V2[] = [[6.5, 9.8], [10.12, 13.45], [13.77, 17.2]];
/** Glass from `s0` to `s1` in bays cut at `cuts`, three tiers of narrow panes in white steel, white boards round it. */
function curtain(tag: string, L: Line, s0: number, s1: number, cuts: number[], shops: Win[], more: Win[] = [], brickFrom?: V2): Front {
  const e = [s0, ...cuts, s1], bays = e.slice(1).map((v, k): V2 => [e[k] + 0.09, v - 0.09]);
  return front(tag, L, [[6.2, C.grey], [99, C.white]], [...bays.flatMap(([a, z]) => TIERS.map(y => at((a + z) / 2, z - a, y, {depth: 0.12, edge: 0.06, bar: 0.055, cols: Math.max(2, Math.round((z - a) / 0.56)), rows: 3, frame: C.frame, sill: false}))), ...shops, ...more], (t, F) => {
    longBand(t, F, s0, s1, 17.28, 18.35, 0.28, C.white); for (const y of [6.2, 9.85, 13.5]) longBand(t, F, s0, s1, y, y + 0.24, 0.24, C.white); for (const s of e) slab(t, F.f, Math.min(s1 - 0.09, Math.max(s0 + 0.09, s)), 6.2, 0.18, 11.1, 0.2, C.white, 0);
    if (!brickFrom && s1 > 9) longBand(t, F, s0, s1, 4.05, 4.2, 0.95, C.black); longBand(t, F, s0, s1, 0, 0.55, 0.05, C.grey); if (brickFrom) slab(t, F.f, (brickFrom[0] + brickFrom[1]) / 2, 0, brickFrom[1] - brickFrom[0], 18.2, 0.06, C.grey, 0);
  });
}
const glazing = (list: [number, number][]): Win[] => list.flatMap(([a, z]) => [open((a + z) / 2, z - a, 3.95), shop((a + z) / 2, z - a, [4.25, 4.95], Math.max(1, Math.round((z - a) / 1.1)))]);

// ---- the red ends with ochre bands
/** `bays` of three lights between banded piers; `y` gives the rows, `top` the parapet. */
function banded(tag: string, L: Line, bays: V2[], rows: V2[], top: number, shops: V2[], edge = true, pier?: number): Front {
  const lights = bays.flatMap(([a, z]) => { const n = Math.max(1, Math.round((z - a) / 1.15)), p = (z - a) / n; return Array.from({length: n}, (_, k): V2 => [a + (k + 0.5) * p, p - 0.24]); });
  const posts = [...(pier ? [pier] : []), ...(edge ? [0.32] : []), ...bays.slice(1).map((v, k) => (bays[k][1] + v[0]) / 2), ...(edge ? [L.L - 0.32] : [])], G = rows[0][0] - 1.35;
  return front(tag, L, [[G, C.grey], [99, C.red]], [...lights.flatMap(([s, w]) => rows.map(y => at(s, w, y, {...SASH(1, 1), bars: [(y[1] - y[0]) * 0.66], sill: false}))), ...shops.flatMap(([a, z]) => [open((a + z) / 2, z - a, 3.6), shop((a + z) / 2, z - a, [3.75, G - 0.5], Math.max(1, Math.round((z - a) / 1.5)))])], (t, F) => {
    longBand(t, F, 0, F.len, G - 0.25, G, 0.3, C.black); longBand(t, F, 0, F.len, G, rows[0][0] - 0.12, 0.14, C.ochre);
    for (const [a, z] of bays) for (const [k, y] of rows.entries()) {
      const m = (a + z) / 2, w = z - a; slab(t, F.f, m, y[1] + 0.02, w, 0.36, 0.1, C.ochre, 0); slab(t, F.f, m, y[0] - 0.14, w, 0.14, 0.14, C.ochre, 0); slab(t, F.f, m, y[0] + (y[1] - y[0]) * 0.64, w, 0.1, 0.05, C.ochre, -0.1);
      if (k) { const h = (rows[k - 1][1] + y[0]) / 2 + 0.12, n = Math.max(2, Math.round(w / 1.15)); for (let i = 0; i < n; i++) slab(t, F.f, a + (i + 0.5) * w / n, h, 0.3, 0.3, 0.04, C.ochre, 0); }
    }
    for (const [s, w] of lights) for (const y of rows) for (const g of [-1, 1]) slab(t, F.f, s + g * (w / 2 + 0.06), y[0], 0.12, y[1] - y[0], 0.07, C.ochre, 0);
    for (const s of posts) { slab(t, F.f, s, G, 0.6, top + 0.5 - G, 0.18, C.red, 0); for (let y = G + 0.9; y < top - 0.6; y += 1.25) slab(t, F.f, s, y, 0.62, 0.32, 0.21, C.ochre, 0); slab(t, F.f, s, top - 0.9, 0.74, 1.5, 0.28, C.ochre, 0); }
    longBand(t, F, 0, F.len, top - 1.6, top - 1.4, 0.2, C.ochre); longBand(t, F, 0, F.len, top - 1.35, top - 0.45, 0.03, C.black); const n = Math.round(F.len / 0.6); for (let k = 0; k < n; k++) slab(t, F.f, (k + 0.5) * F.len / n, top - 1.4, 0.26, 0.95, 0.12, C.ochre, 0);
    longBand(t, F, 0, F.len, top - 0.45, top + 0.05, 0.24, C.red);
  });
}

export function buildMuntplein24(b: BuildingTools) {
  const raw = source as unknown as RowSource & {corners: Record<'a' | 'c', P2>}, {P} = quayRow({...raw, nativeRings: []}, raw.corners.a, raw.corners.c), ring = (v: V2[]) => v.map(p => P(p[0], p[1])), L = (a: V2, z: V2) => line(P(...a), P(...z));
  const HOUSE: V2[] = [[0, 0], [14.53, 0], [14.53, -23], [5.16, -25.51], [0.6, -23.3], [-5.0, -20.9], [-6.15, -18.8], [-3.75, -9.9], [-2.72, -6.99], [-0.54, 0.02]];
  const STORE: V2[] = [[18.12, 0], [42.58, 0], [42.58, -6.95], [52.93, -6.93], [50.67, -26.9], [30.05, -26.9], [25.6, -32.05], [24.85, -33.37], [17.32, -31.26], [7.49, -27.02], [6.4, -25.2], [14.55, -23.02], [14.55, -6.02], [18.12, -6.02]];
  const REAR: V2[] = [[30.07, -26.92], [50.42, -26.92], [49.31, -35.91], [48.63, -37.33], [47.37, -38.26], [45.81, -38.48], [30.08, -34.22], [30.02, -33.23], [25.63, -32.05]], HEAD: V2[] = [[42.6, 0], [48.02, 0], [53.39, -0.6], [52.94, -6.91], [42.6, -6.93]];
  const upper: HipBox = {s: [18.3, 44], d: [-1.36, -24], levels: [{y: 24.9, in: [0, 0, 0, 0]}]}, stair: HipBox = {s: [14.55, 18.1], d: [0, -6], levels: [{y: 22.4, in: [0, 0, 0, 0]}]}, U = sides(P, upper), S = sides(P, stair)[0];
  const fronts: Front[] = [
    palace('mph', L([0, 0], [14.53, 0]), {cols: [[1.85, 1.25], [3.45, 0.52], [4.8, 1.25], [6.12, 0.52], [7.85, 0.52], [9.15, 1.25], [10.45, 0.52], [12.35, 1.25]], arches: [[4.5, 3.7], [9.4, 3.8]], doors: [1.75, 12.7], piers: [true, true]}),
    palace('mpc', L([-2.72, -6.99], [-0.54, 0.02]), {cols: [[1.5, 1.3], [3.4, 0.52], [4.7, 1.25], [5.98, 0.52]], arches: [[3.3, 4.6]], piers: [false, true]}),
    palace('mpk', L([-6.15, -18.8], [-3.75, -9.9]), {cols: [[1.75, 0.55], [3.75, 1.35], [6.05, 1.35]], arches: [[3.75, 5.2]]}),
    palace('mpr', L([0.6, -23.3], [-5.0, -20.9]), {cols: [[0.85, 0.52], [2.1, 1.25], [3.4, 0.52]], arches: [[2.3, 3.3]]}),
    palace('mpq', L([5.16, -25.51], [0.6, -23.3]), {cols: [[0.85, 1.1], [2.3, 0.5], [3.5, 1.2]], arches: [[2.4, 3.4]]}),
    curtain('mpg', L([18.12, 0], [42.58, 0]), 2.0, 24.2, [9.8, 16.7], glazing([[2.3, 6.2], [6.6, 11.3], [11.7, 16.2], [16.6, 20.2], [20.6, 24.0]])),
    curtain('mpn', L([24.85, -33.37], [17.32, -31.26]), 0.1, 7.72, [1.4], [open(4, 7, 3.5), shop(4, 7, [3.65, 4.5], 4)]),
    curtain('mpo', L([17.32, -31.26], [7.49, -27.02]), 0.05, 9.0, [], [open(4.45, 8.3, 3.5), shop(4.45, 8.3, [3.65, 4.5], 5)], [], [9.02, 10.65]),
    front('mpe', L([52.93, -6.93], [50.67, -26.9]), [[99, C.grey]], [[1.2, 4.2], [6.3, 9.0], [10.1, 12.8], [13.9, 16.6]].flatMap(y => [6, 14.6].map(s => at(s, 7.6, y as V2, {depth: 0.2, edge: 0.08, bar: 0.06, cols: 3, rows: 2, frame: C.frame, sill: false}))), (t, F) => { for (const y of [5.4, 9.5, 13.3, 17.3]) longBand(t, F, 0, F.len, y, y + 0.35, 0.12, C.white); }),
    front('mps', S, [[4.7, C.grey], [99, C.brick]], [...Array.from({length: 7}, (_, k) => at(2.85, 1.2, [5.2 + k * 2.05, 6.0 + k * 2.05], {...SASH(4, 1), sill: false})), at(2.2, 1.7, [0.4, 2.6], {depth: 0.35, back: C.dark, frame: C.black, cols: 2, rows: 1, sill: false})], (t, F) => { longBand(t, F, 0, F.len, 4.62, 4.75, 0.05, C.grey); longBand(t, F, 0, F.len, 22.25, 22.45, 0.1, C.brick); }),
    front('mpu', U[0], [[99, C.brick]], Array.from({length: 11}, (_, k) => at(2.6 + k * 2.2, 0.75, [21.1, 22.0], {...SASH(3, 1), sill: false})), (t, F) => { longBand(t, F, 0, F.len, 24.7, 25, 0.12, C.brick); longBand(t, F, 0, F.len, 22.9, 23, 0.03, C.grey); }),
    banded('mpa', L([42.6, 0], [48.02, 0]), [[0.7, 3.85]], [[6.6, 9.2], [10.75, 12.95], [14.45, 16.4]], 19.2, [[0.6, 3.9]], false, 4.3), banded('mpb', L([48.02, 0], [53.39, -0.6]), [[0.35, 3.9]], [[6.6, 9.2], [10.75, 12.95], [14.45, 16.4]], 19.2, [[0.3, 4.0]], false),
    banded('mpd', L([53.39, -0.6], [52.94, -6.91]), [[1.9, 4.1]], [[6.6, 9.2], [10.75, 12.95], [14.45, 16.4]], 19.2, [[1.2, 5.4]]),
    banded('mpz', L([45.81, -38.48], [30.08, -34.22]), [[0.7, 3.65], [4.5, 8.1], [8.95, 12.5], [13.35, 15.7]], [[7.3, 10.0], [11.7, 13.9], [15.7, 18.0]], 20.7, [[0.6, 3.8], [4.5, 8.1], [8.9, 12.5], [13.3, 15.8]]),
    banded('mpy', L([30.02, -33.23], [25.63, -32.05]), [[0.75, 3.8]], [[7.3, 10.0], [11.7, 13.9], [15.7, 18.0]], 20.7, [[0.7, 3.8]]),
    banded('mpw', L([50.42, -26.92], [49.31, -35.91]), [[0.8, 4.1], [5.0, 8.3]], [[7.3, 10.0], [11.7, 13.9], [15.7, 18.0]], 20.7, [[0.8, 4.1], [5.0, 8.3]]),
  ];
  raiseBoxes(b, raw, joinShells(prisms([{ring: ring(HOUSE), y: TOP}, {ring: ring(STORE), y: 18.2}, {ring: ring(REAR), y: 20.7}, {ring: ring(HEAD), y: 19.2}]), hipBoxes(P, [upper, stair])), fronts, {wall: C.brick, roof: C.roof, ledge: C.stone, frame: C.frame, walls: [C.brick, C.grey, C.red, C.red, C.brick, C.brick]}, () => true);
  // the brick stair shaft with its round head, on a carved ring
  const o = P(19.05, 0.05), post = (y0: number, y1: number, r: number, c: Col) => strut(b, [o[0], y0, o[1]], [o[0], y1, o[1]], r, c, 14);
  post(0, 2.9, 0.78, C.grey); post(2.9, 3.4, 0.98, C.stone); post(3.4, 25.8, 0.92, C.brick); post(25.8, 26.3, 0.84, C.brick); post(26.3, 26.65, 0.66, C.brick); post(26.65, 26.85, 0.38, C.brick);
  const n1 = L([-6.15, -18.8], [-3.75, -9.9]).N, n2 = L([0.6, -23.3], [-5.0, -20.9]).N, l = Math.hypot(n1[0] + n2[0], n1[1] + n2[1]); tower(b, P(-3.05, -8.75), n1, 1.4); tower(b, P(-4.9, -19.6), [(n1[0] + n2[0]) / l, (n1[1] + n2[1]) / l], 1.4);
}
