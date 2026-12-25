import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import type {GothicWindow} from './gothic-wall';
import type {Col, FR} from './modern-front-kit';
import {BRICK, IRON, PALE, PLINTH, SKIN, SLATE, bands, column, cutWall, disc, hole, poly, put, ringSlab, skin, slab, turnedTools, type Pt} from './monument-front-kit';

/**
 * Dominicuskerk, Spuistraat 12 (Pierre Cuypers, 1884-1886): a brick basilica with a tower that was never finished. The plan is the registered
 * outline (dominicuskerk-footprints.json, nativeRing: buttresses 4.4 m apart); roofs are the 3D register's planes checked against the national
 * height survey: nave ridge 25.6 m, nave eaves 20.7, aisle eaves 10.4, transept fronts 15.6, tower 28.6. Fronts were read on 23 December 2026
 * off panoramas laid on the walls:
 *  - Spuistraat (long side): TMX7316010203-002033_pano_0000_000514, _000516 and _000520 (8 March 2021);
 *  - Korte Korsjespoortsteeg (entrance front, tower): TMX7316010203-002355_pano_0001_000004 to _000012 (27 December 2021) and
 *    TMX7316010203-000719_pano_0000_000020 (14 May 2018);
 *  - alley behind: TMX7316010203-001187_pano_0000_001925 to _001933 (16 May 2019).
 * Coordinates are the church's own: +x along the nave away from the entrance, +z across to the Spuistraat; `turnedTools` turns them into the
 * model's. Left out: statues in the niches, and the tracery of the great portal, which lies in deep shade on every picture.
 */
const TAN: Col = 'sandstone', RED: Col = 'red', METAL: Col = 'bronze', DARK: Col = 'dark', DOOR: Col = 'copper';
const S0 = 15.2, N0 = -8.17, X0 = -5.25, X1 = 32.7, NS = 12.05, NN = -5.05, MID = 3.55;
const AISLE = 10.4, EAVES = 20.7, RIDGE = 25.6;
const POSTS = [0.36, 4.76, 9.15, 13.58, 18.25, 22.42], CROSSING = 26.82;
const BAYS = [2.56, 6.95, 11.37, 15.95, 20.3, 24.6];
type V3 = [number, number, number];
type Skin = FR & {at: (v: number) => number};

const pointed = (t: number, y: number, w: number, h: number, o: Partial<GothicWindow> = {}): GothicWindow => ({...hole(t, y, w, h, o), arch: 0.95, depth: 0.28, surround: RED, stone: TAN, tracery: {lights: 1, bars: 1.05}, ...o});
/** Plain faces given by their corners, counter-clockwise from outside. */
function faces(b: BuildingTools, ps: V3[][], c: Col) {
  const pos = ps.flatMap(p => p.slice(2).flatMap((q, i) => [...p[0], ...p[i + 1], ...q])), g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); b.add(g, c);
}
/** A solid with an upright polygon (z, y) as its section, run along the nave from x0 to x1. */
function alongNave(b: BuildingTools, section: Pt[], x0: number, x1: number, c: Col) {
  b.add(new T.ExtrudeGeometry(new T.Shape(section.map(p => new T.Vector2(p[0], p[1]))), {depth: x1 - x0, bevelEnabled: false}).rotateY(-Math.PI / 2), c, x1);
}

/** Tan stone pinnacle: a block with four small gables, a spire with knobs, a cross flower. `h` is the whole height. */
function pinnacle(b: BuildingTools, x: number, y: number, z: number, h: number, w = 0.5) {
  const lo = h * 0.36;
  b.box(x, y, z, w, lo, w, TAN);
  b.add(new T.ConeGeometry(w * 0.86, h * 0.17, 4).rotateY(Math.PI / 4), TAN, x, y + lo + h * 0.085, z);
  b.add(new T.ConeGeometry(w * 0.48, h * 0.62, 4).rotateY(Math.PI / 4), TAN, x, y + lo + h * 0.31, z);
  for (const [k, r] of [[0.55, 0.5], [0.72, 0.36]]) b.add(new T.OctahedronGeometry(w * r), TAN, x, y + h * k, z);
  b.add(new T.OctahedronGeometry(w * 0.32).scale(1, 0.8, 1), TAN, x, y + h * 0.97, z);
}

