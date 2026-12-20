// Run: node --import tsx --test src/canalRecall/shopProps/archetypes/archetypes.test.ts
// Lane shop-interiors-20261211: the gallery's per-archetype rooms, recorded once (recipes.ts) and flattened for the
// game (toTris.ts). Every archetype must build, stay inside its room, and stay cheap enough for the sign layer.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { RETAIL_TEMPLATES } from '../../retailTemplates.js';
import { coplanarPairs } from '../coplanar.js';
import { archetypeFor, buildInteriorRecord, interiorTris, interiorToThree, meshCount, roomThemeFor, type ThreeLike } from './index.js';

const here = fileURLToPath(new URL('.', import.meta.url));
/** Every archetype: those the templates reach, plus every branch named in the recipes (chain ids reach those). */
function allArchetypes(): string[] {
  const s = new Set<string>(RETAIL_TEMPLATES.map(t => archetypeFor(t, '')));
  for (const f of ['recipes-1.ts', 'recipes-2.ts', 'recipes-3.ts', 'recipes-4.ts', 'theme.ts']) {
    const text = fs.readFileSync(here + f, 'utf8');
    for (const m of text.matchAll(/tpl === '([^']+)'/g)) s.add(m[1]);
    for (const m of text.matchAll(/return '([^']+)';/g)) s.add(m[1]);
  }
  return [...s].sort();
}
const ARCHS = allArchetypes();
const Z0 = 0.1, Z1 = 3.1;
const shops = [null, { id: 'x-chain', name: 'Long Shop Name Here', kind: 'chain' }];

