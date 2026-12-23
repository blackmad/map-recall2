/**
 * Treehouse NDSM: sixteen studio buildings (BAG 0363100012252476 to ...2493) of stacked containers, painted timber cabins and two
 * steel halls behind a fence of black posts, with TREEHOUSE in white planks over the way in.
 *
 * Outlines BAG, eaves and ridges 3DBAG and photo. Every street side was read off rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * 2025-09-16, run recording_2025-09-16_08-34-03: north _00186 to _00194, east _00176 to _00182, south _00163 to _00171, west _00152 to
 * _00158, corners _00161, _00174, _00184, _00197. The cabins are painted a different colour on each side. Walls on the inner lanes can't
 * be seen from any street: they carry the same windows as the street sides.
 *
 * Native metres from the anchor, x east, z south.
 */
import type * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import data from './treehouse-ndsm-footprints.json';
import {Front, rect, roof, strokeLetters, type Col, type Hole, type P2} from './masonry-front-kit';

type P3 = [number, number, number];
const FENCE = 3.8, OUT = 0.45, LOWER = 2.62;
const hole = (t: number, w: number, y0: number, y1: number): Hole => ({t, w, y0, y1});
const lerp = (a: P2, b: P2, k: number): P2 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
const dist = (a: P2, b: P2) => Math.hypot(b[0] - a[0], b[1] - a[1]);

