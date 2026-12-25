import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {band, face, flushFaces, geom, opening, planFrame, resetFaces, slab, type Col, type Face, type FR, type P2} from './modern-front-kit';
import {archBand, archSlab, disc, setSink} from './nearbar-kit';
import {buttress, gothicGable, gothicWall, type GothicWindow} from './gothic-wall';

/**
 * Oude Kerk (from about 1300, tower 1565), Oudekerksplein. Rebuilt 22 December 2026. The plan is the BAG outline and every ridge,
 * valley and gable stands where 3DBAG LoD2.2 (pand 0363100012178469) has it; fronts, windows and the church houses were read from
 * city panoramas squared up on each wall: b_20250114_1026_Track12_Sphere_00035, _00032 (south), TMX7316010203-001547_pano_0000_000166
 * and _000151 (south transept, south choir aisle), TMX7316010203-001051_pano_0002_001449 (choir), TMX7316010203-000227_pano_0000_000441
 * and _000442 (north), TMX7316010203-001547_pano_0000_000415 and _000406 (west front, tower).
 *
 * Plan axes: u along the nave to the east, v across it to the south, from the survey anchor; the nave runs 3.9 degrees off east.
 *  - three parallel roofs (north aisle, nave, south aisle), the nave highest, with cross gables over the choir;
 *  - a row of chapels and a transept on either side, each its own steep gable with a great traceried window;
 *  - the choir: a polygonal apse and a ring of gabled chapels round it;
 *  - the square west tower with its lead and timber crown: clocks, open lantern, smaller lantern, onion;
 *  - against the walls: the north and south porches, the stone vestry with red shutters, two brick church houses.
 */
const TURN = 3.9 * Math.PI / 180, COS = Math.cos(TURN), SIN = Math.sin(TURN);
const {A, fr} = planFrame([0, 0], [COS, -SIN], [SIN, COS]);
/** Survey metres (east, south) to plan (u, v). */
const uv = (x: number, y: number): P2 => [x * COS - y * SIN, x * SIN + y * COS];

/** Names only; the colours are measured in material-slot-tags.ts. */
const RED_BRICK: Col = 'brick', PALE: Col = 'greyBrick', HOUSE: Col = 'ochre', STONE: Col = 'sandstone', SLATE: Col = 'slate', CROWN: Col = 'bronze', SHUTTER: Col = 'pink', GREEN: Col = 'green', CREAM: Col = 'stone';

type P3 = [number, number, number];
/** A flat roof piece through (u, v, y) corners: a closed slab 10 cm thick, its top on the corners. */
function roof(b: BuildingTools, pts: P3[], c: Col = SLATE) {
  const top = pts.map(p => { const [x, z] = A(p[0], p[1]); return new T.Vector3(x, p[2], z); }), pos: number[] = [];
  if (top[1].clone().sub(top[0]).cross(top[2].clone().sub(top[0])).y < 0) top.reverse();
  const low = top.map(p => p.clone().setY(p.y - 0.1)), n = top.length;
  const tri = (...t: T.Vector3[]) => { for (const p of t) pos.push(p.x, p.y, p.z); };
  for (let i = 1; i + 1 < n; i++) { tri(top[0], top[i], top[i + 1]); tri(low[0], low[i + 1], low[i]); }
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(top[i], low[i], low[j]); tri(top[i], low[j], top[j]); }
  b.add(geom(pos), c);
}
/** A plain wall as a closed slab. */
const wall = (b: BuildingTools, F: FR, y0: number, y1: number, c: Col) => gothicWall(b, F, [[0, y0], [F.len, y0], [F.len, y1], [0, y1]], [], c);
const lid = (b: BuildingTools, ring: P2[], y: number, c: Col) => roof(b, ring.map((p): P3 => [...p, y]), c);
const ringOf = (n: number, [u, v]: P2, apothem: number, phase = 0.5): P2[] => Array.from({length: n}, (_, i) => {
  const a = (i - phase) * 2 * Math.PI / n, r = apothem / Math.cos(Math.PI / n);
  return [u + r * Math.cos(a), v + r * Math.sin(a)];
});
/** A closed tier between two rings; both ends capped. */
function tier(b: BuildingTools, low: P2[], y0: number, high: P2[], y1: number, c: Col) {
  const at = (p: P2, y: number) => { const [x, z] = A(p[0], p[1]); return [x, y, z]; }, v: number[] = [], n = low.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    v.push(...at(low[i], y0), ...at(high[j], y1), ...at(low[j], y0), ...at(low[i], y0), ...at(high[i], y1), ...at(high[j], y1));
    if (i < 1 || i > n - 2) continue;
    v.push(...at(high[0], y1), ...at(high[j], y1), ...at(high[i], y1), ...at(low[0], y0), ...at(low[i], y0), ...at(low[j], y0));
  }
  b.add(geom(v), c);
}
const post = (b: BuildingTools, [u, v]: P2, y: number, w: number, h: number, c: Col) => { const [x, z] = A(u, v); b.box(x, y, z, w, h, w, c, TURN); };
const sidesOf = (ring: P2[]): FR[] => ring.map((p, i) => fr(ring[(i + 1) % ring.length], p));

/** The great window of a chapel gable: two halves of three lights. */
const great = (t: number, w: number, y: number, top: number): GothicWindow => ({t, w, y, top, arch: 0.72, depth: 0.55, tracery: {lights: 4, bars: 1.55}});

