// Round 7 (lane retail-look-20261114): second-source matching. `node --import tsx --test src/canalRecall/retailSources.test.ts`
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CLOSED_CONFIRM, MATCH_M, closedByOverture, compareSources, sameName } from './retailSources.js';

test('business names: generic words, glued spellings, accents', () => {
  assert.ok(sameName('Café De Kroon', 'De Kroon'));
  assert.ok(sameName('Bar Blij', 'BarBlij'));
  assert.ok(sameName('PQNL Beethoven/Le Pain Quotidien', 'Le Pain Quotidien'));
  assert.ok(sameName("O'Donnells Irish Pub", 'ODonnells Irish Pub'));
  assert.ok(!sameName('Café', 'Eetcafé'));
  assert.ok(!sameName('De Kroon', 'De Klok'));
  assert.ok(!sameName('Bar', 'Bar Blij'));
});

test('confirm, move and add', () => {
  const dist = (a: [number, number], b: [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const osm = [{ id: 'n1', name: 'De Kroon', at: [0, 0] as [number, number], pand: 'p1' }, { id: 'n2', name: 'Blij', at: [10, 0] as [number, number], pand: 'p2' }, { id: 'n3', name: 'Gone', at: [20, 0] as [number, number], pand: 'p3' }];
  const src = [
    { id: 's1', name: 'Café De Kroon', at: [1, 0] as [number, number], pand: 'p1' },
    { id: 's2', name: 'Bar Blij', at: [12, 0] as [number, number], pand: 'p4' },
    { id: 's3', name: 'Nieuw', at: [30, 0] as [number, number], pand: 'p5' },
    { id: 's4', name: 'De Kroon', at: [500, 0] as [number, number], pand: 'p6' },
  ];
  const { verdicts, unmatched } = compareSources(src, osm, dist);
  assert.deepEqual(verdicts.map(v => v.kind), ['confirm', 'move', 'add', 'add']);
  assert.deepEqual(unmatched.map(o => o.id), ['n3']);
});

import { signVerdict } from './signRead.js';
test('sign read: match within one edit, confident other word flags, nothing read is none', () => {
  assert.equal(signVerdict('Het Zwarte Fietsenplan', [{ text: 'ZWARTE', conf: 90 }, { text: 'FIETSENPLAN', conf: 70 }]).verdict, 'match');
  assert.equal(signVerdict('Kruidvat', [{ text: 'KRUIDVAI', conf: 60 }]).verdict, 'match');
  assert.equal(signVerdict('Arjan bloemen', [{ text: 'Slagerij', conf: 92 }]).verdict, 'mismatch');
  assert.equal(signVerdict('Arjan bloemen', [{ text: 'xx', conf: 92 }, { text: 'Open', conf: 95 }]).verdict, 'none');
});

test('round 5 (retail-real): a business Overture lists only as permanently closed drops, unless re-checked or a brand', () => {
  const closed = { name: 'Kenza Hair', status: 'permanently_closed', d: 4 };
  assert.equal(closedByOverture('Kenza Hair', [closed]), true);
  assert.equal(closedByOverture('Kenza Hair', [closed, { name: 'Kenza Hair Salon', status: 'open', d: 9 }]), false);
  assert.equal(closedByOverture('Kenza Hair', [{ ...closed, d: MATCH_M + 1 }]), false);
  assert.equal(closedByOverture('Kenza Hair', []), false);
  assert.equal(closedByOverture('Kenza Hair', [closed], CLOSED_CONFIRM), false);
  assert.equal(closedByOverture('Kenza Hair', [closed], '2023-04-24'), true);
  assert.equal(closedByOverture('Etos', [{ name: 'Etos', status: 'permanently_closed', d: 3 }], undefined, 'Etos'), false);
  assert.equal(closedByOverture(undefined, [closed]), false);
});

import { addressUnitHost, osmDuplicate, sameAddress, WINKEL_USE } from './retailSources.js';
import { indexUnits, type BagUnit } from './bagUnits.js';

// Lane shop-sources-20261212: the ATP gate hosts a geocoded record on its address's BAG unit (feedback 1fcd668d:
// HEMA Haarlemmerplein 10, ATP point 79 m west in the WILLEM eatery's pand 0363100012176980).
test('ATP: an address settles on its BAG shop unit, not the point', () => {
  const unit = (street: string, nr: number, letter: string, use: string, m2: number, pand: string): BagUnit => ({ street, nr, letter, add: '', use, m2, at: [nr, 0], pands: [pand] });
  const idx = indexUnits([
    unit('Haarlemmerplein', 10, '', 'winkelfunctie', 298, '0363100012237434'),
    unit('Europaplein', 24, '', 'bijeenkomstfunctie', 5529, 'rai'),
    unit('Rijnstraat', 82, '', 'woonfunctie', 80, 'flats'),
  ]);
  assert.deepEqual(addressUnitHost('Haarlemmerplein', '10', '0363100012176980', idx), { pand: '0363100012237434', at: [10, 0], m2: 298, unit: 'Haarlemmerplein 10' });
  assert.equal(addressUnitHost('Haarlemmerplein', '10', '0363100012237434', idx)?.pand, '0363100012237434');
  assert.equal(addressUnitHost('Rijnstraat', '82', null, idx), null, 'a housing unit is not a store');
  assert.ok(addressUnitHost('Europaplein', '24', null, idx), 'horeca may trade in a bijeenkomst unit');
  assert.equal(addressUnitHost('Europaplein', '24', null, idx, WINKEL_USE), null, 'a shop chain needs a winkel unit');
});

test('ATP: the OSM node a record repeats (same brand and address, near the point or the unit, or same pand)', () => {
  const dist = (a: [number, number], b: [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const hema = { id: '2721294151', name: 'HEMA', at: [0, 0] as [number, number], pand: 'p1', street: 'Haarlemmerplein', housenumber: '10' };
  const rec = { name: 'HEMA', at: [6, 0] as [number, number], pointAt: [85, 0] as [number, number], pand: 'p1', street: 'Haarlemmerplein', housenumber: '10' };
  assert.equal(osmDuplicate(rec, [hema], dist)?.id, '2721294151');
  assert.equal(osmDuplicate({ ...rec, at: [500, 0], pand: 'p9' }, [hema], dist)?.id, '2721294151', 'same address anywhere');
  assert.equal(osmDuplicate({ ...rec, street: undefined, at: [500, 0], pointAt: [40, 0], pand: 'p9' }, [hema], dist)?.id, '2721294151', 'near the ATP point');
  assert.equal(osmDuplicate({ ...rec, name: 'Etos' }, [hema], dist), null, 'another brand');
  assert.ok(sameAddress('Rijnstraat', '82-84', 'Rijnstraat', '84'));
  assert.ok(!sameAddress('Rijnstraat', '82', 'Rijnstraat', '86'));
});

// Named regression (feedback 1fcd668d, 2026-12-12): ATP's HEMA Haarlemmerplein 10 (ref 0545) is OSM node 2721294151 on
// pand 0363100012237434, its address's winkel unit; the ATP point lies 79 m west in pand 0363100012176980 (WILLEM).
test('regression: ATP HEMA Haarlemmerplein 10 confirms the OSM HEMA, never an add on the point\'s pand', async () => {
  const fs = await import('node:fs');
  const r = JSON.parse(fs.readFileSync('data/retail-ground/sources/atp.json', 'utf8')) as { addressed: Array<{ id: string; kind: string; osm: string | null; pand: string }> };
  const h = r.addressed.find(a => a.id === 'atp:hema:0545');
  assert.ok(h, 'settled on its BAG unit');
  assert.equal(h!.pand, '0363100012237434');
  assert.equal(h!.kind, 'confirm');
  assert.equal(h!.osm, '2721294151');
  const hosts = JSON.parse(fs.readFileSync('data/retail-ground/source-hosts.json', 'utf8')) as { adds: Array<{ id: string }> };
  assert.ok(!hosts.adds.some(a => a.id === 'atp:hema:0545'));
});
