// The markets on the squares: stall rows traced on aerial photos, sales wagons, flea tables and their goods.
//   node --import tsx --test src/canalRecall/markets/tracedRows.test.ts
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { NEAR_M, NEAR_STALLS, nearReach } from '../engine/marketLayer.ts';
import { wagonFootprint } from './clearance.ts';
import { MARKET_MODELS } from './marketModels.ts';
import { overlaps } from './overlap.ts';
import { MARKET_PALETTES, placeAll, placeMarket, stallFootprint, wagonSlots, type LngLat, type MarketInstance, type MarketLinesFile } from './placer.ts';
import { MARKET_TRI_CAPS, STALL, STAND_PARTS, WAGON, WAGON_GOODS_M, SKIRT_X } from './stallKit.ts';
import { NUDGE_MAX_M, imagePixel, pixelLngLat, tracedLine, tracedSide, type TraceImage, type TracedFile } from './tracedRows.ts';

const KY = 110540, KX = (lat: number) => 111320 * Math.cos(lat * Math.PI / 180);
const metres = (a: LngLat, b: LngLat) => Math.hypot((a[0] - b[0]) * KX(a[1]), (a[1] - b[1]) * KY);
const lines = JSON.parse(fs.readFileSync('scripts/data/markets/market-lines.json', 'utf8')) as MarketLinesFile;
const traced = JSON.parse(fs.readFileSync('scripts/data/markets/traced-rows.json', 'utf8')) as TracedFile;
const placed = placeAll(lines), of = (id: string) => placed.stalls.filter(s => s.market === id);
const image: TraceImage = { layer: 'test', at: [4.9, 52.37], halfW: 20, halfH: 20, pxPerM: 10 };
const empty = { trees: [], routed: [], houses: [] };

test('a pixel goes to lng/lat and back', () => {
  for (const [x, y] of [[0, 0], [200, 200], [371, 42]]) { const [a, b] = imagePixel(image, pixelLngLat(image, x, y)); assert.ok(Math.abs(a - x) < 1e-3 && Math.abs(b - y) < 1e-3); }
});

test('a traced row puts its canvas edge on the trace and faces the aisle, whichever way it was drawn', () => {
  for (const front of [[50, 200, 350, 200], [350, 200, 50, 200]] as const) for (const serves of ['n', 's'] as const) {
    const { side } = tracedSide(image, { front: [...front], serves }, 'row 1', empty);
    const { instances } = placeMarket({ id: 't', name: 't', hours: {}, palette: 'plein', sides: [side] });
    const frames = instances.filter(i => i.part === 'stall-frame');
    assert.equal(frames.length, 6);
    for (const f of frames) {
      const y = stallFootprint(f).map(p => imagePixel(image, p)[1]), edge = serves === 'n' ? Math.min(...y) : Math.max(...y);
      assert.ok(Math.abs(edge - 200) < 1, `canvas edge at ${edge}`);
      assert.equal(Math.sign(Math.cos(f.yaw)), serves === 'n' ? 1 : -1);
    }
  }
});

test('a row steps back from a routed way in its aisle, but no further than NUDGE_MAX_M', () => {
  const way = (y: number) => ({ ...empty, routed: [{ name: 'aisle', line: [pixelLngLat(image, 0, y), pixelLngLat(image, 400, y)] }] });
  const near = tracedSide(image, { front: [50, 200, 350, 200], serves: 'n' }, 'row 1', way(196));
  assert.ok(near.report.backM > 0.5 && near.report.backM <= NUDGE_MAX_M && near.report.runM > 29, JSON.stringify(near.report));
  assert.equal(tracedSide(image, { front: [50, 200, 350, 200], serves: 'n' }, 'row 1', way(215)).report.runM, 0);
});

test('a trunk breaks a row, a house takes it', () => {
  const tree = tracedSide(image, { front: [50, 200, 350, 200], serves: 'n' }, 'row 1', { ...empty, trees: [pixelLngLat(image, 200, 215)] });
  assert.equal(tree.side.runs.length, 2);
  const house = [[100, 210], [300, 210], [300, 300], [100, 300]].map(([x, y]) => pixelLngLat(image, x, y));
  assert.ok(tracedSide(image, { front: [50, 200, 350, 200], serves: 'n' }, 'row 1', { ...empty, houses: [house] }).report.runM < 11);
});

test('overlap: touching footprints do not count, shared ground does', () => {
  const at = (x: number, y: number): LngLat[] => [[0, 0], [4, 0], [4, 2], [0, 2]].map(([a, b]) => [4.9 + (a + x) / KX(52.37), 52.37 + (b + y) / KY]);
  assert.equal(overlaps(at(0, 0), at(4, 0), 0.01), false);
  assert.equal(overlaps(at(0, 0), at(3, 1)), true);
});

