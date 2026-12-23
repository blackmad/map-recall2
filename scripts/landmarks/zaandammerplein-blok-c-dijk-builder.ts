/**
 * Woonblok C of K.P.C. de Bazel's Zaandammerplein complex (1918-23, rijksmonument 526722): the curved Spaarndammerdijk wing and its corner with
 * the Uitgeeststraat (12 BAG panden). The Houtrijkstraat wing is its own model (`zaandammerplein-blok-c-builder.ts`), in the same frame.
 *
 * The wing is a row of recessed fronts between short pavilions that stand 1.5 m forward. Everywhere: a near-black foot, a ground floor striped
 * with dark courses, warm brown brick with wide white windows, staircases with small-paned windows between octagonal lights, a dark line that
 * steps round the top windows under a cream band and a deep cream cornice (folded up into a zigzag on the end fronts), and a steep tiled roof
 * with white dormers and paired chimneys.
 *
 * The dike stands about 2.7 m over the court, which is the model's ground: `S` is the pavement. The game's own ground rises to 2.3 m there, so
 * the foot and the front doors run on down to it. Positions in metres from the viewer's left of each front, read off rectified Gemeente
 * Amsterdam panoramas (CC BY 4.0): 2025_09_29_07_20_07_00612, _00617, _00624, _00630, _00636, _00638 (the dike, east to west),
 * 2025_09_29_08_29_07_00978, _00980 and _00981 (the corner). Outline and roof heights: BAG, 3DBAG LoD2.2. The court is not visible from any street.
 *
 * Native metres from the anchor, x east, z south.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, outline, rect, roof, round, type Col, type Hole, type P2} from './masonry-front-kit';

type P3 = [number, number, number];
const DIKE = 2.7, PAVEMENT = 2.35;
/** Heights over the pavement: window rows, the dark line, the cornice and the foot of the tiles. */
const ROWS: P2[] = [[0.95, 2.5], [3.95, 5.5], [6.97, 8.52], [9.93, 11.48]];
/** Middles of the octagonal lights. */
const OCTAGONS = [2.05, 5.0, 7.97, 10.65];
const STRIPED = 3.05, LINE = 11.45, LOW = 11.2, SOFFIT = 12, CORNICE = 12.47, OUT = 0.9, PITCH = 0.93;

/** One front: `w` windows [centre, width], `s` staircases, `x` octagons, `bays` canted bays, `zig` cornice peaks, `d` small dormers, `g` gateways. */
interface Wall {a: P2; e: P2; S?: number; w?: P2[]; s?: number[]; x?: number[]; bays?: number[]; zig?: number[]; d?: number[]; g?: number[]; pipes?: number[]; over?: P2}

const octagon = (t: number, y: number, k = 0): P2[] => { const w = 0.31 + k, h = 0.44 + k, c = 0.16 + k * 0.4; return [[t - w + c, y - h], [t + w - c, y - h], [t + w, y - h + c], [t + w, y + h - c], [t + w - c, y + h], [t - w + c, y + h], [t - w, y + h - c], [t - w, y - h + c]]; };

function window(f: Front, h: Hole, lights: number, o = 0, stair = false) {
  f.glaze(h, {frame: 'frame', depth: 0.18, lights, bar: 0.09}, o);
  const l = h.t - h.w / 2, r = h.t + h.w / 2;
  if (stair) for (const y of [0.25, 0.5, 0.75]) f.patch(l + 0.09, r - 0.09, h.y0 + (h.y1 - h.y0) * y - 0.02, h.y0 + (h.y1 - h.y0) * y + 0.02, o - 0.1, 'frame');
  f.box(l - 0.06, r + 0.06, h.y0 - 0.12, h.y0, o, o + 0.08, 'blue');
}

/** The dark foot and the dark courses of the ground floor, broken at `gaps`. */
function stripes(f: Front, S: number, gaps: {t0: number; t1: number; y0: number; y1: number}[], base: boolean, L = f.len) {
  const row = (y0: number, y1: number, out: number, c: Col) => {
    let s = 0; for (const g of gaps.filter(g => g.y0 < y1 && g.y1 > y0).sort((p, q) => p.t0 - q.t0)) { if (g.t0 > s + 0.03) f.box(s, g.t0, y0, y1, 0, out, c); s = Math.max(s, g.t1); }
    if (L > s + 0.03) f.box(s, L, y0, y1, 0, out, c);
  };
  if (S) row(0, PAVEMENT, 0.05, 'blue');
  row(S ? PAVEMENT : 0, S + 0.8, 0.05, 'blue');
  if (base) for (let k = 0; k < 8; k++) row(S + 1.02 + k * 0.24, S + 1.12 + k * 0.24, 0.035, 'blue');
  row(S + 2.95, S + STRIPED, 0.05, 'blue');
}