/** Moulded eaves with a row of small brackets under them. */
function corbelled(b: BuildingTools, F: FR, y: number, t0: number, t1: number) {
  const n = Math.max(2, Math.round((t1 - t0) / 0.55));
  for (let i = 0; i < n; i++) slab(b, F.f, t0 + (t1 - t0) * (i + 0.5) / n, y - 0.62, 0.2, 0.34, 0.16, BRICK);
  slab(b, F.f, (t0 + t1) / 2, y - 0.28, t1 - t0, 0.28, 0.34, PLINTH);
}
/** Stone balustrade along the aisle eaves. */
function balustrade(b: BuildingTools, F: FR, y: number, t0: number, t1: number) {
  const n = Math.max(2, Math.round((t1 - t0) / 0.42)), m = (t0 + t1) / 2, at = (t: number, y0: number, w: number, h: number, d: number, c: Col) => put(b, F.f, new T.BoxGeometry(w, h, d).translate(0, h / 2, 0), t, y0, 0.12, c);
  at(m, y, t1 - t0, 0.16, 0.3, TAN); at(m, y + 1, t1 - t0, 0.18, 0.34, PLINTH);
  for (let i = 0; i < n; i++) at(t0 + (t1 - t0) * (i + 0.5) / n, y + 0.15, 0.13, 0.86, 0.13, TAN);
}
/** Openwork parapet of the nave: rails with a chain of stone crosses between them. */
function openwork(b: BuildingTools, F: FR, y: number, t0: number, t1: number) {
  const n = Math.max(2, Math.round((t1 - t0) / 0.85)), m = (t0 + t1) / 2, s = (t1 - t0) / n;
  for (const yy of [y, y + 0.95]) put(b, F.f, new T.BoxGeometry(t1 - t0, 0.15, 0.22), m, yy + 0.08, 0.1, TAN);
  for (let i = 0; i < n; i++) for (const k of [-1, 1]) put(b, F.f, new T.BoxGeometry(Math.hypot(s, 0.8), 0.13, 0.12).rotateZ(k * Math.atan2(0.8, s)), t0 + s * (i + 0.5), y + 0.55, 0.1, TAN);
}

/** Aisle: windows in red brick frames between flat buttresses, corbelled eaves, balustrade, a pinnacle on each buttress. */
function aisle(b: BuildingTools, F: Skin, side: 1 | -1) {
  const lo = Math.min(F.at(X0), F.at(27)), hi = Math.max(F.at(X0), F.at(27)), at = F.at;
  const special = side > 0 ? 15.95 : 24.6; // the bay with the side door
  const wins = [-2.35, ...BAYS].map(x => x === special ? pointed(at(x), 6.05, 1.35, 3.1) : pointed(at(x), 3.8, 1.45, 5.35)).sort((p, q) => p.t - q.t);
  cutWall(b, F, [[lo, 0], [hi, 0], [hi, AISLE - 0.05], [lo, AISLE - 0.05]], wins, BRICK);
  bands(b, F, [4.75, 6.4, 8.05], wins.map(w => ({...w, w: w.w + 0.7})), {t0: lo, t1: hi, h: 0.15, c: TAN});
  bands(b, F, [3.35], [], {t0: lo, t1: hi, h: 0.16, d: 0.13, c: PLINTH});
  slab(b, F.f, (lo + hi) / 2, 0, hi - lo, 0.4, 0.14, PLINTH);
  const stops = [side > 0 ? -4.9 : -5.1, ...POSTS, 27].map(at).sort((p, q) => p - q);
  for (let i = 1; i < stops.length; i++) { corbelled(b, F, AISLE, stops[i - 1] + 0.42, stops[i] - 0.42); balustrade(b, F, AISLE, stops[i - 1] + 0.42, stops[i] - 0.42); }
  for (const x of POSTS) {
    const t = at(x), z = side > 0 ? S0 : N0;
    slab(b, F.f, t, 0, 0.98, 0.5, 0.52, PLINTH);
    slab(b, F.f, t, 0.5, 0.86, 7.35, 0.42, BRICK, 0, 'post');
    poly(b, F.f, t, 7.85, [[-0.52, 0], [0.52, 0], [0.36, 0.35], [-0.36, 0.35]], 0.46, PLINTH);
    put(b, F.f, new T.OctahedronGeometry(0.28).scale(1, 1.3, 0.6), t, 8.7, 0.3, PLINTH);
    slab(b, F.f, t, 8.2, 0.7, 3.3, 0.2, BRICK, 0, 'post');
    b.box(x, 10.3, z, 0.84, 1.45, 0.8, BRICK); b.box(x, 11.75, z, 0.98, 0.16, 0.94, PLINTH);
    pinnacle(b, x, 11.9, z, 2.9);
  }
}

/** The nave wall above the aisle roof. */
function clerestory(b: BuildingTools, F: Skin, side: 1 | -1) {
  const at = F.at, ends = [at(side > 0 ? X0 : -5.3), at(X1)].sort((p, q) => p - q), [lo, hi] = ends;
  const wins = [-2.35, ...BAYS.slice(0, 5)].map(x => pointed(at(x), 12.95, 1.4, 6.75)).sort((p, q) => p.t - q.t);
  cutWall(b, F, [[lo, 11], [hi, 11], [hi, EAVES], [lo, EAVES]], wins, BRICK);
  const round = at(24.6);
  disc(b, F.f, round, 17.9, 0.95, 0.05, 'glass', 0, 16); ringSlab(b, F.f, round, 17.9, 0.9, 1.12, 0.16, TAN, 0, 16); ringSlab(b, F.f, round, 17.9, 1.12, 1.4, 0.08, RED, 0, 16);
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; ringSlab(b, F.f, round + 0.5 * Math.cos(a), 17.9 + 0.5 * Math.sin(a), 0.26, 0.36, 0.11, TAN, 0, 8); }
  bands(b, F, [14.2, 15.9, 17.6], [...wins.map(w => ({...w, w: w.w + 0.7})), {t: round, w: 2.9, y: 16.4, top: 19.4}], {t0: lo, t1: hi, h: 0.15, c: TAN});
  const stops = [lo, ...POSTS.map(at), at(CROSSING), hi].sort((p, q) => p - q);
  for (let i = 1; i < stops.length; i++) { corbelled(b, F, EAVES + 0.3, stops[i - 1] + 0.35, stops[i] - 0.35); openwork(b, F, EAVES + 0.35, stops[i - 1] + 0.35, stops[i] - 0.35); }
  for (const x of [...POSTS, CROSSING]) {
    const t = at(x), z = side > 0 ? NS : NN;
    slab(b, F.f, t, 11.2, 0.8, 6.5, 0.36, BRICK, 0, 'post');
    poly(b, F.f, t, 17.7, [[-0.46, 0], [0.46, 0], [0.34, 0.3], [-0.34, 0.3]], 0.4, PLINTH);
    slab(b, F.f, t, 18, 0.66, 3, 0.24, BRICK, 0, 'post');
    b.box(x, 20.9, z, 0.76, 1.35, 0.72, BRICK); b.box(x, 22.25, z, 0.88, 0.14, 0.84, PLINTH);
    pinnacle(b, x, 22.38, z, 3);
  }
}

