// roomLayout.ts: a room list carries its stores' row neighbours (layout only), and they draw nothing in a room chunk.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TouchIndex, layoutOnly, LAYOUT_RINGS } from './roomLayout.js';
import { STREET_REACH_M } from './streetFronts.js';
import { ROOM_LAYOUT_ONLY, type Feature } from './threeBuildingFeatures.js';

const box = (id: string, x0: number, x1: number): Feature => ({ type: 'Feature', properties: { id }, geometry: { type: 'Polygon', coordinates: [[[x0, 52.38], [x1, 52.38], [x1, 52.3801], [x0, 52.3801], [x0, 52.38]]] } });

test('row neighbours: touching footprints out to LAYOUT_RINGS rings, the stores left out', () => {
  // A row of eight houses 6 m wide (about 0.0000885 deg), touching end to end; the store is the fourth.
  const w = 0.0000885, row = Array.from({ length: 8 }, (_, i) => box(`h${i}`, 4.88 + i * w, 4.88 + (i + 1) * w));
  const far = box('far', 4.9, 4.9001);
  const index = new TouchIndex([...row, far]);
  const around = index.around([row[3]]).map(f => String(f.properties.id)).sort();
  assert.equal(LAYOUT_RINGS, 3);
  assert.deepEqual(around, ['h0', 'h1', 'h2', 'h4', 'h5', 'h6']);
  assert.ok(!around.includes('far'));
});

test('facing set (note 536f9c62, AH Karel du Jardinstraat): the buildings a street ray could meet, touching or not', () => {
  // The store 6 m wide; a block across a courtyard 20 m east (no shared vertex) and one 45 m east.
  const m = 1 / (111_320 * Math.cos(52.38 * Math.PI / 180));
  const store = box('store', 4.88, 4.88 + 6 * m), across = box('across', 4.88 + 26 * m, 4.88 + 36 * m), far = box('far', 4.88 + 51 * m, 4.88 + 60 * m);
  const index = new TouchIndex([store, across, far]);
  assert.deepEqual(index.around([store]), [], 'not touching');
  assert.equal(STREET_REACH_M, 32);
  assert.deepEqual(index.within([store], STREET_REACH_M).map(f => f.properties.id), ['across']);
});

test('a layout-only copy is marked once and keeps its identity', () => {
  const f = box('a', 4.88, 4.8801), m = layoutOnly(f);
  assert.equal(m.properties[ROOM_LAYOUT_ONLY], true);
  assert.equal(f.properties[ROOM_LAYOUT_ONLY], undefined);
  assert.equal(layoutOnly(f), m);
});

test('a layout-only building draws nothing and owns no range in a rooms or cell-rooms chunk', async () => {
  const { buildChunk } = await import('./threeBuildingMesh.js');
  const { hema, hemaStreets, origin, withFlags } = await import('./shopGlassFixtures.js');
  for (const mode of ['rooms', 'cellRooms'] as const) {
    const on = withFlags({ shopCellRooms: true, shop3dInteriors: true }, () => buildChunk([hema], origin, mode, hemaStreets, [], [], {}));
    assert.ok(on.ranges.some(r => r.id === hema.id && r.count > 0), `${mode}: HEMA draws its rooms`);
    const off = withFlags({ shopCellRooms: true, shop3dInteriors: true }, () => buildChunk([hema], origin, mode, hemaStreets, [], [], { layoutOnly: new Set([hema.id]) }));
    assert.ok(!off.ranges.some(r => r.id === hema.id), `${mode}: layout only, no range`);
    assert.equal(off.indices.length, 0, `${mode}: nothing drawn`);
  }
});
