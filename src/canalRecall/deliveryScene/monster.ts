/**
 * The monsters of the delivery shift: whoever opens the door for the
 * oliebollen, and the one who bakes them. Our own characters, each after
 * something of the city (the canal, a tulip, a stepped gable, the night, the
 * powdered sugar), not after anyone else's.
 *
 * Pure geometry, no three.js. A monster is sculpted from soft lumps that flow
 * into each other (a distance field, meshed once by surface nets), covered in
 * locks of fur, and given eyes, teeth and horns.
 *
 * Local frame as in kit.ts: metres, x right, +y the front, z up, feet at 0.
 */
import { linearOf } from '../markets/stallKit';

export interface SculptMesh { positions: Float32Array; colours: Float32Array; normals: Float32Array; triangles: number }
type V = [number, number, number];

/** A lump: a bar from `a` to `b` with round ends of those radii; `flat` presses it front to back. */
interface Lump { a: V; b?: V; r: number; r2?: number; hex: string; flat?: number; fur?: number; k?: number }
interface Eye { x: number; z: number; r: number; iris: string; lid?: number }
interface Horn { at: V; to: V; bend: V; r: number; hex: string; bands?: string }
interface Mouth { z: number; w: number; h: number; teeth: readonly { x: number; w: number; h: number; up?: boolean }[]; smile: number }
export interface MonsterLook {
  name: string;
  lumps: readonly Lump[];
  eyes: readonly Eye[];
  mouth: Mouth;
  horns?: readonly Horn[];
  /** The colour of the arms and hands, and of every second band on them. */
  arm: string; hand: string; armBand?: string;
  /** Shoulder: height, and how far to the side. */
  shoulder: V;
  extra?: (p: Paint) => void;
}

const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (p: V, q: V): V => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
const unit = (a: V): V => { const l = Math.sqrt(dot(a, a)) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
/** The same tuft in the same place every time. */
const dice = (i: number, k: number): number => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };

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
  /** A round, tapering tube along a bent line. */
  tube(from: V, bend: V, to: V, r0: number, r1: number, hex: string, bands?: string, steps = 10, sides = 9): void {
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
    this.ball(at(1), r1, hex, [1, 1, 1], undefined, 8);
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
  /** A tapering leaf or lock from `at`: `out` is the way it points at its root, `droop` where its tip bends to. */
  lock(at: V, out: V, droop: V, side: V, length: number, width: number, normal: V, root: V, tip: V): void {
    const mid = add(add(at, out, length * 0.55), normal, width * 0.25), end = add(mid, droop, length * 0.6);
    const a = add(at, side, -width / 2), b = add(at, side, width / 2), c = add(mid, side, -width * 0.36), d = add(mid, side, width * 0.36);
    const nl = unit(add(normal, side, -0.45)), nr = unit(add(normal, side, 0.45)), m = [0, 1, 2].map(i => (root[i] + tip[i]) / 2) as V;
    this.tri([a, d, b], [nl, nr, nr], [root, m, root]); this.tri([a, c, d], [nl, nl, nr], [root, m, m]); this.tri([c, end, d], [nl, normal, nr], [m, tip, m]);
  }
  done(): SculptMesh { return { positions: Float32Array.from(this.p), colours: Float32Array.from(this.c), normals: Float32Array.from(this.n), triangles: this.p.length / 9 }; }
}

