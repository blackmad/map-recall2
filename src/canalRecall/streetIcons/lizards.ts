// "Blauw Jan" (Hans van Houwelingen, 1994): bronze iguanas, monitor lizards and agamas on the Kleine-Gartmanplantsoen by
// the Leidseplein, put back in 2021 on the raised lawn over the bicycle parking. The bed's outline and 35 of the 40 lizards
// were read off the 2026 aerial (PDOK) and checked in the panoramas of 2024-12-11 and 2025-07-14 (Gemeente Amsterdam,
// CC BY 4.0); poses follow photographs on Wikimedia Commons, looked at and not copied. The other five are not in sight
// from the street and are left out. Local frame: metres east and north of LIZARD_BED.at, z up from the paving.
import { IconSoup, offsetFrom, yawOf, type IconArrays, type V } from './soup';

export const LIZARD_BED = { id: 'lizards-leidseplein', at: offsetFrom(52.36304, 4.88372, 0, 0), /** The rim's top, and the lawn's just under it. */ rim: 0.45, lawn: 0.43 };
type EN = [number, number];
export type LizardKind = 'iguana' | 'monitor' | 'agama';
export interface Lizard {
  /** Metres east and north of the bed's origin, under the belly. */
  at: EN;
  /** The way the head points, degrees. */
  bearing: number; kind: LizardKind;
  /** How far the head is raised, 0 to 1; how far neck and tail turn to the left (right when negative), -1 to 1. */
  neck: number; turn: number; tail: number;
  /** Snout to tail tip in metres when stretched out. */
  length: number;
}
const L = (e: number, n: number, bearing: number, kind: LizardKind, neck: number, turn: number, tail: number, length: number): Lizard => ({ at: [e, n], bearing, kind, neck, turn, tail, length });
/** On the granite: the west side from the point southwards, then the north-east side. */
export const RIM_LIZARDS: readonly Lizard[] = [
  L(-8.15, 11.6, 345, 'monitor', 0.6, 0.3, 0.4, 1.25), L(-7.5, 9.2, 352, 'agama', 0.4, -0.2, 0.2, 1.05), L(-7.3, 8.1, 340, 'agama', 0.5, 0.3, -0.3, 1.0),
  L(-6.85, 5, 352, 'monitor', 0.9, 0.2, -0.8, 1.45), L(-6.35, 1.6, 174, 'agama', 0.3, 0.1, 0.2, 1.1), L(-6.05, 0.3, 350, 'monitor', 0.5, -0.2, 0.3, 1.45),
  L(-5.65, -2.4, 355, 'monitor', 0.8, 0.3, 0.3, 1.3), L(-5.05, -5.3, 176, 'agama', 0.5, 0.2, -0.1, 1.1), L(-4.85, -6.4, 168, 'iguana', 0.35, 0.2, 0.1, 1.15),
  L(-2.1, 8.3, 312, 'monitor', 0.9, 0.2, 0.5, 1.35), L(-0.65, 7.15, 126, 'agama', 0.35, -0.2, 0.05, 1.3), L(0.4, 6.4, 306, 'agama', 0.3, 0.2, 0.1, 1.05),
  L(3.4, 4.3, 310, 'iguana', 0.4, 0, 0.1, 1.05), L(6.1, 2, 304, 'agama', 0.4, 0.2, -0.2, 1.05), L(7.1, 1.15, 132, 'monitor', 0.6, -0.1, 0.3, 1.2),
];
export const LAWN_LIZARDS: readonly Lizard[] = [
  L(-4.95, 8.8, 300, 'monitor', 0.6, 0.2, -0.6, 1.2), L(-4.9, 6.9, 20, 'monitor', 0.8, 0.1, 0.3, 1.2), L(-3.2, 3.7, 222, 'iguana', 0.3, 0.4, -0.7, 1.15), L(-2.5, 4.3, 292, 'iguana', 0.45, -0.3, 0.8, 1.15),
  L(-0.3, 2.8, 268, 'iguana', 0.4, 0.2, 0.2, 1.1), L(0.45, 3.4, 128, 'agama', 0.35, 0.1, 0.1, 1.2), L(-2.6, -0.2, 300, 'agama', 0.5, 0.1, 0.2, 1.1), L(-4.6, 0.6, 100, 'agama', 0.4, 0.2, 0.4, 1.0),
  L(0.7, -2.9, 145, 'iguana', 0.4, 0, 0.2, 1.1), L(0.1, -3.7, 96, 'iguana', 0.35, 0.1, -0.2, 1.15), L(1.75, -4, 298, 'iguana', 0.4, 0.1, 0.1, 1.15), L(2.6, -3.5, 60, 'monitor', 0.7, 0, 0.3, 1.15),
  L(4.7, -2.8, 20, 'monitor', 0.9, 0.3, 0.6, 1.1), L(6.9, -0.5, 152, 'agama', 0.4, 0.2, 0.2, 1.05), L(6.6, -2.1, 268, 'iguana', 0.35, 0, 0.2, 1.1), L(7.9, -2.1, 132, 'agama', 0.4, -0.2, 0.1, 1.1),
  L(-2.3, -6.3, 142, 'agama', 0.5, 0.1, 0.2, 1.1), L(-2.55, -8.3, 286, 'monitor', 1, -0.2, 0.4, 1.15), L(-1.4, -8.4, 246, 'monitor', 0.8, 0.2, 0.2, 1.3), L(3, -6.5, 72, 'agama', 0.4, 0, 0.3, 1.05),
];
export const LIZARDS: readonly Lizard[] = [...RIM_LIZARDS, ...LAWN_LIZARDS];

