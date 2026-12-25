/**
 * Rijksakademie van beeldende kunsten, Sarphatistraat 470: the cavalry barracks of 1864, since 1992 the national academy of fine art, BAG
 * pand 0363100012165748.
 *
 * Rebuilt 2026-12-23 from photographs; the model before had bright orange roofs, painted windows on the street side only and one long
 * blank wall on the Singelgracht. Straightened Gemeente Amsterdam panoramas (CC BY 4.0), x east and z south of the anchor in metres: the
 * Sarphatistraat TMX7316010203-002047_pano_0000_001725, 001733 and 001741, TMX7316010203-002050_pano_0000_000356 and
 * TMX7316010203-001047_pano_0000_002168; the Singelgracht TMX7316010203-001984_pano_0000_000250 to 000259. The front range is drawn
 * here because 3DBAG puts its eaves a metre too high; the inner wings, the studios and the riding hall's roof keep the 3DBAG shell. The
 * west side and the courts cannot be seen from a street or the water and stay plain.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {frameAt} from './gothic-kit';
import {Front, outline, rect, round, type Col, type Hole, type P2} from './masonry-front-kit';
import source from './rijksakademie-footprints.json';
import {capCut, carveBox} from './shell-carve';
import {hull, letters, setBackShell, slabWall, solid} from './shell-front-kit';
import {post, strip} from './street-course-kit';
import {addShell, type ShellSource} from './worship-shell';

type P3 = [number, number, number];
const BRICK: Col = 'brick', DARK: Col = 'greyBrick', STONE: Col = 'stone', SASH: Col = 'frame', EAVES: Col = 'pink', DOOR: Col = 'concrete', TILE: Col = 'slate', IRON: Col = 'bronze', PLASTER: Col = 'ochre', DECK: Col = 'copper';
/** The street range, the gable of the riding hall, the canal range and the glass pavilion, each from the viewer's left. */
const NORTH: [P2, P2] = [[7.3, -34.1], [-72.55, -8]], HALL: [P2, P2] = [[31.28, -48.58], [11.8, -42.2]], CANAL: [P2, P2] = [[-55.1, 45.4], [24.8, 19.3]], GLASS: [P2, P2] = [[-32.9, 49.35], [-18.5, 47.2]];
const L = 84, DEEP = 13.35, WALL = 9.6, EAVE = 10.1, RIDGE = 17.3, MID = 42, HALF = 7.5;

const arch = (t: number, w: number, y0: number, y1: number): Hole => ({...round(t, w, y0, y1), seg: 6});
const flat = (t: number, w: number, y0: number, y1: number, rise = 0): Hole => ({t, w, y0, y1, rise, seg: 6});
/** Arched window in its white frame, with a sill. */
function pane(f: Front, h: Hole, transom: number, lights = 2) { f.glaze(h, {frame: SASH, depth: 0.2, lights, transoms: [transom], bar: 0.09, rail: true}); f.surround(h, SASH, 0.07, 0.045); strip(f, h.t - h.w / 2 - 0.12, h.t + h.w / 2 + 0.12, h.y0 - 0.12, h.y0 - 0.005, 0, 0.1, SASH, true); }
/** A wide door under a fanlight. */
function doorway(f: Front, h: Hole, sill: number, c: Col = DOOR) { f.glaze(h, {frame: SASH, depth: 0.24, lights: 4, transoms: [sill], bar: 0.09, rail: true}); f.box(h.t - h.w / 2 + 0.06, h.t + h.w / 2 - 0.06, h.y0, sill - 0.05, -0.22, -0.06, c); f.box(h.t - 0.015, h.t + 0.015, h.y0 + 0.02, sill - 0.07, -0.06, -0.03, IRON); f.surround(h, SASH, 0.07, 0.045); }
/** Iron cross on the end of a floor beam. */
function anchor(f: Front, t: number, y: number) { for (const s of [-1, 1]) f.quad([t - 0.16, y - s * 0.16 - 0.04, 0.05], [t + 0.16, y + s * 0.16 - 0.04, 0.05], [t + 0.16, y + s * 0.16 + 0.04, 0.05], [t - 0.16, y - s * 0.16 + 0.04, 0.05], IRON); }
/** Corner pier with its open joints. */
function pier(f: Front, t0: number, t1: number, y1: number, o: number) { post(f, t0, t1, 0, y1, 0, o, BRICK); for (let y = 0.7; y < y1 - 0.3; y += 0.52) f.box(t0, t1, y, y + 0.06, 0, o + 0.012, DARK); }

