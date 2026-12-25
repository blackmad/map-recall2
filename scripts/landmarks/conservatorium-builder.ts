/**
 * Conservatorium hotel, Van Baerlestraat 27 (Daniel Knuttel, 1901, built as the Rijkspostspaarbank), BAG pand 0363100012152618, and the
 * house Jan Luijkenstraat beside it (0363100012236413).
 *
 * Rebuilt 2026-12-23 from photographs; the model before had the same narrow round window everywhere, a bright red wall and bare corner
 * bays. Straightened Gemeente Amsterdam panoramas (CC BY 4.0), in the frame of conservatorium-footprints.json (x north-west along the
 * Van Baerlestraat front, z away from that street, y above the pavement): the front b_20241112_0936_Track32_Sphere_00032, 00036 and
 * 00040 and b_20241211_0838_Track03_Sphere_00156; the corner and the Paulus Potterstraat side b_20241211_0838_Track09_Sphere_00007 and
 * 00016; the Jan Luijkenstraat side b_20241211_0838_Track08_Sphere_00008, 00014 and 00016; the rear of the hall TMX7316010203-002463_pano_0003_000247. Roof heights from 3DBAG. The other walls round
 * the rear court cannot be seen from the street and stay plain.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {wordOutlines} from './letter-outlines';
import {Front, outline, rect, round, type Col, type Hole, type P2} from './masonry-front-kit';
import {hull, slabWall, solid} from './shell-front-kit';
import {blocks, post, strip} from './street-course-kit';

type P3 = [number, number, number];
const BRICK: Col = 'brick', STONE: Col = 'stone', GREY: Col = 'concrete', ROUGH: Col = 'ochre', SASH: Col = 'frame', WHITE: Col = 'white', DARK: Col = 'bronze', DOOR: Col = 'red', ROOF: Col = 'slate', BAY: Col = 'green';
/** An opening with a flat arch rising `rise` in the middle. */
const flat = (t: number, w: number, y0: number, y1: number, rise = 0): Hole => ({t, w, y0, y1, rise, seg: 6});
const circle = (t: number, w: number, y0: number, y1: number): Hole => ({...round(t, w, y0, y1), seg: 6});

/** Window with its wooden frame: `lights` side by side under a transom. */
function pane(f: Front, h: Hole, lights: number, transom: number, o = 0, depth = 0.26) {
  f.glaze(h, {frame: SASH, depth, lights, transoms: [transom], bar: h.w < 0.9 ? 0.055 : 0.09, rail: true}, o);
}
/** The stone hood of a window: its head and the first half metre of the jambs, on a stepped springer. */
function hood(f: Front, h: Hole, w = 0.36, jamb = 0.5) {
  const spring = h.y1 - (h.rise ?? 0), head: Hole = {...h, y0: spring - jamb}; f.surround(head, STONE, w, 0.09);
  for (const s of [-1, 1]) f.face(rect(h.t + s * (h.w / 2 + 0.36) - 0.36, h.t + s * (h.w / 2 + 0.36) + 0.36, spring - jamb - 0.3, spring - jamb + 0.02), [], 0.05, STONE);
}
function sill(f: Front, h: Hole, over = 0.2, c: Col = GREY) { strip(f, h.t - h.w / 2 - over, h.t + h.w / 2 + over, h.y0 - 0.2, h.y0, 0, 0.17, c, true); for (const s of [-1, 1]) f.face(rect(h.t + s * (h.w / 2 + 0.24) - 0.24, h.t + s * (h.w / 2 + 0.24) + 0.24, h.y0, h.y0 + 0.32), [], 0.05, STONE); }
/** Pale stone bands in the brick, left out where the openings `gaps` are. */
function bands(f: Front, t0: number, t1: number, y: number, gaps: readonly (readonly [number, number])[], h = 0.24) {
  let t = t0; for (const [a, e] of [...gaps, [t1, t1] as const]) { const n = Math.ceil((a - t) / 12); if (a - t > 0.1) for (let k = 0; k < n; k++) f.face(rect(t + (a - t) * k / n, t + (a - t) * (k + 1) / n - (k + 1 < n ? 0.006 : 0), y, y + h), [], 0.045, STONE); t = Math.max(t, e); }
}

interface Bay {t: number; w: number; door?: boolean}
/** Basement windows, the rough stone foot and the string course over the ground storey. */
function foot(f: Front, t0: number, t1: number, bays: readonly Bay[], o = 0) {
  const doors = bays.filter(b => b.door), cut: [number, number][] = [[t0, t0], ...doors.map((b): [number, number] => [b.t - b.w / 2, b.t + b.w / 2]), [t1, t1]];
  for (let i = 0; i + 1 < cut.length; i++) { const a = cut[i][1], e = cut[i + 1][0]; if (e - a < 0.1) continue; strip(f, a, e, 0, 0.62, o, o + 0.16, GREY, true); f.box(a, e, 1.62, 2.22, 0, o + 0.13, ROUGH); strip(f, a, e, 2.22, 2.42, o, o + 0.2, GREY, true); }
  for (const b of bays) if (!b.door) { strip(f, b.t - b.w / 2 - 0.28, b.t + b.w / 2 + 0.28, 1.46, 1.64, o, o + 0.18, GREY, true); for (const s of [-1, 1]) post(f, b.t + s * (b.w / 2 + 0.14) - 0.14, b.t + s * (b.w / 2 + 0.14) + 0.14, 0.62, 1.46, o, o + 0.16, GREY); }
}
const cellar = (b: Bay): Hole => flat(b.t, b.w, 0.62, 1.46);
function string(f: Front, t0: number, t1: number) { f.run([[-0.1, 6.95], [0.1, 6.95], [0.26, 7.12], [0.26, 7.26], [-0.1, 7.34]], t0, t1, GREY, true); }

/** Main cornice on brackets with the stone balustrade above; `posts` stand on it with their finials. */
function parapet(f: Front, t0: number, t1: number, y: number, posts: readonly number[], rail = true) {
  bands(f, t0, t1, y - 1.2, [], 0.15); blocks(f, t0, t1, y - 0.75, y - 0.05, 0, 0.36, 0.8, STONE); f.run([[-0.1, y - 0.05], [0.4, y - 0.05], [0.52, y + 0.12], [0.52, y + 0.26], [-0.1, y + 0.3]], t0, t1, GREY, true);
  if (!rail) return;
  const s0 = Math.min(...posts), s1 = Math.max(...posts); strip(f, t0, t1, y + 0.28, y + 0.42, -0.2, 0.2, STONE, true); solid(f, s0, s1, y + 1.08, y + 1.26, -0.12, 0.2, STONE);
  const n = Math.round((s1 - s0) / 0.42); for (let k = 0; k < n; k++) { const t = s0 + (s1 - s0) * (k + 0.5) / n; f.put(new T.CylinderGeometry(0.09, 0.12, 0.68, 4, 1, true).translate(t, y + 0.75, 0.04), STONE); }
  for (const t of posts) finial(f, t, y + 0.28, 0.42, 1.1);
}
/** A square stone post with a small carved top. */
function finial(f: Front, t: number, y: number, r: number, h: number, o = 0.04) {
  solid(f, t - r, t + r, y, y + h, o - 0.3, o + 0.3, STONE); f.put(new T.CylinderGeometry(0.02, r * 0.95, h * 0.95, 4, 1, true).rotateY(Math.PI / 4).translate(t, y + h * 1.47, o), STONE); f.put(new T.OctahedronGeometry(r * 0.42).translate(t, y + h * 1.7, o), STONE);
}
/** White wooden dormer with its pointed gable, standing on the slate slope `back` metres behind the wall. */
function dormer(f: Front, t: number, y: number, back: number) {
  const h = circle(t, 0.66, y + 0.25, y + 1.42), ring: P2[] = [[t - 0.55, y], [t + 0.55, y], [t + 0.55, y + 1.35], [t, y + 2.45], [t - 0.55, y + 1.35]], o = -back;
  f.wall(ring, [h], WHITE, o, 0.1); f.rim(ring, o - 1.9, o, WHITE); pane(f, h, 2, y + 0.98, o, 0.09);
  for (const s of [-1, 1]) f.quad(...(s < 0 ? [[t - 0.78, y + 1.12, o + 0.16], [t, y + 2.7, o + 0.16], [t, y + 2.42, o + 0.16], [t - 0.62, y + 1.12, o + 0.16]] : [[t + 0.78, y + 1.12, o + 0.16], [t + 0.62, y + 1.12, o + 0.16], [t, y + 2.42, o + 0.16], [t, y + 2.7, o + 0.16]]) as [P3, P3, P3, P3], WHITE);
  f.put(new T.CylinderGeometry(0, 0.07, 0.7, 4, 1, true).translate(t, y + 2.75, o + 0.08), WHITE);
}