/** Transept front, flush with the aisle: one great four-light window under a stepped gable with corbels. */
function transept(b: BuildingTools, F: FR, plaque: boolean) {
  const L = F.len, m = L / 2, w = pointed(m, 6.1, 2.9, 7.9, {tracery: {lights: 2, bars: 0.95}});
  const steps: Pt[] = [[L, 14.7], [L - 0.7, 14.7], [L - 0.7, 15.2], [L - 1.4, 15.2], [L - 1.4, 15.7], [m + 0.6, 16.2], [m + 0.6, 16.7], [m - 0.6, 16.7], [m - 0.6, 16.2], [1.4, 15.7], [1.4, 15.2], [0.7, 15.2], [0.7, 14.7], [0, 14.7]];
  cutWall(b, F, [[0, 0], [L, 0], ...steps], [w], BRICK);
  slab(b, F.f, m, 9.05, w.w, 0.3, 0.2, TAN, -0.28, true); // the band of tracery half way up
  for (let i = 0; i < 4; i++) ringSlab(b, F.f, m + (i - 1.5) * w.w / 4, 8.88, 0.2, 0.3, 0.14, TAN, -0.28, 8);
  bands(b, F, [4.75, 6.4, 8.05, 11.5], [{...w, w: w.w + 0.8}], {h: 0.15, c: TAN});
  bands(b, F, [3.35, 5.45], [], {h: 0.18, d: 0.14, c: PLINTH}); slab(b, F.f, m, 0, L, 0.4, 0.14, PLINTH);
  for (let i = 0; i < 9; i++) { const u = (i + 0.5) / 9 * (L - 1.6) + 0.8, y = 14 + 1.35 * (1 - Math.abs(u - m) / (L / 2)); slab(b, F.f, u, y, 0.34, 0.6, 0.14, BRICK); }
  for (const [t, y, ww] of [[0.35, 14.7, 0.74], [L - 0.35, 14.7, 0.74], [1.05, 15.2, 0.74], [L - 1.05, 15.2, 0.74], [m, 16.7, 1.3]]) put(b, F.f, new T.BoxGeometry(ww, 0.16, 0.5), t, y + 0.08, -0.12, PLINTH);
  for (const s of [-1, 1]) { const l = m - 2.0; put(b, F.f, new T.BoxGeometry(Math.hypot(l, 0.5), 0.16, 0.5).rotateZ(-s * Math.atan2(0.5, l)), m + s * (0.6 + l / 2), 16.02, -0.12, PLINTH); }
  if (plaque) { poly(b, F.f, m, 4.05, [[-0.5, 0], [0.5, 0], [0.42, 0.3], [0, 0.55], [-0.42, 0.3]], 0.08, PALE); slab(b, F.f, m, 2.3, 0.6, 0.4, 0.06, IRON); }
}

