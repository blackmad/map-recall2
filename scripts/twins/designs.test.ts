import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {rasteriseModels} from '../../src/canalRecall/glbRaster/render.ts';
import {writeTypeGlb} from '../../src/canalRecall/buildingTypes/glb.ts';
import type {RuntimeInstance} from '../../src/canalRecall/buildingTypes/runtime.ts';
import {designs} from './designs/index.ts';
import {rows} from './rows.ts';
import {unitOf} from './house.ts';

const DIR = 'public/canal-drive/building-types', placed = (JSON.parse(fs.readFileSync(`${DIR}/instances.json`, 'utf8')) as RuntimeInstance[]).filter(i => i.area?.startsWith('twins-'));

test('every house of a row is placed once, with a model that exists', () => {
  const asked = rows.flatMap(r => r.twins.map(t => t.pand));
  assert.equal(new Set(asked).size, asked.length, 'a house stands in two rows');
  assert.deepEqual(placed.map(i => i.pand).sort(), [...asked].sort());
  for (const u of new Set(placed.map(i => i.unit))) assert.ok(fs.existsSync(`${DIR}/${u}.glb`), u);
  for (const i of placed) assert.ok(Math.abs(i.scale[0] - 1) <= 0.12, `${i.pand} is stretched ${i.scale[0]}`);
});

test('no front can be looked through, from either side', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'twins-'));
  for (const d of designs) for (const ground of Object.keys(d.grounds)) {
    const {mesh, nominal} = unitOf(d, ground), file = path.join(dir, `${d.id}-${ground}.glb`), z = nominal.W0 / 2;
    assert.ok(mesh.triangles < 4500, `${d.id} ${ground}: ${mesh.triangles} triangles`);
    fs.writeFileSync(file, (await writeTypeGlb(d.id, mesh, {nominal}, {compress: 'none'})).bytes);
    // from far off to one side, so that lines of sight are parallel: the wall's own rectangle must be filled
    for (const side of [-1, 1]) {
      const W = 240, H = 400, [img] = await rasteriseModels([{file}], [{eye: [side * 60, 0, z + 60], target: [0, 0, z], fov: 30, width: W, height: H, ortho: [-4, 4, nominal.E0, 0], background: '#ff00ff'}], {ground: null, forceDoubleSided: false, supersample: 1});
      const reach = nominal.L0 / 2 * Math.SQRT1_2 - 0.25;
      let open = 0;
      for (let y = 12; y < H - 12; y++) for (let x = Math.ceil((4 - reach) / 8 * W); x < (4 + reach) / 8 * W; x++) { const o = (y * W + x) * 4; if (img.rgba[o] === 255 && img.rgba[o + 1] === 0 && img.rgba[o + 2] === 255) open++; }
      assert.ok(open < 5, `${d.id} ${ground}: ${open} open pixels seen from ${side < 0 ? 'the left' : 'the right'}`);
    }
  }
  fs.rmSync(dir, {recursive: true});
});