export function buildTreehouseNdsm(_w: number, _d: number, tools: BuildingTools) {
  const ring = (id: string): P2[] => data.buildings.find(b => b.id.endsWith(id))!.outline[0].map(p => [p[0], p[1]] as P2);
  /** Tools that note on each piece which building it belongs to (`scripts/check-treehouse-ndsm-geometry.ts` reads it). */
  const own = (pandId: string, role: string): BuildingTools => ({...tools, add: (g: T.BufferGeometry, c: Col, x?: number, y?: number, z?: number, a?: number) => { g.userData.role = role; g.userData.pandId = pandId.length === 4 ? `036310001225${pandId}` : pandId; tools.add(g, c, x, y, z, a); }});

  /** Ribbed steel sheet: flat ribs 5 cm proud with slanted sides. */
  const ribbed = (f: Front, t0: number, t1: number, y0: number, y1: number | ((t: number) => number), c: Col, pitch = 0.3, o = 0) => {
    const n = Math.max(1, Math.round((t1 - t0) / pitch)), p = (t1 - t0) / n, Y = typeof y1 === 'number' ? () => y1 : y1, v: P3[] = [];
    const strip = (a: number, oa: number, e: number, oe: number) => v.push([a, y0, oa], [e, y0, oe], [e, Y(e), oe], [a, y0, oa], [e, Y(e), oe], [a, Y(a), oa]);
    for (let i = 0; i < n; i++) { const a = t0 + i * p, q = o - 0.05; strip(a, q, a + p * 0.34, q); strip(a + p * 0.34, q, a + p * 0.5, o); strip(a + p * 0.5, o, a + p * 0.84, o); strip(a + p * 0.84, o, a + p, q); }
    f.tris(v, c);
  };

  // --- timber cabins -----------------------------------------------------------------------------------------------------------------------------
  interface Side {c: Col; upper?: number[]; lower?: number[]; tri?: Col; frame?: Col; door?: number; plain?: boolean}
  const LIGHT = 0.74;
  /** A cabin wall in its own paint: upper lights in pairs under the eaves, lower windows, slim boards over the panel joints. */
  const cabinWall = (id: string, a: P2, b: P2, s: Side, eave: number, ridge: number | null, y0 = 0) => {
    const f = new Front(own(id, 'studio-wall'), a, b), trim = new Front(own(id, 'trim'), a, b), L = f.len;
    const up = (s.upper ?? []).map(t => hole(t, LIGHT, 3.95, 5.08)), lo = (s.lower ?? []).map(t => hole(t, 0.7, 1.32, 2.5)), door = s.door === undefined ? [] : [hole(s.door, 0.95, 0.06, 2.2)];
    const holes = [...up, ...lo, ...door].filter(h => h.y0 >= y0 && h.t - h.w / 2 > 0.12 && h.t + h.w / 2 < L - 0.12);
    f.wall(rect(0, L, y0, eave), holes, s.c, 0, 0.12);
    if (ridge !== null) {
      f.face([[0, eave], [L, eave], [L / 2, ridge]], [], 0, s.tri ?? s.c); trim.box(0, L, eave - 0.05, eave + 0.05, 0, 0.06, s.c);
    }
    for (const h of holes) { const fc = h.y0 > 3 ? s.frame ?? s.c : s.c; trim.glaze(h, {frame: fc, depth: 0.12, lights: 1, bar: 0.07, transoms: h.y0 < 1 ? [1.0] : []}); trim.surround(h, fc, 0.08, 0.06); if (h.y0 > 1) trim.box(h.t - h.w / 2 - 0.1, h.t + h.w / 2 + 0.1, h.y0 - 0.08, h.y0, 0, 0.09, fc); }
    if (y0 < 1) trim.box(0, L, 2.72, 2.86, 0, 0.07, s.c);
    const n = s.plain ? 0 : Math.round(L / 1.45);
    for (let i = 1; i < n; i++) { const t = L * i / n; for (const [p, q] of [[Math.max(y0, 0.05), 2.7], [2.88, eave - 0.08]]) if (q > p && !holes.some(h => Math.abs(h.t - t) < h.w / 2 + 0.16 && h.y0 < q && h.y1 > p)) trim.box(t - 0.03, t + 0.03, p, q, 0, 0.055, s.c); }
  };
  /** Pairs of upper lights and single lower windows for a wall nobody can photograph. */
  const guess = (c: Col, L: number, door = true): Side => {
    const n = Math.max(1, Math.round(L / 2.8)), mid = Array.from({length: n}, (_, i) => L * (i + 0.5) / n);
    return {c, plain: true, upper: mid.flatMap(t => [t - 0.47, t + 0.47]), lower: door ? mid.slice(1) : mid, ...(door ? {door: mid[0]} : {})};
  };
  /** Gabled roof of thin sheets on a four-cornered plan; `r` runs with its long sides first (r0-r1 and r2-r3). */
  const gable = (id: string, r: P2[], eave: number, ridge: number, c: Col, side = 0.38, end = 0.28) => {
    const b = own(id, 'roof'), u = own(id, 'trim'), L = dist(r[0], r[1]), W = dist(r[1], r[2]), slope = (ridge - eave) / (W / 2);
    const m0 = lerp(r[0], r[3], 0.5), m1 = lerp(r[1], r[2], 0.5), e = end / L, top0 = lerp(m0, m1, -e), top1 = lerp(m1, m0, -e), th = 0.1;
    for (const [p, q] of [[r[0], r[1]], [r[3], r[2]]] as const) {
      const k = side / (W / 2), pe = lerp(lerp(p, q, -e), top0, -k), qe = lerp(lerp(q, p, -e), top1, -k), low = eave - slope * side + 0.02, hi = ridge + 0.02;
      roof(b, [[pe[0], low + th, pe[1]], [qe[0], low + th, qe[1]], [top1[0], hi + th, top1[1]], [top0[0], hi + th, top0[1]]], c);
      // underside, eaves edge and verges
      const f = new Front(u, [0, 0], [1, 0]), V = (x: P2, y: number): P3 => [x[0], y, x[1]], quad = (A: P3, B: P3, C: P3, D: P3) => { f.quad(A, B, C, D, 'concrete'); };
      const flip = (qe[0] - pe[0]) * (top0[1] - pe[1]) - (qe[1] - pe[1]) * (top0[0] - pe[0]) > 0, q4 = (A: P3, B: P3, C: P3, D: P3) => (flip ? quad(A, B, C, D) : quad(D, C, B, A));
      q4(V(pe, low), V(qe, low), V(top1, hi), V(top0, hi)); q4(V(pe, low + th), V(qe, low + th), V(qe, low), V(pe, low));
      q4(V(top0, hi + th), V(pe, low + th), V(pe, low), V(top0, hi)); q4(V(qe, low + th), V(top1, hi + th), V(top1, hi), V(qe, low));
    }
  };
  /** Walls in the order of `r`: long side r0-r1, end r1-r2, long side r2-r3, end r3-r0. */
  const cabin = (id: string, r: P2[], sides: [Side, Side, Side, Side], eave = 5.6, ridge = 6.55, col: Col = 'slate') => {
    r.forEach((p, i) => cabinWall(id, p, r[(i + 1) % 4], sides[i], eave, i % 2 ? ridge : null)); gable(id, r, eave, ridge, col);
  };
  /** The four corners of a building, clockwise from above (every wall seen from outside with its viewer's left first). The village stands on one grid, 11.5 degrees off the compass. */
  const corners = (id: string): P2[] => {
    const p = ring(id), far = (sx: number, sz: number) => p.reduce((m, q) => { const v = (r: P2) => sx * (0.98 * r[0] + 0.2 * r[1]) + sz * (-0.2 * r[0] + 0.98 * r[1]); return v(q) > v(m) ? q : m; });
    return [far(-1, 1), far(1, 1), far(1, -1), far(-1, -1)];
  };
  /** Turn a ring so that it starts with the edge whose outward side faces (nx, nz). */
  const facing = (r: P2[], nx: number, nz: number): P2[] => {
    const score = r.map((p, i) => { const q = r[(i + 1) % r.length], l = dist(p, q); return (-(q[1] - p[1]) * nx + (q[0] - p[0]) * nz) / l; }), k = score.indexOf(Math.max(...score));
    return r.map((_, i) => r[(i + k) % r.length]);
  };
  const north = (id: string) => facing(corners(id), 0, -1);
  const at = (t0: number, ts: number[]) => ts.map(t => t - t0);

  // North row, from the viewer's left: green, yellow, pale blue, salmon. Places along the row from its north-east corner, read off the photo.
  cabin('2480', north('2480'), [{c: 'green', upper: [1.75, 2.7, 5.55, 6.5, 8.35, 9.32], lower: [3.7, 5.55, 7.4, 9.3]}, guess('blue', 4.9, false), guess('green', 10.8), {c: 'blue', tri: 'concrete', upper: [2.35, 3.3], lower: [2.8]}]);
  cabin('2479', north('2479'), [{c: 'gold', upper: at(12.75, [13.75, 14.7, 16.75, 17.7, 19.45, 20.4, 22.3, 23.25, 25.15, 26.1]), lower: at(12.75, [14.6, 16.5, 18.35, 20.3, 23.7, 26.0])}, {c: 'stone', upper: [3.6], lower: [1.0]}, guess('gold', 14.7), {c: 'pink', upper: [1.4], lower: [2.6]}]);
  cabin('2476', north('2476'), [{c: 'blue', upper: at(30, [30.75, 31.75, 33.6, 34.6, 36.45, 37.45, 39.35, 40.35]), lower: at(30, [30.8, 32.65, 34.6, 36.5, 38.4, 40.4])}, guess('gold', 5, false), guess('blue', 11.9), {c: 'green', upper: [1.4], lower: [3.6]}]);
  cabin('2477', north('2477'), [{c: 'pink', upper: at(44.3, [45.2, 46.1, 48.0, 48.95, 50.8, 51.75]), lower: at(44.3, [45.9, 47.8, 49.8, 51.7])}, {c: 'green', tri: 'concrete', upper: [1.85, 2.72], lower: [1.8, 2.75]}, guess('pink', 8.9), guess('green', 5, false)]);
  // Cabins behind them, with an end on a street or only on the lanes
  cabin('2486', north('2486'), [guess('pink', 17.7), guess('gold', 6.9, false), guess('gold', 17.7), {c: 'gold', upper: [1.9, 2.85, 4.15, 5.2], lower: [1.6, 3.6]}], 5.6, 6.9);
  cabin('2483', north('2483'), [{c: 'green', upper: [1.6, 2.5, 5.6, 6.5], lower: [2.2, 6.4], door: 4.3}, guess('stone', 5.8, false), guess('green', 8.7), guess('stone', 5.8, false)]);
  cabin('2489', north('2489'), [guess('green', 11.9), {c: 'concrete', upper: [4.0], lower: [1.4, 4.2]}, guess('concrete', 11.9), guess('green', 5.9, false)]);
  // South-west cabin on its row of containers: yellow end, pale blue long side with a strip of vents
  { const r = north('2490'), b = own('2490', 'studio-wall'), y = 5.35, rg = 6.45;
    cabinWall('2490', r[0], r[1], guess('blue', dist(r[0], r[1])), y, null);
    cabinWall('2490', r[1], r[2], {c: 'gold', frame: 'frame', upper: [1.75, 2.75, 3.65, 4.65], lower: [2.2, 3.4]}, y, rg);
    const s = new Front(b, r[2], r[3]), L = s.len, vents = [2.4, 4.3, 6.3, 8.4].map(t => hole(t, 0.75, 4.72, 5.02)), big = hole(0.95, 1.5, 3.55, 4.95);
    ribbed(s, 0, L, 0, LOWER, 'blue'); s.wall(rect(0, L, LOWER, y), [...vents, big], 'blue', 0, 0.12); s.box(0, L, LOWER - 0.05, LOWER + 0.12, 0, 0.09, 'frame');
    vents.forEach(h => s.glaze(h, {frame: 'frame', depth: 0.12, lights: 1, bar: 0.05})); s.glaze(big, {frame: 'frame', depth: 0.12, lights: 2, transoms: [4.0, 4.45], bar: 0.07});
    for (let t = 2.0; t < L; t += 0.95) if (!vents.some(h => Math.abs(h.t - t) < 0.45)) s.box(t - 0.03, t + 0.03, LOWER + 0.12, y - 0.1, 0, 0.055, 'blue');
    cabinWall('2490', r[3], r[0], {c: 'pink', upper: [2.0]}, y, rg); gable('2490', r, y, rg, 'slate');
  }

  // --- container stacks ---------------------------------------------------------------------------------------------------------------------------------
  /** Ends of containers side by side on two layers: ribbed doors between corner posts, a dark gap between the layers. */
  const stack = (f: Front, t0: number, t1: number, layers: Col[], n: number) => {
    const p = (t1 - t0) / n;
    layers.forEach((c, k) => { const y0 = k * (LOWER + 0.06), y1 = y0 + LOWER;
      for (let i = 0; i < n; i++) { const a = t0 + i * p; ribbed(f, a + 0.1, a + p - 0.1, y0, y1, c); for (const [u, v] of [[a, a + 0.1], [a + p - 0.1, a + p]]) f.box(u, v, y0, y1, 0, 0.03, c); }
      f.box(t0, t1, y1 - 0.12, y1, 0, 0.07, c); if (k) f.box(t0, t1, y0 - 0.06, y0, -0.06, 0.015, 'paintBlack');
    });
  };
  const flat = (id: string, r: P2[], y: number, c: Col) => roof(own(id, 'roof'), r.map(([x, z]) => [x, y, z]), c);
  const H2 = 2 * LOWER + 0.06, south = (id: string) => facing(corners(id), 0, 1);
  /** Lane side of a stack: glazed doors below, windows above. */
  const lane = (id: string, a: P2, b: P2, c: Col, top = H2) => { const L = dist(a, b), g = guess(c, L); cabinWall(id, a, b, top < 4 ? {c, lower: g.lower, door: g.door} : g, top, null); };
  { const r = south('2491'); stack(new Front(own('2491', 'studio-wall'), r[0], r[1]), 0, dist(r[0], r[1]), ['ochre', 'ochre'], 9); lane('2491', r[1], r[2], 'ochre'); lane('2491', r[2], r[3], 'ochre'); lane('2491', r[3], r[0], 'pink'); flat('2491', r, H2, 'slate'); }
  { const r = south('2493'); stack(new Front(own('2493', 'studio-wall'), r[0], r[1]), 0, dist(r[0], r[1]), ['copper', 'copper'], 6);
    const e = new Front(own('2493', 'studio-wall'), r[1], r[2]); stack(e, 0, e.len, ['red', 'red'], 1); lane('2493', r[2], r[3], 'copper');
    const w = new Front(own('2493', 'studio-wall'), r[3], r[0]); stack(w, 0, w.len, ['greyBrick', 'greyBrick'], 1); flat('2493', r, H2, 'slate'); }
  { const r = south('2492'); stack(new Front(own('2492', 'studio-wall'), r[0], r[1]), 0, dist(r[0], r[1]), ['concrete'], 1); lane('2492', r[2], r[3], 'concrete', LOWER); flat('2492', r, LOWER, 'slate'); }
  // the white container that closes the lane between the pale blue and the yellow ends
  { const a: P2 = [-20.05, 17.82], b: P2 = [-16.95, 18.47], f = new Front(own('fence', 'fence'), a, b), k = new Front(own('fence', 'fence'), f.at(f.len, -2.4), f.at(0, -2.4));
    stack(f, 0, f.len, ['concrete'], 1); k.wall(rect(0, k.len, 0, LOWER), [], 'concrete'); flat('fence', [a, b, f.at(f.len, -2.4), f.at(0, -2.4)], LOWER, 'slate'); }
  { const r = north('2488'), y = 5.3; r.forEach((p, i) => lane('2488', p, r[(i + 1) % 4], i === 1 ? 'greyBrick' : 'blue', y)); flat('2488', r, y, 'slate'); }
  for (const id of ['2482', '2484']) { const r = north(id), y = 3.1; r.forEach((p, i) => { if (id === '2484' && i === 1) return; lane(id, p, r[(i + 1) % 4], i % 2 ? 'concrete' : 'stone', y); }); flat(id, r, y, 'slate'); }

  // --- west hall: pale steel round a tall glazed front, two navy cabins under its eaves --------------------------------------------------------------------------
  /** Wall of a hall under its gable: height at t. */
  const under = (L: number, m: number, e0: number, e1: number, top: number) => (t: number) => (t < m ? e0 + (top - e0) * t / m : top + (e1 - top) * (t - m) / (L - m));
  const hallRoof = (id: string, a: P2[], ye: [number, number], top: number, over: number) => {
    // a: eave left, ridge, eave right of the street gable, then the same three at the far end, right to left
    const b = own(id, 'roof'), f = new Front(own(id, 'trim'), [0, 0], [1, 0]), V = (p: P2, y: number): P3 => [p[0], y, p[1]], th = 0.14;
    for (const [e, m, fm, fe, y] of [[a[0], a[1], a[4], a[5], ye[0]], [a[2], a[1], a[4], a[3], ye[1]]] as const) {
      const w = dist(e, m), L = dist(e, fe), k = over / w, z = over / L, drop = (top - y) * k;
      const E = lerp(lerp(e, fe, -z), lerp(m, fm, -z), -k), M = lerp(m, fm, -z), F = lerp(lerp(fe, e, -z), lerp(fm, m, -z), -k), N = lerp(fm, m, -z);
      roof(b, [V(E, y - drop + th), V(M, top + th), V(N, top + th), V(F, y - drop + th)], 'slate');
      const flip = (M[0] - E[0]) * (N[1] - M[1]) - (M[1] - E[1]) * (N[0] - M[0]) > 0, q = (A: P3, B: P3, C: P3, D: P3, c: Col) => (flip ? f.quad(A, B, C, D, c) : f.quad(D, C, B, A, c));
      q(V(E, y - drop), V(M, top), V(N, top), V(F, y - drop), 'concrete'); q(V(M, top + th), V(M, top), V(E, y - drop), V(E, y - drop + th), 'concrete'); q(V(F, y - drop + th), V(F, y - drop), V(N, top), V(N, top + th), 'concrete'); q(V(E, y - drop + th), V(E, y - drop), V(F, y - drop), V(F, y - drop + th), 'concrete');
    }
  };
  { const [nw, sw, se, ne] = [[-23.4, -17.1], [-26.5, -2.4], [-14.5, -0.1], [-11.5, -14.7]] as P2[], id = '2481', w = new Front(own(id, 'studio-wall'), nw, sw), L = w.len, top = 8.05, e0 = 5.95, e1 = 6.2, mid = 8.7, Y = under(L, mid, e0, e1, top);
    const g0 = 6.0, g1 = 12.4, G = 3.85;
    const wins = [hole(1.85, 0.95, 3.88, 5.0), hole(4.1, 0.95, 3.88, 5.0)];
    w.wall(rect(0, g0, 0, 5.32), wins, 'greyBrick', 0, 0.12); wins.forEach(h => { w.glaze(h, {frame: 'frame', depth: 0.12, lights: 1, bar: 0.09}); w.surround(h, 'frame', 0.08, 0.06); w.box(h.t - 0.6, h.t + 0.6, 5.0, 5.18, 0, 0.12, 'frame'); });
    for (let t = 0.4; t < g0; t += 0.42) if (!wins.some(h => Math.abs(h.t - t) < 0.66)) w.box(t - 0.03, t + 0.03, 3.6, 5.25, 0, 0.055, 'greyBrick');
    ribbed(w, 0, g0, 5.32, Y, 'concrete', 0.34); ribbed(w, g1, L, 0, Y, 'concrete', 0.34); w.wall(rect(g0, g1, 0, G), [], 'brick');
    // glazed bay under the roof with its rails, posts and truss
    const light: P2[] = [[g0 + 0.1, G + 0.08], [g1 - 0.1, G + 0.08], [g1 - 0.1, Y(g1) - 0.3], [mid, Y(mid) - 0.3], [g0 + 0.1, Y(g0) - 0.3]];
    w.face([[g0, G], [g1, G], [g1, Y(g1)], [mid, top], [g0, Y(g0)]], [light], 0, 'brick'); w.rim(light, -0.3, 0, 'brick', true); w.face(light, [], -0.3, 'glass');
    const V = -0.3;
    for (const y of [G + 0.5, 5.3, 6.55]) w.box(g0 + 0.1, g1 - 0.1, y - 0.06, y + 0.06, V, V + 0.13, 'brick');
    for (let i = 0; i <= 6; i++) { const t = g0 + 0.15 + (g1 - g0 - 0.3) * i / 6; w.box(t - 0.05, t + 0.05, G, 6.5, V, V + 0.11, 'brick'); }
    for (let i = 0; i < 4; i++) { const p = (g1 - g0 - 0.3) / 4, a = g0 + 0.15 + i * p, m = a + p / 2, h = Math.min(Y(a + 0.1), Y(a + p - 0.1)) - 0.34; for (const s of [-1, 1]) { const u = m + s * p / 2, d = s * 0.07; const q: P2[] = [[u - d, 6.6], [u - 2 * d, 6.6], [m - d, h], [m, h]]; w.face(s > 0 ? [...q].reverse() : q, [], V + 0.1, 'stone'); } }
    for (const t of [0.6, 2.8, 5.0, 6.9, 10.6, 12.6, 14.4]) if (t < L) w.box(t - 0.05, t + 0.05, Y(t) - 0.2, Y(t) - 0.06, 0, 0.34, 'concrete');
    const s = new Front(own(id, 'studio-wall'), sw, se), n = new Front(own(id, 'studio-wall'), ne, nw), e = new Front(own(id, 'studio-wall'), se, ne), ho = [2.4, 6.0, 9.6].map(t => hole(t, 2.0, 1.3, 3.5));
    for (const [f, y] of [[s, e1], [n, e0]] as const) { f.wall(rect(0, f.len, 0, y), ho, 'concrete', 0, 0.12); ho.forEach(h => f.glaze(h, {frame: 'frame', depth: 0.12, lights: 3, bar: 0.07})); }
    const el = e.len, Ye = under(el, el - mid, e1, e0, top), eh = [9.0, 12.0].map(t => hole(t, 1.8, 1.2, 3.3)); e.wall([[0, 0], [el, 0], [el, Ye(el)], [el - mid, top], [0, Ye(0)]], eh, 'concrete', 0, 0.12); eh.forEach(h => e.glaze(h, {frame: 'frame', depth: 0.12, bar: 0.07}));
    hallRoof(id, [nw, lerp(nw, sw, mid / L), sw, se, lerp(ne, se, mid / L), ne], [e0, e1], top, 0.45);
  }

  // --- east hall: broad steel gable on the road over dark cladding and an orange workshop front. The photo shows it reaching past the BAG outline on both sides -----
  { const id = '2487', sE: P2 = [24.15, 18.6], nE: P2 = [27.0, 4.35], f = new Front(own(id, 'studio-wall'), sE, nE), L = f.len, u: P2 = [-0.9802, -0.198], back = 12.3, Bk = (p: P2): P2 => [p[0] + u[0] * back, p[1] + u[1] * back];
    const e = 5.25, top = 8.85, m = 7.75, Y = under(L, m, e, 5.35, top), D = 3.65, g0 = 9.15, g1 = L - 0.12, cols = 5, G = g1 - g0;
    ribbed(f, 0, L, D, Y, 'concrete', 0.42); ribbed(f, 0, g0, 0, D, 'brick', 0.42); f.box(0, L, D - 0.06, D + 0.08, 0, 0.07, 'concrete');
    const win = hole((g0 + g1) / 2, G, 0.98, D - 0.06); f.wall(rect(g0, L, 0, D), [win], 'bronze', 0, 0.12); f.patch(g0, g1, win.y0, win.y1, -0.12, 'glass');
    for (let i = 0; i <= cols; i++) { const t = Math.min(g1 - 0.05, Math.max(g0 + 0.05, g0 + G * i / cols)); f.box(t - 0.05, t + 0.05, win.y0, win.y1, -0.12, 0.06, 'red'); f.box(t - 0.05, t + 0.05, 0.02, win.y0, 0, 0.06, 'red'); }
    for (const y of [win.y0, 1.86, 2.76, win.y1 - 0.05]) f.box(g0, g1, y - 0.045, y + 0.045, -0.12, 0.07, 'red');
    f.box(0.12, 0.24, 0, e - 0.2, 0.0, 0.13, 'frame'); f.box(L - 0.1, L + 0.02, 0, e - 0.2, 0, 0.13, 'frame');
    const n = new Front(own(id, 'studio-wall'), nE, Bk(nE)), s = new Front(own(id, 'studio-wall'), Bk(sE), sE), w = new Front(own(id, 'studio-wall'), Bk(nE), Bk(sE)), Yw = under(L, L - m, 5.35, e, top);
    const hi = [8.6].map(t => hole(t, 1.6, 3.95, 4.95));
    for (const g of [n, s]) { const y = g === n ? 5.35 : e; g.wall(rect(0, g.len, D, y), hi, 'concrete', 0, 0.12); g.wall(rect(0, g.len, 0, D), [], 'brick'); hi.forEach(h => g.glaze(h, {frame: 'frame', depth: 0.12, bar: 0.07})); for (let t = 0.5; t < g.len; t += 0.9) if (Math.abs(t - 8.6) > 0.95) g.box(t - 0.04, t + 0.04, 0, y - 0.1, 0, 0.055, 'concrete'); }
    const wh = [hole(5.0, 3.2, 0.08, 3.4), hole(9.6, 2.0, 1.2, 3.4)]; w.wall([[0, 0], [L, 0], [L, Yw(L)], [L - m, top], [0, Yw(0)]], wh, 'concrete', 0, 0.12); wh.forEach(h => w.glaze(h, {frame: 'frame', depth: 0.12, lights: 3, bar: 0.08}));
    hallRoof(id, [sE, f.at(m), nE, Bk(nE), Bk(f.at(m)), Bk(sE)], [e, 5.35], top, 0.4);
  }

  // --- the black fence ------------------------------------------------------------------------------------------------------------------------------------------------
  const F = own('fence', 'fence');
  /** `open`: posts over a dado and a beam, the cabins showing between; `solid`: boards edge to edge; `gate`: a way in, only the beam and the posts above it. */
  const fence = (f: Front, parts: [number, number, 'open' | 'solid' | 'gate'][]) => {
    for (const [t0, t1, kind] of parts) {
      if (kind === 'solid') { f.box(t0, t1, 0, FENCE - 0.06, -0.001, 0.05, 'paintBlack'); f.patch(t1, t0, 0, FENCE - 0.06, -0.001, 'paintBlack'); }
      else { if (kind === 'open') f.prism(rect(t0, t1, 0, 1.05), 0, 0.05, 'paintBlack'); f.prism(rect(t0, t1, 2.82, 3.14), 0, 0.05, 'paintBlack'); f.prism(rect(t0, t1, FENCE - 0.09, FENCE - 0.03), 0, 0.05, 'paintBlack'); }
      const n = Math.round((t1 - t0) / (kind === 'solid' ? 0.42 : 0.225)), p = (t1 - t0) / n, y0 = kind === 'gate' ? 2.76 : 0;
      for (let i = 0; i < n; i++) { const t = t0 + (i + 0.5) * p, w = kind === 'solid' ? 0.1 : 0.035; f.box(t - w, t + w, y0, FENCE, kind === 'solid' ? 0.05 : -0.02, kind === 'solid' ? 0.11 : 0.13, 'paintBlack'); }
    }
  };
  /** A line OUT metres outside the walls from a to b, `x0` and `x1` longer at its ends. */
  const line = (a: P2, b: P2, x0 = OUT, x1 = OUT) => { const f = new Front(F, a, b); return new Front(F, f.at(-x0, OUT), f.at(f.len + x1, OUT)); };
  const N = line([30.7, -14.3], [-21.4, -25.1]), nt = (t: number) => t + OUT;
  fence(N, [[0, nt(11.05), 'open'], [nt(11.05), nt(12.5), 'gate'], [nt(12.5), nt(27.85), 'open'], [nt(27.85), nt(29.75), 'gate'], [nt(29.75), nt(42.0), 'open'], [nt(42.0), nt(43.9), 'gate'], [nt(43.9), N.len, 'open']]);
  // boarded cheeks of the ways in, up to the cabins
  for (const [t, s] of [[11.05, 1], [12.5, -1], [27.85, 1], [29.75, -1], [42.0, 1], [43.9, -1]] as const) { const p = N.at(nt(t), 0), q = N.at(nt(t), -1.5), c = s > 0 ? new Front(F, p, q) : new Front(F, q, p); c.box(0, c.len, 0, 2.82, 0, 0.05, 'paintBlack'); c.patch(c.len, 0, 0, 2.82, -0.001, 'paintBlack'); for (let k = 0; k < 5; k++) c.box(0.15 + k * 0.3, 0.22 + k * 0.3, 0, 2.8, 0.05, 0.1, 'paintBlack'); }
  N.prism(rect(N.len - 0.12, N.len + 0.1, 0, FENCE), -0.12, 0.13, 'paintBlack'); N.prism(rect(-0.1, 0.12, 0, FENCE), -0.12, 0.13, 'paintBlack'); // corner posts
  // braces from the posts back to the walls behind them
  const brace = (f: Front, ts: number[], d = 0.75) => ts.forEach(t => f.box(t - 0.04, t + 0.04, 2.9, 3.02, -d, 0, 'paintBlack'));
  brace(N, [1.5, 5.5, 9.5, 14.5, 20, 26, 32, 37, 41.5, 45.6, 49, 52].map(nt));
  // the name in planks across the entrance, and the programme beside it
  [...'TREEHOUSE'].forEach((ch, i) => strokeLetters(N, ch, nt([22.6, 23.85, 25.0, 26.2, 27.35, 28.55, 29.75, 30.95, 32.1][i]), 3.4, 0.19, 1.22, 'concrete', 1, 0.1));
  N.box(nt(26.4), nt(27.15), 0.62, 2.72, 0.13, 0.2, 'stone'); N.box(nt(26.48), nt(27.07), 1.0, 2.4, 0.2, 0.23, 'paintBlack');
  for (let k = 0; k < 6; k++) N.box(nt(26.56), nt(26.9) + (k % 2) * 0.08, 1.12 + k * 0.2, 1.18 + k * 0.2, 0.23, 0.26, 'stone');
  // west side, bending a little at the corner of the hall
  const bend: P2 = [-26.5, -2.4], W = line([-21.4, -25.1], bend, OUT, 0), W2 = line(bend, [-29.6, 15.8], 0, OUT);
  fence(W, [[0, nt(8.0), 'open'], [nt(8.0), W.len, 'solid']]); fence(W2, [[0, 3.6, 'solid'], [3.6, W2.len, 'open']]);
  brace(W, [1.2, 4.0, 9.5, 21.5].map(nt)); brace(W2, [5.0, 8.5, 13.5, 17.0], 0.9);
  W.box(nt(15.5), nt(19.8), 0.08, FENCE + 0.03, 0.05, 0.15, 'paintBlack'); W.box(nt(17.62), nt(17.68), 0.08, FENCE, 0.15, 0.18, 'greyBrick');
  // east side: boards either side of the hall
  const E = line([22.2, 26.6], [30.7, -14.3], 0.1, OUT), et = (t: number) => t + 0.1;
  fence(E, [[0, et(6.3), 'open'], [et(6.3), et(7.95), 'solid'], [et(23.05), et(26.4), 'solid'], [et(26.4), et(34.0), 'open'], [et(34.0), et(36.1), 'solid'], [et(36.1), E.len, 'open']]);
  brace(E, [1.0, 5.0, 7.7, 23.3, 27.5, 32.5, 37.3, 40.5].map(et), 0.9);
  // pale tube frame round the container and a white board
  for (const [a, c, y0, y1] of [[0.35, 5.0, 0.95, 1.02], [0.35, 5.0, 2.72, 2.79], [0.35, 0.42, 0.95, 2.79], [4.93, 5.0, 0.95, 2.79]]) E.box(et(a), et(c), y0, y1, 0.13, 0.2, 'concrete');
  E.box(et(26.45), et(27.15), 0.85, 2.8, 0.13, 0.19, 'frame');
}
