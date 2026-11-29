// Named regressions for the Museumplein pavilions (pavilionFronts.ts), build eb7e2b0:
//   db44c078 "definitely should not be drawn like a house": the Lockerpoint stair pavilion, pand 0363100012096166;
//   b4d67d55 "drawn more like a house (that door/window) than a business/shop": the Museumshop, pand 0363100012106475.
//   node --import tsx --test src/canalRecall/pavilionFronts.test.ts
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import zlib from 'node:zlib';
import { bayLayer } from './bayLook.ts';
import { CURTAIN_STYLE } from './glassParts.ts';
import { decorateFacade } from './genericFacades.ts';
import { lookHex } from './look/palette.ts';
import { PAVILION_FRONTS, pavilionsEnabled } from './pavilionFronts.ts';
import { meshBuildingFor, type Feature } from './threeBuildingFeatures.ts';

const TILE = path.resolve(import.meta.dirname, '../../public/data/extracts/amsterdam/building-tiles/14/8414/5385.geojson.gz');
const features = (JSON.parse(zlib.gunzipSync(fs.readFileSync(TILE)).toString('utf8')).features as Feature[]);
const P = 'NL.IMBAG.Pand.';
const LOCKERPOINT = `${P}0363100012096166`, SHOP = `${P}0363100012106475`;
/** The tile feature as the streamer stamps it (BAG year 1999, the identity-prior colour) and the generic facade decorator
 *  styles it: the house grammar it drew. */
const feature = (id: string) => { const f = features.find(x => x.properties.id === id); assert.ok(f, id); return decorateFacade<Feature>({ ...f!, properties: { ...f!.properties, constructionYear: 1999, appearanceStyleSource: 'citywide-identity-palette-v3-not-measured' } }); };
const g = globalThis as { __canalRecallPavilions?: boolean };
function build(f: Feature, look: 'photo' | 'storybook' | 'procedural', on: boolean) {
  g.__canalRecallPavilions = on;
  try { return meshBuildingFor(f, look)!; } finally { delete g.__canalRecallPavilions; }
}

test('flag: on by default, ?pavilions=0 / PAVILIONS=0 turn it off', () => {
  assert.equal(pavilionsEnabled(null, null), true);
  assert.equal(pavilionsEnabled('?engine=own&pavilions=0', null), false);
  assert.equal(pavilionsEnabled(null, '0'), false);
  assert.equal(pavilionsEnabled('?pavilions=1', '0'), true);
});

test('db44c078 / b4d67d55: both pavilions are one-storey tile features with no OSM material (why the table exists)', () => {
  for (const id of [LOCKERPOINT, SHOP]) {
    const p = feature(id).properties;
    assert.equal(p.material, undefined, id);
    assert.equal(typeof p.facadeStyle, 'string', 'a faced building: house cells');
    assert.ok(Number(p.height) < 6, `${id} ${p.height}`);
    assert.ok(PAVILION_FRONTS[id].pano.length > 0, 'read from a panorama');
  }
});

test('db44c078 / b4d67d55: every wall is glazing in the textured looks, with no house door, shop or sash cell', () => {
  const curtain = bayLayer('modern', CURTAIN_STYLE, 'upper');
  for (const id of [LOCKERPOINT, SHOP]) for (const look of ['photo', 'storybook'] as const) {
    const before = build(feature(id), look, false), after = build(feature(id), look, true);
    // Before: the house grammar, a faced wall with its own door cell (not the curtain) and facade extras.
    assert.equal(before.bare, undefined, `${id} ${look} before`);
    assert.ok(before.layers && before.layers.door !== curtain, `${id} ${look} before`);
    assert.equal(before.extras, true);
    assert.deepEqual(after.layers, { upper: curtain, ground: curtain, door: curtain }, `${id} ${look}`);
    assert.equal(after.style, 'modern');
    assert.equal(after.shop, false); assert.equal(after.shopfront, false); assert.equal(after.extras, false);
    assert.equal(after.shopRun, undefined, 'no quiet shop-run wall takes the sash cell back');
    assert.equal(after.wallHex, lookHex(PAVILION_FRONTS[id].frameHex, look));
    assert.equal(after.accentHex, lookHex(PAVILION_FRONTS[id].spandrelHex, look));
    assert.equal(after.heightM, before.heightM); assert.deepEqual(after.polygons, before.polygons);
  }
});

test('b4d67d55: the shop keeps its template front, boarded as the photo reads it, on glass walls', () => {
  // As the decorators stamp it (shopfronts.json kind shopWindow, shop-templates.json souvenir).
  const tpl = { ...feature(SHOP), properties: { ...feature(SHOP).properties, shopTemplate: ['souvenir', 4.883605, 52.359378], shopKind: 'shopWindow', shopColour: '#1c3a5e' } };
  const flags = globalThis as { __canalRecallRetailGround?: boolean; __canalRecallShopRun?: boolean };
  flags.__canalRecallRetailGround = true; flags.__canalRecallShopRun = true;
  try {
    g.__canalRecallPavilions = false;
    const before = meshBuildingFor(tpl, 'storybook')!;
    // Before: a shopfront whose walls away from the template took the quiet ground (sash windows) on the shop run.
    assert.equal(before.shopfront, true);
    assert.ok(before.shopRun, 'the shop run was set');
    g.__canalRecallPavilions = true;
    const b = meshBuildingFor(tpl, 'storybook')!;
    assert.equal(b.shopRun, undefined, 'no quiet wall');
    assert.equal(b.shopfront, false);
    assert.ok(b.retailFront, 'the souvenir template front is kept');
    assert.equal(b.retailFront!.template, 'souvenir');
    assert.equal(b.retailFront!.board?.fascia, lookHex(PAVILION_FRONTS[SHOP].retail!.board.fascia, 'storybook'));
  } finally { delete g.__canalRecallPavilions; delete flags.__canalRecallRetailGround; delete flags.__canalRecallShopRun; }
});

test('byte-identical when off, in the procedural look, and for every other feature of the tile', () => {
  for (const id of [LOCKERPOINT, SHOP]) {
    g.__canalRecallPavilions = false;
    const off = meshBuildingFor(feature(id), 'photo');
    delete g.__canalRecallPavilions;
    assert.notDeepEqual(meshBuildingFor(feature(id), 'photo'), off);
    assert.deepEqual(build(feature(id), 'procedural', true), build(feature(id), 'procedural', false));
  }
  let same = 0;
  for (const f of features) {
    if (PAVILION_FRONTS[String(f.properties.id)]) continue;
    assert.deepEqual(build(f, 'storybook', true), build(f, 'storybook', false));
    same++;
  }
  assert.ok(same > 500, `${same}`);
});
