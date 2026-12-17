// node --import tsx --test src/canalRecall/look/roofDepth.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createCityLookMaterial, createCityUniforms } from './cityLook.ts';
import { CONTACT_DECODE, CONTACT_DECODE_ROOF, ROOF_DEPTH, SLOPE_LEVELS, SLOPE_NONE, decodeSlope, encodeSlope, roofDepthAt, roofDepthOn, roofSlopeCodes } from './roofDepth.ts';
import { buildFeatureChunk, ORIGIN, type Feature } from '../threeBuildingFeatures.ts';
import { BAY_LAYER_COUNT } from '../bayLook.ts';
import { withWorkerFlags } from '../engine/workerPool.ts';

const withFlags = <T>(roof: boolean | undefined, contact: boolean | undefined, f: () => T): T => {
  const g = globalThis as any, was = [g.__canalRecallRoofDepth, g.__canalRecallContactShade];
  g.__canalRecallRoofDepth = roof; g.__canalRecallContactShade = contact;
  try { return f(); } finally { [g.__canalRecallRoofDepth, g.__canalRecallContactShade] = was; }
};
const compiled = () => {
  const m = createCityLookMaterial(THREE, { lit: true, kind: 'chunk' }, createCityUniforms(THREE));
  const lib = THREE.ShaderLib.lambert;
  const shader = { vertexShader: lib.vertexShader, fragmentShader: lib.fragmentShader, uniforms: THREE.UniformsUtils.clone(lib.uniforms) };
  m.onBeforeCompile(shader, null);
  return { ...shader, defines: { ...m.defines } };
};

const kx = 111320 * Math.cos(ORIGIN.lat * Math.PI / 180);
const ll = (x: number, y: number): [number, number] => [ORIGIN.lng + x / kx, ORIGIN.lat + y / 110540];
const house = (id: string, x: number, w: number, extra: Record<string, unknown> = {}): Feature => ({
  type: 'Feature',
  geometry: { type: 'Polygon', coordinates: [[ll(x, 5), ll(x + w, 5), ll(x + w, 18), ll(x, 18), ll(x, 5)]] },
  properties: { id, height: 14, minHeight: 0, facade: 'canal-priorBrickRed', facadeStyle: 'canal', constructionYear: 1680, roofPlanned: true, roofShapeTag: 'gabled', roofEavesHeightM: 10, roofColour: '#594e48', ...extra },
});
const flatBlock: Feature = { type: 'Feature', geometry: { type: 'Polygon', coordinates: [[ll(40, 5), ll(70, 5), ll(70, 25), ll(40, 25), ll(40, 5)]] }, properties: { id: 'bag:slab', height: 26.8, minHeight: 0, facade: 'modern-white', facadeStyle: 'modern', constructionYear: 1962 } };
const houses = [house('bag:a', 0, 6), house('bag:b', 6, 7, { roofShapeTag: 'mansard' }), house('bag:c', 13, 9, { roofShapeTag: 'hipped' }), flatBlock];
const streets = new Float32Array([-10, 0, 90, 0]);

test('flag: off unless asked; the building worker gets it', () => {
  assert.equal(roofDepthOn(''), false);
  assert.equal(roofDepthOn('?roofDepth=1'), true);
  assert.equal(roofDepthOn('?roofDepth=0'), false);
  assert.equal(withWorkerFlags('w.js', '?roofDepth=1'), 'w.js?roofDepth=1');
});

test('off: chunks are byte-identical (default and asked off); on changes accent.a of roof-layer slope vertices only', () => {
  for (const mode of ['walls', 'coarse'] as const) {
    const base = withFlags(undefined, undefined, () => buildFeatureChunk(houses, 'photo', mode, streets));
    const off = withFlags(false, undefined, () => buildFeatureChunk(houses, 'photo', mode, streets));
    assert.deepEqual(off, base, `${mode}: off`);
    const on = withFlags(true, undefined, () => buildFeatureChunk(houses, 'photo', mode, streets));
    for (const k of ['positions', 'uvs', 'layers', 'tints', 'indices', 'thin'] as const) assert.deepEqual((on as any)[k], (base as any)[k], `${mode}: ${k}`);
    let coded = 0;
    for (let v = 0; v < on.vertexCount; v++) {
      for (let c = 0; c < 3; c++) assert.equal(on.accents[v * 4 + c], base.accents[v * 4 + c]);
      const a = on.accents[v * 4 + 3];
      if (a === base.accents[v * 4 + 3]) continue;
      assert.equal(base.accents[v * 4 + 3], 255, 'only vertices that had 255');
      assert.ok(a <= SLOPE_LEVELS);
      assert.ok(on.layers[v] === BAY_LAYER_COUNT || on.layers[v] === BAY_LAYER_COUNT + 1, `layer ${on.layers[v]}: a pantile or slate slope`);
      coded++;
    }
    if (mode === 'walls') assert.ok(coded >= 36, `${mode}: ${coded} coded vertices`);
    // The flat slab has no pitched slope: nothing coded.
    const r = on.ranges.find(x => x.id === 'bag:slab')!;
    for (let v = r.start; v < r.start + r.count; v++) assert.equal(on.accents[v * 4 + 3], base.accents[v * 4 + 3]);
  }
});

