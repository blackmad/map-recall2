import test from 'node:test';
import assert from 'node:assert/strict';
import { fitToStreet, STREET, streetCost, type WallSample } from './streetBase.js';

/** A block 60 m long: its street in the west climbs from `a` to `b`, its yard in the east lies at 0. */
const block = (a: number, b: number): { street: WallSample[]; all: WallSample[] } => {
  const street: WallSample[] = [], yard: WallSample[] = [];
  for (let y = 0; y <= 60; y += 2) { street.push([-8, y, a + (b - a) * y / 60]); yard.push([8, y, 0]); }
  return { street, all: [...street, ...yard] };
};

test('a block set on its yard comes up to its street, and its foot reaches the yard', () => {
  const { street, all } = block(1.2, 1.2), f = fitToStreet(street, all, false)!;
  assert.ok(Math.abs(f.lift - 1.2) < 0.05 && f.gx === 0 && f.gy === 0, JSON.stringify(f));
  assert.ok(Math.abs(f.foot - f.lift) < 0.05, 'the foot is as long as the yard is deep');
});

test('a row follows a street that climbs (Maasstraat 1-23: 0.5 to 1.7 m over 60 m)', () => {
  const { street, all } = block(0.5, 1.7), f = fitToStreet(street, all, true)!;
  assert.ok(f.gy > 0.01 && f.cost < 0.2, JSON.stringify(f));
  assert.ok(street.every(p => Math.abs(p[2] - f.lift - f.gx * p[0] - f.gy * p[1]) <= STREET.deepM), 'every shop within 0.3 m of the pavement');
});

test('a model over its street comes down', () => {
  const { street, all } = block(-0.9, -0.9);
  assert.ok(Math.abs(fitToStreet(street, all, false)!.lift + 0.9) < 0.05);
});

test('left alone: right at its street, a street on two levels, a yard too deep, too little street', () => {
  const ok = block(0.1, 0.1); assert.ok(streetCost(ok.street.map(p => p[2])) < 0.05); assert.equal(fitToStreet(ok.street, ok.all, true), null);
  const two = block(0, 0).street.map((p, i): WallSample => [p[0], p[1], i % 2 ? 2 : 0]); assert.equal(fitToStreet(two, two, false), null);
  const deep = block(1, 1); assert.equal(fitToStreet(deep.street, [...deep.street, ...deep.street.map((p): WallSample => [8, p[1], -2])], false), null);
  assert.equal(fitToStreet(ok.street.slice(0, 3).map((p): WallSample => [p[0], p[1], 1]), ok.all, false), null);
});

test('a block between a dike and a low street stays: no blank foot along the low doors (Zaandammerplein)', () => {
  const dike = block(2.2, 2.2).street, low = dike.slice(0, 10).map((p): WallSample => [8, p[1], 0]);
  assert.ok(fitToStreet(dike, [...dike, ...low], false), 'a yard may lie that deep');
  assert.equal(fitToStreet([...dike, ...low], [...dike, ...low], false), null, 'a street may not');
});
