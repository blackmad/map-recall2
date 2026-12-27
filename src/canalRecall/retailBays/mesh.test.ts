// Live retail in custom buildings (`?retailBays=1`): a covered pand's open bay takes the live front into `<id>:bay`.
// Named regression pattern after modelFronts.test.ts (Giant, Overtoom 197).
import { SANS_PAGE } from '../retailLogos.js';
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
    if (on.layers[i] === 200 + SANS_PAGE) lettered++;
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

test('Bos en Lommerplein 2: Albert Heijn beside the KFC that is the pand\'s row keeps its own front, though it has no word', () => {
  g.__canalRecallRetailBays = true;
  try {
    const u = (x0: number, x1: number, template: string, word?: string) => ({ template, s: [...ll(x0, -0.1), ...ll(x1, -0.1)] as [number, number, number, number], ...(word ? { word } : {}) });
    const pieces = bayFronts([bay], { template: 'fastFood', at: ll(2, -0.2), word: 'KFC', units: [u(1, 5, 'fastFood', 'KFC'), u(5, 11, 'ah')] }, origin);
    assert.deepEqual(pieces.map(p => p.front.template), ['fastFood', 'ah']);
    // A successor's row names none of the old units: the wordless one is still the pand's own shop.
    const after = bayFronts([bay], { template: 'cafe', at: ll(2, -0.2), word: 'NEW', units: [u(1, 5, 'ah'), u(5, 11, 'bike', 'GIANT')] }, origin);
    assert.deepEqual(after.map(p => p.front.template), ['cafe', 'bike']);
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
    for (let i = r.start; i < r.start + r.count; i++) if (c.layers[i] === 200 + SANS_PAGE) lettered++;
    assert.ok(lettered > 0, 'TOVERSCHAAR is lettered');
    const [p] = bayFronts([narrow], { template: 'tailor', at: ll(2.7, -0.3), word: 'TOVERSCHAAR' }, origin);
    assert.equal(p.front.meet, 'both');
  } finally { delete g.__canalRecallRetailBays; }
});

// Oude Hoogstraat 6 (0.87 m sill) and Baarsjesweg 310-312 (1.0 m sill), in-game frames 2026-12-18: a bay standing a metre
// off the pavement drew its front from the sill in a 2.0 m storey: the door head clamped to a 2.8 m storey ran past the
// board, the board stood over the lintel and a door hung a metre over the pavement. Now the front stands on its sill.
test('raised bay (Baarsjesweg 310-312, 1.0 m sill): the front stands on its sill, under its lintel, no door; low bays unchanged', () => {
  const raised: RetailBay = { ...bay, y0: 1.0, y1: 3.0 };
  g.__canalRecallRetailBays = true;
  try {
    const [p] = bayFronts([raised], { template: 'clothes', at: ll(6, -0.3), word: 'X' }, origin);
    assert.equal(p.y0, 0, 'drawn from the pavement');
    assert.equal(p.groundM, 3.0, 'the whole storey to the lintel');
    assert.equal(p.front.sillM, 1.0, 'on the bay floor');
    const low = bayFronts([{ ...bay, y0: 0.6, y1: 3.0 }], { template: 'clothes', at: ll(6, -0.3), word: 'X' }, origin)[0];
    assert.equal(low.y0, 0.6); assert.ok(Math.abs(low.groundM - 2.4) < 1e-9); assert.equal(low.front.sillM, undefined, 'a 0.6 m bay is not raised');
    const c = buildChunk([{ ...pand(false), retailBays: [raised], retailFront: { template: 'bike', at: ll(6, -0.3), word: 'GIANT', letters: 200 } } as unknown as Parameters<typeof buildChunk>[0][number]], origin, 'walls', streets);
    const r = c.ranges.find(x => x.id.endsWith(RETAIL_BAY_SUFFIX))!;
    assert.ok(r && r.count > 0);
    let inWallLow = 0, zMax = -Infinity, roomFloor = Infinity, lettered = 0;
    for (let i = r.start; i < r.start + r.count; i++) {
      const x = c.positions[i * 3], y = c.positions[i * 3 + 1], z = c.positions[i * 3 + 2];
      if (c.layers[i] === 200 + SANS_PAGE) lettered++;
      if (x < 1 || x > 11) continue;
      // The front's plane and what stands in the void (posts and riser 0.1 m proud of the inset front at most).
      if (y > -0.1 && z < 1.0 - 1e-3) inWallLow++;
      if (y > 0.2) roomFloor = Math.min(roomFloor, z);
      if (y > -0.1) zMax = Math.max(zMax, z);
    }
    assert.equal(inWallLow, 0, 'nothing of the front or room under the sill inside the wall (no door, riser and posts from the sill)');
    assert.ok(Math.abs(roomFloor - 1.0) < 1e-3, `the room's floor at the bay floor (${roomFloor.toFixed(3)})`);
    assert.ok(zMax <= 3.0 + 1e-3, `the front under its lintel (${zMax.toFixed(3)})`);
    assert.ok(lettered > 0, 'the board is lettered');
  } finally { delete g.__canalRecallRetailBays; }
});

