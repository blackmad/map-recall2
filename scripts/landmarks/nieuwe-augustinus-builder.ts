import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {deepFoot, turned} from './flat-block-kit';
import {deck, opening, outline, rect, solidBox, type Col, type Front, type Hole, type P2} from './masonry-front-kit';
import source from './nieuwe-augustinus-footprints.json';

/**
 * De Nieuwe Augustinus (1934), a brown brick village church under one wide tiled roof, with its presbytery beside it. The middle of the street
 * front rises through a low flat-roofed porch with a round star window over a pointed portal. Street front, north side and west gable are measured
 * on panoramas of 2020 and 2025 laid flat, plan on the register, roofs on the national height scan. The sides towards the yard are on no street
 * photo: the church repeats its north side there and the presbytery its street windows.
 *
 * Axes: `u` southwards along the street front (to the left as seen from the street), `v` out of that front; y = 0 is the pavement (1.15 m above NAP).
 */
const C = {brick: 'brick', foot: 'greyBrick', stone: 'stone', white: 'white', board: 'concrete', glass: 'glass', dark: 'dark', tile: 'slate', door: 'bronze', iron: 'ochre'} as const;
const N0 = 1, N1 = 22.7, V = -4.2, W = -25.2, MID = 11.85, EAVE = 5.9, RIDGE = 12.4, SLOPE = (RIDGE - EAVE) / (MID - N0), LOW = 4;
const point = (t: number, w: number, y0: number, y1: number, rise = w * 0.85, seg = 5): Hole => ({t, w, y0, y1, rise, pointed: true, seg});

