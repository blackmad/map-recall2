/**
 * Compagnietheater, Kloveniersburgwal 50: the Lutheran church of 1792-93 by Abraham van der Hart (BAG pand 0363100012171200).
 *
 * The canal front from Gemeente Amsterdam panoramas (CC BY 4.0) rectified onto the pand's own wall: the whole front from across the
 * water, TMX7316010203-001975_pano_0000_001247 (2021) and -000354_pano_0001_001431 (2017); doors and ground floor from the quay,
 * -001178_pano_0000_000056 (2019) and -002031_pano_0000_001190 (2021). Roof lines from 3DBAG, their tiles from the national aerial photo.
 * The Spinhuissteeg side and the window over the yard gate: -002973_pano_0000_000193 and _000184 (2023). The other walls are plain: no photo shows them.
 *
 * Local metres: x (`t`) runs along the canal front from the viewer's left, -z into the block (`q` = depth behind the wings), y = 0 the pavement.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, outline, rect, roof, round, type Col, type Hole, type P2} from './masonry-front-kit';
import data from './compagnietheater-footprints.json';

type P3 = [number, number, number];
const BRICK: Col = 'brick', STONE: Col = 'stone', WORN: Col = 'concrete', PAINT: Col = 'slate', TILE: Col = 'greyBrick', ORANGE: Col = 'red', ZINC: Col = 'green', LAMP: Col = 'gold', WHITE: Col = 'white';
/** Length of the front, the centre bay's edges, its middle and how far it stands forward. */
const LEN = 37.37, L = 11.55, R = 25.79, MID = 18.67, OUT = 0.4, FOOT = -0.4, EAVE = 14.55;

export function buildCompagnietheater(_w: number, _d: number, tools: BuildingTools & {mark?: (n: string) => void}) {
  const ring = data.ring[0] as number[][], a = ring[14], e = ring[0], d = Math.hypot(e[0] - a[0], e[1] - a[1]), u = [(e[0] - a[0]) / d, (e[1] - a[1]) / d];
  const frame = new T.Matrix4().makeBasis(new T.Vector3(u[0], 0, u[1]), new T.Vector3(0, 1, 0), new T.Vector3(-u[1], 0, u[0])).setPosition(a[0], 0, a[1]);
  const turn = Math.atan2(-frame.elements[2], frame.elements[0]);
  const b: BuildingTools = {...tools,
    add: (g, c) => { const n = g.clone(); n.applyMatrix4(frame); tools.add(n, c); },
    sign: (text, x, y, z, pixel, c, max, angle = 0) => { const p = new T.Vector3(x, y, z).applyMatrix4(frame); tools.sign(text, p.x, p.y, p.z, pixel, c, max, angle + turn); }};
  const f = new Front(b, [0, 0], [LEN, 0]);
  wing(b, f, 0, L, [2.45, 6.12, 9.8]); wing(b, f, R, LEN, [27.5, 31.17, 34.85]);
  centre(b, f); pediment(b, f); body(b);
}

// --- shared pieces -------------------------------------------------------------------------------------------------------------------------

