/**
 * The mascots of the delivery shift: whoever opens the door for the
 * oliebollen, and the one who sells them. In the manner of Japan's town
 * mascots: one thing of the city each, with a body like an egg, tiny arms, dot
 * eyes and rosy cheeks. Our own characters, not after anyone else's.
 *
 * Pure geometry, no three.js. A mascot is sculpted from soft lumps that flow
 * into each other (a distance field, meshed once by surface nets); its face and
 * markings are patches laid on that skin.
 *
 * Local frame as in kit.ts: metres, x right, +y the front, z up, feet at 0.
 */
import { linearOf } from '../markets/stallKit';

export interface SculptMesh { positions: Float32Array; colours: Float32Array; normals: Float32Array; triangles: number }
type V = [number, number, number];

/** A lump: a bar from `a` to `b` with round ends of those radii, or a block round `a` of half sizes `box` with its edges rounded by `r`. `flat` presses it front to back, `k` is how softly it joins. */
interface Lump { a: V; b?: V; r: number; r2?: number; hex: string; flat?: number; k?: number; box?: V }
interface Face { /** Height of the eyes, how far apart, how big. */ z: number; apart: number; eye: number; mouth: 'open' | 'cat' | 'smile'; mouthZ?: number; cheek?: string; /** Laid on a patch already: how far off the skin. */ on?: number }
export interface MascotLook {
  name: string;
  lumps: readonly Lump[];
  face: Face;
  arm: string; hand: string;
  /** Where the right arm starts; the left mirrors it. */
  shoulder: V;
  extra?: (p: Paint, skin: Skin) => void;
}

