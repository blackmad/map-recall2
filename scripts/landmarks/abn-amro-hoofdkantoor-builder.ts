import * as T from 'three';
import {cutWall, hole, skin, slab} from './monument-front-kit';
import type {BuildingTools} from './cultural-builders';
import {offset, rect, slabOf, storeys} from './glass-storey-kit';
import type {Col, FR} from './modern-front-kit';
import {frameFromBearing} from './modern-kit';
import type {Pt} from './monument-front-kit';
import {poly, setSink, type Frame} from './nearbar-kit';
import {REVEAL, grid, panel, type Floor, type GridOptions} from './pier-grid-kit';
import {lettering} from './stroke-lettering';

/**
 * ABN AMRO head office, Gustav Mahlerlaan 10 (Pei Cobb Freed & Partners, 1999; BAG pand 0363100012146659).
 *
 * Two dark granite towers with curved glass volumes against them, tied together by a low ring of wings round an atrium. Every wing is built up
 * the same way: a granite storey and a half with square windows, a strip of glass set back behind round columns, three pale floors with ribbon
 * windows, and a thin roof over a set-back top floor. On the Beethovenstraat the ring bends inwards and stands open on columns.
 *
 * Plan from the BAG outline. Heights from the national height survey (AHN), above the pavement: the older version of this model took its heights
 * from 3DBAG's lowest point, a loading court 3.4 m under the street, and stood that much too high. Facades read off flat pictures made from Gemeente
 * Amsterdam panoramas (CC BY 4.0): TMX7316010203-002019_pano_0000_001904, _001907, _001923, _001927 (south, 19 February 2021),
 * -002476_pano_0001_002644, _002647 (east, 24 March 2022), -002440_pano_0001_000217 and -002492_pano_0003_002010 (north, 2022),
 * -002486_pano_0002_000368 (west, 29 March 2022). Guessed: the roofs inside the ring and the north sides behind trees.
 *
 * Model axes: x east, z south, metres from the anchor.
 */
const GRANITE: Col = 'stone', PALE: Col = 'concrete', GLASS: Col = 'glass', CLEAR: Col = 'canopyGlass', BAR: Col = 'bronze', ROOF: Col = 'slate', LIGHT: Col = 'white';
/** Tower storeys: window heads at 8.22 + 3.78 k. */
const head = (k: number) => 8.22 + 3.78 * k;
const rows = (k0: number, k1: number): Floor[] => Array.from({length: k1 - k0 + 1}, (_, i) => ({sill: head(k0 + i) - 2.6, head: head(k0 + i)}));
/** The two window rows in the granite foot of wings and towers. */
const FOOT: Floor[] = [{sill: 1.2, head: 3.4}, {sill: 4.5, head: 7.2}];
const T0 = REVEAL + 0.04;

