// What grows against a house front, from two street panoramas laid flat on it (scripts/street-life/read-fronts.ts).
//
// A front is unrolled into columns STEP_M apart along the wall and rows STEP_M apart up it, just off the wall. A leaf is
// green in both photos at the same place; a street tree, a parked car or a hedge metres before the wall moves between
// the two, and green paint is too even. What is left is kept in cells of CELL_M. Pure: no IO.
type RGB = readonly [number, number, number];
export const STEP_M = 0.05, CELL_M = 0.25, TOP_M = 6;
export const ROWS = Math.round(TOP_M / STEP_M), PER = Math.round(CELL_M / STEP_M);

/** Leaf green, once the camera's own green cast is taken out by the grey of the street. */
export const isLeaf = (r: number, g: number, b: number): boolean => { const l = (r + g + b) / 3; return l > 16 && (g - r) / l > 0.03 && (g - b) / l > 0.1 && (2 * g - r - b) / l > 0.2; };

/** Green in both photos within this many steps up and along: the wall in the map is not exactly the wall. */
const SLACK_UP = 2, SLACK_ALONG = 3, WINDOW = 2, SOLID = 0.55;
function grown(m: Uint8Array, n: number): Uint8Array {
  const rows = m.length / n, along = new Uint8Array(m.length), out = new Uint8Array(m.length);
  for (let h = 0; h < rows; h++) for (let i = 0; i < n; i++) if (m[h * n + i]) for (let d = Math.max(0, i - SLACK_ALONG); d <= Math.min(n - 1, i + SLACK_ALONG); d++) along[h * n + d] = 1;
  for (let h = 0; h < rows; h++) for (let i = 0; i < n; i++) if (along[h * n + i]) for (let d = Math.max(0, h - SLACK_UP); d <= Math.min(rows - 1, h + SLACK_UP); d++) out[d * n + i] = 1;
  return out;
}
/** The leaves both photos agree on: `a` and `b` are rows (from the ground up) of `n` columns. */
export function agreed(a: Uint8Array, b: Uint8Array, n: number): Uint8Array {
  const rows = a.length / n, da = grown(a, n), db = grown(b, n), both = new Uint8Array(a.length), out = new Uint8Array(a.length);
  for (let k = 0; k < a.length; k++) both[k] = (a[k] && db[k]) || (b[k] && da[k]) ? 1 : 0;
  // Sums over a window by a summed table.
  const w = n + 1, s = new Int32Array(w * (rows + 1));
  for (let h = 0; h < rows; h++) for (let i = 0; i < n; i++) s[(h + 1) * w + i + 1] = both[h * n + i] + s[h * w + i + 1] + s[(h + 1) * w + i] - s[h * w + i];
  for (let h = 0; h < rows; h++) for (let i = 0; i < n; i++) {
    const h0 = Math.max(0, h - WINDOW), h1 = Math.min(rows, h + WINDOW + 1), i0 = Math.max(0, i - WINDOW), i1 = Math.min(n, i + WINDOW + 1);
    if (s[h1 * w + i1] - s[h0 * w + i1] - s[h1 * w + i0] + s[h0 * w + i0] >= SOLID * (h1 - h0) * (i1 - i0)) out[h * n + i] = 1;
  }
  return out;
}

/** One CELL_M square of leaves: column and row of cells. */
export interface LeafCell { u: number; z: number }
export interface Plant { cells: LeafCell[]; /** Metres. */ foot: number; top: number; width: number }
/** The plants of a front: joined cells at least half green. Less than MIN_CELLS is a pot's worth of doubt and dropped. */
export function plantsOf(mask: Uint8Array, n: number, minCells = 3): Plant[] {
  const rows = mask.length / n, cu = Math.ceil(n / PER), cz = Math.floor(rows / PER), on = new Uint8Array(cu * cz);
  for (let z = 0; z < cz; z++) for (let u = 0; u < cu; u++) {
    let c = 0, t = 0;
    for (let h = z * PER; h < (z + 1) * PER; h++) for (let i = u * PER; i < Math.min(n, (u + 1) * PER); i++) { t++; c += mask[h * n + i]; }
    on[z * cu + u] = t && c >= t / 2 ? 1 : 0;
  }
  const out: Plant[] = [];
  for (let k = 0; k < on.length; k++) {
    if (!on[k]) continue;
    const cells: LeafCell[] = [], todo = [k]; on[k] = 0;
    while (todo.length) {
      const q = todo.pop()!, z = Math.floor(q / cu), u = q % cu; cells.push({ u, z });
      for (let dz = -1; dz <= 1; dz++) for (let du = -1; du <= 1; du++) { const y = z + dz, x = u + du, p = y * cu + x; if (y >= 0 && y < cz && x >= 0 && x < cu && on[p]) { on[p] = 0; todo.push(p); } }
    }
    if (cells.length < minCells) continue;
    const zs = cells.map(c => c.z), us = cells.map(c => c.u);
    out.push({ cells, foot: Math.min(...zs) * CELL_M, top: (Math.max(...zs) + 1) * CELL_M, width: (Math.max(...us) - Math.min(...us) + 1) * CELL_M });
  }
  return out;
}
