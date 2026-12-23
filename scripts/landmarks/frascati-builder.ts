/**
 * Theater Frascati, between the Nes and the Oudezijds Voorburgwal (BAG 0363100012168465).
 *
 * On the Nes a long front of yellow-brown brick: eight arches on stone piers, five of them glazed, a second storey of sash windows over the
 * first six, a parapet over the last two. On the canal, at number 304, a narrow plastered house of three storeys with a stepped group of three
 * windows on each floor, a deep cornice and a dormer with a pediment. Between them the stage house. Outline: BAG. Roof heights: 3DBAG (ground
 * 0.619 m NAP; stage 16.1, front 11.4, canal house 14.2). Fronts read on metre grids flattened from Gemeente Amsterdam panoramas (CC BY 4.0):
 * Nes recording_2025-06-30_05-16-46_01152 to _01160; canal TMX7316010203-001981_pano_0000_000217/218 (2021) and
 * recording_2025-06-16_06-42-40_02161. The camera stood 2.6 m from the Nes front, so heights of what stands out from it (gutter, cornice) are
 * corrected for that; the two roof decks behind it come from 3DBAG. INFERRED: everything facing the inner courts.
 *
 * Native metres: x along the Nes (east positive on the map's bearing), z towards the Nes; the canal is at negative z.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, outline, rect, roof, round, strokeLetters, type Col, type Hole, type P2} from './masonry-front-kit';

const BRICK: Col = 'brick', ARCH: Col = 'ochre', TRIM: Col = 'white', GREY: Col = 'concrete', PLASTER: Col = 'stone', SIDE: Col = 'greyBrick';
/** Along the Nes: where the tall part ends, and the piers' middles. */
const TALL = 26.9, PIERS = [0.7, 6.45, 10.85, 13.85, 18.1, 23.0, 26.95, 32.7, 36.85];
const TOP = 11, LOW = 9.5;

/** The five glazed arches of the Nes front and the three blind ones, from left to right. */
export const NES_ARCHES: {t: number; w: number; blind?: boolean}[] = [
  {t: 3.85, w: 4.2}, {t: 8.65, w: 3.2}, {t: 12.4, w: 1.8}, {t: 16.0, w: 3.2}, {t: 20.55, w: 3.8}, {t: 25.0, w: 3.1, blind: true}, {t: 29.95, w: 4.3, blind: true}, {t: 34.9, w: 3.3, blind: true},
];
/** Sash windows of the Nes front's second storey: [from, to]. */
export const NES_UPPER: P2[] = [[1.4, 2.15], [2.4, 3.6], [3.9, 4.65], [4.95, 5.75], [7.15, 7.75], [8.05, 9.2], [9.5, 10.2], [11.5, 13.2], [14.45, 15.1], [15.4, 16.5], [16.8, 17.45], [18.75, 19.5], [19.95, 21.25], [21.75, 22.4], [23.75, 24.65]];

