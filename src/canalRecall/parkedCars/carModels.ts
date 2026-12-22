/**
 * Parked cars (lane street-realism, 2026-12-22): a handful of everyday body types as smooth lofted shells, drawn with
 * one shared vertex-colour material. Pure: no three.js.
 *
 * Local frame: metres, +x the nose, +y the driver's left, +z up, origin on the road under the middle of the car.
 * Faces in PAINT take the instance colour (the layer's shader); everything else keeps its own.
 */

export type V3 = readonly [number, number, number];
export type CarModelId = 'city' | 'hatch' | 'suv' | 'estate' | 'van';
export const CAR_MODEL_IDS: readonly CarModelId[] = ['city', 'hatch', 'suv', 'estate', 'van'];
export interface CarMesh { positions: Float32Array; normals: Float32Array; colours: Float32Array; triangles: number }

/** Linear magenta: "the instance's paint" (the street furniture and the terraces use the same mark). */
export const PAINT: V3 = [1, 0, 1];
const lin = (hex: string): V3 => [1, 3, 5].map(i => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2) as unknown as V3;
const TRIM = lin('#2b2d30'), TYRE = lin('#232426'), HUB = lin('#a9adb0'), WELL = lin('#17181a'), LAMP = lin('#f1f3ee'), TAIL = lin('#b8221f'), PLATE = lin('#f2b71c');
const GLASS_LOW = lin('#27333b'), GLASS_HIGH = lin('#6f8a99');

export interface CarShape {
  length: number; width: number; height: number;
  /** Heights: the sill, the bonnet at the windscreen and at the nose, the waist (bottom of the side glass), the tail. */
  sill: number; bonnet: number; nose: number; waist: number; tail: number;
  /** Along the car from the middle: windscreen foot and head, roof end, rear glass foot. */
  screenFoot: number; screenHead: number; roofEnd: number; rearFoot: number;
  /** Axles from the middle, wheel radius. */
  front: number; rear: number; wheel: number;
  /** Side panes: fractions along the glass where a pillar stands; a van's rear side is panelled. */
  pillars: readonly number[]; panelled?: boolean;
}

export const CAR_SHAPES: Readonly<Record<CarModelId, CarShape>> = {
  city: { length: 3.6, width: 1.65, height: 1.49, sill: 0.24, bonnet: 0.97, nose: 0.78, waist: 0.95, tail: 0.93, screenFoot: 0.98, screenHead: 0.34, roofEnd: -1.42, rearFoot: -1.70, front: 1.16, rear: -1.18, wheel: 0.29, pillars: [0.50] },
  hatch: { length: 4.15, width: 1.77, height: 1.47, sill: 0.23, bonnet: 0.97, nose: 0.74, waist: 0.95, tail: 0.95, screenFoot: 0.98, screenHead: 0.22, roofEnd: -1.45, rearFoot: -1.93, front: 1.27, rear: -1.29, wheel: 0.315, pillars: [0.44, 0.83] },
  suv: { length: 4.42, width: 1.84, height: 1.64, sill: 0.30, bonnet: 1.10, nose: 0.90, waist: 1.07, tail: 1.07, screenFoot: 1.02, screenHead: 0.32, roofEnd: -1.62, rearFoot: -2.06, front: 1.33, rear: -1.34, wheel: 0.355, pillars: [0.42, 0.80] },
  estate: { length: 4.66, width: 1.82, height: 1.48, sill: 0.22, bonnet: 0.96, nose: 0.73, waist: 0.94, tail: 0.94, screenFoot: 1.06, screenHead: 0.28, roofEnd: -1.90, rearFoot: -2.24, front: 1.42, rear: -1.37, wheel: 0.32, pillars: [0.36, 0.69] },
  van: { length: 4.95, width: 1.94, height: 1.97, sill: 0.30, bonnet: 1.17, nose: 0.93, waist: 1.16, tail: 1.16, screenFoot: 1.72, screenHead: 1.02, roofEnd: -2.36, rearFoot: -2.45, front: 1.55, rear: -1.45, wheel: 0.34, pillars: [0.27], panelled: true },
};

