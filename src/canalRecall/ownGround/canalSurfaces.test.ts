import assert from 'node:assert/strict';
import test from 'node:test';
import { CANAL_WATER, canalLookOn, canalSeconds, quaySurface, waterGlsl, waterSurface } from './canalSurfaces.ts';
import { groundProgram } from './groundMaterial.ts';

const linear = (hex: string): number[] => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);
const luma = (c: readonly number[]): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

test('the canal look is on, and an address or a page can turn it off', () => {
  assert.equal(canalLookOn('?world=1'), true);
  assert.equal(canalLookOn('?canalLook=0'), false);
  const g = globalThis as { __canalRecallCanalLook?: unknown; __canalRecallStillWater?: boolean };
  g.__canalRecallCanalLook = false;
  try { assert.equal(canalLookOn(), false); } finally { delete g.__canalRecallCanalLook; }
  g.__canalRecallStillWater = true;
  try { assert.equal(canalSeconds(), 0, 'two pictures of one view agree'); } finally { delete g.__canalRecallStillWater; }
});

test('a canal is dark olive from the bank and bluer from above, with no highlight of the sun in it', () => {
  const body = linear(CANAL_WATER.body), above = linear(CANAL_WATER.above);
  assert.ok(luma(body) < 0.1 && body[1] > body[2] && body[1] > body[0], 'olive');
  assert.ok(above[2] > above[1], 'from the air it must not read as a park');
  assert.ok(luma(CANAL_WATER.bank) < luma(CANAL_WATER.zenith) && luma(CANAL_WATER.zenith) < luma(CANAL_WATER.horizon));
  // David, 2026-10-13: "do not need this reflection". The water knows of no light source, and of no picture of the city.
  const { pars, light } = waterGlsl();
  assert.doesNotMatch(pars + light, /directionalLight|sun|envMap|texture2D/i);
});

test('the shader text holds together: whole numbers get a point, braces close, and each kind has its own program', () => {
  const water = waterSurface({ value: 0 }), quay = quaySurface({ value: null }, { coping: [0.7, 0.7, 0.7], brick: [0.5, 0.3, 0.2], algae: [0.2, 0.3, 0.1] });
  assert.notEqual(water.key, quay.key);
  for (const part of [water.fragmentPars, water.light!, quay.fragmentPars, quay.colour!]) {
    assert.equal(part.split('{').length, part.split('}').length);
    assert.equal(part.split('(').length, part.split(')').length);
    assert.doesNotMatch(part, /NaN|undefined|vec[23]\([^)]*(?<![\w.])\d+(?![\w.])/);
  }
});

test('the edits reach the ground program at the slots three offers', () => {
  const m = {} as { onBeforeCompile: (s: unknown) => void; customProgramCacheKey: () => string }, plain = {} as typeof m;
  const time = { value: 0 }, edit = waterSurface(time);
  groundProgram(m as never, null, null, false, false, edit);
  groundProgram(plain as never, null);
  assert.notEqual(m.customProgramCacheKey(), plain.customProgramCacheKey());
  const shader = {
    uniforms: {} as Record<string, unknown>,
    vertexShader: '#include <common>\nvoid main() {\n#include <begin_vertex>\n#include <project_vertex>\n}',
    fragmentShader: '#include <common>\nvoid main() {\n#include <map_fragment>\n#include <color_fragment>\n#include <normal_fragment_maps>\n#include <opaque_fragment>\n#include <tonemapping_fragment>\n#include <dithering_fragment>\n}',
  };
  m.onBeforeCompile(shader);
  assert.equal(shader.uniforms.canalTime, time, 'the clock is shared, not copied');
  assert.ok(shader.vertexShader.indexOf('vCanalEye = ') > shader.vertexShader.indexOf('#include <project_vertex>'));
  assert.ok(shader.fragmentShader.includes('canalWave(slope'));
});
