// Live retail in custom buildings (`?retailBays=1`): the contract's pure pieces.
import test from 'node:test';
import assert from 'node:assert/strict';
import { alongBay, bayEdge, bayLengthM, bayProblems, baysOf, clipUnitToBay, isProtectedName, modelVerdict, openBaysOf, retailBaysOn, setRetailBays, type RetailBay, type RetailBaysAllowList } from './index.js';
import { bayFit, slipped, withoutPosts } from './fit.js';
import { MODEL_M_PER_DEG } from './frame.js';

const origin = { lng: 4.87, lat: 52.36 }, kx = 111_320 * Math.cos(origin.lat * Math.PI / 180);
const ll = (x: number, y: number): [number, number] => [origin.lng + x / kx, origin.lat + y / 110_540];
// A south-facing front along y = 0, viewer (standing south, looking north) left = west.
const bay: RetailBay = { pandId: '0363100012156313', model: 'chunk-face-test', mode: 'open', a: ll(0, 0), b: ll(9, 0), y0: 0.05, y1: 3.4, depthM: 4 };

test('the bay edge runs a -> b with its outward normal toward the street', () => {
  const e = bayEdge(bay, origin);
  assert.ok(Math.abs(e.len - 9) < 0.01);
  assert.ok(Math.abs(e.nx) < 1e-6 && Math.abs(e.ny + 1) < 1e-6, 'south-facing front: normal points south');
  assert.ok(Math.abs(bayLengthM(bay) - 9) < 0.01);
  assert.ok(Math.abs(alongBay(bay, ll(4, -2)) - 4) < 0.01);
});

test('unit spans clip to the bay; units of another wall or too short are dropped', () => {
  const three = [[-2, 3], [3, 6], [6, 12]].map(([p, q]) => clipUnitToBay(bay, [...ll(p, -0.2), ...ll(q, -0.2)] as [number, number, number, number]));
  const lens = three.map(c => c ? Math.round(alongBay(bay, [c[2], c[3]]) - alongBay(bay, [c[0], c[1]])) : 0);
  assert.deepEqual(lens, [3, 3, 3]);
  assert.equal(clipUnitToBay(bay, [...ll(2, 8), ...ll(6, 8)] as [number, number, number, number]), null, 'a unit on the back wall');
  assert.equal(clipUnitToBay(bay, [...ll(8.5, 0), ...ll(11, 0)] as [number, number, number, number]), null, 'a sliver');
});

test('the table: ids with or without the BAG prefix; open bays only for the mesher', () => {
  setRetailBays({ version: 1, generated: 'x', models: { 'chunk-face-test': 'open' }, bays: { [bay.pandId]: [bay, { ...bay, mode: 'aperture' }] } });
  assert.equal(baysOf(`NL.IMBAG.Pand.${bay.pandId}`)?.length, 2);
  assert.equal(openBaysOf(bay.pandId).length, 1);
  setRetailBays(null);
  assert.equal(baysOf(bay.pandId), undefined);
});

test('the flag is on by default (citywide flip 2026-12-17); RETAIL_BAYS=0 or the test global turns it off', () => {
  const g = globalThis as { __canalRecallRetailBays?: boolean };
  assert.equal(retailBaysOn(), true);
  g.__canalRecallRetailBays = false; assert.equal(retailBaysOn(), false); delete g.__canalRecallRetailBays;
  process.env.RETAIL_BAYS = '0'; assert.equal(retailBaysOn(), false); delete process.env.RETAIL_BAYS;
});

