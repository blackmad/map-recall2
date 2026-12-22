// Cuisine-specific restaurant storefronts & generic storefront upgrades (`?shopKinds2`, `?shopUpgrades`).
import test from 'node:test';
import assert from 'node:assert/strict';
import { CUISINE_TEMPLATES, cuisineTemplateForTags, refinedTemplateForTags } from './shopKinds2.js';
import { INDIE_LOOKS } from './retailIndependents.js';
import { TEMPLATE_FAMILY } from './shopCategoryTable.js';
import { roomFamily2 } from './look/shopRoomAtlas.js';
import { archetypeFor, buildInteriorRecord, meshCount, roomThemeFor } from './shopProps/archetypes/index.js';
import { cafeBench, planterBox, PROP_COST } from './shopProps/props.js';
import { outsideProps, SHOP_PROPS_3D, shopPropsFor, type ShopPropsSpec } from './shopProps/layout.js';
import { FRONT, retailDoor, retailFrontTris, retailWindowBays, type RetailFrontInput } from './retailFront.js';

const wall = { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: 1 };

test('cuisine classifier routes Amsterdam OSM cuisines and leaves doner/toko/frites/pancake untouched', () => {
  assert.equal(cuisineTemplateForTags({ amenity: 'restaurant', cuisine: 'italian', name: 'Pane e Vino' }), 'pizzeria');
  assert.equal(cuisineTemplateForTags({ amenity: 'fast_food', cuisine: 'pizza', name: 'Palinuro' }), 'pizzeria');
  assert.equal(cuisineTemplateForTags({ amenity: 'restaurant', cuisine: 'italian_pizza', name: 'Bella Napoli' }), 'pizzeria');
  assert.equal(cuisineTemplateForTags({ amenity: 'restaurant', cuisine: 'japanese;ramen', name: 'Takeya' }), 'japanese');
  assert.equal(cuisineTemplateForTags({ amenity: 'restaurant', cuisine: 'chinese', name: 'New King' }), 'asian');
  assert.equal(cuisineTemplateForTags({ amenity: 'restaurant', cuisine: 'indian', name: 'Indian Hut' }), 'indian');
  assert.equal(cuisineTemplateForTags({ amenity: 'restaurant', cuisine: 'argentinian', name: 'Buenos Aires' }), 'steakhouse');
  assert.equal(cuisineTemplateForTags({ amenity: 'fast_food', cuisine: 'burger', name: 'Burger Bar' }), 'steakhouse');
  assert.equal(cuisineTemplateForTags({ amenity: 'restaurant', cuisine: 'mexican', name: 'Los Pilones' }), 'mexican');
  // Dedicated templates keep their rows
  assert.equal(cuisineTemplateForTags({ amenity: 'fast_food', cuisine: 'kebab', name: 'Döner King' }), null);
  assert.equal(cuisineTemplateForTags({ amenity: 'restaurant', cuisine: 'indonesian', name: 'Toko Dun Yong' }), null);
  assert.equal(cuisineTemplateForTags({ amenity: 'fast_food', cuisine: 'friture', name: 'Vleminckx' }), null);
  assert.equal(cuisineTemplateForTags({ amenity: 'restaurant', cuisine: 'pancake', name: 'Pancakes Amsterdam' }), null);
  // refinedTemplateForTags delegates cleanly
  assert.equal(refinedTemplateForTags({ amenity: 'restaurant', cuisine: 'sushi', name: 'Tanuki' }), 'japanese');
});

test('all 6 cuisine templates have dining goods, horeca family, diningRoom parallax, and 3D interior recipes', () => {
  for (const tpl of CUISINE_TEMPLATES) {
    assert.equal(INDIE_LOOKS[tpl].goods, 'dining', `${tpl} keeps dining goods`);
    assert.equal(TEMPLATE_FAMILY[tpl], 'horeca', `${tpl} belongs to horeca family`);
    assert.equal(roomFamily2(tpl), 'diningRoom', `${tpl} maps to diningRoom parallax`);
    const arch = archetypeFor(tpl);
    assert.equal(arch, tpl, `${tpl} resolves to its own archetype`);
    for (let v = 0; v < 4; v++) {
      const theme = roomThemeFor(arch, v);
      assert.ok(theme.wall > 0 && theme.frame > 0, `${tpl} v=${v} has a valid room theme`);
      const rec = buildInteriorRecord(arch, 1.8, 0, 2.7, { name: tpl.toUpperCase() }, v);
      assert.ok(meshCount(rec) >= 12, `${tpl} v=${v} builds rich 3D interior (${meshCount(rec)} meshes)`);
    }
  }
});

