import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { bandHeights, readHallLook } from './hallLook.js';
import { industrialMeshSpec, industrialTris, type KitEdge } from './industrialKit.js';

const looks = (JSON.parse(fs.readFileSync('scripts/data/hall-looks.json', 'utf8')) as { looks: Record<string, unknown> }).looks;
const edge: KitEdge = { x0: 0, y0: 0, x1: 32, y1: 0, len: 32, nx: 0, ny: -1, hole: false };

test('a look reads the same as an object and as the text a tile carries', () => {
  const raw = looks.w548207839;
  assert.ok(readHallLook(raw));
  assert.deepEqual(readHallLook(JSON.stringify(raw)), readHallLook(raw));
  for (const bad of [null, 'x', '{}', { wall: 'red', bands: [] }, { wall: '#ffffff', bands: [{ from: 0, to: 1, hex: 'x' }] }]) assert.equal(readHallLook(bad), null);
});

test('bands count from the foot or from the top, and drop off a wall that is too low', () => {
  assert.deepEqual(bandHeights({ from: 2, to: 3, hex: '#ffffff' }, 1, 11), [3, 4]);
  assert.deepEqual(bandHeights({ from: -4, to: 0, hex: '#ffffff' }, 1, 11), [7, 11]);
  assert.equal(bandHeights({ from: 5, to: 6, hex: '#ffffff' }, 0, 4), null);
});

test('a photographed hall has its window strip with uprights and no guessed doors', () => {
  const look = readHallLook(looks.w548207839)!, spec = industrialMeshSpec('w548207839', 'shed', 20, 4390);
  const draw = (s: typeof spec) => industrialTris({ id: 'w548207839', spec: s, wallHex: look.wall, edges: [edge], street: new Set([edge]), hidden: () => false, base: 0, top: 20 });
  const seen = new Set(draw({ ...spec, look }).map(t => t.hex));
  assert.deepEqual([...seen].sort(), [...new Set(look.bands.flatMap(b => [b.hex, ...(b.posts ? [b.posts.hex] : [])]))].sort());
  assert.ok(draw(spec).some(t => !seen.has(t.hex)), 'without a look the kit still guesses doors');
});
