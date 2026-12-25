import assert from 'node:assert/strict';
import test from 'node:test';
import { copiesFrame, livelyGlsl, livelyWaterSurface, RIPPLE_PX, rippleTile, waterLook, type SeenUniforms } from './livelyWater.ts';
import { canalSeconds } from './canalSurfaces.ts';
import { MASK_CHANNEL } from './groundMaterial.ts';

const seen: SeenUniforms = { canalSeen: { value: null }, canalSeenClip: { value: null } };

test('the trial water is off unless a known look is asked for', () => {
  assert.equal(waterLook(''), null);
  assert.equal(waterLook('?water=1'), null);
  assert.equal(waterLook('?world=1&water=breeze'), 'breeze');
});

test('a touch device never copies the frame, and the plain ripples never do', () => {
  for (const look of ['colours', 'breeze'] as const) { assert.equal(copiesFrame(look, true), false); assert.equal(copiesFrame(look, false), true); }
  assert.equal(copiesFrame('ripples', false), false);
  assert.equal(copiesFrame(null, false), false);
  assert.doesNotMatch(livelyWaterSurface('breeze', { value: 0 }, { value: null }, null).fragmentPars, /canalSeen/);
});

test('each look is a program of its own', () => {
  const keys = (['ripples', 'colours', 'breeze'] as const).flatMap(l => [seen, null].map(s => livelyWaterSurface(l, { value: 0 }, { value: null }, s).key));
  assert.deepEqual(new Set(keys), new Set(['water-ripples', 'water-colours', 'water-colours-seen', 'water-breeze', 'water-breeze-seen']));
});

test('the ripples read three textures a pixel, and the shore: no noise in the shader', () => {
  const { pars, light } = livelyGlsl('ripples', false);
  assert.equal(light.match(/canalSheet\(|texture2D\(/g)!.length, 4);
  assert.doesNotMatch(pars + light, /canalNoise|canalHash/);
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
