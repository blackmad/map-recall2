/**
 * Zevenlandenhuizen, Roemer Visscherstraat 20-30a (Tjeerd Kuipers, 1894): seven neighbouring houses, each in the style of one country.
 * From left to right as seen from the street: England 30a, the Netherlands 30, Russia 28, Italy 26, Spain 24, France 22, Germany 20.
 *
 * Every front is one or more walls with its openings really cut in. Plans follow the seven BAG outlines, roofs follow 3DBAG LoD2.2.
 * Fronts were measured on rectified Gemeente Amsterdam panoramas (CC BY 4.0), one plane per house: 2019-12-09
 * TMX7316010203-001501_pano_0000_000021 to _000029, 2023-01-10 TMX7316010203-002921_pano_0006_000022 to _000030, 2024-12-11
 * b_20241211_0838_Track06_Sphere_00021 to _00028 and 2025-07-31 recording_2025-07-31_08-46-40_00549 to _00557. The backs are not
 * visible from any public place; their windows are inferred.
 *
 * Row frame: u along the row toward Germany (the viewer's right), v out toward the street. Each house reads its own crop: x metres
 * from the crop's left edge, Y(m) turns a height read on the crop into metres above the pavement (the crops read 5 % short of 3DBAG).
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, outline, rect, roof, round, strokeLetters, type Col, type Hole, type P2} from './masonry-front-kit';

const DX = 0.914, DZ = -0.407, NX = 0.407, NZ = 0.914, BACK = -9.25;
type P3 = [number, number, number];
type Ring = P2[];

// --- opening shapes: counter-clockwise rings from the lower left ---------------------------------------------------------------------------
/** Two arcs meeting in a point. */
const pointed = (t: number, w: number, y0: number, spring: number, apex: number, n = 5): Ring => {
  const h = w / 2, side = Array.from({length: n}, (_, k) => { const s = k / n; return [h * Math.cos(s * Math.PI / 2) ** 0.8, spring + (apex - spring) * Math.sin(s * Math.PI / 2) * 0.94] as P2; });
  return [[t - h, y0], [t + h, y0], ...side.map(([x, y]) => [t + x, y] as P2), [t, apex], ...side.reverse().map(([x, y]) => [t - x, y] as P2)];
};
/** Round shoulders drawn up into a point. */
const ogee = (t: number, w: number, y0: number, spring: number, apex: number): Ring => {
  const h = w / 2, H = apex - spring, side: P2[] = [[h, 0], [h * 0.95, H * 0.25], [h * 0.78, H * 0.48], [h * 0.5, H * 0.65], [h * 0.22, H * 0.78]];
  return [[t - h, y0], [t + h, y0], ...side.map(([x, y]) => [t + x, spring + y] as P2), [t, apex], ...side.reverse().map(([x, y]) => [t - x, spring + y] as P2)];
};
/** Straight jambs under a circle wider than they are. */
const horseshoe = (t: number, w: number, y0: number, yc: number, r: number, n = 14): Ring => {
  const a = Math.asin(Math.min(1, w / 2 / r)), pts = Array.from({length: n + 1}, (_, k) => { const g = -Math.PI / 2 + a + (2 * Math.PI - 2 * a) * k / n; return [t + r * Math.cos(g), yc + r * Math.sin(g)] as P2; });
  return [[t - w / 2, y0], [t + w / 2, y0], ...pts];
};
/** The ring moved inward by g. */
const inset = (r: Ring, g: number): Ring => r.map((p, i) => {
  const a = r[(i + r.length - 1) % r.length], c = r[(i + 1) % r.length], n = (u: P2, v: P2): P2 => { const l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1; return [-(v[1] - u[1]) / l, (v[0] - u[0]) / l]; };
  const m = n(a, p), q = n(p, c), k = Math.max(0.35, 1 + m[0] * q[0] + m[1] * q[1]);
  return [p[0] + g * (m[0] + q[0]) / k, p[1] + g * (m[1] + q[1]) / k];
});
/** Where a ring is crossed by the line x = v (axis 0) or y = v (axis 1). */
const span = (r: Ring, axis: 0 | 1, v: number): P2 | null => {
  const c: number[] = [];
  r.forEach((p, i) => { const q = r[(i + 1) % r.length]; if ((p[axis] > v) !== (q[axis] > v)) c.push(p[1 - axis] + (q[1 - axis] - p[1 - axis]) * (v - p[axis]) / (q[axis] - p[axis])); });
  return c.length ? [Math.min(...c), Math.max(...c)] : null;
};
const box2 = (r: Ring) => ({x0: Math.min(...r.map(p => p[0])), x1: Math.max(...r.map(p => p[0])), y0: Math.min(...r.map(p => p[1])), y1: Math.max(...r.map(p => p[1]))});

interface Sash {frame?: Col; edge?: number; bar?: number; mull?: number[]; bars?: number[]; depth?: number; glass?: Col; o?: number}

