// Low-poly parts for the houseboat generator (houseboats.ts), drawn as flat KitTris in a
// boat's own frame: a along the length, b across, z up (metres above the map's water plane).
// The shapes come from the shared kit (houseboatKit.ts, also behind the bespoke GLBs);
// this module only decides how few triangles each needs at the generator's two tiers:
//   far  — every boat, every frame; a part costs 2–12 triangles or is left out;
//   near — boats within ~60 m of the rider (houseboat plan G3), up to ~1,500 each.
// Flat colours only: no textures, no UVs beyond the kit's flat layer.

import earcut from 'earcut';
import type { Boarding } from './look/boards.js';
import type { KitTri } from './landmarkKits.js';
import { camberY, hullLoft, railingBays, smoothHullOutline, solarFit, solarLayout, type Pt2 } from './houseboatKit.js';

export type V3 = [number, number, number];
export type Tier = 'far' | 'near';

/** Triangle sink that orients each face by a hint and drops degenerate ones. */
export class TriSink {
  readonly tris: KitTri[] = [];
  /** `boards`: metres (along the wall, down from its top) of each corner, for the shader's wall `style` (look/boards.ts). */
  tri(a: V3, b: V3, c: V3, hex: string, hint: V3, boards?: readonly [Pt2, Pt2, Pt2], style: Boarding = 1) {
    let uv: [Pt2, Pt2, Pt2] = boards ? [...boards] : [[0, 0], [1, 0], [1, 1]];
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n: V3 = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    if (n[0] * hint[0] + n[1] * hint[1] + n[2] * hint[2] < 0) { [b, c] = [c, b]; if (boards) uv = [uv[0], uv[2], uv[1]]; n = [-n[0], -n[1], -n[2]]; }
    const l = Math.hypot(...n);
    if (l < 1e-9) return;
    this.tris.push({ p: [a, b, c], uv, layer: 'flat', hex, n: [n[0] / l, n[1] / l, n[2] / l], ...(boards ? { boards: style } : {}) });
  }
  quad(a: V3, b: V3, c: V3, d: V3, hex: string, hint: V3) { this.tri(a, b, c, hex, hint); this.tri(a, c, d, hex, hint); }
  /** An upright boarded wall from p to q (its foot), z0 to z1; `along` is where p lies along the run, m. */
  boarded(p: V3, q: V3, z0: number, z1: number, hex: string, hint: V3, along = 0, style: Boarding = 1) {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]), h = z1 - z0, u0 = along, u1 = along + l;
    const a: V3 = [p[0], p[1], z0], b: V3 = [q[0], q[1], z0], c: V3 = [q[0], q[1], z1], d: V3 = [p[0], p[1], z1];
    this.tri(a, b, c, hex, hint, [[u0, h], [u1, h], [u1, 0]], style); this.tri(a, c, d, hex, hint, [[u0, h], [u1, 0], [u0, 0]], style);
  }
}

/** A boat frame: boat (a, b, z) to world, and a boat direction to a world direction. */
export type BoatXY = { at(a: number, b: number, z: number): V3; dir(a: number, b: number, z: number): V3 };

export const PART_COLOURS = {
  frame: '#f7f3ea', glass: '#4d687d', brass: '#b08d57', steel: '#3a3d40', rope: '#d8cfb8', mast: '#8a6a43',
  sail: '#8c4a2f', leeboard: '#5a4a38', hatch: '#4a3b2c', panel: '#26344a', panelEdge: '#c9ccd0', sedum: ['#6f8f4e', '#93a85a', '#a8664a', '#5d7d45'],
  rail: '#e9e6de', dinghy: ['#f0ebde', '#2f6b55', '#9a3530', '#2f6696'], bike: '#2b2b2b', bikeFrame: ['#2d5d8c', '#9a3530', '#3d3d3d', '#2f6e4f', '#c9b48a'],
  fender: '#2f2f2f',
} as const;

