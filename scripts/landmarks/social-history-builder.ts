/**
 * International Institute of Social History, Cruquiusweg 31 (cocoa warehouse Koning Willem I, 1961, converted by Atelier PRO, 1989), BAG
 * pand 0363100012164130.
 *
 * Rebuilt 2026-12-23 from photographs; the model before had small square windows spread over the walls, four glazed bays that do not
 * exist and a low glass drum in place of the tall hall. Straightened Gemeente Amsterdam panoramas (CC BY 4.0), x east and z south of
 * the anchor in metres: the south front TMX7316010203-001475_pano_0003_000564, 000568, 000571, 000573 and recording_2024-10-16_12-04-41_03145
 * and 03152; the water side TMX7316010203-001587_pano_0000_001572, 001575 and 001576; the west end TMX7316010203-001475_pano_0003_000581 and
 * 000585; the east end 000557 and 001342 of the same series. Roof heights from 3DBAG.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {wordOutlines} from './letter-outlines';
import {Front, rect, type Col, type Hole, type P2} from './masonry-front-kit';
import {slabWall, solid} from './shell-front-kit';
import {post, strip} from './street-course-kit';

type P3 = [number, number, number];
const WALL: Col = 'concrete', BAND: Col = 'stone', BRICK: Col = 'brick', DARK: Col = 'ochre', SASH: Col = 'frame', RED: Col = 'red', COLUMN: Col = 'green', RAIL: Col = 'bronze', PLANT: Col = 'copper', PIPE: Col = 'pink';
/** The old warehouse is built up of concrete panels this wide, a raised rib on every joint. */
const PITCH = 1.85, TOP = 25.7, NORTH = 21.2, FLOOR = 2.9, RIB = 0.15;
const hole = (t: number, w: number, y0: number, y1: number): Hole => ({t, w, y0, y1});
const EDGE = 0.34;

