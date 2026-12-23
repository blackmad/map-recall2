import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {gothicWall} from './gothic-wall';
import {addPolys, type Col, type FR} from './modern-front-kit';
import {BRICK, IRON, PALE, SKIN, archBand, cutWall, hole, put, slab, type Pt} from './monument-front-kit';
import {letters} from './nearbar-kit';
import source from './stadhuis-footprints.json';

/**
 * The Stopera: city hall (Cees Dam) and opera (Wilhelm Holzbauer), 1986. The plan is the mapped outline of its 23 parts
 * (stadhuis-footprints.json); every height is the national height survey's: offices 22.9 m with plant rooms to 26.9, foyer ring 15.2
 * behind marble slabs of 16.8, auditorium 22.2, stage tower 31.8. The walls were read on 23 December 2026 off panoramas laid on each of
 * them: TMX7316010203-002541_pano_0001_000129 (Waterlooplein), TMX7316010203-001981_pano_0000_000773 (Zwanenburgwal),
 * TMX7316010203-000998_pano_0004_001144 (Amstelstraat side), TMX7316010203-002310_pano_0000_000190 and
 * TMX7316010203-000355_pano_0001_001574 (foyer from the quay and the Amstel), TMX7316010203-001658_pano_0000_001018 (gate with the
 * city's arms), TMX7316010203-002541_pano_0001_000020 (Amstelhoek).
 * Coordinates: +x east, +z south. Not drawn: the opera's posters, the terrace of the restaurant, the solar panels.
 */
const MARBLE = PALE, PANEL: Col = 'frame', STEEL: Col = 'greyBrick', GREEN: Col = 'copper', ROOF: Col = 'slate', GILT: Col = 'gold', PALE_GLASS: Col = 'canopyGlass';

const ring = (id: string): Pt[] => { const r = source.parts.find(p => p.osmId === `w751${id}`)!.localPolygons[0][0] as Pt[]; return r.slice(0, -1); };
/** A wall between two plan points, left to right as the viewer outside sees them; its face lies on the line. */
const wall = (a: Pt, c: Pt): FR => { const l = Math.hypot(c[0] - a[0], c[1] - a[1]), t: Pt = [(c[0] - a[0]) / l, (c[1] - a[1]) / l]; return {f: {origin: a, tangent: t, n: [-t[1], t[0]]}, len: l}; };
/** Part of a wall as a wall of its own. */
const part = (F: FR, t0: number, t1: number): FR => ({f: {...F.f, origin: [F.f.origin[0] + F.f.tangent[0] * t0, F.f.origin[1] + F.f.tangent[1] * t0]}, len: t1 - t0});
/** The plan point at t along a wall and `d` metres behind it. */
const at = (F: FR, t: number, d: number): Pt => [F.f.origin[0] + F.f.tangent[0] * t - F.f.n[0] * d, F.f.origin[1] + F.f.tangent[1] * t - F.f.n[1] * d];

/** The same wall one skin further out, for a front hung before a solid. */
const before = (F: FR): FR => ({f: {...F.f, origin: at(F, 0, -SKIN - 0.03)}, len: F.len});