/** Storeys of the long street walls: round-arched ground floor, two floors of wide windows under stone hoods. */
function longWall(f: Front, wide: readonly number[], single: readonly number[], {door = -1, vents = true} = {}) {
  const L = f.len, bays: Bay[] = [...wide.map(t => ({t, w: 2.8})), ...single.map((t, i) => ({t, w: 1.35, door: i === door}))].sort((a, b) => a.t - b.t);
  const ground = bays.map(b => b.door ? circle(b.t, b.w, 0.3, 6.1) : b.w > 2 ? flat(b.t, b.w, 2.62, 6.1, 1.25) : circle(b.t, b.w, 2.62, 6.1)), first = bays.map(b => flat(b.t, b.w, 8.1, 11.7, b.w > 2 ? 0.36 : 0.24)), second = bays.map(b => flat(b.t, b.w, 13.5, 17.1, b.w > 2 ? 0.42 : 0.26)), eyes = vents ? wide.map(t => circle(t, 0.62, 12.62, 13.0)) : [];
  slabWall(f, rect(0, L, 0, 19.2), [...bays.filter(b => !b.door).map(cellar), ...ground, ...first, ...second], BRICK, 0.26);
  bays.forEach((b, i) => {
    const n = b.w > 2 ? 3 : 1, [g, u, v] = [ground[i], first[i], second[i]]; if (!b.door) { const c = cellar(b); f.glaze(c, {frame: DARK, glass: 'glass', depth: 0.24, lights: n, bar: 0.07, rail: true}); }
    hood(f, g, 0.38, 0.12); if (b.door) entrance(f, g); else { pane(f, g, n, 4.9); sill(f, g); } hood(f, u); pane(f, u, n, 10.5); sill(f, u); hood(f, v); pane(f, v, n, 15.85); sill(f, v);
  });
  for (const h of eyes) { f.face([[h.t - 0.3, 12.64], [h.t + 0.3, 12.64], [h.t + 0.2, 12.92], [h.t - 0.2, 12.92]], [], 0.05, DARK); f.surround({...flat(h.t, 0.62, 12.62, 12.96, 0.2), seg: 4}, STONE, 0.12, 0.08); }
  foot(f, 0, L, bays); string(f, 0, L); const gap = (r: number): [number, number][] => bays.map(b => [b.t - b.w / 2 - r, b.t + b.w / 2 + r]);
  bands(f, 0, L, 4.62, gap(0.38)); bands(f, 0, L, 10.55, gap(0.7)); bands(f, 0, L, 12.2, []); bands(f, 0, L, 15.9, gap(0.7)); bands(f, 0, L, 8.0, gap(0.5)); bands(f, 0, L, 13.4, gap(0.5));
}
/** A brown wooden street door under a round fanlight. */
function entrance(f: Front, h: Hole) {
  pane(f, {...h, y0: 4.75}, 2, 5.0); strip(f, h.t - h.w / 2, h.t + h.w / 2, 4.55, 4.75, -0.26, -0.06, STONE); pane(f, flat(h.t, h.w, 3.2, 4.55), 2, 4.1); f.face(rect(h.t - h.w / 2, h.t + h.w / 2, h.y0, 3.2), [], -0.24, DOOR);
  for (const s of [-1, 1]) for (const [a, e] of [[0.5, 1.3], [1.5, 2.95]]) f.box(h.t + s * h.w * 0.24 - h.w * 0.17, h.t + s * h.w * 0.24 + h.w * 0.17, a, e, -0.24, -0.18, DOOR); strip(f, h.t - h.w / 2 - 0.2, h.t + h.w / 2 + 0.2, 0, 0.3, 0, 0.5, GREY, true);
}

/** Arches of a corbel table with quoins either side: the upper part shared by the corner pavilions. */
function quoins(f: Front, t0: number, t1: number, y0: number, y1: number) { post(f, t0, t1, y0, y1, 0, 0.12, STONE); }

/** One street side of the square north pavilion. */
function northPavilion(f: Front, bayWindow: boolean) {
  const L = f.len, c = L / 2, pair = [-0.82, 0.82].map(d => flat(c + d, 1.36, 8.1, 11.35)), top = flat(c, 3.2, 13.35, 16.95, 0.5), lancets = [-1.38, -0.46, 0.46, 1.38].map(d => circle(c + d, 0.62, 19.75, 21.95)), low = flat(c, 3.3, 2.5, 6.15, 1.1), cel = {t: c, w: 3};
  slabWall(f, rect(0, L, 0, 23.0), [...(bayWindow ? [] : [cellar(cel), low]), ...pair, top, ...lancets], BRICK, 0.26); if (!bayWindow) f.glaze(cellar(cel), {frame: DARK, depth: 0.24, lights: 3, bar: 0.07, rail: true}); foot(f, 0, L, bayWindow ? [{t: c, w: 5.3, door: true}] : [cel]);
  // stone ground storey
  const sides: [number, number][] = bayWindow ? [[0, c - 2.7], [c + 2.7, L]] : [[0, c - 2.1], [c + 2.1, L]]; for (const [a, e] of sides) f.box(a, e, 2.42, 6.95, 0, 0.1, STONE);
  if (bayWindow) oriel(f, c); else { f.slab([[c - 2.1, 2.42], [c + 2.1, 2.42], [c + 2.1, 6.95], [c - 2.1, 6.95]], 0, 0.1, STONE, [outline(low, 0.05)]); pane(f, low, 3, 5.0); f.surround(low, STONE, 0.3, 0.2); }
  string(f, 0, L); strip(f, 0, L, 7.34, 7.95, 0, 0.08, STONE);
  for (const h of pair) pane(f, h, 1, 10.35); post(f, c - 0.19, c + 0.19, 7.95, 11.35, -0.1, 0.16, STONE); for (const s of [-1, 1]) { post(f, c + s * 1.68 - 0.17, c + s * 1.68 + 0.17, 7.95, 11.35, 0, 0.1, STONE); f.slab(outline({...flat(c + s * 0.82, 1.6, 11.36, 12.1, 0.55), seg: 6}), 0, 0.12, STONE); }
  strip(f, c - 2.2, c + 2.2, 12.25, 12.5, 0, 0.14, GREY, true); for (const d of [-1.05, 0, 1.05]) f.box(c + d - 0.42, c + d + 0.42, 12.55, 13.1, 0, 0.1, STONE); strip(f, c - 1.8, c + 1.8, 13.15, 13.35, 0, 0.16, GREY, true);
  pane(f, top, 3, 15.75); hood(f, top, 0.42, 0.6); for (const s of [-1, 1]) for (let k = 0; k < 4; k++) f.face(rect(c + s * 1.83 - 0.2 - (k % 2) * 0.12, c + s * 1.83 + 0.2 + (k % 2) * 0.12, 13.5 + k * 0.5, 13.92 + k * 0.5), [], 0.05, STONE);
  for (const [t0, t1] of [[0, 0.85], [L - 0.85, L]] as const) quoins(f, t0, t1, 7.95, 18.4);
  for (const y of [10.6, 13.2, 15.9]) bands(f, 0.85, L - 0.85, y, [[c - 2.35, c + 2.35]]);
  const n = 7, p = (L - 1.7) / n; for (let k = 0; k < n; k++) f.slab(outline({...circle(0.85 + p * (k + 0.5), p * 0.72, 17.75, 18.3), seg: 5}), 0, 0.06, STONE); strip(f, 0.85, L - 0.85, 18.35, 18.7, 0, 0.2, STONE); f.run([[-0.1, 18.7], [0.3, 18.7], [0.46, 18.95], [0.46, 19.15], [-0.1, 19.35]], -0.1, L + 0.1, GREY);
  // attic with four small round-headed windows, its cornice and balustrade
  for (const h of lancets) { pane(f, h, 1, 21.2, 0, 0.2); } for (const d of [-1.84, -0.92, 0, 0.92, 1.84]) post(f, c + d - 0.13, c + d + 0.13, 19.5, 21.7, 0, 0.12, STONE); strip(f, c - 2.0, c + 2.0, 19.42, 19.72, 0, 0.16, STONE, true); strip(f, c - 2.0, c + 2.0, 21.98, 22.2, 0, 0.14, STONE, true);
  for (const t of [0.42, L - 0.42]) post(f, t - 0.3, t + 0.3, 19.35, 21.7, 0, 0.14, STONE);
  blocks(f, 0, L, 22.3, 22.6, 0, 0.3, 0.6, STONE); f.run([[-0.1, 22.6], [0.36, 22.6], [0.5, 22.8], [0.5, 23.0], [-0.1, 23.04]], -0.1, L + 0.1, GREY);
  const by = 23.02; for (const [a, e] of [[0.5, c - 1.7], [c + 1.7, L - 0.5]] as const) { solid(f, a, e, by + 0.72, by + 0.9, -0.1, 0.16, STONE); const m = Math.round((e - a) / 0.4); for (let k = 0; k < m; k++) f.put(new T.CylinderGeometry(0.08, 0.11, 0.72, 4, 1, true).translate(a + (e - a) * (k + 0.5) / m, by + 0.36, 0.03), STONE); }
  finial(f, 0.4, by, 0.36, 1.05); finial(f, L - 0.4, by, 0.36, 1.05);
  // stone gable dormer
  const g = [-0.48, 0.48].map(d => circle(c + d, 0.62, 24.1, 25.95)), ring: P2[] = [[c - 1.35, by], [c + 1.35, by], [c + 1.35, 26.3], [c + 1.15, 26.75], [c, 29.3], [c - 1.15, 26.75], [c - 1.35, 26.3]];
  f.wall(ring, g, STONE, 0.02, 0.2); f.rim(ring, -2.6, 0.02, STONE); for (const h of g) pane(f, h, 1, 25.3, 0.02, 0.18); strip(f, c - 1.5, c + 1.5, 26.2, 26.42, 0.02, 0.2, STONE, true); strip(f, c - 1.35, c + 1.35, 23.75, 23.95, 0.02, 0.18, STONE, true); f.put(new T.OctahedronGeometry(0.26).translate(c, 29.4, -0.1), STONE); f.disc(c, 27.35, 0.28, 0.07, GREY, 8);
}
/** The stone bay window at the foot of the corner. */
function oriel(f: Front, c: number) {
  const out = 1.05, y0 = 0, y1 = 6.95, plan: [number, number][] = [[c - 2.7, 0.05], [c - 1.65, out], [c + 1.65, out], [c + 2.7, 0.05]];
  for (let i = 0; i < 3; i++) {
    const [p, q] = [plan[i], plan[i + 1]], g = f.sub(p, q), L = g.len, m = L / 2, h = flat(m, i === 1 ? 2.5 : 0.85, 2.6, 5.95); g.wall(rect(0, L, y0, y1), [h], STONE, 0, 0.2); pane(g, h, i === 1 ? 3 : 1, 5.1, 0, 0.18);
    strip(g, 0, L, 0, 1.6, 0, 0.1, GREY); strip(g, 0, L, 1.6, 2.4, 0, 0.12, ROUGH); strip(g, 0, L, 2.4, 2.6, 0, 0.18, GREY); strip(g, 0, L, 6.15, 6.3, 0, 0.08, STONE); strip(g, -0.05, L + 0.05, 6.65, 6.95, 0, 0.24, GREY, true);
  }
  const at = (t: number, o: number, y: number): P3 => [t, y, o], [a, b, d, e] = plan; f.tris([at(...a, 7.0), at(...b, 7.0), at(c - 1.3, 0.1, 7.75)], GREY); f.quad(at(...b, 7.0), at(...d, 7.0), at(c + 1.3, 0.1, 7.75), at(c - 1.3, 0.1, 7.75), GREY); f.tris([at(...d, 7.0), at(...e, 7.0), at(c + 1.3, 0.1, 7.75)], GREY);
}

