import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {deepFoot, turned} from './flat-block-kit';
import {deck, opening, outline, rect, solidBox, type Col, type Front, type Hole, type P2} from './masonry-front-kit';
import source from './sint-josephkerk-footprints.json';

/**
 * Sint-Josephkerk (1952), a listed church of bare concrete panels over low aisles of rubble stone: a high west block with an open gallery and a
 * bell tower on top, a toothed parapet, a concrete portal with a stone cross before the choir, windows of concrete rings and crosses, and an
 * eight-sided baptistery under a tapering cone of round glass lenses. North, west and south sides are measured on panoramas of 2017 to 2025 laid
 * flat, plan on the register, heights on the national height scan. The far side of the choir stands behind flats and repeats the seen side.
 *
 * Axes: `u` eastwards along the nave, `v` northwards, y = 0 is the path round the church (0.8 m above NAP).
 */
const C = {panel: 'concrete', frame: 'stone', mortar: 'sandstone', grey: 'greyBrick', brown: 'brick', glass: 'glass', dark: 'dark', roof: 'pink', door: 'bronze', white: 'white', bar: 'frame', steel: 'ochre'} as const;
const NW = -20, NE = 22.9, H = 7.9, TOP = 14.45, A = 11.75, LOW = 4.6;

export function buildSintJosephkerk(_w: number, _d: number, tools: BuildingTools) {
  const {b, at, wall} = turned(deepFoot(tools), source.anchorRD, [118106, 487396], -3.4);
  const flat = (r: P2[], y: number, c: Col = C.roof) => deck(b, r.map(p => at(...p)), y, c);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  /** Rows of uneven stones on the mortar. */
  const rubble = (f: Front, t0: number, t1: number, y0: number, y1: number, o = 0) => {
    const rows = Math.max(1, Math.round((y1 - y0) / 0.42)), h = (y1 - y0) / rows, cols = Math.max(1, Math.round((t1 - t0) / 0.72)), w = (t1 - t0) / cols;
    const p = Array.from({length: rows + 1}, (_, r) => Array.from({length: cols + 1}, (_, c): P2 => [t0 + c * w + (c && c < cols ? (rnd() - 0.5) * 0.4 : 0), y0 + r * h + (r && r < rows ? (rnd() - 0.5) * 0.24 : 0)]));
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const q = [p[r][c], p[r][c + 1], p[r + 1][c + 1], p[r + 1][c]], m: P2 = [(q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4, (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4];
      const s = q.map(([a, z]): [number, number, number] => [a + Math.sign(m[0] - a) * 0.035, z + Math.sign(m[1] - z) * 0.03, o + 0.046]); f.quad(s[0], s[1], s[2], s[3], rnd() < 0.36 ? C.brown : C.grey);
    }
  };
  /** A mortar panel full of stones round a row of openings of one height. */
  const panel = (f: Front, t0: number, t1: number, y0: number, y1: number, hs: Hole[] = []) => {
    f.wall(rect(t0, t1, y0, y1), hs, C.mortar, 0, 0.2); if (!hs.length) return rubble(f, t0 + 0.02, t1 - 0.02, y0 + 0.02, y1 - 0.02);
    const lo = Math.min(...hs.map(h => h.y0)) - 0.03, hi = Math.max(...hs.map(h => h.y1)) + 0.03, by = [...hs].sort((p, q) => p.t - q.t); if (lo - y0 > 0.2) rubble(f, t0 + 0.02, t1 - 0.02, y0 + 0.02, lo); if (y1 - hi > 0.2) rubble(f, t0 + 0.02, t1 - 0.02, hi, y1 - 0.02);
    [...by, null].forEach((h, i) => { const a = i ? by[i - 1].t + by[i - 1].w / 2 + 0.03 : t0 + 0.02, e = h ? h.t - h.w / 2 - 0.03 : t1 - 0.02; if (e - a > 0.25) rubble(f, a, e, Math.max(lo, y0 + 0.02), Math.min(hi, y1 - 0.02)); });
  };
  /** A low wall: concrete foot, corner posts and beam round a rubble panel. */
  const low = (f: Front, holes: Hole[], top = LOW, post = 0.35, plinth = 0.62, head = 3.15) => {
    if (f.len < 2 * post + 0.5) f.wall(rect(0, f.len, 0, top), holes, C.panel, 0, 0.2);
    else { f.face(rect(0, f.len, 0, top), [rect(post, f.len - post, plinth, head)], 0, C.panel); panel(f, post, f.len - post, plinth, head, holes); }
    solidBox(f, 0, f.len, top - 0.1, top + 0.06, -0.3, 0.07, C.frame);
  };
  /** A pane behind a concrete ring or cross. */
  const cell = (f: Front, h: Hole, ring: boolean) => {
    f.blind(h, C.glass, 0.18); const y = (h.y0 + h.y1) / 2, w = h.w / 2, d = 0.07; if (ring) { f.face(rect(h.t - w, h.t + w, h.y0, h.y1), [Array.from({length: 12}, (_, k): P2 => [h.t + w * 0.82 * Math.cos(k * Math.PI / 6), y + w * 0.82 * Math.sin(k * Math.PI / 6)])], -0.11, C.bar); return; }
    for (const s of [-1, 1]) f.face([[h.t - w, y - s * w - d], [h.t - w, y - s * w + d], [h.t + w, y + s * w + d], [h.t + w, y + s * w - d]].map(([x, k]): P2 => [x, Math.min(h.y1, Math.max(h.y0, k))]), [], -0.11 + s * 0.004, C.bar);
  };
  const pair = (t: number): Hole[] => [opening(t - 0.96, t - 0.08, 2.02, 3.02), opening(t + 0.08, t + 0.96, 2.02, 3.02)];
  const pane = (f: Front, hs: Hole[], lights = 1) => hs.forEach(h => f.glaze(h, {frame: C.dark, glass: C.glass, depth: 0.18, lights, bar: 0.06, rail: true}));
  const steel = (f: Front, h: Hole) => { f.glaze(h, {frame: C.white, glass: C.glass, depth: 0.2, lights: 5, transoms: [1, 2, 3, 4].map(k => h.y0 + k * (h.y1 - h.y0) / 5), bar: 0.05, rail: true}); f.box(h.t - h.w / 2 - 0.1, h.t + h.w / 2 + 0.1, h.y0 - 0.14, h.y0 + 0.05, -0.05, 0.08, C.frame); };
  /** A pair of door leaves with raised blocks. */
  const door = (f: Front, h: Hole, c: Col = C.door) => { f.blind(h, c, 0.16); f.box(h.t - 0.025, h.t + 0.025, h.y0 + 0.03, h.y1 - 0.03, -0.17, -0.12, C.dark); for (const s of [-1, 1]) for (let k = 0; k < 5; k++) { const y = h.y0 + 0.2 + k * (h.y1 - h.y0 - 0.3) / 5; for (const q of [0.27, 0.73]) f.box(h.t + s * h.w / 2 * q - h.w * 0.09, h.t + s * h.w / 2 * q + h.w * 0.09, y, y + (h.y1 - h.y0) * 0.14, -0.17, -0.115, c); } };

  // ==== Nave: seven bays a side, windows and blank panels by turns, teeth on the parapet of the blank ones
  for (const north of [true, false]) {
    const f = north ? wall([NE, H], [NW, H]) : wall([NW, -H], [NE, -H]), t = (u: number) => north ? NE - u : u - NW, wins = [18.95, 7.3, -4.5, -16.2].map(u => opening(t(u) - 1.55, t(u) + 1.55, 8.1, 11.5)), ribs = [16.1, 10.2, 4.3, -1.6, -7.5, -13.4];
    f.wall(rect(0, f.len, LOW, TOP), wins, C.panel, 0, 0.24); wins.forEach(h => steel(f, h));
    for (const u of [...ribs, 22.45, -19.6]) f.box(t(u) - 0.25, t(u) + 0.25, LOW, 13.45, -0.01, 0.13, C.frame); f.box(0, f.len, 13.45, TOP, -0.01, 0.13, C.frame); f.box(0, f.len, LOW, LOW + 0.45, -0.01, 0.1, C.frame);
    solidBox(f, 0, f.len, TOP - 0.02, TOP + 0.1, -0.4, 0.17, C.frame); for (const u of [13.15, 1.35, -10.45]) for (let k = 0; k < 8; k++) { const x = t(u) - 2.45 + k * 0.66; solidBox(f, x, x + 0.34, TOP - 0.22, TOP + 0.28, -0.35, 0.3, C.frame); }
  }
  flat([[NW, -H], [NE, -H], [NE, H], [NW, H]], TOP); wall([NE, -H], [NE, H]).wall(rect(0, 2 * H, LOW, TOP), [], C.panel);

  // ==== Aisles of rubble stone
  const stones = (f: Front) => { f.wall(rect(0, f.len, 0, 0.62), [], C.panel); f.wall(rect(0, f.len, 3.6, 4.05), [], C.panel); panel(f, 0, f.len, 0.62, 3.6); };
  const jut = (f: Front, t0: number, t1: number, gate: boolean) => {
    const g = f.sub([t0, 1.2], [t1, 1.2]), L = g.len, h: Hole[] = gate ? [opening(L / 2 - 1.4, L / 2 + 1.4, 0.24, 3.3)] : [];
    if (gate) { g.wall([[0, 0], [L, 0], [L, 4], [L / 2, 4.25], [0, 4]], h, C.frame, 0, 0.2); door(g, h[0]); [0, 1].forEach(k => solidBox(g, 0.1 - k * 0.15, L - 0.1 + k * 0.15, 0, 0.2 - k * 0.1, 0.02, 0.45 + k * 0.4, C.frame)); } else { stones(g); solidBox(g, -0.05, L + 0.05, 4, 4.12, -1.15, 0.08, C.frame); }
    for (const s of [f.sub([t0, 0], [t0, 1.2]), f.sub([t1, 1.2], [t1, 0])]) { if (gate) s.wall(rect(0, 1.2, 0, 4.02), [], C.frame); else stones(s); }
    if (gate) g.prism([[0, 3.9], [L, 3.9], [L, 4.06], [L / 2, 4.31], [0, 4.06]], -1.18, 0.05, C.frame);
  };
  for (const north of [true, false]) {
    const E = north ? NE : 10.1, W = north ? -18.7 : -20.7, f = north ? wall([E, A], [W, A]) : wall([W, -A], [E, -A]), t = (u: number) => north ? E - u : u - W, us = north ? [16.7, 9.85, 4.7, -2.5, -7.7, -14.7] : [5, -2.5, -7.7, -14.7], hs = us.flatMap(u => pair(t(u)));
    low(f, hs); pane(f, hs); for (const u of north ? [13.5, 1.2, -11.1] : [1.2, -11.1]) jut(f, t(u) - 1.55, t(u) + 1.55, u === 13.5);
    for (const u of north ? [21.6, 15.4, 7.1, -4.8, -16.8] : [7.6, -4.8, -17.5]) { f.box(t(u) - 0.07, t(u) + 0.07, 0.4, LOW - 0.35, 0.05, 0.17, C.steel); f.box(t(u) - 0.13, t(u) + 0.13, LOW - 0.4, LOW - 0.12, 0.03, 0.2, C.steel); }
    flat(north ? [[NW, H], [NE, H], [NE, A], [NW, A]] : [[NW, -H], [NE, -H], [NE, -24.05], [10.1, -24.05], [10.1, -A], [-20.7, -A], [-20.7, -H]], LOW);
  }
  low(wall([NE, H], [NE, A]), []); for (const [p, q] of [[-H, -6.4], [6.4, H]]) wall([NE, p], [NE, q]).wall(rect(0, q - p, 0, LOW), [], C.panel);

  // ==== South wing with the hall
  {
    const a = 10.1, z = NE, s = -24.05, w = wall([a, -A], [a, s]), gate = opening(0.55, 2.35, 0.75, 3.05), win = [4.2, 6.9, 9.9].map(t => opening(t - 0.8, t + 0.8, 1.55, 3)); low(w, [gate, ...win]); pane(w, win, 3); w.blind(gate, C.white, 0.18);
    for (const x of [0.6, 1.4, 1.5, 2.3]) w.box(x - 0.06, x + 0.06, 0.75, 3.05, -0.19, -0.1, C.door); for (const y of [0.81, 2.35, 2.99]) w.box(0.55, 2.35, y - 0.06, y + 0.06, -0.19, -0.1, C.door);
    solidBox(w, 0.2, 9.5, 0, 0.62, -0.02, 1.6, C.frame); const south = wall([a, s], [z, s]), slit = opening(5.6, 7.5, 0.75, 3.05); low(south, [slit]); pane(south, [slit], 3); south.box(6.42, 6.68, 0.75, 3.05, -0.12, 0.1, C.frame); south.box(0.9, 1.04, 0.4, LOW - 0.35, 0.05, 0.17, C.steel); south.box(11.8, 11.94, 0.4, LOW - 0.35, 0.05, 0.17, C.steel);
    const east = wall([z, s], [z, -H]), big = [3, 6, 9, 12].map(t => opening(t - 0.8, t + 0.8, 1.55, 3)); low(east, big); pane(east, big, 3);
  }

  // ==== West block: slabs between tall strips, a deep porch, an open gallery all round
  const X = -26.1, B = 6.1, DECK = 15.25, G1 = 17.85, CROWN = 18.5;
  {
    const f = wall([X, B], [X, -B]), L = f.len, porch = opening(0.9, L - 0.9, 0.7, 3.35), back = 1.5, big = [opening(3.1, 6, 15.4, G1), opening(6.2, L - 3.1, 15.4, G1)], slat = [opening(0.95, 2.6, 15.4, G1), opening(L - 2.6, L - 0.95, 15.4, G1)];
    f.wall(rect(0, L, 0, CROWN), [porch, ...big, ...slat], C.panel, 0, 0.5); const p = f.sub([0.9, -back], [L - 0.9, -back]), m = p.len / 2, red = [m - 2.55, m + 2.55].map(t => opening(t - 0.62, t + 0.62, 0.72, 3.1)), mid = opening(m - 1.15, m + 1.15, 0.72, 3.2);
    p.wall(rect(0, p.len, 0.7, 3.35), [...red, mid], C.panel, 0, 0.16); red.forEach(h => door(p, h)); p.blind(mid, C.dark, 0.16); for (const t of [m - 1.55, m + 1.55]) solidBox(p, t - 0.22, t + 0.22, 0.7, 3.35, -0.02, 0.5, C.frame); for (const t of [m - 4.1, m + 4.1]) p.box(t - 0.45, t + 0.45, 1.5, 2.6, -0.01, 0.06, C.steel);
    const o = (t: number, y: number, d: number) => { const g = f.at(t, d); return [g[0], y, g[1]] as [number, number, number]; }; const tri = (a: number[][], c: Col) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([...a[0], ...a[1], ...a[2], ...a[0], ...a[2], ...a[3]], 3)); g.computeVertexNormals(); b.add(g, c); };
    tri([o(0.9, 0.745, 0), o(L - 0.9, 0.745, 0), o(L - 0.9, 0.745, -back), o(0.9, 0.745, -back)], C.frame); tri([o(0.9, 3.35, -back), o(L - 0.9, 3.35, -back), o(L - 0.9, 3.35, 0), o(0.9, 3.35, 0)], C.panel); for (const [t0, d0, d1] of [[0.9, 0, -back], [L - 0.9, -back, 0]]) tri([o(t0, 0.7, d0), o(t0, 0.7, d1), o(t0, 3.35, d1), o(t0, 3.35, d0)], C.panel);
    for (const t of [2.85, L - 2.85]) f.box(t - 0.19, t + 0.19, 3.6, CROWN, -0.01, 0.09, C.frame); for (const [a, z] of [[0, 0.72], [L - 0.72, L]]) f.box(a, z, 0, CROWN, -0.01, 0.07, C.frame);
    for (const h of slat) for (let k = 0; k < 7; k++) f.box(h.t - 0.72 + k * 0.215, h.t - 0.6 + k * 0.215, h.y0, h.y1, -0.32, -0.08, C.frame);
    // porch floor and steps
    solidBox(f, 0.5, L - 0.5, 0, 0.7, 0.05, 3.6, C.frame); [0.52, 0.35, 0.17].forEach((y, k) => solidBox(f, 0.5, L - 0.5, 0, y, 3.55 + k * 0.38, 3.98 + k * 0.38, C.frame));
    for (const north of [true, false]) {
      const g = north ? wall([NW, B], [X, B]) : wall([X, -B], [NW, -B]), W = g.len, t = (u: number) => north ? NW - u : u - X, long = opening(Math.min(t(-25.2), t(-20.9)), Math.max(t(-25.2), t(-20.9)), 15.4, G1), eyes = [[-23, 12.6], [-23.6, 11.9], [-22.8, 11.3], [-23.4, 10.7], [-22.6, 10], [-23.2, 9.3]].map(([u, y]) => opening(t(u) - 0.17, t(u) + 0.17, y - 0.17, y + 0.17));
      g.wall(rect(0, W, 0, CROWN), [long, ...eyes], C.panel, 0, 0.5); eyes.forEach(h => g.blind(h, C.dark, 0.3)); const c = north ? [W - 0.72, W] : [0, 0.72]; g.box(c[0], c[1], 0, CROWN, -0.01, 0.07, C.frame);
      const inner = north ? wall([X + 0.5, B - 0.5], [NW - 0.5, B - 0.5]) : wall([NW - 0.5, -B + 0.5], [X + 0.5, -B + 0.5]), i = (u: number) => north ? u - X - 0.5 : NW - 0.5 - u; inner.face(rect(0, inner.len, DECK, CROWN), [outline(opening(Math.min(i(-25.2), i(-20.9)), Math.max(i(-25.2), i(-20.9)), 15.4, G1))], 0, C.panel);
    }
    const e = wall([NW, -B], [NW, B]), gaps = [opening(1, 5.8, 15.4, G1), opening(6.4, L - 1, 15.4, G1)]; e.wall(rect(0, L, TOP - 0.3, CROWN), gaps, C.panel, 0, 0.5);
    wall([NW - 0.5, B - 0.5], [NW - 0.5, -B + 0.5]).face(rect(0, L - 1, DECK, CROWN), gaps.map(h => outline(opening(L - h.t - h.w / 2 - 0.5, L - h.t + h.w / 2 - 0.5, h.y0, h.y1))), 0, C.panel);
    wall([X + 0.5, -B + 0.5], [X + 0.5, B - 0.5]).face(rect(0, L - 1, DECK, CROWN), [...big, ...slat].map(h => outline(opening(L - h.t - h.w / 2 - 0.5, L - h.t + h.w / 2 - 0.5, h.y0, h.y1))), 0, C.panel);
    flat([[X + 0.4, -B + 0.4], [NW - 0.4, -B + 0.4], [NW - 0.4, B - 0.4], [X + 0.4, B - 0.4]], DECK);
    for (const [g, n] of [[f, L], [e, L], [wall([NW, B], [X, B]), NW - X], [wall([X, -B], [NW, -B]), NW - X]] as [Front, number][]) solidBox(g, -0.05, n + 0.05, CROWN - 0.02, CROWN + 0.12, -0.55, 0.05, C.frame);
  }

  // ==== Bell tower on the gallery: four legs, a closed box with raised corners, a weathercock
  {
    const u0 = -25.1, u1 = -21, v0 = -2.1, v1 = 2, S = 20.3, R = 23.4, w = 0.8, sides: [P2, P2][] = [[[u0, v1], [u0, v0]], [[u0, v0], [u1, v0]], [[u1, v0], [u1, v1]], [[u1, v1], [u0, v1]]];
    sides.forEach(([p, q]) => { const f = wall(p, q); solidBox(f, 0, w, DECK - 0.04, S + 0.04, -w, 0, C.panel); f.wall(rect(0, f.len, S, R), [], C.panel); solidBox(f, 0.02, w, R - 0.04, R + 0.65, -w + 0.02, -0.02, C.frame); f.box(w, f.len, R - 0.12, R + 0.08, -0.3, 0.04, C.frame); solidBox(f, w - 0.05, f.len - w + 0.05, 17.2, 17.45, -0.5, -0.25, C.frame); f.box(w, f.len - w, R + 0.5, R + 0.55, -0.42, -0.37, C.steel); });
    flat([[u0, v0], [u1, v0], [u1, v1], [u0, v1]], R - 0.05); const c = at((u0 + u1) / 2, (v0 + v1) / 2); const under = [[u0, v0], [u0, v1], [u1, v1], [u1, v0]].map(([u, v]) => at(u, v)); deck(b, under, S, C.panel);
    for (const s of [-0.75, 0.75]) { const g = at((u0 + u1) / 2, s); b.add(new T.CylinderGeometry(0.22, 0.52, 0.9, 12), C.steel, g[0], 18.6, g[1]); b.add(new T.CylinderGeometry(0.06, 0.06, 1.4, 6), C.steel, g[0], 19.65, g[1]); } b.add(new T.CylinderGeometry(0.04, 0.06, 3.1, 6), C.dark, c[0], R + 1.5, c[1]); const g = wall([-24.05, -0.05], [-22.05, -0.05]); g.box(0.62, 1.38, R + 1.9, R + 1.96, -0.03, 0.03, C.dark); g.prism([[0.64, R + 3.25], [0.95, R + 3.05], [1.25, R + 3.3], [1.2, R + 3.75], [1.05, R + 3.7], [0.97, R + 3.45], [0.7, R + 3.6]], -0.03, 0.03, C.dark);
  }

  // ==== Canopy from the porch to the presbytery, on posts
  {
    const f = wall([-37.2, -2.6], [X, -2.6]); solidBox(f, 0, f.len - 0.02, 4.02, 4.5, -5.5, 0, C.frame); solidBox(f, -0.06, f.len - 0.02, 4.5, 4.62, -5.56, 0.06, C.frame);
    for (const [u, v] of [[-31.6, -2.35], [-31.6, 2.65], [-36.9, -2.35], [-36.9, 2.65], [-31.6, -7.2]]) { const p = wall([u - 0.26, v - 0.26], [u + 0.26, v - 0.26]); solidBox(p, 0, 0.52, 0, 4.06, -0.52, 0, C.frame); } const g = wall([-31.95, -7.5], [-31.95, -2.62]); solidBox(g, 0, g.len, 4.02, 4.5, 0, 0.7, C.frame);
  }

  // ==== Portal with the stone cross, and the choir with its windows of rings and crosses
  {
    const E0 = NE, E1 = 23.9, f = wall([E1, -6.55], [E1, 6.55]), L = f.len; for (const [a, z] of [[0, 1.35], [L - 1.35, L]]) { solidBox(f, a, z, 0, 17, -(E1 - E0) - 0.02, 0, C.panel); solidBox(f, a - 0.05, z + 0.05, 16.98, 17.12, -(E1 - E0) - 0.07, 0.05, C.frame); } solidBox(f, 1.3, L - 1.3, 15.5, 16.55, -0.95, -0.03, C.frame); solidBox(f, 1.3, L - 1.3, LOW, TOP - 0.02, -0.92, -0.1, C.panel);
    const m = L / 2; solidBox(f, m - 0.24, m + 0.24, TOP - 0.05, 18.5, -0.7, -0.22, C.frame); solidBox(f, m - 0.62, m + 0.62, 18.15, 18.6, -0.68, -0.24, C.frame); solidBox(f, m - 0.24, m + 0.24, 18.58, 19.05, -0.7, -0.22, C.frame);
    const o: P2[] = [[E1, -5.75], [29, -5.75], [31.5, -3.35], [31.5, 3.35], [29, 5.75], [E1, 5.75]], K = 11.95;
    for (let i = 0; i < 5; i++) {
      const g = wall(o[i], o[i + 1]), side = i === 0 || i === 4, a = i === 0 ? 0.95 : g.len - 0.95 - 3.3, cells = side ? [3.1, 4.2, 5.75, 6.85, 8.4, 9.5].flatMap((y, r) => [0, 1, 2].map(k => ({h: opening(a + k * 1.1 + 0.08, a + k * 1.1 + 1.02, y, y + 0.94), ring: (r + k) % 2 === 0}))) : [];
      g.wall(rect(0, g.len, 0, K), cells.map(c => c.h), C.panel, 0, 0.2); solidBox(g, -0.04, g.len + 0.04, K - 0.06, K + 0.1, -0.35, 0.06, C.frame); for (const [p, q] of [[0, 0.4], [g.len - 0.4, g.len]]) g.box(p, q, 0, K, -0.01, 0.06, C.frame); g.box(0, g.len, 0, 0.6, -0.01, 0.09, C.frame);
      cells.forEach(c => cell(g, c.h, c.ring));
    }
    flat(o, K);
  }

  // ==== Baptistery with its cone of glass lenses, and the low links on both sides of the west block
  {
    const c: P2 = [-21.9, 13], ring = (r: number, k: number): P2 => { const q = r / Math.cos(Math.PI / 8), a = (k + 0.5) * Math.PI / 4; return [c[0] + q * Math.sin(a), c[1] + q * Math.cos(a)]; };
    for (let k = 0; k < 8; k++) { const f = wall(ring(3.1, k + 1), ring(3.1, k)); if (k === 2 || k === 3) { f.wall(rect(0, f.len, 0, LOW + 0.1), [], C.panel); continue; } low(f, [], LOW + 0.1, 0.42, 0.62, 3.75); for (const [a, z] of [[0, 0.3], [f.len - 0.3, f.len]]) f.run([[0, 0], [0.28, 0], [0.1, LOW], [0, LOW]], a, z, C.frame); }
    flat(Array.from({length: 8}, (_, k) => ring(3.1, k)), LOW + 0.1); const y0 = LOW + 0.05, y1 = 8.55, r0 = 1.85, r1 = 1.05;
    for (let k = 0; k < 8; k++) {
      const p = [ring(r0, k + 1), ring(r0, k), ring(r1, k), ring(r1, k + 1)].map((q, i) => { const g = at(...q); return new T.Vector3(g[0], i < 2 ? y0 : y1, g[1]); }), n = new T.Vector3().subVectors(p[1], p[0]).cross(new T.Vector3().subVectors(p[3], p[0])).normalize();
      const quad = (s: T.Vector3[], col: Col) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([s[0], s[1], s[2], s[0], s[2], s[3]].flatMap(v => v.toArray()), 3)); g.computeVertexNormals(); b.add(g, col); }; quad(p, C.frame);
      const on = (s: number, t: number) => p[0].clone().lerp(p[1], s).lerp(p[3].clone().lerp(p[2], s), t);
      for (let r = 0; r < 6; r++) for (const s of r % 2 ? [0.36, 0.64] : [0.22, 0.5, 0.78]) { const m = on(s, 0.1 + r * 0.15), e = on(s + 0.01, 0.1 + r * 0.15).sub(m).normalize(), h = new T.Vector3().crossVectors(n, e), q = Array.from({length: 7}, (_, i) => m.clone().addScaledVector(n, 0.05).addScaledVector(e, 0.115 * Math.cos(i * Math.PI / 3)).addScaledVector(h, 0.115 * Math.sin(i * Math.PI / 3)).toArray()), g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([1, 2, 3, 4].flatMap(i => [...q[0], ...q[i], ...q[i + 1]]), 3)); g.computeVertexNormals(); b.add(g, C.white); }
    }
    flat(Array.from({length: 8}, (_, k) => ring(r1 + 0.08, k)), y1 + 0.02, C.frame);
    // link between baptistery and west block: a door between a ring and two crosses
    const f = wall([-22.75, 10.1], [-22.75, B]), L = f.len, m = L / 2; const hs = [-1.2, 0, 1.2].map(k => opening(m + k - 0.5, m + k + 0.5, 1.9, 2.9)); f.wall(rect(0, L, 0, 3.75), hs, C.panel, 0, 0.2); hs.forEach((h, i) => cell(f, h, i === 1)); f.box(m - 0.55, m + 0.55, 0.3, 1.75, 0, 0.06, C.frame); solidBox(f, 0, L, 3.72, 3.86, -0.3, 0.07, C.frame);
    flat([[-22.75, B], [NW, B], [NW, A], [-22.75, A]], 3.75);
    const s = [wall([-24.3, -B], [-24.3, -11.35]), wall([-24.3, -11.35], [-20.7, -11.35]), wall([-20.7, -11.35], [-20.7, -A])]; s.forEach((g, i) => low(g, [], 4, i === 2 ? 0.1 : 0.3)); flat([[-24.3, -11.35], [NW, -11.35], [NW, -B], [-24.3, -B]], 4);
    for (const y of [1, -1]) { const w = y > 0 ? wall([NW, H], [NW, B]) : wall([NW, -B], [NW, -H]); w.wall(rect(0, w.len, 0, TOP), [], C.panel); }
  }
}
