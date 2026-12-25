/**
 * Bloemgracht 127 and 129 with Garage Bakker, the brick warehouse in the court behind them, and Bloemstraat 146-150 and the workshop at the
 * Bloemstraat (five BAG panden, 0363100012167948 to ...7952).
 *
 * Only four walls of the group meet a street. The first model read its fronts off crops of the court walls, so the canal had a blank end wall
 * and the fronts stood in the court (2026-12-23). Each street front is now laid out on a metre grid flattened from Gemeente Amsterdam panoramas (CC BY 4.0):
 * canal b_20250115 .._00270/00271 and recording_2025-07-03_08-35-58_01112, Bloemstraat recording_2025-07-03_08-35-58_00577 to _00583.
 * Outlines: BAG. Roof heights: 3DBAG (ground 0.26 to 0.37 m NAP). INFERRED: every wall in the court, the warehouse's windows included.
 *
 * Native metres, x east, z south, from the anchor of the catalogue.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {deck, Front, opening, outline, rect, ringWalls, roof, solidBox, strokeLetters, type Col, type Hole, type P2} from './masonry-front-kit';

type P3 = [number, number, number];
const BLACK: Col = 'greyBrick', BROWN: Col = 'brick', WARM: Col = 'red', TRIM: Col = 'white', STUCCO: Col = 'sandstone', FOOT: Col = 'concrete', TILE: Col = 'ochre', FLAT: Col = 'slate', SHOP: Col = 'bronze', WORKS: Col = 'green', LEAF: Col = 'copper';

/** Sash rows of the neck-gable house: [centre, foot, head] on its front. */
export const NECK_WINDOWS: [number, number, number][] = [[2.68, 5.1], [5.9, 7.65], [8.3, 9.9], [10.65, 12.15], [13.2, 14.6]].flatMap(([y0, y1]) => [1.12, 2.8, 4.5].map(t => [t, y0, y1] as [number, number, number]));

