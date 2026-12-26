// A hand-built model whose relief was not there yet stands on it as soon as it is (Heilige Familiekerk, Betondorp: 3.7 m in the air, 2026-12-26).
import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';

test('a model that came before its relief is stood when the relief arrives, and only that model', async () => {
  (globalThis as any).window ??= { location: { search: '' }, CanalRecallThree: { THREE }, CanalRecallSignatureLandmarks: {} };
  // @ts-expect-error the game's untyped source module
  const { SignatureLandmarks } = await import('../../../public/canal-drive/js/signature-landmarks-source.js');
  const entry = (id: string) => ({ spec: { id }, placement: { anchor: [4.939, 52.34] }, holder: new THREE.Group(), transform: new THREE.Matrix4(), units: 1, groundBase: 0 }) as any;
  const late = entry('late'), early = entry('early'), heights: Record<string, number | undefined> = { early: -1 };
  const asked: string[] = [], layer = Object.create(SignatureLandmarks.prototype);
  Object.assign(layer, { map: { triggerRepaint() {} }, _entries: [late, early], _groundBase: (_a: unknown, _half: number, id: string) => { asked.push(id); return heights[id]; } });
  layer.refreshGroundBases();
  assert.deepEqual([late.groundBase, late.groundWaiting, early.groundBase, early.groundWaiting], [0, true, -1, false]);
  asked.length = 0;
  assert.equal(layer.standWaitingModels(), 0, 'still no relief');
  heights.late = -3.7;
  assert.equal(layer.standWaitingModels(), 1);
  assert.equal(late.holder.matrix.elements[14], -3.7);
  assert.equal(layer.standWaitingModels(), 0, 'nobody waits any more');
  assert.deepEqual(asked, ['late', 'late'], 'the standing model is not measured again');
});

test('arriving relief reaches the models without a new ground revision', async () => {
  const { CityExtras } = await import('../engine/cityExtras');
  let stood = 0;
  const extras = new CityExtras({ cameraMap: {}, sharedFrame: {}, mercator: {}, extractPath: () => '', threeBuildings: () => null, completeCity: () => null,
    measuredColoursOnly: () => false, trees3d: false, repaint: () => {}, relight: () => {}, fail: () => {} } as any);
  extras.standWaitingModels();
  extras.signature = { standWaitingModels: () => { stood++; } };
  extras.standWaitingModels();
  assert.equal(stood, 1);
});
