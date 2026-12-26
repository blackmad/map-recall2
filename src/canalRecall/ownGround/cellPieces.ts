// The part of a ground cell a phone holds (pure, no THREE; phone memory, 2026-12-26).
//
// A ground cell is 1 km square and was held whole, while a phone's view behind the bike shows a narrow strip of it: 88 % of
// the ground triangles in memory lay off the screen. On a touch ring the page now names the squares of an 8×8 grid it
// needs (the screen's footprint, some turn and some way ahead, and everything close to the rider), the worker sends only
// the triangles that reach into them with their own vertices, and the page asks for the cell again when the view leaves
// what it holds. A triangle is kept whole when any of it may lie in a wanted square, so nothing on the screen is missing
// and no edge moves. The cell comes from its finished file each time (the browser's cache); a page that builds its own
// ground holds whole cells, because asking again there means building again.

import type { ViewFootprint } from '../engine/worldStreamer.js';
import type { BuiltCell } from './groundCell.js';
import { gpuMeshBytes, type CompactMesh, type GpuMesh } from './compactMesh.js';

type Rect = readonly [number, number, number, number];
type Vec2 = readonly [number, number];

/** Squares per side of a cell. */
export const PIECE_GRID = 8;
/** `PIECE_GRID`² characters, row-major from the south-west: '1' for a square that is wanted. */
export type Pieces = string;

/** How far past the screen squares count: degrees of turn either side, metres round the footprint, metres round the rider. */
export interface PieceMargin { turnDeg: number; aroundM: number; nearM: number }
/** What must be there (it holds until the ground re-plans: 60 m or 10 degrees on), and what is asked for when it is not. */
export const PIECES_NEED: PieceMargin = { turnDeg: 12, aroundM: 70, nearM: 150 }, PIECES_LOAD: PieceMargin = { turnDeg: 24, aroundM: 120, nearM: 220 };
/** The screen itself. */
export const PIECES_SEEN: PieceMargin = { turnDeg: 0, aroundM: 0, nearM: 0 };
const TURN_STEP_DEG = 12;

/** Metres from (f, s), ahead and beside the rider, to the footprint's nearest edge line; negative inside. */
function footprintDistance(v: ViewFootprint, f: number, s: number): number {
  const length = Math.max(1, v.ahead + v.back), slope = (v.aheadHalf - v.backHalf) / length;
  const side = (Math.abs(s) - (v.backHalf + (f + v.back) * slope)) / Math.hypot(1, slope);
  return Math.max(-v.back - f, f - v.ahead, side);
}

/** The squares of `rect` a view from `at` towards `headingDeg` wants, at most `reachM` from it. */
export function piecesFor(rect: Rect, at: Vec2, headingDeg: number, view: ViewFootprint, margin: PieceMargin, reachM: number): Pieces {
  const w = (rect[2] - rect[0]) / PIECE_GRID, h = (rect[3] - rect[1]) / PIECE_GRID, half = Math.hypot(w, h) / 2;
  const turns: Vec2[] = [];
  for (let t = -margin.turnDeg; t <= margin.turnDeg; t += TURN_STEP_DEG) { const a = (headingDeg + t) * Math.PI / 180; turns.push([Math.sin(a), Math.cos(a)]); }
  let out = '';
  for (let j = 0; j < PIECE_GRID; j++) for (let i = 0; i < PIECE_GRID; i++) {
    const dx = rect[0] + (i + 0.5) * w - at[0], dy = rect[1] + (j + 0.5) * h - at[1], d = Math.hypot(dx, dy);
    const wanted = d - half <= margin.nearM || (d - half <= reachM && turns.some(([x, y]) => footprintDistance(view, dx * x + dy * y, dx * y - dy * x) <= half + margin.aroundM));
    out += wanted ? '1' : '0';
  }
  return out;
}

export const anyPiece = (p: Pieces): boolean => p.includes('1');
/** Whether what is held (undefined: the whole cell) has every square of `need`. */
export function piecesCover(held: Pieces | undefined, need: Pieces | undefined): boolean {
  if (held === undefined) return true;
  if (need === undefined) return false;
  for (let i = 0; i < need.length; i++) if (need[i] === '1' && held[i] !== '1') return false;
  return true;
}

