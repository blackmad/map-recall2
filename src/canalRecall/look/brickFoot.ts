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
/** A base stands within about this of the brick it belongs to; stone further off is another part of the building. */
const BASE_NEAR_M = 0.35;
/** Share of the brick at the street that already has a base in front of it. */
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

/** Metres of wall at the two cuts; `baseLow` is the part of `brickLow` with a base in front of it. */
export interface FootMeasure { brickLow: number; baseLow: number; brickHigh: number; foot: boolean }

/** The two ends of the last cut (x, z, x, z). */
const ends = new Float64Array(4);
/** Horizontal length of one triangle's cut at height `h` (0 when it does not reach it or is not upright). */
function cut(p: FootPart, a: number, b: number, c: number, h: number): number {
  let n = 0, x0 = 0, z0 = 0, x1 = 0, z1 = 0;
  for (let e = 0; e < 3; e++) {
    const i = e === 0 ? a : e === 1 ? b : c, j = e === 0 ? b : e === 1 ? c : a, yi = p.y[i] - h, yj = p.y[j] - h;
    if (yi < 0 === yj < 0) continue;
    const t = yi / (yi - yj), x = p.x[i] + (p.x[j] - p.x[i]) * t, z = p.z[i] + (p.z[j] - p.z[i]) * t;
    if (n++ === 0) { x0 = x; z0 = z; } else { x1 = x; z1 = z; }
  }
  ends[0] = x0; ends[1] = z0; ends[2] = x1; ends[3] = z1;
  return n === 2 ? Math.hypot(x1 - x0, z1 - z0) : 0;
}

/** What stands at the street, and whether this model's brick takes the darker foot. */
export function measureFoot(parts: readonly FootPart[]): FootMeasure {
  let brickLow = 0, baseLow = 0, brickHigh = 0;
  // Where a base runs, in cells of BASE_NEAR_M. By place, not by share of the building: the Nieuwe Kerk is a third stone, and its
  // brick annexe on the Eggertstraat still comes down to the paving bare.
  const base = new Set<number>(), brick: number[] = [];
  const cell = (x: number, z: number) => Math.round(x / BASE_NEAR_M) * 100_003 + Math.round(z / BASE_NEAR_M);
  for (const p of parts) {
    if (p.kind === 'other') continue;
    const n = p.index ? p.index.length : p.y.length;
    for (let t = 0; t + 2 < n; t += 3) {
      const a = p.index ? p.index[t] : t, b = p.index ? p.index[t + 1] : t + 1, c = p.index ? p.index[t + 2] : t + 2;
      // Most of a house is above both cuts.
      if (p.y[a] > CUT_HIGH_M && p.y[b] > CUT_HIGH_M && p.y[c] > CUT_HIGH_M) continue;
      const lo = Math.min(p.y[a], p.y[b], p.y[c]), hi = Math.max(p.y[a], p.y[b], p.y[c]);
      if (lo > CUT_HIGH_M || hi < CUT_LOW_M) continue;
      if (p.kind === 'brick') brickHigh += cut(p, a, b, c, CUT_HIGH_M);
      const low = cut(p, a, b, c, CUT_LOW_M);
      if (low === 0) continue;
      if (p.kind === 'brick' && hi >= COURSE_TOP_M) { brickLow += low; brick.push(ends[0], ends[1], ends[2], ends[3], low); continue; }
      const steps = Math.ceil(low / BASE_NEAR_M);
      for (let i = 0; i <= steps; i++) base.add(cell(ends[0] + (ends[2] - ends[0]) * i / steps, ends[1] + (ends[3] - ends[1]) * i / steps));
    }
  }
  if (base.size) for (let k = 0; k < brick.length; k += 5) {
    const steps = Math.max(1, Math.ceil(brick[k + 4] / BASE_NEAR_M));
    let hit = 0;
    for (let i = 0; i < steps; i++) {
      const f = (i + 0.5) / steps, x = brick[k] + (brick[k + 2] - brick[k]) * f, z = brick[k + 1] + (brick[k + 3] - brick[k + 1]) * f;
      let near = false;
      for (let u = -1; u <= 1 && !near; u++) for (let v = -1; v <= 1 && !near; v++) near = base.has(cell(x + u * BASE_NEAR_M, z + v * BASE_NEAR_M));
      if (near) hit++;
    }
    baseLow += brick[k + 4] * hit / steps;
  }
  return { brickLow, baseLow, brickHigh, foot: brickLow >= MIN_BRICK_M && brickHigh > 0 && baseLow < HAS_BASE_SHARE * brickLow };
}

/** The attribute's value for a brick vertex `y` metres above the ground. */
export const footValue = (y: number): number => Math.max(1, Math.min(65535, Math.round((y + FOOT_ZERO_M) * FOOT_PER_M)));

/** `?edges=0`: no foot, no line of shade at corners, no lighter edges. */
export const SOFT_EDGES_DEFAULT = true;
export function softEdgesOn(search?: string): boolean {
  const q = search ?? (globalThis as { location?: { search?: string } }).location?.search ?? '';
  const asked = /[?&]edges=([01])\b/.exec(q)?.[1];
  return asked ? asked === '1' : SOFT_EDGES_DEFAULT;
}

/** What a slot cell (cityLook SLOT_LAYERS) is to the foot; an unslotted material can be a base. */
export const footKind = (cell: string | null): FootPart['kind'] => (cell === 'brick' || cell === 'brick20' ? 'brick' : cell === 'glass' || cell === 'glassTint' || cell === 'door' ? 'other' : 'base');
