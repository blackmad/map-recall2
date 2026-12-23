import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {gothicWall as pierced, type GothicWindow} from './gothic-wall';
import {addPolys, type Col, type FR} from './modern-front-kit';
import {put, type Frame} from './nearbar-kit';

/**
 * Wall parts for large brick-and-stone monuments, first written for the Rijksmuseum (22 December 2026) and shared with the Concertgebouw:
 * one brick skin per front with its windows cut through, and on it the pale bands, stone-framed windows, quoins, tile pictures, dormers
 * and eaves on corbels, at few enough triangles for a building a hundred metres long. Sizes come from the builder that calls a part.
 */
export type Pt = [number, number];
/** Skins stand this far in front of the mapped wall, so a window can be cut 25 cm deep and still keep clear of it. */
export const SKIN = 0.35;
export const BRICK: Col = 'brick', PALE: Col = 'stone', RELIEF: Col = 'sandstone', PLINTH: Col = 'concrete', SLATE: Col = 'slate', IRON: Col = 'paintBlack', TILES: Col = 'ochre', TILE_DARK: Col = 'bronze', DOOR: Col = 'red', LIGHT: Col = 'canopyGlass';

/** The skin's frame between two plan points, left to right as the viewer sees them. A free corner (`c0`, `c1`) runs on to meet the next skin. */
export function skin(a: Pt, c: Pt, c0 = false, c1 = false): FR & {at: (v: number) => number} {
  const l = Math.hypot(c[0] - a[0], c[1] - a[1]), t: Pt = [(c[0] - a[0]) / l, (c[1] - a[1]) / l], n: Pt = [-t[1], t[0]], e0 = c0 ? SKIN : 0, e1 = c1 ? SKIN : 0;
  const origin: Pt = [a[0] - t[0] * e0 + n[0] * SKIN, a[1] - t[1] * e0 + n[1] * SKIN], k = Math.abs(t[0]) > 0.7 ? 0 : 1;
  return {f: {origin, tangent: t, n}, len: l + e0 + e1, at: v => (v - origin[k]) / t[k]};
}

