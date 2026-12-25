/**
 * Hotel Jakarta, Javakade 766 (SeARCH, 2018), west tip of Java-eiland, BAG pand 0363100012247056.
 *
 * Rebuilt 2026-12-23 from photographs; the model before had an orange frame round a black hole in nearly every room and torn roofs from
 * the height scan. Straightened Gemeente Amsterdam panoramas (CC BY 4.0), x east and z south of the BAG centroid in metres: the IJ side
 * TMX7316010203-001587_pano_0000_000736 and 000738, the north side TMX7316010203-001667_pano_0000_001475, 001481 and 001448, the end on
 * the bridge ramp 001416 of that series and TMX7316010203-001908_pano_0000_000418. Wall lines and roof heights from 3DBAG.
 *
 * Every room is one timber box behind glass. The boxes keep one pitch along the wall and step 0.83 m sideways from storey to storey.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {wordOutlines} from './letter-outlines';
import {Front, rect, type Col, type Hole, type P2} from './masonry-front-kit';
import {slabWall, solid} from './shell-front-kit';
import {strip} from './street-course-kit';

type P3 = [number, number, number];
const GREY: Col = 'greyBrick', BROWN: Col = 'bronze', TIMBER: Col = 'ochre', SASH: Col = 'frame', BASE: Col = 'stone', ROOF: Col = 'concrete', PALE: Col = 'canopyGlass', SIGN: Col = 'green';
const STOREY = 2.9, F = (k: number) => 7.5 + STOREY * k, LOW = 20.4, TALL = 31.9, PITCH = 3.43, STEP = 0.83, ROOM = 2.35;
/** The corners of the walls, clockwise from the west tip: IJ side, both ends of the east wall, north side. */
const TIP: P2 = [-22.5, 2.1], SE: P2 = [69.4, 28.4], EAST: P2 = [73.3, 14.9], NE: P2 = [67.6, -15.85], NW: P2 = [-22.4, 1.2];
/** Along the IJ side and along the north side: where the tall part meets the low one. */
const SOUTH_STEP = 50.7, NORTH_STEP = 42.2, SHAFT = 49.3;
const hole = (t: number, w: number, y0: number, y1: number): Hole => ({t, w, y0, y1});
const span = (a: number, e: number, y0: number, y1: number): Hole => hole((a + e) / 2, e - a, y0, y1);
const between = (p: P2, q: P2, t: number): P2 => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + (q[0] - p[0]) * t / l, p[1] + (q[1] - p[1]) * t / l]; };

