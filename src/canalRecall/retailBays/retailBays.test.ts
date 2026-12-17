// Live retail in custom buildings (`?retailBays=1`): the contract's pure pieces.
import test from 'node:test';
import assert from 'node:assert/strict';
import { alongBay, bayEdge, bayLengthM, bayProblems, baysOf, clipUnitToBay, isProtectedName, modelVerdict, openBaysOf, retailBaysOn, setRetailBays, type RetailBay, type RetailBaysAllowList } from './index.js';

const origin = { lng: 4.87, lat: 52.36 }, kx = 111_320 * Math.cos(origin.lat * Math.PI / 180);
const ll = (x: number, y: number): [number, number] => [origin.lng + x / kx, origin.lat + y / 110_540];
// A south-facing front along y = 0, viewer (standing south, looking north) left = west.
const bay: RetailBay = { pandId: '0363100012156313', model: 'chunk-face-test', mode: 'open', a: ll(0, 0), b: ll(9, 0), y0: 0.05, y1: 3.4, depthM: 4 };

test('the bay edge runs a -> b with its outward normal toward the street', () => {
  const e = bayEdge(bay, origin);
  assert.ok(Math.abs(e.len - 9) < 0.01);
  assert.ok(Math.abs(e.nx) < 1e-6 && Math.abs(e.ny + 1) < 1e-6, 'south-facing front: normal points south');
  assert.ok(Math.abs(bayLengthM(bay) - 9) < 0.01);
  assert.ok(Math.abs(alongBay(bay, ll(4, -2)) - 4) < 0.01);
});

test('unit spans clip to the bay; units of another wall or too short are dropped', () => {
  const three = [[-2, 3], [3, 6], [6, 12]].map(([p, q]) => clipUnitToBay(bay, [...ll(p, -0.2), ...ll(q, -0.2)] as [number, number, number, number]));
  const lens = three.map(c => c ? Math.round(alongBay(bay, [c[2], c[3]]) - alongBay(bay, [c[0], c[1]])) : 0);
  assert.deepEqual(lens, [3, 3, 3]);
  assert.equal(clipUnitToBay(bay, [...ll(2, 8), ...ll(6, 8)] as [number, number, number, number]), null, 'a unit on the back wall');
  assert.equal(clipUnitToBay(bay, [...ll(8.5, 0), ...ll(11, 0)] as [number, number, number, number]), null, 'a sliver');
});

test('the table: ids with or without the BAG prefix; open bays only for the mesher', () => {
  setRetailBays({ version: 1, generated: 'x', models: { 'chunk-face-test': 'open' }, bays: { [bay.pandId]: [bay, { ...bay, mode: 'aperture' }] } });
  assert.equal(baysOf(`NL.IMBAG.Pand.${bay.pandId}`)?.length, 2);
  assert.equal(openBaysOf(bay.pandId).length, 1);
  setRetailBays(null);
  assert.equal(baysOf(bay.pandId), undefined);
});

test('the flag is on by default (citywide flip 2026-12-17); RETAIL_BAYS=0 or the test global turns it off', () => {
  const g = globalThis as { __canalRecallRetailBays?: boolean };
  assert.equal(retailBaysOn(), true);
  g.__canalRecallRetailBays = false; assert.equal(retailBaysOn(), false); delete g.__canalRecallRetailBays;
  process.env.RETAIL_BAYS = '0'; assert.equal(retailBaysOn(), false); delete process.env.RETAIL_BAYS;
});

test('safeguard: allow list only, protected names refused, open mode only where a builder cut the void', () => {
  const allow: RetailBaysAllowList = { models: {
    'kinkerstraat-2-30': { mode: 'open', kind: 'shop-row', why: 'pilot' },
    hirschgebouw: { mode: 'aperture', kind: 'arcade', why: 'AH and Apple' },
    'american-hotel': { mode: 'aperture', kind: 'arcade', why: 'listed by mistake' },
    'bijenkorf': { mode: 'open', kind: 'department-store', why: 'no builder void' },
  } };
  assert.deepEqual(modelVerdict('kinkerstraat-2-30', allow, { id: 'kinkerstraat-2-30', name: 'Kinkerstraat 2-30' }, true), { ok: true, mode: 'open' });
  assert.deepEqual(modelVerdict('hirschgebouw', allow, { id: 'hirschgebouw', name: 'Hirschgebouw' }, false), { ok: true, mode: 'aperture' });
  assert.equal(modelVerdict('american-hotel', allow, { id: 'american-hotel', name: 'American Hotel' }, false).ok, false);
  assert.equal(modelVerdict('bijenkorf', allow, { id: 'bijenkorf' }, false).ok, false);
  assert.equal(modelVerdict('westerkerk', allow, { id: 'westerkerk' }, false).ok, false, 'not listed');
  assert.equal(modelVerdict('kinkerstraat-2-30', allow, { id: 'kinkerstraat-2-30', retailBays: false }, true).ok, false, 'per-model off switch');
  for (const n of ['Westerkerk', 'Rijksmuseum', 'Stadsschouwburg', 'Hotel Krasnapolsky', 'Centraal Station', 'Munttoren', 'stopera-stadhuis', 'Oude Kerk']) assert.ok(isProtectedName(n), n);
  for (const n of ['Kinkerstraat 2-30', 'Hirschgebouw', 'Kalvertoren', 'Magna Plaza', 'Damrak 21-27', 'Kerkstraat 123', 'Stationsplein 5', 'Museumstraat 2']) assert.ok(!isProtectedName(n), n);
});

test('bay records are checked', () => {
  assert.deepEqual(bayProblems(bay), []);
  assert.equal(bayProblems({ ...bay, pandId: '12', y1: 0.5, paint: 'red' }).length, 3);
});
