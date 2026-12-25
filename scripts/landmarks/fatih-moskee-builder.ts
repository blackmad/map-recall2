/**
 * Fatih Mosque, Rozengracht 150: H.W. Valk's Sint-Ignatiuskerk of 1929 (De Zaaier), a mosque since 1981, BAG pand 0363100012167944.
 *
 * Rebuilt 2026-12-23 from photographs; the model before had flat windows stuck on bright red walls, no bay on the presbytery, and blank
 * walls on the Bloemstraat and the Akoleienstraat. Straightened Gemeente Amsterdam panoramas (CC BY 4.0), x east and z south of the
 * anchor in metres: the Rozengracht front b_20250120_0926_Track14_Sphere_00046, TMX7316010203-001540_pano_0000_000772,
 * TMX7316010203-001054_pano_0000_005503 and recording_2025-07-03_08-35-58_01398; the Bloemstraat TMX7316010203-000717_pano_0002_000287,
 * 000288 and 000289; the Akoleienstraat TMX7316010203-001551_pano_0000_001096 and TMX7316010203-001179_pano_0000_002115. The nave, the
 * choir tower and the low wings keep the 3DBAG shell. The arches on the sides of the towers are read at an angle, those that face away
 * from every street repeat them.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './fatih-moskee-footprints.json';
import {Front, outline, rect, round, type Col, type Hole, type P2} from './masonry-front-kit';
import {frameAt} from './gothic-kit';
import {capCut, carveBox} from './shell-carve';
import {backFace, hull, letters, setBackShell, slabWall, solid} from './shell-front-kit';
import {post, strip} from './street-course-kit';
import {addShell, type ShellSource} from './worship-shell';

type P3 = [number, number, number];
const BRICK: Col = 'brick', HOUSE: Col = 'greyBrick', STONE: Col = 'stone', GREY: Col = 'concrete', SASH: Col = 'frame', EAVES: Col = 'bronze', WOOD: Col = 'ochre', ROOF: Col = 'slate', RED: Col = 'red', CREAM: Col = 'pink', BLACK: Col = 'paintBlack', FINIAL: Col = 'copper';
/** The Rozengracht front runs from the presbytery's corner (t 0) to the east tower (t 30.4). */
const START: P2 = [-7.05, 25.141], ALONG: P2 = [0.9255, -0.3787], WIDTH = 30.4;
/** Presbytery, west tower, gable, east tower. */
const HOUSE_END = 9.5, WEST_END = 16.55, EAST_START = 23.55, DEEP = 8, CUT = 9.3, SOFFIT = 27.1, APEX = 37.3;

const hole = (t: number, w: number, y0: number, y1: number): Hole => ({t, w, y0, y1});
/** A pointed opening. */
const lancet = (t: number, w: number, y0: number, y1: number, rise = w * 0.95): Hole => ({t, w, y0, y1, rise, pointed: true, seg: 8});
function pane(f: Front, h: Hole, lights: number, transoms: number[] = [], bar = 0.07, depth = 0.26) { f.glaze(h, {frame: SASH, depth, lights, transoms, bar, rail: true}); }
const sill = (f: Front, h: Hole, over = 0.08, c: Col = STONE) => strip(f, h.t - h.w / 2 - over, h.t + h.w / 2 + over, h.y0 - 0.14, h.y0 - 0.005, 0, 0.12, c, true);
/** The brick arches over a group of pointed windows, with pale stones where they spring. */
function hoods(f: Front, hs: readonly Hole[], y: number, gap: number, band = 0.24, end = 0.55) {
  for (const h of hs) f.hood(h, BRICK, band, 0.09, gap);
  const edge = (h: Hole, s: number) => h.t + s * (h.w / 2 + 0.06), stops = [edge(hs[0], -1) - end, ...hs.flatMap(h => [edge(h, -1), edge(h, 1)]), edge(hs[hs.length - 1], 1) + end];
  for (let i = 0; i < stops.length; i += 2) strip(f, stops[i], stops[i + 1], y, y + 0.19, 0, 0.13, STONE, true);
}

