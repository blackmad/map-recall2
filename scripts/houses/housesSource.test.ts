import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SLOT_LAYERS } from '../../src/canalRecall/look/cityLook';
import { chunkFields, housesSource } from './housesSource';

test('a site refuses files of another format without anyone raising a number', () => {
  const now = housesSource(), slots = SLOT_LAYERS as unknown as unknown[];
  slots.push(slots.shift());
  try { assert.notEqual(housesSource(), now, 'the pictures of a wall moved'); } finally { slots.unshift(slots.pop()); }
  assert.equal(housesSource(), now);
});

test('the fields of a chunk count, not what is said about them', () => {
  const code = (body: string) => `export type VertexRange = { id: string };\nexport type Chunk = {\n${body}\n};\n`, fields = chunkFields(code('  /** One. */\n  uvs: Float32Array;'));
  assert.equal(chunkFields(code('  uvs: Float32Array; // two')), fields);
  assert.notEqual(chunkFields(code('  uvs: Int16Array;')), fields);
  assert.throws(() => chunkFields('type Chunk = {}'), /no `export type/);
});
