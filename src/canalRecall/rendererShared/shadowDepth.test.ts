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
  const deep = activeLightRig('?shadowDepth=0.7');
  assert.deepEqual(deep, { ...SUNNY_LIGHT_RIG, shadowIntensity: 0.7 });
  assert.equal(flatGroundLuminance(deep, 1), flatGroundLuminance(SUNNY_LIGHT_RIG, 1));
  assert.equal(flatGroundGain(deep), flatGroundGain(SUNNY_LIGHT_RIG));
  // A cast shadow on level ground: half the sun today, 30 % of it at 0.7, so it reads darker.
  const shade = (r: typeof deep) => flatGroundLuminance(r, 1 - r.shadowIntensity) / flatGroundLuminance(r, 1);
  assert.ok(shade(deep) < shade(SUNNY_LIGHT_RIG) - 0.05);
});

test('wins over ?lightHier=1 on the shadow and keeps its quieter fill', () => {
  const both = activeLightRig('?lightHier=1&shadowDepth=0.8');
  assert.equal(both.shadowIntensity, 0.8);
  assert.ok(both.skyIntensity < SUNNY_LIGHT_RIG.skyIntensity);
  assert.deepEqual(withShadowDepth(SUNNY_LIGHT_RIG, SUNNY_LIGHT_RIG.shadowIntensity), SUNNY_LIGHT_RIG);
});
