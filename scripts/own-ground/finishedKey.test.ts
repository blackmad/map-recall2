import assert from 'node:assert/strict';
import test from 'node:test';
import type { BuiltCell } from '../../src/canalRecall/ownGround/groundCell.ts';
import { groundTrialOptions, repairLater } from '../../src/canalRecall/ownGround/groundFixes.ts';
import { afterCode, cellKey } from './finishedKey.ts';

const cell = (buildMs = 1, z = 0): BuiltCell => ({
  key: '0_0', lod: 0, detail: 'full', rect: [0, 0, 1000, 1000], stats: { triangles: 1, buildMs, phases: { roads: buildMs }, roads: { ms: buildMs, kerbs: 4 } },
  layers: { land: { positions: Float32Array.of(0, 0, z, 1, 0, 0, 0, 1, 0), normals: new Float32Array(9), uvs: new Float32Array(6), indices: Uint32Array.of(0, 1, 2) } },
  mask: { x0: 0, y0: 0, res: 1, width: 1, height: 1, texels: Uint8Array.of(9, 9) },
}) as unknown as BuiltCell;

test('a cell keeps its key however long it took, and loses it with any change to what is drawn', () => {
  const key = cellKey(cell(), [['a']], 'code');
  assert.equal(cellKey(cell(77), [['a']], 'code'), key);
  const wet = cell(); wet.mask!.texels[0] = 8;
  const others = [cellKey(cell(1, 0.001), [['a']], 'code'), cellKey(cell(), [['b']], 'code'), cellKey(cell(), [['a']], 'other code'), cellKey(wet, [['a']], 'code')];
  assert.equal(new Set([key, ...others]).size, 5);
});

test('only what comes after the build counts as its code', () => {
  assert.match(afterCode(), /^[0-9a-f]{64}$/);
  assert.equal(afterCode(), afterCode());
});

test('the repair is left to the builder in near squares of a computer', () => {
  const on = { groundWholeLater: true };
  assert.deepEqual([repairLater(on, 0, 'full'), repairLater(on, 1, 'full'), repairLater(on, 0, 'touch'), repairLater({}, 0, 'full')], [true, false, false, false]);
  assert.deepEqual(groundTrialOptions({}), {});
});
