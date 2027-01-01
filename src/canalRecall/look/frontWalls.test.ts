// Walls read off a building's own street photo. node --import tsx --test <this file>
import assert from 'node:assert/strict';
import { test } from 'node:test';
import SET from './front-walls.json' with { type: 'json' };
import { FRONT_WALLS, frontWall, isFrontCode } from './frontWalls.js';
import { unpackIds } from './packedIds.js';
import { drawnReadWall } from './readWall.js';
import { wallFamilyFor } from './wallFamilies.js';
import { modernPandWall } from '../buurtProfiles/modernPandWalls.js';

const walls = (SET as { walls: Record<string, string> }).walls, first = (code: string) => unpackIds(walls[code])[0], AT = [4.88, 52.36] as const;

test('every building has one reading, in a known colour', () => {
  const ids = Object.values(walls).flatMap(unpackIds);
  assert.ok(ids.length > 1500);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(Object.keys(walls).every(isFrontCode));
});
test('a white front of any age draws white, before the row or the area says brick', () => {
  const id = first('P');
  assert.equal(wallFamilyFor(id, id, 1885, 'c19', AT)?.hex, FRONT_WALLS.P.hex);
  assert.equal(drawnReadWall(id, id), FRONT_WALLS.P.hex);
  assert.equal(frontWall(`passage:NL.IMBAG.Pand.${id}:1`)?.hex, FRONT_WALLS.P.hex);
});
test('a brick front draws a brick of its own family, so it stands with its row', () => {
  for (const [code, family] of [['B', 'brown-brick'], ['R', 'red-brick'], ['Y', 'buff-brick']]) {
    const id = first(code), drawn = wallFamilyFor(id, id, 1885, 'c19', AT);
    assert.equal(drawn?.family, family);
    assert.equal(drawn?.source, 'run-family');
  }
});
const luminance = (hex: string) => { const [r, g, b] = [1, 3, 5].map(i => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
test('a black front and a very dark one stand out from the brown brick next door', () => {
  const draw = (code: string) => { const id = first(code); return luminance(wallFamilyFor(id, id, 1750, 'canal', AT)!.hex); };
  assert.ok(draw('K') < 0.55 * draw('B') && draw('D') < 0.75 * draw('B') && draw('K') < draw('D'));
});
test('a modern building takes the colour itself, and the switch restores the old walls', () => {
  const id = first('S'), g = globalThis as { __canalRecallFrontWalls?: boolean };
  assert.deepEqual(modernPandWall(id), { hex: FRONT_WALLS.S.hex, painted: true });
  g.__canalRecallFrontWalls = false;
  try { assert.equal(frontWall(id), null); assert.notEqual(modernPandWall(id)?.hex, FRONT_WALLS.S.hex); } finally { delete g.__canalRecallFrontWalls; }
});
