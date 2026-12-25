/**
 * FO GUANG SHAN HE HUA TEMPLE, Zeedijk 106-118 (BAG pand 0363100012177921): the Chinese gate of three arches
 * between two cream wings with sweeping red gables, the red hall on its terrace in the court behind, and the brick house beside it.
 *
 * Read from Gemeente Amsterdam panoramas (CC BY 4.0) straightened on the BAG line: recording_2025-07-03_03-29-47_02862, _02863 and
 * _02864 and b_20250114_1026_Track08_Sphere_00062 and _00063. The gate's widths are the crossing of sight lines from three of them.
 * Walls, hall and roofs behind the fronts are the 3DBAG shell (CC BY 4.0). Characters: LXGW WenKai TC (OFL 1.1).
 *
 * Native frame: metres east and south of the anchor. Along each front `t` runs from the viewer's left; at the gate `d` is from its middle.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {addShell, type Surface} from './worship-shell';
import {Front, outline, rect, round, type Col, type Hole, type P2} from './masonry-front-kit';
import {backFace, letters, slabWall, solid} from './shell-front-kit';
import source from './he-hua-temple-footprints.json';
import glyphs from './he-hua-temple-glyphs.json';

type P3 = [number, number, number];
type Shell = {nativeRing: number[][]; surfaces: Surface[]};
const src = source as unknown as Shell;
const WALL: Col = 'sandstone', WARM: Col = 'pink', TILE: Col = 'ochre', RED: Col = 'red', BLUESTONE: Col = 'stone', SASH: Col = 'green', TEAL: Col = 'concrete', DEEP: Col = 'blue', GILT: Col = 'gold', INK: Col = 'bronze', BRICK: Col = 'brick', TRIM: Col = 'greyBrick';

const win = (t: number, w: number, y0: number, y1: number): Hole => ({t, w, y0, y1});

export function buildHeHuaTemple(b: BuildingTools) {
  const south = new Front(b, [6.6, 19.1], [6.5, 7.4]), north = new Front(b, [8.7, -12.3], [9.36, -17.9]);
  const southSide = new Front(b, [6.5, 7.4], [2.5, 6.9]), northSide = new Front(b, [5.2, -12.7], [8.7, -12.3]), hall = new Front(b, [1.1, 1.5], [2.4, -7.9]);
  const fronts = [south, north, southSide, northSide, hall];
  const set = (s: Surface): Surface => ({...s, rings: s.rings.map(r => r.map(p => fronts.reduce(behind, p)))});
  const flat = (s: Surface) => { const y = s.rings[0].map(p => p[1]); return Math.max(...y) - Math.min(...y) < 0.35; };
  addShell(b, {nativeRing: src.nativeRing, surfaces: src.surfaces.map(set)}, {wall: WALL, roof: TILE, roofFor: s => flat(s) ? 'slate' : TILE});
  wing(south, 6.2, south.len, -1); wing(north, 0, north.len, 1); brickHouse(south, 0.12, 6.2);
  sideWall(southSide, 0.36, southSide.len, 3.05); sideWall(northSide, 0, northSide.len - 0.36, 1.0);
  hallFront(hall); gate(new Front(b, [6.6, 8], [8.6, -13]));
}

/** Shell corners near a front all brought to 0.95 m behind it (nearer, and the window check reads the court windows against this body instead of their own wall): the front stands there as a wall of its own. */
function behind(p: number[], f: Front): number[] {
  const tx = (f.e[0] - f.a[0]) / f.len, tz = (f.e[1] - f.a[1]) / f.len, x = p[0] - f.a[0], z = p[2] - f.a[1], s = x * tx + z * tz, o = z * tx - x * tz;
  if (s < -0.45 || s > f.len + 0.45 || Math.abs(o) > 0.45) return p;
  const [nx, nz] = f.at(Math.min(f.len, Math.max(0, s)), -0.95); return [nx, p[1], nz];
}

// ---- the two wings ------------------------------------------------------------------------------------------------------------

const FLOORS = [[3.55, 5.1], [6.2, 7.75], [8.93, 10.31]] as const;
/** String courses and the cornice over the ground storey, the same on the fronts and along the court. */
function strings(f: Front, a: number, e: number) {
  f.run([[0, 2.62], [0.07, 2.62], [0.07, 2.86], [0.2, 3.0], [0.2, 3.16], [0, 3.22]], a, e, WARM);
  for (const [y0, y1] of [[5.24, 5.36], [6.02, 6.14], [7.9, 8.02], [8.76, 8.88], [10.36, 10.5]]) f.band(a, e, y0, y1, 0.09, WARM);
}
const sash = (f: Front, h: Hole) => { f.glaze(h, {frame: SASH, depth: 0.2, lights: 1, transoms: [h.y0 + (h.y1 - h.y0) * 0.6], bar: 0.055, rail: true}); f.box(h.t - h.w / 2 - 0.05, h.t + h.w / 2 + 0.05, h.y0 - 0.09, h.y0, 0, 0.1, WARM); };

