import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {deepFoot, turned} from './flat-block-kit';
import {deck, opening, outline, rect, round, solidBox, type Col, type Front, type Hole, type P2} from './masonry-front-kit';
import source from './majellakerk-footprints.json';

/**
 * Gerardus Majellakerk (1926), Obiplein: a church of dark brick round a twelve-sided drum with a steep slate roof, now the hall of the Netherlands
 * Philharmonic Orchestra. Nave, choir and two short transepts end in gables with white edges that are stepped underneath; between them lie low
 * ambulatories with round chapels. West front, north portal and drum are measured on panoramas of 2016, 2017 and 2019 laid flat, plan on the
 * register, all roofs on the national height scan. The choir, the south side and the chapels stand inside the block and are on no street
 * photo in full: their masses are from the height scan. Halmaheirastraat shows parts of the apse, the stair turret and the vestry windows between the
 * trees (2020, 2025); the other windows there repeat the sides that can be seen.
 *
 * Axes: `u` along the nave, west front at -u, `v` northwards, both from the middle of the drum; y = 0 is the pavement (0.6 m above NAP).
 */
const C = {brick: 'brick', stone: 'concrete', white: 'white', glass: 'glass', slate: 'slate', lead: 'green', door: 'bronze', gold: 'gold', dark: 'dark', step: 'ochre'} as const;
type P3 = [number, number, number];
/** Drum: distance from the middle to its walls. */
const AP = 11.2, TOP = 24.6, corner = (k: number, a = AP): P2 => { const r = a / Math.cos(Math.PI / 12), q = (k - 0.5) * Math.PI / 6; return [r * Math.cos(q), r * Math.sin(q)]; };
const HALF = 6.55, RIDGE = 18.2, SLOPE = 0.72, EAVE = RIDGE - SLOPE * HALF;
const ring = (t: number, y: number, r: number, n = 24): P2[] => Array.from({length: n}, (_, k) => [t + r * Math.cos(2 * Math.PI * k / n), y + r * Math.sin(2 * Math.PI * k / n)]);