/** Plan ring drawn in by `d` on every side. */
function inset(r: Pt[], d: number): Pt[] {
  const s = Math.sign(r.reduce((a, p, i) => { const q = r[(i + 1) % r.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0));
  return r.map((p, i) => {
    const o = r[(i + r.length - 1) % r.length], q = r[(i + 1) % r.length], n = (a: Pt, c: Pt): Pt => { const l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; return [-(c[1] - a[1]) / l * s, (c[0] - a[0]) / l * s]; };
    const a = n(o, p), c = n(p, q), k = Math.max(0.35, 1 + a[0] * c[0] + a[1] * c[1]);
    return [p[0] + d * (a[0] + c[0]) / k, p[1] + d * (a[1] + c[1]) / k];
  });
}
/** Solid over a plan ring, with its roof as a sheet of its own colour and a low kerb round it. */
function mass(b: BuildingTools, r: Pt[], y0: number, y1: number, c: Col, roof: Col = ROOF) {
  const s = new T.Shape(r.map(p => new T.Vector2(p[0], p[1])));
  b.add(new T.ExtrudeGeometry(s, {depth: y1 - y0 - 0.25, bevelEnabled: false}).rotateX(Math.PI / 2).translate(0, y1 - 0.25, 0), c);
  b.add(new T.ExtrudeGeometry(new T.Shape(inset(r, 0.05).map(p => new T.Vector2(p[0], p[1]))), {depth: 0.25, bevelEnabled: false}).rotateX(Math.PI / 2).translate(0, y1 - 0.02, 0), roof);
}
/** Coping along a wall's top. */
const coping = (b: BuildingTools, F: FR, y: number, c: Col = MARBLE, h = 0.22) => slab(b, F.f, F.len / 2, y - h, F.len, h, 0.45, c, -0.4);

/** Window in a pale steel frame, set back in the wall: the hole's back is the frame, the lights lie in front of it. */
const framed = (t: number, y: number, w: number, h: number) => hole(t, y, w, h, {back: PANEL});
function lights(b: BuildingTools, F: FR, t: number, y: number, w: number, h: number, n: number, c: Col = 'glass') {
  const s = (w - 0.1) / n;
  for (let i = 0; i < n; i++) slab(b, F.f, t - w / 2 + 0.05 + s * (i + 0.5), y + 0.09, s - 0.12, h - 0.18, 0.05, c, -0.24, true);
}

/** A run of the office fronts: two rows of small windows, tall steel bays of two storeys, a row of three-light windows, shops below. */
function officeRun(b: BuildingTools, F: FR, o: {door?: [number, number]; /** wide glazed bays of two storeys at street level */ tall?: boolean; height?: number} = {}) {
  const n = Math.max(1, Math.round((F.len - 0.6) / 3.66)), p = (F.len - 0.6) / n, ts = Array.from({length: n}, (_, i) => 0.3 + p * (i + 0.5));
  const free = (t: number, w: number) => !o.door || t + w / 2 < o.door[0] - 0.2 || t - w / 2 > o.door[1] + 0.2;
  const wins = ts.flatMap(t => [
    ...[-1, 0, 1].flatMap(k => [framed(t + k * p / 3, 19.65, 0.92, 1.6), framed(t + k * p / 3, 16.35, 0.92, 1.6)]),
    framed(t, 8.95, p - 0.55, 5.8),
    ...(o.tall || !free(t, p) ? [] : [framed(t, 6.3, p - 0.55, 1.6)]),
  ]);
  const reach = o.door ? o.door[0] - 0.4 : F.len, k = Math.max(1, Math.round(reach / 6.7));
  const wide = o.tall ? Array.from({length: k}, (_, i) => ({t: reach * (i + 0.5) / k, w: reach / k - 1.1})) : [];
  // elsewhere the shops have one window under every two bays
  const m2 = Math.max(1, Math.round(n / 2)), shops = o.tall ? [] : Array.from({length: m2}, (_, i) => ({t: F.len * (i + 0.5) / m2, w: F.len / m2 - 1})).filter(q => free(q.t, q.w));
  for (const q of wide) wins.push(hole(q.t, 0.25, q.w, 7.2, {back: 'dark'}));
  for (const q of shops) wins.push(hole(q.t, 0.8, q.w, 3.7, {back: 'dark'}));
  if (o.door) wins.push(hole((o.door[0] + o.door[1]) / 2, 0, o.door[1] - o.door[0], 7.6, {back: 'dark'}));
  cutWall(b, F, [[0, 0], [F.len, 0], [F.len, 22.7], [0, 22.7]], wins, BRICK);
  for (const t of ts) {
    for (const k of [-1, 0, 1]) for (const y of [19.65, 16.35]) lights(b, F, t + k * p / 3, y, 0.92, 1.6, 1);
    lights(b, F, t, 13.1, p - 0.55, 1.65, 3); lights(b, F, t, 9.0, p - 0.55, 1.7, 3); slab(b, F.f, t, 11.9, p - 0.55, 0.1, 0.12, PANEL, -0.24, true);
    for (const s of [-1, 1]) slab(b, F.f, t + s * (p - 0.6) / 6, 10.8, 0.08, 2.25, 0.1, STEEL, -0.24, 'post');
    if (!o.tall && free(t, p)) { lights(b, F, t, 6.3, p - 0.55, 1.6, 3); }
  }
  for (const q of shops) { slab(b, F.f, q.t, 4.5, q.w + 0.4, 0.3, 0.12, PANEL); bars(b, F, q.t, 0.8, q.w, 3.7, 4, [2.7]); }
  for (const q of wide) { slab(b, F.f, q.t, 7.45, q.w + 0.5, 0.5, 0.14, PANEL); bars(b, F, q.t, 0.25, q.w, 7.2, 5, [2.7, 4.1]); slab(b, F.f, q.t, 3.6, q.w, 0.7, 0.1, STEEL, -0.25); }
  if (o.door) { const m = (o.door[0] + o.door[1]) / 2, w = o.door[1] - o.door[0]; bars(b, F, m, 0, w, 7.6, 5, [2.4, 4.9]); slab(b, F.f, m, 7.6, w + 0.3, 0.3, 0.12, PANEL); slab(b, F.f, m, 2.4, w, 0.25, 1.1, GREEN, -0.25); }
}
/** Dark steel bars over a wide pane. */
function bars(b: BuildingTools, F: FR, t: number, y: number, w: number, h: number, n: number, rails: number[], c: Col = STEEL, out = -0.25) {
  for (let i = 0; i <= n; i++) slab(b, F.f, t - w / 2 + w * i / n, y, 0.1, h, 0.1, c, out, 'post');
  for (const r of rails) slab(b, F.f, t, y + r, w, 0.1, 0.1, c, out, true);
}

/** Glass stair drum with a pale band at every floor. */
function stairDrum(b: BuildingTools, [x, z]: Pt, r: number, y0: number, y1: number, floors: number) {
  b.add(new T.CylinderGeometry(r, r, y1 - y0, 16, 1, false), 'glass', x, (y0 + y1) / 2, z);
  const s = (y1 - y0) / floors;
  for (let i = 0; i <= floors; i++) b.add(new T.CylinderGeometry(r + 0.08, r + 0.08, 0.85, 16, 1, false), PANEL, x, Math.min(y1 - 0.43, y0 + 0.43 + s * i), z);
  for (let i = 0; i < 16; i++) { const a = (i + 0.5) * Math.PI / 8; b.add(new T.BoxGeometry(0.08, y1 - y0, 0.12), PANEL, x + Math.sin(a) * (r + 0.02), (y0 + y1) / 2, z + Math.cos(a) * (r + 0.02), a); }
}
/** Slit in the office front with a glass wall behind it and the stair drum standing in it, under a brick lintel. */
function slit(b: BuildingTools, F: FR, t0: number, t1: number, deep: number) {
  const m = (t0 + t1) / 2, w = t1 - t0, G = part(F, t0, t1), back = {f: {...G.f, origin: at(F, t0, deep)}, len: w};
  slab(b, F.f, m, 20.9, w, 1.8, deep, BRICK, -deep); slab(b, F.f, m, 0, w, 4.6, deep, BRICK, -deep); slab(b, F.f, m, 4.6, w, 0.12, deep, PANEL, -deep);
  slab(b, back.f, w / 2, 4.6, w, 16.3, 0.1, 'glass', 0.02); bars(b, back, w / 2, 4.6, w, 16.3, 6, [3.3, 6.6, 9.9, 13.2], PANEL, 0.12);
  stairDrum(b, at(F, t1 - 2.45, 2.5), 2.1, 4.72, 20.85, 5);
}

/** Pale curtain wall of the inner office fronts: a glass band per storey. */
function curtain(b: BuildingTools, F: FR, y0: number, y1: number, storey = 3.3) {
  const n = Math.floor((y1 - y0) / storey), s = (y1 - y0) / n, m = Math.round(F.len / 1.85);
  slab(b, F.f, F.len / 2, y0, F.len, y1 - y0, 0.3, PANEL);
  for (let i = 0; i < n; i++) slab(b, F.f, F.len / 2, y0 + s * i + 1.05, F.len - 0.4, 1.55, 0.09, 'glass', 0.3, true);
  for (let i = 0; i <= m; i++) slab(b, F.f, F.len * i / m, y0, 0.09, y1 - y0, 0.17, PANEL, 0.3, 'post');
}

function offices(b: BuildingTools) {
  const NE = wall([94.04, -16.97], [-34.16, -103.48]), NW = wall([-34.16, -103.48], [-95.52, -11.82]), SW = wall([-95.52, -11.82], [-79.43, -0.89]), deep = 3.6;
  const neSlits: Pt[] = [[1.9, 8.1], [52.9, 59], [105.2, 111.3]], nwSlits: Pt[] = [[26.8, 33], [78.8, 85.8]], K = SKIN;
  // the mass, notched behind each slit and set back by the depth of the brick skin where the windows are cut
  const notch = (F: FR, s: Pt[]) => s.flatMap(([a, c]) => [at(F, a, K), at(F, a, deep), at(F, c, deep), at(F, c, K)]), corner = (F: FR, G: FR): Pt => { const p = at(F, F.len, K); return [p[0] - G.f.n[0] * K, p[1] - G.f.n[1] * K]; };
  const E1 = wall([106.38, 4.94], [95.34, -2.52]);
  const start = at(NE, 0, K), c2 = corner(NW, SW), c1 = corner(NE, NW), end = at(SW, SW.len, K);
  mass(b, [start, ...notch(NE, neSlits), c1, ...notch(NW, nwSlits), c2, end, [-32.34, -70.36], [-28.76, -75.77], [101.57, 12.11], at(E1, 0, K), at(E1, E1.len, K), [95.3, -12.1], [92.24, -14.29]], 0, 22.9, BRICK);
  const runs = (F: FR, s: Pt[]) => [0, ...s.map(q => q[1])].map((a, i): Pt => [a, s[i]?.[0] ?? F.len]);
  runs(NE, neSlits).forEach(([a, c], i) => { if (c - a < 3) { const P = part(NE, a, c); cutWall(b, P, [[0, 0], [P.len, 0], [P.len, 22.7], [0, 22.7]], [], BRICK); } else officeRun(b, part(NE, a, c), i === 1 ? {door: [c - a - 7.3, c - a - 1.1]} : i === 2 ? {door: [c - a - 7.1, c - a - 1]} : {}); });
  runs(NW, nwSlits).forEach(([a, c], i) => officeRun(b, part(NW, a, c), i === 0 ? {tall: true, door: [19.4, 25.6]} : i === 2 ? {tall: true} : {}));
  for (const [a, c] of neSlits) slit(b, NE, a, c, deep); for (const [a, c] of nwSlits) slit(b, NW, a, c, deep);
  for (const F of [NE, NW, SW]) coping(b, F, 22.95);
  // gabled glass porch on the Zwanenburgwal
  const P = part(NW, 19.2, 26.2);
  for (const s of [-1, 1]) { put(b, P.f, new T.BoxGeometry(4.25, 0.16, 2.9).rotateZ(-s * 0.55), 3.5 + s * 1.8, 5.75, 1.25, PALE_GLASS); for (const o of [0.2, 2.6]) { put(b, P.f, new T.BoxGeometry(4.35, 0.2, 0.14).rotateZ(-s * 0.55), 3.5 + s * 1.8, 5.6, o, GREEN); } slab(b, P.f, 3.5 + s * 3.35, 0, 0.18, 4.75, 0.18, GREEN, 2.45); }
  // end wall on the Amstel side: a wide workshop window, a ribbon, three tall slots
  const slots: [number, number, number][] = [[10.9, 1, 9.3], [13.3, 2.3, 9.3], [15.6, 1, 9.3]], big = {t: 5.2, w: 8, y: 0.25, h: 5.6};
  cutWall(b, SW, [[0, 0], [SW.len, 0], [SW.len, 22.7], [0, 22.7]], [hole(big.t, big.y, big.w, big.h, {back: 'dark'}), framed(6, 7.4, 5, 1.6), ...slots.map(([t, w, y]) => hole(t, y, w, 20 - y, {back: 'glass'}))], BRICK);
  slab(b, SW.f, big.t, 5.85, big.w + 0.5, 0.35, 0.14, PANEL); bars(b, SW, big.t, big.y, big.w, big.h, 6, [2.7, 3.6]); lights(b, SW, 6, 7.4, 5, 1.6, 3);
  for (const [t, w, y] of slots) bars(b, SW, t, y, w, 20 - y, w > 2 ? 3 : 1, [3, 6, 9], PANEL);
  // east end by the Waterlooplein, with the round stair standing free of it
  cutWall(b, part(E1, 0, E1.len), [[0, 0], [E1.len, 0], [E1.len, 22.7], [0, 22.7]], [hole(6.4, 0.3, 9.2, 4.9, {back: 'glass'})], BRICK); bars(b, E1, 6.4, 0.3, 9.2, 4.9, 6, [1.6, 3.2], IRON); slab(b, E1.f, 6.4, 5.2, 9.5, 0.2, 0.1, IRON);
  stairDrum(b, [98.6, -8.2], 4.5, 0.3, 22.5, 6); b.add(new T.CylinderGeometry(4.85, 4.85, 0.85, 20), BRICK, 98.6, 22.63, -8.2); b.add(new T.CylinderGeometry(4.8, 4.8, 0.4, 20), 'concrete', 98.6, 0.2, -8.2);
  // inner fronts: pale steel and glass over the lower roofs and the covered street
  curtain(b, wall([-79.2, -1.2], [-32.6, -70.0]), 12.5, 22.6); curtain(b, wall([-28.6, -75.65], [101.4, 12.0]), 5.4, 22.6);
  const street = wall([-28.6, -75.65], [101.4, 12.0]);
  slab(b, street.f, street.len / 2, 0.3, street.len, 4.4, 0.2, 'dark'); for (let t = 0; t <= street.len; t += 6.5) slab(b, street.f, Math.min(t, street.len - 0.4), 0, 0.7, 5.3, 0.38, BRICK, 0, 'post');
  // plant rooms on the roof
  const turn = Math.atan2(-NE.f.tangent[1], NE.f.tangent[0]);
  for (const [x, z, w, d, y] of [[85.5, -13.3, 7.6, 13.5, 26.85], [43.7, -42.8, 7.6, 13.5, 26.85], [-1.4, -70.6, 7.6, 13.5, 26.85], [-42.6, -72.2, 13, 7.8, 26.8], [-71.8, -28.8, 13, 7.8, 26.8], [73.3, -19.6, 12, 4.4, 24.9], [-14.6, -78, 5.6, 5, 26.5]]) b.box(x, 22.8, z, w, y - 22.8, d, PANEL, turn);
}

/** Low council block and the corner restaurant with its marble and glass box. */
function council(b: BuildingTools) {
  mass(b, ring('559663'), 0, 12.4, BRICK, ROOF);
  const low = ring('559661'), S = wall([-102.83, 18.89], [-71.65, 39.91]), W = wall([-86.32, -5.53], [-102.83, 18.89]), I = wall([-71.65, 39.91], [-8.11, -53.86]);
  // set back only under the two cut fronts
  const p = [at(W, 0, SKIN), [at(W, W.len, SKIN)[0] - S.f.n[0] * SKIN, at(W, W.len, SKIN)[1] - S.f.n[1] * SKIN] as Pt, at(S, S.len, SKIN)];
  mass(b, [p[1], p[2], low[2], low[3], low[4], p[0]], 0, 8.9, BRICK);
  for (const [F, ts] of [[S, [4.2, 11.4, 18.7, 25.9, 33.2]], [W, [11.8, 19, 26]]] as [FR, number[]][]) {
    const w = 5.6;
    cutWall(b, F, [[0, 0], [F.len, 0], [F.len, 8.7], [0, 8.7]], [...(F === W ? [hole(3.3, 0.2, 6, 8.3, {back: 'glass'})] : []), ...ts.flatMap(t => [framed(t, 5, w, 2.4), hole(t, 0.3, w, 3.4, {back: 'dark'})])], BRICK);
    for (const t of ts) { lights(b, F, t, 5, w, 2.4, 5); slab(b, F.f, t, 6.05, w, 0.1, 0.1, PANEL, -0.23, true); slab(b, F.f, t, 7.4, w + 0.3, 0.2, 0.12, PANEL); bars(b, F, t, 0.3, w, 3.4, 6, [2.3]); }
    coping(b, F, 8.95);
    // the restaurant's dark steel awning
    const run = F === S ? 14 : F.len - 7, G = part(F, F === S ? 0 : 7, F === S ? 14 : F.len);
    slab(b, G.f, run / 2, 3.85, run, 0.28, 3.4, IRON); for (let t = 0.4; t < run; t += 3.3) slab(b, G.f, t, 0, 0.12, 3.85, 0.12, IRON, 3.1);
  }
  // the glazed link to the offices, two storeys in a steel grid
  bars(b, W, 3.3, 0.2, 6, 8.3, 4, [1.7, 3.5, 4.4, 6.4]); slab(b, W.f, 3.3, 3.75, 5.8, 0.85, 0.05, PANEL, -0.24, true);
  coping(b, I, 8.95);
  for (let t = 3; t < I.len - 2; t += 3.6) { slab(b, I.f, t, 5.8, 2.8, 1.9, 0.07, PANEL); for (const s of [-1, 0, 1]) slab(b, I.f, t + s * 0.9, 5.93, 0.8, 1.64, 0.12, 'glass'); }
  mass(b, ring('567321'), 8.8, 15.8, MARBLE); mass(b, ring('591419'), 15.6, 18.9, PALE_GLASS);
  // glass corner of that box and its thin pale frame
  const box = ring('591419'), gw = wall([box[3][0], box[3][1]], [box[0][0], box[0][1]]), sw = wall([box[0][0], box[0][1]], [box[1][0], box[1][1]]);
  for (const [F, t0, t1] of [[gw, gw.len - 5.4, gw.len], [sw, 0.15, sw.len]] as [FR, number, number][]) { const G = part(F, t0, t1); slab(b, G.f, G.len / 2, 8.95, G.len, 9.6, 2.4, PALE_GLASS, -2.3); bars(b, G, G.len / 2, 8.95, G.len - 0.2, 9.8, Math.round(G.len / 2.7), [0, 3.3, 6.6, 9.7], PANEL, 0.1); }
  bars(b, gw, gw.len / 2 - 2.6, 15.8, gw.len - 5.4, 3.05, 3, [2.9], PANEL, 0.02);
  // the single-storey link with the main entrance on the square
  const link = ring('559660'); mass(b, link, 0, 5.3, STEEL, MARBLE);
  const shop = wall([-65.03, 43.06], [-49.03, 19.5]), door = wall([-49.03, 19.5], [-29.35, 32.43]);
  const end = wall([-71.01, 38.98], [-64.97, 43.06]); slab(b, end.f, end.len / 2, 0.15, end.len - 0.4, 3.95, 0.1, 'dark', 0.01); bars(b, end, end.len / 2, 0.15, end.len - 0.4, 3.95, 5, [2.4], STEEL, 0.1);
  for (const F of [shop, door]) {
    slab(b, F.f, F.len / 2, 4.1, F.len + (F === door ? 0.8 : -0.1), F === door ? 1.25 : 1.12, 1.6, MARBLE, -0.3); slab(b, F.f, F.len / 2, 0.15, F.len, 3.95, 0.1, 'dark', 0.01); bars(b, F, F.len / 2, 0, F.len, 4.1, Math.round(F.len / 1.6), [2.4], STEEL, 0.1);
    for (let t = 0.8; t < F.len; t += 5.9) { const [x, z] = at(F, t, -1.05); b.add(new T.CylinderGeometry(0.22, 0.22, 4.1, 10, 1, true), MARBLE, x, 2.05, z); }
  }
}

/** One of the six marble slabs before the foyer: seven slots under the coping, then one, two or three storeys of great windows. */
function marbleSlab(b: BuildingTools, a: Pt, c: Pt, kind: 'full' | 'tall' | 'two' | 'grid') {
  const F = wall(a, c), d = 0.85, L = F.len, groups = [L * 0.28, L * 0.71], w = 6.3, small = 2.75, rows = [3.45, 6.9, 10.35];
  const pair = (y: number) => groups.flatMap(g => [-1, 1].map(s => hole(g + s * (w - small) / 2, y, small, 2.65, {depth: d - 0.05})));
  const great = (y: number) => groups.map(g => hole(g, y, w, 13.2 - y, {depth: d - 0.05})), wins = kind === 'full' ? great(0.25) : [...groups.flatMap(g => [-1, 1].map(s => hole(g + s * (w - small) / 2, 0, small, 2.4, {depth: d - 0.05, back: 'dark'}))), ...(kind === 'tall' ? great(3.45) : kind === 'two' ? [...pair(3.45), ...great(6.9)] : rows.flatMap(pair))];
  gothicWall(b, F, [[0, 0], [L, 0], [L, 14.6], [0, 14.6]], wins, MARBLE, d);
  for (const s of [-0.05, L + 0.05]) slab(b, F.f, s, 0, 0.1, 16.8, d - 0.03, MARBLE, -d, 'post');
  // steel lights and the tube rail before every window
  for (const q of wins) {
    const h = q.top - q.y, n = Math.max(2, Math.round(q.w / 1.55));
    for (let i = 1; i < n; i++) slab(b, F.f, q.t - q.w / 2 + q.w * i / n, q.y, 0.08, h, 0.1, PANEL, -d + 0.06, 'post');
    for (let y = 1.45; y < h - 0.5; y += 1.45) slab(b, F.f, q.t, q.y + y, q.w, 0.08, 0.1, PANEL, -d + 0.06, true);
    if (q.y > 1) slab(b, F.f, q.t, q.y + 0.5, q.w, 0.1, 0.1, PANEL, -0.3, true);
  }
  // open slots against the sky
  const mid = 0.62, step = 0.96, edges: Pt[] = [];
  let x = 0; for (const g of groups) for (let i = -3; i <= 3; i++) { const l = g + i * step - mid / 2; edges.push([x, l]); x = l + mid; } edges.push([x, L]);
  for (const [l, r] of edges) put(b, F.f, new T.BoxGeometry(r - l, 1.45, d), (l + r) / 2, 15.28, -d / 2, MARBLE);
  put(b, F.f, new T.BoxGeometry(L, 0.8, d), L / 2, 16.4, -d / 2, MARBLE);
}

function opera(b: BuildingTools) {
  const face: [Pt, Pt, 'full' | 'tall' | 'two' | 'grid'][] = [[[-32.9, 38.7], [-31.04, 57.75], 'full'], [[-30.55, 59.29], [-21.26, 76.06], 'tall'], [[-20.27, 77.3], [-5.18, 89.05], 'tall'], [[-3.74, 89.77], [14.75, 94.63], 'two'], [[16.33, 94.67], [35.37, 91.82], 'grid'], [[36.81, 91.28], [52.85, 80.92], 'grid']];
  // foyer behind the slabs: glass, with its floors showing in the gaps between them
  const foyer: Pt[] = [[-31.4, 38.4], [-30, 57.2], [-20.2, 75.4], [-4.7, 88], [15.2, 93.2], [35.3, 90.2], [51.3, 80.2], [47.6, 73], [-11.8, 26.9], [-15.9, 12.1]];
  mass(b, foyer, 0, 15.2, 'dark', ROOF);
  for (const y of [3, 6.4, 9.8, 13.6]) b.add(new T.ExtrudeGeometry(new T.Shape(inset(foyer, -0.12).map(p => new T.Vector2(p[0], p[1]))), {depth: 0.4, bevelEnabled: false}).rotateX(Math.PI / 2).translate(0, y + 0.4, 0), PANEL);
  for (const [a, c, k] of face) marbleSlab(b, a, c, k);
  for (const [a, c, y] of [[[52.4, 80.2], [48.1, 73.1], 0], [[-15.9, 12], [-32.3, 37], 5.3]] as [Pt, Pt, number][]) { const F = wall(a, c); slab(b, F.f, F.len / 2, y, F.len, 14.9 - y, 0.12, 'glass', 0.12); bars(b, F, F.len / 2, y, F.len, 14.9 - y, Math.round(F.len / 1.7), [2.5, 5, 7.5, 10, 12.5].filter(v => v < 14.5 - y), PANEL, 0.22); }
  // auditorium in brick, with the gilt name round its curve
  const hall = ring('559659'); mass(b, hall, 15, 22.25, BRICK);
  const run = [3, 4, 5, 6, 7, 8], words = ['NATIO', 'NALE', 'OPERA', '&', 'BAL', 'LET'];
  run.forEach((i, k) => { const F = wall(hall[i], hall[i + 1]); letters(b, F.f, words[k], F.len / 2, 20.3, 0.04, 0.13, 0.08, GILT); });
  // stage house and its courts, side stages, stage tower
  mass(b, ring('559655'), 12.5, 19.6, BRICK); mass(b, ring('591418').map((p): Pt => p), 0, 19.55, BRICK); mass(b, ring('559658'), 15, 31.8, BRICK); mass(b, ring('573306'), 19.4, 21.55, PANEL);
  for (const id of ['559656', '559657']) mass(b, ring(id), 19.4, 23.65, BRICK);
  mass(b, ring('559665'), 0, 9.4, BRICK); mass(b, ring('559653'), 0, 9.35, BRICK); mass(b, ring('612862'), 0, 12.6, BRICK);
  // rehearsal fronts to the covered street and to the bridge
  const N = wall([89.4, 19.5], [16.91, -36.78]), side = wall([46.6, 71.7], [81.87, 26.09]), stage = ring('559654');
  mass(b, ring('567320'), 0, 8.85, BRICK); coping(b, N, 8.9);
  // a brick skin before the hall, so the windows are cut into it
  const Nf = before(N), nts = Array.from({length: Math.floor((N.len - 8) / 1.65) + 1}, (_, k) => 5 + k * 1.65);
  cutWall(b, Nf, [[0, 4.7], [N.len, 4.7], [N.len, 7.8], [0, 7.8]], nts.map(t => framed(t, 5.4, 1.15, 1.7)), BRICK); for (const t of nts) lights(b, Nf, t, 5.4, 1.15, 1.7, 1);
  const A = wall([48.01, 73.18], [86.28, 23.55]), i0 = at(A, 0, SKIN), i1 = at(A, A.len, SKIN);
  mass(b, [stage[0], stage[1], stage[2], i0, i1, stage[5]], 0, 12.6, BRICK);
  // eight groups of four windows, the lower row only over the last five; a ribbon under the first seven; open piers under the eaves
  const groups = Array.from({length: 8}, (_, k) => 6.4 + 6.2 * k), four = groups.flatMap((g, k) => [0.6, 2, 3.4, 4.8].flatMap(d => [[g + d, 9.1], ...(k > 2 ? [[g + d, 5.9]] : [])])) as Pt[], ribbon = groups.slice(0, 7).map(g => g + 2.7), loggia = Array.from({length: 8}, (_, k) => 9.1 + 6.2 * k);
  const wins = [...four.map(([t, y]) => framed(t, y, 1.15, 1.45)), ...ribbon.map(t => framed(t, 2.4, 5.2, 1.1)), ...loggia.map(t => hole(t, 10.95, 4.9, 1.35, {back: 'dark'})), hole(52.25, 0.15, 5.3, 4, {back: 'dark'}), hole(2.9, 0.3, 5.4, 11.9, {back: 'glass'})];
  cutWall(b, A, [[0, 0], [A.len, 0], [A.len, 12.4], [0, 12.4]], wins.sort((p, q) => p.t - q.t || p.y - q.y), BRICK);
  for (const [t, y] of four) lights(b, A, t, y, 1.15, 1.45, 1);
  for (const t of ribbon) lights(b, A, t, 2.4, 5.2, 1.1, 4); for (const t of loggia) bars(b, A, t, 10.95, 4.9, 1.35, 5, [0.6], PANEL);
  bars(b, A, 2.9, 0.3, 5.4, 11.9, 3, [2.6, 4.5, 6.4, 8.3, 10.2]); slab(b, A.f, 30.2, 7.6, 47.6, 0.12, 0.08, PANEL);
  slab(b, A.f, 52.25, 4.15, 5.5, 0.2, 0.12, PANEL); bars(b, A, 53.8, 0.15, 2.1, 4, 3, [1.4]); slab(b, A.f, 51.1, 0.15, 2.8, 1.1, 0.12, PANEL, -0.3);
  slab(b, A.f, 59.1, 0.25, 6.4, 4, 0.07, 'dark'); for (const t of [57.2, 59.1, 61]) slab(b, A.f, t, 0.25, 0.08, 4, 0.12, IRON, 0, 'post');
  letters(b, A.f, 'NATIONALE OPERA & BALLET', 15.6, 7.85, 0.03, 0.13, 0.08, GILT); coping(b, A, 12.65);
  // two pale storeys set back over them, the lower one between brick piers
  const up = before(side), ups = Array.from({length: Math.floor((side.len - 2.6) / 1.75) + 1}, (_, k) => 1.6 + k * 1.75), rows = ups.flatMap(t => ([[13.6, 1.6], [16.6, 1.45]] as Pt[]).filter(([y]) => y > 14 || t < side.len - 8).map(([y, h]) => [t, y, h]));
  cutWall(b, up, [[0, 12.6], [side.len, 12.6], [side.len, 19.5], [0, 19.5]], rows.map(([t, y, h]) => hole(t, y, 1.3, h)), PANEL); coping(b, up, 19.65, PANEL, 0.4);
  for (let t = 5.5; t < side.len - 8; t += 7) slab(b, up.f, t, 12.5, 0.42, 3.2, 0.12, BRICK); slab(b, up.f, side.len / 2, 15.65, side.len, 0.18, 0.2, PANEL);
  slab(b, up.f, side.len - 3.6, 12.5, 7.2, 3.2, 0.14, BRICK);
}

/** The covered street between offices and opera, and the brick gate with the city's arms at its mouth. */
function street(b: BuildingTools) {
  const near: Pt[] = [[-32.34, -70.36], [16.91, -36.78], [82.07, 13.79]], far: Pt[] = [[-28.76, -75.77], [23.4, -40.6], [88.6, 3.35]], up = 6.9, eave = 5.15;
  const top = near.map((p, i): Pt => [(p[0] + far[i][0]) / 2, (p[1] + far[i][1]) / 2]), world: FR['f'] = {origin: [0, 0], tangent: [1, 0], n: [0, 1]};
  for (let i = 0; i < 2; i++) for (const e of [near, far]) {
    const q: [number, number, number][] = [[e[i][0], eave, e[i][1]], [e[i + 1][0], eave, e[i + 1][1]], [top[i + 1][0], up, top[i + 1][1]], [top[i][0], up, top[i][1]]];
    addPolys(b, world, [{pts: e === near ? q : [...q].reverse()}], PALE_GLASS);
    const len = Math.hypot(e[i + 1][0] - e[i][0], e[i + 1][1] - e[i][1]), n = Math.round(len / 4.2);
    for (let k = i ? 1 : 0; k <= n; k++) { const u = k / n, a = [0, 1].map(j => e[i][j] + (e[i + 1][j] - e[i][j]) * u), c = [0, 1].map(j => top[i][j] + (top[i + 1][j] - top[i][j]) * u), w = Math.hypot(c[0] - a[0], c[1] - a[1]), l = Math.hypot(w, up - eave); b.add(new T.BoxGeometry(l, 0.22, 0.14).rotateZ(Math.atan2(up - eave, w)), GREEN, (a[0] + c[0]) / 2, (up + eave) / 2 + 0.05, (a[1] + c[1]) / 2, Math.atan2(-(c[1] - a[1]), c[0] - a[0])); }
  }
  const G = wall([92.75, 25.4], [101.55, 12.15]), x0 = 4.2, x1 = 11.2, w = 0.55;
  const block = (t0: number, t1: number, y0: number, y1: number, c: Col, o = 0) => put(b, G.f, new T.BoxGeometry(t1 - t0, y1 - y0, w + 2 * o), (t0 + t1) / 2, (y0 + y1) / 2, -w / 2, c);
  block(0, x0, 0, 7.55, BRICK); block(x1, G.len, 0, 7.55, BRICK); block(x0, x1, 4.45, 7.55, BRICK); block(x0 - 0.02, x1 + 0.02, 4.05, 4.45, MARBLE, 0.04); block(-0.05, G.len, 7.55, 7.8, MARBLE, 0.06);
  slab(b, G.f, 7.75, 4.45, 3, 3.1, 0.06, MARBLE);
  slab(b, G.f, 7.75, 5.55, 0.32, 1, 0.12, IRON, 0.03);
  for (const y of [5.72, 6.05, 6.38]) for (const s of [-1, 1]) put(b, G.f, new T.BoxGeometry(0.26, 0.07, 0.05).rotateZ(s * Math.PI / 4), 7.75, y, 0.17, MARBLE);
  archBand(b, G.f, 7.75, 6.62, 0.14, 0.24, 0.1, 'sandstone', 0.05, 5); for (const s of [-1, 1]) { put(b, G.f, new T.CylinderGeometry(0.1, 0.17, 0.85, 5).rotateZ(s * 0.25), 7.75 + s * 0.52, 5.95, 0.1, 'sandstone'); put(b, G.f, new T.IcosahedronGeometry(0.15, 0), 7.75 + s * 0.42, 6.42, 0.12, 'sandstone'); }
}

export function buildStadhuis(_w: number, _d: number, b: BuildingTools): void { offices(b); council(b); opera(b); street(b); }