/** An axis-aligned box in the boat frame; `top` colours the lid (none when null), `side` the walls. */
export function box(s: TriSink, f: BoatXY, a0: number, a1: number, b0: number, b1: number, z0: number, z1: number, top: string | null, side: string, bottom = false) {
  const { at, dir } = f;
  if (top) s.quad(at(a0, b0, z1), at(a1, b0, z1), at(a1, b1, z1), at(a0, b1, z1), top, [0, 0, 1]);
  s.quad(at(a0, b0, z0), at(a1, b0, z0), at(a1, b0, z1), at(a0, b0, z1), side, dir(0, -1, 0));
  s.quad(at(a0, b1, z0), at(a1, b1, z0), at(a1, b1, z1), at(a0, b1, z1), side, dir(0, 1, 0));
  s.quad(at(a0, b0, z0), at(a0, b1, z0), at(a0, b1, z1), at(a0, b0, z1), side, dir(-1, 0, 0));
  s.quad(at(a1, b0, z0), at(a1, b1, z0), at(a1, b1, z1), at(a1, b0, z1), side, dir(1, 0, 0));
  if (bottom) s.quad(at(a0, b0, z0), at(a1, b0, z0), at(a1, b1, z0), at(a0, b1, z0), side, [0, 0, -1]);
}

/** A square strut between two world points (masts, stays, rails): four sides, no caps. */
export function strut(s: TriSink, p: V3, q: V3, thick: number, hex: string) {
  const d: V3 = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...d);
  if (l < 1e-6) return;
  const u: V3 = [d[0] / l, d[1] / l, d[2] / l];
  const ref: V3 = Math.abs(u[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  const cross = (x: V3, y: V3): V3 => [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
  let e1 = cross(u, ref); const n1 = Math.hypot(...e1); e1 = [e1[0] / n1 * thick / 2, e1[1] / n1 * thick / 2, e1[2] / n1 * thick / 2];
  const e2 = cross(u, e1);
  const off = (o: V3, k1: number, k2: number): V3 => [o[0] + e1[0] * k1 + e2[0] * k2, o[1] + e1[1] * k1 + e2[1] * k2, o[2] + e1[2] * k1 + e2[2] * k2];
  const corners: [number, number][] = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
  for (let i = 0; i < 4; i++) {
    const [k1, k2] = corners[i], [m1, m2] = corners[(i + 1) % 4];
    const mid1 = (k1 + m1) / 2, mid2 = (k2 + m2) / 2;
    s.quad(off(p, k1, k2), off(p, m1, m2), off(q, m1, m2), off(q, k1, k2), hex, [e1[0] * mid1 + e2[0] * mid2, e1[1] * mid1 + e2[1] * mid2, e1[2] * mid1 + e2[2] * mid2]);
  }
}

/** A plan polygon (boat frame) extruded from z0 to z1: lid when `top`, walls in `side`. */
export function prism(s: TriSink, f: BoatXY, plan: readonly Pt2[], z0: number, z1: number, top: string | null, side: string) {
  const area = plan.reduce((acc, p, i) => { const q = plan[(i + 1) % plan.length]; return acc + p[0] * q[1] - q[0] * p[1]; }, 0);
  if (top) { const idx = earcut(plan.flat()); for (let i = 0; i < idx.length; i += 3) s.tri(...idx.slice(i, i + 3).map(k => f.at(plan[k][0], plan[k][1], z1)) as [V3, V3, V3], top, [0, 0, 1]); }
  for (let i = 0; i < plan.length; i++) {
    const p = plan[i], q = plan[(i + 1) % plan.length];
    const out = area > 0 ? f.dir(q[1] - p[1], p[0] - q[0], 0) : f.dir(p[1] - q[1], q[0] - p[0], 0);
    s.quad(f.at(p[0], p[1], z0), f.at(q[0], q[1], z0), f.at(q[0], q[1], z1), f.at(p[0], p[1], z1), side, out);
  }
}

/** Keep the part of a polygon on one side of an axis-aligned line (Sutherland–Hodgman). */
export function clipPlan(poly: readonly Pt2[], axis: 0 | 1, value: number, above: boolean): Pt2[] {
  const out: Pt2[] = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length], inside = above ? p[axis] >= value : p[axis] <= value, next = above ? q[axis] >= value : q[axis] <= value;
    if (inside) out.push([p[0], p[1]]);
    if (inside !== next) { const t = (value - p[axis]) / (q[axis] - p[axis]); out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]); }
  }
  return out;
}

/**
 * A cambered roof over a plan polygon: the plan is cut into `bands` strips across the
 * beam and each strip's vertices lifted on the kit's camber curve, so a tapered hold roof
 * follows the hull and still crowns along its centreline. Returns the roof height at b.
 */
