/**
 * Scheepvaarthuis, Prins Hendrikkade 108-114 (J.M. van der Mey with P.L. Kramer and M. de Klerk, 1913-1916, enlarged 1926-1928; now a
 * hotel; BAG 0363100012244270), with the low hotel wing in house fronts that closes the block on the Binnenkant and the Buiten
 * Bantammerstraat.
 *
 * Outline: OpenStreetMap / BAG; heights: 3DBAG (street +1.67 m NAP, flat roof 25.5 m, crown 32 m). Fronts measured on elevations rectified from
 * Gemeente Amsterdam panoramas (CC BY 4.0): recording_2025-06-17_09-10-34_00318, _00323 and _00075 (Prins Hendrikkade, tower),
 * TMX7316010203-001981_pano_0000_000513 and _000519 (Waalseilandsgracht side, from the water), b_20250108_1041_Track11_Sphere_00063
 * and _00066 (prow), recording_2025-06-17_08-04-10_04044 (east end), TMX7316010203-000716_pano_0000_000317, _320 and _323 (Buiten
 * Bantammerstraat), recording_2025-06-17_08-04-10_04002 (Binnenkant).
 *
 * Native metres from the anchor, x east, z south.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {upwardRoofPlane} from './house-geometry';
import {Front, rect, roof, type Col, type Hole, type P2} from './masonry-front-kit';
import {strokeLetter, strokeWord} from './stroke-label';

/** Corners of the 1916 block, in the order a viewer walking round it sees them (left to right). */
const E0: P2 = [34.26, 13.26], E1: P2 = [47.82, -1.38], N1: P2 = [-4.64, -48.01], P0: P2 = [-4.99, -49.1], P1: P2 = [-7.91, -48.16], W0: P2 = [-7.78, -47.74], W1: P2 = [-17.16, -8.33];
const K0: P2 = [-17.19, -7.79], K1: P2 = [-17.06, -5.8], S0: P2 = [-16.94, -5.29], S1: P2 = [-3.68, 27.35], C0: P2 = [10.18, 21.74], C1: P2 = [6.39, 12.47], C2: P2 = [24.23, 3.9];
/** Corners of the house-front wing. */
const B0: P2 = [-0.93, 33.51], B1: P2 = [6.11, 50.11], B2: P2 = [37.28, 16.0], B3: P2 = [29.5, 11.9], B4: P2 = [10.67, 31.3], B5: P2 = [9.71, 29.04];

/** Storeys above the ground floor: window sill and head. */
const UP: P2[] = [[7.0, 10.1], [11.75, 14.9], [16.4, 19.3]];
const GF: P2 = [3.05, 5.45], EAVE = 20.5, PIER = 21.5, DECK = 25.4, SLOPE = 4.2, R = -0.25;