export function buildZevenlandenhuizen(_w: number, _d: number, b: BuildingTools) {
  const P = (u: number, v: number): P2 => [u * DX + v * NX, u * DZ + v * NZ];
  const front = (u0: number, v0: number, u1: number, v1: number) => new Front(b, P(u0, v0), P(u1, v1));
  const sheet = (pts: P3[], c: Col) => roof(b, pts.map(([u, y, v]) => { const [x, z] = P(u, v); return [x, y, z] as P3; }), c);

  /** A wall with rings cut through it. */
  const wall = (f: Front, ring: Ring, holes: Ring[], c: Col, o = 0, depth = 0.24) => { f.face(ring, holes, o, c); for (const h of holes) f.rim(h, o - depth, o, c, true); };
  /** Frame, glass, upright mullions at `mull` (offsets from the middle) and bars at heights `bars`. */
  const sash = (f: Front, r: Ring, s: Sash = {}) => {
    const {frame = 'frame', edge = 0.09, bar = 0.07, mull = [], bars = [], depth = 0.24, glass = 'glass', o = 0} = s, i = inset(r, edge), {x0, x1} = box2(r), m = (x0 + x1) / 2, z = o - depth;
    f.face(r, [i], z + 0.1, frame); f.rim(i, z, z + 0.1, frame, true); f.face(i, [], z, glass);
    for (const d of mull) { const y = span(i, 0, m + d); if (y) f.patch(m + d - bar / 2, m + d + bar / 2, y[0], y[1] - 0.01, z + 0.06, frame); }
    for (const y of bars) { const t = span(i, 1, y); if (t) f.patch(t[0], t[1], y - bar / 2, y + bar / 2, z + 0.07, frame); }
  };
  /** A band round a ring, `w` wide and `out` proud; open along the ring's foot. */
  const surround = (f: Front, r: Ring, w: number, out: number, c: Col, o = 0) => {
    const foot = box2(r).y0, g = inset(r, -w).map(([t, y], i) => [t, i < 2 ? foot : y] as P2), strip: Ring = [r[1], g[1], ...g.slice(2), g[0], r[0], ...r.slice(2).reverse()];
    f.face(strip, [], o + out, c); f.rim(strip, o, o + out, c, false, (p, q) => Math.abs(p[1] - foot) < 1e-6 && Math.abs(q[1] - foot) < 1e-6);
  };
  /** Wedges of a round arch, alternating colours. */
  const fan = (f: Front, t: number, yc: number, r0: number, r1: number, a0: number, a1: number, n: number, ca: Col, cb: Col, out: number) => {
    for (let k = 0; k < n; k++) { const g = a0 + (a1 - a0) * k / n, h = a0 + (a1 - a0) * (k + 1) / n, q = (a: number, r: number): P2 => [t + r * Math.cos(a), yc + r * Math.sin(a)]; const ring = [q(g, r0), q(g, r1), q(h, r1), q(h, r0)]; f.face(ring, [], out, k % 2 ? cb : ca); f.quad([...q(g, r1), 0] as P3, [...q(h, r1), 0] as P3, [...q(h, r1), out] as P3, [...q(g, r1), out] as P3, k % 2 ? cb : ca); }
  };
  /** One flat wall in horizontal stripes of two colours: `pitch` from stripe to stripe, the coloured one `th` high. Rings stay open. */
  const striped = (f: Front, t0: number, t1: number, y0: number, y1: number, rings: Ring[], base: Col, stripe: Col, pitch: number, th: number, from = y0) => {
    const ys = new Set([y0, y1]), edge: number[] = [];
    for (let y = from; y < y1; y += pitch) for (const e of [y, y + th]) if (e > y0 && e < y1) { ys.add(e); edge.push(e); }
    for (const r of rings) for (const p of r) if (p[1] > y0 && p[1] < y1) ys.add(p[1]);
    const lv = [...ys].sort((a, c) => a - c).filter((y, i, a) => !i || y - a[i - 1] > 1e-4), by: Record<string, P3[]> = {[base]: [], [stripe]: []};
    for (let i = 1; i < lv.length; i++) {
      const a = lv[i - 1], c = lv[i], m = (a + c) / 2, k = ((m - from) % pitch + pitch) % pitch, col = m >= from && k < th ? stripe : base;
      const cuts = rings.map(r => [span(r, 1, a + 1e-5), span(r, 1, c - 1e-5)] as const).filter((s): s is readonly [P2, P2] => !!s[0] && !!s[1]).sort((p, q) => p[0][0] - q[0][0]);
      let l: P2 = [t0, t0];
      for (const [lo, hi] of [...cuts, [[t1, t1], [t1, t1]] as [P2, P2]]) { by[col].push([l[0], a, 0], [lo[0], a, 0], [hi[0], c, 0], [l[0], a, 0], [hi[0], c, 0], [l[1], c, 0]); l = [lo[1], hi[1]]; }
    }
    f.tris(by[base], base); f.tris(by[stripe], stripe); for (const r of rings) f.rim(r, -0.24, 0, base, true);
  };
  /** Stucco laid as long blocks with a groove between the courses. */
  const courses = (f: Front, t0: number, t1: number, y0: number, y1: number, pitch: number, c: Col, out = 0.05) => { const n = Math.max(1, Math.round((y1 - y0) / pitch)), p = (y1 - y0) / n; for (let i = 0; i < n; i++) f.box(t0, t1, y0 + i * p + 0.035, y0 + (i + 1) * p - 0.035, 0, out, c); };
  /** Iron or timber railing between two points in front of a wall: rails and uprights. */
  const rail = (f: Front, p: P2, q: P2, y0: number, y1: number, n: number, c: Col, w = 0.035) => {
    const r = new Front(b, f.at(p[0], p[1]), f.at(q[0], q[1])); r.box(0, r.len, y1 - 0.06, y1, -0.03, 0.03, c); r.box(0, r.len, y0, y0 + 0.05, -0.03, 0.03, c);
    r.quad([r.len, y1 - 0.06, -0.03], [0, y1 - 0.06, -0.03], [0, y1, -0.03], [r.len, y1, -0.03], c);
    for (let k = 0; k <= n; k++) { const t = w / 2 + (r.len - w) * k / n; r.quad([t - w / 2, y0, 0.012], [t + w / 2, y0, 0.012], [t + w / 2, y1 - 0.03, 0.012], [t - w / 2, y1 - 0.03, 0.012], c); r.quad([t + w / 2, y0, -0.012], [t - w / 2, y0, -0.012], [t - w / 2, y1 - 0.03, -0.012], [t + w / 2, y1 - 0.03, -0.012], c); }
  };
  /** The hidden body of a house: party walls, back wall with its (inferred) windows. */
  const body = (u0: number, u1: number, vf: number, y: number, side: Col, back: Col, vr = vf) => {
    front(u0, BACK, u0, vf).face(rect(0, vf - BACK, 0, y), [], 0, side); front(u1, vr, u1, BACK).face(rect(0, vr - BACK, 0, y), [], 0, side);
    const f = front(u1, BACK, u0, BACK), W = u1 - u0, holes: Ring[] = [];
    for (const h of [0.9, 4.2, 7.5, 10.6]) if (h + 2.4 < y) for (const k of [0.25, 0.75]) holes.push(rect(W * k - 0.6, W * k + 0.6, h, h + 2.1));
    wall(f, rect(0, W, 0, y), holes, back); holes.forEach(h => sash(f, h, {mull: [0], bars: [h[0][1] + 1.4]}));
  };
  const plate = (u0: number, u1: number, v0: number, v1: number, y: number, c: Col = 'slate') => sheet([[u0, y, v0], [u1, y, v0], [u1, y, v1], [u0, y, v1]], c);
  /** Soffit: a sheet seen from below. */
  const under = (f: Front, t0: number, t1: number, o0: number, o1: number, y: number, c: Col) => f.quad([t0, y, o0], [t1, y, o0], [t1, y, o1], [t0, y, o1], c);
  /** Chimney stack standing on a roof. */
  const stack = (u: number, v: number, w: number, d: number, y0: number, y1: number, c: Col, cap: Col) => {
    const s = (g: number, lo: number, hi: number, col: Col) => { const [a, e, h, k] = [[u - w / 2 - g, v + d / 2 + g], [u + w / 2 + g, v + d / 2 + g], [u + w / 2 + g, v - d / 2 - g], [u - w / 2 - g, v - d / 2 - g]] as P2[]; for (const [p, q] of [[a, e], [e, h], [h, k], [k, a]]) { const f = front(...p, ...q); f.face(rect(0, f.len, lo, hi), [], 0, col); } plate(u - w / 2 - g, u + w / 2 + g, v - d / 2 - g, v + d / 2 + g, hi, col); };
    s(0, y0, y1, c); s(0.08, y1, y1 + 0.2, cap); const f = front(u - 1, v, u + 1, v); under(f, 1 - w / 2 - 0.08, 1 + w / 2 + 0.08, -d / 2 - 0.08, d / 2 + 0.08, y1, cap);
  };
  const turned = (f: Front, t: number, o: number, y: number, pts: P2[], c: Col, seg = 10) => f.put(new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), seg).translate(t, y, o), c);
  const scale = (g: number) => (m: number) => (m - g) * 1.05;

  england(); netherlands(); russia(); italy(); spain(); france(); germany();

  // ================= 30a ENGLAND: red brick, grey-brick bay with battlements, half-timbered gable ===========================================
  function england() {
    const U = -23.76, W = 5.95, V = 6.4, Y = scale(0.55), f = front(U, V, U + W, V), C = 3.02, top = Y(11.9), S: Col = 'stone';
    const low = outline(round(1.03, 1.24, Y(1.4), Y(3.05))), shop = rect(2.25, 3.8, Y(1.4), Y(2.72)), door = outline(round(5.08, 1.12, Y(0.95), Y(3.05)));
    const up = [2.1, 3.95].map(t => rect(t - 0.64, t + 0.64, Y(8.75), Y(10.42)));
    wall(f, rect(0, W, 0, Y(3.5)), [low, shop, door], 'greyBrick'); wall(f, rect(0, W, Y(3.5), top), up, 'red');
    f.box(0, 4.45, 0, Y(1.36), 0, 0.09, 'copper'); f.box(5.7, W, 0, Y(1.36), 0, 0.09, 'copper'); f.box(4.45, 5.7, 0, Y(0.93), 0, 0.3, 'copper');
    sash(f, low, {bars: [Y(2.42)], edge: 0.12}); surround(f, low, 0.09, 0.06, S); sash(f, shop, {edge: 0.12}); f.box(2.15, 3.9, Y(2.74), Y(2.95), 0, 0.08, S);
    f.face(door, [rect(4.72, 5.44, Y(1.95), Y(2.5))], -0.14, 'frame'); f.rim(rect(4.72, 5.44, Y(1.95), Y(2.5)), -0.24, -0.14, 'frame', true); f.patch(4.72, 5.44, Y(1.95), Y(2.5), -0.24, 'glass');
    for (const k of [1, 2, 3]) f.patch(4.72 + k * 0.18 - 0.02, 4.72 + k * 0.18 + 0.02, Y(1.95), Y(2.5), -0.18, 'frame'); f.patch(4.72, 5.44, Y(2.21), Y(2.25), -0.17, 'frame');
    f.face(outline(round(5.08, 0.76, Y(2.58), Y(2.92))), [], -0.08, 'glass'); surround(f, door, 0.1, 0.06, S);
    // swept dark hoods that rise beside the bay
    for (const s of [-1, 1]) { const x = (d: number) => C + s * d, line: P2[] = [[2.95, 3.3], [2.4, 3.36], [2.15, 3.55], [2.0, 3.95], [1.94, 4.35]]; for (let i = 1; i < line.length; i++) { const [p, q] = [line[i - 1], line[i]], r: Ring = [[x(p[0]), Y(p[1])], [x(q[0]), Y(q[1])], [x(q[0]) - s * 0.0, Y(q[1]) + 0.13], [x(p[0]), Y(p[1]) + 0.13]]; if (i === line.length - 1) { r[2] = [x(q[0] - 0.1), Y(q[1])]; r[3] = [x(p[0] - 0.1), Y(p[1]) + 0.1]; } f.slab(s < 0 ? r : [...r].reverse(), 0, 0.14, 'copper'); } turned(f, x(1.95), 0.12, Y(4.3), [[0.001, 0.5], [0.09, 0.4], [0.05, 0.3], [0.11, 0.18], [0.07, 0]], 'copper', 6); }
    // canted bay on its white corbel
    const pr = 0.78, half = 1.82, in1 = 1.12, a = f.at(C - half, 0), e = f.at(C - in1, pr), g = f.at(C + in1, pr), h = f.at(C + half, 0), sides = [new Front(b, a, e), new Front(b, e, g), new Front(b, g, h)];
    const solid = (y0: number, y1: number, c: Col, out = 0) => { const q = [[C - half - out, 0], [C - in1 - out * 0.7, pr + out], [C + in1 + out * 0.7, pr + out], [C + half + out, 0]] as P2[], n = q.map(p => f.at(...p)); for (let i = 1; i < 4; i++) new Front(b, n[i - 1], n[i]).face(rect(0, Math.hypot(n[i][0] - n[i - 1][0], n[i][1] - n[i - 1][1]), y0, y1), [], 0, c); roof(b, n.map(p => [p[0], y1, p[1]] as P3), c); f.tris([[q[3][0], y0, 0], [q[2][0], y0, q[2][1]], [q[1][0], y0, q[1][1]], [q[3][0], y0, 0], [q[1][0], y0, q[1][1]], [q[0][0], y0, 0]].map(([t, y, o]) => [t, y, o] as P3).reverse(), c); };
    for (const [y0, y1, d] of [[3.25, 3.45, -0.42], [3.45, 3.7, -0.25], [3.7, 4.05, -0.06]]) solid(Y(y0), Y(y1), S, d); solid(Y(4.05), Y(4.18), S, 0.1);
    for (const s of [-1, 1]) { f.box(C + s * 1.45 - 0.09, C + s * 1.45 + 0.09, Y(2.95), Y(3.85), 0, 0.42, 'greyBrick'); }
    strokeLetters(sides[1], 'ENGELAND', sides[1].len / 2, Y(3.86), -0.035, 0.2, 'dark', 1.5, 0.08);
    const b0 = Y(4.18), b1 = Y(7.72), wy0 = Y(4.58), wy1 = Y(7.5);
    sides.forEach((s, i) => { const r = i === 1 ? [-0.58, 0.58].map(d => rect(s.len / 2 + d - 0.42, s.len / 2 + d + 0.42, wy0, wy1)) : [rect(s.len / 2 - 0.36, s.len / 2 + 0.36, wy0, wy1)]; wall(s, rect(0, s.len, b0, b1), r, 'greyBrick', 0, 0.2); r.forEach(q => sash(s, q, {bars: [Y(6.6)], edge: 0.12, depth: 0.2})); for (const t of i === 1 ? [0.0, s.len / 2] : []) s.box(Math.max(0, t - 0.1), t + 0.1, b0, Y(4.42), 0, 0.06, S); s.box(0, s.len, Y(4.42), Y(4.54), 0, 0.07, S); });
    solid(b1, Y(7.95), S, 0.08); solid(Y(7.95), Y(8.1), S, 0.17);
    { const n = [[C - half, 0], [C - in1, pr], [C + in1, pr], [C + half, 0]].map(p => f.at(p[0], p[1])); for (let i = 1; i < 4; i++) { const s = new Front(b, n[i - 1], n[i]), L = s.len, m: P2[] = i === 2 ? [[0, 0.5], [L / 2 - 0.2, L / 2 + 0.2], [L - 0.5, L]] : [[0, 0.3], [L - 0.35, L]]; s.box(0, L, Y(8.1), Y(8.42), -0.16, 0, 'greyBrick'); s.box(0, L, Y(8.42), Y(8.72), -0.16, -0.02, S); s.quad([L, Y(8.1), -0.16], [0, Y(8.1), -0.16], [0, Y(8.72), -0.16], [L, Y(8.72), -0.16], 'greyBrick'); for (const [p, q] of m) s.prism(rect(p, q, Y(8.42), Y(9.02)), -0.18, 0.04, 'greyBrick'); } }
    // first floor: paired casements between white bands, grey corner piers on brackets
    for (const [i, r] of up.entries()) { sash(f, r, {bars: [Y(9.55)], mull: [i ? 0.22 : -0.22], edge: 0.11}); f.box(r[0][0] - 0.12, r[1][0] + 0.12, Y(10.42), Y(10.55), 0, 0.12, S); }
    for (const [t0, t1] of [[0.62, 1.46], [2.74, 3.31], [4.59, 5.35]]) for (const y of [8.65, 9.6, 10.45]) if (y > 9 || t0 !== 2.74) f.band(t0, t1, Y(y), Y(y + 0.2), 0.05, S);
    for (const s of [0, 1]) { const t0 = s ? W - 0.62 : 0; f.box(t0, t0 + 0.62, Y(7.95), Y(11.75), 0, 0.16, 'greyBrick'); for (const y of [8.65, 10.45]) f.box(t0, t0 + 0.62, Y(y), Y(y + 0.2), 0, 0.21, S); f.box(t0 + 0.02, t0 + 0.6, Y(7.7), Y(7.95), 0, 0.3, S); f.box(t0 + 0.08, t0 + 0.54, Y(7.35), Y(7.7), 0, 0.22, 'greyBrick'); f.box(t0 + 0.16, t0 + 0.46, Y(7.0), Y(7.35), 0, 0.14, 'greyBrick'); }
    f.dentils(0.62, W - 0.62, Y(11.2), Y(11.62), 0.24, 0.5, 0.14, 'greyBrick'); f.box(0.62, W - 0.62, Y(11.0), Y(11.12), 0, 0.12, 'greyBrick');
    // half-timbered storey, the leaded oriel on its bracket
    const h0 = Y(11.75), h1 = Y(14.35), O = 0.18; f.box(-0.02, W + 0.02, h0, h0 + 0.16, 0, 0.32, S); under(f, 0, W, 0, 0.32, h0, S);
    const wl = [1.62, 4.42].map(t => rect(t - 0.36, t + 0.36, h0 + 0.2, Y(13.72))); wall(f, rect(0, W, h0 + 0.16, h1), wl, S, O, 0.2); f.box(0, 0.02, h0, h1, 0, O, S); f.box(W - 0.02, W, h0, h1, 0, O, S);
    wl.forEach(r => sash(f, r, {bars: [Y(12.95), Y(13.35)], mull: [0], edge: 0.07, bar: 0.04, depth: 0.2, o: O}));
    for (const t of [0.1, 0.55, 1.1, 2.1, 3.94, 4.94, 5.4, 5.85]) f.box(t - 0.07, t + 0.07, h0 + 0.16, h1, O, O + 0.05, 'copper');
    for (const [t0, t1] of [[0.17, 1.03], [5.01, 5.78]]) f.box(t0, t1, Y(13.0), Y(13.12), O, O + 0.05, 'copper');
    const q0 = Y(12.2), q1 = h1 + 0.2, op = 0.75, oh = 0.92; { const s = new Front(b, f.at(C - oh, op), f.at(C + oh, op)), r = [-0.46, 0.46].flatMap(d => [[12.38, 13.28], [13.4, 14.3]].map(([y0, y1]) => rect(oh + d - 0.38, oh + d + 0.38, Y(y0), Y(y1)))); wall(s, rect(0, 2 * oh, q0, q1), r, S, 0, 0.12); r.forEach(q => sash(s, q, {edge: 0.06, mull: [-0.12, 0.12], bars: [(q[0][1] + q[2][1]) / 2], bar: 0.04, depth: 0.12})); for (const k of [0, 1]) { const w = k ? new Front(b, f.at(C + oh, op), f.at(C + oh, O)) : new Front(b, f.at(C - oh, O), f.at(C - oh, op)); w.face(rect(0, w.len, q0, q1), [], 0, S); } }
    { const lv: [number, number, number][] = [[12.2, 0.98, 0.82], [12.08, 0.98, 0.82], [11.75, 0.75, 0.6], [11.35, 0.32, 0.34], [10.95, 0.24, 0.24], [10.7, 0.12, 0.1]]; for (let i = 1; i < lv.length; i++) { const [ya, wa, oa] = lv[i - 1], [yb, wb, ob] = lv[i]; f.quad([C - wb, Y(yb), ob], [C + wb, Y(yb), ob], [C + wa, Y(ya), oa], [C - wa, Y(ya), oa], S); f.quad([C - wb, Y(yb), 0], [C - wb, Y(yb), ob], [C - wa, Y(ya), oa], [C - wa, Y(ya), 0], S); f.quad([C + wb, Y(yb), ob], [C + wb, Y(yb), 0], [C + wa, Y(ya), 0], [C + wa, Y(ya), oa], S); } f.quad([C - 0.98, q0, 0.82], [C + 0.98, q0, 0.82], [C + 0.98, q0, 0.1], [C - 0.98, q0, 0.1], S); under(f, C - 0.12, C + 0.12, 0, 0.1, Y(10.7), S); }
    // steep gable: leaf-veined timber on cream, wide bargeboards
    const G = 0.85, apex = 18.25, e0 = 12.95, slope = (apex - e0) / (C + 0.35), at = (t: number) => apex - Math.abs(t - C) * slope, gy = Y(14.35) + 0.12, gw = (apex - gy) / slope;
    const tri: Ring = [[C - gw, gy], [C + gw, gy], [C, apex]]; f.face(tri, [], G, S); f.box(C - gw, C + gw, gy - 0.18, gy + 0.06, O, G + 0.06, S); f.box(C - 0.07, C + 0.07, gy, apex - 0.4, G, G + 0.06, 'copper');
    for (const s of [-1, 1]) for (const y of [0.3, 1.05, 1.8, 2.5]) { const len = (apex - gy - y - 0.75) / slope - 0.18; const q: Ring = [[C + s * 0.02, gy + y - 0.07], [C + s * len * 0.5, gy + y + 0.12], [C + s * len, gy + y + 0.55], [C + s * len, gy + y + 0.7], [C + s * len * 0.5, gy + y + 0.25], [C + s * 0.02, gy + y + 0.07]]; f.face(s > 0 ? q : [...q].reverse(), [], G + 0.05, 'copper'); }
    for (const s of [-1, 1]) { const x = C + s * (C + 0.35), r: Ring = [[C, apex - 0.36], [x, e0 - 0.36], [x, e0], [C, apex]]; f.prism(s < 0 ? r : [...r].reverse(), O, G + 0.14, S); const k: Ring = [[C + s * 2.7, Y(12.9)], [C + s * 2.86, Y(12.9)], [C + s * 3.02, at(C + s * 3.02) - 0.4], [C + s * 2.7, at(C + s * 2.7) - 0.4]]; f.prism(s > 0 ? k : [...k].reverse(), O, G, S); }
    f.face([[0, h1], [W, h1], [W, at(W)], [C, apex], [0, at(0)]], [], 0.02, S);
    // roof: the front gable's saddle runs into a ridge along the row
    body(U, U + W, V, 13.4, 'red', 'red'); const um = U + C, r0 = 2.6, y0 = 12.95, ov = V + G + 0.14;
    sheet([[U - 0.35, y0, ov], [um, apex, ov], [um, apex, r0], [U - 0.35, y0, r0]], 'ochre'); sheet([[U + W + 0.35, y0, ov], [um, apex, ov], [um, apex, r0], [U + W + 0.35, y0, r0]], 'ochre');
    plate(U, U + W, BACK, r0, 13.4); for (const s of [0, 1]) { const x = s ? U + W : U, w = s ? front(x, V, x, r0) : front(x, r0, x, V); w.face([[0, 13.38], [w.len, 13.38], [w.len, at(0)], [0, at(0)]], [], 0, 'red'); }
    { const w = front(U + W, r0, U, r0); w.face([[0, 13.38], [W, 13.38], [W, at(0)], [W - C, apex], [0, at(W)]], [], 0, 'red'); }
    stack(U + 0.75, 1.6, 1.15, 0.9, 13.3, 19.2, 'red', 'greyBrick');
  }

  // ================= 30 THE NETHERLANDS: brown brick, white bands and wedge stones, stepped gable ===========================================
  function netherlands() {
    const U = -17.78, W = 5.63, V = 5.8, Y = scale(0.5), f = front(U, V, U + W, V), C = 2.86, S: Col = 'stone', top = Y(11.35);
    const g = [1.12, 2.95].map(t => rect(t - 0.56, t + 0.56, Y(1.75), Y(3.05))), door = rect(4.2, 5.3, Y(0.98), Y(3.2)), w1: [number, number][] = [[1.28, 0.8], [C, 1.46], [4.44, 0.8]], one = w1.map(([t, w]) => rect(t - w / 2, t + w / 2, Y(4.4), Y(6.88))), two = [1.6, 4.14].map(t => rect(t - 0.73, t + 0.73, Y(8.4), Y(10.62)));
    wall(f, rect(0, W, 0, top), [...g, door, ...one, ...two], 'brick');
    f.box(0, 4.05, 0, Y(1.42), 0, 0.08, 'copper'); f.box(5.42, W, 0, Y(1.42), 0, 0.08, 'copper'); f.box(0, 4.1, Y(1.42), Y(1.6), 0, 0.13, S); for (let i = 0; i < 2; i++) f.box(4.1, 5.4, i * Y(0.98) / 2, (i + 1) * Y(0.98) / 2, 0, 0.6 - i * 0.3, 'copper');
    for (const r of g) { sash(f, r, {mull: [0], bars: [Y(2.45)], edge: 0.1}); const c = (r[0][0] + r[1][0]) / 2; for (const s of [-1, 1]) if (!(s > 0 && c < 2) && !(s < 0 && c > 2)) f.box(c + s * 0.87 - 0.27, c + s * 0.87 + 0.27, Y(1.72), Y(3.05), 0, 0.06, S); f.box(c - 0.66, c + 0.66, Y(3.08), Y(3.4), 0, 0.07, S); }
    f.box(1.78, 2.3, Y(1.72), Y(3.05), 0, 0.06, S);
    // front door with its light, under a white dome awning
    f.face(door, [rect(4.3, 5.2, Y(2.6), Y(3.1)), rect(4.42, 5.08, Y(1.85), Y(2.45))], -0.12, S); for (const r of [rect(4.3, 5.2, Y(2.6), Y(3.1)), rect(4.42, 5.08, Y(1.85), Y(2.45))]) { f.rim(r, -0.24, -0.12, S, true); f.face(r, [], -0.24, 'glass'); } for (const t of [4.4, 4.82]) f.box(t, t + 0.3, Y(1.12), Y(1.72), -0.12, -0.07, S);
    { const pts = Array.from({length: 5}, (_, k) => { const a = k * Math.PI / 8; return [0.75 * Math.sin(a), Y(3.02) + 0.62 * Math.cos(a)] as P2; }); for (let i = 1; i < 5; i++) { const [p, q] = [pts[i - 1], pts[i]]; f.quad([4.02, q[1], q[0]], [5.48, q[1], q[0]], [5.48, p[1], p[0]], [4.02, p[1], p[0]], S); } f.tris(pts.slice(1).flatMap((q, i) => [[4.02, Y(3.02), 0], [4.02, q[1], q[0]], [4.02, pts[i][1], pts[i][0]]] as P3[]), S); f.tris(pts.slice(1).flatMap((q, i) => [[5.48, Y(3.02), 0], [5.48, pts[i][1], pts[i][0]], [5.48, q[1], q[0]]] as P3[]), S); f.box(4.02, 5.48, Y(2.92), Y(3.02), 0.7, 0.75, S); }
    // boxed white balcony on two consoles, scrolled blocks beside it
    f.box(1.92, 3.8, Y(3.72), Y(4.42), 0, 0.72, S); f.box(1.85, 3.87, Y(4.42), Y(4.52), 0, 0.78, S); f.box(1.85, 3.87, Y(3.62), Y(3.72), 0, 0.78, S); f.disc(C, Y(4.07), 0.19, 0.78, S, 12); f.box(C - 0.2, C + 0.2, Y(3.87), Y(4.27), 0.72, 0.77, 'sandstone');
    for (const t of [2.1, 3.62]) f.prism([[t - 0.13, Y(3.05)], [t + 0.13, Y(3.05)], [t + 0.13, Y(3.62)], [t - 0.13, Y(3.62)]], 0.01, 0.4, S);
    for (const t of [0.22, 1.6, 4.1, 5.4]) f.box(t - 0.16, t + 0.16, Y(3.55), Y(4.1), 0, 0.13, S); f.band(0, W, Y(4.1), Y(4.3), 0.1, S); f.band(0, W, Y(3.42), Y(3.52), 0.06, S);
    one.forEach((r, i) => { sash(f, r, {bars: [Y(6.2)], mull: i === 1 ? [0] : [], edge: 0.11, bar: 0.09}); });
    const between = (y: number, th: number, holes: Ring[]) => { let l = 0; for (const r of holes) { f.band(l, r[0][0], Y(y), Y(y + th), 0.05, S); l = r[1][0]; } f.band(l, W, Y(y), Y(y + th), 0.05, S); };
    for (const y of [5.05, 6.12]) between(y, 0.17, one); between(6.9, 0.14, []);
    // relieving arches with three wedge stones each
    for (const [t, w] of w1) { const h: Hole = {t, w: w + 0.16, y0: Y(7.05), y1: Y(7.42), rise: 0.24, seg: 6}; f.hood(h, 'brick', 0.36, 0.05); for (const s of [-1, 0, 1]) { const x = t + s * (w / 2 + 0.05), k = s * 0.13, y = s ? 7.0 : 7.34; f.slab([[x - 0.1, Y(y)], [x + 0.1, Y(y)], [x + 0.15 + k, Y(y + 0.45)], [x - 0.15 + k, Y(y + 0.45)]], 0, 0.1, S); } }
    // checkered frieze
    f.band(0, W, Y(7.95), Y(8.04), 0.12, S); f.band(0, W, Y(8.28), Y(8.38), 0.14, S); for (const t of [0, W - 0.42]) f.box(t, t + 0.42, Y(8.04), Y(8.28), 0, 0.08, S);
    for (let k = 0; k < 24; k++) { const t = 0.55 + k * 0.194; for (const j of [0, 1]) f.box(t + (j ? 0.097 : 0) - 0.045, t + (j ? 0.097 : 0) + 0.045, Y(8.05 + j * 0.115), Y(8.15 + j * 0.115), 0, 0.05, S); }
    two.forEach(r => sash(f, r, {bars: [Y(9.85)], mull: [0], edge: 0.12, bar: 0.1})); for (const y of [9.08, 9.8]) between(y, 0.17, two); between(10.68, 0.18, []);
    { const x = 2.87; f.slab([[x - 0.26, Y(9.42)], [x + 0.26, Y(9.42)], [x + 0.36, Y(9.7)], [x + 0.28, Y(10.05)], [x + 0.36, Y(10.4)], [x + 0.2, Y(10.62)], [x - 0.2, Y(10.62)], [x - 0.36, Y(10.4)], [x - 0.28, Y(10.05)], [x - 0.36, Y(9.7)]], 0, 0.12, S); f.disc(x, Y(10.2), 0.17, 0.17, 'gold', 10); }
    for (const t of [1.6, 4.14]) for (const s of [-1, 0, 1]) { const x = t + s * 0.72, k = s * 0.08; f.slab([[x - 0.09, Y(10.86)], [x + 0.09, Y(10.86)], [x + 0.13 + k, Y(11.2)], [x - 0.13 + k, Y(11.2)]], 0, 0.08, S); }
    f.run([[0, Y(11.24)], [0.1, Y(11.24)], [0.24, Y(11.38)], [0.24, Y(11.48)], [0, Y(11.48)]], 0, W, S);
    // stepped gable, each step tied by white bands and capped in white
    const steps: [number, number, number][] = [[2.72, 11.35, 12.95], [1.72, 12.95, 13.95], [1.05, 13.95, 15.32], [0.78, 15.32, 15.95], [0.5, 15.95, 16.3], [0.32, 16.3, 16.72]], right: Ring = steps.flatMap(([w, a, c]) => [[C + w, Y(a)], [C + w, Y(c)]] as Ring), left: Ring = [...right].reverse().map(([t, y]) => [2 * C - t, y] as P2);
    const attic = rect(C - 0.62, C + 0.62, Y(11.9), Y(13.28)), eye = rect(C - 0.27, C + 0.27, Y(14.4), Y(14.95)), gable: Ring = [...right, ...left];
    wall(f, gable, [attic, eye], 'brick'); f.rim(gable, -0.4, 0, 'brick', false, (p, q) => p[1] < top + 0.01 && q[1] < top + 0.01); f.tris(T.ShapeUtils.triangulateShape(gable.map(p => new T.Vector2(...p)), []).flatMap(k => [...k].reverse().map(i => [gable[i][0], gable[i][1], -0.4] as P3)), 'brick');
    steps.forEach(([w, a, c], i) => { f.prism(rect(C - w - 0.09, C + w + 0.09, Y(c) - 0.02, Y(c) + 0.12), -0.46, 0.13, S); for (const s of [-1, 1]) { const n = Math.max(1, Math.round((c - a) / 0.62)); for (let k = 0; k < n; k++) { const y = Y(a) + 0.14 + (Y(c) - Y(a)) * k / n, x = C + s * w, l = i === 0 ? 0.55 : Math.min(0.42, w * 0.6); f.box(Math.min(x, x - s * l), Math.max(x, x - s * l), y, y + 0.16, 0, 0.06, S); } } });
    sash(f, attic, {mull: [0], bars: [], edge: 0.12}); sash(f, eye, {edge: 0.07}); f.box(C - 0.85, C + 0.85, Y(13.32), Y(13.46), 0, 0.28, S); f.box(C - 0.95, C + 0.95, Y(13.46), Y(13.62), 0, 0.36, 'brick');
    f.box(C - 0.42, C + 0.42, Y(15.02), Y(15.16), 0, 0.12, S); f.disc(C, Y(16.35), 0.2, 0.07, S, 10);
    f.box(C - 0.92, C + 0.92, Y(11.48), Y(11.58), 0, 0.42, S); f.box(C - 0.92, C + 0.92, Y(12.18), Y(12.3), 0, 0.42, S); for (let k = 0; k < 7; k++) turned(f, C - 0.78 + k * 0.26, 0.32, Y(11.58), [[0.05, 0], [0.09, 0.18], [0.045, 0.36], [0.07, Y(12.18) - Y(11.58)]], S, 6); for (const s of [-1, 1]) f.box(C + s * 0.92 - 0.08, C + s * 0.92 + 0.08, Y(11.48), Y(12.3), 0, 0.44, S);
    for (const s of [-1, 1]) { const x = C + s * 1.45, n = round(x, 0.56, Y(12.08), Y(12.5)); f.face(outline(n), [], 0.05, S); f.hood(n, S, 0.1, 0.1); const px = C + s * 2.3; f.prism([[px - 0.16, Y(11.48)], [px + 0.16, Y(11.48)], [px + 0.16, Y(12.0)], [px, Y(12.3)], [px - 0.16, Y(12.0)]], 0, 0.22, S); }
    body(U, U + W, V, 11.7, 'brick', 'brick'); const r = 3.0, k = 16.6, u1 = U + W;
    sheet([[U, 11.7, V - 0.35], [u1, 11.7, V - 0.35], [u1, k, r], [U, k, r]], 'ochre'); sheet([[U, k, r], [u1, k, r], [u1, 15, 1.7], [U, 15, 1.7]], 'ochre'); plate(U, u1, BACK, 1.7, 15); front(u1, BACK, U, BACK).face(rect(0, W, 11.7, 15), [], 0, 'brick');
    for (const s of [0, 1]) { const w = s ? front(u1, V - 0.35, u1, BACK) : front(U, BACK, U, V - 0.35), m = (v: number) => (s ? V - 0.35 - v : v - BACK), q: Ring = [[m(BACK), 11.68], [m(V - 0.35), 11.68], [m(r), k], [m(1.7), 15], [m(BACK), 15]]; w.face(s ? [...q].reverse() : q, [], 0, 'brick'); }
    stack(U + 0.7, -2.2, 1.1, 0.7, 14.9, 17.4, 'brick', S);
  }

  // ================= 28 RUSSIA: cream stucco, dark-red joinery and base, ogee arches, tower with an onion dome ================================
  function russia() {
    const U = -12.14, V = 5.79, M = 5.23, TW = 2.64, Y = scale(0.5), t = front(U, V, U + TW, V), K: Col = 'concrete', R: Col = 'ochre', B: Col = 'sandstone', c = 1.32;
    const porch = outline(round(c, 1.16, Y(0.75), Y(3.1))), a = rect(c - 0.66, c + 0.66, Y(4.65), Y(7.55)), d = rect(c - 0.66, c + 0.66, Y(8.9), Y(11.35)), e = outline(round(c, 1.16, Y(12.55), Y(14.42))), top = Y(14.75);
    wall(t, rect(0, TW, 0, top), [porch, a, d, e], K);
    for (const s of [0, 1]) { const w = s ? front(U + TW, V, U + TW, M) : front(U, M, U, V); w.face(rect(0, w.len, 0, top), [], 0, K); }
    // porch: fat red balusters, zigzag arch, ogee hood with the bear, brick panels
    sash(t, porch, {frame: 'bronze', edge: 0.12, bars: [Y(2.35)], mull: [0], glass: 'bronze'}); for (const s of [-1, 1]) { t.box(c + s * 0.25 - 0.17, c + s * 0.25 + 0.17, Y(1.6), Y(2.2), -0.22, -0.17, 'glass'); t.box(c + s * 0.25 - 0.17, c + s * 0.25 + 0.17, Y(0.95), Y(1.4), -0.24, -0.16, 'bronze'); }
    t.box(c - 0.62, c + 0.62, 0, Y(0.75), 0, 0.45, 'copper');
    for (const s of [-1, 1]) { const x = c + s * 0.98; t.box(x - 0.3, x + 0.3, 0, Y(0.92), 0, 0.5, 'copper'); turned(t, x, 0.24, Y(0.92), [[0.2, 0], [0.22, 0.08], [0.13, 0.2], [0.2, 0.45], [0.27, 0.8], [0.22, 1.0], [0.14, 1.1], [0.23, 1.25], [0.23, 1.35]], R, 10); t.box(x - 0.31, x + 0.31, Y(0.92) + 1.35, Y(0.92) + 1.52, 0, 0.52, R); t.box(x - 0.29, x + 0.29, Y(0.92) + 1.52, Y(2.58), 0, 0.46, K); }
    { const h = round(c, 1.32, Y(2.35), Y(3.18)); t.hood(h, K, 0.34, 0.42, 0); t.hood(h, K, 0.12, 0.48, 0.3); }
    t.box(0.1, TW - 0.1, Y(3.15), Y(4.0), 0, 0.06, B); for (const s of [-1, 1]) t.box(c + s * 0.75 - 0.16, c + s * 0.75 + 0.16, Y(4.0), Y(4.18), 0, 0.06, B);
    t.prism(ogee(c, 0.95, Y(3.42), Y(3.85), Y(4.5)), 0, 0.3, K); t.disc(c, Y(3.85), 0.29, 0.35, B, 12); t.box(c - 0.16, c + 0.16, Y(3.78), Y(3.93), 0.35, 0.41, K);
    for (const s of [-1, 1]) for (const [y0, y1] of [[4.45, 7.7], [8.75, 10.85]]) courses(t, s < 0 ? 0 : c + 0.78, s < 0 ? c - 0.78 : TW, Y(y0), Y(y1), 0.52, K);
    sash(t, a, {frame: R, bars: [Y(6.55)], mull: [0], edge: 0.12}); sash(t, d, {frame: R, bars: [Y(10.3)], mull: [0], edge: 0.12}); sash(t, e, {frame: R, bars: [Y(13.8), Y(12.95)], mull: [0], edge: 0.11});
    t.box(c - 0.82, c + 0.82, Y(7.65), Y(7.85), 0, 0.12, K); for (const [w, y0, y1] of [[0.78, 7.85, 8.25], [0.42, 8.25, 8.62]]) t.box(c - w, c + w, Y(y0), Y(y1), 0, 0.06, B); for (const s of [-1, 1]) t.box(c + s * 0.7 - 0.1, c + s * 0.7 + 0.1, Y(8.25), Y(8.45), 0, 0.06, B);
    t.band(0, TW, Y(11.35), Y(11.5), 0.1, K); for (const s of [-1, 1]) t.box(c + s * 1.05 - 0.09, c + s * 1.05 + 0.09, Y(11.0), Y(12.3), 0, 0.06, B); t.band(0, TW, Y(12.35), Y(12.5), 0.12, K);
    { const h = round(c, 1.5, Y(13.7), Y(14.6)); t.hood(h, K, 0.24, 0.2, 0); }
    // corbelled crown turning into a drum
    const mid = V - TW / 2, ring8 = (r: number, y: number) => Array.from({length: 8}, (_, k) => { const g = Math.PI / 8 + k * Math.PI / 4; return [U + c + r * Math.cos(g) / Math.cos(Math.PI / 8), y, mid + r * Math.sin(g) / Math.cos(Math.PI / 8)] as P3; });
    t.dentils(0, TW, top - 0.1, top + 0.25, 0.3, 0.6, 0.16, K); t.box(-0.1, TW + 0.1, top + 0.25, top + 0.4, -0.02, 0.2, K); t.prism(ogee(c, 0.7, top - 0.05, top + 0.25, top + 0.85), 0, 0.24, K);
    const base = top + 0.4; for (const [p, q] of [[[U - 0.1, V], [U - 0.1, V - TW]], [[U - 0.1, V - TW], [U + TW + 0.1, V - TW]], [[U + TW + 0.1, V - TW], [U + TW + 0.1, V]]] as [P2, P2][]) { const w = front(...q, ...p); w.face(rect(0, w.len, 11.5, base), [], 0, K); }
    for (const s of [0, 1]) { const x = s ? U + TW + 0.1 : U - 0.1, w = s ? front(x, V + 0.2, x, V) : front(x, V, x, V + 0.2); w.face(rect(0, 0.2, top + 0.25, base), [], 0, K); }
    { const lo = ring8(TW / 2 + 0.02, base), hi = ring8(0.82, base + 0.75); for (let k = 0; k < 8; k++) sheet([lo[k], lo[(k + 1) % 8], hi[(k + 1) % 8], hi[k]], K); plate(U - 0.1, U + TW + 0.1, V - TW, V - 0.03, base, K); sheet(hi, K); }
    const D = base + 0.75, o = -TW / 2; t.column(c, o, D, D + 0.95, 0.38, 'dark', 10); for (let k = 0; k < 10; k++) { const g = k * Math.PI / 5; t.column(c + 0.55 * Math.cos(g), o + 0.55 * Math.sin(g), D, D + 0.85, 0.09, K, 6); } turned(t, c, o, D + 0.82, [[0.4, 0], [0.7, 0], [0.7, 0.14], [0.4, 0.16]], K, 12); turned(t, c, o, D - 0.02, [[0.75, 0], [0.75, 0.1], [0.3, 0.12]], K, 12);
    turned(t, c, o, D + 0.94, [[0.62, 0], [0.84, 0.22], [0.92, 0.5], [0.84, 0.8], [0.6, 1.05], [0.32, 1.22], [0.12, 1.4], [0.05, 1.62], [0.001, 1.65]], 'blue', 16); t.box(c - 0.03, c + 0.03, D + 2.5, D + 3.55, o - 0.03, o + 0.03, 'gold'); t.box(c - 0.27, c + 0.27, D + 3.12, D + 3.2, o - 0.03, o + 0.03, 'gold'); t.quad([c + 0.27, D + 3.12, o - 0.03], [c - 0.27, D + 3.12, o - 0.03], [c - 0.27, D + 3.2, o - 0.03], [c + 0.27, D + 3.2, o - 0.03], 'gold');
    // main front
    const X = TW, f = front(U + X, M, U + 6.26, M), W = f.len, m = 4.4 - X, tri = [[0, 0.72, 2.45, 3.0], [-0.76, 0.44, 2.35, 2.72], [0.76, 0.44, 2.35, 2.72]].map(([k, w, s, p]) => pointed(m + k, w, Y(1.55), Y(s), Y(p), 3)), big = outline(round(m, 2.12, Y(3.88), Y(6.95))), twin = [-0.64, 0.64].map(k => outline(round(m + k, 0.86, Y(8.2), Y(10.2)))), eave = Y(12.35);
    wall(f, rect(0, W, 0, Y(3.7)), tri, R); wall(f, rect(0, W, Y(3.7), eave), [big, ...twin], K);
    f.box(0, W, 0, Y(0.95), 0, 0.1, 'copper'); for (const y of [0.95, 1.4]) f.box(0, W, Y(y) + 0.03, Y(y + 0.42), 0, 0.05, R); for (const s of [0, 1]) courses(f, s ? m + 1.32 : 0, s ? W : m - 1.32, Y(1.85), Y(3.6), 0.44, R);
    { const s: Ring = [[m - 1.16, Y(1.42)], [m + 1.16, Y(1.42)], [m + 1.16, Y(2.75)], [m + 1.0, Y(2.98)], [m + 0.52, Y(3.0)], [m + 0.3, Y(3.25)], [m, Y(3.5)], [m - 0.3, Y(3.25)], [m - 0.52, Y(3.0)], [m - 1.0, Y(2.98)], [m - 1.16, Y(2.75)]]; f.slab(s, 0, 0.07, K, tri); tri.forEach((r, i) => sash(f, r, {frame: R, edge: 0.07, bars: [Y(i ? 1.95 : 2.05), Y(2.4)]})); }
    // timber balcony
    const by = Y(3.86), bo = 0.85, x0 = m - 1.42, x1 = m + 1.42; f.box(x0 - 0.04, x1 + 0.04, by - 0.14, by, 0, bo + 0.04, R); for (const x of [x0 + 0.2, m - 0.5, m + 0.5, x1 - 0.2]) f.prism([[x - 0.06, by - 0.5], [x + 0.06, by - 0.5], [x + 0.06, by - 0.14], [x - 0.06, by - 0.14]], 0, 0.55, R);
    rail(f, [x0, bo], [x1, bo], by + 0.06, by + 0.84, 13, R, 0.07); rail(f, [x0, 0], [x0, bo], by + 0.06, by + 0.84, 4, R, 0.07); rail(f, [x1, bo], [x1, 0], by + 0.06, by + 0.84, 4, R, 0.07); for (const x of [x0, x1]) f.box(x - 0.06, x + 0.06, by, by + 0.9, bo - 0.06, bo + 0.06, R);
    sash(f, big, {frame: R, mull: [-0.52, 0.52], bars: [Y(5.95)], edge: 0.1, bar: 0.1}); f.hood(round(m, 2.12, Y(3.88), Y(6.95)), K, 0.3, 0.12); f.hood(round(m, 2.12, Y(3.88), Y(6.95)), K, 0.1, 0.17, 0.26);
    for (const s of [0, 1]) { courses(f, s ? m + 1.42 : 0, s ? W : m - 1.42, Y(3.9), Y(6.0), 0.46, K); courses(f, s ? m + 1.2 : 0, s ? W : m - 1.2, Y(8.2), Y(10.1), 0.46, K); }
    for (const s of [-1, 1]) for (const [i0, i1, y0, y1] of [[1.12, 1.48, 6.35, 6.95], [0.66, 1.48, 6.95, 7.35], [0.42, 1.15, 7.35, 7.62]]) f.box(Math.min(m + s * i0, m + s * i1), Math.max(m + s * i0, m + s * i1), Y(y0), Y(y1), 0, 0.06, B);
    f.prism(ogee(m, 0.8, Y(7.25), Y(7.5), Y(8.02)), 0, 0.22, K); f.disc(m, Y(7.5), 0.24, 0.26, K, 10); f.band(0, W, Y(8.02), Y(8.16), 0.12, K);
    twin.forEach(r => sash(f, r, {frame: R, bars: [Y(9.75)], edge: 0.09}));
    f.box(m - 1.45, m + 1.45, Y(10.3), Y(11.08), 0, 0.05, B); for (const k of [-0.64, 0.64]) { f.hood(round(m + k, 0.86, Y(8.2), Y(10.2)), K, 0.19, 0.12); f.prism([[m + k - 0.4, Y(10.32)], [m + k + 0.4, Y(10.32)], [m + k + 0.14, Y(10.62)], [m + k, Y(11.0)], [m + k - 0.14, Y(10.62)]], 0, 0.11, K); }
    f.band(0, W, Y(11.1), Y(11.22), 0.1, K); for (let k = 0; k < 8; k++) f.disc(0.3 + k * (W - 0.6) / 7, Y(11.5), 0.11, 0.05, B, 6); f.dentils(0.05, W, Y(11.75), Y(12.0), 0.3, 0.55, 0.16, K); f.run([[0, Y(12.0)], [0.2, Y(12.0)], [0.38, Y(12.2)], [0.42, eave], [0, eave]], 0, W, K); f.run([[0, eave], [0.46, eave], [0.46, eave + 0.08], [0, eave + 0.3]], 0, W, 'red');
    body(U, U + 6.26, M, eave, K, 'red'); const h = 14.9, r = 2.6; sheet([[U + X, eave + 0.05, M], [U + 6.26, eave + 0.05, M], [U + 6.26, h, r], [U + X, h, r]], 'slate'); plate(U, U + 6.26, BACK, r, h); plate(U, U + X, r, V - TW, h);
    front(U + 6.26, BACK, U, BACK).face(rect(0, 6.26, eave, h), [], 0, 'red'); front(U, BACK, U, V - TW).face(rect(0, V - TW - BACK, eave, h), [], 0, 'red'); front(U + 6.26, M, U + 6.26, BACK).face([[0, eave], [M - BACK, eave], [M - BACK, h], [M - r, h]], [], 0, 'red');
    f.box(m - 0.85, m + 0.85, eave + 0.3, eave + 0.72, -1.4, -0.35, R);
  }

  // ================= 26 ITALY: white palazzo with yellow fields, bellied balcony, consoles and obelisks ======================================
  function italy() {
    const U = -5.88, W = 5.66, V = 5.56, Y = scale(0.55), f = front(U, V, U + W, V), S: Col = 'stone', G: Col = 'gold', N: Col = 'bronze', cs: [number, number][] = [[1.47, 0.72], [2.95, 0.98], [4.43, 0.72]], top = Y(13.1);
    const dh = round(1.72, 1.16, Y(0.85), Y(3.05)), wh = round(4.25, 1.16, Y(1.75), Y(3.05)), one = cs.map(([t, w]) => rect(t - w / 2, t + w / 2, Y(4.3), Y(6.95))), two = cs.map(([t, w]) => rect(t - w / 2, t + w / 2, Y(8.28), Y(10.35)));
    wall(f, rect(0, W, 0, Y(7.45)), [outline(dh), outline(wh), ...one], S); wall(f, rect(0, W, Y(7.45), top), two, G);
    f.box(0, 1.05, 0, Y(0.72), 0, 0.07, G); f.box(2.4, W, 0, Y(0.72), 0, 0.07, G); f.box(1.05, 2.4, 0, Y(0.85), 0, 0.25, 'copper'); f.band(2.45, W, Y(1.02), Y(1.14), 0.07, S); f.band(0, 1.0, Y(1.02), Y(1.14), 0.07, S);
    sash(f, outline(dh), {frame: N, glass: N, edge: 0.12, bars: [Y(2.2), Y(2.5)]}); for (const s of [-1, 1]) for (const [y0, y1] of [[1.0, 1.45], [1.55, 2.12]]) f.box(1.72 + s * 0.22 - 0.16, 1.72 + s * 0.22 + 0.16, Y(y0), Y(y1), -0.24, -0.18, N); for (const k of [-0.27, 0, 0.27]) f.box(1.72 + k - 0.09, 1.72 + k + 0.09, Y(2.25), Y(2.45), -0.24, -0.16, 'glass');
    sash(f, outline(wh), {mull: [-0.18, 0.18], bars: [Y(2.45)], edge: 0.1, bar: 0.09}); f.hood(dh, S, 0.2, 0.07); f.hood(wh, S, 0.2, 0.07); f.box(3.6, 4.9, Y(1.62), Y(1.75), 0, 0.14, S); f.dentils(3.7, 4.8, Y(1.42), Y(1.6), 0.18, 0.7, 0.05, S);
    // diamond-pointed corner piers
    for (const x0 of [0.03, W - 0.72]) { const n = 4, r = 13, w = 0.69 / n, y0 = Y(1.35), h = (Y(3.3) - y0) / r, p: P3[] = []; for (let i = 0; i < n; i++) for (let j = 0; j < r; j++) { const a = x0 + i * w, c = y0 + j * h, q: P3 = [a + w / 2, c + h / 2, 0.09], z = [[a, c, 0.03], [a + w, c, 0.03], [a + w, c + h, 0.03], [a, c + h, 0.03]] as P3[]; for (let k = 0; k < 4; k++) p.push(z[k], z[(k + 1) % 4], q); } f.tris(p, S); }
    f.band(0, W, Y(3.42), Y(3.55), 0.12, S); f.box(0, W, Y(3.55), Y(3.88), 0, 0.05, G); f.band(0, W, Y(3.88), Y(4.05), 0.16, S);
    // fluted bowl and the bellied iron railing
    const C = 2.95; f.put(new T.LatheGeometry([[0.02, 0], [0.12, 0.05], [0.2, 0.25], [0.62, 0.45], [0.95, 0.72], [1.0, 0.9], [1.0, 1.0], [0.001, 1.0]].map(p => new T.Vector2(...p as P2)), 16, -Math.PI / 2, Math.PI).scale(1, 1, 0.82).translate(C, Y(4.05) - 1.0, 0), S);
    { const n = 17, prof: P2[] = [[0.92, 0], [1.13, 0.16], [1.12, 0.3], [0.96, 0.58], [0.94, 0.86], [1.0, 0.92]], at = (g: number, r: number, y: number): P3 => [C - r * Math.cos(g), Y(4.05) + y, r * 0.82 * Math.sin(g) + 0.02]; for (let k = 0; k < n; k++) { const g = 0.04 + (Math.PI - 0.08) * k / (n - 1), d = 0.022; for (let i = 1; i < prof.length; i++) { const [p, q] = [prof[i - 1], prof[i]]; const a = at(g - d, p[0], p[1]), e = at(g + d, p[0], p[1]), h = at(g + d, q[0], q[1]), j = at(g - d, q[0], q[1]); f.quad(a, e, h, j, 'dark'); f.quad(e, a, j, h, 'dark'); } } for (const [r, y] of [[0.94, 0.03], [0.97, 0.88]]) for (let k = 0; k < 14; k++) { const g = Math.PI * k / 14, h = Math.PI * (k + 1) / 14, a = at(g, r, y), e = at(h, r, y), t = 0.05, up = (p: P3): P3 => [p[0], p[1] + t, p[2]]; f.quad(a, e, up(e), up(a), 'dark'); f.quad(e, a, up(a), up(e), 'dark'); f.quad(up(a), up(e), at(h, r - 0.05, y + t), at(g, r - 0.05, y + t), 'dark'); } }
    one.forEach((r, i) => sash(f, r, {frame: N, bars: [Y(6.15)], mull: i === 1 ? [0] : [], edge: 0.08})); two.forEach((r, i) => { sash(f, r, {frame: N, bars: [Y(9.75)], mull: i === 1 ? [0] : [], edge: 0.08}); surround(f, r, 0.2, 0.07, S); f.box(r[0][0] - 0.28, r[1][0] + 0.28, Y(10.62), Y(10.8), 0, 0.2, S); });
    for (const t of [2.15, 3.72]) { f.box(t - 0.2, t + 0.2, Y(4.05), Y(4.4), 0, 0.2, S); f.column(t, 0.06, Y(4.4), Y(6.72), 0.15, S, 10); f.box(t - 0.2, t + 0.2, Y(6.72), Y(6.95), 0, 0.24, S); }
    for (const x of [0, W - 0.86]) courses(f, x, x + 0.86, Y(4.1), Y(6.9), 0.44, S);
    f.run([[0, Y(6.98)], [0.08, Y(6.98)], [0.12, Y(7.2)], [0.26, Y(7.32)], [0.26, Y(7.45)], [0, Y(7.5)]], 0, W, S); f.run([[0, Y(7.9)], [0.12, Y(7.9)], [0.2, Y(8.05)], [0.2, Y(8.2)], [0, Y(8.25)]], 0, W, S);
    for (const t of [0.32, 2.21, 3.69, W - 0.32]) { const e = t < 1 || t > 5 ? 0.24 : 0.13; f.box(t - e, t + e, Y(8.22), Y(10.95), 0, 0.09, e > 0.2 ? S : G); f.box(t - 0.2, t + 0.2, Y(10.95), Y(11.5), 0, 0.17, S); }
    f.band(0, W, Y(11.5), Y(11.72), 0.12, S); for (let k = 0; k < 12; k++) { const t = 0.24 + k * (W - 0.48) / 11; f.box(t - 0.09, t + 0.09, Y(12.1), Y(12.45), 0, 0.42, S); }
    f.run([[0, Y(12.45)], [0.5, Y(12.45)], [0.58, Y(12.62)], [0.66, Y(12.9)], [0.66, Y(12.98)], [0, top]], -0.02, W, S);
    for (const t of [0.35, W - 0.35]) { f.prism(rect(t - 0.24, t + 0.24, top - 0.05, top + 0.42), 0.0, 0.46, S); const y = top + 0.42, q = [[t - 0.16, y, 0.4], [t + 0.16, y, 0.4], [t + 0.16, y, 0.08], [t - 0.16, y, 0.08]] as P3[], a: P3 = [t, y + 1.0, 0.24]; for (let k = 0; k < 4; k++) f.tris([q[k], q[(k + 1) % 4], a], S); }
    for (const t of [2.05, 3.85]) turned(f, t, 0.24, top - 0.05, [[0.2, 0], [0.2, 0.14], [0.09, 0.22], [0.24, 0.42], [0.22, 0.56], [0.08, 0.66], [0.12, 0.76], [0.001, 0.86]], S, 10);
    body(U, U + W, V, top, S, S); const r = 2.7, h = 14.8; sheet([[U, top - 0.02, V], [U + W, top - 0.02, V], [U + W, h, r], [U, h, r]], 'slate'); plate(U, U + W, BACK, r, h);
    front(U + W, BACK, U, BACK).face(rect(0, W, top, h), [], 0, S); front(U, BACK, U, V).face([[0, top], [V - BACK, top], [r - BACK, h], [0, h]], [], 0, S); front(U + W, V, U + W, BACK).face([[0, top], [V - BACK, top], [V - BACK, h], [V - r, h]], [], 0, S);
  }

  // ================= 24 SPAIN: cream and red stripes, horseshoe arches, tower with a wide fretted eave ==========================================
  function spain() {
    const K: Col = 'concrete', Q: Col = 'pink', N: Col = 'bronze', Y = scale(0.45), U = -0.22, V = 5.15, f = front(U, V, 3.83, V), W = f.len, PT = 0.418, TH = 0.2, x = (m: number) => m - 0.02;
    const low = [1.6, 3.0].map(t => horseshoe(x(t), 0.78, Y(1.0), Y(2.55), 0.48)), C = x(2.3), big = horseshoe(C, 1.92, Y(3.4), Y(6.0), 1.02, 18), up = [1.6, 2.98].map(t => outline(round(x(t), 0.86, Y(7.92), Y(10.2)))), a = Y(7.25), e = Y(7.88), top = Y(10.95);
    f.box(0, W, 0, Y(0.92), 0, 0.09, 'copper'); f.face(rect(0, W, 0, Y(0.95)), [], 0, K); striped(f, 0, W, Y(0.95), a, [...low, big], K, Q, PT, TH, Y(1.05)); f.face(rect(0, W, a, e), [], 0, K); striped(f, 0, W, e, top, up, K, Q, PT, TH, e + 0.12);
    low.forEach((r, i) => { sash(f, r, {frame: N, edge: 0.08, bars: [Y(2.2)]}); const t = x([1.6, 3.0][i]); fan(f, t, Y(2.55), 0.48, 0.76, -0.35, Math.PI + 0.35, 11, Q, K, 0.05); f.box(t - 0.31, t + 0.31, Y(1.08), Y(2.12), -0.24, -0.15, 'ochre'); });
    f.band(0, W, Y(3.22), Y(3.38), 0.08, K);
    // carved field round the great window, slim columns at its sides
    { const r: Ring = [[C - 1.32, Y(5.2)], [C - 0.98, Y(5.2)], ...big.slice(2).reverse().filter(p => p[1] > Y(5.2)), [C + 0.98, Y(5.2)], [C + 1.32, Y(5.2)], [C + 1.32, a - 0.04], [C - 1.32, a - 0.04]]; f.face(r, [], 0.07, K); f.rim(r, 0, 0.07, K); const n = 22; for (let k = 0; k < n; k++) { const g = -0.32 + (Math.PI + 0.64) * k / (n - 1); f.disc(C + 1.13 * Math.cos(g), Y(6.0) + 1.13 * Math.sin(g), 0.05, 0.12, Q, 5); } }
    for (const s of [-1, 1]) { for (const k of [0, 1]) { const t = C + s * (1.24 + k * 0.24); if (t > 0.05 && t < W - 0.05) { f.column(t, 0.1, Y(3.72), Y(4.85), 0.07, K, 8); f.box(t - 0.1, t + 0.1, Y(4.85), Y(5.08), 0, 0.22, K); f.box(t - 0.1, t + 0.1, Y(3.55), Y(3.72), 0, 0.22, K); } } const b0 = C + s * 1.12, b1 = Math.min(W, Math.max(0, C + s * 1.62)); f.box(Math.min(b0, b1), Math.max(b0, b1), Y(5.08), Y(5.22), 0, 0.26, K); f.box(Math.min(b0, b1), Math.max(b0, b1), Y(3.38), Y(3.55), 0, 0.26, K); }
    sash(f, big, {frame: N, bars: [Y(5.42)], mull: [-0.45, 0.45], edge: 0.12, bar: 0.11}); f.patch(C - 0.05, C + 0.05, Y(3.45), Y(5.36), -0.17, N);
    // carved timber balcony, canted to a point
    { const y = Y(3.42), h = 0.95, o = 0.5, m = 0.72, p: P2[] = [[C - 1.2, 0], [C - 1.2, o], [C, m], [C + 1.2, o], [C + 1.2, 0]]; for (let i = 1; i < 5; i++) { const s = new Front(b, f.at(...p[i - 1]), f.at(...p[i])); s.box(0, s.len, y - 0.14, y, -0.02, 0.05, N); s.box(0, s.len, y + h - 0.1, y + h, -0.05, 0.05, N); s.quad([s.len, y + h - 0.1, -0.05], [0, y + h - 0.1, -0.05], [0, y + h, -0.05], [s.len, y + h, -0.05], N); s.box(0, s.len, y + 0.55, y + 0.61, 0, 0.03, N); const n = Math.max(2, Math.round(s.len / 0.24)); for (let k = 0; k < n; k++) { const l = s.len * k / n, r = s.len * (k + 1) / n; for (const [u, v] of [[[l, y], [r, y + 0.55]], [[r, y], [l, y + 0.55]]] as [P2, P2][]) { const q = [[u[0] - 0.02, u[1], 0], [u[0] + 0.03, u[1], 0], [v[0] + 0.03, v[1], 0], [v[0] - 0.02, v[1], 0]] as P3[]; s.quad(q[0], q[1], q[2], q[3], N); s.quad(q[1], q[0], q[3], q[2], N); } s.quad([l, y + 0.6, 0], [l + 0.05, y + 0.6, 0], [l + 0.05, y + h - 0.08, 0], [l, y + h - 0.08, 0], N); } s.dentils(0, s.len, y - 0.26, y - 0.14, 0.16, 0.6, 0.04, N, -0.02); }
      f.tris([[C - 1.2, y, 0], [C - 1.2, y, o], [C, y, m], [C - 1.2, y, 0], [C, y, m], [C + 1.2, y, o], [C - 1.2, y, 0], [C + 1.2, y, o], [C + 1.2, y, 0]], N); f.tris([[C + 1.2, y - 0.14, 0], [C + 1.2, y - 0.14, o], [C, y - 0.14, m], [C + 1.2, y - 0.14, 0], [C, y - 0.14, m], [C - 1.2, y - 0.14, o], [C + 1.2, y - 0.14, 0], [C - 1.2, y - 0.14, o], [C - 1.2, y - 0.14, 0]], N); f.prism([[C - 0.1, y - 0.5], [C + 0.1, y - 0.5], [C + 0.1, y - 0.14], [C - 0.1, y - 0.14]], 0, 0.5, N); }
    f.band(0, W, a, a + 0.12, 0.08, K); f.band(0, W, e - 0.12, e, 0.12, K); up.forEach((r, i) => { sash(f, r, {frame: N, bars: [Y(9.45)], edge: 0.09}); fan(f, x([1.6, 2.98][i]), Y(10.2) - 0.43, 0.43, 0.7, 0, Math.PI, 11, Q, K, 0.05); });
    f.box(0, W, top, Y(11.1), 0, 0.12, K); f.face(rect(0, W, top, Y(11.85)), [], 0, K); f.dentils(0, W, Y(11.1), Y(11.55), 0.32, 0.6, 0.34, K); f.run([[0, Y(11.55)], [0.5, Y(11.55)], [0.58, Y(11.72)], [0.58, Y(11.85)], [0, Y(11.88)]], 0, W, K);
    // tower
    const TU = 3.83, TV = 5.68, t = front(TU, TV, 6.06, TV), L = t.len, m = L / 2, sideL = front(TU, V - 2.4, TU, TV), sideR = front(6.06, TV, 6.06, TV - 2.4), ty = Y(15.2);
    const door = horseshoe(m, 1.14, Y(0.95), Y(2.55), 0.72), win = horseshoe(m, 1.06, Y(4.4), Y(6.42), 0.62), mid = rect(m - 0.62, m + 0.62, Y(8.12), Y(9.62)), top2 = [-0.35, 0.35].map(k => outline(round(m + k, 0.42, Y(11.95), Y(13.12)))), slit = [-0.33, 0, 0.33].map(k => outline(round(m + k, 0.2, Y(13.6), Y(14.05))));
    t.face(rect(0, L, 0, Y(0.95)), [], 0, K); t.box(0, m - 0.62, 0, Y(0.95), 0, 0.08, 'copper'); t.box(m + 0.62, L, 0, Y(0.95), 0, 0.08, 'copper'); t.box(m - 0.62, m + 0.62, 0, Y(0.92), 0, 0.3, 'copper');
    striped(t, 0, L, Y(0.95), Y(3.6), [door], K, Q, PT, TH, Y(1.05)); t.face(rect(0, L, Y(3.6), Y(3.95)), [], 0, K); striped(t, 0, L, Y(3.95), Y(11.2), [win, mid], K, Q, PT, TH, Y(4.02)); t.face(rect(0, L, Y(11.2), Y(11.9)), [], 0, K); striped(t, 0, L, Y(11.9), ty, [...top2, ...slit], K, Q, PT, TH, Y(12.1));
    { const n: Ring = [[m - 1.05, Y(1.9)], [m - 0.9, Y(1.9)], ...Array.from({length: 13}, (_, k) => { const g = Math.PI + 0.5 - (Math.PI + 1.0) * k / 12; return [m + 0.98 * Math.cos(g), Y(2.55) + 0.98 * Math.sin(g)] as P2; }), [m + 0.9, Y(1.9)], [m + 1.05, Y(1.9)], [m + 1.05, Y(3.52)], [m - 1.05, Y(3.52)]]; t.face(n, [], 0.05, 'copper'); t.rim(n, 0, 0.05, 'copper'); fan(t, m, Y(2.55), 0.72, 0.98, -0.6, Math.PI + 0.6, 16, K, K, 0.1); }
    sash(t, door, {frame: K, glass: K, edge: 0.1}); for (const k of [-0.32, 0, 0.32]) t.box(m + k - (k ? 0.08 : 0.17), m + k + (k ? 0.08 : 0.17), Y(2.1), Y(2.75), -0.24, -0.18, 'glass'); for (const k of [-0.25, 0.25]) for (const y of [1.05, 1.55]) t.box(m + k - 0.18, m + k + 0.18, Y(y), Y(y + 0.42), -0.24, -0.18, K);
    t.band(0, L, Y(3.56), Y(3.64), 0.07, K); t.band(0, L, Y(3.92), Y(4.0), 0.07, K); strokeLetters(t, 'SPANJE', m, Y(3.78), 0.025, 0.2, 'copper', 1.3, 0.09);
    sash(t, win, {frame: N, bars: [Y(5.9)], mull: [], edge: 0.09}); t.patch(m - 0.05, m + 0.05, Y(4.5), Y(5.88), -0.17, N); fan(t, m, Y(6.42), 0.62, 0.92, -0.25, Math.PI + 0.25, 15, Q, K, 0.05); t.box(m - 0.62, m + 0.62, Y(4.28), Y(4.4), 0, 0.1, N);
    t.box(0.02, L - 0.02, Y(7.38), Y(8.02), 0, 0.05, K); t.band(0, L, Y(7.3), Y(7.38), 0.09, K); t.slab([[m, Y(7.5)], [m + 0.26, Y(7.72)], [m, Y(7.94)], [m - 0.26, Y(7.72)]], 0.05, 0.09, K); for (const s of [-1, 1]) t.box(m + s * 0.68 - 0.2, m + s * 0.68 + 0.2, Y(7.56), Y(7.88), 0.05, 0.09, K);
    sash(t, mid, {frame: N, mull: [0], edge: 0.09}); rail(t, [m - 0.7, 0.08], [m + 0.7, 0.08], Y(8.18), Y(8.5), 1, 'dark'); for (const s of [-1, 1]) t.box(m + s * 0.67 - 0.03, m + s * 0.67 + 0.03, Y(8.18), Y(8.5), 0, 0.07, 'dark'); t.box(m - 0.62, m + 0.62, Y(8.1) - 0.1, Y(8.1), 0, 0.1, K);
    // lobed shell field over it, in a pointed striped arch
    { const o = ogee(m, 1.7, Y(9.72), Y(10.15), Y(11.28)); t.prism(o, 0, 0.06, K); const n = pointed(m, 1.24, Y(9.72), Y(10.1), Y(10.95), 5); t.face(n, [], 0.12, K); t.rim(n, 0.06, 0.12, K); for (let k = 0; k < 5; k++) { const g = Math.PI * (k + 0.5) / 5; t.disc(m + 0.4 * Math.cos(g), Y(9.85) + 0.42 * Math.sin(g), 0.13, 0.17, K, 8); } for (let k = 0; k < 9; k++) { const g = Math.PI * (k + 0.5) / 9; t.box(m + 0.76 * Math.cos(g) - 0.06, m + 0.76 * Math.cos(g) + 0.06, Y(10.05) + 0.66 * Math.sin(g) - 0.06, Y(10.05) + 0.66 * Math.sin(g) + 0.06, 0.06, 0.11, k % 2 ? K : Q); } }
    t.band(0, L, Y(11.32), Y(11.4), 0.07, K); t.band(0, L, Y(11.82), Y(11.9), 0.09, K); top2.forEach(r => sash(t, r, {frame: N, edge: 0.05})); slit.forEach(r => t.face(r, [], -0.24, N));
    for (const [w, l] of [[sideL, 2.93], [sideR, 2.4]] as [Front, number][]) striped(w, 0, l, 0, ty, [], K, Q, PT, TH, Y(1.05));
    // wide eave on struts with a white fretted edge, low roof and slate cap
    { const g = 0.95, z0 = -2.4 - 0.4, y = Y(15.05), a0 = -g, a1 = L + g; under(t, a0, a1, z0, g, y, 'copper'); t.box(a0, a1, y - 0.02, y + 0.34, g - 0.06, g, 'stone'); for (const [p, q] of [[[a0, z0], [a0, g]], [[a1, g], [a1, z0]]] as [P2, P2][]) { const s = new Front(b, t.at(...p), t.at(...q)); s.box(0, s.len, y - 0.02, y + 0.34, -0.06, 0, 'stone'); s.dentils(0, s.len, y - 0.17, y - 0.02, 0.24, 0.55, 0.02, 'stone', -0.04); } t.dentils(a0, a1, y - 0.17, y - 0.02, 0.24, 0.55, 0.02, 'stone', g - 0.04);
      for (const k of [0.12, L - 0.12]) t.prism([[k - 0.05, y - 0.75], [k + 0.05, y - 0.75], [k + 0.05, y], [k - 0.05, y]], 0, 0.12, N); for (const k of [0.12, L - 0.12]) { t.quad([k - 0.05, y - 0.7, 0.1], [k + 0.05, y - 0.7, 0.1], [k + 0.05, y - 0.02, g - 0.12], [k - 0.05, y - 0.02, g - 0.12], N); }
      const q = [[a0, g], [a1, g], [a1, z0], [a0, z0]].map(([p, o]) => { const v = t.at(p, o); return [v[0], y + 0.34, v[1]] as P3; }), r = [[0.25, -0.35], [L - 0.25, -0.35], [L - 0.25, -1.6], [0.25, -1.6]].map(([p, o]) => { const v = t.at(p, o); return [v[0], y + 0.95, v[1]] as P3; }); for (let k = 0; k < 4; k++) roof(b, [q[k], q[(k + 1) % 4], r[(k + 1) % 4], r[k]], 'slate'); const cap = t.at(m, -0.98); for (let k = 0; k < 4; k++) roof(b, [r[k], r[(k + 1) % 4], [cap[0], y + 1.75, cap[1]]], 'slate'); { const w = new Front(b, t.at(a1, z0), t.at(a0, z0)); w.face(rect(0, w.len, y, y + 0.34), [], 0, 'stone'); } }
    front(6.06, TV - 2.4, TU, V - 2.4).face(rect(0, L, 11, ty), [], 0, K);
    body(U, 6.06, V, Y(11.85), K, K, TV - 2.4); { const y = Y(11.85), h = 14.7, r = 2.4; sheet([[U, y, V], [TU, y, V], [TU, h, r], [U, h, r]], 'slate'); plate(U, 6.06, BACK, r, h); front(6.06, BACK, U, BACK).face(rect(0, 6.06 - U, y, h), [], 0, K); front(U, BACK, U, V).face([[0, y], [V - BACK, y], [r - BACK, h], [0, h]], [], 0, K); front(6.06, r, 6.06, BACK).face(rect(0, r - BACK, y, h), [], 0, K); }
    stack(0.45, 3.4, 0.6, 0.6, 13.2, 14.9, Q, K);
  }

  // ================= 22 FRANCE: cream stone, three facets between piers, grey-green windows, iron balconies, mansard ===========================
  function france() {
    const K: Col = 'concrete', G: Col = 'green', Y = scale(0.35), corner: P2[] = [[6.08, 5.0], [8.24, 6.02], [10.2, 6.02], [12.03, 5.12]], top = Y(11.75);
    const fs = [0, 1, 2].map(i => front(...corner[i], ...corner[i + 1]));
    fs.forEach((f, i) => {
      const L = f.len, m = L / 2, w = 1.14, low = i === 2 ? rect(m - 0.55, m + 0.55, Y(0.75), Y(2.75)) : rect(m - 0.56, m + 0.56, Y(1.2), Y(2.68)), one = rect(m - w / 2, m + w / 2, Y(3.2), Y(6.38)), two = rect(m - w / 2, m + w / 2, Y(7.85), Y(9.85));
      wall(f, rect(0, L, 0, top), [low, one, two], K);
      if (i < 2) { f.box(0, L, 0, Y(1.02), 0, 0.12, 'copper'); f.box(0, L, Y(1.02), Y(1.14), 0, 0.17, 'copper'); } else { f.box(0, m - 0.6, 0, Y(1.02), 0, 0.12, 'copper'); f.box(m + 0.6, L, 0, Y(1.02), 0, 0.12, 'copper'); f.box(m - 0.6, m + 0.6, 0, Y(0.72), 0, 0.32, 'copper'); }
      if (i < 2) { sash(f, low, {frame: K, mull: [0], bars: [Y(2.15)], edge: 0.08}); rail(f, [m - 0.565, 0.02], [m + 0.565, 0.02], Y(1.25), Y(2.08), 9, 'dark', 0.03); f.box(m - 0.565, m + 0.565, Y(1.62), Y(1.67), 0.0, 0.05, 'dark'); }
      else { f.face(low, [rect(m - 0.45, m + 0.45, Y(2.3), Y(2.68)), rect(m - 0.38, m - 0.05, Y(1.35), Y(2.15)), rect(m + 0.05, m + 0.38, Y(1.35), Y(2.15))], -0.14, G); for (const r of [rect(m - 0.45, m + 0.45, Y(2.3), Y(2.68)), rect(m - 0.38, m - 0.05, Y(1.35), Y(2.15)), rect(m + 0.05, m + 0.38, Y(1.35), Y(2.15))]) { f.rim(r, -0.24, -0.14, G, true); f.face(r, [], -0.24, 'glass'); } for (const s of [-1, 1]) f.box(m + s * 0.24 - 0.16, m + s * 0.24 + 0.16, Y(0.85), Y(1.2), -0.14, -0.09, G); strokeLetters(f, 'FRANKRIJK', m, Y(2.88), 0.025, 0.13, 'copper', 1.1, 0.09); }
      // balcony slabs with iron railings, tall green doors with a light above
      const s0 = m - 0.78, s1 = m + 0.78; f.run([[0, Y(2.98)], [0.28, Y(2.98)], [0.42, Y(3.08)], [0.42, Y(3.18)], [0, Y(3.18)]], s0, s1, K); f.dentils(s0 + 0.05, s1 - 0.05, Y(2.88), Y(2.98), 0.2, 0.5, 0.24, K); rail(f, [s0 + 0.04, 0.38], [s1 - 0.04, 0.38], Y(3.24), Y(3.98), 12, 'dark', 0.03); rail(f, [s0 + 0.04, 0], [s0 + 0.04, 0.38], Y(3.24), Y(3.98), 2, 'dark', 0.03); rail(f, [s1 - 0.04, 0.38], [s1 - 0.04, 0], Y(3.24), Y(3.98), 2, 'dark', 0.03);
      sash(f, one, {frame: G, mull: [0], bars: [Y(5.72), Y(4.0)], edge: 0.1, bar: 0.1}); f.patch(m - w / 2 + 0.09, m + w / 2 - 0.09, Y(3.28), Y(3.98), -0.2, G); for (const s of [-1, 1]) f.box(m + s * (w / 2 + 0.11) - 0.07, m + s * (w / 2 + 0.11) + 0.07, Y(3.18), Y(6.4), 0, 0.06, K);
      f.band(0.15, L - 0.15, Y(6.42), Y(6.56), 0.08, K); f.run([[0, Y(6.7)], [0.12, Y(6.7)], [0.34, Y(6.92)], [0.4, Y(7.05)], [0, Y(7.08)]], 0.12, L - 0.12, K);
      // stone balustrade of rings
      { const a = 0.2, e = L - 0.2, n = 4, p = (e - a) / n, o = 0.3, y0 = Y(7.08), y1 = Y(7.78); f.box(a, e, y0, y0 + 0.08, o - 0.08, o + 0.02, K); f.box(a, e, y1 - 0.1, y1, o - 0.1, o + 0.05, K); f.face(rect(a, e, y0 + 0.08, y1 - 0.1), Array.from({length: n}, (_, k) => Array.from({length: 10}, (_, j) => [a + (k + 0.5) * p + 0.17 * Math.cos(j * Math.PI / 5), (y0 + y1) / 2 + 0.2 * Math.sin(j * Math.PI / 5)] as P2)), o - 0.02, K); f.patch(a, e, y0 + 0.08, y1 - 0.1, 0.05, 'copper'); for (let k = 0; k < n; k++) f.disc(a + (k + 0.5) * p, (y0 + y1) / 2, 0.08, o - 0.02, K, 6); for (const x of [a, e]) f.box(x - 0.05, x + 0.05, y0, y1, 0, o + 0.03, K); }
      sash(f, two, {frame: K, mull: [0], bars: [Y(9.05)], edge: 0.1}); f.box(m - w / 2 - 0.1, m + w / 2 + 0.1, Y(9.9), Y(10.06), 0, 0.1, K);
      for (const [y0, y1, o] of [[10.25, 10.4, 0.1], [10.4, 10.62, 0.18], [10.62, 10.85, 0.28]]) f.box(0, L, Y(y0), Y(y1), 0, o, K); f.run([[0, Y(10.85)], [0.36, Y(10.95)], [0.42, Y(11.2)], [0.2, Y(11.5)], [0.16, top], [0, top]], -0.12, L + 0.12, K);
    });
    // piers on the corners, with a moulded cap at each storey
    corner.forEach(([u, v], i) => { const p = front(u - 0.5, v, u + 0.5, v), h = i === 0 || i === 3 ? 0.19 : 0.21, t = i === 0 ? 0.68 : i === 3 ? 0.32 : 0.5; for (const [y0, y1, g, o] of [[0, 1.05, 0.07, 0.3], [1.05, 6.55, 0, 0.23], [6.55, 6.78, 0.06, 0.3], [6.78, 9.95, 0, 0.23], [9.95, 10.25, 0.06, 0.3], [10.25, 10.85, 0, 0.26]] as [number, number, number, number][]) p.box(t - h - g, t + h + g, Math.max(0, Y(y0)), Y(y1), -0.1, o, y1 < 1.1 ? 'copper' : K); });
    // mansard behind the parapet, stone dormer and its little temple of a chimney
    const i0: P2[] = [[6.45, 4.2], [8.45, 5.35], [10.0, 5.35], [11.65, 4.3]], y0 = top - 0.35, y1 = Y(14.05), hi: P2[] = [[7.3, 3.3], [8.75, 4.55], [9.7, 4.55], [10.85, 3.3]];
    sheet([[6.0, y0, BACK], [12.07, y0, BACK], ...[...corner].reverse().map(([u, v]) => [u, y0, v] as P3)], 'slate'); for (let i = 1; i < 4; i++) sheet([[i0[i - 1][0], y0, i0[i - 1][1]], [i0[i][0], y0, i0[i][1]], [hi[i][0], y1, hi[i][1]], [hi[i - 1][0], y1, hi[i - 1][1]]], 'slate');
    sheet([[6.02, y0, 4.2], [6.45, y0, 4.2], [7.3, y1, 3.3], [6.02, y1, 3.3]], 'slate'); sheet([[12.05, y0, 4.3], [11.65, y0, 4.3], [10.85, y1, 3.3], [12.05, y1, 3.3]], 'slate'); sheet([[6.02, y1, BACK], [12.05, y1, BACK], [12.05, y1, 3.3], ...[...hi].reverse().map(([u, v]) => [u, y1, v] as P3), [6.02, y1, 3.3]], 'slate');
    body(6.06, 12.05, 5.05, y0, K, K); front(12.05, BACK, 6.02, BACK).face(rect(0, 6.03, y0, y1), [], 0, K); front(6.02, BACK, 6.02, 4.2).face([[0, y0], [4.2 - BACK, y0], [3.3 - BACK, y1], [0, y1]], [], 0, 'slate'); front(12.05, 4.3, 12.05, BACK).face([[0, y0], [4.3 - BACK, y0], [4.3 - BACK, y1], [1.0, y1]], [], 0, 'slate');
    const dr = front(8.2, 5.75, 10.25, 5.75), L = dr.len, hole = rect(L / 2 - 0.52, L / 2 + 0.52, Y(12.1), Y(13.42)); wall(dr, rect(0, L, y0, Y(13.95)), [hole], K); sash(dr, hole, {frame: K, mull: [0], bars: [Y(13.0)], edge: 0.08}); for (const s of [0, 1]) { const x = s ? 10.25 : 8.2, w = s ? front(x, 5.75, x, 4.2) : front(x, 4.2, x, 5.75); w.face(rect(0, w.len, y0, Y(13.95)), [], 0, K); }
    dr.run([[0, Y(13.7)], [0.1, Y(13.7)], [0.22, Y(13.9)], [0.22, Y(14.02)], [0, Y(14.05)]], -0.15, L + 0.15, K); plate(8.05, 10.4, 4.2, 5.78, Y(14.03), K); { const w = front(8.05, 4.2, 8.05, 5.75); w.face(rect(0, 1.55, Y(13.7), Y(14.03)), [], 0, K); const q = front(10.4, 5.75, 10.4, 4.2); q.face(rect(0, 1.55, Y(13.7), Y(14.03)), [], 0, K); under(dr, -0.15, L + 0.15, -1.55, 0, Y(13.7), K); }
    stack(9.22, 5.1, 0.62, 0.6, Y(14.0), Y(14.85), K, K); dr.prism([[L / 2 - 0.42, Y(14.85) + 0.2], [L / 2 + 0.42, Y(14.85) + 0.2], [L / 2, Y(14.85) + 0.5]], -0.95, -0.32, K);
  }

  // ================= 20 GERMANY: red brick, white Gothic bay, hexagonal turret ================================================================
  function germany() {
    const S: Col = 'stone', R: Col = 'red', Y = scale(0.55), top = Y(13.2);
    // flat strip and the canted wall with the door
    const a = front(12.05, 4.88, 12.86, 5.0), f = front(12.86, 5.0, 14.15, 5.92), L = f.len, m = L / 2, door = rect(m - 0.45, m + 0.45, Y(0.8), Y(2.98)), one = rect(m - 0.46, m + 0.46, Y(4.05), Y(6.55)), two = rect(m - 0.44, m + 0.44, Y(7.6), Y(9.85));
    a.face(rect(0, a.len, 0, top), [], 0, R); wall(f, rect(0, L, 0, top), [door, one, two], R); a.box(0, a.len, 0, Y(1.35), 0, 0.08, 'copper'); f.box(0, m - 0.5, 0, Y(1.35), 0, 0.08, 'copper'); f.box(m + 0.5, L, 0, Y(1.35), 0, 0.08, 'copper'); f.box(m - 0.6, m + 0.6, 0, Y(0.8), 0, 0.3, 'copper');
    f.face(door, [rect(m - 0.32, m + 0.32, Y(2.02), Y(2.85))], -0.14, 'gold'); f.rim(rect(m - 0.32, m + 0.32, Y(2.02), Y(2.85)), -0.24, -0.14, 'gold', true); f.patch(m - 0.32, m + 0.32, Y(2.02), Y(2.85), -0.24, 'glass'); f.patch(m - 0.025, m + 0.025, Y(2.02), Y(2.85), -0.17, 'gold'); for (const s of [-1, 1]) for (const y of [0.92, 1.45]) f.box(m + s * 0.19 - 0.14, m + s * 0.19 + 0.14, Y(y), Y(y + 0.42), -0.14, -0.09, 'gold');
    { const h: Hole = {t: m, w: 1.02, y0: Y(2.6), y1: Y(3.32), rise: 0.45, seg: 8}; f.slab([...rect(m - 0.5, m + 0.5, Y(2.98), Y(3.05)).slice(0, 2), [m + 0.5, Y(3.1)], [m + 0.25, Y(3.35)], [m, Y(3.45)], [m - 0.25, Y(3.35)], [m - 0.5, Y(3.1)]], 0, 0.06, S); f.hood(h, S, 0.18, 0.2); for (const s of [-1, 1]) f.box(m + s * 0.62 - 0.12, m + s * 0.62 + 0.12, Y(2.82), Y(3.0), 0, 0.22, S); }
    for (const [r, y1] of [[one, 6.55], [two, 9.85]] as [Ring, number][]) { sash(f, r, {bars: [Y(y1 - 0.85)], edge: 0.11}); f.box(m - 0.62, m + 0.62, r[0][1] - 0.14, r[0][1], 0, 0.13, S); for (const s of [-1, 1]) f.box(m + s * 0.5 - 0.09, m + s * 0.5 + 0.09, r[0][1] - 0.34, r[0][1] - 0.14, 0, 0.1, S); }
    { const y = 6.55; f.box(m - 0.62, m + 0.62, Y(y + 0.42), Y(y + 0.56), 0, 0.12, S); for (const s of [-1, 1]) f.box(m + s * 0.58 - 0.1, m + s * 0.58 + 0.1, Y(y - 0.08), Y(y + 0.42), 0, 0.12, S); }
    // ground floor under the bay
    const G = 5.72, g = front(14.15, G, 17.46, G), W = g.len, C = W / 2, lan = [-1, 0, 1].map(k => pointed(C + k * 1.0, 0.56, Y(1.72), Y(2.45), Y(2.95), 3)); wall(g, rect(0, W, 0, Y(3.6)), lan, R); g.box(0, W, 0, Y(1.3), 0, 0.09, 'copper'); g.box(C - 0.55, C + 0.55, Y(0.75), Y(1.12), 0.09, 0.13, 'dark'); g.band(0, W, Y(1.3), Y(1.68), 0.06, S);
    lan.forEach((r, i) => { sash(g, r, {edge: 0.07, bars: [Y(2.35)]}); surround(g, r, 0.1, 0.07, S); for (const [x0, x1] of [[C + (i - 1) - 0.68, C + (i - 1) - 0.4], [C + (i - 1) + 0.4, C + (i - 1) + 0.68]]) g.box(x0, x1, Y(2.15), Y(2.35), 0, 0.05, S); }); for (const s of [0, 1]) { const w = s ? front(17.46, 6.16, 17.46, G) : front(14.15, G, 14.15, 6.16); w.face(rect(0, w.len, Y(3.45), Y(13.2)), [], 0, S); }
    // the white Gothic bay
    const y = front(14.15, 6.16, 17.46, 6.16), z0 = Y(3.45), lights = [-1, 0, 1].map(k => rect(C + k * 0.99 - 0.43, C + k * 0.99 + 0.43, Y(4.78), Y(7.9))), h3 = [-1, 0, 1].map(k => pointed(C + k * 0.96, 0.84, Y(9.0), Y(10.1), Y(k ? 11.02 : 11.22), 5)); wall(y, rect(0, W, z0, top), [...lights, ...h3], S); under(y, 0, W, -0.44, 0, z0, S);
    lights.forEach(r => sash(y, r, {bars: [Y(6.95)], edge: 0.1, bar: 0.1})); h3.forEach(r => sash(y, r, {edge: 0.08}));
    const tracery = (y0: number, y1: number) => { y.box(0, W, Y(y0), Y(y0) + 0.09, 0, 0.14, S); y.box(0, W, Y(y1) - 0.09, Y(y1), 0, 0.16, S); for (let k = 0; k < 9; k++) { const t = 0.2 + (k + 0.5) * (W - 0.4) / 9, w = (W - 0.4) / 9, n = pointed(t, w * 0.66, Y(y0) + 0.09, Y(y0) + 0.3, Y(y1) - 0.18, 2); y.slab(rect(t - w / 2, t + w / 2, Y(y0) + 0.09, Y(y1) - 0.09), 0, 0.09, S, [n]); y.face(n, [], 0.03, 'copper'); } };
    tracery(3.62, 4.62); tracery(8.08, 8.88); y.dentils(0, W, z0 - 0.17, z0, 0.21, 0.62, 0.05, S, -0.02); y.box(0, W, z0, Y(3.62), 0, 0.09, S);
    for (const s of [0, 1]) { const t = s ? W - 0.1 : 0.1; y.box(t - 0.1, t + 0.1, z0, Y(8.05), 0, 0.12, S); }
    for (const k of [-1.49, -0.5, 0.5, 1.49]) y.box(C + k - 0.055, C + k + 0.055, Y(4.66), Y(7.98), 0, 0.06, S); y.box(0, W, Y(7.95), Y(8.08), 0, 0.2, S);
    for (const k of [0.5, 1.7, 2.75]) { const t = k; g.prism([[t - 0.07, Y(2.95)], [t + 0.07, Y(2.95)], [t + 0.07, z0], [t - 0.07, z0]], 0, 0.16, 'gold'); g.prism([[t - 0.07, z0 - 0.17], [t + 0.07, z0 - 0.17], [t + 0.07, z0], [t - 0.07, z0]], 0.16, 0.42, 'gold'); }
    // great pointed arch over the three lights, ring in its head
    const bow = (hw: number, y0: number, p: number, w: number, out: number) => { const o = pointed(C, hw * 2, y0, y0, p, 7).slice(2), i = pointed(C, (hw - w) * 2, y0, y0, p - w * 1.15, 7).slice(2), r = [...o, ...[...i].reverse()]; y.face(r, [], out, S); y.rim(r, 0, out, S); }; bow(1.56, Y(10.05), Y(11.95), 0.13, 0.1); bow(1.63, Y(10.6), Y(12.45), 0.1, 0.15);
    { const o = Array.from({length: 12}, (_, k) => [C + 0.24 * Math.cos(k * Math.PI / 6), Y(11.52) + 0.24 * Math.sin(k * Math.PI / 6)] as P2), i = o.map(([p, q]) => [C + (p - C) * 0.62, Y(11.52) + (q - Y(11.52)) * 0.62] as P2); y.slab(o, 0, 0.12, S, [i]); y.face(i, [], 0.05, 'glass'); } y.box(0, W, Y(12.7), Y(12.85), 0, 0.1, S);
    // boarded eave on brackets, white dormer with tiled roof
    const ev = Y(13.25), OE = 0.7; for (const k of [0.15, 1.15, 2.15, 3.15]) y.prism([[k - 0.05, ev - 0.5], [k + 0.05, ev - 0.5], [k + 0.05, ev], [k - 0.05, ev]], 0, 0.4, S); y.box(-0.35, W + 0.02, ev, ev + 0.16, 0, OE, 'copper'); under(y, -0.35, W + 0.02, 0, OE, ev, 'copper');
    const e1 = ev + 0.16, ridge = 16.2, rv = 3.1; sheet([[13.8, e1, 6.86], [17.48, e1, 6.86], [17.48, ridge, rv], [13.8, ridge, rv]], 'red'); sheet([[12.05, ridge, rv], [17.48, ridge, rv], [17.48, 15, 1.7], [12.05, 15, 1.7]], 'red'); sheet([[12.05, e1 - 0.35, 4.88], [13.8, e1 - 0.35, 5.8], [13.8, ridge, rv], [12.05, ridge, rv]], 'red'); plate(12.0, 17.46, BACK, 1.7, 15);
    front(13.8, rv, 13.8, 6.86).face([[0, e1 - 0.35], [6.86 - rv, e1 - 0.02], [6.86 - rv, e1], [0, ridge]], [], 0, S); front(17.46, 6.86, 17.46, rv).face([[0, ev], [0.7, ev], [0.7, top], [6.86 - rv, top], [6.86 - rv, ridge], [0, e1]], [], 0, S);
    { const d = front(14.95, 6.0, 16.65, 6.0), w = d.len, r = [-0.42, 0.42].map(k => rect(w / 2 + k - 0.34, w / 2 + k + 0.34, e1 + 0.32, e1 + 1.02)), dh = e1 + 1.3; wall(d, rect(0, w, e1 - 0.02, dh), r, S, 0, 0.16); r.forEach(q => sash(d, q, {edge: 0.07, depth: 0.16})); for (const s of [0, 1]) { const x = s ? 16.65 : 14.95, q = s ? front(x, 6.0, x, 3.8) : front(x, 3.8, x, 6.0); q.face(rect(0, 2.2, e1 - 0.02, dh), [], 0, S); } d.box(-0.15, w + 0.15, dh, dh + 0.1, -0.02, 0.25, S); under(d, -0.15, w + 0.15, -2.2, 0.25, dh, S); sheet([[14.8, dh + 0.1, 6.25], [16.8, dh + 0.1, 6.25], [16.8, dh + 0.6, 4.2], [14.8, dh + 0.6, 4.2]], 'red'); for (const s of [0, 1]) { const x = s ? 16.8 : 14.8, q = s ? front(x, 6.25, x, 4.2) : front(x, 4.2, x, 6.25); q.face(s ? [[0, dh], [2.05, dh], [2.05, dh + 0.6], [0, dh + 0.1]] : [[0, dh], [2.05, dh], [2.05, dh + 0.1], [0, dh + 0.6]], [], 0, S); } d.dentils(-0.15, w + 0.15, dh + 0.1, dh + 0.24, 0.2, 0.55, 0.05, 'red', 0.2); }
    // hexagonal turret on its corbel
    { const c = m, rad = 0.98, o = 0.26, seg = 6, hex = (r: number, yy: number, k: number): P3 => { const g = k * Math.PI / 3 - Math.PI / 2 + Math.PI / 6; return [c + r * Math.cos(g), yy, Math.min(o, r) + r * Math.sin(g)]; }, ringAt = (r0: number, y0: number, r1: number, y1: number, col: Col) => { for (let k = 0; k < seg; k++) f.quad(hex(r0, y0, k + 1), hex(r0, y0, k), hex(r1, y1, k), hex(r1, y1, k + 1), col); };
      for (const [r0, y0, r1, y1] of [[0.02, 9.6, 0.14, 9.75], [0.14, 9.75, 0.2, 10.1], [0.2, 10.1, 0.45, 10.6], [0.45, 10.6, 0.9, 11.0], [0.9, 11.0, 1.05, 11.15], [1.05, 11.15, 1.05, 11.3]]) ringAt(r0, Y(y0), r1, Y(y1), S); ringAt(1.05, Y(11.3), rad, Y(11.32), S);
      for (let k = 0; k < seg; k++) { const p = hex(rad, 0, k), q = hex(rad, 0, k + 1), s = new Front(b, f.at(q[0], q[2]), f.at(p[0], p[2])), l = s.len, r = k > 0 && k < 4 ? [rect(l / 2 - 0.27, l / 2 + 0.27, Y(12.05), Y(14.05))] : []; wall(s, rect(0, l, Y(11.3), Y(14.55)), r, S, 0, 0.14); r.forEach(v => sash(s, v, {edge: 0.07, bars: [Y(13.3)], depth: 0.14})); s.slab(pointed(l / 2, 0.5, Y(11.42), Y(11.55), Y(11.95), 2), 0, 0.05, S); s.box(0, l, Y(12.0) - 0.04, Y(12.0) + 0.04, 0, 0.07, S); }
      ringAt(1.12, Y(14.45), 1.3, Y(14.6), S); ringAt(1.3, Y(14.6), 1.3, Y(14.72), S); ringAt(0.95, Y(14.45), 1.12, Y(14.45), S); ringAt(1.3, Y(14.72), 0.95, Y(15.35), S); ringAt(0.95, Y(15.35), 0.2, Y(15.85), 'blue'); turned(f, c, o, Y(15.8), [[0.22, 0], [0.1, 0.12], [0.14, 0.24], [0.06, 0.36], [0.09, 0.46], [0.001, 0.7]], 'copper', 8); }
    body(12.05, 17.46, 4.86, top, R, R); front(17.46, G, 17.46, 4.86).face(rect(0, G - 4.86, 0, top), [], 0, R); front(17.46, BACK, 12.05, BACK).face(rect(0, 5.41, top, 15), [], 0, R); for (const s of [0, 1]) { const x = s ? 17.46 : 12.05, v = s ? rv : 4.86, w = s ? front(x, v, x, BACK) : front(x, BACK, x, v), t = (p: number) => (s ? v - p : p - BACK), q: Ring = [[t(BACK), top], [t(v), top], [t(rv), ridge], [t(1.7), 15], [t(BACK), 15]]; w.face(s ? [...q].reverse() : q, [], 0, R); }
    stack(13.0, 0.6, 0.9, 0.7, 14.9, 16.9, R, S);
  }
}
