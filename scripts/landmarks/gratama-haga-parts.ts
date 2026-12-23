import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {planarPolygon, type Surface} from './worship-shell';
import {Front, rect, roof, type Col, type Hole, type P2} from './masonry-front-kit';

/**
 * Parts of J. Gratama's H.A.G.A. complex (1925) that return on every block: white sashes, red doors, stair lights on their red fluted
 * strip, attic hatches, the inner streets' entrances, mitred cornices and copings. Drawn on `Front` walls; sizes read from Gemeente
 * Amsterdam panoramas (CC BY 4.0) rectified onto the BAG outline. The first set was made for sportstraat-gratama-oost.
 */
export type P3 = [number, number, number];
export const C = {brick: 'brick', black: 'greyBrick', purple: 'pink', yellow: 'ochre', white: 'stone', frame: 'frame', door: 'bronze', red: 'gold', tile: 'red', flat: 'slate', grey: 'concrete', dark: 'dark', awning: 'green', wood: 'blue'} as const satisfies Record<string, Col>;

/** Distance in plan from a surface point to the line a-q. */
export function off(p: number[], a: P2, q: P2) {
  const dx = q[0] - a[0], dz = q[1] - a[1], k = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[2] - a[1]) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(p[0] - a[0] - k * dx, p[2] - a[1] - k * dz);
}

export type Sash = 'two' | 'main' | 'slats' | 'small' | 'tall';
/** A white wooden window in its opening: `main` has narrow side lights, `slats` the leaded bars, `tall` one light with cross bars. */
export function sash(f: Front, h: Hole, kind: Sash, sill = true, o = 0) {
  const d = 0.15, a = h.t - h.w / 2, c = h.t + h.w / 2, z = o - d + 0.065, H = h.y1 - h.y0, head = h.y1 - H * 0.25;
  const v = (t: number, w: number) => f.patch(t - w / 2, t + w / 2, h.y0 + 0.08, h.y1 - 0.08, z + 0.005, C.frame), l = (y: number, w = 0.05) => f.patch(a + 0.08, c - 0.08, y - w / 2, y + w / 2, z + 0.01, C.frame);
  f.glaze(h, {frame: C.frame, depth: d, lights: 1, bar: kind === 'small' || kind === 'tall' ? 0.08 : 0.115}, o);
  if (kind === 'two') { v(h.t, 0.12); l(head, 0.07); }
  if (kind === 'main') { v(h.t, 0.11); for (const s of [-1, 1]) v(h.t + s * h.w * 0.32, 0.13); l(head, 0.07); }
  if (kind === 'slats') { v(h.t, 0.12); for (let k = 1; k < 5; k++) l(h.y0 + H * k / 5, 0.035); }
  if (kind === 'small') { v(h.t, 0.05); for (let k = 1; k < 3; k++) l(h.y0 + H * k / 3, 0.045); }
  if (kind === 'tall') for (let k = 1; k < 5; k++) l(h.y0 + H * k / 5, 0.04);
  if (sill) f.box(a - 0.06, c + 0.06, h.y0 - 0.1, h.y0, o, o + 0.1, C.black);
}
/** The four upright red bricks over a window. */
export const teeth = (f: Front, t: number, y: number) => { for (let k = 0; k < 4; k++) f.patch(t - 0.24 + k * 0.14, t - 0.18 + k * 0.14, y + 0.14, y + 0.34, 0.05, C.red); };
/** A red panelled door with its three small lights, in a white frame. */
export function door(f: Front, h: Hole) {
  const d = 0.22, a = h.t - h.w / 2, c = h.t + h.w / 2;
  f.face(rect(a, c, h.y0, h.y1), [], -d, C.door); f.surround(h, C.white, 0.1, 0.05);
  for (const s of [-1, 0, 1]) f.box(h.t + s * h.w * 0.27 - 0.1, h.t + s * h.w * 0.27 + 0.1, h.y1 - 0.75, h.y1 - 0.2, -d, -d + 0.05, 'glass');
  for (const s of [-1, 1]) f.box(h.t + s * h.w * 0.17 - 0.03, h.t + s * h.w * 0.17 + 0.03, h.y0 + 0.2, h.y1 - 0.85, -d, -d + 0.06, C.red);
}
/** A stair light standing on a wall or strip at depth `o`, in a red frame unless said. */
export function stairLight(f: Front, t: number, y0: number, y1: number, o: number, w = 0.62, edge: Col = C.red) {
  const r = rect(t - w / 2, t + w / 2, y0, y1), n = rect(t - w / 2 + 0.09, t + w / 2 - 0.09, y0 + 0.09, y1 - 0.09);
  f.slab(r, o, o + 0.13, edge, [n]); f.patch(n[0][0], n[1][0], n[0][1], n[2][1], o + 0.06, 'glass');
  f.box(t - 0.03, t + 0.03, y0 + 0.09, y1 - 0.09, o + 0.06, o + 0.1, C.frame); for (let k = 1; k < 3; k++) { const y = y0 + (y1 - y0) * k / 3; f.box(n[0][0], n[1][0], y - 0.025, y + 0.025, o + 0.06, o + 0.105, C.frame); }
}
/** The fluted timber strip that ties the stair lights together. */
export function flutes(f: Front, t: number, y0: number, y1: number, o: number, w = 0.62) {
  f.box(t - w / 2, t + w / 2, y0, y1, o, o + 0.06, C.wood); for (const s of [-1, 0, 1]) f.patch(t + s * w * 0.27 - 0.025, t + s * w * 0.27 + 0.025, y0, y1, o + 0.1, C.red);
}
/** White attic hatch with its dark diamond, `w` wide and `h` high. */
export function hatch(f: Front, t: number, y0: number, w = 0.82, h = w, o = 0) {
  f.box(t - w / 2, t + w / 2, y0, y0 + h, o, o + 0.07, C.white); const y = y0 + h / 2, r = w * 0.26, q = h * 0.28;
  f.slab([[t, y - q], [t + r, y], [t, y + q], [t - r, y]], o + 0.07, o + 0.12, C.black); f.patch(t - r, t + r, y - 0.025, y + 0.025, o + 0.17, C.white); f.patch(t - 0.025, t + 0.025, y - q, y + q, o + 0.175, C.white);
}
export const pipe = (f: Front, t: number, top: number, y0 = 0) => f.box(t - 0.055, t + 0.055, y0, top, 0.05, 0.16, C.grey);

