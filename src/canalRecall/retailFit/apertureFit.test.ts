import test from 'node:test';
import assert from 'node:assert/strict';
import { APERTURE_INSET_M, apertureOutline2D, buildApertureGeometry, chooseApertureSign } from './apertureFit.js';
import {
  APERTURE_FIT_LIMITS,
  attachRetailFit,
  installRetailApertures,
  isShopApertureEligible,
  matchLiveTenants,
  selectAutoRetailApertures,
  type ApertureShopTemplateTable,
} from './three.js';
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

test('Storefronts 2.0: apertureFit builds exact arch/polygon-clipped geometry proud of opaque glass (+12 mm)', () => {
  const flat = buildApertureGeometry([{ op: baseOp('flat'), template: 'bakery' }], 251);
  assert.equal(flat.triangles, 2, 'flat aperture is exactly 2 triangles');
  // Offset along +n = [0, 1] -> z = 0 + 1 * (+0.012) = +0.012
  assert.ok(APERTURE_INSET_M > 0, 'offset must be positive to sit in front of opaque GLB glass');
  for (let i = 0; i < flat.positions.length; i += 3) {
    assert.ok(Math.abs(flat.positions[i + 2] - APERTURE_INSET_M) < 1e-6, `offset ${flat.positions[i + 2]}`);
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

test('Storefronts 2.0: matchLiveTenants maps multi-unit pands (Kinkerstraat 89 Albert Heijn) and skips non-shop models', () => {
  const table: ApertureShopTemplateTable = {
    source: 'Overpass 2026-12-01',
    templates: ['ah', 'hairdresser'],
    buildings: { 'NL.IMBAG.Pand.0363100012092013': [0, 10, 0] },
    units: {
      'NL.IMBAG.Pand.0363100012092013': [
        [0, 20, 0, 4, 0, ''],
        [1, 4, 0, -8, 0, 'HAARSTUDIO'],
      ],
    },
  };
  const ops: ShopAperture[] = [
    baseOp('flat', { id: 'a1', base: [18, 0.15, 2.5], widthM: 3.4 }),
    baseOp('flat', { id: 'a2', base: [12, 0.15, 2.5], widthM: 3.4 }),
    baseOp('flat', { id: 'a3', base: [6, 0.15, 2.5], widthM: 3.4 }),
    baseOp('flat', { id: 'h1', base: [-2, 0.15, 2.5], widthM: 3.4 }),
  ];
  const items = matchLiveTenants(ops, ['NL.IMBAG.Pand.0363100012092013'], (x, z) => [x, z], table);
  assert.equal(items.length, 4);
  assert.equal(items[0].template, 'ah');
  assert.equal(items[1].template, 'ah');
  assert.equal(items[1].sign?.name, 'ALBERT HEIJN');
  assert.equal(items[1].sign?.isPrimary, true);
  assert.equal(items[0].sign, undefined, 'only primary AH bay carries the sign');
  assert.equal(items[3].template, 'hairdresser');
  assert.equal(items[3].sign?.name, 'HAARSTUDIO');
  assert.equal(items[3].sign?.isPrimary, true);

  // Building AH geometry includes room + backing band + AH logo + ALBERT HEIJN glyphs
  const geom = buildApertureGeometry([items[1]], 251, undefined, 240);
  assert.ok(geom.triangles > 20, `expected room + band + logo + letters, got ${geom.triangles}`);

  // Models with no matching shop stay un-dressed (no fake boutique interiors on churches/residences)
  assert.deepEqual(matchLiveTenants(ops, ['NL.IMBAG.Pand.9999999999999999'], (x, z) => [x, z], table), []);
});

test('Storefronts 2.0: attachRetailFit skips block-face street chunks (chunk-face-* / chunkPands)', () => {
  const noop = () => ({ x: 0, y: 0, z: 0 });
  assert.equal(attachRetailFit(null, { id: 'chunk-face-hooft-30-78' }, {}, {}, noop, null), 0);
  assert.equal(attachRetailFit(null, { id: 'custom-chunk', chunkPands: [{}] }, {}, {}, noop, null), 0);
});

test('Storefronts 2.0: isShopApertureEligible rejects foyers/curtain walls and narrow sash windows', () => {
  // Stadsschouwburg theatre foyer (27.3 m x 4.4 m = 120.3 m2)
  assert.equal(isShopApertureEligible(baseOp('flat', { widthM: 27.34, areaM2: 120.3 })), false);
  // Begijnhof / historic cottage sash window (1.0 m wide)
  assert.equal(isShopApertureEligible(baseOp('flat', { widthM: 1.0, areaM2: 1.8 })), false);
  // Double-height curtain wall over area cap even if width <= maxWidthM
  assert.equal(isShopApertureEligible(baseOp('flat', { widthM: 10.0, areaM2: APERTURE_FIT_LIMITS.maxAreaM2 + 5 })), false);
  // Normal retail bay (3.2 m x 3.0 m)
  assert.equal(isShopApertureEligible(baseOp('flat', { widthM: 3.2, areaM2: 9.6 })), true);
});

test('Storefronts 2.0: bespoke GLBs are default-OFF unless opted in or tagged isShopGlass', () => {
  const normalBay = baseOp('flat', { id: 'bay-1', widthM: 3.2, areaM2: 9.6 });
  const taggedBay = baseOp('flat', { id: 'shop-1', widthM: 3.2, areaM2: 9.6, isShopGlass: true });
  const hugeFoyer = baseOp('flat', { id: 'foyer', widthM: 27.3, areaM2: 120.3, isShopGlass: true });

  // Bespoke landmark with untagged ground glass -> 0 eligible apertures
  assert.deepEqual(selectAutoRetailApertures({ id: 'stadsschouwburg' }, [normalBay]), []);

  // Bespoke GLB with builder-tagged shop glass -> only eligible isShopGlass openings
  assert.deepEqual(
    selectAutoRetailApertures({ id: 'mixed-use-block' }, [normalBay, taggedBay, hugeFoyer]).map(o => o.id),
    ['shop-1'],
  );

  // Explicitly opted-in commercial arcade -> eligible bays pass, huge foyer still rejected
  assert.deepEqual(
    selectAutoRetailApertures({ id: 'commercial-arcade', retailApertures: true }, [normalBay, hugeFoyer]).map(o => o.id),
    ['bay-1'],
  );

  // Street chunks stay skipped even with opt-in / isShopGlass
  assert.deepEqual(selectAutoRetailApertures({ id: 'chunk-face-test', retailApertures: true }, [taggedBay]), []);

  // attachRetailFit returns 0 for un-opted bespoke GLBs even when apertures are installed
  installRetailApertures({ models: { stadsschouwburg: [normalBay] } });
  const fakeBatch = { addData() { throw new Error('must not attach to un-opted landmark'); } } as any;
  const noop = () => ({ x: 0, y: 0, z: 0 });
  assert.equal(
    attachRetailFit(null, { id: 'stadsschouwburg', suppressOsmIds: ['NL.IMBAG.Pand.0363100012168738'] }, {}, {}, noop, fakeBatch),
    0,
  );
  installRetailApertures({ models: {} });
});

test('Landmark safeguard (plan 2026-12-17): exact tenant or nothing; no nearest-shop fill across pands', () => {
  const table: ApertureShopTemplateTable = { source: 't', templates: ['cafe'], buildings: { 'NL.IMBAG.Pand.0363100012000001': [0, 2, 0] } };
  const near = baseOp('flat', { id: 'n', base: [3, 0.15, 0], widthM: 3 });
  // The cafe's point is 1 m from the opening, but the opening carries no pand of its own: the glass stays as built.
  assert.deepEqual(matchLiveTenants([near], ['NL.IMBAG.Pand.0363100012000001'], (x, z) => [x, z], table), []);
  // The opening of another pand (index 1) does not take pand 0's cafe either.
  assert.deepEqual(matchLiveTenants([{ ...near, pand: 1 }], ['NL.IMBAG.Pand.0363100012000001', 'NL.IMBAG.Pand.0363100012000002'], (x, z) => [x, z], table), []);
  // Its own pand's opening does.
  assert.equal(matchLiveTenants([{ ...near, pand: 0 }], ['NL.IMBAG.Pand.0363100012000001'], (x, z) => [x, z], table)[0]?.template, 'cafe');
});
