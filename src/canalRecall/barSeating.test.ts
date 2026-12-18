// Bar seating (owner notes b3794688, 679bbcfd): a bar's back bar once per front, tables in its other windows.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {BAR_SEATING, BAR_SEATING_DEFAULT, barSeatingEnabled, roomFurnishing} from './barSeating.ts';
import {interiorTris} from './shopProps/archetypes/index.ts';

test('flag: on by default, ?barSeating=0 or BAR_SEATING=0 off', () => {
  assert.equal(BAR_SEATING_DEFAULT, true);
  assert.equal(barSeatingEnabled('', undefined), true);
  assert.equal(barSeatingEnabled('?barSeating=0', undefined), false);
  assert.equal(barSeatingEnabled(null, '0'), false);
});

test('a bar keeps its back bar in the first room and seats the rest; other shops and the flag off are unchanged', () => {
  assert.deepEqual(roomFurnishing('brownBar', 3, 0, true), {arch: 'brownBar', variant: 3});
  assert.deepEqual(roomFurnishing('brownBar', 3, 100, true), {arch: 'brownBar', variant: 3});
  for (const bay of [1, 2, 5, 101, 4]) assert.deepEqual(roomFurnishing('brownBar', 3, bay, true), {arch: BAR_SEATING.arch, variant: BAR_SEATING.variant});
  assert.deepEqual(roomFurnishing('cocktailBar', 1, 2, true).arch, BAR_SEATING.arch);
  assert.deepEqual(roomFurnishing('boutique', 2, 3, true), {arch: 'boutique', variant: 2});
  assert.deepEqual(roomFurnishing('brownBar', 3, 4, false), {arch: 'brownBar', variant: 3});
});

test('the seating room is furnished (tables, not an empty shell)', () => {
  const t = interiorTris(BAR_SEATING.arch, 1.5, 0, 3, {id: 'kalkhoven', name: 'KALKHOVEN'}, BAR_SEATING.variant);
  assert.ok(t.length > 100, `${t.length} triangles`);
});