/** A canted bay from the pavement up into the cream band. */
function bay(b: BuildingTools, f: Front, t: number, S: number) {
  const plan: P2[] = [f.at(t - 1.17), f.at(t - 0.83, 0.42), f.at(t + 0.83, 0.42), f.at(t + 1.17)];
  for (let i = 1; i < 4; i++) {
    const p = new Front(b, plan[i - 1], plan[i]), L = p.len, mid = i === 2, holes: Hole[] = ROWS.map(([y0, y1]) => ({t: L / 2, w: mid ? 1.4 : L - 0.12, y0: S + y0, y1: S + y1}));
    p.wall(rect(0, L, 0, S + STRIPED), holes.slice(0, 1), 'greyBrick', 0, 0.12); p.wall(rect(0, L, S + STRIPED, S + SOFFIT + 0.05), holes.slice(1), 'brick', 0, 0.12);
    p.box(0, L, S + ROWS[3][1], S + SOFFIT, 0, 0.05, 'stone');
    for (const h of holes) { p.glaze(h, {frame: 'frame', depth: 0.12, lights: mid ? 2 : 1, bar: 0.08}); p.box(0, L, h.y0 - 0.12, h.y0, 0, 0.07, 'blue'); }
    stripes(p, S, [{t0: L / 2 - holes[0].w / 2, t1: L / 2 + holes[0].w / 2, y0: S + 0.95, y1: S + 2.5}], true);
  }
}

const slopeAt = (d: number, S: number) => S + CORNICE + (d + OUT) * PITCH;

/** A white dormer; over a staircase wider, with a small hipped roof. */
function dormer(b: BuildingTools, f: Front, t: number, S: number, stair: boolean) {
  const w = stair ? 0.68 : 0.5, y0 = slopeAt(0.1, S) - 0.05, y1 = y0 + (stair ? 1.35 : 1.15), back = (y1 - S - CORNICE) / PITCH - OUT, h: Hole = {t, w: w * 2 - (stair ? 0.24 : 0.34), y0: y0 + 0.2, y1: y1 - 0.14};
  f.wall(rect(t - w, t + w, y0, y1), [h], 'concrete', -0.1, 0.08); f.glaze(h, {frame: 'frame', depth: 0.08, lights: 2, transoms: stair ? [h.y0 + 0.34, h.y0 + 0.68] : [], bar: 0.05}, -0.1);
  for (const s of [-1, 1]) { const x = t + s * w, p: P3[] = [[x, y0, -0.1], [x, y1, -0.1], [x, y1, -back]]; f.tris(s > 0 ? [p[0], p[2], p[1]] : p, 'concrete'); }
  if (!stair) { f.box(t - w - 0.08, t + w + 0.08, y1, y1 + 0.1, -back - 0.15, 0.02, 'concrete'); return; }
  const o = w + 0.16, at = (x: number, y: number, d: number): P3 => { const [X, Z] = f.at(x, d); return [X, y, Z]; }, top = y1 + 0.62, deep = (top - S - CORNICE) / PITCH - OUT;
  f.box(t - o, t + o, y1, y1 + 0.08, -back - 0.1, 0.08, 'concrete');
  const [l, r, k, m] = [at(t - o, y1 + 0.08, 0.08), at(t + o, y1 + 0.08, 0.08), at(t, top, -0.6), at(t, top, -deep - 0.1)];
  roof(b, [l, r, k], 'red'); roof(b, [l, k, m, at(t - o, y1 + 0.08, -back - 0.15)], 'red'); roof(b, [r, k, m, at(t + o, y1 + 0.08, -back - 0.15)], 'red');
}

