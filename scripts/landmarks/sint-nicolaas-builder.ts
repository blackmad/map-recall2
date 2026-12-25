import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import type {GothicWindow} from './gothic-wall';
import {addPolys, strut, type Col, type FR} from './modern-front-kit';
import {BRICK, DOOR, IRON, PALE, PLINTH, RELIEF, SKIN, SLATE, TILES, archBand, arched, bands, column, crest, cutWall, disc, hole, poly, put, ringSlab, skin, slab, type Pt} from './monument-front-kit';

/**
 * Sint-Nicolaaskerk (A.C. Bleijs, 1884-1887), Prins Hendrikkade. Plan: the mapped church and its parts (sint-nicolaas-footprints.json, OSM a349993666),
 * whose towers really do stand 2.4 m out of line. Heights: national height survey (nave and transept ridge 31.3 m, eaves 24.4, aisles 13.6, porch
 * roof 8.8, dome 47.8 beside its lantern) and, above that, vertical angles in panoramas TMX7316010203-002032_pano_0000_002011 (8 March 2021) and
 * b_20250108_1349_Track19_Sphere_00410 (8 January 2025): tower crosses 49.8 m, dome cross 58.8 m. Front read off
 * recording_2025-06-17_08-04-10_03804 and _03807 laid on the wall, doors off TMX7316010203-001667_pano_0000_000110 (22 April 2020); choir off the
 * canal panoramas TMX7316010203-001981_pano_0000_000125 and _000127 (25 January 2021).
 * Coordinates: +z to the Prins Hendrikkade, +x to the viewer's right. Guessed: the long sides and the transept ends, closed in by neighbours.
 */
const LEAD: Col = 'bronze', DARK: Col = 'dark', GILT: Col = 'gold', SASH: Col = 'greyBrick';
const NAVE = 6.35, RIDGE = 31.3, EAVES = 24.4, FRONT = 21.4, CROSSING: Pt = [0, -8.25];

const lathe = (b: BuildingTools, x: number, z: number, pts: Pt[], c: Col, n: number) => b.add(new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), n).rotateY(Math.PI / n), c, x, 0, z);
const octagon = (r: number): Pt[] => Array.from({length: 8}, (_, i): Pt => { const a = Math.PI / 8 + i * Math.PI / 4, k = r / Math.cos(Math.PI / 8); return [k * Math.cos(a), k * Math.sin(a)]; });
function cross(b: BuildingTools, x: number, y: number, z: number, h: number, c: Col = GILT) { b.box(x, y, z, 0.13, h, 0.13, c); b.box(x, y + h * 0.62, z, h * 0.55, 0.13, 0.14, c); }
/** The two leaves and the frame lines of a pointed or round-headed window of `lights` lights with small stone heads. */
function lights(b: BuildingTools, F: FR, w: GothicWindow, n: number) {
  const r = w.w / 2, spring = w.arch ? w.top - r : w.top, l = w.w / n;
  for (let i = 1; i < n; i++) slab(b, F.f, w.t - r + i * l, w.y, 0.16, spring - w.y + (w.arch ? r * 0.4 : 0), 0.17, RELIEF, -0.25, 'post');
  for (let y = w.y + 1.3; y < spring; y += 1.3) slab(b, F.f, w.t, y, w.w, 0.06, 0.08, SASH, -0.25, true);
  if (w.arch) archBand(b, F.f, w.t, spring, r, r + 0.4, 0.12, PALE, 0, 10);
  slab(b, F.f, w.t, w.y - 0.25, w.w + 0.5, 0.25, 0.3, PALE, 0, true);
}