/** One face of the canted south corner, up to its steep gable with a round window. */
function cornerFace(f: Front, mid: number, quoin: readonly (readonly [number, number])[]) {
  const L = f.len, c = mid, low = flat(c, 1.75, 2.6, 6.15, 0.75), first = flat(c, 1.72, 8.45, 11.85), second = flat(c, 1.86, 14.2, 17.75, 0.32), pair = [-0.42, 0.42].map(d => circle(c + d, 0.6, 20.8, 23.0)), cel = {t: c, w: 1.6}, g = Math.min(c, L - c, 2.35), foot0: P2[] = [[0, 0], [L, 0], [L, 24.2]];
  const ring: P2[] = [...foot0, [c + g, 24.2], [c + g - 0.12, 25.1], [c + 0.3, 29.5], [c - 0.3, 29.5], [c - g + 0.12, 25.1], [c - g, 24.2], [0, 24.2]];
  slabWall(f, ring, [cellar(cel), low, first, second, ...pair], BRICK, 0.26); f.glaze(cellar(cel), {frame: DARK, depth: 0.24, lights: 2, bar: 0.07, rail: true}); foot(f, 0, L, [cel]);
  f.slab(rect(0, L, 2.42, 6.95), 0, 0.1, STONE, [outline(low, 0.05)]); pane(f, low, 2, 4.95); f.surround(low, STONE, 0.28, 0.18); string(f, 0, L); strip(f, 0, L, 7.34, 7.95, 0, 0.08, STONE);
  pane(f, first, 2, 10.75); strip(f, c - 1.2, c + 1.2, 8.22, 8.42, 0, 0.18, GREY, true); f.surround({...first, y0: 8.45}, STONE, 0.22, 0.1); f.slab(outline(flat(c, 2.0, 12.08, 12.85, 0.55)), 0, 0.12, STONE); strip(f, c - 1.2, c + 1.2, 13.1, 13.3, 0, 0.16, GREY, true); f.box(c - 1.0, c + 1.0, 13.35, 13.95, 0, 0.08, STONE); strip(f, c - 1.15, c + 1.15, 13.98, 14.18, 0, 0.18, GREY, true);
  pane(f, second, 2, 16.45); hood(f, second, 0.36, 0.5);
  for (const [a, e] of quoin) quoins(f, a, e, 7.95, 20.1);
  const n = Math.max(3, Math.round((L - 1.4) / 0.95)), p = (L - 1.4) / n; for (let k = 0; k < n; k++) f.slab(outline({...circle(0.7 + p * (k + 0.5), p * 0.68, 18.55, 19.2), seg: 5}), 0, 0.06, STONE); strip(f, 0, L, 19.3, 19.62, 0, 0.18, STONE); f.run([[-0.1, 19.62], [0.3, 19.62], [0.44, 19.9], [0.44, 20.12], [-0.1, 20.4]], -0.05, L + 0.05, GREY);
  for (const h of pair) pane(f, h, 1, 22.3, 0, 0.2); for (const d of [-0.86, 0, 0.86]) post(f, c + d - 0.12, c + d + 0.12, 20.55, 22.75, 0, 0.12, STONE); strip(f, c - 1.0, c + 1.0, 20.5, 20.76, 0, 0.16, STONE, true); strip(f, c - 1.02, c + 1.02, 23.03, 23.2, 0, 0.14, STONE, true);
  f.run([[-0.1, 23.7], [0.2, 23.7], [0.34, 23.95], [0.34, 24.15], [-0.1, 24.25]], -0.05, L + 0.05, GREY);
  // the gable: copings, the round window, the block on top
  f.disc(c, 25.6, 0.46, 0.08, 'glass', 12); f.put(new T.TorusGeometry(0.56, 0.12, 5, 14).translate(c, 25.6, 0.08), STONE); f.put(new T.TorusGeometry(0.42, 0.05, 4, 12).translate(c, 25.6, 0.12), WHITE);
  for (const s of [-1, 1]) { const q: P2[] = [[c + s * (g + 0.14), 24.95], [c + s * 0.32, 29.75], [c + s * 0.32, 29.3], [c + s * (g - 0.28), 24.95]]; f.slab(s < 0 ? [...q].reverse() : q, -0.4, 0.14, STONE); solid(f, c + s * (g - 0.05) - 0.24, c + s * (g - 0.05) + 0.24, 24.2, 25.1, -0.4, 0.16, STONE); }
  f.face([[c - 0.62, 28.2], [c + 0.62, 28.2], [c + 0.3, 29.0], [c - 0.3, 29.0]], [], 0.05, STONE); solid(f, c - 0.42, c + 0.42, 29.4, 30.0, -0.45, 0.2, STONE); f.put(new T.CylinderGeometry(0.3, 0.42, 0.5, 6).rotateX(Math.PI / 2).translate(c, 30.15, -0.12), STONE);
}