test('pavementM: a bay on a street above the model\'s zero stands on that pavement, not on a 1.5 m sill (Waterlooplein 131, Jodenbreestraat side)', () => {
  const front = { template: 'clothes', at: ll(6, -0.3), word: 'X' } as const;
  const [level] = bayFronts([{ ...bay, y0: 1.56, y1: 3.98, pavementM: 1.5 }], front, origin);
  assert.equal(level.y0, 1.56); assert.equal(level.front.sillM, undefined, 'a 6 cm step is no sill');
  const [sill] = bayFronts([{ ...bay, y0: 2.5, y1: 4.5, pavementM: 1.5 }], front, origin);
  assert.equal(sill.y0, 1.5); assert.ok(Math.abs(Number(sill.front.sillM) - 1) < 1e-9, 'the sill counts from the pavement');
});

test('a front on its window sill: its pots stand on the pavement, not at the window (note 7246f9af, Oudezijds Voorburgwal)', async () => {
  const front = { template: 'clothes', at: ll(6, -0.3), word: 'X' } as const, drop = (b: Partial<RetailBay>) => bayFronts([{ ...bay, ...b }], front, origin)[0].front.paveDropM;
  assert.ok(Math.abs(Number(drop({ y0: 0.6, y1: 3 })) - 0.6) < 1e-9); assert.ok(Math.abs(Number(drop({ y0: 1.9, y1: 4.4, pavementM: 1.5 })) - 0.4) < 1e-9);
  assert.ok(Math.abs(Number(drop({ y0: 0.72, y1: 2.8, pavedM: 0.29 })) - 0.43) < 1e-9, 'the street climbs to the bridge'); assert.ok(Math.abs(Number(drop({ y0: 0, pavedM: 0.5 })) + 0.5) < 1e-9, 'a street over the floor lifts them');
  assert.equal(drop({ y0: 0 }), undefined); assert.equal(drop({ y0: 1, y1: 3 }), undefined, 'a raised bay is drawn from the pavement already');
  const { retailFrontTris } = await import('../retailFront.js'), { propPavementLift } = await import('../shopPropGround.js'), e = { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: -1 };
  let stood = 0;
  for (const template of ['cafe', 'clothes', 'florist', 'greengrocer', 'bike', 'souvenir'] as const) for (const paveDropM of [0, 0.5]) {
    const low = Math.min(...retailFrontTris({ template, seed: 'x', paveDropM }, e, 0, 6, 0.5, 2.6).flatMap(t => t.p).filter(q => q[1] < -0.2).map(q => q[2]));
    if (low < 0.5 - paveDropM + 0.3) { stood++; assert.ok(Math.abs(low - (0.5 - paveDropM + propPavementLift())) < 0.05, `${template}: ${low}`); }
  }
  assert.ok(stood >= 6, `${stood} fronts with things before them`);
});

test('a raised front: no street door; without a sill the front is byte-identical', async () => {
  const { retailDoor, retailFrontTris } = await import('../retailFront.js');
  assert.ok(retailDoor({ template: 'clothes', seed: 'x' }, 0, 4));
  assert.equal(retailDoor({ template: 'clothes', seed: 'x', sillM: 0.87 }, 0, 4), null);
  const e = { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: -1 };
  const a = retailFrontTris({ template: 'clothes', seed: 'x' }, e, 0, 4, 0.35, 2.65), b = retailFrontTris({ template: 'clothes', seed: 'x', sillM: 0 }, e, 0, 4, 0.35, 2.65);
  assert.deepEqual(a, b);
  // Oude Hoogstraat 6: glass head under its own board.
  const raised = retailFrontTris({ template: 'clothes', seed: 'x', sillM: 0.87 }, e, 0, 4, 0, 2.99);
  assert.ok(raised.every(t => t.p.every(q => q[2] >= 0.87 - 1e-9 || q[1] < -0.3)), 'nothing on the front line under the sill');
});

test("Oude Hoogstraat 6's 1.18 m sign bay: a bay under the template's 1.2 m still draws its front, not a bare void", () => {
  const narrow: RetailBay = { ...bay, a: ll(5, 0), b: ll(6.18, 0), y0: 0.87, y1: 2.99 };
  const shop = { ...pand(false), retailBays: [narrow], retailFront: { template: 'boutique', at: ll(5.6, -0.3), word: 'X', letters: 200 } } as unknown as Parameters<typeof buildChunk>[0][number];
  g.__canalRecallRetailBays = true;
  try {
    const c = buildChunk([shop], origin, 'walls', streets);
    const r = c.ranges.find(x => x.id.endsWith(RETAIL_BAY_SUFFIX));
    assert.ok(r && r.count > 0, 'drawn');
    let low = 0;
    // The front's plane and the void behind it (the pavement planter stands 0.08 m out and lower).
    for (let i = r!.start; i < r!.start + r!.count; i++) if (c.positions[i * 3 + 1] > -0.07 && c.positions[i * 3 + 2] < 0.87 - 1e-3) low++;
    assert.equal(low, 0, 'on its sill');
    const [p] = bayFronts([narrow], { template: 'boutique', at: ll(5.6, -0.3) }, origin);
    assert.equal(p.front.minSpanM, 0.5);
  } finally { delete g.__canalRecallRetailBays; }
});

