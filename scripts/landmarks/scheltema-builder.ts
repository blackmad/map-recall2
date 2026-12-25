/**
 * Scheltema, Rokin 9-15 (BAG 0363100012167909): the brick and sandstone front of 1896 with its two gables on the Rokin, its return
 * into the lane, and the plainer brick rear on the lane and the Nes with a white shopfront.
 *
 * Read from Gemeente Amsterdam panoramas (CC BY 4.0) straightened on the BAG lines: b_20250108_1349_Track24_Sphere_00204 (Rokin, from
 * 38 m), TMX7316010203-001055_pano_0000_000711 (details), TMX7316010203-002031_pano_0003_000217 and recording_2025-06-30_05-16-46_01113
 * (lane), b_20250108_1349_Track25_Sphere_00041 (Nes). Roof planes after 3DBAG (CC BY 4.0), redrawn as plain solids.
 *
 * Native frame: x east, z south, y up from the pavement; along each front `t` runs from the viewer's left.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, outline, rect, round, type Col, type Hole, type P2} from './masonry-front-kit';
import {declareRetailBay} from './hand-block-kit';
import {hull, letters, slabWall, solid} from './shell-front-kit';

type P3 = [number, number, number];
const BRICK: Col = 'brick', STONE: Col = 'sandstone', PLINTH: Col = 'greyBrick', PAINT: Col = 'stone', FRAME: Col = 'white', STEEL: Col = 'dark', ROOF: Col = 'slate', SHADE: Col = 'ochre', INK: Col = 'copper';
const NW: P2 = [0.78, -13.34], SW: P2 = [-4.55, 10.26], NE: P2 = [26.67, -7.33], SE: P2 = [21.39, 15.98];
const FOOT = -0.3, SPLIT = 15.72, PARAPET = 17.1, EAVE = 19.3, T35 = 0.35, SHOP = 4.8;
const win = (t0: number, t1: number, y0: number, y1: number, rise?: number): Hole => ({t: (t0 + t1) / 2, w: t1 - t0, y0, y1, ...(rise ? {rise} : {})});
type Span = readonly [number, number];

export function buildScheltema(b: BuildingTools) {
  const w = new Front(b, NW, SW), n = new Front(b, NE, NW), e = new Front(b, SE, NE);
  rokin(w); lane(n); nes(e); bodies(b, w, n, e); dormers(w);
}

const sash = (f: Front, h: Hole, lights = 1, at = 0.5) => f.glaze(h, {frame: FRAME, depth: 0.2, lights, transoms: [h.y0 + (h.y1 - h.y0) * at], bar: 0.08, rail: true});
/** Lintel over and sill under a group of windows. */
function dress(f: Front, t0: number, t1: number, y0: number, y1: number, head = 0.42) {
  if (head) f.box(t0 - 0.18, t1 + 0.18, y1, y1 + head, 0, 0.06, STONE);
  f.box(t0 - 0.12, t1 + 0.12, y0 - 0.14, y0, 0, 0.13, STONE);
}
/** Stone posts between the windows of a group. */
const posts = (f: Front, g: readonly Span[], y0: number, y1: number) => g.slice(1).forEach(([a], i) => f.box(g[i][1], a, y0, y1, 0, 0.05, STONE));