/** Two casements of small panes in a white frame. */
function casements(f: Front, h: Hole, o: number, rows: number) {
  f.glaze(h, {frame: WHITE, depth: 0.24, bar: 0.13, lights: 2, rail: true}, o);
  const w = h.w / 2, z = o - 0.165;
  for (const s of [-1, 1]) f.face(rect(h.t + s * w / 2 - 0.02, h.t + s * w / 2 + 0.02, h.y0 + 0.13, h.y1 - 0.13), [], z, WHITE);
  for (let i = 1; i < rows; i++) { const y = h.y0 + (h.y1 - h.y0) * i / rows; f.face(rect(h.t - w + 0.13, h.t + w - 0.13, y - 0.02, y + 0.02), [], z + 0.005, WHITE); }
}
/** The tall church window: three pairs of lights under a fan. */
function tall(f: Front, t: number, o: number) {
  const h = round(t, 2.12, 6.55, 12.0), spring = 10.94, w = h.w / 2, z = o - 0.165;
  f.glaze(h, {frame: WHITE, depth: 0.24, bar: 0.13, lights: 1, transoms: [8.7, spring], rail: true}, o);
  f.face(rect(t - 0.1, t + 0.1, 6.68, spring), [], z - 0.005, WHITE);
  for (const s of [-1, 1]) f.face(rect(t + s * 0.5 - 0.02, t + s * 0.5 + 0.02, 6.68, spring), [], z, WHITE);
  for (const y of [7.22, 7.72, 8.2, 9.26, 9.82, 10.38]) f.face(rect(t - w + 0.13, t + w - 0.13, y - 0.02, y + 0.02), [], z + 0.005, WHITE);
  // the fan: a half ring and its spokes
  const arc = (r: number): P2[] => Array.from({length: 9}, (_, k) => [t + r * Math.cos(Math.PI * k / 8), spring + r * Math.sin(Math.PI * k / 8)]);
  f.face([...arc(0.56), ...arc(0.49).reverse()], [], z, WHITE);
  for (const k of [1, 2, 3, 4, 5]) { const c = Math.cos(Math.PI * k / 6), s = Math.sin(Math.PI * k / 6), p = (r: number, g: number): P2 => [t + r * c - g * s, spring + r * s + g * c]; f.face([p(0.55, -0.022), p(0.95, -0.022), p(0.95, 0.022), p(0.55, 0.022)], [], z + 0.005, WHITE); }
  f.box(t - 1.18, t + 1.18, 6.42, 6.55, o, o + 0.12, WORN);
  return h;
}
/** The white entablature: stepped architrave, plain frieze, dentils and the heavy cornice. */
function entablature(f: Front, l: number, r: number, o: number) {
  f.box(l, r, 12.85, 13.05, o, o + 0.06, WHITE); f.box(l, r, 13.05, 13.3, o, o + 0.11, WHITE); f.box(l, r, 13.3, 13.38, o, o + 0.17, WHITE);
  f.box(l, r, 13.38, 14.12, o, o + 0.05, WHITE); f.dentils(l, r, 13.98, 14.12, 0.3, 0.55, 0.17, WHITE, o);
  f.run([[o, 14.12], [o + 0.24, 14.12], [o + 0.5, 14.24], [o + 0.5, 14.4], [o + 0.64, EAVE], [o, EAVE]], l, r, WHITE);
}
/** An Ionic capital on a pilaster `w` wide: two scrolls under a thin slab. */
function ionic(f: Front, t: number, w: number, y: number, h: number, o: number, c: Col) {
  f.box(t - w / 2, t + w / 2, y, y + h * 0.7, o - 0.16, o + 0.03, c); f.box(t - w * 0.62, t + w * 0.62, y + h * 0.7, y + h, o - 0.16, o + 0.1, c);
  for (const s of [-1, 1]) { const r = h * 0.36, x = t + s * w * 0.5; f.put(new T.CylinderGeometry(r, r, 0.24, 9).rotateX(Math.PI / 2).translate(x, y + h * 0.38, o), c); f.put(new T.SphereGeometry(r * 0.35, 6, 4).translate(x, y + h * 0.38, o + 0.12), c); }
}

// --- the brick wings with the two doors ------------------------------------------------------------------------------------------------------

function wing(b: BuildingTools, f: Front, l: number, r: number, ts: number[]) {
  const [w0, door, w1] = ts, low = [w0, w1].map((t): Hole => ({t, w: 2.1, y0: 1.95, y1: 4.72})), up = ts.map(t => round(t, 2.12, 6.55, 12.0)), gate = round(door, 1.75, 0.5, 4.67);
  f.face(rect(l, r, FOOT, EAVE), [...low, ...up, gate].map(h => outline(h)), 0, BRICK);
  for (const h of [...low, ...up]) f.rim(outline(h), -0.24, 0, BRICK, true); f.rim(outline(gate), -0.24, 0, STONE, true);
  for (const h of low) { casements(f, h, 0, 5); f.box(h.t - 1.2, h.t + 1.2, 1.8, 1.95, 0, 0.1, WORN); f.slab([[h.t - 1.05, 4.72], [h.t + 1.05, 4.72], [h.t + 1.2, 5.04], [h.t - 1.2, 5.04]], 0, 0.035, BRICK); }
  for (const t of ts) { tall(f, t, 0); f.hood(round(t, 2.12, 6.55, 12.0), BRICK, 0.22, 0.035, 0.04); }
  f.box(l, door - 1.95, FOOT, 0.58, 0, 0.07, WORN); f.box(door + 1.95, r, FOOT, 0.58, 0, 0.07, WORN);
  f.box(l, door - 1.95, 5.62, 5.95, 0, 0.12, WORN); f.box(door + 1.95, r, 5.62, 5.95, 0, 0.12, WORN);
  entablature(f, l, r, 0);
  portal(b, f, door, gate);
}