export function buildBloemgracht121129(b: BuildingTools) {
  const lerp = (p: P2, q: P2, k: number): P2 => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
  const v = (p: P2, y: number): P3 => [p[0], y, p[1]];
  /** A sash in a white box frame that stands a little out of the wall. */
  const boxed = (f: Front, h: Hole, lights = 2, rail = 0.5, w = 0.13) => {
    const y = h.y0 + (h.y1 - h.y0) * rail;
    f.glaze(h, {frame: TRIM, depth: 0.16, lights, bar: 0.07, transoms: [y]}); f.surround(h, TRIM, w, 0.07);
    f.box(h.t - h.w / 2 - w - 0.05, h.t + h.w / 2 + w + 0.05, h.y0 - 0.12, h.y0, 0, 0.13, TRIM);
  };
  /** A house with its ridge from front to back: side walls to the eaves, two slopes, back gable. `fr` and `bk` run left to right seen from the street. */
  const saddle = (fr: [P2, P2], bk: [P2, P2], eaves: [number, number], ridge: number, wall: Col, cover: Col) => {
    const m = lerp(fr[0], fr[1], 0.5), n = lerp(bk[0], bk[1], 0.5);
    ([[fr[1], bk[1], eaves[1]], [bk[0], fr[0], eaves[0]]] as [P2, P2, number][]).forEach(([p, q, y]) => { const f = new Front(b, p, q); f.patch(0, f.len, 0, y, 0, wall); });
    const g = new Front(b, bk[1], bk[0]); g.face([[0, 0], [g.len, 0], [g.len, eaves[0]], [g.len / 2, ridge], [0, eaves[1]]], [], 0, wall);
    roof(b, [v(fr[0], eaves[0]), v(m, ridge), v(n, ridge), v(bk[0], eaves[0])], cover); roof(b, [v(fr[1], eaves[1]), v(m, ridge), v(n, ridge), v(bk[1], eaves[1])], cover);
  };

  // ---- Bloemgracht, left house: black brick under a neck gable ------------------------------------------------------------------------------
  const A = new Front(b, [6.9, -33.3], [1.5, -31.4]), AW = A.len, M = AW / 2;
  const back = (p: P2, d: number): P2 => [p[0] + 0.36 * d, p[1] + 0.933 * d];
  {
    const wins = NECK_WINDOWS.map(([t, y0, y1]): Hole => ({t, w: 1.02, y0: t === 2.8 && y0 > 13 ? 12.95 : y0, y1})), attic = opening(M - 0.44, M + 0.44, 15.35, 16.25);
    const cellar = [opening(0.75, 1.95, 0.45, 1.8), opening(2.45, 3.55, 0.1, 1.85), opening(3.95, 5.0, 0.1, 1.85)];
    // the neck, from its left foot over the top to its right foot
    const neck: P2[] = [[0, 15.1], [0.55, 15.3], [1.05, 15.75], [1.4, 16.3], [1.62, 16.9], [1.7, 17.5]], cap: P2[] = [[M - 0.62, 17.5], [M - 0.55, 17.85], [M - 0.3, 18.08], [M, 18.14], [M + 0.3, 18.08], [M + 0.55, 17.85], [M + 0.62, 17.5]];
    const top: P2[] = [...neck, ...cap, ...neck.map(([t, y]) => [AW - t, y] as P2).reverse()];
    A.wall([[0, 0], [AW, 0], ...[...top].reverse()], [...wins, attic, ...cellar], BLACK, 0, 0.2);
    A.rim([[AW, 15], ...[...top].reverse(), [0, 15]], -0.35, 0, BLACK, false, (p, q) => p[1] === 15 || q[1] === 15);
    A.tris([], BLACK); { const f = new Front(b, A.at(AW, -0.35), A.at(0, -0.35)); f.face([[0, 13], [AW, 13], ...[...top].map(([t, y]) => [AW - t, y] as P2)], [], 0, BLACK); }
    for (const h of wins) boxed(A, h, 2, h.y0 < 3 ? 0.62 : 0.5); boxed(A, attic);
    // white cellar storey with its two doors
    A.wall([[0, 0], [AW, 0], [AW, 2.2], [0, 2.2]], cellar, TRIM, 0.08, 0.08); A.box(0, AW, 2.2, 2.34, 0, 0.2, TRIM); A.rim(rect(0, AW, 0, 2.2), 0, 0.08, TRIM);
    A.glaze(cellar[0], {frame: 'dark', depth: 0.18, lights: 2, bar: 0.06});
    for (const h of cellar.slice(1)) { A.face(outline(h), [], -0.18, 'dark'); A.box(h.t - h.w / 2 + 0.08, h.t + h.w / 2 - 0.08, h.y0, 1.8, -0.18, -0.1, 'dark'); A.box(h.t - 0.3, h.t + 0.3, 0.95, 1.65, -0.1, -0.065, 'glass'); }
    A.box(2.02, 2.32, 1.35, 1.65, 0.08, 0.13, 'blue');
    // scroll stones on the shoulders, coping, hoisting beam in its white box
    for (const s of [0.34, AW - 0.34]) { solidBox(A, s - 0.3, s + 0.3, 15.1, 15.34, -0.3, 0.08, 'stone'); A.put(new T.CylinderGeometry(0.27, 0.27, 0.34, 10).rotateX(Math.PI / 2).translate(s, 15.6, -0.1), 'stone'); }
    solidBox(A, M - 0.95, M + 0.95, 17.44, 17.58, -0.4, 0.1, 'stone');
    A.box(M - 0.17, M + 0.17, 16.75, 17.2, 0, 0.1, TRIM); solidBox(A, M - 0.08, M + 0.08, 16.85, 17.05, 0, 1.0, 'stone');
    const [p, q] = [A.at(0, -0.35), A.at(AW, -0.35)]; saddle([p, q], [back(A.a, 14.4), back(A.e, 14.4)], [13.4, 13], 17.1, BLACK, TILE);
    for (const [i, t] of [[0, 0], [1, AW]]) { const f = i ? new Front(b, A.at(t, 0), A.at(t, -0.35)) : new Front(b, A.at(t, -0.35), A.at(t, 0)); f.patch(0, 0.35, 0, 15.1, 0, BLACK); }
  }

  // ---- Bloemgracht, right house: Garage Bakker ------------------------------------------------------------------------------------------------
  const B = new Front(b, [1.5, -31.4], [-3.6, -29.6]), BW = B.len;
  {
    const EAVE = 10.7, wins = ([[3.05, 5.15], [6.2, 8.05], [9.0, 10.2]] as P2[]).flatMap(([y0, y1]) => [0.95, 2.62, 4.3].map((t): Hole => ({t, w: 0.98, y0: t === 2.62 && y0 === 9 ? 8.75 : y0, y1})));
    B.wall(rect(0, BW, 2.7, EAVE), wins, BLACK, 0, 0.2); for (const h of wins) boxed(B, h, 2, h.y0 < 4 ? 0.62 : 0.5);
    const rail = wins.find(h => h.y0 === 8.75)!; for (const y of [8.95, 9.2, 9.45]) solidBox(B, rail.t - 0.5, rail.t + 0.5, y, y + 0.04, 0.12, 0.16, 'dark');
    // dark green shop front with its folding doors and burgundy name board
    const door = opening(0.35, 1.15, 0.1, 2.05), gate = opening(1.55, 5.0, 0.1, 2.05);
    B.wall(rect(0, BW, 0, 2.7), [door, gate], SHOP, 0, 0.16);
    // the leaves with their panes cut out, glass a hand behind them
    const lights = [opening(0.45, 1.05, 1.1, 1.9), ...[0, 1, 2, 3, 4].map(i => opening(gate.t + (i - 2) * 0.68 - 0.27, gate.t + (i - 2) * 0.68 + 0.27, 1.35, 1.9))];
    for (const h of [door, gate]) B.face(outline(h), lights.filter(p => Math.abs(p.t - h.t) < h.w / 2).map(p => outline(p)), -0.16, SHOP);
    for (const p of lights) { B.rim(outline(p), -0.24, -0.16, SHOP, true); B.face(outline(p), [], -0.24, 'glass'); }
    B.box(0.45, 1.05, 0.25, 0.95, -0.16, -0.12, 'dark');
    for (let i = 0; i < 5; i++) { const t = gate.t + (i - 2) * 0.68; B.box(t - 0.27, t + 0.27, 0.25, 1.2, -0.16, -0.125, 'dark'); }
    for (const t of [0.16, 1.35, BW - 0.16]) { B.box(t - 0.14, t + 0.14, 0, 2.5, 0, 0.1, SHOP); B.box(t - 0.18, t + 0.18, 2.35, 2.62, 0, 0.18, SHOP); }
    B.box(1.55, 5.0, 2.14, 2.52, 0, 0.08, 'pink'); strokeLetters(B, 'GARAGE BAKKER', 3.27, 2.33, 0.1, 0.23, TRIM, 3.0);
    B.run([[0, 2.62], [0.16, 2.62], [0.3, 2.76], [0.3, 2.86], [0, 2.92]], 0, BW, SHOP);
    B.run([[0, 10.5], [0.1, 10.5], [0.14, 10.8], [0.36, 10.98], [0.44, 11.2], [0, 11.26]], -0.05, BW + 0.05, TRIM);
    // tiled mansard between two white parapets, dormer with its beam
    const [p, q] = [B.a, B.e] as [P2, P2], [r, s] = [B.at(0, -1.2), B.at(BW, -1.2)], [e, f] = [back(p, 9), back(q, 9)], Y = 13;
    roof(b, [v(p, EAVE), v(q, EAVE), v(s, Y), v(r, Y)], TILE); deck(b, [r, s, f, e], Y, FLAT);
    for (const [x, y, z, w] of [[q, f, s, 1], [e, p, r, 0]] as [P2, P2, P2, number][]) { const g = new Front(b, x, y), k = w ? 1.2 : g.len - 1.2; g.face(w ? [[0, 0], [g.len, 0], [g.len, Y], [k, Y], [0, EAVE]] : [[0, 0], [g.len, 0], [g.len, EAVE], [k, Y], [0, Y]], [], 0, BROWN); void z; }
    new Front(b, f, e).patch(0, BW, 0, Y, 0, BROWN);
    for (const t of [0.1, BW - 0.07]) solidBox(B, t - 0.13, t + 0.13, 11.2, 13.15, -1.3, 0.05, 'stone');
    const w = opening(BW / 2 - 0.5, BW / 2 + 0.5, 11.45, 12.45); B.wall(rect(BW / 2 - 0.72, BW / 2 + 0.72, 11.2, 12.7), [w], 'stone', -0.12, 0.12); B.glaze(w, {frame: TRIM, depth: 0.11, lights: 2, bar: 0.06}, -0.12);
    for (const k of [-1, 1]) { const t = BW / 2 + k * 0.72, c: P3[] = [[t, 11.2, -0.12], [t, 11.2, -1.3], [t, 12.7, -1.3], [t, 12.7, -0.12]]; if (k > 0) B.quad(c[0], c[1], c[2], c[3], 'stone'); else B.quad(c[3], c[2], c[1], c[0], 'stone'); }
    solidBox(B, BW / 2 - 0.85, BW / 2 + 0.85, 12.7, 12.82, -1.3, 0.05, 'stone'); solidBox(B, BW / 2 - 0.08, BW / 2 + 0.08, 12.82, 13.02, -1.2, 0.95, 'stone');
  }
  // the lower back parts of the two canal houses
  { const a = back([1.5, -31.4], 9), c = back([-3.6, -29.6], 9), mid: P2[] = [a, c, back(c, 8.2), back(a, 8.2)] as P2[]; ringWalls(b, mid, 11, BROWN); deck(b, mid, 11, FLAT);
    const low: P2[] = [back(a, 8.2), back(c, 8.2), [10.2, 6.8], [15.5, 4.8]] as P2[]; ringWalls(b, low, 5.8, BROWN); deck(b, low, 5.8, FLAT);
    const bk: P2[] = [back(A.a, 14.4), back(A.e, 14.4), back(A.e, 19), back(A.a, 19)] as P2[]; ringWalls(b, bk, 10.2, BROWN); deck(b, bk, 10.2, FLAT);
    const sh: P2[] = [back(A.a, 19), back(A.e, 19), [15.5, 4.8], [16, 6.1], [21.4, 4]] as P2[]; ringWalls(b, sh, 3.2, BROWN); deck(b, sh, 3.2, FLAT); }

  // ---- the warehouse in the court: two gabled halves side by side -----------------------------------------------------------------------------
  {
    const [nw, nm, ne] = [[-19.4, -6.9], [-12.6, -9.5], [-7.9, -11.2]] as P2[], [sw, sm, se] = [[-13.7, 8.3], [-7.0, 5.6], [-2.1, 3.7]] as P2[];
    const half = (l: P2, r: P2, bl: P2, br: P2, eL: number, eR: number, top: number, k: number) => {
      const N = new Front(b, r, l), S = new Front(b, bl, br), t = N.len * (1 - k), u = S.len * k, holes = (f: Front, m: number): Hole[] => [2.4, 5.6, 8.8, 12, 15].flatMap(y => [-1.35, 1.35].map(d => opening(m + d - 0.5, m + d + 0.5, y, y + 1.5)));
      for (const [f, m, ring] of [[N, t, [[0, 0], [N.len, 0], [N.len, eL], [t, top], [0, eR]]], [S, u, [[0, 0], [S.len, 0], [S.len, eR], [u, top], [0, eL]]]] as [Front, number, P2[]][]) { const h = holes(f, m); f.wall(ring, h, WARM, 0, 0.18); for (const w of h) { f.glaze(w, {frame: TRIM, depth: 0.16, lights: 2, bar: 0.07, transoms: [w.y0 + 0.8]}); f.box(w.t - 0.6, w.t + 0.6, w.y0 - 0.1, w.y0, 0, 0.1, 'stone'); } solidBox(f, m - 0.09, m + 0.09, top - 1.1, top - 0.9, 0, 0.9, 'stone'); }
      const p = lerp(l, r, k), q = lerp(bl, br, k); roof(b, [v(l, eL), v(p, top), v(q, top), v(bl, eL)], TILE); roof(b, [v(r, eR), v(p, top), v(q, top), v(br, eR)], TILE);
    };
    half(nw, nm, sw, sm, 16, 17.6, 21.8, 0.6); half(nm, ne, sm, se, 17.6, 16.2, 21, 0.45);
    new Front(b, nw, sw).patch(0, Math.hypot(5.7, 15.2), 0, 16, 0, WARM); new Front(b, se, ne).patch(0, Math.hypot(5.8, 14.9), 0, 16.2, 0, WARM);
    const yard: P2[] = [[-7.4, 5.8], [-4.6, 12.9], [-0.2, 11.1], [-3, 4.1]]; ringWalls(b, yard, 3, WARM); deck(b, yard, 3, FLAT);
  }

  // ---- Bloemstraat 146-150: two storeys of brown brick over a grey-blue plastered ground floor -------------------------------------------------
  const D = new Front(b, [-16.8, 32], [-0.6, 26.2]), DW = D.len;
  {
    const EAVE = 10.45, up = ([[4.55, 6.25], [7.45, 9.25]] as P2[]).flatMap(([y0, y1]) => [1.25, 2.82, 4.6, 6.9, 8.6, 10.25, 12.52, 14.33, 15.9].map((t): Hole => ({t, w: 1.12, y0, y1})));
    const doors: Hole[] = [1.03, 10.6, 12.1].map(t => opening(t - 0.38, t + 0.38, 0.3, 3.15)), shops: [number, number, number[], number][] = [[2.1, 5.5, [2.6, 3.68], 5.1], [6.1, 9.6, [7.95, 9.03], 6.53], [13.25, 16.55, [13.93, 14.98], 16.05]];
    const panes = shops.flatMap(([, , w]) => w.map(t => opening(t - 0.47, t + 0.47, 1.0, 2.95))), side = shops.map(([, , , t]) => opening(t - 0.38, t + 0.38, 0.3, 2.95));
    D.wall([[0, 0], [DW, 0], [DW, 3.75], [0, 3.75]], [...doors, ...panes, ...side], STUCCO, 0, 0.22); D.wall(rect(0, DW, 3.75, EAVE), up, BROWN, 0, 0.18);
    for (const h of up) { D.glaze(h, {frame: TRIM, depth: 0.14, lights: 2, bar: 0.08, transoms: [h.y0 + 0.62, h.y1 - 0.5]}); D.surround(h, TRIM, 0.07, 0.04); D.box(h.t - 0.68, h.t + 0.68, h.y0 - 0.1, h.y0, 0, 0.12, FOOT); D.box(h.t - 0.68, h.t + 0.68, h.y1 + 0.07, h.y1 + 0.27, 0, 0.035, WARM); }
    D.box(0, DW, 3.75, 3.92, 0, 0.12, STUCCO);
    const leaf = (h: Hole, top: number) => { D.face(outline(h), [], -0.22, 'dark'); D.box(h.t - 0.36, h.t + 0.36, h.y0, 2.35, -0.22, -0.15, 'paintBlack'); D.box(h.t - 0.2, h.t + 0.2, 1.4, 2.15, -0.15, -0.11, 'glass'); D.box(h.t - 0.22, h.t + 0.22, 0.5, 1.15, -0.15, -0.11, 'dark'); D.box(h.t - 0.38, h.t + 0.38, 2.35, 2.45, -0.22, -0.06, TRIM); D.box(h.t - 0.36, h.t + 0.36, 2.45, top - 0.04, -0.22, -0.17, 'glass'); solidBox(D, h.t - 0.5, h.t + 0.5, 0, 0.28, -0.1, 0.3, FOOT); };
    for (const h of doors) { leaf(h, 3.15); D.surround(h, TRIM, 0.12, 0.06); }
    side.forEach(h => leaf(h, 2.95)); for (const h of panes) D.glaze(h, {frame: 'paintBlack', depth: 0.14, lights: 3, bar: 0.05, transoms: [1.65, 2.3]});
    // white timber round each shop front
    shops.forEach(([t0, t1, w, d], i) => { D.box(t0 - 0.05, t1 + 0.05, 3.02, 3.3, 0, 0.14, TRIM); const cut = [...w.map(t => [t - 0.47, t + 0.47]), [d - 0.38, d + 0.38]].sort((p, q) => p[0] - q[0]); let t = t0; for (const [p, q] of [...cut, [t1, t1]]) { if (p - t > 0.02) D.box(t, p, 0.3, 3.02, 0, 0.08, TRIM); t = q; } D.box(Math.min(...w) - 0.47, Math.max(...w) + 0.47, 0.86, 1.0, 0, 0.12, TRIM); void i; });
    { const cut = [...doors, ...side].map(h => [h.t - 0.5, h.t + 0.5]).sort((p, q) => p[0] - q[0]); let t = 0; for (const [p, q] of [...cut, [DW, DW]]) { if (p > t) D.box(t, p, 0, 0.7, 0, 0.12, FOOT); t = q; } }
    D.run([[0, 9.8], [0.1, 9.8], [0.16, 10.0], [0.3, 10.08], [0.7, 10.12], [0.8, 10.28], [0.8, 10.5], [0, 10.55]], 0, DW, TRIM);
    for (const t of [2.82, 8.6, 14.33]) solidBox(D, t - 0.08, t + 0.08, 9.86, 10.06, 0, 1.15, TRIM);
    // plants along the pavement
    for (const [t, h, r] of [[2.2, 0.7, 0.5], [2.9, 0.6, 0.45], [3.7, 0.6, 0.5], [5.75, 1.3, 0.62], [5.75, 0.5, 0.6], [8.2, 0.7, 0.45], [9.1, 0.8, 0.5], [11.35, 1.0, 0.32], [11.35, 1.7, 0.28], [13.0, 0.7, 0.5], [13.9, 0.8, 0.55], [15.2, 0.8, 0.35]]) D.put(new T.IcosahedronGeometry(1, 1).scale(r, r * 1.05, r * 0.7).rotateY(t).translate(t, h * 0.9, 0.55), LEAF);
    solidBox(D, 1.95, 4.1, 0, 0.42, 0.2, 0.85, WARM);
    const ring: P2[] = [D.a, D.e, [-5.6, 13.5], [-11.5, 14], [-21.8, 18.4]] as P2[]; ringWalls(b, ring, EAVE, BROWN, [0]); deck(b, ring, EAVE, FLAT);
    const low: P2[] = [[-21.8, 18.4], [-11.5, 14], [-13.7, 8.3], [-15.3, 4], [-26.1, 7.9], [-24.3, 12.7]]; ringWalls(b, low, 4, BROWN); deck(b, low, 4, FLAT);
  }

  // ---- the workshop at the Bloemstraat -----------------------------------------------------------------------------------------------------------
  const C = new Front(b, [10.1, 22], [15.3, 20]), CW = C.len;
  {
    const EAVE = 11.2, up = ([[4.3, 6.1], [7.3, 9.2]] as P2[]).flatMap(([y0, y1]) => [1.17, 2.75, 4.33].map((t): Hole => ({t, w: 1.05, y0, y1, rise: 0.12, seg: 4})));
    const door = opening(0.55, 1.22, 0.1, 3.05), gate = opening(1.68, 5.05, 0.1, 3.05);
    C.wall(rect(0, CW, 0, 3.4), [door, gate], WORKS, 0, 0.2); C.wall(rect(0, CW, 3.4, EAVE), up, BROWN, 0, 0.2);
    for (const h of up) { C.glaze(h, {frame: TRIM, depth: 0.16, lights: 2, bar: 0.08, transoms: [h.y0 + 1.0]}); C.box(h.t - 0.62, h.t + 0.62, h.y0 - 0.12, h.y0, 0, 0.12, 'stone'); C.hood(h, WARM, 0.22, 0.04); }
    { const p = opening(0.62, 1.15, 2.4, 2.98); C.face(outline(door), [outline(p)], -0.2, WORKS); C.rim(outline(p), -0.28, -0.2, WORKS, true); C.face(outline(p), [], -0.28, 'glass'); } C.box(0.62, 1.15, 0.25, 2.2, -0.2, -0.16, WORKS);
    // folding doors hung with the pale green cushions of the workshop
    C.face(outline(gate), [], -0.2, WORKS); for (const t of [2.4, 3.37, 4.2]) C.box(t - 0.03, t + 0.03, 0.1, 3.05, -0.2, -0.16, 'dark');
    for (const [t, y, w, h] of [[2.65, 1.6, 0.64, 0.58], [2.65, 2.68, 0.6, 0.3], [4.2, 2.64, 0.52, 0.36]]) {
      // a sphere squared off to a stuffed cushion
      const g = new T.SphereGeometry(1, 16, 10), p = g.getAttribute('position'), sq = (v: number, k: number) => Math.sign(v) * Math.abs(v) ** k;
      for (let k = 0; k < p.count; k++) p.setXYZ(k, sq(p.getX(k), 0.4) * w * 0.86, sq(p.getY(k), 0.4) * h * 0.86, sq(p.getZ(k), 0.7) * 0.13);
      g.computeVertexNormals(); C.put(g.translate(t, y, -0.12), 'gold');
    }
    C.run([[0, 3.3], [0.12, 3.3], [0.22, 3.42], [0.22, 3.52], [0, 3.56]], 0, CW, TRIM); C.box(0.1, CW - 0.1, 3.62, 3.86, 0, 0.04, WARM);
    for (const y of [6.62, 9.72]) for (const t of [0.18, 1.96, 3.54, CW - 0.18]) { C.box(t - 0.03, t + 0.03, y - 0.2, y + 0.2, 0, 0.07, 'dark'); C.box(t - 0.12, t + 0.12, y - 0.03, y + 0.03, 0.0, 0.07, 'dark'); }
    C.run([[0, 10.0], [0.1, 10.0], [0.14, 10.3], [0.22, 10.4], [0.22, 10.8], [0.62, 11.0], [0.7, 11.3], [0, 11.36]], -0.08, CW + 0.08, TRIM);
    for (const t of [0.12, CW - 0.12]) C.run([[0.1, 10.05], [0.3, 10.1], [0.6, 11.0], [0.1, 11.0]], t - 0.1, t + 0.1, TRIM);
    const [p, q] = [C.a, C.e] as [P2, P2], [r, s] = [[4.7, 7.7], [9.8, 5.8]] as P2[], [m, n] = [lerp(C.at(0, -3), C.at(CW, -3), 0.5), lerp(r, s, 0.5)], Y = 14.1;
    ringWalls(b, [p, q, s, r], EAVE, BROWN, [0, 2]); { const g = new Front(b, s, r); g.face([[0, 0], [g.len, 0], [g.len, EAVE], [g.len / 2, Y], [0, EAVE]], [], 0, BROWN); }
    roof(b, [v(p, EAVE), v(q, EAVE), v(m, Y)], TILE); roof(b, [v(p, EAVE), v(m, Y), v(n, Y), v(r, EAVE)], TILE); roof(b, [v(q, EAVE), v(m, Y), v(n, Y), v(s, EAVE)], TILE);
    const w = opening(CW / 2 - 0.5, CW / 2 + 0.5, 11.6, 12.75), o = -0.25; C.wall([[CW / 2 - 0.85, 11.3], [CW / 2 + 0.85, 11.3], [CW / 2 + 0.85, 13.0], [CW / 2, 13.5], [CW / 2 - 0.85, 13.0]], [w], 'stone', o, 0.12); C.glaze(w, {frame: TRIM, depth: 0.11, lights: 2, bar: 0.07}, o);
    C.prism([[CW / 2 - 1.0, 12.95], [CW / 2 + 1.0, 12.95], [CW / 2, 13.62]], -2.6, o + 0.15, 'stone');
    for (const k of [-1, 1]) { const t = CW / 2 + k * 0.85, c: P3[] = [[t, 11.3, o], [t, 11.3, -2.4], [t, 13.0, -2.4], [t, 13.0, o]]; if (k > 0) C.quad(c[0], c[1], c[2], c[3], 'stone'); else C.quad(c[3], c[2], c[1], c[0], 'stone'); }
    solidBox(C, CW / 2 - 0.08, CW / 2 + 0.08, 13.0, 13.2, o, 1.0, 'stone');
    // sheds behind it
    const shed: P2[] = [[9.8, 5.8], [3.3, -11], [-6.4, -7.4], [-2.1, 3.7], [-3, 4.1], [-0.7, 9.7]]; ringWalls(b, shed, 3.3, BROWN); deck(b, shed, 3.3, FLAT);
  }
}