export function buildScheepvaarthuis(b: BuildingTools) {
  const north = new Front(b, E1, N1), west = new Front(b, W0, W1), south = new Front(b, S0, S1), east = new Front(b, E0, E1);

  /** A front of its own, 3 mm clear of its neighbours at the corners, so that every wall stays a separate sheet. */
  const own = (p: P2, q: P2) => { const f = new Front(b, p, q); return new Front(b, f.at(0, 0.003), f.at(f.len, 0.003)); };

  // --- shared pieces ------------------------------------------------------------------------------------------------------------------------
  /** A box closed on all six sides. */
  const solid = (f: Front, t0: number, t1: number, y0: number, y1: number, o0: number, o1: number, c: Col) => { f.box(t0, t1, y0, y1, o0, o1, c); if (o0 <= 0) f.quad([t1, y0, o0], [t0, y0, o0], [t0, y1, o0], [t1, y1, o0], c); };
  /** Four lights in oak: a stout middle post that tapers out over the sill, small lights above large ones. */
  const oak = (f: Front, h: Hole, o = R, post = true) => {
    f.glaze(h, {frame: 'ochre', glass: 'glass', depth: 0.2, lights: 2, transoms: [h.y0 + (h.y1 - h.y0) * 0.66], bar: 0.1}, o);
    if (post) f.quad([h.t - 0.1, h.y0, o + 0.1], [h.t + 0.1, h.y0, o + 0.1], [h.t + 0.07, h.y1, o - 0.12], [h.t - 0.07, h.y1, o - 0.12], 'ochre');
    if (post) for (const s of [-1, 1]) { const q: [number, number, number][] = [[h.t + s * 0.1, h.y0, o + 0.1], [h.t + s * 0.1, h.y0, o - 0.2], [h.t + s * 0.07, h.y1, o - 0.2], [h.t + s * 0.07, h.y1, o - 0.12]]; f.tris(s > 0 ? [q[0], q[1], q[2], q[0], q[2], q[3]] : [q[0], q[2], q[1], q[0], q[3], q[2]], 'ochre'); }
  };
  /** Carved corbel hanging under a sill. */
  const corbel = (f: Front, t: number, y: number, o = R) => f.run([[o, y - 0.75], [o + 0.12, y - 0.75], [o + 0.36, y - 0.3], [o + 0.36, y - 0.04], [o, y - 0.04]], t - 0.2, t + 0.2, 'stone');
  /** Upright-laid brick between two storeys, a hand proud of the wall. */
  const apron = (f: Front, h: Hole, y0: number, y1: number, o = R) => f.box(h.t - h.w / 2 - 0.12, h.t + h.w / 2 + 0.12, y0 + 0.16, y1 - 0.06, o, o + 0.07, 'greyBrick');

  interface BayOpts {w?: number; at?: number[]; ground?: 'windows' | 'door' | 'grille' | 'hood'; top?: boolean}
  /** One bay between two piers: two window axes either side of a cord, four storeys under a shallow pointed head. */
  const bay = (f: Front, t0: number, t1: number, {w = 1.56, at, ground = 'windows', top = true}: BayOpts = {}) => {
    const c = (t0 + t1) / 2, axes = at ?? [c - 1.03, c + 1.03], floors = top ? UP : UP.slice(0, 2), y1 = top ? EAVE : 15.3;
    const holes: Hole[] = floors.flatMap(([a, z]) => axes.map(t => ({t, w, y0: a, y1: z}))), low: Hole[] = [];
    if (ground === 'windows') low.push(...axes.map(t => ({t, w, y0: GF[0], y1: GF[1]})));
    else if (ground === 'door') low.push({t: c, w: 3.1, y0: 0.05, y1: 3.2});
    else if (ground === 'hood') low.push({t: c, w: 2.1, y0: 0.05, y1: 2.35});
    else low.push({t: c, w: 2.3, y0: 2.75, y1: 4.75});
    f.wall(top ? [[t0, 0], [t1, 0], [t1, y1], [c, y1 + 0.5], [t0, y1]] : rect(t0, t1, 0, y1), [...holes, ...low], 'brick', R, 0.2);
    if (top) for (const s of [0, 1]) { const a: P2 = s ? [c, y1 + 0.5] : [t0 + 0.004, y1], z: P2 = s ? [t1 - 0.004, y1] : [c, y1 + 0.5]; f.slab([a, z, [z[0], z[1] + 0.12], [a[0], a[1] + 0.12]], R - 0.35, R + 0.12, 'concrete'); }
    holes.forEach(h => { oak(f, h); corbel(f, h.t, h.y0); });
    if (ground === 'windows') low.forEach(h => { oak(f, h); apron(f, h, 0.62, h.y0); });
    for (const t of axes) { const h = {t, w, y0: 0, y1: 0}; if (ground === 'windows' || ground === 'grille') apron(f, h, GF[1], UP[0][0]); for (let i = 1; i < floors.length; i++) apron(f, h, floors[i - 1][1], floors[i][0]); }
    // the cord up the middle
    const foot = ground === 'windows' ? 0 : ground === 'grille' ? 5.4 : ground === 'door' ? 6.7 : 4.0;
    f.box(c - 0.17, c + 0.17, foot, y1 + 0.35, R, R + 0.26, 'brick'); f.box(c - 0.07, c + 0.07, Math.max(foot, 2.2), y1 + 0.35, R + 0.26, R + 0.33, 'greyBrick');
    if (top) f.box(c - 0.24, c + 0.24, y1 + 0.15, y1 + 0.75, R, R + 0.42, 'stone');
    if (ground !== 'door') f.box(t0, t1, 0, 0.55, R, R + 0.1, 'stone');
    if (ground === 'grille') {
      const h = low[0]; f.face(rect(h.t - 1.15, h.t + 1.15, h.y0, h.y1), [], R - 0.19, 'glass');
      for (let i = 0; i < 8; i++) f.box(h.t - 1.02 + i * 0.29, h.t - 0.98 + i * 0.29 + 0.03, h.y0, h.y1, R - 0.1, R + 0.05, 'dark');
      f.box(h.t - 1.5, h.t + 1.5, 4.75, 5.05, R, R + 0.35, 'stone'); f.box(h.t - 1.5, h.t + 1.5, 2.35, 2.75, R, R + 0.45, 'stone'); f.box(h.t - 1.4, h.t + 1.4, 0.55, 0.95, R, R + 0.7, 'stone');
    }
    if (ground === 'hood') {
      const h = low[0]; leaves(f, h, 2);
      f.slab([[c - 1.9, 2.4], [c + 1.9, 2.4], [c + 1.25, 3.6], [c - 1.25, 3.6]], R, 0.45, 'greyBrick'); f.box(c - 1.95, c + 1.95, 2.28, 2.45, R, 0.6, 'stone');
    }
    if (ground === 'door') hood(f, c, low[0]);
  };
  /** Boarded oak doors at the back of an opening. */
  const leaves = (f: Front, h: Hole, n: number, o = R) => {
    f.face(rect(h.t - h.w / 2, h.t + h.w / 2, h.y0, h.y1), [], o - 0.2, 'copper');
    for (let i = 0; i <= n * 4; i++) { const t = h.t - h.w / 2 + 0.04 + (h.w - 0.08) * i / (n * 4), u = i % 4 ? 0.025 : 0.06; f.box(t - u, t + u, h.y0, h.y1, o - 0.2, o - 0.13, i % 4 ? 'ochre' : 'stone'); }
  };
  /** Pier with its cap, the pair of navigators under their irons, the cords and the carved head block. */
  const pier = (f: Front, t0: number, t1: number, figures = true, foot = 0) => {
    const c = (t0 + t1) / 2, h = (t1 - t0) / 2;
    f.box(t0, t1, foot, PIER, R, 0.15, 'brick'); f.box(t0 + h * 0.45, t1 - h * 0.45, foot, 20.0, 0.15, 0.24, 'brick');
    f.box(t0 - 0.05, t1 + 0.05, 19.95, PIER, R, 0.32, 'brick'); f.box(t0 - 0.05, t1 + 0.05, PIER, PIER + 0.12, R - 0.35, 0.36, 'stone'); f.quad([t1 + 0.05, 19.9, R - 0.35], [t0 - 0.05, 19.9, R - 0.35], [t0 - 0.05, PIER, R - 0.35], [t1 + 0.05, PIER, R - 0.35], 'brick');
    f.run([[0.24, 18.6], [0.34, 18.7], [0.46, 19.9], [0.24, 19.95]].map(p => p as P2), c - 0.12, c + 0.12, 'stone');
    if (!figures) return;
    f.box(t0 - 0.06, t1 + 0.06, 0, 0.55, 0.15, 0.31, 'stone');
    for (const s of [-1, 1]) { const t = c + s * h * 0.62; f.run([[0.15, 5.35], [0.24, 5.35], [0.42, 5.9], [0.4, 6.55], [0.15, 6.55]], t - 0.18, t + 0.18, 'stone'); f.box(t - 0.1, t + 0.1, 6.55, 6.8, 0.15, 0.36, 'stone'); f.box(t - 0.035, t + 0.035, 3.9, 5.35, 0.15, 0.22, 'stone'); }
    f.box(t0 - 0.1, t1 + 0.1, 6.86, 6.95, 0.1, 0.5, 'stone');
    f.box(c - 0.2, c + 0.2, 3.35, 3.85, 0.24, 0.72, 'stone');
  };
  /** The roof over a bay: a zinc dormer with splayed cheeks and, behind it, the stepped fin. */
  const dormer = (f: Front, c: number, half = 1.35, lights = 2) => {
    const o = -0.75, y0 = 20.7, y1 = 22.75, k = half - 0.22, back = -2.6, W = 2 * k - 0.35, hs: Hole[] = lights > 2 ? [-1, 1].map(s => ({t: c + s * (W + 0.2) / 4, w: W / 2 - 0.1, y0: 21.45, y1: 22.6})) : [{t: c, w: W, y0: 21.45, y1: 22.6}];
    f.wall([[c - half, y0], [c + half, y0], [c + k, y1], [c - k, y1]], hs, 'concrete', o, 0.14); hs.forEach(h => f.glaze(h, {frame: 'white', depth: 0.14, lights: Math.min(2, lights), bar: 0.07}, o));
    f.box(c - k + 0.05, c + k - 0.05, 21.28, 21.42, o, o + 0.12, 'concrete');
    f.quad([c - half - 0.25, y0, back], [c - half, y0, o], [c - k, y1, o], [c - k - 0.1, y1, back], 'concrete'); f.quad([c + half, y0, o], [c + half + 0.25, y0, back], [c + k + 0.1, y1, back], [c + k, y1, o], 'concrete');
    const e = k + 0.16, p = k * 0.42, y2 = 23.5;
    f.quad([c - e, y1, o + 0.18], [c + e, y1, o + 0.18], [c + p, y2, -1.5], [c - p, y2, -1.5], 'concrete'); f.quad([c - e, y1, back], [c - e, y1, o + 0.18], [c - p, y2, -1.5], [c - p, y2, back - 0.3], 'concrete'); f.quad([c + e, y1, o + 0.18], [c + e, y1, back], [c + p, y2, back - 0.3], [c + p, y2, -1.5], 'concrete'); f.quad([c - p, y2, -1.5], [c + p, y2, -1.5], [c + p, y2, back - 0.3], [c - p, y2, back - 0.3], 'concrete');
    f.quad([c + e, y1, o + 0.18], [c - e, y1, o + 0.18], [c - e, y1, o], [c + e, y1, o], 'concrete');
  };
  const fin = (f: Front, t: number) => {
    const steps: [number, number, number][] = [[-2.85, -3.5, 27.2], [-3.5, -4.25, 26.7], [-4.25, -5.1, 26.25], [-5.1, -6.0, 25.85]];
    for (const [a, z, y] of steps) solid(f, t - 0.24, t + 0.24, 23.0, y, z, a, 'concrete');
    for (let i = 0; i < 3; i++) f.box(t - 0.3, t + 0.3, 24.6 + i * 0.85, 24.85 + i * 0.85, -2.95, -2.72, 'concrete');
  };
  /** The seamen's entrance: an iron-ribbed figurehead on a hanging brick roof over oak doors. */
  const hood = (f: Front, c: number, h: Hole) => {
    leaves(f, h, 3);
    for (const s of [-1, 1]) solid(f, c + s * 1.95 - 0.38, c + s * 1.95 + 0.38, 0, 3.2, R, 0.75, 'stone');
    solid(f, c - 2.6, c + 2.6, 3.2, 3.5, R, 1.35, 'stone');
    const y0 = 3.5, y1 = 6.7, a = 2.5, z = 0.95, o = 1.25, q = 0.1;
    f.quad([c - a, y0, o], [c + a, y0, o], [c + z, y1, q], [c - z, y1, q], 'greyBrick'); f.quad([c - a, y0, R], [c - a, y0, o], [c - z, y1, q], [c - z, y1, R], 'greyBrick'); f.quad([c + a, y0, o], [c + a, y0, R], [c + z, y1, R], [c + z, y1, q], 'greyBrick'); f.quad([c - z, y1, q], [c + z, y1, q], [c + z, y1, R], [c - z, y1, R], 'greyBrick');
    solid(f, c - 0.28, c + 0.28, 3.5, 6.0, 0.2, 1.5, 'stone'); solid(f, c - 0.18, c + 0.18, 6.0, 6.4, 0.2, 1.2, 'stone');
    for (let i = 0; i < 5; i++) f.box(c - 1.0, c + 1.0, 3.85 + i * 0.4, 3.99 + i * 0.4, 0.2, 1.36 - i * 0.1, 'dark');
  };
  /** Silver ironwork fence round the area: rails, spears and an arched panel at every pier. */
  const fence = (f: Front, t0: number, t1: number, arches: number[]) => {
    const o = 1.05; for (const y of [0.35, 1.12]) solid(f, t0, t1, y, y + 0.06, o - 0.03, o + 0.03, 'concrete');
    const n = Math.round((t1 - t0) / 0.42); for (let i = 0; i <= n; i++) { const t = t0 + (t1 - t0) * i / n; const q: P2[] = [[t - 0.04, 0], [t + 0.04, 0], [t + 0.055, 1.3], [t, 1.62], [t - 0.055, 1.3]]; f.face(q, [], o + 0.03, 'concrete'); f.face([...q].reverse(), [], o - 0.03, 'concrete'); }
    for (let i = 0; i < n; i++) { const t = t0 + (t1 - t0) * (i + 0.5) / n, w = (t1 - t0) / n / 2; for (const y of [0.55, 0.85]) { f.face([[t - w, y + 0.18], [t, y], [t, y + 0.06], [t - w, y + 0.24]], [], o, 'concrete'); f.face([[t, y], [t + w, y + 0.18], [t + w, y + 0.24], [t, y + 0.06]], [], o, 'concrete'); } }
    for (const t of arches) if (t > t0 + 0.5 && t < t1 - 0.5) { f.hood({t, w: 0.7, y0: 0, y1: 1.95, rise: 0.35}, 'concrete', 0.1, 0.06, 0, o); for (const s of [-1, 1]) solid(f, t + s * 0.4 - 0.05, t + s * 0.4 + 0.05, 0, 1.6, o - 0.03, o + 0.06, 'concrete'); }
  };

  // --- Prins Hendrikkade: twelve bays between the corner pier and the tower ---------------------------------------------------------------------
  const STEP = 5.11, at = (i: number) => 4.35 + STEP * i, H = 0.62, LAST = at(11) + STEP / 2;
  north.box(0, 1.75, 0, PIER, R, 0.15, 'brick'); north.box(-0.05, 1.8, PIER, PIER + 0.12, R - 0.4, 0.2, 'stone'); north.box(0, 1.75, 0, 0.55, 0.15, 0.24, 'stone');
  for (let i = 0; i < 12; i++) {
    const c = at(i), mid = i >= 5 && i <= 7;
    bay(north, i ? c - STEP / 2 : 1.75, c + STEP / 2, {at: [c - 1.03, c + 1.03], top: !mid, ground: i === 8 ? 'door' : i === 11 ? 'grille' : 'windows'});
    if (!mid) { dormer(north, c); fin(north, c); }
    if (i && i !== 6 && i !== 7) pier(north, c - STEP / 2 - H, c - STEP / 2 + H);
    if (i === 6 || i === 7) { const t = c - STEP / 2; north.box(t - H, t + H, 0, 15.3, R, 0.15, 'brick'); north.box(t - 0.34, t + 0.34, 0, 14.9, 0.15, 0.24, 'brick'); for (const s of [-1, 1]) { north.run([[0.15, 5.35], [0.24, 5.35], [0.42, 5.9], [0.4, 6.7], [0.15, 6.7]], t + s * 0.4 - 0.18, t + s * 0.4 + 0.18, 'stone'); } north.box(t - 0.72, t + 0.72, 6.86, 6.95, 0.1, 0.5, 'dark'); north.box(t - 0.2, t + 0.2, 3.35, 3.85, 0.24, 0.72, 'stone'); }
  }
  // The middle three bays close in one broad gable with three pointed oriels.
  const M = at(6), GO = 0.12, g0 = M - 1.5 * STEP + H, g1 = M + 1.5 * STEP - H;
  north.face([[g0, 15.3], [g1, 15.3], [g1, 21.5], [M + 5.4, 22.3], [M, 24.5], [M - 5.4, 22.3], [g0, 21.5]], [], GO, 'brick');
  north.quad([g1, 15.3, R], [g0, 15.3, R], [g0, 15.3, GO], [g1, 15.3, GO], 'stone');
  north.dentils(g0, g1, 14.95, 15.3, 0.5, 0.6, 0.3, 'stone', R + 0.12);
  for (const s of [-1, 1]) {
    const lo: P2 = [M + s * 5.4, 22.3], end: P2 = [s < 0 ? g0 : g1, 21.5];
    for (const [p, q] of [[[M + s * 0.004, 24.5] as P2, lo], [[lo[0], lo[1] - 0.004] as P2, end]]) { const r: P2[] = [p, q, [q[0], q[1] + 0.16], [p[0], p[1] + 0.16]]; north.slab(s < 0 ? [...r].reverse() : r, -0.35, GO + 0.18, 'stone'); }
    roof(b, [at3(north, M, 24.6, 0), at3(north, M, 24.6, -3.6), at3(north, M + s * 5.4, 22.4, -1.7), at3(north, M + s * 5.4, 22.4, 0)], 'slate');
  }
  for (let i = 5; i <= 7; i++) {
    const c = at(i), pts: P2[] = [[-1.2, GO], [0, GO + 0.95], [1.2, GO]];
    for (const s of [0, 1]) {
      const f = new Front(b, north.at(c + pts[s][0], pts[s][1]), north.at(c + pts[s + 1][0], pts[s + 1][1])), L = f.len, y = [21.7, 22.2], h: Hole = {t: s ? 0.66 : L - 0.66, w: 1.1, y0: 17.0, y1: 20.7};
      f.wall([[0, 16.6], [L, 16.6], [L, s ? y[0] : y[1]], [0, s ? y[1] : y[0]]], [h], 'brick', 0, 0.14); f.glaze(h, {frame: 'ochre', depth: 0.14, lights: 3, transoms: [18.2, 19.9], bar: 0.07});
      f.box(0, L, 16.5, 16.75, 0, 0.12, 'stone'); f.box(0, L, 20.85, 21.0, 0, 0.08, 'stone');
    }
    for (const s of [-1, 1]) roof(b, [at3(north, c + s * 1.2, 21.7, GO), at3(north, c, 22.2, GO + 0.95), at3(north, c, 22.6, GO)], 'concrete');
    // stone cup under the oriel
    north.tris([[c - 1.2, 16.6, GO], [c, 15.95, GO + 0.02], [c, 16.6, GO + 0.95], [c, 16.6, GO + 0.95], [c, 15.95, GO + 0.02], [c + 1.2, 16.6, GO]], 'stone');
  }
  for (const c of [M - STEP / 2, M + STEP / 2]) {
    north.box(c - 0.5, c + 0.5, 20.9, 22.5, GO, GO + 0.5, 'stone'); north.box(c - 0.62, c + 0.62, 22.5, 22.75, GO, GO + 0.62, 'concrete'); north.box(c - 0.28, c + 0.28, 21.5, 22.2, GO + 0.5, GO + 0.56, 'dark');
    north.run([[GO, 18.9], [GO + 0.2, 19.0], [GO + 0.42, 20.9], [GO, 20.9]], c - 0.24, c + 0.24, 'stone');
    for (const s of [-1, 1]) { const r: P2[] = [[c + s * 0.12, 16.9], [c + s * 0.24, 16.9], [c + s * 1.0, 20.6], [c + s * 0.88, 20.6]]; north.slab(s < 0 ? r.map(p => p).reverse() : r, GO, GO + 0.08, 'stone'); }
  }
  strokeWord(north, 'HET', M - 5.25, M - 3.55, 15.5, 0.72, GO + 0.08, 'gold'); strokeWord(north, 'SCHEEPVAART', M - 2.95, M + 3.1, 15.45, 0.8, GO + 0.08, 'gold'); strokeWord(north, 'HUIS', M + 3.4, M + 5.45, 15.5, 0.72, GO + 0.08, 'gold');
  for (const i of [5, 6, 7]) if (i !== 6) fin(north, at(i));
  fence(north, 0.4, at(8) - 2.45, Array.from({length: 8}, (_, i) => at(i) + STEP / 2)); fence(north, at(8) + 2.45, at(10) + 2.4, [at(9) + STEP / 2]);
  // house flags of the six shipping lines and their neighbours, one mast to a fin
  const cloth: [Col, Col][] = [['gold', 'white'], ['copper', 'white'], ['white', 'blue'], ['copper', 'white'], ['green', 'white'], ['blue', 'copper'], ['blue', 'gold'], ['white', 'gold'], ['white', 'blue'], ['copper', 'blue']];
  const flag = (x: number, z: number, y0: number, y1: number, [c, d]: [Col, Col]) => {
    const f = new Front(b, [x, z], [x - 0.75, z - 0.66]); f.column(0, 0, y0, y1, 0.05, 'white', 5);
    for (const [i, k] of [c, d, c].entries()) for (const flip of [false, true]) { const y = y1 - 0.15 - i * 0.32, p: [number, number, number][] = [[0.05, y - 0.32, 0], [0.8, y - 0.4, 0.14], [0.8, y - 0.08, 0.14], [0.05, y, 0]], r: [number, number, number][] = [[0.8, y - 0.4, 0.14], [1.5, y - 0.3, 0], [1.5, y + 0.02, 0], [0.8, y - 0.08, 0.14]]; for (const q of [p, r]) f.tris(flip ? [q[0], q[2], q[1], q[0], q[3], q[2]] : [q[0], q[1], q[2], q[0], q[2], q[3]], k); }
  };
  for (let i = 0; i < 10; i++) if (i !== 6) { const [x, z] = north.at(at(i), -3.9); flag(x, z, 26.4, 31.0, cloth[i]); }

  // --- canal side: six bays, the bent corner, seven bays on the Binnenkant ----------------------------------------------------------------------
  const WS = 5.13, wt = (i: number) => 8.05 + WS * i, SS = 4.97;
  for (let i = 0; i < 6; i++) { const c = wt(i) + WS / 2; bay(west, wt(i), wt(i + 1), {ground: i ? 'windows' : 'grille'}); dormer(west, c, 1.33); fin(west, c); if (i) pier(west, wt(i) - H, wt(i) + H); }
  pier(west, wt(6) - H, wt(6) + H);
  const sEdge = [3.0, 6.85, 10.65, 14.55, 14.55 + SS, 14.55 + 2 * SS, 14.55 + 3 * SS, 14.55 + 4 * SS];
  for (let i = 0; i < 7; i++) {
    const a = sEdge[i], z = sEdge[i + 1], c = (a + z) / 2, slim = i < 3;
    bay(south, a, z, {w: slim ? 0.9 : 1.52, at: slim ? [c - 0.68, c + 0.68] : [c - 1.0, c + 1.0], ground: i === 3 ? 'hood' : 'windows'}); pier(south, a - (slim ? 0.55 : H), a + (slim ? 0.55 : H));
    if (i !== 1) dormer(south, i ? c : sEdge[1], i ? (i === 2 ? 0.95 : 1.3) : 2.6, i ? (i === 2 ? 1 : 2) : 4); fin(south, c);
  }
  south.box(sEdge[7] - 0.4, south.len - 0.06, 0, PIER, R, 0.15, 'brick'); south.box(sEdge[7] - 0.45, south.len + 0.05, PIER, PIER + 0.12, R - 0.4, 0.2, 'stone');
  fence(west, wt(1), wt(6), Array.from({length: 6}, (_, i) => wt(i + 1))); fence(south, 3, sEdge[3] + 0.6, sEdge); fence(south, sEdge[4] - 0.6, sEdge[7], sEdge);
  const turn: P2[] = [west.at(wt(6) + H - 0.05, R), [K0[0] + 0.25, K0[1]], [K1[0] + 0.25, K1[1]], south.at(sEdge[0] - 0.5, R)];
  for (let k = 0; k < 3; k++) {
    const f = new Front(b, turn[k], turn[k + 1]), L = f.len, c = L / 2, w = Math.min(1.35, L - 0.55), hs: Hole[] = [[...GF] as P2, UP[0], UP[1], [16.4, 17.85] as P2].map(([y0, y1]) => ({t: c, w, y0, y1}));
    const top: P2[] = k === 1 ? [[L, 21.3], [c, 22.0], [0, 21.3]] : k ? [[L, 20.4], [0, 21.3]] : [[L, 21.3], [0, 20.4]];
    f.wall([[0, 0], [L, 0], ...top], hs, 'brick', 0, 0.2); hs.forEach((h, i) => { oak(f, h, 0); if (i) corbel(f, c, h.y0, 0); });
    f.box(0, L, 0, 0.55, 0, 0.1, 'stone'); for (const [y0, y1] of [[0.62, GF[0]], [GF[1], UP[0][0]], [UP[0][1], UP[1][0]], [UP[1][1], UP[2][0]]]) f.box(c - w / 2 - 0.08, c + w / 2 + 0.08, y0 + 0.16, y1 - 0.06, 0, 0.07, 'greyBrick');
    for (const t of k === 1 ? [0, L] : []) solid(f, t - 0.16, t + 0.16, 0, 20.9, -0.1, 0.22, 'brick');
    const cop: P2[] = top.map(p => [p[0], p[1] + 0.14] as P2); for (let i = 1; i < top.length; i++) f.slab([top[i], top[i - 1], cop[i - 1], cop[i]], -0.35, 0.15, 'stone');
    if (k === 1) { // Neptune's group under the point of the gable
      f.box(c - 0.85, c + 0.85, 18.0, 18.3, 0, 0.5, 'stone'); for (const s of [-1, 0, 1]) { const y = s ? 20.1 : 21.0; f.run([[0, 18.3], [0.42, 18.3], [0.5, y - 0.9], [0.3, y - 0.35], [0, y - 0.35]], c + s * 0.6 - 0.25, c + s * 0.6 + 0.25, 'stone'); f.box(c + s * 0.6 - 0.15, c + s * 0.6 + 0.15, y - 0.35, y, 0, 0.36, 'stone'); }
    } else f.box(k ? 0.05 : L - 0.6, k ? 0.6 : L - 0.05, 18.4, 19.8, 0, 0.35, 'stone');
  }

  // --- short east end and the walls round the court ----------------------------------------------------------------------------------------------
  const EL = east.len, eb: [number, number, number[], number][] = [[1.0, 7.6, [3.2, 5.4], 1.1], [8.4, 12.9, [9.65, 11.75], 1.45], [13.5, 17.6, [14.55, 16.5], 1.3]];
  let prev = 0;
  for (const [a, z, ax, w] of eb) { bay(east, a, z, {at: ax, w}); east.box(prev, a, 0, PIER, R, 0.15, 'brick'); east.box(prev, a, PIER, PIER + 0.12, R - 0.35, 0.22, 'stone'); prev = z; }
  east.box(prev, EL, 0, PIER, R, 0.15, 'brick'); east.box(prev, EL + 0.05, PIER, PIER + 0.12, R - 0.35, 0.22, 'stone'); east.box(prev, EL, 0, 0.55, 0.15, 0.24, 'stone');
  dormer(east, 10.7); fin(east, 10.7); dormer(east, 4.3);
  // the carved seafarers wrapped round the corner
  east.box(EL - 2.1, EL, 6.2, 6.45, 0.15, 0.6, 'stone'); for (const [k, y] of [[1.75, 7.6], [1.1, 8.0], [0.35, 8.7]]) { east.run([[0.15, 5.2], [0.35, 5.6], [0.52, 6.45], [0.48, y - 0.3], [0.15, y - 0.3]], EL - k - 0.27, EL - k + 0.27, 'stone'); east.box(EL - k - 0.16, EL - k + 0.16, y - 0.3, y + 0.1, 0.15, 0.42, 'stone'); }
  const flue: P2[] = [north.at(2.3, -0.75)]; for (const [x, z] of flue) { b.add(new T.CylinderGeometry(0.75, 0.85, 1.6, 8), 'concrete', x, 22.0, z); b.add(new T.ConeGeometry(0.72, 2.6, 8), 'slate', x, 24.0, z); b.add(new T.CylinderGeometry(0.04, 0.08, 0.9, 5), 'dark', x, 25.6, z); }

  /** Plain rear wall with a grid of paired windows. */
  const rear = (f: Front, top: P2[], c: Col, rows: P2[], pitch: number, skip: (t: number, y: number) => boolean = () => false, frame: Col = 'white') => {
    const n = Math.max(1, Math.floor((f.len - 0.8) / pitch)), hs: Hole[] = []; for (let i = 0; i < n; i++) for (const [y0, y1] of rows) { const t = f.len / 2 + (i - (n - 1) / 2) * pitch; if (!skip(t, y0)) hs.push({t, w: Math.min(1.5, pitch * 0.55), y0, y1}); }
    f.wall([[0, 0], [f.len, 0], ...top], hs, c, 0, 0.15); hs.forEach(h => { f.glaze(h, {frame, depth: 0.15, lights: 2, transoms: [h.y0 + (h.y1 - h.y0) * 0.66], bar: 0.08}); f.box(h.t - h.w / 2 - 0.08, h.t + h.w / 2 + 0.08, h.y0 - 0.12, h.y0, 0, 0.1, 'stone'); });
  };
  const all: P2[] = [[1.2, 3.6], ...UP, [21.2, 23.6]];
  const party = own(S1, C0), cA = own(C0, C1), cB = own(C1, C2), cC = own(C2, E0);
  rear(party, [[party.len, DECK], [SLOPE, DECK], [0, EAVE - 0.1]], 'brick', [[18.6, 20.4], [21.6, 23.6]], 3.6, t => t < 4.5, 'ochre'); // over the roof of Binnenkant 12
  rear(cA, [[cA.len, DECK], [0, DECK]], 'brick', all.slice(1), 3.0, undefined, 'ochre'); rear(cB, [[cB.len, DECK], [0, DECK]], 'brick', all.slice(1), 3.0, undefined, 'ochre'); rear(cC, [[cC.len, EAVE - 0.1], [cC.len - SLOPE, DECK], [0, DECK]], 'brick', all.slice(1), 3.0, (t, y) => y > 20 && t > 9, 'ochre');

  // The one-storey kitchens that fill the court (BAG plan, 3DBAG roof at 2.5 to 3.9 m); the court walls have no ground-floor windows behind them.
  b.add(new T.ExtrudeGeometry(new T.Shape([C0, C1, C2, E0, B3, B4, B5].map(p => new T.Vector2(...p))), {depth: 3.8, bevelEnabled: false}).rotateX(Math.PI / 2).translate(0, 3.8, 0), 'concrete');

  // --- roof of the block: zinc slopes round a flat top ---------------------------------------------------------------------------------------------
  const cut = (p: P2, q: P2, d: number, r: P2, s: P2, e: number): P2 => { // where two edges meet after moving d and e metres into the block
    const u = [q[0] - p[0], q[1] - p[1]], v = [s[0] - r[0], s[1] - r[1]], lu = Math.hypot(u[0], u[1]), lv = Math.hypot(v[0], v[1]);
    const a = [p[0] + u[1] / lu * d, p[1] - u[0] / lu * d], c = [r[0] + v[1] / lv * e, r[1] - v[0] / lv * e], k = ((c[0] - a[0]) * v[1] - (c[1] - a[1]) * v[0]) / (u[0] * v[1] - u[1] * v[0]);
    return [a[0] + u[0] * k, a[1] + u[1] * k];
  };
  const iA = cut(C2, E0, 0, E0, E1, SLOPE), iB = cut(E0, E1, SLOPE, E1, N1, SLOPE), iC = cut(E1, N1, SLOPE, W0, W1, SLOPE), iD = cut(W0, W1, SLOPE, S0, S1, SLOPE), iE = cut(S0, S1, SLOPE, S1, C0, 0);
  const lift = ([x, z]: P2, y: number): [number, number, number] => [x, y, z];
  const G = 0.3, o24 = cut(C2, E0, 0, E0, E1, G), o25 = cut(E0, E1, G, E1, N1, G), oN = cut(E1, N1, G, N1, W0, G), oW = cut(N1, W0, G, W0, W1, G), oQ = cut(W0, W1, G, S0, S1, G), oS = cut(S0, S1, G, S1, C0, 0), low = EAVE - 0.1;
  [[o24, o25, iB, iA], [o25, oN, iC, iB], [oW, oQ, iD, iC], [oQ, oS, iE, iD]].forEach(([p, q, r, s], k) => { const y = k % 2 * 0.012; roof(b, [lift(p, low + y), lift(q, low + y), lift(r, DECK + y), lift(s, DECK + y)], 'concrete'); });
  roof(b, [lift(oN, low - 0.012), lift(oW, low - 0.012), lift(iC, DECK - 0.012)], 'concrete');
  const flat = (ring: P2[], y: number, c: Col) => b.add(upwardRoofPlane(new T.Shape(ring.map(p => new T.Vector2(p[0], p[1]))), y), c);
  flat([C0, C1, C2, iA, iB, iC, iD, iE], DECK - 0.005, 'dark'); flat([C0, C1, C2, o24, o25, oN, oW, oQ, oS], low - 0.005, 'concrete'); // boarded floor under the slopes
  /** Free-standing brick or metal block on a flat roof. */
  const block = (p: P2, q: P2, depth: number, y0: number, y1: number, c: Col, cap: Col) => { const f = new Front(b, p, q); solid(f, 0, f.len, y0, y1, -depth, 0, c); solid(f, -0.12, f.len + 0.12, y1, y1 + 0.18, -depth - 0.12, 0.12, cap); };
  block([-4.6, 6.4], [7.2, 1.9], 3.8, DECK, 29.6, 'brick', 'stone'); block([3.5, -15.5], [9.5, -17.8], 4, DECK, 27.8, 'brick', 'stone');

  // --- the tower on the prow ---------------------------------------------------------------------------------------------------------------------------
  const prow = new Front(b, P0, P1), OUT = 1.05, OV = 5.9, tN = LAST - 0.08, tW = wt(0) + 0.08;
  const plan: P2[] = [north.at(tN, R), north.at(tN, OUT), north.at(69.7, OUT), prow.at(0, 0.5), prow.at(prow.len, 0.5), west.at(0.7, OUT), west.at(tW, OUT), west.at(tW, R)], crest = [21.5, 21.7, 23.1, 23.4, 23.4, 23.1, 21.7, 21.5];
  const crown: P2 = [-5.15, -42.75];
  const relief = (f: Front, t: number) => { for (let i = 0; i < 17; i++) f.box(t - (i % 2 ? 0.2 : 0.32), t + (i % 2 ? 0.2 : 0.32), 6.6 + i * 0.86, 7.1 + i * 0.86, 0, i % 2 ? 0.1 : 0.17, i % 2 ? 'greyBrick' : 'stone'); };
  for (let k = 0; k < 7; k++) {
    const f = own(plan[k], plan[k + 1]), L = f.len, main = k === 1 || k === 5, m = (t: number) => (k < 3 ? t : L - t), hs: Hole[] = [];
    for (const [y0, y1] of UP) { if (main) hs.push({t: m(1.05), w: 0.62, y0: y0 + 0.9, y1: y1 - 0.4}, {t: m(L - 2.0), w: 1.4, y0, y1}); else if (k === 0 || k === 6) hs.push({t: L / 2, w: 0.6, y0: y0 + 0.4, y1}); }
    f.wall([[0, OV], [L, OV], [L, crest[k + 1]], [0, crest[k]]], hs, 'brick', 0, 0.2);
    hs.forEach(h => { if (h.w > 1) { oak(f, h, 0); corbel(f, h.t, h.y0, 0); } else { f.glaze(h, {frame: 'ochre', depth: 0.2, lights: 1, transoms: [h.y0 + (h.y1 - h.y0) * 0.66], bar: 0.08}); f.box(h.t - h.w / 2 - 0.06, h.t + h.w / 2 + 0.06, h.y0 - 0.14, h.y0, 0, 0.1, 'stone'); } });
    f.slab([[0, crest[k]], [L, crest[k + 1]], [L, crest[k + 1] + 0.2], [0, crest[k] + 0.2]], -0.35, 0.14, 'stone'); f.box(0, L, OV - 0.02, OV + 0.4, 0, 0.12, 'stone');
    if (main) { relief(f, m(2.45)); f.box(L - 0.14, L + 0.1, OV, crest[k + 1], 0, 0.16, 'brick'); }
    if (k === 3) { // pointed window through three storeys between the two lettered piers
      const c = L / 2, a = 0.78, d = 0.62;
      for (const s of [0, 1]) { const g = new Front(b, f.at(s ? c : c - a, s ? d : 0), f.at(s ? c + a : c, s ? 0 : d)), l = g.len; const w3 = UP.map(([y0, y1]) => ({t: l / 2, w: l - 0.18, y0, y1}));
        g.wall([[0, OV + 0.4], [l, OV + 0.4], [l, 21.4], [0, 21.4]], w3, 'brick', 0, 0.12); w3.forEach(h => { g.glaze(h, {frame: 'ochre', depth: 0.12, lights: 1, transoms: [h.y0 + 2.1], bar: 0.1}); g.box(0, l, h.y0 - 0.28, h.y0 - 0.02, 0, 0.12, 'stone'); }); g.box(0, l, 21.2, 21.55, 0, 0.12, 'stone'); }
      for (const s of [-1, 1]) roof(b, [at3(f, c + s * a, 21.5, 0), at3(f, c, 21.5, d), at3(f, c, 22.1, 0)], 'concrete'); f.tris([[c - a, OV + 0.4, 0], [c, 5.5, 0.02], [c, OV + 0.4, d], [c, OV + 0.4, d], [c, 5.5, 0.02], [c + a, OV + 0.4, 0]], 'stone');
      [...'AMRATH'].forEach((ch, i) => strokeLetter(f, ch, 0.12, 13.1 - i * 0.98, 0.46, 0.68, 0.14, 'gold')); [...'HOTEL'].forEach((ch, i) => strokeLetter(f, ch, L - 0.58, 13.1 - i * 0.98, 0.46, 0.68, 0.14, 'gold'));
    }
    if (k === 2 || k === 4 || k === 3) for (const t of k === 3 ? [0, L] : [k === 2 ? 0.1 : L - 0.1]) { solid(f, t - 0.24, t + 0.24, 20.6, 25.0, -0.3, 0.3, 'stone'); solid(f, t - 0.36, t + 0.36, 22.0, 22.3, -0.4, 0.45, 'concrete'); solid(f, t - 0.32, t + 0.32, 23.9, 24.2, -0.4, 0.4, 'concrete'); solid(f, t - 0.11, t + 0.11, 25.0, 25.7, -0.11, 0.11, 'concrete'); }
  }
  for (let k = 0; k < 7; k++) roof(b, [lift(plan[k], crest[k]), lift(plan[k + 1], crest[k + 1]), lift(crown, 24.4)], 'concrete');
  { const g = upwardRoofPlane(new T.Shape(plan.map(p => new T.Vector2(...p))), OV), x = g.index!; for (let i = 0; i < x.count; i += 3) { const n = x.getX(i + 1); x.setX(i + 1, x.getX(i + 2)); x.setX(i + 2, n); } g.computeVertexNormals(); b.add(g, 'stone'); }
  // ground floor, set back under the overhang: stone sea-figures either side of the steps to the open porch
  const foot: P2[] = [north.at(tN, R), N1, P0, P1, W0, west.at(tW, R)];
  for (let k = 0; k < 5; k++) {
    const f = new Front(b, foot[k], foot[k + 1]), L = f.len, side = k === 0 || k === 4, near = (t: number) => (k ? L - t : t), slits: Hole[] = side ? [1.3, 2.6].map(t => ({t: near(t), w: 0.72, y0: 2.6, y1: 4.7})) : [];
    const porch: Hole = {t: L / 2, w: 2.0, y0: 0.95, y1: 4.5};
    f.wall(rect(0, L, 0, OV), k === 2 ? [porch] : slits, 'brick', 0, k === 2 ? 1.2 : 0.2); slits.forEach(h => f.glaze(h, {frame: 'ochre', depth: 0.2, lights: 1, transoms: [4.0], bar: 0.08}));
    if (side) { f.box(0, L, 0, 0.6, 0, 0.12, 'stone'); const t = near(5.2); f.run([[0, 0], [0.75, 0], [0.7, 2.6], [0.4, 4.4], [0.9, OV], [0, OV]], t - 1.1, t + 1.1, 'stone'); f.run([[0, 3.2], [0.45, 3.4], [1.0, 4.9], [1.0, OV], [0, OV]], near(0.45) - 0.45, near(0.45) + 0.45, 'stone'); }
    if (k === 2) {
      f.face(rect(L / 2 - 1, L / 2 + 1, 0.95, 4.5), [], -1.2, 'copper'); for (let i = 0; i <= 6; i++) f.box(L / 2 - 0.98 + i * 0.32, L / 2 - 0.92 + i * 0.32, 0.95, 4.5, -1.2, -1.12, 'ochre'); f.box(L / 2 - 1, L / 2 + 1, 3.55, 3.7, -1.2, -1.05, 'stone');
      f.box(L / 2 - 1.3, L / 2 + 1.3, 4.5, 4.95, 0, 0.5, 'stone'); for (const s of [-1, 1]) f.box(L / 2 + s * 1.25 - 0.22, L / 2 + s * 1.25 + 0.22, 0, 4.5, 0, 0.45, 'stone');
      for (let i = 0; i < 5; i++) solid(f, L / 2 - 1.0, L / 2 + 1.0, i * 0.18, (i + 1) * 0.18, -1.12, 1.35 - i * 0.28, 'stone');
    }
  }
  // the lead crown: scaled drum, spiked gallery, lantern
  const oct = (r0: number, r1: number, y0: number, y1: number, c: Col, seg = 8) => { const g = new T.CylinderGeometry(r1, r0, y1 - y0, seg, 1, true).toNonIndexed(); g.rotateY(Math.PI / 8); g.computeVertexNormals(); b.add(g, c, crown[0], (y0 + y1) / 2, crown[1]); };
  oct(3.75, 2.85, 21.6, 27.9, 'slate'); oct(2.9, 3.3, 27.3, 27.8, 'dark'); oct(3.3, 3.3, 27.8, 29.0, 'concrete'); oct(3.1, 3.1, 27.8, 29.0, 'concrete'); oct(2.55, 2.05, 28.2, 32.0, 'slate'); oct(2.2, 2.35, 31.8, 32.3, 'concrete');
  flat(Array.from({length: 8}, (_, i) => { const a = i * Math.PI / 4 + Math.PI / 8; return [crown[0] + 2.35 * Math.cos(a), crown[1] + 2.35 * Math.sin(a)] as P2; }), 32.3, 'dark'); flat(Array.from({length: 8}, (_, i) => { const a = i * Math.PI / 4 + Math.PI / 8; return [crown[0] + 3.3 * Math.cos(a), crown[1] + 3.3 * Math.sin(a)] as P2; }), 28.25, 'concrete');
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4 + Math.PI / 8, u: P2 = [Math.cos(a), Math.sin(a)], f = new Front(b, [crown[0] - u[1] * -1, crown[1] + u[0] * -1], [crown[0] - u[1], crown[1] + u[0]]), v = Math.cos(Math.PI / 8);
    // corners of the octagon: posts through the gallery; faces: a groove, a slot window and a hanging bracket
    const outw = f.at(1, 1), s = Math.hypot(outw[0] - crown[0], outw[1] - crown[1]) > 0 && (outw[0] - crown[0]) * u[0] + (outw[1] - crown[1]) * u[1] > 0 ? 1 : -1;
    const post = (o0: number, o1: number, w: number, y0: number, y1: number, c: Col) => (s > 0 ? solid(f, 1 - w, 1 + w, y0, y1, o0, o1, c) : solid(f, 1 - w, 1 + w, y0, y1, -o1, -o0, c));
    post(3.1, 3.6, 0.16, 26.3, 30.0, 'concrete'); post(3.35, 3.75, 0.24, 28.1, 28.6, 'concrete'); post(3.2, 3.45, 0.08, 30.0, 30.6, 'concrete'); post(1.9, 2.5, 0.13, 31.4, 32.8, 'concrete');
    const n = a + Math.PI / 8, w: P2 = [Math.cos(n), Math.sin(n)], h = new Front(b, [crown[0] + w[0] * 2.9 * v - w[1], crown[1] + w[1] * 2.9 * v + w[0]], [crown[0] + w[0] * 2.9 * v + w[1], crown[1] + w[1] * 2.9 * v - w[0]]);
    h.quad([0.8, 23.2, 0.62], [1.2, 23.2, 0.62], [1.2, 27.4, 0.08], [0.8, 27.4, 0.08], 'dark'); h.box(0.62, 1.38, 27.0, 27.5, -0.3, 0.5, 'concrete'); h.box(0.78, 1.22, 30.0, 30.7, -1.0, -0.36, 'stone');
  }
  for (const [dx, dz, y] of [[2.6, -1.6, 36.4], [-2.8, -1.2, 36.4], [0.4, 2.9, 36.0]]) flag(crown[0] + dx, crown[1] + dz, 28.3, y, dx > 2 ? ['copper', 'white'] : dx < 0 ? ['blue', 'blue'] : ['white', 'copper']);
  b.add(new T.CylinderGeometry(0.05, 0.12, 2.6, 6), 'dark', crown[0], 33.6, crown[1]); b.add(new T.SphereGeometry(0.24, 8, 6), 'gold', crown[0], 34.7, crown[1]);
  for (const [x, z] of [north.at(tN + 0.35, OUT - 0.3), west.at(tW - 0.35, OUT - 0.3)]) { b.add(new T.CylinderGeometry(0.62, 0.3, 1.5, 8), 'concrete', x, 20.9, z); b.add(new T.CylinderGeometry(0.72, 0.62, 0.35, 8), 'concrete', x, 21.8, z); b.add(new T.ConeGeometry(0.62, 2.5, 8), 'slate', x, 23.2, z); }

  // --- the wing of house fronts ----------------------------------------------------------------------------------------------------------------------------
  const HR: P2[] = [[0.95, 3.1], [5.0, 6.75], [8.3, 9.9]], TOP = 11.9;
  /** One house: brick front, white sashes over blue-stone sills, a panelled door in a grey surround, a white cornice. */
  const house = (f: Front, t0: number, t1: number, c: Col, n: number, door: number, o: {base?: boolean; eave?: number; small?: boolean} = {}) => {
    const p = (t1 - t0) / n, y1 = o.eave ?? TOP, hs: Hole[] = [], doors: Hole[] = [];
    for (let i = 0; i < n; i++) for (const [r, [a, z]] of HR.entries()) { const t = t0 + p * (i + 0.5); if (!r && i === door) doors.push({t, w: 1.05, y0: 0.55, y1: 3.4}); else hs.push({t, w: o.small ? 0.7 : Math.min(1.05, p * 0.55), y0: a, y1: z}); }
    f.wall(rect(t0, t1, 0, y1), [...hs, ...doors], c, 0, 0.15);
    hs.forEach(h => { f.glaze(h, {frame: 'white', depth: 0.15, lights: 1, transoms: [h.y0 + (h.y1 - h.y0) * 0.5], bar: 0.1}); f.box(h.t - h.w / 2 - 0.1, h.t + h.w / 2 + 0.1, h.y0 - 0.13, h.y0, 0, 0.1, 'stone'); });
    doors.forEach(h => { f.glaze({...h, y0: 2.75}, {frame: 'white', depth: 0.15, lights: 1, bar: 0.08}); f.box(h.t - h.w / 2, h.t + h.w / 2, h.y0, 2.75, -0.15, -0.06, 'dark'); for (const s of [-1, 1]) f.box(h.t + s * 0.66 - 0.13, h.t + s * 0.66 + 0.13, 0, 3.4, 0, 0.12, 'stone'); f.box(h.t - 0.8, h.t + 0.8, 3.4, 3.7, 0, 0.16, 'stone'); solid(f, h.t - 0.8, h.t + 0.8, 0, 0.27, 0, 0.75, 'stone'); solid(f, h.t - 0.8, h.t + 0.8, 0.27, 0.55, 0, 0.4, 'stone'); });
    f.box(t0, t1, 0, 0.5, 0, 0.08, 'stone'); f.run([[0, y1 - 0.45], [0.12, y1 - 0.45], [0.42, y1 - 0.1], [0.42, y1 + 0.12], [0, y1 + 0.12]], t0 + 0.02, t1 - 0.02, 'white');
    if (o.base) { f.box(t0, t1, 3.75, 4.05, 0, 0.16, 'stone'); }
  };
  const quay = own(B0, B1), lane = own(B1, B2);
  house(quay, 0, 4.7, 'pink', 2, 0); house(quay, 4.7, 8.9, 'bronze', 2, 1, {eave: 12.8}); house(quay, 8.9, 13.5, 'red', 3, 2); house(quay, 13.5, quay.len, 'pink', 3, 0);
  { const f = quay; solid(f, 6.4, 8.8, 4.45, 7.4, 0, 0.75, 'white'); for (const t of [6.98, 7.6, 8.22]) { f.face(rect(t - 0.25, t + 0.25, 5.4, 7.1), [], 0.81, 'glass'); } f.box(9.3, 12.0, 4.75, 4.9, 0, 0.7, 'stone'); for (let i = 0; i <= 12; i++) f.box(9.32 + i * 0.22, 9.36 + i * 0.22, 4.9, 5.85, 0.62, 0.67, 'dark'); f.box(9.3, 12.0, 5.85, 5.92, 0.6, 0.69, 'dark'); }
  house(lane, 0, 13.2, 'pink', 4, 3, {small: true}); house(lane, 13.2, 19.0, 'red', 3, 2); house(lane, 19.0, 24.6, 'red', 3, 0); house(lane, 24.6, 30.4, 'red', 3, 2); house(lane, 30.4, 37.2, 'red', 3, 0); house(lane, 37.2, lane.len, 'red', 3, 1, {base: true});
  const HW: P2[] = [[1.0, 2.9], [4.9, 6.7], [8.2, 9.9]], wing: P2[] = [B0, B1, B2, E0, B3, B4, B5], n = wing.length;
  for (let k = 2; k < n; k++) { const f = own(wing[k], wing[(k + 1) % n]); rear(f, [[f.len, TOP], [0, TOP]], 'red', k === n - 1 || k === 3 ? [] : k > 3 ? HW.slice(1) : HW, 3.1); f.box(0, f.len, TOP - 0.25, TOP + 0.12, 0, 0.15, 'white'); }
  const inset = wing.map((p, i) => cut(wing[(i + n - 1) % n], p, i === 0 || i > 2 ? 0.25 : 1.35, p, wing[(i + 1) % n], i < 2 ? 1.35 : 0.25));
  wing.forEach((p, i) => { const q = wing[(i + 1) % n], y = i === n - 1 ? -0.012 : i % 2 * 0.012; roof(b, [lift(p, TOP + 0.02 + y), lift(q, TOP + 0.02 + y), lift(inset[(i + 1) % n], 14.3 + y), lift(inset[i], 14.3 + y)], 'slate'); }); flat(inset, 14.295, 'dark'); flat(wing, TOP + 0.015, 'concrete');
  for (const [f, t, c] of [[lane, 16.1, 'red'], [lane, 21.8, 'concrete'], [lane, 27.5, 'red'], [lane, 33.8, 'concrete'], [quay, 2.9, 'concrete'], [quay, 11.2, 'concrete']] as [Front, number, Col][]) {
    const hs: Hole[] = [-0.62, 0.62].map(k => ({t: t + k, w: 0.75, y0: 13.0, y1: 14.15})); f.wall([[t - 1.3, 12.6], [t + 1.3, 12.6], [t + 1.3, 14.45], [t + 0.7, 15.1], [t - 0.7, 15.1], [t - 1.3, 14.45]], hs, c, -0.45, 0.1); hs.forEach(h => f.glaze(h, {frame: 'white', depth: 0.1, lights: 1, transoms: [13.6], bar: 0.07}, -0.45));
    for (const s of [-1, 1]) { const x = t + s * 1.3; f.tris(s > 0 ? [[x, 12.6, -0.45], [x, 14.45, -1.4], [x, 14.45, -0.45]] : [[x, 12.6, -0.45], [x, 14.45, -0.45], [x, 14.45, -1.4]], c); const r = [at3(f, t + s * 1.38, 14.47, -0.35), at3(f, t + s * 0.7, 15.2, -0.35), at3(f, t + s * 0.7, 15.2, -2.2), at3(f, t + s * 1.38, 14.47, -2.2)]; roof(b, r, 'slate'); } roof(b, [at3(f, t - 0.7, 15.2, -0.35), at3(f, t + 0.7, 15.2, -0.35), at3(f, t + 0.7, 15.2, -2.2), at3(f, t - 0.7, 15.2, -2.2)], 'slate');
  }
}
/** A native point (x, y, z) from a place on a front. */
function at3(f: Front, t: number, y: number, o: number): [number, number, number] { const [x, z] = f.at(t, o); return [x, y, z]; }
