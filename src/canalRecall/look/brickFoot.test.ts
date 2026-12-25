import { test } from 'node:test';
import assert from 'node:assert/strict';
import { footKind, footValue, measureFoot, SOFT_EDGES_DEFAULT, softEdgesOn, type FootPart } from './brickFoot.ts';
import { variantDefines } from './cityLook.ts';

/** An upright wall `w` metres wide from `y0` to `y1`. */
const wall = (kind: FootPart['kind'], w: number, y0: number, y1: number): FootPart => ({ kind, x: [0, w, w, 0], y: [y0, y0, y1, y1], z: [0, 0, 0, 0], index: [0, 1, 2, 0, 2, 3] });

test('brick down to the street takes the foot; a base of its own keeps it off', () => {
  assert.equal(measureFoot([wall('brick', 10, 0, 12)]).foot, true);
  assert.ok(Math.abs(measureFoot([wall('brick', 10, 0, 12)]).brickLow - 10) < 1e-9);
  assert.equal(measureFoot([wall('base', 10, 0, 0.6), wall('brick', 10, 0.6, 12)]).foot, false, 'brick starts on a stone base');
  assert.equal(measureFoot([wall('base', 10, 0, 0.6), wall('brick', 10, 0, 12)]).foot, false, 'a stone base in front of the brick');
  assert.equal(measureFoot([wall('brick', 10, 0, 0.7), wall('brick', 10, 0, 12)]).foot, false, 'a low brick course is a base too');
  assert.equal(measureFoot([wall('brick', 10, 0, 12), wall('base', 1, 0, 2.4)]).foot, true, 'one stone door frame is not a base');
  const away: FootPart = { ...wall('base', 10, 0, 12), z: [30, 30, 30, 30] };
  assert.equal(measureFoot([wall('brick', 10, 0, 12), away]).foot, true, 'a stone part elsewhere (Nieuwe Kerk, Eggertstraat annexe)');
  assert.equal(measureFoot([wall('base', 10, 0, 12)]).foot, false, 'a rendered house');
  assert.equal(measureFoot([wall('brick', 10, 3, 12)]).foot, false, 'brick over an open ground floor');
});

test('slot cells sort into brick, possible bases and the rest', () => {
  assert.deepEqual(['brick', 'brick20', 'stone', 'stucco', 'glass', 'door', null].map(footKind), ['brick', 'brick', 'base', 'base', 'other', 'other', 'base']);
});

test('0 stays "no foot" and the range is held', () => {
  assert.equal(footValue(-100), 1);
  assert.equal(footValue(1000), 65535);
});

test('`?edges=` decides whether the shader has the foot', () => {
  assert.equal(softEdgesOn(''), SOFT_EDGES_DEFAULT);
  assert.equal(softEdgesOn('?a=1&edges=0'), false);
  assert.equal(softEdgesOn('?edges=1'), true);
  const g = globalThis as { location?: { search?: string } }, before = g.location;
  try {
    g.location = { search: '?edges=1' };
    assert.ok('CITY_FOOT' in variantDefines({ lit: true, kind: 'slot' }));
    assert.ok(!('CITY_FOOT' in variantDefines({ lit: true, kind: 'chunk' })));
    g.location = { search: '?edges=0' };
    assert.ok(!('CITY_FOOT' in variantDefines({ lit: true, kind: 'slot' })));
  } finally { g.location = before; }
});