export function camberedRoof(s: TriSink, f: BoatXY, plan: readonly Pt2[], half: number, zEaves: number, rise: number, hex: string, bands: number): (b: number) => number {
  // The kit's curve, shifted so the roof meets the walls at zEaves and crowns 0.82 * rise above them.
  const zAt = (b: number) => camberY(b, zEaves - rise * 0.18, rise, half);
  const edges = Array.from({ length: bands + 1 }, (_, k) => -half - 0.01 + (2 * half + 0.02) * k / bands);
  for (let k = 0; k < bands; k++) {
    const strip = clipPlan(clipPlan(plan, 1, edges[k], true), 1, edges[k + 1], false);
    if (strip.length < 3) continue;
    const idx = earcut(strip.flat());
    for (let i = 0; i < idx.length; i += 3) {
      const [p, q, r] = [idx[i], idx[i + 1], idx[i + 2]].map(j => strip[j]);
      const mid = (p[1] + q[1] + r[1]) / 3;
      s.tri(f.at(p[0], p[1], zAt(p[1])), f.at(q[0], q[1], zAt(q[1])), f.at(r[0], r[1], zAt(r[1])), hex, f.dir(0, mid / Math.max(0.5, half) * rise * 1.6, 1));
    }
  }
  return zAt;
}

// ---------------------------------------------------------------------------------------
// G6: the cabin wall's vocabulary

export type OpeningKind = 'window' | 'small' | 'picture' | 'slider' | 'porthole' | 'blank';
export type Opening = { a: number; w: number; kind: OpeningKind };
export type WallVocab = 'ark-water' | 'ark-quay' | 'hullbox-water' | 'hullbox-quay' | 'hold';

/** Sill and head heights above the floor, metres. */
export const OPENING_Z: Readonly<Record<Exclude<OpeningKind, 'blank'>, [number, number]>> = {
  window: [0.8, 2.0], small: [1.25, 1.95], picture: [0.45, 2.1], slider: [0.05, 2.15], porthole: [0.42, 0.72],
};

/**
 * Openings along a wall from `start` towards `end` (either order), deterministic in `rnd`
 * (a hash of the boat id and a salt, 0–1). The vocabulary per wall:
 *   ark-water     a sliding glass door by the deck, then picture windows mixed with ordinary ones;
 *   ark-quay      a blank utility stretch (kitchen, bathroom) at the far end, small high windows and ordinary ones;
 *   hullbox-water ordinary windows of mixed widths with one picture window;
 *   hullbox-quay  as ark-quay, shorter;
 *   hold          portholes at a steady pitch with one blank stretch (a hold side, under the roof).
 * Blank stretches are returned too (kind `blank`) so a sheet can show them.
 */
export function planOpenings(start: number, end: number, vocab: WallVocab, rnd: (salt: string) => number): Opening[] {
  const dirn = end >= start ? 1 : -1, span = Math.abs(end - start);
  const out: Opening[] = [];
  let at = 0; // metres from start
  const place = (w: number, kind: OpeningKind) => { out.push({ a: start + dirn * (at + w / 2), w, kind }); at += w; };
  const fits = (w: number) => at + w <= span;
  if (vocab === 'hold') {
    const pitch = 1.6, blankAt = Math.floor(rnd('hold-blank') * Math.max(1, Math.floor(span / pitch) - 2)) + 1, d = 0.32;
    at = 0.3;
    for (let k = 0; at + d <= span - 0.2; k++) {
      if (k === blankAt && span > 6) { place(2.0, 'blank'); continue; }
      place(d, 'porthole'); at += pitch - d;
    }
    return out;
  }
  const water = vocab === 'ark-water' || vocab === 'hullbox-water';
  at = 0.35;
  if (vocab === 'ark-water' && fits(2.0)) { place(2.0 + Math.min(0.6, span * 0.05) * rnd('slider'), 'slider'); at += 0.5; }
  if (!water) {
    // Quay side: plan from the far end so the utility stretch sits away from the deck.
    const blank = Math.min(span * 0.35, 1.6 + 1.4 * rnd('blank'));
    at = 0.35;
    const back = (w: number, kind: OpeningKind) => { out.push({ a: end - dirn * (at + w / 2), w, kind }); at += w; };
    back(blank, 'blank'); at += 0.4;
    for (let k = 0; ; k++) {
      const small = rnd(`q${k}`) < 0.5, w = small ? 0.6 + 0.3 * rnd(`qw${k}`) : 1.0 + 0.4 * rnd(`qw${k}`);
      if (at + w > span - 0.35) break;
      back(w, small ? 'small' : 'window');
      at += 0.7 + 0.8 * rnd(`qg${k}`);
    }
    return out;
  }
  let pictures = 0;
  for (let k = 0; ; k++) {
    const r = rnd(`w${k}`);
    const picture = vocab === 'ark-water' ? r < 0.55 : (pictures === 0 && r < 0.35);
    const w = picture ? 1.8 + 0.8 * rnd(`ww${k}`) : 1.0 + 0.5 * rnd(`ww${k}`);
    if (at + w > span - 0.35) {
      // A last ordinary window where a picture window does not fit.
      if (picture && at + 1.0 <= span - 0.35) place(1.0, 'window');
      break;
    }
    place(w, picture ? 'picture' : 'window');
    if (picture) pictures++;
    at += 0.5 + 0.6 * rnd(`wg${k}`);
  }
  return out;
}