class Shell {
  private readonly p: number[] = []; private readonly c: number[] = []; private readonly group: number[] = [];
  /** Faces of one group shade as one smooth surface; an edge between groups stays sharp. */
  private g = 0;
  smooth(): void { this.g++; }
  tri(a: V3, b: V3, d: V3, ca: V3, cb = ca, cd = ca): void { this.p.push(...a, ...b, ...d); this.c.push(...ca, ...cb, ...cd); this.group.push(this.g); }
  /** a, b, d, e counter-clockwise from outside; `top` colours d and e. */
  quad(a: V3, b: V3, d: V3, e: V3, col: V3, top = col): void { this.tri(a, b, d, col, col, top); this.tri(a, d, e, col, top, top); }
  done(crease = Math.cos(48 * Math.PI / 180)): CarMesh {
    const n = this.p.length / 9, face = new Float32Array(n * 3), at = new Map<string, number[]>(), key = (i: number, g: number) => `${g}|${[0, 1, 2].map(k => Math.round(this.p[i * 3 + k] * 2000)).join()}`;
    for (let t = 0; t < n; t++) {
      const o = t * 9, P = this.p, u = [P[o + 3] - P[o], P[o + 4] - P[o + 1], P[o + 5] - P[o + 2]], v = [P[o + 6] - P[o], P[o + 7] - P[o + 1], P[o + 8] - P[o + 2]];
      face[t * 3] = u[1] * v[2] - u[2] * v[1]; face[t * 3 + 1] = u[2] * v[0] - u[0] * v[2]; face[t * 3 + 2] = u[0] * v[1] - u[1] * v[0];
      for (let k = 0; k < 3; k++) { const id = key(t * 3 + k, this.group[t]); (at.get(id) ?? at.set(id, []).get(id)!).push(t); }
    }
    const normals = new Float32Array(n * 9), len = (t: number) => Math.hypot(face[t * 3], face[t * 3 + 1], face[t * 3 + 2]) || 1;
    for (let t = 0; t < n; t++) for (let k = 0; k < 3; k++) {
      let x = 0, y = 0, z = 0; const lt = len(t);
      for (const o of at.get(key(t * 3 + k, this.group[t]))!) {
        const dot = (face[t * 3] * face[o * 3] + face[t * 3 + 1] * face[o * 3 + 1] + face[t * 3 + 2] * face[o * 3 + 2]) / (lt * len(o));
        if (dot >= crease) { x += face[o * 3]; y += face[o * 3 + 1]; z += face[o * 3 + 2]; }
      }
      const l = Math.hypot(x, y, z) || 1; normals.set([x / l, y / l, z / l], (t * 3 + k) * 3);
    }
    return { positions: Float32Array.from(this.p), normals, colours: Float32Array.from(this.c), triangles: n };
  }
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const ease = (t: number) => { const u = Math.max(0, Math.min(1, t)); return u * u * (3 - 2 * u); };

/** One side of the body's cross-section at `x`: from the sill up over the shoulder to the centre line. */
function section(s: CarShape, x: number): V3[] {
  const half = s.length / 2, toEnd = half - Math.abs(x), front = x > 0;
  // The nose and the tail draw in over the last half metre, in plan and in height.
  const round = Math.sqrt(1 - (1 - Math.min(1, toEnd / 0.55)) ** 2 * 0.62), w = s.width / 2 * mix(0.76, 1, Math.min(1, (round - 0.6) / 0.4));
  const top = front
    ? (x > s.screenFoot ? mix(s.bonnet, s.nose, ease((x - s.screenFoot) / (half - s.screenFoot)) ** 1.3) : s.bonnet)
    : (x < s.rearFoot ? mix(s.tail, s.tail - 0.10, (s.rearFoot - x) / Math.max(0.01, half + s.rearFoot)) : s.waist);
  const low = s.sill + 0.07 * (1 - Math.min(1, toEnd / 0.3)), h = top - low;
  return [
    [x, w * 0.93, low], [x, w * 0.99, low + h * 0.24], [x, w, low + h * 0.55], [x, w * 0.965, low + h * 0.86],
    [x, w * 0.90, top - 0.012], [x, w * 0.45, top + 0.028], [x, 0, top + 0.036],
  ];
}

function body(m: Shell, s: CarShape, stations: number): void {
  const half = s.length / 2, xs = [-half, -half + 0.06, -half + 0.2, -half + 0.5];
  for (let i = 1; i < stations; i++) xs.push(mix(-half + 0.5, half - 0.6, i / stations));
  xs.push(half - 0.6, half - 0.28, half - 0.09, half);
  const rings = xs.map(x => section(s, x)), other = (p: V3): V3 => [p[0], -p[1], p[2]];
  m.smooth();
  for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k + 1 < rings[i].length; k++) {
    const a = rings[i], b = rings[i + 1], col = k === 0 ? TRIM : PAINT;
    // Left side looks out along +y: nose to the right of the tail when the sill is down.
    m.quad(b[k], a[k], a[k + 1], b[k + 1], col);
    m.quad(other(a[k]), other(b[k]), other(b[k + 1]), other(a[k + 1]), col);
  }
  for (const [r, nose] of [[rings[0], false], [rings[rings.length - 1], true]] as const) {
    m.smooth();
    for (let k = 0; k + 1 < r.length; k++) {
      const a = r[k], b = r[k + 1], col = k === 0 ? TRIM : PAINT;
      if (nose) m.quad(other(a), a, b, other(b), col); else m.quad(a, other(a), other(b), b, col);
    }
  }
}