/** A lump with the sums already done: this is asked some hundred thousand times for one monster. */
interface Ready { ax: number; ay: number; az: number; dx: number; dy: number; dz: number; over: number; r: number; dr: number; f: number; k: number }
const ready = (l: Lump): Ready => {
  const f = 1 / (l.flat ?? 1), b = l.b ?? l.a, dx = b[0] - l.a[0], dy = (b[1] - l.a[1]) * f, dz = b[2] - l.a[2];
  return { ax: l.a[0], ay: l.a[1], az: l.a[2], dx, dy, dz, over: 1 / (dx * dx + dy * dy + dz * dz || 1), r: l.r, dr: (l.r2 ?? l.r) - l.r, f, k: l.k ?? 0.07 };
};
/** Distance to a lump, close enough to mesh by. */
function far(l: Ready, x: number, y: number, z: number): number {
  const qx = x - l.ax, qy = (y - l.ay) * l.f, qz = z - l.az;
  const t = Math.max(0, Math.min(1, (qx * l.dx + qy * l.dy + qz * l.dz) * l.over)), ex = qx - l.dx * t, ey = qy - l.dy * t, ez = qz - l.dz * t;
  return Math.sqrt(ex * ex + ey * ey + ez * ez) - (l.r + l.dr * t);
}

const MOUTH = '#4a1220', TONGUE = '#d8576b', TOOTH = '#fff6e0';

/** The lumps as one skin, with a mouth cut into it. */
class Skin {
  private readonly colours: V[]; private readonly ready: Ready[];
  constructor(private readonly lumps: readonly Lump[], private readonly mouth: Mouth | null) {
    this.colours = lumps.map(l => linearOf(l.hex) as V); this.ready = lumps.map(ready);
    if (mouth) this.mouthY = this.front(0, mouth.z);
  }
  mouthY = 0;
  /** Inside the mouth below 0: a lens whose corners turn up. */
  bite(x: number, y: number, z: number): number {
    const m = this.mouth;
    if (!m) return 1;
    const u = x / m.w, w = (z - m.z - m.smile * u * u) / m.h, v = (y - this.mouthY) / 0.16;
    return (Math.sqrt(u * u + w * w + v * v) - 1) * m.h;
  }
  body(x: number, y: number, z: number): number {
    let d = 9;
    for (const l of this.ready) { const e = far(l, x, y, z), h = l.k - Math.abs(d - e); d = Math.min(d, e) - (h > 0 ? h * h / l.k * 0.25 : 0); }
    return d;
  }
  at(x: number, y: number, z: number): number { return Math.max(this.body(x, y, z), -this.bite(x, y, z)); }
  normal([x, y, z]: V, whole = true): V {
    const e = 0.012, f = whole ? (a: number, b: number, c: number) => this.at(a, b, c) : (a: number, b: number, c: number) => this.body(a, b, c), o = f(x, y, z);
    return unit([f(x + e, y, z) - o, f(x, y + e, z) - o, f(x, y, z + e) - o]);
  }
  /** Colour and length of fur, by the nearest lumps. */
  look([x, y, z]: V): { c: V; fur: number } {
    let sum = 0, fur = 0; const c: V = [0, 0, 0];
    this.ready.forEach((l, i) => {
      const d = far(l, x, y, z);
      if (d > 0.15) return;
      const w = Math.exp(-Math.max(d, -0.05) * 60); sum += w; fur += w * (this.lumps[i].fur ?? 0);
      for (let j = 0; j < 3; j++) c[j] += w * this.colours[i][j];
    });
    return sum ? { c: [c[0] / sum, c[1] / sum, c[2] / sum], fur: fur / sum } : { c: this.colours[0], fur: 0 };
  }
  /** How far forward the skin is at a place on the face. */
  front(x: number, z: number): number {
    for (let y = 0.7; y > -0.4; y -= 0.008) if (this.body(x, y, z) < 0) return y;
    return 0;
  }
}