export function buildFrascati(b: BuildingTools) {
  const add = (g: T.BufferGeometry, c: Col) => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); n.computeVertexNormals(); b.add(n, c); };
  /** Plain walls along a ring (BAG order) up to `y`, without the edges listed in `skip`. */
  const walls = (ring: P2[], y: number, c: Col, skip: number[] = [], y0 = 0) => ring.forEach((p, i) => { if (!skip.includes(i)) { const f = new Front(b, p, ring[(i + 1) % ring.length]); f.patch(0, f.len, y0, y, 0, c); } });
  const deck = (ring: P2[], y: number, c: Col = 'slate') => { const g = new T.ShapeGeometry(new T.Shape(ring.map(p => new T.Vector2(...p)))).rotateX(Math.PI / 2).translate(0, y, 0), p = g.toNonIndexed(), a = p.getAttribute('position'); for (let i = 0; i < a.count; i += 3) { const [x, z] = [a.getX(i + 1), a.getZ(i + 1)]; a.setXYZ(i + 1, a.getX(i + 2), y, a.getZ(i + 2)); a.setXYZ(i + 2, x, y, z); } add(p, c); };
  /** A box closed on all sides, for pieces that stand free of the wall. */
  const solid = (f: Front, t0: number, t1: number, y0: number, y1: number, o0: number, o1: number, c: Col) => f.put(new T.BoxGeometry(t1 - t0, y1 - y0, o1 - o0).translate((t0 + t1) / 2, (y0 + y1) / 2, (o0 + o1) / 2), c);

  const N = new Front(b, [-17.7, 23.9], [19.6, 26.4]), K = new Front(b, [11.4, -26.6], [5.1, -27.6]);

  // ---- volumes behind the fronts ------------------------------------------------------------------------------------------------------------
  const step = N.at(TALL), back = N.at(TALL, -5.4);
  const front: P2[] = [N.at(0), step, back, [4.9, 19], [-12.3, 19], [-12.3, -7.5], [-16.3, -7.5], [-16.1, 0.9]];
  walls(front, TOP, BRICK, [0]); deck(front, TOP);
  const right: P2[] = [step, N.at(N.len), [19.9, 19.3], [14.8, 19.5], back];
  walls(right, LOW, BRICK, [0]); deck(right, LOW);
  // stage house: a flat top between two steep slopes
  const [x0, x1, x2, x3] = [-12.3, -9.3, 2, 4.8], [z0, z1] = [-7.3, 22], eave = 11, top = 16.1;
  for (const z of [z0, z1]) { const f = z === z1 ? new Front(b, [x0, z], [x3, z]) : new Front(b, [x3, z], [x0, z]), w = x3 - x0, m = (v: number) => (z === z1 ? v - x0 : x3 - v); const ring: P2[] = [[0, 0], [w, 0], [w, eave], ...(z === z1 ? [[m(x2), top], [m(x1), top]] : [[m(x1), top], [m(x2), top]]) as P2[], [0, eave]]; f.face(ring, [], 0, BRICK); }
  roof(b, [[x0, eave, z0], [x1, top, z0], [x1, top, z1], [x0, eave, z1]], 'slate'); roof(b, [[x1, top, z0], [x2, top, z0], [x2, top, z1], [x1, top, z1]], 'slate'); roof(b, [[x2, top, z0], [x3, eave, z0], [x3, eave, z1], [x2, top, z1]], 'slate');
  new Front(b, [x3, z1], [x3, z0]).patch(0, z1 - z0, 0, eave, 0, BRICK); new Front(b, [x0, z0], [x0, z1]).patch(0, z1 - z0, 0, eave, 0, BRICK);
  // low halls east of it, one with a pitched roof along the courtyard
  const hall: P2[] = [[x3, 5.6], [x3, 19.2], [14.8, 19.5], [14.9, 5.5]]; walls(hall, 7, BRICK); deck(hall, 7);
  const shed: P2[] = [[13.7, 5.4], [13.7, 15.9], [19.4, 15.9], [19.1, 5.4]]; walls(shed, 6.7, BRICK);
  for (const [z, s] of [[15.9, 1], [5.4, -1]] as const) { const f = s > 0 ? new Front(b, [13.7, z], [19.4, z]) : new Front(b, [19.1, z], [13.7, z]); f.face(s > 0 ? [[0, 6.7], [f.len, 6.7], [1.3, 9]] : [[0, 6.7], [f.len, 6.7], [f.len - 1.3, 9]], [], 0, BRICK); }
  roof(b, [[13.7, 6.7, 5.4], [15, 9, 5.4], [15, 9, 15.9], [13.7, 6.7, 15.9]], 'slate'); roof(b, [[15, 9, 5.4], [19.1, 6.7, 5.4], [19.4, 6.7, 15.9], [15, 9, 15.9]], 'slate');
  // middle house with a hipped slate roof
  const mid: P2[] = [[14.4, 0.1], [14.2, -7.1], [x3, -7.1], [x3, 0.2]]; walls(mid, 8.8, BRICK);
  { const [A, B, C, D] = [[14.4, 8.8, 0.1], [14.2, 8.8, -7.1], [x3, 13.9, -7.1], [x3, 10.9, 0.2]] as [number, number, number][], [p, q, r] = [[11.4, 13.9, -2.4], [11.4, 13.9, -7.1], [x3, 13.9, -2.4]] as [number, number, number][];
    const e: [number, number, number] = [12.9, 10.9, 0.1]; new Front(b, [x3, -7.1], [x3, 0.2]).face([[0, 8.8], [7.3, 8.8], [7.3, 10.9], [4.7, 13.9], [0, 13.9]], [], 0, BRICK);
    roof(b, [A, e, p, q, B], 'slate'); roof(b, [e, D, r, p], 'slate'); roof(b, [p, r, C, q], 'slate');
    new Front(b, [x3, 0.2], [14.4, 0.1]).face([[0, 8.8], [9.6, 8.8], [8.1, 10.9], [0, 10.9]], [], 0, BRICK); new Front(b, [14.2, -7.1], [x3, -7.1]).face([[0, 8.8], [9.4, 8.8], [9.4, 13.9], [2.8, 13.9]], [], 0, BRICK); }
  // low roof between the stage house and the canal house, and the lean-to in the west corner
  const link: P2[] = [[14.2, -7], [18.3, -7.1], [17.7, -15], [10.8, -15.4], [10.9, -17.6], [4.6, -17.6], [4.1, -8.8], [-5.8, -8.7], [-5.8, -7.4]]; walls(link, 7, BRICK); deck(link, 7);
  roof(b, [[-16.2, 7.7, -7.5], [-16.1, 7.7, 0.9], [-18.9, 3.4, 0.7], [-18.4, 3.4, -7.5]], 'slate');
  new Front(b, [-18.4, -7.5], [-18.9, 0.7]).patch(0, 8.2, 0, 3.4, 0, BRICK); new Front(b, [-16.2, -7.5], [-18.4, -7.5]).face([[0, 0], [2.2, 0], [2.2, 3.4], [0, 7.7]], [], 0, BRICK); { const f = new Front(b, [-18.9, 0.7], [-16.1, 0.9]); f.face([[0, 0], [f.len, 0], [f.len, 7.7], [0, 3.4]], [], 0, BRICK); const g = new Front(b, [-16.1, 0.9], [-16.2, -7.5]); g.patch(0, g.len, 0, 7.7, 0, BRICK); }

  // ---- the Nes front ------------------------------------------------------------------------------------------------------------------------
  const arch = (a: typeof NES_ARCHES[number]): Hole => ({t: a.t, w: a.w, y0: 4.2, y1: 6.32, rise: Math.min(2.1, a.w / 2), seg: 12});
  const box = (t0: number, t1: number, y0: number, y1: number): Hole => ({t: (t0 + t1) / 2, w: t1 - t0, y0, y1});
  const lights = NES_ARCHES.filter(a => !a.blind).map(arch), upper = NES_UPPER.map(([p, q]) => box(p, q, 8.65, 10.1));
  const cafe = box(1.45, 5.0, 0.12, 3.3), porch = box(5.2, 6.0, 0.12, 3.3), kassa = box(11.55, 13.25, 0.12, 3.35), gate = box(18.75, 22.4, 0.12, 3.35), shop = box(23.65, 26.4, 0.95, 4.0), door = box(28.05, 30.75, 0.12, 3.35), side = box(31.0, 32.1, 0.12, 3.35), shop2 = box(33.4, 36.35, 0.95, 4.0);
  const ground = [cafe, porch, kassa, gate, shop, door, side, shop2];
  N.wall([[0, 0], [N.len, 0], [N.len, LOW], [TALL, LOW], [TALL, TOP], [0, TOP]], [...lights, ...upper, ...ground], BRICK, 0, 0.3);
  lights.forEach((h, i) => { N.glaze(h, {frame: TRIM, depth: 0.28, lights: [4, 3, 2, 3, 4][i], bar: 0.1, transoms: [5.05]}); });
  for (const h of upper) N.glaze(h, {frame: TRIM, depth: 0.22, lights: h.w > 1.5 ? 2 : 1, bar: 0.07, transoms: [9.15, 9.62]});
  for (const h of upper) { N.box(h.t - h.w / 2 - 0.08, h.t + h.w / 2 + 0.08, 8.55, 8.65, 0, 0.1, TRIM); N.box(h.t - h.w / 2 - 0.12, h.t + h.w / 2 + 0.12, 10.1, 10.32, 0, 0.05, ARCH); }
  // brick arches, their white keys and the white blocks at their feet
  for (const a of NES_ARCHES) {
    const h = arch(a), r = h.rise! - 1e-3; N.hood(h, ARCH, 0.24, 0.05); N.keystone(h, TRIM, 0.24, 0.02, 0.42, 0.16);
    const e = a.w / 2 * Math.sqrt(1 - ((5.3 - (h.y1 - r)) / r) ** 2) + 0.24, p = PIERS.filter(v => v < a.t).pop()!, q = PIERS.find(v => v > a.t)!;
    for (const [t0, t1] of [[p + 0.36, a.t - e], [a.t + e, q - 0.36]]) if (t1 - t0 > 0.12) N.box(t0, t1, 5.2, 5.4, 0, 0.1, TRIM);
  }
  // piers: bluestone foot, white panelled middle, brick pilaster, white capital
  for (const p of PIERS) {
    const w = p === 0.7 || p === 36.85 ? 0.3 : 0.38;
    N.box(p - w - 0.05, p + w + 0.05, 0, 2.05, 0, 0.26, GREY); N.box(p - w - 0.1, p + w + 0.1, 2.05, 2.2, 0, 0.32, GREY);
    N.box(p - w, p + w, 2.2, 3.85, 0, 0.18, TRIM); N.box(p - w + 0.12, p + w - 0.12, 2.4, 3.65, 0.18, 0.22, PLASTER); N.box(p - w - 0.06, p + w + 0.06, 3.85, 4.05, 0, 0.28, TRIM);
    N.box(p - w + 0.04, p + w - 0.04, 4.05, 6.4, 0, 0.12, BRICK); N.box(p - w - 0.02, p + w + 0.02, 6.4, 6.62, 0, 0.2, TRIM); N.box(p - w - 0.08, p + w + 0.08, 6.62, 6.85, 0, 0.3, TRIM);
    if (p < TALL) { N.box(p - 0.26, p + 0.26, 8.4, 10.7, 0, 0.1, BRICK); N.box(p - 0.2, p + 0.2, 10.45, 10.95, 0.1, 0.3, TRIM); }
  }
  N.run([[0, 6.85], [0.22, 6.85], [0.34, 6.98], [0.34, 7.08], [0, 7.14]], 0, N.len, TRIM);
  N.run([[0, 7.8], [0.1, 7.8], [0.14, 8.0], [0.34, 8.16], [0.4, 8.36], [0, 8.42]], 0, TALL, TRIM);
  N.band(0, TALL, 10.68, 10.8, 0.05, TRIM); N.run([[0, 10.8], [0.3, 10.95], [0.45, 11.1], [0.45, 11.3], [0, 11.3]], 0, TALL, TRIM); solid(N, 0, TALL, TOP - 0.1, 11.3, -0.3, 0, TRIM);
  N.run([[0, 8.0], [0.12, 8.0], [0.2, 8.15], [0, 8.2]], TALL, N.len, PLASTER); solid(N, TALL, N.len, LOW - 0.02, LOW + 0.12, -0.3, 0.08, 'slate');
  for (const t of [27.3, 29.9, 32.7, 35.0, 36.95]) solid(N, t - 0.22, t + 0.22, 8.2, LOW + 0.22, -0.34, 0.12, BRICK);

  // ground floor, bay by bay
  const board = (t0: number, t1: number) => { N.box(t0, t1, 3.42, 4.02, 0, 0.1, TRIM); N.box(t0 - 0.08, t1 + 0.08, 4.02, 4.18, 0, 0.2, TRIM); };
  for (const [t0, t1] of [[1.3, 6.1], [18.55, 22.5], [27.9, 32.25]] as P2[]) board(t0, t1);
  N.glaze(cafe, {frame: TRIM, depth: 0.3, lights: 4, bar: 0.11, transoms: [0.75]}); N.face(outline(porch), [], -0.3, 'dark'); strokeLetters(N, 'MAPPA', 3.55, 3.72, 0.14, 0.34, 'bronze', 1.7);
  for (const h of ground) if (h.y0 < 0.5) N.box(h.t - h.w / 2, h.t + h.w / 2, 0, h.y0, 0, 0.06, GREY);
  // hoarding with play bills under the second arch
  N.box(7.05, 10.25, 0.75, 4.05, 0, 0.1, 'dark');
  { const c: Col[] = ['red', 'blue', 'gold', 'white', 'green', 'pink', 'blue', 'red', 'gold', 'green', 'white', 'pink']; for (let i = 0; i < 12; i++) { const t = 7.12 + (i % 4) * 0.78, y = 0.85 + Math.floor(i / 4) * 1.06; N.box(t, t + 0.7, y, y + 0.98, 0.1, 0.14, c[i]); N.box(t + 0.1, t + 0.6, y + 0.12, y + 0.3, 0.14, 0.175, i % 3 ? 'dark' : 'white'); N.slab(Array.from({length: 8}, (_, k) => [t + 0.35 + 0.2 * Math.cos(k * Math.PI / 4), y + 0.62 + 0.2 * Math.sin(k * Math.PI / 4)] as P2), 0.14, 0.175, c[(i + 5) % 12]); } }
  // box office
  const grille = (h: Hole, d = 0.265, pitch = 0.2) => { N.face(outline(h), [], -0.3, 'dark'); const n = Math.round(h.w / pitch); for (let i = 1; i < n; i++) { const t = h.t - h.w / 2 + i * h.w / n; N.box(t - 0.025, t + 0.025, h.y0, h.y1, -0.3, -d, 'paintBlack'); } for (const y of [0.6, 1.9, 3.0]) N.box(h.t - h.w / 2, h.t + h.w / 2, y, y + 0.06, -0.3, -d + 0.035, 'paintBlack'); };
  grille(kassa); N.box(11.5, 13.3, 3.5, 3.95, 0, 0.12, 'red'); strokeLetters(N, 'KASSA', 12.4, 3.72, 0.16, 0.27, TRIM, 1.3);
  // white boarding with two show cases
  N.box(14.45, 17.55, 0.75, 4.05, 0, 0.08, TRIM); for (const t of [15.35, 16.9]) { N.box(t - 0.5, t + 0.5, 1.15, 2.7, 0.08, 0.2, 'bronze'); N.box(t - 0.42, t + 0.42, 1.23, 2.62, 0.2, 0.235, 'dark'); N.box(t - 0.25, t + 0.25, 1.4, 2.4, 0.235, 0.27, t < 16 ? 'blue' : 'gold'); }
  grille(gate); grille(door);
  N.glaze(shop, {frame: TRIM, depth: 0.22, lights: 3, bar: 0.11, transoms: [2.9]}); N.glaze(shop2, {frame: TRIM, depth: 0.22, lights: 3, bar: 0.11, transoms: [2.9]}); N.glaze(side, {frame: TRIM, depth: 0.26, lights: 1, bar: 0.1, transoms: [2.75]});
  for (const h of [shop, shop2]) { N.box(h.t - h.w / 2 - 0.08, h.t + h.w / 2 + 0.08, 0.82, 0.95, 0, 0.12, GREY); N.box(h.t - h.w / 2 - 0.08, h.t + h.w / 2 + 0.08, 4.0, 4.14, 0, 0.12, TRIM); }
  // plinth between the openings
  { const cut = [...ground.filter(h => h.y0 < 0.5).map(h => [h.t - h.w / 2, h.t + h.w / 2] as P2)].sort((p, q) => p[0] - q[0]); let t = 0; for (const [p, q] of [...cut, [N.len, N.len] as P2]) { if (p > t + 0.05) N.box(t, p, 0, 0.7, 0, 0.08, GREY); t = q; } }
  // the two projecting signs, name down the side
  for (const t of [18.1, 26.95]) {
    solid(N, t - 0.13, t + 0.13, 4.5, 7.0, 0.42, 1.12, 'red'); for (const y of [4.8, 6.7]) solid(N, t - 0.03, t + 0.03, y, y + 0.06, 0, 0.42, 'dark');
    for (const s of [-1, 1]) { const p = N.at(t + s * 0.135, s > 0 ? 1.12 : 0.42), q = N.at(t + s * 0.135, s > 0 ? 0.42 : 1.12), f = new Front(b, p, q); [...'FRASCATI'].forEach((ch, i) => strokeLetters(f, ch, 0.35, 6.8 - i * 0.293, 0.035, 0.22, TRIM, 0.4)); }
  }
  // creepers up four of the piers
  for (const [t, y0, y1] of [[0.75, 0.5, 4.7], [6.5, 3.4, 6.8], [18.2, 0.4, 4.0], [23.05, 0.3, 6.6]]) for (let i = 0, y = y0; y < y1; i++, y += 0.36) N.put(new T.IcosahedronGeometry(1, 0).scale(0.34 + 0.12 * Math.sin(i * 2.3), 0.3, 0.2).rotateZ(i).translate(t + 0.2 * Math.sin(i * 1.7), y, 0.3), 'green');

  // ---- the house on the canal ---------------------------------------------------------------------------------------------------------------
  const EAVE = 11, M = 3.17, W = K.len;
  const win = (y0: number, y1: number): Hole[] => [box(M - 1.45, M - 0.95, y0, y1), box(M - 0.6, M + 0.6, y0, y1), box(M + 0.95, M + 1.45, y0, y1)];
  const first = win(5.15, 6.95), second = win(8.0, 9.85), pane = box(0.75, 2.9, 1.1, 3.3), entry = box(3.6, 5.65, 0.12, 3.5);
  K.wall(rect(0, W, 0, EAVE), [...first, ...second, pane, entry], PLASTER, 0, 0.3);
  for (const h of [...first, ...second]) K.glaze(h, {frame: TRIM, depth: 0.2, lights: h.w > 1 ? 2 : 1, bar: 0.07, transoms: [h.y0 + 1.15]});
  K.glaze(pane, {frame: TRIM, depth: 0.2, lights: 2, bar: 0.1, transoms: [2.6]});
  K.face(outline(entry), [], -0.3, 'dark'); K.box(3.75, 5.5, 0.12, 2.55, -0.3, -0.2, 'red'); for (const s of [-1, 1]) { K.box(4.625 + s * 0.44 - 0.3, 4.625 + s * 0.44 + 0.3, 0.35, 1.05, -0.2, -0.16, 'red'); K.box(4.625 + s * 0.44 - 0.3, 4.625 + s * 0.44 + 0.3, 1.25, 2.35, -0.2, -0.16, 'red'); } K.box(4.6, 4.65, 0.12, 2.55, -0.2, -0.15, 'dark'); K.box(3.6, 5.65, 2.55, 2.7, -0.3, -0.18, TRIM); for (const t of [4.1, 5.15]) K.box(t - 0.4, t + 0.4, 2.8, 3.4, -0.3, -0.265, 'glass');
  K.box(2.97, 3.35, 2.0, 2.4, 0.16, 0.19, 'red');
  // bluestone foot, rusticated piers, fascia and cornice of the ground floor
  for (const [t0, t1] of [[0, 3.55], [5.7, W]] as P2[]) K.box(t0, t1, 0, 0.95, 0, 0.1, GREY);
  for (const [t0, t1] of [[0.02, 0.62], [3.0, 3.52], [5.74, W - 0.02]] as P2[]) for (let y = 0.95, i = 0; y < 3.5; y += 0.32, i++) K.box(t0 + (i % 2 ? 0.05 : 0), t1 - (i % 2 ? 0.05 : 0), y, y + 0.29, 0, i % 2 ? 0.1 : 0.16, PLASTER);
  K.box(0, W, 3.62, 3.76, 0, 0.14, PLASTER); for (const t of [0.3, 3.27, W - 0.32]) K.box(t - 0.24, t + 0.24, 3.76, 4.6, 0, 0.14, PLASTER);
  K.run([[0, 4.55], [0.14, 4.55], [0.2, 4.7], [0.36, 4.78], [0.36, 4.88], [0, 4.95]], -0.05, W + 0.05, PLASTER);
  // quoins
  for (let y = 5.1, i = 0; y < 10.0; y += 0.33, i++) for (const s of [0, 1]) { const w = i % 2 ? 0.36 : 0.56; K.box(s ? W - w : 0, s ? W : w, y, y + 0.28, 0, 0.07, PLASTER); }
  // the window groups: sill, pilasters, scrolls and hood
  for (const [y0, y1, hood] of [[5.15, 6.95, 7.5], [8.0, 9.85, 10.35]]) {
    K.box(M - 1.75, M + 1.75, y0 - 0.16, y0, 0, 0.14, PLASTER);
    for (const u of [-1.6, -0.775, 0.775, 1.6]) { K.box(M + u - 0.1, M + u + 0.1, y0, y1, 0, 0.12, PLASTER); K.box(M + u - 0.14, M + u + 0.14, y1, y1 + 0.16, 0, 0.18, PLASTER); K.run([[0, y1 + 0.16], [0.14, y1 + 0.16], [0.3, hood - 0.02], [0, hood - 0.02]], M + u - 0.09, M + u + 0.09, PLASTER); }
    for (const u of [-1.19, 0, 1.19]) { const w = u ? 0.24 : 0.5; K.slab([[M + u - w, y1 + 0.14], [M + u + w, y1 + 0.14], [M + u + w * 0.7, y1 + 0.36], [M + u - w * 0.7, y1 + 0.36]], 0, 0.08, PLASTER); }
  }
  K.run([[0, 7.48], [0.3, 7.5], [0.48, 7.62], [0.48, 7.72], [0, 7.8]], M - 2.1, M + 2.1, PLASTER);
  K.box(0, W, 10.33, 10.45, 0, 0.1, PLASTER); K.dentils(0, W, 10.55, 10.72, 0.32, 0.5, 0.26, PLASTER);
  K.run([[0, 10.72], [0.34, 10.72], [0.42, 10.86], [0.6, 10.92], [0.64, 11.12], [0, 11.2]], -0.25, W + 0.25, PLASTER);
  // side walls, mansard and flat top
  const house: P2[] = [[11, -17.6], [11.4, -26.6], [5.1, -27.6], [4.6, -17.6]]; walls(house, EAVE, SIDE, [1]);
  const inset: P2[] = [[10.4, -17.6], [10.75, -25.5], [5.9, -26.2], [5.3, -17.6]], RT = 13.9;
  const foot: P2[] = [house[0], [11.38, -26.1], [5.075, -27.1], house[3]]; roof(b, [[11.4, EAVE, -26.6], [5.1, EAVE, -27.6], [5.075, EAVE, -27.1], [11.38, EAVE, -26.1]], 'slate');
  foot.forEach((p, i) => { const j = (i + 1) % 4, [q, r, s] = [foot[j], inset[j], inset[i]]; if (i < 3) roof(b, [[p[0], EAVE, p[1]], [q[0], EAVE, q[1]], [r[0], RT, r[1]], [s[0], RT, s[1]]], 'slate'); else new Front(b, p, q).face([[0, EAVE], [6.4, EAVE], [5.8, RT], [0.7, RT]], [], 0, SIDE); });
  deck(inset, RT);
  // dormer with a pediment, a scroll at each side and the hoisting beam
  const dw: Hole = {t: M, w: 0.8, y0: 11.5, y1: 12.75, rise: 0.4, seg: 8}, o = -0.02;
  K.wall(rect(M - 1, M + 1, 11.15, 13.2), [dw], PLASTER, o, 0.2); K.glaze(dw, {frame: TRIM, depth: 0.18, lights: 2, bar: 0.07, transoms: [12.1]}, o);
  for (const s of [-1, 1]) { const t = M + s, p: [number, number, number][] = [[t, 11.15, o], [t, 11.15, -2.2], [t, 13.2, -2.2], [t, 13.2, o]]; if (s > 0) K.quad(p[0], p[1], p[2], p[3], PLASTER); else K.quad(p[3], p[2], p[1], p[0], PLASTER); K.box(M + s * 0.75 - 0.16, M + s * 0.75 + 0.16, 11.3, 13.0, o, o + 0.1, PLASTER);
    const c: P2[] = [[M + s * 1, 11.2], [M + s * 1.75, 11.2], [M + s * 1.72, 11.5], [M + s * 1.42, 11.62], [M + s * 1.25, 12.0], [M + s * 1.18, 12.5], [M + s * 1, 12.6]]; K.slab(s > 0 ? c : c.reverse(), o - 0.3, o + 0.02, PLASTER); K.put(new T.SphereGeometry(0.16, 6, 4).translate(M + s * 1.55, 11.72, o - 0.12), PLASTER); }
  K.surround(dw, PLASTER, 0.1, 0.05, o); K.box(M - 1.15, M + 1.15, 13.05, 13.25, o - 0.02, o + 0.24, PLASTER);
  K.prism([[M - 1.25, 13.25], [M + 1.25, 13.25], [M, 14.3]], -2.4, o + 0.12, PLASTER); K.slab([[M - 1.35, 13.22], [M - 1.1, 13.22], [M, 14.16], [M + 1.1, 13.22], [M + 1.35, 13.22], [M, 14.42]], o + 0.12, o + 0.3, PLASTER); K.disc(M, 13.6, 0.17, o + 0.155, TRIM, 8);
  solid(K, M - 0.09, M + 0.09, 12.92, 13.12, o, 1.3, PLASTER);
}
