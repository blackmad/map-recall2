import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { toLocal } from '../../src/canalRecall/ownGround/gameFrame.ts';
import { decodeRoadCell } from '../../src/canalRecall/ownGround/roadCells.ts';
import { BONDS, decodePaving, surfaceKey } from '../../src/canalRecall/paving/looks.ts';
import { readRedKeys, withoutGrey } from './read-red.ts';

const box = (x0: number, y0: number, x1: number, y1: number) => [[[x0, y0], [x1, y0], [x1, y1], [x0, y1]]] as [number, number][][];

test('a path read as red loses its grey look and keeps every other', () => {
  const path = { k: 'cycle', rings: box(0, 0, 30, 3) }, road = { k: 'asphalt', rings: box(0, 3, 30, 9) }, red = readRedKeys([path, road], [[5, 1], [5, 5]]);
  assert.deepEqual([...red], [surfaceKey(path.rings[0])]);
  const grey = [surfaceKey(path.rings[0]), 0, 0, 0, 1, BONDS.indexOf('asphalt'), 0], tiles = [...grey.slice(0, 5), BONDS.indexOf('tile'), 0], other = [surfaceKey(road.rings[0]), ...grey.slice(1)];
  assert.deepEqual(withoutGrey([grey, tiles, other], red), [tiles, other]);
});

test('the installed paving leaves the paths read as red alone (Cornelis Lelylaan)', () => {
  const root = 'public/data/extracts/amsterdam', points = JSON.parse(readFileSync('scripts/own-ground/cycle-paths-read-red.json', 'utf8')).aerial as [number, number][];
  const read = (p: string) => JSON.parse(gunzipSync(readFileSync(`${root}/${p}`)).toString());
  let seen = 0;
  for (const [lat, lng] of points.slice(0, 12)) {
    const [x, y] = toLocal(lng, lat), key = `${Math.floor(x / 1000)}_${Math.floor(y / 1000)}`;
    let paving; try { paving = read(`paving-v1/cells/${key}.json.gz`); } catch { continue; }
    const surfaces = decodeRoadCell(read(`roads-v1/cells-v3/${key}.json.gz`)).surfaces, looks = decodePaving(paving, surfaces as never), red = readRedKeys(surfaces as never);
    surfaces.forEach((s, i) => { if (s.rings[0]?.length && red.has(surfaceKey(s.rings[0] as never))) { seen++; assert.notEqual(looks.get(i)?.bond, 'asphalt', `${key} at ${lat}, ${lng}`); } });
  }
  assert.ok(seen > 5, `${seen} paths looked at`);
});