export function buildMajellakerk(_w: number, _d: number, tools: BuildingTools) {
  const {b, at, wall} = turned(deepFoot(tools), source.anchorRD, [124435.618, 485862.855], -12.5);
  const poly = (p: P3[], c: Col) => { const s = p.map(([u, v, y]) => { const g = at(u, v); return [g[0], y, g[1]]; }), g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(s.slice(2).flatMap((q, i) => [s[0], s[i + 1], q]).flat(), 3)); g.computeVertexNormals(); b.add(g, c); };
  /** A sloping sheet over a ground outline, facing up. */
  const sheet = (r: P2[], y: (u: number, v: number) => number, c: Col = C.slate) => { for (const k of T.ShapeUtils.triangulateShape(r.map(p => new T.Vector2(...p)), [])) { const [p, q, s] = k.map(i => r[i]), up = (q[0] - p[0]) * (s[1] - p[1]) - (q[1] - p[1]) * (s[0] - p[0]) > 0; poly((up ? [p, q, s] : [p, s, q]).map(([u, v]) => [u, v, y(u, v)]), c); } };
  /** The wall between two points that looks away from `inside`. */
  const away = (p: P2, q: P2, inside: P2) => (q[0] - p[0]) * (inside[1] - p[1]) - (q[1] - p[1]) * (inside[0] - p[0]) > 0 ? wall(p, q) : wall(q, p);
  const cut = (f: Front, edge: P2[], holes: Hole[], rounds: P2[][] = [], depth = 0.25) => { const all = [...holes.map(h => outline(h)), ...rounds]; f.face(edge, all, 0, C.brick); for (const r of all) f.rim(r, -depth, 0, C.brick, true); };
  const pane = (f: Front, h: Hole, lights = 1, transoms: number[] = []) => f.glaze(h, {frame: C.white, glass: C.glass, depth: 0.18, lights, transoms, bar: 0.07, rail: true});
  /** Round window: white rim that grows wider below, glass with a square of bars. */
  const rose = (f: Front, t: number, y: number, r: number) => {
    f.face(ring(t, y, r), [], -0.22, C.glass); const lune: P2[] = Array.from({length: 17}, (_, k) => { const a = Math.PI * (1 + k / 16); return [t + (r + 0.26) * Math.cos(a), y + (r + 0.26) * Math.sin(a)]; }), inn: P2[] = Array.from({length: 17}, (_, k) => { const a = Math.PI * (2 - k / 16); return [t + r * Math.cos(a), y + r * Math.sin(a)]; }); f.slab([...lune, ...inn], -0.02, 0.07, C.stone);
    const q = [0, 1, 2, 3].map(k => [t + (r - 0.05) * Math.sin(k * Math.PI / 2), y + (r - 0.05) * Math.cos(k * Math.PI / 2)] as P2); q.forEach((p, k) => { const n = q[(k + 1) % 4], l = Math.hypot(n[0] - p[0], n[1] - p[1]), d: P2 = [(n[1] - p[1]) / l * 0.05, -(n[0] - p[0]) / l * 0.05]; f.face([[p[0] - d[0], p[1] - d[1]], [n[0] - d[0], n[1] - d[1]], [n[0] + d[0], n[1] + d[1]], [p[0] + d[0], p[1] + d[1]]].reverse() as P2[], [], -0.15, C.white); });
  };
  /** White edge of a gable, straight above and stepped below, from the eaves at t0 to the ridge at t1. */
  const rake = (f: Front, t0: number, y0: number, t1: number, y1: number, n: number) => {
    const s = Math.sign(t1 - t0), low: P2[] = []; for (let k = 0; k < n; k++) { const a = t0 + (t1 - t0) * k / n, z = t0 + (t1 - t0) * (k + 1) / n, y = y0 + (y1 - y0) * k / n - 0.42; low.push([a, y], [z, y]); }
    const p: P2[] = [...low, [t1, y1 + 0.12], [t0, y0 + 0.12]]; f.prism(s > 0 ? p : [...p].reverse(), -0.06, 0.14, C.stone); f.box(t0 - (s > 0 ? 0.35 : -0.02), t0 + (s > 0 ? -0.02 : 0.35), y0 - 0.55, y0 + 0.2, -0.06, 0.2, C.stone);
  };
  /** Plain sloping white edge, as on the porch. */
  const trim = (f: Front, t0: number, y0: number, t1: number, y1: number) => { const p: P2[] = [[t0, y0 - 0.5], [t1, y1 - 0.5], [t1, y1 + 0.12], [t0, y0 + 0.12]]; f.prism(t1 > t0 ? p : p.reverse(), -0.06, 0.2, C.stone); f.box(t0 - 0.32, t0 + 0.32, y0 - 0.55, y0 + 0.2, -0.06, 0.26, C.stone); };
  const eaves = (f: Front, y: number) => solidBox(f, 0, f.len, y - 0.3, y - 0.04, -0.08, 0.28, C.stone);

  // ==== Drum: arched windows in threes, a white lattice under them, round windows between the roofs, a balustrade and the tall roof
  for (let k = 0; k < 12; k++) {
    const f = wall(corner(k), corner(k + 1)), L = f.len, m = L / 2, wins = [-1.35, 0, 1.35].map(d => round(m + d, 0.82, 20.9, 22.7)), eye = k % 3 !== 0;
    cut(f, rect(0, L, 10, TOP), wins, eye ? [ring(m, 16, 1.1)] : []); wins.forEach(h => f.glaze(h, {frame: C.white, glass: C.glass, depth: 0.2, lights: 1, bar: 0.06, rail: true})); if (eye) rose(f, m, 16, 1.1);
    for (const d of [-1.98, -0.675, 0.675, 1.98]) f.box(m + d - 0.18, m + d + 0.18, 20.9, 22.3, -0.02, 0.1, C.stone); f.box(m - 2.2, m + 2.2, 20.66, 20.86, -0.02, 0.14, C.stone);
    // lattice
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const a = m - 2.25 + i * 0.9, y0 = s > 0 ? 19.1 : 19.85, y1 = s > 0 ? 19.85 : 19.1; f.slab([[a, y0 - 0.1], [a + 0.9, y1 - 0.1], [a + 0.9, y1 + 0.1], [a, y0 + 0.1]], 0, s > 0 ? 0.08 : 0.12, C.stone); }
    for (const s of [-1, 1]) f.box(m + s * 2.42 - 0.16, m + s * 2.42 + 0.16, 18.95, 20, -0.02, 0.14, C.stone);
    f.box(0, L, 23.55, TOP + 0.1, -0.05, 0.16, C.stone); f.dentils(0.1, L - 0.1, 23.3, 23.5, 0.42, 0.5, 0.12, C.stone); f.box(-0.02, 0.4, 23.3, TOP + 0.35, -0.05, 0.24, C.stone); f.box(L - 0.4, L + 0.02, 23.3, TOP + 0.35, -0.05, 0.24, C.stone);
    f.box(0.02, 0.14, 13.4, 23.3, 0.05, 0.16, C.step);
    const at3 = (i: number, a: number, y: number): P3 => [...corner(i, a), y]; poly([at3(k, AP, TOP), at3(k + 1, AP, TOP), at3(k + 1, 10.9, TOP + 0.4), at3(k, 10.9, TOP + 0.4)], C.lead); poly([at3(k, 10.9, TOP + 0.4), at3(k + 1, 10.9, TOP + 0.4), at3(k + 1, 8.75, 27.55), at3(k, 8.75, 27.55)], C.lead);
    poly([at3(k + 1, 8.75, 27.55), at3(k, 8.75, 27.55), at3(k, 9.15, 27.4), at3(k + 1, 9.15, 27.4)].reverse(), C.lead); poly([at3(k, 9.15, 27.4), at3(k + 1, 9.15, 27.4), [0, 0, 41.4]], C.slate);
  }
  { const g = at(0, 0); b.add(new T.CylinderGeometry(0.22, 0.5, 0.7, 10), C.lead, g[0], 41.3, g[1]); b.add(new T.CylinderGeometry(0.2, 0.2, 0.4, 8), C.gold, g[0], 41.75, g[1]); b.add(new T.SphereGeometry(0.55, 12, 8), C.gold, g[0], 42.35, g[1]); b.add(new T.CylinderGeometry(0.04, 0.05, 1.4, 6), C.dark, g[0], 43.4, g[1]); b.add(new T.BoxGeometry(0.6, 0.06, 0.06), C.dark, g[0], 43.7, g[1]); }

  // ==== Nave and choir roofs up to the drum, their side walls and end gables
  const drumU = AP / Math.cos(Math.PI / 6) - HALF * Math.tan(Math.PI / 6), nave = (_u: number, v: number) => RIDGE - SLOPE * Math.abs(v), W = -26.8, E = 27.4, FRONT = -31.95;
  for (const s of [-1, 1]) for (const e of [W, E]) {
    const x = Math.sign(e), o = HALF + 0.25, uo = AP / Math.cos(Math.PI / 6) - o * Math.tan(Math.PI / 6); sheet([[e, 0], [x * AP, 0], [x * AP, s * 3], [x * uo, s * o], [e, s * o]], nave);
    const f = away([e, s * HALF], [x * drumU, s * HALF], [x * 15, 0]); f.wall(rect(0, f.len, 0, EAVE), [], C.brick); eaves(f, EAVE - 0.15);
  }
  for (const e of [W, E]) {
    const f = away([e, HALF], [e, -HALF], [0, 0]), L = f.len, m = L / 2, y0 = e === W ? 10 : 0; f.wall([[0, y0], [L, y0], [L, EAVE], [m, RIDGE], [0, EAVE]], [], C.brick); rake(f, -0.25, EAVE - 0.18, m, RIDGE, 12); rake(f, L + 0.25, EAVE - 0.18, m, RIDGE, 12); f.box(m - 0.3, m + 0.3, RIDGE - 0.2, RIDGE + 0.55, -0.3, 0.16, C.stone);
    if (e === W) { f.box(m - 0.22, m + 0.22, RIDGE + 0.5, RIDGE + 1.2, -0.25, 0.1, C.dark); }
  }

  // ==== West front: a lower bay, the porch before it
  {
    const Y = 15.3, K = 0.66, y = (_u: number, v: number) => Y - K * Math.abs(v), low = Y - K * HALF;
    for (const s of [-1, 1]) { sheet([[FRONT, 0], [W, 0], [W, s * (HALF + 0.25)], [FRONT, s * (HALF + 0.25)]], y); const f = away([FRONT, s * HALF], [W, s * HALF], [-29, 0]), h = opening(f.len / 2 - 0.4, f.len / 2 + 0.4, 6.8, 9.25); cut(f, rect(0, f.len, 0, low), [h]); pane(f, h, 1, [8]); eaves(f, low - 0.15); }
    const f = wall([FRONT, HALF], [FRONT, -HALF]), L = f.len, m = L / 2, wins = [-5.15, -3.55, 3.55, 5.15].map(d => opening(m + d - 0.36, m + d + 0.36, 6.8, 9.25)); cut(f, [[0, 0], [L, 0], [L, low], [m, Y], [0, low]], wins, [ring(m, 11.35, 1.5, 28)]); wins.forEach(h => { pane(f, h, 1, [8]); f.box(h.t - 0.42, h.t + 0.42, 9.27, 9.5, -0.02, 0.05, C.stone); }); rose(f, m, 11.35, 1.5);
    rake(f, -0.25, low - 0.17, m, Y, 15); rake(f, L + 0.25, low - 0.17, m, Y, 15);
    // the saint in his niche on the point of the gable
    const n = round(m, 1.05, 14.85, 16.9), box: P2[] = [[m - 0.85, 14.4], [m + 0.85, 14.4], [m + 0.85, 16.9], [m, 17.7], [m - 0.85, 16.9]]; f.slab(box, -0.55, 0.42, C.stone, [outline(n)]); f.face(outline(n), [], -0.1, C.stone); f.sub([m + 0.85, -0.55], [m - 0.85, -0.55]).face([[0, 14.4], [1.7, 14.4], [1.7, 16.9], [0.85, 17.7], [0, 16.9]], [], 0, C.stone);
    f.put(new T.CylinderGeometry(0.2, 0.28, 1.25, 8).translate(m, 15.5, 0.12), C.stone); f.put(new T.SphereGeometry(0.16, 8, 6).translate(m, 16.25, 0.12), C.stone); f.put(new T.SphereGeometry(0.2, 8, 6).translate(m, 17.85, -0.05), C.stone); f.box(m - 0.95, m + 0.95, 14.2, 14.42, -0.4, 0.5, C.stone);
    // porch
    const P = -35.7, H = 3.7, py = (_u: number, v: number) => 8.7 - 0.86 * Math.abs(v), pe = 8.7 - 0.86 * H; for (const s of [-1, 1]) { sheet([[P, 0], [FRONT, 0], [FRONT, s * (H + 0.2)], [P, s * (H + 0.2)]], py); const g = away([P, s * H], [FRONT, s * H], [-33, 0]), d = opening(g.len / 2 - 0.5, g.len / 2 + 0.5, 0.45, 2.7); cut(g, rect(0, g.len, 0, pe), [d]); g.blind(d, C.door, 0.18); g.surround(d, C.stone, 0.22, 0.06); eaves(g, pe - 0.14); }
    const g = wall([P, H], [P, -H]), c = H, arch = round(c, 3.9, 0.5, 5); g.face([[0, 0], [2 * H, 0], [2 * H, pe], [c, 8.7], [0, pe]], [outline(arch)], 0, C.brick); g.rim(outline(arch), -1.3, -0.02, C.stone, true, (p, q) => Math.abs(p[1] - 0.5) < 1e-6 && Math.abs(q[1] - 0.5) < 1e-6);
    trim(g, -0.2, pe - 0.1, c, 8.62); trim(g, 2 * H + 0.2, pe - 0.1, c, 8.62); const band: P2[] = [...Array.from({length: 17}, (_, k) => { const a = Math.PI * k / 16; return [c + 3.1 * Math.cos(a), 3.05 + 3.1 * Math.sin(a)] as P2; }), ...Array.from({length: 17}, (_, k) => { const a = Math.PI * (1 - k / 16); return [c + 1.95 * Math.cos(a), 3.05 + 1.95 * Math.sin(a)] as P2; })]; g.slab(band, -0.02, 0.1, C.stone);
    for (const s of [-1, 1]) { const a = s < 0 ? -0.03 : c + 1.95, z = s < 0 ? c - 1.95 : 2 * H + 0.03; g.box(a, z, 0.75, 3.05, -0.02, 0.1, C.stone); g.box(a, z, 0, 0.75, -0.02, 0.14, C.step); for (const d of [0.45, 0.75, 1.05]) g.box(s < 0 ? d - 0.07 : 2 * H - d - 0.07, s < 0 ? d + 0.07 : 2 * H - d + 0.07, 0.95, 2.85, 0.09, 0.15, C.stone); }
    for (let k = 1; k < 16; k++) { const a = Math.PI * k / 16, q = new T.BoxGeometry(0.1, 0.42, 0.06); q.translate(0, 2.72, 0).rotateZ(a - Math.PI / 2).translate(c, 3.05, 0.13); g.put(q, C.stone); }
    const i = g.sub([c - 1.95, -1.3], [c + 1.95, -1.3]), dr = opening(0.5, 3.4, 0.52, 2.95); i.wall(outline(round(1.95, 3.9, 0.5, 5)), [dr], C.stone, 0, 0.12); i.blind(dr, C.door, 0.12); for (const x of [1.23, 1.95, 2.68]) i.box(x - 0.03, x + 0.03, 0.55, 2.92, -0.13, -0.05, C.dark); i.hood(round(1.95, 2.9, 0.5, 4.5), C.stone, 0.2, 0.12);
    for (let k = 0; k < 3; k++) solidBox(g, c - 2.6 - k * 0.3, c + 2.6 + k * 0.3, 0, 0.5 - k * 0.16, k ? -0.02 : -1.3, 0.55 + k * 0.33, C.step);
    g.box(c - 0.55, c + 0.55, 8.35, 9.35, -0.3, 0.3, C.stone); g.box(c - 0.62, c + 0.62, 9.25, 9.42, -0.35, 0.36, C.stone); g.box(c - 0.1, c + 0.1, 6.55, 8.2, -0.01, 0.12, C.stone); g.box(c - 0.45, c + 0.45, 7.45, 7.65, 0.02, 0.15, C.stone);
  }

  // ==== Transepts with their portals, north and south
  for (const s of [-1, 1]) {
    const V = 17.35, H = 4.4, Y = 18.1, K = 1.05, y = (u: number, _v: number) => Y - K * Math.abs(u), low = Y - K * H, o = H + 0.2, vo = (AP - o * 0.5) / Math.cos(Math.PI / 6);
    for (const x of [-1, 1]) { sheet([[0, s * V], [0, s * AP], [x * 3, s * AP], [x * o, s * vo], [x * o, s * V]], y); const f = away([x * H, s * V], [x * H, s * 10.2], [0, s * 14]); f.wall(rect(0, f.len, 0, low), [], C.brick); eaves(f, low - 0.17); }
    const f = away([-H, s * V], [H, s * V], [0, 0]), c = H; f.wall([[0, 0], [2 * H, 0], [2 * H, low], [c, Y], [0, low]], [], C.brick); rake(f, -0.2, low - 0.21, c, Y, 13); rake(f, 2 * H + 0.2, low - 0.21, c, Y, 13);
    const P = 20.4, w = 3.8, e = 13.45 - 1.08 * w, py = (u: number, _v: number) => 13.45 - 1.08 * Math.abs(u); for (const x of [-1, 1]) { sheet([[0, s * P], [0, s * V], [x * (w + 0.2), s * V], [x * (w + 0.2), s * P]], py); const g = away([x * w, s * P], [x * w, s * V], [0, s * 19]), h = opening(g.len / 2 - 0.35, g.len / 2 + 0.35, 4.8, 6.75); cut(g, rect(0, g.len, 0, e), [h]); pane(g, h, 1, [6]); eaves(g, e - 0.18); }
    const g = away([-w, s * P], [w, s * P], [0, 0]), wins = [-2.75, 2.75].map(d => opening(w + d - 0.33, w + d + 0.33, 4.8, 6.75)), door = opening(w - 0.85, w + 0.85, 0.5, 3), lit = round(w, 3.5, 4.85, 6.85); cut(g, [[0, 0], [2 * w, 0], [2 * w, e], [w, 13.45], [0, e]], [...wins, door, {...lit, y0: 5.05}], [ring(w, 8.45, 1.05)]); wins.forEach(h => pane(g, h, 1, [6])); pane(g, {...lit, y0: 5.05}, 1); rose(g, w, 8.45, 1.05);
    rake(g, -0.2, e - 0.21, w, 13.45, 12); rake(g, 2 * w + 0.2, e - 0.21, w, 13.45, 12); g.prism([[w - 2.05, 11.15], [w + 2.05, 11.15], [w, 13.36]], -0.04, 0.09, C.stone); g.blind(door, C.door, 0.2); g.box(w - 0.02, w + 0.02, 0.55, 2.95, -0.21, -0.14, C.dark);
    // arch and pillars round the door, white steps in its frame
    const band: P2[] = [...Array.from({length: 17}, (_, k) => { const a = Math.PI * k / 16; return [w + 2.3 * Math.cos(a), 5.05 + 2.3 * Math.sin(a)] as P2; }), ...Array.from({length: 17}, (_, k) => { const a = Math.PI * (1 - k / 16); return [w + 1.8 * Math.cos(a), 5.05 + 1.8 * Math.sin(a)] as P2; })]; g.slab(band, -0.02, 0.35, C.stone); for (const x of [-1, 1]) { g.box(w + x * 2.05 - 0.25, w + x * 2.05 + 0.25, 0, 5.05, -0.02, 0.35, C.stone); g.box(w + x * 1.2 - 0.32, w + x * 1.2 + 0.32, 0.5, 3.9, -0.02, 0.12, C.stone); }
    g.box(w - 1.8, w + 1.8, 4.72, 5.03, -0.02, 0.3, C.stone); g.box(w - 1.52, w + 1.52, 3.02, 3.9, -0.02, 0.12, C.stone); g.box(w - 1.7, w + 1.7, 3.9, 4.15, -0.02, 0.24, C.stone); for (let k = 0; k < 3; k++) solidBox(g, w - 1.6 - k * 0.3, w + 1.6 + k * 0.3, 0, 0.48 - k * 0.16, -0.02, 0.5 + k * 0.33, C.step);
  }

  // ==== Four ambulatories with two round chapels each, aisles along nave and choir
  for (const x of [-1, 1]) for (const s of [-1, 1]) {
    const B: P2 = [4.4, 17.1], D: P2 = [16.35, 10.2], amb = (u: number, v: number) => 11.05 + (17.07 - Math.abs(u) * 0.5 - Math.abs(v) * 0.866) * 0.38, q = ([u, v]: P2): P2 => [x * u, s * v], f = away(q(B), q(D), [0, 0]), L = f.len;
    const slit = [0.17, 0.5, 0.83].map(k => opening(L * k - 0.6, L * k + 0.6, 9.05, 10.3)); cut(f, rect(0, L, 0, 11.05), slit); slit.forEach(h => pane(f, h, 2)); solidBox(f, 0, L, 10.6, 11, -0.08, 0.25, C.stone);
    const c45 = AP / Math.cos(Math.PI / 12) * Math.SQRT1_2; sheet([B, D, [16.35, HALF], [drumU, HALF], [c45, c45], [4.4, (AP - 2.2) / Math.cos(Math.PI / 6)]].map(p => q(p as P2)), amb); { const g = away(q(D), q([16.35, HALF]), [0, 0]), a = amb(16.35, HALF), near = Math.abs(g.a[1] - at(...q(D))[1]) < 0.01; g.wall([[0, 0], [g.len, 0], [g.len, near ? a : 11.05], [0, near ? 11.05 : a]], [], C.brick); }
    // chapels: half rounds under a cone
    for (const m of [3.55, L - 3.55]) { const R = 2.35, p = (k: number, r = R, d = 0): P2 => { const a = Math.PI * k / 7; return [m + r * Math.cos(Math.PI - a), d + r * Math.sin(a)]; }; for (let k = 0; k < 7; k++) { const g = f.sub(p(k), p(k + 1)), h = round(g.len / 2, 0.56, 4.2, 5.95), on = k > 0 && k < 6; cut(g, rect(0, g.len, 0, 6.6), on ? [h] : []); if (on) { pane(g, h); g.box(g.len / 2 - 0.36, g.len / 2 + 0.36, 4.04, 4.2, -0.05, 0.08, C.stone); } solidBox(g, 0, g.len, 6.4, 6.62, -0.08, 0.14, C.stone); f.tris([[...p(k, R + 0.12), 0], [...p(k + 1, R + 0.12), 0], [m, 0, 0]].map(([t, o], i) => [t, i < 2 ? 6.6 : 8.75, i < 2 ? o : 0]) as P3[], C.slate); } }
    // aisle, steep lean-to with a small cross gable
    const e = x < 0 ? -W : E, lean = (_u: number, v: number) => 12.4 - (Math.abs(v) - HALF) * 1.2, V = 10.2, a = away(q([16.35, V]), q([e, V]), [x * 20, 0]), hs = [1.6, 4.1].map(t => round(t, 0.9, 3.4, 6)); const flip = Math.abs(a.a[0] - at(...q([16.35, V]))[0]) > 0.05; const own = flip ? hs.map(h => ({...h, t: a.len - h.t})) : hs; cut(a, rect(0, a.len, 0, lean(0, V)), own); own.forEach(h => pane(a, h)); solidBox(a, 0.05, a.len - 0.05, lean(0, V) - 0.4, lean(0, V) - 0.14, -0.08, 0.28, C.stone); sheet([[16.35, HALF], [e, HALF], [e, V + 0.2], [16.35, V + 0.2]].map(p => q(p as P2)), lean);
    { const g = away(q([e, HALF]), q([e, V]), [0, 0]), near = Math.abs(g.a[1] - at(...q([e, HALF]))[1]) < 0.01, ends = x < 0 ? [opening(g.len / 2 - 0.35, g.len / 2 + 0.35, 5.6, 7.1), opening(g.len / 2 - 0.35, g.len / 2 + 0.35, 1.9, 3.7)] : []; cut(g, [[0, 0], [g.len, 0], [g.len, near ? lean(0, V) : 12.4], [0, near ? 12.4 : lean(0, V)]], ends); ends.forEach(h => pane(g, h, 1)); }
    const far = x < 0 ? 10.9 : s > 0 ? 17.2 : 14, u0 = 21.2, um = (u0 + e) / 2, hw = um - u0, top = 10.7, ey = 8, gy = (u: number, _v: number) => top - (top - ey) / hw * Math.abs(Math.abs(u) - um), back = HALF + (12.4 - top) / 1.2, low = HALF + (12.4 - ey) / 1.2;
    for (const k of [u0, e]) { sheet([[um, back], [um, far], [k, far], [k, low]].map(p => q(p as P2)), gy); const g = away(q([k, V]), q([k, far]), q([um, V])), ws = k === e ? [0.32, 0.72].flatMap(t => [round(g.len * t, 1, 1.4, 3.2), round(g.len * t, 1, 4.7, 6.4)]).filter(() => g.len > 3) : []; cut(g, rect(0, g.len, 0, ey), ws); ws.forEach(h => { pane(g, h, 2); g.box(h.t - 0.56, h.t + 0.56, h.y0 - 0.14, h.y0, -0.05, 0.08, C.stone); }); }
    { const g = away(q([u0, far]), q([e, far]), [0, 0]), l = g.len, h = round(l / 2, 1.1, 3.6, 6.4); cut(g, [[0, 0], [l, 0], [l, ey], [l / 2, top], [0, ey]], [h]); pane(g, h, 2); rake(g, -0.07, ey - 0.13, l / 2, top, 8); rake(g, l + 0.07, ey - 0.1, l / 2, top, 8); }
  }

  // ==== Apse behind the choir: a low walk round a higher half cone; stair turret and bell stone
  {
    const arc = (r: number, k: number, n: number): P2 => { const a = -Math.PI / 2 + Math.PI * k / n; return [E + r * Math.cos(a), r * Math.sin(a)]; }, n = 10;
    for (let k = 0; k < n; k++) {
      const f = wall(arc(6.2, k, n), arc(6.2, k + 1, n)), h = opening(f.len / 2 - 0.4, f.len / 2 + 0.4, 3.4, 5.6), g = wall(arc(4.5, k, n), arc(4.5, k + 1, n)), i = round(g.len / 2, 0.7, 9, 10.6); cut(f, rect(0, f.len, 0, 7.3), k < 9 ? [h] : []); if (k < 9) pane(f, h, 1, [4.9]); solidBox(f, 0, f.len, 7.05, 7.27, -0.08, 0.2, C.stone); g.wall(rect(0, g.len, 7.3, 11.3), [i], C.brick); pane(g, i); solidBox(g, 0, g.len, 11.05, 11.27, -0.08, 0.2, C.stone);
      poly([[...arc(6.3, k, n), 7.3], [...arc(6.3, k + 1, n), 7.3], [...arc(4.5, k + 1, n), 8.4], [...arc(4.5, k, n), 8.4]], C.slate); poly([[...arc(4.7, k, n), 11.3], [...arc(4.7, k + 1, n), 11.3], [E, 0, 15.6]], C.slate);
    }
    const c: P2 = [27.9, 7.7], R = 1.25, p = (k: number, r: number): P2 => [c[0] + r * Math.cos(Math.PI * k / 4), c[1] + r * Math.sin(Math.PI * k / 4)]; for (let k = 0; k < 8; k++) { const f = wall(p(k, R), p(k + 1, R)), h = opening(f.len / 2 - 0.16, f.len / 2 + 0.16, 12.2, 13.6); cut(f, rect(0, f.len, 0, 15), k % 2 ? [] : [h]); if (!(k % 2)) pane(f, h); solidBox(f, 0, f.len, 14.75, 15, -0.08, 0.15, C.stone); poly([[...p(k, R + 0.12), 15], [...p(k + 1, R + 0.12), 15], [...c, 18]], C.slate); }
    const f = wall([E, -HALF], [E, HALF]), m = f.len / 2; f.prism([[m - 0.7, RIDGE - 0.6], [m + 0.7, RIDGE - 0.6], [m + 0.7, 19.8], [m, 20.5], [m - 0.7, 19.8]], -0.75, 0.24, C.brick); f.box(m - 0.8, m + 0.8, 19.6, 19.8, -0.8, 0.3, C.stone);
  }
}
