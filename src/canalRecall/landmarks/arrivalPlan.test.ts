import assert from 'node:assert/strict';
import test from 'node:test';
import { arrivalPlan } from './arrivalPlan.ts';

const entry = (spec = {}, arriving = true) => ({ spec: { landmarkId: 'house', suppressOsmIds: ['p1'], ...spec }, placement: { anchor: [4.88, 52.37] as [number, number] }, arriving });
const plan = (e: ReturnType<typeof entry>, landmark: object | null = null, more = {}) => arrivalPlan({ entry: e, landmark, keepMaterials: true, managesBasemap: false, ...more });

test('an ordinary arrival changes only itself', () => {
  assert.deepEqual(plan(entry()), { suppression: 'own', light: 'plain' });
  assert.deepEqual(plan(entry(), { id: 'elsewhere' }), { suppression: 'own', light: 'plain' });
});

test('the hidden buildings are applied at once for a model that does not dissolve in, cuts a wall, or on the demo page', () => {
  assert.equal(plan(entry({}, false)).suppression, 'all');
  assert.equal(plan(entry({ hostWallOpenings: [{}] })).suppression, 'all');
  assert.equal(plan(entry(), null, { managesBasemap: true }).suppression, 'all');
});

test('a model that carries the landmark of the card has the whole set lit again', () => {
  assert.equal(plan(entry(), { id: 'house' }).light, null);
  assert.equal(plan(entry({ relatedLandmarkIds: ['tower'] }), { id: 'tower' }).light, null);
  assert.equal(plan(entry(), { id: 'other', buildingIds: ['p1'] }).light, null);
  assert.equal(plan(entry({ sceneFactory: () => {} })).light, null);
});

test('a style that tints materials lights the set again while a landmark is active', () => {
  assert.equal(plan(entry(), { id: 'elsewhere' }, { keepMaterials: false }).light, null);
  assert.equal(plan(entry(), null, { keepMaterials: false }).light, 'plain');
});
