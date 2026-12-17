import test from 'node:test';
import assert from 'node:assert/strict';
import { SUNNY_LIGHT_RIG, activeLightRig } from './lightRig';
import { shadowDepthFlag, withShadowDepth } from './shadowDepth';
import { flatGroundLuminance, flatGroundGain } from '../ownGround/groundLight';

test('absent or unreadable: no flag, and the active rig is exactly the sunny rig', () => {
  assert.equal(shadowDepthFlag(''), null);
  assert.equal(shadowDepthFlag('?lightHier=1'), null);
  assert.equal(shadowDepthFlag('?shadowDepth='), null);
  assert.equal(shadowDepthFlag('?shadowDepth=deep'), null);
  assert.deepEqual(activeLightRig(''), SUNNY_LIGHT_RIG);
  assert.deepEqual(activeLightRig('?shadowDepth=nope'), SUNNY_LIGHT_RIG);
});

test('reads a share of the sun, clamped to [0, 1]', () => {
  assert.equal(shadowDepthFlag('?shadowDepth=0.7'), 0.7);
  assert.equal(shadowDepthFlag('?shadowDepth=1.4'), 1);
  assert.equal(shadowDepthFlag('?shadowDepth=-2'), 0);
});

test('only the shadow moves: sun, sky and the sunlit ground exposure are untouched', () => {
  // The rig removes 85 % of the sun since 2026-12-17; `?shadowDepth=0.5` draws the 2026-10-14 fill.
  assert.equal(SUNNY_LIGHT_RIG.shadowIntensity, 0.85);
  const old = activeLightRig('?shadowDepth=0.5');
  assert.deepEqual(old, { ...SUNNY_LIGHT_RIG, shadowIntensity: 0.5 });
  assert.equal(flatGroundLuminance(old, 1), flatGroundLuminance(SUNNY_LIGHT_RIG, 1));
  assert.equal(flatGroundGain(old), flatGroundGain(SUNNY_LIGHT_RIG));
  // A cast shadow on level ground: 15 % of the sun by default, half of it at 0.5, so the default reads darker.
  const shade = (r: typeof old) => flatGroundLuminance(r, 1 - r.shadowIntensity) / flatGroundLuminance(r, 1);
  assert.ok(shade(SUNNY_LIGHT_RIG) < shade(old) - 0.05);
});

test('wins over ?lightHier=1 on the shadow and keeps its quieter fill', () => {
  const both = activeLightRig('?lightHier=1&shadowDepth=0.8');
  assert.equal(both.shadowIntensity, 0.8);
  assert.ok(both.skyIntensity < SUNNY_LIGHT_RIG.skyIntensity);
  assert.deepEqual(withShadowDepth(SUNNY_LIGHT_RIG, SUNNY_LIGHT_RIG.shadowIntensity), SUNNY_LIGHT_RIG);
});
