// Steps in the long horizontal lines of a shopping street, measured on what the game draws (pure).
//
// A canopy or a sign band that runs over several houses is one line in the street. This measures it house by house, as
// built and as placed, and lists neighbours whose lines miss each other. A picture reviewer noticed the stepped awnings of
// Jan Evertsenstraat 7-41 and let them pass (2026-12-22); a number does not. Run by scripts/row-levels/check-steps.ts.

export interface StepPrimitive { positions: ArrayLike<number>; indices: ArrayLike<number>; pandRanges: readonly (readonly [number, number, number])[] }
export interface HouseFront { x0: number; x1: number; z: number }
/** A canopy over a house's front: its ends along the chunk's x and the height of its outer edge at each end (m over the model's ground). */
export interface CanopyEdge { x0: number; x1: number; top0: number; top1: number }

export const CANOPY = {
  /** The part of a front a canopy hangs over: a door lamp or a hood is lower or narrower, a box window and a balcony are not all of it. */
  lowM: 2.2, highM: 4.8, outM: 0.45, coverShare: 0.7,
  cellM: 0.25, edgeM: 0.15,
} as const;
/** Neighbours' lines further apart than this step (m); ends nearer than `gapM` (canopies) or `pierM` (sign bands, over a pier) meet. */
export const STEP = { minM: 0.05, gapM: 0.3, pierM: 1.6 } as const;

/** Each house's canopy, measured on the model's own triangles (x along the front, y up, z towards the street), or null. */
export function canopyEdges(primitives: readonly StepPrimitive[], fronts: readonly HouseFront[]): (CanopyEdge | null)[] {
  const n = fronts.map(f => Math.max(1, Math.round((f.x1 - f.x0) / CANOPY.cellM)));
  const tris: number[][][] = fronts.map((_, i) => Array.from({ length: n[i] }, () => []));
  const tall = fronts.map((_, i) => new Uint8Array(n[i]));
  for (const p of primitives) for (const [pand, start, count] of p.pandRanges) {
    const f = fronts[pand];
    if (!f) continue;
    const w = (f.x1 - f.x0) / n[pand];
    for (let t = start; t < start + count; t++) {
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z1 = -Infinity;
      for (let k = 0; k < 3; k++) {
        const v = p.indices[t * 3 + k] * 3, x = p.positions[v], y = p.positions[v + 1], z = p.positions[v + 2];
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); z1 = Math.max(z1, z);
      }
      if (z1 < f.z + CANOPY.outM || y1 < CANOPY.lowM || y0 > CANOPY.highM) continue;
      const a = Math.max(0, Math.floor((x0 - f.x0) / w + 0.5)), b = Math.min(n[pand] - 1, Math.ceil((x1 - f.x0) / w - 0.5) - 1);
      for (let c = a; c <= b; c++) if (y1 > CANOPY.highM) tall[pand][c] = 1; else tris[pand][c].push(z1, y1);
    }
  }
  return fronts.map((f, i) => {
    const w = (f.x1 - f.x0) / n[i], tops = tris[i].map((c, k) => {
      if (!c.length || tall[i][k]) return NaN;
      let z = -Infinity, top = -Infinity;
      for (let j = 0; j < c.length; j += 2) z = Math.max(z, c[j]);
      for (let j = 0; j < c.length; j += 2) if (c[j] > z - CANOPY.edgeM) top = Math.max(top, c[j + 1]);
      return top;
    });
    const on = tops.flatMap((t, k) => Number.isFinite(t) ? [k] : []);
    if (on.length < n[i] * CANOPY.coverShare) return null;
    // The height at an end: the middle one of its last cells, so a drain pipe or a sign leg does not count.
    const at = (cells: number[]) => cells.map(k => tops[k]).sort((p, q) => p - q)[cells.length >> 1];
    return { x0: f.x0 + on[0] * w, x1: f.x0 + (on[on.length - 1] + 1) * w, top0: at(on.slice(0, 5)), top1: at(on.slice(-5)) };
  });
}

/** A stretch of one line on a house: its two ends (own ground metres) and its height in the game at each. */
export interface LineRun { pand: string; model: string; line: 'canopy' | 'canopy soffit' | 'sign band'; a: readonly [number, number]; b: readonly [number, number]; za: number; zb: number }
export interface RowStep { pands: [string, string]; models: [string, string]; line: LineRun['line']; stepM: number }

/** Neighbouring runs of one line (ends that meet, one direction) whose heights differ. `pairs`: how many met. */
export function rowSteps(runs: readonly LineRun[], minM: number = STEP.minM): { pairs: number; steps: RowStep[] } {
  const steps: RowStep[] = [];
  let pairs = 0;
  const dir = (r: LineRun) => { const x = r.b[0] - r.a[0], y = r.b[1] - r.a[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
  for (let i = 0; i < runs.length; i++) for (let j = i + 1; j < runs.length; j++) {
    const p = runs[i], q = runs[j], reach = p.line === 'canopy' ? STEP.gapM : STEP.pierM;
    if (p.line !== q.line || p.pand === q.pand || Math.abs(p.a[0] - q.a[0]) > 80 || Math.abs(p.a[1] - q.a[1]) > 80) continue;
    const u = dir(p), v = dir(q);
    if (Math.abs(u[0] * v[0] + u[1] * v[1]) < 0.94) continue;
    let best = Infinity, step = 0;
    for (const [m, zm] of [[p.a, p.za], [p.b, p.zb]] as const) for (const [k, zk] of [[q.a, q.za], [q.b, q.zb]] as const) {
      const d = Math.hypot(m[0] - k[0], m[1] - k[1]);
      if (d < best) { best = d; step = zk - zm; }
    }
    if (best > reach) continue;
    pairs++;
    if (Math.abs(step) > minM) steps.push({ pands: [p.pand, q.pand], models: [p.model, q.model], line: p.line, stepM: Math.round(step * 100) / 100 });
  }
  return { pairs, steps };
}