const ZIG_W = 1.45, ZIG_H = 0.85;
function wall(b: BuildingTools, r: Wall) {
  const S = r.S ?? DIKE, f = new Front(b, r.a, r.e), L = f.len, over = r.over ?? [0, 0], foot = S > 0 ? PAVEMENT : 0;
  const wins = (r.w ?? []).flatMap(([t, w]) => ROWS.map(([y0, y1]) => ({t, w, y0: S + y0, y1: S + y1}))), octs = (r.x ?? []).flatMap(t => OCTAGONS.map(y => [t, S + y] as P2));
  const doors: Hole[] = (r.s ?? []).map(t => ({t, w: 1.16, y0: foot, y1: S + 2.55})), strips: Hole[] = (r.s ?? []).map(t => ({t, w: 1.5, y0: S + STRIPED + 0.15, y1: S + SOFFIT - 0.02}));
  const arches = (r.g ?? []).map(t => round(t, 1.45, foot, S + 2.42));
  const low = (y: number) => y < S + STRIPED, holes = (lower: boolean) => [...wins.filter(h => low(h.y0) === lower).map(h => outline(h)), ...octs.filter(p => low(p[1]) === lower).map(p => octagon(...p))];
  // striped ground floor, brick above, in one plane
  const lower = [...holes(true), ...doors.map(h => outline(h)), ...arches.map(h => outline(h))], upper = [...holes(false), ...strips.map(h => outline(h))];
  f.face(rect(0, L, 0, S + STRIPED), lower, 0, 'greyBrick'); f.face(rect(0, L, S + STRIPED, S + SOFFIT + 0.05), upper, 0, 'brick');
  for (const h of lower) f.rim(h, -0.3, 0, 'greyBrick', true); for (const h of upper) f.rim(h, -0.24, 0, 'brick', true);
  for (const h of wins) window(f, h, h.w > 1.9 ? 3 : h.w > 1.3 ? 2 : 1);
  for (const p of octs) { f.face(octagon(p[0], p[1], -0.05), [], -0.2, 'glass'); f.slab(octagon(p[0], p[1], 0.07), 0, 0.05, 'frame', [octagon(p[0], p[1], -0.05)]); f.rim(octagon(p[0], p[1], -0.05), -0.2, 0, 'frame', true); }
  for (const [i, t] of (r.s ?? []).entries()) {
    const up = ROWS.slice(1).map(([y0, y1]) => ({t, w: 1.12, y0: S + y0 + 0.1, y1: S + y1 - 0.02}));
    f.wall(outline(strips[i]), up, 'brick', -0.1, 0.18); for (const h of up) window(f, h, 2, -0.1, true);
    // front door: white frame, top light, dark leaf with a small pane
    const h = doors[i], z = -0.3, l = t - 0.58, e = t + 0.58, top = rect(l + 0.1, e - 0.1, S + 2.16, h.y1 - 0.09), leaf = rect(l + 0.1, e - 0.1, foot + 0.12, S + 2.06), pane = rect(t - 0.22, t + 0.22, S + 1.2, S + 1.75);
    f.face(outline(h), [top, leaf], z + 0.06, 'frame'); f.face(top, [], z, 'glass'); f.slab(leaf, z - 0.02, z + 0.02, 'green', [pane]); f.face(pane, [], z - 0.02, 'glass');
    f.box(l, e, foot, foot + 0.12, z, 0.16, 'concrete'); if (!foot) f.patch(l, e, 0, 0.1, 0, 'greyBrick'); // the wall's foot behind the doorstep
    f.box(l - 0.12, e + 0.12, h.y1, h.y1 + 0.34, 0, 0.05, 'blue');
    dormer(b, f, t, S, true);
  }
  for (const h of arches) { f.rim(outline(h), -1.6, -0.3, 'greyBrick', true); f.face(outline(h), [], -1.6, 'blue'); f.hood(h, 'blue', 0.3, 0.05); for (let k = -3; k <= 3; k++) f.box(h.t + k * 0.2 - 0.02, h.t + k * 0.2 + 0.02, foot, S + 1.9, -0.5, -0.46, 'bronze'); f.box(h.t - 0.72, h.t + 0.72, S + 1.75, S + 1.83, -0.5, -0.45, 'bronze'); }
  const bays = r.bays ?? []; for (const t of bays) bay(b, f, t, S);
  const gaps = [...wins, ...doors, ...arches].map(h => ({t0: h.t - h.w / 2, t1: h.t + h.w / 2, y0: h.y0, y1: h.y1}));
  stripes(f, S, [...gaps, ...octs.map(([t, y]) => ({t0: t - 0.45, t1: t + 0.45, y0: y - 0.55, y1: y + 0.55})), ...bays.map(t => ({t0: t - 1.17, t1: t + 1.17, y0: 0, y1: 99}))], true);
  // the cream band, let down beside every top window, over a dark line that follows it
  const heads = [...(r.w ?? []).map(([t, w]) => [t - w / 2, t + w / 2]), ...(r.s ?? []).map(t => [t - 0.75, t + 0.75]), ...bays.map(t => [t - 1.17, t + 1.17])].sort((p, q) => p[0] - q[0]);
  const y = (v: number) => S + v, dark = (t0: number, t1: number, v0: number, v1: number) => { if (t1 - t0 > 0.02) f.box(t0, t1, y(v0), y(v1), 0, 0.07, 'blue'); };
  let at = 0;
  const field = (t0: number, t1: number, v: number) => { if (t1 - t0 > 0.02) f.box(t0, t1, y(v), y(SOFFIT), 0, 0.045, 'stone'); };
  for (const [p, q] of heads) {
    const a = Math.max(at, p - 0.34), c = Math.min(L, q + 0.34);
    field(at, a, LINE); dark(at, a, LINE - 0.08, LINE); field(a, p, LOW); dark(a, p, LOW - 0.08, LOW); dark(a - 0.04, a + 0.04, LOW, LINE);
    if (!bays.some(t => Math.abs(t - (p + q) / 2) < 0.1)) field(p, q, ROWS[3][1] + 0.02);
    field(q, c, LOW); dark(q, c, LOW - 0.08, LOW); dark(c - 0.04, c + 0.04, LOW, LINE); at = c;
  }
  field(at, L, LINE); dark(at, L, LINE - 0.08, LINE);
  // the cornice, folded up over the peaks
  const zig = r.zig ?? [], cut: number[] = [-over[0], ...zig.flatMap(t => [t - ZIG_W, t + ZIG_W]), L + over[1]];
  for (let i = 0; i < cut.length; i += 2) { f.box(cut[i], cut[i + 1], y(SOFFIT), y(12.3), -0.2, OUT - 0.08, 'stone'); f.box(cut[i], cut[i + 1], y(12.3), y(CORNICE), -0.2, OUT, 'stone'); }
  for (const t of zig) {
    f.face([[t - ZIG_W, y(SOFFIT)], [t + ZIG_W, y(SOFFIT)], [t, y(SOFFIT) + ZIG_H + 0.1]], [], 0.045, 'stone');
    for (const s of [-1, 1]) {
      const ring = (d0: number, d1: number): P2[] => { const g: P2[] = [[t + s * ZIG_W, y(d0)], [t, y(d0) + ZIG_H], [t, y(d1) + ZIG_H], [t + s * ZIG_W, y(d1)]]; return s < 0 ? g : [...g].reverse(); };
      f.prism(ring(SOFFIT, 12.3), -0.1, OUT - 0.08, 'stone'); f.prism(ring(12.3, CORNICE), -0.1, OUT, 'stone');
      const p3 = (x: number, v: number, d: number): P3 => { const [X, Z] = f.at(x, d); return [X, v, Z]; };
      roof(b, [p3(t + s * ZIG_W, y(CORNICE) + 0.07, OUT), p3(t, y(CORNICE) + ZIG_H + 0.07, OUT), p3(t, y(CORNICE) + ZIG_H + 0.07, OUT - ZIG_H / PITCH - 0.1)], 'red');
    }
  }
  for (const t of r.d ?? []) dormer(b, f, t, S, false);
  for (const t of r.pipes ?? []) f.column(t, 0.12, 0.3, y(SOFFIT), 0.05, 'bronze', 6);
}