function tower(b: BuildingTools, cx: number, zf: number) {
  const x0 = cx - 3, x1 = cx + 3, z0 = zf - 6, i = SKIN;
  b.box(cx, 0, (z0 + zf) / 2, 6 - 2 * i, 23.2, 6 - 2 * i, BRICK);
  const corners: Pt[] = [[x0 + i, zf - i], [x1 - i, zf - i], [x1 - i, z0 + i], [x0 + i, z0 + i]];
  for (let k = 0; k < 4; k++) {
    const F = skin(corners[k], corners[(k + 1) % 4], true, true), f = F.f, m = F.len / 2, front = k === 0;
    const door = hole(m, 0.2, 1.9, 4.55, {back: DOOR}), over = hole(m, 5.4, 2.7, 1.4), lancet = arched(m, 12.6, 2.1, 7, {back: RELIEF});
    cutWall(b, F, [[0, 0], [6, 0], [6, 8.85], [0, 8.85]], front ? [door, over] : [], RELIEF);
    cutWall(b, F, [[0, 8.85], [6, 8.85], [6, 23.1], [0, 23.1]], front ? [lancet] : [], BRICK);
    slab(b, f, m, 8.7, 6.4, 0.35, 0.3, PALE); slab(b, f, m, 9.05, 6.3, 0.14, 0.24, LEAD);
    slab(b, f, m, 22.2, 6.1, 0.7, 0.12, PALE); slab(b, f, m, 22.9, 6.7, 0.3, 0.4, PALE); slab(b, f, m, 23.2, 7.1, 0.3, 0.6, RELIEF);
    // corner stones below, a stone strip with two capitals above
    for (const s of [-1, 1]) {
      const e = m + s * 3;
      slab(b, f, e - s * 0.27, 17.6, 0.55, 4.6, 0.12, PALE, 0, 'post'); for (const y of [19.4, 21.3]) slab(b, f, e - s * 0.32, y, 0.75, 0.4, 0.24, RELIEF);
      if (front) { for (let y = 9.5; y < 17.4; y += 1) slab(b, f, e - s * ((y % 2 < 1 ? 0.5 : 0.32)), y, y % 2 < 1 ? 1 : 0.64, 0.75, 0.1, PALE, 0, true); slab(b, f, e - s * 0.7, 17.7, 1.4, 0.45, 0.09, PALE, 0, true); }
    }
    if (front) {
      // rusticated foot, a door between dark columns, the three-light window in one stone frame over it
      slab(b, f, m - 2.1, 0, 1.8, 0.8, 0.2, PLINTH); slab(b, f, m + 2.1, 0, 1.8, 0.8, 0.2, PLINTH);
      for (const s of [-1, 1]) {
        for (let y = 0.95; y < 5; y += 0.8) slab(b, f, m + s * 2.45, y, 1.05, 0.62, 0.16, PALE, 0, s > 0 ? 'right' : 'left');
        put(b, f, new T.CylinderGeometry(0.17, 0.17, 3.1, 8), m + s * 1.3, 2.55, 0.12, PLINTH); slab(b, f, m + s * 1.3, 4.1, 0.5, 0.35, 0.34, PALE); slab(b, f, m + s * 1.3, 0.8, 0.5, 0.25, 0.34, PALE);
        slab(b, f, m + s * 1.62, 5.1, 0.36, 2.1, 0.22, PALE); slab(b, f, m + s * 0.45, 5.4, 0.22, 1.4, 0.2, PALE, -0.25, 'post');
      }
      slab(b, f, m, 4.85, 2.9, 0.35, 0.2, PALE); slab(b, f, m, 6.95, 3.9, 0.35, 0.3, PALE);
      slab(b, f, m, 0.2, 0.07, 4.5, 0.06, IRON, -0.25, 'post'); for (const s of [-1, 1]) for (const y of [0.6, 2, 3.4]) slab(b, f, m + s * 0.47, y, 0.62, 1.05, 0.05, DOOR, -0.25);
      slab(b, f, m, 10, 2.9, 0.75, 0.1, PALE); slab(b, f, m, 11, 5.9, 0.4, 0.09, PALE, 0, true); slab(b, f, m, 11.95, 2.7, 0.5, 0.35, PLINTH);
      // blind lancet: two strips of four-lobed openings
      for (const s of [-1, 1]) {
        for (let q = 0; q < 10; q++) disc(b, f, m + s * 0.46, 13.05 + q * 0.6, 0.23, 0.06, DARK, -0.25, 6);
        slab(b, f, m + s * 0.96, 12.6, 0.16, 5.9, 0.14, PALE, -0.25, 'post');
      }
      slab(b, f, m, 12.6, 0.2, 5.9, 0.16, PALE, -0.25, 'post'); slab(b, f, m, 16.89, 2, 0.12, 0.13, PALE, -0.25, true); disc(b, f, m, 19, 0.24, 0.06, DARK, -0.25, 6);
      archBand(b, f, m, 18.55, 1.05, 1.3, 0.2, RELIEF, 0, 10); archBand(b, f, m, 18.55, 1.3, 1.75, 0.12, PALE, 0, 10); slab(b, f, m, 20.1, 0.5, 0.45, 0.25, PALE);
      for (const s of [-1, 1]) slab(b, f, m + s * 1.17, 12.45, 0.24, 6.1, 0.12, RELIEF, 0, 'post');
    }
  }
  // belfry, a little narrower: four round-headed openings with sloping boards, round shafts on the corners
  const cz = (z0 + zf) / 2, B = 2.65;
  b.box(cx, 23.3, cz, 2 * (B - i), 9.6, 2 * (B - i), BRICK); b.box(cx, 23.2, cz, 6.4, 0.5, 6.4, RELIEF);
  const q: Pt[] = [[cx - B + i, cz + B - i], [cx + B - i, cz + B - i], [cx + B - i, cz - B + i], [cx - B + i, cz - B + i]];
  for (let k = 0; k < 4; k++) {
    const F = skin(q[k], q[(k + 1) % 4], true, true), f = F.f, m = F.len / 2, w = arched(m, 25.5, 1.8, 4.7, {back: DARK});
    cutWall(b, F, [[0, 23.6], [F.len, 23.6], [F.len, 33], [0, 33]], [w], BRICK);
    slab(b, f, m, 25, F.len + 0.4, 0.4, 0.22, RELIEF);
    for (let y = 26.3; y < 29.6; y += 1.02) put(b, f, new T.BoxGeometry(1.78, 0.09, 0.62).rotateX(0.7), m, y, -0.02, LEAD);
    archBand(b, f, m, 29.3, 0.9, 1.45, 0.14, PALE, 0, 10); bands(b, F, [27.05, 29], [{...w, w: 1.85}], {h: 0.42, d: 0.08}); slab(b, f, m, 31.25, F.len, 0.3, 0.1, PALE, 0, true);
    slab(b, f, m, 32, F.len + 0.5, 0.25, 0.3, RELIEF); slab(b, f, m, 32.25, F.len + 1, 0.3, 0.52, PALE); slab(b, f, m, 32.95, F.len + 0.5, 0.5, 0.26, RELIEF);
    for (let n = 0; n < 9; n++) slab(b, f, m + (n - 4) * 0.5, 33.45, 0.2, 0.95, 0.2, PALE, 0.02);
    slab(b, f, m, 34.4, F.len + 0.6, 0.28, 0.32, PALE);
  }
  b.box(cx, 32.7, cz, 5.16, 0.75, 5.16, RELIEF);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = cx + sx * 2.62, z = cz + sz * 2.62;
    b.add(new T.CylinderGeometry(0.27, 0.27, 5, 8), PALE, x, 28, z); b.box(x, 25.4, z, 0.75, 0.3, 0.75, RELIEF); b.box(x, 30.5, z, 0.8, 0.75, 0.8, PALE);
    b.box(x, 33.4, z, 0.75, 1.35, 0.75, PALE); lathe(b, x, z, [[0.36, 34.75], [0.2, 35.1], [0.4, 35.6], [0.36, 35.95], [0.12, 36.2], [0.14, 36.5], [0, 36.75]], RELIEF, 8);
  }
  // eight-sided brick storey, bell-shaped lead roof, onion and cross
  column(b, octagon(2.4), 33.4, 3.5, BRICK, cx, cz); column(b, octagon(2.62), 36.75, 0.35, PALE, cx, cz);
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; b.box(cx + Math.sin(a) * 2.4, 35.2, cz + Math.cos(a) * 2.4, 0.9, 1.1, 0.14, 'glass', a); b.box(cx + Math.sin(a) * 2.42, 36.3, cz + Math.cos(a) * 2.42, 1.3, 0.25, 0.24, PALE, a); }
  lathe(b, cx, cz, [[2.7, 37.1], [2.5, 37.6], [2.05, 38.5], [1.85, 39.5], [2.02, 39.6], [1.98, 39.85], [1.72, 40], [1.62, 41], [1.3, 42], [0.82, 42.7], [0.76, 43], [1.18, 43.65], [1.24, 44.1], [1, 44.7], [0.52, 45.4], [0.28, 46.3], [0.24, 46.8]], LEAD, 8);
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; b.add(new T.CylinderGeometry(0.48, 0.48, 0.5, 8).rotateX(Math.PI / 2), LEAD, cx + Math.sin(a) * 1.55, 40.95, cz + Math.cos(a) * 1.55, a); }
  b.add(new T.IcosahedronGeometry(0.42, 1), LEAD, cx, 47.1, cz); cross(b, cx, 47.4, cz, 2.4);
}