test('safeguard: allow list only, protected names refused, open mode only where a builder cut the void', () => {
  const allow: RetailBaysAllowList = { models: {
    'kinkerstraat-2-30': { mode: 'open', kind: 'shop-row', why: 'pilot' },
    hirschgebouw: { mode: 'aperture', kind: 'arcade', why: 'AH and Apple' },
    'american-hotel': { mode: 'aperture', kind: 'arcade', why: 'listed by mistake' },
    'bijenkorf': { mode: 'open', kind: 'department-store', why: 'no builder void' },
  } };
  assert.deepEqual(modelVerdict('kinkerstraat-2-30', allow, { id: 'kinkerstraat-2-30', name: 'Kinkerstraat 2-30' }, true), { ok: true, mode: 'open' });
  assert.deepEqual(modelVerdict('hirschgebouw', allow, { id: 'hirschgebouw', name: 'Hirschgebouw' }, false), { ok: true, mode: 'aperture' });
  assert.equal(modelVerdict('american-hotel', allow, { id: 'american-hotel', name: 'American Hotel' }, false).ok, false);
  const cleared: RetailBaysAllowList = { models: { corner: { mode: 'open', kind: 'shop-row', why: 'shops', nameCleared: 'David' }, other: { mode: 'open', kind: 'shop-row', why: 'shops' } } };
  assert.equal(modelVerdict('corner', cleared, { id: 'corner', name: 'Corner (Amsterdam School)' }, true).ok, true, 'David cleared this one name');
  assert.equal(modelVerdict('other', cleared, { id: 'other', name: 'Corner (Amsterdam School)' }, true).ok, false, 'and no other');
  assert.equal(modelVerdict('bijenkorf', allow, { id: 'bijenkorf' }, false).ok, false);
  assert.equal(modelVerdict('westerkerk', allow, { id: 'westerkerk' }, false).ok, false, 'not listed');
  assert.equal(modelVerdict('kinkerstraat-2-30', allow, { id: 'kinkerstraat-2-30', retailBays: false }, true).ok, false, 'per-model off switch');
  for (const n of ['Westerkerk', 'Rijksmuseum', 'Stadsschouwburg', 'Hotel Krasnapolsky', 'Centraal Station', 'Munttoren', 'stopera-stadhuis', 'Oude Kerk']) assert.ok(isProtectedName(n), n);
  for (const n of ['Kinkerstraat 2-30', 'Hirschgebouw', 'Kalvertoren', 'Magna Plaza', 'Damrak 21-27', 'Kerkstraat 123', 'Stationsplein 5', 'Museumstraat 2']) assert.ok(!isProtectedName(n), n);
});

test('bay records are checked', () => {
  assert.deepEqual(bayProblems(bay), []);
  assert.equal(bayProblems({ ...bay, pandId: '12', y1: 0.5, paint: 'red' }).length, 3);
});

// Baarsjesweg 310-312 (roodenburgh-surinamestraat, in-game frame 2026-12-18): the model stands on its anchor's base at
// Surinameplein, the pand's footprint relief ~1 m higher, so the live fronts hung a metre over their voids' floors.
test("a hand-built model's bays take their ground base at its anchor; a block-face chunk's pand by pand", async () => {
  const { retailBayAnchor, retailBayGroundFeature } = await import('./table.js');
  const hand: RetailBay = { ...bay, pandId: '0363100012068796', model: 'roodenburgh-surinamestraat' };
  setRetailBays({ version: 1, generated: 'x', models: { 'chunk-face-test': 'open', 'roodenburgh-surinamestraat': 'open' }, bays: { [bay.pandId]: [bay], [hand.pandId]: [hand] }, anchors: { 'roodenburgh-surinamestraat': [4.85402363, 52.35877819] } });
  try {
    assert.deepEqual(retailBayAnchor(`NL.IMBAG.Pand.${hand.pandId}`), [4.85402363, 52.35877819]);
    assert.equal(retailBayAnchor(bay.pandId), undefined, 'a chunk model: the pand base');
    const f = { type: 'Feature', properties: { id: `NL.IMBAG.Pand.${hand.pandId}`, height: 17 }, geometry: null };
    const g = retailBayGroundFeature(f, String(f.properties.id));
    assert.deepEqual((g.properties as { retailBayAnchor?: unknown }).retailBayAnchor, [4.85402363, 52.35877819]);
    const at = (g.properties as { retailBayAt?: [number, number] }).retailBayAt!;
    assert.ok(Math.abs(at[0] - (hand.a[0] + hand.b[0]) / 2) < 1e-9 && Math.abs(at[1] - (hand.a[1] + hand.b[1]) / 2) < 1e-9, 'on a sloping row the floor is read at the shop, not at the middle of the house');
    assert.equal(f.properties.height, 17); assert.ok(!('retailBayAnchor' in f.properties), 'the pand feature itself is untouched');
    const c = { type: 'Feature', properties: { id: bay.pandId } };
    assert.equal(retailBayGroundFeature(c, bay.pandId), c, 'no anchor: the same feature');
  } finally { setRetailBays(null); }
});