const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (p: V, q: V): V => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
const unit = (a: V): V => { const l = Math.sqrt(dot(a, a)) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
/** Triangles with a normal at every corner. */
export class Paint {
  readonly p: number[] = []; readonly c: number[] = []; readonly n: number[] = [];
  tri(v: readonly [V, V, V], n: readonly [V, V, V], c: readonly [V, V, V]): void {
    for (let i = 0; i < 3; i++) { this.p.push(...v[i]); this.n.push(...n[i]); this.c.push(...c[i]); }
  }
  /** A smooth ball, pressed along each axis by `s`; `paint` may colour it by direction. */
  ball(at: V, r: number, hex: string, s: V = [1, 1, 1], paint?: (d: V) => string | null, sides = 18): void {
    const dir = (i: number, j: number): V => { const t = (i / sides) * Math.PI, f = (j / sides) * Math.PI * 2; return [Math.sin(t) * Math.cos(f), Math.cos(t), Math.sin(t) * Math.sin(f)]; };
    const base = linearOf(hex) as V;
    for (let i = 0; i < sides; i++) for (let j = 0; j < sides; j++) {
      const q = [dir(i, j), dir(i, j + 1), dir(i + 1, j + 1), dir(i + 1, j)];
      const mid = unit(q.reduce((a, b) => add(a, b), [0, 0, 0] as V)), h = paint?.(mid), c = h ? linearOf(h) as V : base;
      const v = q.map(d => [at[0] + d[0] * r * s[0], at[1] + d[1] * r * s[1], at[2] + d[2] * r * s[2]] as V), n = q.map(d => unit([d[0] / s[0], d[1] / s[1], d[2] / s[2]]));
      this.tri([v[0], v[1], v[2]], [n[0], n[1], n[2]], [c, c, c]);
      this.tri([v[0], v[2], v[3]], [n[0], n[2], n[3]], [c, c, c]);
    }
  }
  /** A round, tapering tube along a bent line; `cap` rounds off its far end. */
  tube(from: V, bend: V, to: V, r0: number, r1: number, hex: string, bands?: string, steps = 10, sides = 9, cap = true): void {
    const at = (t: number): V => [0, 1, 2].map(i => (1 - t) ** 2 * from[i] + 2 * t * (1 - t) * bend[i] + t * t * to[i]) as V;
    const ring = (t: number) => {
      const o = at(t), d = unit(sub(at(Math.min(1, t + 0.02)), at(Math.max(0, t - 0.02)))), u = unit(cross(d, Math.abs(d[0]) < 0.8 ? [1, 0, 0] : [0, 1, 0])), v = cross(d, u), r = r0 + (r1 - r0) * t;
      return Array.from({ length: sides + 1 }, (_, k) => { const a = (k / sides) * Math.PI * 2, n = add([u[0] * Math.cos(a), u[1] * Math.cos(a), u[2] * Math.cos(a)], v, Math.sin(a)); return { n, v: add(o, n, r) }; });
    };
    for (let i = 0; i < steps; i++) {
      const a = ring(i / steps), b = ring((i + 1) / steps), c = linearOf(bands && i % 2 ? bands : hex) as V;
      for (let k = 0; k < sides; k++) {
        this.tri([a[k].v, a[k + 1].v, b[k + 1].v], [a[k].n, a[k + 1].n, b[k + 1].n], [c, c, c]);
        this.tri([a[k].v, b[k + 1].v, b[k].v], [a[k].n, b[k + 1].n, b[k].n], [c, c, c]);
      }
    }
    if (cap) this.ball(at(1), r1, hex, [1, 1, 1], undefined, 8);
  }
  /** A cord of one thickness through points; `closed` joins the last to the first, else both ends are rounded. */
  rope(points: readonly V[], r: number, hex: string, closed = false, sides = 8): void {
    const n = points.length, c = linearOf(hex) as V, get = (i: number): V => closed ? points[(i + n) % n] : points[Math.max(0, Math.min(n - 1, i))];
    let u: V = [0, 0, 1];
    const rings = Array.from({ length: closed ? n + 1 : n }, (_, i) => {
      const o = get(i), d = unit(sub(get(i + 1), get(i - 1))), k = dot(u, d);
      // Carried along from ring to ring, so that the cord does not twist.
      u = Math.abs(k) > 0.95 ? unit(cross(d, [0.3, 1, 0.2])) : unit(add(u, d, -k));
      const v = cross(d, u), w = u;
      return Array.from({ length: sides + 1 }, (_, j) => { const a = (j / sides) * Math.PI * 2, m = add([w[0] * Math.cos(a), w[1] * Math.cos(a), w[2] * Math.cos(a)], v, Math.sin(a)); return { n: m, v: add(o, m, r) }; });
    });
    for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < sides; j++) {
      const [a, b, e, f] = [rings[i][j], rings[i][j + 1], rings[i + 1][j + 1], rings[i + 1][j]];
      this.tri([a.v, b.v, e.v], [a.n, b.n, e.n], [c, c, c]); this.tri([a.v, e.v, f.v], [a.n, e.n, f.n], [c, c, c]);
    }
    if (!closed) for (const e of [points[0], points[n - 1]]) this.ball(e, r, hex, [1, 1, 1], undefined, 8);
  }
  /** A box with soft normals off its middle. */
  block(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, hex: string): void {
    const c = linearOf(hex) as V, X = [x0, x1], Y = [y0, y1], Z = [z0, z1];
    const P = (i: number): V => [X[i & 1], Y[(i >> 1) & 1], Z[i >> 2]];
    for (const [f, n] of [[[0, 2, 3, 1], [0, 0, -1]], [[4, 5, 7, 6], [0, 0, 1]], [[0, 1, 5, 4], [0, -1, 0]], [[2, 6, 7, 3], [0, 1, 0]], [[0, 4, 6, 2], [-1, 0, 0]], [[1, 3, 7, 5], [1, 0, 0]]] as [number[], V][]) {
      const v = f.map(P);
      this.tri([v[0], v[1], v[2]], [n, n, n], [c, c, c]); this.tri([v[0], v[2], v[3]], [n, n, n], [c, c, c]);
    }
  }
  done(): SculptMesh { return { positions: Float32Array.from(this.p), colours: Float32Array.from(this.c), normals: Float32Array.from(this.n), triangles: this.p.length / 9 }; }
}

/** A lump with the sums already done: this is asked some hundred thousand times for one mascot. */
interface Ready { ax: number; ay: number; az: number; dx: number; dy: number; dz: number; over: number; r: number; dr: number; f: number; k: number; box: V | null }
const ready = (l: Lump): Ready => {
  const f = 1 / (l.flat ?? 1), b = l.b ?? l.a, dx = b[0] - l.a[0], dy = (b[1] - l.a[1]) * f, dz = b[2] - l.a[2];
  return { ax: l.a[0], ay: l.a[1], az: l.a[2], dx, dy, dz, over: 1 / (dx * dx + dy * dy + dz * dz || 1), r: l.r, dr: (l.r2 ?? l.r) - l.r, f, k: l.k ?? 0.07, box: l.box ?? null };
};
/** Distance to a lump, close enough to mesh by. */
function far(l: Ready, x: number, y: number, z: number): number {
  const qx = x - l.ax, qy = (y - l.ay) * l.f, qz = z - l.az;
  if (l.box) {
    const bx = Math.abs(qx) - l.box[0] + l.r, by = Math.abs(qy) - l.box[1] + l.r, bz = Math.abs(qz) - l.box[2] + l.r, ox = Math.max(bx, 0), oy = Math.max(by, 0), oz = Math.max(bz, 0);
    return Math.sqrt(ox * ox + oy * oy + oz * oz) + Math.min(Math.max(bx, by, bz), 0) - l.r;
  }
  const t = Math.max(0, Math.min(1, (qx * l.dx + qy * l.dy + qz * l.dz) * l.over)), ex = qx - l.dx * t, ey = qy - l.dy * t, ez = qz - l.dz * t;
  return Math.sqrt(ex * ex + ey * ey + ez * ez) - (l.r + l.dr * t);
}