test('new generic pavement props match PROP_COST and respect pavement depth', () => {
  assert.equal(cafeBench().length, PROP_COST.cafeBench);
  assert.equal(planterBox().length, PROP_COST.planterBox);
  const g = globalThis as { __canalRecallShopUpgrades?: boolean };
  try {
    g.__canalRecallShopUpgrades = true;
    const spec = shopPropsFor('eatery');
    assert.ok(spec?.outside && spec.outside.length > 0, 'eatery gets outside upgrade props');
    const wide = outsideProps(spec!, [[0.2, 4.8]], 'pand-eatery', 2.0);
    assert.ok(wide.length > 0, 'wide pavement places bench/planters');
    const narrow = outsideProps(spec!, [[0.2, 4.8]], 'pand-eatery', 0.8);
    assert.equal(narrow.length, 0, 'narrow pavement (<1.0 m) stays clear');
    g.__canalRecallShopUpgrades = false;
    const offSpec = shopPropsFor('eatery');
    assert.equal(offSpec?.outside, undefined, 'shopUpgrades=0 omits outside upgrade props');
  } finally {
    delete g.__canalRecallShopUpgrades;
  }
});

test('shopUpgrades adds menukast, sconces, noren/frosted dressing in near mode and stays off in far mode or flag=0', () => {
  const g = globalThis as { __canalRecallShopUpgrades?: boolean };
  const make = (template: RetailFrontInput['template'], far = false): RetailFrontInput => ({
    template,
    word: 'TEST',
    seed: 'pand-upgrade-test',
    far,
    pavementM: 2.0,
  });
  try {
    g.__canalRecallShopUpgrades = false;
    const jpOff = retailFrontTris(make('japanese'), wall, 0, 6, 0, 3.6);
    const offOffice = retailFrontTris(make('office'), wall, 0, 6, 0, 3.6);
    g.__canalRecallShopUpgrades = true;
    const jpOn = retailFrontTris(make('japanese'), wall, 0, 6, 0, 3.6);
    const onOffice = retailFrontTris(make('office'), wall, 0, 6, 0, 3.6);
    const jpFar = retailFrontTris(make('japanese', true), wall, 0, 6, 0, 3.6);
    assert.ok(jpOn.length > jpOff.length, `japanese near front adds menukast/sconces/noren/planters (${jpOn.length} > ${jpOff.length})`);
    assert.ok(onOffice.length > offOffice.length, `office near front adds frosted privacy band (${onOffice.length} > ${offOffice.length})`);
    // Paper menu card appears on japanese front when upgrades are on
    assert.ok(jpOn.some(t => !t.lit && t.hex === '#e9dcc0'), 'the menu card is there, and is paper, not a lit screen');
    // Far LOD skips menukast, sconces, noren, and pavement props
    assert.ok(!jpFar.some(t => t.hex === '#e9dcc0'), 'far LOD skips menukast');
  } finally {
    delete g.__canalRecallShopUpgrades;
  }
});

test('outsideProps places cafeBench and planterBox with zero bounding-box X overlap', () => {
  const g = globalThis as { __canalRecallShopUpgrades?: boolean };
  g.__canalRecallShopUpgrades = true;
  try {
    assert.ok(PROP_COST.planterBox <= 36, `planterBox budget (${PROP_COST.planterBox} <= 36)`);
    assert.equal(planterBox().length, PROP_COST.planterBox);
    const checkNoOverlap = (tris: ReturnType<typeof outsideProps>, label: string) => {
      const benchTris = tris.filter(t => t.hex === '#222426');
      const stemTris = tris.filter(t => t.hex === '#5a3f28');
      if (!benchTris.length || !stemTris.length) return;
      const bMin = Math.min(...benchTris.flatMap(t => t.p.map(p => p[0])));
      const bMax = Math.max(...benchTris.flatMap(t => t.p.map(p => p[0])));
      // Group each planter by its woody stem center X (planter pot rim is +/- 0.175 m around stem).
      const centers = [...new Set(stemTris.map(t => Math.round(t.p[0][0] * 1000) / 1000))];
      for (const cx of centers) {
        const pMin = cx - 0.175, pMax = cx + 0.175;
        assert.ok(bMax <= pMin || pMax <= bMin, `${label}: cafeBench [${bMin.toFixed(3)}, ${bMax.toFixed(3)}] overlaps planterBox [${pMin.toFixed(3)}, ${pMax.toFixed(3)}]`);
      }
      assert.ok(tris.every(t => t.p.every(p => p[1] >= 0)), `${label}: all pavement props stay in front of wall`);
    };
    const layouts: Array<Array<[number, number]>> = [
      [[0.2, 4.8]],
      [[0.4, 2.2], [3.8, 6.2]],
      [[1.84, 3.84]],
      [[0.4, 1.9], [3.5, 5.4]],
    ];
    for (const tpl of ['pizzeria', 'eatery', 'deli', 'gelato'] as const) {
      const spec = shopPropsFor(tpl)!;
      for (const runs of layouts) {
        for (let s = 0; s < 10; s++) {
          const tris = outsideProps(spec, runs, `${tpl}-seed-${s}`, 2.0);
          checkNoOverlap(tris, `${tpl} ${JSON.stringify(runs)} #${s}`);
        }
      }
      const wideTris = outsideProps(shopPropsFor(tpl)!, [[0.2, 4.8]], `${tpl}-wide`, 2.0);
      assert.ok(wideTris.some(t => t.hex === '#222426') && wideTris.some(t => t.hex === '#5a3f28'), `${tpl} wide places both bench and planter`);
    }
    // Reverse order (standard cafeBench before beside planterBox) must also stay collision-free.
    const reverseSpec: ShopPropsSpec = {
      outside: [
        { props: [{ prop: 'cafeBench', weight: 1 }], pitchM: 2.8, y: 0.24, max: 1, minDepthM: 1.1 },
        { props: [{ prop: 'planterBox', weight: 1 }], pitchM: 1.2, y: 0.28, max: 2, beside: true, minDepthM: 1.0 },
      ],
    };
    for (const runs of layouts) checkNoOverlap(outsideProps(reverseSpec, runs, 'rev-seed', 2.0), `reverse ${JSON.stringify(runs)}`);
  } finally {
    delete g.__canalRecallShopUpgrades;
  }
});