/** Chapels and transepts, north and south. */
function chapels(b: BuildingTools) {
  const ridgeN = -13.4, ridgeS = 9.7;
  type Bay = {u0: number; u1: number; ridge: number; v: number; shoulder: number; apex: number; win: [number, number, number]; wall: Col; courses?: number[]};
  const south: Bay[] = [
    {u0: -31.2, u1: -20.3, ridge: -25.4, v: 23.1, shoulder: 14, apex: 22.4, win: [5.7, 6.2, 17.2], wall: PALE},
    {u0: -20.3, u1: -9.2, ridge: -14.7, v: 23.1, shoulder: 14, apex: 22.4, win: [5.7, 6.2, 17.2], wall: PALE},
    {u0: -9.2, u1: 0.9, ridge: -4.2, v: 23.1, shoulder: 14, apex: 22.4, win: [5.7, 6.2, 17.1], wall: RED_BRICK, courses: [9.2, 10.6, 12.0, 13.2]},
    {u0: 0.9, u1: 11.9, ridge: 6.3, v: 31.3, shoulder: 13.8, apex: 22.1, win: [6.4, 6.4, 16.9], wall: RED_BRICK, courses: [8.4, 9.3, 10.2, 11.1, 12.0, 13.0, 14.6, 16.2, 17.8]},
  ];
  for (const s of south) {
    const F = fr([s.u0, s.v], [s.u1, s.v]), at = s.ridge - s.u0;
    gothicGable(b, F, {y0: 0, shoulder: s.shoulder, apex: s.apex, at, wall: s.wall, coping: STONE, windows: [great(at, ...s.win)], ...(s.courses ? {courses: {c: STONE, ys: s.courses}} : {})});
    for (const [e, y] of [[s.u0, s.shoulder], [s.u1, s.shoulder]] as const) roof(b, [[e, s.v - 0.05, y - 0.05], [e, ridgeS, y - 0.05], [s.ridge, ridgeS, s.apex - 0.25], [s.ridge, s.v - 0.05, s.apex - 0.25]]);
  }
  wall(b, fr([-31.2, 16.4], [-31.2, 23.1]), 0, 14, PALE);
  const south1 = fr([0.9, 23.1], [0.9, 31.3]), south2 = fr([11.9, 31.3], [11.9, 16]);
  // the canal side of the transept has a tall window of three lights and, by the choir, the head of a bricked-up one (panorama of 16 June 2025)
  wall(b, south1, 0, 13.8, RED_BRICK); gothicWall(b, south2, [[0, 0], [south2.len, 0], [south2.len, 13.8], [0, 13.8]], [{t: 5, w: 3.5, y: 5.4, top: 12.7, arch: 0.62, depth: 0.45, tracery: {lights: 3, bars: 1.1}}, {t: 12.4, w: 2.6, y: 10.2, top: 12.5, arch: 0.62, depth: 0.3, tracery: {lights: 2}}], RED_BRICK);
  for (const F of [south1, south2]) { for (const y of [7.5, 8.9, 10.3, 11.7, 13]) for (const [a, c] of F === south1 ? [[0.1, F.len - 0.1]] : [[0.1, 2.9], [7.1, 10.8], [13.95, F.len - 0.1]]) band(b, F, a, c, y, y + 0.17, 0.045, STONE); band(b, F, 0, F.len, 13.5, 13.85, 0.16, STONE); }
  const north: Bay[] = [
    {u0: -31, u1: -19, ridge: -24.7, v: -25.4, shoulder: 14.2, apex: 22.7, win: [6.2, 6.0, 17.4], wall: PALE},
    {u0: -19, u1: -9, ridge: -14.1, v: -25.4, shoulder: 14.2, apex: 22.7, win: [5.7, 6.0, 17.3], wall: PALE},
    {u0: -9, u1: 1, ridge: -4.3, v: -25.4, shoulder: 14.2, apex: 22.5, win: [5.4, 6.0, 17.2], wall: PALE},
    {u0: 1, u1: 11.8, ridge: 6.4, v: -31.6, shoulder: 14, apex: 22.8, win: [6.2, 5.3, 17.2], wall: PALE},
    {u0: 11.8, u1: 20.8, ridge: 16.4, v: -27.5, shoulder: 13.6, apex: 21.2, win: [4.9, 5.3, 16.2], wall: RED_BRICK},
    {u0: 20.8, u1: 29.7, ridge: 25.2, v: -27.5, shoulder: 13.6, apex: 21.2, win: [4.9, 5.3, 16.2], wall: RED_BRICK},
  ];
  for (const s of north) {
    const F = fr([s.u1, s.v], [s.u0, s.v]), at = s.u1 - s.ridge;
    gothicGable(b, F, {y0: 0, shoulder: s.shoulder, apex: s.apex, at, wall: s.wall, coping: STONE, windows: [great(at, ...s.win)]});
    for (const e of [s.u0, s.u1]) roof(b, [[e, s.v + 0.05, s.shoulder - 0.05], [e, ridgeN, s.shoulder - 0.05], [s.ridge, ridgeN, s.apex - 0.25], [s.ridge, s.v + 0.05, s.apex - 0.25]]);
    // the moss-green ledge under the windows
    band(b, F, 0, F.len, s.win[1] - 0.75, s.win[1] - 0.5, 0.16, STONE);
  }
  const side = [fr([1, -31.6], [1, -25.4]), fr([11.8, -27.5], [11.8, -31.6]), fr([-31, -25.4], [-31, -19.6]), fr([29.7, -19.6], [29.7, -27.5])];
  side.forEach(F => { wall(b, F, 0, F === side[3] ? 13.6 : 14, F === side[3] ? RED_BRICK : PALE); band(b, F, 0, F.len, 13.3, 13.65, 0.16, STONE); });
  // buttresses between the gables
  const N = fr([29.7, -25.4], [-31, -25.4]), S = fr([-31.2, 23.1], [0.9, 23.1]), TN = fr([11.8, -31.6], [1, -31.6]), TS = fr([0.9, 31.3], [11.9, 31.3]), NE = fr([29.7, -27.5], [11.8, -27.5]);
  for (const u of [-19, -9]) buttress(b, N, 29.7 - u, 0.95, 1.3, 12.2, PALE, STONE);
  buttress(b, N, 29.7 + 30.4, 1.1, 1.3, 12.2, PALE, STONE);
  for (const u of [-20.3, -9.2]) buttress(b, S, u + 31.2, 0.9, 1.0, 12.2, PALE, STONE);
  buttress(b, S, 0.6, 1.0, 1.2, 12.2, PALE, STONE);
  for (const t of [0.6, TN.len - 0.6]) buttress(b, TN, t, 1.15, 1.5, 12.8, PALE, STONE, 2);
  for (const t of [0.5, TS.len - 0.5]) buttress(b, TS, t, 1.0, 1.4, 12.2, RED_BRICK, STONE, 2);
  for (const t of [0.6, NE.len / 2 + 0.05]) buttress(b, NE, t, 1.0, 1.3, 11.8, RED_BRICK, STONE);
}

