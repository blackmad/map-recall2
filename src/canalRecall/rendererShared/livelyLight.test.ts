import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { LIVELY_LIGHTS, installLivelyTone, lightLookFrom, livelyTone, livelyToneGlsl, rigLightOn, withLivelyLight } from './livelyLight.ts';
import { SUNNY_LIGHT_RIG, activeLightRig, createLightRig } from './lightRig.ts';

const wall = (bearing: number) => [Math.sin(bearing * Math.PI / 180), Math.cos(bearing * Math.PI / 180), 0];
const looks = Object.entries(LIVELY_LIGHTS);

test('bright is the default on a page; a Node render and the older looks keep the old rig', () => {
  assert.equal(lightLookFrom(''), 'today', 'no page: no tone curve either');
  assert.deepEqual(activeLightRig(''), SUNNY_LIGHT_RIG);
  const g = globalThis as { location?: unknown }, had = g.location;
  try {
    g.location = { search: '' };
    assert.equal(lightLookFrom(), 'bright');
    assert.deepEqual(activeLightRig(), withLivelyLight(SUNNY_LIGHT_RIG, LIVELY_LIGHTS.bright));
    assert.equal(lightLookFrom('?light=disco'), 'bright');
    for (const q of ['?light=today', '?look=legacy', '?a=1&lightHier=1']) assert.equal(lightLookFrom(q), 'today', q);
    assert.equal(lightLookFrom('?look=legacy&light=soft'), 'soft');
    const page = globalThis as { __canalRecallLook?: string };
    try { page.__canalRecallLook = 'legacy'; assert.equal(lightLookFrom(), 'today', 'the page setting counts as much as the address'); } finally { delete page.__canalRecallLook; }
  } finally { if (had === undefined) delete g.location; else g.location = had; }
  const { sky } = createLightRig(THREE);
  assert.deepEqual([sky.position.x, sky.position.y, sky.position.z], [0, 0, 1]);
});

test('a wall facing the sun still receives exactly 1, and the shade ratio holds', () => {
  for (const [name, l] of looks) {
    const rig = withLivelyLight(SUNNY_LIGHT_RIG, l);
    const facing = rigLightOn({ ...rig, sunElevationDeg: rig.sunElevationDeg }, wall(rig.sunAzimuthDeg));
    assert.ok(Math.abs(facing - 1) < 0.01, `${name}: ${facing}`);
    assert.ok(Math.abs(rigLightOn(rig, wall(rig.sunAzimuthDeg + 180)) - l.shadeRatio) < 0.01, name);
    // Two shaded walls at a corner differ; today they are the same level.
    assert.ok(rigLightOn(rig, wall(110)) > rigLightOn(rig, wall(35)) + 0.01, `${name}: shaded walls read apart`);
  }
});

test('the sunlit side stays as bright (David, 2026-12-17): bricks and stone in sun never draw darker than today', () => {
  for (const [name, l] of looks) for (const hex of ['#3c2a24', '#6f4335', '#9a5240', '#b08a5a', '#c8b89a']) {
    const c = new THREE.Color(hex), luma = (v: readonly number[]) => 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
    const lin = [c.r, c.g, c.b];
    assert.ok(luma(livelyTone(lin, l)) >= luma(lin) * 0.99, `${name} ${hex}: ${luma(livelyTone(lin, l))} < ${luma(lin)}`);
  }
});

test('the tone curve rises, stays in range and never clips a bright wall', () => {
  for (const [name, l] of looks) {
    let last = -1;
    for (let v = 0; v <= 2; v += 0.02) { const [r] = livelyTone([v, v, v], l); assert.ok(r > last && r <= 1, `${name} ${v}`); last = r; }
    assert.ok(livelyTone([1, 1, 1], l)[0] < 1 && livelyTone([1, 1, 1], l)[0] > 0.93, name);
  }
});

test('the curve takes three\'s custom slot, once', () => {
  const fake = { ShaderChunk: { tonemapping_pars_fragment: THREE.ShaderChunk.tonemapping_pars_fragment } };
  installLivelyTone(fake, LIVELY_LIGHTS.soft);
  installLivelyTone(fake, LIVELY_LIGHTS.bright);
  const text = fake.ShaderChunk.tonemapping_pars_fragment;
  assert.equal(text.split('CustomToneMapping').length, 2);
  assert.ok(text.includes(livelyToneGlsl(LIVELY_LIGHTS.bright)) && text.includes('NeutralToneMapping'));
});