const room = (t: number, k: number) => hole(t + ROOM / 2, ROOM, F(k) + 0.13, F(k) + STOREY - 0.13);
/** Which rooms step to the right: read off the photographs for the tall part, the same rhythm carried on along the low one. */
const STEPS: readonly string[] = ['1010010', '1101011', '0001001', '0110101', '0001101', '0001011', '1010011', '1110111'];
const stepOf = (n: number, k: number) => STEPS[(k + (n > 6 ? 3 : 0)) % 8][n % 7] === '1' ? STEP : 0;
/** One room: three lights over a glass balustrade, the timber lining showing at one side; a few stand open. */
function roomWindow(f: Front, h: Hole, open: 0 | 1 | 2 = 0) {
  const a = h.t - h.w / 2, e = h.t + h.w / 2, y = h.y0 + 1.12; f.glaze(h, {frame: SASH, depth: 0.26, lights: 3, transoms: [y], bar: 0.055, rail: true}); f.box(a, a + 0.09, h.y0, h.y1, -0.25, -0.02, TIMBER); f.box(a + 0.09, e, h.y1 - 0.07, h.y1, -0.25, -0.03, TIMBER);
  if (open) { const [u, v] = open === 1 ? [a + 0.09, a + 1.25] : [e - 0.95, e]; f.box(u, v, y + 0.06, h.y1 - 0.07, -0.25, -0.14, 'dark'); f.box(open === 1 ? u : u, u + 0.34, y + 0.06, h.y1 - 0.07, -0.14, -0.1, TIMBER); }
}
/** Dark floor lines with a small shadow edge. */
function floors(f: Front, t0: number, t1: number, ks: readonly number[], c: Col) { for (const k of ks) strip(f, t0, t1, F(k) - 0.07, F(k) + 0.07, 0, 0.1, c, true); }
/** Curtain wall: the glass of one stretch cut into sheets of at most `most` metres. */
function curtain(a: number, e: number, y0: number, y1: number, most = 11): Hole[] { const n = Math.ceil((e - a) / most), w = (e - a) / n; return Array.from({length: n}, (_, i) => span(a + w * i + 0.03, a + w * (i + 1) - 0.03, y0, y1)); }
function glazed(f: Front, hs: readonly Hole[], pitch: number, transoms: number[] = [], bar = 0.07) { for (const h of hs) f.glaze(h, {frame: SASH, depth: 0.2, lights: Math.max(1, Math.round(h.w / pitch)), transoms: transoms.filter(y => y > h.y0 + 0.3 && y < h.y1 - 0.3), bar, rail: true}); }
const panel = (f: Front, a: number, e: number, k: number, c: Col, n = 1) => f.box(a, e, F(k) + 0.1, F(k + n) - 0.1, -0.12, 0.06, c);
const vent = (f: Front, t: number, k: number) => { f.box(t, t + 0.62, F(k) + 0.1, F(k + 1) - 0.1, -0.12, 0.03, SASH); f.box(t + 0.1, t + 0.52, F(k) + 0.25, F(k + 1) - 0.25, 0.03, 0.08, 'dark'); };
function cap(f: Front, a: number, e: number, y: number, c: Col) { solid(f, a, e, y - 0.12, y + 0.06, -0.4, 0.12, c); }
function word(f: Front, s: string, t: number, y: number, h: number, w: number, o: number) { f.tris(wordOutlines(s, h, w).parts.flatMap(p => p.tris.flatMap(k => k.map(([u, v]): P3 => [t + u, y + v, o]))), SIGN); }

