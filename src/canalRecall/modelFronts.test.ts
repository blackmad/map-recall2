// Lane shop-interiors-20261211 (modelFronts.ts, `?modelFronts=1`). Regression: note c7d09365 ("why no logo/name (giant)"),
// Giant, Overtoom 197 (pand 0363100012236683): the bespoke model overtoom-197 covers the pand, so the template front
// never drew. The board's foot (3.74 m) is model-fronts.json's, from the model's ground-storey openings.
import { SANS_PAGE } from './retailLogos.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildChunk } from './threeBuildingMesh.js';
import { MODEL_FRONT_SUFFIX, modelFrontBase, modelFrontOf, setModelFronts } from './modelFronts.js';
import { RETAIL_TEMPLATES } from './retailTemplates.js';

const g = globalThis as { __canalRecallModelFronts?: boolean };
const origin = { lng: 4.8702, lat: 52.3612 }, kx = 111320 * Math.cos(origin.lat * Math.PI / 180);
const ll = (x: number, y: number): [number, number] => [origin.lng + x / kx, origin.lat + y / 110540];
const ring = [ll(0, 0), ll(12, 0), ll(12, 14), ll(0, 14), ll(0, 0)];
const FOOT = 3.74;
const giant = { id: 'NL.IMBAG.Pand.0363100012236683', polygons: [[ring]], heightM: 16, minHeightM: 0, style: 'c19', wallHex: '#6b4a3a', plainLayer: 1,
  lid: { hex: '#555555', flatLayer: 2 }, retailFront: { template: 'bike', at: ll(6, -0.3), word: 'GIANT', letters: 200, modelFront: FOOT } } as unknown as Parameters<typeof buildChunk>[0][number];
const streets = Float32Array.from([-20, -6, 40, -6]);
const walls = (on: boolean) => { g.__canalRecallModelFronts = on; try { return buildChunk([giant], origin, 'walls', streets); } finally { delete g.__canalRecallModelFronts; } };

test('the table: a pand id with or without the BAG prefix; the board range suffix', () => {
  setModelFronts({ version: 1, generated: '2026-12-12', pands: { '0363100012236683': [FOOT, 'overtoom-197'] } });
  assert.equal(modelFrontOf('NL.IMBAG.Pand.0363100012236683'), FOOT);
  assert.equal(modelFrontOf('0363100012162951'), undefined);
  setModelFronts(null);
  assert.equal(modelFrontOf('NL.IMBAG.Pand.0363100012236683'), undefined);
  assert.equal(modelFrontBase(`x${MODEL_FRONT_SUFFIX}`), 'x');
  assert.ok((RETAIL_TEMPLATES as readonly string[]).includes('bike'));
});

test('Giant (note c7d09365): the board alone, at the model\'s ground-storey top, in its own range; off is unchanged', () => {
  const off = walls(false), again = walls(false), on = walls(true);
  assert.deepEqual(Array.from(off.positions), Array.from(again.positions));
  assert.ok(!off.ranges.some(r => r.id.endsWith(MODEL_FRONT_SUFFIX)), 'no board range with the flag off');
  const r = on.ranges.find(x => x.id === giant.id + MODEL_FRONT_SUFFIX);
  assert.ok(r && r.count > 0, 'a board range with the flag on');
  // The prism's own range is as before: the board is extra.
  const base = (c: typeof on) => c.ranges.find(x => x.id === giant.id)!;
  assert.equal(base(on).count, base(off).count);
  // The board's foot at the model's opening heads, its name lettered (letter layer 200 within the range).
  let zMin = Infinity, zMax = -Infinity, lettered = 0;
  for (let i = r!.start; i < r!.start + r!.count; i++) {
    const z = on.positions[i * 3 + 2];
    zMin = Math.min(zMin, z); zMax = Math.max(zMax, z);
    if (on.layers[i] === 200 + SANS_PAGE) lettered++;
  }
  assert.ok(Math.abs(zMin - FOOT) < 0.2, `board foot ${zMin.toFixed(2)} m`);
  assert.ok(zMax < FOOT + 1.1, `board top ${zMax.toFixed(2)} m`);
  assert.ok(lettered >= 6 * 5, `${lettered} letter vertices (GIANT)`);
});
