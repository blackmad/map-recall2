// Lane r25-d-shop-hosting-20261129: shops across buildings and the BAG fill (shopSpan.ts). The span finder, the
// mesher's run arithmetic, the fill's choice, both flags, byte-identity off, and the staged extract's Jan Pieter
// Heijestraat regressions (data/retail-ground/shop-templates.json, built by scripts/retail-ground/build-templates.ts).
//   node --import tsx --test src/canalRecall/shopSpan.test.ts
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fillTemplate, ringsTouch, shopFillEnabled, shopSpanEnabled, spanOf, spanOnRun, type SpanCandidate } from './shopSpan.js';
import { decorateShopTemplate, setShopTemplates, type ShopTemplateExtract } from './shopfronts.js';
import { ORIGIN, buildFeatureChunk, meshBuildingFor, type Feature } from './threeBuildingFeatures.js';
import { RETAIL_TEMPLATES } from './retailTemplates.js';

test('flags: on by default, URL beats env', () => {
  assert.equal(shopSpanEnabled(null, null), true);
  assert.equal(shopSpanEnabled('?shopSpan=0', '1'), false);
  assert.equal(shopSpanEnabled('', '0'), false);
  assert.equal(shopFillEnabled(null, null), true);
  assert.equal(shopFillEnabled('?a=1&shopFill=0', null), false);
  assert.equal(shopFillEnabled('?shopFill=1', '0'), true);
});

// Houses 6 m wide along a street on y = 0 (the fronts are the south walls), counter-clockwise rings.
const house = (id: string, x: number, w = 6, setback = 0): SpanCandidate => {
  const y = setback, ring: Array<[number, number]> = [[x, y], [x + w, y], [x + w, y + 12], [x, y + 12], [x, y]];
  return { id, ring, fronts: [{ x0: x, y0: y, x1: x + w, y1: y }] };
};

test('ringsTouch: party walls touch, a gap does not', () => {
  assert.equal(ringsTouch(house('a', 0).ring, house('b', 6).ring), true);
  assert.equal(ringsTouch(house('a', 0).ring, house('b', 7).ring), false);
});

test('spanOf: chains touching free neighbours on the street line, in street order', () => {
  const h = house('h', 6), sp = spanOf(h, h.fronts[0], [house('c', 18), house('a', 0), house('b', 12)], () => true);
  assert.deepEqual(sp?.members, ['a', 'h', 'b', 'c']);
  assert.deepEqual(sp?.from, [0, 0]); assert.deepEqual(sp?.to, [24, 0]);
});

test('spanOf: a neighbour with another business breaks the chain; a set-back or detached one never joins', () => {
  const h = house('h', 0);
  // b holds another business: c (beyond it) no longer touches the chain.
  assert.equal(spanOf(h, h.fronts[0], [house('b', 6), house('c', 12)], id => id !== 'b'), null);
  assert.equal(spanOf(h, h.fronts[0], [house('s', 6, 6, 5)], () => true), null, 'front 5 m back off the line');
  assert.equal(spanOf(h, h.fronts[0], [house('d', 8)], () => true), null, 'a 2 m gap');
  // Only the wanted neighbours join (a free house nobody named stays out).
  assert.deepEqual(spanOf(h, h.fronts[0], [house('b', 6)], () => true)?.members, ['h', 'b']);
});

test('spanOnRun: the whole run, joins without end posts, one lettered board centred on the span', () => {
  // Three 6 m members; the span runs 0..18 on the street. The middle member (run 6..12, own frame 0..6) holds the middle.
  const mid = spanOnRun(6, -6, 12);
  assert.deepEqual([mid.s0, mid.s1, mid.joinStart, mid.joinEnd], [0, 6, true, true]);
  assert.deepEqual(mid.word, [-1.5, 7.5]);
  // The first member: post at its start, a join at its end, no letters.
  const first = spanOnRun(6, 0, 18);
  assert.deepEqual([first.s0, first.s1, first.joinStart, first.joinEnd, first.word], [0, 6, false, true, null]);
  // Two members: the middle is the party wall, owned by the second (its run's start counts, the first's end does not).
  assert.equal(spanOnRun(6, 0, 12).word, null);
  assert.ok(spanOnRun(6, -6, 6).word);
  // A long span letters at most 4.5 m either side of the middle.
  const w = spanOnRun(6, -21, 27).word!; assert.ok(Math.abs(w[1] - w[0] - 9) < 1e-9);
});