test('on: a gable slope runs 0 at its eaves to SLOPE_LEVELS at its ridge', () => {
  const on = withFlags(true, undefined, () => buildFeatureChunk([house('bag:a', 0, 6)], 'photo', 'walls', streets));
  const zs = { eaves: Infinity, ridge: -Infinity };
  for (let v = 0; v < on.vertexCount; v++) if (on.accents[v * 4 + 3] <= SLOPE_LEVELS) { zs.eaves = Math.min(zs.eaves, on.positions[v * 3 + 2]); zs.ridge = Math.max(zs.ridge, on.positions[v * 3 + 2]); }
  for (let v = 0; v < on.vertexCount; v++) {
    const a = on.accents[v * 4 + 3];
    if (a > SLOPE_LEVELS) continue;
    const z = on.positions[v * 3 + 2];
    assert.ok(Math.abs(decodeSlope(a)! - (z - zs.eaves) / (zs.ridge - zs.eaves)) <= 0.5 / SLOPE_LEVELS + 1e-6, `z ${z} code ${a}`);
  }
  assert.ok(zs.ridge - zs.eaves > 1, `rise ${zs.ridge - zs.eaves}`);
});

test('roofSlopeCodes: per plane, flat and steep-less planes uncoded, non-slopes skipped', () => {
  const tris = [
    { p: [[0, 0, 10], [6, 0, 10], [6, 3, 12]] }, { p: [[0, 0, 10], [6, 3, 12], [0, 3, 12]] }, // one slope, rise 2
    { p: [[0, 0, 12], [6, 0, 12], [6, 3, 12]] }, // flat
    { p: [[0, 6, 10], [6, 6, 10], [6, 3, 12]] }, // the other slope (skipped by the predicate)
  ];
  const codes = roofSlopeCodes(tris, i => i !== 3);
  assert.deepEqual(Array.from(codes.slice(0, 6)), [0, 0, SLOPE_LEVELS, 0, SLOPE_LEVELS, SLOPE_LEVELS]);
  assert.deepEqual(Array.from(codes.slice(6)), Array(6).fill(SLOPE_NONE));
  assert.equal(encodeSlope(0.5), 125);
  assert.equal(decodeSlope(255), null);
});

test('roofDepthAt: gutter dark, ridge light, the gain between; lines gone by the far tier, gain by gainGoneM', () => {
  const near = 40, foot = 0.02, L = 5;
  assert.ok(Math.abs(roofDepthAt(0, L, near, foot) - ROOF_DEPTH.gainEaves * ROOF_DEPTH.gutter) < 1e-6);
  assert.ok(Math.abs(roofDepthAt(1, L, near, foot) - ROOF_DEPTH.gainRidge * ROOF_DEPTH.ridge) < 1e-6);
  assert.ok(Math.abs(roofDepthAt(0.5, L, near, foot) - (ROOF_DEPTH.gainEaves + ROOF_DEPTH.gainRidge) / 2) < 1e-6);
  // At the far tier the lines are gone: only the gain is left.
  assert.ok(Math.abs(roofDepthAt(0, L, ROOF_DEPTH.lineGoneM, foot) - ROOF_DEPTH.gainEaves) < 0.01);
  assert.equal(roofDepthAt(0, L, ROOF_DEPTH.gainGoneM + 1, 0.3), 1);
  // A line under a pixel is gone (the thin-fade rule): a 0.15 m ridge cap at 0.2 m a pixel.
  assert.ok(Math.abs(roofDepthAt(1, L, near, 0.2) - ROOF_DEPTH.gainRidge) < 1e-6);
});

test('shader: off is the old text exactly; on declares after the chunk varyings and decodes ahead of the contact shade', () => {
  const base = withFlags(undefined, undefined, compiled), off = withFlags(false, undefined, compiled);
  assert.equal(off.vertexShader, base.vertexShader);
  assert.equal(off.fragmentShader, base.fragmentShader);
  assert.deepEqual(off.defines, base.defines);
  assert.ok(!base.fragmentShader.includes('cityRoofDepth') && !('CITY_ROOF_DEPTH' in base.defines));
  const on = withFlags(true, undefined, compiled);
  assert.ok('CITY_ROOF_DEPTH' in on.defines);
  const fs = on.fragmentShader;
  const fn = fs.indexOf('float cityRoofDepth()');
  // The function reads vFacDist and vViewPosition: both must be declared above it (a compile error drew no chunk).
  assert.ok(fn > fs.indexOf('varying float vFacDist;') && fs.indexOf('varying float vFacDist;') >= 0, 'vFacDist declared first');
  assert.ok(fn < fs.indexOf('void main() {') && fn > 0);
  assert.ok(fs.includes('outgoingLight *= cityRoofDepth();'));
  assert.ok(on.vertexShader.includes('vRdT = '));
  // Both flags: the contact shade leaves coded roof vertices alone, and its decode runs after the roof's.
  const both = withFlags(true, true, compiled), contact = withFlags(false, true, compiled);
  assert.ok(contact.vertexShader.includes(CONTACT_DECODE) && !contact.vertexShader.includes(CONTACT_DECODE_ROOF));
  assert.ok(both.vertexShader.includes(CONTACT_DECODE_ROOF));
  assert.ok(both.vertexShader.indexOf('vRdT = ') < both.vertexShader.indexOf(CONTACT_DECODE_ROOF));
});