/** A four-cornered face cut on a grid, so a pane and its frame share edges and nothing lies over anything. */
function pane(m: Shell, c: readonly [V3, V3, V3, V3], us: readonly number[], vs: readonly number[], glass: (i: number, j: number) => boolean): void {
  const at = (u: number, v: number) => lerp3(lerp3(c[0], c[1], u), lerp3(c[3], c[2], u), v);
  for (let i = 0; i + 1 < us.length; i++) for (let j = 0; j + 1 < vs.length; j++) {
    const g = glass(i, j);
    m.quad(at(us[i], vs[j]), at(us[i + 1], vs[j]), at(us[i + 1], vs[j + 1]), at(us[i], vs[j + 1]), g ? GLASS_LOW : PAINT, g ? GLASS_HIGH : PAINT);
  }
}

function cabin(m: Shell, s: CarShape, near: boolean): void {
  const foot = s.width / 2 * 0.90, head = s.width / 2 * (s.panelled ? 0.84 : 0.70), z0 = s.waist, roof = s.height - 0.045;
  const zf = s.bonnet + 0.01, zr = s.tail - 0.005;
  const waistAt = (x: number) => Math.min(foot, section(s, x)[4][1]);
  const A: V3 = [s.screenFoot, waistAt(s.screenFoot), zf], B: V3 = [s.screenHead, head, roof], C: V3 = [s.roofEnd, head, roof], D: V3 = [s.rearFoot, waistAt(s.rearFoot), zr];
  const r = (p: V3): V3 => [p[0], -p[1], p[2]];
  const inner = (i: number, j: number) => i === 1 && j === 1;
  m.smooth(); pane(m, [r(A), A, B, r(B)], [0, 0.05, 0.95, 1], [0, 0.04, 0.93, 1], inner);
  m.smooth(); pane(m, [D, r(D), r(C), C], [0, 0.09, 0.91, 1], s.panelled ? [0, 0.12, 0.88, 1] : [0, 0.08, 0.90, 1], inner);
  // Side glass between the slanting ends: columns at the pillars.
  const cuts = [0.045, ...s.pillars.flatMap(p => [p - 0.018, p + 0.018]), s.pillars.length > 1 || s.panelled ? 0.93 : 0.9];
  const us = [0, ...cuts, 1], vs = [0, 0.05, 0.88, 1], first = s.panelled ? 1 : 99;
  const isGlass = (i: number, j: number) => j === 1 && i % 2 === 1 && i <= first;
  m.smooth(); pane(m, [A, D, C, B], us, vs, isGlass);
  m.smooth(); pane(m, [r(D), r(A), r(B), r(C)], us.map(u => 1 - u).reverse(), vs, (i, j) => isGlass(us.length - 2 - i, j));
  // The roof, crowned: its rim is the panes' heads.
  m.smooth();
  const n = near ? 5 : 1, k = near ? 6 : 2, top = (i: number, j: number): V3 => {
    const u = i / n, v = j / k * 2 - 1;
    return [mix(s.roofEnd, s.screenHead, u), v * head, roof + 0.045 * (1 - v * v) * (near ? Math.min(1, 0.55 + Math.sin(u * Math.PI)) : 1)];
  };
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) m.quad(top(i, j), top(i + 1, j), top(i + 1, j + 1), top(i, j + 1), PAINT);
  // The gap a crowned roof leaves over the straight screen heads.
  for (let j = 0; j < k; j++) {
    const f = (i: number, jj: number): V3 => { const p = top(i, jj); return [p[0], p[1], roof]; };
    m.quad(f(n, j), f(n, j + 1), top(n, j + 1), top(n, j), PAINT); m.quad(f(0, j + 1), f(0, j), top(0, j), top(0, j + 1), PAINT);
  }
}