/** The stone middle of the front: deep round arch over two tiers of windows, a tall gable, the door below. */
function middle(f: Front) {
  const L = f.len, c = L / 2, X = (d: number) => c + d, door = circle(c, 2.45, 0.2, 5.1), slits = [-3.05, 3.05].map(d => circle(X(d), 0.8, 2.95, 5.0)), rows = [[7.85, 11.7], [13.0, 16.85]] as const, lights = [[-2.02, 0.98], [0, 2.32], [2.02, 0.98]] as const;
  const tall = rows.flatMap(([y0, y1]) => lights.map(([d, w]) => flat(X(d), w, y0, y1))), trio = [[-0.98, 24.75], [0, 25.45], [0.98, 24.75]].map(([d, y]) => circle(X(d), 0.58, 23.15, y)), fan = [-1.36, -0.82, -0.28, 0.28, 0.82, 1.36].map(d => circle(X(d), 0.36, 17.75, 17.95 + Math.sqrt(Math.max(0, 1.72 ** 2 - d * d)) * 0.95));
  const ring: P2[] = [[0, 0], [L, 0], [L, 22.3], [X(4.2), 22.6], [X(1.3), 28.0], [X(1.3), 29.25], [X(0.6), 29.25], [X(0.5), 30.2], [X(-0.5), 30.2], [X(-0.6), 29.25], [X(-1.3), 29.25], [X(-1.3), 28.0], [X(-4.2), 22.6], [0, 22.3]];
  slabWall(f, ring, [door, ...slits, ...tall, ...fan, ...trio], STONE, 0.3);
  strip(f, 0, X(-1.9), 0, 0.62, 0, 0.16, GREY, true); strip(f, X(1.9), L, 0, 0.62, 0, 0.16, GREY, true); for (const [a, e] of [[0, X(-1.9)], [X(1.9), L]] as const) { f.box(a, e, 0.62, 2.2, 0, 0.13, ROUGH); strip(f, a, e, 2.2, 2.42, 0, 0.22, STONE, true); }
  f.surround(door, STONE, 0.34, 0.16); f.surround({...door, w: 3.13, y1: 5.44, rise: 1.565}, STONE, 0.3, 0.28); f.glaze({...door, y0: 3.75}, {frame: SASH, depth: 0.28, lights: 4, transoms: [3.95], bar: 0.09, rail: true}); strip(f, X(-1.22), X(1.22), 3.55, 3.75, -0.28, -0.1, SASH); f.face(rect(X(-1.22), X(1.22), 0.2, 3.55), [], -0.3, 'dark'); for (const s of [-1, 1]) f.box(X(s * 1.02) - 0.18, X(s * 1.02) + 0.18, 0.2, 3.55, -0.3, -0.16, SASH); f.box(X(-1.5), X(1.5), 0, 0.2, 0, 0.6, GREY);
  for (const h of slits) { pane(f, h, 1, 4.3, 0, 0.28); f.surround(h, STONE, 0.18, 0.1); strip(f, h.t - 0.62, h.t + 0.62, 2.72, 2.92, 0, 0.18, GREY, true); }
  string(f, 0, L); strip(f, 0, L, 7.34, 7.6, 0, 0.16, STONE);
  tall.forEach((h, i) => pane(f, h, i % 3 === 1 ? 2 : 1, h.y0 + (i < 3 ? 2.55 : 2.45), 0, 0.28)); for (const d of [-1.35, 1.35]) { post(f, X(d) - 0.17, X(d) + 0.17, 7.7, 11.8, 0, 0.22, STONE); post(f, X(d) - 0.17, X(d) + 0.17, 13.0, 17.0, 0, 0.22, STONE); f.box(X(d) - 0.26, X(d) + 0.26, 11.9, 12.75, 0, 0.42, STONE); }
  strip(f, X(-2.7), X(2.7), 11.85, 12.1, 0, 0.24, STONE, true); strip(f, X(-2.7), X(2.7), 12.72, 12.98, 0, 0.3, GREY, true); strip(f, X(-2.7), X(2.7), 17.05, 17.4, 0, 0.32, STONE, true);
  for (const h of fan) pane(f, h, 1, h.y1 - 0.5, 0, 0.28);
  // the big arch in two rolls, its rays, the side posts
  const span = {...round(c, 5.6, 7.6, 20.55), seg: 12}; f.surround(span, STONE, 0.42, 0.3); f.surround({...span, w: 6.44, y1: 20.97, rise: 3.22}, STONE, 0.36, 0.48);
  for (let k = 0; k < 13; k++) { const a = Math.PI * (k + 0.3) / 13, e = Math.PI * (k + 0.7) / 13, p = (q: number, r: number): P2 => [c + r * Math.cos(q), 17.75 + r * Math.sin(q)]; f.slab([p(a, 1.95), p(a, 2.6), p(e, 2.6), p(e, 1.95)], 0, 0.12, STONE); }
  for (const s of [-1, 1]) {
    post(f, X(s * 4.05) - 0.27, X(s * 4.05) + 0.27, 13.3, 17.7, 0, 0.2, STONE); strip(f, X(s * 4.05) - 0.42, X(s * 4.05) + 0.42, 13.0, 13.3, 0, 0.3, STONE, true); strip(f, X(s * 4.05) - 0.42, X(s * 4.05) + 0.42, 17.7, 18.0, 0, 0.32, STONE, true); f.put(new T.CylinderGeometry(0, 0.3, 0.75, 4, 1, true).rotateY(Math.PI / 4).translate(X(s * 4.05), 18.37, 0.1), STONE);
    f.box(X(s * 4.05) - 0.5, X(s * 4.05) + 0.5, 11.95, 12.7, 0, 0.08, STONE); f.slab([[X(s * 4.1), 18.95], [X(s * 4.1) + 0.45, 19.4], [X(s * 4.1), 19.85], [X(s * 4.1) - 0.45, 19.4]], 0, 0.07, STONE);
    const a = s < 0 ? 0 : X(3.7), e = s < 0 ? X(-3.7) : L; f.run([[-0.1, 20.2], [0.16, 20.2], [0.32, 20.4], [0.32, 20.6], [-0.1, 20.75]], a - (s < 0 ? 0.1 : 0), e + (s > 0 ? 0.1 : 0), GREY); solid(f, s < 0 ? -0.12 : L - 1.0, s < 0 ? 1.0 : L + 0.12, 22.1, 22.42, -0.5, 0.2, GREY); finial(f, X(s * 4.45), 22.42, 0.3, 0.75, -0.1);
    const q: P2[] = [[X(s * 4.32), 22.55], [X(s * 1.42), 28.0], [X(s * 1.1), 28.0], [X(s * 3.98), 22.55]]; f.slab(s < 0 ? [...q].reverse() : q, -0.4, 0.18, GREY);
  }
  // three lancets under a stepped moulding, the crown of the gable
  for (const h of trio) { pane(f, h, 1, h.y1 - 0.6, 0, 0.28); f.surround(h, STONE, 0.13, 0.1); } strip(f, X(-1.75), X(1.75), 22.75, 23.05, 0, 0.26, GREY, true); f.box(X(-1.5), X(1.5), 21.75, 22.7, 0, 0.12, STONE); for (const [a, e, y] of [[-1.7, -0.62, 25.2], [-0.62, 0.62, 25.95], [0.62, 1.7, 25.2]]) strip(f, X(a), X(e), y, y + 0.22, 0, 0.24, STONE, true);
  strip(f, X(-1.45), X(1.45), 27.75, 28.0, -0.4, 0.22, GREY, true); solid(f, X(-1.4), X(1.4), 29.2, 29.42, -0.42, 0.2, GREY); f.box(X(-0.35), X(0.35), 26.55, 27.25, 0, 0.1, STONE); f.box(X(-0.28), X(0.28), 28.3, 29.1, 0, 0.14, GREY); solid(f, X(-0.72), X(0.72), 30.15, 30.35, -0.42, 0.14, GREY); f.put(new T.CylinderGeometry(0.12, 0.42, 0.85, 6).translate(c, 30.75, -0.15), STONE); f.put(new T.OctahedronGeometry(0.3).translate(c, 31.3, -0.15), STONE);
  // boards beside the door
  f.box(X(2.35), X(4.45), 1.25, 1.95, 0.13, 0.2, DARK); f.tris(wordOutlines('CONSERVATORIUM', 0.2, 1.75).parts.flatMap(p => p.tris.flatMap(k => k.map(([u, v]): P3 => [X(3.4) + u, 1.52 + v, 0.245]))), WHITE); f.box(X(-4.4), X(-2.5), 1.25, 1.9, 0.13, 0.2, DARK);
  for (const s of [-1, 1]) { f.put(new T.CylinderGeometry(0.05, 0.05, 2.6, 5).rotateX(0.5).translate(X(s * 4.3), 7.9, 0.75), DARK); f.quad([X(s * 4.3) - 0.03, 8.9, 1.3], [X(s * 4.3) + 0.5, 8.4, 1.25], [X(s * 4.3) + 0.45, 6.3, 0.75], [X(s * 4.3) - 0.03, 6.8, 0.3], DARK); }
}