/** A tiled sheet over a ring of [t, o] points, facing up (or `down`). */
function sheet(b: BuildingTools, f: Front, ring: P2[], y: (p: P2) => number, down = false) {
  const p: P3[] = T.ShapeUtils.triangulateShape(ring.map(q => new T.Vector2(...q)), []).flatMap(k => { const [u, v, w] = k.map(i => [ring[i][0], y(ring[i]), ring[i][1]] as P3), up = (v[2] - u[2]) * (w[0] - u[0]) - (v[0] - u[0]) * (w[2] - u[2]) > 0; return up !== down ? [u, v, w] : [u, w, v]; });
  f.tris(p, down ? 'stone' : 'red');
}

/** A steep roof on a front line: `depth` to the court wall; ends hipped, cut off flat, or run on `n` metres under the next roof. */
function hipped(b: BuildingTools, a: P2, e: P2, depth: number, ends: ['hip' | 'wall' | number, 'hip' | 'wall' | number], S = DIKE, zig: number[] = []) {
  const f = new Front(b, a, e), L = f.len, y0 = S + CORNICE + 0.03, back = depth + 0.5, run = (back + OUT) / 2, mid = OUT - run;
  const lo = ends[0] === 'hip' ? -OUT : ends[0] === 'wall' ? 0 : -ends[0], hi = ends[1] === 'hip' ? L + OUT : ends[1] === 'wall' ? L : L + ends[1];
  let r0 = ends[0] === 'hip' ? lo + run : lo, r1 = ends[1] === 'hip' ? hi - run : hi, h = run * PITCH;
  if (r1 < r0) { const m = (r0 + r1) / 2; h = (m - lo) * PITCH; r0 = r1 = m; }
  const p = (t: number, y: number, o: number): P3 => { const [x, z] = f.at(t, o); return [x, y, z]; }, k0 = p(r0, y0 + h, mid), k1 = p(r1, y0 + h, mid), c = [p(lo, y0, OUT), p(hi, y0, OUT), p(hi, y0, -back), p(lo, y0, -back)];
  const same = r1 - r0 < 0.01;
  // the front slope and the floor under it are notched where the cornice folds up
  const eave: P2[] = [[lo, OUT], ...zig.flatMap(t => [[t - ZIG_W, OUT], [t, OUT - ZIG_H / PITCH], [t + ZIG_W, OUT]] as P2[]), [hi, OUT]], slope = [...eave, ...(same ? [[r0, mid]] : [[r1, mid], [r0, mid]]) as P2[]];
  sheet(b, f, slope, ([, o]) => y0 + (OUT - o) * h / run); sheet(b, f, [...eave, [hi, -back], [lo, -back]], () => y0, true);
  roof(b, same ? [c[2], c[3], k0] : [c[2], c[3], k0, k1], 'red');
  if (ends[0] === 'hip') roof(b, [c[3], c[0], k0], 'red'); if (ends[1] === 'hip') roof(b, [c[1], c[2], k1], 'red');
  // closed below and at its open ends, so no light shows through
  if (typeof ends[0] === 'number') f.tris([[lo, y0, -back], [lo, y0, OUT], [r0, y0 + h, mid]], 'red'); if (typeof ends[1] === 'number') f.tris([[hi, y0, OUT], [hi, y0, -back], [r1, y0 + h, mid]], 'red');
  return {ridge: y0 + h, mid};
}
/** The end wall of a roof: brick up to the tiles, `t` along the front. */
function gable(b: BuildingTools, a: P2, e: P2, depth: number, last: boolean, S: number) {
  const f = new Front(b, a, e), t = last ? f.len : 0, y0 = S + CORNICE, back = depth + 0.5, run = (back + OUT) / 2, p = f.at(t, 0), q = f.at(t, -depth), foot = OUT * PITCH, bk = 0.5 * PITCH;
  const g = last ? new Front(b, p, q) : new Front(b, q, p), base = S + SOFFIT + 0.05, prof: P2[] = [[0, base], [depth, base], [depth, y0 + bk], [run - OUT, y0 + run * PITCH], [0, y0 + foot]];
  g.face(last ? prof : prof.map(([u, v]) => [depth - u, v] as P2).reverse(), [], 0, 'brick');
}
/** Chimneys on the ridge: one, or a pair joined by a low wall with pots. */
function chimneys(b: BuildingTools, a: P2, e: P2, ridge: {ridge: number; mid: number}, single: number[], pairs: P2[]) {
  const f = new Front(b, a, e), {ridge: y, mid} = ridge;
  const stack = (t: number, w: number, o0: number, o1: number, top: number) => { f.box(t - w / 2, t + w / 2, y - 1.6, top, o0, o1, 'brick'); f.box(t - w / 2 - 0.06, t + w / 2 + 0.06, top, top + 0.1, o0 - 0.06, o1 + 0.06, 'blue'); };
  for (const t of single) stack(t, 0.85, mid - 0.4, mid + 0.4, y + 0.95);
  for (const [p, q] of pairs) {
    stack(p, 0.62, mid - 0.3, mid + 1.3, y + 1.35); stack(q, 0.62, mid - 0.3, mid + 1.3, y + 1.35); f.box(p, q, y - 1, y + 0.55, mid + 0.1, mid + 0.5, 'brick');
    for (let k = 1; k < 5; k++) f.column(p + (q - p) * k / 5, mid + 0.3, y + 0.55, y + 0.85, 0.08, 'blue', 6);
  }
}