/** Side door in the Spuistraat: a steep stone-edged gable standing against the aisle wall, a short window above it. */
function sideDoor(b: BuildingTools, F: Skin) {
  const o = F.f, G: FR = {f: {origin: [o.origin[0] + o.n[0] * 0.34, o.origin[1] + o.n[1] * 0.34], tangent: o.tangent, n: o.n}, len: 0}, t = F.at(15.95), d = pointed(t, 0.18, 1.35, 3.99, {tracery: false, back: TAN, surround: TAN});
  cutWall(b, G, [[t - 1.55, 0], [t + 1.55, 0], [t + 1.55, 3.5], [t, 6], [t - 1.55, 3.5]], [d], BRICK);
  doorLeaf(b, G, t, 0.18, 1.3, 2.29, -0.26);
  for (const s of [-1, 1]) {
    put(b, G.f, new T.BoxGeometry(Math.hypot(1.6, 2.55), 0.2, 0.46).rotateZ(-s * Math.atan2(2.55, 1.6)), t + s * 0.8, 4.82, -0.1, TAN);
    for (let i = 1; i < 6; i++) put(b, G.f, new T.OctahedronGeometry(0.15), t + s * (1.6 - i * 0.27), 3.62 + i * 0.43, -0.05, TAN);
    put(b, G.f, new T.CylinderGeometry(0.14, 0.14, 2.6, 8), t + s * 1.75, 1.7, 0, PLINTH); put(b, G.f, new T.BoxGeometry(0.4, 0.4, 0.4), t + s * 1.75, 0.2, 0, PLINTH);
    put(b, G.f, new T.BoxGeometry(0.4, 0.3, 0.4), t + s * 1.75, 3.15, 0, TAN);
  }
  ringSlab(b, G.f, t, 4.95, 0.24, 0.36, 0.08, TAN, 0, 10);
  put(b, G.f, new T.OctahedronGeometry(0.26).scale(1, 1.4, 1), t, 6.4, -0.1, TAN);
}
/** Boarded door with iron straps. */
function doorLeaf(b: BuildingTools, F: FR, t: number, y: number, w: number, h: number, out: number) {
  slab(b, F.f, t, y, w, h, 0.08, DOOR, out);
  slab(b, F.f, t, y, 0.05, h, 0.11, IRON, out, 'post');
  for (const k of [0.2, 0.75]) slab(b, F.f, t, y + h * k, w * 0.86, 0.07, 0.11, IRON, out, true);
  slab(b, F.f, t, y + h, w, 0.16, 0.16, TAN, out);
}

/** Tower: six-sided, stepped in twice, with belfry windows, blind arcades and a broad flat top; a stair turret on its corner. */
function tower(b: BuildingTools) {
  const cx = -9.85, cz = -4.05, k30 = Math.tan(Math.PI / 6);
  const hex = (r: number): Pt[] => Array.from({length: 6}, (_, i): Pt => { const a = i * Math.PI / 3, q = r / Math.cos(Math.PI / 6); return [q * Math.cos(a), q * Math.sin(a)]; });
  for (const [r, y0, y1] of [[4.15, 0, 13.6], [4, 13.6, 21.4], [3.88, 21.4, 28.05]] as const) {
    column(b, hex(r - SKIN), y0, y1 - y0, BRICK, cx, cz);
    for (let i = 0; i < 6; i++) {
      const a = Math.PI / 6 + i * Math.PI / 3, n: Pt = [Math.cos(a), Math.sin(a)], tan: Pt = [n[1], -n[0]], len = 2 * r * k30;
      const F: FR = {f: {origin: [cx + n[0] * r - tan[0] * len / 2, cz + n[1] * r - tan[1] * len / 2], tangent: tan, n}, len}, m = len / 2, deg = Math.round(a * 180 / Math.PI);
      const inside = deg === 30 || deg === 330, y9 = y1 > 28 ? 28.6 : y1; // these two look into the church
      const wins = y0 === 0 ? (deg === 270 || deg === 150 ? [pointed(m, 3.8, 1.5, 5.6)] : [])
        : y0 < 14 ? (deg === 30 ? [] : [pointed(m, 14.7, 1.5, 5.3)])
          : [-1, 1].map(s => pointed(m + s * 0.72, 22.4, 1.05, 4.9, {back: BRICK, depth: 0.16, surround: false, tracery: false}));
      if (y0 === 0 && inside) continue;
      cutWall(b, F, [[0, y0], [len, y0], [len, y9], [0, y9]], wins, BRICK);
      bands(b, F, y0 === 0 ? [4.75, 6.4, 8.05] : y0 < 14 ? [15.8, 17.6] : [], wins.map(w => ({...w, w: w.w + 0.7})), {h: 0.15, c: TAN});
      if (y0 === 0) { slab(b, F.f, m, 3.35, len + 0.1, 0.16, 0.13, PLINTH); slab(b, F.f, m, 0, len + 0.12, 0.4, 0.14, PLINTH); slab(b, F.f, m, 10.3, len + 0.1, 0.18, 0.14, PLINTH); }
      else slab(b, F.f, m, y0 - 0.02, len + 0.16, 0.24, 0.24, PLINTH);
      if (y1 > 28) put(b, F.f, new T.BoxGeometry(len - 0.05, 0.2, 0.95), m, 28.66, -0.4, PLINTH);
    }
  }
  b.add(new T.ConeGeometry(3.3, 1.5, 6).rotateY(Math.PI / 6), METAL, cx, 28.78, cz);
  // stair turret: a round chapel below, slates, then a slim round shaft with a corbelled crown
  const x = -13.55, z = -6.25, ring = (r0: number, r1: number, y0: number, y1: number, c: Col, n = 16) => b.add(new T.CylinderGeometry(r1, r0, y1 - y0, n), c, x, (y0 + y1) / 2, z);
  ring(1.62, 1.62, 0, 8, BRICK); ring(1.74, 1.74, 0, 0.4, PLINTH); ring(1.76, 1.72, 3.35, 3.52, PLINTH); ring(1.88, 1.88, 7.85, 8.05, PLINTH);
  ring(1.94, 1.12, 8.05, 10.4, SLATE); ring(1.12, 1.12, 10.2, 12.7, BRICK); ring(1.22, 1.06, 12.7, 12.95, PLINTH); ring(1.02, 1.02, 12.9, 19.7, BRICK);
  ring(1.02, 1.3, 19.3, 19.9, PLINTH); ring(1.3, 1.3, 19.9, 20.4, BRICK);
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; b.box(x + 1.14 * Math.cos(a), 20.4, z + 1.14 * Math.sin(a), 0.32, 0.42, 0.42, PLINTH, -a); }
  for (const deg of [160, 205, 250]) {
    const a = deg * Math.PI / 180, n: Pt = [Math.cos(a), Math.sin(a)], F: FR = {f: {origin: [x + n[0] * 1.6, z + n[1] * 1.6], tangent: [n[1], -n[0]], n}, len: 0};
    const arch = (w: number, h: number): Pt[] => [[-w / 2, 0], [w / 2, 0], [w / 2, h - w], [w * 0.3, h - w * 0.35], [0, h], [-w * 0.3, h - w * 0.35], [-w / 2, h - w]];
    poly(b, F.f, 0, 3.72, arch(1.02, 3.6), 0.08, RED); poly(b, F.f, 0, 3.86, arch(0.72, 3.25), 0.12, 'glass');
    for (const y of [4.7, 5.5, 6.3]) slab(b, F.f, 0, y, 0.72, 0.05, 0.15, IRON, 0, true);
  }
  for (const [deg, y] of [[205, 11.2], [205, 14], [205, 16.2], [205, 18.3]]) { const a = deg * Math.PI / 180, r = y < 12 ? 1.1 : 1; slab(b, {origin: [x + r * Math.cos(a), z + r * Math.sin(a)], tangent: [Math.sin(a), -Math.cos(a)], n: [Math.cos(a), Math.sin(a)]}, 0, y, 0.3, 0.75, 0.07, DARK); }
}

