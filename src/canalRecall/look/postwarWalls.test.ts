import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { packIds, unpackIds } from './packedIds.ts';
import { isPostwarCode, POSTWAR_WALLS, postwarWall } from './postwarWalls.ts';
import { modernVocabulary, MODERN_STYLE } from '../modernFacades.ts';
import { modernPandWall } from '../buurtProfiles/modernPandWalls.ts';

test('building numbers survive packing, in any order', () => {
  const ids = ['0363100012067242', '0363010000543469', '0363100012081201'];
  assert.deepEqual(unpackIds(packIds(ids)), [...ids].sort());
  assert.deepEqual(unpackIds(''), []);
  assert.throws(() => packIds(['0431100000001325']), /Amsterdam/);
});

test('every reading is drawn on the building it was read from', () => {
  const readings = JSON.parse(fs.readFileSync('scripts/look/postwar-wall-readings.json', 'utf8')) as Record<string, string>;
  const read = Object.entries(readings).filter(([, code]) => code !== '-');
  assert.ok(read.length > 600);
  let differ = 0;
  for (const [id, code] of read) {
    assert.ok(isPostwarCode(code), `${id}: ${code}`);
    if (postwarWall(`NL.IMBAG.Pand.${id}`)?.hex !== POSTWAR_WALLS[code].hex) differ++;
  }
  // Two photographed buildings can fall in one complex after a tile rebuild; the first reading then stands for both.
  assert.ok(differ <= read.length * 0.02, `${differ} of ${read.length} draw another colour than was read`);
});

test('a read brick wall takes a brick front and a painted one a smooth front', () => {
  const readings = JSON.parse(fs.readFileSync('scripts/look/postwar-wall-readings.json', 'utf8')) as Record<string, string>;
  const smooth = new Set<string>(['smooth', 'smoothDark', 'gallery', 'ribbon', 'curtain']);
  for (const [id, code] of Object.entries(readings).slice(0, 200)) {
    if (!isPostwarCode(code)) continue;
    const own = modernPandWall(id), front = modernVocabulary({ id, year: 1958, heightM: 13 }, null, own);
    assert.ok(front && front.style in MODERN_STYLE);
    if (own?.painted) assert.ok(smooth.has(front.style), `${id} ${front.style}`);
    else if (front.style !== 'ribbon') assert.ok(!smooth.has(front.style), `${id} ${front.style}`);
  }
});