// These lie on a wall, so none has a back: a third fewer triangles on a building with two thousand of them.
/** Box on a wall, centred at t with its foot at y, from `out` to `out + d`; `flat` leaves out the ends as well, 'post' its top and bottom, 'left' and 'right' all but that end. */
export function slab(b: BuildingTools, f: Frame, t: number, y: number, w: number, h: number, d: number, c: Col, out = 0, flat: boolean | 'post' | 'left' | 'right' = false) {
  const g = new T.BoxGeometry(w, h, d).translate(0, h / 2, d / 2), all = g.getIndex()!.array as ArrayLike<number>, keep: number[] = [];
  // BoxGeometry's faces in order: +x, -x, +y, -y, +z, -z
  // nobody sees the top of anything above eye level, unless it is long enough for the model check to call its bare edge a hole
  const long = w > 7 || h > 9 || w + h > 12, faces = flat === 'post' ? [0, 1, 4] : flat === 'right' ? [0, 4] : flat === 'left' ? [1, 4] : flat ? [2, 3, 4] : [0, 1, 2, 3, 4];
  for (const k of long ? [...faces, 5] : y > 4 ? faces.filter(x => x !== 2) : faces) for (let i = 0; i < 6; i++) keep.push(all[k * 6 + i]);
  put(b, f, g.setIndex(keep), t, y, out, c);
}
/** Flat shape on a wall (counter-clockwise from outside) with its sides. */
export function poly(b: BuildingTools, f: Frame, t: number, y: number, pts: Pt[], d: number, c: Col, out = 0) {
  const v: number[] = [], flat = pts.map(p => new T.Vector2(p[0], p[1]));
  for (const tri of T.ShapeUtils.triangulateShape(flat, [])) for (const i of tri) v.push(pts[i][0], pts[i][1], d);
  const g0 = v.length;
  for (let i = 0; i < g0; i += 9) if ((v[i + 3] - v[i]) * (v[i + 7] - v[i + 1]) - (v[i + 4] - v[i + 1]) * (v[i + 6] - v[i]) < 0) { const [x, q] = [v[i + 3], v[i + 4]]; v[i + 3] = v[i + 6]; v[i + 4] = v[i + 7]; v[i + 6] = x; v[i + 7] = q; }
  const s = T.ShapeUtils.area(flat) > 0 ? 1 : -1;
  pts.forEach((p, i) => { const q = pts[(i + s + pts.length) % pts.length]; v.push(p[0], p[1], 0, q[0], q[1], 0, q[0], q[1], d, p[0], p[1], 0, q[0], q[1], d, p[0], p[1], d); });
  // a large one has its back after all: the model check takes a long bare edge for a hole
  if (Math.abs(T.ShapeUtils.area(flat)) > 25 || pts.length > 40) for (let i = 0; i < g0; i += 9) for (const k of [0, 6, 3]) v.push(v[i + k], v[i + k + 1], 0);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals();
  put(b, f, g, t, y, out, c);
}
/** A half-round band of `n` straight pieces between two radii, with its outer edge. */
export function archBand(b: BuildingTools, f: Frame, t: number, y: number, r0: number, r1: number, d: number, c: Col, out = 0, n = 8) {
  const p = (r: number, i: number, o: number): [number, number, number] => [t + r * Math.cos(Math.PI * i / n), y + r * Math.sin(Math.PI * i / n), out + o];
  addPolys(b, f, Array.from({length: n}, (_, i) => [{pts: [p(r0, i, d), p(r1, i, d), p(r1, i + 1, d), p(r0, i + 1, d)]}, {pts: [p(r1, i, 0), p(r1, i + 1, 0), p(r1, i + 1, d), p(r1, i, d)]}]).flat(), c);
}
export function disc(b: BuildingTools, f: Frame, t: number, y: number, r: number, d: number, c: Col, out = 0, n = 14) {
  poly(b, f, t, y, Array.from({length: n}, (_, i): Pt => [r * Math.cos(2 * Math.PI * i / n), r * Math.sin(2 * Math.PI * i / n)]), d, c, out);
}
/** A flat ring with its inner and outer edge. */
export function ringSlab(b: BuildingTools, f: Frame, t: number, y: number, r0: number, r1: number, d: number, c: Col, out = 0, n = 14) {
  const at = (r: number, i: number, o: number): [number, number, number] => [t + r * Math.cos(2 * Math.PI * i / n), y + r * Math.sin(2 * Math.PI * i / n), out + o];
  addPolys(b, f, Array.from({length: n}, (_, i) => [
    {pts: [at(r0, i, d), at(r1, i, d), at(r1, i + 1, d), at(r0, i + 1, d)]}, {pts: [at(r1, i, 0), at(r1, i + 1, 0), at(r1, i + 1, d), at(r1, i, d)]}, {pts: [at(r0, i + 1, 0), at(r0, i, 0), at(r0, i, d), at(r0, i + 1, d)]},
  ]).flat(), c);
}

type Bay = {t: number; w: number; y: number; top: number};
/** A brick skin with its windows cut through. */
export const cutWall = (b: BuildingTools, F: FR, pts: Pt[], wins: GothicWindow[], c: Col) => pierced(b, F, pts, wins, c, SKIN - 0.03);
/** A plain rectangle cut out of the wall. */
export const hole = (t: number, y: number, w: number, h: number, o: Partial<GothicWindow> = {}): GothicWindow => ({t, w, y, top: y + h, arch: 0, depth: 0.25, back: 'glass', tracery: false, surround: false, ...o});
export const arched = (t: number, y: number, w: number, h: number, o: Partial<GothicWindow> = {}): GothicWindow => ({...hole(t, y, w, h, o), arch: 0.5});

/** A flat bar in front of the glass. */
const bar = (b: BuildingTools, F: FR, t: number, y: number, w: number, h: number, c: Col, proud = 0.12) => {
  const o = -0.25 + proud;
  addPolys(b, F.f, [{pts: [[t - w / 2, y, o], [t + w / 2, y, o], [t + w / 2, y + h, o], [t - w / 2, y + h, o]]}], c);
};