/** A wing's end to the street, from t0 to t1; the court lies to the left (`court` 1) or the right (-1). */
function wing(f: Front, t0: number, t1: number, court: 1 | -1) {
  const w = t1 - t0, at = (k: number) => court > 0 ? t0 + w * k : t1 - w * k, cols = [0.185, 0.47, 0.755].map(at), mid = (t0 + t1) / 2;
  const low = cols.map(t => win(t, 0.95, 0.42, 2.38)), up = FLOORS.flatMap(([y0, y1]) => cols.map(t => win(t, 0.95, y0, y1)));
  slabWall(f, rect(t0, t1, -0.3, 2.9), low, WARM, 0.22);
  // the wall runs up into the concave sweep of the gable
  const N = 12, sweep = (t: number) => 11.55 + 2.0 * Math.pow(Math.max(0, 1 - Math.abs(t - mid) / (w / 2)), 1.35) + 0.12 * Math.pow(Math.abs(t - mid) / (w / 2), 6), curve: P2[] = Array.from({length: N + 1}, (_, i) => { const t = t0 + w * i / N; return [t, sweep(t)]; });
  const eye: P2[] = Array.from({length: 16}, (_, k) => [mid + 0.34 * Math.cos(k * Math.PI / 8), 11.62 + 0.34 * Math.sin(k * Math.PI / 8)]), ring: P2[] = [[t0, 2.9], [t1, 2.9], ...[...curve].reverse()];
  f.face(ring, [...up.map(h => outline(h)), eye], 0, WALL); f.rim(ring, -0.35, 0, WALL); backFace(f, ring, -0.35, WALL);
  for (const h of up) f.rim(outline(h), -0.22, 0, WALL, true);
  f.rim(eye, -0.24, 0, WALL, true); f.face(eye, [], -0.24, 'glass'); const big = eye.map(([t, y]) => [mid + (t - mid) * 1.42, 11.62 + (y - 11.62) * 1.42] as P2); f.slab(big, 0, 0.07, WARM, [eye]);
  for (const h of [...low, ...up]) sash(f, h);
  strings(f, t0, t1); f.band(t0, t1, -0.3, 0.3, 0.08, BLUESTONE);
  for (const t of cols) for (const [y0, y1] of [[5.5, 5.88], [8.16, 8.62]]) f.box(t - 0.52, t + 0.52, y0, y1, 0, 0.04, WARM);
  // red verge under the tile edge, both following the sweep
  const lift = (k: number) => curve.map(([t, y]) => [t, y + k] as P2), strip = (a: P2[], c: P2[]) => [...a, ...[...c].reverse()];
  f.slab(strip(lift(-0.1), lift(0.34)), -0.45, 0.4, RED); f.slab(strip(lift(0.34), lift(0.54)), -0.6, 0.52, TILE);
  const n = Math.round(w / 0.3); for (let i = 0; i < n; i++) { const t = t0 + (i + 0.5) * w / n; roll(f, t, sweep(t) + 0.55, -0.55, 0.56, 0.085); }
  backStrip(f, lift(-0.1), lift(0.34), -0.45, RED); backStrip(f, lift(0.34), lift(0.54), -0.6, TILE);
}
/** Closes the back of a strip between two curves. */
function backStrip(f: Front, a: P2[], c: P2[], o: number, col: Col) {
  for (let i = 0; i + 1 < a.length; i++) f.quad([a[i + 1][0], a[i + 1][1], o], [a[i][0], a[i][1], o], [c[i][0], c[i][1], o], [c[i + 1][0], c[i + 1][1], o], col);
}
/** A roll tile lying front to back, its pale stamped end to the street. */
function roll(f: Front, t: number, y: number, o0: number, o1: number, r: number) {
  f.put(new T.CylinderGeometry(r, r, o1 - o0, 6).rotateX(Math.PI / 2).translate(t, y, (o0 + o1) / 2), TILE); f.disc(t, y, r * 1.05, o1 + 0.012, TRIM, 8);
}

/** The flank of a wing along the court, with one window on each upper storey. */
function sideWall(f: Front, t0: number, t1: number, t: number) {
  const holes = FLOORS.map(([y0, y1]) => win(t, 1.15, y0 + 0.15, y1)); slabWall(f, rect(t0, t1, -0.3, 11.9), holes, WALL, 0.22);
  for (const h of holes) sash(f, h); strings(f, t0, t1); f.band(t0, t1, -0.3, 0.3, 0.08, BLUESTONE);
  solid(f, t0 - 0.05, t1 + 0.05, 11.5, 11.95, -0.3, 0.32, RED); solid(f, t0 - 0.07, t1 + 0.07, 11.95, 12.12, -0.3, 0.44, TILE); for (let k = 0; k < Math.floor((t1 - t0) / 0.32); k++) roll(f, t0 + 0.16 + k * 0.32, 12.14, -0.3, 0.47, 0.08);
}

