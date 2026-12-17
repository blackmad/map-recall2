// Live retail in custom buildings (`?retailBays=1`): a covered pand's open bay takes the live front into `<id>:bay`.
// Named regression pattern after modelFronts.test.ts (Giant, Overtoom 197).
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildChunk } from '../threeBuildingMesh.js';
import { RETAIL_BAY_SUFFIX, bayFronts, retailBayBase } from './mesh.js';
import type { RetailBay } from './types.js';

const g = globalThis as { __canalRecallRetailBays?: boolean };
const origin = { lng: 4.8702, lat: 52.3612 }, kx = 111320 * Math.cos(origin.lat * Math.PI / 180);
const ll = (x: number, y: number): [number, number] => [origin.lng + x / kx, origin.lat + y / 110540];
const ring = [ll(0, 0), ll(12, 0), ll(12, 14), ll(0, 14), ll(0, 0)];
// The model's bay on the south front (street at y = -6), viewer's left (west) to right, set in from the corners.
const bay: RetailBay = { pandId: '0363100012236683', model: 'test-block', mode: 'open', a: ll(1, 0), b: ll(11, 0), y0: 0.1, y1: 3.6, depthM: 4, paint: '#2e4a3b' };
const pand = (front: boolean) => ({ id: 'NL.IMBAG.Pand.0363100012236683', polygons: [[ring]], heightM: 16, minHeightM: 0, style: 'c19', wallHex: '#6b4a3a', plainLayer: 1,
  lid: { hex: '#555555', flatLayer: 2 }, retailBays: [bay], ...(front ? { retailFront: { template: 'bike', at: ll(6, -0.3), word: 'GIANT', letters: 200 } } : {}) }) as unknown as Parameters<typeof buildChunk>[0][number];
const streets = Float32Array.from([-20, -6, 40, -6]);
const walls = (on: boolean, front = true) => { g.__canalRecallRetailBays = on; try { return buildChunk([pand(front)], origin, 'walls', streets); } finally { delete g.__canalRecallRetailBays; } };
const rangeOf = (c: ReturnType<typeof walls>) => c.ranges.find(x => x.id === `NL.IMBAG.Pand.0363100012236683${RETAIL_BAY_SUFFIX}`);

test('the suffix', () => assert.equal(retailBayBase(`x${RETAIL_BAY_SUFFIX}`), 'x'));

test('off: nothing drawn and byte-identical; on: the live front in its own range, inside the bay', () => {
  const off = walls(false), again = walls(false), on = walls(true);
  assert.deepEqual(Array.from(off.positions), Array.from(again.positions));
  assert.equal(rangeOf(off), undefined);
  const r = rangeOf(on);
  assert.ok(r && r.count > 0, 'a bay range with the flag on');
  const base = (c: typeof on) => c.ranges.find(x => x.id === 'NL.IMBAG.Pand.0363100012236683')!;
  assert.equal(base(on).count, base(off).count, 'the prism is as before');
  let xMin = Infinity, xMax = -Infinity, zMax = -Infinity, lettered = 0;
  for (let i = r!.start; i < r!.start + r!.count; i++) {
    xMin = Math.min(xMin, on.positions[i * 3]); xMax = Math.max(xMax, on.positions[i * 3]); zMax = Math.max(zMax, on.positions[i * 3 + 2]);
    if (on.layers[i] === 200) lettered++;
  }
  assert.ok(xMin > 0.9 && xMax < 11.1 + 0.6, `front within the bay: x ${xMin.toFixed(2)}..${xMax.toFixed(2)}`);
  assert.ok(zMax < 3.6 + 1.2, `front top ${zMax.toFixed(2)} m under the lintel (plus props/awning)`);
  assert.ok(lettered > 0, 'GIANT is lettered');
});

test('no live tenant: the neutral vacant front in the bay paint, never a void', () => {
  const on = walls(true, false);
  const r = rangeOf(on);
  assert.ok(r && r.count > 0);
  g.__canalRecallRetailBays = false;
  const p = bayFronts([bay], undefined, origin);
  assert.equal(p.length, 0, 'flag off in this call');
  g.__canalRecallRetailBays = true;
  try {
    const [v] = bayFronts([bay], undefined, origin);
    assert.equal(v.front.neutral, true);
    assert.equal(v.front.paint, '#2e4a3b');
    assert.equal(v.front.word, undefined);
  } finally { delete g.__canalRecallRetailBays; }
});

test('Ceintuurbaan 95-99 pattern: three units on one pand split across its bays; the sign on the bay nearest the shop', () => {
  g.__canalRecallRetailBays = true;
  try {
    const u = (x0: number, x1: number, word: string) => ({ template: 'cafe', s: [...ll(x0, -0.1), ...ll(x1, -0.1)] as [number, number, number, number], word });
    const pieces = bayFronts([bay], { template: 'cafe', at: ll(2, -0.2), word: 'A', units: [u(1, 4, 'A'), u(4, 8, 'B'), u(8, 11, 'C')] }, origin);
    assert.deepEqual(pieces.map(p => p.front.word), ['A', 'B', 'C']);
    assert.ok(pieces.every(p => p.edge.len > 2.5));
    const two = [{ ...bay, b: ll(5, 0) }, { ...bay, a: ll(7, 0) }];
    const one = bayFronts(two, { template: 'cafe', at: ll(9, -0.2), word: 'TOVERSCHAAR' }, origin);
    assert.deepEqual(one.map(p => p.front.word), [undefined, 'TOVERSCHAAR']);
  } finally { delete g.__canalRecallRetailBays; }
});

test('Ceintuurbaan 99 (Toverschaar): an 11-letter name fits a 3.4 m bay, since a bay front fills its bay end to end', () => {
  const narrow: RetailBay = { ...bay, a: ll(1, 0), b: ll(4.4, 0), y0: 0, y1: 3.32 };
  const tailor = { ...pand(false), retailBays: [narrow], retailFront: { template: 'tailor', at: ll(2.7, -0.3), word: 'TOVERSCHAAR', letters: 200 } } as unknown as Parameters<typeof buildChunk>[0][number];
  g.__canalRecallRetailBays = true;
  try {
    const c = buildChunk([tailor], origin, 'walls', streets);
    const r = c.ranges.find(x => x.id.endsWith(RETAIL_BAY_SUFFIX))!;
    let lettered = 0;
    for (let i = r.start; i < r.start + r.count; i++) if (c.layers[i] === 200) lettered++;
    assert.ok(lettered > 0, 'TOVERSCHAAR is lettered');
    const [p] = bayFronts([narrow], { template: 'tailor', at: ll(2.7, -0.3), word: 'TOVERSCHAAR' }, origin);
    assert.equal(p.front.meet, 'both');
  } finally { delete g.__canalRecallRetailBays; }
});
