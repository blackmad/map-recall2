// Which triangles of a ground mesh lie over a point (pure): bins on a BIN_M grid, laid out as one offsets array and one
// id array. The checks ask a built cell for its layers at thousands of points, and reading every triangle of a 1 km cell
// for each took longer than building the cell did.

export interface BinnedMesh { positions: ArrayLike<number>; indices: ArrayLike<number> }

const BIN_M = 8;
/** Points asked of a mesh before it is binned: binning costs about as much as this many full scans. */
const SCANS_FIRST = 6;

interface Bins { x0: number; y0: number; nx: number; ny: number; start: Uint32Array; ids: Uint32Array }
const memory = new WeakMap<BinnedMesh, { positions: ArrayLike<number>; indices: ArrayLike<number>; asked: number; bins: Bins | null }>();

function bin(m: BinnedMesh): Bins {
  const p = m.positions, ix = m.indices;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < ix.length; i++) {
    const v = ix[i] * 3;
    if (p[v] < x0) x0 = p[v]; if (p[v] > x1) x1 = p[v];
    if (p[v + 1] < y0) y0 = p[v + 1]; if (p[v + 1] > y1) y1 = p[v + 1];
  }
  if (!ix.length) return { x0, y0, nx: 0, ny: 0, start: new Uint32Array(1), ids: new Uint32Array(0) };
  const nx = Math.floor((x1 - x0) / BIN_M) + 1, ny = Math.floor((y1 - y0) / BIN_M) + 1, start = new Uint32Array(nx * ny + 1);
  const each = (t: number, visit: (b: number) => void) => {
    const a = ix[t] * 3, b = ix[t + 1] * 3, c = ix[t + 2] * 3;
    const i0 = Math.floor((Math.min(p[a], p[b], p[c]) - x0) / BIN_M), i1 = Math.floor((Math.max(p[a], p[b], p[c]) - x0) / BIN_M);
    const j0 = Math.floor((Math.min(p[a + 1], p[b + 1], p[c + 1]) - y0) / BIN_M), j1 = Math.floor((Math.max(p[a + 1], p[b + 1], p[c + 1]) - y0) / BIN_M);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) visit(j * nx + i);
  };
  for (let t = 0; t < ix.length; t += 3) each(t, b => { start[b + 1]++; });
  for (let b = 0; b < nx * ny; b++) start[b + 1] += start[b];
  const ids = new Uint32Array(start[nx * ny]), at = start.slice(0, nx * ny);
  for (let t = 0; t < ix.length; t += 3) each(t, b => { ids[at[b]++] = t; });
  return { x0, y0, nx, ny, start, ids };
}

/**
 * Calls `visit` with the index offset of every triangle that may lie over (x, y), in mesh order: a superset of those
 * that do, so the caller still tests each one. The first few points of a mesh read every triangle.
 */
export function trianglesNear(m: BinnedMesh, x: number, y: number, visit: (t: number) => void): void {
  let known = memory.get(m);
  if (!known || known.positions !== m.positions || known.indices !== m.indices) memory.set(m, known = { positions: m.positions, indices: m.indices, asked: 0, bins: null });
  if (!known.bins && known.asked++ < SCANS_FIRST) { for (let t = 0; t < m.indices.length; t += 3) visit(t); return; }
  const b = known.bins ??= bin(m), i = Math.floor((x - b.x0) / BIN_M), j = Math.floor((y - b.y0) / BIN_M);
  if (!(i >= 0 && j >= 0 && i < b.nx && j < b.ny)) return;
  for (let k = b.start[j * b.nx + i], end = b.start[j * b.nx + i + 1]; k < end; k++) visit(b.ids[k]);
}