/** The three long roofs, the west gables beside the tower and the aisle wall south of the choir. */
function hall(b: BuildingTools) {
  const strip = (u0: number, u1: number, v0: number, y0: number, v1: number, y1: number) => roof(b, [[u0, v0, y0], [u1, v0, y0], [u1, v1, y1], [u0, v1, y1]]);
  strip(-31, 29.7, -13.4, 22.2, -8, 15.2); strip(-31, 29.7, -13.4, 22.2, -19.6, 13.8);
  strip(-31, 2, -1.9, 26.4, -8, 15.2); strip(-31, 2, -1.9, 26.4, 4.4, 15.2);
  strip(-31.2, 30, 9.7, 21.9, 4.4, 15.2); strip(-31.2, 30, 9.7, 21.9, 16.4, 12.9);
  const cap = (u: number, west: boolean, v0: number, v1: number, y0: number, y1: number, ridge: number, apex: number, c: Col, windows: GothicWindow[]) => {
    const F = west ? fr([u, v0], [u, v1]) : fr([u, v1], [u, v0]), at = west ? ridge - v0 : v1 - ridge, L = v1 - v0, [l, r] = west ? [y0, y1] : [y1, y0];
    gothicWall(b, F, [[0, 0], [L, 0], [L, r], [at, apex + 0.3], [0, l]], windows, c);
  };
  // west: the north aisle's gable over the houses, with one round-headed white window; the south aisle's behind the round chapel
  cap(-31.05, true, -19.6, -8, 13.9, 15.3, -13.4, 22.2, HOUSE, [{t: 6.2, w: 2.5, y: 8.6, top: 13.4, arch: 0.5, stone: CREAM, tracery: {single: true, lights: 3, bars: 0.9}}]);
  cap(-31.25, true, 4.4, 16.4, 15.3, 13, 9.7, 21.9, HOUSE, []);
  cap(29.75, false, -19.6, -8, 13.9, 15.3, -13.4, 22.2, RED_BRICK, []);
  cap(30.05, false, 4.4, 16.1, 15.3, 13, 9.7, 21.9, RED_BRICK, [{t: 5.4, w: 3.0, y: 8.5, top: 14.6, arch: 0.72, tracery: {lights: 2}}]);
  // the nave's west wall stands behind the tower; its upper part shows on both sides
  gothicWall(b, fr([-30.4, -8], [-30.4, 4.4]), [[0, 0], [12.4, 0], [12.4, 15.2], [6.1, 26.6], [0, 15.2]], [], HOUSE);
  const F = fr([11.9, 16.1], [30, 16.1]), at = [15, 19.2, 23.4, 27.7].map(u => u - 11.9);
  gothicWall(b, F, [[0, 0], [F.len, 0], [F.len, 13], [0, 13]], at.map(t => ({t, w: 2.7, y: 5.6, top: 11.8, arch: 0.6, tracery: {lights: 2, bars: 1.4}})), RED_BRICK);
  band(b, F, 0, F.len, 12.65, 13, 0.25, STONE);
  for (const u of [17.1, 21.3, 25.5, 29.5]) buttress(b, F, u - 11.9, 0.95, 1.1, 12.4, PALE, STONE, 1.1);
}

