/**
 * Sint Olofskapel (Oudezijds Kapel, 1440), between the Zeedijk and the Sint Olofssteeg. Both street fronts are laid out from Gemeente
 * Amsterdam panoramas (CC BY 4.0) of 14 January 2025, straightened on the walls and scaled by what the same detail shows from three
 * camera positions: b_20250114_1026_Track02_Sphere_00018, _00020, _00022 (steeg) and Track08_Sphere_00122, _00124, _00126 (Zeedijk).
 *
 * Three halls stand side by side. On the steeg each ends in a gable with one great window; on the Zeedijk the middle one stops behind a
 * flat wall, and a low row of rooms runs along the foot. The two long sides are built against neighbours. Ground plan from the BAG ring,
 * ridge heights from the photographs and the clean 3DBAG planes. Native metres: x east, z south, y up from the pavement.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, outline, rect, round, type Col, type Hole, type P2} from './masonry-front-kit';
import {backFace, hull, letters, slabWall, solid} from './shell-front-kit';

type P3 = [number, number, number];
const W1: P2 = [-14.86, -3.5], S1: P2 = [1.8, 16.2], C1: P2 = [19.08, 4.09], N1: P2 = [6.55, -15.65], EAVE = 9.9, CREAM = 'ochre' as Col;

interface Lancet {t: number; w: number; y0: number; spring: number; top: number}
/** Outline of a pointed opening, counter-clockwise from its lower left, grown by `g`. */
function pointed({t, w, y0, spring, top}: Lancet, g = 0, seg = 7): P2[] {
  const half = w / 2 + g, h = Math.max(top - spring + g * 1.25, half * 1.02), c = (h * h - half * half) / (2 * half), r = c + half, end = Math.atan2(h, c);
  const right = Array.from({length: seg + 1}, (_, k) => { const a = end * k / seg; return [t - c + r * Math.cos(a), spring + r * Math.sin(a)] as P2; });
  return [[t - half, y0], [t + half, y0], ...right, ...right.slice(0, -1).reverse().map(([x, y]) => [2 * t - x, y] as P2)];
}
/** Glass, a white frame, stone mullions with round-headed lights, a ring in the head and thin dark saddle bars. */
function glazeLancet(f: Front, n: Lancet, lights: number, depth = 0.3) {
  const o = -depth, inner: Lancet = {...n, y0: n.y0 + 0.14}; f.face(pointed(n), [], o, 'glass'); f.face(pointed(n), [pointed(inner, -0.14)], o + 0.09, 'white');
  const p = (n.w - 0.28) / lights, x0 = n.t - n.w / 2 + 0.14, bar = (a: number, e: number, y0: number, y1: number, d: number, c: Col) => f.box(a, e, y0, y1, o, o + d, c);
  for (let i = 1; i < lights; i++) bar(x0 + i * p - 0.08, x0 + i * p + 0.08, n.y0 + 0.14, n.spring - p / 2 + 0.1, 0.12, 'white');
  for (let y = n.y0 + 1; y < n.spring - 0.3; y += 0.95) bar(x0, x0 + p * lights, y - 0.03, y + 0.03, 0.05, 'dark');
  if (lights < 3) return;
  for (let i = 0; i < lights; i++) { const m0 = x0 + (i + 0.5) * p, r = p / 2, arc = (q: number) => Array.from({length: 7}, (_, k) => { const a = Math.PI * k / 6; return [m0 + q * Math.cos(a), n.spring - p / 2 + q * Math.sin(a)] as P2; }); f.face([...arc(r + 0.05), ...arc(r - 0.09).reverse()], [], o + 0.11, 'white'); }
  const m = n.spring + (n.top - n.spring) * 0.55, q = n.w * 0.15, ring = (r: number) => Array.from({length: 12}, (_, k) => [n.t + r * Math.cos(k * Math.PI / 6), m + r * Math.sin(k * Math.PI / 6)] as P2); f.face(ring(q), [ring(q - 0.13)], o + 0.13, 'white');
  for (const s of [-1, 1]) { const a = n.t + s * n.w * 0.3, y = n.spring + (n.top - n.spring) * 0.08, e = n.t + s * q, u: P2[] = [[a - 0.07, y], [a + 0.07, y], [e + 0.07 * s, m + 0.05], [e - 0.07 * s, m - 0.1]]; f.face(u, [], o + 0.11, 'white'); }
}
/** Dressed stone round a great window: a flat band, blocks along the jambs and a sill. */
function dress(f: Front, n: Lancet, band = 0.34) {
  f.slab(pointed(n, band), 0, 0.07, 'stone', [pointed(n)]); f.box(n.t - n.w / 2 - band - 0.1, n.t + n.w / 2 + band + 0.1, n.y0 - 0.2, n.y0, 0, 0.16, 'stone');
  for (let y = n.y0 + 0.5; y < n.spring; y += 1.1) for (const s of [-1, 1]) { const e = n.t + s * (n.w / 2 + band); f.box(Math.min(e, e + s * 0.2), Math.max(e, e + s * 0.2), y, y + 0.4, 0, 0.06, 'stone'); }
}
/** Two round-headed lights in one stone frame. */
function twin(f: Front, t: number, y0: number, y1: number): Hole[] {
  const pair = [-0.38, 0.38].map(d => round(t + d, 0.58, y0, y1)); for (const h of pair) { f.face(outline(h), [], -0.22, 'glass'); for (const y of [y0 + 0.5, y0 + 1]) f.box(h.t - 0.29, h.t + 0.29, y - 0.02, y + 0.02, -0.22, -0.18, 'dark'); }
  f.slab(outline({t, w: 1.8, y0, y1: y1 + 0.42, rise: 0.75}), 0, 0.08, 'stone', pair.map(h => outline(h))); f.box(t - 1, t + 1, y0 - 0.18, y0, 0, 0.14, 'stone'); return pair;
}
/** Quoins up one edge of a wall; `s` points into the wall. */
const quoins = (f: Front, t: number, s: 1 | -1, y0: number, y1: number) => { for (let i = 0, y = y0; y + 0.45 < y1; y += 0.85, i++) { const w = i % 2 ? 0.62 : 0.36, e = t + s * w; f.box(Math.min(t, e), Math.max(t, e), y, y + 0.42, 0, 0.06, 'stone'); } };
/** A gable outline with little stone shoulders at the eaves, and its stone coping. */
function gable(f: Front, t0: number, t1: number, ridge: number, holes: P2[][], reveals: P2[][]) {
  const c = (t0 + t1) / 2, k = (ridge - EAVE) / (c - t0), ring: P2[] = [[t0, 0], [t1, 0], [t1, EAVE + 0.35], [t1 - 0.45, EAVE + 0.35], [t1 - 0.45, EAVE + 0.45 * k + 0.35], [c + 0.25, ridge + 0.35], [c + 0.25, ridge + 0.75], [c - 0.25, ridge + 0.75], [c - 0.25, ridge + 0.35], [t0 + 0.45, EAVE + 0.45 * k + 0.35], [t0 + 0.45, EAVE + 0.35], [t0, EAVE + 0.35]];
  f.face(ring, [...holes, ...reveals], 0, 'brick'); for (const h of holes) f.rim(h, -0.3, 0, 'brick', true); for (const h of reveals) f.rim(h, -0.14, 0, 'brick', true); f.rim(ring, -0.35, 0, 'brick'); backFace(f, ring, -0.35, 'brick');
  for (const s of [-1, 1]) {
    const e = c + s * (c - t0 - 0.45), y = EAVE + 0.45 * k + 0.35, q: P2[] = [[e, y - 0.2], [e, y + 0.13], [c + s * 0.25, ridge + 0.48], [c + s * 0.25, ridge + 0.13]], r = s > 0 ? q : [...q].reverse(); f.face(r, [], 0.08, 'stone'); f.rim(r, -0.42, 0.08, 'stone'); backFace(f, r, -0.42, 'stone');
    const edge = s > 0 ? t1 : t0; solid(f, Math.min(edge, edge - s * 0.55), Math.max(edge, edge - s * 0.55), EAVE + 0.35, EAVE + 0.55, -0.4, 0.12, 'stone');
    for (const v of [0.35, 0.62]) { const x = c + s * (c - t0) * (1 - v), yy = EAVE + (ridge - EAVE) * v - 0.9; f.box(x - 0.06, x + 0.06, yy, yy + 0.8, 0, 0.09, 'dark'); }
  }
  solid(f, c - 0.36, c + 0.36, ridge + 0.75, ridge + 0.95, -0.42, 0.1, 'stone');
}
/** The little niche high in a gable. */
function niche(f: Front, c: number, y: number): P2[] { const h: Hole = {t: c, w: 0.62, y0: y, y1: y + 0.85, rise: 0.12}; f.face(outline(h), [], -0.3, 'white'); f.surround(h, 'stone', 0.14, 0.06); f.box(c - 0.5, c + 0.5, y - 0.12, y, 0, 0.1, 'stone'); return outline(h); }