/** A stone cross in a window, thin sash bars and a stone frame round it. */
export function cross(b: BuildingTools, F: FR, w: GothicWindow, o: {transom?: number; lights?: number; frame?: number} = {}) {
  const h = w.top - w.y, n = o.lights ?? 2, fr = o.frame ?? 0.24, ty = w.y + h * (o.transom ?? 0.55);
  for (let i = 1; i < n; i++) slab(b, F.f, w.t - w.w / 2 + w.w * i / n, w.y, 0.2, h, 0.19, RELIEF, -0.25, 'post');
  if (o.transom !== 0) slab(b, F.f, w.t, ty - 0.1, w.w, 0.2, 0.16, RELIEF, -0.25, true);
  if (h > 3) for (let i = 0; i < n; i++) {
    const c = w.t - w.w / 2 + w.w * (i + 0.5) / n;
    bar(b, F, c, w.y, 0.05, h, PALE, 0.09);
  }
  if (h > 3) for (const y of [w.y + (ty - w.y) / 2, ty + (w.top - ty) / 2]) bar(b, F, w.t, y, w.w, 0.05, PALE, 0.09);
  if (fr) {
    for (const s of [-1, 1]) slab(b, F.f, w.t + s * (w.w + fr) / 2, w.y, fr, h, 0.1, RELIEF, 0, s > 0 ? 'right' : 'left');
    slab(b, F.f, w.t, w.y - 0.2, w.w + 2 * fr + 0.1, 0.2, 0.2, PALE, 0, true);
    slab(b, F.f, w.t, w.top, w.w + 2 * fr, 0.24, 0.12, RELIEF, 0, true);
  }
}

/** Half-round field with carving, its foot at `y`. */
export function tympanum(b: BuildingTools, F: FR, t: number, y: number, r: number) {
  const q = r - 0.2, n = 6;
  addPolys(b, F.f, [{pts: Array.from({length: n + 1}, (_, i): [number, number, number] => [t + q * Math.cos(Math.PI * i / n), y + q * Math.sin(Math.PI * i / n), 0.09])}], RELIEF);
  archBand(b, F.f, t, y, r - 0.26, r, 0.2, PALE, 0, 6);
  slab(b, F.f, t, y - 0.14, 2 * r, 0.16, 0.16, PALE, 0, true);
  for (const [dx, dy, k] of [[-0.32, 0.32, 0.3], [0.32, 0.32, 0.3]] as const) put(b, F.f, new T.ConeGeometry(k * r, 0.18, 5, 1, true).rotateX(Math.PI / 2).scale(1, 1.25, 1), t + dx * r, y + dy * r, 0.18, RELIEF);
}

/** Pale bands across a wall, left out where a window or its carving stands. */
export function bands(b: BuildingTools, F: FR, ys: number[], cuts: Bay[], o: {h?: number; c?: Col; t0?: number; t1?: number; d?: number} = {}) {
  const h = o.h ?? 0.24, t1 = o.t1 ?? F.len;
  for (const y of ys) {
    let t = o.t0 ?? 0;
    const near = cuts.filter(c => y + h > c.y && y < c.top).sort((p, q) => p.t - q.t).map((c): Pt => [c.t - c.w / 2, c.t + c.w / 2]);
    for (const [p, q] of [...near, [t1, t1] as Pt]) { if (p - t > 0.12) slab(b, F.f, (t + p) / 2, y, p - t, h, o.d ?? 0.05, o.c ?? PALE, 0, (o.d ?? 0.05) < 0.1); t = Math.max(t, q); }
  }
}

/** Corner stones: a strip whose edge goes in and out. `dir` 1 at the left end of a front, -1 at the right end. */
export function quoin(b: BuildingTools, F: FR, dir: 1 | -1, y0: number, y1: number, o: {w?: number; at?: number} = {}) {
  const w = o.w ?? 0.55, e = o.at ?? (dir > 0 ? 0 : F.len), n = Math.max(1, Math.round((y1 - y0) / 1.7)), s = (y1 - y0) / n;
  slab(b, F.f, e + dir * w / 2, y0, w, y1 - y0, 0.21, PALE, 0, 'post');
  for (let i = 0; i < n; i++) slab(b, F.f, e + dir * (w + 0.35) / 2, y0 + i * s, w + 0.35, s / 2, 0.3, PALE, 0, true);
}