export function buildNieuweAugustinus(_w: number, _d: number, tools: BuildingTools) {
  const {b, at, wall, sheet} = turned(deepFoot(tools), source.anchorRD, [122524.88, 490306.33], 75.3);
  const foot = (f: Front, a = 0, z = f.len) => f.box(a, z, 0, 0.6, 0, 0.05, C.foot);
  /** A small pointed window with a white frame and two bars. */
  const lancet = (f: Front, h: Hole) => { f.glaze(h, {frame: C.white, glass: C.glass, depth: 0.12, lights: 1, transoms: [h.y0 + (h.y1 - h.y0) * 0.33, h.y0 + (h.y1 - h.y0) * 0.6], bar: 0.06, rail: true}); f.box(h.t - h.w / 2 - 0.06, h.t + h.w / 2 + 0.06, h.y0 - 0.1, h.y0 + 0.06, -0.05, 0.06, C.stone); };
  const pane = (f: Front, h: Hole, lights: number, transom = true) => { f.glaze(h, {frame: C.white, glass: C.glass, depth: 0.12, lights, transoms: transom ? [h.y0 + (h.y1 - h.y0) * 0.5] : [], bar: 0.09, rail: true}); f.box(h.t - h.w / 2 - 0.06, h.t + h.w / 2 + 0.06, h.y0 - 0.1, h.y0 + 0.06, -0.05, 0.08, C.board); };
  /** White board under the tiles of a gable, from one point to the other. */
  const rake = (f: Front, a: P2, z: P2, o = 0.1) => { const p = a[0] < z[0] ? [a, z] : [z, a]; f.prism([[p[0][0], p[0][1] - 0.46], [p[1][0], p[1][1] - 0.46], [p[1][0], p[1][1] - 0.17], [p[0][0], p[0][1] - 0.17]], -0.05, o, C.board); };
  const P = (u: number, v: number, y: number) => [u, v, y] as [number, number, number], flat = (r: P2[], y: number) => deck(b, r.map(p => at(...p)), y, C.dark);

  // ==== Street front: the raised middle and the low porch on both sides of it
  {
    const G0 = 7.15, G1 = 16.6, f = wall([N1, 0], [0, 0]), t = (u: number) => N1 - u, m = t(12.1), a = t(G1), z = t(G0), yG = (x: number) => RIDGE - SLOPE * Math.abs(t(x) - MID), portal = point(m, 3.85, 0.42, 3.75, 2.05, 12);
    const eyes = [21.1, 19.35, 17.55, 15.75, 8.55, 6.75, 5, 3.2, 1.5].map(u => point(t(u), 0.5, 1.6, 2.95)), ring = Array.from({length: 24}, (_, k): P2 => [m + 1.22 * Math.sin(k * Math.PI / 12), 7.8 + 1.22 * Math.cos(k * Math.PI / 12)]);
    f.face([[0, 0], [f.len, 0], [f.len, LOW], [z, LOW], [z, yG(z)], [t(MID), RIDGE], [a, yG(a)], [a, LOW], [0, LOW]], [...[...eyes, portal].map(h => outline(h)), ring], 0, C.brick); for (const h of eyes) { f.rim(outline(h), -0.14, 0, C.brick, true); lancet(f, h); }
    // the portal: a deep pointed niche with iron gates, on three steps
    f.rim(outline(portal), -0.9, 0, C.brick, true); f.blind(portal, C.glass, 0.9); for (let k = 0; k < 13; k++) { const x = m - 1.8 + k * 0.3, top = 0.42 + 1.28 + 2.05 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(x - m) / 1.925, 1.6))); f.box(x - 0.025, x + 0.025, 0.42, top - 0.06, -0.5, -0.44, C.iron); }
    for (const y of [0.5, 1.5, 2.35]) f.box(m - 1.88, m + 1.88, y, y + 0.07, -0.5, -0.42, C.iron); for (const k of [-0.95, 0, 0.95]) f.box(m + k - 0.06, m + k + 0.06, 0.42, 2.4, -0.52, -0.4, C.iron);
    [[0.42, 0], [0.28, 0.32], [0.14, 0.64]].forEach(([y, o]) => solidBox(f, m - 2.2 - o * 0.4, m + 2.2 + o * 0.4, 0, y, -0.04, o + 0.12, C.stone));
    foot(f, 0, m - 2.6); foot(f, m + 2.6);
    // star window
    f.rim(ring, -0.3, 0, C.stone, true); f.face(ring, [], -0.3, C.glass); f.face(Array.from({length: 24}, (_, k): P2 => [m + 1.36 * Math.sin(k * Math.PI / 12), 7.8 + 1.36 * Math.cos(k * Math.PI / 12)]), [ring], 0.05, C.stone);
    for (const s of [0, 1]) for (let k = 0; k < 3; k++) { const q = (j: number): P2 => [m + 1.2 * Math.sin((j * 2 / 3 + s / 3) * Math.PI), 7.8 + 1.2 * Math.cos((j * 2 / 3 + s / 3) * Math.PI)], [p, r] = [q(k), q(k + 1)], g = new T.BoxGeometry(Math.hypot(r[0] - p[0], r[1] - p[1]), 0.13, 0.08); f.put(g.rotateZ(Math.atan2(r[1] - p[1], r[0] - p[0])).translate((p[0] + r[0]) / 2, (p[1] + r[1]) / 2, s ? -0.1 : -0.2), C.stone); }
    rake(f, [a - 0.3, yG(a - 0.3)], [t(MID), RIDGE]); rake(f, [t(MID), RIDGE], [z + 0.3, yG(z + 0.3)]);
    f.box(t(MID) - 0.22, t(MID) + 0.22, RIDGE - 0.55, RIDGE + 0.55, -0.02, 0.24, C.stone); f.box(t(MID) - 0.5, t(MID) + 0.5, RIDGE - 0.02, RIDGE + 0.26, 0.0, 0.2, C.stone);
    for (const [u, w] of [[G1, wall([G1, V], [G1, 0])], [G0, wall([G0, 0], [G0, V])]] as [number, Front][]) { w.wall(rect(0, w.len, LOW - 0.4, yG(t(u))), [], C.brick); w.box(0, w.len, yG(t(u)) - 0.42, yG(t(u)) - 0.2, -0.02, 0.32, C.dark); }
    for (const [x0, x1] of [[0, a], [z, f.len]]) f.box(x0, x1, LOW - 0.12, LOW + 0.08, -0.25, 0.07, C.stone);
    // the slanted corner at the north end
    const ends: [P2, P2, number[]][] = [[[0, 0], [-1.9, -1], [1.05]], [[-1.9, -1], [-1.8, -3.1], [1.05]], [[-1.8, -3.1], [-0.1, V], []]]; for (const [p, r, w] of ends) { const e = wall(p, r), h = w.map(x => point(x, 0.5, 1.6, 2.95)); e.wall(rect(0, e.len, 0, LOW), h, C.brick, 0, 0.14); h.forEach(k => lancet(e, k)); foot(e); e.box(0, e.len, LOW - 0.12, LOW + 0.08, -0.25, 0.07, C.stone); }
    const e = wall([-0.1, V], [N0, V]); e.wall(rect(0, e.len, 0, LOW), [], C.brick); e.box(0, e.len, LOW - 0.12, LOW + 0.08, -0.25, 0.07, C.stone);
    flat([[N1, 0], [G1, 0], [G1, V], [N1, V]], LOW - 0.15); flat([[G0, 0], [0, 0], [-1.9, -1], [-1.8, -3.1], [-0.1, V], [G0, V]], LOW - 0.15);
    const YE = RIDGE - SLOPE * (MID - 6.75); sheet([P(6.75, 0.18, YE), P(MID, 0.18, RIDGE), P(MID, V, RIDGE), P(6.75, V, YE)], C.tile, 0.1); sheet([P(17, 0.18, YE), P(MID, 0.18, RIDGE), P(MID, V, RIDGE), P(17, V, YE)], C.tile, 0.1);
  }

  // ==== Church: one roof, brick piers, rows of six pointed windows
  for (const north of [true, false]) {
    const f = north ? wall([N0, V], [N0, W]) : wall([N1, W], [N1, V]), L = f.len, t = (v: number) => north ? V - v : v - W, bays = [-7.65, -14.5, -21.5].flatMap(v => [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5].map(k => point(t(v) + k * 0.93, 0.7, 2.7, 4.55)));
    f.wall(rect(0, L, 0, EAVE), bays, C.brick, 0, 0.14); bays.forEach(h => lancet(f, h)); foot(f);
    for (const v of [-11, -18, W + 0.2]) { f.run([[-0.02, 0], [0.98, 0], [0.98, 4.9], [0, 5.5]], t(v) - 0.2, t(v) + 0.2, C.brick); }
    f.box(-0.05, L + 0.05, EAVE - 0.38, EAVE - 0.06, -0.02, 0.42, C.dark);
    const u = north ? N0 - 0.5 : N1 + 0.5, y = EAVE - 0.5 * SLOPE; sheet([P(u, V + 0.18, y), P(north ? 6.75 : 17, V + 0.18, RIDGE - SLOPE * (MID - 6.75)), P(north ? 6.75 : 17, V, RIDGE - SLOPE * (MID - 6.75)), P(MID, V, RIDGE), P(MID, W - 0.2, RIDGE), P(u, W - 0.2, y)], C.tile, 0.12);
  }
  for (const west of [true, false]) {
    const f = west ? wall([N0, W], [N1, W]) : wall([N1, V], [N0, V]), L = f.len, m = west ? MID - N0 : N1 - MID, y = (x: number) => EAVE + SLOPE * (west ? Math.min(x, L - x) : Math.min(x, L - x)), eye: Hole[] = west ? [opening(17, 17.9, 5.4, 6.3)] : [];
    f.wall([[0, 0], [L, 0], [L, EAVE], [m, RIDGE], [0, EAVE]], eye, C.brick, 0, 0.14); rake(f, [-0.45, y(-0.45)], [m, RIDGE]); rake(f, [m, RIDGE], [L + 0.45, y(L + 0.45)]);
    if (west) { f.surround(eye[0], C.stone, 0.14, 0.05); f.glaze(eye[0], {frame: C.white, glass: C.glass, depth: 0.12, lights: 1, bar: 0.08, rail: true}); for (const x of [m - 2.6, m + 2.6]) f.box(x - 0.16, x + 0.16, 6.5, y(x) - 0.5, -0.02, 0.09, C.dark); foot(f, 17.2); foot(f, 0, 4.9); }
  }

  // ==== Low chapel at the west end, the yard wall and the bell
  {
    const a = 6, z = 18.1, e = 4.1, m = (a + z) / 2, r = 7.45, E1 = -32.25, k = (r - e) / (m - a), f = wall([a, E1], [z, E1]), hs = [1.5, 2.85, 8.95, 10.35].map(x => point(x, 0.62, 1.5, 3));
    f.wall([[0, 0], [f.len, 0], [f.len, e], [m - a, r], [0, e]], hs, C.brick, 0, 0.14); hs.forEach(h => lancet(f, h)); foot(f); rake(f, [-0.4, e - 0.4 * k], [m - a, r]); rake(f, [m - a, r], [f.len + 0.4, e - 0.4 * k]);
    for (const s of [true, false]) { const g = s ? wall([a, W], [a, E1]) : wall([z, E1], [z, W]); g.wall(rect(0, g.len, 0, e), [], C.brick); foot(g); g.box(0, g.len, e - 0.36, e - 0.08, -0.02, 0.36, C.dark); const u = s ? a - 0.45 : z + 0.45, y = e - 0.45 * k; sheet([P(u, W, y), P(m, W, r), P(m, E1 - 0.2, r), P(u, E1 - 0.2, y)], C.tile, 0.1); }
    const y = wall([z, -28.25], [23.9, -28.25]), door = opening(3.1, 4.2, 0.1, 2.7); y.wall(rect(0, y.len, 0, 3.3), [door], C.brick, 0, 0.14); y.blind(door, C.white, 0.1); solidBox(y, 0, y.len, 3.25, 3.4, -0.4, 0.06, C.stone);
    const q = wall([23.9, -28.25], [23.9, -24.6]); q.wall(rect(0, q.len, 0, 3.3), [], C.brick); solidBox(q, 0, q.len, 3.25, 3.4, -0.35, 0.06, C.stone); for (const [p, s] of [[[z, -27.9], [23.55, -27.9]], [[23.55, -27.9], [23.55, -24.6]]] as [P2, P2][]) { const i = wall(s, p); i.wall(rect(0, i.len, 0, 3.3), [], C.brick); }
    // bell turret on the corner: a slab of brick with an arched hole and the bell in it
    const T0 = wall([22.75, -25.35], [24.05, -25.35]), hole = outline(point(0.65, 0.66, 5.9, 7.3, 0.55)), body: P2[] = [[0, 0], [1.3, 0], [1.3, 7.7], [0.65, 8.1], [0, 7.7]];
    T0.face(body, [hole], 0, C.brick); T0.rim(body, -0.6, 0, C.brick); T0.rim(hole, -0.6, 0, C.brick, true); wall([24.05, -24.75], [22.75, -24.75]).face(body, [hole], 0, C.brick); const c = at(23.4, -25.05); b.add(new T.CylinderGeometry(0.1, 0.24, 0.42, 10), C.iron, c[0], 6.75, c[1]); T0.box(0.34, 0.96, 6.94, 7, -0.33, -0.27, C.iron);
  }

  // ==== Presbytery and the low link to the church
  {
    const link = wall([29, 0.3], [N1, 0.3]), t = (u: number) => 29 - u, win = opening(t(28.4), t(25.7), 1.3, 3.25), door = opening(t(24.5), t(23.7), 0.35, 2.6);
    link.wall(rect(0, link.len, 0, LOW), [win, door], C.brick, 0, 0.14); pane(link, win, 4); link.blind(door, C.door, 0.1); link.surround(door, C.white, 0.08, 0.05); for (let k = 0; k < 4; k++) link.box(door.t - 0.08, door.t + 0.08, 0.75 + k * 0.42, 1 + k * 0.42, -0.1, -0.05, C.glass); solidBox(link, door.t - 0.6, door.t + 0.6, 0, 0.33, 0.05, 0.7, C.stone); foot(link, 0, door.t - 0.62); foot(link, door.t + 0.62);
    solidBox(link, 0, link.len, LOW - 0.12, LOW + 0.08, -0.25, 0.07, C.stone); const step = wall([N1, 0.3], [N1, 0]); step.wall(rect(0, step.len, 0, LOW), [], C.brick); const back: [P2, P2][] = [[[N1, -6], [27.5, -6]], [[27.5, -6], [27.5, -8.5]], [[27.5, -8.5], [29, -8.5]]]; back.forEach(([p, q]) => { const f = wall(p, q); f.wall(rect(0, f.len, 0, LOW - 0.2), [], C.brick); }); flat([[29, 0.3], [N1, 0.3], [N1, -6], [27.5, -6], [27.5, -8.5], [29, -8.5]], LOW - 0.2);

    const a = 29, z = 44, f0 = 0.6, bk = -10.8, e = 7.1, r = 10.45, m = (f0 + bk) / 2, up = [[36.4, 35], [34, 32.65], [31.6, 30.25]], f = wall([z, f0], [a, f0]), s = (u: number) => z - u;
    const low = up.map(([p, q]) => opening(s(p), s(q), 1.25, 3.3)), high = [...up.map(([p, q]) => opening(s(p), s(q), 4.95, 6.55)), opening(s(38.4), s(37.6), 4.95, 6.55), opening(s(43), s(42.4), 5.1, 6.55), opening(s(40.4), s(39.8), 5.1, 6.55)], french = opening(s(42.05), s(40.7), 4.55, 6.55), porch = opening(s(38.45), s(37.45), 0.5, 3.1);
    f.wall(rect(0, f.len, 0, e), [...low, ...high, french, porch], C.brick, 0, 0.14); low.forEach(h => pane(f, h, 2)); high.forEach(h => pane(f, h, h.w > 1 ? 2 : 1)); f.glaze(french, {frame: C.white, glass: C.glass, depth: 0.12, lights: 2, transoms: [6.1], bar: 0.1, rail: true}); f.glaze(porch, {frame: C.white, glass: C.glass, depth: 0.12, lights: 1, transoms: [2.7], bar: 0.1, rail: true});
    solidBox(f, porch.t - 0.5, porch.t + 1.6, 0, 0.45, 0.06, 1.2, C.foot); foot(f, porch.t + 1.65); f.box(s(38.62), s(38.52), LOW + 0.6, e - 0.3, 0, 0.1, C.dark);
    const y0 = wall([z, 2.2], [38.7, 2.2]), bay = [[43.1, 42.5], [42.2, 40.8], [40.6, 40]].map(([p, q]) => opening(z - p, z - q, 1.2, 3.3)); y0.wall(rect(0, y0.len, 0, 4.55), bay, C.brick, 0, 0.14); bay.forEach((h, i) => pane(y0, h, i === 1 ? 2 : 1)); foot(y0);
    const sides = [wall([z, f0], [z, 2.2]), wall([38.7, 2.2], [38.7, f0])]; sides.forEach(w => { w.wall(rect(0, w.len, 0, 4.55), [], C.brick); foot(w); }); for (const w of [y0, ...sides]) solidBox(w, 0, w.len, 4.5, 4.66, -0.25, 0.07, C.stone); flat([[z, f0], [z, 2.2], [38.7, 2.2], [38.7, f0]], 4.35);
    const rear = wall([a, bk], [z, bk]), hs = [2, 5, 11, 13.2].flatMap(x => [opening(x - 0.6, x + 0.6, 1.25, 3.2), opening(x - 0.6, x + 0.6, 4.95, 6.55)]); rear.wall(rect(0, rear.len, 0, e), hs, C.brick, 0, 0.14); hs.forEach(h => pane(rear, h, 2)); foot(rear); const out = wall([36.1, -11.6], [39.1, -11.6]); solidBox(out, 0, 3, 0, 3, -0.8, 0, C.brick);
    const south = wall([z, bk], [z, f0]), ss = [3, 7.8].map(x => opening(x - 0.55, x + 0.55, 4.95, 6.55)); south.wall(rect(0, south.len, 0, e), ss, C.brick, 0, 0.14); ss.forEach(h => pane(south, h, 2)); foot(south);
    // north end: a gable; south end: a hip
    const north = wall([a, f0], [a, bk]), mid = f0 - m, k = (r - e) / mid, small = opening(3.1, 4.3, 7.35, 8.2); north.wall([[0, 0], [north.len, 0], [north.len, e], [mid, r], [0, e]], [small], C.brick, 0, 0.14); pane(north, small, 1, false); rake(north, [-0.6, e - 0.6 * k], [mid, r]); rake(north, [mid, r], [north.len + 0.6, e - 0.6 * k]);
    const g = 0.75, y = e - g * k, H = 39.2, R0 = P(a - 0.2, m, r), R1 = P(H, m, r); sheet([P(a - 0.2, f0 + g, y), P(z + g, f0 + g, y), R1, R0], C.tile, 0.12); sheet([P(a - 0.2, bk - g, y), P(z + g, bk - g, y), R1, R0], C.tile, 0.12); sheet([P(z + g, f0 + g, y), P(z + g, bk - g, y), R1], C.tile, 0.12);
    for (const w of [f, rear]) w.box(0, w.len, e - 0.62, e - 0.36, -0.02, 0.7, C.board); south.box(0, south.len, e - 0.62, e - 0.36, -0.02, 0.7, C.board);
    const ch = wall([a - 0.75, -6.2], [a - 0.75, -7.1]); solidBox(ch, 0, 0.9, LOW - 0.3, 11.1, -0.75, 0, C.brick); solidBox(ch, -0.06, 0.96, 11.05, 11.2, -0.8, 0.06, C.stone);
  }
}
