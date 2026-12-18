// Lane retail-r2-20261129: the independents' second round (retailIndependents.ts INDIE_R2, retailIndie2.ts), the second
// goods block (retailGoods.ts GOODS_KINDS_2), the generic blade sign's height (shopSignature.ts bladeBand) and chain
// boards in their measured colour (retailChainBoards.ts). Each switch off is byte-identical to before.
//   node --import tsx --test src/canalRecall/retailR2.test.ts
// Lane r25-c-shop-looks-20261129: these pin rounds 2 and 3, which round 4 (`?retailIndie3`) shadows for the salon;
// retailIndie3.test.ts covers round 4 on.
(globalThis as { __canalRecallRetailIndie3?: boolean }).__canalRecallRetailIndie3 = false;
(globalThis as { __canalRecallGlassName?: boolean }).__canalRecallGlassName = false; // glassName.ts: these pin the fascia lettering
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { retailIndie2Enabled } from './retailIndie2.js';
import { INDIE_LOOKS, INDIE_R2, INDIE_R2_ACCEPTED, indieDrawn, indieTemplateForTags } from './retailIndependents.js';
import { TEMPLATE_LOOKS, templateForTags } from './retailTemplates.js';
import { GOODS_KINDS_2, goodsCell, isGoods2 } from './retailGoods.js';
import { goods2Base, retailPageCount } from './retailPages.js';
import { retailLogoLayer } from './retailLogos.js';
import { FRONT, retailFrontTris } from './retailFront.js';
import { BLADE, bladeBand, signBladeEnabled } from './shopSignature.js';
import { chainBoardEnabled, chainBoardFix, measuredBoard } from './retailChainBoards.js';
import { RETAIL_CHAINS } from './retailChains.js';
import { ORIGIN, meshBuildingFor, type Feature } from './threeBuildingFeatures.js';

const g = globalThis as { __canalRecallRetailIndie2?: boolean; __canalRecallChainBoard?: boolean; __canalRecallRetailReal?: boolean };
const withR2 = <T>(on: boolean, f: () => T): T => { g.__canalRecallRetailIndie2 = on; try { return f(); } finally { delete g.__canalRecallRetailIndie2; } };
const withBoard = <T>(on: boolean, f: () => T): T => { g.__canalRecallChainBoard = on; try { return f(); } finally { delete g.__canalRecallChainBoard; } };
const KX = 111_320 * Math.cos(ORIGIN.lat * Math.PI / 180), KY = 110_540;
const box = (x: number, y: number, w: number, d: number): number[][] => [[x, y], [x + w, y], [x + w, y + d], [x, y + d], [x, y]].map(([a, b]) => [ORIGIN.lng + a / KX, ORIGIN.lat + b / KY]);
const shop = (id: string, extra: Record<string, unknown>): Feature => ({ type: 'Feature', properties: { id: `NL.IMBAG.Pand.${id}`, height: 14, minHeight: 0, shopKind: 'shopWindow', ...extra }, geometry: { type: 'Polygon', coordinates: [box(0, 0, 7, 12)] } } as unknown as Feature);

test('flags: on by default, URL beats env', () => {
  for (const f of [retailIndie2Enabled, signBladeEnabled, chainBoardEnabled]) { assert.equal(f(null, null), true); assert.equal(f('', '0'), false); }
  assert.equal(retailIndie2Enabled('?retailIndie2=0', '1'), false);
  assert.equal(signBladeEnabled('?signBlade=0', '1'), false);
  assert.equal(chainBoardEnabled('?chainBoard=0', '1'), false);
});

// The census's next categories (high-street census 2026-11-28, generic fronts on 22 streets), each on a named front.
test('classifier: jewellers, furniture and interior, laundries and dry cleaners, vishandels; off: none', () => {
  const cases: Array<[Record<string, string>, string]> = [
    [{ shop: 'jewelry', name: 'Wirin Juwelier' }, 'jeweller'], // Ferdinand Bolstraat, pand 0363100012159334
    [{ shop: 'watches', name: 'Horloge' }, 'jeweller'],
    [{ shop: 'furniture', name: 'Moooi' }, 'furnishing'], // Utrechtsestraat, pand 0363100012182334
    [{ shop: 'interior_decoration', name: 'Contempera' }, 'furnishing'], // Overtoom, pand 0363100012107058
    [{ shop: 'laundry', name: 'Wassalon Overtoom' }, 'laundry'], // pand 0363100012157800
    [{ shop: 'dry_cleaning', name: 'Centraal Stomerij' }, 'laundry'], // Overtoom, pand 0363100012160855
    [{ shop: 'seafood', name: 'Vishandel Molenaar' }, 'fishmonger'], // Albert Cuypstraat, pand 0363100012163639
  ];
  withR2(true, () => { for (const [tags, want] of cases) assert.equal(templateForTags(tags), want, JSON.stringify(tags)); });
  withR2(false, () => { for (const [tags] of cases) { assert.equal(indieTemplateForTags(tags), null); assert.equal(templateForTags(tags), null); } });
  // Round 1's classes are unchanged by the switch.
  for (const on of [true, false]) withR2(on, () => assert.equal(templateForTags({ amenity: 'restaurant', name: 'Pastai' }), 'eatery'));
});