test('drawMenukast anchors to door jamb / cheek with mounting post and stays off in far mode', () => {
  const g = globalThis as { __canalRecallShopUpgrades?: boolean };
  g.__canalRecallShopUpgrades = true;
  try {
    const input: RetailFrontInput = { template: 'pizzeria', word: 'DA MARIO', seed: 'menukast-test', pavementM: 2.0 };
    const door = retailDoor(input, 0, 6)!;
    const nearTris = retailFrontTris(input, wall, 0, 6, 0, 3.6);
    const farTris = retailFrontTris({ ...input, far: true }, wall, 0, 6, 0, 3.6);
    const sheet = nearTris.filter(t => t.hex === '#e9dcc0');
    assert.ok(sheet.length > 0, 'menukast menu sheet present in near mode');
    assert.equal(farTris.filter(t => t.hex === '#e9dcc0').length, 0, 'menukast skipped in far mode');
    const sxMin = Math.min(...sheet.flatMap(t => t.p.map(p => p[0])));
    const sxMax = Math.max(...sheet.flatMap(t => t.p.map(p => p[0])));
    // Sheet sits inside a 0.30 m menukast mounted snug (<= 0.06 m) to a door jamb, not 0.14 m out in open glass.
    assert.ok(sxMax - sxMin < 0.28, `slim menukast sheet width (${(sxMax - sxMin).toFixed(3)} m)`);
    const distToDoor = Math.min(Math.abs(sxMin - door.a1), Math.abs(door.a0 - sxMax));
    assert.ok(distToDoor <= 0.06, `menukast sheet anchored near door jamb (${distToDoor.toFixed(3)} m)`);
    // Mounting post reaches down to the sill line (z ~ 0.46) directly below the menukast.
    const sxMid = (sxMin + sxMax) / 2;
    const hasPost = nearTris.some(t =>
      t.p.every(p => Math.abs(p[0] - sxMid) <= 0.04) && t.p.some(p => p[2] < 0.55) && t.p.some(p => p[2] > 1.0),
    );
    assert.ok(hasPost, 'vertical mounting post grounds menukast to the stall riser sill');
  } finally {
    delete g.__canalRecallShopUpgrades;
  }
});

