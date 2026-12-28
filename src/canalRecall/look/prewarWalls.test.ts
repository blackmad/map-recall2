// The brick of 1870-1944 rows read off photos. node --import tsx --test <this file>
import assert from 'node:assert/strict';
import { test } from 'node:test';
import SET from './prewar-walls.json' with { type: 'json' };
import { unpackIds } from './packedIds.js';
import { frontWall } from './frontWalls.js';
import { prewarWall } from './prewarWalls.js';
import { readPandWall, wallFamilyFor } from './wallFamilies.js';

const walls = (SET as { walls: Record<string, string> }).walls, AT = [4.88, 52.36] as const;

test('every home has one reading, and a known brick', () => {
  const ids = Object.values(walls).flatMap(unpackIds);
  assert.ok(ids.length > 10_000);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(Object.keys(walls).every(code => /^[BRYD]\d?$/.test(code)));
});
test('a row of 1906-1944 draws one brick; the flag restores the mix', () => {
  // Houses read off their own photo (frontWalls.ts) speak for themselves.
  const [code, packed] = Object.entries(walls).find(([c]) => c.length === 2)!, ids = unpackIds(packed).filter(id => !frontWall(id)).slice(0, 40);
  const drawn = ids.map(id => wallFamilyFor(id, id, 1925, 'school', AT)).filter(w => w?.source === 'run-family');
  assert.ok(new Set(drawn.map(w => w!.hex)).size === 1, code);
  assert.equal(readPandWall('0363100099999999', 'x'), null);
  const g = globalThis as { __canalRecallPrewarWalls?: boolean };
  g.__canalRecallPrewarWalls = false;
  try { assert.equal(prewarWall(ids[0]), null); } finally { delete g.__canalRecallPrewarWalls; }
});
