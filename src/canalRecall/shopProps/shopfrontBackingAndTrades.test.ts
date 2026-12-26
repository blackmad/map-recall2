// Pass 3 Lane K regression tests:
//   - 8447caf8, e778e63e, ee146d0a: opaque shopfront backing (zero bare brick bleed-through), closed header gaps,
//     and no duplicate inner transom/glass signboards when the main fascia already displays the shop name
//   - 49443449: dedicated daycare / kinderopvang archetype (Partou & Dutch chains) with bright playroom 3D interior
//     and playful exterior window decals
//   - d3235533: piano store classification & musicStore archetype (Clavis, Cristofori, Keymusic, Piano's, Vleugel)
//   - c264913e: art cafes (Artsy Avenue, Atelier Café, Art Bar) classify as coffeeBar, never office or brownBar
//   - 992744af: Japanese restaurants (Manoto, Akitsu, ramen/sushi/izakaya/yakitori/matcha/tokyo/kyoto/osaka/udon/bento)
//   - 73f8f0bc: car dealerships (shop=car -> garage, not generic famGoods)
import { SANS_PAGE } from '../retailLogos.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { doorHead, FRONT, groundFloorFrontTris, retailFrontTris, retailPuiTop, retailWindowBays, type WallFrame } from '../retailFront.js';
import { templateForTags } from '../retailTemplates.js';
import { cuisineTemplateForTags, refinedTemplateForTags } from '../shopKinds2.js';
import { roomFamilyForTemplate } from '../look/shopRoomAtlas.js';
import { archetypeFor, interiorTris, roomThemeFor } from './archetypes/index.js';
import type { GroundFloorDraw } from '../groundFloor/types.js';

const wall: WallFrame = { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: 1 };

test('8447caf8, e778e63e, ee146d0a: every non-redGlow retail window pane has opaque backing behind glazing and no brick gap under fascia', () => {
  for (const tpl of ['eatery', 'garage', 'japanese', 'daycare', 'famGoods'] as const) {
    // Without room cuts (host brick directly behind o=0): opaque backing sits at contentOutM - 0.004 = 0.006 m
    const tris = retailFrontTris(
      { template: tpl, seed: `opaque-${tpl}`, word: 'MANOTO', letters: 50, shopRoom: 200, goods: 100, goods2: 120 },
      wall, 0, 6, 0, 3.6,
    );
    const bays = retailWindowBays({ template: tpl, seed: `opaque-${tpl}` }, 0, 6).filter(([c0, c1]) => c1 - c0 >= 0.4);
    assert.ok(bays.length >= 1, `${tpl} has window bay`);
    const zr = FRONT.riserM, head = doorHead(0, 3.6);
    for (const [c0, c1] of bays) {
      const backing = tris.filter(t =>
        t.hex === '#1c1a18'
        && t.p.every(q => Math.abs(q[1] - (FRONT.contentOutM - 0.004)) < 0.002)
        && t.p.some(q => q[0] <= c0 + 0.02) && t.p.some(q => q[0] >= c1 - 0.02)
        && t.p.some(q => q[2] <= zr + 0.02) && t.p.some(q => q[2] >= head - 0.02),
      );
      assert.ok(backing.length >= 2, `${tpl} bay [${c0.toFixed(2)}, ${c1.toFixed(2)}] must emit opaque backing panel`);
    }
  }

  // Narrow gap between doorHead and puiTop (0.01 < puiTop - head <= 0.25, e.g. groundM = 3.2):
  // previously left an uncovered strip of raw host brick between the window head and fascia bead!
  const groundM = 3.2;
  const head = doorHead(0, groundM), puiTop = retailPuiTop(0, groundM);
  assert.ok(puiTop - head > 0.01 && puiTop - head <= 0.25, `expected narrow header gap, got ${(puiTop - head).toFixed(3)} m`);
  const trisNarrow = retailFrontTris({ template: 'eatery', seed: 'narrow-gap', word: 'BURRITO', letters: 50, shopRoom: 200 }, wall, 0, 6, 0, groundM);
  const bays = retailWindowBays({ template: 'eatery', seed: 'narrow-gap' }, 0, 6).filter(([c0, c1]) => c1 - c0 >= 0.4);
  for (const [c0, c1] of bays) {
    const headerClosure = trisNarrow.filter(t =>
      t.p.some(q => q[0] <= c0 + 0.05) && t.p.some(q => q[0] >= c1 - 0.05)
      && t.p.some(q => Math.abs(q[2] - head) < 0.02) && t.p.some(q => Math.abs(q[2] - puiTop) < 0.02),
    );
    assert.ok(headerClosure.length >= 2, `narrow gap [${head.toFixed(2)}, ${puiTop.toFixed(2)}] must be closed by frame header`);
  }

  // GroundFloorDraw path without gfRooms also emits opaque backing behind each shop opening
  const gf: GroundFloorDraw = {
    groundFinish: { material: 'brick' },
    piers: [{ a0: 0, a1: 0.08, material: 'brick' }, { a0: 0.92, a1: 1, material: 'brick' }],
    plinth: { kind: 'none', heightM: 0 },
    openings: [{ a0: 0.08, a1: 0.92, sillM: 0.4, headM: 2.6, head: 'flat', kind: 'shop' }],
    fascia: { kind: 'band', inOpening: false, heightM: 0.55 },
    sign: { kind: 'fascia' },
  };
  const gfTris = groundFloorFrontTris({ template: 'eatery', seed: 'gf-manoto', word: 'MANOTO', letters: 50, shopRoom: 200 }, gf, wall, 0, 6, 0, 3.6);
  const gfBacking = gfTris.filter(t => t.hex === '#1c1a18');
  assert.ok(gfBacking.length >= 2, 'groundFloorFrontTris must emit opaque backing behind shop openings');
});

