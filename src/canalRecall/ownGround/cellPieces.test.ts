import test from 'node:test';
import assert from 'node:assert/strict';
import { anyPiece, cutCell, cutMesh, PIECE_GRID, piecesCover, piecesFor, piecesSpare, pieceTileGrid, PIECES_LOAD, PIECES_NEED } from './cellPieces.js';
import { viewFootprint } from '../engine/worldStreamer.js';
import type { BuiltCell } from './groundCell.js';
import type { CompactMesh } from './compactMesh.js';

const RECT: [number, number, number, number] = [0, 0, 1000, 1000];
// The default view behind the bike on a phone.
const VIEW = viewFootprint(16.1, 60, 52.37, 393, 659);

/** A 20×20 sheet over the cell, one quad 50 m, each vertex carrying its own number. */
function sheet(): CompactMesh {
  const n = 20, positions: number[] = [], normals: number[] = [], look: number[] = [], indices: number[] = [];
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { positions.push(i * 50, j * 50, i + j); normals.push(i, j, 127); look.push(i, j, 1, 2); }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; indices.push(a, a + 1, a + n + 2, a, a + n + 2, a + n + 1); }
  return { positions: Float32Array.from(positions), normals: Int8Array.from(normals), look: Uint8Array.from(look), indices: Uint32Array.from(indices) };
}

test('the outline of the default phone view is a strip, wider at the far end', () => {
  assert.ok(VIEW.back > 100 && VIEW.back < 400, `${VIEW.back}`);
  assert.ok(VIEW.ahead > VIEW.back && VIEW.aheadHalf > VIEW.backHalf, JSON.stringify(VIEW));
});

test('a cell ahead is wanted in part, one behind not at all, and what is asked for holds through a small turn and move', () => {
  const ahead = piecesFor([100, 200, 1100, 1200], [0, 0], 0, VIEW, PIECES_LOAD, 1500), n = [...ahead].filter(c => c === '1').length;
  assert.ok(n > 0 && n < PIECE_GRID ** 2, `${n} squares`);
  assert.equal(anyPiece(piecesFor([-500, -2200, 500, -1200], [0, 0], 0, VIEW, PIECES_LOAD, 1500)), false);
  assert.ok(piecesCover(ahead, piecesFor([100, 200, 1100, 1200], [0, 40], 10, VIEW, PIECES_NEED, 1500)));
  assert.ok(!piecesCover(ahead, piecesFor([100, 200, 1100, 1200], [0, 0], 90, VIEW, PIECES_NEED, 1500)));
  assert.ok(piecesCover(undefined, ahead) && !piecesCover(ahead, undefined) && piecesCover(undefined, undefined));
});

test('a whole cell is cut down when far less is wanted, not for a few squares', () => {
  const some = '1'.repeat(20) + '0'.repeat(44), most = '1'.repeat(50) + '0'.repeat(14);
  assert.deepEqual([piecesSpare(undefined, some), piecesSpare(undefined, most), piecesSpare(most, some), piecesSpare(some, most), piecesSpare(undefined, undefined)], [true, false, true, false, false]);
});

test('a cut mesh keeps every triangle that reaches a wanted square, on its own vertices, unchanged', () => {
  const m = sheet(), pieces = [...'0'.repeat(64)].map((_, k) => (k === 9 || k === 10 ? '1' : '0')).join(''), cut = cutMesh(m, RECT, pieces)!;
  const tri = (g: CompactMesh, t: number): string => [0, 1, 2].map(k => { const v = g.indices[t * 3 + k]; return [...g.positions.slice(v * 3, v * 3 + 3), ...g.normals.slice(v * 3, v * 3 + 3), ...g.look!.slice(v * 4, v * 4 + 4)].join(','); }).join(' ');
  const want: string[] = [];
  for (let t = 0; t < m.indices.length / 3; t++) {
    const xs = [0, 1, 2].map(k => m.positions[m.indices[t * 3 + k] * 3]), ys = [0, 1, 2].map(k => m.positions[m.indices[t * 3 + k] * 3 + 1]);
    // Squares 9 and 10 are x 125-375, y 125-250; a box that touches the edge from the south-west counts as inside.
    if (Math.max(...xs) >= 125 && Math.min(...xs) < 375 && Math.max(...ys) >= 125 && Math.min(...ys) < 250) want.push(tri(m, t));
  }
  assert.deepEqual(Array.from({ length: cut.indices.length / 3 }, (_, t) => tri(cut, t)), want);
  assert.equal(Math.max(...cut.indices) + 1, cut.positions.length / 3);
  assert.ok(cut.indices instanceof Uint16Array);
  assert.equal(cutMesh(m, RECT, '0'.repeat(64)), null);
  assert.equal(cutMesh(m, RECT, '1'.repeat(64))!.indices.length, m.indices.length);
});

test('a cut cell says what it holds and counts only that', () => {
  const cell = { key: '0_0', lod: 0, detail: 'touch', rect: RECT, layers: { land: sheet() }, mask: null, stats: { triangles: 800, byLayer: { land: 800 }, bytes: 1 } } as unknown as BuiltCell;
  const pieces = '1' + '0'.repeat(63), cut = cutCell(cell, pieces);
  assert.equal(cut.pieces, pieces);
  assert.equal(cut.stats.triangles, cut.layers.land!.indices.length / 3);
  assert.ok(cut.stats.triangles < 30 && cut.stats.triangles > 0);
  assert.deepEqual([pieceTileGrid(6, undefined), pieceTileGrid(6, '1'.repeat(64)), pieceTileGrid(6, pieces), pieceTileGrid(0, pieces)], [6, 6, 1, 0]);
});
