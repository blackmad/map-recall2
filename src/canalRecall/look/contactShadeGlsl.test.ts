// node --import tsx --test src/canalRecall/look/contactShadeGlsl.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createCityLookMaterial, createCityUniforms } from './cityLook.ts';
import { BASE_REACH_M, CROWN_CODE, FOOT_STEP_M, contactEdges, contactShadeAt, contactShadeDefines, decodeContact, encodeAo, encodeCrown, encodeFoot } from './contactShadeGlsl.ts';
import { CONTACT_SHADE } from '../wallShadeGrid.ts';

const compiled = (m: any) => {
  const lib = THREE.ShaderLib.lambert;
  const shader = { vertexShader: lib.vertexShader, fragmentShader: lib.fragmentShader, uniforms: THREE.UniformsUtils.clone(lib.uniforms) };
  m.onBeforeCompile(shader, null);
  return shader;
};
// Roof depth (on by default since 2026-12-17) is pinned off here: these cases read the contact shade's own text and
// bytes; the two together are covered in roofDepth.test.ts.
const withFlag = <T>(on: boolean, k: number | undefined, f: () => T): T => {
  const g = globalThis as any, was = [g.__canalRecallContactShade, g.__canalRecallContactShadeK, g.__canalRecallRoofDepth];
  g.__canalRecallContactShade = on; g.__canalRecallContactShadeK = k; g.__canalRecallRoofDepth = false;
  try { return f(); } finally { [g.__canalRecallContactShade, g.__canalRecallContactShadeK, g.__canalRecallRoofDepth] = was; }
};

test('crown code: both modes round-trip within half a step; out of range is null; 0..127 only', () => {
  for (const sun of [false, true]) {
    const r = sun ? CROWN_CODE.sun : CROWN_CODE.off, step = (r.hi - r.lo) / (CROWN_CODE.levels - 1);
    for (let above = r.lo; above <= r.hi; above += 0.013) {
      const b = encodeCrown(above, sun)!;
      assert.ok(b >= 0 && b < 128, `byte ${b}`);
      const d = decodeContact(b);
      assert.equal(d.mode, sun ? 1 : 0);
      assert.ok(Math.abs(d.above - above) <= step / 2 + 1e-9, `${above} -> ${d.above}`);
    }
    assert.equal(encodeCrown(r.hi + 0.01, sun), null);
    assert.equal(encodeCrown(r.lo - 0.01, sun), null);
  }
});

test('ao, wall and none codes; the foot code', () => {
  assert.deepEqual(decodeContact(255), { mode: 2, above: 0, ao: 1, foot: null });
  assert.equal(decodeContact(CROWN_CODE.wall).ao, 1);
  assert.equal(encodeAo(1), CROWN_CODE.wall);
  assert.ok(Math.abs(decodeContact(encodeAo(0.66)).ao - 0.66) < 0.005);
  assert.equal(encodeFoot(0), 0);
  assert.equal(encodeFoot(3.21), 80);
  assert.equal(encodeFoot(254 * FOOT_STEP_M + 0.01), 255);
  assert.equal(decodeContact(CROWN_CODE.wall, 80).foot, 80 * FOOT_STEP_M);
  // tint.a is read only on a contact wall vertex (accent.a < 255): today's chunks are untouched.
  assert.equal(decodeContact(255, 214).foot, null);
});

test('shade: foot band, soft crown, sun cast line, ao, strength', () => {
  const E = contactEdges(1);
  const near = (x: number, y: number, msg?: string) => assert.ok(Math.abs(x - y) < 1e-9, msg ?? `${x} != ${y}`);
  near(contactShadeAt(0, 2, 0, 0, 1, 1), E.base);
  near(contactShadeAt(BASE_REACH_M, 2, 0, 0, 1, 1), 1);
  // The band follows the foot, not z = 0 (a building lifted onto the relief).
  near(contactShadeAt(1.7, 2, 0, 1.7, 1, 1), E.base);
  near(contactShadeAt(0, 2, 0, null, 1, 1), 1);
  assert.ok(contactShadeAt(-0.3, 2, 0, 0, 1, 1) === E.base, 'a draped foot below the base keeps the edge');
  // Soft crown: edge at the line, 1 at reachM below.
  near(contactShadeAt(12, 0, 12, 0, 1, 1), E.crown);
  near(contactShadeAt(12 - CONTACT_SHADE.crown.reachM, 0, 12, 0, 1, 1), 1);
  // Sun: shaded above the cast line, 1 featherM below it.
  near(contactShadeAt(11.5, 1, 11.4, 0, 1, 1), E.sun);
  near(contactShadeAt(11.4 - CONTACT_SHADE.crownSun.featherM, 1, 11.4, 0, 1, 1), 1);
  assert.ok(Math.abs(contactShadeAt(5, 2, 0, 0, 0.5, 1) - 0.5) < 1e-12);
  near(contactShadeAt(0, 2, 0, 0, 1, 0), 1, 'k = 0: no shade');
  assert.ok(contactEdges(1.5).base < E.base);
});

test('the flat line is exact on a wall of any height: the provoking (top) vertex carries it', () => {
  for (const H of [3, 12, 30]) {
    const line = H - 0.07, top = H;
    const b = encodeCrown(line - top, false)!;
    const got = top + decodeContact(b).above;
    assert.ok(Math.abs(got - line) <= 0.9 / 63 / 2 + 1e-9);
    // The foot from the top of a 3 m ground quad (feet code from the top vertex: the band does not depend on height).
    if (H <= 254 * FOOT_STEP_M) assert.ok(Math.abs((top - decodeContact(CROWN_CODE.wall, encodeFoot(top))!.foot!) - 0) <= FOOT_STEP_M / 2);
  }
});

test('defines and shader: none off; on, one define set and the program key and text change for lit chunks only', () => {
  assert.deepEqual(withFlag(false, undefined, () => contactShadeDefines()), {});
  const d = withFlag(true, 1.4, () => contactShadeDefines());
  assert.ok('CITY_CONTACT_SHADE' in d);
  assert.equal(Number(d.CS_BASE_EDGE), contactEdges(1.4).base);
  const uniforms = createCityUniforms(THREE);
  const off = withFlag(false, undefined, () => createCityLookMaterial(THREE, { lit: true, kind: 'chunk' }, uniforms));
  const on = withFlag(true, undefined, () => createCityLookMaterial(THREE, { lit: true, kind: 'chunk' }, uniforms));
  const slot = withFlag(true, undefined, () => createCityLookMaterial(THREE, { lit: true, kind: 'slot' }, uniforms));
  assert.ok(!('CITY_CONTACT_SHADE' in off.defines));
  assert.ok('CITY_CONTACT_SHADE' in on.defines);
  assert.ok(!('CITY_CONTACT_SHADE' in slot.defines));
  // three keys a program by customProgramCacheKey and the defines: the define alone makes the on program distinct.
  assert.equal(on.customProgramCacheKey(), off.customProgramCacheKey());
  const a = compiled(off), b = compiled(on);
  assert.doesNotMatch(a.fragmentShader + a.vertexShader, /vCs|cityContactShade/);
  assert.match(b.vertexShader, /vCsLine = position\.z/);
  assert.match(b.fragmentShader, /outgoingLight \*= cityContactShade\(\);\n#include <opaque_fragment>/);
  // The vertex decode reads accent and tint, declared by the city look before main().
  assert.ok(b.vertexShader.indexOf('attribute vec4 accent') < b.vertexShader.indexOf('void main'));
});