test('no duplicate inner transom or glass signboards when main fascia already displays the shop name', () => {
  // GroundFloorDraw with fascia outside: letters appear ONLY on the outside fascia (y > 0), never also inside the recessed opening (y < 0)
  const gfOutside: GroundFloorDraw = {
    groundFinish: { material: 'painted-pui' },
    piers: [{ a0: 0, a1: 0.08, material: 'timber' }, { a0: 0.92, a1: 1, material: 'timber' }],
    plinth: { kind: 'none', heightM: 0 },
    openings: [{ a0: 0.08, a1: 0.92, sillM: 0.4, headM: 2.5, head: 'flat', kind: 'shop' }],
    fascia: { kind: 'band', inOpening: false, heightM: 0.55 },
    sign: { kind: 'fascia' },
  };
  const outTris = groundFloorFrontTris({ template: 'eatery', seed: 'dup-check', word: 'FUOCO VIVO', letters: 99 }, gfOutside, wall, 0, 6, 0, 3.6);
  const letterTris = outTris.filter(t => t.layer === 99 + SANS_PAGE);
  assert.ok(letterTris.length > 0, 'outside fascia draws shop name');
  assert.ok(letterTris.every(t => t.p.every(q => q[1] > 0)), 'no duplicate inner opening/transom letters when outside fascia fits');

  // GroundFloorDraw where outside fascia cannot fit (low storey top=2.6, headM=2.4): falls back to ONE in-opening board, zero outside fascia letters
  const gfTight: GroundFloorDraw = {
    ...gfOutside,
    openings: [{ a0: 0.08, a1: 0.92, sillM: 0.3, headM: 2.4, head: 'flat', kind: 'shop' }],
  };
  const tightTris = groundFloorFrontTris({ template: 'eatery', seed: 'tight-check', word: 'BURRITO', letters: 99 }, gfTight, wall, 0, 6, 0, 2.6);
  const tightLetters = tightTris.filter(t => t.layer === 99 + SANS_PAGE);
  assert.ok(tightLetters.length > 0, 'tight ground floor draws in-opening board');
  assert.ok(tightLetters.every(t => t.p.every(q => q[1] < 0)), 'only one sign plane (inside opening), never duplicated on outside fascia');

  // Standard retailFrontTris: lettering stays strictly in the fascia band, never duplicated on glass
  const stdTris = retailFrontTris({ template: 'eatery', seed: 'std-dup', word: 'MANOTO', letters: 99 }, wall, 0, 6, 0, 3.6);
  const stdLetters = stdTris.filter(t => t.layer === 99 + SANS_PAGE);
  assert.ok(stdLetters.length > 0, 'standard front draws fascia letters');
  assert.ok(stdLetters.every(t => t.p.every(q => q[2] >= 2.7)), 'all lettering sits on the fascia board, none duplicated in transom/glass');
});