/** Surface nets: one corner in every cell the skin passes through. */
function skinMesh(out: Paint, skin: Skin, lo: V, hi: V, step: number): V[] {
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
  const shade = new Map<V, { n: V; c: V }>(), dark = linearOf(MOUTH) as V;
  const of = (v: V) => { let s = shade.get(v); if (!s) shade.set(v, s = { n: skin.normal(v), c: skin.bite(...v) < 0.008 ? dark : skin.look(v).c }); return s; };
  const face = (a?: V, b?: V, c?: V, d?: V) => { if (a && b && c && d) for (const t of [[a, b, c], [a, c, d]] as [V, V, V][]) { const s = t.map(of); out.tri(t, [s[0].n, s[1].n, s[2].n], [s[0].c, s[1].c, s[2].c]); } };
  for (let k = 1; k + 1 < nz; k++) for (let j = 1; j + 1 < ny; j++) for (let i = 1; i + 1 < nx; i++) {
    const f = field[at(i, j, k)] < 0, g = (a: number, b: number, c: number) => corner.get(at(i - a, j - b, k - c));
    const turn = (o: boolean, a?: V, b?: V, c?: V, d?: V) => o ? face(a, b, c, d) : face(d, c, b, a);
    if (f !== field[at(i + 1, j, k)] < 0) turn(f, g(0, 1, 1), g(0, 0, 1), g(0, 0, 0), g(0, 1, 0));
    if (f !== field[at(i, j + 1, k)] < 0) turn(f, g(1, 0, 1), g(1, 0, 0), g(0, 0, 0), g(0, 0, 1));
    if (f !== field[at(i, j, k + 1)] < 0) turn(f, g(1, 1, 0), g(0, 1, 0), g(0, 0, 0), g(1, 0, 0));
  }
  return [...corner.values()];
}

/** Fur: overlapping locks that hang, lighter at the tip. `bare` keeps eyes and mouth free. */
function fur(out: Paint, skin: Skin, spots: readonly V[], step: number, bare: (p: V) => boolean): void {
  spots.forEach((p, i) => {
    const { c, fur: long } = skin.look(p);
    if (long < 0.02 || dice(i, 1) > Math.min(1, (step / 0.036) ** 2) || bare(p)) return;
    const n = skin.normal(p, false), down = unit(add([dice(i, 2) * 0.5 - 0.25, 0, -1], n, -dot([0, 0, -1], n) * 0.85));
    const side = unit(cross(n, down)), L = long * (0.75 + dice(i, 3) * 0.6), k = 0.72 + dice(i, 4) * 0.3;
    out.lock(add(p, n, -0.008), unit(add(down, n, 0.75)), unit(add(down, n, 0.05)), side, L, 0.036 + L * 0.2, n, c.map(v => v * k * 0.8) as V, c.map(v => Math.min(1, v * (k + 0.32) + 0.015)) as V);
  });
}

function eye(out: Paint, skin: Skin, e: Eye, fur: string): V {
  const y = skin.front(e.x, e.z) - e.r * 0.42, at: V = [e.x, y, e.z];
  // They look a little toward each other, and at whoever stands before them.
  const gaze = unit([-e.x * 0.35, 1, 0.02]);
  out.ball(at, e.r, '#fffdf6', [1, 1, 1], d => { const g = dot(d, gaze); return g > 0.972 ? '#15121a' : g > 0.89 ? e.iris : null; }, 36);
  out.ball(add(at, unit([gaze[0] - 0.22, gaze[1], gaze[2] + 0.26]), e.r * 0.93), e.r * 0.15, '#ffffff', [1, 1, 1], undefined, 8);
  // The lid: a cap of the monster's own colour, coming down as far as its mood says.
  const lid = e.lid ?? 0.5;
  const c = linearOf(fur) as V, S = 20;
  for (let i = 0; i < 6; i++) for (let j = 0; j < S; j++) {
    const dir = (a: number, b: number): V => { const t = (a / 6) * (Math.PI / 2) * lid * 1.5, f = (b / S) * Math.PI * 2, u: V = [Math.sin(t) * Math.cos(f), Math.sin(t) * Math.sin(f), Math.cos(t)], q = -0.35; return [u[0], u[1] * Math.cos(q) + u[2] * Math.sin(q), u[2] * Math.cos(q) - u[1] * Math.sin(q)]; };
    const q = [dir(i, j), dir(i, j + 1), dir(i + 1, j + 1), dir(i + 1, j)], v = q.map(d => add(at, d, e.r * 1.09));
    out.tri([v[0], v[1], v[2]], [q[0], q[1], q[2]], [c, c, c]); out.tri([v[0], v[2], v[3]], [q[0], q[2], q[3]], [c, c, c]);
  }
  return at;
}