/** One of the two street ranges, seven pairs of windows on two floors; `mirror` turns the plan of the east one round. */
function range(N: Front, mirror: boolean) {
  const x = (t: number) => (mirror ? L - t : t), f = N, pairs = [[1.9, 3.35], [7.05, 8.5], [12.2, 13.55], [17, 18.35], [21.75, 23.2], [26.5, 27.9], [31.7, 33.1]], up = pairs.flat().map(t => arch(x(t), 1.12, 5.75, 8.5)), door = flat(x(17.65), 2.05, 0.05, 4.05, 0.75);
  const low = pairs.filter((_, i) => i !== 3).flatMap((p, i) => p.map(t => (i < 3 && !mirror ? arch(x(t), 1.12, 2.8, 4) : arch(x(t), 1.12, 1.3, 4)))), side = flat(x(29.6), 0.95, 0.15, 2.15);
  const [a, e] = mirror ? [L - (MID - HALF), L] : [0, MID - HALF]; slabWall(f, rect(a, e, 0, WALL + 0.2), [...up, ...low, door, side], BRICK, 0.24);
  for (const h of up) pane(f, h, 7.75); for (const h of low) pane(f, h, h.y0 > 2 ? 3.4 : 2.85); doorway(f, door, 2.85); f.glaze(side, {frame: DOOR, depth: 0.12, lights: 1, bar: 0.1, rail: true}); f.box(side.t - 0.4, side.t + 0.4, 0.2, 2.08, -0.1, -0.02, DOOR);
  for (const t of [0.6, 2.6, 5.4, 7.8, 10.3, 12.9, 15.4, 20.2, 22.4, 24.6, 27.2, 29.6, 32.4]) { anchor(f, x(t), 4.95); anchor(f, x(t), 9.05); }
  pier(f, mirror ? L : -0.95, mirror ? L + 0.95 : 0, WALL, 0.13); f.box(a, e, 0, 0.42, 0, 0.06, DARK); for (const t of [19.4, 33.9]) f.box(x(t) - 0.05, x(t) + 0.05, 0.1, WALL, 0, 0.1, DOOR);
}
/** The stairs outside both ranges: landings on a pole with flights between them. */
function escape(f: Front, t: number, s: 1 | -1) {
  const stop = [[t + s * 1.6, 2.35], [t - s * 0.4, 5.0], [t + s * 1.6, 7.35], [t - s * 0.4, 9.15]] as const, bar = (a: P2, b: P2, o0: number, o1: number, h: number) => { const [p, q] = a[0] < b[0] ? [a, b] : [b, a]; f.slab([[p[0], p[1]], [q[0], q[1]], [q[0], q[1] + h], [p[0], p[1] + h]], o0, o1, IRON); f.face([[q[0], q[1]], [p[0], p[1]], [p[0], p[1] + h], [q[0], q[1] + h]], [], o0, IRON); };
  let from: P2 = [t - s * 1.5, 0.05]; stop.forEach(([u, y], i) => { const o = i % 2 ? 0.75 : 1.65; bar(from, [u, y], o - 0.4, o + 0.4, 0.16); for (const g of [-0.42, 0.42]) bar([from[0], from[1] + 0.95], [u, y + 0.95], o + g - 0.02, o + g + 0.02, 0.05); solid(f, u - 0.6, u + 0.6, y, y + 0.1, 0.1, 2.1, IRON); solid(f, u - 0.6, u + 0.6, y + 0.98, y + 1.03, 2.05, 2.1, IRON); for (const g of [-0.58, 0.55]) solid(f, u + g, u + g + 0.03, y + 0.1, y + 1.03, 2.05, 2.1, IRON); from = [u, y]; });
  for (const u of [t + s * 1.6, t - s * 0.4]) solid(f, u - 0.06, u + 0.06, 0, 9.1, 1.98, 2.1, IRON);
}
/** The middle of the street front: gateway, three pairs of windows and the pediment. */
function middle(N: Front) {
  const f = N.sub([MID - HALF, 0.6], [MID + HALF, 0.6]), m = HALF, at = [-4.33, 0, 4.33], up = at.flatMap(d => [arch(m + d - 0.71, 1.1, 5.75, 8.5), arch(m + d + 0.71, 1.1, 5.75, 8.5)]), low = [-4.33, 4.33].flatMap(d => [arch(m + d - 0.71, 1.1, 1.3, 4), arch(m + d + 0.71, 1.1, 1.3, 4)]), gate = arch(m, 2.6, 0.02, 4.35), rise = 2.75;
  slabWall(f, [[0, 0], [2 * m, 0], [2 * m, WALL + 0.5], [m, WALL + 0.5 + rise], [0, WALL + 0.5]], [...up, ...low, gate], BRICK, 0.24); for (const h of up) pane(f, h, 7.75); for (const h of low) pane(f, h, 2.85);
  f.glaze(gate, {frame: IRON, glass: 'voidLining', depth: 0.34, lights: 8, transoms: [3.05], bar: 0.07, rail: true}); f.hood(gate, DARK, 0.3, 0.06, 0.02); f.keystone(gate, STONE, 0.36, 0, 0.5, 0.12); f.box(m - 1.75, m + 1.75, 5.02, 5.42, 0, 0.08, SASH); letters(f, 'KAVALLERIE KAZERNE', m, 5.12, 0.22, 3.2, 0.08, 0.1, IRON);
  pier(f, 0, 0.85, WALL, 0.12); pier(f, 2 * m - 0.85, 2 * m, WALL, 0.12); for (const d of [-6, -2.2, 2.2, 6]) { anchor(f, m + d, 4.95); anchor(f, m + d, 9.05); } f.box(0.9, m - 1.75, 0, 0.42, 0, 0.06, DARK); f.box(m + 1.75, 2 * m - 0.9, 0, 0.42, 0, 0.06, DARK);
  cornice(f, -0.35, 2 * m + 0.35);
  // raking cornice, closed all round, and the little roof behind it
  for (const s of [-1, 1]) { const q = (d: number, dy: number, o: number): P3 => [m + s * d, EAVE + rise * (1 - d / (m + 0.45)) + dy, o], ring = (o: number) => [q(m + 0.45, 0.02, o), q(0, 0.02, o), q(0, 0.5, o), q(m + 0.45, 0.5, o)], n = (p: P3): P3 => { const [x, z] = f.at(p[0], p[2]); return [x, p[1], z]; }, u = ring(0.5).map(n), v = ring(-0.3).map(n); hull(tools, [[u, EAVES], [v, EAVES], ...[0, 1, 2, 3].map(i => [[u[i], u[(i + 1) % 4], v[(i + 1) % 4], v[i]], EAVES] as [P3[], Col])]); }
  const n = (t: number, y: number, o: number): P3 => { const [x, z] = f.at(t, o); return [x, y, z]; }, top = EAVE + rise + 0.42; hull(tools, [[[n(-0.3, EAVE + 0.1, -0.31), n(m, top, -0.31), n(2 * m + 0.3, EAVE + 0.1, -0.31)], TILE], [[n(-0.3, EAVE + 0.1, -0.31), n(m, top, -0.31), n(m, top, -3.3), n(-0.3, EAVE + 0.1, -0.9)], TILE], [[n(2 * m + 0.3, EAVE + 0.1, -0.31), n(m, top, -0.31), n(m, top, -3.3), n(2 * m + 0.3, EAVE + 0.1, -0.9)], TILE]]);
}
let tools: BuildingTools;
/** White wooden cornice in two steps. */
function cornice(f: Front, t0: number, t1: number, y = WALL) { solid(f, t0 + 0.06, t1 - 0.06, y, y + 0.22, -0.1, 0.2, EAVES); solid(f, t0, t1, y + 0.22, y + 0.5, -0.1, 0.45, EAVES); }