/** Between the towers: rose in a stone field over five small windows, gable with the saint in his niche. */
function middle(b: BuildingTools) {
  const F = skin([-5.3, FRONT - SKIN], [5.5, FRONT - SKIN]), f = F.f, L = F.len, m = F.at(0.1), R = 2.95, cy = 18;
  const field = arched(m, 11.35, 6.7, 10, {back: RELIEF});
  cutWall(b, F, [[0, 0], [L, 0], [L, 9], [0, 9]], [], RELIEF);
  cutWall(b, F, [[0, 9], [L, 9], [L, 25.3], [m + 0.75, 30.9], [m - 0.75, 30.9], [0, 25.3]], [field], BRICK);
  // rose: twelve panes between stone spokes, a gilt medallion in the middle
  disc(b, f, m, cy, R, 0.08, 'glass', -0.25, 24); ringSlab(b, f, m, cy, R - 0.05, R + 0.35, 0.3, PALE, -0.25, 24);
  for (let k = 0; k < 12; k++) put(b, f, new T.BoxGeometry(k % 3 ? 0.17 : 0.8, 1.75, k % 3 ? 0.12 : 0.14).translate(0, 2.05, 0).rotateZ(k * Math.PI / 6), m, cy, -0.11, k % 3 ? PALE : TILES);
  for (let k = 0; k < 4; k++) for (const r of [1.6, 2.35]) disc(b, f, m + r * Math.sin(k * Math.PI / 2), cy + r * Math.cos(k * Math.PI / 2), 0.24, 0.07, DARK, -0.07, 6);
  disc(b, f, m, cy, 0.95, 0.2, TILES, -0.25, 16); ringSlab(b, f, m, cy, 0.95, 1.22, 0.26, GILT, -0.25, 16); put(b, f, new T.CylinderGeometry(0.18, 0.42, 1.2, 6), m, cy - 0.1, 0, RELIEF);
  for (let k = 0; k < 5; k++) {
    const t = m + (k - 2) * 1.3, g = Array.from({length: 7}, (_, i): Pt => [0.46 * Math.cos(Math.PI * i / 6), 1.65 + 0.46 * Math.sin(Math.PI * i / 6)]);
    poly(b, f, t, 11.6, [[-0.46, 0], [0.46, 0], ...g], 0.06, 'glass', -0.25); archBand(b, f, t, 13.25, 0.46, 0.62, 0.16, PALE, -0.25, 6); slab(b, f, t, 12.6, 0.92, 0.08, 0.1, IRON, -0.25, true);
    if (k < 4) slab(b, f, t + 0.65, 11.6, 0.24, 1.65, 0.2, PALE, -0.25, 'post');
  }
  slab(b, f, m, 14.35, 6.6, 0.16, 0.1, PALE, -0.25, true);
  archBand(b, f, m, cy, 3.35, 3.62, 0.24, PALE, 0, 16); archBand(b, f, m, cy, 4, 4.3, 0.18, RELIEF, 0, 16); for (const s of [-1, 1]) slab(b, f, m + s * 4.65, 17.8, 1.45, 0.3, 0.2, RELIEF, 0, true); slab(b, f, m, 21.4, 0.8, 0.95, 0.3, PALE);
  slab(b, f, m, 11, L - 0.1, 0.35, 0.26, PALE); slab(b, f, L / 2, 23.3, L, 0.4, 0.36, RELIEF); slab(b, f, L / 2, 25, L, 0.4, 0.1, PALE, 0, true);
  // toothed stones up the slopes, coping with two lumps a side, top stone and cross
  const slope = (y: number) => (m - 0.75) * (30.9 - y) / 5.6 + 0.75;
  for (const s of [-1, 1]) {
    for (const y of [25.6, 26.9, 28.2, 29.4]) { const e = slope(y), u = slope(y + 0.65); poly(b, f, m, y, s > 0 ? [[u - 0.95, 0], [e, 0], [u, 0.65], [u - 0.95, 0.65]] : [[-e, 0], [-u + 0.95, 0], [-u + 0.95, 0.65], [-u, 0.65]], 0.09, PALE); }
    const l = m - 0.75; put(b, f, new T.BoxGeometry(Math.hypot(l, 5.6) + 0.2, 0.24, 0.75).rotateZ(-s * Math.atan2(5.6, l)), m + s * (0.75 + l / 2), 28.2, -0.1, PALE);
    for (const y of [26.5, 28.7]) put(b, f, new T.DodecahedronGeometry(0.34), m + s * slope(y), y + 0.4, 0, RELIEF);
  }
  slab(b, f, m, 30.3, 1.7, 1, 0.45, PALE, -0.3); slab(b, f, m, 31.3, 2, 0.25, 0.6, PALE, -0.35); poly(b, f, m, 31.5, [[-0.8, 0], [0.8, 0], [0.3, 0.7], [-0.3, 0.7]], 0.5, RELIEF, -0.35);
  put(b, f, new T.IcosahedronGeometry(0.3, 1), m, 32.4, -0.1, PALE); { const [x, z] = [0.1, FRONT - 0.1]; cross(b, x, 32.6, z, 1); }
  slab(b, f, m, 23.8, 2.7, 1.5, 0.4, RELIEF); slab(b, f, m, 25.3, 3.1, 0.28, 0.6, PALE);
  slab(b, f, m, 25.55, 1.1, 2.6, 0.14, DARK); archBand(b, f, m, 28.1, 0.62, 0.95, 0.42, PALE, 0, 8); for (const s of [-1, 1]) slab(b, f, m + s * 0.8, 25.55, 0.34, 2.6, 0.4, PALE);
  put(b, f, new T.CylinderGeometry(0.26, 0.46, 1.9, 8), m, 26.5, 0.4, PALE); put(b, f, new T.SphereGeometry(0.21, 8, 6), m, 27.65, 0.42, PALE); put(b, f, new T.ConeGeometry(0.2, 0.5, 6), m, 28.05, 0.42, PALE); put(b, f, new T.CylinderGeometry(0.035, 0.035, 2.6, 4), m + 0.48, 26.9, 0.55, GILT);
}

