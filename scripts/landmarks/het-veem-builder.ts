/**
 * Het Veem (Van Diemenstraat 410-412), the 1898 Oranje-Nassau warehouse: 60 m of yellow brick between the street and the IJ.
 *
 * Street front from Gemeente Amsterdam panoramas (CC BY 4.0) recording_2025-06-17_10-16-05_00387, _00390, _00393, _00396 and
 * b_20241121_0951_Track07_Sphere_00060, _00063, _00066: bearings met with the wall line (the four 2025 shots agree within 0.3 m over the whole
 * front), heights from the same rays. Quay side from the boat panorama TMX7316010203-001972_pano_0000_001205 and _001207 (2021). Roof planes
 * from 3DBAG 0363100012087482. The game sets a model on the lowest ground near its centre, which here lies 1.06 m under the street and
 * 0.57 m over the quay (own-ground relief), so the street front and the roofs stand on STREET and the quay front is drawn from QUAY up to the same eaves.
 *
 * Local metres: x along the street to the east, z towards the street. `t` runs from the viewer's left.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, outline, rect, roof, round, type Col, type Hole, type P2} from './masonry-front-kit';

const W = -29.89, E = 30.07, S = 13.08, N = -12.04, EAVE = 15.95, REAR = 13.85, FLAT = EAVE;
const BRICK: Col = 'gold', DARK: Col = 'brick', IRON: Col = 'green', GREY: Col = 'concrete', PALE: Col = 'stone';
const flat = (t: number, w: number, y0: number, y1: number, rise = 0): Hole => ({t, w, y0, y1, rise});
const at = (x: number) => x - W;

/** The five loading bays: brown doors in the brick, or white shafts under the hoist towers. The windows between them stand in 3, 2, 2 and 3. */
const BROWN = [-21.3, 0, 21.7].map(at), WHITE = [-10.45, 10.8].map(at);
const GROUPS = [[-17.4, -16.07, -14.75], [-5.87, -4.57], [4.96, 6.25], [14.9, 16.25, 17.65], [25.68, 26.97, 28.26]].map(g => g.map(at));
const PIPES = [-13.18, -2.85, 3.03, 7.97, 13.52, 18.92, 24.63].map(at);
const FLOORS = [[2.3, 4.0], [5.9, 7.55], [8.85, 10.45], [12.2, 13.5]] as const;
const DOORS = [[1.45, 3.85], [4.95, 7.35], [8.15, 10.5], [11.2, 13.55]] as const;

/** Height of the pavement and of the quay over the ground the game sets the model on. */
const STREET = 1.06, QUAY = -0.57;
/** The same tools with every height moved: `y * k + d`. */
const moved = (b: BuildingTools, d: number, k = 1): BuildingTools => ({...b,
  add: (g, c, x, y = 0, z, a) => { const n = g.clone(); n.scale(1, k, 1); b.add(n, c, x, y * k + d, z, a); },
  sign: (text, x, y, z, ...rest) => b.sign(text, x, y * k + d, z, ...rest)});

export function buildHetVeem(b: BuildingTools) {
  street(moved(b, STREET)); quay(moved(b, QUAY, (REAR + STREET - QUAY) / REAR)); roofs(moved(b, STREET));
  // the walls below the pavement: the ground falls 1.6 m to the quay along both sides
  const foot = (a: P2, e: P2, y1: number) => { const f = new Front(b, a, e); f.face(rect(0, f.len, QUAY, y1), [], 0, BRICK); };
  foot([W, S], [E, S], STREET); foot([-29.95, N], [W, S], STREET); foot([E, S], [30.1, N], STREET);
}

