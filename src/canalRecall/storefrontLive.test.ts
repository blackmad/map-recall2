// Run: node --import tsx --test src/canalRecall/storefrontLive.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { liveFronts } from '../../scripts/storefronts/build-live.js';
import { LIVE_FRONTS } from './storefrontLive.generated.js';
import { lettersOn, sameBusiness } from './storefrontLive.js';
import { STOREFRONT_BY_SLUG, decorateFront } from './landmarkFrontData.js';

const BRUT = 'NL.IMBAG.Pand.0363100012157580';

test('the list is what the shop data gives today (else: scripts/storefronts/build-live.ts --write)', () => {
  assert.deepEqual(LIVE_FRONTS, liveFronts().live);
});
test('Brut de Mer (David, 2026-12-25) is a live front in the blue and cream of its photo, with no relief over it', () => {
  assert.deepEqual(LIVE_FRONTS[BRUT], { slug: 'brut-de-mer-57580', paint: '#ece8de', board: '#2b3a55/#e8e2d4', wall: '#e8e2d4' });
  assert.equal(STOREFRONT_BY_SLUG.get('brut-de-mer-57580'), undefined);
  const f = { type: 'Feature' as const, properties: { id: BRUT }, geometry: null };
  assert.equal(decorateFront(f), f);
});
test('a house door read in a front stays: NK Thai has one at each end', () => {
  assert.equal(Object.values(LIVE_FRONTS).find(f => f.slug === 'nk-thai-noodles-68178')?.doors?.length, 2);
});
test('no pand has both a live front and a relief', () => {
  for (const f of STOREFRONT_BY_SLUG.values()) for (const id of f.ids) assert.equal(LIVE_FRONTS[id], undefined, f.name);
});
test('the same business under another spelling, and not a neighbour with a common word', () => {
  assert.ok(sameBusiness('Brut de Mer', 'BRUT MER'));
  assert.ok(sameBusiness("Billy's Thai", 'BILLY S THAI RESTAURANT'));
  assert.ok(!sameBusiness('Bar Mokum', 'BAR BISTRO'));
  assert.ok(!sameBusiness('De Aardige Pers', 'SALVO ITALIAN'));
});
test('letters can be read on their board', () => {
  assert.equal(lettersOn('#2b3a55', '#e8e2d4'), '#e8e2d4');
  assert.equal(lettersOn('#1d1d1f', '#2a2c2e'), '#f4f1ea');
});
