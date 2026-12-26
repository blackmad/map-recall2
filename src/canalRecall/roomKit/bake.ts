/**
 * Soft shading for a kit module, baked once per vertex when the kit is built (scripts/room-kit/build.ts): how much of the
 * shop's light reaches it past its own shelves and neighbours. The shop is lit by a bright ceiling and by daylight
 * through the window; what a ray hits instead gives back a little of its own colour, so a red box warms the shelf under it.
 */
import type { KitMesh, V3 } from './mesh.js';
import { isArt } from './shopArt.js';

/** Light arriving from a direction with nothing in the way (z up, +y the street). Tuned so a white shelf front reads about 0.9. */
function skyOf(d: V3): V3 {
  const up = Math.max(0, d[2]), street = Math.max(0, d[1]), down = Math.max(0, -d[2]);
  const k = 0.5 + 0.95 * up ** 1.3 + 0.42 * street - 0.12 * down;
  // The lamps are warm, the day cooler.
  const cool = street * 0.5 * (1 - up);
  return [k * (1.03 - 0.05 * cool), k * (1 - 0.01 * cool), k * (0.93 + 0.11 * cool)];
}
/** Of the light a lit surface gives on. */
const BOUNCE = 0.62;

type Tri = { a: V3; e1: V3; e2: V3; rgb: V3; lo: V3; hi: V3 };
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

/** Uniform grid over the module's triangles: the rays are short and many. */
class Grid {
  readonly cell: number; readonly lo: V3; readonly n: V3; readonly bins: number[][];
  private stamp: Int32Array; private tick = 0;
  constructor(readonly tris: Tri[]) {
    const lo: V3 = [Infinity, Infinity, Infinity], hi: V3 = [-Infinity, -Infinity, -Infinity];
    for (const t of tris) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], t.lo[k]); hi[k] = Math.max(hi[k], t.hi[k]); }
    this.lo = lo.map(v => v - 1e-3) as V3;
    this.cell = Math.max(0.03, Math.cbrt((hi[0] - lo[0] + 0.05) * (hi[1] - lo[1] + 0.05) * (hi[2] - lo[2] + 0.05) / Math.max(1, tris.length / 3)));
    this.n = [0, 1, 2].map(k => Math.max(1, Math.ceil((hi[k] - this.lo[k] + 1e-3) / this.cell))) as V3;
    this.bins = Array.from({ length: this.n[0] * this.n[1] * this.n[2] }, () => []);
    this.stamp = new Int32Array(tris.length);
    tris.forEach((t, i) => {
      const a = [0, 1, 2].map(k => Math.floor((t.lo[k] - this.lo[k]) / this.cell)), b = [0, 1, 2].map(k => Math.min(this.n[k] - 1, Math.floor((t.hi[k] - this.lo[k]) / this.cell)));
      for (let x = a[0]; x <= b[0]; x++) for (let y = a[1]; y <= b[1]; y++) for (let z = a[2]; z <= b[2]; z++) this.bins[(x * this.n[1] + y) * this.n[2] + z].push(i);
    });
  }
  hit(o: V3, d: V3): Tri | null {
    this.tick++;
    const c = [0, 1, 2].map(k => Math.floor((o[k] - this.lo[k]) / this.cell)), step = d.map(v => (v > 0 ? 1 : -1));
    const next = [0, 1, 2].map(k => (Math.abs(d[k]) < 1e-9 ? Infinity : ((c[k] + (d[k] > 0 ? 1 : 0)) * this.cell + this.lo[k] - o[k]) / d[k])), delta = d.map(v => (Math.abs(v) < 1e-9 ? Infinity : this.cell / Math.abs(v)));
    let best = Infinity, found: Tri | null = null;
    while (c[0] >= 0 && c[1] >= 0 && c[2] >= 0 && c[0] < this.n[0] && c[1] < this.n[1] && c[2] < this.n[2]) {
      for (const i of this.bins[(c[0] * this.n[1] + c[1]) * this.n[2] + c[2]]) {
        if (this.stamp[i] === this.tick) continue;
        this.stamp[i] = this.tick;
        const t = this.tris[i], px = d[1] * t.e2[2] - d[2] * t.e2[1], py = d[2] * t.e2[0] - d[0] * t.e2[2], pz = d[0] * t.e2[1] - d[1] * t.e2[0], det = t.e1[0] * px + t.e1[1] * py + t.e1[2] * pz;
        if (Math.abs(det) < 1e-12) continue;
        const s = sub(o, t.a), u = (s[0] * px + s[1] * py + s[2] * pz) / det;
        if (u < 0 || u > 1) continue;
        const qx = s[1] * t.e1[2] - s[2] * t.e1[1], qy = s[2] * t.e1[0] - s[0] * t.e1[2], qz = s[0] * t.e1[1] - s[1] * t.e1[0], v = (d[0] * qx + d[1] * qy + d[2] * qz) / det;
        if (v < 0 || u + v > 1) continue;
        const w = (t.e2[0] * qx + t.e2[1] * qy + t.e2[2] * qz) / det;
        if (w > 1e-4 && w < best) { best = w; found = t; }
      }
      const k = next[0] < next[1] ? (next[0] < next[2] ? 0 : 2) : next[1] < next[2] ? 1 : 2;
      if (best <= next[k]) return found;
      c[k] += step[k]; next[k] += delta[k];
    }
    return found;
  }
}

