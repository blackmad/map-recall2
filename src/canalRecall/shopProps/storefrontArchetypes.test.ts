// Pass 2 Lane F regression tests:
//   - c441f508: non-black empty/unnamed retail bays & plate-glass fallbacks
//   - 27636aa8, c544841b, ee4d4a77, 171d2e91, 10bafcd5, 17eb7ad2, 92265097, 34fc9d56, a1a86844:
//     all 9 storefront trade classifications, 3D archetypes, and parallax room mappings
//   - c80559c2, 2011111c, 816c73b2: brighter interiors for AH, modern bars (Pamela), and HEMA + shopRooms2 default on
//   - 515fd246, 14c72c27: 3D rainbow flags on angled flagpoles outside explicit & known Amsterdam queer bars
import test from 'node:test';
import assert from 'node:assert/strict';
import { retailFrontTris, ROOM_3D_PULL, ROOM_PULL, type WallFrame } from '../retailFront.js';
import { templateForTags } from '../retailTemplates.js';
import { refinedTemplateForTags } from '../shopKinds2.js';
import { tradeTemplateForTags } from '../shopTrades.js';
import { roomFamilyForTemplate, SHOP_ROOM_WARMTH, shopRooms2On } from '../look/shopRoomAtlas.js';
import { archetypeFor, interiorTris, roomThemeFor } from './archetypes/index.js';
import { outsideProps, shopPropsFor } from './layout.js';
import { FLAG_HEX } from '../flags/flagCloth.js';

const wall: WallFrame = { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: 1 };
const hexLuma = (hex: string): number => {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255);
};

test('c441f508: unnamed/empty fallback retail bays never render as solid pitch-black rectangles', () => {
  // Unlit bay with no goods and no shopRoom (falls back to glass())
  const tris = retailFrontTris({ template: 'famServices', seed: 'kinkerstraat-empty' }, wall, 0, 5, 0, 3.6);
  // Glass pane triangles sit at contentOutM (y ~ 0.01..0.02) over the window zone (z ~ 0.5..2.4)
  const paneTris = tris.filter(t => t.p.every(q => Math.abs(q[1] - 0.01) < 0.01 && q[2] >= 0.49 && q[2] <= 2.45));
  assert.ok(paneTris.length >= 2, `expected glass pane triangles, got ${paneTris.length}`);
  const meanLuma = paneTris.reduce((s, t) => s + hexLuma(t.hex), 0) / paneTris.length;
  assert.ok(meanLuma >= 75, `empty retail bay glass luma ${meanLuma.toFixed(1)} is too dark`);
  assert.ok(SHOP_ROOM_WARMTH.vacantPapered >= 0.6, `vacantPapered warmth ${SHOP_ROOM_WARMTH.vacantPapered}`);
});

test('missing trade archetypes classify cleanly and resolve to dedicated non-fallback 3D interiors', () => {
  // 27636aa8: laundromat
  assert.equal(templateForTags({ shop: 'laundry', name: 'Wash-o-Matic' }), 'laundry');
  assert.equal(templateForTags({ shop: 'dry_cleaning', name: 'Stomerij West' }), 'laundry');
  assert.equal(roomFamilyForTemplate('laundry', 'laundry'), 'laundromat');

  // c544841b: artisanal / specialty coffee shop
  assert.equal(refinedTemplateForTags({ amenity: 'cafe', name: 'Trakteren Koffie' }), 'coffeeBar');
  assert.equal(refinedTemplateForTags({ shop: 'coffee', name: 'Friedhats Roastery' }), 'coffeeBar');
  assert.equal(archetypeFor('coffeeBar'), 'coffeeBar');
  assert.equal(roomFamilyForTemplate('coffeeBar', 'cafe'), 'specialtyCoffee');
  assert.notDeepEqual(roomThemeFor('coffeeBar').wall, roomThemeFor('cafe').wall, 'coffeeBar has its own bright warm theme');

  // ee4d4a77: makelaar / real estate / office
  assert.equal(tradeTemplateForTags({ office: 'estate_agent', name: 'Makelaar Bert' }), 'estateAgent');
  assert.equal(tradeTemplateForTags({ office: 'company', name: 'Studio Noord' }), 'office');
  assert.equal(archetypeFor('estateAgent'), 'office');
  assert.equal(archetypeFor('office'), 'office');
  assert.equal(roomFamilyForTemplate('estateAgent'), 'officeDesks');

  // 171d2e91: Asian supermarket / toko
  assert.equal(refinedTemplateForTags({ shop: 'supermarket', name: 'Amazing Oriental' }), 'toko');
  assert.equal(refinedTemplateForTags({ shop: 'convenience', name: 'Hong Kong Superstore' }), 'toko');
  assert.equal(archetypeFor('minimarket', 'amazing-oriental'), 'toko');
  assert.equal(archetypeFor('toko'), 'toko');

  // 10bafcd5: key store / locksmith / schoenmaker
  assert.equal(tradeTemplateForTags({ craft: 'key_cutter', name: 'Sleutelkluis' }), 'locksmith');
  assert.equal(tradeTemplateForTags({ shop: 'shoe_repair', name: 'Schoenmaker De Pijp' }), 'locksmith');
  assert.equal(tradeTemplateForTags({ craft: 'locksmith', name: 'Slotenmaker Centrum' }), 'locksmith');
  assert.equal(archetypeFor('locksmith'), 'locksmith');

  // 17eb7ad2: tattoo shop
  assert.equal(tradeTemplateForTags({ shop: 'yes', name: 'Dasha Tattoo' }), 'tattoo');
  assert.equal(archetypeFor('tattoo'), 'tattoo');

  // 92265097: vape shop
  assert.equal(refinedTemplateForTags({ shop: 'e-cigarette', name: 'Cloud 9 Vape' }), 'vape');
  assert.equal(refinedTemplateForTags({ shop: 'tobacco', name: 'Amsterdam Vape Shop' }), 'vape');
  assert.equal(templateForTags({ shop: 'e-cigarette', name: 'Cloud 9 Vape' }), 'vape');
  assert.equal(archetypeFor('vape'), 'vape');

  // 34fc9d56: lamp / lighting shop
  assert.equal(refinedTemplateForTags({ shop: 'lighting', name: 'Lampenlicht' }), 'lighting');
  assert.equal(refinedTemplateForTags({ shop: 'electronics', name: 'Electro Walst', 'addr:street': 'Jan Pieter Heijestraat' }), 'lighting');
  assert.equal(archetypeFor('lighting'), 'lighting');
  assert.equal(roomFamilyForTemplate('lighting'), 'lightingShop');

  // a1a86844: piano / musical instrument store (distinct from recordShop!)
  assert.equal(refinedTemplateForTags({ shop: 'musical_instrument', name: "Piano's Maene" }), 'musicStore');
  assert.equal(templateForTags({ shop: 'musical_instrument', name: 'Cristofori' }), 'musicStore');
  assert.equal(templateForTags({ shop: 'music', name: 'Concerto Records' }), 'recordShop');
  assert.equal(archetypeFor('musicStore'), 'musicStore');

  // Verify every new archetype builds real 3D geometry distinct from the supermarket fallback
  const fallbackCount = interiorTris('nothing-such', 2.0, 0, 3, null, 0).length;
  for (const arch of ['coffeeBar', 'office', 'toko', 'locksmith', 'tattoo', 'vape', 'lighting', 'musicStore', 'queerBar']) {
    const tris = interiorTris(arch, 2.0, 0, 3, null, 0);
    assert.ok(tris.length > 20, `${arch} builds 3D interior (${tris.length} tris)`);
    assert.notEqual(tris.length, fallbackCount, `${arch} must not fall through to supermarket fallback`);
  }
});

