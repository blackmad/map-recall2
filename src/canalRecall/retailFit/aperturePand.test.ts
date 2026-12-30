import test from 'node:test';
import assert from 'node:assert/strict';
import { apertureIndexOfPand, type PandRings } from './aperturePand.js';

const sq = (x0: number, x1: number): number[][] => [[x0, 0], [x1, 0], [x1, 10], [x0, 10]];
const op = (x: number) => ({ base: [x, 0.15, 0] as [number, number, number], n: [0, -1] as [number, number] });
const pands: PandRings[] = [{ pand: '0363100012000001', rings: [sq(0, 10)] }, { pand: 'NL.IMBAG.Pand.0363100012000002', rings: [sq(10, 20)] }];
const ids = ['NL.IMBAG.Pand.0363100012000001', 'NL.IMBAG.Pand.0363100012000002'];

test('an aperture on the front line takes the pand behind its glass', () => {
  assert.equal(apertureIndexOfPand(op(4), ids, pands), 0);
  assert.equal(apertureIndexOfPand(op(14), ids, pands), 1);
});

test('exact pand or nothing: a neighbour not among the model pands, outside every ring, or no rings on a shared model', () => {
  assert.equal(apertureIndexOfPand(op(14), ids.slice(0, 1), pands), undefined);
  assert.equal(apertureIndexOfPand(op(25), ids, pands), undefined);
  assert.equal(apertureIndexOfPand(op(4), ids, null), undefined);
  assert.equal(apertureIndexOfPand(op(4), ids.slice(0, 1), null), 0);
  assert.equal(apertureIndexOfPand(op(4), [], pands), undefined);
});

test('a courtyard hole is not the pand', () => {
  const holed: PandRings[] = [{ pand: '0363100012000001', rings: [sq(0, 10), [[2, 2], [8, 2], [8, 8], [2, 8]]] }];
  assert.equal(apertureIndexOfPand({ base: [5, 0, 5], n: [0, -1] }, ids, holed), undefined);
  assert.equal(apertureIndexOfPand(op(5), ids, holed), 0);
});

// Curated tenants behind a landmark's shop glass (Stedelijk pilot, curatedTenants.ts).
import { CURATED_REACH_M, curatedTenantProblems, retailPilotOn, stampCuratedTenants, type CuratedApertureTenant } from './curatedTenants.js';
import { matchLiveTenants, selectAutoRetailApertures } from './three.js';
import type { ShopAperture } from './types.js';

const ap = (x: number, extra: Partial<ShopAperture> = {}): ShopAperture => ({ id: `0:${x}`, base: [x, 0, 0], n: [0, -1], t: [1, 0], widthM: 3, sillM: 0, springM: 4.4, crownM: 4.4, head: 'flat', bearing: 180, areaM2: 13.2, isShopGlass: true, ...extra });
// a plan where 1 degree of lng is 1000 m east and 1 degree of lat 1000 m north (z south)
const toNative = (lng: number, lat: number): [number, number] => [(lng - 4.88) * 1000, -(lat - 52.35) * 1000];
const sandberg: CuratedApertureTenant = { name: 'Cafe Restaurant Sandberg', template: 'restaurant', a: [4.88, 52.35], b: [4.889, 52.35], source: 'test' };

test('a curated tenant takes the apertures on its stretch, and only those', () => {
  const out = stampCuratedTenants([ap(1.5), ap(7.5), ap(12)], [sandberg], toNative);
  assert.deepEqual(out.map(o => o.tenant?.name), ['Cafe Restaurant Sandberg', 'Cafe Restaurant Sandberg', undefined]);
  assert.equal(stampCuratedTenants([ap(9 + CURATED_REACH_M + 0.01)], [sandberg], toNative)[0].tenant, undefined);
  // no tenants: the apertures come back as they were
  assert.deepEqual(stampCuratedTenants([ap(1.5)], undefined, toNative), [ap(1.5)]);
});

test('curated openings draw their template as one tenant without any live shop table', () => {
  const ops = stampCuratedTenants([ap(1.5, { hostSign: true }), ap(4.5, { hostSign: true }), ap(12)], [sandberg], toNative);
  const items = matchLiveTenants(ops, ['NL.IMBAG.Pand.0363100012251804'], toNative, null);
  assert.deepEqual(items.map(i => i.template), ['restaurant', 'restaurant']);
  assert.ok(items.every(i => !i.sign), 'hostSigns: no live name on the glass');
  assert.deepEqual(matchLiveTenants([ap(1.5)], ['NL.IMBAG.Pand.0363100012251804'], toNative, null), [], 'no table, no tenant: nothing');
});

test('a pilot aperture stays the model glass unless the page asks for pilots', () => {
  const g = globalThis as { __canalRecallRetailPilot?: boolean };
  const ops = [ap(1.5, { pilot: true }), ap(4.5)];
  g.__canalRecallRetailPilot = false;
  assert.equal(retailPilotOn(), false);
  assert.deepEqual(selectAutoRetailApertures({ id: 'm' }, ops).map(o => o.id), ['0:4.5']);
  g.__canalRecallRetailPilot = true;
  assert.deepEqual(selectAutoRetailApertures({ id: 'm' }, ops).map(o => o.id), ['0:1.5', '0:4.5']);
  delete g.__canalRecallRetailPilot;
});

test('an allow entry tenant needs a name, a known template, Amsterdam points and a source', () => {
  assert.deepEqual(curatedTenantProblems('m', [sandberg], ['restaurant']), []);
  assert.equal(curatedTenantProblems('m', [{ ...sandberg, template: 'bistro', source: '' }], ['restaurant']).length, 2);
});