/** A stone portal: rusticated pilasters, an arched door with a keystone, entablature and a segmental pediment. `death`: the relief of 1644. */
function portal(f: Front, c: number, scale: number, death: boolean): P2[] {
  const w = 1.5 * scale, door = round(c, w, 0.12, 2.35 * scale), half = w / 2 + 0.62, y = 2.95 * scale, out = 0.42;
  f.slab([[c - half, 0], [c + half, 0], [c + half, y], [c - half, y]], 0, out - 0.12, 'stone', [outline(door)]);
  f.face(outline(door), [], -0.28, 'dark'); f.box(c - 0.03, c + 0.03, 0.15, door.y1 - 0.1, -0.28, -0.22, 'frame'); f.box(c - w / 2 - 0.2, c + w / 2 + 0.2, 0, 0.12, 0, out + 0.3, 'stone');
  const r = w / 2, cy = door.y1 - r;
  for (let k = 0; k < 9; k++) { if (k === 4) continue; const a = Math.PI * (k + 0.5) / 9, d = Math.PI / 9 * 0.4, q = (u: number, v: number): P2 => [c + v * Math.cos(u), cy + v * Math.sin(u)]; f.slab([q(a - d, r), q(a - d, r + 0.55), q(a + d, r + 0.55), q(a + d, r)], out - 0.12, out - 0.04, 'stone'); }
  f.slab([[c - 0.16, door.y1 - 0.05], [c + 0.16, door.y1 - 0.05], [c + 0.26, y], [c - 0.26, y]], out - 0.12, out + 0.12, 'stone');
  for (const s of [-1, 1]) { const x = c + s * (half + 0.22); for (let i = 0; i < 6; i++) f.box(x - 0.24, x + 0.24, 0.02 + i * y * 0.15, i * y * 0.15 + y * 0.13, 0, out, 'stone'); f.box(x - 0.2, x + 0.2, 0, y * 0.9, 0, out - 0.07, 'stone'); f.box(x - 0.3, x + 0.3, y * 0.89, y, 0, out + 0.08, 'stone'); if (death) f.disc(x, y * 0.945, 0.15, out + 0.12, 'stone', 8); }
  const e = half + 0.5; f.box(c - e, c + e, y, y + 0.55, 0, out, 'stone'); f.run([[0, y + 0.55], [out, y + 0.55], [out + 0.22, y + 0.7], [out + 0.22, y + 0.82], [0, y + 0.82]], c - e - 0.18, c + e + 0.18, 'stone');
  const rise = death ? 1.35 : 0.85, W = death ? e - 0.35 : e, arc = (g: number, h: number) => { const R = (g * g + h * h) / (2 * h), m = Math.asin(Math.min(1, g / R)), up = h > g ? Math.PI - m : m; return Array.from({length: 11}, (_, k) => { const a = -up + 2 * up * k / 10; return [c - R * Math.sin(a), y + 0.82 + h - R + R * Math.cos(a)] as P2; }); };
  const outer = [...arc(W, rise)].reverse(), inner = [...arc(W - 0.28, rise - 0.26)].reverse(), ccw = (p: P2[]) => p.reduce((s, a, i) => { const q = p[(i + 1) % p.length]; return s + a[0] * q[1] - q[0] * a[1]; }, 0) > 0 ? p : [...p].reverse();
  f.slab(ccw(outer), 0, out - 0.12, 'stone'); f.slab(ccw([...outer, ...[...inner].reverse()]), out - 0.12, out + 0.2, 'stone');
  if (death) {
    // Skulls and bones under the arch, and the words below them
    for (const [x, v, q] of [[-0.75, 0.2, 0.17], [-0.5, 0.42, 0.18], [-0.2, 0.3, 0.2], [-0.05, 0.62, 0.17], [0.2, 0.35, 0.21], [0.45, 0.5, 0.17], [0.7, 0.22, 0.18], [0.95, 0.14, 0.13], [-1, 0.12, 0.13]]) { const g = new T.IcosahedronGeometry(q, 0); g.translate(c + x, y + 0.86 + v, out - 0.08); f.put(g, 'stone'); }
    f.box(c - 0.95, c + 0.95, y + 0.1, y + 0.46, out, out + 0.05, 'dark'); letters(f, 'SPES ALTERA VITAE', c, y + 0.19, 0.17, 1.6, out + 0.05, out + 0.07, 'gold');
  } else { f.slab(Array.from({length: 10}, (_, k) => [c + 0.42 * Math.cos(k * Math.PI / 5), y + 1.15 + 0.5 * Math.sin(k * Math.PI / 5)] as P2), 0, out + 0.12, 'stone'); f.disc(c, y + 1.15, 0.29, out + 0.17, 'red', 10); letters(f, 'ANNO 1671', c, y + 0.17, 0.2, 1.5, out, out + 0.04, 'stone'); }
  return outline(door);
}

