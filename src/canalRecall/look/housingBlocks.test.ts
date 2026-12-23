// One complex, one design (housingBlocks.ts), and the read windows and bricks of its homes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { housingBlockSeed, lateWindow } from './housingBlocks.ts';
import { modernBlockSeed } from './modernWindows.ts';
import { pandDigits } from './packedIds.ts';
import { POSTWAR_WALLS, postwarWall } from './postwarWalls.ts';
import { modernPandWall } from '../buurtProfiles/modernPandWalls.ts';

// Four corners of the 196 homes round the Potvisstraat and their heights: the grid seed gave the complex 14 designs.
const POTVIS: [number, number, number][] = [[4.8835, 52.4227, 8.4], [4.8843, 52.42275, 9.6], [4.8832, 52.4224, 11.2], [4.8846, 52.4231, 10.4]];
const id = 'NL.IMBAG.Pand.0363100012074653';

test('Potvisstraat (David 2026-12-23, "windows weird here"): one complex, one design', () => {
  assert.equal(new Set(POTVIS.map(([x, y, h]) => housingBlockSeed(id, 1994, h, [x, y]))).size, 1, POTVIS.map(([x, y, h]) => housingBlockSeed(id, 1994, h, [x, y])).join(' '));
  assert.ok(new Set(POTVIS.map(([x, y, h]) => modernBlockSeed(id, 1994, h, [x, y]))).size > 1, 'the old seed splits it');
});

test('homes outside 1945-2004, or without a place, keep the grid seed', () => {
  for (const year of [1930, 2010]) assert.equal(housingBlockSeed(id, year, 9, [4.8835, 52.4227]), modernBlockSeed(id, year, 9, [4.8835, 52.4227]));
  assert.equal(housingBlockSeed(id, 1994, 9), modernBlockSeed(id, 1994, 9));
});

test('Potvisstraat: yellow brick with wide pale windows, and the house over the passage is the dark one', () => {
  assert.equal(postwarWall(id)?.hex, POSTWAR_WALLS.Y.hex);
  assert.equal(lateWindow(id, 'any'), 'w');
  const over = 'passage:NL.IMBAG.Pand.0363100012144674:1';
  assert.equal(pandDigits(over), '0363100012144674');
  assert.equal(postwarWall(over)?.hex, POSTWAR_WALLS.D.hex);
  assert.equal(modernPandWall(over)?.hex, POSTWAR_WALLS.D.hex);
});