/** A window of small panes under a flat brick arch, on a dark stone sill. */
function sash(f: Front, h: Hole, lights: number, rows: number, sill: Col = 'slate') {
  f.glaze(h, {rail: true, frame: 'frame', depth: 0.2, bar: 0.05, lights, transoms: Array.from({length: rows - 1}, (_, i) => h.y0 + (h.y1 - (h.rise ?? 0) - h.y0) * (i + 1) / rows)});
  if (sill) f.box(h.t - h.w / 2 - 0.1, h.t + h.w / 2 + 0.1, h.y0 - 0.16, h.y0, 0, 0.1, PALE);
}
/** Dark brick courses across a wall, stopped at every opening. */
function courses(f: Front, ys: number[], holes: Hole[], gaps: [number, number][] = [], len = f.len) {
  for (const y of ys) {
    const cut = [...holes.filter(h => h.y0 < y + 0.14 && h.y1 > y).map(h => [h.t - h.w / 2, h.t + h.w / 2] as [number, number]), ...gaps].sort((p, q) => p[0] - q[0]);
    let t = 0; for (const [a, e] of [...cut, [len, len] as [number, number]]) { if (a - t > 0.15) f.box(t, a, y, y + 0.14, 0, 0.04, DARK); t = Math.max(t, e); }
  }
}
/** A railing of posts and two bars along a straight line on the platform or beside the steps. */
function rail(f: Front, p: [number, number], q: [number, number], o: number, h = 0.95) {
  const bar = (y: number) => f.slab([[p[0], p[1] + y - 0.025], [q[0], q[1] + y - 0.025], [q[0], q[1] + y + 0.025], [p[0], p[1] + y + 0.025]], o - 0.025, o + 0.025, IRON);
  bar(h); bar(h * 0.5);
  const n = Math.max(1, Math.round(Math.abs(q[0] - p[0]) / 1.3));
  for (let i = 0; i <= n; i++) { const u = i / n, t = p[0] + (q[0] - p[0]) * u, y = p[1] + (q[1] - p[1]) * u; f.box(t - 0.025, t + 0.025, y, y + h, o - 0.025, o + 0.025, IRON); }
}
/** Steps down along the wall from a platform edge at `t`, `dir` to the right (1) or left (-1): solid stepped concrete, or open steel treads. */
function steps(f: Front, t: number, dir: 1 | -1, top: number, out: number, steel: boolean) {
  const n = 7, run = 0.25, h = top / (n + 1), ordered = (r: P2[]) => dir > 0 ? r : r.map(p => [2 * t - p[0], p[1]] as P2).reverse();
  if (steel) {
    for (let k = 1; k <= n; k++) { const a = t + dir * (k - 1) * run, e = t + dir * (k * run + 0.04); f.box(Math.min(a, e), Math.max(a, e), top - k * h - 0.05, top - k * h, out - 0.85, out, IRON); }
    for (const o of [out - 0.9, out]) f.slab(ordered([[t, top - 0.3], [t + n * run + 0.1, 0], [t + n * run + 0.35, 0], [t, top - 0.02]]), o, o + 0.05, IRON);
  } else {
    const ring: P2[] = [[t, 0], [t + n * run, 0]];
    for (let k = n; k >= 1; k--) ring.push([t + k * run, top - k * h], [t + (k - 1) * run, top - k * h]);
    ring.push([t, top]); f.slab(ordered(ring.filter((p, i) => i === 0 || Math.hypot(p[0] - ring[i - 1][0], p[1] - ring[i - 1][1]) > 1e-6)), 0, out, GREY);
    for (let k = 1; k <= n; k++) { const a = t + dir * (k - 1) * run, e = t + dir * k * run; f.quad([Math.min(a, e), top - k * h, out], [Math.max(a, e), top - k * h, out], [Math.max(a, e), top - k * h, 0], [Math.min(a, e), top - k * h, 0], GREY); }
  }
  rail(f, [t, top], [t + dir * n * run, h], out - 0.06);
}