test('every archetype builds for v 0..3, hw 1.2 and 2.5, and its triangles stay in the room', () => {
  assert.ok(ARCHS.length > 80, `archetypes found: ${ARCHS.length}`);
  for (const a of ARCHS) for (let v = 0; v < 4; v++) for (const hw of [1.2, 2.5]) for (const shop of shops) {
    const tris = interiorTris(a, hw, Z0, Z1, shop, v);
    assert.ok(tris.length > 0, `${a} v${v} hw${hw}: no triangles`);
    for (const t of tris) {
      assert.match(t.hex, /^#[0-9a-f]{6}$/, `${a}: hex ${t.hex}`);
      for (const p of t.p) {
        assert.ok(p.every(Number.isFinite), `${a}: non-finite vertex`);
        assert.ok(Math.abs(p[0]) <= hw + 0.3, `${a} v${v} hw${hw}: x ${p[0].toFixed(2)} outside the front`);
        assert.ok(p[1] >= -2.0 && p[1] <= 0.05, `${a} v${v} hw${hw}: y ${p[1].toFixed(2)} outside the room depth`);
        assert.ok(p[2] >= -0.01 && p[2] <= Z1 - Z0 + 0.05, `${a} v${v} hw${hw}: z ${p[2].toFixed(2)} outside floor..ceiling`);
      }
      const n = Math.hypot(...t.n);
      assert.ok(Math.abs(n - 1) < 1e-6, `${a}: normal not unit`);
      assert.ok(t.n[1] >= -0.17 - 1e-9, `${a}: a face turned away from the street survived`);
    }
  }
});

/** Per-shop budget at hw 2.5. The few rooms over it are dense by design (a wall of 168 wine bottles, Bruna's magazine
 *  racks) and keep their own ceiling here, so any new offender, or one of these growing, fails. */
const BUDGET = 1500;
const HEAVY: Record<string, number> = { gallgall: 1900, liquor: 1900, wineShop: 1900, grapedistrict: 1900, bruna: 1650 };

test(`triangle budget per shop at hw 2.5 (median well under 800, each <= ${BUDGET})`, () => {
  const rows = ARCHS.map(a => {
    const counts = [0, 1, 2, 3].map(v => interiorTris(a, 2.5, Z0, Z1, null, v).length);
    return { a, max: Math.max(...counts), meshes: meshCount(buildInteriorRecord(a, 2.5, Z0, Z1, null, 0)) };
  }).sort((x, y) => y.max - x.max);
  const sorted = rows.map(r => r.max).sort((x, y) => x - y), median = sorted[sorted.length >> 1];
  console.log(`interior tris at hw 2.5 (max over v 0..3): ${rows.length} archetypes, median ${median}, max ${sorted[sorted.length - 1]}`);
  console.log('heaviest:', rows.slice(0, 10).map(r => `${r.a} ${r.max} (${r.meshes} meshes)`).join(', '));
  const over = rows.filter(r => r.max > BUDGET);
  if (over.length) console.log(`over ${BUDGET}: ${over.map(r => `${r.a} ${r.max}`).join(', ')}`);
  assert.ok(median < 800, `median ${median}`);
  for (const r of rows) assert.ok(r.max <= (HEAVY[r.a] ?? BUDGET), `${r.a}: ${r.max} tris over its budget ${HEAVY[r.a] ?? BUDGET}`);
});

// Parity with the gallery's original build3DInteriorModels: mesh counts the old three.js code made, read by running the
// original text (shopfronts.html before the port) against the recorder. The port was also checked byte-for-byte: the
// serialised record of 143 archetypes x v 0..4 x hw {1.2, 2.5} x 3 shops equalled the original's (4290 cases).
test('mesh counts match the original gallery code', () => {
  const want: Array<[string, number, number]> = [['duck', 169, 97], ['wakuli', 68, 56], ['bagels', 42, 38], ['bike', 108, 100], ['tattoo', 54, 54], ['pizzeria', 61, 61], ['nothing-such', 198, 129]];
  for (const [a, wide, narrow] of want) {
    assert.equal(meshCount(buildInteriorRecord(a, 2.5, 0, 3, null, 0)), wide, `${a} hw 2.5 v0`);
    assert.equal(meshCount(buildInteriorRecord(a, 1.2, 0, 3, null, 2)), narrow, `${a} hw 1.2 v2`);
  }
});

test('roomThemeFor gives a theme for every archetype and variant', () => {
  for (const a of ARCHS) for (let v = 0; v < 4; v++) {
    const t = roomThemeFor(a, v);
    assert.ok(Number.isFinite(t.wall) && Number.isFinite(t.floor) && Number.isFinite(t.light), `${a} v${v}`);
  }
});

test('interiorToThree builds one object per node with shared materials kept shared', () => {
  const made: Record<string, number> = {};
  const C = (name: string) => class { position = { set() {} }; rotation = { set() {} }; scale = { set() {} }; kids: unknown[] = []; add(o: unknown) { this.kids.push(o); } constructor() { made[name] = (made[name] ?? 0) + 1; } };
  const THREE = Object.fromEntries(['Group', 'Mesh', 'BoxGeometry', 'CylinderGeometry', 'SphereGeometry', 'ConeGeometry', 'TorusGeometry', 'PlaneGeometry', 'MeshStandardMaterial', 'MeshLambertMaterial', 'MeshBasicMaterial'].map(n => [n, C(n)])) as unknown as ThreeLike;
  const rec = buildInteriorRecord('kapper', 2.5, 0, 3, null, 0);
  let texCalls = 0;
  interiorToThree(THREE, rec, () => { texCalls++; return {}; });
  assert.equal(made.Mesh, meshCount(rec));
  assert.ok(texCalls >= 1, 'the kapper mirrors are textured');
  assert.ok(made.MeshStandardMaterial + (made.MeshBasicMaterial ?? 0) + (made.MeshLambertMaterial ?? 0) < made.Mesh, 'materials are shared, not one per mesh');
});

test('archetypeFor routes asian restaurants vs tokos, chain typo fixes, and non-supermarket breakouts', () => {
  // Cuisine restaurants stay sit-down restaurants even when names look Asian/Oriental
  assert.equal(archetypeFor('asian', 'asian'), 'asian');
  assert.equal(archetypeFor('asian', 'new-king'), 'asian');
  assert.equal(archetypeFor('asian', 'oriental-city'), 'asian');
  assert.equal(archetypeFor('asian', 'asian-flavours'), 'asian');
  assert.equal(archetypeFor('eatery', 'new-king'), 'bistro');
  for (const c of ['japanese', 'indian', 'steakhouse', 'mexican']) assert.equal(archetypeFor(c, c), c);
  // Pizzeria chains still get their branded interiors, generic pizzeria & pizza stay pizzeria
  assert.equal(archetypeFor('pizzeria', 'new-york-pizza'), 'nyp');
  assert.equal(archetypeFor('pizzeria', 'domino-s'), 'dominos');
  assert.equal(archetypeFor('pizzeria', 'de-pizzabakkers'), 'pizzabakkers');
  assert.equal(archetypeFor('pizzeria', 'papa-john-s'), 'pizzeria');
  assert.equal(archetypeFor('pizzeria', 'pizzeria'), 'pizzeria');
  assert.equal(archetypeFor('pizza', ''), 'pizzeria');
  // Explicit toko & Asian grocery rows still resolve to toko
  assert.equal(archetypeFor('toko', ''), 'toko');
  assert.equal(archetypeFor('toko', 'toko'), 'toko');
  assert.equal(archetypeFor('supermarket', 'amazing-oriental'), 'toko');
  assert.equal(archetypeFor('supermarket', 'hong-kong'), 'toko');
  assert.equal(archetypeFor('minimarket', 'dun-yong'), 'toko');
  assert.equal(archetypeFor('famFood', 'wah-nam-hong'), 'toko');
  // Chain regex typo fixes
  assert.equal(archetypeFor('bakery', 'vlaamsch-broodhuys'), 'vlaamschBrood');
  assert.equal(archetypeFor('bakery', 'vlaamsch-broodhuis'), 'vlaamschBrood');
  assert.equal(archetypeFor('hairdresser', 'kinki-kappers'), 'kinki');
  assert.equal(archetypeFor('hairdresser', 'kinki'), 'kinki');
  // Non-supermarket breakouts
  assert.equal(archetypeFor('famFood', ''), 'deli');
  assert.equal(archetypeFor('snackbar', ''), 'snackbar');
  assert.equal(archetypeFor('fastFood', ''), 'fastCasual');

  // No non-supermarket RETAIL_TEMPLATE falls back to the 198-mesh supermarket recipe
  const supermarketMeshes = meshCount(buildInteriorRecord('__supermarket_fallback__', 2.5, 0, 3, null, 0));
  const allowedSupermarket = new Set(['supermarket', 'jumbo']);
  for (const tpl of RETAIL_TEMPLATES) {
    const arch = archetypeFor(tpl, '');
    if (allowedSupermarket.has(tpl)) continue;
    const m = meshCount(buildInteriorRecord(arch, 2.5, 0, 3, null, 0));
    assert.notEqual(m, supermarketMeshes, `${tpl} -> ${arch} must not hit supermarket fallback`);
  }
});

test('roomThemeFor has 4 distinct variants on high-count & new multi-variant templates, and bespoke themes for new trades', () => {
  const multi = ['garage', 'practice', 'pizzeria', 'office', 'hotel', 'bike', 'minimarket', 'dentalClinic', 'coffeeshop', 'doner', 'gallery', 'fitness', 'jeweller', 'butcher', 'deli', 'wineShop', 'books'];
  for (const a of multi) {
    const sigs = new Set([0, 1, 2, 3].map(v => JSON.stringify(roomThemeFor(a, v))));
    assert.equal(sigs.size, 4, `${a}: expected 4 distinct roomThemeFor variants, got ${sigs.size}`);
  }
  const fallbackTheme = JSON.stringify(roomThemeFor('__no_such_arch__', 0));
  for (const a of ['estateAgent', 'travelAgency', 'copyShop', 'locksmith', 'snackbar']) {
    assert.notEqual(JSON.stringify(roomThemeFor(a, 0)), fallbackTheme, `${a} has its own roomThemeFor entry`);
  }
});

test('bespoke and enriched interiors meet richness counts and have zero coplanar overlaps across v=0..3', () => {
  const targets = ['garage', 'practice', 'estateAgent', 'travelAgency', 'copyShop', 'locksmith', 'snackbar', 'fitness', 'dentalClinic', 'veterinary', 'indian', 'butcher', 'deli', 'wineShop', 'grapedistrict', 'books', 'tattoo', 'gallery'];
  const g = globalThis as { __canalRecallRoomCoplanar?: boolean };
  for (const a of targets) {
    const wideMeshes = meshCount(buildInteriorRecord(a, 2.5, 0, 3, null, 0));
    assert.ok(wideMeshes >= 42, `${a}: expected >= 42 meshes at hw 2.5, got ${wideMeshes}`);
    for (let v = 0; v < 4; v++) for (const hw of [1.2, 2.5]) {
      // Zero coplanar pairs even before separateCoplanar (clean geometry for both Three.js gallery & toTris)
      g.__canalRecallRoomCoplanar = false;
      try {
        const raw = interiorTris(a, hw, Z0, Z1, null, v);
        assert.deepEqual(coplanarPairs(raw), [], `${a} v${v} hw${hw}: raw coplanar overlaps found`);
      } finally {
        delete g.__canalRecallRoomCoplanar;
      }
      // Also zero coplanar pairs with separateCoplanar active
      assert.deepEqual(coplanarPairs(interiorTris(a, hw, Z0, Z1, null, v)), [], `${a} v${v} hw${hw}: post-separate coplanar overlaps`);
    }
  }
  // Full catalog check across all 4 variants with roomCoplanar active
  for (const a of ARCHS) for (let v = 0; v < 4; v++) {
    assert.deepEqual(coplanarPairs(interiorTris(a, 1.6, Z0, Z1, null, v)), [], `${a} v${v}: catalog coplanar overlap`);
  }
});

test('leather (owner 2026-12-18): Mister B and ROB get the leather room; other shops starting "rob" do not', async () => {
  assert.equal(archetypeFor('boutique', 'mister-b'), 'leather');
  assert.equal(archetypeFor('boutique', 'rob'), 'leather');
  assert.equal(archetypeFor('boutique', 'rob-amsterdam'), 'leather');
  assert.notEqual(archetypeFor('boutique', 'rob-peetoom'), 'leather');
  const {interiorTris} = await import('./toTris.ts');
  const n = interiorTris('leather', 2.5, Z0, Z1, {id: 'mister-b', name: 'Mister B'}, 0).length;
  assert.ok(n > 200 && n <= BUDGET, `${n} triangles`);
});
