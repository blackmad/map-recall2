/**
 * The windows the shader grid (windowGridGlsl.ts) paints on a wall, and which of them the wall's own outline cuts: a
 * window that is partly on the wall and partly past its end, its top or an opening shows as a sliver of glass and frame.
 */
import { WINDOW_GRID_BAY_M, WINDOW_GRID_STOREY_M } from './windowGridGlsl.ts';

export type GridBox = readonly [number, number, number, number];
/** One wall face as drawn: its triangles in the grid's own metres (u, v), three points each. */
export type FaceUv = readonly (readonly [number, number, number, number, number, number])[];
export type GridWindow = { cell: [number, number]; /** Share of the window that is on the wall, 0..1. */ on: number };

const inside = (t: readonly number[], u: number, v: number): boolean => {
  const d = (a: number, b: number) => (t[b] - t[a]) * (v - t[a + 1]) - (t[b + 1] - t[a + 1]) * (u - t[a]);
  const p = d(0, 2), q = d(2, 4), r = d(4, 0), e = 1e-6;
  return (p >= -e && q >= -e && r >= -e) || (p <= e && q <= e && r <= e);
};
/** Samples a side: a window is judged on N x N points, 3 cm in from its frame's edge. */
const N = 7, INSET_M = 0.03;

export function gridWindows(face: FaceUv, box: GridBox): GridWindow[] {
  const cells = new Map<string, { cell: [number, number]; tris: (readonly number[])[] }>();
  for (const t of face) {
    const u0 = Math.min(t[0], t[2], t[4]) / WINDOW_GRID_BAY_M, u1 = Math.max(t[0], t[2], t[4]) / WINDOW_GRID_BAY_M;
    const v0 = Math.min(t[1], t[3], t[5]) / WINDOW_GRID_STOREY_M, v1 = Math.max(t[1], t[3], t[5]) / WINDOW_GRID_STOREY_M;
    for (let i = Math.floor(u0); i <= Math.floor(u1); i++) for (let j = Math.floor(v0); j <= Math.floor(v1); j++) {
      const k = `${i},${j}`; let c = cells.get(k); if (!c) cells.set(k, c = { cell: [i, j], tris: [] }); c.tris.push(t);
    }
  }
  const out: GridWindow[] = [];
  for (const { cell, tris } of cells.values()) {
    const x0 = (cell[0] + box[0]) * WINDOW_GRID_BAY_M + INSET_M, x1 = (cell[0] + box[2]) * WINDOW_GRID_BAY_M - INSET_M;
    const y0 = (cell[1] + box[1]) * WINDOW_GRID_STOREY_M + INSET_M, y1 = (cell[1] + box[3]) * WINDOW_GRID_STOREY_M - INSET_M;
    let n = 0;
    for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) { const u = x0 + (x1 - x0) * a / (N - 1), v = y0 + (y1 - y0) * b / (N - 1); if (tris.some(t => inside(t, u, v))) n++; }
    if (n) out.push({ cell, on: n / (N * N) });
  }
  return out;
}
export const isCut = (w: GridWindow): boolean => w.on < 1;
