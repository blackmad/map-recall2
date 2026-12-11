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
  assert.equal(chunkDatumEnabled(null, null), false);
});
