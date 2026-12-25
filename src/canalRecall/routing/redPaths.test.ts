import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { isRedPathCandidate, redPathsEnabled, redPathWays, redShare, type RedPathsExtract } from './redPaths.ts';
import { admitRideableWays, type RoutingFeatureOut } from './rideablePaths.ts';
import type { LatLon, OsmWay } from './deadEnds.ts';

test('a cycleway or an open footway may be a red path, a forbidden one may not', () => {
  assert.equal(isRedPathCandidate({ highway: 'cycleway' }), true);
  assert.equal(isRedPathCandidate({ highway: 'footway', bicycle: 'yes' }), true);
  assert.equal(isRedPathCandidate({ highway: 'footway', bicycle: 'no' }), false);
  assert.equal(isRedPathCandidate({ highway: 'cycleway', access: 'private' }), false);
  assert.equal(isRedPathCandidate({ highway: 'cycleway', traffic_sign: 'NL:C15' }), false);
  assert.equal(isRedPathCandidate({ highway: 'construction' }), false);
});

test('the share of a way on the drawn path is measured along the way', () => {
  assert.ok(Math.abs(redShare([[0, 0], [100, 0]], x => x < 70) - 0.7) < 0.02);
  assert.equal(redShare([[0, 0], [100, 0]], () => false), 0);
});

test('a red path that ends nowhere is kept when it starts on the network, and dropped without keepStubs', () => {
  const at = (x: number, y: number): LatLon => [52.37 + y / 111_320, 4.9 + x / 67_960];
  const street = { id: 'routing_0', name: 'A', type: 'street', cityId: 'amsterdam', center: at(0, 0), highway: 'residential', path: [at(-200, 0), at(0, 0), at(200, 0)] } as RoutingFeatureOut;
  const osm: OsmWay[] = [{ id: 'w1', tags: { highway: 'residential' }, line: street.path }, { id: 'w2', tags: { highway: 'cycleway' }, line: [at(0, 0), at(0, 150)] }];
  const run = (keepStubs: boolean) => admitRideableWays([street], osm, { alley: w => w.id === 'w2', keepStubs }).added.map(a => a.osm);
  assert.deepEqual(run(true), ['w2']);
  assert.deepEqual(run(false), []);
});

test('the published extract loads as unnamed cycleways', () => {
  const extract = JSON.parse(readFileSync('public/data/extracts/amsterdam/red-paths-v1.json', 'utf8')) as RedPathsExtract, ways = redPathWays(extract);
  assert.ok(ways.length > 600);
  assert.ok(ways.every(w => w.highway === 'cycleway' && w.tags.name === '' && w.nodes.length > 1));
  assert.ok(extract.ways.some(w => w.osm === 'w225605232'), 'the Jan Beijerpad');
  assert.equal(redPathsEnabled(''), true);
  assert.equal(redPathsEnabled('?redPaths=0'), false);
});
