import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { decodePack, encodePack, KEEP_NORMAL, PLANT_TRIAL_EXTRACT, plantTrialOn } from './trial.ts';
import { GREEN_MODEL_IDS } from '../frontGreens/models.ts';
import { TUFTS } from '../frontGreens/tuft.ts';
import { TREE_KINDS } from '../trees/treeModels.ts';

test('the trial is off unless the address asks for it', () => {
  assert.equal(plantTrialOn('trees', ''), false); assert.equal(plantTrialOn('fronts', '?plantTrial=0'), false);
  assert.equal(plantTrialOn('trees', '?plantTrial=1'), true); assert.equal(plantTrialOn('trees', '?plantTrial=fronts'), false); assert.equal(plantTrialOn('fronts', '?plantTrial=fronts'), true);
});
test('a pack comes back as it went in', () => {
  const m = decodePack(encodePack(new Map([['a', { positions: [0, 0, 0, 2, 0, 0, 0, -1, 3], normals: [0, 0, 1, 0, 0, 1, 1, 0, 0], colours: [0, 1, 2, 1, 1, 1, 0.5, 0.5, 0.5], bark: [1, 0, 0], uvs: [0, 0, 1, 0.5, 0.25, 1], index: [2, 1, 0] }]]))).get('a')!;
  assert.equal(m.triangles, 1);
  [0, -1, 3, 2, 0, 0, 0, 0, 0].forEach((v, i) => assert.ok(Math.abs(m.positions[i] - v) < 1e-3)); assert.deepEqual([...m.bark], [0, 0, 1]);
  assert.ok(Math.abs(m.colours[8] - 2) < 0.01 && Math.abs(m.uvs[3] - 0.5) < 1e-3);
});
test('the extract: every shape is known, stands on the ground and stays inside its budget', () => {
  const at = (f: string) => decodePack(new Uint8Array(fs.readFileSync(new URL(`../../../public/data/extracts/amsterdam/${PLANT_TRIAL_EXTRACT}/${f}.bin`, import.meta.url))));
  const known = (n: string) => (TREE_KINDS.includes(n.split('-')[1]) && n.startsWith('tree-')) || /^plant-(bush0|bush1|mound|hedge)$/.test(n) || (GREEN_MODEL_IDS as readonly string[]).includes(n) || (TUFTS as readonly string[]).includes(n);
  for (const [name, m] of [...at('trees'), ...at('fronts')]) {
    const [id, lod] = name.split('/'); assert.ok(known(id), name);
    assert.ok(m.triangles <= (id.startsWith('tree-') ? (lod === 'near' ? 9500 : 2700) : 2400), `${name} ${m.triangles}`);
    assert.ok(m.positions.every(Number.isFinite)); let top = -9, low = 9; for (let i = 2; i < m.positions.length; i += 3) { top = Math.max(top, m.positions[i]); low = Math.min(low, m.positions[i]); }
    if (id.startsWith('tree-')) assert.ok(top > 0.99 && top < 1.01 && low > -0.01, name);
    else if (!(TUFTS as readonly string[]).includes(id)) assert.ok(low > -0.05, name);
  }
});
test('three.js still turns back faces with the line the trial takes out', () => assert.notEqual(KEEP_NORMAL(THREE.ShaderChunk.normal_fragment_begin), THREE.ShaderChunk.normal_fragment_begin));
