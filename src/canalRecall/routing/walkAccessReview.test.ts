import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { withoutClosedWays } from './walkAccessReview.js';
import { closedToPeople } from './walkBridgeLinks.js';
import type { LatLon, WalkBridgeExtract, WalkBridgeLink } from './walkBridges.js';

const read = (path: string) => JSON.parse(readFileSync(new URL(`../../../${path}`, import.meta.url), 'utf8'));
const deck: LatLon[] = [[52, 4], [52.0001, 4]], path: LatLon[] = [[52.0001, 4], [52.0003, 4]], ward: LatLon[] = [[52.0003, 4], [52.0003, 4.001]];
const link = (id: string): WalkBridgeLink => ({ id, kind: 'park', bridges: ['w1'], approaches: ['w2', 'w3'], bridgeName: '', lengthMetres: 101.8, detourMetres: null, rideMetres: null, paths: [deck, path, ward] });

test('a link over a private bridge goes; a private path is cut out of an open one', () => {
  assert.equal(withoutClosedWays([link('a')], [{ id: 'w1', why: 'access=private', line: deck }]).links.length, 0);
  const { links: [cut], trimmed } = withoutClosedWays([link('a')], [{ id: 'w3', why: 'access=customers', line: ward }]);
  assert.deepEqual([cut.approaches, cut.paths, trimmed], [['w2'], [deck, path], ['a']]);
  assert.ok(Math.abs(cut.lengthMetres - 33.3) < 0.5, String(cut.lengthMetres));
  assert.deepEqual(withoutClosedWays([link('a')], []).links, [link('a')]);
});

test('customers only is closed; a private road signed for walkers is open', () => {
  assert.equal(closedToPeople({ access: 'customers' }), true);
  assert.equal(closedToPeople({ access: 'private' }), true);
  assert.equal(closedToPeople({ access: 'private', foot: 'designated' }), false);
  assert.equal(closedToPeople({ access: 'yes', foot: 'no' }), true);
  assert.equal(closedToPeople({}), false);
});

test('no published walk link crosses a way the review found closed (the Hortus, behind its ticket desk)', () => {
  const { closed } = read('scripts/routing/walk-access-review.json') as { closed: Record<string, string> };
  const extract = read('public/data/extracts/amsterdam/walk-bridges-v1.json') as WalkBridgeExtract;
  assert.ok(closed.w130466848, 'the Johan van Hulstbrug is in the review');
  assert.deepEqual(extract.links.filter(l => [...l.bridges, ...l.approaches].some(id => closed[id])).map(l => l.id), []);
});