/** The tiled roof of the street range with its skylights, and its hidden sides. */
function streetRoof(b: BuildingTools, N: Front) {
  const p = (t: number, y: number, o: number): P3 => { const [x, z] = N.at(t, o); return [x, y, z]; }, y = EAVE + 0.005, o = 0.42, base = [p(-1.35, y, o), p(L + 1.35, y, o), p(L + 1.35, y, -DEEP), p(-1.35, y, -DEEP)], a = p(5.9, RIDGE, -6.45), e = p(L - 5.9, RIDGE, -6.45);
  hull(b, [[base, TILE], [[base[0], base[1], e, a], TILE], [[base[1], base[2], e], TILE], [[base[2], base[3], a, e], TILE], [[base[3], base[0], a], TILE]]);
  const k = (RIDGE - y) / (6.45 + o), slope = (r: number) => y + k * (r + o);
  for (const [t, w, r0, r1] of [[17.3, 2.4, 3.8, 5.3], [32, 2.4, 3.8, 5.3], [40, 2.2, 4.4, 5.7], [44, 2.2, 4.4, 5.7], [52, 2.4, 3.8, 5.3], [67, 2.4, 3.8, 5.3], [77, 2.2, 3.8, 5.2], [8, 0.9, 0.4, 1], [14.2, 1, 0.4, 1], [20.3, 1, 0.4, 1], [58, 1, 0.4, 1], [70, 1, 0.4, 1]]) {
    const at = (s: number, r: number, h: number) => p(t + s * w / 2, slope(r) + h, -r), lid = (h: number, g = 0) => [at(-1 + g, r0 + g * 0.4, h), at(1 - g, r0 + g * 0.4, h), at(1 - g, r1 - g * 0.4, h), at(-1 + g, r1 - g * 0.4, h)], up = lid(0.16), dn = lid(-0.1);
    hull(b, [[up, DOOR], [dn, DOOR], ...[0, 1, 2, 3].map(i => [[up[i], up[(i + 1) % 4], dn[(i + 1) % 4], dn[i]], DOOR] as [P3[], Col])]); const g = lid(0.21, 0.12), h = lid(0.1, 0.12); hull(b, [[g, 'canopyGlass'], [h, 'canopyGlass'], ...[0, 1, 2, 3].map(i => [[g[i], g[(i + 1) % 4], h[(i + 1) % 4], h[i]], 'canopyGlass'] as [P3[], Col])]);
  }
  for (const [q, r] of [[[-0.95, -DEEP], [-0.95, 0]], [[L + 0.95, 0], [L + 0.95, -DEEP]], [[L + 0.95, -DEEP], [-0.95, -DEEP]]] as [P2, P2][]) { const f = N.sub(q, r); slabWall(f, rect(f.len > 20 ? 0.36 : 0.01, f.len - (f.len > 20 ? 0.36 : 0.01), 0, WALL + 0.45), [], BRICK, 0.2); if (f.len < 20) cornice(f, -0.45, f.len + (q[0] < 0 ? 0.45 : 0)); }
}