/** Eaves: a pale moulding on corbels under a wide gutter. */
export function eaves(b: BuildingTools, F: FR, y: number, t0 = 0, t1 = F.len) {
  const m = (t0 + t1) / 2, w = t1 - t0, n = Math.max(2, Math.round(w / 2.3));
  slab(b, F.f, m, y - 0.95, w, 0.24, 0.12, RELIEF);
  for (let i = 0; i < n; i++) slab(b, F.f, t0 + w * (i + 0.5) / n, y - 0.6, 0.42, 0.42, 0.42, RELIEF);
  slab(b, F.f, m, y - 0.2, w + 0.3, 0.32, 0.62, PALE);
}

/** A frieze of small round arches under the eaves of a tower. */
export function archedFrieze(b: BuildingTools, F: FR, y: number, n: number) {
  const step = F.len / n, r = step * 0.34, pts: Pt[] = [[0, y + 1], [0, y]];
  for (let i = 0; i < n; i++) { const c = step * (i + 0.5); for (let k = 0; k <= 3; k++) pts.push([c - r * Math.cos(Math.PI * k / 3), y + 1.4 * r * Math.sin(Math.PI * k / 3)]); }
  pts.push([F.len, y], [F.len, y + 1]);
  poly(b, F.f, 0, 0, pts.reverse(), 0.16, RELIEF);
}

/** A row of carved figures in a shallow framed field. */
export function relief(b: BuildingTools, F: FR, t: number, y: number, w: number, h: number, n: number, o: {field?: Col; frame?: Col} = {}) {
  slab(b, F.f, t, y, w, h, 0.1, o.frame ?? PALE);
  slab(b, F.f, t, y + 0.12, w - 0.24, h - 0.24, 0.19, o.field ?? RELIEF);
  for (let i = 0; i < n; i++) {
    const c = t - w / 2 + 0.12 + (w - 0.24) * (i + 0.5) / n, s = h * (0.6 + 0.06 * (i % 3)), r = Math.min(0.24, (w - 0.24) / n * 0.38);
    put(b, F.f, new T.CylinderGeometry(r * 0.6, r, s * 0.8, 5, 1, true).scale(1, 1, 0.6), c, y + 0.14 + s * 0.4, 0.2, RELIEF);
    put(b, F.f, new T.OctahedronGeometry(Math.min(0.17, r * 0.8)), c + (i % 2 ? 0.03 : -0.03), y + 0.14 + s * 0.9, 0.22, RELIEF);
  }
}

/** One of the large tile pictures: a framed field with a row of pointed niches in paler and darker tiles. */
export function tilePicture(b: BuildingTools, F: FR, t: number, y: number, w: number, h: number, n = 5) {
  slab(b, F.f, t, y, w, h, 0.09, RELIEF);
  slab(b, F.f, t, y + 0.22, w - 0.44, h - 0.44, 0.18, TILES);
  const step = (w - 0.9) / n;
  for (let i = 0; i < n; i++) {
    const c = t - w / 2 + 0.45 + step * (i + 0.5), big = i % 2 === 1, r = step * (big ? 0.42 : 0.34), top = h * (big ? 0.55 : 0.42);
    poly(b, F.f, c, y + 0.45, [[-r, 0], [r, 0], [r, top], [r * 0.6, top + r * 0.7], [0, top + r * 1.15], [-r * 0.6, top + r * 0.7], [-r, top]], 0.28, big ? RELIEF : TILE_DARK);
    put(b, F.f, new T.CylinderGeometry(r * 0.28, r * 0.42, top * 0.62, 4, 1, true).scale(1, 1, 0.4), c, y + 0.5 + top * 0.31, 0.3, big ? TILE_DARK : PALE);
  }
}

