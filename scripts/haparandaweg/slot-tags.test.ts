/**
 * Block-kit palette slot tags (spec `slotTags`, opt-in): a tagged palette name's material carries the landmark slot
 * extras; everything else, and every spec without tags, is written byte for byte as before.
 *
 *   node --import tsx --test scripts/haparandaweg/slot-tags.test.ts
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { compose } from '../../src/canalRecall/blockBuilding/compose.ts';
import { loadSpec, shaper, writeGlb } from './build.ts';
import { readGlb } from '../landmarks/infer-material-slots.ts';

const ID = 'haparandaweg-746-786';

test('slotTags tag only the named materials, leave the geometry and the untagged materials alone, and are opt-in', async () => {
  const { spec, set } = loadSpec(ID);
  const mesh = compose(set, spec, { shaper }).mesh;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'slot-tags-'));
  await writeGlb(mesh, spec.palette, ID, path.join(tmp, 'plain'), true, spec.slotTags);
  await writeGlb(mesh, spec.palette, ID, path.join(tmp, 'tagged'), true, {
    glass: { slot: 'glass', why: 'the window glass' }, glassRail: { slot: 'glass', why: 'the glass balcony balustrades' } });
  const installed = fs.readFileSync(`public/canal-drive/models/${ID}.glb`);
  const plain = fs.readFileSync(path.join(tmp, 'plain', 'model.min.glb')), tagged = fs.readFileSync(path.join(tmp, 'tagged', 'model.min.glb'));
  assert.ok(!spec.slotTags, 'the installed spec carries no tags yet');
  const a = readGlb(plain), b = readGlb(tagged);
  // The installed GLB has had its material slots inferred since (infer-material-slots.ts), so its JSON says more.
  assert.equal(Buffer.compare(a.rest, readGlb(installed).rest), 0, 'no tags: the installed GLB\'s geometry, byte for byte');
  assert.equal(Buffer.compare(a.rest, b.rest), 0, 'binary chunk unchanged');
  const mats = (j: any) => j.materials as { name: string; extras?: Record<string, unknown>; pbrMetallicRoughness: unknown }[];
  for (const [ma, mb] of mats(a.json).map((m, i) => [m, mats(b.json)[i]] as const)) {
    assert.equal(ma.name, mb.name);
    assert.deepEqual(ma.pbrMetallicRoughness, mb.pbrMetallicRoughness);
    if (ma.name === 'glass' || ma.name === 'glassRail') {
      assert.equal(mb.extras?.materialSlot, 'glass');
      assert.equal(mb.extras?.materialSlotTag, 'builder');
      assert.equal(mb.extras?.materialSlotSource, 'inferred');
      assert.equal(mb.extras?.tint, spec.palette[ma.name]);
    } else assert.deepEqual(mb, ma);
  }
  fs.rmSync(tmp, { recursive: true, force: true });
});