/** One of the tall stone piers: a slim shaft on a corbel, a wide upper shaft, a cap and a carved beast sitting on it. */
function pier(f: Front, t0: number, t1: number, base: number, top: number, back = -0.75) {
  const m = (t0 + t1) / 2, s = Math.min(0.33, (t1 - t0) / 2 - 0.12);
  f.box(m - s, m + s, base + 0.55, 15.0, 0, 0.2, STONE); f.box(m - s + 0.08, m + s - 0.08, base + 0.2, base + 0.55, 0, 0.16, STONE); f.box(m - s + 0.16, m + s - 0.16, base, base + 0.2, 0, 0.1, STONE); f.box(m - s - 0.05, m + s + 0.05, base + 1.0, base + 1.1, 0, 0.24, STONE);
  f.box(t0, t1, 15.0, PARAPET, 0, 0.3, STONE); f.box(t0 - 0.06, t1 + 0.06, 14.88, 15.0, 0, 0.34, STONE);
  solid(f, t0, t1, PARAPET, top - 0.35, back, 0.3, STONE); solid(f, t0 - 0.07, t1 + 0.07, PARAPET + 0.2, PARAPET + 0.36, back - 0.05, 0.37, STONE);
  for (const d of [-0.22, 0.02]) f.box(m + d, m + d + 0.2, PARAPET + 0.6, top - 0.75, 0.3, 0.36, STONE);
  solid(f, t0 - 0.06, t1 + 0.06, top - 0.45, top - 0.35, back - 0.06, 0.38, STONE); solid(f, t0 - 0.14, t1 + 0.14, top - 0.35, top - 0.1, back - 0.12, 0.44, STONE);
  const o = (back + 0.3) / 2, put = (g: T.BufferGeometry, y: number, z: number) => f.put(g.translate(m, y, z), STONE);
  solid(f, m - 0.3, m + 0.3, top - 0.1, top + 0.08, o - 0.4, o + 0.4, STONE);
  put(new T.CylinderGeometry(0.18, 0.33, 0.72, 7).scale(0.85, 1, 1.15), top + 0.42, o); put(new T.IcosahedronGeometry(0.2, 0).scale(0.9, 1, 1.1), top + 0.9, o + 0.12);
  for (const d of [-0.16, 0.16]) f.put(new T.BoxGeometry(0.13, 0.4, 0.16).translate(m + d, top + 0.26, o + 0.36), STONE);
}
/** Stone gable post with its rounded top. */
function crest(f: Front, t: number, y0: number, y1: number) {
  solid(f, t - 0.44, t + 0.44, y0, y1 - 0.35, -0.42, 0.14, STONE); solid(f, t - 0.5, t + 0.5, y0 + 0.02, y0 + 0.16, -0.46, 0.2, STONE);
  solid(f, t - 0.3, t + 0.3, y1 - 0.35, y1 - 0.1, -0.36, 0.1, STONE); f.put(new T.IcosahedronGeometry(0.2, 0).translate(t, y1, -0.12), STONE); f.put(new T.SphereGeometry(0.22, 8, 5).scale(1, 1.3, 0.6).translate(t, (y0 + y1) / 2, 0.14), STONE);
}
/** The old shop storey: grey stone piers, wide panes under a row of small lights, and the moulded ledge above. */
function shopRow(f: Front, bays: readonly Span[], words: readonly (string | null)[]): Hole[] {
  const holes: Hole[] = [];
  bays.forEach(([a, e], i) => {
    const low = win(a, e, 0.42, 2.4), up = win(a, e, 2.62, 3.92, Math.min(0.3, (e - a) / 6)), lights = Math.max(2, Math.round((e - a) / 0.85)); holes.push(low, up);
    f.glaze(low, {frame: FRAME, depth: 0.22, lights: e - a > 3 ? 2 : 1, bar: 0.09, rail: true}); f.glaze(up, {frame: FRAME, depth: 0.22, lights, bar: 0.08, rail: true}); f.box(a, e, 2.4, 2.62, 0, 0.05, STEEL);
    f.box(a - 0.05, e + 0.05, FOOT, 0.42, 0, 0.08, PLINTH); f.box(a, e, 0.36, 0.42, 0.08, 0.13, STONE);
    const word = words[i]; if (word) [...word].forEach((c, k) => letters(f, c, a + (e - a) * (k + 0.5) / word.length, 2.86, 0.56, 0.4, -0.22, -0.14, INK));
  });
  return holes;
}
/** The wide shop windows on the Rokin, open to the live bookshop behind them: its glass and frames stop under the curved top light the model keeps. */
function liveRow(f: Front, bays: readonly Span[], words: readonly (string | null)[]): Hole[] {
  const foot = 0.42, top = 3.6, deep = 3.2;
  return bays.map(([a, e], i) => {
    const hole = win(a, e, foot, 3.92, 0.3), ring = rect(a, e, foot, top), word = words[i];
    f.rim(ring, -deep, -0.02, 'voidLining', true); f.face(ring, [], -deep, 'voidLining'); f.box(a, e, top - 0.05, top + 0.05, -0.3, 0.02, FRAME);
    f.glaze(win(a, e, top, 3.92, 0.3), {frame: FRAME, depth: 0.22, lights: Math.round((e - a) / 0.85), bar: 0.08});
    f.box(a - 0.05, e + 0.05, FOOT, foot, 0, 0.08, PLINTH); f.box(a, e, foot - 0.06, foot, 0.08, 0.13, STONE);
    if (word) [...word].forEach((c, k) => letters(f, c, a + (e - a) * (k + 0.5) / word.length, 2.78, 0.56, 0.4, 0.09, 0.15, INK));
    const A = f.at(a), B = f.at(e), l = Math.hypot(B[0] - A[0], B[1] - A[1]);
    declareRetailBay({front: 'Rokin', s: [a, e], a: A, b: B, n: [-(B[1] - A[1]) / l, (B[0] - A[0]) / l], y0: foot, y1: top, depthM: deep, askedDepthM: deep, wallCol: STONE, paint: '#e6e2d6', signs: {}, door: false, glass: {paneM: 2.4, headM: 2.6, riserM: 0.06, frame: '#e6e2d6'}});
    return hole;
  });
}
/** Ledge between the shop storey and the first floor. */
const ledge = (f: Front, t0: number, t1: number) => { f.run([[0, 4.12], [0.08, 4.12], [0.12, 4.28], [0.34, 4.4], [0.36, 4.56], [0.12, 4.64], [0.1, 5.12], [0, 5.14]], t0, t1, STONE); };
const grey = (f: Front, spans: readonly Span[]) => { for (const [a, e] of spans) { f.box(a, e, FOOT, 4.12, 0, 0.12, PLINTH); f.box(a - 0.05, e + 0.05, FOOT, 0.55, 0, 0.18, PLINTH); f.box(a - 0.04, e + 0.04, 3.7, 3.82, 0, 0.17, PLINTH); } };