function street(b: BuildingTools) {
  const f = new Front(b, [W, S], [E, S]), L = f.len;
  const group = GROUPS.flatMap(g => g.flatMap(t => [flat(t, 0.8, 0.4, 1.05, 0.08), ...FLOORS.map(([y0, y1]) => flat(t, 0.8, y0, y1, 0.13))]));
  const slim = [...BROWN, ...WHITE].flatMap(t => [-1.6, 1.6].flatMap(d => FLOORS.map(([y0, y1]) => flat(t + d, 0.45, y0, y1, 0.08))));
  // over the gate three windows a floor; beside it two slim ones on the ground floor
  const gate = round(at(-28.45), 1.5, 0.05, 3.3), entry = [gate, ...[-26.1, -25.2].flatMap(x => [flat(at(x), 0.58, 2.3, 4.0, 0.1), flat(at(x), 0.58, 0.4, 1.05, 0.06)]), ...[-27.9, -26.55, -25.2].flatMap(x => FLOORS.slice(1).map(([y0, y1]) => flat(at(x), 0.8, y0, y1, 0.13)))];
  const doors = BROWN.flatMap(t => DOORS.map(([y0, y1], i) => i === 3 ? round(t, 1.72, y0, y1) : flat(t, 1.72, y0, y1, 0.32))), shafts = WHITE.map(t => flat(t, 2.1, 0, 13.9));
  const all = [...group, ...slim, ...entry, ...doors, ...shafts];
  f.wall(rect(0, L, 0, EAVE), all, BRICK, 0, 0.3);
  for (const h of [...group, ...entry.slice(1)]) { const cellar = h.y1 < 1.2; sash(f, h, h.w < 0.7 ? 2 : 3, cellar ? 2 : h.y1 < 4.5 ? 5 : h.y0 > 12 ? 3 : 4); }
  for (const h of slim) sash(f, h, 2, h.y1 < 4.5 ? 5 : h.y0 > 12 ? 3 : 4);
  f.box(0, L, 0, 0.22, 0, 0.05, DARK);
  courses(f, [3.62, 7.1, 10.0, 13.1], all);
  f.run([[0, EAVE - 0.25], [0.18, EAVE - 0.15], [0.22, EAVE + 0.05], [0, EAVE]], 0, L, 'slate');
  for (const t of PIPES) f.column(t, 0.12, 0, EAVE - 0.2, 0.07, 'pink', 6);

  // --- brown loading bays: double doors, with a rail and a pale sill on the upper floors ---------------------------------------------------
  doors.forEach((h, i) => {
    const upper = i % 4 > 0;
    f.glaze(h, {rail: true, frame: 'red', depth: 0.3, bar: 0.12, lights: 4, transoms: [h.y0 + 0.95]});
    f.hood(h, DARK, 0.16, 0.04);
    if (!upper) { f.box(h.t - h.w / 2 + 0.1, h.t + h.w / 2 - 0.1, h.y0 + 0.05, h.y1 - 0.75, -0.3, -0.2, 'red'); f.box(h.t - 0.03, h.t + 0.03, h.y0 + 0.05, h.y1 - 0.4, -0.2, -0.16, IRON); return; }
    f.box(h.t - 1.0, h.t + 1.0, h.y0 - 0.2, h.y0, 0, 0.16, PALE);
    f.box(h.t - 0.86, h.t + 0.86, h.y0 + 0.92, h.y0 + 0.98, -0.1, -0.05, IRON); for (let k = 0; k <= 8; k++) { const t = h.t - 0.84 + k * 0.21; f.box(t - 0.012, t + 0.012, h.y0, h.y0 + 0.92, -0.09, -0.06, IRON); }
  });

  // --- white shafts: rounded posts, round-headed doors set back in a white wall, the hoist tower on struts -----------------------------------
  WHITE.forEach((t, k) => {
    const arches = ([[1.45, 3.75], [4.95, 7.2], [7.85, 10.1], [10.9, 13.1]] as const).map(([y0, y1]) => round(t, 1.45, y0, y1)), inside = rect(t - 1.05, t + 1.05, 0, 13.9);
    f.face(inside, arches.map(h => outline(h)), -0.3, 'white'); for (const h of arches) f.rim(outline(h), -0.62, -0.3, 'white', true);
    for (const d of [-1, 1]) f.put(new T.CylinderGeometry(0.18, 0.18, 13.9, 10, 1, true).translate(t + d * 1.0, 6.95, -0.06), 'white');
    arches.forEach((h, i) => {
      const glazed = k === 0 && i > 0;
      if (glazed) f.glaze(h, {rail: true, frame: 'red', depth: 0.62, bar: 0.1, lights: 2, transoms: i === 2 ? [] : [h.y0 + 1.0]});
      else { f.face(outline(h), [], -0.6, 'red'); f.box(t - 0.02, t + 0.02, h.y0, h.y1 - 0.1, -0.6, -0.55, IRON); }
      if (i) { f.box(t - 0.74, t + 0.74, h.y0 + 0.9, h.y0 + 0.96, -0.4, -0.35, IRON); for (let q = 0; q <= 8; q++) { const u = t - 0.7 + q * 0.175; f.box(u - 0.012, u + 0.012, h.y0, h.y0 + 0.9, -0.39, -0.36, IRON); } }
    });
    // the tower, 0.9 m out of the wall and 3.6 m deep, on a pale floor
    const w = 1.36, y0 = 14.05, y1 = 17.5, o = 0.9, back = -2.8, wins = [-0.62, 0, 0.62].map(d => round(t + d, 0.44, 15.55, 16.35));
    f.box(t - w - 0.08, t + w + 0.08, y0 - 0.18, y0, 0, o + 0.08, PALE);
    f.wall(rect(t - w, t + w, y0, y1), wins, BRICK, o, 0.2); for (const h of wins) f.glaze(h, {rail: true, frame: 'frame', depth: 0.16, bar: 0.05, lights: 2, transoms: [15.9]}, o);
    f.rim(rect(t - w, t + w, y0, y1), back, o, BRICK); f.quad([t + w, y0, back], [t - w, y0, back], [t - w, y1, back], [t + w, y1, back], BRICK);
    f.box(t - w - 0.05, t + w + 0.05, 17.1, 17.24, o, o + 0.05, DARK);
    for (const d of [-1.08, 0, 1.08]) for (const [o0, o1] of [[o - 0.3, o], [back, back + 0.3]]) f.box(t + d - 0.28, t + d + 0.28, y1, y1 + 0.42, o0, o1, BRICK);
    for (const s of [-1, 1]) for (const q of [-1.0, 0.1]) f.box(t + s * w - 0.15, t + s * w + 0.15, y1, y1 + 0.42, q - 0.3, q + 0.3, BRICK);
    for (const s of [-1, 1]) { const u = t + s * (w - 0.12); f.tris([[u - 0.07, 12.9, 0.02], [u + 0.07, 12.9, 0.02], [u + 0.07, y0 - 0.18, o], [u - 0.07, 12.9, 0.02], [u + 0.07, y0 - 0.18, o], [u - 0.07, y0 - 0.18, o]], GREY); for (const q of [-1, 1]) { const v = u + q * 0.07, tri: [number, number, number][] = [[v, 12.9, 0.02], [v, y0 - 0.18, o], [v, y0 - 0.18, 0.02]]; f.tris(q > 0 ? [tri[0], tri[2], tri[1]] : tri, GREY); } }
  });

  // --- the small hoist box over the middle bay, on stepped brick consoles ---------------------------------------------------------------------
  {
    const t = BROWN[1], w = 1.45, y0 = 13.75, y1 = 16.25, wins = [-0.62, 0, 0.62].map(d => round(t + d, 0.42, 14.5, 15.3));
    f.wall(rect(t - w, t + w, y0, y1), wins, BRICK, 0.6, 0.2); for (const h of wins) f.glaze(h, {rail: true, frame: 'frame', depth: 0.16, bar: 0.05, lights: 2, transoms: [14.85]}, 0.6);
    f.rim(rect(t - w, t + w, y0, y1), -0.6, 0.6, BRICK); f.box(t - w - 0.05, t + w + 0.05, y0 - 0.16, y0, 0, 0.68, PALE); f.box(t - w - 0.05, t + w + 0.05, 15.75, 15.89, 0.6, 0.65, DARK);
    for (const d of [-1.17, 0, 1.17]) f.box(t + d - 0.28, t + d + 0.28, y1, y1 + 0.4, 0.3, 0.6, BRICK);
    for (const s of [-1, 1]) for (let k = 0; k < 5; k++) f.box(t + s * 1.27 - 0.17, t + s * 1.27 + 0.17, y0 - 0.16 - (k + 1) * 0.32, y0 - 0.16 - k * 0.32, 0, 0.55 - k * 0.1, BRICK);
  }

  // --- platforms: solid double stairs under the white shafts, steel ones at the brown bays ------------------------------------------------------
  const deck = (t: number, w: number, out: number, c: Col) => f.box(t - w / 2, t + w / 2, 1.22, 1.42, 0, out, c);
  for (const t of WHITE) {
    deck(t, 3.7, 1.65, GREY); f.box(t - 1.8, t + 1.8, 0, 1.22, 0, 1.5, GREY); f.box(t - 0.95, t + 0.95, 0.05, 1.1, 1.5, 1.56, t < 25 ? 'red' : 'slate');
    for (const s of [-1, 1] as const) steps(f, t + s * 1.85, s, 1.42, 1.5, false);
    if (t < 25) rail(f, [t - 1.85, 1.42], [t + 1.85, 1.42], 1.44);
  }
  BROWN.forEach((t, k) => {
    const [l, r] = k === 0 ? [2.0, 2.0] : k === 1 ? [1.3, 1.3] : [2.2, 1.6];
    f.box(t - l, t + r, 1.22, 1.42, 0, 1.5, GREY); for (const [u, v] of [[-l + 0.15, -l + 0.5], [r - 0.5, r - 0.15]]) f.box(t + u, t + v, 0, 1.22, 0, 1.4, GREY); f.box(t - l + 0.5, t + r - 0.5, 0, 1.22, 0, 1.3, 'slate');
    if (k !== 2) steps(f, t + r, 1, 1.42, 1.45, true); if (k) steps(f, t - l, -1, 1.42, 1.45, true);
    if (k) rail(f, [t - l, 1.42], [t + r, 1.42], 1.44);
  });

  // --- the gate to the courtyard, its board, the café's canopy, and the brick letters in the wall ---------------------------------------------------
  f.face(outline(gate), [], -0.9, 'slate'); f.rim(outline(gate), -0.9, -0.3, PALE, true); f.surround(gate, PALE, 0.28, 0.1); for (let k = 0; k < 5; k++) f.box(gate.t - 0.74, gate.t + 0.74, k * 0.2, (k + 1) * 0.2, -0.9, 0.75 - k * 0.3, PALE);
  f.box(gate.t - 1.1, gate.t + 1.1, 3.95, 4.75, 0, 0.7, 'slate');
  const word = (s: string, x: number, y: number, o: number, px: number, c: Col) => { const p = f.at(at(x), o); b.sign(s, p[0], y, p[1], px, c, undefined, 0); };
  word('WERKGEBOUW', -28.45, 4.42, 0.74, 0.026, 'white'); word('HET VEEM', -28.45, 4.1, 0.74, 0.026, 'white');
  word('HET VEEM', -5.6, 7.75, 0.05, 0.1, 'sandstone'); word('THEATER ETEN', 16.4, 4.75, 0.05, 0.075, 'sandstone'); word('KUNST', 26.6, 4.75, 0.05, 0.075, 'sandstone');
  f.box(at(18.4), at(23.4), 4.42, 4.52, 0, 1.6, IRON); for (const x of [18.8, 21.7, 23.0]) f.box(at(x) - 0.05, at(x) + 0.05, 4.2, 4.42, 0, 1.4, IRON);
}

