import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {addPolys, type Col, type FR} from './modern-front-kit';
import {IRON, PALE, PLINTH, RELIEF, column, poly, put, slab, type Pt} from './monument-front-kit';
import {lettering} from './stroke-lettering';

/**
 * A'DAM Toren (Arthur Staal for Shell, 1971; rebuilt 2016). A square office shaft on four white V-shaped legs under a crown turned 45 degrees.
 * Plan: OpenStreetMap building parts w593068473/4, w750257534-7 and w750296019/20. Heights: national height survey (crown deck 76 m, plant room 82,
 * mast 91; pavilion 8.3 and 11.7 m). Fronts laid on the wall from panoramas TMX7316010203-002569_pano_0000_002406 (west), _001814 (east), _002489
 * (south-east), _002504 and _002510 (legs and entrance), 10 May 2022, and TMX7316010203-002181_pano_0000_004862 and _004935, 16 June 2021.
 * Coordinates follow the shaft: +x east (98.5 degrees), +z south to the IJ. Guessed: the top rows of the north face behind "This is Holland".
 */
const WHITE: Col = 'ochre', METAL: Col = 'bronze', BLIND: Col = 'canopyGlass', DECK: Col = RELIEF, GRASS: Col = 'green', DARK: Col = 'dark';
const H = 12.75, BAYS = 14, PITCH = 1.745, EDGE = (2 * H - BAYS * PITCH) / 2, ROW = 3.41, ROWS = 15, Y0 = 13.2, WIN = 2.9;

const wall = (a: Pt, c: Pt): FR => { const l = Math.hypot(c[0] - a[0], c[1] - a[1]), t: Pt = [(c[0] - a[0]) / l, (c[1] - a[1]) / l]; return {f: {origin: a, tangent: t, n: [-t[1], t[0]]}, len: l}; };

/** One face of the shaft: glass behind a grid of black piers and sills, each window in its own raised rim. */
function officeFace(b: BuildingTools, F: FR, wide: {from: number; to: number; tall: boolean}, seed: number) {
  const f = F.f, line = (j: number) => EDGE + j * PITCH, yTop = Y0 + 13 * ROW - 0.5, top = Y0 + ROWS * ROW - 0.05, blinds: {pts: [number, number, number][]}[] = [];
  const pier = (t: number, y0: number, y1: number) => { slab(b, f, t, y0, 0.3, y1 - y0, 0.42, IRON, -0.35, 'post'); for (const s of [-1, 1]) slab(b, f, t + s * 0.21, y0, 0.12, y1 - y0, 0.55, IRON, -0.35, 'post'); };
  for (let j = 1; j < BAYS; j++) {
    const inside = j > wide.from && j < wide.to && (j - wide.from) % 2 === 1;
    pier(line(j), 12.7, inside ? yTop + 0.05 : top);
  }
  for (const s of [0, 1]) slab(b, f, s ? F.len - EDGE / 2 - 0.1 : EDGE / 2 + 0.1, 12.7, EDGE + 0.2, top - 12.7, 0.5, IRON, -0.35, 'post');
  for (let k = 0; k <= ROWS; k++) {
    const y = Y0 + k * ROW - 0.51, bar = (t0: number, t1: number) => { const m = (t0 + t1) / 2, w = t1 - t0; slab(b, f, m, y + 0.13, w, 0.25, 0.38, IRON, -0.35, true); for (const d of [0, 0.38]) slab(b, f, m, y + d, w, 0.13, 0.52, IRON, -0.35, true); };
    if (k === 14 && wide.tall) { if (wide.from) bar(0, line(wide.from)); if (wide.to < BAYS) bar(line(wide.to), F.len); } else bar(0, F.len);
    if (k < 13) for (let j = 0; j < BAYS; j++) {
      const r = (j * 7 + k * 13 + seed * 5 + j * k * 3) % 11; if (r > 4) continue;
      const a = line(j) + 0.27, c = line(j + 1) - 0.27, y0 = Y0 + k * ROW + (r < 3 ? WIN * 0.4 : 0), y1 = Y0 + k * ROW + WIN; blinds.push({pts: [[a, y0, -0.3], [c, y0, -0.3], [c, y1, -0.3], [a, y1, -0.3]]});
    }
  }
  addPolys(b, f, blinds, BLIND);
}