/** Three-sided open porch: round arches on dark columns, carved parapet with a pediment and a stone cross. */
function porch(b: BuildingTools) {
  const plan: Pt[] = [[-5.25, 23.4], [-1.95, 25.6], [2.15, 25.6], [5.45, 23.6]], foot: Pt[] = [...plan, [5.45, FRONT - 0.1], [-5.25, FRONT - 0.1]], grow = (k: number): Pt[] => foot.map(([x, z], i) => i < 4 ? [x, z + k] : [x, z]);
  column(b, grow(0.75), 0, 0.3, PLINTH); column(b, grow(0.5), 0.3, 0.3, PLINTH); column(b, grow(0.25), 0.6, 0.3, PLINTH);
  column(b, grow(-0.15), 8.6, 0.25, LEAD);
  for (let k = 0; k < 3; k++) {
    const [a, c] = [plan[k], plan[k + 1]], F = skin([a[0], a[1]], [c[0], c[1]]), f = {...F.f, origin: a}, L = F.len, r = Math.min(1.45, L / 2 - 0.45), m = L / 2;
    const s: Pt[] = [[0, 8.7], [0, 6], ...Array.from({length: 13}, (_, i): Pt => [m - r * Math.cos(Math.PI * i / 12), 6 + r * Math.sin(Math.PI * i / 12)]), [L, 6], [L, 8.7]];
    const shape = new T.Shape(s.map(p => new T.Vector2(p[0], p[1])));
    put(b, f, new T.ExtrudeGeometry(shape, {depth: 0.5, bevelEnabled: false}), 0, 0, -0.5, RELIEF);
    archBand(b, f, m, 6, r, r + 0.36, 0.14, PALE, 0, 12); archBand(b, f, m, 6, r + 0.36, r + 0.5, 0.22, RELIEF, 0, 12);
    slab(b, f, m, 8.55, L + 0.2, 0.32, 0.4, PALE); slab(b, f, m, 8.87, L + 0.05, 0.62, 0.16, RELIEF, 0); for (let n = 0; n < Math.round(L / 0.55); n++) put(b, f, new T.OctahedronGeometry(0.17), 0.3 + n * 0.55, 9.18, 0.17, PALE);
    slab(b, f, m, 9.45, L + 0.2, 0.14, 0.3, PALE);
    if (k === 1) {
      const y = 8.95, w = 1.95; poly(b, f, m, y, [[-w, 0], [w, 0], ...Array.from({length: 9}, (_, i): Pt => [w * Math.cos(Math.PI * i / 8), 1.2 * Math.sin(Math.PI * i / 8)]).slice(1, 8)], 0.36, RELIEF, 0.05);
      for (let i = 0; i < 8; i++) { const p = (n: number): Pt => [w * Math.cos(Math.PI * n / 8), 1.2 * Math.sin(Math.PI * n / 8)], [u, v] = [p(i), p(i + 1)]; put(b, f, new T.BoxGeometry(Math.hypot(u[0] - v[0], u[1] - v[1]) + 0.08, 0.2, 0.6).rotateZ(Math.atan2(u[1] - v[1], u[0] - v[0])), m + (u[0] + v[0]) / 2, y + (u[1] + v[1]) / 2, 0.26, PALE); }
      for (const [dx, dy, q] of [[0, 0.5, 0.36], [-0.7, 0.35, 0.28], [0.7, 0.35, 0.28], [-1.25, 0.2, 0.18], [1.25, 0.2, 0.18]]) put(b, f, new T.IcosahedronGeometry(q, 0).scale(1, 1, 0.5), m + dx, y + dy, 0.42, PALE);
      slab(b, f, m, 10.05, 0.8, 0.5, 0.5, PALE, -0.05); slab(b, f, m, 10.5, 0.34, 1.6, 0.3, PALE, 0.05); slab(b, f, m, 11.25, 1.15, 0.34, 0.3, PALE, 0.05);
    }
  }
  for (const [x, z] of [[-4.95, 23.35], [-1.95, 25.3], [2.15, 25.3], [5.15, 23.55]]) { b.add(new T.CylinderGeometry(0.29, 0.31, 4.2, 10), PLINTH, x, 3.35, z); b.box(x, 0.9, z, 0.8, 0.4, 0.8, PALE); b.box(x, 5.4, z, 0.72, 0.35, 0.72, RELIEF); b.box(x, 5.72, z, 0.95, 0.3, 0.95, PALE); }
  // three doors under gilt half-rounds in the wall behind
  const F = skin([-5.3, FRONT - SKIN], [5.5, FRONT - SKIN]);
  for (const x of [-3.4, 0.1, 3.6]) {
    const t = F.at(x); slab(b, F.f, t, 0.9, 1.9, 3.7, 0.12, DOOR); for (const s of [-1, 1]) { for (const y of [1.1, 2.3, 3.5]) slab(b, F.f, t + s * 0.46, y, 0.7, 1, 0.17, DOOR); slab(b, F.f, t + s * 1.1, 0.9, 0.3, 3.9, 0.24, PALE); }
    slab(b, F.f, t, 0.95, 0.06, 3.6, 0.16, IRON); slab(b, F.f, t, 4.6, 2.6, 0.32, 0.28, PALE); poly(b, F.f, t, 5, Array.from({length: 9}, (_, i): Pt => [1.2 * Math.cos(Math.PI * i / 8), 1.2 * Math.sin(Math.PI * i / 8)]), 0.1, TILES); archBand(b, F.f, t, 5, 1.2, 1.45, 0.2, PALE, 0, 8);
  }
  // the parish flag, yellow and white, on a pole leaning out from the cross
  strut(b, [0.25, 9.9, 26.1], [-0.1, 21.4, 26.75], 0.055, SASH, 6);
  for (const s of [0, 1]) addPolys(b, {origin: [-0.12, 26.68], tangent: [-0.97, 0.24], n: [0.24, 0.97]}, [[0, 1], [1, 0]].slice(0, 2).map(([p, q]) => ({pts: (p ? [[0, 0], [1, 0], [1, 1], [0, 1]] : [[0, 1], [1, 1], [1, 0], [0, 0]]).map(([u, v]): [number, number, number] => [0.05 + (s + u) * 0.8, 18.3 + v * 2.7 - (s + u) * 0.55, (s + u) * 0.18 + q * 0.01])})), s ? SASH : 'gold');
}