/** Points of the bed, corner by corner: the granite's outside and inside, then the wall over the parking's ramp. */
export const RIM_OUTSIDE: readonly EN[] = [[-4.95, -10.6], [-5.8, -5], [-6.55, 0], [-7.6, 6.5], [-8.75, 14.1], [-4, 10.3], [0, 7.3], [4, 4.45], [8, 1.35], [10.2, -0.5]];
export const RIM_INSIDE: readonly EN[] = [[-3.8, -10.6], [-4.55, -5], [-5.4, 0], [-6.4, 6.5], [-7.55, 12], [-4, 9.15], [0, 6.1], [4, 3.15], [8, 0.15], [9.7, -1.4]];
const RAMP_WALL: readonly EN[] = [[9.95, -1.45], [8, -4.2], [5.5, -6.8], [3, -8.7], [0, -10], [-3.8, -10.9]];
const GRANITE = ['#b9b7b1', '#b3b1ab', '#bebcb6'], JOINT = '#8d8b86', GRASS = ['#477042', '#436b3d', '#4c7647', '#406638'];
const COLOURS: Record<LizardKind, { back: string; side: string; belly: string }> = {
  iguana: { back: '#66695c', side: '#53564b', belly: '#3b3d36' }, monitor: { back: '#63564a', side: '#4e443b', belly: '#38312b' }, agama: { back: '#54504d', side: '#423f3d', belly: '#302e2d' },
};

/** A place on the body: where, half as wide and half as high. */
interface Ring { c: V; w: number; h: number }
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const cross = (p: V, q: V): V => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
const unit = (v: V): V => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };

/** A skin over the rings, closed at both ends. `hex` gets how far a face looks up, -1 to 1. */
function skin(s: IconSoup, rings: readonly Ring[], sides: number, hex: (up: number) => string): void {
  const loops = rings.map((r, i) => {
    const a = rings[Math.max(0, i - 1)].c, b = rings[Math.min(rings.length - 1, i + 1)].c, f = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
    const left = unit(Math.abs(f[2]) > 0.95 ? [0, 1, 0] : cross([0, 0, 1], f)), up = cross(f, left);
    return Array.from({ length: sides }, (_, k): V => { const t = k / sides * Math.PI * 2, x = Math.cos(t) * r.w, z = Math.sin(t) * r.h; return [r.c[0] + left[0] * x + up[0] * z, r.c[1] + left[1] * x + up[1] * z, r.c[2] + left[2] * x + up[2] * z]; });
  });
  const shade = (k: number): string => hex(Math.sin((k + 0.5) / sides * Math.PI * 2));
  for (let i = 0; i + 1 < loops.length; i++) for (let k = 0; k < sides; k++) { const n = (k + 1) % sides; s.quad(loops[i][k], loops[i][n], loops[i + 1][n], loops[i + 1][k], shade(k)); }
  const first = loops[0], last = loops[loops.length - 1];
  for (let k = 0; k < sides; k++) { const n = (k + 1) % sides; s.tri(rings[0].c, first[n], first[k], shade(k)); s.tri(rings[rings.length - 1].c, last[k], last[n], shade(k)); }
}