/** IJ side: glass ground floor of two storeys, the tall part with its glass west end, the long low wing. */
function south(b: BuildingTools) {
  const f = new Front(b, TIP, SE), L = f.len, rooms: {h: Hole; open: 0 | 1 | 2}[] = [], opened: Record<string, 1 | 2> = {'4-7': 2, '1-6': 1, '3-6': 1, '0-7': 2, '6-7': 2, '6-6': 1, '3-2': 2, '5-2': 2, '6-2': 1, '2-2': 1, '9-2': 1, '14-2': 1, '15-2': 1, '11-1': 1, '16-1': 2, '11-3': 2, '12-3': 1, '8-0': 2};
  for (let k = 0; k < 8; k++) for (let n = 0; n < 21; n++) { const t = 22.7 + n * PITCH + stepOf(n, k); if (k > 3 && n > 6 || n === 7 && k > 2 || k === 0 && n > 16) continue; if (t < SOUTH_STEP && t + ROOM > SOUTH_STEP) continue; rooms.push({h: room(t, k), open: opened[`${n}-${k}`] ?? 0}); }
  const west = [0, 1, 2, 3, 4, 5].flatMap(k => curtain(0.3, 22.2, F(k) + 0.1, F(k + 1) - 0.1)), high = [span(0.3, 7.9, F(6) + 0.1, 31.75), ...curtain(8.1, 10.7, F(6) + 0.1, F(7) - 0.1)], strips = curtain(81.2, L - 0.3, F(0) + 0.1, F(1) - 0.1, 7), low = curtain(0.3, 66.2, 0.9, 7.2, 8.4), shop = curtain(66.4, L - 0.3, 4.1, 7.2, 7.5), deck = span(19.1, 22.2, F(6) + 0.1, 30.5), gates = [span(70.2, 74.9, 0.3, 3.2), span(80.3, 85, 0.3, 3.2)];
  slabWall(f, [[0, 0], [L, 0], [L, LOW], [SOUTH_STEP, LOW], [SOUTH_STEP, TALL], [0, TALL]], [...rooms.map(r => r.h), ...west, ...high, ...strips, ...low, ...shop, deck, ...gates], GREY, 0.28);
  for (const r of rooms) roomWindow(f, r.h, r.open); glazed(f, west, 1.02); glazed(f, high.slice(1), 1.02); glazed(f, strips, 0.86); glazed(f, low, 1.53, [4.05], 0.08); glazed(f, shop, 1.53);
  floors(f, 0, SOUTH_STEP, [0, 1, 2, 3, 4, 5, 6], SASH); floors(f, 8, SOUTH_STEP, [7, 8], SASH); floors(f, SOUTH_STEP + 0.02, L, [0, 1, 2, 3, 4], SASH); cap(f, 0, SOUTH_STEP, TALL, GREY); cap(f, SOUTH_STEP, L, LOW, GREY);
  // glass corner of the garden under the roof, its timber trusses close behind the panes
  f.glaze(high[0], {frame: SASH, glass: PALE, depth: 0.2, lights: 6, transoms: [F(7)], bar: 0.07, rail: true}); trusses(f, 0.5, 7.7);
  for (let k = 0; k < 6; k++) { for (const [a, e] of k % 2 ? [[5.2, 6.2], [8.5, 9.3], [12.2, 14.1], [20.6, 22.1]] : [[5.2, 7.0], [11.3, 13.2], [16.1, 17.2]]) panel(f, a, e, k, GREY); for (const [t, ks] of [[4.35, '134'], [10.75, '0236'], [14.35, '012345'], [19.3, '012345']] as const) if (ks.includes(String(k))) vent(f, t, k); }
  vent(f, 3.6, 6); vent(f, 10.05, 6); for (const [a, e] of [[15.4, 17.1]]) f.box(a, e, F(6) + 0.2, 30.6, 0, 0.05, PALE);
  // the open deck: a pale frame with timber inside
  f.surround(deck, SIGN, 0.16, 0.12); f.face(rect(19.1, 22.2, F(6) + 0.1, 30.5), [], -0.27, 'dark'); f.box(19.1, 19.9, F(6) + 0.1, 30.5, -0.27, -0.06, TIMBER); f.box(19.9, 22.2, 28.9, 30.5, -0.27, -0.1, TIMBER); f.box(20.2, 22.1, F(6) + 0.1, 26.1, -0.1, -0.05, PALE);
  for (const [a, e] of [[83.4, 84.3], [86.0, 87.0], [89.4, 91.2]]) panel(f, a, e, 0, GREY); for (const [a, e, y] of [[86.8, 87.9, 3.0], [89.4, 90.5, 3.0]]) f.box(a, e, 0.4, y, 0, 0.06, SASH); gates.forEach((h, i) => f.glaze(h, {frame: SASH, glass: i ? 'glass' : 'dark', depth: 0.2, lights: 4, bar: 0.08, rail: true}));
  strip(f, 66.3, L, 3.85, 4.0, 0, 0.12, SASH, true); word(f, 'HOTEL JAKARTA', 89.6, 5.9, 0.75, 9, -0.16);
}
/** Diagonal timbers of the garden roof, seen through the glass corner. */
function trusses(f: Front, a: number, e: number, flip = false) { for (let i = 0; i < 4; i++) { const w = (e - a) / 4, t = a + w * i, q = (p: P2[]): P2[] => (flip ? p.map(([x, y]): P2 => [a + e - x, y]).reverse() : p); for (const y of [F(6) + 0.6, F(7) + 0.5]) f.face(q([[t + 0.05, y], [t + 0.27, y], [t + w - 0.05, y + 2.5], [t + w - 0.27, y + 2.5]]), [], -0.155, TIMBER); } f.face(rect(a, e, 31.3, 31.55), [], -0.15, TIMBER); }

