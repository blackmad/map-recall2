// Lane shops-onesource-20261211: every part of a routing way counts (the Leidsestraat FEBO, OSM node 2138577015).
// `node --import tsx --test src/canalRecall/routingWayParts.test.ts`
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { routingWayParts, routingWaySegments, type RoutingWay } from './routingWayParts.js';

test('a way with paths yields every part; one with path alone yields it', () => {
  const a: RoutingWay = { path: [[0, 0], [0, 1]], paths: [[[0, 0], [0, 1]], [[1, 0], [1, 1], [1, 2]]] };
  assert.equal(routingWayParts(a).length, 2);
  assert.equal([...routingWaySegments(a)].length, 3);
  assert.deepEqual([...routingWaySegments({ path: [[0, 0], [0, 1], [0, 2]] })].length, 2);
  assert.equal(routingWayParts({ path: [[0, 0]], paths: [] }).length, 1);
});

test('named regression: the Leidsestraat by FEBO 94 is a later part of its routing way, within 9 m of the node', () => {
  const ways = JSON.parse(fs.readFileSync(new URL('../../public/data/extracts/amsterdam/streets-routing.json', import.meta.url), 'utf8')) as Array<RoutingWay & { name?: string }>;
  const [lng, lat] = [4.8837247, 52.3647668], kx = 111_320 * Math.cos(lat * Math.PI / 180), ky = 110_540;
  const d = (p: readonly [number, number], q: readonly [number, number]) => {
    const ax = (p[1] - lng) * kx, ay = (p[0] - lat) * ky, bx = (q[1] - lng) * kx, by = (q[0] - lat) * ky, dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(ax + t * dx, ay + t * dy);
  };
  const leidse = ways.filter(w => w.name === 'Leidsestraat');
  const first = Math.min(...leidse.map(w => Math.min(...[...routingWaySegments({ path: w.path })].map(([p, q]) => d(p, q)))));
  const all = Math.min(...leidse.map(w => Math.min(...[...routingWaySegments(w)].map(([p, q]) => d(p, q)))));
  assert.ok(first > 30, `first parts only: ${first.toFixed(1)} m`);
  assert.ok(all < 9, `every part: ${all.toFixed(1)} m`);
});