function portal(b: BuildingTools, f: Front, t: number, gate: Hole) {
  // stone field with the arch cut through, set forward of the brick
  const z = 0.16, field: P2[] = rect(t - 1.95, t + 1.95, 0.45, 5.7), arch = outline(gate).map(p => [p[0], Math.max(p[1], 0.5)] as P2);
  f.face(field, [arch], z, STONE); f.rim(field, 0, z, STONE); f.rim(arch, 0, z, STONE, true);
  f.surround({...gate, y0: 3.72}, STONE, 0.17, 0.07, z); f.surround({...gate, y0: 3.72}, STONE, 0.36, 0.035, z);
  for (const s of [-1, 1]) {
    f.box(t + s * 1.06 - 0.17, t + s * 1.06 + 0.17, 0.5, 3.55, z, z + 0.05, STONE); f.box(t + s * 1.06 - 0.21, t + s * 1.06 + 0.21, 3.55, 3.72, z, z + 0.12, STONE);
    // pilasters on plinth blocks
    const x = t + s * 1.6; f.box(x - 0.36, x + 0.36, 0.1, 0.78, 0, z + 0.32, STONE); f.box(x - 0.29, x + 0.29, 0.78, 4.8, z, z + 0.24, STONE); ionic(f, x, 0.58, 4.8, 0.32, z + 0.24, STONE);
  }
  // frieze with three rosettes, dentils and the weathered cornice
  f.box(t - 1.95, t + 1.95, 5.12, 5.55, 0, z + 0.22, STONE); f.dentils(t - 1.95, t + 1.95, 5.55, 5.7, 0.17, 0.55, z + 0.32, STONE);
  for (const s of [-1.5, 0, 1.5]) { f.put(new T.CylinderGeometry(0.15, 0.17, 0.08, 10).rotateX(Math.PI / 2).translate(t + s, 5.33, z + 0.24), STONE); f.put(new T.SphereGeometry(0.07, 6, 4).translate(t + s, 5.33, z + 0.28), WORN); }
  f.run([[0, 5.7], [z + 0.36, 5.7], [z + 0.62, 5.95], [z + 0.7, 6.18], [0, 6.3]], t - 2.3, t + 2.3, WORN);
  // green double door, white transom with the theatre's name, fanlight
  f.glaze({...gate, y0: 3.45}, {frame: WHITE, depth: 0.24, bar: 0.08, lights: 1, transoms: [3.62], rail: true});
  f.box(t - 0.875, t + 0.875, 3.45, 3.79, -0.18, -0.12, WHITE); f.face(rect(t - 0.875, t + 0.875, 0.5, 3.45), [], -0.2, PAINT); f.box(t - 0.03, t + 0.03, 0.5, 3.45, -0.2, -0.12, PAINT);
  for (const s of [-1, 1]) for (const [y0, y1] of [[0.68, 1.45], [1.6, 2.6], [2.75, 3.3]]) f.box(t + s * 0.45 - 0.3, t + s * 0.45 + 0.3, y0, y1, -0.2, -0.15, PAINT);
  f.put(new T.SphereGeometry(0.05, 6, 4).translate(t + 0.12, 1.75, -0.1), LAMP);
  for (const k of [1, 2, 3, 4]) { const a = Math.PI * k / 5, c = Math.cos(a), s = Math.sin(a), p = (r: number, g: number): P2 => [t + r * c - g * s, 3.8 + r * s + g * c]; f.face([p(0.05, -0.025), p(0.8, -0.025), p(0.8, 0.025), p(0.05, 0.025)], [], -0.165, WHITE); }
  const n = f.at(t, -0.1); b.sign('COMPAGNIETHEATER', n[0], 3.55, n[1], 0.017, 'slate', 1.5, 0);
  // two bluestone steps
  f.box(t - 2.1, t + 2.1, FOOT, 0.25, 0, 1.15, WORN); f.box(t - 1.95, t + 1.95, 0.25, 0.5, 0, 0.8, WORN);
  // lanterns on scrolled brackets
  for (const s of [-1, 1]) {
    const x = t + s * 2.45, o = 0.62, cone = (r0: number, r1: number, y0: number, y1: number, c: Col) => f.put(new T.CylinderGeometry(r1, r0, y1 - y0, 4).rotateY(Math.PI / 4).translate(x, (y0 + y1) / 2, o), c);
    f.box(x - 0.05, x + 0.05, 2.75, 3.6, 0, 0.06, PAINT); f.box(x - 0.03, x + 0.03, 3.3, 3.38, 0, o + 0.05, PAINT); f.put(new T.TorusGeometry(0.2, 0.025, 4, 9).rotateY(Math.PI / 2).translate(x, 3.1, 0.26), PAINT);
    cone(0.13, 0.2, 3.34, 3.5, PAINT); cone(0.2, 0.36, 3.5, 4.1, LAMP); cone(0.42, 0.42, 4.1, 4.16, PAINT); cone(0.38, 0.13, 4.16, 4.44, PAINT); cone(0.15, 0.09, 4.44, 4.62, PAINT); f.put(new T.SphereGeometry(0.055, 6, 4).translate(x, 4.67, o), LAMP);
    for (const [p, q] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) f.put(new T.BoxGeometry(0.035, 0.62, 0.035).applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(q * 0.18, 0, -p * 0.18))).translate(x + p * 0.2, 3.8, o + q * 0.2), PAINT);
  }
}

