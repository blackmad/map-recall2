/**
 * Lane shop-tenant-data-20261211: blank kit boards lettered (note 3f545a9d, Kinkerstraat 224-242), the kit dress chain
 * board in letters that read (note 989a4987, Intertoys), the kit room resolved like the street front (note 3ae2d40e,
 * Manoto), and gap fills two sources name in the default stale tier (note 4c8f913e, Jan Pieter IJsje).
 *   node --import tsx --test src/canalRecall/kitRetail/kitBoards.test.ts
 */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {blankBoardText, fillIntentSlots, kitChainLook, letterBlankSlot, liveShopOf, KIT_LETTER_CONTRAST, type KitRetailPand, type LiveShop, type ShopTemplateTable} from './kitRetail.ts';
import {kitShopOf, type KitShopTable} from './kitShop.ts';
import {roomFamilyForTemplate} from '../look/shopRoomAtlas.ts';
import {measuredBoard} from '../retailChainBoards.ts';
import {shopGapSureEnabled, sureGap, sureTierOf, type Evidence} from '../retailStaleness.ts';
import type {ShopfrontIntent} from '../buildingRecipe/intent.ts';

const live = (o: Partial<LiveShop> = {}): LiveShop => ({template: 'eatery', at: [4.86, 52.36], fsq: false, asOf: '2026-11-14', ...o});
const named: ShopfrontIntent = {colour: '#1c1c1a', fascia: false, name: 'Asian King', evidence: 'strip 2024-12-11'} as ShopfrontIntent;
const bare: ShopfrontIntent = {colour: '#e8e4dc', fascia: true, fasciaColour: '#e8e4dc', evidence: 'strip 2024-12-11'} as ShopfrontIntent;

test('blank boards: own read name first, then the live whole name; signs and logo-only strips stay', () => {
  assert.equal(blankBoardText(named, live({word: 'OTHER'}), true), 'ASIAN KING');
  assert.equal(blankBoardText(bare, live({word: 'IJSJE', full: 'Jan Pieter IJsje'}), true), 'JAN PIETER IJSJE');
  assert.equal(blankBoardText(bare, live({word: 'ROZ'}), true), 'ROZ');
  assert.equal(blankBoardText(bare, live({word: 'ROZ'}), false), null, 'not the pand slot (multi-shop): no live name');
  assert.equal(blankBoardText(bare, null, true), null);
  assert.equal(blankBoardText({...named, sign: {text: 'ASIAN KING', textColour: 'white'}} as ShopfrontIntent, null, true), null);
  assert.equal(blankBoardText({...bare, evidence: 'strip; logo only'} as ShopfrontIntent, live({word: 'ROZ'}), true), null);
  const g = letterBlankSlot(named, 'ASIAN KING');
  assert.deepEqual(g.sign, {text: 'ASIAN KING', textColour: '#f0ece4', mount: 'glazing', span: 0.7});
  assert.equal(letterBlankSlot(bare, 'X').sign!.textColour, '#1c1c1a', 'dark letters on a light board');
  assert.equal(letterBlankSlot(bare, 'X').sign!.mount, undefined, 'a fascia carries the sign');
});

test('fillIntentSlots: letterBlank letters; absent, the same objects come back', () => {
  const intents: {pandId: string; fronts: {shopfront?: ShopfrontIntent}[]}[] = [{pandId: '1', fronts: [{shopfront: named}]}, {pandId: '2', fronts: [{shopfront: bare}]}, {pandId: '3', fronts: [{}]}];
  const pands = new Map<string, KitRetailPand>([['2', {live: live({word: 'IJSJE', full: 'Jan Pieter IJsje'}), sides: []}]]);
  const off = fillIntentSlots(intents, () => '2024-12-11', {pands});
  assert.equal(off.intents[0], intents[0]);
  assert.equal(off.intents[2], intents[2]);
  assert.equal(off.intents[1].fronts[0].shopfront!.sign!.text, 'IJSJE', 'the existing live fill: the board word');
  const on = fillIntentSlots(intents, () => '2024-12-11', {pands, letterBlank: true}).intents;
  assert.equal(on[0].fronts[0].shopfront!.sign!.text, 'ASIAN KING');
  assert.equal(on[1].fronts[0].shopfront!.sign!.text, 'JAN PIETER IJSJE');
  assert.equal(on[2], intents[2]);
  // A live-fresher name takes the whole name.
  const old = {pandId: '2', fronts: [{shopfront: {...named, name: 'Old Shop', evidence: 'strip 2020-01-01'} as ShopfrontIntent}]};
  assert.equal(fillIntentSlots([old], () => '2020-01-01', {pands, letterBlank: true}).intents[0].fronts[0].shopfront!.sign!.text, 'JAN PIETER IJSJE');
  assert.equal(fillIntentSlots([old], () => '2020-01-01', {pands}).intents[0].fronts[0].shopfront!.sign!.text, 'IJSJE');
});

