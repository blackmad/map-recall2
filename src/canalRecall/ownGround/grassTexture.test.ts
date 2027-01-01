import assert from 'node:assert/strict';
import test from 'node:test';
import { GRASS_MEAN, grassPixels } from './grassTexture.ts';

const PX = 256, grass = grassPixels(PX), linear = (v: number) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);

test('grass averages to its mean, so far off it is the tone of its ground', () => {
  for (const c of [0, 1, 2]) {
    let sum = 0;
    for (let i = c; i < grass.length; i += 4) sum += linear(grass[i]);
    assert.ok(Math.abs(sum / (PX * PX) - GRASS_MEAN) < 0.03, `channel ${c}: ${sum / (PX * PX)}`);
  }
});

test('grass repeats without a seam: the step over the edge is no bigger than one inside', () => {
  const step = (x: number, to: number) => { let s = 0; for (let y = 0; y < PX; y++) s += Math.abs(grass[4 * (y * PX + x) + 1] - grass[4 * (y * PX + to) + 1]); return s / PX; };
  const inside = [40, 90, 170, 220].map(x => step(x, x + 1));
  assert.ok(step(PX - 1, 0) < 1.3 * Math.max(...inside));
});
