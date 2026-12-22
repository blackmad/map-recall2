// The street-colour measurement's arithmetic. node --import tsx --test <this file>
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { distance, lch, summarise, type Row } from './compare.ts';

const row = (photo: string, game: string, paint = true): Row => ({ key: photo + game, pandId: '', street: '',
  photo: { seen: photo, paint: paint ? photo : null, trim: null, family: 'a' }, game: { seen: game, paint: paint ? game : null, trim: null, family: photo === game ? 'a' : 'b' } });

test('the same colour is no distance; black to white is one', () => {
  assert.equal(distance('#8b6552', '#8b6552'), 0);
  assert.ok(Math.abs(distance('#000000', '#ffffff') - 1) < 1e-3);
  assert.ok(lch('#808080').C < 1e-3);
});

test('the summary: medians, families, and houses without white trim left out of paint', () => {
  const s = summarise([row('#6d5753', '#6d5753'), row('#6d5753', '#8b5a40'), row('#6d5753', '#8b5a40', false)]);
  assert.equal(s.houses, 3); assert.equal(s.paintHouses, 2);
  assert.ok(Math.abs(s.family - 1 / 3) < 1e-9);
  assert.ok(s.chroma > 1, 'the game colour is stronger');
});