const P: Record<string, P2> = {
  e0: [53.84, 12.22], e1: [42.9, -1.2], d0: [41.8, -0.3], d1: [29.6, -15.4], q0: [30.5, -16.6], q1: [23.4, -22.2], c0: [22.4, -21.0], c1: [2.0, -31.1], p0: [2.4, -32.7], p1: [-6.3, -34.9],
  b0: [-6.8, -33.4], b1: [-26.2, -34.1], a0: [-26.2, -35.6], a1: [-51.44, -36.47], k0: [-51.55, -33.96], k1: [-54.93, -30.78], w0: [-57.43, -30.88], w1: [-57.74, -23.02], v1: [-57.28, -10.33],
};
/** Court walls from the Uitgeeststraat round to the east end; the first five stand by the lower house. */
const COURT_LOW: P2[] = [[-49.2, -10.18], [-49.12, -11.69], [-48.16, -14.38], [-48.0, -18.5], [-49.68, -22.84]];
const COURT: P2[] = [[-49.68, -22.84], [-49.4, -25.3], [-46.15, -28.17], [-44, -27.2], [-27.05, -26.6], [-24.3, -25.3], [-11.1, -24.7], [-4.4, -24.7], [1.5, -21.6], [12.4, -16.0], [17.1, -13.6], [23.9, -9.6], [27.5, -3.6], [33.2, 3.4], [38.8, 7.4], [47.0, 17.9]];