/** The riding hall's gable on the Sarphatistraat. */
function hall(b: BuildingTools) {
  const f = new Front(b, ...HALL), W = f.len, m = W / 2, c = 10.7, gate = flat(c, 2.65, 0.02, 4.85, 1.12), wins = [3.4, 5, 16.3, 17.85].map(t => arch(t, 1.1, 1.65, 4)), R = 0.95, eye = Array.from({length: 20}, (_, k) => [c + R * Math.cos(Math.PI * k / 10), 7.75 + R * Math.sin(Math.PI * k / 10)] as P2), E = 6.6, A = 12.15, up = (t: number) => E + (A - E) * (1 - Math.abs(t - m) / m);
  const ring: P2[] = [[0, 0], [W, 0], [W, E], [m, A], [0, E]], holes = [...wins, gate].map(h => outline(h)); f.face(ring, [...holes, eye], 0, BRICK); for (const h of [...holes, eye]) f.rim(h, -0.24, 0, BRICK, true); f.rim(ring, -0.35, 0, BRICK); f.quad([0, 0, -0.35], [0, E, -0.35], [W, E, -0.35], [W, 0, -0.35], BRICK); f.tris([[0, E, -0.35], [m, A, -0.35], [W, E, -0.35]], BRICK);
  for (const h of wins) { pane(f, h, 2.95, 3); f.hood(h, STONE, 0.3, 0.07, 0.08); } doorway(f, gate, 3.72); f.hood(gate, STONE, 0.36, 0.07, 0.08); f.keystone(gate, STONE, 0.4, 0.05, 0.55, 0.12); for (const s of [-1, 1]) f.box(c + s * 1.65 - 0.25, c + s * 1.65 + 0.25, 2.75, 3.05, 0, 0.06, STONE);
  f.face(eye, [], -0.22, 'glass'); const disc = (r: number, a = 0) => Array.from({length: 20}, (_, k) => [c + r * Math.cos(Math.PI * k / 10 + a), 7.75 + r * Math.sin(Math.PI * k / 10 + a)] as P2); f.slab(disc(R + 0.02), -0.2, 0.05, SASH, [disc(R - 0.11)]); for (let k = 0; k < 3; k++) { const a = Math.PI * k / 3, u: P2 = [Math.cos(a) * 0.9, Math.sin(a) * 0.9], v: P2 = [-Math.sin(a) * 0.03, Math.cos(a) * 0.03]; f.face([[c - u[0] - v[0], 7.75 - u[1] - v[1]], [c + u[0] - v[0], 7.75 + u[1] - v[1]], [c + u[0] + v[0], 7.75 + u[1] + v[1]], [c - u[0] + v[0], 7.75 - u[1] + v[1]]], [], -0.15 + k * 0.005, SASH); } f.slab(disc(R + 0.3), 0, 0.035, DARK, [disc(R + 0.03)]);
  // brick arches climbing under the verge, the verge boards, the ridge knob
  f.corbelArches(0.35, m - 1.2, -1.15, -0.62, 0.98, DARK, null, 0.13, 0, up); f.corbelArches(m + 1.2, W - 0.35, -1.15, -0.62, 0.98, DARK, null, 0.13, 0, up); f.box(0, c - 1.7, 0, 0.4, 0, 0.06, DARK); f.box(c + 1.7, W, 0, 0.4, 0, 0.06, DARK);
  const n = (t: number, y: number, o: number): P3 => { const [x, z] = f.at(t, o); return [x, y, z]; };
  for (const s of [-1, 1]) { const q = (d: number, dy: number, o: number) => n(m + s * d, A + (E - A) * d / m + dy, o), r = (o: number) => [q(m + 0.4, 0.02, o), q(0, 0.02, o), q(0, 0.4, o), q(m + 0.4, 0.4, o)], u = r(0.35), v = r(-0.5); hull(b, [[u, EAVES], [v, EAVES], ...[0, 1, 2, 3].map(i => [[u[i], u[(i + 1) % 4], v[(i + 1) % 4], v[i]], i === 2 ? TILE : EAVES] as [P3[], Col])]); }
  solid(f, m - 0.16, m + 0.16, A + 0.35, A + 0.75, -0.2, 0.3, DOOR);
}