/** A roof dormer with a pointed stone front standing on the eaves, `deep` metres to where the slates swallow it. */
export function dormer(b: BuildingTools, F: FR, t: number, y: number, o: {w?: number; wall?: number; rise?: number; deep?: number; lights?: number; sill?: number} = {}) {
  const sill = o.sill ?? 0.6, w = o.w ?? 2.5, wall = o.wall ?? 2.9, rise = o.rise ?? 2.5, deep = o.deep ?? 3, h = w / 2, back = -0.3;
  const g: FR = {f: {origin: [F.f.origin[0] + F.f.tangent[0] * (t - h) + F.f.n[0] * 0.05, F.f.origin[1] + F.f.tangent[1] * (t - h) + F.f.n[1] * 0.05], tangent: F.f.tangent, n: F.f.n}, len: w};
  const win = hole(h, y + sill, w - 1.05, wall - 0.4 - sill, {depth: 0.2});
  cutWall(b, g, [[0, y], [w, y], [w, y + wall], [h, y + wall + rise], [0, y + wall]], [win], RELIEF);
  cross(b, g, win, {lights: o.lights ?? 2, transom: 0.5, frame: 0});
  poly(b, g.f, h, y + wall - 0.1, Array.from({length: 7}, (_, i): Pt => [(h - 0.45) * Math.cos(Math.PI * i / 6), (h - 0.45) * Math.sin(Math.PI * i / 6)]), 0.12, PALE);
  // sloping stone copings, a finial
  for (const s of [-1, 1]) put(b, g.f, new T.BoxGeometry(Math.hypot(h, rise) + 0.2, 0.22, 0.5).rotateZ(-s * Math.atan2(rise, h)), h + s * h / 2, y + wall + rise / 2 + 0.1, -0.05, PALE);
  slab(b, g.f, h, y + wall + rise, 0.22, 0.75, 0.22, PALE, -0.15);
  // brick cheeks and a small saddle roof running back into the slates
  for (const s of [-1, 1]) slab(b, g.f, h + s * (h - 0.09), y, 0.18, wall, deep, BRICK, back - deep);
  addPolys(b, g.f, [
    {pts: [[-0.08, y + wall - 0.08, back - deep], [-0.08, y + wall - 0.08, back], [h, y + wall + rise - 0.1, back], [h, y + wall + rise - 0.1, back - deep]]},
    {pts: [[w + 0.08, y + wall - 0.08, back], [w + 0.08, y + wall - 0.08, back - deep], [h, y + wall + rise - 0.1, back - deep], [h, y + wall + rise - 0.1, back]]},
  ], SLATE);
}

/** Iron cresting along a ridge between two points: a rail with spikes, seen from both sides. */
export function crest(b: BuildingTools, a: [number, number, number], c: [number, number, number], h = 0.7) {
  const l = Math.hypot(c[0] - a[0], c[2] - a[2]), t: Pt = [(c[0] - a[0]) / l, (c[2] - a[2]) / l], f = {origin: [a[0], a[2]] as Pt, tangent: t, n: [-t[1], t[0]] as Pt}, n = Math.max(2, Math.round(l / 1.3));
  slab(b, f, l / 2, a[1], l, 0.16, 0.14, PALE, -0.07);
  slab(b, f, l / 2, a[1] + h * 0.55, l, 0.07, 0.06, IRON, -0.03);
  for (let i = 0; i <= n; i++) {
    const p = l * i / n, q: [number, number, number][] = [[p - 0.11, a[1], 0], [p + 0.11, a[1], 0], [p, a[1] + h, 0]];
    addPolys(b, f, [{pts: q}, {pts: [...q].reverse()}], IRON);
  }
}

/** The four sides of a roof between two rectangles centred on a point. */
export function frustum(b: BuildingTools, cx: number, cz: number, lo: [number, number, number], hi: [number, number, number], c: Col = SLATE) {
  const ring = ([hx, hz, y]: [number, number, number]) => [[cx - hx, y, cz + hz], [cx + hx, y, cz + hz], [cx + hx, y, cz - hz], [cx - hx, y, cz - hz]], p = ring(lo), q = ring(hi), v: number[] = [];
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; v.push(...p[i], ...p[j], ...q[j], ...p[i], ...q[j], ...q[i]); }
  v.push(...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); b.add(g, c);
}

/** A slim finial: pole, ball and a small vane. */
export function finial(b: BuildingTools, x: number, y: number, z: number, h: number, vane: Col = 'gold') {
  b.add(new T.CylinderGeometry(0.05, 0.12, h, 5, 1, true), IRON, x, y + h / 2, z);
  b.add(new T.IcosahedronGeometry(0.26, 0), vane, x, y + h * 0.45, z);
  b.add(new T.ConeGeometry(0.16, 0.5, 5), vane, x, y + h + 0.1, z);
}

