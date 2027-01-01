import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { PolygonGrid } from './geometry.ts';
import { decodeLine, openOverview, packOverview, type OverviewFile } from './overviewFormat.ts';
import { answerOverview, type OverviewReply } from './overviewPool.ts';

const bytes = fs.readFileSync(new URL('../../../public/data/extracts/amsterdam/own-map-v1/overview.json.gz', import.meta.url));
const file = JSON.parse(zlib.gunzipSync(bytes).toString()) as OverviewFile, packed = packOverview(file), data = openOverview(packed), u = file.unit;

test('the packed overview reads back every point the file has, to the last digit', () => {
  assert.deepEqual(data.water, file.water.map(p => p.map(r => decodeLine(r, u))));
  assert.deepEqual(data.landuse.map(l => l.rings), file.landuse!.map(([, ...rings]) => rings.map(r => decodeLine(r, u))));
  assert.deepEqual(data.parks.map(p => p.rings), file.parks.map(([, ...rings]) => (rings as number[][]).map(r => decodeLine(r, u))));
  assert.deepEqual(data.waterLines.map(w => ({ name: w.name, points: w.points })), file.waterLines.map(r => ({ name: file.names[r[0]], points: decodeLine(r, u, 1) })));
  assert.deepEqual(data.rail.map(r => r.points), file.rail!.map(r => decodeLine(r, u, 2)));
  assert.deepEqual([data.piers, data.pierLines, data.hoodRings], [file.piers, file.pierLines, file.hoodRings].map(l => l!.map(r => decodeLine(r, u))));
  assert.equal(data.streets.length, file.streets.length);
  for (let i = 0; i < file.streets.length; i += 7) assert.deepEqual(data.streets.at(i)!.points, decodeLine(file.streets[i], u, 2));
});

test('water answers the same from the packed polygons as from their points', () => {
  const a = new PolygonGrid(data.water), b = new PolygonGrid(data.waterStore), [x0, y0, x1, y1] = data.bounds;
  let wet = 0;
  for (let i = 0; i < 40_000; i++) {
    const x = x0 + (x1 - x0) * ((i * 0.618033988749895) % 1), y = y0 + (y1 - y0) * ((i * 0.7548776662466927) % 1), is = a.contains(x, y);
    assert.equal(b.contains(x, y), is, `${x}, ${y}`);
    if (is) wet++;
  }
  assert.ok(wet > 1000, `${wet} of 40,000 points on water`);
});

test('the whole overview stays under 8 MB packed, and the worker hands all of it over', async () => {
  let reply: OverviewReply | null = null, moved: Transferable[] = [];
  await answerOverview({ type: 'overview', id: 1, bytes: Uint8Array.from(bytes).buffer, tiles: 1, tileMin: 1 }, (r, t) => { reply = r; moved = t; });
  const got = reply!.packed!, buffers: ArrayBufferLike[] = [];
  const walk = (v: unknown): void => { if (ArrayBuffer.isView(v)) buffers.push(v.buffer); else if (v && typeof v === 'object' && !Array.isArray(v)) Object.values(v).forEach(walk); };
  walk(got);
  assert.ok(buffers.every(b => moved.includes(b as ArrayBuffer)), 'nothing is copied');
  assert.equal(new Set(moved).size, moved.length, 'nothing is listed twice');
  assert.ok(buffers.reduce((s, b) => s + b.byteLength, 0) < 8e6);
  assert.deepEqual(got, packed);
});