/** The long range on the Singelgracht: arched stable windows, two plastered stretches, white eaves. */
function canal(b: BuildingTools) {
  const f = new Front(b, ...CANAL), W = f.len, top = 7.75, full = [13.55, 15, 17.45, 18.9, 47.75, 49.15, 52.4, 53.85, 59.5, 60.95, 65.4, 66.95, 69.7, 71.1, 75, 77.25, 78.7].map(t => arch(t, 1.08, 2.3, 4.95)), half = [1.55, 3, 5.5, 6.95, 73.5, 81.1, 82.5].map(t => arch(t, 1.05, 3.75, 4.92)), doors = [9.65, 57.75].map(t => arch(t, 1.22, 0.9, 5)), high = flat(52.35, 1.6, 6.05, 7.45, 0.55), wide = flat(42.35, 2.9, 0.9, 5.1, 0.8), plain = [21.35, 62.7].map(t => flat(t, 0.86, 0.9, 3.5)), blind = [arch(46.2, 0.95, 1.4, 4.98), arch(55.65, 1.15, 1.2, 4.95)];
  const all = [...full, ...half, ...doors, high, wide, ...plain, ...blind], cuts = [0.01, 23, 40.6, 56.5, W - 0.01];
  for (let i = 0; i + 1 < cuts.length; i++) slabWall(f, rect(cuts[i], cuts[i + 1], 0, top), all.filter(h => h.t > cuts[i] && h.t < cuts[i + 1]), BRICK, 0.24);
  for (const h of full) pane(f, h, 3.9); for (const h of half) pane(f, h, 4.35); pane(f, high, 6.9, 3); for (const h of doors) doorway(f, h, 3.85); f.blind(blind[0], DARK, 0.16); f.blind(blind[1], SASH, 0.1);
  for (const h of plain) { f.glaze(h, {frame: DOOR, depth: 0.14, lights: 1, bar: 0.1, rail: true}); f.box(h.t - 0.36, h.t + 0.36, h.y0 + 0.05, h.y1 - 0.08, -0.12, -0.03, DOOR); }
  f.glaze(wide, {frame: SASH, depth: 0.24, lights: 4, transoms: [3.9], bar: 0.09, rail: true}); f.surround(wide, SASH, 0.08, 0.045); f.box(wide.t - 1.5, wide.t + 1.5, 3.1, 3.72, 0, 0.7, DOOR);
  // plastered stretches, a skin with the same openings
  for (const [a, e] of [[12.7, 22.2], [61.8, 72.35]]) { const hs = all.filter(h => h.t > a && h.t < e).map(h => outline({...h, y0: h.y0 - 0.13}, 0.085)); f.face(rect(a, e, 0.4, 5.7), hs, 0.044, PLASTER); f.rim(rect(a, e, 0.4, 5.7), 0, 0.044, PLASTER); }
  for (let t = 1; t < W; t += 2.95) if (!all.some(h => Math.abs(h.t - t) < 0.9 && h.y1 > 5.5)) anchor(f, t, 5.95); for (const t of [10.2, 19.7, 58.8, 64.8, 70.7, 74.2]) f.slab(Array.from({length: 10}, (_, k) => [t + 0.17 * Math.cos(k * Math.PI / 5), 7.25 + 0.17 * Math.sin(k * Math.PI / 5)] as P2), 0, 0.05, SASH); f.box(72.45, 72.57, 0.3, top, 0, 0.1, DOOR);
  for (let k = 0; k < 7; k++) cornice(f, k * W / 7 + (k ? 0.004 : -0.4), (k + 1) * W / 7 - (k < 6 ? 0.004 : -0.4), top - 0.02);
}