/** The plainer wing in the Jan Luijkenstraat: three-light windows with stone crosses, single stair windows, an arched door. */
function rearWing(f: Front) {
  const L = f.len, z = (v: number) => 35.4 - v, wide = [31.7, 27.8, 23.8, 19.7, 14.3, 9.8].map(z), single = [5.45, 3.15].map(z), W = 2.55, w1 = 1.0, door = circle(wide[3], 1.9, 0.3, 3.75);
  type Row = readonly [number, number]; const rows: Row[] = [[2.5, 6.0], [7.2, 11.0], [12.2, 15.95]], holes: {h: Hole; n: number; cross: number[]}[] = [];
  wide.forEach((t, i) => rows.forEach(([a, e], k) => { if (i === 3 && k === 0) holes.push({h: flat(t, W, 4.75, 6.0), n: 3, cross: []}); else holes.push({h: flat(t, W, a, e), n: 3, cross: k ? [a + 1.3, a + 2.3] : [a + 1.45, a + 2.2]}); }));
  single.forEach((t, i) => { for (const [a, e] of [[3.75, 6.0], [7.35, 10.95], [12.3, 15.9]] as Row[]) if (!(a < 4 && i)) holes.push({h: flat(t, w1, a, e), n: 1, cross: [a + (e - a) * 0.36, a + (e - a) * 0.6]}); });
  const side = circle(single[1], 1.0, 0.2, 3.6), cellars = wide.filter((_, i) => i !== 3).map(t => cellar({t, w: 2.4})); slabWall(f, rect(0, L, 0, 18.3), [...holes.map(q => q.h), door, side, ...cellars], BRICK, 0.26);
  for (const {h, n, cross} of holes) {
    f.glaze(h, {frame: SASH, depth: 0.26, lights: 1, transoms: [h.y0 + (h.y1 - h.y0) * 0.5], bar: n > 1 ? 0.09 : 0.055, rail: true}); for (let k = 1; k < n; k++) post(f, h.t - h.w / 2 + h.w * k / n - 0.08, h.t - h.w / 2 + h.w * k / n + 0.08, h.y0, h.y1, -0.17, -0.04, GREY); for (const y of cross) strip(f, h.t - h.w / 2, h.t + h.w / 2, y - 0.07, y + 0.07, -0.17, -0.03, GREY);
    strip(f, h.t - h.w / 2 - 0.3, h.t + h.w / 2 + 0.3, h.y1, h.y1 + 0.3, 0, 0.08, STONE, true); strip(f, h.t - h.w / 2 - 0.25, h.t + h.w / 2 + 0.25, h.y0 - 0.18, h.y0, 0, 0.16, GREY, true); for (const s of [-1, 1]) for (const y of [h.y0, h.y1 - 0.32, (h.y0 + h.y1) / 2 - 0.15]) f.face(rect(h.t + s * (h.w / 2 + 0.17) - 0.17, h.t + s * (h.w / 2 + 0.17) + 0.17, y, y + 0.32), [], 0.05, STONE);
  }
  for (const c of cellars) f.glaze(c, {frame: DARK, depth: 0.24, lights: 3, bar: 0.07, rail: true}); foot(f, 0, L, [...wide.map((t, i) => ({t, w: i === 3 ? 2.9 : 2.4, door: i === 3})), {t: single[1], w: 1.3, door: true}]); string(f, 0, L);
  f.slab([[door.t - 1.45, 0], [door.t + 1.45, 0], [door.t + 1.45, 4.3], [door.t - 1.45, 4.3]].map(p => p as P2), 0, 0.14, STONE, [outline({...door, y0: 0.001})]); for (const [d, y] of [[door, 2.65], [side, 2.5]] as const) { pane(f, {...d, y0: y}, 2, y + 0.3); strip(f, d.t - d.w / 2, d.t + d.w / 2, y - 0.16, y, -0.26, -0.1, DOOR); f.face(rect(d.t - d.w / 2, d.t + d.w / 2, d.y0, y - 0.16), [], -0.24, DOOR); for (const s of d === door ? [-1, 1] : [0]) for (const [a, e] of [[0.55, 1.2], [1.4, 2.25]]) f.box(d.t + s * 0.47 - 0.34, d.t + s * 0.47 + 0.34, a, e, -0.24, -0.18, DOOR); strip(f, d.t - d.w / 2 - 0.15, d.t + d.w / 2 + 0.15, 0, d.y0, 0, 0.4, GREY, true); }
  const gap: [number, number][] = [...wide.map((t): [number, number] => [t - W / 2 - 0.3, t + W / 2 + 0.3]), ...single.map((t): [number, number] => [t - 0.8, t + 0.8])]; for (const y of [4.35, 8.9, 13.95, 11.75]) bands(f, 0, L, y, y === 11.75 ? [] : gap); for (const t of wide.slice(0, 3)) for (const y of [6.62, 11.5]) f.disc(t, y, 0.2, 0.07, DARK, 8);
  parapet(f, 0, L, 17.95, [], false); for (const t of [z(17), z(12), z(2.2)]) f.box(t - 0.07, t + 0.07, 0, 17.2, 0.05, 0.2, GREY); for (const t of [z(29), z(21.5), z(9.8)]) dormer(f, t, 18.9, 0.7);
}

/** The gabled hall at the end of the Paulus Potterstraat side. */
function hall(f: Front) {
  const L = f.len, c = 5.35, X = (d: number) => c + d, low = [-1.5, 0, 1.5].flatMap(d => [flat(X(d), 1.28, 2.55, 4.45), flat(X(d), 1.28, 4.75, 6.7)]), up = [-1.5, 0, 1.5].flatMap(d => [flat(X(d), 1.1, 8.3, 10.1), flat(X(d), 1.1, 10.95, 12.75)]), arches = [-1.75, -1.05, -0.35, 0.35, 1.05, 1.75].map(d => circle(X(d), 0.5, 13.15, 14.9 - Math.abs(d) * 0.22)), top = [[-0.92, 17.5], [0, 18.15], [0.92, 17.5]].map(([d, y]) => circle(X(d), 0.6, 16.1, y)), cel = {t: c, w: 3};
  const ring: P2[] = [[0, 0], [L, 0], [L, 15.1], [L - 0.35, 15.1], [X(2.05), 20.0], [X(2.05), 20.6], [X(1.0), 22.0], [X(0.55), 22.9], [X(-0.55), 22.9], [X(-1.0), 22.0], [X(-2.05), 20.6], [X(-2.05), 19.4], [0.9, 15.1], [0, 15.1]];
  slabWall(f, ring, [cellar(cel), ...low, ...up, ...arches, ...top], BRICK, 0.26); f.glaze(cellar(cel), {frame: DARK, depth: 0.24, lights: 3, bar: 0.07, rail: true}); foot(f, 0, L, [cel]); string(f, 0, L); strip(f, 0, L, 7.34, 7.95, 0, 0.08, STONE);
  for (const [a, e] of [[0, X(-2.35)], [X(2.35), L]] as const) { f.box(a, e, 2.42, 6.95, 0, 0.1, STONE); } for (const [a, e] of [[0, 1.0], [L - 1.0, L]] as const) quoins(f, a, e, 7.95, 14.4);
  for (const h of [...low, ...up]) pane(f, h, 1, h.y0 + (h.y1 - h.y0) * 0.7); for (const h of [...arches, ...top]) pane(f, h, 1, h.y1 - 0.55, 0, 0.24);
  for (const d of [-0.75, 0.75]) { post(f, X(d) - 0.11, X(d) + 0.11, 2.5, 6.95, 0, 0.1, STONE); post(f, X(d) - 0.19, X(d) + 0.19, 8.0, 13.0, 0, 0.1, STONE); } strip(f, X(-2.35), X(2.35), 4.45, 4.75, 0, 0.12, STONE); strip(f, X(-2.35), X(2.35), 6.7, 6.95, 0, 0.12, STONE);
  for (const s of [-1, 1]) post(f, X(s * 2.27) - 0.22, X(s * 2.27) + 0.22, 7.95, 14.2, 0, 0.14, STONE); strip(f, X(-2.1), X(2.1), 10.1, 10.95, 0, 0.1, STONE); strip(f, X(-2.1), X(2.1), 12.75, 13.12, 0, 0.12, STONE); f.surround({...flat(c, 4.1, 13.2, 15.25, 0.95), seg: 8}, STONE, 0.4, 0.14);
  strip(f, X(-1.55), X(1.55), 15.72, 16.08, 0, 0.16, STONE, true); for (const h of top) f.surround(h, STONE, 0.14, 0.09); for (const y of [9.2, 11.6, 13.9]) bands(f, 1.0, L - 1.0, y, [[X(-2.5), X(2.5)]]);
  for (const s of [-1, 1]) { const w = s < 0 ? c - 0.75 : L - 0.35 - c, q: P2[] = [[X(s * w), 15.1], [X(s * 2.05), s < 0 ? 19.4 : 20.0], [X(s * 2.05), s < 0 ? 19.85 : 20.45], [X(s * (w + 0.35)), 15.1]]; f.slab(s < 0 ? q : [...q].reverse(), -0.35, 0.16, GREY); solid(f, X(s * w) - 0.5, X(s * w) + 0.5, 14.7, 15.15, -0.4, 0.22, GREY); finial(f, X(s * 1.95), 20.35, 0.26, 1.2, -0.1); const r: P2[] = [[X(s * 1.75), 20.75], [X(s * 0.5), 22.95], [X(s * 0.28), 22.6], [X(s * 1.4), 20.75]]; f.slab(s < 0 ? [...r].reverse() : r, -0.3, 0.14, STONE); }
  strip(f, X(-2.1), X(2.1), 19.95, 20.2, 0, 0.18, STONE, true); solid(f, X(-0.6), X(0.6), 22.85, 23.1, -0.4, 0.18, GREY); solid(f, X(-0.32), X(0.32), 23.1, 23.9, -0.35, 0.1, STONE); f.put(new T.CylinderGeometry(0.08, 0.4, 0.9, 6).translate(c, 24.3, -0.1), STONE); f.disc(c, 21.2, 0.34, 0.06, STONE, 8);
}