/** Zeedijk's old brick house that is part of the temple: grey stone below, brick above, a heavy carved cornice with a raised middle. */
function brickHouse(f: Front, t0: number, t1: number) {
  const cols = [1.25, 3.1, 4.95], low = [win(1.25, 0.88, 0.95, 2.95), win(3.1, 0.88, 0.95, 2.95), win(4.95, 0.95, 0.05, 2.95)], up = [[3.85, 5.65], [6.55, 8.15], [8.95, 10.25]].flatMap(([y0, y1]) => cols.map(t => win(t, 0.92, y0, y1)));
  slabWall(f, rect(t0, t1, -0.3, 3.4), low, TRIM, 0.28); slabWall(f, rect(t0, t1, 3.4, 12.6), up, BRICK, 0.24);
  for (const h of [...low.slice(0, 2), ...up]) { f.glaze(h, {frame: 'frame', depth: 0.22, lights: 1, transoms: [h.y0 + (h.y1 - h.y0) * 0.6], bar: 0.08, rail: true}); f.box(h.t - h.w / 2 - 0.08, h.t + h.w / 2 + 0.08, h.y0 - 0.13, h.y0, 0, 0.12, TRIM); }
  const door = low[2]; f.glaze({...door, y0: 2.3}, {frame: 'dark', depth: 0.24, lights: 1, bar: 0.07, rail: true}); f.face(rect(door.t - door.w / 2, door.t + door.w / 2, door.y0, 2.3), [], -0.24, 'dark'); for (const [y0, y1] of [[0.25, 0.95], [1.1, 2.1]]) f.box(door.t - 0.32, door.t + 0.32, y0, y1, -0.24, -0.19, INK);
  for (const h of up) f.splayed(h, TRIM, 0.2, 0.05, 0, 0.24);
  f.run([[0, 3.2], [0.1, 3.2], [0.26, 3.42], [0.26, 3.56], [0, 3.62]], t0, t1, TRIM); f.band(t0, t1, -0.3, 0.5, 0.07, BLUESTONE); f.box(cols[1] - 0.62, cols[1] + 0.62, 8.3, 8.9, 0, 0.14, TRIM);
  // cornice on consoles, broken up in the middle round a carved crest
  f.band(t0, t1, 10.7, 11.35, 0.1, TRIM); f.dentils(t0 + 0.1, t1 - 0.1, 11.12, 11.38, 0.42, 0.4, 0.34, TRIM);
  f.run([[-0.3, 11.38], [0.4, 11.38], [0.52, 11.62], [0.66, 11.68], [0.66, 11.86], [-0.3, 12.0]], t0 - 0.06, t1 + 0.04, TRIM);
  for (const t of [t0 + 0.42, t1 - 0.42]) { f.box(t - 0.3, t + 0.3, 10.5, 11.36, 0, 0.4, TRIM); solid(f, t - 0.34, t + 0.34, 11.9, 12.75, -0.3, 0.3, TRIM); solid(f, t - 0.42, t + 0.42, 12.75, 12.9, -0.36, 0.4, TRIM); }
  const m = cols[1], arc = (r: number, y: number): P2[] => Array.from({length: 11}, (_, k) => [m + r * Math.cos(Math.PI * k / 10), y + r * 0.62 * Math.sin(Math.PI * k / 10)]);
  solid(f, m - 1.15, m + 1.15, 11.9, 12.72, -0.3, 0.34, TRIM); solid(f, m - 1.28, m + 1.28, 12.72, 12.88, -0.36, 0.5, TRIM); f.slab(arc(1.05, 12.88), -0.2, 0.3, TRIM); backFace(f, arc(1.05, 12.88), -0.2, TRIM); f.box(m - 0.55, m + 0.55, 12.05, 12.6, 0.34, 0.4, BRICK); f.put(new T.IcosahedronGeometry(0.3, 0).scale(1, 0.8, 0.5).translate(m, 13.15, 0.32), TRIM);
  solid(f, t0 + 0.8, t1 - 0.8, 11.95, 12.3, -0.2, 0.1, TRIM);
}

// ---- Chinese roofs --------------------------------------------------------------------------------------------------------------

