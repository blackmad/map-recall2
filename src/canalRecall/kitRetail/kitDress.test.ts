/**
 * Kit tenant dress (kitDress.ts): one room per shop pand's ground-glass plane run, flag off by default.
 *   node --import tsx --test src/canalRecall/kitRetail/kitDress.test.ts
 */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {KIT_DRESS, kitDressEnabled, planKitRooms, shopFacings, writeKitRooms} from './kitDress.ts';
import {liveShopOf, type ShopTemplateTable} from './kitRetail.ts';
import {encodeShopRoomAccent, shopRoomCell, SHOP_ROOM_WARMTH} from '../look/shopRoomAtlas.ts';
import {loadGlb} from '../glbRaster/load.ts';

/** A vertical quad facing +z (outward), x0..x1, y0..y1 at z: two counter-clockwise triangles seen from +z. */
function quad(out: number[], x0: number, x1: number, y0: number, y1: number, z = 0): void {
  out.push(x0, y0, z, x1, y0, z, x1, y1, z, x0, y0, z, x1, y1, z, x0, y1, z);
}

test('flag: on by default, ?kitDress=0 or KIT_DRESS=0 turns it off', () => {
  assert.equal(kitDressEnabled(null, null), true);
  assert.equal(kitDressEnabled('?engine=own', undefined), true);
  assert.equal(kitDressEnabled('?engine=own&kitDress=1', null), true);
  assert.equal(kitDressEnabled('?kitDress=0', '1'), false);
  assert.equal(kitDressEnabled(null, '0'), false);
  assert.equal(kitDressEnabled(null, '1'), true);
});

test('one room across a shop pand\'s ground panes; upper windows and other pands untouched', () => {
  const p: number[] = [];
  // pand 0 (shop): two shop panes 0..2 and 2.4..5 m, 0.3..3.2 m up; a first-floor window 4.6..6.2 m.
  quad(p, 0, 2, 0.3, 3.2); quad(p, 2.4, 5, 0.3, 3.2); quad(p, 0.5, 1.5, 4.6, 6.2);
  // pand 1 (no shop): a ground window.
  quad(p, 6, 7, 1, 2.6);
  const plan = planKitRooms({positions: p}, [[0, 0, 6], [1, 6, 2]], pand => (pand === 0 ? {template: 'eatery'} : null));
  assert.equal(plan.runs.length, 1);
  const run = plan.runs[0];
  assert.equal(run.pand, 0);
  assert.equal(run.family, 'diningRoom');
  assert.equal(run.widthM, 5);
  assert.equal(run.heightM, 2.9);
  // Every vertex of the four shop triangles, none of the upper window's or pand 1's.
  assert.equal(plan.writes.size, 12);
  for (const v of plan.writes.keys()) assert.ok(v < 12);
  // uv runs across the whole run: the left pane's left edge u = 0, the right pane's right edge u = 1, not 0..1 per pane.
  const at = (v: number) => plan.writes.get(v)!.uv;
  assert.deepEqual(at(0), [0, 0]);
  assert.ok(Math.abs(at(1)[0] - 0.4) < 1e-9, 'left pane ends at 2/5 of the run');
  assert.deepEqual(at(8), [1, 1]);
  const {page, sub} = shopRoomCell('diningRoom');
  const enc = encodeShopRoomAccent(sub, 5 / 2.9, SHOP_ROOM_WARMTH.diningRoom);
  assert.equal(plan.writes.get(0)!.page, page);
  assert.deepEqual(plan.writes.get(0)!.accent, [1, 3, 5].map(i => parseInt(enc.slice(i, i + 2), 16)));
});

test('a corner pand: each facade plane is its own room; viewer-right u on both', () => {
  const p: number[] = [];
  quad(p, 0, 4, 0.2, 3); // front, facing +z
  // side facing +x at x = 4, running z 0 -> -3: counter-clockwise from +x.
  p.push(4, 0.2, 0, 4, 0.2, -3, 4, 3, -3, 4, 0.2, 0, 4, 3, -3, 4, 3, 0);
  const plan = planKitRooms({positions: p}, [[0, 0, 4]], () => ({template: 'clothes'}));
  assert.equal(plan.runs.length, 2);
  assert.deepEqual(plan.runs.map(r => r.widthM), [4, 3]);
  // Seen from +x the viewer's right is -z: z = 0 is u 0, z = -3 is u 1.
  assert.equal(plan.writes.get(6)!.uv[0], 0);
  assert.equal(plan.writes.get(7)!.uv[0], 1);
});