const STEP = 0.036;

/** Where the hand is once the arm is held out (deliveryLayer turns it), from the monster's own origin. */
export const handOut = (m: MonsterLook): V => add(m.shoulder, [0.115, 0.55, -0.14]);

/** The monster, and its right arm apart (origin at its shoulder) so that it can wave and reach. */
export function monsterModel(m: MonsterLook): { body: SculptMesh; arm: SculptMesh } {
  const out = new Paint(), [sx, sy, sz] = m.shoulder, long = 0.06;
  // The left arm hangs, slightly forward.
  const left: Lump[] = [
    { a: [-sx + 0.04, sy, sz], b: [-sx - 0.1, sy + 0.05, sz - 0.3], r: 0.085, r2: 0.075, hex: m.arm, fur: long },
    { a: [-sx - 0.1, sy + 0.05, sz - 0.3], b: [-sx - 0.05, sy + 0.15, sz - 0.55], r: 0.075, r2: 0.07, hex: m.armBand ?? m.arm, fur: long },
    { a: [-sx - 0.05, sy + 0.17, sz - 0.62], r: 0.085, hex: m.hand },
    ...[-0.05, 0, 0.05].map(d => ({ a: [-sx - 0.05 + d, sy + 0.18, sz - 0.67] as V, b: [-sx - 0.05 + d * 1.5, sy + 0.21, sz - 0.76] as V, r: 0.03, r2: 0.025, hex: m.hand, k: 0.03 })),
  ];
  const skin = new Skin([...m.lumps, ...left], m.mouth), box = (ls: readonly Lump[], i: number, s: number) => s * Math.max(...ls.flatMap(l => [l.a, l.b ?? l.a].map(p => s * p[i] + Math.max(l.r, l.r2 ?? 0) + 0.08)));
  const all = [...m.lumps, ...left], lo = [0, 1, 2].map(i => box(all, i, -1)) as V, hi = [0, 1, 2].map(i => box(all, i, 1)) as V;
  const spots = skinMesh(out, skin, lo, hi, STEP), eyes = m.eyes.map(e => ({ at: eye(out, skin, e, m.lumps[0].hex), r: e.r }));
  const { mouth } = m;
  fur(out, skin, spots, STEP, p => skin.bite(...p) < 0.03 || eyes.some(e => p[1] > e.at[1] - e.r * 0.6 && Math.hypot(p[0] - e.at[0], p[2] - e.at[2]) < e.r * 1.25)
    || (p[1] > 0 && Math.abs(p[0]) < mouth.w * 0.95 && p[2] > mouth.z && p[2] < mouth.z + mouth.h + 0.09 + mouth.smile * (p[0] / mouth.w) ** 2));
  out.ball([0, skin.mouthY - 0.09, mouth.z - mouth.h * 0.62], mouth.w * 0.5, TONGUE, [1, 0.5, 0.42]);
  for (const t of mouth.teeth) {
    const lift = mouth.smile * (t.x / mouth.w) ** 2, edge = mouth.h * Math.sqrt(Math.max(0, 1 - (t.x / mouth.w) ** 2)) * (t.up ? -1 : 1), z = mouth.z + lift + edge, y = skin.front(t.x, z + (t.up ? -0.02 : 0.02)) - 0.03, dz = (t.up ? 1 : -1) * t.h;
    out.tube([t.x, y, z - dz * 0.35], [t.x, y + 0.02, z + dz * 0.4], [t.x, y + 0.012, z + dz], t.w / 2, t.w * 0.2, TOOTH, undefined, 5, 10);
  }
  for (const h of m.horns ?? []) out.tube(h.at, h.bend, h.to, h.r, h.r * 0.22, h.hex, h.bands, 12, 12);
  m.extra?.(out);

  const arm = new Paint(), bar: Lump[] = [
    { a: [-0.05, 0, -0.02], b: [0.16, 0.03, 0.2], r: 0.088, r2: 0.078, hex: m.arm, fur: long },
    { a: [0.16, 0.03, 0.2], b: [0.12, 0.05, 0.44], r: 0.076, r2: 0.07, hex: m.armBand ?? m.arm, fur: long },
    { a: [0.115, 0.05, 0.52], r: 0.085, hex: m.hand },
    ...[-0.055, 0, 0.055].map(d => ({ a: [0.115 + d, 0.05, 0.56] as V, b: [0.115 + d * 1.7, 0.06, 0.67] as V, r: 0.032, r2: 0.027, hex: m.hand, k: 0.03 })),
  ];
  const limb = new Skin(bar, null);
  fur(arm, limb, skinMesh(arm, limb, [0, 1, 2].map(i => box(bar, i, -1)) as V, [0, 1, 2].map(i => box(bar, i, 1)) as V, STEP), STEP, () => false);
  return { body: out.done(), arm: arm.done() };
}

