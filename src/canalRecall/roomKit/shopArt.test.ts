import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { decodePack, VERTEX_BYTES } from './pack';
import { ART_CELLS, ART_COLS, artBytes, artTone, COVERS, isArt } from './shopArt';
import { isBread } from './breadSheet';

const cellAt = (u: number, v: number): number => (v < 128 ? Math.floor(v / 32) * ART_COLS : COVERS + Math.floor((v - 128) / 64) * ART_COLS) + Math.floor(u / 32);

test('every cover and poster has its own place on the sheet, and a colour for afar', () => {
  assert.equal(ART_CELLS, 48);
  for (let cell = 0; cell < ART_CELLS; cell++) {
    const [a, b, top, foot] = artBytes(cell);
    for (const [u, v] of [[a, top], [b, top], [b, foot], [a, foot]]) assert.equal(cellAt(u, v), cell);
    for (const x of [a, b, top, foot]) assert.ok(Number.isInteger(x) && x >= 0 && x <= 255);
    assert.match(artTone(cell), /^#[0-9a-f]{6}$/);
  }
});

test('baked covers and posters each show one whole picture, and only the packs that load the sheet late have them', () => {
  const seen = new Map<string, Set<number>>();
  for (const name of readdirSync('public/canal-drive/room-kit').filter(f => f.endsWith('.bin'))) {
    const file = readFileSync(`public/canal-drive/room-kit/${name}`), pack = decodePack(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer);
    for (const m of pack.modules) for (const [lod, l] of m.levels.entries()) {
      const vertex = new Uint8Array(pack.buffer, l.v, l.vn * VERTEX_BYTES), index = new Uint16Array(pack.buffer, l.i, l.in);
      for (let t = 0; t < l.in; t += 3) {
        const corners = [0, 1, 2].map(k => index[t + k] * VERTEX_BYTES).filter(o => isArt(vertex[o + 11]) && !isBread(vertex[o + 11])); if (!corners.length) continue;
        const cells = new Set(corners.map(o => cellAt(vertex[o + 9], vertex[o + 10])));
        assert.ok(corners.length === 3 && cells.size === 1 && lod < 2, `${m.id} at level ${lod}: a picture over cells ${[...cells]}`);
        const key = name.replace('.bin', ''); seen.set(key, (seen.get(key) ?? new Set()).add([...cells][0]));
      }
    }
  }
  // Never in the pack every shop loads: the sheet would then come down in every street.
  assert.deepEqual([...seen.keys()].sort(), ['bar', 'cafe', 'gifts', 'posters', 'restaurant']);
  assert.ok([...seen.get('gifts')!].filter(c => c < COVERS).length >= 28, 'a bookshop shows most of the covers');
});
