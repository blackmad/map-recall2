import assert from 'node:assert/strict';
import test from 'node:test';
import {eyeOver, gridSvg, hidden, localFrame, panoScore} from './frontPhoto.ts';

test('the local frame is true east and south, and turns back to RD', () => {
  const f = localFrame([4.8852, 52.3745]), rd = f.toRd([12, -7]), [x, z] = f.fromRd(rd);
  assert.ok(Math.abs(x - 12) < 1e-6 && Math.abs(z + 7) < 1e-6);
  const o = f.toRd([0, 0]);
  assert.ok(Math.abs(Math.hypot(rd.x - o.x, rd.y - o.y) - Math.hypot(12, 7)) < 1e-6);
});
test('a square view in winter from across the canal beats a summer one and a slanting one', () => {
  const p = {out: 19, aside: 0.5, date: '2021-01-22', nap: 0.7};
  assert.ok(panoScore(p) < panoScore({...p, date: '2021-07-01'}));
  assert.ok(panoScore(p) < panoScore({...p, aside: 9}));
  assert.ok(panoScore(p) < panoScore({...p, out: 5}));
});
test('a boat looks from its own height, a car from about its mast', () => {
  assert.equal(eyeOver({boat: true, nap: 0.7}, 0.6).toFixed(2), '0.10');
  assert.equal(eyeOver({boat: false, nap: null}, 0.6), 2.44);
  assert.equal(eyeOver({boat: false, nap: 9}, 0.6), 2.44);
  assert.ok(Math.abs(eyeOver({boat: false, nap: 4.77}, 1.144) - 3.03) < 0.01);
});
test('the grid names every whole metre', () => {
  const svg = gridSvg([-0.8, 2.5], [0, 3], 50);
  for (const s of ['>0<', '>1<', '>2<']) assert.ok(svg.includes(s));
});
test('a house in between hides the front, the front itself does not', () => {
  const box = (x: number) => [{x, y: -5}, {x: x + 4, y: -5}, {x: x + 4, y: 5}, {x, y: 5}];
  assert.ok(hidden({x: 0, y: 0}, {x: 20, y: 0}, [box(8)]));
  assert.ok(!hidden({x: 0, y: 0}, {x: 20, y: 0}, [box(19.9)]));
});