test('fillTemplate: vacant first, then the larger BAG shop function', () => {
  assert.equal(fillTemplate(true, 0, 0), 'vacant');
  assert.equal(fillTemplate(false, 80, 0), 'famGoods');
  assert.equal(fillTemplate(false, 0, 120), 'famHoreca');
  assert.equal(fillTemplate(false, 60, 120), 'famHoreca');
  assert.equal(fillTemplate(false, 0, 0), null);
  assert.ok((RETAIL_TEMPLATES as readonly string[]).includes('vacant'));
});

// ---- decorator and mesh: byte-identical off
const KX = 111_320 * Math.cos(ORIGIN.lat * Math.PI / 180), KY = 110_540;
const ll = (x: number, y: number) => [ORIGIN.lng + x / KX, ORIGIN.lat + y / KY];
const box = (x: number, w: number): number[][] => [[x, 0], [x + w, 0], [x + w, 12], [x, 12], [x, 0]].map(([a, b]) => ll(a, b));
const ID = (n: number) => `NL.IMBAG.Pand.036310001299990${n}`;
const pand = (n: number): Feature => ({ type: 'Feature', properties: { id: ID(n), height: 14, minHeight: 0, shopKind: 'groundShop' }, geometry: { type: 'Polygon', coordinates: [box(n * 6, 6)] } } as Feature);
const T = (t: string) => RETAIL_TEMPLATES.indexOf(t as never);
const base: ShopTemplateExtract = { version: 1, templates: [...RETAIL_TEMPLATES], buildings: { [ID(1)]: [T('bike'), ...ll(9, 0), 'WIEL TOT WIEL'] as never } };
const spanned: ShopTemplateExtract = {
  ...base,
  buildings: { ...base.buildings, [ID(0)]: [T('bike'), ...ll(3, 0), 'WIEL TOT WIEL'] as never, [ID(2)]: [T('famGoods'), ...ll(15, 0)] as never },
  spans: Object.fromEntries([0, 1].map(n => [ID(n), [...ll(0, 0), ...ll(12, 0)]])) as never, spanAdded: [ID(0)], fill: [ID(2)],
};
const g = globalThis as { __canalRecallShopSpan?: boolean; __canalRecallShopFill?: boolean };
const draw = (x: ShopTemplateExtract, on: boolean) => {
  g.__canalRecallShopSpan = on; g.__canalRecallShopFill = on; setShopTemplates(x);
  try {
    const fs = [0, 1, 2].map(n => decorateShopTemplate(pand(n)));
    const digest = (['walls', 'extras'] as const).map(m => { const h = createHash('sha1'); for (const [k, v] of Object.entries(buildFeatureChunk(fs, 'photo', m) as never as Record<string, unknown>).sort()) if (ArrayBuffer.isView(v)) { h.update(k); h.update(new Uint8Array(v.buffer, v.byteOffset, v.byteLength)); } return h.digest('hex'); }).join('/');
    return { f: JSON.stringify(fs), mesh: fs.map(f => meshBuildingFor(f, 'photo')), digest };
  } finally { setShopTemplates(null); delete g.__canalRecallShopSpan; delete g.__canalRecallShopFill; }
};

