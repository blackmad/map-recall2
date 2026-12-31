// The small mesh builder the street icons share (harbour cranes, herring stalls): coloured triangles in metres, z up,
// faces outward. Pure: no three.js. The layer (engine/streetIconLayer.ts) turns the arrays into one draw per part.
import { linearOf } from '../markets/stallKit';

export type V = [number, number, number];
export interface IconArrays { positions: Float32Array; colours: Float32Array; triangles: number; /** Only of a rounded model; without them every face is flat. */ normals?: Float32Array }

export class IconSoup {
  private readonly p: number[] = []; private readonly c: number[] = [];
  tri(a: V, b: V, d: V, hex: string): void { const col = linearOf(hex); for (const v of [a, b, d]) { this.p.push(...v); this.c.push(...col); } }
  /** a, b, d, e counter-clockwise seen from outside. */
  quad(a: V, b: V, d: V, e: V, hex: string): void { this.tri(a, b, d, hex); this.tri(a, d, e, hex); }
  /** Thin cloth or board, seen from both sides. */
  sheet(a: V, b: V, d: V, e: V, hex: string, under = hex): void { this.quad(a, b, d, e, hex); this.quad(a, e, d, b, under); }
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, hex: string, topHex = hex): void {
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], topHex);
    this.quad([x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [x1, y0, z0], hex);
    this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], hex);
    this.quad([x1, y1, z0], [x0, y1, z0], [x0, y1, z1], [x1, y1, z1], hex);
    this.quad([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], hex);
    this.quad([x0, y1, z0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], hex);
  }
  /** A bar of `sides` faces between two points, open at both ends; `w1` tapers it. */
  bar(a: V, b: V, w: number, hex: string, sides = 4, w1 = w): void {
    const d = b.map((v, i) => v - a[i]) as V, l = Math.hypot(...d);
    if (l < 1e-6) return;
    const n = d.map(v => v / l) as V, up: V = Math.abs(n[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
    const cross = (p: V, q: V): V => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
    let u = cross(up, n); const ul = Math.hypot(...u); u = u.map(v => v / ul) as V;
    const v = cross(n, u), at = (o: V, r: number, k: number): V => {
      const t = (k + 0.5) / sides * Math.PI * 2, c = Math.cos(t) * r, s = Math.sin(t) * r;
      return [0, 1, 2].map(i => o[i] + u[i] * c + v[i] * s) as V;
    };
    const f = 0.5 / Math.cos(Math.PI / sides), r0 = w * f, r1 = w1 * f;
    for (let k = 0; k < sides; k++) this.quad(at(a, r0, k), at(a, r0, k + 1), at(b, r1, k + 1), at(b, r1, k), hex);
  }
  /** A flat-topped post: a round table, a barrel, a deck. */
  drum(x: number, y: number, z0: number, z1: number, r: number, hex: string, sides = 10, topHex = hex): void {
    const at = (k: number, z: number): V => [x + Math.cos(k / sides * Math.PI * 2) * r, y + Math.sin(k / sides * Math.PI * 2) * r, z];
    for (let k = 0; k < sides; k++) {
      this.quad(at(k, z0), at(k + 1, z0), at(k + 1, z1), at(k, z1), hex);
      this.tri([x, y, z1], at(k, z1), at(k + 1, z1), topHex); this.tri([x, y, z0], at(k + 1, z0), at(k, z0), hex);
    }
  }
  /** An open steel lattice through square sections: posts, a ring at every section, one diagonal a face. */
  lattice(sections: readonly (readonly [V, V, V, V])[], post: number, brace: number, hex: (section: number) => string): void {
    sections.forEach((s, i) => {
      for (let k = 0; k < 4; k++) {
        this.bar(s[k], s[(k + 1) % 4], brace, hex(i), 3);
        const next = sections[i + 1];
        if (!next) continue;
        this.bar(s[k], next[k], post, hex(i));
        const [from, to] = (i + k) % 2 ? [s[k], next[(k + 1) % 4]] : [s[(k + 1) % 4], next[k]];
        this.bar(from, to, brace, hex(i), 3);
      }
    });
  }
  /** A rounded body (an animal, a cushion of flowers): `n` faces round, half as many bands. */
  blob(c: V, r: V, hex: string, n = 8): void {
    const m = Math.max(3, n >> 1), at = (i: number, k: number): V => {
      const a = i / m * Math.PI - Math.PI / 2, t = k / n * Math.PI * 2;
      return [c[0] + r[0] * Math.cos(a) * Math.cos(t), c[1] + r[1] * Math.cos(a) * Math.sin(t), c[2] + r[2] * Math.sin(a)];
    };
    for (let i = 0; i < m; i++) for (let k = 0; k < n; k++) {
      if (i > 0) this.tri(at(i, k), at(i, k + 1), at(i + 1, k + 1), hex);
      if (i < m - 1) this.tri(at(i, k), at(i + 1, k + 1), at(i + 1, k), hex);
      else if (i === m - 1 && m > 1) this.tri(at(i, k), at(i, k + 1), at(m, 0), hex);
    }
  }
  /** Another soup set down at x, y, z and turned by `yaw`; `rise` lifts it by so much a metre to the east, over ground that slopes a little. */
  add(part: IconSoup, x: number, y: number, z = 0, yaw = 0, rise = 0): void {
    const c = Math.cos(yaw), s = Math.sin(yaw), q = part.p;
    for (let i = 0; i < q.length; i += 3) { const e = x + q[i] * c - q[i + 1] * s; this.p.push(e, y + q[i] * s + q[i + 1] * c, z + q[i + 2] + e * rise); }
    for (const v of part.c) this.c.push(v);
  }
  /** A finished model set down the same way. */
  arrays(part: IconArrays, x: number, y: number, z = 0, yaw = 0): void {
    const c = Math.cos(yaw), s = Math.sin(yaw), q = part.positions;
    for (let i = 0; i < q.length; i += 3) this.p.push(x + q[i] * c - q[i + 1] * s, y + q[i] * s + q[i + 1] * c, z + q[i + 2]);
    for (const v of part.colours) this.c.push(v);
  }
  /** Another soup, `k` times as large, at the origin. */
  addScaled(part: IconSoup, k: number): void { for (const v of part.p) this.p.push(v * k); for (const v of part.c) this.c.push(v); }
  /** `smooth` rounds the shading over edges that bend less than so many degrees. */
  done(smooth = 0): IconArrays {
    const positions = Float32Array.from(this.p);
    return { positions, colours: Float32Array.from(this.c), triangles: this.p.length / 9, ...(smooth ? { normals: roundedNormals(positions, smooth) } : {}) };
  }
}

/** A normal a corner: the mean, by area, of the faces meeting there that turn less than `degrees` from its own. */
export function roundedNormals(p: Float32Array, degrees: number): Float32Array {
  const faces = p.length / 9, face = new Float64Array(faces * 3), length = new Float64Array(faces), limit = Math.cos(degrees * Math.PI / 180), out = new Float32Array(p.length);
  // Corners within a tenth of a millimetre are one. Numbers, not text, name them: the lizards alone have 60,000.
  const columns = new Map<number, number>(), points = new Map<number, number>(), meet: number[][] = [], corner = new Int32Array(faces * 3), WIDE = 2 ** 26;
  const pointAt = (i: number): number => {
    const xy = Math.round(p[i] * 1e4) * WIDE + Math.round(p[i + 1] * 1e4);
    let column = columns.get(xy); if (column === undefined) columns.set(xy, column = columns.size);
    const xyz = column * WIDE + Math.round(p[i + 2] * 1e4) + WIDE / 2;
    let point = points.get(xyz); if (point === undefined) { points.set(xyz, point = points.size); meet.push([]); }
    return point;
  };
  for (let f = 0; f < faces; f++) {
    const o = f * 9, ux = p[o + 3] - p[o], uy = p[o + 4] - p[o + 1], uz = p[o + 5] - p[o + 2], vx = p[o + 6] - p[o], vy = p[o + 7] - p[o + 1], vz = p[o + 8] - p[o + 2];
    const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; face.set(n, f * 3); length[f] = Math.hypot(...n);
    for (let k = 0; k < 3; k++) meet[corner[f * 3 + k] = pointAt(o + k * 3)].push(f);
  }
  for (let f = 0; f < faces; f++) for (let k = 0; k < 3; k++) {
    let x = 0, y = 0, z = 0;
    for (const g of meet[corner[f * 3 + k]]) {
      const d = face[f * 3] * face[g * 3] + face[f * 3 + 1] * face[g * 3 + 1] + face[f * 3 + 2] * face[g * 3 + 2];
      if (g === f || d > limit * length[f] * length[g]) { x += face[g * 3]; y += face[g * 3 + 1]; z += face[g * 3 + 2]; }
    }
    const l = Math.hypot(x, y, z); out.set(l > 0 ? [x / l, y / l, z / l] : [0, 0, 1], f * 9 + k * 3);
  }
  return out;
}

/** The turn about z that points a model's +x at a compass bearing (degrees). */
export const yawOf = (bearing: number): number => (90 - bearing) * Math.PI / 180;
/** `east`, `north` metres from a measured point, as [lng, lat]. */
export const offsetFrom = (lat: number, lng: number, east: number, north: number): [number, number] =>
  [lng + east / (111320 * Math.cos(lat * Math.PI / 180)), lat + north / 111250];