test('acceptance: round 2 draws its accepted templates only with retailIndie2 on; off is round 1 (eatery, salon held)', () => {
  for (const t of INDIE_R2) {
    withR2(true, () => assert.equal(indieDrawn(t), INDIE_R2_ACCEPTED.has(t), t));
    withR2(false, () => assert.equal(indieDrawn(t), false, t));
  }
  withR2(false, () => assert.equal(indieDrawn('takeaway'), true));
});

test('looks: eatery and salon re-looked only with retailIndie2 on (no board, name on the glass); the second block has its kinds', () => {
  g.__canalRecallRetailReal = true;
  try {
    withR2(false, () => { assert.equal(TEMPLATE_LOOKS.eatery.board, undefined); assert.equal(TEMPLATE_LOOKS.eatery.glassWord, undefined); });
    withR2(true, () => {
      for (const t of ['eatery', 'beautySalon'] as const) assert.equal(TEMPLATE_LOOKS[t].board, 'frame', t);
      assert.equal(TEMPLATE_LOOKS.eatery.glassWord, undefined, 'eatery: the name on the board (blind)');
      // Round 3 (retailR3.ts `salon3`) re-looks the salon again; round 2's glass name stands with it off.
      (g as { __canalRecallSalon3?: boolean }).__canalRecallSalon3 = false;
      try { assert.ok(TEMPLATE_LOOKS.beautySalon.glassWord, 'salon: the name on the glass (held)'); } finally { delete (g as { __canalRecallSalon3?: boolean }).__canalRecallSalon3; }
      if (INDIE_R2_ACCEPTED.has('eatery')) assert.equal(TEMPLATE_LOOKS.eatery.goods, 'dining');
    });
  } finally { delete g.__canalRecallRetailReal; }
  for (const t of ['jeweller', 'furnishing', 'laundry', 'fishmonger'] as const) assert.ok(isGoods2(INDIE_LOOKS[t].goods!), t);
  const rects = new Set<string>();
  for (const k of GOODS_KINDS_2) { const c = goodsCell(k); assert.equal(c.block, 2); assert.equal(c.page, 0); rects.add(c.rect.join()); for (const v of c.rect) assert.ok(v > 0 && v < 1, k); }
  assert.equal(rects.size, GOODS_KINDS_2.length);
});

test('pages: the second block sits after the fillers (every earlier layer keeps its index), under 256, and only with the switch', async () => {
  const { shopRoomLayers } = await import('./look/shopRoomAtlas.js');
  const first = retailLogoLayer()!;
  assert.equal(retailPageCount(true, true, false), goods2Base(true) + shopRoomLayers());
  assert.equal(retailPageCount(true, true, true), goods2Base(true) + 1 + shopRoomLayers());
  assert.equal(retailPageCount(false, true, true), 2);
  assert.ok(first + retailPageCount(true, true, true) - 1 < 256, `last layer ${first + retailPageCount(true, true, true) - 1}`);
});

test('the eatery front: a dark head board in the frame colour with the name lettered on it', () => {
  g.__canalRecallRetailReal = true;
  try {
    withR2(true, () => {
      const e = { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: -1 };
      const tris = retailFrontTris({ template: 'eatery', seed: 'pastai', word: 'PASTAI', letters: 99, goods: 300, goods2: 400, faces: 500 }, e, 0.3, 6.3, 0, 3.6);
      const top = Math.min(Math.max(2.8, 3.6), 4.6) - FRONT.fasciaGapM, bottom = top - FRONT.fasciaM;
      const letters = tris.filter(t => (t.layer ?? 0) >= 500);
      assert.ok(letters.length > 0, 'the name is lettered');
      for (const t of letters) for (const p of t.p) assert.ok(p[2] > bottom - 0.05 && p[2] < top + 0.05, `letter at ${p[2].toFixed(2)} m, board ${bottom.toFixed(2)}-${top.toFixed(2)}`);
      assert.ok(tris.some(t => t.layer === 400), 'dining goods drawn from the second block');
    });
  } finally { delete g.__canalRecallRetailReal; }
});