// --- the stone centre: rustic ground floor, three windows between pilasters --------------------------------------------------------------------

function centre(b: BuildingTools, f: Front) {
  const ts = [MID - 3.67, MID, MID + 3.67], low = ts.map((t): Hole => ({t, w: 2.05, y0: 1.95, y1: 4.72})), up = ts.map(t => round(t, 2.12, 6.55, 12.0)), all = rect(L, R, FOOT, EAVE);
  f.wall(rect(L, R, FOOT, 5.7), low, STONE, OUT); f.wall(rect(L, R, 5.7, EAVE), up, BRICK, OUT); f.rim(all, 0, OUT, STONE, false, (p, q) => p[1] === q[1]);
  // courses of cut stone, broken by the windows
  const w = 2.05 / 2 + 0.02;
  for (let k = 0; k < 11; k++) {
    const y0 = 0.02 + k * 0.465, y1 = y0 + 0.405, runs: P2[] = y1 > 1.95 && y0 < 4.72 ? [[L, ts[0] - w], [ts[0] + w, ts[1] - w], [ts[1] + w, ts[2] - w], [ts[2] + w, R]] : [[L, R]];
    for (const [l, r] of runs) f.box(l, r, y0, y1, OUT, OUT + 0.075, STONE);
  }
  for (const h of low) { casements(f, h, OUT, 5); f.box(h.t - 1.15, h.t + 1.15, 1.82, 1.95, OUT, OUT + 0.14, STONE); f.splayed(h, STONE, 0.42, 0.1, OUT, 0.42); }
  for (const t of ts) { tall(f, t, OUT); f.hood(round(t, 2.12, 6.55, 12.0), BRICK, 0.22, 0.035, 0.04, OUT); }
  f.box(MID - 0.32, MID + 0.32, 5.2, 5.45, OUT, OUT + 0.13, ZINC);
  f.run([[OUT, 5.5], [OUT + 0.14, 5.5], [OUT + 0.34, 5.75], [OUT + 0.34, 5.92], [OUT, 6.02]], L - 0.1, R + 0.1, WORN);
  for (const s of [-1, 1]) for (const x of [1.83, 5.55, 6.72]) {
    const t = MID + s * x; f.box(t - 0.5, t + 0.5, 6.02, 6.2, OUT, OUT + 0.3, WORN); f.box(t - 0.45, t + 0.45, 6.2, 6.36, OUT, OUT + 0.24, STONE);
    f.box(t - 0.39, t + 0.39, 6.36, 12.42, OUT, OUT + 0.18, STONE); ionic(f, t, 0.78, 12.42, 0.43, OUT + 0.18, STONE);
  }
  entablature(f, L, R, OUT);
  for (const [t, s] of [[L, -1], [R, 1]] as const) { const g = new Front(b, s < 0 ? [t, 0] : [t, OUT + 0.6], s < 0 ? [t, OUT + 0.6] : [t, 0]); g.box(0, g.len, 14.24, EAVE, 0, 0.2, WHITE); }
}