/** The high choir with its cross gables, the apse and the ring of chapels. */
function choir(b: BuildingTools) {
  const bays: [number, number][] = [[2, 11.3], [11.3, 20.6], [20.6, 30]], vN = -7.9, vS = 4.1, eave = 20, top = 25, ridge = 26.2;
  for (const [u0, u1] of bays) {
    const m = (u0 + u1) / 2;
    for (const F of [fr([u1, vN], [u0, vN]), fr([u0, vS], [u1, vS])]) gothicGable(b, F, {y0: 14.4, shoulder: eave, apex: top, wall: RED_BRICK, coping: STONE, crockets: 5, niche: false, windows: [{t: F.len / 2, w: 3.6, y: 16.6, top: 22.6, arch: 0.72, depth: 0.4, tracery: {lights: 2, bars: 1.6}}]});
    // the cross roof runs back from its gable to where it meets the long roof; the long roof shows only above the valleys
    for (const v of [vN, vS]) {
      const s = Math.sign(-1.9 - v), run = (top - 0.2 - eave) / (ridge - eave) * Math.abs(-1.9 - v), meet: P3 = [m, v + s * run, top - 0.2];
      for (const e of [u0, u1]) { roof(b, [[e, v, eave], [m, v, top - 0.2], meet]); roof(b, [[e, v, eave], meet, [m, -1.9, ridge], [e, -1.9, ridge]]); }
    }
  }
  gothicWall(b, fr([2, vN], [2, vS]), [[0, 14], [12, 14], [12, eave], [6, ridge], [0, eave]], [], RED_BRICK);
  // the ridge turret over the crossing: an open lantern under a little crown
  const c: P2 = [6.6, -1.9];
  tier(b, ringOf(8, c, 1.15), 24.6, ringOf(8, c, 1.0), 27.6, SLATE);
  for (const p of ringOf(8, c, 0.85)) post(b, p, 27.5, 0.2, 3.2, CROWN);
  tier(b, ringOf(8, c, 1.1), 30.6, ringOf(8, c, 1.1), 30.9, CROWN);
  tier(b, ringOf(8, c, 1.0), 30.9, ringOf(8, c, 0.25), 32.4, CROWN);
  post(b, c, 32.3, 0.1, 2.6, 'dark');
  // the apse: five sides of a round-ended choir
  const hub: P2 = [30, -1.9], inner = Array.from({length: 6}, (_, i): P2 => { const a = (90 - i * 36) * Math.PI / 180; return [hub[0] + 6.1 * Math.cos(a), hub[1] + 6.0 * Math.sin(a)]; });
  const outer: P2[] = [[29.5, 10.8], uv(37.3, 5.8), uv(41.3, -0.8), uv(41, -7), uv(36.3, -13.4), [30.6, -13.4]];
  for (let i = 0; i < 5; i++) {
    const p = inner[i], q = inner[i + 1], F = fr(p, q), m = F.len / 2;
    gothicWall(b, F, [[0, 13.5], [F.len, 13.5], [F.len, 18.6], [0, 18.6]], [{t: m, w: 1.9, y: 14.9, top: 18, arch: 0.8, depth: 0.35, tracery: {single: true, lights: 2}}], RED_BRICK);
    band(b, F, 0, F.len, 18.45, 18.8, 0.22, STONE);
    roof(b, [[...p, 18.7], [...q, 18.7], [...hub, ridge]]);
    // the chapel in front of it: its own gable, window and saddle roof
    const o = outer[i], r = outer[i + 1], G = fr(o, r), h = G.len / 2, om: P2 = [(o[0] + r[0]) / 2, (o[1] + r[1]) / 2], im: P2 = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    gothicGable(b, G, {y0: 0, shoulder: 12.4, apex: 16.6, wall: RED_BRICK, coping: STONE, crockets: 4, niche: false, windows: [{t: h, w: 3.7, y: 6.2, top: 14.0, arch: 0.65, tracery: {lights: 2, bars: 1.4}}]});
    roof(b, [[...o, 12.4], [...om, 16.4], [...im, 16.4]]); roof(b, [[...o, 12.4], [...im, 16.4], [...p, 14.2]]);
    roof(b, [[...r, 12.4], [...im, 16.4], [...om, 16.4]]); roof(b, [[...r, 12.4], [...q, 14.2], [...im, 16.4]]);
    if (i) {
      const l = Math.hypot(o[0] - hub[0], o[1] - hub[1]), d: P2 = [(o[0] - hub[0]) / l, (o[1] - hub[1]) / l], w = 1.2, a: P2 = [o[0] - d[1] * w / 2 - d[0] * 0.3, o[1] + d[0] * w / 2 - d[1] * 0.3], e: P2 = [o[0] + d[1] * w / 2 - d[0] * 0.3, o[1] - d[0] * w / 2 - d[1] * 0.3];
      buttress(b, fr(a, e), w / 2, w, 1.3, 13.2, PALE, STONE, 2.6);
    }
  }
}

/** A cross window or sash in a house wall: white frame, small panes. */
const sash = (b: BuildingTools, F: Face, t: number, y: number, w: number, h: number, cols = 4, rows = 4) => opening(b, F, t, y, w, h, {depth: 0.14, cols, rows, frame: 'white', edge: 0.13, bar: 0.045, sill: CREAM});
/** Red double shutters or doors in a white frame. */
function shutterDoor(b: BuildingTools, F: Face, t: number, y: number, w: number, h: number) {
  opening(b, F, t, y, w, h, {depth: 0.1, frame: 'white', edge: 0.1, back: 'red'});
  slab(b, F.f, t, y + 0.12, 0.04, h - 0.25, 0.03, 'dark', -0.1);
}