test('facings: the shopfront plane, not the rear; a rear ground window takes no room', () => {
  const pui: number[] = [];
  quad(pui, 0, 5, 0, 0.6, 0.05); quad(pui, 0, 5, 3.2, 3.8, 0.05); // stall riser and fascia facing +z at z 0.05
  const f = shopFacings([{positions: pui, ranges: [[0, 0, 4]]}]);
  assert.equal(f.get(0)!.length, 1);
  assert.deepEqual(f.get(0)![0].n.map(v => Math.round(v * 100) / 100), [0, 1]);
  const glass: number[] = [];
  quad(glass, 0, 5, 0.6, 3.2); // shop glass at z 0
  // rear ground window, facing -z at z = -10: counter-clockwise seen from -z.
  glass.push(1, 1, -10, 0, 1, -10, 0, 2.8, -10, 1, 1, -10, 0, 2.8, -10, 1, 2.8, -10);
  const plan = planKitRooms({positions: glass}, [[0, 0, 4]], () => ({template: 'clothes'}), {}, f);
  assert.equal(plan.runs.length, 1);
  assert.equal(plan.runs[0].widthM, 5);
  assert.equal(planKitRooms({positions: glass}, [[0, 0, 4]], () => ({template: 'clothes'})).runs.length, 2, 'without facings both');
});

test('indexed geometry and the attribute writer', () => {
  const positions = [0, 0.3, 0, 3, 0.3, 0, 3, 3, 0, 0, 3, 0];
  const index = [0, 1, 2, 0, 2, 3];
  const plan = planKitRooms({positions, index}, [[4, 0, 2]], () => ({template: 'bakery'}));
  assert.equal(plan.writes.size, 4);
  const layer = new Uint8Array(4).fill(7), tint = new Uint8Array(16).fill(40), accent = new Uint8Array(16).fill(255), uv = new Float32Array(8);
  assert.equal(writeKitRooms(plan, 200, {layer, tint, accent, uv}), 4);
  assert.deepEqual([...layer], Array(4).fill(200 + shopRoomCell('warmBakery').page));
  assert.deepEqual([...tint.slice(0, 4)], [255, 255, 255, 40], 'tint white, its fourth byte kept');
  assert.deepEqual([...uv], [0, 0, 1, 0, 1, 1, 0, 1]);
});

test('no shop, no write: a plan with no shop pands is empty (the chunk draws as before)', () => {
  const p: number[] = [];
  quad(p, 0, 4, 0.3, 3);
  assert.equal(planKitRooms({positions: p}, [[0, 0, 2]], () => null).writes.size, 0);
  assert.equal(KIT_DRESS.groundM > KIT_DRESS.sillM, true);
});

// The Manoto chunk (feedback 3ae2d40e, De Clercqstraat 18): its shop pands take rooms only on the ground storey.
const CLERCQ = 'public/canal-drive/models/ordinary-buildings/chunks/chunk-face-clercq-236681.glb';
test('regression 3ae2d40e: De Clercqstraat 2-22 chunk, shop pands dressed on the ground storey only', {skip: !fs.existsSync(CLERCQ)}, async () => {
  const g = await loadGlb(new Uint8Array(fs.readFileSync(CLERCQ)));
  const manifest = JSON.parse(fs.readFileSync('public/canal-drive/ordinary-buildings-data/chunks.json', 'utf8'));
  const entry = manifest.chunks.find((c: {name: string}) => c.name === 'face-clercq-236681');
  const table = JSON.parse(fs.readFileSync('public/data/extracts/amsterdam/shop-templates.json', 'utf8')) as ShopTemplateTable;
  const shopPands = new Set<number>();
  const shop = g.primitives.filter(p => g.materials[p.material]?.extras?.canalhouseSurface === 'shop' && p.extras?.pandRanges);
  for (const p of shop) for (const [i] of p.extras!.pandRanges as number[][]) shopPands.add(i);
  const facings = shopFacings(shop.map(p => ({positions: p.positions, index: p.indices, ranges: p.extras!.pandRanges as [number, number, number][]})));
  const glass = g.primitives.find(p => g.materials[p.material]?.extras?.materialSlot === 'glass' && (p.extras?.pandRanges as number[][])?.length > 3)!;
  const plan = planKitRooms({positions: glass.positions, index: glass.indices}, glass.extras!.pandRanges as [number, number, number][], i => {
    const live = shopPands.has(i) ? liveShopOf(table, entry.pands[i].buildingId) : null;
    return live ? {template: live.template} : null;
  }, {}, facings);
  const manoto = entry.pands.findIndex((p: {address: string}) => p.address === 'De Clercqstraat 18');
  // Since the retail-slot migration (2026-12-17) Manoto's shop is an open retail bay (the live retail layer draws it, and
  // the kit dress skips slot pands): the face's retail-bays sidecar holds it instead of a kit room.
  const bays = JSON.parse(fs.readFileSync('scripts/block-face/faces/clercq-236681/retail-bays.json', 'utf8')) as {bays: {pandId: string}[]};
  const manotoId = String(entry.pands[manoto].buildingId).replace(/^NL\.IMBAG\.Pand\./, '');
  assert.ok(plan.runs.some(r => r.pand === manoto) || bays.bays.some(b => b.pandId === manotoId), 'Manoto (De Clercqstraat 18) has a room or an open retail bay');
  for (const r of plan.runs) {
    assert.ok(r.heightM <= KIT_DRESS.groundM && r.heightM > 2.2, `pand ${r.pand}: a ground-storey shop run, not a rear window (${r.heightM} m)`);
    for (const v of r.vertices) assert.ok(glass.positions[v * 3 + 1] < 5, 'no first-floor glass');
  }
});

