import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { ShopEntry } from '../shopDirectory/format.ts';

(globalThis as any).window = { CanalRecallGameModules: [], innerHeight: 900, CanalRecallUi: {
  landmarkCardWidth: () => 440, hudLayout: () => ({ landmark: { x: 500, y: 600, width: 440, height: 220 } }) } };
// A page script's global (js/constants.js): cards measure the way ridden since they opened with it.
(globalThis as any).PIXELS_PER_METER = 3;
const { GameLandmarkRuntime } = await import('./landmarkRuntime');

const PAND = 'NL.IMBAG.Pand.0363100012175579', AT: [number, number] = [4.891269, 52.374101];
const koffie: ShopEntry = { key: '0363100012175579-0', name: 'Koffie Cultuur', kind: 'a coffee shop', address: 'Nieuwezijds Voorburgwal 133', at: AT,
  wall: [4.891315, 52.374131, 4.8912236, 52.3740708], shared: 1, website: 'https://koffie.example/', osm: 'n1' };

/** A game with one shop, standing in the middle of a ride. */
function game(over: Record<string, unknown> = {}) {
  let resident = true;
  const lit: any[] = [], shown: any[] = [];
  const host: any = Object.assign(Object.create(GameLandmarkRuntime.prototype), {
    player: { x: 0, y: 0 }, landmarks: [], bridges: [], canvas: { getBoundingClientRect: () => ({ left: 0, top: 0, width: 1440, height: 900 }) }, viewport: { mode: 'full', width: 1440, height: 900 },
    vectorMap: { inspectBuilding: () => host.hit, setActiveLandmark: (l: any) => lit.push(l) },
    hit: { id: PAND, height: 14, lngLat: AT, surface: { lngLat: AT, heightM: 1.5 }, featureTarget: null },
    _buildingFacts: { lookup: () => [1635, -1, 0], article: () => null, ensureAt: () => Promise.resolve(),
      address: () => ({ street: 'Nieuwezijds Voorburgwal', text: 'Nieuwezijds Voorburgwal 133' }) },
    _shopTiles: { near: () => (resident ? [{ pand: '0363100012175579', shop: koffie }] : null), ensure: async () => { resident = true; } },
    _teachingGate: () => ({ quizOpen: !!host.quizPromptName, feedbackVisible: false }), _ensureLandmarkImage: () => {},
    _overlay: { store: { setShop: (s: any) => shown.push(s) } }, quizFeedback: '', freeRide: true,
    _mapLabelNames: new Set(), _isPlaceKnown: () => false, ...over,
  });
  return { host, lit, shown, cold: () => { resident = false; } };
}
const card = (g: ReturnType<typeof game>) => { g.host._shopCardAt = 0; g.host._syncShopCard(); return g.shown.at(-1)?.model; };

test('a click on a front opens the shop, lights only its front, and closing takes both down', () => {
  const g = game();
  g.host._inspectBuildingAt(10, 10);
  const model = card(g);
  assert.equal(model.name, 'Koffie Cultuur');
  assert.deepEqual(model.links.map((l: any) => l.id), ['website', 'maps', 'osm']);
  assert.equal(model.building, null, 'a bare year is no story');
  assert.ok(g.lit.at(-1).front);
  g.host._clearLandmarkNotice();
  assert.equal(g.shown.at(-1), null);
  assert.equal(g.lit.at(-1), null);
});

test('a click on the storey above opens the building', () => {
  const g = game();
  g.host.hit = { ...g.host.hit, surface: { lngLat: AT, heightM: 7 } };
  g.host._inspectBuildingAt(10, 10);
  assert.equal(g.host._landmarkNotice.shop, undefined);
  assert.equal(g.host._landmarkNotice.name, 'Nieuwezijds Voorburgwal 133');
  assert.doesNotMatch(g.host._landmarkNotice.detail, /1635/);
});

test('the first click waits for the shops: the card turns into the shop when they land, unless it was closed', async () => {
  const g = game(); g.cold();
  g.host._inspectBuildingAt(10, 10);
  assert.equal(g.host._landmarkNotice.shop, undefined);
  await new Promise(r => setTimeout(r, 5));
  assert.equal(g.host._landmarkNotice.shop.entry.name, 'Koffie Cultuur');

  const closed = game(); closed.cold();
  closed.host._inspectBuildingAt(10, 10);
  await Promise.resolve();
  closed.host._clearLandmarkNotice();
  await new Promise(r => setTimeout(r, 5));
  assert.equal(closed.host._landmarkNotice, null);
});

test('a ride with questions names the street only once the player has it, and never while it is asked', () => {
  const g = game({ freeRide: false });
  g.host._inspectBuildingAt(10, 10);
  assert.equal(card(g).held, 'street');
  assert.ok(!JSON.stringify(g.shown.at(-1)).includes('Voorburgwal'));
  g.host._mapLabelNames.add('Nieuwezijds Voorburgwal');
  assert.equal(card(g).address, 'Nieuwezijds Voorburgwal 133');
  g.host.quizCandidateName = 'Nieuwezijds Voorburgwal';
  assert.equal(card(g).held, 'street');
  g.host.quizPromptName = 'Nieuwezijds Voorburgwal';
  assert.equal(card(g), undefined, 'no card while a question is open');
});

test('a delivery round keeps the address to itself', () => {
  const g = game({ freeRide: false, _delivery: {}, _mapLabelNames: new Set(['Nieuwezijds Voorburgwal']) });
  g.host._inspectBuildingAt(10, 10);
  assert.equal(card(g).held, 'delivery');
  assert.ok(!card(g).links.some((l: any) => l.id === 'maps' || l.id === 'osm'));
});

test('a searched shop opens by its key', async () => {
  const g = game();
  assert.equal(await g.host._openShopByKey(koffie.key, ...AT), true);
  assert.equal(card(g).name, 'Koffie Cultuur');
  assert.equal(await g.host._openShopByKey('nope', ...AT), false);
});