const countPieces = (p: Pieces): number => { let n = 0; for (const c of p) if (c === '1') n++; return n; };
/** Squares held past what would be asked for now before a cell is fetched again only to hold less. */
const SPARE_PIECES = 24;
/** Whether a cell (undefined: whole) holds so much more than `load` that it is worth cutting down: it came before the view was known, or from further up. */
export const piecesSpare = (held: Pieces | undefined, load: Pieces | undefined): boolean => load !== undefined && (held === undefined ? PIECE_GRID ** 2 : countPieces(held)) - countPieces(load) > SPARE_PIECES;

/** The tile grid for a cut cell: tiles as large as the whole cell's, so fewer triangles do not become more draws. */
export function pieceTileGrid(n: number, pieces: Pieces | undefined): number {
  if (pieces === undefined || n <= 1) return n;
  let i0 = PIECE_GRID, i1 = -1, j0 = PIECE_GRID, j1 = -1;
  for (let k = 0; k < pieces.length; k++) if (pieces[k] === '1') { const i = k % PIECE_GRID, j = Math.floor(k / PIECE_GRID); i0 = Math.min(i0, i); i1 = Math.max(i1, i); j0 = Math.min(j0, j); j1 = Math.max(j1, j); }
  return Math.max(1, Math.round(n * Math.max(i1 - i0 + 1, j1 - j0 + 1, 1) / PIECE_GRID));
}

/** The triangles of `m` whose box reaches into a wanted square, on their own vertices; null when there are none. */
export function cutMesh(m: CompactMesh, rect: Rect, pieces: Pieces): CompactMesh | null {
  const p = m.positions, idx = m.indices, vertices = p.length / 3, sx = PIECE_GRID / (rect[2] - rect[0]), sy = PIECE_GRID / (rect[3] - rect[1]);
  const square = (v: number): number => Math.min(PIECE_GRID - 1, Math.max(0, Math.floor(v)));
  const want = Uint8Array.from(pieces, c => (c === '1' ? 1 : 0)), renumber = new Int32Array(vertices).fill(-1), kept = new Uint32Array(idx.length);
  let used = 0, n = 0;
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
    const i0 = square((Math.min(p[a], p[b], p[c]) - rect[0]) * sx), i1 = square((Math.max(p[a], p[b], p[c]) - rect[0]) * sx);
    const j0 = square((Math.min(p[a + 1], p[b + 1], p[c + 1]) - rect[1]) * sy), j1 = square((Math.max(p[a + 1], p[b + 1], p[c + 1]) - rect[1]) * sy);
    let hit = false;
    for (let j = j0; j <= j1 && !hit; j++) for (let i = i0; i <= i1; i++) if (want[j * PIECE_GRID + i]) { hit = true; break; }
    if (!hit) continue;
    for (let k = 0; k < 3; k++) { const v = idx[t + k]; if (renumber[v] < 0) renumber[v] = used++; kept[n++] = renumber[v]; }
  }
  if (!n) return null;
  const take = <T extends Float32Array | Int8Array | Uint16Array | Uint8Array>(from: T): T => {
    const size = from.length / vertices, to = new (from.constructor as new (length: number) => T)(used * size);
    for (let v = 0; v < vertices; v++) { const at = renumber[v]; if (at >= 0) for (let k = 0; k < size; k++) to[at * size + k] = from[v * size + k]; }
    return to;
  };
  const out: CompactMesh = { positions: take(p), normals: take(m.normals), indices: used <= 65536 ? Uint16Array.from(kept.subarray(0, n)) : kept.slice(0, n) };
  if (m.colors) out.colors = take(m.colors);
  if (m.uvs) out.uvs = take(m.uvs);
  if (m.look) out.look = take(m.look);
  return out;
}

/** A compact cell cut to `pieces`; its counts and bytes are those of what is left. The water mask stays whole. */
export function cutCell(cell: BuiltCell, pieces: Pieces): BuiltCell {
  const layers: Record<string, CompactMesh> = {}, byLayer: Record<string, number> = {};
  let bytes = cell.mask ? cell.mask.texels.byteLength : 0, triangles = 0;
  for (const [layer, m] of Object.entries(cell.layers) as [string, GpuMesh | undefined][]) {
    const cut = m && cutMesh(m as CompactMesh, cell.rect, pieces);
    if (!cut) continue;
    layers[layer] = cut; byLayer[layer] = cut.indices.length / 3; triangles += byLayer[layer]; bytes += gpuMeshBytes(cut);
  }
  return { ...cell, pieces, layers: layers as unknown as BuiltCell['layers'], stats: { ...cell.stats, triangles, byLayer, bytes } };
}