/** The lumps as one skin. */
class Skin {
  private readonly colours: V[]; private readonly ready: Ready[];
  constructor(lumps: readonly Lump[]) { this.colours = lumps.map(l => linearOf(l.hex) as V); this.ready = lumps.map(ready); }
  at(x: number, y: number, z: number): number {
    let d = 9;
    for (const l of this.ready) { const e = far(l, x, y, z), h = l.k - Math.abs(d - e); d = Math.min(d, e) - (h > 0 ? h * h / l.k * 0.25 : 0); }
    return d;
  }
  normal([x, y, z]: V): V {
    const e = 0.012, o = this.at(x, y, z);
    return unit([this.at(x + e, y, z) - o, this.at(x, y + e, z) - o, this.at(x, y, z + e) - o]);
  }
  /** Colour by the nearest lump, running over into the next within a finger's width. */
  colour([x, y, z]: V): V {
    let near = 9; const d = this.ready.map(l => { const e = far(l, x, y, z); near = Math.min(near, e); return e; });
    let sum = 0; const c: V = [0, 0, 0];
    d.forEach((e, i) => { const w = Math.max(0, 1 - (e - near) / 0.025); if (w) { sum += w; for (let q = 0; q < 3; q++) c[q] += w * this.colours[i][q]; } });
    return [c[0] / sum, c[1] / sum, c[2] / sum];
  }
  /** How far forward the skin is at a place on the face. */
  front(x: number, z: number): number {
    for (let y = 0.7; y > -0.4; y -= 0.008) if (this.at(x, y, z) < 0) return y;
    return 0;
  }
}

/** Surface nets: one corner in every cell the skin passes through. */
function skinMesh(out: Paint, skin: Skin, lo: V, hi: V, step: number): void {
  const n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / step) + 1) as V, [nx, ny, nz] = n, at = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  const field = new Float32Array(nx * ny * nz), place = (i: number, j: number, k: number): V => [lo[0] + i * step, lo[1] + j * step, lo[2] + k * step];
  // Whole blocks of the grid lie far from the skin: one look at their middle settles them.
  const B = 5, reach = step * (B - 1) * 0.5 * Math.sqrt(3) * 1.35 + step;
  for (let kb = 0; kb < nz; kb += B) for (let jb = 0; jb < ny; jb += B) for (let ib = 0; ib < nx; ib += B) {
    const m = skin.at(...place(ib + (B - 1) / 2, jb + (B - 1) / 2, kb + (B - 1) / 2)), near = Math.abs(m) < reach;
    for (let k = kb; k < Math.min(nz, kb + B); k++) for (let j = jb; j < Math.min(ny, jb + B); j++) for (let i = ib; i < Math.min(nx, ib + B); i++) field[at(i, j, k)] = near ? skin.at(...place(i, j, k)) : m;
  }
  const corner = new Map<number, V>();
  for (let k = 0; k + 1 < nz; k++) for (let j = 0; j + 1 < ny; j++) for (let i = 0; i + 1 < nx; i++) {
    let m = 0; const s: V = [0, 0, 0];
    for (let a = 0; a < 8; a++) for (let ax = 0; ax < 3; ax++) if (!(a & (1 << ax))) {
      const b = a | (1 << ax), da = field[at(i + (a & 1), j + ((a >> 1) & 1), k + (a >> 2))], db = field[at(i + (b & 1), j + ((b >> 1) & 1), k + (b >> 2))];
      if (da < 0 === db < 0) continue;
      const t = da / (da - db); m++;
      for (let q = 0; q < 3; q++) s[q] += ((a >> q) & 1) + (q === ax ? t : 0);
    }
    if (m) { const o = place(i, j, k); corner.set(at(i, j, k), [o[0] + s[0] / m * step, o[1] + s[1] / m * step, o[2] + s[2] / m * step]); }
  }
  const shade = new Map<V, { n: V; c: V }>();
  const of = (v: V) => { let s = shade.get(v); if (!s) shade.set(v, s = { n: skin.normal(v), c: skin.colour(v) }); return s; };
  const face = (a?: V, b?: V, c?: V, d?: V) => { if (a && b && c && d) for (const t of [[a, b, c], [a, c, d]] as [V, V, V][]) { const s = t.map(of); out.tri(t, [s[0].n, s[1].n, s[2].n], [s[0].c, s[1].c, s[2].c]); } };
  for (let k = 1; k + 1 < nz; k++) for (let j = 1; j + 1 < ny; j++) for (let i = 1; i + 1 < nx; i++) {
    const f = field[at(i, j, k)] < 0, g = (a: number, b: number, c: number) => corner.get(at(i - a, j - b, k - c));
    const turn = (o: boolean, a?: V, b?: V, c?: V, d?: V) => o ? face(a, b, c, d) : face(d, c, b, a);
    if (f !== field[at(i + 1, j, k)] < 0) turn(f, g(0, 1, 1), g(0, 0, 1), g(0, 0, 0), g(0, 1, 0));
    if (f !== field[at(i, j + 1, k)] < 0) turn(f, g(1, 0, 1), g(1, 0, 0), g(0, 0, 0), g(0, 0, 1));
    if (f !== field[at(i, j, k + 1)] < 0) turn(f, g(1, 1, 0), g(0, 1, 0), g(0, 0, 0), g(1, 0, 0));
  }
}

