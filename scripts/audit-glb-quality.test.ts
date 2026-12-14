import assert from 'node:assert/strict';
import {test} from 'node:test';
import {argValue, flatnessWarning, missingIds} from './audit-glb-quality.ts';

test('argValue reads --id=x and --id x alike', () => {
  assert.equal(argValue(['node', 's', '--id=de-mirandabad'], 'id'), 'de-mirandabad');
  assert.equal(argValue(['node', 's', '--id', 'de-mirandabad'], 'id'), 'de-mirandabad');
  assert.equal(argValue(['node', 's', '--quiet'], 'id'), undefined);
});
test('argValue throws on a valued option without its value (no silent every-model run)', () => {
  assert.throws(() => argValue(['node', 's', '--id'], 'id'), /needs a value/);
  assert.throws(() => argValue(['node', 's', '--id', '--quiet'], 'id'), /needs a value/);
});
test('missingIds names ids with no GLB', () => {
  assert.deepEqual(missingIds(['a', 'b'], [{id: 'a'}]), ['b']);
  assert.deepEqual(missingIds([], []), []);
});
test('flatnessWarning flags low triangle density and sticker glazing on non-tiny buildings', () => {
  const box = {min: [0, 0, 0] as [number, number, number], max: [20, 10, 20] as [number, number, number]}; // 800 m2 wallBoxArea
  assert.match(flatnessWarning({triangles: 200, bounds: box}) ?? '', /low triangle density/);
  assert.equal(flatnessWarning({triangles: 2000, bounds: box}), undefined);
  const stickerSlots = {coverage: 1, slottedArea: 100, inferredArea: 0, totalArea: 100, materials: [
    {name: 'brick', slot: 'brick', share: 0.85, area: 85, exempt: false, inferred: false},
    {name: 'glass', slot: 'glass', share: 0.14, area: 14, exempt: false, inferred: false},
    {name: 'frame', slot: 'frame', share: 0.01, area: 1, exempt: false, inferred: false},
  ]};
  assert.match(flatnessWarning({triangles: 2000, bounds: box}, stickerSlots) ?? '', /sticker-style glazing/);
});