/** North side: the low wing in brown perforated panels, the blind shaft with the name, the winter garden and the glass prow. */
function north(b: BuildingTools) {
  const f = new Front(b, NE, NW), L = f.len, rooms: {h: Hole; open: 0 | 1 | 2}[] = []; for (let k = 0; k < 4; k++) for (let n = 0; n < 12; n++) rooms.push({h: room(0.45 + n * PITCH + (k % 2 ? STEP : 0) * (n % 5 === 3 ? 0 : 1), k), open: n === 10 && k === 3 ? 2 : n === 0 && k === 2 ? 1 : 0});
  const garden = [0.5, 6.7, 12.9].flatMap(y => curtain(SHAFT + 0.15, 66.6, y, y + 6.14, 9)), upper = [4, 5, 6, 7].flatMap(k => curtain(SHAFT + 0.15, 66.6, F(k) + 0.1, F(k + 1) - 0.1, 9)), prow = [0, 1, 2, 3, 4, 5].flatMap(k => curtain(66.8, L - 0.3, F(k) + 0.1, F(k + 1) - 0.1, 12.6)), top = [6, 7].flatMap(k => curtain(66.8, 81.9, F(k) + 0.1, F(k + 1) - 0.1)), corner = span(82.1, L - 0.3, F(6) + 0.1, 31.75), foot = curtain(66.8, L - 0.3, 0.5, 7.2, 8.4), shop = curtain(0.4, 38, 3.25, 6.05, 9.5), door = span(30.2, 38, 0.35, 3.05);
  slabWall(f, [[0, 0], [L, 0], [L, TALL], [NORTH_STEP, TALL], [NORTH_STEP, LOW], [0, LOW]], [...rooms.map(r => r.h), ...garden, ...upper, ...prow, ...top, corner, ...foot, ...shop, door], BROWN, 0.28); for (const r of rooms) roomWindow(f, r.h, r.open);
  glazed(f, garden, 1.74, [2.1, 3.7, 5.2, 8.2, 9.7, 11.3, 14.4, 15.9, 17.4], 0.06); glazed(f, upper, 1.16); glazed(f, prow, 1.0); glazed(f, top, 1.0); glazed(f, foot, 1.65, [2.3], 0.08); glazed(f, shop, 1.5); glazed(f, [door], 1.3); f.glaze(corner, {frame: SASH, glass: PALE, depth: 0.2, lights: 6, transoms: [F(7)], bar: 0.07, rail: true}); trusses(f, 82.3, L - 0.5, true);
  floors(f, 0, NORTH_STEP - 0.05, [0, 1, 2, 3, 4], SASH); floors(f, SHAFT + 0.1, 66.7, [4, 5, 6, 7], SASH); floors(f, 66.7, L, [0, 1, 2, 3, 4, 5, 6], SASH); floors(f, 66.7, 82, [7], SASH); cap(f, 0, NORTH_STEP, LOW, BROWN); cap(f, NORTH_STEP, L, TALL, BROWN); strip(f, SHAFT + 0.1, 82, 31.0, 31.75, 0, 0.08, SASH, true);
  f.box(66.65, 66.85, F(0), 31, 0, 0.1, SASH);
  // brown panels between the panes of the prow, shifting from storey to storey
  const at: [number, number, string][] = [[66.9, 67.8, '012345'], [71.7, 72.7, '01'], [70.7, 71.8, '23'], [70.7, 72.7, '45'], [75.5, 76.5, '0123'], [75.2, 76.4, '45'], [78.6, 79.4, '45'], [81.8, 83.8, '0123'], [81.0, 83.9, '45'], [85.2, 86.0, '0123']]; for (const [a, e, ks] of at) for (const k of ks) panel(f, a, e, +k, BROWN); panel(f, 66.9, 68.6, 6, BROWN, 2); panel(f, 74.4, 78.2, 6, BROWN, 2);
  for (const [t, ks] of [[51.0, '4567'], [54.0, '4567'], [79.6, '45'], [80.4, '1'], [88.2, '023']] as const) for (const k of ks) vent(f, t, +k);
  // cleaning ladder in the winter garden
  for (let y = 2.3; y < 19; y += 0.55) f.box(51.35, 53.0, y, y + 0.08, 0, 0.09, SASH); for (const t of [51.3, 53.0]) f.box(t, t + 0.07, 2.2, 19, 0, 0.09, SASH);
  // blind shaft with the name reading downwards
  f.box(NORTH_STEP + 0.02, SHAFT, 0.3, TALL - 0.15, 0, 0.22, BROWN); for (const y of [6, 9, 12, 15, 18, 21, 24, 27, 30]) f.box(NORTH_STEP + 0.02, SHAFT, y - 0.02, y + 0.02, 0.22, 0.26, SASH); 'HOTEL JAKARTA'.split('').forEach((c, i) => { if (c !== ' ') word(f, c, 43.05, 28.3 - i * 1.52, 0.95, 1.1, 0.3); });
  // grey foot of the low wing: garage door, bins, entrance with its round revolving door
  f.box(0, 21, 0, 3.1, 0, 0.07, BASE); f.box(28, 30.1, 0, 3.1, 0, 0.07, BASE); f.box(21, 28, 2.75, 3.1, 0, 0.07, BASE); f.box(21, 28, 0.1, 2.75, 0, 0.04, SASH); for (let y = 0.5; y < 2.7; y += 0.4) f.box(21.1, 27.9, y, y + 0.05, 0.04, 0.08, BASE);
  const [x, z] = between(NE, NW, 40.1); b.add(new T.CylinderGeometry(1.75, 1.75, 5.6, 18), 'glass', x, 3.15, z - 0.35); for (const y of [0.35, 3.1, 6.0]) b.add(new T.CylinderGeometry(1.83, 1.83, 0.22, 18), SASH, x, y, z - 0.35); for (let k = 0; k < 9; k++) { const a = Math.PI * 2 * k / 9; b.add(new T.BoxGeometry(0.09, 5.6, 0.09), SASH, x + 1.79 * Math.cos(a), 3.15, z - 0.35 + 1.79 * Math.sin(a), -a); }
}

