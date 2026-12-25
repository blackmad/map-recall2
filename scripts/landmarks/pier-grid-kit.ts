import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import type {Col, FR} from './modern-front-kit';
import {put, type Pt} from './monument-front-kit';

/**
 * Office towers with a deep stone grid: glass lies on the core, floor bands and piers stand before it. A whole side of thirty storeys costs one
 * box a pier and three a storey, so the depth of every window is real and the tower stays light. Used by the Rembrandt and Mondriaan towers.
 */
/** Depth from the face of the piers to the core that carries the glass. */
export const REVEAL = 0.35;

/** One side of a block at `dist` from (cx, cz); `t` runs left to right as seen from outside. q: 0 = +z, 1 = +x, 2 = -z, 3 = -x. */
export function sideOf(q: number, cx: number, cz: number, dist: number): FR {
  const n: Pt = ([[0, 1], [1, 0], [0, -1], [-1, 0]] as Pt[])[q], tangent: Pt = [n[1], -n[0]];
  return {f: {origin: [cx + n[0] * dist, cz + n[1] * dist], tangent, n}, len: 2 * dist};
}
/** Box on a side from u0 to u1 and y0 to y1, its face `out` before the side's plane and `d` deep. */
export const panel = (b: BuildingTools, F: FR, u0: number, u1: number, y0: number, y1: number, d: number, c: Col, out = 0) => put(b, F.f, new T.BoxGeometry(u1 - u0, y1 - y0, d), (u0 + u1) / 2, (y0 + y1) / 2, out - d / 2, c);

export type Floor = {sill: number; head: number};
/** Storeys of windows `height` high, one every `step` metres down from the head `top`, none below `bottom`. */
export function floors(top: number, bottom: number, step: number, height = 2.55): Floor[] {
  const out: Floor[] = []; for (let y = top; y - height >= bottom - 0.01; y -= step) out.push({sill: y - height, head: y}); return out;
}

export interface GridOptions {
  /** Shorten the grid at an end where a neighbouring side already owns the corner. */
  trimLeft?: number; trimRight?: number;
  /** Height of the dark panel at the foot of every window, and of the one at its head. */
  sill?: number; head?: number;
  /** Panes across a window, with thin mullions between them and round the glass. */
  panes?: number; frame?: Col;
  /** Storeys (by index in `rows`) of dark louvres in place of glass. */
  louvres?: number[];
  wall?: Col; glass?: Col; dark?: Col;
}
/** A stretch of the grid from u0 to u1 and y0 to y1; `cols` are the window centres, `w` their width. The piers stand 6 cm proud of the bands. */
export function grid(b: BuildingTools, F: FR, u0: number, u1: number, y0: number, y1: number, rows: Floor[], cols: number[], w: number, o: GridOptions = {}) {
  const a = u0 + (o.trimLeft ?? 0), c = u1 - (o.trimRight ?? 0), glass0 = Math.min(...cols) - w / 2, glass1 = Math.max(...cols) + w / 2, sill = o.sill ?? 0.62, head = o.head ?? 0;
  const wall = o.wall ?? 'stone', glass = o.glass ?? 'glass', dark = o.dark ?? 'slate', sorted = cols.slice().sort((p, q) => p - q);
  rows.forEach((r, i) => {
    if (o.louvres?.includes(i)) return void panel(b, F, glass0, glass1, r.sill, r.head, 0.12, dark, -REVEAL + 0.12);
    panel(b, F, glass0, glass1, r.sill + sill, r.head - head, 0.06, glass, -REVEAL + 0.06);
    if (sill) panel(b, F, glass0, glass1, r.sill, r.sill + sill, 0.12, dark, -REVEAL + 0.12);
    if (head) panel(b, F, glass0, glass1, r.head - head, r.head, 0.12, dark, -REVEAL + 0.12);
  });
  // mullions run on from storey to storey behind the bands
  if (o.panes && rows.length) for (const u of sorted) for (let i = 0; i <= o.panes; i++) { const x = u - w / 2 + 0.03 + (w - 0.06) * i / o.panes; panel(b, F, x - 0.03, x + 0.03, Math.min(...rows.map(r => r.sill)), Math.max(...rows.map(r => r.head)), 0.16, o.frame ?? 'white', -REVEAL + 0.16); }
  // bands between the storeys
  const lines = [y0, ...rows.slice().sort((p, q) => p.sill - q.sill).flatMap(r => [r.sill, r.head]), y1];
  for (let i = 0; i < lines.length; i += 2) if (lines[i + 1] - lines[i] > 0.02) panel(b, F, a + 0.05, c - 0.05, lines[i], lines[i + 1], REVEAL - 0.1, wall, -0.06);
  // piers from the bottom to the top
  const edges = [a, ...sorted.flatMap(u => [u - w / 2, u + w / 2]), c];
  for (let i = 0; i < edges.length; i += 2) if (edges[i + 1] - edges[i] > 0.05) panel(b, F, edges[i], edges[i + 1], y0, y1, REVEAL + 0.03, wall);
}