function disc(m: Shell, x: number, y: number, z: number, r: number, side: 1 | -1, n: number, col: V3, from = 0, to = 1): void {
  for (let i = 0; i < n; i++) {
    const a = mix(from, to, i / n) * Math.PI * 2, b = mix(from, to, (i + 1) / n) * Math.PI * 2;
    const p: V3 = [x + Math.cos(a) * r, y, z + Math.sin(a) * r], q: V3 = [x + Math.cos(b) * r, y, z + Math.sin(b) * r];
    if (side > 0) m.tri([x, y, z], q, p, col); else m.tri([x, y, z], p, q, col);
  }
}

function wheels(m: Shell, s: CarShape, near: boolean): void {
  const n = near ? 16 : 8;
  for (const x of [s.front, s.rear]) for (const side of [1, -1] as const) {
    const out = side * (s.width / 2 + 0.004), face = side * (s.width / 2 + 0.016), inn = side * (s.width / 2 - 0.2), R = s.wheel;
    m.smooth(); disc(m, x, out, R + 0.02, R + 0.055, side, near ? 12 : 6, WELL, -0.03, 0.53);
    m.smooth();
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2, p = (t: number, y: number): V3 => [x + Math.cos(t) * R, y, R + Math.sin(t) * R];
      if (side > 0) m.quad(p(b, inn), p(a, inn), p(a, face), p(b, face), TYRE); else m.quad(p(a, inn), p(b, inn), p(b, face), p(a, face), TYRE);
    }
    m.smooth(); disc(m, x, face, R, R, side, n, TYRE);
    if (!near) { disc(m, x, face + side * 0.006, R, R * 0.62, side, n, HUB); continue; }
    m.smooth();
    // Five broad spokes: dark gaps between them read as a rim at bike distance.
    for (let i = 0; i < 5; i++) disc(m, x, face + side * 0.006, R, R * 0.66, side, 2, HUB, (i + 0.12) / 5, (i + 0.78) / 5);
    disc(m, x, face + side * 0.01, R, R * 0.2, side, 8, HUB);
  }
}

/** Half the body's width at `x` and height `z`, along the section's straight pieces. */
function halfAt(s: CarShape, x: number, z: number): number {
  const r = section(s, x);
  for (let k = 0; k + 1 < r.length; k++) if (z <= r[k + 1][2]) return mix(r[k][1], r[k + 1][1], Math.max(0, Math.min(1, (z - r[k][2]) / Math.max(1e-4, r[k + 1][2] - r[k][2]))));
  return 0;
}