/** One bronze lizard, head along +x, belly over the origin, feet on z = 0. */
export function lizardModel(z: Lizard): IconSoup {
  const s = new IconSoup(), c = COLOURS[z.kind], hex = (up: number): string => up > 0.55 ? c.back : up < -0.55 ? c.belly : c.side;
  const iguana = z.kind === 'iguana', monitor = z.kind === 'monitor';
  // Proportions of a metre: iguanas are deep and blunt, monitors long in neck and tail, agamas flat and broad.
  const thick = iguana ? 1.18 : monitor ? 0.98 : 1, flat = iguana ? 1.12 : monitor ? 0.92 : 0.8, neckLong = iguana ? 0.09 : monitor ? 0.17 : 0.1, girth = 0.058 * thick;
  const low = 0.062 * flat + 0.012;
  const rings: Ring[] = [];
  // Tail, tip first: it lies on the ground and swings to one side, long tails in an S.
  const TAIL = 14, tailLong = 0.56;
  for (let i = 0; i < TAIL; i++) {
    const t = 1 - i / TAIL, r = lerp(girth * 0.62, 0.005, Math.pow(t, 0.75));
    const x = -0.17 - tailLong * (t - 0.22 * Math.abs(z.tail) * t * t), y = z.tail * (0.3 * t * t - (monitor ? 0.26 * Math.pow(t, 4) : 0));
    rings.push({ c: [x, y, lerp(low * 0.85, r * 0.9, Math.min(1, t * 2.2))], w: r, h: r * (iguana ? 1.15 : 0.95) });
  }
  // Trunk, from the hips to the shoulders.
  for (const [x, w, h, lift] of [[-0.165, 0.68, 0.72, 0], [-0.12, 0.85, 0.85, 0.004], [-0.06, 1.08, 1, 0.006], [0.01, 1.14, 1.05, 0.012], [0.07, 1.02, 1, 0.022], [0.12, 0.84, 0.92, 0.034]] as const)
    rings.push({ c: [x, 0, low + lift * (1 + z.neck)], w: girth * w, h: girth * h * flat });
  // Neck and head bend up, then level off; the head turns to one side.
  const rise = lerp(0.12, 1.15, z.neck); let p: V = [0.12, 0, low + 0.034 * (1 + z.neck)], yaw = 0;
  const step = (d: number, pitch: number, w: number, h: number): void => {
    yaw += z.turn * d * 4.2; p = [p[0] + Math.cos(yaw) * Math.cos(pitch) * d, p[1] + Math.sin(yaw) * Math.cos(pitch) * d, p[2] + Math.sin(pitch) * d];
    rings.push({ c: p, w: girth * w, h: girth * h });
  };
  for (const [k, w, h] of [[0.7, 0.66, 0.78], [1, 0.52, 0.64], [0.85, 0.5, 0.6]] as const) step(neckLong / 3, rise * k, w * (iguana ? 1.12 : 1), h * (iguana ? 1.2 : 1));
  const throat = p, level = rise * 0.28, scale = monitor ? 1.1 : 1;
  for (const [d, w, h] of (iguana ? [[0.02, 0.68, 0.8], [0.026, 0.72, 0.78], [0.03, 0.54, 0.6], [0.03, 0.4, 0.42], [0.012, 0.27, 0.27]] : [[0.022, 0.62, 0.56], [0.028, 0.64, 0.56], [0.028, 0.5, 0.42], [0.026, 0.35, 0.3], [0.012, 0.2, 0.18]]) as [number, number, number][]) step(d * scale, level, w, h);
  skin(s, rings, 10, hex);
  // Eyes under a brow, set in the widest part of the head.
  const eye = rings[rings.length - 4], ahead = [Math.cos(yaw), Math.sin(yaw)], side = [-ahead[1], ahead[0]];
  for (const k of [-1, 1]) s.blob([eye.c[0] + side[0] * eye.w * 0.8 * k + ahead[0] * 0.006, eye.c[1] + side[1] * eye.w * 0.8 * k + ahead[1] * 0.006, eye.c[2] + eye.h * 0.52], [0.011, 0.009, 0.01], c.belly, 6);
  if (iguana) {
    // The comb of spines from the nape to half way down the tail, and the flap of skin under the throat.
    for (let i = rings.length - 7; i > 5; i--) for (const f of [0, 0.5]) {
      const a = rings[i], b = rings[i - 1], x = [0, 1, 2].map(k => lerp(a.c[k], b.c[k], f)) as V, top = x[2] + lerp(a.h, b.h, f) * 0.94, tall = i > TAIL ? 0.02 : 0.011;
      const d = unit([b.c[0] - a.c[0], b.c[1] - a.c[1], 0]), w = 0.011;
      const q: V = [x[0] - d[0] * w, x[1] - d[1] * w, top], r: V = [x[0] + d[0] * w, x[1] + d[1] * w, top], tip: V = [x[0] + d[0] * w * 1.3, x[1] + d[1] * w * 1.3, top + tall];
      s.tri(q, r, tip, c.back); s.tri(r, q, tip, c.back);
    }
    const a = rings[rings.length - 8].c, b = rings[rings.length - 3].c, drop: V = [lerp(a[0], b[0], 0.4), lerp(a[1], b[1], 0.4), Math.max(0.02, Math.min(a[2], b[2]) - 0.075)];
    s.tri(a, b, drop, c.side); s.tri(b, a, drop, c.side);
  }
  // Legs: thigh out and up, shin down to a spread hand of five.
  const limb = girth * (iguana ? 0.4 : 0.34);
  for (const k of [-1, 1]) for (const front of [true, false]) {
    const x = front ? 0.105 : -0.135, hip: V = [x, k * girth * 0.3, low + (front ? 0.024 : 0.004)], stride = (front ? 0.02 : 0.03) * k * (z.turn >= 0 ? 1 : -1);
    const knee: V = front ? [x - 0.012 + stride, k * (girth + 0.05), low + 0.012] : [x + 0.045 + stride, k * (girth + 0.06), low + 0.018], foot: V = front ? [x + 0.035 + stride, k * (girth + 0.075), 0.013] : [x - 0.02 + stride, k * (girth + 0.09), 0.013];
    const mid = (a: V, b: V, f: number): V => [lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)];
    skin(s, [{ c: hip, w: limb * 1.4, h: limb * 1.4 }, { c: mid(hip, knee, 0.55), w: limb * 1.2, h: limb * 1.15 }, { c: knee, w: limb * 0.85, h: limb * 0.85 }, { c: mid(knee, foot, 0.6), w: limb * 0.72, h: limb * 0.72 }, { c: foot, w: limb * 0.8, h: 0.011 }], 6, hex);
    const out = Math.atan2(k * (front ? 0.55 : 0.75), front ? 0.8 : 0.65);
    for (let t = -2; t <= 2; t++) {
      const a = out + t * 0.36, long = (front ? 0.05 : 0.062) * (1 - Math.abs(t) * 0.12), tip: V = [foot[0] + Math.cos(a) * long, foot[1] + Math.sin(a) * long, 0.003];
      skin(s, [{ c: foot, w: 0.008, h: 0.009 }, { c: [lerp(foot[0], tip[0], 0.6), lerp(foot[1], tip[1], 0.6), 0.011], w: 0.006, h: 0.007 }, { c: tip, w: 0.0015, h: 0.002 }], 4, hex);
    }
  }
  const whole = new IconSoup(); whole.addScaled(s, z.length);
  return whole;
}