/** A patch laid on the front of the skin: `edge` gives its outline by angle, metres from (x, z). */
function patch(out: Paint, skin: Skin, x: number, z: number, edge: (a: number) => [number, number], hex: string, lift = 0.01, rings = 4, sides = 28): void {
  const c = linearOf(hex) as V, at = (i: number, j: number): V => { const [u, w] = edge((j / sides) * Math.PI * 2), k = i / rings, px = x + u * k, pz = z + w * k; return [px, skin.front(px, pz) + lift, pz]; };
  const grid = Array.from({ length: rings + 1 }, (_, i) => Array.from({ length: sides + 1 }, (_, j) => { const v = at(i, j); return { v, n: skin.normal([v[0], v[1] - lift, v[2]]) }; }));
  for (let i = 0; i < rings; i++) for (let j = 0; j < sides; j++) {
    const [p, q, s, t] = [grid[i][j], grid[i][j + 1], grid[i + 1][j + 1], grid[i + 1][j]];
    out.tri([p.v, q.v, s.v], [p.n, q.n, s.n], [c, c, c]); out.tri([p.v, s.v, t.v], [p.n, s.n, t.n], [c, c, c]);
  }
}
const oval = (rx: number, rz = rx) => (a: number): [number, number] => [Math.cos(a) * rx, Math.sin(a) * rz];
/** A rounded square, as wide as `rx` and as high as `rz` from its middle. */
const pane = (rx: number, rz: number) => (a: number): [number, number] => { const c = Math.cos(a), s = Math.sin(a), k = 1 / (Math.abs(c) ** 6 + Math.abs(s) ** 6) ** (1 / 6); return [c * k * rx, s * k * rz]; };
/** A line drawn on the skin through points of (x, z). */
function line(out: Paint, skin: Skin, points: readonly [number, number][], r: number, hex: string, on = 0): void {
  const v = points.map(([x, z]): V => [x, skin.front(x, z) + on + 0.006, z]);
  out.rope(v, r, hex);
}
/** A band round the whole body at one height. */
function belt(out: Paint, skin: Skin, z: number, r: number, hex: string, n = 44): void {
  const at = (k: number): V => { const a = (k / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); let d = 0.8; while (d > 0 && skin.at(c * d, s * d, z) > 0) d -= 0.006; return [c * d, s * d, z]; };
  out.rope(Array.from({ length: n }, (_, k) => at(k)), r, hex, true);
}
const bow = (x: number, z: number, w: number, drop: number, n = 8): [number, number][] => Array.from({ length: n + 1 }, (_, i) => { const u = (i / n) * 2 - 1; return [x + u * w, z - drop * (1 - u * u)]; });

const INK = '#2a1d1a', ROSE = '#f58a8a';

function drawFace(out: Paint, skin: Skin, f: Face): void {
  const on = f.on ?? 0;
  for (const s of [-1, 1]) {
    const x = s * f.apart;
    patch(out, skin, x, f.z, oval(f.eye * 0.82, f.eye), INK, on + 0.012);
    patch(out, skin, x - f.eye * 0.25, f.z + f.eye * 0.38, oval(f.eye * 0.27), '#ffffff', on + 0.019, 2, 14);
    patch(out, skin, x + s * f.eye * 1.35, f.z - f.eye * 1.75, oval(f.eye * 1.15, f.eye * 0.72), f.cheek ?? ROSE, on + 0.01);
  }
  const z = f.mouthZ ?? f.z - f.eye * 1.35, w = f.eye * 1.25;
  if (f.mouth === 'open') {
    // Flat on top, round below.
    patch(out, skin, 0, z, a => [Math.cos(a) * w, Math.sin(a) > 0 ? Math.sin(a) * w * 0.12 : Math.sin(a) * w * 0.95], '#8c2430', on + 0.012);
    patch(out, skin, 0, z - w * 0.6, oval(w * 0.52, w * 0.28), '#ff8d8d', on + 0.018, 3, 18);
  } else if (f.mouth === 'cat') for (const s of [-1, 1]) line(out, skin, bow(s * w * 0.48, z, w * 0.48, w * 0.42), 0.0085, INK, on);
  else line(out, skin, bow(0, z, w * 0.8, w * 0.55), 0.0095, INK, on);
}