export type BakeOpts = { rays?: number; /** Planes that hold light back but are not drawn: the floor (z = 0) and a back wall (y = 0). */ floor?: boolean; wall?: boolean };

/** Light per vertex (rgb, 1 = the albedo as painted). */
export function bakeLight(m: KitMesh, o: BakeOpts = {}): Float32Array {
  const rays = o.rays ?? 72, P = (i: number): V3 => [m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2]];
  const tris: Tri[] = [];
  for (let i = 0; i < m.idx.length; i += 3) {
    const [i0, i1, i2] = [m.idx[i], m.idx[i + 1], m.idx[i + 2]], a = P(i0), b = P(i1), c = P(i2), glow = (m.slot[i0] & 32) !== 0 && !isArt(m.slot[i0]);
    // A palette column's colour is not known here: it gives back a middling neutral.
    const rgb = (m.slot[i0] & 15 ? [0.45, 0.43, 0.4] : [m.rgb[i0 * 3], m.rgb[i0 * 3 + 1], m.rgb[i0 * 3 + 2]]) as V3;
    tris.push({ a, e1: sub(b, a), e2: sub(c, a), rgb: glow ? [2.2, 2.0, 1.6] : rgb, lo: [0, 1, 2].map(k => Math.min(a[k], b[k], c[k])) as V3, hi: [0, 1, 2].map(k => Math.max(a[k], b[k], c[k])) as V3 });
  }
  const grid = new Grid(tris), out = new Float32Array(m.vertexCount * 3), seen = new Map<string, V3>();
  // Cosine-weighted directions about +z (a Fibonacci disc lifted to the hemisphere), turned to each normal.
  const dirs = Array.from({ length: rays }, (_, i) => { const r = Math.sqrt((i + 0.5) / rays), t = i * 2.399963; return [r * Math.cos(t), r * Math.sin(t), Math.sqrt(1 - r * r)] as V3; });
  for (let i = 0; i < m.vertexCount; i++) {
    if (m.slot[i] & 32 && !isArt(m.slot[i])) { out[i * 3] = out[i * 3 + 1] = out[i * 3 + 2] = 1; continue; }
    const n: V3 = [m.nor[i * 3], m.nor[i * 3 + 1], m.nor[i * 3 + 2]], p = P(i), key = [...p, ...n].map(v => v.toFixed(3)).join();
    let sum = seen.get(key);
    if (!sum) {
      const t: V3 = Math.abs(n[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1], ax = [n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]] as V3, al = Math.hypot(...ax), u: V3 = [ax[0] / al, ax[1] / al, ax[2] / al], v: V3 = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
      const from: V3 = [p[0] + n[0] * 2e-3, p[1] + n[1] * 2e-3, p[2] + n[2] * 2e-3];
      sum = [0, 0, 0];
      for (const q of dirs) {
        const d: V3 = [u[0] * q[0] + v[0] * q[1] + n[0] * q[2], u[1] * q[0] + v[1] * q[1] + n[1] * q[2], u[2] * q[0] + v[2] * q[1] + n[2] * q[2]];
        const h = grid.hit(from, d), sky = skyOf(d);
        if (h) for (let k = 0; k < 3; k++) sum[k] += h.rgb[k] * BOUNCE * (h.rgb[0] > 1.5 ? 1 : 0.75);
        else if ((o.floor && d[2] < -0.05) || (o.wall && d[1] < -0.05)) for (let k = 0; k < 3; k++) sum[k] += 0.5 * sky[k];
        else for (let k = 0; k < 3; k++) sum[k] += sky[k];
      }
      for (let k = 0; k < 3; k++) sum[k] /= rays;
      seen.set(key, sum);
    }
    out[i * 3] = sum[0]; out[i * 3 + 1] = sum[1]; out[i * 3 + 2] = sum[2];
  }
  return out;
}