/** The end on the bridge ramp: brown rooms, a glazed stair, slim windows; and the short dark glass wall round the corner. */
function east(b: BuildingTools) {
  const f = new Front(b, EAST, NE), L = f.len, at = [[5.6, 9.9, 12.6, 16.0], [6.4, 9.1, 12.6, 16.0], [6.4, 9.9, 12.6, 16.9], [5.6, 9.1, 12.6, 16.0]], rooms = at.flatMap((ts, k) => ts.map(t => ({h: room(t, k), open: ({'5.6-0': 1, '9.1-3': 1, '12.6-3': 1} as Record<string, 0 | 1 | 2>)[`${t}-${k}`] ?? 0 as 0 | 1 | 2}))), stair = [0, 2].map(k => span(19.6, 21.0, F(k) + 0.1, F(k + 2) - 0.1)), slim = [[22.8, 0, 1], [25.4, 1, 1], [26.3, 2, 2], [28.1, 3, 1], [28.9, 0, 3]].map(([t, k, n]) => span(t, t + 0.72, F(k) + 0.1, F(k + n) - 0.1)), ground = [...curtain(4.1, 20.9, 3.2, 6.0, 8.5), span(24.6, 27.9, 3.2, 6.1)];
  slabWall(f, rect(0, L, 0, LOW), [...rooms.map(r => r.h), ...stair, ...slim, ...ground], BROWN, 0.28); for (const r of rooms) roomWindow(f, r.h, r.open); glazed(f, stair, 1.4, [F(1), F(3)]); glazed(f, slim, 0.72, [F(1), F(2), F(3)]); glazed(f, ground.slice(0, 2), 1.05); glazed(f, ground.slice(2), 3.3); floors(f, 0, L, [0, 1, 2, 3, 4], BROWN); cap(f, 0, L, LOW, BROWN); f.box(0, L, 0, 3.05, 0, 0.07, BASE); for (const h of slim) f.surround(h, SASH, 0.06, 0.05);
  const g = new Front(b, SE, EAST), M = g.len, up = [[2.95, 3, 0.85], [4.6, 3, 0.85], [10.6, 3, 1.5], [2.2, 2, 0.8], [4.6, 2, 0.8], [2.2, 1, 0.8], [1.4, 0, 1.6], [8.1, 0, 0.8]].map(([t, k, w]) => span(t, t + w, F(k) + 0.1, F(k + 1) - 0.1)), base = curtain(0.4, M - 0.4, 3.1, 6.9, 7);
  slabWall(g, rect(0, M, 0, LOW), [...up, ...base], GREY, 0.28); glazed(g, up, 0.8); glazed(g, base, 1.3); floors(g, 0, M, [0, 1, 2, 3, 4], SASH); cap(g, 0, M, LOW, GREY); for (let t = 0.82; t < M - 0.3; t += 0.82) for (let k = 0; k < 4; k++) if (!up.some(h => Math.abs(h.t - t) < h.w / 2 + 0.08 && h.y0 < F(k) + 1.4 && h.y1 > F(k) + 1.4)) g.box(t - 0.03, t + 0.03, F(k) + 0.08, F(k + 1) - 0.08, 0, 0.05, SASH);
}