const STEP = 0.036;

/** Where the hand is once the arm is held out (deliveryLayer turns it), from the mascot's own origin. */
export const handOut = (m: MascotLook): V => add(m.shoulder, [0.13, 0.36, -0.11]);

/** The mascot, and its right arm apart (origin at its shoulder) so that it can wave and reach. */
export function mascotModel(m: MascotLook): { body: SculptMesh; arm: SculptMesh } {
  const out = new Paint(), [sx, sy, sz] = m.shoulder;
  const left: Lump[] = [
    { a: [-sx + 0.06, sy, sz], b: [-sx - 0.13, sy + 0.06, sz - 0.2], r: 0.1, r2: 0.09, hex: m.arm, k: 0.05 },
    { a: [-sx - 0.16, sy + 0.08, sz - 0.25], r: 0.1, hex: m.hand, k: 0.05 },
  ];
  const all = [...m.lumps, ...left], skin = new Skin(all), own = new Skin(m.lumps), side = (ls: readonly Lump[], i: number, s: number) => s * Math.max(...ls.flatMap(l => [l.a, l.b ?? l.a].map(p => s * p[i] + (l.box ? l.box[i] : Math.max(l.r, l.r2 ?? 0)) + 0.08)));
  const mesh = (into: Paint, k: Skin, ls: readonly Lump[]) => skinMesh(into, k, [0, 1, 2].map(i => side(ls, i, -1)) as V, [0, 1, 2].map(i => side(ls, i, 1)) as V, STEP);
  mesh(out, skin, all);
  drawFace(out, own, m.face);
  m.extra?.(out, own);
  // A stub of an arm, straight as a sleeve.
  const arm = new Paint(), bar: Lump[] = [
    { a: [-0.05, 0, -0.03], b: [0.12, 0.04, 0.3], r: 0.1, r2: 0.088, hex: m.arm, k: 0.05 },
    { a: [0.13, 0.04, 0.37], r: 0.1, hex: m.hand, k: 0.05 },
  ];
  mesh(arm, new Skin(bar), bar);
  return { body: out.done(), arm: arm.done() };
}

/** Two stubs to stand on. */
const feet = (x: number, hex: string, r = 0.13): Lump[] => [-1, 1].map(s => ({ a: [s * x, -0.02, 0.1] as V, b: [s * x, 0.08, 0.09] as V, r, r2: r * 0.95, hex, k: 0.04 }));

