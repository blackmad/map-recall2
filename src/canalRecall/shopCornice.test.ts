// Run: node --import tsx --test src/canalRecall/shopCornice.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { corniceOverShopBoard, shopBoardCapTop, shopCorniceRuleOn } from './shopCornice';
import { FRONT } from './retailFront';
import { buildChunk } from './threeBuildingMesh';

test('the board cap matches retailFront FRONT; the rule bites only near the board', () => {
  assert.ok(Math.abs(shopBoardCapTop(0, 3.2) - (3.2 - FRONT.fasciaGapM + FRONT.capM)) < 1e-9);
  assert.equal(corniceOverShopBoard(3.12, 0, 3.2), true, 'souvenir kiosk 3.12 m: the strip hangs to 2.85 m, over a board capped at 3.16 m');
  assert.equal(corniceOverShopBoard(5.18, 0, 3.2), false, 'museum shop 5.18 m: the strip ends at 4.91 m');
  assert.equal(shopCorniceRuleOn('?shopCornice=0'), false);
  assert.equal(shopCorniceRuleOn(''), true);
});

// Named regression (feedback 78e22104, souvenir kiosk on Paulus Potterstraat, pand 0363100012149861, 3.12 m): a
// one-storey lidded shop draws no projecting cornice in front of its board; a taller one keeps it.
test('a one-storey kiosk with a shop front draws no cornice strip over its board', () => {
  const origin = { lng: 4.88, lat: 52.359 }, kx = 111320 * Math.cos(origin.lat * Math.PI / 180);
  const pt = (x: number, y: number): [number, number] => [origin.lng + x / kx, origin.lat + y / 110540];
  const kiosk = (heightM: number, front: boolean) => ({
    id: 'k', polygons: [[[pt(0, 0), pt(0, 3), pt(6, 3), pt(6, 0), pt(0, 0)]]], heightM, minHeightM: 0, style: 'c19', wallHex: '#d8d8d4', plainLayer: 1,
    lid: { hex: '#555555', flatLayer: 2 },
    ...(front ? { retailFront: { template: 'souvenir', at: pt(3, 0.3), word: 'SOUVENIRS' } } : {}),
  }) as unknown as Parameters<typeof buildChunk>[0][number];
  const streets = Float32Array.from([-20, -3, 30, -3]);
  // The cornice strip: triangles sloping outward (normal with an up component and a horizontal one) near the top.
  const sloped = (c: ReturnType<typeof buildChunk>, lo: number, hi: number) => {
    let n = 0;
    for (let i = 0; i < c.indices.length; i += 3) {
      const p = [0, 1, 2].map(k => { const v = c.indices[i + k]; return [c.positions[v * 3], c.positions[v * 3 + 1], c.positions[v * 3 + 2]]; });
      const zs = p.map(q => q[2]);
      if (Math.min(...zs) < lo || Math.max(...zs) > hi) continue;
      const dz = Math.max(...zs) - Math.min(...zs);
      if (Math.abs(dz - 0.22) < 1e-3) n++;
    }
    return n;
  };
  const low = buildChunk([kiosk(3.12, true)], origin, 'walls', streets);
  assert.equal(sloped(low, 2.8, 3.1), 0, 'no strip in front of the board');
  const bare = buildChunk([kiosk(3.12, false)], origin, 'walls', streets);
  assert.ok(sloped(bare, 2.8, 3.1) > 0, 'without a shop the kiosk keeps its cornice');
  const tall = buildChunk([kiosk(5.18, true)], origin, 'walls', streets);
  assert.ok(sloped(tall, 4.85, 5.2) > 0, 'a 5.18 m shop keeps its cornice, two metres over the board');
  (globalThis as Record<string, unknown>).__canalRecallShopCornice = false;
  try {
    assert.ok(sloped(buildChunk([kiosk(3.12, true)], origin, 'walls', streets), 2.8, 3.1) > 0, '?shopCornice=0 draws it as before');
  } finally { delete (globalThis as Record<string, unknown>).__canalRecallShopCornice; }
});

// Named regression (feedback 78e22104, the same kiosk as built: modern style, pand 0363100012149861): its white fascia
// (facadeOrnaments 'white-fascia', 2.70-3.12 m, 0.22 m proud) stood in front of the board and hid the top of SOUVENIRS.
test('a modern one-storey shop draws no white fascia over its board; a taller one and the off-switch keep it', () => {
  const origin = { lng: 4.88, lat: 52.359 }, kx = 111320 * Math.cos(origin.lat * Math.PI / 180);
  const pt = (x: number, y: number): [number, number] => [origin.lng + x / kx, origin.lat + y / 110540];
  const kiosk = (heightM: number) => ({
    id: 'NL.IMBAG.Pand.0363100012149861', polygons: [[[pt(0, 0), pt(0, 3), pt(6, 3), pt(6, 0), pt(0, 0)]]], heightM, minHeightM: 0, extras: true, style: 'modern', wallHex: '#7f898f', plainLayer: 1,
    lid: { hex: '#555555', flatLayer: 2 }, groundFloorHeightM: 3.2,
    retailFront: { template: 'souvenir', at: pt(3, 0.3), word: 'SOUVENIRS' },
  }) as unknown as Parameters<typeof buildChunk>[0][number];
  const streets = Float32Array.from([-20, -3, 30, -3]);
  // Triangles spanning exactly the fascia's 0.42 m under the wall top (its side faces).
  const fascia = (c: ReturnType<typeof buildChunk>, top: number) => {
    let n = 0;
    for (let i = 0; i < c.indices.length; i += 3) {
      const zs = [0, 1, 2].map(k => c.positions[c.indices[i + k] * 3 + 2]);
      if (Math.abs(Math.min(...zs) - (top - 0.42)) < 1e-3 && Math.abs(Math.max(...zs) - top) < 1e-3) n++;
    }
    return n;
  };
  const tall = buildChunk([kiosk(5.18)], origin, 'extras', streets);
  assert.ok(fascia(tall, 5.18) > 0, 'the same pand at 5.18 m rolls and keeps its fascia, two metres over the board');
  assert.equal(fascia(buildChunk([kiosk(3.12)], origin, 'extras', streets), 3.12), 0, 'no fascia in front of the board');
  (globalThis as Record<string, unknown>).__canalRecallShopCornice = false;
  try {
    assert.ok(fascia(buildChunk([kiosk(3.12)], origin, 'extras', streets), 3.12) > 0, '?shopCornice=0 draws it as before');
  } finally { delete (globalThis as Record<string, unknown>).__canalRecallShopCornice; }
});