/** Iron railing along the pavement. */
function railing(b: BuildingTools, x0: number, x1: number, z: number) {
  const f = {origin: [x0, z] as Pt, tangent: [1, 0] as Pt, n: [0, 1] as Pt}, L = x1 - x0;
  for (const y of [0.15, 1.05]) b.box((x0 + x1) / 2, y, z, L, 0.05, 0.05, IRON);
  const quads = Array.from({length: Math.floor(L / 0.24)}, (_, i) => { const t = 0.12 + i * 0.24, p: [number, number, number][] = [[t - 0.016, 0.1, 0], [t + 0.016, 0.1, 0], [t + 0.016, 1.3, 0], [t - 0.016, 1.3, 0]]; return [{pts: p}, {pts: [...p].reverse()}]; }).flat();
  addPolys(b, f, quads, IRON);
  for (let i = 0, n = Math.round(L / 2.4); i <= n; i++) b.box(x0 + L * i / n, 0, z, 0.09, 1.4, 0.09, IRON);
}

/** A saddle roof on an upright section, with its end walls. */
function saddle(b: BuildingTools, half: number, y0: number, y1: number, from: number, to: number, alongX = false) {
  const o = half + 0.35, k = (y1 - y0) / half, s = new T.Shape([[-o, y0 - 0.35 * k], [o, y0 - 0.35 * k], [0, y1]].map(p => new T.Vector2(p[0], p[1])));
  const g = new T.ExtrudeGeometry(s, {depth: to - from, bevelEnabled: false}).translate(0, 0, from);
  if (alongX) g.rotateY(Math.PI / 2);
  b.add(g, SLATE, 0, 0, alongX ? CROSSING[1] : 0);
}