// Compile-time half (kitRetail.ts dressShopSlot / fillIntentSlots `dress`): a chain row letters the kit's own sign slot.
test('chain dress: the kit sign in the chain colours and word; geometry kept; non-chain rows and no-dress inputs unchanged', async () => {
  const {dressShopSlot, fillIntentSlots} = await import('./kitRetail.ts');
  const sf = {colour: '#1c1c1a', fascia: true, fasciaColour: '#1c1c1a', name: 'Ekoplaza', sign: {text: 'EKOPLAZA', textColour: '#f0ece4', span: 0.5, align: 'left' as const},
    awning: {style: 'fabric-straight' as const, colour: '#2f7a3a', extent: {from: 0.1, to: 0.9}}, displayWindows: 3, evidence: 'strip 2024-06-01'};
  const eko = {word: 'Ekoplaza Foodmarqt', fascia: '#FFFFFF', letters: '#702080'};
  const d = dressShopSlot(sf, 'ekoplaza-foodmarqt', eko);
  assert.equal(d.fasciaColour, '#ffffff');
  assert.deepEqual(d.sign, {text: 'EKOPLAZA FOODMARQT', textColour: '#702080', background: '#ffffff', span: 0.5, align: 'left'});
  assert.deepEqual(d.awning, sf.awning, 'no chain awning colour: the strip\'s awning stays');
  assert.equal(d.displayWindows, 3);
  assert.deepEqual(dressShopSlot(sf, 'x', {...eko, awning: '#00AA00'}).awning, {...sf.awning, colour: '#00aa00'});
  assert.equal(dressShopSlot({colour: '#222222', fascia: false}, 'x', eko).sign, undefined, 'no board, no dress');
  const table: ShopTemplateTable = {source: 'Overpass 2026-11-14', templates: ['supermarket', 'boutique'], buildings: {'NL.IMBAG.Pand.7': [0, 4.87, 52.36, '@ekoplaza-foodmarqt'], 'NL.IMBAG.Pand.8': [1, 4.87, 52.36, 'LAF']}};
  const intents = [{pandId: '7', fronts: [{shopfront: sf}]}, {pandId: '8', fronts: [{shopfront: sf}]}];
  const pands = new Map([['7', {live: liveShopOf(table, '7', () => 'Ekoplaza'), sides: []}], ['8', {live: liveShopOf(table, '8'), sides: []}]]);
  const without = fillIntentSlots(intents, () => '2026-12-01', {pands});
  assert.equal(without.intents[0], intents[0], 'no dress input: the same object (byte-identical stage)');
  const withDress = fillIntentSlots(intents, () => '2026-12-01', {pands, dress: k => (k === 'ekoplaza-foodmarqt' ? eko : undefined)});
  assert.equal(withDress.intents[0].fronts[0].shopfront!.fasciaColour, '#ffffff');
  assert.equal(withDress.intents[1], intents[1], 'a non-chain row is untouched');
  // A multi-shop pand (Intertoys on two fronts): every shopfront named like the chain is dressed, another shop is not.
  const two = [{pandId: '7', fronts: [{shopfront: sf}, {shopfront: {...sf, name: 'Ekoplaza'}}, {shopfront: {...sf, name: 'Kapper Jan', sign: {text: 'KAPPER JAN', textColour: '#ffffff'}}}]}];
  const multi = fillIntentSlots(two, () => '2026-12-01', {pands, dress: () => eko}).intents[0].fronts;
  assert.deepEqual(multi.map(f => f.shopfront!.fasciaColour), ['#ffffff', '#ffffff', '#1c1c1a']);
});

test('awning snap (340ca81f): a fabric awning over a shop on part of the front fits the shop zone; measured extents and whole-front shops unchanged', async () => {
  const {fitShopAwning} = await import('./kitRetail.ts');
  const aw = {style: 'fabric-straight' as const, colour: '#808080'};
  const musscher = {colour: '#000000', fascia: true, bays: [1, 2] as [number, number], awning: aw};
  assert.deepEqual(fitShopAwning(musscher).awning, {...aw, fit: 'shop'});
  const whole = {colour: '#000000', fascia: true, awning: aw};
  assert.equal(fitShopAwning(whole), whole);
  const measured = {...musscher, awning: {...aw, extent: {from: 0.2, to: 0.8}}};
  assert.equal(fitShopAwning(measured), measured);
  assert.equal(fitShopAwning(undefined), undefined);
});
