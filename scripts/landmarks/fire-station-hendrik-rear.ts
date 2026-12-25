/**
 * Brandweerkazerne Hendrik, the sides away from the Rozengracht: the north wall, the west wall over the quay and the long curved rear on
 * the Singelgracht with its hoist bay. Openings are cut into the walls.
 *
 * Read from Gemeente Amsterdam panoramas (CC BY 4.0) of 2021-01-18, TMX7316010203-001967_pano_0000_001079 / _001081 / _001082 / _001083 and
 * TMX7316010203-001968_pano_0000_000001 / _000005, and of 2022-06-22, TMX7316010203-002619_pano_0032_000003. In 2025 the rear stood behind the
 * builders' sheds. Heights in metres over the yard; on _001082 the horizon lies 0.3 m under it and a metre at the wall is 24.4 px.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, rect, roof, type Hole, type P2} from './masonry-front-kit';
import source from './fire-station-hendrik-footprints.json';

const RING = source.nativeRing.slice(0, -1) as P2[];
/** Surveyed roof parts of the hoist bay (its bent mansard), drawn here as one body. */
export const REAR_PARTS = new Set([112, 113, 118]);
/** Outline edges drawn here: the north wall 3-4, the west wall 5-6, the curved rear 8-30. */
const REAR_EDGES = RING.map((p, i) => [p, RING[(i + 1) % RING.length]] as const).filter((_, i) => (i >= 3 && i <= 6) || (i >= 8 && i <= 30));
const off = (p: P2, a: P2, e: P2) => {
  const dx = e[0] - a[0], dz = e[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(a[0] + t * dx - p[0], a[1] + t * dz - p[1]);
};
/** Does a roof part's edge lie on one of the walls drawn here? */
export function onRearWall(p: P2, q: P2): boolean {
  const near = (v: P2) => REAR_EDGES.some(([a, e]) => off(v, a, e) < 0.2);
  return near(p) && near(q) && near([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]);
}
/** `n` equal chords along the outline from corner i to corner j: the rear bends by a degree or two every 1.2 m, a bay is one flat wall. */
function chords(i: number, j: number, n: number): P2[] {
  const pts = RING.slice(i, j + 1), run = [0]; for (let k = 1; k < pts.length; k++) run.push(run[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
  return Array.from({length: n + 1}, (_, m) => { const s = run[run.length - 1] * m / n; let k = 1; while (k < run.length - 1 && run[k] < s) k++; const t = (s - run[k - 1]) / (run[k] - run[k - 1]); return [pts[k - 1][0] + t * (pts[k][0] - pts[k - 1][0]), pts[k - 1][1] + t * (pts[k][1] - pts[k - 1][1])]; });
}

export function hendrikRear(b: BuildingTools) {
  const F = (a: P2, e: P2) => new Front(b, a, e), EAVE = 13.12;
  const light = (f: Front, h: Hole, lights = 1, transoms: number[] = [], depth = 0.14, o = 0) => f.glaze(h, {lights, transoms, frame: 'white', bar: 0.09, depth}, o);
  /** White eaves board under the roof edge. */
  const eaves = (f: Front, y = EAVE) => f.box(-0.03, f.len + 0.03, y - 0.27, y + 0.02, 0, 0.28, 'gold');
  /** Two casements side by side under one white lintel, over a dark sill. */
  const pair = (t: number, y: number): Hole[] => [-0.62, 0.62].map(k => ({t: t + k, w: 0.96, y0: y, y1: y + 1.55}));
  const trim = (f: Front, t: number, y: number) => { f.box(t - 1.25, t + 1.25, y + 1.55, y + 1.78, 0, 0.07, 'white'); f.box(t - 1.18, t + 1.18, y - 0.1, y, 0, 0.09, 'ochre'); };

  // --- curved rear, north of the hoist: three bays of four storeys ---------------------------------------------------------------------------
  const SILLS = [10.85, 7.75, 4.65, 1.5], A = chords(8, 14, 3);
  for (let k = 0; k < 3; k++) {
    const f = F(A[k], A[k + 1]), c = f.len / 2, holes = SILLS.flatMap(y => pair(c, y));
    f.wall(rect(0, f.len, 0, EAVE), holes, 'brick', 0, 0.14); holes.forEach(h => light(f, h)); SILLS.forEach(y => trim(f, c, y)); eaves(f);
    f.column(f.len - 0.02, 0.1, 0, EAVE - 0.3, 0.055, 'ochre', 6); f.band(0, f.len, 0, 0.25, 0.06, 'ochre');
  }
  // --- south of it: five bays, two storeys of windows over the red doors of the engine hall -----------------------------------------------------
  const B = chords(17, 31, 5);
  for (let k = 0; k < 5; k++) {
    const f = F(B[k], B[k + 1]), L = f.len, c = L / 2, holes = SILLS.slice(0, 2).flatMap(y => pair(c, y)), gate: Hole = {t: c, w: L - 0.62, y0: 0.02, y1: 4.55};
    f.wall(rect(0, L, 0, EAVE), [...holes, gate], 'brick', 0, 0.3); holes.forEach(h => light(f, h, 1, [], 0.3)); SILLS.slice(0, 2).forEach(y => trim(f, c, y)); eaves(f);
    f.blind(gate, 'pink', 0.3); for (let i = 1; i < 6; i++) f.box(0.31, L - 0.31, i * 0.755, i * 0.755 + 0.07, -0.3, -0.24, 'bronze');
    f.box(0, L, 4.55, 4.8, 0, 0.09, 'white'); f.column(L - 0.02, 0.1, 0, EAVE - 0.3, 0.055, 'ochre', 6);
  }

  // --- hoist bay: white concrete posts and beams, glass on two floors, a loading door under the hoist, zinc mansard -----------------------------
  {
    const a = RING[15], e = RING[16], f = F(a, e), L = f.len, TOP = 13.55, D = 3.3, P = 0.34, w = (L - 4 * P) / 3, o = -0.16;
    const post = (i: number) => i * (w + P), mid = (i: number) => post(i) + P + w / 2;
    const glass = [0, 1, 2].flatMap(i => [{t: mid(i), w, y0: 4.75, y1: 6.6}, {t: mid(i), w, y0: 8.0, y1: 9.95}] as Hole[]), load: Hole = {t: mid(1), w, y0: 10.95, y1: 13.1}, door: Hole = {t: mid(1), w, y0: 0.05, y1: 2.95};
    f.wall(rect(0, L, 0, TOP), [...glass, load, door], 'brick', o, 0.12);
    glass.forEach(h => light(f, h, 2, [h.y1 - 0.5], 0.12, o));
    for (const h of [load, door]) { f.blind(h, 'bronze', 0.12, o); f.box(h.t - 0.035, h.t + 0.035, h.y0, h.y1, o - 0.12, o - 0.04, 'ochre'); }
    for (let i = 0; i < 4; i++) f.box(post(i), post(i) + P, 0, TOP, o, 0.02, 'gold');
    for (const [y0, y1] of [[13.1, TOP], [9.95, 10.2], [7.72, 8.0], [6.6, 6.85], [4.45, 4.75]]) for (let i = 0; i < 3; i++) f.box(post(i) + P, post(i + 1), y0, y1, o, -0.02, 'gold');
    f.box(post(1) + P, post(2), 10.2, 10.95, o, 0.0, 'gold');
    // its sides, up from the yard and in over the main roof
    const n = [f.at(0, 1)[0] - a[0], f.at(0, 1)[1] - a[1]], inn = (p: P2, d: number): P2 => [p[0] - n[0] * d, p[1] - n[1] * d], a2 = inn(a, D), e2 = inn(e, D);
    const ls = F(a2, a), rs = F(e, e2), bk = F(e2, a2);
    for (const s of [ls, rs]) { s.face(rect(0, D, 0, TOP), [], 0, 'brick'); s.box(0, D, TOP - 0.28, TOP, 0, 0.06, 'gold'); }
    ls.box(D - 0.34, D, 0, TOP - 0.28, 0, 0.06, 'gold'); rs.box(0, 0.34, 0, TOP - 0.28, 0, 0.06, 'gold'); bk.face(rect(0, L, 0, TOP), [], 0, 'slate');
    rs.column(0.75, 0.12, 5.4, TOP - 0.2, 0.07, 'ochre', 6);
    const lo: P2[] = [f.at(-0.12, 0.1), f.at(L + 0.12, 0.1), rs.at(D, 0.12), ls.at(0, 0.12)], hi: P2[] = [f.at(0.42, -0.5), f.at(L - 0.42, -0.5), f.at(L - 0.42, -D + 0.1), f.at(0.42, -D + 0.1)], HT = 15.4;
    roof(b, lo.map(p => [p[0], TOP - 0.01, p[1]] as [number, number, number]), 'gold');
    lo.forEach((p, i) => { const j = (i + 1) % 4, q = lo[j]; roof(b, [[p[0], TOP + 0.01, p[1]], [q[0], TOP + 0.01, q[1]], [hi[j][0], HT, hi[j][1]], [hi[i][0], HT, hi[i][1]]], 'slate'); });
    roof(b, hi.map(p => [p[0], HT, p[1]] as [number, number, number]), 'slate');
    // standing seams, and the open dormer that carries the hoist
    for (let i = 0; i < 9; i++) { const u = i / 8, p = 0.05 + u * (L - 0.1), q = 0.45 + u * (L - 0.9); if (Math.abs(p - L / 2) < 0.8) continue; f.quad([p - 0.03, TOP + 0.02, 0.17], [p + 0.03, TOP + 0.02, 0.17], [q + 0.03, HT + 0.02, -0.42], [q - 0.03, HT + 0.02, -0.42], 'copper'); }
    const c = L / 2, dw = 0.68, dt = 15.75, hole: Hole = {t: c, w: 0.96, y0: TOP + 0.35, y1: dt - 0.18};
    f.wall(rect(c - dw, c + dw, TOP, dt), [hole], 'copper', 0.12, 0.5); f.blind(hole, 'copper', 0.5, 0.12);
    f.quad([c - dw, TOP, -1.6], [c - dw, TOP, 0.12], [c - dw, dt, 0.12], [c - dw, dt, -1.6], 'slate'); f.quad([c + dw, TOP, 0.12], [c + dw, TOP, -1.6], [c + dw, dt, -1.6], [c + dw, dt, 0.12], 'slate');
    f.quad([c + dw, TOP, -1.6], [c - dw, TOP, -1.6], [c - dw, dt, -1.6], [c + dw, dt, -1.6], 'slate'); f.prism(rect(c - dw - 0.1, c + dw + 0.1, dt, dt + 0.1), -1.7, 0.22, 'copper');
    f.box(c - 0.13, c + 0.13, 14.5, 14.76, -0.38, 0.95, 'ochre'); f.prism(rect(c - 0.22, c + 0.22, 14.0, 14.5), 0.5, 0.95, 'ochre');
  }

  // --- north block ------------------------------------------------------------------------------------------------------------------------------
  /** A bay of the white frame round the ground floor. */
  const frame = (f: Front, bays: number, corner = false) => {
    const L = f.len; f.box(0, L, 4.4, 4.78, 0, 0.12, 'gold');
    for (let k = 0; k <= bays; k++) { const t = Math.min(L - 0.18, Math.max(0.18, L * k / bays)); f.box(t - 0.18, t + 0.18, 0, 4.4, 0, 0.12, 'gold'); }
    if (corner) f.box(L, L + 0.12, 0, 4.78, -0.02, 0.12, 'gold');
  };
  const N0 = RING[3], N1 = RING[4], C = RING[5], E = RING[7];
  /** Raking white coping along a wall's top. */
  const coping = (f: Front, t0: number, y0: number, t1: number, y1: number) => f.prism([[t0, y0 - 0.26], [t1, y1 - 0.26], [t1, y1 + 0.09], [t0, y0 + 0.09]], -0.12, 0.16, 'gold');
  {
    // Marnixstraat side: seven bays; lights under the beam, and a level row of three-light windows on the first floor
    const f3 = F(N0, N1), f4 = F(N1, C), L3 = f3.len, L4 = f4.len, RT = 2.44;
    for (const [f, bays, ring] of [[f3, 1, [[0, 0], [L3, 0], [L3, 14.22], [0.28, 11.48], [0, 11.42]]], [f4, 6, [[0, 0], [L4, 0], [L4, 11.2], [RT, 15.68], [0, 14.22]]]] as [Front, number, P2[]][]) {
      const w = f.len / bays, low: Hole[] = [], up: Hole[] = [];
      for (let k = 0; k < bays; k++) { const t = w * (k + 0.5); low.push({t, w: w - 0.62, y0: 3.2, y1: 4.32}); up.push({t, w: Math.min(2.45, w - 0.72), y0: 8.35, y1: 10.45}); }
      f.wall(ring, [...low, ...up], 'brick', 0, 0.16);
      low.forEach(h => { light(f, h, 4, [], 0.16); f.box(h.t - h.w / 2, h.t + h.w / 2, 3.12, 3.2, 0, 0.08, 'ochre'); });
      up.forEach(h => { light(f, h, 3, [], 0.16); f.box(h.t - h.w / 2 - 0.12, h.t + h.w / 2 + 0.12, 10.45, 10.66, 0, 0.07, 'white'); f.box(h.t - h.w / 2 - 0.05, h.t + h.w / 2 + 0.05, 8.25, 8.35, 0, 0.08, 'ochre'); });
      frame(f, bays, f === f4);
    }
    coping(f3, 0, 11.42, L3, 14.24); coping(f4, 0, 14.24, RT, 15.7); coping(f4, RT, 15.7, L4 + 0.12, 11.18);
  }
  {
    // quay side: brick over the same white frame, windows and one door between the posts
    const f = F(C, E), L = f.len, w = L / 6, t = (k: number) => w * (k + 0.5), big = [0, 1, 5].map(k => ({t: t(k), w: w - 0.4, y0: 1.25, y1: 4.35} as Hole)), high = [2, 3].map(k => ({t: t(k), w: w - 0.4, y0: 2.9, y1: 4.35} as Hole)), door: Hole = {t: t(4) - 0.1, w: 1.15, y0: 0.05, y1: 2.75};
    f.wall([[0, 0], [L, 0], [L, 11.42], [0, 11.2]], [...big, ...high, door], 'brick', 0, 0.16);
    big.forEach(h => { light(f, h, 2, [3.1], 0.16); f.box(h.t - h.w / 2, h.t + h.w / 2, 0, 1.25, 0, 0.06, 'gold'); }); high.forEach(h => { light(f, h, 1, [], 0.16); f.box(h.t - h.w / 2, h.t + h.w / 2, 2.8, 2.9, 0, 0.08, 'ochre'); });
    f.blind(door, 'bronze', 0.16); f.box(t(4) - w / 2 + 0.18, t(4) + w / 2 - 0.18, 2.75, 4.4, 0, 0.06, 'gold');
    frame(f, 6); coping(f, -0.12, 11.2, L + 0.1, 11.42);
    f.column(0.42, 0.1, 4.78, 11.0, 0.055, 'ochre', 6); f.column(L * 0.55, 0.1, 4.78, 11.0, 0.055, 'ochre', 6);
  }
  // the tower at the canal end: a pale coping on its brick
  const cap = (source.surveyRoofParts.find(p => p.index === 114)!.rings[0] as number[][]).map(p => new T.Vector2(p[0], p[2])), c = cap.reduce((v, p) => v.add(p), new T.Vector2()).multiplyScalar(1 / cap.length);
  const grown = cap.map(p => p.clone().sub(c).multiplyScalar(1.14).add(c)), g = new T.ExtrudeGeometry(new T.Shape(grown), {depth: 0.24, bevelEnabled: false}); g.rotateX(Math.PI / 2); g.translate(0, 17.42, 0); b.add(g, 'stone');
}