function body(b: BuildingTools) {
  const i = SKIN, solid = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, c: Col = BRICK) => b.box((x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, c);
  solid(-NAVE + i, NAVE - i, 0, EAVES - 0.3, -18.8, FRONT - i); saddle(b, NAVE, EAVES, RIDGE, -18.8, FRONT - 0.42);
  solid(-11.4 + i, 11.4 - i, 0, EAVES - 0.1, -14.5, -2); saddle(b, 6.25, EAVES + 0.2, RIDGE - 0.05, -11.4 + 0.42, 11.4 - 0.42, true);
  crest(b, [0, RIDGE - 0.05, -0.4], [0, RIDGE - 0.05, FRONT - 1.6], 0.6);
  for (const s of [-1, 1]) {
    // aisles under a lean-to roof
    const w = (x: number) => s * x, F = s > 0 ? skin([11.4 - i, 20], [11.4 - i, -22], false, true) : skin([-11.4 + i, -22], [-11.4 + i, 17.8], true, false);
    solid(Math.min(w(6), w(11.4 - i)), Math.max(w(6), w(11.4 - i)), 0, 11.8, -21.7, s > 0 ? 20 : 17.7);
    cutWall(b, F, [[0, 0], [F.len, 0], [F.len, 11.9], [0, 11.9]], [], BRICK); slab(b, F.f, F.len / 2, 11.6, F.len, 0.35, 0.3, PALE);
    const g = new T.ExtrudeGeometry(new T.Shape([[5.9, 11.7], [11.65, 11.7], [11.65, 11.95], [5.9, 14.1]].map(p => new T.Vector2(w(p[0]), p[1]))), {depth: (s > 0 ? 20 : 17.7) + 21.6, bevelEnabled: false}); b.add(g, SLATE, 0, 0, -21.6);
    // clerestory of the nave
    const C = s > 0 ? skin([NAVE - i, 20], [NAVE - i, -2]) : skin([-NAVE + i, -2], [-NAVE + i, 17.8]), wins = [2.2, 7.4, 12.6].map(z => arched(C.at(z), 15.6, 2.5, 6.6)).sort((p, q) => p.t - q.t);
    cutWall(b, C, [[0, 13.7], [C.len, 13.7], [C.len, EAVES - 0.35], [0, EAVES - 0.35]], wins, BRICK); for (const x of wins) lights(b, C, x, 2); slab(b, C.f, C.len / 2, 23.4, C.len, 0.35, 0.2, PALE);
    // transept end, its gable standing over the roof edge
    const E = s > 0 ? skin([11.4 - i, -2 - i], [11.4 - i, -14.5 + i], true, true) : skin([-11.4 + i, -14.5 + i], [-11.4 + i, -2 - i], true, true), m = E.len / 2, big = arched(m, 14.4, 4.6, 9);
    cutWall(b, E, [[0, 11.9], [E.len, 11.9], [E.len, EAVES + 0.2], [m + 0.5, RIDGE + 0.35], [m - 0.5, RIDGE + 0.35], [0, EAVES + 0.2]], [big], BRICK); lights(b, E, big, 3); ringSlab(b, E.f, m, 26.6, 0.85, 1.2, 0.14, PALE); disc(b, E.f, m, 26.6, 0.86, 0.1, 'glass');
    for (const k of [-1, 1]) put(b, E.f, new T.BoxGeometry(Math.hypot(m - 0.5, 6.95), 0.24, 0.7).rotateZ(-k * Math.atan2(6.95, m - 0.5)), m + k * (0.5 + (m - 0.5) / 2), 28.1, -0.1, PALE);
    slab(b, E.f, m, RIDGE + 0.2, 1.4, 0.6, 0.6, PALE, -0.4); slab(b, E.f, m, 24.2, E.len, 0.35, 0.12, PALE, 0, true);
    // many-sided chapel beside the choir
    const chapel = octagon(2.45); column(b, chapel, 0, 10, BRICK, s * 8.95, -22); column(b, octagon(2.7), 9.8, 0.35, PALE, s * 8.95, -22); b.add(new T.ConeGeometry(2.95, 3.5, 8).rotateY(Math.PI / 8), SLATE, s * 8.95, 11.9, -22);
  }
}

