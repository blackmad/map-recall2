import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { EDGE_PX, leafShare, softLeafEdges, solidCanvas } from './leafEdges.js';

const g = globalThis as Record<string, unknown>;
const leaf = (): any => new THREE.MeshStandardMaterial({ map: new THREE.Texture(), alphaTest: 0.35 });
const shaderOf = (m: any, antialias: boolean): string => {
  const shader = { fragmentShader: THREE.ShaderLib.standard.fragmentShader, vertexShader: '', uniforms: {} };
  m.onBeforeCompile(shader, { getContext: () => ({ getContextAttributes: () => ({ antialias }) }) });
  return shader.fragmentShader;
};

test('a leaf edge that slides over a pixel changes its share little by little, and the leaf keeps its size', () => {
  // The picture's alpha rises by 0.4 a pixel; the bar is at 0.35: the hard cut goes from none to all in one step.
  const shares = Array.from({ length: 21 }, (_, i) => leafShare(0.4 * (i - 10) / 10 + 0.35, 0.35, 0.4));
  for (let i = 1; i < shares.length; i++) assert.ok(shares[i] - shares[i - 1] <= 0.1 / EDGE_PX + 1e-9);
  assert.equal(shares[10], 0.5);
  assert.equal(leafShare(1, 0.35, 0.01), 1); assert.equal(leafShare(0, 0.35, 0.01), 0);
});
test('a leaf material gets the soft cut on top of its own shader changes, and a program of its own', () => {
  const m = leaf();
  m.onBeforeCompile = (s: any) => { s.fragmentShader = `// own\n${s.fragmentShader}`; }; m.customProgramCacheKey = () => 'own';
  softLeafEdges(m);
  const f = shaderOf(m, true);
  assert.ok(f.startsWith('// own')); assert.match(f, /fwidth\(diffuseColor\.a\)/); assert.doesNotMatch(f, /#include <alphatest_fragment>/);
  assert.equal(m.alphaToCoverage, true); assert.equal(m.customProgramCacheKey(), 'own|leafEdges'); assert.equal(m.transparent, false);
});
test('a canvas without multisampling keeps the hard cut, with a solid pixel', () => {
  const f = shaderOf(softLeafEdges(leaf()), false);
  assert.match(f, /diffuseColor\.a < alphaTest\) discard;\s+diffuseColor\.a = 1\.0/); assert.doesNotMatch(f, /fwidth\(diffuseColor/);
});
test('other materials, and ?leafEdges=0, stay as they were', () => {
  const plain = new THREE.MeshStandardMaterial(); softLeafEdges(plain); assert.equal(plain.alphaToCoverage, false);
  g.__canalRecallLeafEdges = false;
  try { const m = softLeafEdges(leaf()); assert.equal(m.alphaToCoverage, false); assert.match(shaderOf(m, true), /#include <alphatest_fragment>/); } finally { delete g.__canalRecallLeafEdges; }
});
test('the canvas gets its own alpha back, with every colour writable again afterwards', () => {
  const did: string[] = [], gl = { COLOR: 1, SCISSOR_TEST: 2, clearBufferfv: (_: number, __: number, v: number[]) => did.push(`clear ${v}`), colorMask: (...v: boolean[]) => did.push(`mask ${v.map(Number).join('')}`) };
  solidCanvas({ getContext: () => gl, setRenderTarget: () => did.push('canvas'), state: { disable: () => {}, buffers: { color: { setMask: () => did.push('three mask') } } } });
  assert.deepEqual(did, ['canvas', 'three mask', 'mask 0001', 'clear 0,0,0,1', 'mask 1111']);
});