/** The side from p to q, left to right as seen from outside; u runs from 0 at p. */
function side(p: Pt, q: Pt): FR {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]), t: Pt = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; return {f: {origin: p, tangent: t, n: [-t[1], t[0]]}, len: l};
}
const cols = (first: number, step: number, n: number) => Array.from({length: n}, (_, i) => first + step * i);
const stone: GridOptions = {wall: GRANITE, sill: 0, panes: 2, frame: LIGHT};
const block = (b: BuildingTools, x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, c: Col) => b.box((x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, c);
const post = (b: BuildingTools, x: number, z: number, r: number, y0: number, y1: number, c: Col = PALE) => b.add(new T.CylinderGeometry(r, r, y1 - y0, 14), c, x, (y0 + y1) / 2, z);

/** The bank's shield: green above, yellow below, split on the diagonal. */
function shield(b: BuildingTools, f: Frame, t: number, y: number, s: number, upper = 'green', lower = 'gold') {
  poly(b, f, t - s / 2, y, [[0, s], [s, s], [0, 0]], 0.08, upper, 0);
  poly(b, f, t - s / 2, y, [[s, s], [s, s * 0.15], [s * 0.5, -s * 0.2], [0, 0]], 0.08, lower, 0.06);
}

/** The main tower: a granite slab with a corner cut out of its crown, a curved glass volume on the north and a straight one on the south. */
function mainTower(b: BuildingTools) {
  const x0 = -62.8, x1 = -13.6, z0 = -42.5, z1 = -26.8, top = 104.1, cut = 91, R = REVEAL;
  block(b, x0 + R, x1 - R, z0 + R, z1 - R, 0, cut, GRANITE);
  // crown: solid in the south and west, a corner post and a beam round the open corner
  block(b, x0 + R, -27, z0 + R, z1 - R, cut, top - 0.04, GRANITE); block(b, -27, x1 - R, -33, z1 - R, cut, top - 0.04, GRANITE);
  block(b, -16.6, x1, z0, -39.5, cut, 100.6, GRANITE); block(b, -27, x1, z0, -33, 100.6, top, GRANITE);
  const west = side([x0, z0], [x0, z1]), south = side([x0, z1], [x1, z1]), east = side([x1, z1], [x1, z0]), north = side([x1, z0], [x0, z0]);
  const low = [FOOT[1], ...rows(1, 18)], three = cols(6.1, 3.7, 3);
  grid(b, west, 0, 15.7, 0, 78, low, three, 2.8, stone);
  grid(b, west, 0, 15.7, 78, top, [{sill: 80.6, head: 94.6}], [9.7], 8.8, {...stone, panes: 5}); for (const y of [83.9, 87.4, 90.9]) panel(b, west, 5.3, 14.1, y, y + 0.12, 0.2, LIGHT, -R + 0.2);
  grid(b, south, 0, 30.4, 0, 78, [...FOOT, ...rows(1, 18)], cols(2.6, 3.7, 8), 2.8, {...stone, trimLeft: T0});
  grid(b, south, 0, 11.3, 78, top, [{sill: 80.6, head: 94.6}], [6.3], 6.9, {...stone, trimLeft: T0, panes: 4}); for (const y of [83.9, 87.4, 90.9]) panel(b, south, 2.85, 9.75, y, y + 0.12, 0.2, LIGHT, -R + 0.2);
  grid(b, south, 11.3, 30.4, 78, top, rows(19, 22), cols(13.7, 3.7, 5), 2.8, stone); panel(b, south, 30.4, x1 - x0 - T0, 92.6, top, R, GRANITE);
  grid(b, east, 0, 15.7, 0, cut, [...FOOT, ...rows(1, 21)], cols(5, 3.7, 3), 2.8, stone); panel(b, east, 0, 6.2, cut, top, R, GRANITE);
  grid(b, north, 0, 17.4, 0, cut, [...FOOT, ...rows(1, 21)], cols(3.6, 3.7, 4), 2.8, {...stone, trimLeft: T0}); panel(b, north, 13.4, x1 - x0 - T0, cut, top, R, GRANITE);
  block(b, x0 + 1, -28, z0 + 1, z1 - 1, top, top + 0.06, ROOF);
  const curve = new T.CatmullRomCurve3([[-30.5, -42.6], [-38.1, -48.7], [-46.6, -54.2], [-55.9, -58.3], [-66.4, -60.6]].map(([x, z]) => new T.Vector3(x, 0, z)), false, 'centripetal').getPoints(14).map((v): Pt => [v.x, v.z]);
  const bands = [0, ...cols(head(0), 3.78, 23)];
  storeys(b, [[-69.9, -59.9], [-68, -59.5], [-68, -51.2], [-60.4, -51], [-60.4, -42], [-30.5, -42], ...curve.slice(1)], 0, 92.6, bands, {band: 1.9, edge: PALE, bar: BAR, skip: (_x, z) => z > -42.2, pitch: 1.6});
  storeys(b, [[-32.5, -27.3], [-14.6, -27.3], [-15, -24.1], [-16, -19.6], [-29.3, -20]], 0, 92.6, bands, {band: 1.9, edge: PALE, bar: BAR, skip: (_x, z) => z < -27.2, pitch: 1.6});
  setSink(0.05);
  const e = frameFromBearing([x1, z1], 90), n = frameFromBearing([x1, z0], 0), w = frameFromBearing([x0, z0], 270);
  shield(b, e, 12.6, 101.2, 2.4); lettering(b, n, 'ABN AMRO', 19.4, 96.6, 13.4, 2.27, 0.1, 'white', 0.38); shield(b, n, 31.6, 96.9, 3.2); shield(b, w, 12.3, 98, 4.2);
}

/** The south-east tower: granite on three sides, a curved pale front on the De Boelelaan standing on columns, and a glass volume in the north-west corner. */
function cornerTower(b: BuildingTools) {
  const x0 = 45, x1 = 93.5, z0 = 33.2, z1 = 48.7, top = 66.7, R = REVEAL, cap: Floor[] = [{sill: 62.7, head: 65.4}], all = [...FOOT, ...rows(1, 14)];
  block(b, x0 + R, x1 - R, z0 + R, z1 - R, 0, top - 0.4, GRANITE); block(b, x0 + 1, x1 - 1, z0 + 1, z1 - 1, top - 0.4, top - 0.34, ROOF);
  const west = side([x0, z0], [x0, z1]), south = side([x0, z1], [x1, z1]), east = side([x1, z1], [x1, z0]), north = side([x1, z0], [x0, z0]);
  grid(b, west, 0, 15.5, 0, 62, all, cols(4, 3.75, 3), 2.7, stone); grid(b, west, 0, 15.5, 62, top, cap, [7.75], 11, {...stone, panes: 6});
  grid(b, south, 0, 13.7, 0, 62, all, [4.7, 8.35, 12.1], 2.6, {...stone, trimLeft: T0}); grid(b, south, 0, 13.7, 62, top, cap, [8.5], 9.8, {...stone, trimLeft: T0, panes: 5});
  grid(b, east, 0, 15.5, 8, 62, rows(1, 14), cols(4.3, 3.75, 3), 2.7, stone); grid(b, east, 0, 15.5, 62, top, cap, [8.05], 10.4, {...stone, panes: 6});
  grid(b, east, 0, 15.5, 4, 8, [{sill: 4.7, head: 7.3}], [8.05], 10.2, {...stone, panes: 6}); grid(b, east, 0, 15.5, 0, 4, [FOOT[0]], cols(4.3, 3.75, 3), 2.7, stone);
  grid(b, north, 0, 32.5, 0, 62, all, cols(3, 3.75, 8), 2.7, {...stone, trimLeft: T0}); grid(b, north, 0, 32.5, 62, top, cap, [16.1], 29, {...stone, trimLeft: T0, panes: 16});
  panel(b, south, 13.7, x1 - x0 - T0, 0, top, R, GRANITE); panel(b, north, 32.5, x1 - x0 - T0, 0, top, R, GRANITE);
  // curved front: it leaves the granite wall 13.7 m from the west corner and runs 5 m past the east one (AHN, panorama recording_2025-07-29_09-51-01_00437)
  const bow = new T.CatmullRomCurve3([[58.8, 48.2], [61, 51], [64.4, 54.2], [68.5, 57.2], [73.5, 59.6], [79.2, 62], [85.5, 64], [92, 65.1], [98.7, 65.4]].map(([x, z]) => new T.Vector3(x, 0, z)), false, 'centripetal').getPoints(16).map((v): Pt => [v.x, v.z]);
  const ring: Pt[] = [...bow, [98.7, 50.5], [93.4, 50.5], [93.4, 44], [58.8, 44]];
  storeys(b, ring, 8.7, 69.9, [8.7, ...cols(head(1), 3.78, 16)], {band: 1.88, edge: PALE, bar: LIGHT, skip: (x, z) => z < 48.3 || (x < 93.5 && z < 50.4)}); slabOf(b, offset(ring, -0.5), 69.9, 70, ROOF);
  slabOf(b, [[58.9, 45], [62, 50], [68, 53.4], [76, 56.8], [86, 59.4], [92.6, 60], [92.6, 45]], 0, 8.7, CLEAR); block(b, 92.6, 98.4, 50.6, 57.4, 0, 8.7, PALE);
  for (const i of [2, 5, 8, 11, 13, 16]) { const [x, z] = bow[i], [px, pz] = bow[Math.max(0, i - 1)], l = Math.hypot(x - px, z - pz); post(b, x + (z - pz) / l * 1.1 - (i === 16 ? 1 : 0), z - (x - px) / l * 1.1, 0.62, 0, 8.7); }
  const rim = [...offset(ring, 1).slice(1, 17), [98.6, 58], [92, 58.5], [85, 57.4], [74, 54.2], [65, 49.6]] as Pt[]; slabOf(b, rim, 4.5, 4.8, PALE);
  // glass volume over the wing in the north-west corner
  storeys(b, [[46.6, 26], [56.8, 26], [58.4, 29], [62.4, 33.4], [62.4, 34], [46.6, 34]], 26.9, 69.9, [26.9, ...cols(head(5) + 1.2, 3.78, 11)], {band: 0.7, glass: CLEAR, edge: PALE, bar: BAR, skip: (_x, z) => z > 33.3});
  setSink(0.05); const f = frameFromBearing([98.84, 65.4], 90); shield(b, f, 1.6, 67.6, 1.5); lettering(b, f, 'ABN AMRO', 7.2, 67.6, 6.4, 1.08, 0.1, 'green', 0.18);
}

/** The upper part every wing shares: a glass strip set back behind columns, three pale floors with ribbon windows, a thin roof over a set-back floor. */
function upper(b: BuildingTools, ring: Pt[], skip: (x: number, z: number) => boolean, roof = true) {
  slabOf(b, offset(ring, -1), 8.5, 11.2, GLASS); storeys(b, ring, 11.2, 24.3, [11.2, 14.9, 18.5, 22.1], {band: 1.6, edge: PALE, bar: LIGHT, skip});
  slabOf(b, offset(ring, 0.1), 23.7, 24.4, PALE); if (roof) { slabOf(b, offset(ring, -2.6), 24.4, 26.6, GLASS); slabOf(b, offset(ring, -0.7), 26.6, 26.95, PALE); }
}
/** The top of the two corner blocks: a gallery with round columns under a pale box. */
function gallery(b: BuildingTools, x0: number, x1: number, z0: number, z1: number, front: 1 | -1, split: number) {
  block(b, x0 + 0.9, x1 - 0.9, z0 + 0.9, z1 - 0.9, 24.4, 26.4, GLASS); block(b, x0 - 0.1, x1 + 0.1, z0 - 0.1, z1 + 0.1, 26.4, 28.9, PALE);
  const zf = front === 1 ? z1 - 0.45 : z0 + 0.45, [a, c] = split > (x0 + x1) / 2 ? [x0, split] : [split, x1];
  block(b, a === x0 ? split : x0 + 0.02, a === x0 ? x1 - 0.02 : split, z0 + 0.02, z1 - 0.02, 24.4, 26.4, PALE); for (let x = a + 0.7; x < c; x += 10.1) post(b, x, zf, 0.38, 24.4, 26.4);
}
/** Granite foot with its square windows on one side of a wing; `glazed` gives the window centres. */
function foot(b: BuildingTools, F: FR, glazed: number[], from = 0, to = F.len) { grid(b, F, from, to, 0, 8.5, FOOT, glazed, 2.7, stone); }

function wings(b: BuildingTools) {
  const R = REVEAL;
  // south side, De Boelelaan
  block(b, -47.4 + R, 36.6, 30 + R, 49 - R, 0, 8.46, GRANITE); const south = side([-47.4, 49], [36.6, 49]); foot(b, south, cols(41.4, 3.68, 12)); for (let x = -46.7; x < 36; x += 10.1) post(b, x, 48.55, 0.42, 8.5, 11.2);
  foot(b, side([-47.4, 30], [-47.4, 49]), cols(3.2, 3.9, 4), 0, 19 - T0);
  upper(b, rect(-47.4, -6.2, 30, 49), (x, z) => z < 30.5 || x > -6.6, false); gallery(b, -47.4, -6.2, 30, 49, 1, -16.5); upper(b, rect(-6.4, 36.8, 34, 48.9), (x, z) => z < 34.5 || x < -6 || x > 36.5);
  block(b, 36.4, 38.7, 41, 49.4, 0, 27.9, GRANITE); // the fin beside the glass stair hall
  storeys(b, rect(38.5, 45.2, 35, 47.9), 0, 23.4, [0, 4.4, 8.8, 13.2, 17.6, 22.4], {band: 0.35, glass: CLEAR, edge: LIGHT, bar: LIGHT, pitch: 1.6, skip: (x, z) => z < 35.4 || x < 38.7 || x > 45});
  // the pale box over the car entrance, with one large window
  const box: Pt[] = [[-39, 48], [-14.9, 48], [-16.42, 55.15], [-39, 55.15]]; slabOf(b, box, 3.8, 12.9, PALE); slabOf(b, offset(box, -1), 12.9, 12.96, ROOF);
  const F = skin([-39, 55.15], [-16.5, 55.15]); cutWall(b, F, [[0, 3.8], [F.len, 3.8], [F.len, 12.9], [0, 12.9]], [hole(16.8, 5, 5, 5.1, {back: CLEAR})], PALE);
  for (const u of [14.4, 16.8, 19.2]) slab(b, F.f, u, 5, 0.16, 5.1, 0.12, BAR, -0.22, 'post'); for (const y of [5, 7.5, 9.94]) slab(b, F.f, 16.8, y, 5, 0.16, 0.14, BAR, -0.22);
  setSink(0.05); const s = frameFromBearing([-47.4, 49], 180); lettering(b, s, 'ABN AMRO', 36.7, 5.6, 4.2, 0.7, 0.1, 'white', 0.12); shield(b, s, 33.6, 5.5, 1.1, 'white', 'white');
  // west side, bending away from the square
  const westRing: Pt[] = [[-32.6, -27.6], [-30.3, -21.8], [-28.6, -16.8], [-28, -12.7], [-28, 3], [-33.7, 3], [-33.6, 13.7], [-36.3, 17.3], [-41.3, 21.4], [-46.9, 24.8], [-44, 25.6], [-44, 31], [-14, 31], [-14, -27.6]];
  slabOf(b, offset(westRing, -0.35), 0, 8.5, GRANITE); upper(b, westRing, (x, z) => x > -14.5 || z > 30 || z < -27); block(b, -36, -27.9, -12.6, 2.6, 0, 8, GLASS); block(b, -36.2, -27.8, -12.8, 2.8, 8, 8.5, PALE);
  // north side and the north-east block
  block(b, -8 + R, 37, -42.2 + R, -25.5, 0, 8.46, GRANITE); upper(b, rect(-8, 37, -42.2, -25), (x, z) => z > -26 || x > 36.6 || x < -7.6); block(b, -8.6, -6.2, -43, -35, 0, 27.6, GRANITE);
  block(b, 36.4 + R, 78 - R, -42.4 + R, -27.2, 0, 8.46, GRANITE); foot(b, side([78, -42.4], [36.4, -42.4]), cols(3.6, 3.95, 9), T0); foot(b, side([78, -27], [78, -42.4]), cols(3, 3.95, 3));
  upper(b, rect(36.4, 78, -42.4, -27), (x, z) => z > -27.4 || x < 36.8, false); gallery(b, 36.4, 78, -42.4, -27, -1, 47); for (let x = 77.3; x > 37; x -= 10.1) post(b, x, -41.95, 0.42, 8.5, 11.2);
  // the glazed box on columns before the north side
  const NB = rect(-6.5, 37.2, -59.7, -42); slabOf(b, offset(NB, -3), 0, 6.4, GRANITE); storeys(b, NB, 6.4, 12.8, [6.4, 12], {band: 0.8, glass: CLEAR, edge: PALE, bar: BAR, skip: (x, z) => z > -42.5 || x > 37});
  block(b, 36.6, 37.6, -59.9, -42.3, 6.3, 12.95, PALE); const EB = side([37.6, -42.3], [37.6, -59.9]); for (const u of [4, 8.8, 13.6]) { panel(b, EB, u - 0.85, u + 0.85, 8.6, 10.3, 0.2, BAR, 0.04); panel(b, EB, u - 0.7, u + 0.7, 8.75, 10.15, 0.2, GLASS, 0.09); }
  for (let x = -5.5; x < 37; x += 8.3) post(b, x, -58.7, 0.38, 0, 6.4); block(b, 37.4, 78, -59.8, -58.2, 0, 1.2, GRANITE);
}

/** The Beethovenstraat side: the wing bends inwards and stands on round columns; a pale wall closes the bend. */
function bend(b: BuildingTools) {
  const outer: Pt[] = [[60.2, 33], [58.5, 29.3], [57, 24.7], [56, 20], [55.5, 14.5], [55.7, 10.5], [56.2, 6.5], [57.1, 2.6], [58.4, -1.1], [60.1, -4.8], [62.1, -8.2], [64.4, -11.4], [66.8, -14.2]];
  const ring: Pt[] = [...outer, [66.8, -27.4], [54, -27.4], [50, -14], [47, -2], [45.6, 14.5], [46.6, 24], [50, 33]], hidden = (x: number, z: number) => z > 32.6 || z < -27 || x > 66.5 || !outer.some(p => Math.hypot(p[0] - x, p[1] - z) < 3.2);
  slabOf(b, offset(ring, -2.4), 0, 7.6, GLASS); for (const y of [0, 3.6]) slabOf(b, offset(ring, -2.26), y, y + 0.7, BAR); slabOf(b, offset(ring, 0.05), 7.5, 8.6, PALE);
  upper(b, ring, hidden); for (const i of [1, 2, 3, 4, 6, 7, 9, 11]) { const [x, z] = offset(ring, -0.75)[i]; post(b, x, z, 0.4, 0, 7.6); post(b, x, z, 0.32, 8.5, 11.25); }
  // pale wall with ribbon windows in its first half
  const wall: Pt[] = [[66.9, -8.8], [70.4, -12.6], [74.3, -16], [78.1, -18.4], [75, -18.9], [75, -27.6], [64, -27.6], [64, -11]]; slabOf(b, wall, 0, 24.6, PALE);
  const A = side([74.3, -16], [66.9, -8.8]); for (const y of [12.8, 16.5, 20.1]) { panel(b, A, 4.25, A.len - 0.3, y, y + 2, 0.5, GLASS, 0.35); for (let u = 4.45; u < A.len - 1; u += 1.65) panel(b, A, u - 0.04, u + 0.04, y, y + 2, 0.5, LIGHT, 0.42); }
  const W = side([75, -18.9], [75, -27.6]);
  for (const [y0, y1] of [[1.2, 3.3], [4.6, 23.6]]) { panel(b, W, 0.6, 7.9, y0, y1, 0.2, CLEAR, 0.1); for (const u of [0.6, 2.4, 5, 7.9]) panel(b, W, u - 0.05, u + 0.05, y0, y1, 0.2, BAR, 0.16); } for (const y of [7.6, 11.4, 15.2, 19]) panel(b, W, 0.6, 7.9, y, y + 0.15, 0.2, BAR, 0.16);
}

/** The square on the west: a glass lobby, the dark entrance pavilion and the granite portal in front of the garden. */
function entrance(b: BuildingTools) {
  storeys(b, rect(-80, -67.5, -56.4, -51), 0, 8.2, [0, 7.6], {band: 0.6, glass: CLEAR, edge: BAR, bar: BAR, skip: x => x < -79.6 || x > -68});
  block(b, -90.3, -79.6, -55.6, -44.9, 0, 11.3, GRANITE); block(b, -90, -80, -55.2, -45.2, 11.3, 11.36, ROOF);
  const x = -92.9, X = -91.9; block(b, x, X, -49, -42, 0, 8.7, GRANITE); block(b, x, X, -42, -32, 6.4, 8.7, GRANITE); block(b, x, X, -32, -26.6, 0, 8.7, GRANITE); block(b, x + 0.3, -90.2, -49, -45.5, 8.1, 8.6, GRANITE);
  const W = side([-90.3, -55.6], [-90.3, -49.4]); panel(b, W, 1.2, 4.8, 0.2, 7.6, 0.2, CLEAR, 0.05); for (const u of [1.2, 3, 4.8]) panel(b, W, u - 0.05, u + 0.05, 0.2, 7.6, 0.2, BAR, 0.12);
  setSink(0.05); const f = frameFromBearing([x, -49], 270); lettering(b, f, 'ABN AMRO', 20.2, 6.6, 3.2, 0.54, 0.1, 'white', 0.09); shield(b, f, 17.9, 6.5, 0.8, 'white', 'white');
}

/** Roofs over the court inside the ring, which only show from above. */
function court(b: BuildingTools) {
  block(b, -14.4, 46.5, -25.6, 34.4, 0, 8.4, PALE); block(b, -14, 46, -25.2, 34.2, 8.3, 8.62, ROOF); block(b, 33, 48, -25.4, 33.8, 8.4, 12.3, PALE); block(b, -4, 28, -9, 12, 8.4, 9.3, CLEAR); block(b, 33, 41.5, -18, -9, 12.3, 15.5, PALE);
}

export function buildAbnAmroHoofdkantoor(_w: number, _d: number, b: BuildingTools & {mark?: (n: string) => void}) {
  mainTower(b); cornerTower(b); wings(b); bend(b); entrance(b); court(b); setSink(0); b.mark?.('shell');
}