/** Choir over the canal: five faces with tall three-light windows, two half-round stair turrets and a brick cross. */
function choir(b: BuildingTools) {
  const ring: Pt[] = [[6.35, -18.6], [4.95, -22.7], [1.9, -24.9], [-1.9, -24.9], [-5.1, -22.6], [-6.5, -18.6]], c: Pt = [0, -18.6];
  column(b, ring.map(([x, z]): Pt => [x * 0.925, c[1] + (z - c[1]) * 0.93]), 0, 23.5, BRICK);
  const v: number[] = [], wide = ring.map(([x, z]): Pt => [x * 1.05, c[1] + (z - c[1]) * 1.05]);
  for (let k = 0; k < 5; k++) {
    const [a, q] = [ring[k], ring[k + 1]], l = Math.hypot(q[0] - a[0], q[1] - a[1]), t: Pt = [(q[0] - a[0]) / l, (q[1] - a[1]) / l], F: FR = {f: {origin: a, tangent: t, n: [-t[1], t[0]]}, len: l}, sill = k % 4 ? 12.8 : 14.8, w = arched(l / 2, sill, 2.4, 21.5 - sill);
    cutWall(b, F, [[0, 0], [l, 0], [l, 23.6], [0, 23.6]], [w], BRICK); lights(b, F, w, 3);
    slab(b, F.f, l / 2, 22.6, l, 0.2, 0.12, PALE); slab(b, F.f, l / 2, 23.2, l + 0.3, 0.4, 0.3, RELIEF);
    for (const e of [0.38, l - 0.38]) slab(b, F.f, e, 0, 0.76, 22.4, 0.24, BRICK, 0, 'post');
    if (k === 2) { slab(b, F.f, l / 2, 6.3, 0.4, 2.6, 0.12, PALE); slab(b, F.f, l / 2, 7.7, 1.7, 0.4, 0.12, PALE); archBand(b, F.f, l / 2, 10.1, 1, 1.25, 0.14, PALE, 0, 8); }
    v.push(wide[k][0], 23.5, wide[k][1], wide[k + 1][0], 23.5, wide[k + 1][1], 0, 30.7, c[1]);
  }
  v.push(wide[5][0], 23.5, wide[5][1], wide[0][0], 23.5, wide[0][1], 0, 30.7, c[1]);
  for (const k of [[0, 5, 1], [1, 5, 4], [1, 4, 2], [2, 4, 3]]) for (const n of k) v.push(wide[n][0], 23.5, wide[n][1]);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); b.add(g, SLATE);
  for (const x of [3.55, -3.65]) { b.add(new T.CylinderGeometry(1.1, 1.1, 10.7, 12), BRICK, x, 5.35, -23.65); b.add(new T.CylinderGeometry(0.2, 1.3, 0.7, 12), LEAD, x, 11.05, -23.65); }
}