interface Roof {t0: number; t1: number; o0: number; o1: number; eave: number; ridge: number; lift: number; hipLeft: boolean; hipRight: boolean}
/** Height of a roof at (t, o): concave from the eaves to the ridge, its free corners swept up. */
function roofY(r: Roof, t: number, o: number) {
  const half = (r.o1 - r.o0) / 2, far = 99, l = r.hipLeft ? t - r.t0 : far, e = r.hipRight ? r.t1 - t : far, d = Math.max(0, Math.min(o - r.o0, r.o1 - o, l, e));
  const edge = Math.max(0, 1 - Math.min(l, e) / 1.5), side = Math.abs(o - (r.o0 + r.o1) / 2) / half;
  return r.eave + (r.ridge - r.eave) * Math.pow(Math.min(1, d / half), 1.25) + r.lift * edge * edge * side * side;
}
/** Closed tiled roof with a red underside, roll tiles down its street side, a ridge and beasts on its free corners. */
function chineseRoof(f: Front, r: Roof) {
  const half = (r.o1 - r.o0) / 2, q = [0, 0.3, 0.6, 1].map(k => k * half), os = [...q.map(k => r.o0 + k), ...q.slice(0, -1).reverse().map(k => r.o1 - k)];
  const left = r.hipLeft ? q.map(k => r.t0 + k) : [r.t0], right = r.hipRight ? q.map(k => r.t1 - k).reverse() : [r.t1], ts = [...left]; const a = left[left.length - 1], e = right[0], n = Math.max(1, Math.round((e - a) / 0.8));
  for (let i = 1; i < n; i++) ts.push(a + (e - a) * i / n); ts.push(...right);
  const top = (t: number, o: number): P3 => [t, roofY(r, t, o), o], bot = (t: number, o: number): P3 => [t, roofY(r, t, o) - 0.13, o], tile: P3[] = [], red: P3[] = [];
  for (let i = 0; i + 1 < ts.length; i++) for (let j = 0; j + 1 < os.length; j++) {
    const [p, u, v, w] = [[ts[i], os[j]], [ts[i + 1], os[j]], [ts[i + 1], os[j + 1]], [ts[i], os[j + 1]]] as P2[], turn = (i < ts.length / 2) === (j < (os.length - 1) / 2);
    for (const [x, y, z] of turn ? [[p, v, u], [p, w, v]] : [[p, w, u], [u, w, v]]) { tile.push(top(...x), top(...y), top(...z)); red.push(bot(...x), bot(...z), bot(...y)); }
  }
  const wallOf = (p: P2, u: P2) => tile.push(top(...p), bot(...p), bot(...u), top(...p), bot(...u), top(...u));
  for (let i = 0; i + 1 < ts.length; i++) { wallOf([ts[i], r.o1], [ts[i + 1], r.o1]); wallOf([ts[i + 1], r.o0], [ts[i], r.o0]); }
  for (let j = 0; j + 1 < os.length; j++) { wallOf([r.t0, os[j]], [r.t0, os[j + 1]]); wallOf([r.t1, os[j + 1]], [r.t1, os[j]]); }
  f.tris(tile, TILE); f.tris(red, RED);
  // roll tiles on the street side: three-sided ribs that follow the slope, with a stamped end
  const m = Math.round((r.t1 - r.t0) / 0.27), mid = (r.o0 + r.o1) / 2;
  for (let i = 0; i < m; i++) {
    const t = r.t0 + (i + 0.5) * (r.t1 - r.t0) / m, reach = Math.min(half, r.hipLeft ? t - r.t0 : half, r.hipRight ? r.t1 - t : half), ns = 3, rib: P3[] = [], at = (k: number, dt: number, dy: number): P3 => { const o = r.o1 + 0.03 - k / ns * reach; return [t + dt, roofY(r, t, Math.min(r.o1, o)) + dy, o]; };
    for (let k = 0; k < ns; k++) for (const [x0, y0, x1, y1] of [[-0.075, -0.02, 0, 0.085], [0, 0.085, 0.075, -0.02], [0.075, -0.02, -0.075, -0.02]]) rib.push(at(k, x0, y0), at(k, x1, y1), at(k + 1, x1, y1), at(k, x0, y0), at(k + 1, x1, y1), at(k + 1, x0, y0));
    rib.push(at(0, -0.075, -0.02), at(0, 0.075, -0.02), at(0, 0, 0.085), at(ns, 0.075, -0.02), at(ns, -0.075, -0.02), at(ns, 0, 0.085));
    f.tris(rib, TILE); const y = roofY(r, t, r.o1); f.disc(t, y - 0.02, 0.085, r.o1 + 0.045, TRIM, 8);
  }
  const l = r.hipLeft ? r.t0 + half - 0.1 : r.t0, g = r.hipRight ? r.t1 - half + 0.1 : r.t1;
  solid(f, l, g, r.ridge - 0.08, r.ridge + 0.2, mid - 0.1, mid + 0.1, TILE);
  for (const [free, t, s] of [[r.hipLeft, r.t0, 1], [r.hipRight, r.t1, -1]] as const) if (free) for (const [o, k] of [[r.o1, -1], [r.o0, 1]] as const) hip(f, r, t, o, s, k);
}
/** The hip rib of a free corner: it runs up from the corner to the ridge and carries a dragon at its tip. */
function hip(f: Front, r: Roof, t: number, o: number, s: number, k: number) {
  const half = (r.o1 - r.o0) / 2, steps = 5, w = 0.07, v: P3[] = [], at = (i: number, side: number, dy: number): P3 => { const d = half * i / steps; return [t + s * d + side * w * k * s, roofY(r, t + s * d, o + k * d) + dy, o + k * d - side * w]; };
  for (let i = 0; i < steps; i++) for (const [a, ya, c, yc] of [[-1, -0.05, -1, 0.16], [-1, 0.16, 1, 0.16], [1, 0.16, 1, -0.05], [1, -0.05, -1, -0.05]]) v.push(at(i, a, ya), at(i, c, yc), at(i + 1, c, yc), at(i, a, ya), at(i + 1, c, yc), at(i + 1, a, ya));
  for (const [i, turn] of [[0, 1], [steps, 0]]) { const e = [at(i, -1, -0.05), at(i, 1, -0.05), at(i, 1, 0.16), at(i, -1, 0.16)], z = turn ? e : [...e].reverse(); v.push(z[0], z[1], z[2], z[0], z[2], z[3]); }
  const out = s * k < 0 ? v : v.flatMap((_, i) => i % 3 ? [] : [v[i], v[i + 2], v[i + 1]]); f.tris(out, TILE);
  // the dragon: a tail curling out over the corner, seen from the side
  const y = roofY(r, t, o) + 0.12, shape: P2[] = [[0.42, 0], [0.5, 0.16], [0.34, 0.14], [0.36, 0.3], [0.2, 0.22], [0.12, 0.42], [0.02, 0.3], [-0.12, 0.62], [-0.16, 0.34], [-0.26, 0.42], [-0.2, 0.12], [-0.08, 0]];
  const beast = new T.ExtrudeGeometry(new T.Shape(shape.map(p => new T.Vector2(...p))), {depth: 0.1, bevelEnabled: false}).translate(0, 0, -0.05), c = Math.SQRT1_2;
  f.put(beast.applyMatrix4(new T.Matrix4().makeBasis(new T.Vector3(s * c, 0, k * c), new T.Vector3(0, 1, 0), new T.Vector3(-k * c, 0, s * c))).translate(t + s * 0.06, y, o + k * 0.06), TILE);
}

