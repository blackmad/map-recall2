import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { WaterIndex } from '../engine/waterIndex.ts';
import { decodeOverview } from './overviewFormat.ts';
import type { Vec2 } from './frame.ts';
import { underBridgeRings } from './underBridges.ts';

// A 12 m canal along x, dry between x = 40 and 60.
const canal = (x: number, y: number) => Math.abs(y) < 6 && (x < 40 || x > 60) && x > 0 && x < 100;
const line: Vec2[] = [[1, 0], [99, 0]], over: [Vec2, Vec2] = [[50, -30], [50, 30]];

test('the channel runs through under a bridge, as wide as the canal beside it', () => {
  const rings = underBridgeRings([line], canal, () => [over]);
  assert.equal(rings.length, 1);
  const w = new (class { has = (x: number, y: number) => { let c = false; const r = rings[0]; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; }; })();
  assert.ok(w.has(50, 0) && w.has(45, 5) && w.has(55, -5));
  assert.ok(!w.has(50, 8), 'the quay stays land');
});
test('a dam with no bridge over it stays land', () => assert.equal(underBridgeRings([line], canal, () => []).length, 0));
test('sailing the Boerenwetering under the Wielingenstraat bridge is on water all the way (feedback b1da7fb7)', () => {
  const file = new URL('../../../public/data/extracts/amsterdam/own-map-v1/overview.json.gz', import.meta.url), data = decodeOverview(JSON.parse(zlib.gunzipSync(fs.readFileSync(file)).toString()));
  const before = new WaterIndex(data.water), after = new WaterIndex(data.water, data.underBridges);
  assert.equal(before.isWater(4.8858, 52.3446), false);
  for (let lat = 52.3443; lat < 52.3451; lat += 0.00002) assert.ok(after.isWater(4.8858, lat), `dry at ${lat.toFixed(5)}`);
});