test('byte-identical off: ?shopSpan=0 and ?shopFill=0 draw the extract without spans or fill rows', () => {
  const plain = draw(base, false), off = draw(spanned, false);
  assert.equal(off.f, plain.f);
  assert.equal(off.digest, plain.digest);
  const on = draw(spanned, true);
  assert.notEqual(on.digest, plain.digest);
  assert.equal(on.mesh[0]?.retailFront?.template, 'bike');
  assert.ok(on.mesh[0]?.retailFront?.span && on.mesh[1]?.retailFront?.span, 'both members carry the run');
  assert.equal(on.mesh[2]?.retailFront?.template, 'famGoods');
  assert.equal(on.mesh[2]?.retailFront?.span, undefined);
});

test('vacant: an OSM-vacant fill row draws the papered front with an agent board', () => {
  const x: ShopTemplateExtract = { ...base, buildings: { ...base.buildings, [ID(2)]: [T('vacant'), ...ll(15, 0)] as never }, fill: [ID(2)] };
  const on = draw(x, true);
  assert.equal(on.mesh[2]?.retailFront?.template, 'vacant');
  assert.equal(draw(x, false).digest, draw(base, false).digest);
});

// ---- the staged extract: Jan Pieter Heijestraat's named regressions
const staged = JSON.parse(readFileSync(new URL('../../data/retail-ground/shop-templates.json', import.meta.url), 'utf8')) as ShopTemplateExtract;
const P = (n: string) => `NL.IMBAG.Pand.0363100012${n}`;
const tpl = (n: string) => { const r = staged.buildings[P(n)]; return r ? staged.templates[r[0]] : null; };

test('JPH staged: the four (c) join failures draw their business on its own pand', () => {
  assert.equal(tpl('165487'), 'butcher', 'Arzu, 124-H');
  assert.equal(tpl('166256'), 'toko', 'Warung Celebes, 131A');
  assert.equal(staged.buildings[P('166256')][3], 'WARUNG CELEBES');
  assert.equal(tpl('156754'), 'hairdresser', 'Tony Hairstyling, 131-H');
  assert.equal(tpl('159905'), 'bike', 'Wiel tot Wiel, 158');
  assert.equal(tpl('158034'), 'eatery', 'Night Kitchen, 172-H');
});

test('JPH staged: Wiel tot Wiel spans 154-160, Night Kitchen 170-172, Albert Heijn its seven bays', () => {
  for (const n of ['114626', '159905', '159965', '236639']) { assert.equal(tpl(n), 'bike', n); assert.ok(staged.spans?.[P(n)], n); }
  for (const n of ['158034', '158033']) { assert.equal(tpl(n), 'eatery', n); assert.ok(staged.spans?.[P(n)], n); }
  const ah = ['163879', '236166', '236184', '236322', '236965', '237087', '237154'];
  for (const n of ah) { assert.equal(tpl(n), 'ah', n); assert.ok(staged.spans?.[P(n)], n); }
  assert.equal(new Set(ah.map(n => JSON.stringify(staged.spans![P(n)]))).size, 1, 'one run for the whole supermarket');
});

test('JPH staged: hosting by BAG address (Roz 119-H, BBrood 115, Abyssinia 190-H, Body & Beauty 150)', () => {
  assert.equal(tpl('099777'), 'doner');
  assert.equal(tpl('161873'), 'bakery');
  assert.equal(tpl('237073'), 'eatery'); assert.equal(staged.buildings[P('237073')][3], 'ABYSSINIA');
  assert.equal(tpl('164915'), 'drugstore', 'Body & Beauty is one building, 150');
  assert.equal(tpl('164223'), 'electronics', 'Electro-Walst, 152');
  assert.equal(staged.spans?.[P('164915')], undefined, 'no Body & Beauty span: 152 holds Electro-Walst');
});

test('JPH staged: fronts no source names fall back by BAG function', () => {
  for (const n of ['121222', '161535']) { assert.equal(tpl(n), 'famGoods', n); assert.ok(staged.fill?.includes(P(n)), n); }
});
