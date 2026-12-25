import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import * as THREE from 'three';
import models from '../landmarks/modelPlants.json' with { type: 'json' };
import { plantMatrix, type ModelPlant } from './modelPlants';

const at = (p: ModelPlant, v: [number, number, number]) => new THREE.Vector3(...v).applyMatrix4(new THREE.Matrix4().set(...(plantMatrix(p) as Parameters<THREE.Matrix4['set']>))).toArray().map(x => Math.round(x * 1000) / 1000);

test('a trough on a wall: along the wall, out of it, up', () => {
  const box: ModelPlant = { kind: 'box', at: [5, 3, 2], size: [1.2, 1, 1], out: [1, 0], colour: '#c8362e' };
  assert.deepEqual(at(box, [0, 0.1, 0]), [5.1, 3, 2]);
  assert.deepEqual(at(box, [0, 0, 0.3]), [5, 3.3, 2]);
  assert.deepEqual(at(box, [0.5, 0, 0]), [5, 3, 2.6]);
  assert.ok(new THREE.Matrix4().set(...(plantMatrix(box) as Parameters<THREE.Matrix4['set']>)).determinant() > 0, 'not mirrored');
});

test('every marked model is there and its plants are sound', () => {
  for (const [id, plants] of Object.entries(models as unknown as Record<string, ModelPlant[]>)) {
    assert.ok(fs.existsSync(`public/canal-drive/models/${id}.glb`), id);
    for (const p of plants) {
      assert.match(p.colour, /^#[0-9a-f]{6}$/, id); assert.ok(p.at[1] > 0 && p.size.every(s => s > 0.1 && s < 4), id);
      if (p.kind === 'box') assert.ok(Math.abs(Math.hypot(...p.out!) - 1) < 0.01, id);
    }
  }
});
