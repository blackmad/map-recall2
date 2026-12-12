import test from 'node:test';
import assert from 'node:assert/strict';
import { evidenceWeight, fuseUnit } from './unitTenants.ts';

const today = '2026-12-11';

test('evidence weight: a year is full, five years is little, closed is nothing', () => {
  assert.equal(evidenceWeight({ src: 'fsq', name: 'x', seen: '2026-08-01' }, today), 1);
  assert.ok(evidenceWeight({ src: 'fsq', name: 'x', seen: '2021-01-01' }, today) <= 0.15);
  assert.equal(evidenceWeight({ src: 'fsq', name: 'x', seen: '2026-08-01', closed: true }, today), 0);
  assert.equal(evidenceWeight({ src: 'osm', name: 'x' }, today), 0.4);
});

test('fuse: the longest agreeing name (Miuz, 251aa6a2; Lunchroom Wilhelmina, f0863d66)', () => {
  const miuz = fuseUnit([{ src: 'osm', name: 'Miuz Gelato Artigianale' }, { src: 'fsq', name: 'Miuz', seen: '2026-10-15' }, { src: 'overture', name: 'Miuz Gelato Artigianale' }], today)!;
  assert.equal(miuz.name, 'Miuz Gelato Artigianale');
  assert.equal(miuz.sign, 'MIUZ');
  assert.equal(miuz.stale, false);
  const wil = fuseUnit([{ src: 'osm', name: 'Lunchroom Wilhelmina' }, { src: 'fsq', name: 'Cafe Wilhelmina', seen: '2026-07-24' }], today)!;
  assert.equal(wil.sign, 'LUNCHROOM WILHELMINA');
});

test('stale: OSM names a business no fresh source supports while a fresh one names another (2d5109da)', () => {
  // Stacks Deli in OSM; Flowers & Powers seen by Foursquare and Overture this year.
  const u = fuseUnit([{ src: 'osm', name: 'Stacks Deli' }, { src: 'fsq', name: 'Flowers & Powers', seen: '2026-09-01' }, { src: 'overture', name: 'Flowers & Powers' }], today)!;
  assert.equal(u.stale, true);
  assert.equal(u.osm, 'Stacks Deli');
  assert.equal(u.name, 'Flowers & Powers');
  // OSM's business also seen this year: not stale.
  assert.equal(fuseUnit([{ src: 'osm', name: 'Stacks Deli' }, { src: 'fsq', name: 'Stacks', seen: '2026-09-01' }, { src: 'fsq', name: 'Flowers & Powers', seen: '2026-09-01' }], today)!.stale, false);
  // Three fresh businesses at one address: a building of tenants, no verdict.
  assert.equal(fuseUnit([{ src: 'osm', name: 'Old Shop' }, { src: 'fsq', name: 'Alpha Consulting', seen: '2026-09-01' }, { src: 'fsq', name: 'Beta Design', seen: '2026-09-01' }, { src: 'fsq', name: 'Gamma Legal', seen: '2026-09-01' }], today)!.stale, false);
  // A rival seen only years ago does not retire OSM's.
  assert.equal(fuseUnit([{ src: 'osm', name: 'Stacks Deli' }, { src: 'fsq', name: 'Flowers & Powers', seen: '2019-01-01' }], today)!.stale, false);
});
