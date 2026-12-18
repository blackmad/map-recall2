// Named regression, feedback b38d7589 (David 2026-12-18, Europaboulevard at the nhow RAI hotel, 4.8917 52.3389: "this
// building has some issues", then "it looks like I can see the sky through it"): the hotel's stacked blocks are OSM
// building parts with min_height 38.5-88 m (w806837638, w806837637, w806860369, w806837636). A part starting in the air
// had walls and a lid but no floor, so looking up past a cantilever showed the sky through the open bottom.
// Run: node --import tsx --test src/canalRecall/partUnderside.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildChunk, type MeshBuilding } from './threeBuildingMesh';

const origin = { lng: 4.89, lat: 52.34 }, kx = 111320 * Math.cos(origin.lat * Math.PI / 180);
const pt = (x: number, y: number): [number, number] => [origin.lng + x / kx, origin.lat + y / 110540];
const part = (id: string, minHeightM: number, heightM: number) => ({
  id, polygons: [[[[-10, -8], [10, -8], [10, 8], [-10, 8], [-10, -8]].map(([x, y]) => pt(x, y))]], heightM, minHeightM,
  style: 'tower', wallHex: '#d2c9bc', plainLayer: 1, bare: true, lid: { hex: '#888888', flatLayer: 2 },
}) as unknown as MeshBuilding;
const g = globalThis as unknown as Record<string, boolean | undefined>;
/** Triangles in the chunk lying flat at height z, split by facing (up / down, from the winding). */
const flatAt = (ch: ReturnType<typeof buildChunk>, z: number) => {
  let up = 0, down = 0;
  for (let i = 0; i < ch.indices.length; i += 3) {
    const p = [0, 1, 2].map(k => Array.from(ch.positions.slice(ch.indices[i + k] * 3, ch.indices[i + k] * 3 + 3)));
    if (!p.every(q => Math.abs(q[2] - z) < 1e-3)) continue;
    const nz = (p[1][0] - p[0][0]) * (p[2][1] - p[0][1]) - (p[1][1] - p[0][1]) * (p[2][0] - p[0][0]);
    if (nz > 0) up++; else if (nz < 0) down++;
  }
  return { up, down };
};

test('a part starting in the air is closed below, facing down (nhow RAI, feedback b38d7589)', () => {
  const ch = buildChunk([part('w806837638', 38.5, 59.5)], origin, 'walls');
  const base = flatAt(ch, 38.5);
  assert.ok(base.down >= 2, `underside triangles facing down at 38.5 m (${base.down})`);
  assert.equal(base.up, 0, 'nothing faces up into the part');
  assert.ok(flatAt(ch, 59.5).up >= 2, 'the lid still faces up');
  assert.ok((ch.kinds?.underside ?? 0) >= 2);
});

test('a part on the ground, or one on a low step, gets no underside; the switch turns it off', () => {
  assert.equal(flatAt(buildChunk([part('ground', 0, 20)], origin, 'walls'), 0).down, 0);
  assert.equal(flatAt(buildChunk([part('step', 0.5, 20)], origin, 'walls'), 0.5).down, 0);
  g.__canalRecallPartUndersides = false;
  try { assert.equal(flatAt(buildChunk([part('off', 38.5, 59.5)], origin, 'walls'), 38.5).down, 0); }
  finally { delete g.__canalRecallPartUndersides; }
});

test('a part standing on a lower part\'s flat roof draws no underside there; the overhang keeps its own', () => {
  const ring = (x0: number, y0: number, x1: number, y1: number) => [[[[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]].map(([x, y]) => pt(x, y))]];
  const podium = { ...part('podium', 0, 20), polygons: ring(-10, -8, 10, 8) } as unknown as MeshBuilding;
  const tower = { ...part('tower', 20, 90), polygons: ring(-5, -4, 5, 4) } as unknown as MeshBuilding;
  assert.equal(flatAt(buildChunk([podium, tower], origin, 'walls'), 20).down, 0, 'the tower on the podium: no hidden floor');
  // Half the tower overhangs the podium's edge: that half is closed below.
  const over = { ...part('over', 20, 90), polygons: ring(5, -4, 15, 4) } as unknown as MeshBuilding;
  const ch = buildChunk([podium, over], origin, 'walls');
  let down = 0;
  for (let i = 0; i < ch.indices.length; i += 3) {
    const p = [0, 1, 2].map(k => Array.from(ch.positions.slice(ch.indices[i + k] * 3, ch.indices[i + k] * 3 + 3)));
    if (!p.every(q => Math.abs(q[2] - 20) < 1e-3)) continue;
    const nz = (p[1][0] - p[0][0]) * (p[2][1] - p[0][1]) - (p[1][1] - p[0][1]) * (p[2][0] - p[0][0]);
    if (nz < 0) { down++; assert.ok(p.every(q => q[0] > 10 - 0.05), 'only the overhang beyond x = 10 m'); }
  }
  assert.ok(down >= 2, `the overhang is closed (${down})`);
});