/** Entrance front: the nave gable with its rose, the portal under a pierced gable, the many-sided stair beside it. */
function entrance(b: BuildingTools) {
  const zr = 4.05, front = -9.1, F = skin([front + SKIN, -0.6], [front + SKIN, 8.3 - SKIN], false, true), L = F.len, at = (z: number) => z + 0.6, peak = at(MID);
  const slope = (t: number) => 27.1 - Math.abs(t - peak) * 0.58, rose = 18.1;
  const row = [-0.72, 0, 0.72].map(d => pointed(at(zr) + d, 10.1, 0.56, 2, {tracery: false, surround: false}));
  cutWall(b, F, [[0, 0], [L, 0], [L, slope(L)], [peak + 0.55, 26.8], [peak + 0.55, 27.6], [peak - 0.55, 27.6], [peak - 0.55, 26.8], [0, slope(0)]], row, BRICK);
  for (const w of row) slab(b, F.f, w.t + 0.36, 10, 0.14, 1.7, 0.12, TAN); slab(b, F.f, at(zr) - 1.08, 10, 0.14, 1.7, 0.12, TAN); slab(b, F.f, at(zr), 9.8, 2.6, 0.2, 0.18, TAN);
  bands(b, F, [15.4, 20.6, 22.4], [], {t0: 0.8, h: 0.15, c: TAN}); bands(b, F, [13.4], [], {t0: 0.8, h: 0.2, d: 0.16, c: PLINTH});
  disc(b, F.f, at(zr), rose, 1.8, 0.05, 'glass', 0, 24); ringSlab(b, F.f, at(zr), rose, 1.75, 2, 0.2, TAN, 0, 24); ringSlab(b, F.f, at(zr), rose, 2, 2.3, 0.12, RED, 0, 24); ringSlab(b, F.f, at(zr), rose, 0.28, 0.42, 0.15, TAN, 0, 10);
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    put(b, F.f, new T.BoxGeometry(0.95, 0.1, 0.13).rotateZ(a), at(zr) + 0.86 * Math.cos(a), rose + 0.86 * Math.sin(a), 0.08, TAN);
    ringSlab(b, F.f, at(zr) + 1.5 * Math.cos(a), rose + 1.5 * Math.sin(a), 0.24, 0.34, 0.14, TAN, 0, 8);
  }
  for (const s of [-1, 1]) { const e = s < 0 ? 0 : L, l = Math.abs(e - peak) - 0.55, y0 = slope(e); put(b, F.f, new T.BoxGeometry(Math.hypot(l, 26.8 - y0), 0.2, 0.6).rotateZ(-s * Math.atan2(26.8 - y0, l)), (e + peak + s * 0.55) / 2, (y0 + 26.8) / 2 + 0.05, -0.12, PLINTH); }
  put(b, F.f, new T.BoxGeometry(1.3, 0.18, 0.7), peak, 27.7, -0.12, PLINTH); pinnacle(b, front + 0.25, 27.8, MID, 1.6, 0.4);
  // return wall of the gable and the nave corner behind it
  const R = skin([front + SKIN, 8.3 - SKIN], [X0, 8.3 - SKIN], true, false);
  cutWall(b, R, [[0, 5.6], [R.len, 5.6], [R.len, slope(L) - 0.1], [0, slope(L) - 0.1]], [], BRICK); bands(b, R, [15.4, 20.6], [], {h: 0.15, c: TAN}); bands(b, R, [13.4], [], {h: 0.2, d: 0.16, c: PLINTH});
  const W = skin([X0 + SKIN, 8.3], [X0 + SKIN, NS - SKIN], false, true), w = pointed(1.95, 12.6, 1.3, 6.9);
  cutWall(b, W, [[0, 5.6], [W.len, 5.6], [W.len, 21.4], [0, 22.6]], [w], BRICK); bands(b, W, [14.2, 15.9, 17.6], [{...w, w: 2}], {h: 0.15, c: TAN});
  corbelled(b, W, 21, 0, W.len - 0.9);
  // corner turret with its open crown and slate spire
  const tx = X0 + 0.15, tz = NS - 0.15, oct = (r: number): Pt[] => Array.from({length: 8}, (_, i): Pt => { const a = Math.PI / 8 + i * Math.PI / 4; return [r * 1.082 * Math.cos(a), r * 1.082 * Math.sin(a)]; });
  column(b, oct(0.85), 9, 13.6, BRICK, tx, tz); column(b, oct(0.95), 22.5, 0.2, PLINTH, tx, tz); column(b, oct(0.82), 22.7, 1.7, TAN, tx, tz);
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; b.box(tx + 0.83 * Math.cos(a), 22.95, tz + 0.83 * Math.sin(a), 0.07, 1.05, 0.36, IRON, -a); }
  column(b, oct(1.1), 24.35, 0.22, PLINTH, tx, tz);
  b.add(new T.ConeGeometry(1.12, 5.2, 8).rotateY(Math.PI / 8), SLATE, tx, 27.15, tz); b.add(new T.CylinderGeometry(0.04, 0.06, 1.4, 5), IRON, tx, 30.2, tz); b.box(tx, 30.35, tz, 0.5, 0.08, 0.08, IRON); b.box(tx, 30.35, tz, 0.08, 0.08, 0.5, IRON);
  // pier in front of it, with a canopied pinnacle
  b.box(-6, 0, 12, 1.15, 8.8, 1.1, BRICK); b.box(-6, 8.8, 12, 1.3, 0.2, 1.24, PLINTH); b.box(-5.95, 9, 12, 0.95, 3.4, 0.95, BRICK); b.box(-5.95, 12.4, 12, 1.15, 0.18, 1.12, PLINTH); pinnacle(b, -5.95, 12.55, 12, 4, 0.75);

  // portal
  const P = skin([-9.7 + SKIN, 2.25], [-9.7 + SKIN, 5.93]), m = 1.84, d = pointed(m, 0.18, 2.3, 5.52, { back: DARK, surround: TAN, tracery: {lights: 1, bars: 9}});
  b.box(-9.06, 0, 4.09, 0.6, 9, 3.68, BRICK);
  cutWall(b, P, [[0, 0], [3.68, 0], [3.68, 9], [0, 9]], [d], BRICK);
  doorLeaf(b, P, m, 0.18, 2.2, 2.82, -0.26);
  slab(b, P.f, m, 9, 3.8, 0.2, 0.2, PLINTH, -0.1); slab(b, P.f, m, 0, 3.7, 0.4, 0.14, PLINTH);
  for (const s of [-1, 1]) {
    put(b, P.f, new T.BoxGeometry(Math.hypot(1.75, 4.6), 0.24, 0.34).rotateZ(-s * Math.atan2(4.6, 1.75)), m + s * 0.87, 7.05, 0.12, TAN);
    for (let i = 0; i < 8; i++) put(b, P.f, new T.OctahedronGeometry(0.17), m + s * (1.85 - i * 0.22), 4.95 + i * 0.58, 0.2, TAN);
  }
  ringSlab(b, P.f, m, 7, 0.5, 0.66, 0.12, TAN, 0, 14); for (let i = 0; i < 3; i++) { const a = Math.PI / 2 + i * 2 * Math.PI / 3; ringSlab(b, P.f, m + 0.24 * Math.cos(a), 7 + 0.24 * Math.sin(a), 0.16, 0.24, 0.1, TAN, 0, 8); }
  slab(b, P.f, m, 9.2, 0.16, 0.8, 0.16, TAN); put(b, P.f, new T.OctahedronGeometry(0.28), m, 10.1, 0.08, TAN);
  // canopied niche beside the portal
  const nx = -9.42, nz = 6.5;
  b.box(nx, 0, nz, 0.62, 3.2, 0.95, PLINTH); b.box(nx, 3.2, nz, 0.85, 0.45, 1.15, TAN);
  for (const s of [-1, 1]) b.add(new T.CylinderGeometry(0.09, 0.09, 2.3, 7), TAN, nx - 0.25, 4.8, nz + s * 0.42);
  b.box(nx, 5.95, nz, 0.75, 0.35, 1.05, TAN); pinnacle(b, nx, 6.25, nz, 2.6, 0.62);

  // many-sided stair between tower and portal
  const sx = -10.45, sz = 0.75, r = 1.5;
  column(b, oct(r), 0, 12.6, BRICK, sx, sz); column(b, oct(r + 0.14), 0, 0.4, PLINTH, sx, sz); column(b, oct(r + 0.1), 3.35, 0.17, PLINTH, sx, sz); column(b, oct(r + 0.06), 8.6, 0.2, PLINTH, sx, sz); column(b, oct(r + 0.2), 12.45, 0.35, PLINTH, sx, sz);
  b.add(new T.CylinderGeometry(0.15, (r + 0.25) * 1.08, 2.5, 8).rotateY(Math.PI / 8), SLATE, sx, 14.02, sz);
  for (const deg of [135, 180]) {
    const a = deg * Math.PI / 180, n: Pt = [Math.cos(a), Math.sin(a)], G = {origin: [sx + n[0] * r, sz + n[1] * r] as Pt, tangent: [n[1], -n[0]] as Pt, n};
    slab(b, G, 0, 5.6, 0.3, 1.1, 0.06, DARK); slab(b, G, 0, 5.45, 0.5, 0.15, 0.12, PLINTH);
    slab(b, G, 0, 10, 0.34, 1.3, 0.06, DARK); slab(b, G, 0, 9.85, 0.55, 0.15, 0.12, PLINTH);
  }
}

