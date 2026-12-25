// Run: node --import tsx --test src/canalRecall/parkedCars/tilePacks.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { TILE_PACK, TilePackReader, packKeyOf, packTiles, type TilePack } from './tilePacks.js';

test('every tile comes back out of its pack, west and south of the origin too', async () => {
  const tiles = new Map([['-1_-1', { a: 1 }], ['0_0', { a: 2 }], ['3_3', { a: 3 }], ['4_0', { a: 4 }], ['-5_2', { a: 5 }]]);
  const packs = packTiles(tiles, 4), asked: string[] = [];
  assert.deepEqual([...packs.keys()].sort(), ['-1_-1', '-2_0', '0_0', '1_0']);
  const read = new TilePackReader(4, async f => { asked.push(f); return packs.get(f.slice(5, -5)); });
  for (const [k, t] of tiles) assert.deepEqual(await read.tile(k), t);
  assert.equal(asked.length, 4, 'tiles of one pack share its download');
  await assert.rejects(read.tile('1_1'));
});
test('a pack that failed is asked for again', async () => {
  let n = 0;
  const read = new TilePackReader(4, async () => { if (!n++) throw new Error('503'); return { version: 1, tiles: { '0_0': 7 } }; });
  await assert.rejects(read.tile('0_0'));
  assert.equal(await read.tile('0_0'), 7);
});
test('the installed packs hold exactly the tiles their index lists', () => {
  for (const set of ['road-covers-v1', 'street-bins-v1', 'front-leaves-v1', 'hanging-lights-v1', 'street-posts-v1']) {
    const dir = `public/data/extracts/amsterdam/${set}`;
    if (!existsSync(dir)) continue;
    const index = JSON.parse(readFileSync(`${dir}/index.json`, 'utf8')) as { tiles: string[]; pack: number };
    assert.equal(index.pack, TILE_PACK, set);
    const files = readdirSync(dir).filter(f => f !== 'index.json');
    const held = files.flatMap(f => Object.keys((JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')) as TilePack).tiles).map(k => { assert.equal(f, `pack-${packKeyOf(k, index.pack)}.json`); return k; }));
    assert.deepEqual(held.sort(), [...index.tiles].sort(), set);
  }
});