function rokin(f: Front) {
  const L = f.len;
  const A: Span[] = [[1.81, 2.61], [2.9, 4.35], [4.64, 5.44]], B: Span[] = [[7.83, 8.37], [8.7, 9.86], [10.18, 10.72]], D: Span[] = [[19.45, 20.0], [20.34, 21.5], [21.84, 22.4]];
  const C5: Span[] = [[12.97, 13.48], [13.77, 14.25], [14.54, 15.65], [15.94, 16.42], [16.7, 17.21]], C3: Span[] = [[13.1, 13.74], [14.14, 16.02], [16.42, 17.06]];
  const row = (g: Span[], y0: number, y1: number, rise = 0) => g.map(([a, e]) => win(a, e, y0, y1, rise ? Math.min(rise, (e - a) / 2) : 0));
  const main = [A, B, D].flatMap(g => [row(g, 5.43, 7.82), row(g, 13.1, 15.5, 0.16)]).concat([row(B, 9.28, 11.74), row(D, 9.28, 11.74), row(C3, 13.1, 15.5, 0.16), row(C5, 5.5, 7.85), row(C5, 9.28, 11.75, 0.22)]);
  const a2 = [win(...A[0], 9.28, 11.16), win(...A[1], 9.28, 11.74, 0.12), win(...A[2], 9.28, 11.16)], groups = [...main, a2];
  const shops = liveRow(f, [[1.45, 6.05], [7.3, 11.35], [18.85, 23.1]], ['BOOKS', 'BOEKEN', null]);
  const door = win(14.3, 15.9, 0.05, 2.35), fan = win(14.35, 15.85, 2.75, 3.75, 0.6), side = [[12.9, 13.6], [16.6, 17.3]].flatMap(([a, e]) => [win(a, e, 1.35, 2.35), win(a, e, 2.85, 3.65)]);
  slabWall(f, rect(T35, L, SHOP, SPLIT), groups.flat(), BRICK, 0.32); slabWall(f, rect(T35, L, FOOT, SHOP), [...shops, door, fan, ...side], STONE, 0.32);
  for (const g of groups) for (const h of g) sash(f, h, h.w > 1.6 ? 3 : 1);
  for (const g of [A, B, D]) { dress(f, g[0][0], g[2][1], 5.43, 7.82); posts(f, g, 5.43, 7.82); posts(f, g, 9.28, 11.74); dress(f, g[0][0], g[2][1], 9.28, 11.74, g === A ? 0.5 : 0.36); }
  for (const g of [A, B, C3, D]) { dress(f, g[0][0], g[2][1], 13.1, 15.5, 0); posts(f, g, 13.1, SPLIT); for (const [t0, t1] of [[g[0][0] - 0.3, g[0][0]], [g[2][1], g[2][1] + 0.3]]) f.box(t0, t1, 13.1, SPLIT, 0, 0.05, STONE); }
  // the two shallow hoods over the side lights of the second floor
  for (const s of [A[0], A[2]]) { const h = win(s[0], s[1], 11.16, 11.6, 0.3); f.box(s[0] - 0.14, s[1] + 0.14, 11.16, 11.74, 0, 0.05, STONE); f.hood(h, STONE, 0.14, 0.13); }
  // the stone bay over the entrance
  const five = [...row(C5, 5.5, 7.85), ...row(C5, 9.28, 11.75, 0.22)];
  f.slab([[12.75, 5.14], [17.45, 5.14], [17.45, 8.3], [17.75, 8.3], [17.75, 12.96], [12.45, 12.96], [12.45, 8.3], [12.75, 8.3]], 0, 0.07, STONE, five.map(h => outline(h)));
  C5.slice(1).forEach(([a], i) => { const m = (C5[i][1] + a) / 2; f.box(m - 0.07, m + 0.07, 5.5, 11.9, 0.07, 0.2, STONE); });
  f.box(12.6, 17.6, 8.98, 9.2, 0.07, 0.34, STONE); f.box(12.6, 17.6, 5.2, 5.42, 0.07, 0.3, STONE); for (const y of [8.0, 12.05]) f.box(12.7, 17.5, y, y + 0.1, 0.07, 0.15, STONE);
  // entrance
  f.face(rect(14.3, 15.9, 0.05, 2.35), [], -0.3, STEEL); f.box(15.06, 15.14, 0.05, 2.35, -0.3, -0.2, FRAME); for (const s of [14.4, 15.24]) f.box(s, s + 0.56, 0.5, 2.15, -0.3, -0.24, 'glass');
  f.glaze(fan, {frame: FRAME, depth: 0.2, lights: 3, bar: 0.07, rail: true}); f.hood(fan, STONE, 0.18, 0.12); f.surround(door, STONE, 0.2, 0.1);
  for (const h of side) { sash(f, h); f.surround(h, STONE, 0.1, 0.07); }
  for (const [a, e] of [[12.45, 12.75], [13.75, 14.05], [16.15, 16.45], [17.45, 17.8]]) f.box(a, e, FOOT, 4.12, 0, 0.1, STONE);
  solid(f, 14.0, 16.2, FOOT, 0.05, 0.02, 0.5, PLINTH);
  letters(f, 'Scheltema', 15.05, 4.72, 0.74, 3.4, 0.36, 0.44, PAINT); f.box(13.3, 16.8, 4.62, 4.73, 0.1, 0.42, STONE);
  grey(f, [[0.05, 1.4], [6.1, 7.25], [11.4, 12.4], [17.85, 18.8], [23.15, L]]); ledge(f, -0.3, L);
  // sandstone from the third-floor window heads up: a parapet band with two gables
  const g3 = [win(2.36, 2.9, PARAPET, 19.0), win(3.12, 4.2, PARAPET, 19.0), win(4.42, 4.96, PARAPET, 19.0)], g4 = [win(13.45, 14.03, PARAPET, 18.7), win(14.42, 15.68, PARAPET, 19.2), win(16.06, 16.7, PARAPET, 18.7)];
  const up: P2[] = [[T35, SPLIT], [L, SPLIT], [L, PARAPET], [17.9, PARAPET], [17.9, 19.3], [16.7, 21.1], [15.55, 22.1], [14.55, 22.1], [13.4, 21.1], [12.3, 19.3], [12.3, PARAPET], [7.1, PARAPET], [7.1, 21.5], [5.65, 21.5], [4.1, 23.75], [3.2, 23.75], [1.65, 21.5], [T35, 21.5]];
  slabWall(f, up, [...g3, ...g4], STONE, 0.26); for (const h of [...g3, ...g4]) sash(f, h, 1, 0.55);
  for (const g of [g3, g4]) { const a = g[0].t - g[0].w / 2, e = g[2].t + g[2].w / 2; f.box(a - 0.15, e + 0.15, PARAPET - 0.14, PARAPET, 0, 0.16, STONE); f.box(a - 0.2, g[1].t - g[1].w / 2 - 0.05, g[0].y1, g[0].y1 + 0.13, 0, 0.12, STONE); f.box(g[1].t + g[1].w / 2 + 0.05, e + 0.2, g[0].y1, g[0].y1 + 0.13, 0, 0.12, STONE); }
  // the blind arch in the left gable and the hooded one in the right
  const blind = round(3.66, 2.76, 19.2, 21.3); f.face(outline(blind), [], 0.045, SHADE); f.hood(blind, STONE, 0.2, 0.16); f.keystone(blind, STONE, 0.4, -0.05, 0.3, 0.24); for (const s of [-1, 1]) f.box(3.66 + s * 1.5 - 0.2, 3.66 + s * 1.5 + 0.2, 19.5, 20.0, 0, 0.2, STONE);
  f.hood(round(3.66, 0.6, 22.6, 23.0), STONE, 0.12, 0.1); f.box(3.1, 4.22, 22.45, 22.56, 0, 0.1, STONE);
  const hood = round(15.05, 1.7, 19.2, 20.2); f.hood(hood, STONE, 0.16, 0.14); f.disc(15.05, 20.45, 0.28, 0.2, STONE, 12); f.put(new T.CylinderGeometry(0.28, 0.28, 0.2, 12, 1, true).rotateX(Math.PI / 2).translate(15.05, 20.45, 0.1), STONE); f.dentils(14.5, 15.6, 19.42, 19.62, 0.22, 0.6, 0.08, STONE);
  // copings on the slopes
  const rake = (p: P2, q: P2) => { const [a, e] = p[0] < q[0] ? [p, q] : [q, p]; f.slab([[a[0], a[1] - 0.12], [e[0], e[1] - 0.12], [e[0], e[1] + 0.13], [a[0], a[1] + 0.13]], -0.42, 0.13, STONE); };
  rake([1.6, 21.45], [3.25, 23.78]); rake([5.7, 21.45], [4.05, 23.78]); rake([12.35, 19.3], [13.45, 21.05]); rake([13.4, 21.05], [14.6, 22.1]); rake([17.85, 19.3], [16.65, 21.05]); rake([16.7, 21.05], [15.5, 22.1]);
  crest(f, 3.66, 23.6, 25.1); crest(f, 15.05, 21.95, 23.7);
  for (const [a, e] of [[7.1, 11.4], [18.75, 23.2]]) { f.box(a, e, PARAPET - 0.14, PARAPET - 0.02, 0, 0.12, STONE); for (let k = 1; k < 4; k++) f.put(new T.CylinderGeometry(0.17, 0.17, 0.06, 4).rotateX(Math.PI / 2).translate(a + (e - a) * k / 4, 16.55, 0.03), STONE); }
  pier(f, -0.3, 1.1, 8.0, 21.75, -1.1); pier(f, 6.08, 7.18, 8.0, 21.75); pier(f, 11.4, 12.4, 10.15, 20.15); pier(f, 17.8, 18.8, 10.15, 20.15); pier(f, 23.16, L, 10.15, 20.15);
  // top storey of the two bays between: brick, set back behind the parapet
  for (const [a, e, g] of [[7.1, 12.3, [[7.97, 8.72], [9.12, 9.87], [10.27, 11.02]]], [17.9, L, [[19.3, 20.02], [20.42, 21.14], [21.55, 22.27]]]] as [number, number, Span[]][]) {
    const O = -0.7, holes = row(g, 17.15, 18.5, 0.2); f.wall(rect(a, e, 16.7, EAVE + 0.02), holes, BRICK, O, 0.12); for (const h of holes) { f.glaze(h, {frame: FRAME, depth: 0.12, lights: 1, transoms: [17.6], bar: 0.07, rail: true}, O); f.hood(h, STONE, 0.14, 0.05, 0, O); }
    solid(f, a + 0.01, e - 0.02, EAVE - 0.28, EAVE - 0.08, O + 0.01, O + 0.16, STONE); solid(f, a + 0.01, e - 0.02, EAVE - 0.08, EAVE + 0.1, O + 0.01, O + 0.3, PAINT);
    solid(f, a, e, 16.6, 16.75, O, -T35 - 0.01, ROOF);
  }
}