/** The square tower, brick to 31 m, and its crown of lead and timber. */
function tower(b: BuildingTools) {
  const c: P2 = [-34.9, -2.4], h = 5.25, B = HOUSE, square = (r: number): P2[] => [[c[0] - r, c[1] - r], [c[0] - r, c[1] + r], [c[0] + r, c[1] + r], [c[0] + r, c[1] - r]];
  const side = (r: number): FR[] => { const [nw, sw, se, ne] = square(r); return [fr(nw, sw), fr(sw, se), fr(se, ne), fr(ne, nw)]; };
  const stages = side(h).map((F, k) => ({F, k}));
  for (const {F, k} of stages) {
    if (k === 2) { wall(b, F, 14, 31, B); continue; }
    const L = F.len, m = L / 2, W = (t: number, w: number, y: number, top: number, back: Col = 'glass'): GothicWindow => ({t, w, y, top, arch: 0.5, depth: 0.4, back, stone: CREAM, tracery: false});
    const wins: GothicWindow[] = k === 0 ? [{t: m, w: 2.9, y: 0, top: 4.6, arch: 0.5, depth: 0.7, back: 'bronze', stone: STONE, tracery: false, surround: false}, W(m, 1.0, 8.4, 10.6), W(m, 1.0, 11.6, 13.3), W(m, 0.9, 15.4, 16.6), W(m, 0.9, 18.6, 19.8)] : [W(m, 0.9, 8.6, 10.6), W(m, 0.9, 15.4, 16.6)];
    // the belfry: a tall pale window in the top stage of every side
    wins.push({t: m, w: 2.3, y: 22, top: 29.2, arch: 0.6, depth: 0.45, stone: CREAM, tracery: {lights: 1, bars: 1.2}});
    gothicWall(b, F, [[0, 0], [L, 0], [L, 31], [0, 31]], wins, B);
    // blind arches in the brick, three to a stage
    for (const [y, top] of [[8.0, 13.0], [14.6, 20.4], [22, 28.6]] as const) for (const s of [-1, 1]) {
      const w = 2.1; archBand(b, F.f, m + s * 3.35, y, w, top - y, 0.16, 0.07, B, 0, 6);
    }
    for (const y of [7.3, 13.8, 21.2]) band(b, F, 0, L, y, y + 0.3, 0.2, STONE);
    if (k === 0) {
      // the portal: a pale stone frame round a dark arched doorway, a lead-covered cornice
      for (const s of [-1, 1]) slab(b, F.f, m + s * 2.05, 0, 1.15, 5.4, 0.2, STONE);
      archBand(b, F.f, m, 0, 3.5, 4.9, 0.3, 0.14, STONE, 0, 8);
      slab(b, F.f, m, 5.05, 5.3, 0.55, 0.22, STONE); slab(b, F.f, m, 5.6, 5.9, 0.22, 0.5, 'dark');
      slab(b, F.f, m, 3.0, 2.9, 0.16, 0.1, CREAM, -0.55);
      for (const s of [-1, 1]) archSlab(b, F.f, m + s * 3.9, 1.0, 1.4, 3.3, 0.05, 'dark', 0, 5);
    }
  }
  // corner piers of the foot and the machicolated cornice
  tier(b, square(h + 0.15), 30.6, square(h + 0.55), 31.4, STONE);
  lid(b, square(h + 0.5), 31.44, CROWN);
  for (const F of side(h + 0.45)) { for (let i = 0; i <= 10; i++) slab(b, F.f, F.len * i / 10, 31.4, 0.14, 0.95, 0.14, CROWN, -0.14); slab(b, F.f, F.len / 2, 32.3, F.len, 0.16, 0.18, CROWN, -0.18); }
  for (const p of square(h + 0.35)) { post(b, p, 31.4, 0.34, 2.0, CROWN); post(b, p, 33.4, 0.12, 1.4, CROWN); }
  // clock storey: a square with cut corners
  const cut = (r: number, k: number): P2[] => [[-r, -r + k], [-r, r - k], [-r + k, r], [r - k, r], [r, r - k], [r, -r + k], [r - k, -r], [-r + k, -r]].map(([p, q]): P2 => [c[0] + p, c[1] + q]);
  tier(b, cut(4.6, 1.3), 31.4, cut(4.0, 1.2), 35.4, CROWN);
  tier(b, cut(4.0, 1.2), 35.4, cut(4.0, 1.2), 41.6, CROWN);
  tier(b, cut(4.1, 1.2), 41.5, cut(4.7, 1.3), 42.3, CROWN);
  for (const F of side(4.0)) {
    const m = F.len / 2;
    disc(b, F.f, m, 38.9, 1.85, 0.12, 'gold'); disc(b, F.f, m, 38.9, 1.68, 0.17, 'dark');
    for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6, x = 1.38 * Math.sin(a), y = 1.38 * Math.cos(a); slab(b, F.f, m + x, 38.9 + y - 0.18, 0.15, 0.36, 0.22, 'gold'); }
    slab(b, F.f, m, 38.85, 0.13, 1.2, 0.26, 'gold'); slab(b, F.f, m - 0.35, 38.84, 0.8, 0.13, 0.26, 'gold');
    for (const s of [-1, 1]) slab(b, F.f, m + s * 2.45, 35.4, 0.42, 6.1, 0.18, CROWN);
    slab(b, F.f, m, 35.6, 4.6, 0.3, 0.25, CROWN);
  }
  for (const F of sidesOf(ringOf(8, c, 4.35))) { slab(b, F.f, F.len / 2, 43.1, F.len, 0.14, 0.14, CROWN, -0.14); for (let i = 0; i < 4; i++) slab(b, F.f, F.len * (i + 0.5) / 4, 42.3, 0.12, 0.85, 0.12, CROWN, -0.13); }
  for (const p of ringOf(8, c, 4.3)) { post(b, p, 42.3, 0.28, 1.4, CROWN); post(b, p, 43.7, 0.1, 1.2, CROWN); }
  // the open bell lantern: eight posts under arches
  const lantern = (r: number, y0: number, y1: number, w: number) => {
    for (const F of sidesOf(ringOf(8, c, r))) {
      gothicWall(b, F, [[0, y0], [w / 2, y0], [w / 2, y1 - 0.9 - (F.len - w) / 2], ...Array.from({length: 5}, (_, i): [number, number] => { const a = Math.PI * (1 - i / 4); return [F.len / 2 + (F.len - w) / 2 * Math.cos(a), y1 - 0.9 - (F.len - w) / 2 + (F.len - w) / 2 * Math.sin(a)]; }), [F.len - w / 2, y1 - 0.9 - (F.len - w) / 2], [F.len - w / 2, y0], [F.len, y0], [F.len, y1], [0, y1]], [], CROWN);
    }
    for (const p of ringOf(8, c, r - 0.12)) post(b, p, y0, w * 0.75, y1 - y0, CROWN);
    tier(b, ringOf(8, c, r), y1 - 0.3, ringOf(8, c, r), y1 - 0.05, 'dark');
  };
  lantern(3.0, 42.3, 50.4, 0.62);
  tier(b, ringOf(8, c, 0.7), 42.3, ringOf(8, c, 0.7), 50.2, CROWN); // the stair between the bells
  tier(b, ringOf(8, c, 3.1), 50.3, ringOf(8, c, 3.5), 50.9, CROWN);
  tier(b, ringOf(8, c, 3.3), 50.9, ringOf(8, c, 2.5), 52.0, CROWN);
  tier(b, ringOf(8, c, 2.5), 52.0, ringOf(8, c, 1.75), 53.2, CROWN);
  for (const p of ringOf(8, c, 3.2)) post(b, p, 50.9, 0.1, 1.5, CROWN);
  lantern(1.65, 53.2, 57.3, 0.36);
  tier(b, ringOf(8, c, 1.75), 57.2, ringOf(8, c, 2.0), 57.6, CROWN);
  for (const [r0, y0, r1, y1] of [[1.7, 57.6, 1.35, 58.3], [1.35, 58.3, 1.4, 59.1], [1.4, 59.1, 0.85, 60.2], [0.85, 60.2, 0.3, 61.2], [0.3, 61.2, 0.08, 63.4]]) tier(b, ringOf(8, c, r0), y0, ringOf(8, c, r1), y1, CROWN);
  const [x, z] = A(c[0], c[1]);
  b.add(new T.SphereGeometry(0.42, 10, 7), 'gold', x, 63.8, z);
  b.add(new T.CylinderGeometry(0.05, 0.07, 2.8, 6), 'dark', x, 65.4, z);
  b.add(new T.BoxGeometry(0.9, 0.5, 0.06), 'gold', x, 66.7, z);
  b.add(new T.ConeGeometry(0.28, 0.6, 5), 'gold', x + 0.45, 67.0, z);
}

