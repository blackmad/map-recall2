import test from 'node:test';
import assert from 'node:assert/strict';
import { grow, GROWN } from '../freePlants/grownTrees.ts';
import { clearance, crownFoot, LIFT_GLSL, lifted } from './crownClearance.ts';
import { TREE_SHAPE_MEASURED } from './treeShapeMeasured.ts';

test('leaves begin where the street photos say, class by class', () => {
  for (const [from, h] of [['2', 4.5], ['6', 7.5], ['9', 10.5], ['12', 13.5], ['18', 21]] as const)
    assert.ok(Math.abs(Math.min(h / 2, TREE_SHAPE_MEASURED.crownBaseByClass[from]) - clearance(h)) < 0.1, `${from}: ${clearance(h)}`);
});
test('a rider passes under every grown tree of 5 m and more, and the top stays where it was', () => {
  for (const shape of GROWN) {
    const m = grow(shape).near, foot = crownFoot(shape.split('-')[0], m);
    assert.ok(foot > 0.1 && foot < 0.6, `${shape}: ${foot}`);
    // 11.6 m: the elm before Golden Thali on the Olympiaplein (52.346743, 4.865772), whose leaves hung at 1.86 m.
    for (const h of [5, 8, 11.6, 20]) {
      let low = 99; m.bark.forEach((b, i) => { if (b < 0.5) low = Math.min(low, h * lifted(m.positions[3 * i + 2], foot, h)); });
      assert.ok(low >= 0.92 * clearance(h) - 0.05, `${shape} ${h} m: ${low}`);
      assert.ok(Math.abs(lifted(1, foot, h) - 1) < 1e-9 && lifted(0, foot, h, false) === 0);
    }
  }
});
test('a crown that begins high enough stays as it is, as do trees that hang low by nature', () => {
  for (const z of [0.1, 0.4, 0.9]) { assert.ok(Math.abs(lifted(z, 0.5, 20) - z) < 1e-9); assert.equal(lifted(z, 0, 5), z); }
  assert.equal(crownFoot('weeping', grow('elm-0').near), 0);
  assert.match(LIFT_GLSL, /min\(0\.5, min\(5\.5, 2\.2 \+ 0\.24 \* treeH\) \/ treeH\)/);
});