test('Kinkerstraat 227 (David 2026-12-21, "phone phone phone"): bays no unit reaches are vacant, a unit owns its whole bay, one sign per business', () => {
  g.__canalRecallRetailBays = true;
  const gt = globalThis as { __canalRecallBayTenants?: boolean };
  try {
    const u = (template: string, x0: number, x1: number, word: string) => ({ template, s: [...ll(x0, -0.1), ...ll(x1, -0.1)] as [number, number, number, number], word });
    // Five 4 m bays: the phone shop's own unit over bays 0-1, a shoe shop's unit inside bay 2, nothing known for 3 and 4.
    const five = [0, 1, 2, 3, 4].map(i => ({ ...bay, a: ll(1 + i * 4.2, 0), b: ll(5 + i * 4.2, 0) }));
    const front = { template: 'phone', at: ll(2, -0.2), units: [u('phone', 1, 9.2, ''), u('shoes', 10, 12.5, 'SCHOEN')] };
    const p = bayFronts(five, front, origin);
    assert.deepEqual(p.map(x => x.front.template), ['phone', 'phone', 'shoes', 'clothes', 'clothes']);
    assert.deepEqual(p.map(x => !!x.front.neutral), [false, false, false, true, true], 'unknown tenants: the vacant front');
    assert.deepEqual(p.map(x => x.front.bayWindow), [undefined, 'w1', undefined, undefined, undefined], 'one sign; the other bay is its window');
    assert.ok(Math.abs(p[2].edge.len - 4) < 0.1, `the shoe shop fills its bay (${p[2].edge.len.toFixed(2)} m)`);
    gt.__canalRecallBayTenants = false;
    const old = bayFronts(five, front, origin);
    assert.deepEqual(old.map(x => x.front.template), ['phone', 'phone', 'phone', 'phone', 'phone'], 'off: the pand\'s one business in every bay, as before');
  } finally { delete g.__canalRecallRetailBays; delete gt.__canalRecallBayTenants; }
});

test('an empty shop beside a named one stays empty: its unit has no word, but it is not the pand\'s own business', () => {
  g.__canalRecallRetailBays = true;
  try {
    const u = (template: string, x0: number, x1: number, word: string) => ({ template, s: [...ll(x0, -0.1), ...ll(x1, -0.1)] as [number, number, number, number], word });
    const two = [0, 1].map(i => ({ ...bay, a: ll(1 + i * 4.2, 0), b: ll(5 + i * 4.2, 0) }));
    const p = bayFronts(two, { template: 'bakery', word: 'BAKKER', at: ll(2, -0.2), units: [u('bakery', 1, 5, 'BAKKER'), u('vacant', 5.2, 9.2, '')] }, origin);
    assert.deepEqual(p.map(x => x.front.template), ['bakery', 'vacant']);
  } finally { delete g.__canalRecallRetailBays; }
});

test('an opening taller than a front is filled to its lintel, and a strip closes the slit under it (Cartier, P.C. Hooftstraat 132)', () => {
  g.__canalRecallRetailBays = true;
  try {
    for (const y1 of [3.6, 5.44, 7.5]) {
      const c = buildChunk([{ ...pand(true), retailBays: [{ ...bay, y0: 0, y1 }] }] as never, origin, 'walls', streets), r = rangeOf(c)!;
      const z = Array.from({ length: r.count }, (_, i) => c.positions[(r.start + i) * 3 + 2]);
      assert.ok(z.some(v => Math.abs(v - (y1 - 0.12)) < 0.02), `y1 ${y1}: the board's top stands under the lintel`);
      assert.ok(Math.max(...z) > y1 + 0.3, `y1 ${y1}: the strip runs up behind it`);
    }
  } finally { delete g.__canalRecallRetailBays; }
});

test('the pavement before a bay is measured on the street side, over its model\'s floor (pavement.ts)', async () => {
  const { pavePublished } = await import('./pavement.js'), k = 1e5, east = { ...bay, a: [0, 0], b: [0, 4 / k], y0: 0.7, model: 'm' } as RetailBay, deck = { ...east, a: [50 / k, 0], b: [50 / k, 4 / k] } as RetailBay, extract = { bays: { p: [east], q: [deck], r: [{ ...east, model: 'loose' }] }, anchors: { m: [-20 / k, 0] as [number, number] } };
  // The street lies east of x = 0, 0.4 m over the yard; past x = 40 a roof deck.
  const found = await pavePublished(extract, { toLocal: (x, y) => [x * k, y * k], ready: async () => {}, ground: x => (x > 40 ? 5 : x > 0 ? 0.4 : 0) });
  assert.deepEqual(found, [0.4]); assert.equal(extract.bays.p[0].pavedM, 0.4); assert.equal(extract.bays.q[0].pavedM, undefined); assert.equal(extract.bays.r[0].pavedM, undefined);
});