/** Red brackets on the wall and rafters out to the eave, between a and e. */
function eaves(f: Front, r: Roof, a: number, e: number, o: number, y0: number, pitch = 0.62) {
  const y1 = roofY(r, (a + e) / 2, o) - 0.13, eaveO = r.o1 - 0.1;
  f.box(a, e, y0, y1 + 0.06, o, o + 0.05, RED);
  const n = Math.max(1, Math.round((e - a) / pitch)), p = (e - a) / n;
  for (let i = 0; i < n; i++) {
    const t = a + (i + 0.5) * p, yb = y1 - y0;
    f.box(t - 0.05, t + 0.05, y0 + 0.04, y1 + 0.04, o + 0.05, o + 0.2, RED); f.box(t - 0.17, t + 0.17, y0 + yb * 0.42, y0 + yb * 0.56, o + 0.05, o + 0.3, RED); f.box(t - 0.05, t + 0.05, y0 + yb * 0.56, y0 + yb * 0.72, o + 0.05, o + 0.44, RED);
    if (i + 1 < n) f.slab(Array.from({length: 7}, (_, k) => [t + p / 2 + 0.13 * Math.cos(Math.PI * k / 6), y0 + 0.03 + 0.2 * Math.sin(Math.PI * k / 6)] as P2), o + 0.05, o + 0.09, TEAL);
  }
  const m = Math.round((r.t1 - r.t0 - 0.2) / 0.21);
  for (let i = 0; i <= m; i++) { const t = r.t0 + 0.1 + i * (r.t1 - r.t0 - 0.2) / m, yo = roofY(r, t, eaveO) - 0.15, yi = roofY(r, t, o + 0.02) - 0.19, w = 0.045, h = 0.11, c = (y: number, z: number, dt: number): P3 => [t + dt, y, z];
    f.tris([[c(yo - h, eaveO, -w), c(yo - h, eaveO, w), c(yo, eaveO, w), c(yo, eaveO, -w)], [c(yi - h, o, -w), c(yi - h, o, w), c(yo - h, eaveO, w), c(yo - h, eaveO, -w)], [c(yo - h, eaveO, w), c(yi - h, o, w), c(yi, o, w), c(yo, eaveO, w)], [c(yi - h, o, -w), c(yo - h, eaveO, -w), c(yo, eaveO, -w), c(yi, o, -w)], [c(yi - h, o, w), c(yi - h, o, -w), c(yi, o, -w), c(yi, o, w)], [c(yo, eaveO, -w), c(yo, eaveO, w), c(yi, o, w), c(yi, o, -w)]].flatMap(([x, y, z, q]) => [x, y, z, x, z, q]), RED); }
}

// ---- the gate --------------------------------------------------------------------------------------------------------------------

const MIDDLE = 10.45, HALF = 3.0, OUT = 5.35, FRONT = 0.08, BACK = -1.18;