/** Loading axes of the quay side in `t` from the viewer's left (the east end), each under its own gable. */
const LOADS = [21.14, 10.44, -0.4, -11.2, -22.0].map(x => 30.1 - x);
const LEVELS = [[0.1, 1.95], [2.6, 4.95], [5.8, 8.15], [9.05, 11.2]] as const, PANES = [[0.6, 1.95], [3.55, 5.25], [6.95, 8.45], [9.75, 11.05]] as const;

function quay(b: BuildingTools) {
  const f = new Front(b, [30.1, N], [-29.95, N]), L = f.len, from = 3.95, to = 54.05;
  const mids = LOADS.slice(1).map((t, i) => (t + LOADS[i]) / 2), ends = [5.2, 6.3];
  const wide = [...mids.flatMap(m => [m - 1.15, m, m + 1.15]), ...ends].flatMap(t => PANES.map(([y0, y1]) => flat(t, 0.85, y0, y1, 0.13)));
  const slim = LOADS.flatMap(t => [-1.55, 1.55].filter(d => t + d < to - 0.4).flatMap(d => PANES.slice(1).map(([y0, y1]) => flat(t + d, 0.42, y0, y1, 0.08))));
  const attic = [...mids.flatMap(m => [m - 1.5, m + 1.5]), 5.75].flatMap(t => [-0.42, 0, 0.42].map(d => round(t + d, 0.28, 12.5, 13.2)));
  const doors = LOADS.flatMap(t => LEVELS.map(([y0, y1]) => flat(t, 1.6, y0, y1, 0.3)));
  const all = [...wide, ...slim, ...attic, ...doors];
  // the last loading doors stand in the gables, which rise in front of this wall
  f.wall(rect(0, L, 0, REAR), [...all, ...LOADS.map(t => flat(t, 1.5, 11.93, REAR - 0.02))], BRICK, 0, 0.25);
  for (const h of wide) sash(f, h, 3, 4); for (const h of slim) sash(f, h, 2, 4); for (const h of attic) f.glaze(h, {rail: true, frame: 'frame', depth: 0.2, bar: 0.04, lights: 1});
  courses(f, [2.35, 5.4, 8.6, 11.4], all, [[0, from], [to, L]]);
  doors.forEach((h, i) => {
    f.glaze(h, {rail: true, frame: 'red', depth: 0.25, bar: 0.1, lights: 4, transoms: [h.y0 + 0.9]}); f.hood(h, DARK, 0.14, 0.04);
    if (i % 4) { f.box(h.t - 1.0, h.t + 1.0, h.y0 - 0.16, h.y0, 0, 0.6, PALE); for (const y of [0.45, 0.9]) f.box(h.t - 1.0, h.t + 1.0, h.y0 + y, h.y0 + y + 0.05, 0.52, 0.57, IRON); for (const d of [-0.97, -0.5, 0, 0.5, 0.97]) f.box(h.t + d - 0.02, h.t + d + 0.02, h.y0, h.y0 + 0.9, 0.53, 0.56, IRON); }
  });
  // five gables with a last loading door, stepping in to a small raised top
  for (const t of LOADS) {
    const h = round(t, 1.45, 11.95, 14.3), ring: P2[] = [[t - 1.6, 11.7], [t + 1.6, 11.7], [t + 1.6, 14.1], [t + 0.62, 15.35], [t + 0.42, 15.35], [t + 0.42, 15.8], [t - 0.42, 15.8], [t - 0.42, 15.35], [t - 0.62, 15.35], [t - 1.6, 14.1]];
    f.face(ring, [outline(h)], 0.14, BRICK); f.rim(ring, -1.2, 0.14, BRICK); f.rim(outline(h), -0.12, 0.14, BRICK, true); f.quad([t + 1.6, REAR, -1.2], [t - 1.6, REAR, -1.2], [t - 0.6, 15.35, -1.2], [t + 0.6, 15.35, -1.2], BRICK);
    f.glaze(h, {rail: true, frame: 'red', depth: 0.09, bar: 0.1, lights: 2, transoms: [12.9]}, 0.14); f.hood(h, DARK, 0.14, 0.05, 0, 0.14);
    f.box(t - 0.95, t + 0.95, 11.72, 11.9, 0.14, 0.7, PALE); f.box(t - 0.07, t + 0.07, 15.0, 15.14, 0.14, 1.2, IRON);
  }
  for (const t of [13.6, 15.0, 24.4, 25.8, 35.2, 36.6, 46.0, 47.4]) if (LOADS.every(q => Math.abs(q - t) > 1.8) && mids.every(m => Math.abs(m - t) > 3.2)) f.column(t, 0.1, 0, REAR, 0.06, 'pink', 6);
  // the gutter stops at each gable
  const stops = [from, ...LOADS.flatMap(t => [t - 1.6, t + 1.6]), to];
  for (let i = 0; i < stops.length; i += 2) if (stops[i + 1] - stops[i] > 0.1) f.run([[0, REAR - 0.1], [0.16, REAR], [0.2, REAR + 0.12], [0, REAR]], stops[i], stops[i + 1], 'slate');

  // the round stair turret at the east end, and the square one with its slim tower at the west end
  const turret = (t: number, r: number, h: number) => {
    f.put(new T.CylinderGeometry(r, r, h, 12, 1, true, -Math.PI / 2, Math.PI).translate(t, h / 2, 0), BRICK); f.put(new T.CircleGeometry(r, 12, 0, Math.PI).rotateX(-Math.PI / 2).rotateY(Math.PI).translate(t, h, 0), 'slate');
    for (const y of [2.35, 5.4, 8.6, 11.4]) f.put(new T.CylinderGeometry(r + 0.05, r + 0.05, 0.14, 12, 1, true, -Math.PI / 2, Math.PI).translate(t, y + 0.07, 0), DARK);
  };
  turret(1.93, 1.88, 14.3); f.box(0, from, REAR, 14.9, -1.9, 0, BRICK);
  for (const y of [1.0, 4.2, 7.4, 10.2, 12.4]) for (const d of [-0.8, 0.8]) { const o = Math.sqrt(1.88 ** 2 - d * d); f.box(1.93 + d - 0.17, 1.93 + d + 0.17, y, y + 1.1, o - 0.2, o + 0.05, 'glass'); }
  const box = new Front(b, f.at(to, 1.28), f.at(L, 1.28)), slits = [1.0, 2.6, 4.2].flatMap(t => PANES.map(([y0, y1]) => flat(t, 0.6, y0, y1, 0.08)));
  box.wall(rect(0, box.len, 0, 14.6), slits, BRICK, 0, 0.2); for (const h of slits) sash(box, h, 2, 4); box.rim(rect(0, box.len, 0, 14.6), -3.0, 0, BRICK); courses(box, [2.35, 5.4, 8.6, 11.4], slits); box.quad([box.len, REAR, -3], [0, REAR, -3], [0, 14.6, -3], [box.len, 14.6, -3], BRICK);
  box.box(box.len - 1.5, box.len, 14.6, 16.6, -1.5, 0, BRICK); for (const d of [0.25, 1.25]) box.box(box.len - 1.5 + d - 0.25, box.len - 1.5 + d + 0.25, 16.6, 16.95, -0.3, 0, BRICK);
}

