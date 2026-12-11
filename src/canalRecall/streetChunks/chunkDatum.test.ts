import assert from 'node:assert/strict';
import test from 'node:test';
import { lngLatToRd, NSGI_ALIGNMENT_M } from '../facade/rdNew.ts';
import { chunkAnchor, chunkDatumEnabled, tileDatumAnchor } from './chunkDatum.ts';
import { chunkSpecFor } from '../landmarks/ordinaryChunks.ts';

// chunk-face-bilder-133467-159649 (Bilderdijkstraat 169-171, Mensink), feedback 3b911726.
const ANCHOR: [number, number] = [4.8724975743229635, 52.36709985434747];

test('tileDatumAnchor moves the anchor by the NSGI alignment, 0.183 m east and 0.234 m north', () => {
  const a = lngLatToRd(ANCHOR), b = lngLatToRd(tileDatumAnchor(ANCHOR));
  assert.ok(Math.abs(b.x - a.x - NSGI_ALIGNMENT_M.east) < 0.005, `east ${b.x - a.x}`);
  assert.ok(Math.abs(b.y - a.y - NSGI_ALIGNMENT_M.north) < 0.005, `north ${b.y - a.y}`);
});

test('chunkDatum off: the installed anchor, unchanged; on: the tiles\' datum', () => {
  const g = globalThis as { __canalRecallChunkDatum?: boolean };
  const prev = g.__canalRecallChunkDatum;
  const entry = { id: 'chunk-face-bilder-133467-159649', name: 'face-bilder-133467-159649', modelUrl: 'x.glb', sha256: 's', instance: { anchor: ANCHOR, northOffsetDegrees: 66.9253, mirror: false }, bounds: { min: [-14, 0, -13], max: [10, 17, 1] }, height: 17.367, suppress: [], replaces: [], footprint: { type: 'MultiPolygon', coordinates: [] }, pands: [] } as never;
  try {
    g.__canalRecallChunkDatum = false;
    assert.deepEqual(chunkAnchor(ANCHOR), ANCHOR);
    const off = chunkSpecFor(entry) as unknown as { surveyed: { anchor: number[] }; footprint: { centre: number[] } };
    assert.deepEqual(off.surveyed.anchor, ANCHOR);
    g.__canalRecallChunkDatum = true;
    const on = chunkSpecFor(entry) as unknown as { surveyed: { anchor: number[] }; footprint: { centre: number[] } };
    assert.deepEqual(on.surveyed.anchor, tileDatumAnchor(ANCHOR));
    assert.deepEqual(on.footprint.centre, tileDatumAnchor(ANCHOR));
  } finally { g.__canalRecallChunkDatum = prev; }
  assert.equal(chunkDatumEnabled('?engine=own&chunkDatum=1', null), true);
  assert.equal(chunkDatumEnabled(null, '1'), true);
  assert.equal(chunkDatumEnabled(null, null), true, 'default on');
  assert.equal(chunkDatumEnabled('?chunkDatum=0', '1'), false);
});

// Named regression (lane bare-walls, datum follow-up): Kinkerstraat 112-116. The face's facts BAG rings, moved by the
// alignment the chunk anchor gets, land on the same pands as the building tiles draw them (procedural neighbours).
test('kinker-112-116: facts rings + NSGI alignment meet the tile rings within 6 cm (before: ~0.29 m)', async () => {
  const fs = await import('node:fs'), zlib = await import('node:zlib');
  const dir = 'scripts/block-face/faces/kinker-112-116/pands';
  type F = { properties: { id: string }; geometry: { type: string; coordinates: number[][][] | number[][][][] } };
  const tile = ['8413/5384', '8413/5385', '8412/5384', '8412/5385'].flatMap(t => { const f = `public/data/extracts/amsterdam/building-tiles/14/${t}.geojson.gz`; return fs.existsSync(f) ? JSON.parse(zlib.gunzipSync(fs.readFileSync(f)).toString()).features as F[] : []; });
  const before: number[] = [], after: number[] = [];
  for (const pand of fs.readdirSync(dir)) {
    const ft = tile.find(f => String(f.properties.id).endsWith(pand));
    if (!ft) continue;
    const ring = (ft.geometry.type === 'Polygon' ? ft.geometry.coordinates[0] : (ft.geometry.coordinates as number[][][][])[0][0]) as number[][];
    const tileRd = ring.map(p => { const q = lngLatToRd([p[0], p[1]]); return [q.x, q.y]; });
    const bag = JSON.parse(fs.readFileSync(`${dir}/${pand}/facts.json`, 'utf8')).bagFootprintRD[0] as number[][];
    for (const p of bag) {
      const near = (dx: number, dy: number) => Math.min(...tileRd.map(q => Math.hypot(q[0] - p[0] - dx, q[1] - p[1] - dy)));
      before.push(near(0, 0)); after.push(near(NSGI_ALIGNMENT_M.east, NSGI_ALIGNMENT_M.north));
    }
  }
  const med = (a: number[]) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
  assert.ok(before.length >= 6, `${before.length} vertices matched`);
  assert.ok(med(before) > 0.2, `before ${med(before)}`);
  assert.ok(med(after) < 0.06, `after ${med(after)}`);
});

test('modelDatum: off by default; on moves a surveyed landmark anchor, never a street chunk (chunkAnchor does)', async () => {
  const { surveyedAnchor, modelDatumEnabled } = await import('./chunkDatum.ts');
  const g = globalThis as { __canalRecallModelDatum?: boolean };
  const prev = g.__canalRecallModelDatum;
  try {
    g.__canalRecallModelDatum = false;
    assert.deepEqual(surveyedAnchor(ANCHOR, false), ANCHOR);
    g.__canalRecallModelDatum = true;
    assert.deepEqual(surveyedAnchor(ANCHOR, false), tileDatumAnchor(ANCHOR));
    assert.deepEqual(surveyedAnchor(ANCHOR, true), ANCHOR, 'a chunk is not moved twice');
  } finally { g.__canalRecallModelDatum = prev; }
  assert.equal(modelDatumEnabled(null, null), false);
  assert.equal(modelDatumEnabled('?modelDatum=1', null), true);
});
