// Real flags on poles (lane props-flags-20261211; David 12-11, 515fd246: "hanging flag looks bad, please model real flags
// off a flag pole"; 44bcbb1e: "what flag is this?"). One design table, one cloth: a flag is a grid in its own (s, t)
// space, s from the hoist (0) to the fly (1), t from the bottom edge (0) to the top (1), drawn on a hoist line and a fly
// direction, and rippled by one wave function that the page's vertex shader (flags/flagLayer.ts) and the baked facade
// flag (shopProps/layout.ts) both evaluate. Only flags we can source are drawn: the Dutch tricolour, Amsterdam's flag,
// the rainbow flag (OSM lgbtq=primary|only bars) and the EU flag (OSM flag:type=european); anything else is a bare pole.
//
// Pure (no DOM, no three.js): runs in the mesh worker, the page and Node tests.

import type { PropTri, V3 } from '../shopProps/kit.js';

export type FlagDesign = 'nl' | 'amsterdam' | 'rainbow' | 'eu' | 'leather';
export const FLAG_DESIGNS: readonly FlagDesign[] = ['nl', 'amsterdam', 'rainbow', 'eu', 'leather'];

/** A coloured quad in flag space (four (s, t) corners, counter-clockwise), `layer` 0 the cloth, 1 a charge on it. */
export type FlagPatch = { c: [[number, number], [number, number], [number, number], [number, number]]; hex: string; layer: 0 | 1 };

/** Proportions (hoist : fly). NL 2:3 (Rijksoverheid), Amsterdam 2:3, rainbow 2:3, EU 2:3. */
export const FLAG_ASPECT: Readonly<Record<FlagDesign, number>> = { nl: 1.5, amsterdam: 1.5, rainbow: 1.5, eu: 1.5, leather: 1.5 };

/** Colours. NL: Rijksoverheid's helderrood #AE1C28 and kobaltblauw #21468B. Amsterdam: red #EC0000 (the city's huisstijl
 *  red), black, white saltires. Rainbow: the six-stripe Gilbert Baker flag as drawn on Wikimedia. EU: #003399 / #FFCC00. */
export const FLAG_HEX = {
  nlRed: '#ae1c28', white: '#f4f4f0', nlBlue: '#21468b',
  amsRed: '#ec0000', black: '#141414',
  rainbow: ['#e40303', '#ff8c00', '#ffed00', '#008026', '#004dff', '#750787'],
  euBlue: '#003399', euGold: '#ffcc00',
  leatherBlue: '#1f3fa8', leatherRed: '#d01c24',
} as const;

const band = (t0: number, t1: number, hex: string): FlagPatch => ({ c: [[0, t0], [1, t0], [1, t1], [0, t1]], hex, layer: 0 });

/** A saltire (St Andrew's cross) centred at (cs, ct), `hs` / `ht` half-extents in s / t, bar width `w` in t units. */
function saltire(cs: number, ct: number, hs: number, ht: number, w: number, hex: string): FlagPatch[] {
  const bar = (sx: number): FlagPatch => {
    // A diagonal bar from (cs - hs, ct - sx*ht) to (cs + hs, ct + sx*ht), `w` thick across it in flag space.
    const a: [number, number] = [cs - hs, ct - sx * ht], b: [number, number] = [cs + hs, ct + sx * ht];
    const dx = (b[0] - a[0]) * FLAG_ASPECT.amsterdam, dy = b[1] - a[1], l = Math.hypot(dx, dy);
    const ox = (-dy / l) * w / 2 / FLAG_ASPECT.amsterdam, oy = (dx / l) * w / 2;
    const q: FlagPatch['c'] = [[a[0] - ox, a[1] - oy], [b[0] - ox, b[1] - oy], [b[0] + ox, b[1] + oy], [a[0] + ox, a[1] + oy]];
    return { c: q, hex, layer: 1 };
  };
  return [bar(1), bar(-1)];
}