function pane(f: Front, h: Hole, lights = 1, transoms: number[] = []) { f.glaze(h, {frame: SASH, depth: 0.24, lights, transoms, bar: 0.1, rail: true}); f.surround(h, SASH, 0.05, 0.08); }
/** Raised ribs on the panel joints; `from` gives the height each one starts at, or null where there is none. */
function ribs(f: Front, first: number, y1: number, from: (t: number) => number | null, t1 = f.len) { for (let t = first; t < t1 - 0.2; t += PITCH) { const y = from(t); if (y !== null) rib(f, t, y, y1); } strip(f, 0, f.len, y1, y1 + 0.3, 0, RIB + 0.03, WALL, true); }
/** One raised rib, closed at the back like every long piece here: the model check wants no wide open sheets. */
function rib(f: Front, t: number, y0: number, y1: number, w = 0.17, c: Col = WALL, o0 = 0, o1 = RIB) { solid(f, t - w, t + w, y0, y1, o0, o1, c); }
function cap(f: Front, y: number) { solid(f, -0.12, f.len + 0.12, y, y + 0.25, -0.4, 0.2, WALL); }
function prism(b: BuildingTools, ring: readonly P2[], y0: number, y1: number, wall: Col, top: Col | null = 'slate') {
  const g = (a: number, e: number) => new T.ExtrudeGeometry(new T.Shape(ring.map(p => new T.Vector2(...p))), {depth: e - a, bevelEnabled: false}).rotateX(Math.PI / 2).translate(0, e, 0); b.add(g(y0, y1), wall); if (top) b.add(g(y1, y1 + 0.1), top);
}
const box = (x0: number, x1: number, z0: number, z1: number): P2[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
function railing(f: Front, t0: number, t1: number, y: number, o: number, h = 1.0) { const n = Math.max(1, Math.round((t1 - t0) / 2)); for (let k = 0; k <= n; k++) solid(f, t0 + (t1 - t0) * k / n - 0.03, t0 + (t1 - t0) * k / n + 0.03, y, y + h, o - 0.03, o + 0.03, RAIL); solid(f, t0, t1, y + h - 0.03, y + h + 0.03, o - 0.03, o + 0.03, RAIL); }

/** South side, left: three-window groups over the brown name band, carried by round columns in front of a set-back entrance. */
function southWest(b: BuildingTools) {
  const f = new Front(b, [-34.15, 18.8], [-2.2, 18.3]), at = [0, 1, 2, 3].flatMap(g => [0, 1, 2].map(k => 3.05 + g * PITCH * 4 + k * PITCH)), hs = [[8.3, 9.85], [12.9, 14.4]].flatMap(([a, e]) => at.map(t => hole(t, 1.38, a, e)));
  slabWall(f, rect(0, f.len, 6.85, TOP), hs, WALL, 0.24); for (const h of hs) pane(f, h); ribs(f, 0.28, 25.3, () => 8.2); cap(f, TOP); f.box(0, f.len, 6.85, 8.15, 0, 0.12, BAND);
  f.tris(wordOutlines('INTERNATIONAAL INSTITUUT VOOR SOCIALE GESCHIEDENIS', 0.72, 28.4).parts.flatMap(p => p.tris.flatMap(k => k.map(([u, v]): P3 => [16.3 + u, 7.15 + v, 0.18]))), 'white');
  for (const x of [-32.7, -26, -19.3, -12.55, -5.6]) { b.add(new T.CylinderGeometry(0.64, 0.64, 3.8, 16, 1, true), COLUMN, x, FLOOR + 1.9, 17.6); b.add(new T.CylinderGeometry(0.85, 0.7, 0.18, 16), SASH, x, 6.76, 17.6); }
  // white brackets painted on the two columns beside the door
  for (const [x, s] of [[-12.55, 1], [-5.6, -1]] as const) for (const [du, y0, y1, w] of [[0, 3.5, 4.55, 0.16], [0, 5.0, 6.05, 0.16], [-0.1, 4.55, 5.0, 0.16], [0.14, 3.5, 3.66, 0.34], [0.14, 5.89, 6.05, 0.34]]) { const g = new T.CylinderGeometry(0.68, 0.68, y1 - y0, 3, 1, true, s * (du - 0.1) - w / 1.36, w / 0.68); b.add(g, 'white', x, (y0 + y1) / 2, 17.6); }
  // the set-back wall of dark brick
  const e = new Front(b, [-34.15, 15.1], [-1.2, 15.1]), low = [0, 1, 2].flatMap(g => [3.05, 4.75, 6.45].map(t => hole(t + g * 6.7, 1.25, 4.55, 5.95))), door = hole(26.4, 6.8, FLOOR + 0.15, 6.1); slabWall(e, rect(0, e.len, FLOOR + 0.05, 6.9), [...low, door], DARK, 0.24); for (const h of low) pane(e, h);
  e.glaze(door, {frame: SASH, depth: 0.24, lights: 6, transoms: [5.75], bar: 0.09, rail: true}); solid(e, 23.9, 28.4, 5.5, 5.95, -0.2, 0.5, SASH); for (const t of [23.95, 28.35]) solid(e, t - 0.08, t + 0.08, FLOOR, 5.5, -0.2, 0.5, SASH);
  // corner bay with its canted windows and the tall brick fin beside the steps
  const c = new Front(b, [-2.2, 18.05], [-0.88, 17.5]), eyes = [[8.0, 9.7], [12.2, 13.9]].map(([a, d]) => hole(0.72, 1.05, a, d)); slabWall(c, rect(0, c.len, 6.9, 16.1), eyes, WALL, 0.24); for (const h of eyes) pane(c, h); prism(b, [[-2.2, 17.6], [-0.9, 17.1], [-0.9, 14.8], [-2.2, 14.8]], 6.95, 16.1, WALL);
  prism(b, box(-0.88, -0.3, 14.8, 19.5), FLOOR - 0.1, 16.3, DARK, DARK); b.box(-0.93, 5.3, 18.6, 0.06, 0.9, 1.7, COLUMN);
}
/** South side, right: ribs above two rows of windows, and the brick gallery along its foot. */
function southEast(b: BuildingTools) {
  const f = new Front(b, [-0.3, 18.3], [34.75, 17.95]), L = f.len, t0 = 2.3, at = (k: number) => t0 + k * PITCH, upper = [0, 2, 3, 4, 6, 7, 8, 10, 11, 12, 14, 15, 16], lower = [2, 3, 4, 6, 7, 8, 10, 11, 12, 14];
  const hs = [...upper.map(k => hole(at(k), 1.38, 8.2, 9.75)), ...lower.map(k => hole(at(k), 1.38, 4.6, 6.1))], doors = [hole(at(0), 1.3, 4.0, 6.15), hole(at(16), 1.2, 4.0, 6.4)]; slabWall(f, rect(0, L, 0, TOP), [...hs, ...doors], WALL, 0.24); for (const h of hs) pane(f, h);
  for (const h of doors) { f.glaze(h, {frame: SASH, depth: 0.24, lights: 2, transoms: [5.4], bar: 0.12, rail: true}); f.surround(h, SASH, 0.09, 0.07); } ribs(f, t0 - PITCH / 2, 25.3, () => 3.7); cap(f, TOP);
  const g = new Front(b, [1.6, 20.6], [34.95, 20.45]), lights = Array.from({length: 8}, (_, k) => hole(3.9 + k * 3.6, 1.45, 1.8, 2.65)); slabWall(g, rect(0, g.len, 0, 3.9), lights, BRICK, 0.24); for (const h of lights) pane(g, h, 2); prism(b, box(1.6, 34.9, 17.9, 20.12), 0, 3.85, BRICK, BAND); solid(g, -0.05, g.len + 0.05, 3.9, 4.05, -0.45, 0.06, BAND); railing(g, 0.1, g.len - 0.1, 4.05, -0.2);
  for (const [x, a] of [[34.93, Math.PI / 2]] as const) b.add(new T.PlaneGeometry(2.6, 3.9), BRICK, x, 1.95, 19.2, a);
}
/** Entrance terrace, planted walls and the wide steps. */
function terrace(b: BuildingTools) {
  prism(b, box(-34.15, -12.4, 14.7, 22.2), 0, FLOOR, BRICK, BAND); prism(b, box(-12.4, 1.6, 14.7, 19.3), 0, FLOOR, BRICK, BAND); prism(b, box(-34.15, -12.4, 22.2, 23.7), 0, 1.2, BRICK, PLANT);
  for (let k = 0; k < 8; k++) b.box(-5.4, 0, 19.3 + 0.18 + k * 0.36, 14.0, FLOOR - (k + 1) * 0.32, 0.36, k % 2 ? BAND : BRICK);
  const f = new Front(b, [-34.15, 22.2], [-12.4, 22.2]); railing(f, 0.2, 21.5, FLOOR, -1.2, 0.95); for (let k = 0; k < 13; k++) b.add(new T.IcosahedronGeometry(0.62 + (k * 7 % 5) * 0.07, 0), PLANT, -33 + k * 1.62, FLOOR + 0.3, 21.6 - (k % 2) * 0.25, k);
  const s = new Front(b, [-0.2, 19.3], [-0.2, 22.2]); for (const [t, y] of [[0.1, FLOOR], [2.85, 0.35]]) solid(s, t - 0.03, t + 0.03, y - 0.1, y + 0.95, -0.03, 0.03, RAIL); s.quad([0.1, FLOOR + 0.89, 0.03], [2.85, 1.24, 0.03], [2.85, 1.32, 0.03], [0.1, FLOOR + 0.97, 0.03], RAIL); s.quad([2.85, 1.24, -0.03], [0.1, FLOOR + 0.89, -0.03], [0.1, FLOOR + 0.97, -0.03], [2.85, 1.32, -0.03], RAIL);
}

const ROWS: [number, number][] = [[5.0, 6.4], [8.4, 9.85], [12.9, 14.35], [17.25, 18.7]];
/** Water side: blind ribbed wall over the long window band, a row of square windows below it, and the tall glass hall. */
function north(b: BuildingTools) {
  const f = new Front(b, [33.7, -14.35], [-33.8, -13.35]), L = f.len, P = 1.833, at = (k: number) => 2.8 + k * P, halls = [51.95, 59.85].flatMap(t => [hole(t, 7.84, 1.75, 6.9), hole(t, 7.84, 6.98, 15.6)]), row = Array.from({length: 25}, (_, k) => hole(at(k), 1.24, 4.95, 6.3)), low = [8, 10, 12, 14, 16, 18, 20, 22, 24].map(k => hole(at(k), 1.24, 1.85, 3.35)), door = hole(at(13), 1.0, 1.85, 3.75);
  slabWall(f, rect(0, L, 0, NORTH), [...halls, ...row, ...low, door], WALL, 0.24); for (const h of [...row, ...low, door]) pane(f, h); f.box(0, 47.9, 0, 1.7, 0, 0.08, BRICK); f.box(63.9, L, 0, 1.7, 0, 0.08, BRICK); f.box(47.9, 63.9, 0, 1.65, 0, 0.08, BRICK);
  halls.forEach((h, i) => f.glaze(h, {frame: SASH, depth: 0.24, lights: 4, transoms: i % 2 ? [8.7, 10.45, 12.2, 13.9, 15.1] : [2.65, 4.05, 5.45], bar: 0.08, rail: true})); f.box(55.86, 55.94, 1.75, 15.6, 0, 0.06, SASH); f.box(48.03, 63.77, 6.86, 7.02, 0, 0.06, SASH);
  for (let k = 0; k < 37; k++) { const t = at(k) - P / 2; if (t > L - 0.3) break; const y = t > 47.7 && t < 64.1 ? 15.7 : 10.6; rib(f, t, y, 20.85); if (y < 15 && t < 47) rib(f, t, 1.7, 6.9); else if (y < 15) rib(f, t, 1.7, 10.6); } strip(f, 0, L, 20.85, 21.15, 0, RIB + 0.03, WALL, true); solid(f, 0, L, NORTH, NORTH + 0.25, -0.4, 0.2, WALL);
  for (const t of [4.55, 19.2, 33.9, 46.7, 65.0]) rib(f, t, t > 60 ? 1.7 : 10.8, 20.8, 0.07, PIPE, 0.1, 0.26);
  // { I I S G } on the glass of the hall
  const word = (s: string, u: number, h: number) => f.tris(wordOutlines(s, h, 3).parts.flatMap(p => p.tris.flatMap(k => k.map(([a, y]): P3 => [u + a, 9.05 + y, -0.19]))), 'white'); 'IISG'.split('').forEach((c, i) => word(c, 53.2 + i * 1.85, 1.1));
  for (const [u, s] of [[51.3, 1], [60.7, -1]] as const) for (const [d, y0, y1, w] of [[0, 7.55, 8.65, 0.2], [0, 8.95, 10.05, 0.2], [-0.2, 8.65, 8.95, 0.2], [0.22, 7.55, 7.77, 0.44], [0.22, 9.83, 10.05, 0.44]]) f.face(rect(u + s * d - w / 2, u + s * d + w / 2, y0 + 0.8, y1 + 0.8), [], -0.19, 'white');
  // the set-back top storey
  const g = new Front(b, [33.7, -9.5], [-33.8, -9.5]); for (let k = 0; k < 37; k++) { const t = at(k) - P / 2; if (t < L - 0.3) rib(g, t, NORTH, 25.3); } strip(g, 0, g.len, 25.3, 25.6, 0, RIB + 0.03, WALL, true); cap(g, TOP);
  // terrace and ramp before the hall
  prism(b, box(-36.5, -15.4, -16.4, -13.75), 0, 1.15, BRICK, BAND); const r = new Front(b, [-15.4, -16.4], [-36.5, -16.4]); railing(r, 0.1, r.len - 0.1, 1.15, -0.15); for (let k = 0; k < 3; k++) b.box(-14.75 + k * 0.32, 0, -15.2, 0.4, 0.95 - k * 0.3, 2.2, BAND);
}
/** The long window band on the first floor, rounded towards the glass hall, and the red-capped lobby under its other end. */
function ribbon(b: BuildingTools) {
  const ring: P2[] = [[32.0, -14.1], [31.9, -18.2], [-0.3, -17.75], [-2.7, -18.2], [-5.0, -18.55], [-7.3, -18.65], [-9.7, -18.5], [-12.0, -18.2], [-14.3, -17.7], [-15.0, -17.5], [-14.5, -13.5]], cx = 8, cz = -15.9, inset = ring.map(([x, z]): P2 => [x + Math.sign(cx - x) * Math.min(0.14, Math.abs(cx - x)), z < cz ? z + 0.14 : z]);
  prism(b, ring, 6.85, 8.35, WALL, null); prism(b, inset, 8.35, 9.95, 'glass', null); prism(b, ring, 9.95, 10.65, WALL);
  for (let i = 0; i + 1 < ring.length; i++) { const f = new Front(b, ring[i], ring[i + 1]), L = f.len, n = Math.max(1, Math.round(L / 0.93)); for (let k = 0; k <= n; k++) solid(f, Math.min(L - 0.09, Math.max(0, L * k / n - 0.045)), Math.min(L, Math.max(0.09, L * k / n + 0.045)), 8.35, 9.95, -0.16, -0.03, SASH); if (i) { for (const y of [8.35, 9.86]) solid(f, 0, L, y, y + 0.09, -0.15, -0.02, SASH); railing(f, 0.05, L - 0.05, 10.75, -0.35, 0.75); } }
  const f = new Front(b, ring[1], ring[2]); for (const t of [2.2, 4.1, 17.2, 19.2, 31.3]) post(f, t - 0.07, t + 0.07, 7.2, 10.1, 0, 0.14, PIPE);
  const lobby: P2[] = [[31.9, -14.0], [31.5, -17.0], [19.8, -14.55], [19.8, -14.0]]; prism(b, lobby, 0.45, 4.05, 'glass', null); prism(b, lobby.map(([x, z]): P2 => [x + (x > 25 ? 0.1 : -0.12), z - 0.12]), 4.05, 4.5, RED, RED); prism(b, lobby.map(([x, z]): P2 => [x + (x > 25 ? 0.05 : -0.05), z - 0.05]), 0, 0.45, BRICK, null);
  for (const [p, q, n] of [[lobby[0], lobby[1], 3], [lobby[1], lobby[2], 8]] as [P2, P2, number][]) { const g = new Front(b, p, q), L = g.len; for (const y of [0.95, 1.6, 2.25, 2.9, 3.5]) solid(g, 0, L, y - 0.035, y + 0.035, -0.02, 0.07, RED); for (let k = 0; k <= n; k++) solid(g, Math.max(0, L * k / n - 0.05), Math.min(L, L * k / n + 0.05), 0.45, 4.05, -0.02, 0.06, RED); if (n > 3) { solid(g, 0.7, 2.6, 0.45, 2.9, 0.02, 0.09, 'white'); g.box(0.85, 1.6, 0.6, 2.75, 0.09, 0.14, 'glass'); g.box(1.7, 2.45, 0.6, 2.75, 0.09, 0.14, 'glass'); } }
}
/** The two end walls and the stair towers at their north corners. */
function ends(b: BuildingTools) {
  const tower = (f: Front, t: number, base: number) => { const hs = ROWS.map(([a, e]) => hole(t, 1.4, a, e)); slabWall(f, rect(0, f.len, 0, 25.9), hs, WALL, 0.24); for (const h of hs) { pane(f, h); for (const y of [h.y0 - 0.45, h.y1 + 0.3]) strip(f, t - 0.75, t + 0.75, y, y + 0.1, 0, 0.1, WALL, true); } f.box(0, f.len, 0, base, 0, 0.08, BRICK); cap(f, 25.9); };
  const ne = new Front(b, [38.15, -14.4], [33.7, -14.35]); tower(ne, 3.5, 1.7); for (const t of [0.25, 2.1]) rib(ne, t, 1.7, 25.4); const nw = new Front(b, [-33.8, -13.35], [-38.2, -13.3]); tower(nw, 1.1, 3.1); for (const t of [2.2, 4.1]) rib(nw, t, 3.1, 25.4);
  const e = new Front(b, [38.3, 2.95], [38.15, -14.4]); tower(e, 15.3, 1.7); ribs(e, 0.6, 25.5, () => 1.7); const back = new Front(b, [34.75, 2.95], [38.3, 2.95]); slabWall(back, rect(0, back.len, 0, 25.9), [], WALL, 0.2); cap(back, 25.9);
  const east = new Front(b, [34.75, 17.95], [34.6, 2.95]), hs = [hole(6.2, 1.25, 4.8, 6.8), hole(9.9, 1.25, 4.8, 6.8)]; slabWall(east, rect(0, east.len, 0, TOP), hs, WALL, 0.24); for (const h of hs) pane(east, h, 2, [6.0]); ribs(east, 1.6, 25.3, () => 4.0); cap(east, TOP); east.box(0, east.len, 0, 3.9, 0, 0.08, BRICK); for (const t of [7.7, 9.55]) rib(east, t, 5, 25.3, 0.07, PIPE, 0.1, 0.26);
  // west: the old loading side with the wide window of the reading room and the red spiral stair
  const w = new Front(b, [-38.2, -13.35], [-38.1, 3.95]), at = [3.3, 7.0, 10.7, 12.55, 14.4], wide = hole(8.85, 12.6, 4.0, 6.75), up = [[8.2, 9.75], [12.85, 14.4]].flatMap(([a, d]) => at.map(t => hole(t, 1.38, a, d))), cel = hole(7.0, 1.3, 2.3, 2.7);
  slabWall(w, rect(0, w.len, 0, 25.9), [wide, ...up], WALL, 0.24); pane(w, wide, 7); for (const h of up) pane(w, h); f0(w, cel); ribs(w, 0.55, 25.5, t => t > 2.4 && t < 15.3 ? 6.95 : 3.2); cap(w, 25.9); w.box(0, w.len, 0, 3.15, 0, 0.08, BRICK);
  const s = new Front(b, [-38.1, 3.95], [-34.25, 3.95]); slabWall(s, rect(0, s.len, 0, 25.9), [], WALL, 0.2); s.box(0, s.len, 0, 3.15, 0, 0.08, BRICK); cap(s, 25.9);
  const v = new Front(b, [-34.25, 3.95], [-34.15, 18.8]), L = v.len, hi = [2.475, 4.325, 8.025, 9.875, 11.725].map(t => hole(t, 1.38, 12.85, 14.4)), mid = [4.325, 8.025, 9.875, 11.725].map(t => hole(t, 1.38, 8.3, 9.85)), low = [4.325, 8.025, 9.875].map(t => hole(t, 1.25, 4.6, 6.1));
  slabWall(v, [[0, 0], [11.45, 0], [11.45, 6.85], [L, 6.85], [L, TOP], [0, TOP]], [...hi, ...mid, ...low], WALL, 0.24); for (const h of [...hi, ...mid, ...low]) pane(v, h); v.box(0, 11.45, 0, 4.2, 0, 0.08, BRICK); for (const [a, d, y0, y1] of [[0, 3.65, 4.2, 6.85], [3.65, 5.0, 4.2, 4.54], [3.65, 5.0, 6.16, 6.85], [5.0, 7.35, 4.2, 6.85], [7.35, 10.55, 4.2, 4.54], [7.35, 10.55, 6.16, 6.85], [8.7, 9.2, 4.54, 6.16], [10.55, 11.45, 4.2, 6.85]]) v.box(a, d, y0, y1, 0, 0.08, DARK); ribs(v, 1.55, 25.3, () => 6.95); cap(v, TOP); for (const t of [3.4, 6.7]) for (const u of [0]) { v.box(t - 0.5 + u, t + 0.5 + u, 0.05, 2.1, 0.08, 0.13, SASH); }
  spiral(b, -39.95, -9.2);
}
function f0(f: Front, h: Hole) { f.box(h.t - h.w / 2, h.t + h.w / 2, h.y0, h.y1, 0.08, 0.13, SASH); }
/** Red steel fire stair in its cage of round bars. */
function spiral(b: BuildingTools, x: number, z: number) {
  const H = 17.4; b.add(new T.CylinderGeometry(0.09, 0.09, H, 6), RED, x, H / 2, z); for (let k = 0; k < 22; k++) { const a = k * Math.PI / 11; b.add(new T.CylinderGeometry(0.025, 0.025, H, 3, 1, true), RED, x + 1.4 * Math.cos(a), H / 2, z + 1.4 * Math.sin(a)); }
  for (const y of [0.1, 4.6, 8.9, 13.2, H]) b.add(new T.TorusGeometry(1.4, 0.05, 3, 20).rotateX(Math.PI / 2), RED, x, y, z); const n = 72, tread = new T.Shape([new T.Vector2(0, 0), new T.Vector2(1.38, -0.2), new T.Vector2(1.38, 0.2)]);
  for (let k = 0; k < n; k++) b.add(new T.ExtrudeGeometry(tread, {depth: 0.05, bevelEnabled: false}).rotateX(-Math.PI / 2), RED, x, 0.2 + k * 0.19, z, k * 0.36);
}

export function buildSocialHistory(_w: number, _d: number, b: BuildingTools): void {
  const d = EDGE; prism(b, box(-34.15 + d, 34.6 - d, -9.5, 14.75), 0, TOP, WALL); prism(b, box(-34.15 + d, -2.3, 14.75, 18.25 - 0.3), 6.95, TOP, WALL); prism(b, box(-0.3, 34.65 - d, 14.75, 17.95 - d), 0, TOP, WALL);
  prism(b, [[33.75, -14.35 + d], [-33.85, -13.35 + d], [-33.85, -9.5], [33.75, -9.5]], 0, NORTH, WALL); prism(b, [[-33.8, -13.33 + d], [-38.15 + d, -13.3 + d], [-38.1 + d, 3.95 - d], [-33.8, 3.95 - d]], 0, 25.9, WALL); prism(b, [[33.7, -14.35 + d], [38.15 - d, -14.35 + d], [38.25 - d, 2.95 - d], [33.7, 2.95 - d]], 0, 25.9, WALL);
  for (const [x, z0, z1, s] of [[-33.8, -13.3, -9.5, 1], [33.7, -14.3, -9.5, -1]] as const) b.add(new T.PlaneGeometry(z1 - z0, 4.6), WALL, x + s * 0.02, 23.55, (z0 + z1) / 2, s * Math.PI / 2);
  prism(b, box(6.3, 6.6, 3.2, 10), TOP, 26.4, WALL); prism(b, box(-6.2, 6.4, 3.2, 10), TOP, 28.4, WALL);
  southWest(b); southEast(b); terrace(b); north(b); ribbon(b); ends(b);
}