/** Rear of the hall, over the gate beside Paulus Potterstraat 40: stone cross windows and a parapet of small arches. */
function hallRear(f: Front) {
  const L = f.len, at = [2.35, 5.4, 8.45, 11.5, 14.55], low = at.map(t => flat(t, 1.5, 5.6, 7.1, 0.12)), mid = at.map(t => flat(t, 1.5, 8.6, 12.7, 0.12));
  slabWall(f, rect(0.02, L, 0, 14.0), [...low, ...mid], BRICK, 0.26); f.box(0.02, 1.1, 2.4, 13.3, 0, 0.09, STONE); foot(f, 0, L, []);
  for (const h of [...low, ...mid]) { f.glaze(h, {frame: SASH, depth: 0.24, lights: 1, bar: 0.07, rail: true}); post(f, h.t - 0.09, h.t + 0.09, h.y0, h.y1, -0.17, -0.03, STONE); for (const s of [-1, 1]) f.box(h.t + s * 0.86 - 0.12, h.t + s * 0.86 + 0.12, h.y0, h.y1, 0, 0.07, STONE); strip(f, h.t - 0.98, h.t + 0.98, h.y1, h.y1 + 0.25, 0, 0.07, STONE, true); }
  for (const h of mid) { for (const y of [10.12, 10.92]) strip(f, h.t - 0.75, h.t + 0.75, y, y + 0.16, -0.17, -0.02, STONE); for (const d of [-0.38, 0.38]) post(f, h.t + d - 0.06, h.t + d + 0.06, 10.28, 10.92, -0.17, -0.04, STONE); }
  for (const [y, c] of [[7.4, GREY], [8.3, GREY]] as const) strip(f, 1.1, L, y, y + 0.22, 0, 0.16, c, true); bands(f, 1.1, L, 13.02, [], 0.22); blocks(f, 0, L, 13.7, 14.0, 0, 0.28, 0.55, STONE); solid(f, -0.05, L, 14.0, 14.25, -0.3, 0.36, GREY); solid(f, 1.0, L, 14.95, 15.12, -0.12, 0.18, STONE); const n = 24; for (let k = 0; k <= n; k++) { const t = 1.1 + (L - 1.2) * k / n; solid(f, t - 0.12, t + 0.12, 14.25, 14.95, -0.08, 0.12, STONE); } finial(f, 0.55, 14.25, 0.45, 1.0, -0.1); dormer(f, 8.4, 15.2, 0.9); dormer(f, 5.6, 15.2, 0.9);
}

/** Jan Luijkenstraat, the house against the wing: a gabled left half with a white bay window, the double red doors on the right. */
function house(f: Front) {
  const L = f.len, c = 2.85, r = 5.95, lun = circle(c, 2.5, 11.95, 13.55), right = [flat(r, 1.15, 5.75, 7.75), flat(r, 1.15, 8.75, 10.85, 0.15), circle(r, 1.15, 11.75, 13.45)], low = flat(c - 0.35, 0.8, 2.55, 4.5), cel = flat(c - 0.35, 0.95, 0.2, 1.55), door = flat(r - 0.05, 1.9, 0.3, 4.05);
  slabWall(f, [[0, 0], [L, 0], [L, 14.45], [5.05, 14.45], [5.05, 14.6], [c, 17.6], [0.65, 14.45], [0, 14.45]], [lun, ...right, low, cel, door], BRICK, 0.24);
  for (const h of right) { f.glaze(h, {frame: WHITE, depth: 0.2, lights: h.rise ? 1 : 2, transoms: [h.y0 + 1.15], bar: 0.08, rail: true}); strip(f, h.t - 0.72, h.t + 0.72, h.y0 - 0.16, h.y0, 0, 0.14, GREY, true); } strip(f, r - 0.75, r + 0.75, 7.75, 7.98, 0, 0.1, STONE, true); f.surround(right[2], STONE, 0.12, 0.06);
  f.glaze(lun, {frame: WHITE, depth: 0.2, lights: 3, transoms: [12.35], bar: 0.09, rail: true}); f.glaze(low, {frame: WHITE, depth: 0.2, lights: 1, transoms: [3.8], bar: 0.07, rail: true}); f.glaze(cel, {frame: WHITE, depth: 0.2, lights: 2, bar: 0.07, rail: true});
  f.slab(rect(0.25, 4.7, 0, 1.75), 0, 0.08, GREY, [outline(cel)]); f.slab([[c - 1.45, 1.75], [c + 1.45, 1.75], [c + 1.45, 4.95], [c - 1.45, 4.95]].map(p => p as P2), 0, 0.1, STONE, [outline(low)]);
  // white bay, two storeys, with a balcony on top
  const plan: [number, number][] = [[c - 1.42, 0.05], [c - 1.05, 0.85], [c + 1.05, 0.85], [c + 1.42, 0.05]]; for (let i = 0; i < 3; i++) { const g = f.sub(plan[i], plan[i + 1]), m = g.len / 2, w = i === 1 ? 1.85 : 0.6, hs = [flat(m, w, 5.85, 8.1), flat(m, w, 9.0, 11.45)]; g.wall(rect(0, g.len, 5.05, 11.85), hs, BAY, 0, 0.1); for (const h of hs) g.glaze(h, {frame: WHITE, depth: 0.09, lights: i === 1 ? 2 : 1, transoms: [h.y1 - 0.7], bar: 0.06, rail: true}); for (const y of [5.05, 8.3, 11.6]) strip(g, -0.03, g.len + 0.03, y, y + 0.28, 0, 0.1, BAY, true); strip(g, 0, g.len, 12.55, 12.65, -0.08, 0.02, BAY, true); const n = Math.round(g.len / 0.3); for (let k = 0; k <= n; k++) g.face(rect(g.len * k / n - 0.03, g.len * k / n + 0.03, 11.85, 12.55), [], -0.02, BAY); }
  for (const [y, up] of [[5.05, false], [11.86, true]] as const) { const p = plan.map(([t, o]): P3 => [t, y, o]); f.quad(...((up ? p : [...p].reverse()) as [P3, P3, P3, P3]), BAY); }
  f.surround({...lun, w: 3.3, y1: 13.95, rise: 1.65}, GREY, 0.16, 0.05);
  // recessed porch
  f.face(rect(door.t - 0.95, door.t + 0.95, 0.3, 4.05), [], -0.24, 'dark'); strip(f, door.t - 1.05, door.t + 1.05, 4.05, 4.75, 0, 0.14, STONE, true); for (const s of [-1, 1]) { f.box(door.t + s * 0.46 - 0.4, door.t + s * 0.46 + 0.4, 0.3, 2.75, -0.24, -0.14, DOOR); f.box(door.t + s * 0.46 - 0.17, door.t + s * 0.46 + 0.17, 1.6, 2.5, -0.14, -0.1, 'dark'); } strip(f, door.t - 0.95, door.t + 0.95, 2.75, 2.92, -0.24, -0.08, STONE); post(f, door.t - 0.07, door.t + 0.07, 0.3, 4.05, -0.24, -0.06, GREY); strip(f, door.t - 1.1, door.t + 1.1, 0, 0.3, 0, 0.45, GREY, true);
  for (const s of [-1, 1]) { const e = s < 0 ? 0.35 : 5.35, y = 14.15, q: P2[] = [[e, y], [c, 17.95], [c, 17.55], [e - s * 0.32, y]]; f.slab(s < 0 ? [...q].reverse() : q, -0.3, 0.5, WHITE); }
  blocks(f, 5.1, L, 14.1, 14.4, 0, 0.35, 0.45, STONE); strip(f, 5.1, L, 14.4, 14.62, -0.2, 0.55, GREY, true);
}

/** Closed prism over a ground outline. */
function prism(b: BuildingTools, ring: readonly P2[], y0: number, y1: number, wall: Col, top: Col | null = ROOF) {
  const g = (a: number, e: number) => new T.ExtrudeGeometry(new T.Shape(ring.map(p => new T.Vector2(...p))), {depth: e - a, bevelEnabled: false}).rotateX(Math.PI / 2).translate(0, e, 0); b.add(g(y0, y1), wall); if (top) b.add(g(y1, y1 + 0.14), top);
}
/** A long roof with the cross section `p` (offset, height) between two ends; `along` is the axis the ridge runs on. */
function gable(b: BuildingTools, p: readonly P2[], u0: number, u1: number, along: 'x' | 'z') {
  const at = (u: number, [v, y]: P2): P3 => along === 'x' ? [u, y, v] : [v, y, u]; hull(b, [...p.map((q, i): [P3[], Col] => { const r = p[(i + 1) % p.length]; return [[at(u0, q), at(u1, q), at(u1, r), at(u0, r)], ROOF]; }), [p.map(q => at(u0, q)), ROOF], [p.map(q => at(u1, q)), ROOF]]);
}
/** A square roof tapering from half widths `a` at y0 to `e` at y1. */
function taper(b: BuildingTools, x: number, z: number, a: P2, y0: number, e: P2, y1: number, c: Col = ROOF) {
  const q = (w: P2, y: number): P3[] => [[x - w[0], y, z - w[1]], [x + w[0], y, z - w[1]], [x + w[0], y, z + w[1]], [x - w[0], y, z + w[1]]], lo = q(a, y0), hi = q(e, y1); hull(b, [...[0, 1, 2, 3].map((i): [P3[], Col] => [[lo[i], lo[(i + 1) % 4], hi[(i + 1) % 4], hi[i]], c]), [hi, c], [lo, c]]);
}