/** A canal house: brick, a stepped gable for hair, a front door on its tummy. */
const GEVEL: MascotLook = {
  name: 'gevel', arm: '#c8623f', hand: '#fbefd8', shoulder: [0.42, 0.02, 0.72],
  lumps: [
    { a: [0, 0, 0.8], box: [0.42, 0.27, 0.62], r: 0.13, hex: '#c8623f', k: 0.05 },
    ...feet(0.2, '#7a3a28'),
  ],
  face: { z: 1.12, apart: 0.19, eye: 0.062, mouth: 'open' },
  extra: (p, skin) => {
    for (const [w, a, b] of [[0.39, 1.38, 1.5], [0.27, 1.5, 1.62], [0.15, 1.62, 1.74]] as const) {
      p.block(-w, -0.2, a, w, 0.2, b - 0.03, '#c8623f'); p.block(-w - 0.025, -0.225, b - 0.045, w + 0.025, 0.225, b, '#fbefd8');
    }
    p.ball([0, 0.2, 1.545], 0.065, '#ffd76a', [1, 0.35, 1]);
    // The hoisting beam every canal house has.
    p.block(-0.03, 0.15, 1.655, 0.03, 0.42, 1.695, '#5b3a29'); p.tube([0, 0.39, 1.66], [0, 0.4, 1.6], [0, 0.39, 1.55], 0.009, 0.009, '#5b3a29', undefined, 3, 6);
    patch(p, skin, 0, 0.5, pane(0.125, 0.2), '#fbefd8', 0.01); patch(p, skin, 0, 0.485, pane(0.095, 0.17), '#1f5a47', 0.018); patch(p, skin, 0.055, 0.48, oval(0.018), '#ffd76a', 0.028, 1, 10);
    for (const s of [-1, 1]) { patch(p, skin, s * 0.27, 0.54, pane(0.085, 0.105), '#fbefd8', 0.01); patch(p, skin, s * 0.27, 0.54, pane(0.062, 0.082), '#9fd4ea', 0.017); line(p, skin, [[s * 0.27, 0.46], [s * 0.27, 0.62]], 0.01, '#fbefd8', 0.01); }
  },
};
/** A tulip in its hood of petals, with leaves for arms. */
const TULP: MascotLook = {
  name: 'tulp', arm: '#58a65c', hand: '#6fbf6a', shoulder: [0.33, 0.02, 0.6],
  lumps: [
    { a: [0, 0, 1.08], b: [0, 0, 1.2], r: 0.45, r2: 0.42, hex: '#f2617f', flat: 0.88, k: 0.05 },
    { a: [0, 0, 0.4], b: [0, 0, 0.62], r: 0.31, r2: 0.25, hex: '#6fbf6a', flat: 0.9, k: 0.05 },
    // Three points of the petals.
    { a: [-0.3, -0.02, 1.38], b: [-0.36, -0.02, 1.68], r: 0.15, r2: 0.03, hex: '#f2617f', k: 0.09 },
    { a: [0.3, -0.02, 1.38], b: [0.36, -0.02, 1.68], r: 0.15, r2: 0.03, hex: '#f2617f', k: 0.09 },
    { a: [0, 0, 1.45], b: [0, 0, 1.8], r: 0.2, r2: 0.03, hex: '#f2617f', k: 0.09 },
    ...feet(0.15, '#58a65c', 0.12),
  ],
  face: { z: 1.14, apart: 0.16, eye: 0.056, mouth: 'cat', cheek: '#ff9fb0', on: 0.02 },
  extra: (p, skin) => { patch(p, skin, 0, 1.08, oval(0.32, 0.26), '#fff0dc', 0.018, 10, 44); },
};
/** A tram, white over blue, with its pantograph up. */
const TRAM: MascotLook = {
  name: 'tram', arm: '#2f6fc0', hand: '#f7f4ec', shoulder: [0.41, 0.02, 0.7],
  lumps: [
    { a: [0, 0, 1.08], box: [0.41, 0.3, 0.42], r: 0.2, hex: '#f7f4ec', k: 0.02 },
    { a: [0, 0, 0.5], box: [0.42, 0.31, 0.33], r: 0.16, hex: '#2f6fc0', k: 0.02 },
    ...feet(0.2, '#3a3f4a'),
  ],
  face: { z: 1.06, apart: 0.18, eye: 0.062, mouth: 'smile' },
  extra: (p, skin) => {
    belt(p, skin, 0.745, 0.04, '#1d3f73');
    // The line's number over the face, lamps and a bumper under it.
    patch(p, skin, 0, 1.32, pane(0.17, 0.075), '#2a2f3a', 0.012, 4, 36); line(p, skin, [[0.03, 1.335], [-0.005, 1.36], [-0.005, 1.28]], 0.012, '#ffc94d', 0.012);
    for (const s of [-1, 1]) { patch(p, skin, s * 0.25, 0.55, oval(0.07), '#f7f4ec', 0.012); patch(p, skin, s * 0.25, 0.55, oval(0.048), '#ffe08a', 0.02); }
    patch(p, skin, 0, 0.4, pane(0.27, 0.04), '#f7f4ec', 0.012, 4, 36);
    p.block(-0.2, -0.13, 1.48, 0.2, 0.13, 1.53, '#8d949e');
    for (const y of [-0.09, 0.09]) for (const s of [-1, 1]) { p.tube([s * 0.13, y, 1.52], [s * 0.17, y, 1.59], [s * 0.2, y, 1.65], 0.013, 0.013, '#5a606b', undefined, 2, 6); p.tube([s * 0.2, y, 1.65], [s * 0.13, y, 1.72], [s * 0.06, y, 1.78], 0.013, 0.013, '#5a606b', undefined, 2, 6); }
    p.tube([-0.27, 0, 1.76], [0, 0, 1.82], [0.27, 0, 1.76], 0.022, 0.022, '#5a606b', undefined, 8, 7);
  },
};
/** A little canal tug, bow to +x, its keel at `z0`: lofted from cross-sections, with a raised bow, a wheelhouse and a funnel. */
function tug(p: Paint, z0: number): void {
  const N = 26, M = 14, HULL = '#1f5b4c', BOTTOM = '#b5382c', CREAM = '#fff3dc', WOOD = '#b9763c', DARK = '#33302c';
  /** Half the beam, the top of the side and the keel, from stern (0) to bow (1). */
  const beam = (t: number) => 0.2 * (t < 0.3 ? Math.sqrt(1 - ((0.3 - t) / 0.3) ** 2 * 0.62) : t < 0.5 ? 1 : Math.max(0.03, 1 - ((t - 0.5) / 0.5) ** 2.3));
  const top = (t: number) => z0 + 0.21 + 0.035 * (1 - t) ** 3 + 0.13 * Math.max(0, (t - 0.35) / 0.65) ** 2, keel = (t: number) => z0 + 0.1 * Math.max(0, (t - 0.72) / 0.28) ** 2 + 0.05 * Math.max(0, (0.18 - t) / 0.18) ** 2;
  // Round in the bilge; the stem leans forward toward its top.
  const at = (t: number, k: number): V => { const a = (k / M) * Math.PI, c = Math.cos(a), h = 1 - Math.sin(a) ** 0.55; return [-0.36 + t * 0.7 + 0.08 * h * t ** 3, Math.sign(c) * Math.abs(c) ** 0.5 * beam(t), keel(t) + (top(t) - keel(t)) * h]; };
  const normal = (t: number, k: number): V => { const e = 0.01, n = unit(cross(sub(at(Math.min(1, t + e), k), at(Math.max(0, t - e), k)), sub(at(t, Math.min(M, k + 0.05)), at(t, Math.max(0, k - 0.05))))), o = at(t, k); return dot(n, [0, o[1], o[2] - top(t) - 0.02]) < 0 ? [-n[0], -n[1], -n[2]] : n; };
  const green = linearOf(HULL) as V, red = linearOf(BOTTOM) as V, wood = linearOf(WOOD) as V, deckAt = (t: number, s: number): V => { const [x] = at(t, 0); return [x, s * beam(t) * 0.97, top(t) - 0.045]; };
  for (let i = 0; i < N; i++) {
    const t = i / N, u = (i + 1) / N;
    for (let k = 0; k < M; k++) {
      const q = [at(t, k), at(u, k), at(u, k + 1), at(t, k + 1)], n = [normal(t, k), normal(u, k), normal(u, k + 1), normal(t, k + 1)], c = k > 2 && k < M - 3 ? red : green;
      p.tri([q[0], q[1], q[2]], [n[0], n[1], n[2]], [c, c, c]); p.tri([q[0], q[2], q[3]], [n[0], n[2], n[3]], [c, c, c]);
    }
    const d = [deckAt(t, -1), deckAt(u, -1), deckAt(u, 1), deckAt(t, 1)], up: V = [0, 0, 1];
    p.tri([d[0], d[1], d[2]], [up, up, up], [wood, wood, wood]); p.tri([d[0], d[2], d[3]], [up, up, up], [wood, wood, wood]);
  }
  // The rubbing strake, a thick cream rope from the stem along both sides and round the stern.
  const edge = Array.from({ length: N + 1 }, (_, i) => i / N);
  p.rope([...edge.slice().reverse().map(t => at(t, 0)), ...edge.map(t => at(t, M))], 0.021, CREAM);
  const stern = linearOf(HULL) as V, back: V = [-1, 0, 0], mid: V = [at(0, 0)[0], 0, top(0) - 0.05];
  for (let k = 0; k < M; k++) p.tri([mid, at(0, k), at(0, k + 1)], [back, back, back], [stern, stern, stern]);
  // Car tyres for fenders, as every tug has.
  for (const s of [-1, 1]) for (const t of [0.24, 0.42, 0.6]) {
    const [x, , ] = at(t, 0), y = s * (beam(t) + 0.018), z = top(t) - 0.085, ring = (a: number): V => [x + Math.cos(a) * 0.036, y, z + Math.sin(a) * 0.036];
    p.rope(Array.from({ length: 12 }, (_, k) => ring((k / 12) * Math.PI * 2)), 0.016, DARK, true, 6);
  }
  const deck = z0 + 0.16;
  const slab = (x: number, z: number, box: V, r: number, hex: string) => { const l: Lump[] = [{ a: [x, 0, z], box, r, hex }]; skinMesh(p, new Skin(l), [x - box[0] - 0.06, -box[1] - 0.06, z - box[2] - 0.06], [x + box[0] + 0.06, box[1] + 0.06, z + box[2] + 0.06], 0.02); };
  // Wheelhouse forward, low cabin behind it, the funnel between.
  slab(0.06, deck + 0.13, [0.095, 0.1, 0.15], 0.03, CREAM); slab(0.065, deck + 0.29, [0.125, 0.125, 0.022], 0.02, BOTTOM);
  slab(-0.15, deck + 0.06, [0.13, 0.09, 0.075], 0.025, WOOD);
  for (const s of [-1, 1]) {
    const y = s * 0.099;
    for (const x of [0.022, 0.1]) { p.block(x - 0.031, y - 0.006, deck + 0.15, x + 0.031, y + 0.006, deck + 0.235, WOOD); p.block(x - 0.023, y - 0.01, deck + 0.158, x + 0.023, y + 0.01, deck + 0.227, '#8fd0ea'); }
    for (const x of [-0.21, -0.14]) { p.ball([x, s * 0.088, deck + 0.075], 0.03, CREAM, [1, 0.3, 1], undefined, 10); p.ball([x, s * 0.094, deck + 0.075], 0.021, '#8fd0ea', [1, 0.3, 1], undefined, 10); }
  }
  p.block(0.152, -0.07, deck + 0.158, 0.162, 0.07, deck + 0.227, '#8fd0ea');
  p.tube([-0.1, 0, deck + 0.1], [-0.105, 0, deck + 0.2], [-0.11, 0, deck + 0.3], 0.05, 0.046, HULL, undefined, 3, 14, false);
  p.tube([-0.107, 0, deck + 0.21], [-0.108, 0, deck + 0.235], [-0.109, 0, deck + 0.26], 0.0515, 0.0515, CREAM, undefined, 2, 14, false);
  p.tube([-0.11, 0, deck + 0.29], [-0.11, 0, deck + 0.3], [-0.11, 0, deck + 0.315], 0.054, 0.054, DARK, undefined, 1, 14, false); p.ball([-0.11, 0, deck + 0.312], 0.054, DARK, [1, 1, 0.15], undefined, 12);
  // The flag at the stern, leaning back.
  p.tube([-0.33, 0, deck + 0.02], [-0.36, 0, deck + 0.13], [-0.39, 0, deck + 0.26], 0.009, 0.009, WOOD, undefined, 2, 6);
  for (const [i, hex] of ['#c0392b', '#ffffff', '#2f5d9a'].entries()) p.block(-0.53, -0.005, deck + 0.215 - i * 0.034, -0.378 + i * 0.009, 0.005, deck + 0.249 - i * 0.034, hex);
}
/** A drop of the canals with a sloop on its head. */
const GRACHT: MascotLook = {
  name: 'gracht', arm: '#5cb7dc', hand: '#8fd3ec', shoulder: [0.42, 0.02, 0.66],
  lumps: [
    { a: [0, 0, 0.56], b: [0, 0, 1.06], r: 0.47, r2: 0.36, hex: '#5cb7dc', flat: 0.9, k: 0.05 },
    ...feet(0.2, '#3f97c0'),
  ],
  face: { z: 1.08, apart: 0.17, eye: 0.056, mouth: 'open' },
  extra: (p, skin) => {
    patch(p, skin, 0, 0.52, oval(0.29, 0.25), '#d8f1f8', 0.012, 9, 40);
    for (const z of [0.6, 0.45]) line(p, skin, Array.from({ length: 25 }, (_, i): [number, number] => { const x = (i / 24 - 0.5) * 0.4; return [x, z + Math.sin(x * 47) * 0.022]; }), 0.012, '#5cb7dc', 0.01);
    tug(p, 1.38);
  },
};
/** Who may be at the door; the shift goes round them in turn. */
export const MASCOTS: readonly MascotLook[] = [GRACHT, TULP, GEVEL, TRAM];
/** The seller is an oliebol: raisins, powdered sugar and all. */
export const BAKER: MascotLook = {
  name: 'oliebol', arm: '#cf8f45', hand: '#e0a75c', shoulder: [0.47, 0.02, 0.78],
  lumps: [
    { a: [-0.03, 0, 0.68], b: [0.03, 0, 0.74], r: 0.52, hex: '#cf8f45', flat: 0.92, k: 0.1 },
    { a: [0.2, 0, 0.94], r: 0.31, hex: '#cf8f45', k: 0.14 }, { a: [-0.24, 0, 0.52], r: 0.31, hex: '#cf8f45', k: 0.14 },
    ...([[0, 0, 1.15, 0.22], [0.24, 0.05, 1.1, 0.2], [-0.24, 0.06, 1.05, 0.19], [0.13, 0.24, 1.09, 0.13], [-0.1, 0.24, 1.08, 0.12], [-0.02, -0.22, 1.08, 0.2]] as const).map(([x, y, z, r]) => ({ a: [x, y, z] as V, r, hex: '#fffaf0', k: 0.06 })),
    ...feet(0.2, '#9c6530'),
  ],
  face: { z: 0.86, apart: 0.19, eye: 0.066, mouth: 'open' },
  extra: (p, skin) => { for (const [x, z] of [[-0.3, 0.52], [0.24, 0.48], [0.02, 0.42], [0.38, 0.66], [-0.14, 0.32], [-0.42, 0.74]]) patch(p, skin, x, z, oval(0.038, 0.028), '#4b2a16', 0.01, 2, 14); },
};
