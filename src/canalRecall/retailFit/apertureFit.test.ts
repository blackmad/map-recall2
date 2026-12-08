import test from 'node:test';
import assert from 'node:assert/strict';
import { APERTURE_INSET_M, apertureOutline2D, buildApertureGeometry, chooseApertureSign } from './apertureFit.js';
import { SHOP_ROOM_FAMILIES, SHOP_ROOM_LAYERS, encodeShopRoomAccent, roomFamilyForTemplate, shopRoomCell } from '../look/shopRoomAtlas.js';
import type { ShopAperture } from './types.js';

const baseOp = (head: ShopAperture['head'], extra: Partial<ShopAperture> = {}): ShopAperture => ({
  id: `0:0.0`,
  base: [0, 0.4, 0],
  n: [0, 1],
  t: [1, 0],
  widthM: 2.4,
  sillM: 0.4,
  springM: head === 'flat' ? 3.2 : 2.2,
  crownM: 3.2,
  head,
  bearing: 180,
  areaM2: 6.0,
  ...extra,
});

test('Storefronts 2.0: ShopRoomAtlas maps all 12 curated room families across 3 layers', () => {
  assert.equal(SHOP_ROOM_FAMILIES.length, 12);
  assert.equal(SHOP_ROOM_LAYERS, 3);
  for (const fam of SHOP_ROOM_FAMILIES) {
    const cell = shopRoomCell(fam);
    assert.ok(cell.page >= 0 && cell.page < SHOP_ROOM_LAYERS);
    assert.ok(cell.sub >= 0 && cell.sub < 4);
  }
  assert.equal(roomFamilyForTemplate('bakery'), 'warmBakery');
  assert.equal(roomFamilyForTemplate('ah'), 'supermarketAisle');
  assert.equal(roomFamilyForTemplate('brownBar'), 'brownCafeAmber');
  assert.equal(roomFamilyForTemplate('vacant'), 'vacantPapered');
  const hex = encodeShopRoomAccent(2, 1.5, 0.8);
  assert.match(hex, /^#[0-9a-f]{6}$/);
});

test('Storefronts 2.0: apertureFit builds exact arch/polygon-clipped geometry inset -12 mm behind host mullions', () => {
  const flat = buildApertureGeometry([{ op: baseOp('flat'), template: 'bakery' }], 251);
  assert.equal(flat.triangles, 2, 'flat aperture is exactly 2 triangles');
  // Inset along +n = [0, 1] -> z = 0 + 1 * (-0.012) = -0.012
  for (let i = 0; i < flat.positions.length; i += 3) {
    assert.ok(Math.abs(flat.positions[i + 2] - APERTURE_INSET_M) < 1e-6, `inset ${flat.positions[i + 2]}`);
  }

  for (const head of ['round', 'segmental', 'pointed'] as const) {
    const arch = buildApertureGeometry([{ op: baseOp(head), template: 'boutique' }], 251);
    assert.ok(arch.triangles >= 8 && arch.triangles <= 14, `${head} tris ${arch.triangles}`);
    // All UVs stay cleanly inside [0, 1]^2
    for (let i = 0; i < arch.uvs.length; i++) {
      assert.ok(arch.uvs[i] >= -1e-6 && arch.uvs[i] <= 1 + 1e-6);
    }
  }

  const polyOp = baseOp('polygon', { outline2D: [[-1, 0], [1, 0], [0.8, 2.6], [-0.8, 2.6]] });
  const poly = buildApertureGeometry([{ op: polyOp, template: 'books' }], 251);
  assert.equal(poly.triangles, 2);
  assert.equal(apertureOutline2D(polyOp).length, 4);
});

test('Storefronts 2.0: chooseApertureSign picks aperture-safe signage and leaves non-primary bays unlettered', () => {
  assert.equal(chooseApertureSign(baseOp('round'), { name: 'DIOR', isPrimary: false }).kind, 'none');
  const roundSign = chooseApertureSign(baseOp('round'), { name: 'DIOR', isPrimary: true });
  assert.equal(roundSign.kind, 'tympanum');

  const flatTall = chooseApertureSign(baseOp('flat'), { name: 'APPLE', isPrimary: true });
  assert.equal(flatTall.kind, 'interior-hung');
  if (flatTall.kind === 'interior-hung') assert.ok(flatTall.depthM < -0.1, 'hung behind glass');
});
