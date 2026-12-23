/**
 * Bodies for hand-built monuments: limbs, trunk and head as tapered rods that melt into each other under one smooth skin,
 * posed by naming where the joints are. For statues nobody has reconstructed from photographs: read the joints off a street
 * photo and the figure stands, bows or reaches as the real one does.
 */
import {surfaceNets, type Mesh} from './solidSkin';

export type Point = readonly [number, number, number];
/** A rod from `a` to `b` (a ball without `b`), radius `ra` tapering to `rb`; `squash` flattens it along the axes. */
export interface Rod { a: Point; b?: Point; ra: number; rb?: number; squash?: Point }
export interface FormOptions {
  /** Grid cell in metres; triangles go with its inverse square. */
  cell: number;
  /** How softly rods flow into each other, metres. */
  blend?: number;
  /** Leave out the skin behind this z (the figure stands against a wall there). */
  behind?: number;
}

function rodDistance({a, b = a, ra, rb = ra, squash = [1, 1, 1]}: Rod, x: number, y: number, z: number): number {
  const [sx, sy, sz] = squash, ux = (b[0] - a[0]) / sx, uy = (b[1] - a[1]) / sy, uz = (b[2] - a[2]) / sz;
  const px = (x - a[0]) / sx, py = (y - a[1]) / sy, pz = (z - a[2]) / sz, l = ux * ux + uy * uy + uz * uz;
  const t = l ? Math.min(1, Math.max(0, (px * ux + py * uy + pz * uz) / l)) : 0;
  return (Math.hypot(px - t * ux, py - t * uy, pz - t * uz) - ra - t * (rb - ra)) * Math.min(sx, sy, sz);
}

/** One closed skin over all rods. */
export function formSkin(rods: readonly Rod[], {cell, blend = 0.04, behind = -Infinity}: FormOptions): Mesh {
  if (!rods.length) throw Error('formSkin: no rods');
  const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
  for (const r of rods) for (const p of [r.a, r.b ?? r.a]) for (let i = 0; i < 3; i++) {
    const reach = Math.max(r.ra, r.rb ?? 0) * (r.squash?.[i] ?? 1) + blend + 2 * cell;
    low[i] = Math.min(low[i], p[i] - reach); high[i] = Math.max(high[i], p[i] + reach);
  }
  const size = low.map((l, i) => Math.ceil((high[i] - l) / cell) + 1) as [number, number, number];
  const field = new Float32Array(size[0] * size[1] * size[2]);
  let at = 0;
  for (let k = 0; k < size[2]; k++) for (let j = 0; j < size[1]; j++) for (let i = 0; i < size[0]; i++) {
    let d = Infinity;
    for (const r of rods) {
      const e = rodDistance(r, low[0] + i * cell, low[1] + j * cell, low[2] + k * cell);
      const h = Math.max(blend - Math.abs(d - e), 0) / blend;
      d = Math.min(d, e) - (d === Infinity ? 0 : h * h * blend / 4);
    }
    field[at++] = d;
  }
  const {positions, indices} = surfaceNets(field, size, low, cell);
  if (behind === -Infinity) return {positions, indices};
  const kept: number[] = [];
  for (let t = 0; t < indices.length; t += 3) {
    const tri = [indices[t], indices[t + 1], indices[t + 2]];
    if (tri.some(v => positions[v * 3 + 2] >= behind)) kept.push(...tri);
  }
  return {positions, indices: Uint32Array.from(kept)};
}

/** [the joint on the viewer's left, on the viewer's right] */
export type Pair = readonly [Point, Point];
export interface Joints {
  head: Point; neck: Point; chest: Point; waist: Point; pelvis: Point;
  shoulders: Pair; elbows: Pair; hands: Pair;
  /** Left out for a figure whose legs are under a dress. */
  knees?: Pair; ankles?: Pair; toes?: Pair;
}

/** A naked or closely dressed body of standing height `h` (it sets the thicknesses; the joints set the pose). */
export function body(j: Joints, h: number, stout = 1): Rod[] {
  const s = h * stout, rods: Rod[] = [
    {a: [j.head[0], j.head[1] + 0.012 * h, j.head[2]], b: [j.head[0], j.head[1] - 0.022 * h, j.head[2] + 0.008 * h], ra: 0.047 * h, rb: 0.038 * h},
    {a: j.neck, b: j.head, ra: 0.031 * s, rb: 0.028 * s},
    {a: j.shoulders[0], b: j.shoulders[1], ra: 0.04 * s, rb: 0.04 * s},
    {a: j.chest, b: j.waist, ra: 0.092 * s, rb: 0.068 * s, squash: [1.12, 1, 0.8]},
    {a: j.waist, b: j.pelvis, ra: 0.07 * s, rb: 0.084 * s, squash: [1.1, 1, 0.85]},
  ];
  for (const i of [0, 1] as const) {
    rods.push({a: j.shoulders[i], b: j.chest, ra: 0.044 * s, rb: 0.06 * s});
    rods.push({a: j.shoulders[i], b: j.elbows[i], ra: 0.036 * s, rb: 0.027 * s}, {a: j.elbows[i], b: j.hands[i], ra: 0.029 * s, rb: 0.019 * s}, {a: j.hands[i], ra: 0.027 * s});
    if (!j.knees || !j.ankles) continue;
    const side = (i ? 1 : -1) * 0.045 * s, hip: Point = [j.pelvis[0] + side, j.pelvis[1] - 0.02 * h, j.pelvis[2]], k = j.knees[i], n = j.ankles[i];
    const calf: Point = [k[0] + (n[0] - k[0]) * 0.3, k[1] + (n[1] - k[1]) * 0.3, k[2] + (n[2] - k[2]) * 0.3 - 0.008 * h];
    rods.push({a: hip, b: k, ra: 0.058 * s, rb: 0.037 * s}, {a: k, b: calf, ra: 0.037 * s, rb: 0.038 * s}, {a: calf, b: n, ra: 0.038 * s, rb: 0.022 * s});
    rods.push({a: n, b: j.toes?.[i] ?? [n[0], n[1] - 0.025 * h, n[2] + 0.085 * h], ra: 0.024 * s, rb: 0.018 * s});
  }
  return rods;
}