/** Two legs with big three-toed feet. */
const legs = (x: number, top: number, r: number, hex: string, foot: string): Lump[] => [-1, 1].flatMap(s => [
  { a: [s * x, 0, top] as V, b: [s * x, 0.01, 0.12] as V, r, r2: r * 0.85, hex, fur: 0.055 },
  ...[-0.075, 0, 0.075].map(d => ({ a: [s * x + d * 0.5, 0.03, 0.07] as V, b: [s * x + d * 1.25, 0.2 - Math.abs(d) * 0.5, 0.055] as V, r: 0.06, r2: 0.055, hex: foot, k: 0.04 })),
]);
const FUR = 0.085;

/** Up from the canal: broad, wet green, eyes on top of the head and duckweed on it. */
const GRACHT: MonsterLook = {
  name: 'gracht', arm: '#1f8f86', armBand: '#2aa598', hand: '#f08a3c', shoulder: [0.33, 0.02, 1.12],
  lumps: [
    { a: [0, 0, 0.62], b: [0, 0, 1.2], r: 0.36, r2: 0.35, hex: '#1f8f86', flat: 0.85, fur: FUR },
    { a: [0, 0.16, 0.6], b: [0, 0.14, 0.82], r: 0.24, r2: 0.2, hex: '#bfe3b4', fur: 0.05 },
    { a: [-0.17, 0.05, 1.56], r: 0.14, hex: '#1f8f86', fur: 0.04 }, { a: [0.17, 0.05, 1.56], r: 0.14, hex: '#1f8f86', fur: 0.04 },
    { a: [-0.1, -0.12, 1.5], b: [0.1, -0.12, 1.5], r: 0.13, hex: '#8cc63f', fur: 0.09 },
    ...legs(0.17, 0.4, 0.13, '#1a7d77', '#f08a3c'),
  ],
  eyes: [{ x: -0.17, z: 1.6, r: 0.125, iris: '#f2b632', lid: 0.42 }, { x: 0.17, z: 1.6, r: 0.125, iris: '#f2b632', lid: 0.42 }],
  mouth: { z: 1.2, w: 0.27, h: 0.09, smile: 0.09, teeth: [{ x: -0.15, w: 0.07, h: 0.1, up: true }, { x: 0.15, w: 0.07, h: 0.1, up: true }] },
};
/** A tulip that got up: round and pink, one great eye, petals round its head. */
const TULP: MonsterLook = {
  name: 'tulp', arm: '#e8508a', armBand: '#f27aa6', hand: '#7cb342', shoulder: [0.36, 0.02, 0.98],
  lumps: [
    { a: [0, 0, 0.72], b: [0, 0, 1.12], r: 0.42, r2: 0.36, hex: '#e8508a', flat: 0.88, fur: 0.1 },
    ...legs(0.18, 0.4, 0.11, '#6aa339', '#7cb342'),
  ],
  eyes: [{ x: 0, z: 1.26, r: 0.2, iris: '#3f9be0', lid: 0.4 }],
  mouth: { z: 0.9, w: 0.24, h: 0.1, smile: 0.08, teeth: [{ x: -0.055, w: 0.09, h: 0.075 }, { x: 0.055, w: 0.09, h: 0.075 }] },
  extra: p => {
    // A tulip's cup, open at the front: each petal wide at its foot, bulging, and coming to a point.
    const petal = (a: number, foot: number, high: number, wide: number, hex: string) => {
      const c = linearOf(hex) as V, tip = linearOf('#fff0a8') as V, N = 9, M = 6, o: V = [Math.cos(a), Math.sin(a), 0], s: V = [-Math.sin(a), Math.cos(a), 0];
      const at = (i: number, j: number): V => { const t = i / N, u = (j / M) * 2 - 1, w = wide * Math.sin(Math.PI * (0.2 + 0.8 * t)) ** 0.75, d = foot + 0.1 * Math.sin(t * Math.PI * 0.85) - 0.07 * u * u; return [o[0] * d + s[0] * u * w, o[1] * d + s[1] * u * w - 0.03, 1.42 + t * high]; };
      for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
        const q = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)], n = [j, j + 1, j + 1, j].map(v => unit(add(add(o, s, ((v / M) * 2 - 1) * 0.6), [0, 0, 1], 0.15))), k = [i, i, i + 1, i + 1].map(v => c.map((x, z) => x + (tip[z] - x) * (v / N) ** 4 * 0.7) as V);
        p.tri([q[0], q[1], q[2]], [n[0], n[1], n[2]], [k[0], k[1], k[2]]); p.tri([q[0], q[2], q[3]], [n[0], n[2], n[3]], [k[0], k[2], k[3]]);
      }
    };
    for (const i of [-1, 0, 1]) petal(-Math.PI / 2 + i * 1.15, 0.13, 0.5, 0.19, '#ff9a2e');
    for (const i of [-1.5, -0.5, 0.5, 1.5]) petal(-Math.PI / 2 + i * 1.15, 0.19, 0.42, 0.18, '#ffc21f');
  },
};
/** A house that got up: brick, with a stepped gable on its head and lit windows for eyes. */
const GEVEL: MonsterLook = {
  name: 'gevel', arm: '#b4502f', armBand: '#cc6a3f', hand: '#f1e3c4', shoulder: [0.32, 0.02, 1.2],
  lumps: [
    { a: [-0.12, 0, 0.55], b: [-0.12, 0, 1.4], r: 0.26, hex: '#b4502f', fur: FUR }, { a: [0.12, 0, 0.55], b: [0.12, 0, 1.4], r: 0.26, hex: '#b4502f', fur: FUR },
    { a: [0, 0.13, 0.55], b: [0, 0.12, 0.72], r: 0.2, r2: 0.18, hex: '#e79a63', fur: 0.06 },
    { a: [-0.13, 0.24, 1.08], b: [0.13, 0.24, 1.08], r: 0.1, hex: '#cc6a3f' },
    ...legs(0.16, 0.36, 0.13, '#8e3d25', '#f1e3c4'),
  ],
  eyes: [{ x: -0.15, z: 1.47, r: 0.115, iris: '#ffb52e', lid: 0.62 }, { x: 0.15, z: 1.47, r: 0.115, iris: '#ffb52e', lid: 0.62 }],
  mouth: { z: 1.2, w: 0.25, h: 0.06, smile: 0.05, teeth: [-0.16, -0.055, 0.055, 0.16].map(x => ({ x, w: 0.075, h: 0.075, up: true })) },
  extra: p => {
    const steps: [number, number, number][] = [[0.3, 1.6, 1.71], [0.215, 1.71, 1.81], [0.13, 1.81, 1.91], [0.06, 1.91, 2.02]];
    for (const [w, a, b] of steps) { p.block(-w, -0.09, a - 0.04, w, 0.07, b, '#a5452a'); p.block(-w - 0.018, -0.105, b - 0.035, w + 0.018, 0.09, b, '#f1e3c4'); }
    p.ball([0, 0.075, 1.78], 0.05, '#ffcf5c', [1, 0.4, 1]);
  },
};
/** The night over the roofs: tall, violet, three eyes, curled horns and a scarf like a lamp. */
const NACHT: MonsterLook = {
  name: 'nacht', arm: '#5b3fa8', armBand: '#9a7be0', hand: '#2d2357', shoulder: [0.27, 0.02, 1.26],
  lumps: [
    { a: [0, 0, 0.62], b: [0, 0, 1.5], r: 0.34, r2: 0.25, hex: '#5b3fa8', flat: 0.9, fur: 0.11 },
    { a: [0, 0.15, 0.6], b: [0, 0.13, 0.85], r: 0.21, r2: 0.15, hex: '#a78be8', fur: 0.06 },
    ...legs(0.15, 0.4, 0.12, '#4b3391', '#2d2357'),
  ],
  eyes: [{ x: -0.15, z: 1.5, r: 0.085, iris: '#59d6a8', lid: 0.45 }, { x: 0.15, z: 1.5, r: 0.085, iris: '#59d6a8', lid: 0.45 }, { x: 0, z: 1.6, r: 0.1, iris: '#59d6a8', lid: 0.38 }],
  mouth: { z: 1.31, w: 0.19, h: 0.065, smile: 0.08, teeth: [{ x: -0.1, w: 0.05, h: 0.075 }, { x: 0.1, w: 0.05, h: 0.075 }] },
  horns: [-1, 1].map(s => ({ at: [s * 0.15, -0.03, 1.66] as V, bend: [s * 0.36, -0.05, 1.78] as V, to: [s * 0.27, 0.02, 2.02] as V, r: 0.06, hex: '#f3e2b3', bands: '#dcbf7c' })),
  extra: p => {
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2, b = ((i + 1) / 26) * Math.PI * 2, at = (t: number): V => [Math.cos(t) * 0.33, Math.sin(t) * 0.31, 1.13 + Math.sin(t) * -0.04];
      p.tube(at(a), at((a + b) / 2), at(b), 0.08, 0.08, i % 2 ? '#ffc93c' : '#f59f23', undefined, 1, 8);
    }
    p.tube([0.12, 0.35, 1.1], [0.15, 0.43, 0.95], [0.13, 0.42, 0.74], 0.075, 0.08, '#ffc93c', '#f59f23', 6, 8);
  },
};
/** Who may be at the door; the shift goes round them in turn. */
export const MONSTERS: readonly MonsterLook[] = [GRACHT, TULP, GEVEL, NACHT];
/** The baker, white with powdered sugar. */
export const BAKER: MonsterLook = {
  name: 'suiker', arm: '#f6efe2', hand: '#c98a4c', shoulder: [0.34, 0.02, 1.16],
  lumps: [
    { a: [0, 0, 0.6], b: [0, 0, 1.32], r: 0.38, r2: 0.31, hex: '#f6efe2', flat: 0.88, fur: 0.11 },
    { a: [0, 0.2, 1.24], r: 0.16, hex: '#dba869' },
    ...legs(0.17, 0.4, 0.13, '#e9dfcc', '#c98a4c'),
  ],
  eyes: [{ x: -0.13, z: 1.46, r: 0.09, iris: '#7a4a24', lid: 0.45 }, { x: 0.13, z: 1.46, r: 0.09, iris: '#7a4a24', lid: 0.45 }],
  mouth: { z: 1.2, w: 0.19, h: 0.07, smile: 0.07, teeth: [{ x: 0, w: 0.08, h: 0.06 }] },
  extra: p => { p.ball([0, -0.02, 1.68], 0.2, '#b8322a', [1, 0.95, 0.42]); p.ball([0, -0.02, 1.76], 0.05, '#fff6e0'); },
};