function gate(f: Front) {
  const X = (d: number) => MIDDLE + d, arch = round(X(0), 2.95, 0.03, 3.95), sides = [-3.87, 3.87].map(d => round(X(d), 1.3, 0.03, 2.85));
  block(f, rect(X(-HALF), X(HALF), -0.3, 5.6), [arch], BACK, FRONT);
  block(f, rect(X(-OUT), X(-HALF) + 0.06, -0.3, 4.5), [sides[0]], BACK + 0.08, 0); block(f, rect(X(HALF) - 0.06, X(OUT), -0.3, 4.5), [sides[1]], BACK + 0.08, 0);
  f.surround(arch, WARM, 0.24, 0.045, FRONT); for (const h of sides) archBand(f, h);
  // moulded blue stone under every pier, all round it
  for (const [a, e] of [[-OUT, -4.52], [-3.22, -1.475], [1.475, 3.22], [4.52, OUT]]) for (const [y0, y1, o] of [[-0.3, 0.26, 0.32], [0.26, 0.42, 0.24], [0.42, 0.72, 0.1], [0.72, 0.92, 0.22]]) solid(f, X(a) - Math.min(o, 0.2), X(e) + Math.min(o, 0.2), y0, y1, BACK - o, FRONT + o, BLUESTONE);
  for (const h of [arch, ...sides]) solid(f, h.t - h.w / 2 - 0.02, h.t + h.w / 2 + 0.02, -0.3, 0.09, BACK - 0.1, FRONT + 0.14, BLUESTONE);
  // painted beams, and the name between them
  painted(f, X(-HALF), X(-1.42), 4.42, 5.04, FRONT, 1); painted(f, X(1.42), X(HALF), 4.42, 5.04, FRONT, -1); painted(f, X(-OUT), X(-HALF), 3.2, 3.82, 0, 1); painted(f, X(HALF), X(OUT), 3.2, 3.82, 0, -1);
  f.box(X(-1.42), X(1.42), 4.4, 5.06, FRONT, FRONT + 0.1, INK); f.box(X(-1.39), X(1.39), 4.43, 5.03, FRONT + 0.1, FRONT + 0.14, RED);
  [...'寺華荷山光佛蘭荷'].forEach((c, i) => character(f, c, X(-0.98 + i * 0.31), 4.69, 0.29, FRONT + 0.14, FRONT + 0.18, GILT)); letters(f, 'FO GUANG SHAN HE HUA TEMPEL', X(0.08), 4.52, 0.1, 2.2, FRONT + 0.14, FRONT + 0.18, GILT);
  for (const [text, d] of [['華開結實百福納千祥', -2.42], ['荷生蓮枝萬衆多喜事', 2.42]] as const) [...text].forEach((c, i) => character(f, c, X(d), 3.86 - i * 0.345, 0.36, FRONT, FRONT + 0.05, INK));
  for (const s of [-1, 1]) f.put(new T.CylinderGeometry(0.13, 0.13, 0.08, 10).rotateZ(Math.PI / 2).translate(X(s * 1.44), 1.95, -0.3), INK);
  // roofs: a high one over the middle, a lower one leaning out on each side
  const high: Roof = {t0: X(-HALF - 0.55), t1: X(HALF + 0.55), o0: BACK - 0.72, o1: FRONT + 0.72, eave: 5.36, ridge: 6.4, lift: 0.42, hipLeft: true, hipRight: true};
  chineseRoof(f, high); eaves(f, high, X(-HALF), X(HALF), FRONT, 5.06);
  for (const s of [-1, 1]) { const r: Roof = {t0: s < 0 ? X(-OUT - 0.55) : X(HALF) - 0.02, t1: s < 0 ? X(-HALF) + 0.02 : X(OUT + 0.55), o0: BACK - 0.6, o1: 0.7, eave: 4.14, ridge: 5.02, lift: 0.38, hipLeft: s < 0, hipRight: s > 0}; chineseRoof(f, r); eaves(f, r, s < 0 ? X(-OUT) : X(HALF), s < 0 ? X(-HALF) : X(OUT), 0, 3.84); }
  for (const [a, e, p] of [[0.7, X(-OUT), 3.4], [X(OUT), 20.35, 18.1]]) lowWall(f, a, e, p);
}
/** A free-standing wall with its openings right through it, the reveals in the warmer cream. */
function block(f: Front, ring: P2[], holes: Hole[], o0: number, o1: number) {
  const rings = holes.map(h => outline(h)); f.face(ring, rings, o1, WALL); f.rim(ring, o0, o1, WALL); for (const r of rings) f.rim(r, o0, o1, WARM, true);
  const s = new T.Shape(ring.map(p => new T.Vector2(...p))); s.holes = rings.map(r => new T.Path(r.map(p => new T.Vector2(...p))));
  const g = new T.ShapeGeometry(s).toNonIndexed(), p = g.getAttribute('position'), v: P3[] = []; for (let i = 0; i < p.count; i += 3) for (const k of [0, 2, 1]) v.push([p.getX(i + k), p.getY(i + k), o0]); f.tris(v, WALL);
}
/** The band round a side arch; its inner jamb runs under the taller middle. */
function archBand(f: Front, h: Hole) {
  const n = 12, inner: P2[] = [], outer: P2[] = [], r = h.w / 2, cy = h.y1 - r; for (let i = 0; i <= n; i++) { const a = Math.PI * i / n; inner.push([h.t + r * Math.cos(a), cy + r * Math.sin(a)]); outer.push([h.t + (r + 0.2) * Math.cos(a), cy + (r + 0.2) * Math.sin(a)]); }
  const ring: P2[] = [[h.t + r + 0.2, 0.9], ...outer, [h.t - r - 0.2, 0.9], [h.t - r, 0.9], ...inner.reverse(), [h.t + r, 0.9]]; f.slab(ring, 0, 0.045, WARM);
}
/** Solid Chinese character, centred on t with its foot at y. */
function character(f: Front, c: string, t: number, y: number, size: number, o0: number, o1: number, col: Col) {
  for (const part of (glyphs.glyphs as unknown as Record<string, P2[][]>)[c]) { const [ring, ...holes] = part.map(r => r.map(([u, v]) => [t + (u - 0.5) * size, y + v * size] as P2)); f.slab(ring, o0, o1, col, holes); }
}
/** Two painted beams: a gilt flower at the outer end, waves, and a long panel with a dragon. `s`: 1 when the outer end is on the left. */
function painted(f: Front, a: number, e: number, y0: number, y1: number, o: number, s: 1 | -1) {
  const h = (y1 - y0) / 2, w = e - a, at = (k: number) => s > 0 ? a + k : e - k, box = (k0: number, k1: number, u0: number, u1: number, o1: number, c: Col) => f.box(Math.min(at(k0), at(k1)), Math.max(at(k0), at(k1)), u0, u1, o + 0.05, o1, c);
  for (const [row, field] of [[1, DEEP], [0, SASH]] as const) {
    const u = y0 + row * h, g = o + 0.09, p0 = 0.72, p1 = w - 0.12, my = u + h / 2; f.box(a, e, u + 0.012, u + h - 0.012, o, o + 0.05, TEAL);
    f.put(new T.CylinderGeometry(0.1, 0.1, 0.05, 10).rotateX(Math.PI / 2).translate(at(0.15), my, o + 0.075), GILT); f.put(new T.CylinderGeometry(0.045, 0.045, 0.03, 8).rotateX(Math.PI / 2).translate(at(0.15), my, o + 0.115), RED); box(0.29, 0.33, u + 0.03, u + h - 0.03, g, GILT);
    for (const k of [0.4, 0.52, 0.64]) f.slab(turned([[at(k) - 0.045, my], [at(k), u + 0.04], [at(k) + 0.045, my], [at(k), u + h - 0.04]]), o + 0.05, g, k === 0.52 ? GILT : DEEP);
    box(p0, p1, u + 0.035, u + h - 0.035, g, field); const n = 14, wave = (dy: number): P2[] => Array.from({length: n + 1}, (_, i) => { const k = i / n; return [at(p0 + 0.08 + (p1 - p0 - 0.16) * k), my + 0.05 * Math.sin(k * Math.PI * 5) + dy * (0.35 + Math.sin(k * Math.PI))] as P2; });
    f.slab(turned([...wave(-0.028), ...wave(0.028).reverse()]), g, g + 0.04, GILT);
  }
}
/** A ring turned counter-clockwise. */
function turned(r: P2[]): P2[] { const a = r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0); return a > 0 ? r : [...r].reverse(); }

