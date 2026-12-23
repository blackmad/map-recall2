/**
 * Parts of a building model that hang in the air: pieces of its surface that touch nothing reaching the ground.
 *
 * Why (2026-12-22, feedback e9b18f19 and 39411b07, Houthavens): a storey of attic windows hung over a stepped roof like
 * a truss bridge. The opening audit asks whether a window has a wall behind it, not whether the wall stands on anything.
 *
 * The surface is laid into cubes of `cell` metres and joined through touching cubes (faces, edges and corners), so a
 * gap of up to one cube counts as contact: thin shadow gaps and pieces that end just short of each other pass.
 */
export interface FloatingPart {
  /** Lowest and highest point, metres over the model's ground. */
  bottom: number;
  top: number;
  /** Greatest extent, m, and surface, m2. */
  size: number;
  area: number;
  /** Middle of its box, model metres (x east, y up, z south). */
  at: [number, number, number];
  /** Names of the materials it is drawn with, most surface first. */
  materials: string[];
}

export interface SurfacePiece { positions: ArrayLike<number>; indices: ArrayLike<number>; material: string }

export const FLOATING_CELL_M = 0.4;
/** A part that comes this close to the ground stands on it (models are placed on uneven ground), m. */
export const FLOATING_GROUND_M = 1.2;
/** Smaller parts (a lamp, a finial, a sign's letter) are the opening audit's and the letter kit's business, m. */
export const FLOATING_MIN_SIZE_M = 2;

/** The floating parts of a model, largest first. `pieces` are in model metres, y up, ground at y = 0. */
export function floatingParts(pieces: readonly SurfacePiece[], cell = FLOATING_CELL_M, groundM = FLOATING_GROUND_M, minSize = FLOATING_MIN_SIZE_M): FloatingPart[] {
  const HALF = 4096, W = HALF * 2, ids = new Map<number, number>(), parent: number[] = [], cubes: number[][] = [];
  const key = (i: number, j: number, k: number) => ((i + HALF) * W + (j + HALF)) * W + (k + HALF);
  const find = (a: number): number => { while (parent[a] !== a) a = parent[a] = parent[parent[a]]; return a; };
  const join = (a: number, b: number) => { const x = find(a), y = find(b); if (x !== y) parent[Math.max(x, y)] = Math.min(x, y); };
  const cube = (x: number, y: number, z: number): number => {
    const i = Math.floor(x / cell), j = Math.floor(y / cell), k = Math.floor(z / cell), q = key(i, j, k);
    let id = ids.get(q);
    if (id === undefined) { ids.set(q, id = parent.length); parent.push(id); cubes.push([i, j, k]); }
    return id;
  };
  // Each triangle is one piece of surface: its samples join each other, whatever lies between them.
  const first: number[] = [], areaOf: number[] = [], matOf: string[] = [], box: number[][] = [], step = cell * 0.9;
  for (const p of pieces) for (let t = 0; t + 2 < p.indices.length; t += 3) {
    const v = [0, 1, 2].map(c => { const o = p.indices[t + c] * 3; return [p.positions[o], p.positions[o + 1], p.positions[o + 2]]; });
    const [a, b, c] = v, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const area = Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) / 2;
    if (!(area > 1e-8)) continue;
    const longest = Math.max(Math.hypot(...u), Math.hypot(...w), Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]));
    const n = Math.max(1, Math.ceil(longest / step));
    let head = -1;
    for (let i = 0; i <= n; i++) for (let j = 0; i + j <= n; j++) {
      const id = cube(a[0] + (u[0] * i + w[0] * j) / n, a[1] + (u[1] * i + w[1] * j) / n, a[2] + (u[2] * i + w[2] * j) / n);
      if (head < 0) head = id; else if (id !== head) join(head, id);
    }
    first.push(head); areaOf.push(area); matOf.push(p.material);
    box.push([0, 1, 2].flatMap(k => [Math.min(a[k], b[k], c[k]), Math.max(a[k], b[k], c[k])]));
  }
  for (let id = 0; id < cubes.length; id++) {
    const [i, j, k] = cubes[id];
    for (let di = 0; di <= 1; di++) for (let dj = di ? -1 : 0; dj <= 1; dj++) for (let dk = di || dj ? -1 : 1; dk <= 1; dk++) {
      const o = ids.get(key(i + di, j + dj, k + dk));
      if (o !== undefined) join(id, o);
    }
  }
  const parts = new Map<number, { box: number[]; area: number; mats: Map<string, number> }>();
  for (let t = 0; t < first.length; t++) {
    const r = find(first[t]), b = box[t];
    let g = parts.get(r);
    if (!g) parts.set(r, g = { box: b.slice(), area: 0, mats: new Map() });
    for (let k = 0; k < 6; k += 2) { g.box[k] = Math.min(g.box[k], b[k]); g.box[k + 1] = Math.max(g.box[k + 1], b[k + 1]); }
    g.area += areaOf[t]; g.mats.set(matOf[t], (g.mats.get(matOf[t]) ?? 0) + areaOf[t]);
  }
  const out: FloatingPart[] = [];
  for (const g of parts.values()) {
    const [x0, x1, y0, y1, z0, z1] = g.box, size = Math.max(x1 - x0, y1 - y0, z1 - z0);
    if (y0 <= groundM || size < minSize) continue;
    out.push({ bottom: y0, top: y1, size, area: g.area, at: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], materials: [...g.mats].sort((a, b) => b[1] - a[1]).map(m => m[0]) });
  }
  return out.sort((a, b) => b.area - a.area);
}
