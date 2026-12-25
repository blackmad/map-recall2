import assert from 'node:assert/strict';
import { test } from 'node:test';
import { brickTones, USUAL_TONE, type Sight } from './groundTone.js';

/** Brick `red` redder than grey ground, under a light that takes `blue` from g - b and its share from r - g. */
const rgb = (red: number, blue: number, cast: number, l = 120): [number, number, number] => { const gb = 0.02 - blue, rg = red + cast + 0.65 * (gb - 0.02); const g = l * (1 + (gb - rg) / 3); return [g + rg * l, g, g - gb * l]; };
const grey = (drive: string, cast: number): Sight[] => Array.from({ length: 24 }, (_, i) => ({ key: 1000 + i, use: 'road', is: 'grey', drive, at: [i * 14, 0], rgb: rgb(0, (i % 5) * 0.03, cast), samples: 400, even: 90 }));
const seen = (key: number, red: number, drive: string, cast: number, at: [number, number], over: Partial<Sight> = {}): Sight => ({ key, use: 'road', is: 'brick', drive, at, rgb: rgb(red, (key % 4) * 0.04, cast), samples: 400, even: 90, ...over });

test('a tone is the same in sun and shade and on every drive', () => {
  const at = (x: number): [number, number] => [x, 0], sights = [...grey('a', -0.1), ...grey('b', 0.05)];
  for (let i = 0; i < 12; i++) sights.push(seen(i % 6, 0.1, i % 2 ? 'a' : 'b', i % 2 ? -0.1 : 0.05, at(i * 5)), seen(10 + i % 6, 0, i % 2 ? 'a' : 'b', i % 2 ? -0.1 : 0.05, at(1000 + i * 5)));
  const t = brickTones(sights);
  for (let i = 0; i < 6; i++) { assert.ok(t.get(i)! > 0.085 && t.get(i)! < 0.102, `red ${t.get(i)}`); assert.ok(t.get(10 + i)! < 0.015 && t.get(10 + i)! > -0.002, `grey ${t.get(10 + i)}`); }
});
test('little evidence stays near the usual brick, none gives no tone', () => {
  const near = brickTones([...grey('a', 0), seen(1, 0.12, 'a', 0, [0, 0]), seen(2, 0.12, 'a', 0, [10, 0]), seen(3, 0.12, 'a', 0, [20, 0])]).get(1)!;
  assert.ok(near > USUAL_TONE + 0.02 && near < 0.1, String(near));
  assert.equal(brickTones([...grey('a', 0), seen(1, 0.12, 'a', 0, [0, 0])]).size, 0);
  assert.equal(brickTones([1, 2, 3, 4].map(k => seen(k, 0.12, 'a', 0, [k, 0]))).size, 0);
});
test('a parked car is not read as a bay', () => {
  const bays = (over: Partial<Sight>) => [1, 2, 3, 4].map(k => seen(k, 0, 'a', 0, [k * 3, 0], { use: 'bay', ...over }));
  assert.equal(brickTones([...grey('a', 0), ...bays({ rgb: rgb(0, 0, 0, 45) })]).size, 0);
  assert.equal(brickTones([...grey('a', 0), ...bays({ even: 58 })]).size, 0); assert.equal(brickTones([...grey('a', 0), ...bays({})]).size, 4);
});