/** The new shop storey: white plaster piers on grey feet under a deep moulded fascia. */
function whiteFront(f: Front, t0: number, t1: number, piers: readonly Span[]) {
  f.run([[0, 4.05], [0.16, 4.05], [0.18, 4.2], [0.13, 4.24], [0.13, 4.95], [0.24, 5.04], [0.36, 5.2], [0.36, 5.3], [0, 5.36]], t0, t1, PAINT);
  for (const [a, e] of piers) { f.box(a, e, 0.98, 4.05, 0, 0.12, PAINT); f.box(a, e, FOOT, 0.98, 0, 0.15, PLINTH); if (e - a > 0.6 && e - a < 1.7) f.box(a + 0.16, e - 0.16, 1.1, 3.9, 0.12, 0.16, PAINT); }
}
const steel = (f: Front, h: Hole, lights: number) => f.glaze(h, {frame: STEEL, depth: 0.24, lights, transoms: [2.8], bar: 0.07, rail: true});
const lamp = (f: Front, t: number) => f.put(new T.SphereGeometry(0.15, 8, 6).translate(t, 3.45, 0.24), INK);

function lane(f: Front) {
  const L = f.len, cross: [Hole, number][] = [];
  const add = (a: number, e: number, y0: number, y1: number, n: number) => cross.push([win(a, e, y0, y1), n]);
  for (const [a, e] of [[6.45, 8.1], [8.6, 10.25], [10.7, 12.35]]) { add(a, e, 17.7, 19.5, 2); add(a, e, 14.0, 15.9, 2); }
  add(6.5, 9.05, 9.85, 11.6, 3); add(9.95, 12.5, 9.85, 11.6, 3); add(5.6, 7.35, 6.2, 8.0, 2); add(8.6, 11.9, 6.2, 8.0, 4);
  const shop = [win(0.95, 5.75, 0.12, 4.0), win(6.75, 9.2, 0.5, 4.0), win(10.2, 12.15, 0.5, 4.0)];
  // the old building's return: a pair of slits beside the drainpipe, then three windows between the piers
  const slits = [13.75, 14.85].flatMap(t => [win(t, t + 0.42, 5.55, 8.1), win(t, t + 0.42, 11.3, 12.2)]), attic = [win(14.0, 15.1, 17.4, 18.95, 0.2), ...[17.8, 20.85, 23.75].map((t, i) => win(t, t + (i === 1 ? 1.25 : 0.85), 17.3, 18.6, 0.2))];
  const g: Span[] = [[17.75, 18.55], [20.7, 22.2], [24.0, 24.8]], tall = g.flatMap(s => [win(...s, 5.43, 7.82), win(...s, 9.28, 11.74), win(...s, 13.1, 15.4, 0.14)]);
  const old = shopRow(f, [[13.9, 15.7], [17.35, 20.35], [21.35, 23.0], [23.75, 25.0]], [null, null, null, null]);
  slabWall(f, rect(0, 13.6, FOOT, SHOP), shop, PAINT, 0.26); slabWall(f, rect(13.6, L, FOOT, SHOP), old, STONE, 0.26);
  slabWall(f, [[0, SHOP], [L, SHOP], [L, EAVE], [13.0, EAVE], [13.0, 20.55], [5.8, 20.55], [1.9, 16.1], [1.5, 16.1], [1.5, 14.2], [0, 14.2]], [...cross.map(c => c[0]), ...slits, ...attic, ...tall], BRICK, 0.26);
  for (const [h, n] of cross) { f.glaze(h, {frame: FRAME, depth: 0.16, lights: n, transoms: [h.y0 + (h.y1 - h.y0) * 0.46], bar: 0.1, rail: true}); f.box(h.t - h.w / 2 - 0.08, h.t + h.w / 2 + 0.08, h.y0 - 0.13, h.y0, 0, 0.1, INK); }
  for (const h of [...slits, ...attic, ...tall]) sash(f, h);
  for (const y of [5.55, 11.3]) dress(f, 13.75, 15.27, y, y === 5.55 ? 8.1 : 12.2, 0.2);
  for (const [a, e] of g) { dress(f, a, e, 5.43, 7.82, 0.34); dress(f, a, e, 9.28, 11.74, 0.34); dress(f, a, e, 13.1, 15.4, 0); for (const y of [5.43, 9.28, 13.1]) for (const t of [a - 0.2, e]) f.box(t, t + 0.2, y, y + 2.3, 0, 0.05, STONE); }
  for (const h of attic) f.hood(h, STONE, 0.14, 0.05);
  f.box(17.3, 25.4, SPLIT, PARAPET - 0.14, 0, 0.06, STONE); f.box(17.3, 25.4, PARAPET - 0.14, PARAPET, 0, 0.14, STONE); f.box(13.2, 16.15, 17.12, 17.26, 0, 0.12, STONE);
  f.box(13.0, L - 1.1, EAVE - 0.3, EAVE - 0.12, 0, 0.16, STONE); solid(f, 13.02, L - 1.1, EAVE - 0.12, EAVE + 0.12, -0.42, 0.34, PAINT);
  pier(f, 16.12, 17.3, 8.0, 21.75);
  grey(f, [[13.62, 13.85], [15.75, 17.3], [20.4, 21.3], [23.05, 23.7], [25.05, L]]); ledge(f, 13.6, L + 0.3);
  // drainpipe where the old part meets the new
  f.column(12.95, 0.14, 5.36, 19.0, 0.07, PLINTH, 7); solid(f, 12.8, 13.1, 18.95, 19.25, 0.02, 0.3, PLINTH);
  // coping along the stepped top
  const cope = (p: P2, q: P2) => f.slab([[p[0], p[1]], [q[0], q[1]], [q[0], q[1] + 0.1], [p[0], p[1] + 0.1]], -0.4, 0.06, PLINTH); cope([0, 14.2], [1.5, 14.2]); cope([1.5, 16.1], [1.9, 16.1]); cope([1.9, 16.1], [5.8, 20.55]); cope([5.8, 20.55], [13.05, 20.55]);
  steel(f, shop[0], 3); steel(f, shop[1], 2); steel(f, shop[2], 2); f.box(1.02, 2.5, 0.12, 0.2, -0.24, -0.1, STEEL); f.box(1.72, 1.78, 0.2, 2.8, -0.24, -0.16, STEEL);
  whiteFront(f, -0.1, 13.6, [[0, 0.9], [5.8, 6.7], [9.25, 10.15], [12.2, 13.55]]); for (const [a, e] of [[6.7, 9.25], [10.15, 12.2]]) f.box(a, e, FOOT, 0.46, 0, 0.1, PLINTH);
  letters(f, 'Scheltema', 2.65, 4.36, 0.62, 3.0, 0.13, 0.2, INK); lamp(f, 0.45); lamp(f, 12.9);
}

