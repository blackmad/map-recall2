import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { CELL_W, LABEL_COLS, LABEL_ROWS, LABELS, labelBytes } from './labels';
import { isArt } from './shopArt';
import { decodePack, VERTEX_BYTES } from './pack';

const cellAt = (u: number, v: number): number => Math.floor(v / 256 * LABEL_ROWS) * LABEL_COLS + Math.floor(u / 256 * LABEL_COLS);

test('every label has its own cell on the sheet, and its bytes stay inside it', () => {
  assert.equal(new Set(LABELS.map(l => l.cell)).size, LABELS.length);
  assert.ok(LABELS.length <= LABEL_COLS * LABEL_ROWS && CELL_W > 0);
  for (const { cell } of LABELS) {
    const [a, b, top, foot] = labelBytes(cell);
    for (const [u, v] of [[a, top], [b, top], [b, foot], [a, foot]]) assert.equal(cellAt(u, v), cell);
    for (const x of [a, b, top, foot]) assert.ok(Number.isInteger(x) && x >= 0 && x <= 255);
  }
});

test('a baked label still points at one cell of the sheet', () => {
  let seen = 0;
  for (const name of ['grocer', 'super', 'care', 'salon', 'dept']) {
    const file = readFileSync(`public/canal-drive/room-kit/${name}.bin`), pack = decodePack(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer);
    for (const m of pack.modules) for (const l of m.levels) {
      const vertex = new Uint8Array(pack.buffer, l.v, l.vn * VERTEX_BYTES), index = new Uint16Array(pack.buffer, l.i, l.in);
      for (let t = 0; t < l.in; t += 3) {
        const corners = [0, 1, 2].map(k => index[t + k] * VERTEX_BYTES).filter(o => vertex[o + 11] & 64 && !isArt(vertex[o + 11])); // covers and crusts are on sheets of their own
        if (!corners.length) continue;
        const cells = new Set(corners.map(o => cellAt(vertex[o + 9], vertex[o + 10])));
        assert.ok(corners.length === 3 && cells.size === 1, `${m.id}: a label over cells ${[...cells]}`);
        seen++;
      }
    }
  }
  assert.ok(seen > 500, `${seen} label triangles`);
});