function pediment(b: BuildingTools, f: Front) {
  const half = 7.75, top = 18.25, face = OUT + 0.06, rise = (top - EAVE) / half, y = (t: number) => top - Math.abs(t - MID) * rise;
  // the sunk field, then the raking cornice in two steps with its dentils
  const tri = (h: number, d: number): P2[] => [[MID - h, EAVE], [MID + h, EAVE], [MID, EAVE + h * rise - d]];
  f.face(tri(half - 0.7, 0.33), [], face, WHITE);
  for (const s of [-1, 1]) {
    const beam = (d0: number, d1: number, o: number) => { const p: P2[] = [[MID, top - d1], [MID + s * (half - d1 / rise), EAVE], [MID + s * (half - d0 / rise), EAVE], [MID, top - d0]]; f.slab(s > 0 ? p : p.reverse(), 0, o, WHITE); };
    beam(0, 0.22, OUT + 0.68); beam(0.22, 0.42, OUT + 0.5); beam(0.42, 0.66, OUT + 0.14);
    for (let k = 1; k < 24; k++) { const t = MID + s * k * 0.285; f.box(t - 0.075, t + 0.075, y(t) - 0.6, y(t) - 0.4, OUT + 0.14, OUT + 0.28, WHITE); }
    // its own zinc roof, back to the ridge of the range behind
    const e: P3 = [MID + s * half, EAVE, OUT + 0.68], back: P3 = [MID + s * half, EAVE, -0.02]; const c: P3[] = [[MID, top + 0.06, OUT + 0.7], [MID, top + 0.06, -2.95], [back[0], back[1] + 0.06, back[2]], [e[0], e[1] + 0.06, e[2] + 0.02]];
    roof(b, c, ZINC);
    // and its underside, seen from the pavement
    const q = s < 0 ? [c[0], c[2], c[1], c[0], c[3], c[2]] : [c[0], c[1], c[2], c[0], c[2], c[3]], j = new T.BufferGeometry(); j.setAttribute('position', new T.Float32BufferAttribute(q.flat(), 3)); j.computeVertexNormals(); b.add(j, WHITE);
  }
  // Faith with her book and two children on a plinth that carries the year
  f.box(MID - 2.6, MID + 2.6, EAVE, 15.0, face, face + 0.16, STONE); const n = f.at(MID, face + 0.18); b.sign('MDCCXCIII', n[0], 14.78, n[1], 0.032, 'concrete', 2.6, 0);
  const z = face + 0.12, ball = (t: number, h: number, r: number, k = 1, c: Col = STONE) => f.put(new T.SphereGeometry(r, 9, 6).scale(1, k, 0.75).translate(t, h, z + 0.08), c), limb = (t0: number, y0: number, t1: number, y1: number, r0: number, r1: number) => {
    const l = Math.hypot(t1 - t0, y1 - y0); f.put(new T.CylinderGeometry(r1, r0, l, 7).rotateZ(-Math.atan2(t1 - t0, y1 - y0)).scale(1, 1, 0.8).translate((t0 + t1) / 2, (y0 + y1) / 2, z + 0.1), STONE); };
  limb(MID, 15.0, MID, 15.75, 0.66, 0.42); limb(MID, 15.7, MID - 0.03, 16.45, 0.34, 0.27); ball(MID - 0.03, 16.76, 0.2, 1.15); ball(MID - 0.03, 16.86, 0.22, 0.7); limb(MID - 0.25, 16.35, MID - 0.62, 15.85, 0.1, 0.09); limb(MID + 0.22, 16.35, MID + 0.6, 15.95, 0.1, 0.09); limb(MID - 0.5, 15.1, MID - 0.28, 15.7, 0.24, 0.3); limb(MID + 0.5, 15.1, MID + 0.28, 15.7, 0.24, 0.3);
  f.slab([[MID + 0.5, 15.8], [MID + 1.0, 15.9], [MID + 0.92, 16.4], [MID + 0.42, 16.3]], z, z + 0.24, STONE);
  for (const s of [-1, 1]) { const t = MID + s * 1.3; limb(t + s * 0.55, 15.08, t + s * 0.08, 15.25, 0.12, 0.2); limb(t, 15.1, t - s * 0.06, 15.62, 0.24, 0.17); ball(t - s * 0.06, 15.82, 0.17); limb(t, 15.55, t - s * 0.4, 15.72, 0.08, 0.07); limb(t, 15.5, t + s * 0.42, 15.42, 0.08, 0.07); }
}