/** The glass canteen on the water: a wide flat roof on slender white posts over a timber deck. */
function pavilion(b: BuildingTools) {
  const f = new Front(b, ...GLASS), W = f.len, D = 6.1, inn = 1.1, y0 = 1.05, y1 = 5.5;
  solid(f, -0.3, W + 0.3, y1, 5.86, -D - 0.4, 0.35, SASH); solid(f, -0.15, W + 0.15, 5.86, 5.92, -D - 0.3, 0.2, DOOR); solid(f, 0, W, 0, y0 - 0.25, -D - 0.2, 0.05, IRON); for (let k = 0; k < 3; k++) solid(f, -0.25, W + 0.25, y0 - 0.24 + k * 0.08, y0 - 0.17 + k * 0.08, -D - 0.1, 0.5 - k * 0.1, DECK);
  for (let k = 0; k < 5; k++) { const t = 1.3 + k * 3.05; solid(f, t - 0.09, t + 0.09, y0, y1, -0.55, -0.37, SASH); }
  const wall = (g: Front, n: number, solidTo = 0, SASH: Col = 'frame') => { const p = g.len / n; g.rim(rect(0, g.len, y0, y1), -0.1, 0, SASH); for (let k = 0; k < n; k++) { const lo = {t: (k + 0.5) * p, w: p - 0.05, y0: y0 + 0.02, y1: 3.1}, hi = {...lo, y0: 3.4, y1: y1 - 0.02}; if (k < solidTo) g.box(k * p, (k + 1) * p, y0, 3.1, -0.1, 0, SASH); else g.glaze(lo, {frame: SASH, depth: 0.08, lights: 1, transoms: k % 3 === 1 ? [2.35] : [], bar: 0.07, rail: true}); g.glaze(hi, {frame: SASH, depth: 0.08, lights: 1, transoms: k % 3 === 0 ? [4.85] : [], bar: 0.07, rail: true}); } g.box(0, g.len, 3.1, 3.4, -0.08, 0.05, SASH); strip(g, 0, g.len, 3.95, 4.0, 0.02, 0.06, DOOR, true); };
  wall(f.sub([0.5, -inn], [W - 1.2, -inn]), 9, 2); wall(f.sub([W - 1.2, -inn], [W - 1.2, -3.4]), 2, 0, EAVES);
  const closed = (p: P2, q: P2, hs: Hole[]) => { const g = f.sub(p, q); slabWall(g, rect(0.01, g.len - 0.01, 0.8, y1), hs, BRICK, 0.2); for (const h of hs) g.glaze(h, {frame: DOOR, depth: 0.18, lights: 3, bar: 0.07, rail: true}); };
  closed([W - 1.2, -3.41], [W - 1.2, -D], []); closed([0.5, -D], [0.5, -inn - 0.12], [flat(2.6, 3.4, 1.5, 3)]); closed([W - 1.56, -D], [0.86, -D], []); solid(f, 0.86, W - 1.56, 1.06, 1.1, -D + 0.36, -inn - 0.2, 'voidLining');
}

