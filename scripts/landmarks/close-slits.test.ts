import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {test} from 'node:test';
import * as T from 'three';
import {closeSlits, closedSlitsFile} from './close-slits';

const wall = (x0: number, z0: number, x1: number, z1: number, h: number) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([x0, 0, z0, x1, 0, z1, x1, h, z1, x0, 0, z0, x1, h, z1, x0, h, z0], 3)); g.computeVertexNormals(); return g; };
const spec = {id: 'step', surveyed: {anchor: [4.9, 52.37], northOffsetDegrees: 0}} as never;
const root = (list: object) => { const r = fs.mkdtempSync(path.join(os.tmpdir(), 'slits-')); fs.mkdirSync(path.join(r, 'scripts/landmarks'), {recursive: true}); fs.writeFileSync(closedSlitsFile(r), JSON.stringify(list)); return r; };

test('the short side of a step is built up to the lower wall, facing the street, in the paint of a wall beside it', () => {
  const parts = [{g: wall(0, 0, 5, 0, 9), c: 'brick'}, {g: wall(5, 0.4, 10, 0.4, 7), c: 'stone'}];
  assert.deepEqual(closeSlits(root({step: [{ends: [[5, 0], [5, 0.4]], view: [1.2, 1]}]}), spec, parts), {closed: 1, open: 0});
  const added = parts[2]; added.g.computeBoundingBox();
  assert.equal(added.c, 'stone');
  assert.ok(Math.abs(added.g.boundingBox!.max.y - 7) < 0.11 && added.g.boundingBox!.min.y < 0.01);
  assert.ok(added.g.getAttribute('normal').getX(0) > 0.99);
});

test('a model without an entry is left alone, and a place without a wall is counted as open', () => {
  const parts = [{g: wall(0, 0, 5, 0, 9), c: 'brick'}];
  assert.equal(closeSlits(root({other: []}), spec, parts), null);
  assert.deepEqual(closeSlits(root({step: [{ends: [[5, 0], [5, 3]], view: [1, 0]}]}), spec, parts), {closed: 0, open: 1});
  assert.equal(parts.length, 1);
});