test('byte-identical off: with retailIndie2=0 a staged round-2 front draws as the unstaged pand, and the eatery as round 1', () => {
  for (const t of ['jeweller', 'furnishing', 'laundry', 'fishmonger', 'eatery', 'beautySalon']) {
    const stamp = { shopTemplate: [t, ORIGIN.lng + 3.5 / KX, ORIGIN.lat, 'WIRIN'] };
    const off = withR2(false, () => JSON.stringify(meshBuildingFor(shop('0363100012159334', stamp), 'photo')));
    const plain = withR2(false, () => JSON.stringify(meshBuildingFor(shop('0363100012159334', {}), 'photo')));
    assert.equal(off, plain, `${t}: off differs from unstaged`);
    const on = withR2(true, () => meshBuildingFor(shop('0363100012159334', stamp), 'photo'));
    if (INDIE_R2_ACCEPTED.has(t as never)) { assert.equal(on?.retailFront?.template, t, `${t}: on draws`); assert.ok(on?.retailFront?.goods2 !== undefined, `${t}: second block layer`); }
  }
});

// Round 1's judge (5 of 23 sheets): the generic front's blade hung across the first-floor window.
test('blade: board and bracket stay within BLADE.overStoreyM of the storey line; off is the old band', () => {
  for (const groundM of [2.9, 3.2, 3.6, 4.5]) {
    const zt = Math.max(2.9, Math.min(3.6, groundM - 0.1));
    const [b0, b1] = bladeBand(0, groundM, zt, true);
    assert.ok(b1 + BLADE.bracketM <= groundM + BLADE.overStoreyM + 1e-9, `${groundM}: top ${b1}`);
    assert.ok(b1 - b0 >= BLADE.minM - 1e-9, `${groundM}: height ${b1 - b0}`);
    assert.deepEqual(bladeBand(0, groundM, zt, false), [zt + 0.25, zt + 0.25 + BLADE.boardM]);
  }
});

// David's note e285e8bf and round 1's judge: Holland & Barrett, Ferdinand Bolstraat 85 (pand 0363100012236698) is a dark
// board in the panoramas but drew white (its table board came off a transparent logo).
test('chain board: H&B takes its measured board, Vomar and Primera carry theirs in their table; a matching or unmeasured chain is unchanged', () => {
  const hb = chainBoardFix('holland-and-barrett', RETAIL_CHAINS['holland-and-barrett'])!;
  assert.equal(hb.fascia, '#202220'); assert.equal(hb.letters, '#f4f4f0');
  // 2026-12-10: Vomar's measured red now sits in its table board (chain-overrides.json), so no fix is needed and its logo shows.
  assert.equal(RETAIL_CHAINS.vomar.fascia, '#d9262e'); assert.equal(chainBoardFix('vomar', RETAIL_CHAINS.vomar), undefined);
  // 2026-12-11 (lane shops-onesource): Primera's measured blue moved into its table too, so its yellow VP logo shows.
  assert.equal(RETAIL_CHAINS.primera.fascia, '#1e3c96'); assert.equal(chainBoardFix('primera', RETAIL_CHAINS.primera), undefined);
  assert.equal(chainBoardFix('domino-s', RETAIL_CHAINS['domino-s']), undefined, 'measured and already close');
  assert.equal(measuredBoard('subway'), undefined, 'letters on the wall: no board measured');
  assert.equal(chainBoardFix('lidl', RETAIL_CHAINS.lidl), undefined, 'seen once: not acted on');
});

test('e285e8bf: the H&B front draws a dark lettered board and no logo; off keeps the table board and logo (pand 0363100012236698)', () => {
  const f = shop('0363100012236698', { shopKind: 'groundShop', shopTemplate: ['chemist', ORIGIN.lng + 4 / KX, ORIGIN.lat, '@holland-and-barrett'] });
  const on = withBoard(true, () => meshBuildingFor(f, 'photo')), off = withBoard(false, () => meshBuildingFor(f, 'photo'));
  if (!off?.retailFront?.chain) return; // chemist not drawn under this build's flags: nothing to compare
  assert.equal(on?.retailFront?.chain?.fascia, '#202220');
  assert.equal(on?.retailFront?.logo, undefined);
  assert.equal(off.retailFront.chain.fascia, '#ffffff');
});