/** The open bell turret behind the south corner. */
function turret(b: BuildingTools) {
  const x = -30.2, z = -20.9, ring = (r0: number, r1: number, y0: number, y1: number, c: Col, open = false) => b.add(new T.CylinderGeometry(r1, r0, y1 - y0, 8, 1, open).rotateY(Math.PI / 8), c, x, (y0 + y1) / 2, z);
  const columns = (r: number, y0: number, y1: number, w: number) => { for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + Math.PI / 8; b.add(new T.BoxGeometry(w, y1 - y0, w), STONE, x + r * Math.cos(a), (y0 + y1) / 2, z + r * Math.sin(a), -a); } };
  ring(2.1, 2.0, 22, 26.6, ROOF); ring(2.05, 2.15, 26.6, 26.95, STONE); columns(1.75, 26.95, 29.7, 0.34); ring(1.1, 1.1, 26.95, 29.7, DARK); ring(2.0, 2.3, 29.7, 30.1, STONE); ring(2.3, 2.2, 30.1, 30.35, STONE); ring(2.1, 1.05, 30.35, 32.1, ROOF); ring(1.1, 1.1, 32.1, 32.35, STONE); columns(0.92, 32.35, 33.9, 0.2); ring(0.55, 0.55, 32.35, 33.9, DARK); ring(1.05, 1.32, 33.9, 34.2, STONE); ring(1.32, 0.62, 34.2, 34.85, ROOF); ring(0.62, 0.32, 34.85, 35.6, ROOF); ring(0.32, 0.08, 35.6, 38.4, ROOF); b.add(new T.OctahedronGeometry(0.2), WHITE, x, 38.5, z); b.add(new T.CylinderGeometry(0.03, 0.05, 1.0, 4), DARK, x, 39.0, z);
}

function masses(b: BuildingTools) {
  const d = 0.34;
  // the U of the main building, drawn just behind its street fronts
  prism(b, [[29.55, -13.6], [29.5 - d, 2], [16.2, 2], [16.2, -5.8], [-15.4, -5.8], [-15.4, 13.3], [-34.86 + d, 13.3], [-34.22 + d, -17.6], [-26.45, -17.6], [-26.45, -24.4], [-6.78, -23.95], [-6.4, -23.95], [2.8, -23.75], [3.15, -23.75], [22.8, -23.35], [22.8, -13.6]], 0, 19.15, BRICK);
  prism(b, [[16.4, -5.7], [16.4, 13.3], [8.4, 13.3], [8.4, -5.7]], 0, 19.9, BRICK);
  prism(b, [[3.17 - d, -25.95 + d], [3.17 - d, -23], [-6.78 + d, -23], [-6.78 + d, -26.15 + d]], 0, 22.0, STONE); hull(b, [[[[2.75, 21.9, -25.6], [-1.8, 28.4, -25.6], [-1.8, 28.4, -14], [2.75, 21.9, -14]], ROOF], [[[-6.36, 21.9, -25.7], [-1.8, 28.4, -25.6], [-1.8, 28.4, -14], [-6.36, 21.9, -14]], ROOF], [[[2.75, 21.9, -25.6], [-6.36, 21.9, -25.7], [-1.8, 28.4, -25.6]], ROOF], [[[2.75, 21.9, -14], [-6.36, 21.9, -14], [-1.8, 28.4, -14]], ROOF], [[[2.75, 21.9, -25.6], [-6.36, 21.9, -25.7], [-6.36, 21.9, -14], [2.75, 21.9, -14]], ROOF]]);
  for (const [x, zf] of [[3.17, -25.95], [-6.78, -26.15]] as const) { const f = x > 0 ? new Front(b, [x, -23.6], [x, zf]) : new Front(b, [x, zf], [x, -23.6]); slabWall(f, rect(0.02, f.len - 0.02, 0, 22.0), [], STONE, 0.2); }
  prism(b, [[30.7 - d, -24.25 + d], [30.7 - d, -16.05], [22.78, -16.05], [22.78, -24.3 + d]], 0, 22.98, BRICK); prism(b, [[29.9 - d, -16.0], [29.9 - d, -13.5], [22.8, -13.5], [22.8, -16.0]], 0, 19.1, BRICK);
  prism(b, [[-26.45, -25.3 + d], [-31.05, -25.42 + d], [-34.6 + d, -22.2], [-34.6 + d, -17.62], [-26.45, -17.62]], 0, 24.15, BRICK);
  prism(b, [[28.65 - d, 35.38], [29.5 - d, 2.0], [16.0, 2.0], [16.0, 35.0]], 0, 18.2, BRICK); prism(b, [[16.0, 13.3], [16.0, 22.8], [8.3, 22.8], [8.3, 13.3]], 0, 4.1, BRICK);
  prism(b, [[-35.3 + d, 13.36], [-35.38 + d, 23.26 - d], [-18.5, 23.5 - d], [-18.4, 13.6]], 0, 13.1, BRICK); prism(b, [[29.1 - d, 42.41], [28.9 - d, 35.42], [13.2, 34.95], [13.1, 38.45], [16.2, 38.55], [16.1, 42.05]], 0, 14.4, BRICK);
  // slate roofs
  gable(b, [[-23.5, 19.2], [-17.9, 27.3], [-12.4, 27.3], [-5.9, 19.2]], 22.6, 3.0, 'x'); gable(b, [[-24.2, 19.2], [-18.2, 27.3], [-12.4, 27.3], [-5.9, 19.2]], -6.6, -26.6, 'x');
  gable(b, [[-33.9, 19.2], [-28.8, 27.3], [-25.2, 27.2], [-15.5, 19.2]], -18, 13.0, 'z'); gable(b, [[29.4, 19.2], [24.4, 26.9], [20.8, 26.6], [16.3, 19.2]], -16.4, 1.9, 'z'); gable(b, [[28.6, 18.25], [23.7, 25.9], [19.6, 23.6], [16.1, 18.25]], 1.8, 35.2, 'z'); gable(b, [[13.8, 13.15], [18.5, 21.6], [22.95, 13.95]], -35.0, -18.6, 'x');
  gable(b, [[42.1, 14.5], [39.6, 17.4], [37.4, 14.5]], 28.3, 25.0, 'x'); hull(b, [[[[28.5, 14.5, 42.1], [28.4, 14.5, 35.6], [25.2, 21, 38.7]], ROOF], [[[28.5, 14.5, 42.1], [25.2, 21, 38.7], [16.4, 21, 38.7], [16.4, 14.5, 42.0]], ROOF], [[[28.4, 14.5, 35.6], [25.2, 21, 38.7], [16.4, 21, 38.7], [16.4, 14.5, 35.3]], ROOF], [[[16.4, 14.5, 42.0], [16.4, 21, 38.7], [16.4, 14.5, 35.3]], ROOF], [[[28.5, 14.5, 42.1], [28.4, 14.5, 35.6], [16.4, 14.5, 35.3], [16.4, 14.5, 42.0]], ROOF]]);
  taper(b, -1.8, -14.6, [5.6, 6.4], 21.0, [2.4, 2.9], 30.6); const crest = new Front(b, [0.6, -17.5], [-4.2, -17.5]); for (const o of [0, -5.8]) { solid(crest, 0, 4.8, 30.55, 30.7, o - 0.06, o + 0.06, DARK); for (let k = 0; k <= 12; k++) crest.put(new T.CylinderGeometry(0, 0.09, k % 3 ? 0.7 : 1.2, 4, 1, true).translate(k * 0.4, k % 3 ? 31.0 : 31.25, o), DARK); }
  taper(b, 26.75, -20.2, [3.45, 3.6], 23.05, [1.75, 1.8], 27.6); taper(b, 26.75, -20.2, [1.95, 2.0], 27.6, [1.85, 1.9], 27.95, STONE); taper(b, 26.75, -20.2, [1.55, 1.6], 27.95, [0.22, 0.22], 31.6); taper(b, 26.75, -20.2, [0.34, 0.34], 31.6, [0.24, 0.24], 32.0, WHITE); b.add(new T.CylinderGeometry(0.03, 0.12, 1.7, 5), WHITE, 26.75, 32.85, -20.2); b.add(new T.OctahedronGeometry(0.24), WHITE, 26.75, 33.1, -20.2);
  // the three small roofs behind the corner gables meet at the turret
  for (const [m, n] of [[[-28.85, -25.35], [0.02, -1]], [[-32.9, -23.93], [-0.68, -0.73]], [[-34.6, -20.0], [-1, 0]]] as [P2, P2][]) { const s: P2 = [-n[1], n[0]], w = 2.1, p = (a: number, o: number, y: number): P3 => [m[0] + s[0] * a - n[0] * o, y, m[1] + s[1] * a - n[1] * o]; hull(b, [[[p(-w, 0.3, 24.6), p(0, 0.3, 29.2), p(0, 4.2, 29.2), p(-w, 4.2, 24.6)], ROOF], [[p(w, 0.3, 24.6), p(0, 0.3, 29.2), p(0, 4.2, 29.2), p(w, 4.2, 24.6)], ROOF], [[p(-w, 0.3, 24.6), p(w, 0.3, 24.6), p(0, 0.3, 29.2)], ROOF], [[p(-w, 4.2, 24.6), p(w, 4.2, 24.6), p(0, 4.2, 29.2)], ROOF], [[p(-w, 0.3, 24.6), p(w, 0.3, 24.6), p(w, 4.2, 24.6), p(-w, 4.2, 24.6)], ROOF]]); }
  // the round stair tower where the hall meets the south wing
  b.add(new T.CylinderGeometry(1.65, 1.65, 14, 12), BRICK, -22.3, 20, 14.6); b.add(new T.CylinderGeometry(1.85, 1.85, 0.3, 12), STONE, -22.3, 27.1, 14.6); b.add(new T.CylinderGeometry(0.2, 1.8, 4.3, 12), ROOF, -22.3, 29.4, 14.6); b.add(new T.CylinderGeometry(0.05, 0.2, 1.0, 6), WHITE, -22.3, 32, 14.6);
  // chimneys, and the stepped gable end of the south wing
  for (const [x, z, y] of [[-26.9, 12.45, 30.2], [21.9, 1.4, 28.8], [24.6, 34.6, 28.0]]) { b.box(x, 24, z, 1.7, y - 24, 0.75, BRICK); b.box(x, y, z, 1.95, 0.3, 1.0, GREY); }
}