test('live rows carry the whole name from `names`, never for a chain row', () => {
  const t: ShopTemplateTable = {source: 'Overpass 2026-11-14', templates: ['gelato'], buildings: {'NL.IMBAG.Pand.1': [0, 4.86, 52.36, 'IJSJE'], 'NL.IMBAG.Pand.2': [0, 4.86, 52.36, '@ijscuypje']}, names: {'NL.IMBAG.Pand.1': 'JAN PIETER IJSJE', 'NL.IMBAG.Pand.2': 'X'}};
  assert.equal(liveShopOf(t, '1')!.full, 'JAN PIETER IJSJE');
  assert.equal(liveShopOf(t, '2')!.full, undefined);
  assert.equal(liveShopOf({...t, names: undefined}, '1')!.full, undefined);
});

test('kit chain board: measured board, letters that read (Intertoys)', () => {
  const m = measuredBoard('intertoys')!;
  const k = kitChainLook({word: 'Intertoys', fascia: '#4a5553', letters: '#000000'}, m);
  assert.equal(k.fascia, '#374444');
  assert.equal(k.letters, '#f2c919');
  // No measurement, table letters within the contrast floor: black or white.
  assert.equal(kitChainLook({word: 'KFC', fascia: '#2b2b2b', letters: '#201020'}).letters, '#f0ece4');
  // Readable table letters stay.
  assert.equal(kitChainLook({word: 'Lidl', fascia: '#0050aa', letters: '#fff000'}).letters, '#fff000');
  assert.ok(KIT_LETTER_CONTRAST > 0);
});

test('kit room: the street front resolution (trade, refinement, successor, goods); restaurants get tables with shopRooms2', () => {
  const t: KitShopTable = {source: 'x', templates: ['eatery', 'famGoods', 'famServices'], buildings: {
    'NL.IMBAG.Pand.1': [0, 4.87, 52.37, 'MANOTO'], 'NL.IMBAG.Pand.2': [1, 4.86, 52.36], 'NL.IMBAG.Pand.3': [2, 4.86, 52.36, 'MAKELAAR']},
    stale: {'NL.IMBAG.Pand.2': ['gelato', 4.86, 52.36, 'JAN PIETER IJSJE']}, gapSure: ['NL.IMBAG.Pand.2'], trade: {'NL.IMBAG.Pand.3': 'estateAgent'}};
  assert.deepEqual(kitShopOf(t, '1'), {template: 'eatery', goods: 'dining'});
  assert.equal(kitShopOf(t, '2')!.template, 'gelato');
  assert.equal(kitShopOf(t, '2', {stale: () => false})!.template, 'famGoods');
  assert.equal(kitShopOf(t, '3', {trades: true})!.template, 'estateAgent');
  assert.equal(kitShopOf(t, '3', {trades: false})!.template, 'famServices');
  assert.equal(kitShopOf(t, '9'), null);
  const g = globalThis as {__canalRecallShopRooms2?: boolean};
  g.__canalRecallShopRooms2 = true;
  try {
    const s = kitShopOf(t, '1')!;
    assert.equal(roomFamilyForTemplate(s.template, s.goods), 'diningRoom');
  } finally { delete g.__canalRecallShopRooms2; }
});

test('gap fills two sources name join the default tier', () => {
  const fsq: Evidence = {source: 'fsq', id: 'f', name: 'Jan Pieter IJsje', d: 2, addr: 'Jan Pieter Heijestraat 115', date: '2024-07-26'};
  const ov: Evidence = {source: 'overture', id: 'o', name: 'Jan Pieter Ijsje', d: 5, addr: 'JAN PIETER HEIJESTRAAT 115', status: 'open', conf: 0.95, via: ['BrightQuery', 'Overture']};
  assert.ok(sureGap(fsq, [fsq, ov]));
  assert.ok(!sureGap(fsq, [fsq]), 'one source');
  assert.ok(!sureGap(fsq, [fsq, {...ov, status: 'permanently_closed'}]));
  assert.ok(!sureGap(fsq, [fsq, {...ov, d: 9}]), 'too far');
  assert.ok(!sureGap(fsq, [{...fsq, date: '2023-01-01'}, ov]), 'stale sighting');
  assert.deepEqual([...sureTierOf({staleSure: ['a'], gapSure: ['b']}, true)], ['a', 'b']);
  assert.deepEqual([...sureTierOf({staleSure: ['a'], gapSure: ['b']}, false)], ['a']);
  assert.equal(shopGapSureEnabled('?shopGapSure=0'), false);
  assert.equal(shopGapSureEnabled(null), true);
});