/** Crossing tower and dome. */
function dome(b: BuildingTools) {
  const [x, z] = CROSSING, r = 6.25;
  column(b, octagon(r - 0.33), 22, 17.8, BRICK, x, z);
  const o = octagon(r).map(([p, q]): Pt => [x + p, z + q]).reverse();
  for (let k = 0; k < 8; k++) {
    const a = o[k], c = o[(k + 1) % 8], l = Math.hypot(c[0] - a[0], c[1] - a[1]), t: Pt = [(c[0] - a[0]) / l, (c[1] - a[1]) / l], F: FR = {f: {origin: a, tangent: t, n: [-t[1], t[0]]}, len: l};
    const wins = [-1.25, 0, 1.25].map(d => arched(l / 2 + d, 33.9, 0.95, 4.3));
    cutWall(b, F, [[0, 23.5], [l, 23.5], [l, 39.7], [0, 39.7]], wins, BRICK);
    for (const w of wins) { archBand(b, F.f, w.t, w.top - 0.475, 0.475, 0.62, 0.16, PALE, 0, 6); slab(b, F.f, w.t, 35.6, 0.95, 0.1, 0.1, SASH, -0.25, true); }
    slab(b, F.f, l / 2, 33.4, l, 0.4, 0.24, PALE); slab(b, F.f, l / 2, 38.7, l + 0.1, 0.3, 0.16, PALE); slab(b, F.f, l / 2, 39.2, l + 0.4, 0.55, 0.5, RELIEF);
    for (const e of [0.27, l - 0.27]) slab(b, F.f, e, 31, 0.54, 7.8, 0.14, PALE, 0, 'post');
    // stone dormer in the foot of the dome
    const n = F.f.n, d = 5.95; b.box(x + n[0] * d, 40.7, z + n[1] * d, 1.5, 1.9, 1.3, PALE, Math.atan2(n[0], n[1])); b.box(x + n[0] * (d + 0.65), 41, z + n[1] * (d + 0.65), 0.75, 1.3, 0.12, DARK, Math.atan2(n[0], n[1]));
    b.add(new T.CylinderGeometry(0.85, 0.85, 1.4, 10, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), PALE, x + n[0] * d, 42.6, z + n[1] * d, Math.atan2(n[0], n[1]));
    const rib: Pt[] = [[6.62, 40.8], [6.55, 42.6], [5.7, 45.9], [3.95, 48.1], [2.05, 49.9]], q = Math.atan2(n[1], n[0]) + Math.PI / 8;
    for (let i = 0; i < 4; i++) strut(b, [x + rib[i][0] * Math.cos(q), rib[i][1], z + rib[i][0] * Math.sin(q)], [x + rib[i + 1][0] * Math.cos(q), rib[i + 1][1], z + rib[i + 1][0] * Math.sin(q)], 0.13, LEAD, 5);
  }
  lathe(b, x, z, [[6.9, 39.7], [6.9, 40.2], [6.6, 40.6]], LEAD, 24); lathe(b, x, z, [[6.6, 40.6], [6.5, 42.6], [6.2, 44.4], [5.6, 45.9], [4.8, 47.2], [3.85, 48.1]], SLATE, 24); lathe(b, x, z, [[3.9, 48.05], [3, 48.9], [2.1, 49.7], [1.95, 50.3], [0, 50.3]], LEAD, 24);
  // lantern
  column(b, octagon(1), 50.2, 2.6, DARK, x, z); for (let k = 0; k < 8; k++) { const a = Math.PI / 8 + k * Math.PI / 4; b.box(x + 1.45 * Math.cos(a), 50.3, z + 1.45 * Math.sin(a), 0.3, 2.5, 0.3, PALE, -a); }
  column(b, octagon(1.75), 52.7, 0.4, PALE, x, z); lathe(b, x, z, [[1.75, 53.1], [1.35, 53.6], [0.6, 54.2], [0.25, 55], [0.22, 55.2]], LEAD, 12); b.add(new T.IcosahedronGeometry(0.45, 1), GILT, x, 55.5, z); cross(b, x, 55.9, z, 2.9);
}

export function buildSintNicolaas(_w: number, _d: number, b: BuildingTools) {
  body(b); choir(b); dome(b); middle(b); porch(b); tower(b, -8.3, 23.7); tower(b, 8.5, 26.1); railing(b, -11.3, 5.3, 26.75);
}