function nes(f: Front) {
  const L = f.len, holes: [Hole, number][] = [];
  for (const [a, e, n] of [[1.5, 5.3, 4], [6.2, 7.75, 2], [8.65, 10.2, 2], [11.35, 12.95, 2], [14.1, 15.75, 2], [16.7, 18.35, 2], [19.25, 22.45, 4]]) holes.push([win(a, e, 9.85, 11.6), n]);
  for (const [a, e, n] of [[1.5, 5.3, 4], [6.2, 7.75, 2], [8.6, 11.65, 4], [12.5, 15.65, 4], [16.6, 18.3, 2], [19.1, 22.4, 4]]) holes.push([win(a, e, 6.2, 8.0), n]);
  const shop = [win(2.1, 6.2, 0.4, 4.0), win(6.3, 7.6, 0.05, 4.0), win(9.25, 11.05, 0.45, 4.0), win(12.0, 14.0, 0.45, 4.0), win(14.85, 17.0, 0.05, 4.0), win(17.8, 20.0, 0.45, 4.0)];
  slabWall(f, rect(0, L - T35, SHOP, 13.6), holes.map(h => h[0]), BRICK, 0.26); slabWall(f, rect(0, L - T35, FOOT, SHOP), shop, PAINT, 0.26);
  for (const [h, n] of holes) { f.glaze(h, {frame: FRAME, depth: 0.16, lights: n, transoms: [h.y0 + 0.85], bar: 0.1, rail: true}); f.box(h.t - h.w / 2 - 0.1, h.t + h.w / 2 + 0.1, h.y0 - 0.14, h.y0, 0, 0.12, INK); }
  shop.forEach((h, i) => steel(f, h, [2, 1, 2, 2, 2, 2][i]));
  whiteFront(f, 0, L + 0.1, [[0, 2.05], [7.65, 9.2], [11.1, 11.95], [14.05, 14.8], [17.05, 17.75], [20.05, L]]); for (const [a, e] of [[2.05, 6.25], [9.2, 11.1], [11.95, 14.05], [17.75, 20.05]]) f.box(a, e, FOOT, 0.4, 0, 0.1, PLINTH);
  f.box(21.35, 23.05, 1.15, 3.55, 0.12, 0.17, PLINTH); f.box(21.45, 22.95, 1.25, 3.45, 0.12, 0.225, 'blue'); for (const t of [0.6, 8.0, 20.7, 23.5]) lamp(f, t);
  letters(f, 'LACOSTE', 6.0, 4.42, 0.34, 1.9, 0.13, 0.18, INK);
  solid(f, 0, L, 13.6, 13.72, -0.42, 0.1, PLINTH); solid(f, L - 0.32, L - 0.24, 4.2, 5.0, 0.4, 1.7, PAINT); solid(f, L - 0.31, L - 0.25, 4.5, 4.6, 0.1, 0.4, STEEL);
  for (const s of [-1, 1]) { const t = L - 0.28 + s * 0.04, side = new Front((f as unknown as {b: BuildingTools}).b, f.at(t, s < 0 ? 0.4 : 1.7), f.at(t, s < 0 ? 1.7 : 0.4)); letters(side, 'Scheltema', 0.65, 4.48, 0.28, 1.1, -0.01, 0.02, INK); }
}

