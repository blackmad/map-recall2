import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {LOD1_BUILD_VERSION, LOD2_BUILD_VERSION, lod1IsCurrent, lod2IsCurrent} from '../../src/canalRecall/landmarks/landmarkLod';
import {lod1SourceHash} from './lod1-sources';

test('lod1SourceHash fingerprints the source file and is null without one', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lod1-src-'));
  assert.equal(lod1SourceHash('none', dir), null);
  fs.writeFileSync(path.join(dir, 'm.glb'), 'one');
  const a = lod1SourceHash('m', dir);
  assert.match(a!, /^[0-9a-f]{16}$/);
  fs.writeFileSync(path.join(dir, 'm.glb'), 'two');
  assert.notEqual(lod1SourceHash('m', dir), a);
  fs.rmSync(dir, {recursive: true});
});

test('a changed, added or removed lod1 source makes lod1 and lod2 stale for the build; the runtime judges the GLB only', () => {
  const lod1 = {sourceHash: 'g', buildVersion: LOD1_BUILD_VERSION, bytes: 1, triangles: 1, lod1SourceHash: 's1'};
  const lod2 = {sourceHash: 'g', buildVersion: LOD2_BUILD_VERSION, bytes: 1, triangles: 1, lod1SourceHash: 's1'};
  assert.ok(lod1IsCurrent(lod1, 'g', 's1') && lod2IsCurrent(lod2, 'g', 's1'));
  assert.ok(!lod1IsCurrent(lod1, 'g', 's2') && !lod2IsCurrent(lod2, 'g', 's2'), 'changed source');
  assert.ok(!lod1IsCurrent(lod1, 'g', null) && !lod2IsCurrent(lod2, 'g', null), 'source removed');
  const plain = {sourceHash: 'g', buildVersion: LOD1_BUILD_VERSION, bytes: 1, triangles: 1};
  assert.ok(lod1IsCurrent(plain, 'g', null), 'no source, none recorded');
  assert.ok(!lod1IsCurrent(plain, 'g', 's1'), 'source added');
  assert.ok(lod1IsCurrent(lod1, 'g') && lod2IsCurrent(lod2, 'g'), 'runtime: no source argument');
  assert.ok(!lod1IsCurrent(lod1, 'h'), 'a changed GLB is stale as before');
});
