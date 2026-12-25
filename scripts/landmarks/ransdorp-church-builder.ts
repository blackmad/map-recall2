import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {deepFoot, turned} from './flat-block-kit';
import {deck, opening, outline, rect, round, solidBox, type Col, type Front, type Hole, type P2} from './masonry-front-kit';
import source from './ransdorp-church-footprints.json';

/**
 * Church of Ransdorp, Dorpsweg: the great blunt tower of about 1500, brick with stone bands, that was never finished, and the plain
 * church behind it (the 1720 one, built again in 1936). Tower: corner buttresses, a deep striped portal niche, three tall blind arches
 * on each side, a stone gallery with turrets at the corners, a belfry with open clocks and a flat top. All four sides are measured on
 * panoramas of June 2021 and May 2022, laid flat and scaled to the heights and the plan of the national height scan and the register.
 *
 * Axes: `u` eastwards along the church, `v` northwards, y = 0 is the street west of the tower (0.5 m below NAP); the yard lies higher.
 */
const C = {brick: 'brick', nave: 'red', stone: 'stone', white: 'white', glass: 'glass', dark: 'dark', tile: 'slate', lead: 'concrete', door: 'ochre', gate: 'bronze'} as const;
const LOW = 13, GAL = 22.1, RAIL = 23.25, TOP = 33.9;
const point = (t: number, w: number, y0: number, y1: number, rise: number): Hole => ({t, w, y0, y1, rise, pointed: true, seg: 8});