/** Low porch with a balustrade in the angle of the alley, and the sloping foot of the aisle front beside it. */
function porch(b: BuildingTools) {
  const a: Pt = [-9.11, 7.15], c: Pt = [-5.18, 15.36], l = Math.hypot(c[0] - a[0], c[1] - a[1]), t: Pt = [(c[0] - a[0]) / l, (c[1] - a[1]) / l], n: Pt = [-t[1], t[0]], F: FR = {f: {origin: a, tangent: t, n}, len: l}, i = SKIN;
  const on = (u: number, back: number): Pt => [a[0] + t[0] * u - n[0] * back, a[1] + t[1] * u - n[1] * back];
  column(b, [on(0.1, i), on(5.2, i), [-5, 12], [-5, 7], [-8.9, 7]], 0, 5.55, BRICK);
  const d = pointed(2.75, 0.18, 1.95, 4.42, {surround: TAN, tracery: {lights: 1, bars: 9}});
  cutWall(b, F, [[0, 0], [5.2, 0], [5.2, 5.6], [0, 5.6]], [d], BRICK);
  doorLeaf(b, F, 2.75, 0.18, 1.9, 2.32, -0.26);
  corbelled(b, F, 5.6, 0, 4.6); balustrade(b, F, 5.6, 0.1, 4.6); slab(b, F.f, 2.6, 0, 5.2, 0.35, 0.12, PLINTH);
  column(b, [on(5.2, 0), on(l - 0.05, 0), [-5, 15.3], [-5, 11.9], on(5.2, 0.6)], 0, 3.35, BRICK);
  const p: Pt = on(5.2, 0), q: Pt = on(l - 0.05, 0), top: V3 = [X0 - 0.02, 6, 12.5], y = 3.35;
  faces(b, [[[p[0], y, p[1]], [q[0], y, q[1]], top], [[p[0], y, p[1]], top, [X0, y, 12]], [[X0, y, 12], top, [X0, y, 15.2]], [[X0, y, 12], [X0, y, 15.2], [q[0], y, q[1]], [p[0], y, p[1]]]], PLINTH);
  // aisle front above it: sloping top over a row of small blind arches
  const W = skin([X0 + SKIN, NS], [X0 + SKIN, S0 - SKIN], false, true), L = W.len, arches = [0.75, 1.45, 2.15].map((u, k) => pointed(u, 9.9 - k * 0.42, 0.5, 1.3, {back: BRICK, depth: 0.14, surround: false, tracery: false}));
  cutWall(b, W, [[0, 3], [L, 3], [L, 10.7], [0, 12.6]], arches, BRICK); bands(b, W, [4.75, 6.4, 8.05], [], {h: 0.15, c: TAN});
  put(b, W.f, new T.BoxGeometry(Math.hypot(L, 1.9), 0.2, 0.6).rotateZ(-Math.atan2(1.9, L)), L / 2, 11.75, -0.12, PLINTH);
  b.box(-4.95, 10.3, S0 - 0.35, 0.95, 1.6, 0.95, BRICK); b.box(-4.95, 11.9, S0 - 0.35, 1.1, 0.16, 1.1, PLINTH); pinnacle(b, -4.95, 12.05, S0 - 0.35, 4, 0.8);
}