/** Glass roof and rear wall of the court. */
function atrium(b: BuildingTools) {
  const f = new Front(b, [-15.28, 13.2], [8.28, 13.2]), L = f.len; f.face(rect(0, L, 0, 17.2), [], 0, 'canopyGlass'); for (let k = 0; k <= 5; k++) solid(f, L * k / 5 - 0.08, L * k / 5 + 0.08, 0, 17.2, -0.15, 0.1, DARK); for (const y of [0.1, 5.5, 11.1, 16.9]) solid(f, 0, L, y - 0.08, y + 0.08, -0.12, 0.08, DARK);
  hull(b, [[[[-15.4, 17.2, -5.8], [8.4, 17.2, -5.8], [8.4, 17.2, 13.2], [-15.4, 17.2, 13.2]], 'canopyGlass'], [[[-15.4, 17.05, -5.8], [8.4, 17.05, -5.8], [8.4, 17.05, 13.2], [-15.4, 17.05, 13.2]], 'canopyGlass']]); for (let k = 0; k <= 5; k++) b.box(-3.5, 17.2, -5.8 + 19 * k / 5, 23.8, 0.14, 0.14, DARK);
}

export function buildConservatorium(_w: number, _d: number, b: BuildingTools): void {
  masses(b); atrium(b);
  northPavilion(new Front(b, [30.68, -24.27], [22.78, -24.3]), true); northPavilion(new Front(b, [30.7, -16.05], [30.7, -24.25]), false);
  const north = new Front(b, [22.78, -23.68], [3.15, -24.08]), nw = [5.03, 9.13, 13.28, 17.38]; longWall(north, nw, [1.23]); parapet(north, 0, north.len, 19.05, [2.75, 7.1, 11.2, 15.35, 19.35]); for (const t of nw) dormer(north, t, 20.6, 1.0);
  middle(new Front(b, [3.17, -25.95], [-6.78, -26.15]));
  const south = new Front(b, [-6.78, -24.28], [-26.45, -24.82]), sw = [2.5, 6.6, 10.65, 14.75]; longWall(south, sw, [18.62]); parapet(south, 0, south.len, 19.05, [0.35, 4.55, 8.65, 12.7, 16.95]); for (const t of sw) dormer(south, t, 20.6, 1.0);
  cornerFace(new Front(b, [-26.45, -25.3], [-31.12, -25.45]), 2.35, [[0, 0.75], [3.95, 4.67]]); const cant = new Front(b, [-31.12, -25.45], [-34.6, -22.35]); cornerFace(cant, cant.len / 2, [[0, 0.7], [cant.len - 0.7, cant.len]]); cornerFace(new Front(b, [-34.6, -22.35], [-34.6, -17.6]), 2.4, [[0, 0.7], [4.0, 4.75]]);
  const side = new Front(b, [-34.25, -17.6], [-34.86, 13.35]), pw = [8.95, 15.25, 21.7, 28.1]; longWall(side, pw, [1.7, 4.3], {door: 0}); parapet(side, 0, side.len, 19.05, [5.9, 12.1, 18.5, 24.9, 30.6]); for (const t of pw) dormer(side, t, 20.6, 1.0); for (const t of [6.05, 18.6]) side.box(t - 0.07, t + 0.07, 2.4, 18.2, 0.05, 0.2, GREY);
  hall(new Front(b, [-35.3, 13.36], [-35.4, 23.28])); hallRear(new Front(b, [-35.38, 23.28], [-18.5, 23.55]));
  // Jan Luijkenstraat, from the pavilion to the house
  const link = new Front(b, [29.52, 2.0], [29.98, -16.03]); linkWall(link); rearWing(new Front(b, [28.65, 35.4], [29.52, 2.0])); house(new Front(b, [29.1, 42.41], [28.9, 35.42]));
  turret(b);
}

/** The bays between the pavilion and the rear wing: arched windows below, stone-crossed ones above, blind niches beside them. */
function linkWall(f: Front) {
  const L = f.len, z = (v: number) => 2.0 - v, wide = [-1.3, -7.6].map(z), arch1 = z(-12.2), narrow = z(-14.85), bays: Bay[] = [...wide.map(t => ({t, w: 2.6})), {t: arch1, w: 1.2}, {t: narrow, w: 1.35}];
  const ground = bays.map(b => b.w > 2 ? flat(b.t, b.w, 2.62, 6.1, 1.2) : circle(b.t, b.w, 2.62, 6.1)), mid = wide.flatMap(t => [flat(t, 2.5, 7.75, 10.15), flat(t, 2.5, 11.35, 13.75)]), top = wide.map(t => flat(t, 2.6, 14.85, 17.1, 0.36)), slim = [flat(narrow, 1.35, 8.1, 11.7, 0.24), flat(narrow, 1.35, 13.5, 17.1, 0.26)], blind = [[z(-4.5), 11.3, 16.6], [z(-10.6), 7.75, 11.0], [z(-10.6), 13.0, 16.6]].map(([t, a, e]) => circle(t, 0.9, a, e)), cellars = wide.map(t => cellar({t, w: 2.5}));
  slabWall(f, rect(0, L, 0, 19.2), [...ground, ...mid, ...top, ...slim, ...blind, ...cellars], BRICK, 0.26); for (const h of blind) f.blind(h, BRICK, 0.14); for (const c of cellars) f.glaze(c, {frame: DARK, depth: 0.24, lights: 3, bar: 0.07, rail: true});
  ground.forEach((h, i) => { pane(f, h, i < 2 ? 3 : 1, 4.9); hood(f, h, 0.36, 0.12); sill(f, h); }); for (const h of top) { pane(f, h, 3, 16.1); hood(f, h, 0.34, 0.4); sill(f, h); } for (const h of slim) { pane(f, h, 1, h.y0 + 2.4); hood(f, h); sill(f, h); }
  for (const h of mid) { pane(f, h, 1, h.y1 - 0.75); for (const d of [-0.42, 0.42]) post(f, h.t + d - 0.08, h.t + d + 0.08, h.y0, h.y1, -0.17, -0.04, GREY); strip(f, h.t - 1.5, h.t + 1.5, h.y1, h.y1 + 0.28, 0, 0.08, STONE, true); sill(f, h); }
  foot(f, 0, L, [...wide.map(t => ({t, w: 2.5}))]); string(f, 0, L); const gap: [number, number][] = bays.map(b => [b.t - b.w / 2 - 0.45, b.t + b.w / 2 + 0.45]); for (const y of [4.62, 10.5, 13.0, 15.9]) bands(f, 0, L, y, y === 13.0 || y === 10.5 ? [[gap[2][0], gap[2][0]], gap[3]] : gap);
  parapet(f, 0, L, 19.05, [0.5, z(-4.4), z(-10.6), z(-12.9)]); for (const t of wide) dormer(f, t, 20.6, 1.0); for (const t of [0.35, z(-13.4)]) f.box(t - 0.07, t + 0.07, 2.4, 18.2, 0.05, 0.2, GREY);
}