/** The garden wall between gate and wing: tiled on top, with a window of red bamboo lattice. */
function lowWall(f: Front, a: number, e: number, p: number) {
  const o = -0.95, h = win(p, 2.25, 0.78, 1.92), ring = rect(a, e, -0.3, 2.45); f.wall(ring, [h], WALL, o, 0.12); f.rim(ring, o - 0.35, o, WALL); backFace(f, ring, o - 0.35, WALL); f.face(outline(h), [], o - 0.12, INK);
  f.box(a, e, -0.3, 0.32, o, o + 0.07, BLUESTONE); f.box(h.t - 1.2, h.t + 1.2, 0.68, 0.78, o, o + 0.08, BLUESTONE);
  for (let i = 0; i < 6; i++) f.box(h.t - 1.09 + i * 0.42, h.t - 1.02 + i * 0.42, 0.8, 1.9, o - 0.11, o - 0.05, RED); for (let i = 0; i < 9; i++) { const c = i % 5, y = 0.98 + (i * 7 % 9) * 0.095; f.box(h.t - 1.02 + c * 0.42, h.t - 0.67 + c * 0.42, y, y + 0.06, o - 0.11, o - 0.06, RED); }
  f.put(cap(a, e), TILE); for (let i = 0; i < Math.round((e - a) / 0.26); i++) for (const s of [1, -1]) f.put(new T.CylinderGeometry(0.06, 0.06, 0.46, 5).rotateX(Math.PI / 2 + s * 0.6).translate(a + 0.13 + i * 0.26, 2.71, o - 0.175 + s * 0.2), TILE);
}

/** The little tiled roof of the garden wall, a closed prism. */
function cap(a: number, e: number) {
  const g = new T.ExtrudeGeometry(new T.Shape([[0.35, 0], [0.42, 0.06], [0, 0.36], [-0.42, 0.06], [-0.35, 0]].map(q => new T.Vector2(...(q as P2)))), {depth: e - a, bevelEnabled: false});
  return g.applyMatrix4(new T.Matrix4().makeBasis(new T.Vector3(0, 0, 1), new T.Vector3(0, 1, 0), new T.Vector3(-1, 0, 0))).translate(e, 2.45, -1.125);
}