/** One of the twin towers: three storeys of paired windows, a panel under the belfry, arches all round and the slate cap. */
function tower(b: BuildingTools, F: Front, t0: number, t1: number, west: boolean) {
  const f = F.sub([t0, 0], [t1, 0]), W = f.len, m = W / 2, pair = [m - 0.6, m + 0.6];
  const low = pair.map(t => hole(t, 0.76, 4.25, 6.9)), mid = pair.map(t => hole(t, 0.76, 7.8, 10.4)), high = pair.map(t => lancet(t, 0.76, 11.5, 14.15)), bell = [-1.8, -0.6, 0.6, 1.8].map(d => round(m + d, 0.78, 24.5, 25.75)), eye = west ? [round(m, 0.92, 22.1, 23.5)] : [];
  const shop = west ? hole(m - 0.1, 5.3, 0.12, 2.35) : hole(m + 0.35, 5.3, 0.12, 2.5);
  slabWall(f, rect(0, W, 0, SOFFIT), [shop, ...low, ...mid, ...high, ...bell, ...eye], BRICK, 0.27);
  for (const h of [...low, ...mid]) { pane(f, h, 1, [h.y0 + (h.y1 - h.y0) * 0.62]); sill(f, h); }
  for (const h of high) { pane(f, h, 1, [13.2]); sill(f, h); } hoods(f, high, 13.42, 0.12);
  for (const s of [-1, 1]) strip(f, m + s * 1.3 - 0.27, m + s * 1.3 + 0.27, 4.7, 4.88, 0, 0.12, STONE, true);
  belfry(f, bell);
  // the panel under the belfry: an arched window on the west tower, a blind square on the east one
  if (west) { pane(f, eye[0], 2, [22.75], 0.07); f.hood(eye[0], BRICK, 0.26, 0.1, 0.05); sill(f, eye[0]); }
  for (const s of [-1, 1]) { post(f, m + s * 0.92 - 0.08, m + s * 0.92 + 0.08, 21.8, 23.75, 0, 0.09, BRICK); strip(f, m + s * 1.05 - 0.16, m + s * 1.05 + 0.16, 23.75, 23.95, 0, 0.16, HOUSE, true); }
  if (!west) f.box(m - 0.84, m + 0.84, 21.95, 22.05, 0, 0.07, HOUSE); f.corbelArches(m - 1, m + 1, 21.32, 21.8, 0.4, HOUSE, null, 0.11);
  shopfront(f, shop, west);
  // the other three sides
  const sides: [P2, P2, boolean][] = [[[t0, -DEEP], [t0, 0], true], [[t1, 0], [t1, -DEEP], false], [[t1, -DEEP], [t0, -DEEP], false]];
  for (const [p, q, seen] of sides) {
    const long = Math.hypot(p[0] - q[0], p[1] - q[1]) > 7.5, n = long ? 5 : 4, g = F.sub(p, q), mm = g.len / 2, hs = Array.from({length: n}, (_, k) => round(mm + (k - (n - 1) / 2) * 1.2, 0.78, 24.5, 25.75)), slit = seen && west ? [round(2.9, 0.7, 21.6, 23.2)] : [];
    slabWall(g, long ? rect(0.01, g.len - 0.01, 0, SOFFIT - 0.01) : rect(0.36, g.len - 0.36, 0, SOFFIT - 0.02), [...hs, ...slit], BRICK, 0.27); belfry(g, hs); for (const h of slit) { pane(g, h, 1); g.hood(h, BRICK, 0.24, 0.1, 0.05); g.corbelArches(2.2, 3.6, 20.9, 21.35, 0.4, HOUSE, null, 0.11); }
  }
  // eaves and cap
  const o = 0.5; solid(F, t0 - o, t1 + o, SOFFIT, SOFFIT + 0.55, -DEEP - o, o, EAVES); solid(F, t0 - 0.2, t1 + 0.2, SOFFIT - 0.28, SOFFIT, -DEEP - 0.2, 0.2, EAVES);
  const y = SOFFIT + 0.551, c = (t0 + t1) / 2, at = (t: number, v: number, d: number): P3 => { const [x, z] = F.at(t, d); return [x, v, z]; }, e = o - 0.06, base = [at(t0 - e, y, e), at(t1 + e, y, e), at(t1 + e, y, -DEEP - e), at(t0 - e, y, -DEEP - e)], top = at(c, APEX, -DEEP / 2);
  hull(b, [[base, ROOF], ...base.map((p, i) => [[p, base[(i + 1) % 4], top], ROOF] as [P3[], Col])]);
  // a small pointed dormer on every slope
  const run = (APEX - y) / (DEEP / 2 + e), runT = (APEX - y) / ((t1 - t0) / 2 + e);
  for (const [dt, dd, k, half] of [[0, 1, run, DEEP / 2 + e], [0, -1, run, DEEP / 2 + e], [1, 0, runT, (t1 - t0) / 2 + e], [-1, 0, runT, (t1 - t0) / 2 + e]] as const) {
    const g = (u: number, v: number, back: number): P3 => { const r = half - back; return dd ? at(c + u, v, -DEEP / 2 + dd * r) : at(c + dt * r, v, -DEEP / 2 + u); }, y0 = y + 0.3, h = 1.5, b0 = 0.12;
    hull(b, [[[g(-0.68, y0, b0), g(0.68, y0, b0), g(0, y0 + h, b0)], EAVES], [[g(-0.68, y0, b0), g(0, y0 + h, b0), g(0, y0 + h, (y0 + h - y) / k + 0.1), g(-0.68, y0, 0.4)], ROOF], [[g(0.68, y0, b0), g(0, y0 + h, b0), g(0, y0 + h, (y0 + h - y) / k + 0.1), g(0.68, y0, 0.4)], ROOF]]);
    const [x, , z] = g(0, 0, 0.2); b.add(new T.CylinderGeometry(0.02, 0.09, 0.75, 5), FINIAL, x, y0 + h + 0.3, z);
  }
  const [x, z] = F.at(c, -DEEP / 2); b.add(new T.CylinderGeometry(0.05, 0.22, 1.1, 8), FINIAL, x, APEX + 0.35, z); b.add(new T.SphereGeometry(0.32, 10, 6), FINIAL, x, APEX + 1.05, z);
  b.add(new T.CylinderGeometry(0.05, 0.08, 2, 6), FINIAL, x, APEX + 2.2, z); for (const [dy, r] of [[1.75, 0.2], [2.2, 0.16], [2.6, 0.12]]) b.add(new T.SphereGeometry(r, 8, 5), FINIAL, x, APEX + dy, z);
}
/** Belfry windows on their stone course, with the pale blocks under its corners. */
function belfry(f: Front, hs: readonly Hole[]) {
  for (const h of hs) { pane(f, h, 1, [], 0.08); f.hood(h, BRICK, 0.22, 0.09, 0.04); }
  solid(f, -0.24, f.len + 0.24, 24.1, 24.42, -0.1, 0.24, STONE); for (const s of [0, 1]) { const t = s ? f.len - 0.72 : 0.02; f.box(t, t + 0.7, 23.62, 24.1, 0, 0.1, STONE); }
}