/** The part of polygon `p` inside the convex, counter-clockwise `shape`. */
function clip(p: EN[], shape: readonly EN[]): EN[] {
  let out = p;
  for (let i = 0; i < shape.length && out.length; i++) {
    const a = shape[i], b = shape[(i + 1) % shape.length], side = (q: EN): number => (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]), from = out;
    out = [];
    from.forEach((q, k) => {
      const r = from[(k + 1) % from.length], u = side(q), v = side(r);
      if (u >= 0) out.push(q);
      if ((u > 0 && v < 0) || (u < 0 && v > 0)) { const f = u / (u - v); out.push([lerp(q[0], r[0], f), lerp(q[1], r[1], f)]); }
    });
  }
  return out;
}

/** The raised lawn in its granite rim, with the ventilation ring and the wall over the ramp. */
export function lizardBed(): IconSoup {
  const s = new IconSoup(), { rim, lawn } = LIZARD_BED, under = -0.3;
  const up = (p: EN, z: number): V => [p[0], p[1], z];
  // Blocks of about two metres with an open joint between them.
  const band = (outer: readonly EN[], inner: readonly EN[], top: number): void => {
    let block = 0;
    for (let i = 0; i + 1 < outer.length; i++) {
      const n = Math.max(1, Math.round(Math.hypot(outer[i + 1][0] - outer[i][0], outer[i + 1][1] - outer[i][1]) / 2)), on = (p: readonly EN[], f: number): EN => [lerp(p[i][0], p[i + 1][0], f), lerp(p[i][1], p[i + 1][1], f)];
      for (let k = 0; k < n; k++) {
        const g = GRANITE[block++ % GRANITE.length];
        for (const [f0, f1, hex] of [[k / n, (k + 0.985) / n, g], [(k + 0.985) / n, (k + 1) / n, JOINT]] as const) {
          const a = on(outer, f0), b = on(outer, f1), c = on(inner, f1), d = on(inner, f0);
          s.quad(up(a, top), up(d, top), up(c, top), up(b, top), hex); s.quad(up(b, under), up(a, under), up(a, top), up(b, top), hex); s.quad(up(d, under), up(c, under), up(c, top), up(d, top), hex);
        }
      }
    }
    for (const [i, turn] of [[0, 1], [outer.length - 1, -1]] as const) { const a = turn > 0 ? outer[i] : inner[i], b = turn > 0 ? inner[i] : outer[i]; s.quad(up(a, under), up(b, under), up(b, top), up(a, top), GRANITE[0]); }
  };
  band(RIM_OUTSIDE, RIM_INSIDE, rim);
  // The wall goes round the other way: from the north-east side back to the west one.
  band(RAMP_WALL.map((p): EN => { const l = Math.hypot(p[0] + 1.5, p[1] - 4); return [p[0] + (p[0] + 1.5) / l * 0.38, p[1] + (p[1] - 4) / l * 0.38]; }).reverse(), [...RAMP_WALL].reverse(), 0.95);
  // The lawn in patches of slightly different green. Its edge runs in under the granite.
  const field: EN[] = [...[...RIM_INSIDE].reverse().map((p): EN => [p[0], p[1]]), ...[...RAMP_WALL].reverse()], shape = hull(field), cell = 0.25;
  for (let e = -8; e < 10.5; e += cell) for (let n = -11; n < 12.5; n += cell) {
    const p = clip([[e, n], [e + cell, n], [e + cell, n + cell], [e, n + cell]], shape);
    for (let i = 1; i + 1 < p.length; i++) s.tri(up(p[0], lawn), up(p[i], lawn), up(p[i + 1], lawn), GRASS[Math.floor(Math.abs(Math.sin(e * 127.1 + n * 311.7 + i * 74.7) * 43758.5) % 1 * GRASS.length)]);
  }
  const ring = 20, [x, y] = [3.6, -1.6], at = (k: number, r: number, z: number): V => [x + Math.cos(k / ring * Math.PI * 2) * r, y + Math.sin(k / ring * Math.PI * 2) * r, z];
  for (let k = 0; k < ring; k++) {
    s.quad(at(k, 0.85, lawn), at(k + 1, 0.85, lawn), at(k + 1, 0.85, lawn + 0.1), at(k, 0.85, lawn + 0.1), GRANITE[1]);
    s.quad(at(k, 0.85, lawn + 0.1), at(k + 1, 0.85, lawn + 0.1), at(k + 1, 0.56, lawn + 0.1), at(k, 0.56, lawn + 0.1), GRANITE[0]);
    s.tri([x, y, lawn + 0.09], at(k, 0.56, lawn + 0.09), at(k + 1, 0.56, lawn + 0.09), '#3c3d3c');
  }
  return s;
}