/**
 * One opening on a side wall whose face is at b = `wallB` (sign = side), floor at `floor`.
 * Far: a frame and a pane (4 triangles; a slider 6, a porthole 2). Near: adds a sill, a
 * mullion on wide windows, and a hexagonal porthole with a brass rim.
 */
export function drawOpening(s: TriSink, f: BoatXY, o: Opening, wallB: number, floor: number, tier: Tier, frameHex: string = PART_COLOURS.frame, dress?: { pane: string; curtains: boolean }) {
  if (o.kind === 'blank') return;
  const { at, dir } = f, sg = Math.sign(wallB) || 1, n = dir(0, sg, 0), out = sg * 0.04;
  const [zs, zh] = OPENING_Z[o.kind];
  const z0 = floor + zs, z1 = floor + zh, a0 = o.a - o.w / 2, a1 = o.a + o.w / 2;
  if (o.kind === 'porthole') {
    const zc = (z0 + z1) / 2, r = o.w / 2;
    if (tier === 'far') { s.quad(at(a0, wallB + out, zc - r), at(a1, wallB + out, zc - r), at(a1, wallB + out, zc + r), at(a0, wallB + out, zc + r), PART_COLOURS.glass, n); return; }
    const hex = (rad: number, b: number) => Array.from({ length: 6 }, (_, k) => { const t = Math.PI / 6 + k * Math.PI / 3; return at(o.a + Math.cos(t) * rad, b, zc + Math.sin(t) * rad); });
    const glass = hex(r, wallB + out), rimIn = hex(r, wallB + out * 1.4), rimOut = hex(r + 0.07, wallB + out * 1.4);
    s.tri(glass[0], glass[1], glass[2], PART_COLOURS.glass, n); s.tri(glass[0], glass[2], glass[3], PART_COLOURS.glass, n);
    s.tri(glass[0], glass[3], glass[4], PART_COLOURS.glass, n); s.tri(glass[0], glass[4], glass[5], PART_COLOURS.glass, n);
    for (let k = 0; k < 6; k++) s.quad(rimIn[k], rimOut[k], rimOut[(k + 1) % 6], rimIn[(k + 1) % 6], PART_COLOURS.brass, n);
    return;
  }
  const glass = dress?.pane ?? PART_COLOURS.glass;
  const fr = o.kind === 'picture' ? 0.07 : 0.1;
  s.quad(at(a0 - fr, wallB + out * 0.5, z0 - fr), at(a1 + fr, wallB + out * 0.5, z0 - fr), at(a1 + fr, wallB + out * 0.5, z1 + fr), at(a0 - fr, wallB + out * 0.5, z1 + fr), frameHex, n);
  if (o.kind === 'slider') {
    const m = o.a;
    s.quad(at(a0, wallB + out, z0), at(m - 0.04, wallB + out, z0), at(m - 0.04, wallB + out, z1), at(a0, wallB + out, z1), glass, n);
    s.quad(at(m + 0.04, wallB + out, z0), at(a1, wallB + out, z0), at(a1, wallB + out, z1), at(m + 0.04, wallB + out, z1), glass, n);
  } else s.quad(at(a0, wallB + out, z0), at(a1, wallB + out, z0), at(a1, wallB + out, z1), at(a0, wallB + out, z1), glass, n);
  if (tier === 'far') return;
  if (dress) {
    // A frame that stands off the wall, so the pane lies back in it, and curtains drawn to its sides.
    const bf = wallB + sg * 0.13, bi = wallB + out, zl = z0 - (o.kind === 'slider' ? 0 : fr), zt = z1 + fr;
    // The faces seen from the front only: head, jambs, and what they show towards the pane.
    s.quad(at(a0 - fr, bf, z1), at(a1 + fr, bf, z1), at(a1 + fr, bf, zt), at(a0 - fr, bf, zt), frameHex, n);
    s.quad(at(a0, bi, z1), at(a1, bi, z1), at(a1, bf, z1), at(a0, bf, z1), frameHex, [0, 0, -1]);
    for (const [p, q, e] of [[a0 - fr, a0, 1], [a1, a1 + fr, -1]] as const) {
      s.quad(at(p, bf, zl), at(q, bf, zl), at(q, bf, z1), at(p, bf, z1), frameHex, n);
      const inner = e > 0 ? q : p;
      s.quad(at(inner, bi, zl), at(inner, bf, zl), at(inner, bf, z1), at(inner, bi, z1), frameHex, dir(e, 0, 0));
    }
    if (dress.curtains) for (const [p, q] of [[a0, a0 + o.w * 0.17], [a1 - o.w * 0.17, a1]]) s.quad(at(p, wallB + out * 1.2, z0), at(q, wallB + out * 1.2, z0), at(q, wallB + out * 1.2, z1), at(p, wallB + out * 1.2, z1), '#ddd6c6', n);
  }
  // Near: a sill under the pane, and a mullion on a wide ordinary window.
  if (o.kind !== 'slider') box(s, f, a0 - fr - 0.04, a1 + fr + 0.04, sg > 0 ? wallB : wallB - 0.1, sg > 0 ? wallB + 0.1 : wallB, z0 - fr - 0.06, z0 - fr, frameHex, frameHex);
  if (o.kind === 'window' && o.w > 1.1) s.quad(at(o.a - 0.035, wallB + out * 1.5, z0), at(o.a + 0.035, wallB + out * 1.5, z0), at(o.a + 0.035, wallB + out * 1.5, z1), at(o.a - 0.035, wallB + out * 1.5, z1), frameHex, n);
  if (o.kind === 'picture') { const zt = z1 - (z1 - z0) * 0.22; s.quad(at(a0, wallB + out * 1.5, zt - 0.03), at(a1, wallB + out * 1.5, zt - 0.03), at(a1, wallB + out * 1.5, zt + 0.03), at(a0, wallB + out * 1.5, zt + 0.03), frameHex, n); }
}