/** Sloping awning in stripes of about `pitch`, closed below. */
function awning(f: Front, t0: number, t1: number, y1: number, y0: number, out: number, cs: readonly Col[], pitch = 0.3) {
  const n = cs.length > 1 ? Math.round((t1 - t0) / pitch) : 1, p = (t1 - t0) / n;
  for (let k = 0; k < n; k++) { const a = t0 + k * p, e = a + p, c = cs[k % cs.length]; f.quad([a, y0, out], [e, y0, out], [e, y1, 0.02], [a, y1, 0.02], c); f.quad([a, y0 - 0.2, out], [e, y0 - 0.2, out], [e, y0, out], [a, y0, out], c); }
  f.quad([t0, y1 - 0.06, 0.02], [t1, y1 - 0.06, 0.02], [t1, y0 - 0.2, out - 0.05], [t0, y0 - 0.2, out - 0.05], cs[0]); f.tris([[t0, y1, 0.02], [t0, y0 - 0.2, out - 0.05], [t0, y0, out]], cs[0]); f.tris([[t1, y1, 0.02], [t1, y0, out], [t1, y0 - 0.2, out - 0.05]], cs[0]);
}
/** Lunchroom Effendy in the west tower, Burger House in the east one. */
function shopfront(f: Front, h: Hole, west: boolean) {
  const a = h.t - h.w / 2, e = h.t + h.w / 2;
  f.glaze(h, {frame: west ? BLACK : SASH, depth: 0.25, lights: 5, transoms: [h.y1 - 0.5], bar: 0.08, rail: true});
  if (west) { f.box(a - 0.05, e + 0.1, 2.95, 3.62, 0, 0.16, BLACK); letters(f, 'effendy', a + 1.25, 3.16, 0.4, 1.7, 0.16, 0.2, 'gold'); letters(f, 'LAHMACUN CAFE', e - 0.75, 3.2, 0.13, 1.2, 0.16, 0.19, 'white'); awning(f, a - 0.05, e + 0.1, 2.94, 2.42, 1.0, [BLACK]); return; }
  f.box(a + 0.35, a + 4.35, 3.12, 4.02, 0, 0.14, 'blue'); letters(f, 'BURGER', a + 1.2, 3.4, 0.36, 1.4, 0.14, 0.18, 'white'); letters(f, 'HOUSE', a + 3.45, 3.4, 0.36, 1.2, 0.14, 0.18, 'white'); f.disc(a + 2.42, 3.57, 0.33, 0.175, 'gold', 12); f.disc(a + 2.42, 3.57, 0.2, 0.19, RED, 10);
  f.box(a - 0.6, a - 0.05, 3.25, 4.05, 0, 0.12, 'blue'); f.disc(a - 0.32, 3.65, 0.2, 0.16, 'gold', 10); awning(f, a, e, 2.98, 2.62, 0.9, [BLACK, 'blue'], 0.5);
  for (const t of [a - 0.18, e + 0.18]) f.box(t - 0.13, t + 0.13, 0.7, 2.4, 0, 0.06, RED);
}

