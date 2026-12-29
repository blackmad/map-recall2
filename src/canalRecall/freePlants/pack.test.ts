import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { calmFar, decodePack, encodePack, KEEP_NORMAL, FREE_PLANTS_EXTRACT, freePlantsOn } from './pack.ts';
import { GREEN_MODEL_IDS } from '../frontGreens/models.ts';
import { TUFTS } from '../frontGreens/tuft.ts';
import { PLANT_MODELS, POT_MODELS } from '../planting/plantingModels.ts';
import { modelMesh } from '../trees/treeModels.ts';
import { dropGrownShape, grow, GROWN, grownShapeId, grownTree, KINDS, LEAF_CELL, LEAF_SHEET, leafOf, withLeaf } from './grownTrees.ts';

test('everything is on unless the address says otherwise; a touch device keeps its old trees', () => {
  const parts = ['trees', 'boxes', 'beds'] as const, on = (search: string, touch = false) => parts.filter(p => freePlantsOn(p, search, { matchMedia: () => ({ matches: touch }) })).join();
  assert.equal(on(''), 'trees,boxes,beds'); assert.equal(on('', true), 'boxes,beds'); assert.equal(on('?x=1&y=2', true), 'boxes,beds');
  assert.equal(on('?freePlants=all', true), 'trees,boxes,beds'); assert.equal(on('?freePlants=fronts', true), 'boxes,beds'); assert.equal(on('?freePlants=0'), '');
  for (const p of parts) assert.equal(on(`?freePlants=${p}`), p);
});
test('a pack comes back as it went in', () => {
  const m = decodePack(encodePack(new Map([['a', { positions: [0, 0, 0, 2, 0, 0, 0, -1, 3], normals: [0, 0, 1, 0, 0, 1, 1, 0, 0], colours: [0, 1, 2, 1, 1, 1, 0.5, 0.5, 0.5], bark: [1, 0, 0], uvs: [0, 0, 1, 0.5, 0.25, 1], index: [2, 1, 0] }]]))).get('a')!;
  assert.equal(m.triangles, 1);
  [0, -1, 3, 2, 0, 0, 0, 0, 0].forEach((v, i) => assert.ok(Math.abs(m.positions[i] - v) < 1e-3)); assert.deepEqual([...m.bark], [0, 0, 1]);
  assert.ok(Math.abs(m.colours[8] - 2) < 0.01 && Math.abs(m.uvs[3] - 0.5) < 1e-3);
});
test('the extract: every shape is known, stands on the ground and stays inside its budget', () => {
  const pack = decodePack(new Uint8Array(fs.readFileSync(new URL(`../../../public/data/extracts/amsterdam/${FREE_PLANTS_EXTRACT}/fronts.bin`, import.meta.url))));
  const known = (n: string) => n === 'window-box' || n.startsWith('cafe-') || n === 'table-flower' || [...PLANT_MODELS, ...POT_MODELS].some(m => n === `plant-${m}`) || (GREEN_MODEL_IDS as readonly string[]).includes(n) || (TUFTS as readonly string[]).includes(n);
 for (const [name, m] of pack) {
    const id = name.split('/')[0]; assert.ok(known(id), name);
    assert.ok(m.triangles <= 2450, `${name} ${m.triangles}`); assert.ok(m.positions.every(Number.isFinite), name);
    if (id !== 'window-box' && !id.startsWith('cafe-') && !(TUFTS as readonly string[]).includes(id)) for (let i = 2; i < m.positions.length; i += 3) assert.ok(m.positions[i] > -0.05, name);
  }
});
test('the extract: every leaf faces the side its light comes from, as only fronts are drawn; grass blades have both', () => {
  const pack = decodePack(new Uint8Array(fs.readFileSync(new URL(`../../../public/data/extracts/amsterdam/${FREE_PLANTS_EXTRACT}/fronts.bin`, import.meta.url))));
  for (const [name, m] of pack) {
    let away = 0;
    for (let t = 0; t < m.triangles; t++) {
      const p = (k: number, q: number) => m.positions[9 * t + 3 * k + q], n = [0, 1, 2].map(q => m.normals[9 * t + q] + m.normals[9 * t + 3 + q] + m.normals[9 * t + 6 + q]), e = [0, 1, 2].map(q => p(1, q) - p(0, q)), f = [0, 1, 2].map(q => p(2, q) - p(0, q));
      if ((e[1] * f[2] - e[2] * f[1]) * n[0] + (e[2] * f[0] - e[0] * f[2]) * n[1] + (e[0] * f[1] - e[1] * f[0]) * n[2] < -1e-5) away++;
    }
    const blades = /^(grass-plume|pot-bamboo|plant-spike|plant-tussock|cafe-grass)/.test(name); assert.ok(blades ? away <= m.triangles / 2 : away <= m.triangles * 0.02, `${name}: ${away} of ${m.triangles} face away`);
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
  assert.deepEqual(grownShapeId('tree-dome-2', 'near'), { shape: 'dome-0', lod: 'near' });
  const farBefore = grownTree('tree-dome-0', 'far');
  dropGrownShape('dome-0', 'near');
  assert.equal(grownTree('tree-dome-0', 'far'), farBefore, 'dropping near keeps far intact');
  const nearRegrown = grownTree('tree-dome-0', 'near');
  assert.ok(nearRegrown && nearRegrown.positions.length > 0, 'regrows cleanly after drop');
});
test('far leaves take a calmer colour but keep their outline, in every material that draws from it', () => {
  const standard = THREE.ShaderLib.standard.fragmentShader, calm = calmFar(standard);
  assert.notEqual(calm, standard, 'three.js still has the line we replace');
  assert.ok(calm.includes('vec4(mix(leafTexel.rgb, leafCalm, leafShare), leafTexel.a)'), 'the outline is never read from the coarser level');
  for (const file of ['housePlants.ts', '../engine/plantingLayer.ts', '../engine/streetLifeLayer.ts']) {
    const source = fs.readFileSync(new URL(file, import.meta.url), 'utf8');
    assert.ok(source.includes('packTexture(') && source.includes('calmFar('), file);
  }
});
test('three.js still turns back faces with the line we take out', () => assert.notEqual(KEEP_NORMAL(THREE.ShaderChunk.normal_fragment_begin), THREE.ShaderChunk.normal_fragment_begin));
test('a grown crown fills no more pixels than our own model of its kind: its cards seen from the side, back faces too', () => {
  const area = (m: { positions: ArrayLike<number>; bark: ArrayLike<number>; triangles: number }, both: boolean) => {
    let a = 0;
    for (let t = 0; t < m.triangles; t++) {
      if (m.bark[3 * t]) continue; const p = (k: number, q: number) => m.positions[9 * t + 3 * k + q], s = (p(1, 0) - p(0, 0)) * (p(2, 2) - p(0, 2)) - (p(2, 0) - p(0, 0)) * (p(1, 2) - p(0, 2));
      if (both || s > 0) a += Math.abs(s) / 2;
    }
    return a;
  };
  for (const kind of Object.keys(KINDS)) for (const [lod, most] of [['near', 0.7], ['far', 0.95]] as const) {
    const now = area(grow(`${kind}-0`)[lod], true), own = area(modelMesh(`tree-${kind}-0`, 'lush', lod) as any, false);
    assert.ok(now < most * own, `${kind} ${lod}: ${(now / own).toFixed(2)} of our own`);
  }
});

test('a species has its own leaf, or the nearest; it travels with the instance colour and leaves the colour as it was', () => {
  for (const [species, leaf] of [['platanus hispanica', 'plane'], ["ulmus hollandica 'vegeta'", 'elm'], ['acer campestre', 'maple'], ['acer negundo', 'ash'], ['salix alba', 'willow'], ['alnus glutinosa', 'alder'], ['tilia europaea', 'lime'], ['', null]] as const) assert.equal(leafOf(species), leaf, species);
  assert.ok(Object.keys(LEAF_CELL).length <= LEAF_SHEET[0] * LEAF_SHEET[1]);
  assert.equal(withLeaf(0.3, ''), 0.3);
  for (const species of ['fraxinus excelsior', 'tilia cordata']) { const r = Math.fround(withLeaf(0.3, species)); assert.equal(Math.floor(r / 2) - 1, LEAF_CELL[leafOf(species)!]); assert.ok(Math.abs(r % 2 - 0.3) < 1e-5); }
});
test('the extract: the leaves of ground cover stand up at its real height, a third to half its width, instead of lying like a rug', () => {
  const pack = decodePack(new Uint8Array(fs.readFileSync(new URL(`../../../public/data/extracts/amsterdam/${FREE_PLANTS_EXTRACT}/fronts.bin`, import.meta.url))));
  for (const [id, flat] of [['leafy', 0.33], ['bloom', 0.45], ['bush0', 0.5], ['bush1', 0.5]] as const) {
    const m = pack.get(`plant-${id}/near`)!; let up = 0;
    for (let t = 0; t < m.triangles; t++) {
      const p = (k: number) => [m.positions[9 * t + 3 * k], m.positions[9 * t + 3 * k + 1], m.positions[9 * t + 3 * k + 2] * flat], [a, b, c] = [p(0), p(1), p(2)], e = b.map((v, q) => v - a[q]), f = c.map((v, q) => v - a[q]);
      const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; if (Math.abs(n[2]) < 0.82 * Math.hypot(...n)) up++;
    }
    assert.ok(up > 0.5 * m.triangles, `${id}: ${up} of ${m.triangles} steeper than 35 degrees`);
  }
});

test('the pieces of a plant on a wall lie along it and close into one mass', () => {
  const pack = decodePack(new Uint8Array(fs.readFileSync(new URL(`../../../public/data/extracts/amsterdam/${FREE_PLANTS_EXTRACT}/fronts.bin`, import.meta.url))));
  for (const id of TUFTS) for (const lod of ['near', 'far']) {
    const m = pack.get(`${id}/${lod}`)!, tris: number[][] = []; let along = 0, all = 0;
    for (let i = 0; i < m.positions.length; i += 9) {
      const p = Array.from(m.positions.slice(i, i + 9)), e = [0, 1, 2].map(k => p[3 + k] - p[k]), f = [0, 1, 2].map(k => p[6 + k] - p[k]);
      const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n); tris.push(p); all += l; along += Math.abs(n[1]);
    }
    assert.ok(along / all > 0.6, `${id}/${lod}: ${along / all} of the leaves face the street; level branches read as little trees on shelves`);
    // Half a metre apart, as front-leaves-v1 places them: every spot of the wall between four pieces is covered.
    const over = (x: number, z: number) => tris.some(([ax, , az, bx, , bz, cx, , cz]) => { const s = (px: number, pz: number, qx: number, qz: number) => (qx - px) * (z - pz) - (qz - pz) * (x - px), a = s(ax, az, bx, bz), b = s(bx, bz, cx, cz), c = s(cx, cz, ax, az); return (a >= 0 && b >= 0 && c >= 0) || (a <= 0 && b <= 0 && c <= 0); });
    for (let x = 0; x <= 0.5; x += 0.05) for (let z = 0; z <= 0.5; z += 0.05) assert.ok([0, 0.5].some(u => [0, 0.5].some(v => over(x - u, z - v))), `${id}/${lod}: bare wall at ${x}, ${z}`);
  }
});