/** The smallest convex, counter-clockwise outline round the points. */
function hull(points: readonly EN[]): EN[] {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (q: EN[]): EN[] => {
    const h: EN[] = [];
    for (const c of q) { while (h.length > 1 && (h[h.length - 1][0] - h[h.length - 2][0]) * (c[1] - h[h.length - 2][1]) - (h[h.length - 1][1] - h[h.length - 2][1]) * (c[0] - h[h.length - 2][0]) <= 0) h.pop(); h.push(c); }
    return h.slice(0, -1);
  };
  return [...half(p), ...half(p.reverse())];
}

/**
 * The bed and everything that sits on it, as one mesh. Bronze and lawn are shaded round, granite edges stay sharp.
 * One lizard a step: made in one go it held a frame for a third of a second.
 */
export function* lizardGardenSteps(): Generator<void, IconArrays> {
  const rim = new Set(RIM_LIZARDS), bed = lizardBed();
  yield;
  const parts = [bed.done(60)];
  for (const z of LIZARDS) {
    yield;
    const s = new IconSoup();
    s.add(lizardModel(z), z.at[0], z.at[1], rim.has(z) ? LIZARD_BED.rim : LIZARD_BED.lawn, yawOf(z.bearing));
    parts.push(s.done(60));
  }
  yield;
  const positions = new Float32Array(parts.reduce((n, a) => n + a.positions.length, 0));
  let at = 0; for (const a of parts) { positions.set(a.positions, at); at += a.positions.length; }
  yield;
  const colours = new Float32Array(parts.reduce((n, a) => n + a.colours.length, 0));
  at = 0; for (const a of parts) { colours.set(a.colours, at); at += a.colours.length; }
  yield;
  const normals = new Float32Array(parts.reduce((n, a) => n + a.normals!.length, 0));
  at = 0; for (const a of parts) { normals.set(a.normals!, at); at += a.normals!.length; }
  return { positions, colours, normals, triangles: parts.reduce((n, a) => n + a.triangles, 0) };
}
export function lizardGarden(): IconArrays {
  const steps = lizardGardenSteps();
  for (;;) { const r = steps.next(); if (r.done) return r.value; }
}