// ---------------------------------------------------------------------------------------
// G4: hull, deck hardware, rig

export type LoftedHull = {
  /** Deck height at boat (a, b). */
  deckAt(a: number, b: number): number;
  /** Station count drawn. */
  stations: number;
};

/**
 * A lofted ship hull over the boat's plan (near tier): the kit's sections at a low station
 * count, a bilge that tucks in to the waterline, a raked stem, sheer rising to the bow, a
 * proud rubbing strake (berghout), a pale gunwale band, and a deck over the inset sheer.
 * `stern` is +1 when the stern is at +a. `waterline` is the hull's z at y = 0.
 */
export function loftedHull(s: TriSink, f: BoatXY, plan: readonly Pt2[], stern: 1 | -1, L: number, W: number, waterline: number, deckZ: number,
  colours: { hull: string; gunwale: string; deck: string; strake?: string }, stations: number): LoftedHull {
  // The kit's frame has the bow at -s; the boat frame's stern is at stern*a: rotate by 180 degrees when stern is -1.
  const toS = (p: readonly [number, number]): Pt2 => [stern * p[0], stern * p[1]];
  const ring = smoothHullOutline(plan.map(toS), stations);
  const loft = hullLoft(L, W, { hullHeight: deckZ - waterline });
  const P = (q: readonly number[]): V3 => f.at(stern * q[0], stern * q[2], waterline + q[1]);
  const vStops = [0, 0.45, 0.8, 0.88, 1];
  const rings = vStops.map(v => loft.ringAt(ring, v));
  const N = ring.length;
  const outward = (i: number): V3 => { const j = (i + 1) % N, ms = (ring[i][0] + ring[j][0]) / 2, mt = (ring[i][1] + ring[j][1]) / 2; return f.dir(stern * ms * 0.3, stern * mt * 3, 0); };
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N, o = outward(i);
    for (let k = 0; k < rings.length - 1; k++) s.quad(P(rings[k][i]), P(rings[k][j]), P(rings[k + 1][j]), P(rings[k + 1][i]), k === rings.length - 2 ? colours.gunwale : colours.hull, o);
  }
  // Rubbing strake: a proud band at 0.8 of the freeboard, its face and its top.
  const s0 = loft.ringAt(ring, 0.76, 0.07), s1 = loft.ringAt(ring, 0.82, 0.07), sIn = loft.ringAt(ring, 0.82, 0);
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    s.quad(P(s0[i]), P(s0[j]), P(s1[j]), P(s1[i]), colours.strake ?? PART_COLOURS.steel, outward(i));
    s.quad(P(s1[i]), P(s1[j]), P(sIn[j]), P(sIn[i]), colours.strake ?? PART_COLOURS.steel, [0, 0, 1]);
  }
  // Deck: the sheer ring inset 0.1 m, triangulated in plan, cambered at the centre line.
  const top = ring.map(p => loft.insetScale(p, 0.1));
  const idx = earcut(top.flat());
  for (let i = 0; i < idx.length; i += 3) {
    const [p, q, r] = [idx[i], idx[i + 1], idx[i + 2]].map(k => top[k]);
    s.tri(P([p[0], loft.sheerAt(p[0]), p[1]]), P([q[0], loft.sheerAt(q[0]), q[1]]), P([r[0], loft.sheerAt(r[0]), r[1]]), colours.deck, [0, 0, 1]);
  }
  // The deck's inner rim (inset band up to the sheer edge).
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    s.quad(P(rings[4][i]), P(rings[4][j]), P([top[j][0], loft.sheerAt(top[j][0]), top[j][1]]), P([top[i][0], loft.sheerAt(top[i][0]), top[i][1]]), colours.gunwale, [0, 0, 1]);
  }
  return { deckAt: (a, b) => waterline + loft.deckAt(stern * a, stern * b) - 0.09, stations: N };
}