const RECT = (L: number, y0: number, y1: number): [number, number][] => [[0, y0], [L, y0], [L, y1], [0, y1]];
/** Walls on the open sides of a plan ring given in survey metres; `skip` names the sides against the church. */
function walls(ring: P2[], skip: number[]): (FR | null)[] { return ring.map((p, i) => skip.includes(i) ? null : fr(uv(...p), uv(...ring[(i + 1) % ring.length]))); }
/** A pierced parapet: rail, foot and small posts. */
function parapet(b: BuildingTools, F: FR, y: number, h: number, c: Col) {
  slab(b, F.f, F.len / 2, y, F.len, 0.18, 0.2, c, -0.1); slab(b, F.f, F.len / 2, y + h - 0.16, F.len, 0.16, 0.2, c, -0.1);
  const n = Math.max(2, Math.round(F.len / 0.55));
  for (let i = 0; i < n; i++) slab(b, F.f, F.len * (i + 0.5) / n, y + 0.18, 0.2, h - 0.34, 0.1, c, -0.05);
}
const hip = (b: BuildingTools, ring: P2[], y: number, tip: P2, apex: number, c: Col = SLATE) => ring.forEach((p, i) => roof(b, [[...uv(...p), y], [...uv(...ring[(i + 1) % ring.length]), y], [...uv(...tip), apex]], c));

/** What stands against the north side: the long low church house, its corner room, the north porch and the little chapel beside it. */
function northSide(b: BuildingTools) {
  const house: P2[] = [[-32.3, -23.8], [-32.3, -25.7], [-16.3, -29.2], [-13.4, -26.8], [-12, -24.6]].reverse() as P2[];
  // counter-clockwise from above seen with south down: keep the outside on the viewer's side
  const faces = [fr(uv(-13.4, -26.8), uv(-16.3, -29.2)), fr(uv(-16.3, -29.2), uv(-32.3, -25.7)), fr(uv(-32.3, -25.7), uv(-32.3, -23.8)), fr(uv(-12, -24.6), uv(-13.4, -26.8))].map(F => face(F, 0, 4.1, HOUSE));
  lid(b, house.map(p => uv(...p)), 4.14, 'dark');
  for (const F of faces) band(b, F, 0, F.len, 3.95, 4.3, 0.22, CREAM);
  const long = faces[1];
  shutterDoor(b, long, 4.3, 0.35, 1.35, 2.5); shutterDoor(b, long, 10.6, 0.9, 1.25, 2.0);
  for (const t of [1.7, 7.0, 8.7, 13.0, 15.0]) slab(b, long.f, t, 0.35, 1.3, 2.5, 0.04, HOUSE);
  shutterDoor(b, faces[3], 1.4, 0.1, 0.95, 2.4); sash(b, faces[0], 1.9, 0.9, 1.5, 2.0, 4, 4);
  // the low brick store along the north side of the choir (TMX7316010203-000227_pano_0000_000437)
  const store: P2[] = [[28.3, -29.3], [18.4, -31.7], [12.6, -32.2], [12.6, -28], [28.2, -28]], low = [fr(uv(28.2, -28), uv(28.3, -29.3)), fr(uv(28.3, -29.3), uv(18.4, -31.7)), fr(uv(18.4, -31.7), uv(12.6, -32.2))].map(F => face(F, 0, 3.2, RED_BRICK));
  for (const F of low) { band(b, F, 0, F.len, 3.05, 3.4, 0.2, STONE); slab(b, F.f, F.len / 2, 0, F.len, 0.55, 0.05, PALE); }
  lid(b, store.map(p => uv(...p)), 3.24, 'dark');
  opening(b, low[2], 1.6, 0.05, 1.1, 2.2, {depth: 0.35, back: 'bronze', frame: 'dark', edge: 0.05}); archBand(b, low[2].f, 1.6, 0.6, 1.5, 2.0, 0.2, 0.09, RED_BRICK, 0, 6);
  for (const [F, t] of [[low[1], 2.4], [low[1], 6.4], [low[2], 4.4]] as const) opening(b, F, t, 1.9, 0.5, 0.55, {depth: 0.12, frame: 'white', edge: 0.1});
  // the vestry at the north-west corner
  const vest: P2[] = [[-31.6, -17], [-37.3, -16.8], [-37.4, -20], [-35.6, -22.3], [-32, -22.6]];
  const vw = [fr(uv(-37.4, -20), uv(-37.3, -16.8)), fr(uv(-37.3, -16.8), uv(-31.6, -17)), fr(uv(-35.6, -22.3), uv(-37.4, -20)), fr(uv(-32, -22.6), uv(-35.6, -22.3))].map(F => face(F, 0, 5.6, HOUSE));
  for (const F of vw) band(b, F, 0, F.len, 5.4, 5.75, 0.2, CREAM);
  sash(b, vw[0], 1.6, 3.2, 1.0, 1.7); sash(b, vw[2], 1.4, 3.2, 1.0, 1.7); sash(b, vw[3], 1.8, 3.2, 1.0, 1.7); shutterDoor(b, vw[0], 1.6, 0.6, 1.0, 1.9); shutterDoor(b, vw[3], 1.8, 0.1, 1.0, 2.4);
  hip(b, vest, 5.7, [-32.6, -19.6], 9.4);
  // the north porch: two red doors under blind ogee arches, a pierced parapet, a steep slate cap
  const porch: P2[] = [[-5.8, -25], [-5.9, -29.7], [-9, -31.1], [-11.9, -28.9], [-11.9, -25]], P = walls(porch, [4]) as FR[];
  P.slice(0, 4).forEach((F, i) => {
    const m = F.len / 2, door = i === 1 || i === 2, w = i === 2 ? 2.5 : 1.7, sideWin = !door;
    gothicWall(b, F, RECT(F.len, 0, 6), door ? [{t: m, w, y: 0, top: 3.1, arch: 0.55, depth: 0.45, back: 'red', tracery: false}, {t: m, w: w * 0.95, y: 3.9, top: 5.6, arch: 0.75, depth: 0.22, back: HOUSE, tracery: {lights: 2, bars: 9}}] : [], HOUSE);
    if (sideWin) for (const y of [1, 1.9, 2.8, 4.6]) band(b, F, 0.1, F.len - 0.1, y, y + 0.2, 0.045, STONE);
    band(b, F, 0, F.len, 5.85, 6.1, 0.22, STONE); parapet(b, F, 6.1, 0.85, STONE);
  });
  for (const p of porch.slice(0, 4)) { const q = uv(...p); post(b, q, 0, 0.75, 6.6, STONE); post(b, q, 6.6, 0.4, 1.0, STONE); post(b, q, 7.6, 0.18, 0.7, STONE); }
  hip(b, porch, 6.3, [-8.9, -27.2], 9.6);
  post(b, uv(-8.9, -27.2), 9.5, 0.2, 0.9, STONE);
  // the chapel between the porch and the transept, with its scrolled baroque top
  const F = fr(uv(-1.3, -31), uv(-5.4, -30.7)), m = F.len / 2;
  gothicWall(b, F, [[0, 0], [F.len, 0], [F.len, 7.2], [m + 1.5, 7.5], [m + 1.3, 9.2], [m + 0.8, 9.9], [m - 0.8, 9.9], [m - 1.3, 9.2], [m - 1.5, 7.5], [0, 7.2]], [{t: m, w: 2.0, y: 1.6, top: 6.2, arch: 0.55, tracery: {lights: 2, bars: 0.8}}], HOUSE);
  for (const t of [0.3, F.len - 0.3]) slab(b, F.f, t, 0, 0.6, 7.2, 0.4, STONE);
  band(b, F, 0, F.len, 7.0, 7.3, 0.35, STONE); band(b, F, m - 1.5, m + 1.5, 9.1, 9.35, 0.25, STONE);
  for (const s of [-1, 1]) slab(b, F.f, m + s * 1.15, 7.3, 0.35, 1.8, 0.25, STONE);
  slab(b, F.f, m, 9.9, 0.35, 1.2, 0.35, STONE, -0.35); band(b, F, 0, F.len, 1.3, 1.5, 0.12, STONE);
  wall(b, fr(uv(-5.4, -30.7), uv(-5.4, -25)), 0, 7.2, HOUSE); wall(b, fr(uv(-1.3, -25), uv(-1.3, -31)), 0, 7.2, HOUSE);
  const back = [uv(-1.3, -31), uv(-5.4, -30.7), uv(-5.4, -25), uv(-1.3, -25)];
  roof(b, back.map((p, i): P3 => [...p, i < 2 ? 7.2 : 8.6]));
}