test('the build: anchors for hand-built models with a placement, none for chunk models', async () => {
  const { buildRetailBays } = await import('../../../scripts/retail-bays/build.ts');
  const sc = (model: string) => ({ schema: 'retail-bays-sidecar-v1' as const, model, bays: [{ pandId: bay.pandId, a: bay.a, b: bay.b, y0: 0.35, y1: 3, depthM: 4 }] });
  const allow: RetailBaysAllowList = { models: { 'hand-row': { mode: 'open', kind: 'shop-row', why: 't' }, 'chunk-face-x': { mode: 'open', kind: 'shop-row', why: 't' } } };
  const catalogue = new Map([['hand-row', { id: 'hand-row', placement: { anchor: [4.9, 52.37] as [number, number] } }]]);
  const { extract } = buildRetailBays([sc('hand-row'), sc('chunk-face-x')], allow, catalogue, 'x', [], new Map([['chunk-face-x', [4.9, 52.37] as const]]));
  assert.deepEqual(extract.anchors, { 'hand-row': [4.9, 52.37] });
  // David 2026-12-22 (Taft): a bay is written with 110,540 m a degree, its model stands on a true metre and, for a chunk,
  // on the tiles' datum.
  const [hand, chunk] = extract.bays[bay.pandId];
  assert.ok(Math.abs((hand.a[1] - 52.37) / (bay.a[1] - 52.37) - 110_540 / MODEL_M_PER_DEG) < 1e-4);
  assert.ok(Math.abs((chunk.a[1] - hand.a[1]) * MODEL_M_PER_DEG - 0.234) < 0.01);
  assert.deepEqual(buildRetailBays([sc('chunk-face-x')], allow, catalogue, 'x').problems.length, 1, 'no anchor: refused, not misplaced');
  // a single-house recipe model stands where the catalogue puts it (43 such models lost every bay when this was missing, 2026-12-23)
  const houses = buildRetailBays([sc('ordinary-1')], { models: { 'ordinary-1': { mode: 'open', kind: 'shop-row', why: 't' } } }, new Map(), 'x', [], new Map(), new Map([['ordinary-1', [4.9, 52.37] as const]]));
  assert.deepEqual(houses.problems, []); assert.deepEqual(houses.extract.bays[bay.pandId][0].a, hand.a);
});

test('a bay pand with no live tenant still takes its bays, so it draws the vacant shell, not a black void (note 9990deb9)', async () => {
  const { decorateShopfront, setShopTemplates } = await import('../shopfronts.js');
  setRetailBays({ version: 1, generated: 'x', models: { 'chunk-face-test': 'open' }, bays: { [bay.pandId]: [bay] } });
  setShopTemplates({ templates: ['boutique'], buildings: {} } as unknown as Parameters<typeof setShopTemplates>[0]);
  try {
    const f = { type: 'Feature', properties: { id: `NL.IMBAG.Pand.${bay.pandId}` }, geometry: { type: 'Polygon', coordinates: [[ll(0, 0), ll(9, 0), ll(9, 9), ll(0, 0)]] } };
    const p = decorateShopfront(f as Parameters<typeof decorateShopfront>[0]).properties as unknown as { retailBays?: RetailBay[]; shopTemplate?: unknown };
    assert.equal(p.retailBays?.length, 1);
    assert.equal(p.shopTemplate, undefined);
  } finally { setRetailBays(null); setShopTemplates(null); }
});

test('a front beside its opening is a slip; a narrow or wide one, or a wall across it, is not', () => {
  assert.ok(slipped(bayFit([[-1, -0.33], [4.29, 6]], 4.65)!), 'Taft: a gap left, wall over the right end');
  assert.ok(!slipped(bayFit([[-1, 0], [4.65, 6]], 4.65)!));
  assert.ok(!slipped(bayFit([[-1, -0.2], [4.85, 6]], 4.65)!), 'wider on both sides');
  assert.equal(bayFit([[1, 3], [-1, 0], [4.65, 6]], 4.65), null);
  assert.deepEqual(bayFit([[-1, 0], [2.28, 2.33], [2.33, 2.42], [4.65, 6]], 4.65), { left: 0, right: 0 }, 'a post in the middle is no wall');
  assert.deepEqual(bayFit([[-1, 0], [2.1, 2.6], [4.65, 6]], 4.65), { left: 0, right: 0 }, 'nor is a pier between two jambs');
  assert.ok(slipped(bayFit([[-1, -0.33], [2.28, 2.36], [4.29, 6]], 4.65)!), 'a post does not hide a slip');
});

test('a front with a post in its middle is measured at its ends, and one buried in wall still is not', () => {
  // Haarlemmerdijk 32-36: a 9 cm window post in the middle of a 3.16 m front
  const post = [[-0.56, -0.25], [-0.25, 0], [1.54, 1.58], [1.58, 1.62], [3.16, 3.36]] as const;
  assert.deepEqual(bayFit(withoutPosts([...post, [1.55, 1.61]], 3.16), 3.16), { left: 0, right: 0 });
  assert.equal(bayFit(withoutPosts([[-1, 0], [0.8, 2.4], [3.16, 4]], 3.16), 3.16), null, 'a wall across the middle is no post');
});