function roofs(b: BuildingTools) {
  const x0 = X0 + 0.4, slope = (z0: number, z1: number, a: number, c: number) => {
    alongNave(b, [[z0, 20.6], [z1, 20.6], [z1, RIDGE - (z1 - MID) * 0.58 > 20.65 ? RIDGE - (z1 - MID) * 0.58 : 20.65], [MID, RIDGE], [z0, Math.max(20.65, RIDGE - (MID - z0) * 0.58)]], a, c, METAL);
  };
  slope(NN + 0.36, NS - 0.36, x0, X1); slope(-1, 7.9, -8.72, x0 + 0.01);
  b.box((X1 - 8.7) / 2, RIDGE - 0.08, MID, X1 + 8.7, 0.18, 0.3, METAL);
  const rib = (x: number, s: 1 | -1, reach: number) => { const l = Math.hypot(reach, reach * 0.58); b.add(new T.BoxGeometry(0.07, 0.07, l).rotateX(s * Math.atan(0.58)), METAL, x, RIDGE - reach * 0.29 + 0.03, MID + s * reach / 2); };
  for (let i = 0; i < 24; i++) for (const s of [-1, 1] as const) rib(x0 + 0.8 + i * (X1 - x0 - 1) / 24, s, 8);
  for (const x of [2.56, 11.4, 20.3]) for (const s of [-1, 1] as const) { // small roof lights
    b.box(x, RIDGE - 4.2 * 0.58 - 0.4, MID + s * 4.2, 0.7, 0.95, 0.8, METAL); b.add(new T.ConeGeometry(0.62, 0.5, 4).rotateY(Math.PI / 4), METAL, x, RIDGE - 4.2 * 0.58 + 0.78, MID + s * 4.2);
  }
  // aisles: a lean-to from the balustrade up to the sills of the nave windows
  alongNave(b, [[NS - 0.36, 9.8], [S0 - 0.38, 9.8], [S0 - 0.38, AISLE], [NS - 0.36, 12.55]], x0, 27.1, METAL);
  alongNave(b, [[N0 + 0.38, 9.8], [NN + 0.36, 9.8], [NN + 0.36, 12.55], [N0 + 0.38, AISLE]], -6, 27.1, METAL);
  for (const [z0, z1] of [[NS - 0.3, S0 - 0.36], [N0 - 0.24, NN + 0.3]]) alongNave(b, z0 > 0 ? [[z0 + 0.04, 14], [z1 - 0.03, 14], [z1 - 0.03, 15.3], [z0 + 0.04, 17]] : [[z0 + 0.03, 14], [z1 - 0.04, 14], [z1 - 0.04, 17], [z0 + 0.03, 15.3]], 27.54, X1 - 0.4, METAL);
}

