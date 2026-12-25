// The city's numbered pitches on the Albert Cuyp and Ten Kate markets (lane market-real-pitches-20261225).
//   node --import tsx --test src/canalRecall/markets/pitchPlan.test.ts
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import { CHANCE_LOOKS } from './marketModels.ts';
import { PITCH_PLANS, mayTrade, ownStandAt, tradeOf } from './pitchPlan.ts';
import { placeAll, type MarketLinesFile } from './placer.ts';
import { GOODS_KINDS, STALL, STAND_PARTS } from './stallKit.ts';

const file = JSON.parse(fs.readFileSync('scripts/data/markets/market-lines.json', 'utf8')) as MarketLinesFile;
const map = JSON.parse(fs.readFileSync('scripts/data/markets/pitches.json', 'utf8')) as { markets: Record<string, Record<string, [number, number, number][]>> };
const placed = placeAll(file), IDS = ['albert-cuyp', 'ten-kate'] as const;
const nrOf = (id: string) => Number(/nr(\d+)$/.exec(id)?.[1] ?? NaN);
const stalls = (id: string) => new Map(placed.stalls.filter(s => s.market === id).map(s => [nrOf(s.id), s]));
const numbers = (id: string) => Object.values(map.markets[id]).flatMap(r => r.map(p => p[0]));

test('the plans hold the decisions\' own counts, each number once and on the map', () => {
  const cuyp = PITCH_PLANS['albert-cuyp'], kate = PITCH_PLANS['ten-kate'];
  assert.deepEqual([numbers('albert-cuyp').length, numbers('ten-kate').length], [264, 86]);
  assert.deepEqual([cuyp.bakeHeavy.length, cuyp.bakeLight.length, cuyp.ownStand.length], [25, 22, 56]);
  assert.equal(tradeOf(cuyp, 239)!.pitches.length, 15);
  for (const id of IDS) {
    const plan = PITCH_PLANS[id], all = new Set(numbers(id)), named = plan.named.flatMap(t => [...t.pitches]);
    assert.equal(all.size, numbers(id).length);
    assert.equal(new Set(named).size, named.length, `${id}: a pitch with two trades`);
    for (const nr of [...named, ...plan.bakeHeavy, ...plan.bakeLight, ...plan.seating, ...(plan.ownStand === 'all' ? [] : plan.ownStand)]) assert.ok(all.has(nr), `${id} ${nr} is not on the map`);
  }
  assert.ok(ownStandAt(kate, 5));
});

test('every numbered pitch holds a stall, the benches none, and none is far from its place on the map', () => {
  for (const id of IDS) {
    const got = stalls(id), seats = PITCH_PLANS[id].seating;
    assert.deepEqual([...got.keys()].sort((a, b) => a - b), numbers(id).filter(n => !seats.includes(n)).sort((a, b) => a - b));
    for (const [nr, lng, lat] of Object.values(map.markets[id]).flat()) {
      const i = placed.instances.find(x => x.stall.startsWith(`${id}/`) && nrOf(x.stall) === nr);
      // Our frame's origin is its front post line, the map's the pitch's middle.
      if (i) assert.ok(Math.hypot((i.lng - lng) * 111320 * Math.cos(lat * Math.PI / 180), (i.lat - lat) * 110540) < 4, `${i.stall}`);
    }
  }
});

test('a pitch with a named trade sells it; every other keeps to what the decision allows there', () => {
  for (const id of IDS) for (const [nr, s] of stalls(id)) {
    const plan = PITCH_PLANS[id], t = tradeOf(plan, nr);
    if (!t) { assert.ok(s.goods !== 'poffertjes' && s.goods !== 'van' && mayTrade(plan, nr, s.goods), `${s.id}: ${s.goods}`); assert.ok(!plan.onlyLooks?.[s.goods as 'snacks']?.includes(s.look!), `${s.id}: look ${s.look}`); assert.ok(!placed.instances.some(x => x.stall === s.id && plan.onlySigns?.includes(x.sign!)), `${s.id}: board`); continue; }
    assert.equal(s.goods, t.goods, `${s.id} (${t.decision})`);
    if (t.look !== undefined) assert.equal(s.look, t.look, s.id);
    if (t.sign !== undefined) for (const i of placed.instances.filter(x => x.stall === s.id && x.part.startsWith('sign-'))) assert.equal(i.sign, t.sign, s.id);
    if (!ownStandAt(plan, nr)) assert.ok(!placed.instances.some(x => x.stall === s.id && x.part === 'trailer'), `${s.id}: a trailer off the own-stand pitches`);
  }
});

test('the looks drawn for a decision stand nowhere else', () => {
  for (const s of placed.stalls) {
    if (s.look === undefined || !(GOODS_KINDS as readonly string[]).includes(s.goods) || s.look < CHANCE_LOOKS[s.goods as keyof typeof CHANCE_LOOKS]) continue;
    assert.equal(tradeOf(PITCH_PLANS[s.market], nrOf(s.id))?.look, s.look, s.id);
  }
});

test('no street tree grows through a stall on a numbered pitch', () => {
  const dir = 'public/data/extracts/amsterdam/municipal-trees/', RAD = Math.PI / 180, n = 2 ** 15;
  const stands = placed.instances.filter(i => /^(albert-cuyp|ten-kate)\//.test(i.stall) && (STAND_PARTS.has(i.part) || i.part === 'poffertjes'));
  const lats = stands.map(i => i.lat), lngs = stands.map(i => i.lng), box = [Math.min(...lngs), Math.min(...lats), Math.max(...lngs), Math.max(...lats)], lat = (y: number) => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / n))) / RAD;
  let seen = 0;
  for (const t of (JSON.parse(fs.readFileSync(`${dir}index.json`, 'utf8')) as { tiles: { key: string; url: string }[] }).tiles) {
    const [, x, y] = t.key.split('/').map(Number);
    if ((x + 1) / n * 360 - 180 < box[0] || x / n * 360 - 180 > box[2] || lat(y) < box[1] || lat(y + 1) > box[3]) continue;
    for (const tree of (JSON.parse(zlib.gunzipSync(fs.readFileSync(dir + t.url)).toString('utf8')) as { trees: { lng: number; lat: number }[] }).trees) for (const i of stands) {
      const e = (tree.lng - i.lng) * 111320 * Math.cos(i.lat * RAD), no = (tree.lat - i.lat) * 110540, c = Math.cos(i.yaw), s = Math.sin(i.yaw), along = Math.abs(e * c + no * s), out = no * c - e * s;
      if (along < 8 && Math.abs(out) < 8) seen++;
      assert.ok(!(along < STALL.length / 2 + 0.1 && out < STALL.overhang && out > -STALL.depth), `${i.stall}: a tree ${along.toFixed(1)} m along, ${out.toFixed(1)} m out`);
    }
  }
  assert.ok(seen > 5, 'the trees were read');
});
