import test from 'node:test';
import assert from 'node:assert/strict';
import { writeAsSource, type ShaderSource } from './cloneShader';

const start = (): ShaderSource => ({ vertexShader: 'v', fragmentShader: 'f', uniforms: { lit: { value: 1 } } });

test('a second clone gets the same texts and uniforms without the source writing them again', () => {
  const fade = { value: 1 }; let runs = 0;
  const source = { onBeforeCompile: (s: ShaderSource) => { runs++; s.vertexShader += '+a'; s.fragmentShader += '+b'; s.uniforms.fade = fade; }, customProgramCacheKey: () => 'k' };
  const one = start(), two = start();
  writeAsSource(source, one, null);
  one.uniforms.fade = { value: 0 };   // the clone's own
  writeAsSource(source, two, null);
  assert.equal(runs, 1);
  assert.deepEqual([two.vertexShader, two.fragmentShader], ['v+a', 'f+b']);
  assert.equal(two.uniforms.fade, fade);
  assert.notEqual(two.uniforms.lit, one.uniforms.lit, 'three’s own uniforms stay per material');
});

test('another starting text, key or writer writes anew', () => {
  let key = 'k', runs = 0;
  const source = { onBeforeCompile: (s: ShaderSource) => { runs++; s.vertexShader += key; }, customProgramCacheKey: () => key };
  writeAsSource(source, start(), null);
  const fog = { ...start(), vertexShader: 'w' };
  writeAsSource(source, fog, null);
  assert.equal(fog.vertexShader, 'wk');
  key = 'l';
  const changed = start();
  writeAsSource(source, changed, null);
  assert.equal(changed.vertexShader, 'vl');
  source.onBeforeCompile = s => { runs++; s.vertexShader = 'x'; };
  const other = start();
  writeAsSource(source, other, null);
  assert.equal(other.vertexShader, 'x');
  assert.equal(runs, 4);
});