function roofs(b: BuildingTools) {
  const lean = -10.3; // the glazed slope over the quay windows, then flat roof with one long ridge on it
  roof(b, [[W, FLAT, S], [E, FLAT, S], [30.1, FLAT, lean], [-29.95, FLAT, lean]], 'slate');
  roof(b, [[-29.95, FLAT, lean], [30.1, FLAT, lean], [30.1, REAR, N], [-29.95, REAR, N]], 'slate');
  for (const x of [15.8, 5.2, -5.6, -16.6]) for (const d of [-2.1, 0, 2.1]) roof(b, [0, 1, 2, 3].map(i => { const u = i === 0 || i === 3 ? -0.95 : 0.95, v = i < 2 ? 0.14 : 0.86; return [x + d + u, REAR + (FLAT - REAR) * v + 0.06, N + (lean - N) * v] as [number, number, number]; }), 'glass');
  // party wall and east side: plain brick up to the flat roof
  const west = new Front(b, [-29.95, N], [W, S]), east = new Front(b, [E, S], [30.1, N]);
  for (const [f, leanFirst] of [[west, true], [east, false]] as const) { const L = f.len, k = N - lean; f.face(leanFirst ? [[0, 0], [L, 0], [L, FLAT], [-k, FLAT], [0, REAR]] : [[0, 0], [L, 0], [L, REAR], [L + k, FLAT], [0, FLAT]], [], 0, BRICK); }
  // the ridge
  const x0 = -24.4, x1 = 8.5, zs: [number, number][] = [[-7.6, FLAT + 0.75], [-1.7, 19.0], [4.95, FLAT]];
  roof(b, [[x0, zs[0][1], zs[0][0]], [x1, zs[0][1], zs[0][0]], [x1, zs[1][1], zs[1][0]], [x0, zs[1][1], zs[1][0]]], 'slate'); roof(b, [[x0, zs[1][1], zs[1][0]], [x1, zs[1][1], zs[1][0]], [x1, FLAT, 4.95], [x0, FLAT, 4.95]], 'slate');
  const back = new Front(b, [x1, zs[0][0]], [x0, zs[0][0]]); back.face(rect(0, back.len, FLAT, FLAT + 0.75), [], 0, 'concrete');
  const we = new Front(b, [x0, -7.6], [x0, 4.95]), ea = new Front(b, [x1, 4.95], [x1, -7.6]);
  we.face([[0, FLAT], [we.len, FLAT], [5.9, 19.0], [0, FLAT + 0.75]], [], 0, 'concrete'); ea.face([[0, FLAT], [ea.len, FLAT], [ea.len, FLAT + 0.75], [ea.len - 5.9, 19.0]], [], 0, 'concrete');
}
