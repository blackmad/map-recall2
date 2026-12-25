import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { decodePack, encodePack, KEEP_NORMAL, FREE_PLANTS_EXTRACT, freePlantsOn } from './pack.ts';
import { GREEN_MODEL_IDS } from '../frontGreens/models.ts';
import { TUFTS } from '../frontGreens/tuft.ts';
import { PLANT_MODELS } from '../planting/plantingModels.ts';
import { modelMesh } from '../trees/treeModels.ts';
import { grow, GROWN, grownTree, KINDS } from './grownTrees.ts';

test('the small plants are on and the trees off unless the address says otherwise', () => {
  assert.equal(freePlantsOn('trees', ''), false); assert.equal(freePlantsOn('fronts', ''), true);
  for (const part of ['trees', 'fronts'] as const) { assert.equal(freePlantsOn(part, '?freePlants=all'), true); assert.equal(freePlantsOn(part, '?freePlants=0'), false); }
  assert.equal(freePlantsOn('trees', '?freePlants=trees'), true); assert.equal(freePlantsOn('fronts', '?freePlants=trees'), false); assert.equal(freePlantsOn('fronts', '?freePlants=0'), false);
  assert.equal(freePlantsOn('trees', '?freePlants=fronts'), false); assert.equal(freePlantsOn('fronts', '?freePlants=fronts'), true);
});
test('a pack comes back as it went in', () => {
  const m = decodePack(encodePack(new Map([['a', { positions: [0, 0, 0, 2, 0, 0, 0, -1, 3], normals: [0, 0, 1, 0, 0, 1, 1, 0, 0], colours: [0, 1, 2, 1, 1, 1, 0.5, 0.5, 0.5], bark: [1, 0, 0], uvs: [0, 0, 1, 0.5, 0.25, 1], index: [2, 1, 0] }]]))).get('a')!;
  assert.equal(m.triangles, 1);
  [0, -1, 3, 2, 0, 0, 0, 0, 0].forEach((v, i) => assert.ok(Math.abs(m.positions[i] - v) < 1e-3)); assert.deepEqual([...m.bark], [0, 0, 1]);
  assert.ok(Math.abs(m.colours[8] - 2) < 0.01 && Math.abs(m.uvs[3] - 0.5) < 1e-3);
});
test('the extract: every shape is known, stands on the ground and stays inside its budget', () => {
  const pack = decodePack(new Uint8Array(fs.readFileSync(new URL(`../../../public/data/extracts/amsterdam/${FREE_PLANTS_EXTRACT}/fronts.bin`, import.meta.url))));
  const known = (n: string) => n === 'window-box' || PLANT_MODELS.some(m => n === `plant-${m}`) || (GREEN_MODEL_IDS as readonly string[]).includes(n) || (TUFTS as readonly string[]).includes(n);
  for (const [name, m] of pack) {
    const id = name.split('/')[0]; assert.ok(known(id), name);
    assert.ok(m.triangles <= 2450, `${name} ${m.triangles}`); assert.ok(m.positions.every(Number.isFinite), name);
    if (id !== 'window-box' && !(TUFTS as readonly string[]).includes(id)) for (let i = 2; i < m.positions.length; i += 3) assert.ok(m.positions[i] > -0.05, name);
  }
});
test('the grown trees: 1 high, as wide as our own model, with its bark, and the same tree every time', () => {
  for (const shape of GROWN) {
    const [kind, v] = shape.split('-'), both = grow(shape); assert.equal(grownTree(`tree-${kind}-${v}`, 'near'), both.near);
    for (const [lod, limit] of [['near', 9500], ['far', 2700]] as const) {
      const m = both[lod], own = modelMesh(`tree-${kind}-0`, 'lush', lod); let top = -9, low = 9;
      for (let i = 2; i < m.positions.length; i += 3) { top = Math.max(top, m.positions[i]); low = Math.min(low, m.positions[i]); }
      assert.ok(m.positions.every(Number.isFinite) && m.colours.every(Number.isFinite) && m.triangles <= limit, `${shape} ${lod}: ${m.triangles}`);
      assert.ok(top > 0.99 && top < 1.02 && low >= 0, `${shape} ${lod}: ${low} to ${top}`);
      const wide: number[] = []; own.bark.forEach((b, i) => { if (b < 0.5) wide.push(Math.hypot(own.positions[3 * i], own.positions[3 * i + 1])); }); wide.sort((a, b) => a - b);
      assert.ok(Math.abs(wide[Math.floor(wide.length * 0.9)] - KINDS[kind].wide[lod === 'near' ? 0 : 1]) < 0.01, `${kind} ${lod}: our own model changed its width`);
      const bark = own.bark.findIndex(b => b > 0.5); KINDS[kind].bark.forEach((c, q) => assert.ok(Math.abs(own.colours[3 * bark + q] - c) < 0.01, `${kind}: our own model changed its bark`));
    }
  }
  assert.equal(grownTree('tree-palm-0', 'near'), null); assert.equal(grownTree('tree-elm-0', 'speck'), null);
});
test('three.js still turns back faces with the line we take out', () => assert.notEqual(KEEP_NORMAL(THREE.ShaderChunk.normal_fragment_begin), THREE.ShaderChunk.normal_fragment_begin));