/** Collar under one face with the slanted leg at either end of it. */
function legs(b: BuildingTools, F: FR, e: number) {
  const f = F.f, L = F.len, D = 1.7;
  poly(b, f, 0, 0, [[e, 12.5], [e, 11.1], [1.2, 10.4], [7.4, 10.4], [9.4, 10.6], [L / 2, 10.95], [L - 9.4, 10.6], [L - 7.4, 10.4], [L - 1.2, 10.4], [L - e, 11.1], [L - e, 12.5]], D, PALE, -D - 0.35);
  for (const s of [0, 1]) { const p = ([[0.05, 0], [2.7, 0], [8.2, 10.55], [4.4, 10.55]] as Pt[]).map(([t, y]): Pt => [s ? L - t : t, y]); poly(b, f, 0, 0, p, D, PALE, -D + 0.02); }
}

/** Two storeys of glass in light aluminium under a dark roof edge; `y1` lets the edge climb to the far end. */
function glassWall(b: BuildingTools, F: FR, y1 = 8.3, doors: number[] = [], y0 = 8.3) {
  const f = F.f, L = F.len, n = Math.max(1, Math.round(L / 2.5)), at = (t: number) => y0 + (y1 - y0) * t / L;
  poly(b, f, 0, 0, [[0, 0.45], [L, 0.45], [L, at(L) - 0.3], [0, at(0) - 0.3]], 0.02, 'glass', 0);
  slab(b, f, L / 2, 0, L + 0.3, 0.5, 0.35, PLINTH); slab(b, f, L / 2, 3.75, L, 0.75, 0.16, METAL); slab(b, f, L / 2, 0.5, L, 0.1, 0.14, METAL, 0, true);
  for (let i = 0; i <= n; i++) { const t = 0.05 + (L - 0.1) * i / n; slab(b, f, t, 0.5, 0.1, at(t) - 1, 0.2, METAL, 0, 'post'); }
  poly(b, f, 0, 0, [[-0.15, at(0) - 0.75], [L + 0.15, at(L) - 0.75], [L + 0.15, at(L) + 0.05], [-0.15, at(0) + 0.05]], 0.34, PLINTH, 0);
  for (const t of doors) { slab(b, f, t, 0.5, 2.3, 2.75, 0.06, DARK, 0.02); for (const s of [-1, 0, 1]) slab(b, f, t + s * 1.1, 0.5, 0.12, 2.9, 0.24, METAL); slab(b, f, t, 3.25, 2.35, 0.14, 0.24, METAL); }
}
type Hole = {t: number; y: number; pts: Pt[]};
const hexagon = (t: number, y: number, r = 0.72): Hole => ({t, y, pts: Array.from({length: 6}, (_, i): Pt => [r * Math.cos(i * Math.PI / 3), r * Math.sin(i * Math.PI / 3)])});
/** Long six-sided window. */
const boat = (t: number, y: number, w: number, h: number): Hole => ({t, y, pts: [[w / 2, 0], [w / 2 - h / 3, h / 2], [-w / 2 + h / 3, h / 2], [-w / 2, 0], [-w / 2 + h / 3, -h / 2], [w / 2 - h / 3, -h / 2]]});
/** Board-marked dark concrete with its panel joints; six-sided windows are cut through it, their glass 22 cm back in a light rim. */
function concrete(b: BuildingTools, F: FR, y0: number, y1: number, holes: Hole[] = [], step: number | null = null) {
  const L = F.len, D = 0.3, top = (t: number) => step !== null ? (t < step ? y0 : y1) : y0 + (y1 - y0) * t / L, v = (p: Pt) => new T.Vector2(p[0], p[1]);
  const s = new T.Shape((step !== null ? [[0, 0], [L, 0], [L, y1], [step, y1], [step, y0], [0, y0]] as Pt[] : [[0, 0], [L, 0], [L, y1], [0, y0]] as Pt[]).map(v));
  for (const h of holes) s.holes.push(new T.Path([...h.pts].reverse().map(p => v([p[0] + h.t, p[1] + h.y]))));
  put(b, F.f, new T.ExtrudeGeometry(s, {depth: D, bevelEnabled: false}), 0, 0, -D, PLINTH);
  for (const h of holes) {
    const grow = (k: number) => h.pts.map((p): Pt => { const l = Math.hypot(p[0], p[1]); return [p[0] * (1 + k / l) + h.t, p[1] * (1 + k / l) + h.y]; }), a = grow(0), c = grow(0.13), n = a.length;
    addPolys(b, F.f, [{pts: a.map(([t, y]): [number, number, number] => [t, y, -0.22])}], 'glass');
    addPolys(b, F.f, a.flatMap((p, i) => { const q = a[(i + 1) % n], P = c[i], Q = c[(i + 1) % n], o = 0.09; return [{pts: [[p[0], p[1], o], [P[0], P[1], o], [Q[0], Q[1], o], [q[0], q[1], o]] as [number, number, number][]}, {pts: [[P[0], P[1], 0], [Q[0], Q[1], 0], [Q[0], Q[1], o], [P[0], P[1], o]] as [number, number, number][]}, {pts: [[q[0], q[1], 0], [p[0], p[1], 0], [p[0], p[1], o], [q[0], q[1], o]] as [number, number, number][]}]; }), METAL);
  }
  const clear = (y: number) => !holes.some(h => Math.abs(h.y - y) < 1);
  for (let y = 1.2; y < Math.min(y0, y1); y += 2.35) if (clear(y)) slab(b, F.f, L / 2, y, L, 0.05, 0.036, IRON, 0, true);
  for (let t = 4.6; t < L - 1; t += 4.6) if (!holes.some(h => h.pts.some(p => p[0] + h.t < t + 0.2) && h.pts.some(p => p[0] + h.t > t - 0.2))) slab(b, F.f, t, 0, 0.05, top(t), 0.035, IRON, 0, 'post');
}