/** `ring` moved `d` metres inwards; its corners run clockwise seen from above (x east, z south). */
function inset(ring: readonly P2[], d: number): P2[] {
  const n = ring.length, line = (i: number) => { const p = ring[i % n], q = ring[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]), u: P2 = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; return {p: [p[0] - u[1] * d, p[1] + u[0] * d] as P2, u}; };
  return ring.map((_, i) => { const a = line((i + n - 1) % n), c = line(i), det = a.u[0] * c.u[1] - a.u[1] * c.u[0], s = ((c.p[0] - a.p[0]) * c.u[1] - (c.p[1] - a.p[1]) * c.u[0]) / det; return [a.p[0] + a.u[0] * s, a.p[1] + a.u[1] * s]; });
}
function prism(b: BuildingTools, ring: readonly P2[], y0: number, y1: number, wall: Col, top: Col) { const g = (a: number, e: number) => new T.ExtrudeGeometry(new T.Shape(ring.map(p => new T.Vector2(...p))), {depth: e - a, bevelEnabled: false}).rotateX(Math.PI / 2).translate(0, e, 0); b.add(g(y0, y1), wall); b.add(g(y1, y1 + 0.12), top); }

export function buildHotelJakarta(_w: number, _d: number, b: BuildingTools & {mark?: (n: string) => void}): void {
  const s = between(TIP, SE, SOUTH_STEP), n = between(NE, NW, NORTH_STEP); prism(b, inset([NW, n, s, TIP], 0.36), 0, TALL - 0.3, GREY, ROOF); prism(b, inset([n, NE, EAST, SE, s], 0.36), 0, LOW - 0.35, GREY, ROOF);
  // the wall of the tall part above the low roof
  const f = new Front(b, s, n), L = f.len, slim = [[8.2, 5, 1], [10.4, 6, 1], [16.6, 5, 2], [20.2, 4, 1]].map(([t, k, m]) => span(t, t + 0.75, F(k) + 0.1, F(k + m) - 0.1)); slabWall(f, rect(0.4, L - 0.4, LOW - 0.4, TALL - 0.05), slim, GREY, 0.2); glazed(f, slim, 0.75); floors(f, 0.1, L - 0.1, [5, 6, 7, 8], SASH); cap(f, 0.1, L - 0.1, TALL, GREY);
  south(b); north(b); east(b);
  // rounded glass nose, the timber-ribbed glass roof of the garden behind it, plant on the roofs
  b.add(new T.CylinderGeometry(0.62, 0.62, TALL - 0.7, 12), 'glass', -22.35, (TALL + 0.3) / 2, 1.66); for (const y of [7.5, ...[1, 2, 3, 4, 5, 6].map(F), TALL - 0.1]) b.add(new T.CylinderGeometry(0.68, 0.68, 0.16, 12), SASH, -22.35, y, 1.66);
  const glass = inset([NW, between(NE, NW, 80), between(TIP, SE, 11), TIP], 0.75); prism(b, glass, TALL - 0.2, TALL - 0.05, PALE, PALE); for (let k = 0; k < 6; k++) { const p = between(NE, NW, 81 + k * 1.75), q = between(TIP, SE, 10 - k * 1.6), r = new Front(b, p, q); solid(r, 0.8, r.len - 0.8, TALL + 0.05, TALL + 0.2, -0.1, 0.1, TIMBER); }
  for (const [x, z, w, d, h, y] of [[7, 6, 13, 5, 0.9, TALL], [19, 7, 6, 7, 1.2, TALL], [48, 5, 16, 7, 1.1, LOW], [63, 9, 5, 6, 0.8, LOW]]) b.box(x, y - 0.45, z, w, h + 0.45, d, ROOF);
}