/** Twin mooring bitts on a baseplate at (a, b) on a deck at z. */
export function bollard(s: TriSink, f: BoatXY, a: number, b: number, z: number) {
  box(s, f, a - 0.22, a + 0.22, b - 0.11, b + 0.11, z, z + 0.04, PART_COLOURS.steel, PART_COLOURS.steel);
  for (const d of [-0.12, 0.12]) box(s, f, a + d - 0.055, a + d + 0.055, b - 0.055, b + 0.055, z + 0.04, z + 0.32, PART_COLOURS.steel, PART_COLOURS.steel);
}

/** A barge rudder hung on the transom at a = aTip (pointing aft along `aft`), with a tiller over the stern deck. */
export function rudder(s: TriSink, f: BoatXY, aTip: number, aft: 1 | -1, zTop: number, waterline: number, hex: string) {
  const a0 = Math.min(aTip, aTip + aft * 0.85), a1 = Math.max(aTip, aTip + aft * 0.85);
  box(s, f, a0, a1, -0.06, 0.06, waterline - 0.05, zTop - 0.15, hex, hex);
  const t0 = aTip + aft * 0.4, t1 = aTip - aft * 1.6;
  strut(s, f.at(t0, 0, zTop - 0.05), f.at(t1, 0, zTop + 0.35), 0.07, PART_COLOURS.mast);
}

/** A bow windlass (ankerlier): bed, cheeks and a drum across the deck. */
export function windlass(s: TriSink, f: BoatXY, a: number, z: number) {
  box(s, f, a - 0.3, a + 0.3, -0.45, 0.45, z, z + 0.18, PART_COLOURS.steel, PART_COLOURS.steel);
  box(s, f, a - 0.16, a + 0.16, -0.55, 0.55, z + 0.24, z + 0.5, PART_COLOURS.steel, PART_COLOURS.steel);
}

/** A rowing dinghy lying alongside at (a, b), its length along a: hull sides, gunwale and floor. */
export function dinghy(s: TriSink, f: BoatXY, a: number, b: number, len: number, hex: string, waterline: number) {
  const plan: Pt2[] = [[-len / 2, -0.45], [len * 0.15, -0.62], [len * 0.38, -0.45], [len / 2, 0], [len * 0.38, 0.45], [len * 0.15, 0.62], [-len / 2, 0.45]];
  const lift = (p: Pt2, k: number): Pt2 => [a + p[0] * k, b + p[1] * k];
  const lo = plan.map(p => lift(p, 0.82)), hi = plan.map(p => lift(p, 1));
  const zl = waterline, zh = waterline + 0.42, n = plan.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, mid = f.dir((plan[i][0] + plan[j][0]) / 2, (plan[i][1] + plan[j][1]) / 2 * 3, 0);
    s.quad(f.at(lo[i][0], lo[i][1], zl), f.at(lo[j][0], lo[j][1], zl), f.at(hi[j][0], hi[j][1], zh), f.at(hi[i][0], hi[i][1], zh), hex, mid);
  }
  const floor = plan.map(p => lift(p, 0.86)), idx = earcut(floor.flat());
  for (let i = 0; i < idx.length; i += 3) s.tri(...[idx[i], idx[i + 1], idx[i + 2]].map(k => f.at(floor[k][0], floor[k][1], zl + 0.16)) as [V3, V3, V3], '#b08a5c', [0, 0, 1]);
  box(s, f, a - 0.12, a + 0.12, b - 0.5, b + 0.5, zl + 0.16, zl + 0.3, '#b08a5c', '#b08a5c');
}