function pavilion(b: BuildingTools) {
  const W: Pt = [-20.1, -6.2], N: Pt = [-9.8, -16.6], N2: Pt = [-6.3, -20.1], NE: Pt = [1, -12.7], E: Pt = [12.5, -1.3], E2: Pt = [12.7, 3.4], E3: Pt = [17.3, 3.4], E4: Pt = [20.6, 6.7], SE: Pt = [36.8, 23.1], S: Pt = [22.7, 37.1], S2: Pt = [3.3, 17.3], S3: Pt = [3.3, 13], SW: Pt = [-1.1, 12.9];
  const mid: Pt = [13.6, 27.7], midE: Pt = [27.5, 13.8], shrink = (P: Pt[], k: number): Pt[] => { const c: Pt = [P.reduce((a, p) => a + p[0], 0) / P.length, P.reduce((a, p) => a + p[1], 0) / P.length]; return P.map(p => [c[0] + (p[0] - c[0]) * k, c[1] + (p[1] - c[1]) * k]); };
  column(b, shrink([W, SW, S3, S2, mid, midE, E4, E3, E2, E, NE, N], 0.95), 0.1, 8, IRON); column(b, shrink([mid, S, SE, midE], 0.93), 0.1, 11.2, IRON);
  column(b, shrink([W, SW, S3, S2, mid, midE, E4, E3, E2, E, NE, N], 0.985), 8.1, 0.12, DECK); column(b, shrink([mid, S, SE, midE], 0.98), 11.3, 0.12, PLINTH);
  // grass slope against the north-west end
  b.add((() => { const g = new T.BufferGeometry(), a = [NE[0] - 0.6, 7.9, NE[1] + 0.6], c = [N[0] + 0.3, 7.9, N[1] + 0.5], d = [N2[0], 2.4, N2[1]]; g.setAttribute('position', new T.Float32BufferAttribute([...d, ...c, ...a, ...a, ...c, ...d], 3)); g.computeVertexNormals(); return g; })(), GRASS);
  const sw = wall(W, SW); glassWall(b, sw, 8.3, [15.2]); lettering(b, sw.f, 'LOOKOUT', 9.6, 5.35, 8.2, 1.45, 0.12, WHITE, 0.27);
  glassWall(b, wall(SW, S3)); glassWall(b, wall(S3, S2)); glassWall(b, wall(S2, mid)); glassWall(b, wall(mid, S), 11.6);
  // canal end: louvres over two pairs of doors
  const end = wall([S[0] + 0.3, S[1] - 0.3], SE), side = wall(SE, E4), n = wall(NE, N2), nw = wall(N, W); concrete(b, end, 11.6, 11.6, [hexagon(2.4, 2.6, 0.85)]);
  for (const t of [4.4, 14.6]) { slab(b, end.f, t, 8.7, 4.4, 1.7, 0.09, DARK); for (let y = 8.85; y < 10.3; y += 0.24) slab(b, end.f, t, y, 4.4, 0.07, 0.13, IRON, 0, true); }
  slab(b, end.f, 9.6, 5.1, 4.2, 1.6, 0.09, DARK); slab(b, end.f, 5.8, 0.3, 4.2, 2.4, 0.09, DARK); for (let y = 0.45; y < 2.6; y += 0.24) slab(b, end.f, 5.8, y, 4.2, 0.07, 0.14, IRON, 0, true);
  for (const t of [9.4, 16]) { slab(b, end.f, t, 0.1, 2.1, 2.5, 0.05, 'glass'); for (const s of [-1, 0, 1]) slab(b, end.f, t + s, 0.1, 0.14, 2.6, 0.13, WHITE); slab(b, end.f, t, 2.6, 2.14, 0.14, 0.13, WHITE); }
  // plaza side: hexagons over long windows
  concrete(b, side, 11.6, 8.3, [...[3, 5.3, 8, 11.2, 14, 17.6, 20.6].map(t => hexagon(t, 5.9)), ...[4.2, 9.2, 14.4, 19.4].map(t => boat(t, 2.4, 3.4, 1.15))], 13.2);
  slab(b, side.f, 1.1, 4.4, 1.3, 0.22, 0.05, WHITE);
  concrete(b, n, 8.3, 2.7, [boat(2.7, 5.4, 2.3, 0.9)]); for (const t of [2, 4.6]) slab(b, n.f, t, 0.1, 1.9, 2.6, 0.09, DARK); concrete(b, wall(N2, N), 2.7, 8.3);
  glassWall(b, nw); glassWall(b, wall(E, NE)); glassWall(b, wall(E4, E3)); glassWall(b, wall(E3, E2)); glassWall(b, wall(E2, E));
  for (const p of [N, W, SW, S3, S2, E3, E4]) b.box(p[0], 0.4, p[1], 0.2, 7.5, 0.2, METAL, Math.PI / 4);
  b.box(S[0] + 0.12, 0, S[1] - 0.05, 0.76, 11.5, 0.76, PLINTH, Math.PI / 4);
  // glazed porch on the plaza
  const pf = wall([26.2, 3.2], [26.2, -1.1]), ps = wall([15, 3.25], [26.2, 3.25]), pn = wall([26.2, -1.15], [13, -1.15]);
  for (const F of [pf, ps, pn]) { const L = F.len, k = Math.round(L / 1.45); slab(b, F.f, L / 2, 0.1, L, 2.9, 0.05, 'glass', -0.05); for (let i = 0; i <= k; i++) slab(b, F.f, L * i / k, 0, 0.12, 3, 0.1, WHITE, 0, 'post'); slab(b, F.f, L / 2, 2.95, L + 0.3, 0.5, 0.18, WHITE); }
  b.box(19.6, 3.2, 1.05, 13.2, 0.3, 4.4, WHITE);
  // roof terrace rail towards the wing
  const r = wall([31, 17.2], [17.4, 31]); slab(b, r.f, r.len / 2, 11.3, r.len, 0.5, 0.2, PLINTH);
  for (const F of [wall([16, 28.8], [4, 17]), wall([26.8, 13.4], [20.2, 6.9])]) { slab(b, F.f, F.len / 2, 9.2, F.len, 0.06, 0.06, METAL); for (let t = 0; t <= F.len; t += F.len / 6) slab(b, F.f, t, 8.2, 0.06, 1, 0.06, METAL); }
  // lobby floor between the legs
  for (const F of [wall([-8.6, 8.6], [8.6, 8.6]), wall([8.6, 8.6], [8.6, -8.6]), wall([8.6, -8.6], [-8.6, -8.6]), wall([-8.6, -8.6], [-8.6, 8.6])]) { slab(b, F.f, F.len / 2, 8, F.len, 4, 0.05, 'glass', -0.05); for (let i = 0; i <= 8; i++) slab(b, F.f, F.len * i / 8, 8, 0.1, 4, 0.1, IRON, 0, 'post'); }
}