/** What stands against the south side: the stone vestry, the south porch with its stair, the church house on the transept, the round chapel. */
function southSide(b: BuildingTools) {
  const vest: P2[] = [[-13.3, 23.4], [-13.1, 31.2], [-7.6, 30.9], [-7.8, 23.4]], V = [fr(uv(-13.3, 23.4), uv(-13.1, 31.2)), fr(uv(-13.1, 31.2), uv(-7.6, 30.9)), fr(uv(-7.6, 30.9), uv(-7.8, 23.4))].map(F => face(F, 0, 5.2, PALE));
  for (const F of V) { band(b, F, 0, F.len, 4.95, 5.3, 0.3, STONE); band(b, F, 0, F.len, 0.7, 0.85, 0.08, STONE); }
  for (const t of [1.6, 4.0]) { sash(b, V[1], t, 1.0, 1.25, 2.9, 4, 6); }
  for (const t of [0.5, 2.8, 5.1]) slab(b, V[1].f, t, 0.95, t === 2.8 ? 0.95 : 0.7, 3.0, 0.07, SHUTTER);
  for (const t of [2.4, 5.4]) { sash(b, V[0], t, 2.5, 1.2, 1.4, 4, 3); slab(b, V[0].f, t, 1.0, 1.2, 1.4, 0.06, SHUTTER); }
  hip(b, vest, 5.25, [-10.4, 27.0], 9.8);
  const porch: P2[] = [[-7.6, 23.4], [-7.4, 29.2], [-4.6, 30.4], [-1.7, 30.2], [-1.7, 23.4]], S = walls(porch, [0, 4]);
  S.forEach((F, i) => {
    if (!F) return;
    const m = F.len / 2;
    gothicWall(b, F, RECT(F.len, 0, 4.5), i === 2 ? [{t: m, w: 2.0, y: 0, top: 3.2, arch: 0.5, depth: 0.8, back: 'bronze', tracery: false}] : i === 1 ? [{t: m, w: 1.6, y: 0.6, top: 2.7, arch: 0.5, depth: 0.2, back: RED_BRICK, tracery: false}] : [], RED_BRICK);
    for (const y of [3.3, 3.9]) band(b, F, 0.35, F.len - 0.35, y, y + 0.17, 0.04, STONE);
    band(b, F, 0, F.len, 4.35, 4.6, 0.2, STONE); parapet(b, F, 4.6, 0.85, STONE);
  });
  for (const p of porch.slice(1, 4)) { post(b, uv(...p), 0, 0.55, 5.4, STONE); post(b, uv(...p), 5.4, 0.3, 1.1, STONE); }
  hip(b, porch, 4.8, [-4.6, 26.9], 8.9);
  // the taller stair and iron chapel beside the transept
  const G = fr(uv(-1.7, 30.2), uv(2.0, 29.9)), side = fr(uv(-1.7, 23.4), uv(-1.7, 30.2));
  const up = face({f: G.f, len: G.len}, 4.5, 8.3, RED_BRICK);
  gothicWall(b, G, RECT(G.len, 0, 4.5), [{t: 1.9, w: 1.9, y: 0.7, top: 3.4, arch: 0.5, tracery: {lights: 2, bars: 9}}], RED_BRICK);
  opening(b, up, 1.9, 5.3, 1.1, 1.5, {depth: 0.2, cols: 2, frame: 'gold', edge: 0.16, bar: 0.12}); archBand(b, G.f, 1.9, 5.1, 1.7, 2.1, 0.2, 0.1, STONE, 0, 6);
  wall(b, side, 4.5, 8.3, RED_BRICK);
  for (const F of [G, side]) { for (const y of [5.0, 5.9, 6.8, 7.6]) band(b, F, 0.1, F === G ? 0.7 : F.len - 0.1, y, y + 0.17, 0.04, STONE); band(b, F, 0, F.len, 8.15, 8.4, 0.18, STONE); parapet(b, F, 8.4, 0.85, STONE); }
  band(b, G, 0, G.len, 4.4, 4.65, 0.16, STONE);
  lid(b, [uv(-1.7, 30.2), uv(2, 29.9), uv(2, 23.4), uv(-1.7, 23.4)], 8.42, 'dark');
  // the church house under the great south window
  const a = uv(3.0, 32.7), c = uv(12.8, 32.0), H = face(fr(a, c), 0, 6.0, HOUSE), L = H.len, depth = 1.35;
  const ea = face(fr([a[0], a[1] - depth], a), 0, 6.0, HOUSE), eb = face(fr(c, [c[0], c[1] - depth]), 0, 6.0, HOUSE); void ea; void eb;
  for (const t of [1.7, L / 2, L - 1.7]) { sash(b, H, t, 3.9, 1.55, 1.65); if (t !== L / 2) sash(b, H, t, 0.8, 1.55, 2.1, 4, 5); }
  opening(b, H, L / 2, 0.1, 1.0, 2.7, {depth: 0.2, frame: 'white', edge: 0.12, back: 'dark', bars: [2.15]});
  for (const s of [-1, 1]) slab(b, H.f, L / 2 + s * 0.68, 0.1, 0.24, 2.7, 0.1, CREAM);
  slab(b, H.f, L / 2, 2.8, 1.75, 0.28, 0.2, CREAM);
  for (const t of [0.5, 2.9, L / 2 - 1.2, L / 2 + 1.2, L - 2.9, L - 0.5]) slab(b, H.f, t, 3.95, 0.6, 0.95, 0.06, GREEN);
  band(b, H, -0.2, L + 0.2, 5.85, 6.2, 0.35, CREAM);
  const at = (t: number, d: number): P2 => { const f = H.f.origin, x = f[0] + H.f.tangent[0] * t - H.f.n[0] * d, z = f[1] + H.f.tangent[1] * t - H.f.n[1] * d; return uv(x, z); };
  roof(b, [[...at(-0.25, -0.35), 6.2], [...at(L + 0.25, -0.35), 6.2], [...at(L - 1, 1.2), 8.3], [...at(1, 1.2), 8.3]], 'dark');
  roof(b, [[...at(-0.25, -0.35), 6.2], [...at(1, 1.2), 8.3], [...at(-0.25, 1.35), 6.2]], 'dark'); roof(b, [[...at(L + 0.25, -0.35), 6.2], [...at(L - 1, 1.2), 8.3], [...at(L + 0.25, 1.35), 6.2]], 'dark');
  const D = face({f: {...H.f, origin: [H.f.origin[0] + H.f.tangent[0] * (L / 2 - 0.6) - H.f.n[0] * 0.05, H.f.origin[1] + H.f.tangent[1] * (L / 2 - 0.6) - H.f.n[1] * 0.05]}, len: 1.2}, 6.4, 8.3, CREAM);
  sash(b, D, 0.6, 6.6, 0.95, 1.45, 3, 4); slab(b, D.f, 0.6, 6.4, 1.2, 1.9, 1.0, 'dark', -1.18); slab(b, D.f, 0.6, 8.3, 1.45, 0.16, 1.4, CREAM, -1.2);
  // the tall polygonal chapel on the south-west corner, under a slate cap
  const round: P2[] = [[-30.4, 13.2], [-34.2, 13.2], [-35.4, 14.4], [-35.3, 16.5], [-33.9, 17.9], [-30, 17.9]], R = walls(round, [5]);
  R.forEach((F, i) => {
    if (!F) return;
    gothicWall(b, F, RECT(F.len, 0, 12.4), i === 1 || i === 3 || i === 4 ? [{t: F.len / 2, w: 0.95, y: 8.4, top: 11, arch: 0.7, depth: 0.3, tracery: {single: true, lights: 1}}] : [], HOUSE);
    for (const y of [7.2, 9.6, 11.4]) band(b, F, 0, F.len, y, y + 0.18, 0.05, STONE);
    band(b, F, 0, F.len, 12.1, 12.5, 0.24, STONE);
  });
  hip(b, round, 12.45, [-32.4, 15.6], 17.2);
  post(b, uv(-32.4, 15.6), 17.1, 0.18, 1.3, STONE);
}

export function buildOudeKerk(_w: number, _d: number, b: BuildingTools) {
  setSink(0.02);
  resetFaces();
  chapels(b);
  hall(b);
  choir(b);
  tower(b);
  northSide(b);
  southSide(b);
  flushFaces(b);
  setSink(0);
}