/** The gable between the towers: rose window, four pointed windows in a toothed panel, and the arches of the old church door. */
function gable(b: BuildingTools, F: Front) {
  const g = F.sub([WEST_END, 0.12], [EAST_START, 0.12]), L = g.len, m = L / 2 - 0.05, at = [-2.35, -0.8, 0.8, 2.3].map(d => m + d), wins = at.map(t => lancet(t, 0.62, 5.95, 8.5, 0.75)), R = 1.55, cy = 13.3;
  // the panel hangs over the wall below it in five teeth between the windows
  const foot: P2[] = []; let t = 0.02; for (const w of [...at, null]) { const e = w === null ? L - 0.02 : w - 0.45; foot.push([t, 5.3], [e, 5.3]); if (w !== null) foot.push([e, 5.72], [w + 0.45, 5.72]); t = w === null ? t : w + 0.45; }
  const slope = 1.575, eave = GA(L), ring: P2[] = [...foot, [L - 0.02, eave], [m + 0.05, eave + slope * L / 2], [0.02, eave]], rose = Array.from({length: 24}, (_, k) => { const a = Math.PI * 2 * k / 24; return [m + R * Math.cos(a), cy + R * Math.sin(a)] as P2; });
  const holes = [...wins.map(h => outline(h)), rose]; g.face(ring, holes, 0, BRICK); for (const h of holes) g.rim(h, -0.28, 0, BRICK, true); g.rim(ring, -0.35, 0, BRICK); backFace(g, ring, -0.35, BRICK);
  for (const h of wins) { pane(g, h, 1, [7.5], 0.06); sill(g, h); } hoods(g, wins, 7.72, 0.1, 0.24, 0.3);
  for (let i = 0; i + 1 < foot.length; i += 4) { strip(g, foot[i][0] + 0.02, foot[i + 1][0] - 0.02, 5.1, 5.29, -0.1, 0.05, HOUSE, true); }
  // rose: glass, a star of eight points, the smaller star in it and its spokes
  g.face(rose, [], -0.26, 'glass'); const p = (k: number, r: number): P2 => [m + r * Math.sin(Math.PI * k / 8), cy + r * Math.cos(Math.PI * k / 8)];
  const bar = (u: P2, v: P2, o: number, w = 0.085) => { const l = Math.hypot(v[0] - u[0], v[1] - u[1]), nx = -(v[1] - u[1]) / l * w / 2, ny = (v[0] - u[0]) / l * w / 2; g.slab([[u[0] - nx, u[1] - ny], [v[0] - nx, v[1] - ny], [v[0] + nx, v[1] + ny], [u[0] + nx, u[1] + ny]], -0.255, o, SASH); };
  for (let k = 0; k < 16; k++) { const tip = k % 2 === 0; bar(p(k, tip ? R - 0.02 : 0.86), p(k + 1, tip ? 0.86 : R - 0.02), -0.12); bar(p(k, tip ? 0.42 : 0.86), p(k + 1, tip ? 0.86 : 0.42), -0.14, 0.07); if (!tip) bar(p(k, 0.05), p(k, 0.9), -0.16, 0.07); }
  const oval: Hole = {t: m, w: 2 * R, y0: cy - 0.1, y1: cy + R, rise: R, seg: 14}; g.hood(oval, BRICK, 0.3, 0.1, 0.1); g.surround({...oval, y0: cy - 0.1}, HOUSE, 0.08, 0.04); g.box(m - 0.2, m + 0.2, cy - R - 0.42, cy - R - 0.04, 0, 0.16, STONE);
  for (const [a, e, c] of [[0.05, 0.65, 12.92], [L - 0.65, L - 0.05, 12.92], [0.05, 0.95, 15.5], [L - 0.95, L - 0.05, 15.5]]) strip(g, a, e, c, c + 0.19, 0, 0.14, STONE, true);
  for (const [a, e] of [[0.7, m - R - 0.5], [m + R + 0.5, L - 0.7]]) g.dentils(a, e, 12.95, 13.07, 0.24, 0.5, 0.06, HOUSE); for (const s of [0.12, L - 0.24]) for (let k = 0; k < 9; k++) g.box(s, s + 0.12, 13.4 + k * 0.22, 13.52 + k * 0.22, 0, 0.07, HOUSE);
  // coping on the slopes and the stone at the point
  for (const s of [-1, 1]) { const x = (d: number) => m + 0.05 + s * (L / 2 - 0.02 - d), y = (d: number) => eave + slope * d, q: P3[] = [[x(0.1), y(0.1) + 0.02, 0.1], [x(L / 2 - 0.3), y(L / 2 - 0.3) + 0.02, 0.1], [x(L / 2 - 0.3), y(L / 2 - 0.3) + 0.34, 0.1], [x(0.1), y(0.1) + 0.34, 0.1]], r = q.map(([u, v]) => [u, v, -0.4] as P3); const quad = (...v: [P3, P3, P3, P3]) => (s < 0 ? g.quad(...v, HOUSE) : g.quad(v[3], v[2], v[1], v[0], HOUSE)); quad(q[0], q[1], q[2], q[3]); quad(r[1], r[0], r[3], r[2]); quad(q[3], q[2], r[2], r[3]); quad(q[0], r[0], r[1], q[1]); quad(q[0], q[3], r[3], r[0]); quad(q[1], r[1], r[2], q[2]); }
  const tip = eave + slope * L / 2; solid(g, m - 0.27, m + 0.37, tip - 0.5, tip + 0.45, -0.45, 0.2, HOUSE); solid(g, m - 0.2, m + 0.3, tip + 0.45, tip + 1.05, -0.35, 0.1, STONE); for (const s of [-0.09, 0.15]) g.put(new T.CylinderGeometry(0.02, 0.03, 0.7, 5).translate(m + s, tip + 1.4, -0.12), FINIAL);
  // ground storey
  const f = F.sub([WEST_END, 0], [EAST_START, 0]), arches = [[m - 2.35, 1.5], [m - 0.05, 1.45], [m + 2.4, 1.6]].map(([c, w]) => lancet(c, w, 0.12, 3.55, 1.25)); slabWall(f, rect(0.01, L - 0.01, 0, 5.62), arches, BRICK, 0.3);
  arches.forEach((h, i) => { f.hood(h, BRICK, 0.3, 0.1, 0.04); if (i < 2) f.glaze(h, {frame: SASH, depth: 0.29, lights: 2, transoms: [2.3], bar: 0.1, rail: true}); else { f.glaze(h, {frame: WOOD, depth: 0.29, lights: 2, transoms: [2.3], bar: 0.12, rail: true}); } strip(f, h.t - h.w / 2 - 0.05, h.t + h.w / 2 + 0.05, 0.01, 0.12, 0.01, 0.45, GREY, true); });
  const cut = [0.02, ...arches.flatMap(h => [h.t - h.w / 2 - 0.02, h.t + h.w / 2 + 0.02]), L - 0.02]; for (let i = 0; i < cut.length; i += 2) { if (cut[i + 1] - cut[i] < 0.1) continue; f.box(cut[i], cut[i + 1], 0.02, 1.95, 0, 0.07, GREY); f.box(cut[i], cut[i + 1], 1.95, 2.13, 0, 0.12, STONE); f.box(cut[i], cut[i + 1], 0.5, 0.68, 0, 0.115, STONE); }
  // roof and side walls back to the nave
  const n = (t: number, y: number, d: number): P3 => { const [x, z] = F.at(WEST_END + t, d); return [x, y, z]; }, ends = [-0.24, -CUT - 0.05].map(d => [n(0.02, 4, d), n(L - 0.02, 4, d), n(L - 0.02, eave - 0.03, d), n(m + 0.05, tip - 0.03, d), n(0.02, eave - 0.03, d)]);
  hull(b, [[ends[0], BRICK], [ends[1], BRICK], ...[0, 1, 2, 3, 4].map(i => [[ends[0][i], ends[0][(i + 1) % 5], ends[1][(i + 1) % 5], ends[1][i]], i === 2 || i === 3 ? ROOF : BRICK] as [P3[], Col])]);
}
/** Height where the gable's slopes start, so that its point meets the ridge of the nave. */
const GA = (len: number) => 21.12 - 1.575 * len / 2;