/** The great round-headed tracery window: four lights in pairs under two half-rounds, a circle in each and a large one on top. */
export function greatWindow(b: BuildingTools, F: FR, w: GothicWindow) {
  const r = w.w / 2, ys = w.top - r, D = -0.25, ring = (t: number, y: number, r0: number, r1: number, d: number) => ringSlab(b, F.f, t, y, r0, r1, d, RELIEF, D, 14);
  for (const [dx, wd, d] of [[0, 0.3, 0.2], [-r / 2, 0.2, 0.16], [r / 2, 0.2, 0.16]] as const) slab(b, F.f, w.t + dx, w.y, wd, ys - w.y + (dx ? 0 : 0.4), d, RELIEF, D);
  for (let y = w.y + 1.35; y < ys - 0.3; y += 1.35) bar(b, F, w.t, y, w.w, 0.07, IRON, 0.09);
  slab(b, F.f, w.t, w.y + (ys - w.y) * 0.4, w.w, 0.2, 0.14, RELIEF, D);
  const half = (t: number, R: number, y: number, th: number, d: number) => archBand(b, F.f, t, y, R - th, R, d, RELIEF, D, 7);
  for (const s of [-1, 1]) {
    half(w.t + s * r / 2, r / 2 + 0.08, ys, 0.24, 0.18);
    for (const k of [-1, 1]) half(w.t + s * r / 2 + k * r / 4, r / 4 + 0.05, ys - r * 0.32, 0.14, 0.14);
    ring(w.t + s * r / 2, ys + r * 0.13, r * 0.17, r * 0.17 + 0.16, 0.15);
  }
  ring(w.t, ys + r * 0.66, r * 0.27, r * 0.27 + 0.2, 0.17);
  // the carved half-round frame on the wall and its stone jambs
  archBand(b, F.f, w.t, ys, r, r + 0.5, 0.2, PALE, 0, 14);
  archBand(b, F.f, w.t, ys, r + 0.5, r + 0.72, 0.3, RELIEF, 0, 14);
  for (const s of [-1, 1]) slab(b, F.f, w.t + s * (r + 0.24), w.y, 0.48, ys - w.y, 0.12, PALE);
  slab(b, F.f, w.t, w.y - 0.25, w.w + 1.3, 0.25, 0.28, PALE);
}

/** Carved dial or medallion. */
export const medallion = (b: BuildingTools, F: FR, t: number, y: number, r: number, c: Col = RELIEF) => { disc(b, F.f, t, y, r, 0.12, c); ringSlab(b, F.f, t, y, r, r + 0.22, 0.2, PALE, 0, 10); };
/** Builder tools for a building drawn along its own axes: everything added is turned by `turn` radians into the model's. Lettering falls back on solid strokes. */
export function turnedTools(b: BuildingTools, turn: number): BuildingTools {
  const add: BuildingTools['add'] = (g, c, x = 0, y = 0, z = 0, angle = 0) => {
    if (angle) g.rotateY(angle);
    g.translate(x, y, z).rotateY(turn);
    // whole tenths of a millimetre, so parts that share an edge before the turn still share it after
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) p.setXYZ(i, Math.round(p.getX(i) * 1e4) / 1e4, Math.round(p.getY(i) * 1e4) / 1e4, Math.round(p.getZ(i) * 1e4) / 1e4);
    b.add(g, c);
  };
  return {...b, sign: undefined as never, add, box: (x, y, z, w, h, d, c, angle = 0) => add(new T.BoxGeometry(w, h, d), c, x, y + h / 2, z, angle)};
}

/** A solid with a level polygon as its plan. */
export function column(b: BuildingTools, plan: Pt[], y: number, h: number, c: Col, x = 0, z = 0) {
  const s = new T.Shape(plan.map(p => new T.Vector2(p[0], -p[1])));
  b.add(new T.ExtrudeGeometry(s, {depth: h, bevelEnabled: false}).rotateX(-Math.PI / 2), c, x, y, z);
}
export {put};
