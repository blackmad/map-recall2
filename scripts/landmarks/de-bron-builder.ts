import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {deepFoot, turned} from './flat-block-kit';
import {deck, opening, rect, solidBox, strokeLetters, type Col, type Front, type Hole, type P2} from './masonry-front-kit';
import source from './de-bron-footprints.json';

/**
 * De Bron (1939), church on the corner of the Middenweg: a plain brick nave under one steep roof, low aisles with a deep white eaves, ten tall
 * windows a side, a square tower with gold clock marks and a white open lantern, and the parsonage against the choir. The square front and the
 * Middenweg side are measured on panoramas of May 2021, May 2022 and January 2023 laid flat on them, plan on the register, heights on the
 * national height scan. The side to the water repeats the Middenweg side, as far as a photo of February 2020 shows it between the trees; the
 * choir end and the back of the parsonage are on no photo.
 *
 * Axes: `u` towards the Middenweg, `v` out of the front (0 at the front, the church behind it negative); y = 0 is the pavement.
 */
const C = {brick: 'brick', tile: 'slate', white: 'white', trim: 'pink', edge: 'concrete', glass: 'glass', dark: 'dark', door: 'bronze', stone: 'stone', gold: 'ochre', iron: 'green'} as const;
const MID = 1.6, IN = [-5.1, 8.3], OUT = [-9, 11.5], BACK = -35, END = -40.6, LAP = END - 0.12, NAVE = 12.1, RIDGE = 17.85;
/** Heights of the aisle roof and the nave roof at a distance from the axis. */
const aisle = (u: number) => 5.69 - 0.45 * (Math.abs(u - MID) - 6.7), nave = (u: number) => RIDGE - 0.845 * Math.abs(u - MID);