export function buildDominicuskerk(_w: number, _d: number, tools: BuildingTools) {
  const b = turnedTools(tools, 44.3634 * Math.PI / 180), i = SKIN, solid = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => b.box((x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, BRICK);
  solid(X0 + i, X1, 0, 20.62, NN + i, NS - i); solid(-9.1 + i, X0 + i, 0, 21.5, -2, 8.3 - i);
  solid(X0 + i, X1 - i, 0, 9.9, NS - i, S0 - i); solid(-7, X1 - i, 0, 9.9, N0 + i, NN + i);
  solid(27.15 + i, X1 - i, 9.8, 14.4, NS - i, S0 - i); solid(27.15 + i, X1 - i, 9.8, 14.4, N0 - 0.31 + i, NN + i);
  const S = skin([X0 + i, S0 - i], [27.15, S0 - i], true, false), N = skin([27.15, N0 + i], [X0 - 0.6, N0 + i]);
  aisle(b, S, 1); aisle(b, N, -1); sideDoor(b, S);
  clerestory(b, skin([X0 + i, NS - i], [X1, NS - i], true, false), 1); clerestory(b, skin([X1, NN + i], [X0, NN + i]), -1);
  const ts = skin([27.15 + i, S0 + 0.05 - i], [X1 - i, S0 + 0.05 - i], true, true), tn = skin([X1 - i, N0 - 0.31 + i], [27.15 + i, N0 - 0.31 + i], true, true);
  transept(b, ts, true); transept(b, tn, false);
  // the transepts' sides above the aisle roofs, and their pinnacles
  for (const [z0, z1] of [[NS - i, S0 + 0.05 - i], [N0 - 0.31 + i, NN + i]]) { const G = skin([27.15 + i, z0], [27.15 + i, z1]); cutWall(b, G, [[0, 9.9], [G.len, 9.9], [G.len, z0 > 0 ? 14.7 : 17], [0, z0 > 0 ? 17 : 14.7]], [], BRICK); }
  for (const z of [S0 - 0.25, N0 - 0.05]) { for (const x of [27.5, X1 - 0.35]) { b.box(x, 14.4, z, 0.76, 1.5, 0.76, BRICK); b.box(x, 15.9, z, 0.88, 0.14, 0.88, PLINTH); pinnacle(b, x, 16.03, z, 2.2, 0.45); } pinnacle(b, (27.15 + X1) / 2, 16.85, z, 2.6, 0.55); }
  // low wall with the door to the alley under the seventh bay
  const D = skin([27.1, N0 - 0.31 + i], [22.1, N0 - 0.31 + i]), door = pointed(1.2, 0.18, 1.25, 4.04, {depth: 0.2, surround: RED, tracery: {lights: 1, bars: 9}}), small = pointed(3.3, 2.2, 0.95, 1.9, {depth: 0.2, surround: RED});
  cutWall(b, D, [[0, 0], [D.len, 0], [D.len, 4.7], [0, 4.7]], [door, small], BRICK); doorLeaf(b, D, 1.2, 0.18, 1.2, 2.24, -0.18); slab(b, D.f, D.len / 2, 4.7, D.len, 0.2, 0.12, PLINTH, -0.3);
  roofs(b); tower(b); entrance(b); porch(b);
}
