import test from 'node:test';
import assert from 'node:assert/strict';
import { withYears } from './bagYears.js';
import { decodeWallRows } from './look/wallRows.js';

test('a missing year is added, a known one is kept', () => {
  const got = withYears({ P1: [1890, -1, 0], P2: [1005, 3, 2] }, { P1: 1999, P2: 1720, P3: 2008, P4: 0 });
  assert.deepEqual(got, { P1: [1890, -1, 0], P2: [1720, 3, 2], P3: [2008, -1, 0] });
});

test('wall rows still point at the same buildings', () => {
  const before = { P9: [1890, -1, 0], P5: [1005, -1, 0], w7: [1891, -1, 0] } as Record<string, [number, number, 0]>;
  const rows = [['seed', 0, 2]];
  assert.deepEqual([...decodeWallRows(withYears(before, { P1: 1900, P5: 1901 }), rows)], [...decodeWallRows(before, rows)]);
});