export function buildRansdorpChurch(_w: number, _d: number, tools: BuildingTools) {
  const {wall, sheet, b, at: xy} = turned(deepFoot(tools), source.anchorRD, [128195.921, 489522.854], -16.9);
  const lid = (y: number, c: Col, ...p: P2[]) => deck(b, p.map(q => xy(...q)), y, c);

  // ==== Tower
  const W = wall([0, 8.8], [0, -1.5]), S = wall([0, -1.5], [10.3, -1.5]), E = wall([10.3, -1.5], [10.3, 8.8]), N = wall([10.3, 8.8], [0, 8.8]), mid = 5.15;
  /** Tall blind arch: brick at its back, stone tracery of `n` pointed lights, sometimes a slit at the foot. */
  const blind = (f: Front, h: Hole, n: number, slit = false, depth = 0.4) => {
    const cut: Hole[] = slit ? [opening(h.t - 0.12, h.t + 0.12, h.y0 + 0.3, h.y0 + 1.7)] : [], w = (h.w - 0.3) / n, spring = h.y1 - (h.rise ?? 0);
    f.wall(outline(h), cut, C.brick, -depth, 0.2); for (const c of cut) f.blind(c, C.dark, 0.2, -depth);
    for (let k = 0; k < n; k++) f.surround(point(h.t - h.w / 2 + 0.15 + (k + 0.5) * w, w - 0.2, h.y0, spring + 0.35, w * 0.62), C.stone, 0.09, 0.16, -depth);
  };
  const portal = point(5.4, 3.7, 0.9, 12.4, 2.6), arches = (f: Front, side: number[]) => { const hs = side.map(s => point(mid + s * 2.55, s ? 1.5 : 2.1, LOW + 0.25, 20.9, s ? 1.2 : 1.6)); f.wall(rect(0, f.len, LOW, GAL), hs, C.brick, 0, 0.4); hs.forEach((h, i) => blind(f, h, side[i] ? 2 : 3, !side[i])); };
  W.wall(rect(0, W.len, 0, LOW), [portal], C.brick, 0, 0.75);
  for (const f of [S, N]) f.wall(rect(0, f.len, 0, LOW), [], C.brick);
  E.patch(0, E.len, 0, LOW, 0, C.brick); arches(W, [-1, 0, 1]); arches(S, [-1, 0, 1]); arches(N, [0, 1]); arches(E, [-1, 0, 1]);
  for (const f of [W, S, N]) { f.box(0, f.len, LOW - 0.12, LOW + 0.14, 0, 0.12, C.stone); }
  for (const [f, a, z] of [[S, 1.5, 8.8], [N, 3.7, 8.7], [W, 1.5, 3.1], [W, 7.6, 8.8]] as const) f.box(a, z, 2.2, 2.42, 0, 0.1, C.stone);
  // The west portal: a door and a tall window at the back of one deep arch, its edge striped with stone.
  const gate = point(5.4, 1.85, 1.3, 4.2, 1.15), light = point(5.4, 2, 5.5, 11.2, 1.6);
  W.wall(outline(portal), [gate, light], C.brick, -0.75, 0.3); W.blind(gate, C.gate, 0.25, -0.75); W.surround(gate, C.stone, 0.22, 0.14, -0.75);
  for (let k = -3; k <= 3; k++) W.box(5.4 + k * 0.25 - 0.03, 5.4 + k * 0.25 + 0.03, 1.4, 3.3, -1, -0.95, C.dark);
  W.tris([[4.85, 4.62, -0.6], [5.95, 4.62, -0.6], [5.4, 5.35, -0.6]], C.stone); W.box(5.32, 5.48, 5.2, 5.75, -0.75, -0.58, C.stone);
  W.glaze(light, {frame: C.lead, glass: C.glass, depth: 0.12, lights: 4, transoms: [6.9, 8.3, 9.5], bar: 0.045, rail: true}, -0.75); W.box(4.25, 6.55, 5.34, 5.5, -0.75, -0.55, C.stone);
  W.surround(portal, C.stone, 0.16, 0.07); for (let y = 2.8; y < 9.8; y += 0.95) for (const s of [-1, 1]) W.box(5.4 + s * 2.16 - 0.16, 5.4 + s * 2.16 + 0.16, y, y + 0.32, 0, 0.06, C.stone);
  [[1.9, 0.42], [1.35, 0.84], [0.8, 1.26]].forEach(([o, y], k) => solidBox(W, 3.3 - k * 0.02, 7.5 + k * 0.02, 0, y, k ? -0.74 : -0.7, o, C.stone));

  /** Corner buttress: two steps with sloping stone caps, a slim pier up to the gallery with a point, and stone blocks on its edges. */
  const buttress = (f: Front, t0: number, t1: number, d: number, tall = true) => {
    const cap = (y: number, o0: number, o1: number, h: number, a = t0, z = t1) => { f.quad([a - 0.05, y, o1], [z + 0.05, y, o1], [z + 0.05, y + h, o0], [a - 0.05, y + h, o0], C.stone); for (const [t, s] of [[a - 0.05, 0], [z + 0.05, 1]]) f.tris(s ? [[t, y, o1], [t, y, o0], [t, y + h, o0]] : [[t, y, o0], [t, y, o1], [t, y + h, o0]], C.stone); };
    solidBox(f, t0, t1, 0, 5.7, -0.2, d, C.brick); cap(5.7, d - 0.2, d + 0.06, 0.28); solidBox(f, t0 + 0.03, t1 - 0.03, 5.7, LOW, -0.2, d - 0.18, C.brick); cap(LOW, 0, d - 0.12, 1.15);
    for (let y = 0.9, k = 0; y < LOW - 0.6; y += 0.78, k++) { const o = (y < 5.4 ? d : d - 0.18), w = k % 2 ? 0.2 : 0.34; if (y > 5.2 && y < 6.1) continue; for (const [a, z] of [[t0 - 0.05, t0 + w], [t1 - w, t1 + 0.05]]) f.box(a, z, y, y + 0.28, o - 0.55 + w, o + 0.05, C.stone); }
    f.box(t0 - 0.04, t1 + 0.04, 2.2, 2.42, d - 0.05, d + 0.08, C.stone);
    if (!tall) return; const m = (t0 + t1) / 2, r = 0.36;
    solidBox(f, m - r, m + r, LOW, 20.2, -0.2, d * 0.5, C.brick); for (const y of [14.9, 16.2, 17.5, 18.8]) f.box(m - r - 0.05, m + r + 0.05, y, y + 0.24, 0, d * 0.5 + 0.05, C.stone);
    const o = d * 0.5; f.box(m - r - 0.08, m + r + 0.08, 20.1, 20.35, 0, o + 0.08, C.stone); for (const q of [[[m - r, 20.35, o], [m + r, 20.35, o]], [[m + r, 20.35, o], [m + r, 20.35, 0]], [[m - r, 20.35, 0], [m - r, 20.35, o]]] as [number, number, number][][]) f.tris([q[0], q[1], [m, 22, 0.12]], C.stone);
  };
  buttress(W, 0.11, 1.52, 0.98); buttress(W, 8.8, 10.17, 1.12); buttress(S, 0.12, 1.52, 1.05); buttress(S, 8.81, 10.3, 1.05); buttress(E, 0.04, 1.53, 1.06); buttress(E, 8.9, 10.19, 1.1); buttress(N, 8.68, 10.07, 1.06);
  // Stair turret on the north side, up past the gallery under a sloping cap.
  const stair: P2[] = [[10.35, 7.9], [10.35, 9.86], [7.5, 9.86], [6.61, 8.85], [6.61, 7.9]], high = [25.4, 25.4, 27.2, 27.8, 27.8];
  stair.slice(0, -1).forEach((p, i) => { const f = wall(p, stair[i + 1]), slits = i === 1 ? [6.3, 16.6, 20.4].map(y => opening(1.7, 1.95, y, y + 0.75)) : []; f.wall([[0, 0], [f.len, 0], [f.len, high[i + 1]], [0, high[i]]], slits, C.brick, 0, 0.2); slits.forEach(s => f.blind(s, C.dark, 0.2)); if (i === 1 || i === 2) { f.box(0, f.len, 5.7, 5.92, 0, 0.1, C.stone); f.box(0, f.len, 2.2, 2.42, 0, 0.1, C.stone); f.box(0, f.len, LOW - 0.12, LOW + 0.14, 0, 0.1, C.stone); } });
  wall([6.61, 7.9], [10.35, 7.9]).face([[0, 0], [3.74, 0], [3.74, 25.4], [0, 27.8]], [], 0, C.brick);
  sheet(stair.map(([u, v], i): [number, number, number] => [u + (i < 2 ? 0.08 : i > 2 ? -0.08 : 0), v + (i === 1 || i === 2 ? 0.08 : 0), high[i] + 0.12]), C.stone, 0.16);

  // Gallery: a moulded stone floor, a balustrade with pinnacles, and a round turret on each corner.
  lid(GAL, C.lead, [0, -1.5], [10.3, -1.5], [10.3, 8.8], [0, 8.8]);
  for (const f of [W, S, E, N]) {
    const a = f === N ? 3.7 : 0.5, z = f.len - 0.5; f.dentils(a, z, GAL - 0.42, GAL - 0.18, 0.42, 0.5, 0.18, C.stone); solidBox(f, a, z, GAL - 0.18, GAL + 0.12, -0.35, 0.32, C.stone); solidBox(f, a, z, RAIL - 0.2, RAIL, -0.02, 0.26, C.stone);
    const n = Math.round((z - a) / 0.42); for (let k = 0; k <= n; k++) { const t = a + 0.08 + (z - a - 0.16) * k / n; f.box(t - 0.07, t + 0.07, GAL + 0.12, RAIL - 0.2, 0.05, 0.19, C.stone); }
    for (const t of [3.45, 6.85]) if (t > a) { solidBox(f, t - 0.15, t + 0.15, GAL - 0.5, RAIL + 0.15, 0, 0.45, C.stone); for (const s of [[[t - 0.15, 0.45], [t + 0.15, 0.45]], [[t + 0.15, 0.45], [t + 0.15, 0.1]], [[t + 0.15, 0.1], [t - 0.15, 0.1]], [[t - 0.15, 0.1], [t - 0.15, 0.45]]]) f.tris([[s[0][0], RAIL + 0.15, s[0][1]], [s[1][0], RAIL + 0.15, s[1][1]], [t, RAIL + 0.95, 0.27]], C.stone); }
  }
  for (const [u, v] of [[0, -1.5], [10.3, -1.5], [0, 8.8]] as P2[]) {
    const f = wall([u, v], [u + 1, v]); f.put(new T.CylinderGeometry(0.72, 0.5, 2.6, 8, 1, true).translate(0, 21.6, 0), C.stone); f.put(new T.CylinderGeometry(0.86, 0.86, 0.3, 8).translate(0, 22.95, 0), C.stone); f.put(new T.ConeGeometry(0.78, 1.9, 8, 1).translate(0, 24.05, 0), C.stone);
  }
  // The belfry, set back behind the gallery.
  const u0 = 0.7, u1 = 9.6, v0 = -0.5, v1 = 8, belfry: [Front, number[]][] = [[wall([u0, v1], [u0, v0]), [-1, 1]], [wall([u0, v0], [u1, v0]), [-1]], [wall([u1, v0], [u1, v1]), [-1, 1]], [wall([u1, v1], [u0, v1]), [1]]];
  for (const [f, side] of belfry) {
    const m = f.len / 2, big = point(m, 2.6, 23.7, 31, 1.75), small = side.map(s => point(m + s * 2.6, 1.45, 23.7, 30.9, 1.15)), slit = side.length < 2 && f === belfry[1][0] ? [opening(m + 3.1, m + 3.32, 27.3, 28.1)] : [], open = point(m, 1.6, 23.9, 30, 1.2);
    f.wall(rect(0, f.len, GAL, 32.2), [big, ...small, ...slit], C.brick, 0, 0.5); small.forEach(h => blind(f, h, 2, false, 0.5)); slit.forEach(h => f.blind(h, C.dark, 0.2));
    f.wall(outline(big), [open], C.brick, -0.5, 0.35); f.glaze(open, {frame: C.lead, glass: C.dark, depth: 0.12, lights: 3, transoms: [27.6], bar: 0.07, rail: true}, -0.5); f.surround(big, C.stone, 0.12, 0.05);
    // open clock: a ring of white numerals before the dark window
    const ring = (r: number): P2[] => Array.from({length: 20}, (_, k) => [m + r * Math.cos(k * Math.PI / 10), 25.75 + r * Math.sin(k * Math.PI / 10)]);
    f.slab(ring(1.02), -0.5, -0.36, C.white, [ring(0.8)]); f.box(m - 0.05, m + 0.05, 25.75, 26.6, -0.4, -0.36, C.white); f.slab([[m, 25.7], [m + 0.5, 26.1], [m + 0.45, 26.18], [m - 0.04, 25.8]], -0.4, -0.36, C.white);
    const edge = [0, ...[...small, big].map((h): [number, number] => [h.t - h.w / 2, h.t + h.w / 2]).sort((p, q) => p[0] - q[0]).flat(), f.len]; for (let i = 0; i < edge.length; i += 2) for (const y of [24.9, 26, 27.1, 28.6]) { const p = edge[i] + (i ? 0.2 : 0), q = edge[i + 1] - (i + 2 < edge.length ? 0.2 : 0), cut = slit[0]; if (q - p > 0.25 && !(cut && y > 26.8 && y < 28.2 && cut.t > p && cut.t < q)) f.box(p, q, y, y + 0.16, 0, 0.05, C.stone); }
    f.corbelArches(0, f.len, 32.2, 33, 0.68, C.brick, null, 0.16); f.patch(0, f.len, 32.2, 33, 0, C.brick); solidBox(f, -0.16, f.len + 0.16, 33, TOP - 0.18, -0.35, 0.16, C.brick); solidBox(f, -0.24, f.len + 0.24, TOP - 0.18, TOP, -0.42, 0.24, C.stone);
  }
  lid(33.1, C.lead, [u0, v0], [u1, v0], [u1, v1], [u0, v1]);

  // ==== The church: four arched windows on each side between buttresses, a tiled roof, and a lower-fronted link to the tower
  const R = 16.75, mv = 3.67, eave = 8.9, bays = [15.95, 20.35, 24.35, 28.85], piers: [number, number][] = [[17.84, 18.77], [21.93, 22.81], [25.89, 26.77]];
  const sides: [Front, (u: number) => number][] = [[wall([30.95, 9.4], [14.03, 9.4]), u => 30.95 - u], [wall([14.03, -2], [30.95, -2]), u => u - 14.03]];
  const pane = (f: Front, h: Hole) => { f.glaze(h, {frame: C.white, glass: C.glass, depth: 0.2, lights: 4, transoms: [1, 2, 3, 4, 5].map(k => h.y0 + (h.y1 - h.w / 2 - h.y0) * k / 5), bar: 0.07, rail: true}); f.box(h.t - h.w / 2 - 0.1, h.t + h.w / 2 + 0.1, h.y0 - 0.12, h.y0 - 0.02, 0, 0.1, C.white); };
  for (const [f, t] of sides) {
    const [u0f, u1f] = [t(30.95), t(14.03)].sort((x, y) => x - y).map((x, i) => x + (i ? -1 : 1) * (Math.abs(x - t(30.95)) < 0.1 ? 0.45 : 0.05));
    const hs = bays.map(u => round(t(u), 1.6, 4.35, 8.2)); f.wall(rect(0, f.len, 0, eave), hs, C.nave, 0, 0.2); hs.forEach(h => pane(f, h));
    solidBox(f, u0f, u1f, eave - 0.32, eave - 0.05, -0.1, 0.4, C.white); f.dentils(0.3, f.len - 0.3, eave - 0.46, eave - 0.32, 0.9, 0.15, 0.3, C.stone);
    for (const p of piers) { const [a, z] = p.map(t).sort((x, y) => x - y); solidBox(f, a, z, 0, 2.5, -0.1, 0.92, C.nave); solidBox(f, a + 0.02, z - 0.02, 2.5, 7.9, -0.1, 0.42, C.nave); f.quad([a, 2.5, 0.92], [z, 2.5, 0.92], [z, 3.5, 0.42], [a, 3.5, 0.42], C.nave); for (const [s, r] of [[a, 0], [z, 1]]) f.tris(r ? [[s, 2.5, 0.92], [s, 2.5, 0.42], [s, 3.5, 0.42]] : [[s, 2.5, 0.42], [s, 2.5, 0.92], [s, 3.5, 0.42]], C.nave); f.quad([a - 0.03, 7.9, 0.5], [z + 0.03, 7.9, 0.5], [z + 0.03, 8.35, 0], [a - 0.03, 8.35, 0], C.stone); }
  }
  sheet([[14, 9.85, eave], [30.7, 9.85, eave], [30.7, mv, R], [14, mv, R]], C.tile, 0.14); sheet([[30.7, -2.45, eave], [14, -2.45, eave], [14, mv, R], [30.7, mv, R]], C.tile, 0.14);
  const gable: P2[] = [[0, 0], [11.4, 0], [11.4, eave + 0.2], [5.7, R + 0.35], [0, eave + 0.2]], back = wall([14.05, 9.4], [14.05, -2]); back.face([[0, 0], [11.4, 0], [11.4, eave - 0.2], [5.73, R - 0.25], [0, eave - 0.2]], [], 0, C.nave);
  const east = wall([30.95, -2], [30.95, 9.4]), tall = [1.45, 9.95].map(t => round(t, 1.6, 4.35, 8.2)); east.wall(gable, tall, C.nave, 0, 0.2); tall.forEach(h => pane(east, h)); east.rim(gable, -0.32, 0, C.nave); wall([30.63, 9.4], [30.63, -2]).face([[0, eave - 0.6], [11.4, eave - 0.6], [11.4, eave + 0.2], [5.7, R + 0.35], [0, eave + 0.2]], [], 0, C.nave);
  for (const [p, q] of [[[-0.12, eave + 0.1], [5.7, R + 0.3]], [[5.7, R + 0.3], [11.52, eave + 0.1]]] as [P2, P2][]) east.prism([p, q, [q[0], q[1] + 0.2], [p[0], p[1] + 0.2]], -0.38, 0.08, C.stone);
  solidBox(east, 5.4, 6, R + 0.3, R + 1, -0.42, 0.12, C.stone);
  for (const [a, z] of [[3.14, 3.98], [7.39, 8.26]]) { solidBox(east, a, z, 0, 2.4, -0.1, 0.9, C.nave); solidBox(east, a + 0.02, z - 0.02, 2.4, 10, -0.1, 0.5, C.nave); east.quad([a, 2.4, 0.9], [z, 2.4, 0.9], [z, 2.9, 0.5], [a, 2.9, 0.5], C.stone); east.quad([a - 0.03, 10, 0.55], [z + 0.03, 10, 0.55], [z + 0.03, 10.6, 0], [a - 0.03, 10.6, 0], C.stone); }
  // East porch with its yellow-brown double door under a fanlight
  const porch = wall([32.8, 2.52], [32.8, 4.69]), door = opening(0.22, 1.95, 0.95, 3.05), fan: Hole = {t: 1.085, w: 1.73, y0: 3.12, y1: 3.95, rise: 0.8};
  porch.wall([[0, 0], [2.17, 0], [2.17, 4.2], [1.085, 5.1], [0, 4.2]], [door, fan], C.nave, 0, 0.25); porch.blind(door, C.door, 0.18); porch.box(1.06, 1.11, 0.95, 3.05, -0.18, -0.13, C.dark); porch.glaze(fan, {frame: C.white, glass: C.glass, depth: 0.18, lights: 6, bar: 0.05, rail: true});
  wall([30.95, 2.52], [32.8, 2.52]).patch(0, 1.85, 0, 4.2, 0, C.nave); wall([32.8, 4.69], [30.95, 4.69]).patch(0, 1.85, 0, 4.2, 0, C.nave);
  sheet([[30.95, 2.4, 4.2], [32.95, 2.4, 4.2], [32.95, 3.605, 5.2], [30.95, 3.605, 5.2]], C.tile, 0.08); sheet([[32.95, 4.81, 4.2], [30.95, 4.81, 4.2], [30.95, 3.605, 5.2], [32.95, 3.605, 5.2]], C.tile, 0.08);
  for (const t of [1.75, 9.65]) east.box(t - 0.27, t + 0.27, 2.6, 2.95, 0, 0.05, C.white);
  // Link
  const ln = wall([14.03, 7.41], [10.3, 7.41]), ls = wall([10.3, 0.03], [14.03, 0.03]), way = opening(1.05, 2.05, 0.95, 3.4), over: Hole = {t: 1.55, w: 1, y0: 3.75, y1: 4.3, rise: 0.5}, lamp = round(1.6, 1.35, 5.5, 8.2), lamp2 = round(2.4, 1.35, 5.5, 8.2), LE = 11.1;
  ln.wall(rect(0, ln.len, 0, LE), [way, over, lamp], C.nave, 0, 0.2); ln.blind(way, C.door, 0.16); ln.glaze(over, {frame: C.white, glass: C.glass, depth: 0.16, lights: 2, bar: 0.05, rail: true}); solidBox(ln, 0.65, 2.45, 3.45, 3.62, -0.05, 0.5, C.white); pane(ln, lamp);
  ls.wall(rect(0, ls.len, 0, LE), [lamp2], C.nave, 0, 0.2); pane(ls, lamp2); for (const f of [ln, ls]) solidBox(f, f === ln ? 0 : 1.1, f === ln ? 2.6 : f.len, LE - 0.2, LE + 0.08, -0.1, 0.35, C.white);
  const k = (R - eave) / (9.85 - mv), hang = (v: number) => R - Math.abs(v - mv) * k; sheet([[10.3, 7.85, hang(7.85)], [14.05, 7.85, hang(7.85)], [14.05, mv, R], [10.3, mv, R]], C.tile, 0.14); sheet([[14.05, -0.45, hang(-0.45)], [10.3, -0.45, hang(-0.45)], [10.3, mv, R], [14.05, mv, R]], C.tile, 0.14);
  solidBox(wall([17.4, mv - 0.3], [18, mv - 0.3]), 0, 0.6, R - 0.5, R + 0.9, -0.6, 0, C.nave); solidBox(wall([17.4, mv - 0.3], [18, mv - 0.3]), -0.06, 0.66, R + 0.9, R + 1.02, -0.66, 0.06, C.stone);
}