test('49443449: daycare / kinderopvang archetype matches Partou and Dutch chains with bright playroom interior & window art', () => {
  for (const tags of [
    { amenity: 'kindergarten', name: 'De Kleine Wereld' },
    { amenity: 'childcare', name: 'Partou' },
    { office: 'company', name: 'Partou Kinderopvang' },
    { amenity: 'childcare', name: 'CompaNanny' },
    { name: 'Kindergarden Amsterdam' },
    { name: 'Smallsteps BSO De Pijp' },
    { amenity: 'school', name: 'Blos' },
    { name: 'Korein Kinderplein' },
    { amenity: 'childcare', name: 'Hero Kindercentra' },
    { office: 'company', name: 'Hestia Kinderopvang' },
    { name: 'Woest Zuid BSO' },
    { amenity: 'childcare', name: 'Impuls' },
    { shop: 'yes', name: 'Kinderdagverblijf Zonnetje' },
  ] as Record<string, string>[]) {
    assert.equal(templateForTags(tags), 'daycare', `templateForTags(${JSON.stringify(tags)}) -> daycare`);
    assert.equal(refinedTemplateForTags(tags), 'daycare', `refinedTemplateForTags(${JSON.stringify(tags)}) -> daycare`);
  }

  // Archetype & theme resolution (including staged famServices Partou)
  assert.equal(archetypeFor('daycare'), 'daycare');
  assert.equal(archetypeFor('famServices', 'partou'), 'daycare');
  assert.equal(archetypeFor('famServices', 'compananny'), 'daycare');
  const theme = roomThemeFor('daycare');
  assert.ok(theme.intensity >= 3.0, 'daycare playroom is bright');
  assert.equal(roomFamilyForTemplate('daycare'), 'specialtyCoffee');

  // Dedicated 3D playroom interior distinct from office & fallback
  const daycareTris = interiorTris('daycare', 2.0, 0, 3.0, null, 0);
  const officeTris = interiorTris('office', 2.0, 0, 3.0, null, 0);
  assert.ok(daycareTris.length > 80, `daycare playroom has rich 3D geometry (${daycareTris.length} tris)`);
  assert.notEqual(daycareTris.length, officeTris.length, 'daycare interior is distinct from office');

  // Exterior storefront renders light fascia + playful colourful window art decals
  const front = retailFrontTris({ template: 'daycare', seed: 'partou-clercq', word: 'PARTOU', letters: 50, shopRoom: 200 }, wall, 0, 6, 0, 3.6);
  const hexes = new Set(front.map(t => t.hex));
  assert.ok(hexes.has('#dc4a3d') && hexes.has('#f5cb45') && hexes.has('#4a93cf'), 'a paper rainbow on the daycare glass');
});

test('d3235533, c264913e, 992744af, 73f8f0bc: piano stores, art cafes, Japanese restaurants, and car dealerships classify accurately', () => {
  // d3235533: piano stores (Clavis, Cristofori, Keymusic, Piano's, Vleugel, Muziek)
  for (const tags of [
    { shop: 'music', name: 'Clavis' },
    { shop: 'music', name: "Clavis Piano's" },
    { shop: 'musical_instrument', name: 'Cristofori' },
    { shop: 'music', name: 'Keymusic Amsterdam' },
    { shop: 'music', name: 'Vleugel & Piano Atelier' },
    { shop: 'music', name: 'Muziekhandel Dijkman' },
  ]) {
    assert.equal(templateForTags(tags), 'musicStore', `templateForTags(${JSON.stringify(tags)}) -> musicStore`);
    assert.equal(refinedTemplateForTags(tags), 'musicStore', `refinedTemplateForTags(${JSON.stringify(tags)}) -> musicStore`);
  }
  assert.equal(archetypeFor('recordShop', 'clavis'), 'musicStore');
  assert.equal(archetypeFor('musicStore'), 'musicStore');
  // Plain record shop stays recordShop
  assert.equal(templateForTags({ shop: 'music', name: 'Concerto Records' }), 'recordShop');

  // c264913e: art cafes classify as coffeeBar, never office or brownBar
  for (const tags of [
    { amenity: 'studio', name: 'Artsy Avenue' },
    { office: 'company', name: 'Artsy Avenue' },
    { amenity: 'cafe', shop: 'art', name: 'Atelier Café' },
    { shop: 'art', name: 'Art Café West' },
    { tourism: 'gallery', name: 'Gallery Koffie' },
    { amenity: 'cafe', name: 'Café Atelier' },
    { office: 'company', amenity: 'cafe', name: 'Koffie Studio' },
  ] as Record<string, string>[]) {
    assert.equal(templateForTags(tags), 'coffeeBar', `templateForTags(${JSON.stringify(tags)}) -> coffeeBar`);
    assert.equal(refinedTemplateForTags(tags), 'coffeeBar', `refinedTemplateForTags(${JSON.stringify(tags)}) -> coffeeBar`);
  }
  assert.equal(archetypeFor('famServices', 'artsy-avenue'), 'coffeeBar');

  // 992744af: Japanese restaurants match japanese cuisine storefront
  for (const name of ['Manoto', 'Akitsu', 'Tokyo Ramen', 'Kyoto Sushi', 'Osaka Izakaya', 'Yakitori Bar', 'Matcha House', 'Udon Ya', 'Bento Express']) {
    assert.equal(cuisineTemplateForTags({ amenity: 'restaurant', name }), 'japanese', `${name} -> japanese`);
    assert.equal(refinedTemplateForTags({ amenity: 'restaurant', name }), 'japanese', `refined ${name} -> japanese`);
  }
  assert.equal(archetypeFor('eatery', 'manoto'), 'japanese');
  assert.equal(archetypeFor('eatery', 'akitsu'), 'japanese');

  // 73f8f0bc: car dealerships (shop=car) classify as garage, not generic famGoods
  assert.equal(templateForTags({ shop: 'car', name: 'NIO House' }), 'garage');
  assert.equal(templateForTags({ shop: 'car_repair', name: 'Garage West' }), 'garage');
  assert.equal(templateForTags({ shop: 'motorcycle', name: 'Scootercentre West' }), 'garage');
});