/** A city bike standing at (a, b) on a deck at z, leaning along a: two hexagonal wheels, frame struts, saddle and bars. */
export function bike(s: TriSink, f: BoatXY, a: number, b: number, z: number, frameHex: string) {
  const r = 0.33, wheels = [a - 0.52, a + 0.52];
  for (const wa of wheels) {
    const ring = Array.from({ length: 6 }, (_, k) => { const t = k * Math.PI / 3; return f.at(wa + Math.cos(t) * r, b, z + r + Math.sin(t) * r); });
    for (const side of [-1, 1]) for (let k = 1; k < 5; k++) s.tri(ring[0], ring[k], ring[k + 1], PART_COLOURS.bike, f.dir(0, side, 0));
  }
  const hub0 = f.at(wheels[0], b, z + r), hub1 = f.at(wheels[1], b, z + r), seat = f.at(a - 0.2, b, z + 0.95), head = f.at(a + 0.38, b, z + 0.98);
  strut(s, hub0, seat, 0.04, frameHex); strut(s, seat, head, 0.04, frameHex); strut(s, hub1, head, 0.04, frameHex); strut(s, hub0, f.at(a, b, z + r), 0.04, frameHex);
  box(s, f, a - 0.32, a - 0.08, b - 0.08, b + 0.08, z + 0.95, z + 1.0, PART_COLOURS.bike, PART_COLOURS.bike);
  box(s, f, a + 0.34, a + 0.42, b - 0.3, b + 0.3, z + 1.0, z + 1.05, PART_COLOURS.bike, PART_COLOURS.bike);
}

/** A railing from (a0, b0) to (a1, b1) on a surface at z: stanchions every ~1.35 m, a top rail and a mid rail. */
export function railing(s: TriSink, f: BoatXY, a0: number, b0: number, a1: number, b1: number, z: number, hex: string = PART_COLOURS.rail, h = 0.95) {
  const n = railingBays(Math.hypot(a1 - a0, b1 - b0));
  for (let i = 0; i <= n; i++) { const t = i / n, a = a0 + (a1 - a0) * t, b = b0 + (b1 - b0) * t; strut(s, f.at(a, b, z), f.at(a, b, z + h), 0.05, hex); }
  strut(s, f.at(a0, b0, z + h), f.at(a1, b1, z + h), 0.06, hex);
  strut(s, f.at(a0, b0, z + h * 0.5), f.at(a1, b1, z + h * 0.5), 0.035, hex);
}

/**
 * Solar panels over a roof rectangle (the kit's layout, panels along a). Far: one pane per
 * panel; near: the pane tilted toward +b with its raised edge. Returns the panel count.
 */
export function solarPanels(s: TriSink, f: BoatXY, a0: number, a1: number, b0: number, b1: number, z: number, tier: Tier): number {
  const pl = 1.65, pw = 1.02, rows = solarFit(a1 - a0 - 0.3, pl, 0.18), cols = solarFit(b1 - b0 - 0.3, pw, 0.1);
  if (!rows || !cols) return 0;
  for (const { s: a, t: b } of solarLayout((a0 + a1) / 2, (b0 + b1) / 2, rows, cols, pw, pl)) {
    const lo = z + 0.12, hi = tier === 'far' ? lo : z + 0.32;
    s.quad(f.at(a - pl / 2, b - pw / 2, lo), f.at(a + pl / 2, b - pw / 2, lo), f.at(a + pl / 2, b + pw / 2, hi), f.at(a - pl / 2, b + pw / 2, hi), PART_COLOURS.panel, [0, 0, 1]);
    if (tier === 'near') s.quad(f.at(a - pl / 2, b + pw / 2, z), f.at(a + pl / 2, b + pw / 2, z), f.at(a + pl / 2, b + pw / 2, hi), f.at(a - pl / 2, b + pw / 2, hi), PART_COLOURS.panelEdge, f.dir(0, 1, 0));
  }
  return rows * cols;
}