/** Points of a plan line moved `o` out (to the right hand of a viewer walking it: the side `Front` faces), mitred at its bends. */
export function mitre(line: P2[], o: number): P2[] {
  const n = line.slice(1).map((q, i): P2 => { const p = line[i], L = Math.hypot(q[0] - p[0], q[1] - p[1]); return [-(q[1] - p[1]) / L, (q[0] - p[0]) / L]; });
  return line.map((p, i) => { const a = n[Math.max(0, i - 1)], b = n[Math.min(n.length - 1, i)], k = o / (1 + a[0] * b[0] + a[1] * b[1]); return [p[0] + (a[0] + b[0]) * k, p[1] + (a[1] + b[1]) * k]; });
}
const sheet = (b: BuildingTools, p: P3[], c: Col) => { const f: P3[] = []; for (let i = 1; i + 1 < p.length; i++) f.push(p[0], p[i], p[i + 1]); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(f.flat(), 3)); g.computeVertexNormals(); b.add(g, c); };
/** A square moulding along a bent plan line from depth o0 to o1, mitred, with its ends closed; `face` false leaves the front out. */
export function moulding(b: BuildingTools, line: P2[], y0: number, y1: number, o0: number, o1: number, c: Col, back = false) {
  const i = mitre(line, o0), e = mitre(line, o1), at = (p: P2, y: number): P3 => [p[0], y, p[1]];
  for (let k = 1; k < line.length; k++) {
    const [p, q, u, v] = [e[k - 1], e[k], i[k - 1], i[k]];
    sheet(b, [at(p, y0), at(q, y0), at(q, y1), at(p, y1)], c); sheet(b, [at(p, y1), at(q, y1), at(v, y1), at(u, y1)], c); sheet(b, [at(u, y0), at(v, y0), at(q, y0), at(p, y0)], c);
    if (back) sheet(b, [at(v, y0), at(u, y0), at(u, y1), at(v, y1)], c);
  }
  const z = line.length - 1; sheet(b, [at(i[0], y0), at(e[0], y0), at(e[0], y1), at(i[0], y1)], c); sheet(b, [at(e[z], y0), at(i[z], y0), at(i[z], y1), at(e[z], y1)], c);
}
/** A level sheet over a ground outline. */
export function deck(b: BuildingTools, ring: P2[], y: number, c: Col, up = true) {
  const area = ring.reduce((s, p, i) => { const q = ring[(i + 1) % ring.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), r = (area < 0) === up ? ring : [...ring].reverse();
  const g = planarPolygon([r.map(p => [p[0], y, p[1]])]); if (g) b.add(g, c);
}

/** A brick bay with canted ends and a white window band on each storey of `rows`, under a white cap. */
export function cantedBay(b: BuildingTools, f: Front, t0: number, t1: number, rows: [number, number][], y0: number, y1: number, out = 0.55, cant = 0.5) {
  const p: P2[] = [[t0, 0], [t0 + cant, out], [t1 - cant, out], [t1, 0]];
  p.slice(1).forEach((q, i) => {
    const a = p[i], g = new Front(b, f.at(a[0], a[1]), f.at(q[0], q[1])), w = g.len, holes = rows.map(([u, v]): Hole => ({t: w / 2, w: w - 0.08, y0: u, y1: v}));
    g.wall(rect(0, w, y0, y1), holes, C.brick, 0, 0.12);
    for (const h of holes) {
      g.glaze(h, {frame: C.frame, depth: 0.1, lights: i === 1 ? 2 : 1, transoms: [h.y1 - 0.36], bar: 0.11});
    }
  });
  const line = p.map(q => f.at(q[0], q[1]));
  for (const [u, v] of rows) { moulding(b, line, u - 0.13, u, 0, 0.09, C.black); moulding(b, line, v, v + 0.12, 0, 0.07, C.white); }
  moulding(b, line, y1 - 0.02, y1 + 0.16, 0, 0.14, C.white);
  const at = (q: P2, y: number): P3 => [q[0], y, q[1]];
  roof(b, line.map(q => at(q, y1 + 0.16)), C.white);
  const k = p.map((q): P3 => [q[0], y0, q[1]]); f.tris([k[0], k[3], k[2], k[0], k[2], k[1]], C.white);
}

/** Thin yellow courses in a purple storey, between its windows. */
export function yellow(f: Front, t0: number, t1: number, windows: Hole[], ys: number[]) {
  const w = windows.filter(h => h.t > t0 && h.t < t1).sort((p, q) => p.t - q.t), edges = [t0, ...w.flatMap(h => [h.t - h.w / 2 - 0.05, h.t + h.w / 2 + 0.05]), t1];
  for (let i = 0; i < edges.length; i += 2) if (edges[i + 1] - edges[i] > 0.1) for (const y of ys) f.patch(edges[i], edges[i + 1], y, y + 0.055, 0.05, C.yellow);
}

/** Foot of an inner-street entrance: stepped white canopy, black flared surround, two small red lights beside it. */
export function portal(f: Front, c: number) {
  f.prism(rect(c - 2.3, c + 2.3, 2.74, 2.92), 0, 0.72, C.white); f.prism(rect(c - 1.75, c + 1.75, 2.92, 3.08), 0, 0.95, C.white);
  const fl = (s: number): P2[] => [[0.68, 0], [1.75, 0], [1.75, 0.35], [1.45, 0.5], [1.2, 0.85], [1.08, 1.35], [1.05, 2.45], [0.68, 2.45]].map(([x, y]) => [c + s * x, y] as P2);
  f.slab(fl(1), 0, 0.12, C.black); f.slab(fl(-1).reverse(), 0, 0.12, C.black);
  for (const s of [-1, 1]) { f.box(c + s * 0.95 - 0.3, c + s * 0.95 + 0.3, 2.45, 2.74, 0, 0.5, C.white); stairLight(f, c + s * 2.05, 1.85, 2.66, 0, 0.32); }
}
/** An inner-street stair from its canopy to the white box over the eaves at `eave`; the wall turns purple at `purple`. */
export function entrance(f: Front, c: number, purple: number, eave: number) {
  const P = 0.2;
  f.box(c - 1.55, c + 1.55, 3.05, purple + 0.25, 0, P, C.brick); f.box(c - 1.55, c + 1.55, purple + 0.25, eave, 0, P, C.purple); f.box(c - 1.6, c + 1.6, purple + 0.14, purple + 0.25, 0, P + 0.1, C.purple);
  flutes(f, c, 3.05, eave, P, 0.7); stairLight(f, c, 3.55, 4.85, P + 0.06, 0.72); stairLight(f, c, 5.85, 7.15, P + 0.06, 0.72);
  portal(f, c);
  f.prism(rect(c - 0.8, c + 0.8, eave - 0.35, 10.2), -0.9, 0.62, C.white); f.prism(rect(c - 1.05, c + 1.05, 10.2, 10.36), -1.0, 0.82, C.white);
  const y = 9.6, r = 0.27; f.slab([[c, y - r], [c + r * 0.75, y], [c, y + r], [c - r * 0.75, y]], 0.62, 0.67, C.black); f.patch(c - 0.02, c + 0.02, y - r, y + r, 0.72, C.white);
}

/** Court walls of a 3DBAG shell: plain white windows under each storey (no public view, inferred). */
export function courtWindows(b: BuildingTools, surfaces: Surface[], skip: (s: Surface, i: number) => boolean) {
  surfaces.forEach((s, i) => {
    if (s.type !== 'WallSurface' || skip(s, i)) return;
    const r = s.rings[0], ys = r.map(p => p[1]), y1 = Math.max(...ys); if (Math.min(...ys) > 0.4 || y1 < 6 || new Set(ys.map(y => Math.round(y * 2))).size > 2) return;
    const n = new T.Vector3(); r.forEach((p, k) => { const q = r[(k + 1) % r.length]; n.x += (p[1] - q[1]) * (p[2] + q[2]); n.z += (p[0] - q[0]) * (p[1] + q[1]); });
    let a: P2 = [r[0][0], r[0][2]], e = a, best = 0; for (const p of r) for (const q of r) { const d = Math.hypot(p[0] - q[0], p[2] - q[2]); if (d > best) { best = d; a = [p[0], p[2]]; e = [q[0], q[2]]; } }
    if (best < 5) return;
    if (-(e[1] - a[1]) * n.x + (e[0] - a[0]) * n.z < 0) [a, e] = [e, a];
    const f = new Front(b, a, e), k = Math.floor((f.len - 1.6) / 3.1);
    for (let j = 0; j < k; j++) for (const [y0, h] of [[1.2, 1.4], [4.2, 1.4], [7.1, 1.4], [10.0, 1.4]]) if (y0 + h < y1 - 0.6) {
      const t = f.len / 2 + (j - (k - 1) / 2) * 3.1; f.box(t - 0.75, t + 0.75, y0, y0 + h, 0, 0.08, C.frame); for (const s2 of [-1, 1]) f.patch(t + s2 * 0.34 - 0.29, t + s2 * 0.34 + 0.29, y0 + 0.1, y0 + h - 0.1, 0.13, 'glass');
    }
  });
}
