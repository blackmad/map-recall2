// The darker foot of brick models (`?edges=0` off, lane lively-light 2026-12-22, David's pick B on the Eggertstraat).
//
// An Amsterdam front rarely meets the street in the brick it is built of: the first half metre is a plinth, or brick
// that rain and salt have darkened. Many of our models run one clean brick down to the paving. Those get a darker
// foot in the shader; a model that already has a base of its own (stone, render, or a low brick course standing proud)
// keeps it. The choice is per model and measured on its geometry, by cutting every wall at two heights.
//
// The height travels as a vertex attribute, because a model's stored positions are quantised and turned per mesh, and
// because the street in front of a long wall is rarely level (landmarks/footDrape.ts measures it).

/** Top of the foot above the relief, metres: 0.45 m over the pavement, which is drawn 0.12 m above the relief. */
export const FOOT_M = 0.57;
/** The foot fades out over these distances from the eye, before the batched far models (which carry none) take over. */
export const FOOT_FADE_M: readonly [number, number] = [70, 120];
/** Where walls are cut to see what stands at the street, and what stands above it. */
const CUT_LOW_M = 0.3;
const CUT_HIGH_M = 1.8;
/** A brick part whose top is below this is a plinth course, not a wall. */
const COURSE_TOP_M = 1.3;
/** Less brick than this at the street, and there is nothing to darken. */
const MIN_BRICK_M = 2;
/** Share of the walls at the street that is a base already. */
const HAS_BASE_SHARE = 0.3;
/** `foot` attribute: (height + FOOT_ZERO_M) * FOOT_PER_M in 16 bits, 5 mm a step; 0 = no foot here. */
export const FOOT_ZERO_M = 20;
export const FOOT_PER_M = 200;

export interface FootPart {
  /** What the part is: brick wall, another wall material that can be a base, or anything else (glass, doors, roofs). */
  kind: 'brick' | 'base' | 'other';
  /** Metres above the model's lowest point, and the two horizontal coordinates, per vertex. */
  x: ArrayLike<number>; y: ArrayLike<number>; z: ArrayLike<number>;
  index: ArrayLike<number> | null;
}

export interface FootMeasure { brickLow: number; baseLow: number; brickHigh: number; foot: boolean }

/** Horizontal length of one triangle's cut at height `h` (0 when it does not reach it or is not upright). */
function cut(p: FootPart, a: number, b: number, c: number, h: number): number {
  let n = 0, x0 = 0, z0 = 0, x1 = 0, z1 = 0;
  for (let e = 0; e < 3; e++) {
    const i = e === 0 ? a : e === 1 ? b : c, j = e === 0 ? b : e === 1 ? c : a, yi = p.y[i] - h, yj = p.y[j] - h;
    if (yi < 0 === yj < 0) continue;
    const t = yi / (yi - yj), x = p.x[i] + (p.x[j] - p.x[i]) * t, z = p.z[i] + (p.z[j] - p.z[i]) * t;
    if (n++ === 0) { x0 = x; z0 = z; } else { x1 = x; z1 = z; }
  }
  return n === 2 ? Math.hypot(x1 - x0, z1 - z0) : 0;
}

/** What stands at the street, and whether this model's brick takes the darker foot. */
export function measureFoot(parts: readonly FootPart[]): FootMeasure {
  let brickLow = 0, baseLow = 0, brickHigh = 0;
  for (const p of parts) {
    if (p.kind === 'other') continue;
    const n = p.index ? p.index.length : p.y.length;
    for (let t = 0; t + 2 < n; t += 3) {
      const a = p.index ? p.index[t] : t, b = p.index ? p.index[t + 1] : t + 1, c = p.index ? p.index[t + 2] : t + 2;
      const lo = Math.min(p.y[a], p.y[b], p.y[c]), hi = Math.max(p.y[a], p.y[b], p.y[c]);
      if (lo > CUT_HIGH_M || hi < CUT_LOW_M) continue;
      const low = cut(p, a, b, c, CUT_LOW_M);
      if (p.kind === 'base') baseLow += low;
      else { if (hi < COURSE_TOP_M) baseLow += low; else brickLow += low; brickHigh += cut(p, a, b, c, CUT_HIGH_M); }
    }
  }
  return { brickLow, baseLow, brickHigh, foot: brickLow >= MIN_BRICK_M && brickHigh > 0 && baseLow < HAS_BASE_SHARE * (baseLow + brickLow) };
}

/** The attribute's value for a brick vertex `y` metres above the ground. */
export const footValue = (y: number): number => Math.max(1, Math.min(65535, Math.round((y + FOOT_ZERO_M) * FOOT_PER_M)));

/** `?edges=1`: the foot, the line of shade at corners, the lighter edges. Off until timed on a real graphics card: flip SOFT_EDGES_DEFAULT. */
export const SOFT_EDGES_DEFAULT = false;
export function softEdgesOn(search?: string): boolean {
  const q = search ?? (globalThis as { location?: { search?: string } }).location?.search ?? '';
  const asked = /[?&]edges=([01])\b/.exec(q)?.[1];
  return asked ? asked === '1' : SOFT_EDGES_DEFAULT;
}

/** What a slot cell (cityLook SLOT_LAYERS) is to the foot; an unslotted material can be a base. */
export const footKind = (cell: string | null): FootPart['kind'] => (cell === 'brick' || cell === 'brick20' ? 'brick' : cell === 'glass' || cell === 'glassTint' || cell === 'door' ? 'other' : 'base');