/** A small patch lying a centimetre proud of the nose or the tail, wrapped round the corner in short pieces. */
function badge(m: Shell, s: CarShape, nose: boolean, y0: number, y1: number, z0: number, z1: number, col: V3, top = col): void {
  const sign = nose ? 1 : -1, n = Math.max(1, Math.ceil((Math.max(Math.abs(y0), Math.abs(y1)) - s.width * 0.36) / 0.035));
  const at = (y: number, z: number): V3 => {
    let q = s.length / 2;
    while (q > s.length / 2 - 0.6 && halfAt(s, sign * q, z) < Math.abs(y)) q -= 0.005;
    return [sign * (q + 0.018), y * (1 + 0.018 / Math.max(0.3, Math.abs(y))), z];
  };
  // Two rows where it goes round the corner: the body bends over the lamp's height too.
  const rows = n > 1 ? 2 : 1;
  for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) {
    const a = mix(y0, y1, i / n), b = mix(y0, y1, (i + 1) / n), lo = mix(z0, z1, j / rows), hi = mix(z0, z1, (j + 1) / rows);
    if (nose) m.quad(at(a, lo), at(b, lo), at(b, hi), at(a, hi), col, top); else m.quad(at(b, lo), at(a, lo), at(a, hi), at(b, hi), col, top);
  }
}

function details(m: Shell, s: CarShape, near: boolean): void {
  const w = s.width / 2;
  m.smooth();
  const nz = s.nose - 0.16, tz = s.tail - 0.30;
  for (const k of [1, -1]) {
    const [a, b] = k > 0 ? [w * 0.52, w * 0.93] : [-w * 0.93, -w * 0.52];
    badge(m, s, true, a, b, nz, nz + 0.12, LAMP);
    if (s.panelled) badge(m, s, false, ...(k > 0 ? [w * 0.72, w * 0.88] as const : [-w * 0.88, -w * 0.72] as const), tz - 0.05, tz + 0.28, TAIL);
    else badge(m, s, false, a, b, tz + 0.04, tz + 0.2, TAIL);
  }
  badge(m, s, true, -0.26, 0.26, s.sill + 0.17, s.sill + 0.28, PLATE);
  badge(m, s, false, -0.26, 0.26, s.sill + 0.24, s.sill + 0.35, PLATE);
  if (!near) return;
  badge(m, s, true, -w * 0.42, w * 0.42, nz + 0.0, nz + 0.09, TRIM);
  // Door mirrors.
  for (const k of [1, -1]) {
    const x = s.screenFoot - 0.32, y0 = w * 0.92, y1 = w + 0.13, z = s.waist + 0.02, q = (dx: number, y: number, dz: number): V3 => [x + dx, k * y, z + dz];
    const f = (a: V3, b: V3, c: V3, d: V3, col: V3) => (k > 0 ? m.quad(a, b, c, d, col) : m.quad(d, c, b, a, col));
    m.smooth();
    f(q(0.1, y1, 0), q(0.1, y0, 0), q(0.1, y0, 0.13), q(0.1, y1, 0.13), PAINT); f(q(0, y0, 0), q(0, y1, 0), q(0, y1, 0.13), q(0, y0, 0.13), GLASS_HIGH);
    f(q(0, y1, 0), q(0.1, y1, 0), q(0.1, y1, 0.13), q(0, y1, 0.13), PAINT); f(q(0, y0, 0.13), q(0, y1, 0.13), q(0.1, y1, 0.13), q(0.1, y0, 0.13), PAINT);
  }
}

const cache = new Map<string, CarMesh>();
/** `lo`: the twin drawn away from the rider. */
export function carModel(id: CarModelId, lo = false): CarMesh {
  const key = `${id}${lo ? '-lo' : ''}`, hit = cache.get(key); if (hit) return hit;
  const s = CAR_SHAPES[id], m = new Shell();
  body(m, s, lo ? 1 : 7); cabin(m, s, !lo); wheels(m, s, !lo); details(m, s, !lo);
  const out = m.done(); cache.set(key, out); return out;
}