export function buildRijksakademie(_w: number, _d: number, b: BuildingTools & {mark?: (n: string) => void}) {
  tools = b; const N = new Front(b, ...NORTH), out = ([a, e]: [P2, P2]): [number, number] => { const l = Math.hypot(e[0] - a[0], e[1] - a[1]); return [-(e[1] - a[1]) / l, (e[0] - a[0]) / l]; }, whole = source as never as ShellSource;
  const north = frameAt(NORTH[0], out(NORTH)), glass = frameAt(GLASS[0], out(GLASS));
  let shell: ShellSource = {...whole, surfaces: setBackShell(whole.surfaces, [HALL, CANAL])};
  for (const [f, box] of [[north, {t0: -3, t1: L + 3, d0: -DEEP, d1: 3}], [glass, {t0: -1.5, t1: 16, d0: -6.6, d1: 2}]] as const) { shell = carveBox(shell, f, box); shell = {...shell, surfaces: [...shell.surfaces, ...capCut(shell, f, box.d0)]}; }
  addShell(b, shell, {wall: BRICK, roof: TILE});
  b.mark?.('shell');
  range(N, false); range(N, true); middle(N); for (const [a, e] of [[-1.35, 11], [11.004, 23], [23.004, MID - HALF - 0.36], [MID + HALF + 0.36, 61], [61.004, 73], [73.004, L + 1.35]]) cornice(N, a, e); streetRoof(b, N); escape(N, 9.6, 1); escape(N, L - 9.6, -1);
  hall(b); canal(b); pavilion(b);
}