/** A five-pointed star as a small diamond pair (two quads), centred at (cs, ct), radius r in t units. */
function star(cs: number, ct: number, r: number, hex: string, aspect: number): FlagPatch[] {
  const rs = r / aspect, w = 0.38;
  return [
    { c: [[cs, ct - r], [cs + rs * w, ct], [cs, ct + r], [cs - rs * w, ct]], hex, layer: 1 },
    { c: [[cs - rs, ct], [cs, ct - r * w], [cs + rs, ct], [cs, ct + r * w]], hex, layer: 1 },
  ];
}

/** The design's patches, cloth first. */
export function flagPatches(design: FlagDesign): FlagPatch[] {
  switch (design) {
    case 'nl': return [band(2 / 3, 1, FLAG_HEX.nlRed), band(1 / 3, 2 / 3, FLAG_HEX.white), band(0, 1 / 3, FLAG_HEX.nlBlue)];
    case 'amsterdam': {
      const out = [band(2 / 3, 1, FLAG_HEX.amsRed), band(1 / 3, 2 / 3, FLAG_HEX.black), band(0, 1 / 3, FLAG_HEX.amsRed)];
      // Three saltires on the black band, evenly along the fly, each about the band's height.
      for (const cs of [0.25, 0.5, 0.75]) out.push(...saltire(cs, 0.5, 0.075, 0.13, 0.06, FLAG_HEX.white));
      return out;
    }
    case 'rainbow': return FLAG_HEX.rainbow.map((hex, k) => band(1 - (k + 1) / 6, 1 - k / 6, hex));
    case 'leather': {
      // The leather pride flag (Tony DeBlase, 1989): nine stripes, black and royal blue alternating with a white middle
      // stripe, a red heart in the upper hoist corner (drawn as a diamond with two lobes).
      const k = ['black', 'leatherBlue', 'black', 'leatherBlue', 'white', 'leatherBlue', 'black', 'leatherBlue', 'black'] as const;
      const out = k.map((c, i) => band(1 - (i + 1) / 9, 1 - i / 9, FLAG_HEX[c]));
      const cs = 0.17, ct = 0.74, r = 0.13, rs = r / FLAG_ASPECT.leather, red = FLAG_HEX.leatherRed;
      out.push({ c: [[cs, ct - r], [cs + rs, ct + r * 0.2], [cs, ct + r * 0.45], [cs - rs, ct + r * 0.2]], hex: red, layer: 1 });
      for (const sx of [-1, 1]) out.push({ c: [[cs + sx * rs * 0.05, ct + r * 0.3], [cs + sx * rs, ct + r * 0.2], [cs + sx * rs * 0.85, ct + r * 0.62], [cs + sx * rs * 0.4, ct + r * 0.72]], hex: red, layer: 1 });
      return out;
    }
    case 'eu': {
      const out: FlagPatch[] = [band(0, 1, FLAG_HEX.euBlue)];
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2;
        out.push(...star(0.5 + Math.cos(a) * (1 / 3) / FLAG_ASPECT.eu, 0.5 + Math.sin(a) / 3, 1 / 18, FLAG_HEX.euGold, FLAG_ASPECT.eu));
      }
      return out;
    }
  }
}

/** Wave parameters. `amp` is the ripple's amplitude (m, across the cloth) at the fly; ripples run hoist to fly. */
export type Wave = { amp: number; waves: number; speed: number; phase: number };
/** A facade flag on a still day: a slow, shallow ripple. A mast flag: a little livelier. */
export const FACADE_WAVE: Wave = { amp: 0.07, waves: 1.3, speed: 0.35, phase: 0 };
export const MAST_WAVE: Wave = { amp: 0.11, waves: 1.6, speed: 0.55, phase: 0 };

/** The ripple across the cloth at (s, t) and time `time` (s), m. Zero at the hoist; the same expression as the GLSL
 *  in flagLayer.ts (FLAG_WAVE_GLSL). */