/** The presbytery west of the towers: dark brick, a bay window over the snack bar, the mosque's wooden doors, a hipped roof. */
function presbytery(b: BuildingTools, F: Front) {
  const f = F.sub([0.25, 0], [HOUSE_END, 0]), L = f.len, H = 13.7, x = -0.25, right = [6.37, 7.77].map(t => t + x), up = [hole(7.07 + x, 2.5, 11.85, 13.25), hole(2.75 + x, 2.3, 12.32, 13.25)];
  const sashes = right.flatMap(t => [hole(t, 1.04, 4.9, 6.9), hole(t, 1.04, 8.2, 10.2)]), door = hole(7.2 + x, 2.76, 0.1, 3.5), shop = hole(2.95 + x, 4.1, 0.15, 3.1);
  slabWall(f, rect(0, L, 0, H), [...sashes, ...up, door, shop], HOUSE, 0.24);
  for (const h of sashes) { pane(f, h, 1, [(h.y0 + h.y1) / 2 + 0.05], 0.1, 0.12); f.surround(h, SASH, 0.05, 0.05); strip(f, h.t - h.w / 2 - 0.12, h.t + h.w / 2 + 0.12, h.y0 - 0.12, h.y0 - 0.005, 0, 0.13, SASH, true); }
  for (const h of up) { pane(f, h, 4, [], 0.1, 0.12); f.surround(h, SASH, 0.05, 0.05); }
  bay(b, f, x); // the mosque's door, a dark board over two leaves with the star between them
  f.glaze(door, {frame: WOOD, depth: 0.22, lights: 2, bar: 0.1, rail: true}); const w0 = door.t - door.w / 2, w1 = door.t + door.w / 2; f.box(w0 + 0.05, w1 - 0.05, 2.8, 3.45, -0.2, -0.08, BLACK); letters(f, 'FATIH MOSKEE', door.t, 3.0, 0.26, 2.2, -0.08, -0.05, 'gold');
  for (const s of [0, 1]) f.box(s ? door.t + 0.02 : w0 + 0.05, s ? w1 - 0.05 : door.t - 0.02, 0.12, 2.78, -0.2, -0.1, WOOD); for (let k = 1; k < 9; k++) if (k !== 4) { const t = w0 + (w1 - w0) * k / 8.0; if (Math.abs(t - door.t) > 0.1 && t < w1 - 0.1) f.box(t - 0.012, t + 0.012, 0.2, 2.7, -0.1, -0.06, EAVES); }
  f.disc(door.t, 1.55, 0.42, -0.055, EAVES, 8); f.disc(door.t, 1.55, 0.24, -0.015, 'gold', 8); f.box(w0 - 0.2, w1 + 0.2, 3.52, 3.72, 0, 0.16, CREAM);
  // snack bar
  f.glaze(shop, {frame: SASH, depth: 0.2, lights: 3, transoms: [2.5], bar: 0.14, rail: true}); f.box(shop.t - 0.55, shop.t - 0.28, 0.5, 2.3, -0.14, 0.05, RED); f.box(shop.t + 0.28, shop.t + 0.55, 0.5, 2.3, -0.14, 0.05, RED); awning(f, 0.55, 5.05, 3.42, 2.85, 1.05, [RED, CREAM]);
  // west and rear walls
  const s = F.sub([0.25, -CUT - 0.02], [0.25, 0]), r = F.sub([HOUSE_END, -CUT - 0.02], [0.25, -CUT - 0.02]); slabWall(s, rect(0.01, s.len - 0.36, 0, H - 0.01), [], HOUSE, 0.2); slabWall(r, rect(0.01, r.len - 0.36, 0, H - 0.01), [], HOUSE, 0.2);
  // eaves with their gutter, the roof with its slight kick, and the long low dormer
  const o = 0.42, at = (t: number, y: number, d: number): P3 => { const [a, c] = F.at(t, d); return [a, y, c]; }; solid(F, 0.25 - 0.1, HOUSE_END - 0.02, H, H + 0.36, -CUT, o, EAVES);
  const y = H + 0.361, k = H + 0.85, ring = [at(0.17, y, o - 0.05), at(HOUSE_END - 0.03, y, o - 0.05), at(HOUSE_END - 0.03, y, -CUT), at(0.17, y, -CUT)], kick = [at(0.75, k, -0.6), at(HOUSE_END - 0.04, k, -0.6), at(HOUSE_END - 0.04, k, -CUT + 0.6), at(0.75, k, -CUT + 0.6)], top = [at(5.0, 19.5, -3.4), at(5.0, 19.5, -6.4)];
  hull(b, [[ring, ROOF], ...ring.map((p, i) => [[p, ring[(i + 1) % 4], kick[(i + 1) % 4], kick[i]], ROOF] as [P3[], Col]), [[kick[0], kick[1], top[0]], ROOF], [[kick[1], kick[2], top[1], top[0]], ROOF], [[kick[2], kick[3], top[1]], ROOF], [[kick[3], kick[0], top[0], top[1]], ROOF]]);
  const d = F.sub([3.85, -0.35], [6.45, -0.35]), h = hole(d.len / 2, d.len - 0.3, 14.62, 15.22); d.wall(rect(0, d.len, 14.35, 15.35), [h], SASH, 0, 0.1); d.rim(rect(0, d.len, 14.35, 15.35), -1.6, 0, EAVES); pane(d, h, 4, [], 0.07, 0.03); solid(d, -0.35, d.len + 0.35, 15.36, 15.62, -1.7, 0.35, EAVES);
  for (const [t, dd] of [[1.2, -4.5], [6.3, -4.0], [7.2, -5]]) solid(F, t - 0.3, t + 0.3, 15.5, t < 2 ? 18.0 : 19.4, dd - 0.35, dd + 0.35, HOUSE);
}
/** Two storeys of bay window with splayed sides. */
function bay(b: BuildingTools, f: Front, x: number) {
  const y0 = 4.0, y1 = 12.2, plan: P2[] = [[0.85 + x, 0], [1.72 + x, 0.62], [3.42 + x, 0.62], [4.3 + x, 0]], ring3 = (y: number): P3[] => plan.map(([t, o]) => { const [a, c] = f.at(t, o); return [a, y, c]; });
  plan.slice(0, -1).forEach((p, i) => {
    const g = f.sub(p, plan[i + 1]), w = i === 1 ? 1.16 : 0.74, hs = [[4.9, 6.9], [8.2, 10.2]].map(([a, e]) => hole(g.len / 2, w, a, e)); g.wall(rect(0, g.len, y0, y1), hs, HOUSE, 0, 0.12);
    for (const h of hs) { pane(g, h, 1, [(h.y0 + h.y1) / 2 + 0.05], 0.09, 0.11); g.surround(h, SASH, 0.05, 0.045); strip(g, h.t - w / 2 - 0.1, h.t + w / 2 + 0.1, h.y0 - 0.12, h.y0 - 0.005, 0, 0.12, SASH, true); }
    strip(g, -0.05, g.len + 0.05, y0 - 0.3, y0 + 0.02, -0.05, 0.1, RED, true); strip(g, -0.05, g.len + 0.05, y1 - 0.12, y1 + 0.08, -0.05, 0.1, EAVES, true);
  });
  const lid = (y: number, up: boolean) => { const q = ring3(y), v = up ? [q[0], q[1], q[2], q[0], q[2], q[3]] : [q[2], q[1], q[0], q[3], q[2], q[0]], g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v.flat(), 3)); g.computeVertexNormals(); b.add(g, EAVES); }; lid(y1 + 0.02, true); lid(y0 - 0.02, false);
}

