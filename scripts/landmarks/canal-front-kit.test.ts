import assert from 'node:assert/strict';
import test from 'node:test';
import {corniceProfile, dropOutline, festoonPoints, quoinBlocks, scrollOutline, stoopSteps, swagOutline} from './canal-front-kit';

test('cornice layers stack to the full height and reach the projection at the corona', () => {
  const L = corniceProfile(0.9, 0.7);
  assert.equal(L.length, 5);
  assert.ok(Math.abs(L.at(-1)!.y + L.at(-1)!.h - 0.9) < 1e-9);
  for (let i = 1; i < L.length; i++) assert.ok(Math.abs(L[i].y - (L[i - 1].y + L[i - 1].h)) < 1e-9, 'contiguous');
  assert.equal(Math.max(...L.map(l => l.d)), 0.7);
  for (let i = 1; i < 4; i++) assert.ok(L[i].d > L[i - 1].d, 'grows to the corona');
  assert.ok(L[4].d < L[3].d, 'cyma steps back');
});

test('quoins alternate long and short and stay inside the strip', () => {
  const q = quoinBlocks(0.4, 16.4, 0.55);
  assert.ok(q.length >= 28);
  q.forEach((b, i) => { assert.equal(b.long, i % 2 === 0); assert.ok(b.y >= 0.4 - 1e-9 && b.y + b.h <= 16.4 + 1e-9); });
  assert.deepEqual(quoinBlocks(3, 2, 0.5), []);
});

test('stoop steps descend from the landing and never reach it or the ground', () => {
  const s = stoopSteps(2.2, {t: 10, dir: 1, n: 7});
  assert.equal(s.length, 7);
  for (let i = 0; i < s.length; i++) {
    assert.ok(s[i].top < 2.2 && s[i].top > 0);
    if (i) { assert.ok(s[i].top < s[i - 1].top); assert.ok(s[i].t > s[i - 1].t); }
  }
  const left = stoopSteps(2.2, {t: 10, dir: -1, n: 7});
  assert.ok(left[6].t < 10);
});

test('festoon sags to its drop at the middle and meets its ends', () => {
  const p = festoonPoints(1, 3, 5, 0.4, 6);
  assert.deepEqual(p[0], [1, 5]);
  assert.ok(Math.abs(p[6][0] - 3) < 1e-9 && Math.abs(p[6][1] - 5) < 1e-9);
  assert.ok(Math.abs(p[3][1] - 4.6) < 1e-9);
});

test('splitWallsAt cuts a wall crossing the plane into two that share the cut', async () => {
  const {splitWallsAt} = await import('./canal-front-kit');
  const F = {origin: [0, 0] as [number, number], tangent: [1, 0] as [number, number], n: [0, 1] as [number, number]};
  const wall = {type: 'WallSurface', rings: [[[0, 0, 0], [10, 0, 0], [10, 16, 0], [0, 16, 0]]]};
  const roof = {type: 'RoofSurface', rings: [[[0, 16, 0], [10, 16, 0], [10, 16, -5]]]};
  const out = splitWallsAt([wall, roof], F, 4);
  assert.equal(out.length, 3);
  const xs = out.filter(s => s.type === 'WallSurface').map(s => s.rings[0].map(p => p[0]));
  assert.deepEqual(xs.map(x => [Math.min(...x), Math.max(...x)]), [[0, 4], [4, 10]]);
  assert.deepEqual(splitWallsAt([wall], F, 12), [wall]);
});

test('relief outlines: scroll band spans its box, swag sags in the middle, drop tapers to a point', () => {
  const s = scrollOutline(0.4, 1.0, 0.12);
  const xs = s.band.map(p => p[0]), ys = s.band.map(p => p[1]);
  assert.ok(Math.min(...ys) < 0 && Math.max(...ys) > 1.0 - 1e-9, 'band covers the rise');
  assert.ok(Math.min(...xs) > -0.1 && Math.max(...xs) < 0.5);
  assert.deepEqual(s.volutes.map(v => [v[0], v[1]]), [[0, 0], [0.4, 1.0]]);
  const w = swagOutline(1.5, 0.3, 0.14);
  const mid = w[6], end = w[0];
  assert.ok(mid[1] < end[1] - 0.29, 'sags by the drop');
  assert.ok(w.every(p => p[0] >= 0 && p[0] <= 1.5));
  const d = dropOutline(0.4, 1.0);
  assert.equal(Math.min(...d.map(p => p[1])), -1);
  assert.ok(Math.abs(Math.max(...d.map(p => p[0])) - 0.2) < 1e-9 && Math.abs(Math.min(...d.map(p => p[0])) + 0.2) < 1e-9, 'symmetric');
});
