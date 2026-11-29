import assert from 'node:assert/strict';
import test from 'node:test';
import {clockDome} from './clockDome';

const base = {sides: 8, apothem: 2.8, centre: [2.85, -3.1] as [number, number], drum: [20.9, 28.9] as [number, number], cornice: {h: 0.35, out: 0.2}, dome: {rise: 3.1, finial: 0.7}, dials: {count: 4, y: 30.2, r: 0.85}};

test('four dials on an octagon go on every second facet, facet 0 facing out of the wall', () => {
  const p = clockDome(base);
  assert.deepEqual(p.dialFacets, [0, 2, 4, 6]);
  assert.equal(p.facets.length, 8);
  const angles = p.dialFacets.map(i => Math.round(p.facets[i].angle * 180 / Math.PI)).sort((a, b) => a - b);
  assert.deepEqual(angles, [-90, 0, 90, 180]);
  assert.ok(Math.abs(p.spring - 29.25) < 1e-9 && Math.abs(p.crown - 32.35) < 1e-9 && Math.abs(p.top - 33.05) < 1e-9);
  assert.ok(p.gabletTop > 30.2 && p.gabletTop < p.crown);
});

test('the stack is validated: dial below the spring, too wide, or count not dividing the sides', () => {
  assert.throws(() => clockDome({...base, dials: {count: 4, y: 29.5, r: 0.85}}), /below the dome spring/);
  assert.throws(() => clockDome({...base, dials: {count: 4, y: 30.8, r: 1.3}}), /wider than its facet/);
  assert.throws(() => clockDome({...base, dials: {count: 3, y: 30.2, r: 0.85}}), /divide/);
  assert.throws(() => clockDome({...base, drum: [21, 20]}), /drum must rise/);
  assert.throws(() => clockDome({...base, dials: {count: 4, y: 31.8, r: 0.85}}), /past the crown/);
});