/** Bloemstraat: the end of the choir between two low wings. */
const BLOEM: [P2, P2] = [[9.21, -33.681], [-17.742, -23.474]];
function bloemstraat(b: BuildingTools) {
  const f = new Front(b, ...BLOEM), L = f.len, T0 = 11.0, T1 = 22.6, pairs = [2.65, 3.85, 7.45, 8.6].map(t => lancet(t, 0.78, 5.4, 7.7, 0.95)), gate = hole(1.3, 1.95, 0.1, 3.9), door = hole(3.7, 1.05, 0.15, 2.85), small = [24.25, 26.45].map(t => hole(t, 1.25, 7.05, 7.72)), four = [23.45, 24.65, 25.85, 27.05].map(t => lancet(t, 0.78, 3.25, 5.5, 0.95));
  slabWall(f, rect(0.01, T0, 0, 8.55), [...pairs, gate, door], BRICK, 0.27); slabWall(f, rect(T1, L - 0.01, 0, 8.3), [...small, ...four], BRICK, 0.27);
  const A0 = 12.75, A1 = 20.95, TOP = 17.7, blind = [15.65, 16.85, 18.05].map(t => lancet(t, 0.62, 14.75, 17.1, 0.7)); slabWall(f, [[T0 + 0.005, 0], [T1 - 0.005, 0], [T1 - 0.005, 15.2], [A1, 15.2], [A1, TOP], [A0, TOP], [A0, 15.2], [T0 + 0.005, 15.2]], blind, BRICK, 0.2);
  for (const h of blind) f.blind(h, HOUSE, 0.19); hoods(f, blind, 16.35, 0.08, 0.2, 0.25); strip(f, blind[0].t - 0.6, blind[2].t + 0.6, 14.5, 14.7, 0, 0.12, STONE, true);
  for (const h of [...pairs, ...four]) { pane(f, h, 2, [h.y0 + 0.8], 0.06); sill(f, h, 0.12); f.hood(h, BRICK, 0.22, 0.08, 0.05); } for (const [a, e] of [[pairs[0], pairs[1]], [pairs[2], pairs[3]], [four[0], four[3]]]) for (const s of [-1, 1]) strip(f, (s < 0 ? a.t : e.t) + s * 0.78 - 0.25, (s < 0 ? a.t : e.t) + s * 0.78 + 0.25, a.y1 - 0.95, a.y1 - 0.76, 0, 0.12, STONE, true);
  for (const h of small) { pane(f, h, 2, [], 0.09, 0.14); f.surround(h, SASH, 0.05, 0.05); sill(f, h); }
  // iron gate and the green side door
  f.glaze(gate, {frame: BLACK, glass: 'voidLining', depth: 0.26, lights: 12, transoms: [2.9], bar: 0.06, rail: true}); f.disc(gate.t, 1.6, 0.17, -0.1, 'gold', 10); f.glaze(door, {frame: 'green', depth: 0.2, lights: 1, transoms: [2.35], bar: 0.12, rail: true}); f.box(door.t - 0.42, door.t + 0.42, 0.2, 2.28, -0.18, -0.1, 'green'); f.box(gate.t - 1.1, gate.t + 1.1, 3.9, 4.1, 0, 0.08, STONE);
  // stone shoulders on the choir, gutters, a rain pipe and the climbers along the foot
  for (const [a, e] of [[T0 - 0.15, A0 - 0.01], [A1 + 0.01, T1 + 0.15]]) solid(f, a, e, 15.2, 15.62, -0.6, 0.35, STONE); solid(f, A0 - 0.35, A1 + 0.35, TOP, TOP + 0.35, -0.6, 0.45, EAVES); solid(f, 0, T0 - 0.02, 8.55, 8.75, -0.5, 0.25, EAVES); solid(f, T1 + 0.02, L, 8.3, 8.5, -0.5, 0.25, EAVES);
  f.put(new T.CylinderGeometry(0.06, 0.06, 8.4, 6).translate(T0 - 0.14, 4.3, 0.1), GREY); for (const [t, w, h] of [[5.6, 1.3, 1.5], [7.6, 1.1, 1.8], [9.6, 1.2, 1.3], [12.6, 0.9, 1.2], [18.6, 1.2, 1.5], [20.6, 1.4, 1.9], [22.6, 1.3, 1.8], [24.6, 1.2, 1.4], [26.8, 1.2, 1.7]]) f.put(new T.IcosahedronGeometry(1, 0).scale(w, h * 0.62, 0.34).translate(t, h * 0.5, 0.2), 'green');
}
/** Akoleienstraat: the plain dark wing with two rows of windows. */
const AKOLEIEN: [P2, P2] = [[-18.585, 6.62], [-14.099, 18.055]];
function akoleienstraat(b: BuildingTools) {
  const f = new Front(b, ...AKOLEIEN), L = f.len, at = [1.4, 3.45, 5.55, 7.6, 9.6], hs = [...[...at, 11.5].map(t => hole(t, 1.06, 5.0, 7.0)), ...at.map(t => hole(t, 1.06, 1.25, 3.65))], door = hole(11.45, 0.96, 0.12, 3.65);
  slabWall(f, rect(0.01, L - 0.01, 0, 8.2), [...hs, door], HOUSE, 0.24); for (const h of hs) { pane(f, h, 1, [h.y0 + (h.y1 - h.y0) * 0.44], 0.1, 0.16); f.surround(h, SASH, 0.05, 0.05); strip(f, h.t - 0.65, h.t + 0.65, h.y0 - 0.13, h.y0 - 0.005, 0, 0.13, SASH, true); }
  f.glaze(door, {frame: SASH, depth: 0.23, lights: 1, transoms: [2.55], bar: 0.09, rail: true}); f.box(door.t - 0.38, door.t + 0.38, 0.14, 2.48, -0.21, -0.12, WOOD); strip(f, door.t - 0.6, door.t + 0.6, 0, 0.12, 0, 0.35, GREY, true); solid(f, 0, L, 8.2, 8.34, -0.5, 0.12, EAVES); f.dentils(0.05, L - 0.05, 8.0, 8.19, 0.26, 0.5, 0.07, HOUSE);
}