test('drawWindowDressing draws per-pane behind mullions, keeps frosting subtle, and skips curtains on 3D room bays', () => {
  const g = globalThis as { __canalRecallShopUpgrades?: boolean };
  g.__canalRecallShopUpgrades = true;
  try {
    // Find a deterministic seed that triggers the pizzeria curtain check in non-room3d mode.
    const input: RetailFrontInput = { template: 'pizzeria', word: 'BELLA', seed: 'curtain-hit-0', pavementM: 0.5 };
    const bays = retailWindowBays(input, 0, 6);
    const bayIdx = bays.findIndex(([a, b]) => b - a >= 0.4);
    const bay = bays[bayIdx];
    const panes = Math.max(1, Math.ceil((bay[1] - bay[0]) / FRONT.paneMaxM));
    const pw = (bay[1] - bay[0]) / panes;
    const noRoom = retailFrontTris(input, wall, 0, 6, 0, 3.6);
    const withRoom = retailFrontTris({ ...input, rooms: [bayIdx] }, wall, 0, 6, 0, 3.6);
    const farMode = retailFrontTris({ ...input, far: true }, wall, 0, 6, 0, 3.6);
    const brass = noRoom.filter(t => t.hex === '#c8a248');
    assert.ok(brass.length > 0, 'café curtain brass rod drawn in non-room3d mode');
    // Every curtain/brass piece sits strictly behind mullion front (y <= FRONT.contentOutM + 0.015) and inside one pane.
    for (const t of brass) {
      assert.ok(t.p.every(p => p[1] <= FRONT.contentOutM + 0.015), 'dressing behind mullion front');
      const minX = Math.min(...t.p.map(p => p[0])), maxX = Math.max(...t.p.map(p => p[0]));
      const insideOnePane = Array.from({ length: panes }, (_, k) => {
        const p0 = bay[0] + k * pw + (k === 0 ? 0 : FRONT.mullionM / 2);
        const p1 = bay[0] + (k + 1) * pw - (k === panes - 1 ? 0 : FRONT.mullionM / 2);
        return minX >= p0 - 1e-6 && maxX <= p1 + 1e-6;
      }).some(Boolean);
      assert.ok(insideOnePane, `curtain piece [${minX.toFixed(3)}, ${maxX.toFixed(3)}] never crosses a mullion`);
    }
    assert.equal(withRoom.filter(t => t.hex === '#c8a248' || t.hex === '#e8e0cf').length, 0, '3D room bay omits café curtain');
    assert.equal(farMode.filter(t => t.hex === '#c8a248' || t.hex === '#e8e0cf').length, 0, 'far mode omits café curtain');

    // Office frosted privacy band: per-pane, behind mullions, subtle <= 0.25 * (head - zr).
    const offTris = retailFrontTris({ template: 'office', word: 'KANTOOR', seed: 'office-dress', pavementM: 0.5 }, wall, 0, 6, 0, 3.6);
    const offFar = retailFrontTris({ template: 'office', word: 'KANTOOR', seed: 'office-dress', pavementM: 0.5, far: true }, wall, 0, 6, 0, 3.6);
    const frosted = offTris.filter(t => t.hex === '#d6dcd9' || t.hex === '#e8ece9');
    assert.ok(frosted.length >= 4, 'frosted privacy band + pinstripe drawn per pane');
    assert.ok(frosted.every(t => t.p.every(p => p[1] <= FRONT.contentOutM + 0.015 && p[2] <= FRONT.riserM + 0.5)), 'frosted band stays low and behind mullions');
    assert.equal(offFar.filter(t => t.hex === '#d6dcd9' || t.hex === '#e8ece9').length, 0, 'far mode omits frosted band');
  } finally {
    delete g.__canalRecallShopUpgrades;
  }
});

test('SHOP_PROPS_3D and SHOP_PROPS_UPGRADES map appropriate props per business type', () => {
  assert.deepEqual(SHOP_PROPS_3D.fitness.inside?.map(i => i.prop), ['counter', 'plant']);
  assert.deepEqual(SHOP_PROPS_3D.toko.inside?.map(i => i.prop), ['shelfUnit', 'counter']);
  assert.deepEqual(SHOP_PROPS_3D.kpn.inside?.map(i => i.prop), ['counter', 'shelfUnit']);
  assert.deepEqual(SHOP_PROPS_3D.odido.inside?.map(i => i.prop), ['counter', 'shelfUnit']);
  const g = globalThis as { __canalRecallShopUpgrades?: boolean };
  g.__canalRecallShopUpgrades = true;
  try {
    for (const tpl of ['deli', 'gelato'] as const) {
      const props = shopPropsFor(tpl)?.outside?.flatMap(r => r.props.map(p => p.prop)) ?? [];
      assert.ok(props.includes('cafeBench') && props.includes('planterBox'), `${tpl} gets bench and planterBox`);
    }
    for (const tpl of ['chocolatier', 'cocktailBar', 'furnishing', 'gallery'] as const) {
      const props = shopPropsFor(tpl)?.outside?.flatMap(r => r.props.map(p => p.prop)) ?? [];
      assert.ok(props.includes('planterBox'), `${tpl} gets planterBox`);
    }
    const tileHexes = new Set(['#1f3e32', '#5c2428', '#d8cfbe', '#223850', '#38463a']);
    for (const tpl of ['asian', 'mexican', 'steakhouse', 'doner', 'frites', 'snackbar'] as const) {
      const tris = retailFrontTris({ template: tpl, word: 'TEST', seed: 'tile-hit-4', pavementM: 0.5 }, wall, 0, 6, 0, 3.6);
      assert.ok(tris.some(t => tileHexes.has(t.hex)), `${tpl} draws tiled stall riser`);
    }
  } finally {
    delete g.__canalRecallShopUpgrades;
  }
});