export function buildZaandammerpleinDijk(b: BuildingTools) {
  const o: P2 = [0.9, 0.9];
  const walls: Wall[] = [
    {a: P.e0, e: P.e1, w: [[1.95, 2.25], [10.95, 2.25], [15.15, 2.25]], s: [6.45], x: [4.8, 8.1], zig: [1.8, 10.98], d: [1.1, 2.55, 10.2, 11.7, 14.1], pipes: [3.85, 13.05], over: [0, 0.9]},
    {a: P.e1, e: P.d0}, {a: P.d0, e: P.d1, s: [2.6, 15.45], x: [1.0, 4.1, 13.85, 17.05], bays: [6.8, 11.1], d: [6.1, 7.55, 10.35, 11.8], pipes: [0.4, 19.2]}, {a: P.d1, e: P.q0},
    {a: P.q0, e: P.q1, w: [[2.35, 2.15], [6.45, 2.05]], d: [2.9, 5.6], over: o},
    {a: P.q1, e: P.c0}, {a: P.c0, e: P.c1, s: [3.9, 18.9], x: [2.2, 5.5, 17.3, 20.55], bays: [8.35, 14.5], d: [7.75, 9.2, 13.55, 15.0], g: [11.45], pipes: [22.5]}, {a: P.c1, e: P.p0},
    {a: P.p0, e: P.p1, w: [[2.15, 2.1], [6.35, 2.2]], d: [3.1, 5.7], over: o},
    {a: P.p1, e: P.b0}, {a: P.b0, e: P.b1, s: [3.95, 16.65], x: [2.35, 5.55, 15.1, 18.25], bays: [8.35, 12.55], d: [7.65, 9.05, 11.55, 12.95], pipes: [0.2, 18.85]}, {a: P.b1, e: P.a0},
    {a: P.a0, e: P.a1, w: [[2.5, 2.25], [6.62, 2.25], [15.55, 2.25], [19.0, 1.5], [22.65, 2.25]], s: [11.15], x: [9.5, 12.75], zig: [6.6, 15.65], d: [2.9, 5.9, 7.4, 14.9, 16.35, 18.95, 22.4], pipes: [4.55, 13.7, 17.5], over: o},
    {a: P.a1, e: P.k0, w: [[1.3, 0.95]]}, {a: P.k0, e: P.k1, s: [2.35], x: [0.75, 3.95], pipes: [0.15, 4.5]}, {a: P.k1, e: P.w0, w: [[1.15, 0.95]], over: [0, 0.9]},
    {a: P.w0, e: P.w1, w: [[1.85, 2.2], [5.8, 1.5]], d: [2.4, 5.4], over: [0.9, 0]},
    {a: P.w1, e: P.v1, S: 0, w: [[2.0, 1.5], [10.6, 2.2]], s: [6.15], x: [4.4, 7.9], pipes: [12.4]},
  ];
  for (const w of walls) wall(b, w);

  chimneys(b, P.e0, P.e1, hipped(b, P.e0, P.e1, 8.6, ['wall', 'hip'], DIKE, [1.8, 10.98]), [0.9, 12.4], [[5.35, 7.6]]);
  chimneys(b, P.d0, P.d1, hipped(b, P.d0, P.d1, 9, [4.5, 5]), [9.3], [[1.6, 3.7], [13.8, 16.1]]);
  chimneys(b, P.q0, P.q1, hipped(b, P.q0, P.q1, 10.3, ['hip', 'hip']), [4.5], []);
  chimneys(b, P.c0, P.c1, hipped(b, P.c0, P.c1, 8.9, [5, 5]), [11.4], [[3.4, 5.7], [16.8, 19.0]]);
  chimneys(b, P.p0, P.p1, hipped(b, P.p0, P.p1, 10.2, ['hip', 'hip']), [5.2], []);
  chimneys(b, P.b0, P.b1, hipped(b, P.b0, P.b1, 8.7, [5, 5]), [10.4], [[2.9, 5.1], [15.6, 17.8]]);
  chimneys(b, P.a0, P.a1, hipped(b, P.a0, P.a1, 9, ['hip', 'hip'], DIKE, [6.6, 15.65]), [5.7, 16.9, 20.0], [[10.1, 12.3]]);
  hipped(b, P.k0, P.k1, 8, [2.5, 2.5]); hipped(b, P.w0, P.w1, 7.9, ['hip', 'wall']); chimneys(b, P.w1, P.v1, hipped(b, P.w1, P.v1, 8.2, ['wall', 'wall'], 0), [2.2], [[5.2, 7.2]]);
  gable(b, P.e0, P.e1, 8.6, false, DIKE); gable(b, P.w0, P.w1, 7.9, true, DIKE); gable(b, P.w1, P.v1, 8.2, true, 0);

  // party walls to the eaves, and an attic floor that closes each part under its roof
  for (const [p, q, S] of [[COURT[COURT.length - 1], P.e0, DIKE], [P.w1, COURT[0], DIKE], [P.v1, COURT_LOW[0], 0]] as const) { const f = new Front(b, p, q); f.face(rect(0, f.len, 0, S + SOFFIT + 0.05), [], 0, 'brick'); }
  const attic = (ring: P2[], S: number) => new Front(b, [0, 0], [1, 0]).put(new T.ShapeGeometry(new T.Shape(ring.map(([x, z]) => new T.Vector2(x, -z)))).rotateX(-Math.PI / 2).translate(0, S + SOFFIT + 0.05, 0), 'brick');
  attic([P.e0, P.e1, P.d0, P.d1, P.q0, P.q1, P.c0, P.c1, P.p0, P.p1, P.b0, P.b1, P.a0, P.a1, P.k0, P.k1, P.w0, P.w1, ...COURT], DIKE); attic([P.w1, P.v1, ...COURT_LOW], 0);

  // the court: a storey more under the dike houses, a plain rhythm of windows
  for (const [line, S] of [[COURT_LOW, 0], [COURT, DIKE]] as const) line.slice(1).forEach((q, i) => {
    const f = new Front(b, line[i], q), L = f.len, n = L > 2.6 ? Math.max(1, Math.round(L / 3.4)) : 0, rows: P2[] = [...(S ? [[0.9, 2.4] as P2] : []), ...ROWS.map(([p, r]) => [p + S, r + S] as P2)];
    const holes: Hole[] = Array.from({length: n}, (_, k) => rows.map(([y0, y1]) => ({t: (k + 0.5) * L / n, w: 1.7, y0, y1}))).flat();
    f.wall(rect(0, L, 0, S + SOFFIT + 0.05), holes, 'brick', 0, 0.18); for (const h of holes) f.glaze(h, {frame: 'frame', depth: 0.18, lights: 2, bar: 0.08});
    f.box(-0.2, L + 0.2, S + 12.1, S + CORNICE, -0.2, 0.5, 'stone');
  });
}
