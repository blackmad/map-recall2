import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { bicycleRestrictionNotice, isBikeRoutingHighway } from './bikeAccess.ts';
import { beforeRoadworks } from './roadworks.ts';

test('a street dug up for a while keeps its class, and says that bikes are walked', () => {
  const tags = beforeRoadworks({ highway: 'construction', construction: 'secondary', name: 'Linnaeusstraat', bicycle: 'use_sidepath' });
  assert.equal(tags.highway, 'secondary');
  assert.equal(isBikeRoutingHighway(tags), true);
  assert.equal(bicycleRestrictionNotice(tags), 'Walk bikes in real life');
});

test('a street still to be built, a bus lane and an open street are left as they are', () => {
  for (const tags of [
    { highway: 'construction', construction: 'tertiary', name: 'Pampuslaan' },
    { highway: 'construction', construction: 'busway', name: 'Linnaeusstraat' },
    { highway: 'secondary', name: 'Linnaeusstraat' },
  ]) assert.equal(beforeRoadworks(tags), tags);
});

test('the Linnaeusstraat runs unbroken from the Mauritskade to the railway in the published routing (2026-12-22: 490 m missing)', () => {
  const routing = JSON.parse(readFileSync('public/data/extracts/amsterdam/streets-routing.json', 'utf8')) as { name: string; highway?: string; path?: [number, number][] }[];
  const lines = routing.filter(way => way.name === 'Linnaeusstraat' && way.highway === 'secondary').map(way => way.path ?? []);
  for (let lat = 52.3565; lat <= 52.363; lat += 0.0005) {
    assert.ok(lines.some(line => line.some((p, i) => i > 0 && (line[i - 1][0] - lat) * (p[0] - lat) <= 0)), `no street at latitude ${lat.toFixed(4)}`);
  }
});