/** Sedum on a flat roof: low clumps in the sedum mix (near), or two darker patches (far). */
export function sedum(s: TriSink, f: BoatXY, a0: number, a1: number, b0: number, b1: number, z: number, tier: Tier, rnd: (salt: string) => number) {
  const la = a1 - a0, lb = b1 - b0;
  if (tier === 'far') {
    for (const k of [0, 1]) {
      const ca = a0 + la * (0.25 + 0.5 * k), cb = b0 + lb * (0.3 + 0.4 * rnd(`sp${k}`)), ra = la * 0.18, rb = lb * 0.22;
      s.quad(f.at(ca - ra, cb - rb, z + 0.02), f.at(ca + ra, cb - rb, z + 0.02), f.at(ca + ra, cb + rb, z + 0.02), f.at(ca - ra, cb + rb, z + 0.02), PART_COLOURS.sedum[0], [0, 0, 1]);
    }
    return;
  }
  const n = Math.min(14, Math.max(4, Math.round(la * lb / 4)));
  for (let k = 0; k < n; k++) {
    const ca = a0 + 0.4 + (la - 0.8) * rnd(`sa${k}`), cb = b0 + 0.4 + (lb - 0.8) * rnd(`sb${k}`), r = 0.3 + 0.35 * rnd(`sr${k}`);
    const hex = PART_COLOURS.sedum[Math.floor(rnd(`sc${k}`) * PART_COLOURS.sedum.length) % PART_COLOURS.sedum.length];
    box(s, f, ca - r, ca + r, cb - r * 0.8, cb + r * 0.8, z, z + 0.08 + 0.06 * rnd(`sh${k}`), hex, hex);
  }
}

/**
 * A sailing barge's rig (tjalk, klipper, aak in the Museumhaven): a mast stepped at
 * `aMast` (tabernacle and tapered spar), a boom with the furled tan sail along it toward
 * the stern, a forestay to the stem, shrouds on both sides (near), and a leeboard
 * (zwaard) hung on each side abreast the mast.
 */
export function sailingRig(s: TriSink, f: BoatXY, aMast: number, aStem: number, aft: 1 | -1, half: number, deck: number, height: number, tier: Tier) {
  const top = deck + height;
  box(s, f, aMast - 0.25, aMast + 0.25, -0.2, 0.2, deck, deck + 0.9, PART_COLOURS.hatch, PART_COLOURS.hatch);
  strut(s, f.at(aMast, 0, deck + 0.9), f.at(aMast, 0, top), 0.24, PART_COLOURS.mast);
  if (tier === 'near') strut(s, f.at(aMast, 0, top), f.at(aMast, 0, top + 0.9), 0.1, PART_COLOURS.mast);
  // Gaff boom and the furled sail lying along it.
  const boomEnd = aMast + aft * Math.min(9, height * 0.6), zBoom = deck + 1.9;
  strut(s, f.at(aMast, 0, zBoom), f.at(boomEnd, 0, zBoom + 0.25), 0.14, PART_COLOURS.mast);
  strut(s, f.at(aMast + aft * 0.3, 0, zBoom + 0.2), f.at(boomEnd - aft * 0.4, 0, zBoom + 0.42), 0.32, PART_COLOURS.sail);
  strut(s, f.at(aMast, 0, zBoom + 2.6), f.at(aMast + aft * Math.min(6, height * 0.4), 0, zBoom + 3.4), 0.12, PART_COLOURS.mast); // the gaff, lowered
  strut(s, f.at(aMast, 0, top), f.at(aStem, 0, deck + 0.4), tier === 'near' ? 0.04 : 0.06, PART_COLOURS.rope);
  if (tier === 'near') for (const sg of [-1, 1]) strut(s, f.at(aMast, 0, top - 0.6), f.at(aMast + aft * 0.6, sg * (half + 0.05), deck + 0.2), 0.03, PART_COLOURS.rope);
  // Leeboards, hoisted as at a mooring: a fan-shaped plate on each side, pivoted at the gunwale abreast
  // the mast, its broad end aft and down to the waterline.
  for (const sg of [-1, 1]) {
    const b = sg * (half + 0.22), piv = aMast + aft * 0.3, len = Math.max(2.4, Math.min(4.2, height * 0.28));
    const pts: [number, number][] = [[-0.15, 0.12], [0.5, 0.18], [len, -0.15], [len * 0.97, -0.75], [len * 0.75, -0.98], [0.1, -0.3]];
    const P = pts.map(([da, dz]) => f.at(piv + aft * da, b, deck + dz));
    for (let k = 1; k < P.length - 1; k++) s.tri(P[0], P[k], P[k + 1], PART_COLOURS.leeboard, f.dir(0, sg, 0));
    if (tier === 'near') for (let k = 1; k < P.length - 1; k++) s.tri(P[0], P[k + 1], P[k], PART_COLOURS.leeboard, f.dir(0, -sg, 0));
  }
}