// ---- the hall in the court -----------------------------------------------------------------------------------------------------------

function hallFront(f: Front) {
  const L = f.len, m = L / 2, n = 10, p = L / n, doors = Array.from({length: n}, (_, i) => win((i + 0.5) * p, 0.6, 3.45, 5.0)), up = [1.3, 3.1, m, L - 3.1, L - 1.3].map(t => win(t, 1.15, 7.5, 9.3));
  slabWall(f, rect(0, L, -0.3, 2.3), [], WALL, 0.2); slabWall(f, rect(0, L, 2.3, 5.75), doors, RED, 0.2); slabWall(f, rect(0, L, 5.75, 11.85), up, WALL, 0.24);
  for (const h of doors) { f.glaze(h, {frame: 'dark', depth: 0.18, lights: 2, transoms: [4.0], bar: 0.05, rail: true}); f.box(h.t - 0.3, h.t + 0.3, 2.55, 3.3, 0, 0.05, RED); }
  for (let i = 0; i <= n; i += 2) f.box(Math.max(0, i * p - 0.11), Math.min(L, i * p + 0.11), 2.3, 5.6, 0, 0.16, RED);
  for (const h of up) f.glaze(h, {frame: RED, depth: 0.22, lights: 3, transoms: [8.75], bar: 0.08, rail: true});
  f.run([[0, 5.62], [1.2, 5.3], [1.3, 5.3], [1.3, 5.42], [0.6, 5.72], [0, 6.35]], 0.1, L - 0.1, TILE); for (let i = 0; i < Math.round(L / 0.34); i++) f.box(0.18 + i * 0.34, 0.28 + i * 0.34, 5.18, 5.32, 0, 1.22, RED);
  f.box(0, L, 10.4, 11.3, 0, 0.12, RED); for (let i = 0; i < 12; i++) painted(f, i * L / 12 + 0.02, (i + 1) * L / 12 - 0.02, 9.75, 10.35, 0, i % 2 ? 1 : -1);
  for (let i = 0; i < Math.round(L / 0.3); i++) f.box(0.1 + i * 0.3, 0.2 + i * 0.3, 11.3, 11.44, 0, 0.75, RED); solid(f, -0.06, L + 0.06, 11.44, 11.7, -0.3, 0.8, RED); solid(f, -0.08, L + 0.08, 11.7, 11.88, -0.3, 0.95, TILE); for (let i = 0; i < Math.round(L / 0.32); i++) roll(f, 0.16 + i * 0.32, 11.9, -0.3, 0.98, 0.08);
  // the terrace in front, with a stair rising from each side to the middle
  const d = 1.7; solid(f, 0.2, L - 0.2, -0.3, 2.2, 0.03, d, WALL); solid(f, 0.12, L - 0.12, 2.2, 2.34, 0.03, d + 0.08, BLUESTONE);
  const steps = 11, run = 0.3; for (const s of [-1, 1]) for (let i = 0; i < steps; i++) { const t0 = m + s * (0.7 + (steps - i) * run), t1 = m + s * 0.7; solid(f, Math.min(t0, t1), Math.max(t0, t1), i ? 0.2 * i : -0.3, 0.2 * (i + 1), d + 0.02, d + 0.95, BLUESTONE); }
  solid(f, m - 0.7, m + 0.7, -0.3, 2.2, d + 0.02, d + 0.95, BLUESTONE);
  for (const s of [-1, 1]) { const a = m + s * 0.75, e = m + s * (0.75 + steps * run); f.slab(turned([[a, 2.2], [a, 3.1], [e, 1.0], [e, 0]]), d + 0.97, d + 1.1, BLUESTONE); backFace(f, turned([[a, 2.2], [a, 3.1], [e, 1.0], [e, 0]]), d + 0.97, BLUESTONE); solid(f, e - 0.14, e + 0.14, -0.3, 1.3, d + 0.9, d + 1.18, BLUESTONE); solid(f, a - 0.14, a + 0.14, 2.2, 3.4, d + 0.9, d + 1.18, BLUESTONE);
    const r0 = m + s * 0.8, r1 = m + s * (m - 0.25); solid(f, Math.min(r0, r1), Math.max(r0, r1), 3.02, 3.14, d - 0.13, d, BLUESTONE); solid(f, Math.min(r0, r1), Math.max(r0, r1), 2.46, 2.86, d - 0.1, d - 0.03, BLUESTONE); for (let i = 0; i < 4; i++) { const t = r0 + (r1 - r0) * i / 3; solid(f, t - 0.09, t + 0.09, 2.34, 3.35, d - 0.17, d + 0.03, BLUESTONE); } }
  solid(f, m - 0.75, m + 0.75, 3.02, 3.14, d + 0.98, d + 1.1, BLUESTONE);
}