export function waveAt(s: number, t: number, time: number, w: Wave): number {
  return w.amp * s * Math.sin(Math.PI * 2 * (s * w.waves - time * w.speed) + t * 0.9 + w.phase);
}
/** GLSL of waveAt: `float flagWave(float s, float t, float time, vec4 w)` with w = (amp, waves, speed, phase). */
export const FLAG_WAVE_GLSL = /* glsl */ `
float flagWave(float s, float t, float time, vec4 w) {
  return w.x * s * sin(6.28318530718 * (s * w.y - time * w.z) + t * 0.9 + w.w);
}`;

/** How a cloth sits: the hoist runs from `top` along `hoistDir` (unit, top edge to bottom edge) for `hoistM`; the fly
 *  runs along `flyDir` (unit) for `flyM`; the ripple moves along `normal` (unit, the cloth's face). */
export type ClothFrame = { top: V3; hoistDir: V3; flyDir: V3; normal: V3; hoistM: number; flyM: number };

/**
 * Segments along the fly. The shader displaces every vertex by the exact wave, so a band drawn in straight chords sags
 * off the true curve by about amp·(2π·waves)²/(8·segments²): 39 mm for the mast wave at 6 segments, which sank the
 * unsubdivided Amsterdam saltires into their band in the first frames. 16 keeps the sag (5 mm) under CHARGE_LIFT_M.
 */
export const FLY_SEGMENTS = 16;
/** A facade flag is baked into its walls chunk (triangles there are not instanced) with the gentler FACADE_WAVE:
 *  8 segments keep a rainbow flag under 260 triangles with its pole. */
export const FACADE_SEGMENTS = 8;

const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
/** A point of the cloth at (s, t), rippled by `ripple` metres along the normal, `lift` more (a charge's offset). */
export function clothPoint(f: ClothFrame, s: number, t: number, ripple: number, lift = 0): V3 {
  return add(add(add(f.top, f.hoistDir, (1 - t) * f.hoistM), f.flyDir, s * f.flyM), f.normal, ripple + lift);
}

/** One patch subdivided along the fly into grid cells, as (s, t) quads: patches over less than a segment stay one quad. */
export function patchCells(p: FlagPatch, segments = FLY_SEGMENTS): Array<FlagPatch['c']> {
  const sMin = Math.min(...p.c.map(c => c[0])), sMax = Math.max(...p.c.map(c => c[0]));
  const n = Math.max(1, Math.round((sMax - sMin) * segments));
  if (n === 1) return [p.c];
  // Bilinear along the patch's own edges 0->1 and 3->2 (the bands' bottom and top edges run hoist to fly).
  const lerp = (a: [number, number], b: [number, number], k: number): [number, number] => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  const out: Array<FlagPatch['c']> = [];
  for (let i = 0; i < n; i++) {
    const k0 = i / n, k1 = (i + 1) / n;
    out.push([lerp(p.c[0], p.c[1], k0), lerp(p.c[0], p.c[1], k1), lerp(p.c[3], p.c[2], k1), lerp(p.c[3], p.c[2], k0)]);
  }
  return out;
}

/** Charges sit this far off the cloth on each side (m): clear of the band's chord sag (FLY_SEGMENTS) and of depth
 *  precision at 60 m. */
export const CHARGE_LIFT_M = 0.01;

/**
 * A flag's cloth as baked triangles (the facade flag in a walls chunk: no shader, one frozen moment of the ripple at
 * `time`), both faces, each charge lifted off its side. NL 2 x 3 x 16 x 2 = 192 tris; Amsterdam +24; EU +96.
 */
