import assert from 'node:assert/strict';
import test from 'node:test';
import { copiesFrame, LIVELY_WATER, livelyGlsl, livelyWaterOn, livelyWaterSurface, RIPPLE_PX, rippleTile, type SeenUniforms } from './livelyWater.ts';
import { CANAL_WATER, canalSeconds } from './canalSurfaces.ts';
import { MASK_CHANNEL } from './groundMaterial.ts';

const seen: SeenUniforms = { canalSeen: { value: null }, canalSeenClip: { value: null } };

test('the lively water is on by default and ?water=0 is the one before it', () => {
  assert.equal(livelyWaterOn(''), true);
  assert.equal(livelyWaterOn('?water=0'), false);
  assert.equal(livelyWaterOn('?world=1&water=breeze'), true);
});

test('a touch device never copies the frame, nor does the old water', () => {
  assert.equal(copiesFrame(true, true), false);
  assert.equal(copiesFrame(true, false), true);
  assert.equal(copiesFrame(false, false), false);
  assert.doesNotMatch(livelyWaterSurface({ value: 0 }, { value: null }, null).fragmentPars, /canalSeen/);
});

test('with and without the copied frame are two programs', () => {
  assert.notEqual(livelyWaterSurface({ value: 0 }, { value: null }, null).key, livelyWaterSurface({ value: 0 }, { value: null }, seen).key);
});

test('a phone reads five textures a pixel, the shore among them, and computes no noise', () => {
  const { pars, light } = livelyGlsl(false);
  assert.equal(light.match(/canalSheet\(|texture2D\(/g)!.length, 5);
  assert.doesNotMatch(pars + light, /canalNoise|canalHash/);
});

test('from the air the water keeps the tone the far ring draws', () => {
  assert.equal(LIVELY_WATER.above, CANAL_WATER.above);
  assert.equal(LIVELY_WATER.far, CANAL_WATER.body);
  // By height, not by slant: a rider on a bridge who looks straight down sees the murk, not the sky's blue.
  const from = Number(/smoothstep\((\d+\.\d+), \d+\.\d+, vCanalEye\.z\)/.exec(livelyGlsl(false).light)?.[1]);
  assert.ok(from > 15, `the tone from the air starts at ${from} m`);
});

test('the ripple tile repeats without a seam and leans no way', () => {
  const t = rippleTile(), at = (x: number, y: number, c: number) => t[(y * RIPPLE_PX + x) * 4 + c];
  let across = 0, inside = 0; const mean = [0, 0];
  for (let y = 0; y < RIPPLE_PX; y++) {
    across += Math.abs(at(RIPPLE_PX - 1, y, 3) - at(0, y, 3)); inside += Math.abs(at(100, y, 3) - at(101, y, 3));
    for (let x = 0; x < RIPPLE_PX; x++) { mean[0] += at(x, y, 0); mean[1] += at(x, y, 1); }
  }
  assert.ok(across < 2 * inside, `seam ${across} against ${inside}`);
  for (const m of mean) assert.ok(Math.abs(m / RIPPLE_PX ** 2 - 128) < 1.5, `slope ${m / RIPPLE_PX ** 2}`);
});

test('water keeps every pixel whatever the shore mask says there', () => {
  const texel = [0, 0, 0, 1]; // an RG texture reads alpha as 1
  assert.equal(MASK_CHANNEL.keep.reduce((s, v, i) => s + v * texel[i], 0), 1);
});

test('the clock can be stopped at a second, to film the water', () => {
  const g = globalThis as { __canalRecallStillWater?: boolean | number };
  try { g.__canalRecallStillWater = 2.5; assert.equal(canalSeconds(), 2.5); g.__canalRecallStillWater = true; assert.equal(canalSeconds(), 0); } finally { delete g.__canalRecallStillWater; }
});