test('c80559c2, 2011111c, 816c73b2: shopRooms2 defaults on and AH, HEMA, and Pamela interiors are bright', () => {
  assert.equal(shopRooms2On(), true, 'shopRooms2 defaults on');
  assert.equal(roomFamilyForTemplate('hema'), 'supermarketAisle');
  assert.equal(roomFamilyForTemplate('queerBar'), 'cocktailGlow');
  assert.ok(ROOM_3D_PULL < ROOM_PULL * 0.55, `ROOM_3D_PULL (${ROOM_3D_PULL}) is much lighter than legacy ROOM_PULL (${ROOM_PULL})`);

  // Modern bars like Pamela do not fall into sad brownBar
  assert.notEqual(templateForTags({ amenity: 'bar', name: 'Pamela' }), 'brownBar');
  assert.equal(refinedTemplateForTags({ amenity: 'bar', name: 'Pamela' }), 'queerBar');

  // 3D rooms for AH, HEMA, and Pamela (queerBar) render with bright interior walls (well above dark cave luma)
  for (const tpl of ['ah', 'hema', 'queerBar'] as const) {
    const tris = retailFrontTris({ template: tpl, seed: `bright-${tpl}`, rooms: [0, 1], roomTier: 'rooms' }, wall, 0, 6, 0, 3.6);
    assert.ok(tris.length > 0, `${tpl} emits 3D room triangles`);
    const maxLuma = Math.max(...tris.map(t => hexLuma(t.hex)));
    assert.ok(maxLuma >= 140, `${tpl} 3D room max luma ${maxLuma.toFixed(1)} should be bright`);
  }
});

test('515fd246, 14c72c27: explicit and known Amsterdam queer bars fly a 3D rainbow flag on an angled flagpole', () => {
  for (const [name, amenity] of [
    ['Pamela', 'bar'],
    ["Café 't Mandje", 'pub'],
    ['Prik', 'bar'],
    ['Saarein', 'pub'],
    ['Taboo', 'bar'],
  ] as const) {
    assert.equal(refinedTemplateForTags({ amenity, name }), 'queerBar', `${name} -> queerBar`);
  }
  assert.equal(refinedTemplateForTags({ amenity: 'bar', name: 'Custom Queer Spot', lgbtq: 'only' }), 'queerBar');
  assert.equal(refinedTemplateForTags({ amenity: 'bar', name: 'Normal Bar', lgbtq: 'welcome' }), null);

  const spec = shopPropsFor('queerBar');
  assert.ok(spec?.outside?.some(r => r.props.some(p => p.prop === 'prideFlag')), 'queerBar carries prideFlag');
  const tris = outsideProps(spec!, [[0.4, 4.6]], 'pamela-flag', 3.0, [[0.5, 4.5]]);
  assert.ok(tris.length > 100, `3D rippled rainbow flag + pole has ${tris.length} tris`);
  const hexes = new Set(tris.map(t => t.hex));
  for (const stripe of FLAG_HEX.rainbow) assert.ok(hexes.has(stripe), `rainbow stripe ${stripe} present`);
});