export function buildDeBron(_w: number, _d: number, tools: BuildingTools) {
  const {b, at, wall, sheet} = turned(deepFoot(tools), source.anchorRD, [124160.5, 484868.6], 45.7);
  const glazed = (f: Front, h: Hole, lights = 2, transoms: number[] = [h.y0 + (h.y1 - h.y0) * 0.66], sill = true, depth = 0.12) => { f.glaze(h, {frame: C.white, glass: C.glass, depth, lights, transoms, bar: 0.06, rail: true}); if (sill) f.box(h.t - h.w / 2 - 0.06, h.t + h.w / 2 + 0.06, h.y0 - 0.08, h.y0 + 0.03, -0.05, 0.07, C.edge); };
  /** A gable wall 0.3 m thick, closed at the back and along its top. */
  const gable = (f: Front, ring: P2[], holes: Hole[]) => {
    f.wall(ring, holes, C.brick); f.rim(ring, -0.3, 0, C.brick, false, (p, q) => p[1] === ring[0][1] && q[1] === ring[0][1]);
    T.ShapeUtils.triangulateShape(ring.map(p => new T.Vector2(...p)), []).forEach(k => f.tris([...k].reverse().map(i => [ring[i][0], ring[i][1], -0.3]), C.brick));
  };
  const coping = (f: Front, a: P2, z: P2) => { const s = Math.sign(z[0] - a[0]), up: P2[] = [a, z, [z[0], z[1] + 0.14], [a[0] - s * 0.08, a[1] + 0.14]]; f.prism(s > 0 ? up : up.reverse(), -0.36, 0.06, C.edge); };
  /** White boarded eaves with the ends of its rafters. */
  const eaves = (f: Front, a: number, z: number, y: number, out: number) => { solidBox(f, a, z, y - 0.1, y, -0.05, out, C.trim); f.dentils(a + 0.1, z - 0.1, y - 0.24, y - 0.09, 0.72, 0.16, out - 0.08, C.trim); };

  // ==== Front on the square
  const f = wall([11.6, 0], [-9, 0]), T0 = (u: number) => 11.6 - u, c = T0(MID);
  const doors = [-1, 0, 1].map((k): Hole => ({t: c + k * 3.75, w: 2.4, y0: 1.2, y1: 4.05, rise: 0.42})), small = [-1, 0, 1].map(k => opening(c + k * 2.07 - 0.35, c + k * 2.07 + 0.35, 5.8, 7.25));
  const slits = [T0(8.7), T0(-5.9)].map(t => opening(t - 0.15, t + 0.15, 2.75, 3.65)), niche: Hole = {t: c, w: 1.36, y0: 8.55, y1: 13.6, rise: 0.66};
  gable(f, [[0, 0], [20.6, 0], [20.6, 4.6], [T0(IN[0]), 6.15], [T0(IN[0]), nave(IN[0]) + 0.3], [c, RIDGE + 0.3], [T0(IN[1]), nave(IN[1]) + 0.3], [T0(IN[1]), 6.15], [0, 4.7]], [...doors, ...small, ...slits, niche]);
  for (const [a, z] of [[T0(IN[0]), c], [T0(IN[1]), c]] as const) coping(f, [a, nave(IN[0]) + 0.3], [c, RIDGE + 0.3]); coping(f, [0, 4.7], [T0(IN[1]) - 0.02, 6.15]); coping(f, [20.6, 4.6], [T0(IN[0]) + 0.02, 6.15]);
  f.blind(niche, C.brick, 0.1); f.box(c - 0.75, c + 0.75, 8.42, 8.58, -0.09, 0.09, C.edge); { const h = opening(c - 0.42, c + 0.42, 8.75, 12.1); f.box(h.t - 0.42, h.t + 0.42, h.y0, h.y1, -0.11, -0.04, C.glass); for (let k = 1; k < 6; k++) f.box(h.t - 0.42, h.t + 0.42, h.y0 + k * 0.558 - 0.025, h.y0 + k * 0.558 + 0.025, -0.05, -0.015, C.dark); }
  small.forEach(h => glazed(f, h, 3, [6.3, 6.8])); slits.forEach(h => glazed(f, h, 1, [], false));
  for (let r = -3; r <= 3; r++) for (let k = 0; k < 7 - Math.abs(r); k++) f.box(c + (k - (6 - Math.abs(r)) / 2) * 0.24 - 0.06, c + (k - (6 - Math.abs(r)) / 2) * 0.24 + 0.06, 15 + r * 0.15 - 0.045, 15 + r * 0.15 + 0.045, -0.02, 0.02, C.dark);
  for (const h of doors) { f.blind(h, C.door, 0.23); f.box(h.t - 0.03, h.t + 0.03, 1.2, 4, -0.25, -0.18, C.dark); for (const s of [-1, 1]) f.box(h.t + s * 0.2 - 0.05, h.t + s * 0.2 + 0.05, 2.45, 2.6, -0.24, -0.18, C.dark); }
  for (const k of [-1.5, -0.5, 0.5, 1.5]) { const o = Math.abs(k) > 1 ? 0.42 : 0.665, t = c + k * 3.75 - (Math.abs(k) > 1 ? Math.sign(k) * 0.25 : 0); f.box(t - o, t + o, 1.2, 3.75, 0, 0.05, C.stone); }
  strokeLetters(f, 'DE BRON', c, 4.7, 0.03, 0.42, C.door, 2, 0.1, 0.05);
  for (let k = 0; k < 6; k++) solidBox(f, c - 5.6, c + 5.6, 0, 1.2 - k * 0.2, k ? 0.6 + 0.32 * k : 0.02, 0.92 + 0.32 * k, C.stone);

  // ==== Nave and aisles
  for (const g of [1, -1]) {
    const inn = g > 0 ? IN[1] : IN[0], out = g > 0 ? OUT[1] : OUT[0], line = (u: number, v0: number, v1: number) => g > 0 ? wall([u, v0], [u, v1]) : wall([u, v1], [u, v0]), t = (w: Front, v0: number, v1: number, v: number) => g > 0 ? v - v0 : v1 - v;
    const n = line(inn, BACK, -0.3), T = (v: number) => t(n, BACK, -0.3, v), tall = Array.from({length: 10}, (_, i) => T(-29.25 + 2.111 * i)).map(x => opening(x - 0.44, x + 0.44, 6.6, 10.7));
    gable(n, rect(0, n.len, 5.4, NAVE), tall);
    for (const h of tall) { n.glaze(h, {frame: C.dark, glass: C.glass, depth: 0.22, lights: 2, transoms: [1, 2, 3, 4, 5].map(k => h.y0 + k * 0.683), bar: 0.035, rail: true}); n.surround(h, C.edge, 0.28, 0.07); }
    eaves(n, 0, n.len, 11.62, 0.7); for (const v of [-34.3, -21.8, -17.5, -8.9]) { const x = T(v); n.box(x - 0.05, x + 0.05, 5.6, 11.5, 0.03, 0.13, C.iron); }
    sheet([[inn + g * 0.75, -0.3, nave(inn + g * 0.75)], [inn + g * 0.75, BACK - 0.25, nave(inn + g * 0.75)], [MID, BACK - 0.25, RIDGE], [MID, -0.3, RIDGE]], C.tile, 0.14);
    // the aisle: on the Middenweg the tower stands in it
    const parts: P2[] = g > 0 ? [[END, -7.9], [-3.5, -0.3]] : [[END, -0.3]], o = Math.abs(out - MID);
    for (const [v0, v1] of parts) {
      const w = line(out, v0, v1), x = (v: number) => t(w, v0, v1, v), holes = [-32.5, -27.95, -23.45, -18.95, -14.45, -10.05, ...(g > 0 ? [] : [-5.6, -4.3])].filter(v => v > v0 && v < v1).map(v => opening(x(v) - 0.47, x(v) + 0.47, 2.35, 3.3)), hall = v0 === END ? [x(-37.5)].map(k => opening(k - 1.1, k + 1.1, 1.75, 3.2)) : [], way = v0 === END && g > 0 ? [opening(x(-40.1), x(-39.05), 0.12, 2.3)] : [];
      w.wall(rect(0, w.len, 0, aisle(MID + g * o)), [...holes, ...hall, ...way], C.brick, 0, 0.16); holes.forEach(h => glazed(w, h, 2)); hall.forEach(h => glazed(w, h, 3, [])); way.forEach(h => w.blind(h, C.door, 0.14));
      for (const v of [-34.75, -30.2, -25.7, -21.2, -16.7, -12.2, ...(g > 0 ? [] : [-7.65])]) if (v > v0 && v < v1) solidBox(w, x(v) - 0.29, x(v) + 0.29, 0, aisle(out + g * 0.5) - 0.2, -0.05, 0.5, C.brick);
      eaves(w, 0, w.len, aisle(out + g * 0.65) - 0.13, 0.66); sheet([[inn, v0 === END ? LAP : v0, aisle(inn)], [inn, v1, aisle(inn)], [out + g * 0.7, v1, aisle(out + g * 0.7)], [out + g * 0.7, v0 === END ? LAP : v0, aisle(out + g * 0.7)]], C.tile, 0.12);
    }
    // the choir steps in twice
    const a = MID + g * 4.2, tier = line(inn, END, BACK), up = line(a, END, BACK), z = (v: number) => t(tier, END, BACK, v), four = [-39.3, -38.12, -36.94, -35.76].map(v => opening(z(v) - 0.42, z(v) + 0.42, 6.35, 7.3)), one = [opening(z(-36.2) - 0.45, z(-36.2) + 0.45, 9.9, 11.2)];
    tier.wall(rect(0, tier.len, 5.4, 7.95), four, C.brick, 0, 0.16); up.wall(rect(0, up.len, 8.9, 12), one, C.brick, 0, 0.16); [...four].forEach(h => glazed(tier, h, 2)); one.forEach(h => glazed(up, h, 2)); eaves(tier, 0, tier.len, 7.72, 0.45); eaves(up, 0, up.len, 11.66, 0.45);
    sheet([[a, LAP, 9.15], [a, BACK, 9.15], [inn + g * 0.5, BACK, 7.75], [inn + g * 0.5, LAP, 7.75]], C.tile, 0.12); sheet([[a + g * 0.5, LAP, 11.7], [a + g * 0.5, BACK, 11.7], [MID, BACK, 15.35], [MID, LAP, 15.35]], C.tile, 0.12);
  }
  const s = wall([IN[0], BACK], [IN[1], BACK]), sc = MID - IN[0]; gable(s, [[0, 5.4], [s.len, 5.4], [s.len, NAVE], [sc, RIDGE - 0.02], [0, NAVE]], []);
  const e = wall([OUT[0], END], [OUT[1], END]), E = (u: number) => u - OUT[0], back = [0, 1, 2].map(k => opening(2 + k * 2.6, 3.1 + k * 2.6, 1.6, 3)), high = [0, 1, 2].map(k => opening(E(MID) - 2 + k * 1.6, E(MID) - 1.2 + k * 1.6, 6.2, 9.4));
  /** The stepped outline of the end wall, just under the roofs. */
  const half = (g: number): P2[] => [[g > 0 ? OUT[1] : OUT[0], aisle(g > 0 ? OUT[1] : OUT[0]) - 0.07], [g > 0 ? IN[1] : IN[0], 5.6], [g > 0 ? IN[1] : IN[0], 7.86], [MID + g * 4.2, 9.06], [MID + g * 4.2, 11.86]];
  gable(e, ([[OUT[0], 0], [OUT[1], 0], ...half(1), [MID, 15.26], ...half(-1).reverse()] as P2[]).map(([u, y]) => [E(u), y] as P2), [...back, ...high]); [...back, ...high].forEach(h => glazed(e, h, 2));

  // ==== Tower
  const U0 = 9.6, U1 = 14, V0 = -7.9, V1 = -3.5, TOP = 25.5, faces = [wall([U1, V0], [U1, V1]), wall([U1, V1], [U0, V1]), wall([U0, V1], [U0, V0]), wall([U0, V0], [U1, V0])];
  faces.forEach((w, i) => {
    const m = w.len / 2, gate: Hole = {t: m, w: 2.1, y0: 0.35, y1: 5, rise: 1.05}, holes: Hole[] = i === 0 ? [gate, opening(m - 0.13, m + 0.13, 9.6, 10.75), opening(m - 0.42, m - 0.16, 21.1, 22.2), opening(m + 0.16, m + 0.42, 21.1, 22.2)] : i === 3 ? [opening(m - 0.42, m - 0.16, 21.1, 22.2), opening(m + 0.16, m + 0.42, 21.1, 22.2)] : [];
    w.wall(rect(0, w.len, 0, TOP), holes, C.brick, 0, 0.5); holes.forEach(h => w.blind(h, h === gate ? C.door : C.dark, h === gate ? 0.48 : 0.3));
    if (i === 0) { w.hood(gate, C.brick, 0.34, 0.07); w.box(m - 0.75, m + 0.75, 2.9, 3.05, -0.5, -0.4, C.dark); w.box(m - 0.03, m + 0.03, 0.4, 4.9, -0.5, -0.42, C.dark); for (const k of [0, 1]) solidBox(w, m - 1.5, m + 1.5, 0, 0.36 - k * 0.18, k ? 0.38 : 0.02, 0.4 + k * 0.36, C.stone); }
    for (const [x, y] of [[0.6, 6.9], [w.len - 0.6, 6.9], [0.6, 24.75], [m, 24.75], [w.len - 0.6, 24.75]]) w.box(x - 0.1, x + 0.1, y - 0.1, y + 0.1, -0.02, 0.025, C.dark);
    for (let k = 0; k < 12; k++) { const q = k * Math.PI / 6; w.put(new T.BoxGeometry(0.1, 0.24, 0.06).rotateZ(-q).translate(m + 0.85 * Math.sin(q), 23.5 + 0.85 * Math.cos(q), 0.025), C.gold); }
    for (const [q, l] of [[0.9, 0.5], [2.6, 0.72]]) w.put(new T.BoxGeometry(0.07, l, 0.05).translate(0, l / 2 - 0.06, 0).rotateZ(-q).translate(m, 23.5, 0.05), C.gold);
  });
  const ring = (g: number): P2[] => [[U1 + g, V0 - g], [U1 + g, V1 + g], [U0 - g, V1 + g], [U0 - g, V0 - g]];
  const slab = (g: number, y0: number, y1: number, k: Col) => { const [p, q] = [wall([U1, V0 - g], [U1, V1 + g]), U1 - U0]; solidBox(p, 0, p.len, y0, y1, -q - g, g, k); };
  slab(0.28, TOP - 0.12, TOP + 0.12, C.trim); slab(0.55, TOP + 0.1, TOP + 0.55, C.trim); deck(b, ring(0).map(p => at(...p)), TOP, C.trim);
  const cu = (U0 + U1) / 2, cv = (V0 + V1) / 2, oct = (r: number): P2[] => Array.from({length: 8}, (_, i) => { const q = (i + 0.5) * Math.PI / 4; return [cu + r * Math.cos(q), cv + r * Math.sin(q)]; }), L0 = TOP + 0.55, L1 = 29.1;
  oct(1.75).forEach((p, i, a) => { const w = wall(p, a[(i + 1) % 8]), h: Hole = {t: w.len / 2, w: 0.8, y0: L0 + 0.2, y1: L1 - 0.55, rise: 0.4}; w.wall(rect(0, w.len, L0, L1), [h], C.trim, 0, 0.2); w.blind(h, C.dark, 0.18); w.box(w.len / 2 - 0.43, w.len / 2 + 0.43, L0 + 0.95, L0 + 1.03, -0.15, -0.08, C.trim); });
  const [x, z] = at(cu, cv), turn = Math.PI / 8 + Math.PI / 4 * 0.0156, cone = (r0: number, r1: number, y0: number, y1: number, k: Col, n = 8) => b.add(new T.CylinderGeometry(r1, r0, y1 - y0, n), k, x, (y0 + y1) / 2, z, turn);
  cone(2.02, 2.02, L1 - 0.02, L1 + 0.18, C.trim); cone(1.95, 0.05, L1 + 0.17, L1 + 0.95, C.tile); cone(0.04, 0.02, L1 + 0.9, L1 + 2.7, C.dark, 5); { const w = wall([cu, cv - 1], [cu, cv + 1]); w.slab([[1.05, L1 + 1.95], [1.65, L1 + 1.8], [1.5, L1 + 2.35], [1.15, L1 + 2.25]], -0.03, 0.03, C.gold); w.slab([[1.15, L1 + 2.25], [1.5, L1 + 2.35], [1.65, L1 + 1.8], [1.05, L1 + 1.95]].map(([q, y]) => [q, y] as P2), -0.03, 0.03, C.gold); }

  // ==== Parsonage
  const P0 = 5.4, P1 = 12.9, S = -51.7, N = -40.45, PM = 9.15, py = (u: number) => 10.35 - 0.78 * Math.abs(u - PM), street = wall([P1, S], [P1, N]), q = (v: number) => v - S;
  const mids = [-46.9, -44.8, -42.65].map(q), first = mids.map(t => opening(t - 0.62, t + 0.62, 4.25, 6.3)), low = mids.map(t => opening(t - 0.62, t + 0.62, 1, 2.95)), balcony = opening(q(-50.4), q(-48.75), 3.35, 6.3);
  street.wall(rect(0, street.len, 0, py(P1)), [...first, ...low, balcony], C.brick, 0, 0.16); [...first, ...low].forEach(h => glazed(street, h, 2)); glazed(street, balcony, 3, [5.6]);
  { const a = q(-50.8), z2 = q(-47.6), bay = wall([14, -50.8], [14, -47.6]), side = [wall([P1, -50.8], [14, -50.8]), wall([14, -47.6], [P1, -47.6])]; const h = opening(0.12, bay.len - 0.12, 0.85, 2.85); bay.wall(rect(0, bay.len, 0, 3.1), [h], C.trim, 0, 0.1); glazed(bay, h, 5, [2.3], false, 0.07);
    for (const w of side) { const k = opening(0.22, w.len - 0.22, 0.95, 2.75); w.wall(rect(0, w.len, 0, 3.1), [k], C.trim, 0, 0.1); glazed(w, k, 1, [2.3], false, 0.07); } solidBox(street, a - 0.1, z2 + 0.1, 3.08, 3.26, -0.05, 1.2, C.trim);
    street.box(a, z2, 4.12, 4.17, 1.06, 1.11, C.iron); for (let k = 0; k <= 16; k++) { const t = a + (z2 - a) * k / 16; street.box(t - 0.015, t + 0.015, 3.24, 4.14, 1.07, 1.1, C.iron); } for (const t of [a, z2]) { street.box(t - 0.02, t + 0.02, 4.12, 4.17, 0.04, 1.1, C.iron); for (const o of [0.25, 0.5, 0.75]) street.box(t - 0.015, t + 0.015, 3.24, 4.14, o, o + 0.03, C.iron); } }
  eaves(street, 0, street.len, py(P1 + 0.55) - 0.14, 0.56); street.box(street.len - 0.35, street.len - 0.25, 0, 7, 0.03, 0.13, C.iron);
  const yard = wall([P0, N], [P0, S]), yh = [2, 5.2, 8.6].flatMap(t => [opening(t - 0.55, t + 0.55, 4.25, 6.1)]); yard.wall(rect(0, yard.len, 0, py(P0)), yh, C.brick, 0, 0.16); yh.forEach(h => glazed(yard, h, 2)); eaves(yard, 0, yard.len, py(P0 - 0.55) - 0.14, 0.56);
  const south = wall([P0, S], [P1, S]), pm = PM - P0, disc = (t: number, y: number): Hole => ({t, w: 0.7, y0: y - 0.35, y1: y + 0.35}), sh = [opening(pm - 0.1, pm + 0.95, 6.6, 8.6), opening(5, 6, 4.4, 6), opening(4.3, 6.3, 1, 2.7)], red = opening(0.5, 1.45, 0.2, 2.4), eye = disc(1.8, 4.9);
  gable(south, [[0, 0], [south.len, 0], [south.len, py(P1) + 0.1], [pm, 10.45], [0, py(P0) + 0.1]], [...sh, red]); sh.forEach(h => glazed(south, h, 2)); south.blind(red, C.door, 0.14);
  const north = wall([P1, N], [P0, N]), nh = [opening(2.65, 3.5, 6.3, 8.2), opening(0.45, 1, 0.6, 2.5)]; gable(north, [[0, 0], [north.len, 0], [north.len, py(P0) + 0.1], [P1 - PM, 10.45], [0, py(P1) + 0.1]], nh); nh.forEach(h => glazed(north, h, 1));
  for (const [w, t, y] of [[south, eye.t, 4.9], [north, 1.75, 5.1]] as const) { w.put(new T.CylinderGeometry(0.36, 0.36, 0.1, 14).rotateX(Math.PI / 2).translate(t, y, 0.01), C.white); w.put(new T.CylinderGeometry(0.26, 0.26, 0.2, 14).rotateX(Math.PI / 2).translate(t, y, 0.01), C.glass); }
  for (const [w, t, y] of [[south, pm + 0.42, 6.6], [north, 3.05, 6.3]] as const) { solidBox(w, t - 0.8, t + 0.8, y - 0.2, y - 0.1, -0.05, 0.7, C.edge); for (let k = 0; k <= 10; k++) w.box(t - 0.77 + k * 0.154 - 0.012, t - 0.77 + k * 0.154 + 0.012, y - 0.11, y + 0.9, 0.63, 0.66, C.iron); w.box(t - 0.8, t + 0.8, y + 0.88, y + 0.94, 0.62, 0.67, C.iron); for (const g of [-1, 1]) w.box(t + g * 0.78 - 0.02, t + g * 0.78 + 0.02, y + 0.88, y + 0.94, 0.16, 0.66, C.iron); }
  for (const g of [1, -1]) sheet([[PM + g * 4.35, S + 0.3, py(PM + g * 4.35)], [PM + g * 4.35, N - 0.3, py(PM + g * 4.35)], [PM, N - 0.3, 10.35], [PM, S + 0.3, 10.35]], C.tile, 0.12);
  for (const v of [N - 0.95, S + 0.95]) { const w = wall([PM + 0.1, v - 0.3], [PM + 0.1, v + 0.3]); solidBox(w, -0.15, 0.75, 9.6, 11.3, -1.1, 0, C.brick); solidBox(w, -0.2, 0.8, 11.28, 11.4, -1.15, 0.05, C.edge); }
  { const w = wall([12.35, -47.9], [12.35, -45.6]), h = opening(0.3, 2, 8.05, 9); w.wall([[0, 7.5], [w.len, 7.5], [w.len, 9.1], [w.len / 2, 9.45], [0, 9.1]], [h], C.trim, 0, 0.1); glazed(w, h, 3, [8.65], false, 0.07);
    for (const [a, z2] of [[[10.6, -47.9], [12.35, -47.9]], [[12.35, -45.6], [10.6, -45.6]]] as [P2, P2][]) wall(a, z2).patch(0, 1.75, 7.5, 9.1, 0, C.trim); for (const g of [-1, 1]) sheet([[10.4, -46.75, 9.5], [12.6, -46.75, 9.5], [12.6, -46.75 + g * 1.35, 9.08], [10.4, -46.75 + g * 1.35, 9.08]], C.tile, 0.08); }
  const shed = [wall([2.8, -44.6], [2.8, -49]), wall([2.8, -49], [P0, -49]), wall([P0, -44.6], [2.8, -44.6])]; shed.forEach((w, i) => { const h = opening(w.len / 2 - 0.5, w.len / 2 + 0.5, 0.9, 2.3); w.wall(rect(0, w.len, 0, 3.05), [h], C.brick, 0, 0.16); glazed(w, h, 2); if (i < 0) return; w.box(-0.05, w.len + 0.05, 2.95, 3.15, -0.05, 0.08, C.edge); });
  deck(b, ([[2.8, -44.6], [P0, -44.6], [P0, -49], [2.8, -49]] as P2[]).map(p => at(...p)), 3.05, C.dark);
}