/** The turned crown: soffit, leaning glass gallery, white roof rim with its glass rail. */
function crown(b: BuildingTools) {
  const R = Math.PI / 4, K = Math.SQRT1_2, at = (x: number, z: number): Pt => [(x + z) * K, (z - x) * K], sq = (h: number): Pt[] => [at(-h, h), at(h, h), at(h, -h), at(-h, -h)];
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, c: Col) => { const [X, Z] = at(x, z); b.box(X, y, Z, w, h, d, c, R); };
  b.add(new T.CylinderGeometry(9.8, 9.8, 6.4, 32, 1), IRON, 0, 67.6, 0); b.box(0, 64.2, 0, 24.7, 0.9, 24.7, IRON);
  box(0, 70.4, 0, 29.2, 0.65, 29.2, WHITE); box(0, 71.05, 0, 28.3, 4.2, 28.3, IRON); box(0, 74.9, 0, 32.4, 1.7, 32.4, WHITE); box(0, 76.6, 0, 31.8, 0.12, 31.8, DECK);
  for (let k = 0; k < 4; k++) {
    const q = sq(14.45), F = wall(q[k], q[(k + 1) % 4]), f = F.f, L = F.len, n = 14, lean = 0.35;
    // grey panels, then the leaning windows of the restaurant floor
    addPolys(b, f, [{pts: [[0, 71.05, 0], [L, 71.05, 0], [L + lean, 72.75, lean], [-lean, 72.75, lean]]}], METAL); addPolys(b, f, [{pts: [[-lean, 72.75, lean], [L + lean, 72.75, lean], [L, 72.75, 0], [0, 72.75, 0]]}], METAL);
    slab(b, f, L / 2, 72.75, L - 0.1, 2.15, 0.06, 'glass', -0.08);
    for (let i = 0; i <= n; i++) { const t = L * i / n; slab(b, f, Math.min(L - 0.08, Math.max(0.08, t)), 72.75, 0.14, 2.15, 0.12, IRON, -0.03, 'post'); if (i % 2 === 0 && i && i < n) addPolys(b, f, [{pts: [[t - 0.03, 71.06, 0.04], [t + 0.03, 71.06, 0.04], [t + 0.03, 72.74, lean + 0.04], [t - 0.03, 72.74, lean + 0.04]]}], IRON); }
    const e = sq(16.1), G = wall(e[k], e[(k + 1) % 4]); slab(b, G.f, G.len / 2, 74.55, G.len, 0.36, 0.12, IRON, -0.5);
    for (let i = 0; i <= 16; i++) slab(b, G.f, G.len * i / 16, 76.6, 0.07, 1.5, 0.07, METAL, -0.1); for (const y of [77.3, 78.05]) slab(b, G.f, G.len / 2, y, G.len + 0.05, 0.06, 0.06, METAL, -0.1);
  }
  // plant room square with the shaft, mast, pergola and terrace huts
  b.box(0, 76.7, 0, 11, 5.4, 11, WHITE); b.box(0, 82.1, 0, 11.3, 0.35, 11.3, METAL); b.box(0, 82.4, -0.6, 5.2, 1.3, 4.2, METAL); b.add(new T.CylinderGeometry(0.16, 0.28, 8.6, 8), WHITE, -0.4, 86.7, -0.4);
  for (const s of [0, 1, 2, 3]) { const a = s * Math.PI / 2, F = {origin: [Math.sin(a) * 5.5, Math.cos(a) * 5.5] as Pt, tangent: [Math.cos(a), -Math.sin(a)] as Pt, n: [Math.sin(a), Math.cos(a)] as Pt}; slab(b, F, 0, 76.8, 8.4, 2.6, 0.06, 'glass'); for (let i = 0; i <= 5; i++) slab(b, F, -4.2 + i * 1.68, 76.8, 0.12, 2.6, 0.12, IRON, 0, 'post'); }
  // black frames of the swings over the south-east edge
  const e = sq(15.6), S = wall(e[1], e[2]), m = S.len / 2;
  for (const t of [-4.8, -1.6, 1.6, 4.8]) { slab(b, S.f, m + t, 76.6, 0.28, 4, 0.28, IRON); slab(b, S.f, m + t, 80.3, 0.28, 0.28, 3.2, IRON, -2); slab(b, S.f, m + t, 76.6, 0.24, 3.7, 0.24, IRON, -2); }
  slab(b, S.f, m, 80.3, 9.9, 0.28, 0.28, IRON, 1); slab(b, S.f, m, 80.3, 9.9, 0.28, 0.28, IRON, -2.02);
  box(-11.4, 76.7, 1.5, 3.4, 2.7, 4.6, WHITE); box(11, 76.7, -9.8, 3.2, 2.5, 3.8, WHITE); box(-10, 76.72, 7.6, 7, 0.08, 6.4, GRASS); box(3.2, 76.7, -9.8, 4.6, 1.3, 0.4, 'red');
}

export function buildAdamTower(_w: number, _d: number, b: BuildingTools) {
  const c: Pt[] = [[-H, H], [H, H], [H, -H], [-H, -H]];
  b.box(0, 12.6, 0, 2 * H - 0.68, 51.8, 2 * H - 0.68, 'glass'); b.box(0, 12.45, 0, 2 * H + 0.1, 0.28, 2 * H + 0.1, IRON); b.box(0, 64.25, 0, 2 * H + 0.1, 0.5, 2 * H + 0.1, IRON);
  const wide = [{from: 0, to: 6, tall: true}, {from: 4, to: 10, tall: false}, {from: 4, to: 10, tall: false}, {from: 8, to: 14, tall: true}];
  c.forEach((p, k) => { const F = wall(p, c[(k + 1) % 4]); officeFace(b, F, wide[k], k); legs(b, F, k % 2 ? 0.35 : 0.55); });
  b.box(0, 11.2, 0, 2 * H - 4, 1.35, 2 * H - 4, PALE);
  pavilion(b); crown(b);
}