export function clothTris(design: FlagDesign, f: ClothFrame, wave: Wave, time = 0, segments = FLY_SEGMENTS): PropTri[] {
  const out: PropTri[] = [];
  for (const patch of flagPatches(design)) for (const cell of patchCells(patch, segments)) {
    for (const side of [1, -1] as const) {
      const lift = patch.layer * CHARGE_LIFT_M * side;
      const q = cell.map(([s, t]) => clothPoint(f, s, t, waveAt(s, t, time, wave), lift)) as [V3, V3, V3, V3];
      const n: V3 = [f.normal[0] * side, f.normal[1] * side, f.normal[2] * side];
      // Wound to face `n` (Mesh.tri does the same check); the ripple tilts the true normal a little, the flat light does not care.
      const tri = (a: V3, b: V3, c: V3): PropTri => {
        const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
        const fn = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
        return fn[0] * n[0] + fn[1] * n[1] + fn[2] * n[2] < 0 ? { p: [a, c, b], n, hex: patch.hex } : { p: [a, b, c], n, hex: patch.hex };
      };
      out.push(tri(q[0], q[1], q[2]), tri(q[0], q[2], q[3]));
    }
  }
  return out;
}

/** A pole as a square tube from `a` to `b` (4 sides, no caps), `r` its half-width. */
export function poleTris(a: V3, b: V3, r: number, hex: string): PropTri[] {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]);
  const dz: V3 = [d[0] / l, d[1] / l, d[2] / l];
  const ref: V3 = Math.abs(dz[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
  const cr = (p: V3, q: V3): V3 => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
  const e1 = cr(dz, ref), l1 = Math.hypot(...e1), u: V3 = [e1[0] / l1, e1[1] / l1, e1[2] / l1], v = cr(dz, u);
  const out: PropTri[] = [];
  const dirs: V3[] = [u, v, [-u[0], -u[1], -u[2]], [-v[0], -v[1], -v[2]]];
  for (let k = 0; k < 4; k++) {
    const n0 = dirs[k], n1 = dirs[(k + 1) % 4], n: V3 = [(n0[0] + n1[0]) / Math.SQRT2, (n0[1] + n1[1]) / Math.SQRT2, (n0[2] + n1[2]) / Math.SQRT2];
    const c0 = add(a, n0, r), c1 = add(a, n1, r), c2 = add(b, n1, r), c3 = add(b, n0, r);
    out.push({ p: [c0, c1, c2], n, hex }, { p: [c0, c2, c3], n, hex });
  }
  // Winding: make each face's geometric normal agree with n.
  return out.map(t => {
    const [a0, b0, c0] = t.p, u0 = [b0[0] - a0[0], b0[1] - a0[1], b0[2] - a0[2]], v0 = [c0[0] - a0[0], c0[1] - a0[1], c0[2] - a0[2]];
    const fn = [u0[1] * v0[2] - u0[2] * v0[1], u0[2] * v0[0] - u0[0] * v0[2], u0[0] * v0[1] - u0[1] * v0[0]];
    return fn[0] * t.n[0] + fn[1] * t.n[1] + fn[2] * t.n[2] < 0 ? { ...t, p: [a0, c0, b0] } : t;
  });
}

/**
 * The facade flag Amsterdam hangs out on Koningsdag and outside bars: a wall holder, a white pole 1.8 m long tipped up
 * 35 degrees out of the wall, a gilt knob, and the flag's hoist on the pole's outer end, its cloth hanging down in the
 * plane square to the wall (seen from both pavements), rippled once (baked). Slot frame of shopProps/kit.ts (x along
 * the wall, y out of it, z up), origin at the holder on the wall. Flag 0.9 x 1.35 m (a 100 x 150 house flag hangs
 * about that once furled round the pole's end). NL ~84 tris, rainbow ~156.
 */
export function facadeFlagTris(design: FlagDesign, seed01 = 0): PropTri[] {
  const up = 35 * Math.PI / 180, poleM = 1.8, dir: V3 = [0, Math.cos(up), Math.sin(up)];
  const tip: V3 = [0, dir[1] * poleM, dir[2] * poleM];
  const out: PropTri[] = [];
  // Holder: a dark plate on the wall (the slot's anchor may stand up to 0.2 m off it) and an arm out to the pole's foot.
  out.push(...poleTris([0, -0.3, 0], [0, 0.02, 0], 0.03, '#3a3a38'));
  out.push(...poleTris([0, -0.3, -0.08], [0, -0.3, 0.1], 0.04, '#3a3a38'));
  out.push(...poleTris([0, 0, 0], tip, 0.03, '#ecebe6'));
  out.push(...poleTris(add(tip, dir, -0.01), add(tip, dir, 0.07), 0.032, '#c8a040'));
  const hoistM = 0.9, flyM = hoistM * FLAG_ASPECT[design];
  // The hoist runs from just inside the tip back down the pole; the cloth hangs straight down from it, a touch outward.
  const top = add(tip, dir, -0.04), hoistDir: V3 = [-dir[0], -dir[1], -dir[2]];
  const fly0: V3 = [0, 0.18, -1], fl = Math.hypot(...fly0), flyDir: V3 = [0, fly0[1] / fl, fly0[2] / fl];
  out.push(...clothTris(design, { top, hoistDir, flyDir, normal: [1, 0, 0], hoistM, flyM }, { ...FACADE_WAVE, phase: seed01 * Math.PI * 2 }, 0.6, FACADE_SEGMENTS));
  return out;
}

/** Flat arrays for the page's instanced cloth: positions in the mast-flag frame (hoist on +z down from the origin, fly
 *  along +x, face +y, charges lifted along y), linear-light vertex colours, and (s, t) per vertex for the wave. */
export type ClothArrays = { positions: Float32Array; colours: Float32Array; st: Float32Array; triangles: number };
/** A mast flag's size: 1.0 x 1.5 m on a 6 m mast (the usual 100 x 150 cm flag). */
export const MAST_FLAG_HOIST_M = 1.0;

const srgbToLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
export const linearHex = (hex: string): [number, number, number] => {
  const n = parseInt(hex.slice(1), 16);
  return [srgbToLinear(((n >> 16) & 255) / 255), srgbToLinear(((n >> 8) & 255) / 255), srgbToLinear((n & 255) / 255)];
};

export function clothArrays(design: FlagDesign, hoistM = MAST_FLAG_HOIST_M): ClothArrays {
  const f: ClothFrame = { top: [0, 0, 0], hoistDir: [0, 0, -1], flyDir: [1, 0, 0], normal: [0, 1, 0], hoistM, flyM: hoistM * FLAG_ASPECT[design] };
  const pos: number[] = [], col: number[] = [], st: number[] = [];
  for (const patch of flagPatches(design)) for (const cell of patchCells(patch)) for (const side of [1, -1] as const) {
    const lift = patch.layer * CHARGE_LIFT_M * side, c = linearHex(patch.hex);
    // Wound to face +y on the front (side 1) and -y on the back.
    const order = side > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3];
    for (const k of order) {
      const [s, t] = cell[k], p = clothPoint(f, s, t, 0, lift);
      pos.push(...p); col.push(...c); st.push(s, t);
    }
  }
  return { positions: new Float32Array(pos), colours: new Float32Array(col), st: new Float32Array(st), triangles: pos.length / 9 };
}

/** A mast 1 m tall (the instance scales z to its height): a white tube, a dark foot, a gilt truck on top. Local frame:
 *  origin on the ground, +z up. Flat arrays as clothArrays (no st). */
export function mastArrays(): { positions: Float32Array; colours: Float32Array; triangles: number } {
  const tris = [...poleTris([0, 0, 0], [0, 0, 0.985], 0.045, '#ecebe6'), ...poleTris([0, 0, 0], [0, 0, 0.06], 0.09, '#5a5c5e'), ...poleTris([0, 0, 0.985], [0, 0, 1.0], 0.06, '#c8a040')];
  const pos: number[] = [], col: number[] = [];
  for (const t of tris) for (const p of t.p) { pos.push(...p); col.push(...linearHex(t.hex)); }
  return { positions: new Float32Array(pos), colours: new Float32Array(col), triangles: tris.length };
}