test('wagons stand end to end inside their run and carry their goods inside the body', () => {
  assert.deepEqual(wagonSlots(0, WAGON.length - 0.1), []);
  const two = wagonSlots(5, 25);
  assert.equal(two.length, 2);
  assert.ok(two[0] - WAGON.length / 2 >= 5 && two[1] + WAGON.length / 2 <= 25 && two[1] - two[0] > WAGON.length);
  const p = MARKET_MODELS.wagon().positions;
  for (let i = 0; i < p.length; i += 3) assert.ok(Math.abs(p[i]) <= (p[i + 2] < 1 ? WAGON_GOODS_M + SKIRT_X + 0.01 : WAGON.length / 2) + 1e-6 && p[i + 1] <= STALL.overhang + 1e-6 && p[i + 1] >= 0.075 - WAGON.width - 1e-6);
  // The aisle side is open over the counter: no face stands in it where the goods show.
  for (let i = 0; i < p.length; i += 9) {
    const ys = [p[i + 1], p[i + 4], p[i + 7]], zs = [p[i + 2], p[i + 5], p[i + 8]], xs = [p[i], p[i + 3], p[i + 6]];
    const upright = ys.every(y => Math.abs(y - 0.075) < 0.02), wide = Math.max(...xs) - Math.min(...xs) > 1;
    if (upright && wide) assert.ok(Math.max(...zs) <= 0.95 || Math.min(...zs) >= 2.4, `${zs}`);
  }
  for (const w of placed.instances.filter(i => i.part === 'wagon')) {
    const goods = placed.instances.filter(i => i.stall === w.stall && i.part.startsWith('goods-'));
    assert.equal(goods.length, 2, w.stall);
    for (const g of goods) assert.ok(metres([g.lng, g.lat], [w.lng, w.lat]) + STALL.length / 2 <= WAGON.length / 2 + 0.3, w.stall);
  }
});

test('Waterlooplein: tables and rails under the open sky; no rail stands on a table', () => {
  const rows = lines.markets.find(m => m.id === 'waterlooplein')!.sides.filter(s => s.fill === 'flea').map(s => s.side);
  assert.ok(rows.length >= 8);
  const open = of('waterlooplein').filter(s => rows.includes(s.side));
  assert.ok(open.length >= 14 && open.every(s => s.roof === null));
  assert.ok(open.some(s => s.goods === 'flea') && open.some(s => s.goods === 'rails'));
  for (const s of placed.stalls.filter(x => x.goods === 'rails')) assert.ok(!placed.instances.some(i => i.stall === s.id && (i.part === 'stall-table' || i.part === 'stall-frame')), s.id);
});

/** Stalls and wagons on each traced market: the canvas counted on its aerial, less what stands in a rider's way. */
const COUNTS: Record<string, [number, number]> = {
  'plein-40-45': [125, 155], 'anton-de-komplein': [42, 60], buikslotermeerplein: [9, 18], waterlooplein: [38, 60], nieuwmarkt: [4, 9], 'van-der-pek': [42, 65],
  spui: [18, 28], haarlemmerplein: [24, 32], 'van-eesterenlaan': [11, 20], kraaiennest: [19, 34], noordermarkt: [32, 50], amstelveld: [9, 20], 'lambertus-zijlplein': [36, 58], reigersbos: [62, 90], 'tussen-meer': [24, 40], weesp: [3, 6],
};
for (const m of traced.markets) test(`traced market ${m.id}: published from its trace, right number of stalls, none on another`, () => {
  const line = lines.markets.find(x => x.id === m.id)!, [lo, hi] = COUNTS[m.id], n = of(m.id).length;
  assert.ok(n >= lo && n <= hi, `${n}`);
  assert.equal(line.palette, m.palette);
  assert.equal(line.sides.length, m.traces.flatMap(t => t.rows).length);
  // The published kerbs are the traces' own: nobody moved a row in the line file alone.
  const again = tracedLine(m, empty).line;
  line.sides.forEach((s, k) => { for (const e of [0, 1]) assert.ok(metres(s.kerb[e], again.sides[k].kerb[e]) <= NUDGE_MAX_M + 0.05, `${m.id} ${s.side}`); });
  const foot = (i: MarketInstance) => i.part === 'wagon' ? wagonFootprint(i) : stallFootprint(i);
  const stands = placed.instances.filter(i => i.stall.startsWith(`${m.id}/`) && (STAND_PARTS.has(i.part) || i.part === 'goods-rails' || i.part === 'wagon'));
  assert.equal(stands.length, n);
  stands.forEach((a, k) => { for (const b of stands.slice(k + 1)) assert.ok(!overlaps(foot(a), foot(b), 0.1), `${a.stall} / ${b.stall}`); });
});

test('Amstelveld sells plants and flowers only', () => assert.ok(of('amstelveld').every(s => s.goods === 'plants' || s.goods === 'flowers')));

test('Spui sells books only', () => assert.ok(of('spui').every(s => s.goods === 'books')));

test('the extract holds the same line file', () => assert.equal(fs.readFileSync('public/data/extracts/amsterdam/markets/market-lines.json', 'utf8'), fs.readFileSync('scripts/data/markets/market-lines.json', 'utf8')));

test('close-up goods: a street keeps its whole reach, a packed square stops at the nearest stalls', () => {
  assert.equal(nearReach([5, 10, 50], NEAR_M.desktop, NEAR_STALLS.desktop), NEAR_M.desktop);
  const square = Array.from({ length: 120 }, (_, i) => i / 3), reach = nearReach(square, NEAR_M.desktop, NEAR_STALLS.desktop);
  assert.equal(square.filter(d => d < reach).length, NEAR_STALLS.desktop);
});

test('every palette names only parts the kit has', () => {
  for (const [id, p] of Object.entries(MARKET_PALETTES)) { assert.ok(p.roofs.length && Object.values(p.goods).some(v => v! > 0), id); for (const w of p.wagons ?? []) assert.ok(`goods-${w.goods}` in MARKET_TRI_CAPS, id); }
});