/** A street line moved `o` metres out: 3DBAG draws these walls a little beside the BAG outline. */
const shifted = ([a, e]: [P2, P2], o: number): P2[] => { const l = Math.hypot(e[0] - a[0], e[1] - a[1]), nx = -(e[1] - a[1]) / l * o, nz = (e[0] - a[0]) / l * o; return [[a[0] - (e[0] - a[0]) / l + nx, a[1] - (e[1] - a[1]) / l + nz], [e[0] + (e[0] - a[0]) / l + nx, e[1] + (e[1] - a[1]) / l + nz]]; };

export function buildFatihMoskee(_w: number, _d: number, b: BuildingTools & {mark?: (n: string) => void}) {
  const F = new Front(b, START, [START[0] + ALONG[0] * WIDTH, START[1] + ALONG[1] * WIDTH]), front = frameAt(START, [0.3781, 0.9255]);
  // 3DBAG joins the towers and the gable into one block, so the front is cut out and rebuilt; the two side streets lose the thickness of their new walls
  const whole = source as never as ShellSource, shell = carveBox({...whole, surfaces: setBackShell(setBackShell(whole.surfaces, [shifted(BLOEM, 0.14)], 0.56), [shifted(AKOLEIEN, -0.25)], 0.17)}, front, {t0: -5, t1: 31, d0: -CUT, d1: 0.6});
  addShell(b, {...shell, surfaces: [...shell.surfaces, ...capCut(shell, front, -CUT)]}, {wall: BRICK, roof: ROOF});
  b.mark?.('shell');
  tower(b, F, HOUSE_END, WEST_END, true); tower(b, F, EAST_START, WIDTH, false); gable(b, F); presbytery(b, F);
  // the low rooms behind the towers
  for (const [a, e, h] of [[HOUSE_END + 0.02, WEST_END, 7.0], [EAST_START, WIDTH - 0.02, 8.0]]) { solid(F, a, e, 0, h, -CUT - 0.03, -DEEP - 0.01, BRICK); solid(F, a, e, h + 0.001, h + 0.12, -CUT - 0.03, -DEEP - 0.01, ROOF); }
  bloemstraat(b); akoleienstraat(b);
}