// --- roofs and the walls nobody sees -----------------------------------------------------------------------------------------------------------

function body(b: BuildingTools) {
  // the south wall runs askew: its place at depth q
  const s = (q: number) => -3.1 * q / 23.4, N = LEN, at = (t: number, y: number, q: number): P3 => [t, y, -q], RIDGE = 18.33;
  // front range, hipped at both ends; its foot stands on the cornice
  const l = 2.57, r = 34.06, k = 2.95, v = 6.05, V = 14.53;
  roof(b, [at(-0.1, EAVE, -0.62), at(N + 0.1, EAVE, -0.62), at(r, RIDGE, k), at(l, RIDGE, k)], TILE); roof(b, [at(l, RIDGE, k), at(r, RIDGE, k), at(N, V, v), at(s(v), V, v)], TILE);
  roof(b, [at(-0.1, EAVE, -0.62), at(l, RIDGE, k), at(s(v), V, v)], TILE); roof(b, [at(N + 0.1, EAVE, -0.62), at(N, V, v), at(r, RIDGE, k)], TILE);
  // the underside of its foot, over the cornice
  { const j = new T.BufferGeometry(), o = [at(-0.1, EAVE, -0.62), at(N + 0.1, EAVE, -0.62)], w = [0, L, R, N].map(t => at(t, EAVE, 0)); j.setAttribute('position', new T.Float32BufferAttribute([o[0], w[3], o[1], ...[0, 1, 2].flatMap(n => [o[0], w[n], w[n + 1]])].flat(), 3)); j.computeVertexNormals(); b.add(j, TILE); }
  for (const [p, q] of [[at(l, RIDGE, k), at(r, RIDGE, k)], [at(-0.1, EAVE, -0.62), at(l, RIDGE, k)], [at(r, RIDGE, k), at(N + 0.1, EAVE, -0.62)]]) cap(b, p, q);
  // the hall behind: tiles up to a glass roof on both sides, dark ends
  const g0 = 10.0, g1 = 14.6, H = 19.3, w = 18.9;
  roof(b, [at(s(v), V, v), at(N, V, v), at(N, H, g0), at(s(g0), H, g0)], ORANGE); roof(b, [at(s(g1), H, g1), at(N, H, g1), at(N, V, w), at(s(w), V, w)], ORANGE);
  const m = (g0 + g1) / 2, P = 20.6; roof(b, [at(s(g0), H, g0), at(N, H, g0), at(N, P, m), at(s(m), P, m)], TILE); roof(b, [at(s(m), P, m), at(N, P, m), at(N, H, g1), at(s(g1), H, g1)], TILE);
  for (let i = 0; i < 4; i++) for (const [q0, q1] of [[g0 + 0.2, m - 0.12], [m + 0.12, g1 - 0.2]]) {
    const a = 9 + i * 5 + 0.08, e = a + 4.84, h = (q: number) => P - Math.abs(q - m) * (P - H) / (g1 - m) + 0.1, top = [at(a, h(q0), q0), at(e, h(q0), q0), at(e, h(q1), q1), at(a, h(q1), q1)];
    roof(b, top, 'glass');
    const c: number[] = []; top.forEach((p, n) => { const x = top[(n + 1) % 4], y = (j: P3): P3 => [j[0], j[1] - 0.1, j[2]]; c.push(...p, ...x, ...y(x), ...p, ...y(x), ...y(p)); }); const j = new T.BufferGeometry(); j.setAttribute('position', new T.Float32BufferAttribute(c, 3)); j.computeVertexNormals(); b.add(j, WHITE);
  }
  // the range at the back
  const B: P3[] = [at(N, V, 26), at(8, V, 25.4), at(-3.1, V, 23.4)], z = 21.9; roof(b, [at(s(w), V, w), at(N, V, w), at(N, RIDGE, z), at(8, RIDGE, z), at(s(z), RIDGE, z)], ORANGE);
  roof(b, [at(s(z), RIDGE, z), at(8, RIDGE, z), B[1], B[2]], TILE); roof(b, [at(8, RIDGE, z), at(N, RIDGE, z), B[0], B[1]], TILE);
  // side walls with their gables, back walls, the two stair blocks at the north end
  const line = (q: number[]): P2[] => q.map(d => [d, d === g0 || d === g1 ? H : d === m ? P : d === z ? RIDGE : V]);
  const south = new Front(b, [-3.1, -23.4], [0, 0]), kq = south.len / 23.4;
  const sideWall: P2[] = [[0, 13], [south.len, 13], [south.len, EAVE], ...line([v, g0, m, g1, w, z, 23.4]).map(([d, h]) => [south.len - d * kq, h] as P2)];
  // Spinhuissteeg: five bays like the front's, a door in the middle (TMX7316010203-002973_pano_0000_000193, 2023)
  { const S = south.len, ts = [0, 1, 2, 3, 4].map(i => S * (i + 0.5) / 5), low = ts.filter((_, i) => i !== 2).map((t): Hole => ({t, w: 1.95, y0: 1.95, y1: 4.72})), up = ts.map(t => round(t, 2.12, 6.55, 12.0)), gate = round(ts[2], 1.75, 0.5, 4.67);
    south.face(sideWall, [], 0, BRICK); south.wall(rect(0, S, FOOT, 13), [...low, ...up, gate], BRICK, 0, 0.24);
    for (const h of low) { casements(south, h, 0, 5); south.box(h.t - 1.12, h.t + 1.12, 1.8, 1.95, 0, 0.1, WORN); }
    for (const t of ts) tall(south, t, 0);
    south.glaze({...gate, y0: 3.45}, {frame: WHITE, depth: 0.24, bar: 0.08, lights: 3, rail: true}); south.face(rect(gate.t - 0.875, gate.t + 0.875, 0.5, 3.5), [], -0.2, PAINT); south.box(gate.t - 0.03, gate.t + 0.03, 0.5, 3.45, -0.2, -0.14, PAINT); south.surround(gate, STONE, 0.24, 0.05);
    south.box(0, gate.t - 1.2, 5.62, 5.95, 0, 0.1, WORN); south.box(gate.t + 1.2, S, 5.62, 5.95, 0, 0.1, WORN); }
  const north = new Front(b, [N, 0], [N, -26]); { const win = round(5.6, 2.12, 6.55, 12.0); north.face([[0, 13], [26, 13], [26, V], ...line([v, g0, m, g1, w, z]).reverse(), [0, EAVE]], [], 0, BRICK); north.wall(rect(0, 26, FOOT, 13), [win], BRICK, 0, 0.24); tall(north, 5.6, 0); }
  for (const [p, q] of [[[N, -26], [8, -25.4]], [[8, -25.4], [-3.1, -23.4]]] as [P2, P2][]) { const f = new Front(b, p, q); f.face(rect(0, f.len, FOOT, V), [], 0, BRICK); }
  for (const [t0, t1, q0, q1, h] of [[N - 0.05, 41.05, 9.75, 15.35, 14.8], [28.7, 40.7, 23.4, 30, 14.4]]) {
    const c: P2[] = [[t0, -q0], [t1, -q0], [t1, -q1], [t0, -q1]]; c.forEach((p, i) => { const f = new Front(b, c[(i + 3) % 4], p); void f; const g = new Front(b, p, c[(i + 3) % 4]); g.face(rect(0, g.len, FOOT, h), [], 0, BRICK); });
    roof(b, c.map(p => [p[0], h, p[1]] as P3), ZINC);
  }
}
/** A lead ridge roll between two points. */
function cap(b: BuildingTools, p: P3, q: P3) {
  const A = new T.Vector3(...p), d = new T.Vector3(...q).sub(A), g = new T.CylinderGeometry(0.11, 0.11, d.length(), 6); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize())); const c = A.add(d.multiplyScalar(0.5)); g.translate(c.x, c.y + 0.03, c.z); b.add(g, ZINC);
}