export function buildSintOlofskapel(_w: number, _d: number, b: BuildingTools) {
  // --- Sint Olofssteeg: three gables ----------------------------------------------------------------------------------------------------
  const steeg = new Front(b, W1, S1), V = [0, 8.6, 16.2, steeg.len], ridges = [16.3, 16.6, 17.4], mid = (i: number) => (V[i] + V[i + 1]) / 2;
  {
    const f = steeg, recess: Lancet = {t: 4.3, w: 4.6, y0: 4.35, spring: 9.6, top: 12.4}, pair = [3.12, 5.48].map((t): Lancet => ({t, w: 1.75, y0: 4.35, spring: 9.2, top: 11.2}));
    const door = round(1.45, 1.5, 0.95, 3.45);
    gable(f, V[0], V[1], ridges[0], [portal(f, 4.3, 1.08, false), outline(door), ...twin(f, 6.95, 1.8, 3.35).map(h => outline(h)), niche(f, mid(0), 13.4)], [pointed(recess)]);
    f.face(pointed(recess), pair.map(n => pointed(n)), -0.14, 'brick'); for (const n of pair) { f.rim(pointed(n), -0.3, -0.14, 'stone', true); glazeLancet(f, n, 2); f.slab(pointed(n, 0.16), -0.14, -0.06, 'stone', [pointed(n)]); }
    f.slab(pointed(recess, 0.16), 0, 0.05, 'brick', [pointed(recess)]); f.box(V[0], V[1] - 0.05, 4.1, 4.32, 0, 0.12, 'stone');
    f.glaze(door, {frame: 'white', depth: 0.2, lights: 3, transoms: [1.5, 2.05, 2.6], rail: true}); f.surround(door, 'stone', 0.26, 0.08); f.box(0.3, 2.6, 0.77, 0.95, 0, 0.12, 'stone');
  }
  for (const [i, n, twins] of [[1, {t: 12.4, w: 4.3, y0: 4.45, spring: 9.3, top: 12.2}, [10.75, 13.75]], [2, {t: 20.95, w: 4.7, y0: 4.45, spring: 9.3, top: 12.5}, [17.6]]] as [number, Lancet, number[]][]) {
    gable(steeg, V[i], V[i + 1], ridges[i], [...i === 2 ? [portal(steeg, 20.8, 1.12, false)] : [], pointed(n), ...twins.flatMap(t => twin(steeg, t, 1.85, 3.35).map(h => outline(h))), niche(steeg, mid(i), n.top + 1.2)], []);
    glazeLancet(steeg, n, 5); dress(steeg, n);
  }
  for (const [t, s] of [[0, 1], [V[1], -1], [V[1], 1], [V[2], -1], [V[2], 1], [V[3], -1]] as [number, 1 | -1][]) quoins(steeg, t, s, 0.6, EAVE);
  for (const t of [V[1], V[2]]) { steeg.box(t - 0.22, t + 0.22, EAVE - 0.5, EAVE, 0, 0.35, 'dark'); steeg.box(t - 0.07, t + 0.07, 0.3, EAVE - 0.5, 0, 0.2, 'dark'); }

  // --- Zeedijk: gable over the portal of 1644, the flat middle, the second gable; all a metre behind the low rooms at the foot -----------------------
  const street = new Front(b, C1, N1), wall = new Front(b, street.at(0, -1), street.at(street.len, -1)), U = [0.15, 8.5, 16.2, wall.len];
  for (const [i, ridge, n] of [[0, ridges[2], {t: 4.65, w: 4.3, y0: 4.45, spring: 9, top: 11.9}], [2, ridges[0], {t: 19.4, w: 4, y0: 4, spring: 9.2, top: 12.2}]] as [number, number, Lancet][]) {
    gable(wall, U[i], U[i + 1], ridge, [...i ? [] : [portal(wall, 4.65, 1.02, true)], pointed(n), niche(wall, (U[i] + U[i + 1]) / 2, n.top + 1.2)], []); glazeLancet(wall, n, 5); dress(wall, n);
    quoins(wall, U[i], 1, 3, EAVE); quoins(wall, U[i + 1], -1, 3, EAVE);
  }
  {
    const f = wall, eyes = [10.75, 13.75].map(t => (r: number) => Array.from({length: 14}, (_, k) => [t + r * Math.cos(k * Math.PI / 7), 3.35 + r * Math.sin(k * Math.PI / 7)] as P2)), ring = rect(U[1], U[2], 0, EAVE);
    f.face(ring, eyes.map(e => e(0.42)), 0, 'brick'); f.rim(ring, -0.35, 0, 'brick'); backFace(f, ring, -0.35, 'brick');
    for (const [i, e] of eyes.entries()) { const t = [10.75, 13.75][i]; f.rim(e(0.42), -0.2, 0, 'brick', true); f.face(e(0.42), [], -0.2, 'glass'); f.slab(e(0.58), 0, 0.07, CREAM, [e(0.42)]); f.box(t - 0.42, t + 0.42, 3.32, 3.38, -0.2, -0.12, 'white'); f.box(t - 0.03, t + 0.03, 2.94, 3.76, -0.2, -0.12, 'white'); }
    f.run([[0, 9.1], [0.1, 9.1], [0.14, 9.45], [0.42, 9.62], [0.42, 9.9], [0, 9.95]], U[1] - 0.05, U[2] + 0.05, CREAM);
    for (const t of [9, 15.7]) { f.box(t - 0.06, t + 0.06, 2.9, 5.2, 0, 0.14, 'dark'); f.box(t - 0.3, t + 0.3, 5.2, 5.32, 0, 0.14, 'dark'); }
    f.box(U[1] - 0.07, U[1] + 0.07, 2.9, EAVE, 0, 0.2, 'dark'); for (const t of [7.9]) { f.box(t - 0.25, t + 0.25, 4, 4.5, 0, 0.05, CREAM); f.disc(t, 4.25, 0.16, 0.08, 'gold', 8); }
  }
  // the low rooms
  const low = (t0: number, t1: number, holes: Hole[], fill: (f: Front) => void) => {
    const f = street, H = 2.35, ring = rect(t0, t1, 0, H); f.face(ring, holes.map(h => outline(h)), 0, 'brick'); for (const h of holes) f.rim(outline(h), -0.15, 0, 'brick', true); f.rim(ring, -1, 0, 'brick'); fill(f);
    f.run([[0, H - 0.3], [0.1, H - 0.3], [0.2, H - 0.08], [0.2, H + 0.06], [0, H + 0.06]], t0, t1, CREAM);
    f.quad([t0, H + 0.06, 0.24], [t1, H + 0.06, 0.24], [t1, 2.85, -0.98], [t0, 2.85, -0.98], 'slate'); f.tris([[t0, H + 0.06, 0.24], [t0, 2.85, -0.98], [t0, H, -0.98]], 'brick'); f.tris([[t1, H + 0.06, 0.24], [t1, H, -0.98], [t1, 2.85, -0.98]], 'brick');
  };
  const leaf = (t: number, w: number): Hole => ({t, w, y0: 0.05, y1: 2}), hang = (f: Front, h: Hole) => { f.face(outline(h), [], -0.15, 'green'); f.surround(h, CREAM, 0.1, 0.05); f.box(h.t - 0.02, h.t + 0.02, h.y0, h.y1, -0.15, -0.12, 'dark'); };
  const left = leaf(1.7, 1.2), right = [leaf(11.1, 0.95), leaf(21.6, 1.1)], win = [13.35, 16, 18.65].map(t => ({t, w: 1.25, y0: 0.75, y1: 1.85}) as Hole);
  low(0, 2.86, [left], f => hang(f, left));
  low(6.45, street.len, [...right, ...win], f => {
    for (const h of right) hang(f, h);
    for (const h of win) { f.glaze(h, {frame: 'white', depth: 0.15, lights: 3, transoms: [1.3], rail: true}); f.surround(h, CREAM, 0.08, 0.05); f.box(h.t - 0.75, h.t + 0.75, h.y0 - 0.1, h.y0, 0, 0.1, 'stone'); for (const s of [-1, 1]) f.box(h.t + s * 1.02 - 0.3, h.t + s * 1.02 + 0.3, h.y0, h.y1, 0, 0.07, 'red'); }
    f.box(7.6, 8.5, 0.9, 1.6, 0, 0.05, 'copper');
  });
  { const c: P2[] = [[6.55, -15.65], [3.095, -19.534], [2.428, -18.972], [5.7, -15.11]], f = [0, 1, 2].map(i => new Front(b, c[i], c[i + 1])); f.forEach(w => { w.face(rect(0, w.len, 0, 2.35), [], 0, 'brick'); w.run([[0, 2.05], [0.1, 2.05], [0.2, 2.27], [0.2, 2.41], [0, 2.41]], 0, w.len, CREAM); }); hull(b, [[c.map(([x, z]) => [x, 2.6, z] as P3), 'slate'], [c.map(([x, z]) => [x, 2.36, z] as P3), 'slate'], ...c.map((p, i) => { const q = c[(i + 1) % 4]; return [[[p[0], 2.36, p[1]], [q[0], 2.36, q[1]], [q[0], 2.6, q[1]], [p[0], 2.6, p[1]]] as P3[], 'slate'] as [P3[], Col]; })]); }

  // --- the long sides, against the neighbours -------------------------------------------------------------------------------------------------------
  const E0 = wall.at(0), E1 = wall.at(wall.len); for (const [p, q] of [[S1, E0], [E1, W1]] as [P2, P2][]) { const f = new Front(b, p, q); slabWall(f, rect(0, f.len, 0, EAVE), [], 'brick', 0.2); f.box(0, f.len, EAVE - 0.25, EAVE + 0.02, 0, 0.2, 'dark'); }

  // --- three slate roofs --------------------------------------------------------------------------------------------------------------------------------
  const inA = (t: number) => steeg.at(t, -0.45), inB = (t: number) => wall.at(t, -0.45), at = (p: P2, y: number): P3 => [p[0], y, p[1]];
  const hall = (s0: number, s1: number, n0: number, n1: number, r: number, hip: number) => {
    const [a, c, d, e] = [at(inA(s0), EAVE), at(inA(s1), EAVE), at(inB(n0), EAVE), at(inB(n1), EAVE)], p = at(inA((s0 + s1) / 2), r), m = inB((n0 + n1) / 2), l = Math.hypot(p[0] - m[0], p[2] - m[1]), q: P3 = [m[0] + (p[0] - m[0]) * hip / l, r, m[1] + (p[2] - m[1]) * hip / l];
    hull(b, [[[a, e, q, p], 'slate'], [[c, d, q, p], 'slate'], [[a, c, p], 'brick'], [[d, e, q], hip ? 'slate' : 'brick'], [[a, c, d, e], 'slate']]);
  };
  // the two fronts count from opposite ends
  hall(V[0], V[1], U[2], U[3], ridges[0], 0); hall(V[1], V[2], U[1], U[2], ridges[1], 4); hall(V[2], V[3], U[0], U[1], ridges[2], 0);

  // the bell turret on the middle ridge
  const g = inA(mid(1)), h = inB(mid(1)), x = g[0] + (h[0] - g[0]) * 0.55, z = g[1] + (h[1] - g[1]) * 0.55, Y = ridges[1];
  b.box(x, Y - 1.6, z, 1.5, 2.5, 1.5, 'stone'); b.box(x, Y + 0.9, z, 1.8, 0.2, 1.8, 'stone');
  for (const k of [0, 1, 2, 3, 4, 5]) { const a = k * Math.PI / 3; b.add(new T.CylinderGeometry(0.09, 0.09, 1.7, 5), 'white', x + 0.58 * Math.cos(a), Y + 1.95, z + 0.58 * Math.sin(a)); }
  b.add(new T.CylinderGeometry(0.34, 0.34, 1.7, 6), 'dark', x, Y + 1.95, z); b.add(new T.CylinderGeometry(0.85, 0.85, 0.16, 6), 'white', x, Y + 2.88, z); b.add(new T.ConeGeometry(0.85, 3.6, 6), 'slate', x, Y + 4.76, z);
}