function bodies(b: BuildingTools, w: Front, n: Front, e: Front) {
  const up = ([x, z]: P2, y: number): P3 => [x, y, z];
  const prism = (lo: P3[], hi: P3[], wall: Col, top: Col, sides: Partial<Record<number, Col>> = {}) => hull(b, [[lo, wall], [hi, top], ...lo.map((_, i) => { const j = (i + 1) % lo.length; return [[lo[i], lo[j], hi[j], hi[i]], sides[i] ?? wall] as [P3[], Col]; })]);
  /** Ground point `d` metres in from the Rokin and `t` along it. */
  const p = (d: number, t: number): P2 => w.at(t, -d), DEEP = 13.6, L = w.len;
  const ring = (d0: number, t0: number, d1: number, t1: number): P2[] => [p(d0, t0), p(d0, t1), p(d1, t1), p(d1, t0)];
  const foot = ring(0.95, 0.37, DEEP, L - 0.02);
  prism(foot.map(q => up(q, FOOT)), foot.map(q => up(q, EAVE)), BRICK, ROOF);
  const eave = ring(0.6, 0.38, DEEP, L - 0.02), ridge = ring(5.9, 4.0, 8.6, L - 0.02); prism(eave.map(q => up(q, EAVE)), ridge.map(q => up(q, 25.05)), ROOF, ROOF, {1: BRICK});
  const flat = ring(8.0, 3.6, DEEP, L - 0.02); prism(flat.map(c => up(c, EAVE - 0.2)), flat.map(c => up(c, 23.45)), BRICK, ROOF);
  // the rear along the Nes: three storeys to the street, two more behind a slope
  const q = (d: number, t: number): P2 => e.at(t, -d), E = e.len, S = 0.02, N = E - 0.37, back = 26.0 - DEEP;
  const block = (d0: number, y0: number, y1: number, top: Col) => { const r = [q(d0, S), q(d0, N), q(back, N), q(back, S)]; prism(r.map(c => up(c, y0)), r.map(c => up(c, y1)), BRICK, top); };
  block(0.37, FOOT, 13.55, ROOF);
  const side = (t: number): P3[] => ([[1.5, 13.55], [1.5, 15.9], [1.95, 16.05], [5.85, 20.45], [back, 20.45], [back, 13.55]] as P2[]).map(([d, y]) => up(q(d, t), y)), a = side(S), c = side(N);
  hull(b, [[a, BRICK], [c, BRICK], ...a.map((_, i) => { const j = (i + 1) % a.length; return [[a[i], a[j], c[j], c[i]], i < 1 ? BRICK : ROOF] as [P3[], Col]; })]);
  // glass lanterns on the flat roofs
  for (const [x, z, y, r] of [[16.8, -3.6, 20.45, 1.6], [9.6, 4.2, 23.45, 1.1]] as const) { const s: P3[] = [[x - r, y, z - r], [x + r, y, z - r], [x + r, y, z + r], [x - r, y, z + r]], hi = s.map(([u, , v]) => [u, y + 0.35, v] as P3), tip: P3 = [x, y + 1.5, z]; hull(b, [[s, PAINT], ...s.flatMap((_, i) => { const j = (i + 1) % 4; return [[[s[i], s[j], hi[j], hi[i]], PAINT], [[hi[i], hi[j], tip], 'glass']] as [P3[], Col][]; })]); }
}

/** The two long flat dormers in the Rokin roof. */
function dormers(f: Front) {
  for (const [a, e] of [[8.3, 12.0], [16.9, 20.6]] as Span[]) {
    const O = -1.75, w = (e - a - 0.3) / 5, holes = Array.from({length: 5}, (_, k) => win(a + 0.15 + k * w + 0.05, a + 0.15 + (k + 1) * w - 0.05, 21.35, 22.7));
    f.wall(rect(a, e, 20.3, 22.9), holes, PAINT, O, 0.12); for (const h of holes) f.glaze(h, {frame: FRAME, depth: 0.12, lights: 1, bar: 0.06, rail: true}, O);
    solid(f, a + 0.01, e - 0.01, 20.3, 22.9, -4.6, O - 0.16, ROOF); solid(f, a - 0.15, e + 0.15, 22.9, 23.12, -4.7, O + 0.2, PAINT); for (const t of [a, e - 0.12]) solid(f, t, t + 0.12, 20.3, 22.9, O - 0.2, O - 0.005, PAINT);
  }
}
