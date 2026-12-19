/**
 * Retail slots (live retail in custom buildings, plan 2026-12-17): the shopfront architecture without the tenant.
 *  - fit (buildingRecipe/fit.ts + retailSlot.ts): a `retailSlot` front cuts void openings lined matt dark, no shop glass,
 *    sign or fascia; the residential door stays; the void is clamped to the footprint.
 *  - the sidecar (retailBays.ts): bay rects in the chunk frame to lng/lat, ordered viewer-left to right.
 *  - LOD2 (retailSlotLod.ts): a void closes to one quad in its mouth, facing the street.
 *  - the migration (retailSlotMigrate.ts): what converts, what stays bespoke, and the minimal-diff text rewrite.
 * Fixture: the pilot face ceintuurbaan-93-101 (Subway 93, 95-99, De Toverschaar 101; strip 2023-01-03).
 *   node --import tsx --test src/canalRecall/blockFace/retailSlot.test.ts
 */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {houseIntents} from './intent.ts';
import {fitIntent} from '../buildingRecipe/fit.ts';
import {compileCanalHouseRecipe} from '../canalhouseRecipes.ts';
import {RETAIL_VOID, retailFanlight} from '../buildingRecipe/retailSlot.ts';
import {chunkRetailBaySidecar, frameToEastNorth} from './retailBays.ts';
import {closeRetailVoids, voidMouths} from './retailSlotLod.ts';
import {bespokeReasons, migrateFaceIntent, rewriteShopfrontText, slotOfShopfront} from './retailSlotMigrate.ts';
import type {BuildingFacts} from '../buildingRecipe/facts.ts';

const F = 'scripts/block-face/faces', FACE = 'ceintuurbaan-93-101';
const P93 = '0363100012156313', P95 = '0363100012155384';
const intents = houseIntents(JSON.parse(fs.readFileSync(`${F}/${FACE}/intent.json`, 'utf8')));
const facts = (pand: string): BuildingFacts => JSON.parse(fs.readFileSync(`${F}/${FACE}/pands/${pand}/facts.json`, 'utf8'));
const fitOf = (pand: string) => fitIntent(intents.find(i => i.pandId === pand)!, facts(pand));

test('Ceintuurbaan 93 (Subway) and 95-99: a retail slot is void openings, no shop glass, sign or fascia', () => {
  for (const pand of [P93, P95]) {
    const {recipe, report} = fitOf(pand), el = recipe.elevations[0], ops = el.openings!.value;
    const voids = ops.filter(o => o.void);
    assert.ok(voids.length >= 1, `${pand}: a bay`);
    for (const o of voids) {
      assert.ok(o.id.startsWith('retail-void-') && o.kind === 'window' && o.trimWidthM === RETAIL_VOID.trimM);
      assert.ok(o.widthM >= RETAIL_VOID.minWidthM && o.heightM > 2);
    }
    assert.ok(!ops.some(o => /shop|fascia/.test(o.id) && !o.void), `${pand}: no shop glass`);
    const dress = el.dressings?.value ?? [];
    assert.ok(!dress.some(d => /fascia|sign|stallriser|riser/.test(d.id)), `${pand}: no fascia, sign or riser`);
    assert.ok((el.blocks?.value ?? []).some(d => d.id.startsWith('shop-pier-left-')), `${pand}: piers`);
    const rv = report.fronts[0].retailVoids!;
    assert.equal(rv.length, voids.length);
    for (const v of rv) assert.ok(v.depthM >= RETAIL_VOID.minDepthM && v.depthM <= RETAIL_VOID.depthM, `${pand}: depth ${v.depthM} clamped`);
  }
});

test('the void is lined matt dark and its material is tagged void; no shop surface', () => {
  const {recipe} = fitOf(P93), group = compileCanalHouseRecipe(recipe).group;
  const surfaces = new Set<string>();
  group.traverse((o: any) => { if (o.isMesh) surfaces.add(o.userData.surface); });
  assert.ok(surfaces.has('void'));
  assert.ok(!surfaces.has('shop'));
  let voidMeshes = 0;
  group.traverse((o: any) => { if (o.isMesh && o.userData.surface === 'void') voidMeshes++; });
  assert.ok(voidMeshes >= 5, 'jambs, soffit, floor and back');
});

test('the sidecar projects bays to lng/lat with the chunk instance, viewer-left to right', () => {
  const inst = {anchor: [4.9, 52.37] as [number, number], northOffsetDegrees: 0};
  // n = 0: frame +x is east, +z is south (glTF +Z -> (-sin n, cos n) in (east, south)).
  const r = (v: number[]) => v.map(x => Math.round(x * 1000) / 1000 + 0);
  assert.deepEqual(r(frameToEastNorth(inst, 1, 0)), [1, 0]);
  assert.deepEqual(r(frameToEastNorth(inst, 0, 1)), [0, -1]);
  // A front facing south (+z): the viewer stands south looking north, so viewer-left is west.
  const mk = (id: string, x0: number, x1: number) => ({pandId: P93, frontId: 'f0', id, a: [x0, 0, 0] as [number, number, number], b: [x1, 0, 0] as [number, number, number], outward: [0, 1] as [number, number], heightM: 3, depthM: 4, storeys: 1 as const});
  const side = chunkRetailBaySidecar('face-x', [mk('v0', 0, 3), mk('v1', 4, 7)], inst);
  assert.equal(side.bays.length, 2);
  const lng = side.bays.map(b => (b.a[0] + b.b[0]) / 2);
  assert.ok(lng[0] < lng[1], 'the western bay first');
  for (const b of side.bays) assert.ok(b.a[0] < b.b[0] && Math.abs(b.a[1] - b.b[1]) < 1e-6, 'each bay runs viewer-left (west) to right');
  assert.equal(side.bays[0].depthM, 4);
  assert.equal(side.bays[0].y1 - side.bays[0].y0, 3);
});

test('LOD2 closes a void to one quad in its mouth, facing out', () => {
  // A void 2 m wide, 3 m high, 4 m deep behind the facade plane z = 0, street at +z: back, two jambs, soffit, floor.
  const P: number[] = [], I: number[] = [];
  const quad = (a: number[], b: number[], c: number[], d: number[]) => { const k = P.length / 3; P.push(...a, ...b, ...c, ...d); I.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  quad([0, 0, -4], [2, 0, -4], [2, 3, -4], [0, 3, -4]);
  quad([0, 0, 0], [0, 0, -4], [0, 3, -4], [0, 3, 0]);
  quad([2, 0, -4], [2, 0, 0], [2, 3, 0], [2, 3, -4]);
  quad([0, 3, 0], [0, 3, -4], [2, 3, -4], [2, 3, 0]);
  quad([0, 0, 0], [2, 0, 0], [2, 0, -4], [0, 0, -4]);
  const nFaces = I.length / 3;
  // A wall face of another material that must stay.
  const k = P.length / 3; P.push(5, 0, 0, 6, 0, 0, 6, 1, 0); I.push(k, k + 1, k + 2);
  const faces = {positions: P, indices: I, facePands: Array(nFaces + 1).fill(0), colours: Array(P.length).fill(0.1), uvs: Array(P.length / 3 * 2).fill(0), faceMaterials: [...Array(nFaces).fill('void'), 'wall']};
  const mouths = voidMouths(faces, f => faces.faceMaterials[f] === 'void');
  assert.equal(mouths.length, 1);
  assert.deepEqual(mouths[0].normal.map(v => Math.round(v)), [0, 0, 1]);
  for (const c of mouths[0].corners) assert.ok(Math.abs(c[2]) < 1e-6, 'the quad is in the facade plane');
  const closed = closeRetailVoids(faces, f => faces.faceMaterials[f] === 'void');
  assert.equal(closed.mouths, 1);
  assert.equal(closed.faces.indices.length / 3, 1 + 2);
  assert.deepEqual(closed.faces.faceMaterials, ['wall', 'void', 'void']);
  // Counter-clockwise from outside: the first new face's normal points to +z.
  const fp = closed.faces.positions, fi = closed.faces.indices.slice(3, 6).map(v => [fp[v * 3], fp[v * 3 + 1], fp[v * 3 + 2]]);
  const u = fi[1].map((v, j) => v - fi[0][j]), w = fi[2].map((v, j) => v - fi[0][j]);
  assert.ok(u[0] * w[1] - u[1] * w[0] > 0);
  // No void: the faces come back as they were.
  assert.equal(closeRetailVoids(faces, () => false).faces, faces);
});

test('migration: an ordinary shopfront becomes its slot; landmarks and logos stay baked', () => {
  const sf = {colour: '#242628', bays: [1, 1], fascia: true, sign: {text: 'TOURS & TICKETS', textColour: '#e0483e', mount: 'fascia'}, residentialDoor: 'left', awning: {style: 'rigid', colour: '#4a4a3c'}} as any;
  assert.deepEqual(slotOfShopfront(sf), {paint: '#242628', awning: {style: 'rigid', colour: '#4a4a3c'}, residentialDoor: 'left', bays: [1, 1]});
  assert.deepEqual(slotOfShopfront({awning: {style: 'straight', colour: 'red'}} as any), {}, 'a fabric awning is the tenant');
  assert.deepEqual(bespokeReasons({}, false, () => null), []);
  assert.deepEqual(bespokeReasons({bespoke: true} as any, false, () => null), ['shopfront.bespoke']);
  // An arched head is the slot's own since 2026-12-18 (retailSlot.ts retailFanlight): no longer a reason to stay baked.
  assert.deepEqual(bespokeReasons({head: 'round'} as any, false, () => null), []);
  assert.deepEqual(slotOfShopfront({colour: '#dcdad2', head: 'round', awning: {style: 'fabric-straight', colour: '#204088'}, sign: {text: 'MAKELAAR BERT'}} as any), {paint: '#dcdad2', head: 'round'});
  assert.match(bespokeReasons({display: '#e8c890'} as any, false, () => null).join(), /display/);
  assert.match(bespokeReasons({sign: {text: 'CHANEL'}} as any, false, t => t === 'CHANEL' ? {} : null).join(), /brand logo/);
  assert.match(bespokeReasons({}, true, () => null).join(), /groundFront/);
  const face = {sources: [{capturedAt: '2023-01-03'}], houses: [
    {pandId: 'a', address: 'A 1', design: {fronts: [{storeys: 3, shopfront: sf}]}},
    {pandId: 'b', design: {fronts: [{storeys: 3, shopfront: {...sf, display: '#e8c890'}}]}},
  ]};
  const r = migrateFaceIntent(face, () => null);
  assert.equal(r.converted.length, 1);
  assert.equal(r.converted[0].sign?.text, 'TOURS & TICKETS');
  assert.equal(r.converted[0].stripDate, '2023-01-03');
  assert.equal(r.bespoke.length, 1);
  assert.deepEqual(Object.keys(r.intent.houses[0].design.fronts[0]), ['storeys', 'retailSlot'], 'the slot takes the shopfront\'s place');
  assert.ok(face.houses[0].design.fronts[0].shopfront, 'the input is not touched');
  // The text rewrite changes only the shopfront's lines and parses back to the migrated intent.
  const raw = '{\n "sources": [{"capturedAt": "2023-01-03"}],\n "houses": [\n  {\n   "pandId": "a",\n   "address": "A 1",\n   "design": {\n    "fronts": [\n     {\n      "storeys": 3,\n      "shopfront": {\n       "colour": "#242628",\n       "bays": [1, 1],\n       "fascia": true,\n       "sign": {"text": "TOURS & TICKETS", "textColour": "#e0483e", "mount": "fascia"},\n       "residentialDoor": "left",\n       "awning": {"style": "rigid", "colour": "#4a4a3c"}\n      }\n     }\n    ]\n   }\n  },\n  {"pandId": "b", "design": {"fronts": [{"storeys": 3, "shopfront": {"display": "#e8c890", "colour": "#242628", "bays": [1, 1], "fascia": true, "sign": {"text": "TOURS & TICKETS", "textColour": "#e0483e", "mount": "fascia"}, "residentialDoor": "left", "awning": {"style": "rigid", "colour": "#4a4a3c"}}}]}}\n ]\n}\n';
  const out = rewriteShopfrontText(raw, r.pairs);
  assert.deepEqual(JSON.parse(out), JSON.parse(JSON.stringify(r.intent)));
  assert.ok(out.includes('      "retailSlot": {\n       "paint": "#242628",\n       "awning": {"style": "rigid", "colour": "#4a4a3c"},\n       "residentialDoor": "left",\n       "bays": [1, 1]\n      }'));
  assert.ok(out.endsWith(raw.slice(raw.indexOf('  {"pandId": "b"'))), 'the bespoke house is untouched');
  assert.throws(() => rewriteShopfrontText('{}', r.pairs), /not found/);
  // A face's own types library with the same shopfront text stays: only the houses' shopfronts are rewritten.
  const typed = raw.replace('{\n "sources"', '{\n "types": [{"grounds": {"main": {"shopfront": {"colour": "#242628", "bays": [1, 1], "fascia": true, "sign": {"text": "TOURS & TICKETS", "textColour": "#e0483e", "mount": "fascia"}, "residentialDoor": "left", "awning": {"style": "rigid", "colour": "#4a4a3c"}}}}}],\n "sources"');
  const typedOut = rewriteShopfrontText(typed, r.pairs);
  assert.deepEqual(JSON.parse(typedOut).houses, JSON.parse(JSON.stringify(r.intent)).houses);
  assert.ok(JSON.parse(typedOut).types[0].grounds.main.shopfront, 'the types library is untouched');
});

test('retailFanlight: a round head keeps half the pane, cut down so the bay keeps archVoidM; no room = square', () => {
  const a = retailFanlight('round', 'retail-fan-0', 0, 2, 0, 4.3)!;
  assert.equal(a.fan.riseM, round3((2 - 2 * RETAIL_VOID.fanTrimM) / 2));
  assert.ok(a.voidHeightM > RETAIL_VOID.archVoidM, 'a narrow arch leaves the bay taller than the minimum');
  assert.equal(round3(a.voidHeightM + RETAIL_VOID.lintelBandM + a.fan.heightM), 4.3, 'void, transom and fanlight fill the shop height');
  const wide = retailFanlight('round', 'f', 0, 8, 0, 4.3)!;
  assert.equal(wide.voidHeightM, RETAIL_VOID.archVoidM, 'a wide arch is cut down to keep the bay');
  assert.equal(retailFanlight('segmental', 'f', 0, 3, 0, 2.8), null, 'no room over a 2.4 m bay');
});

test('Jan Pieter Heijestraat 108 (MAKELAAR BERT, 2026-12-18): the arched shop is a slot: open bays under arched fanlights, no sign or awning', () => {
  const H = 'heije-94-106', P = '0363100012104660';
  const it = houseIntents(JSON.parse(fs.readFileSync(`${F}/${H}/intent.json`, 'utf8'))).find(i => i.pandId === P)!;
  assert.deepEqual(it.fronts[0].retailSlot, {paint: '#dcdad2', head: 'round'});
  const {recipe, report} = fitIntent(it, JSON.parse(fs.readFileSync(`${F}/${H}/pands/${P}/facts.json`, 'utf8')));
  const ops = recipe.elevations[0].openings!.value, voids = ops.filter(o => o.void), fans = ops.filter(o => o.id.startsWith('retail-fan-'));
  assert.equal(voids.length, 2);
  assert.equal(fans.length, 2);
  for (const [i, v] of voids.entries()) {
    const fan = fans[i];
    assert.ok(v.heightM >= RETAIL_VOID.archVoidM && v.head === undefined, 'the void stays square, at least archVoidM');
    assert.equal(fan.head, 'segmental');
    assert.ok(fan.headRiseM! > 1, 'a round arch');
    assert.equal(round3(fan.bottomM - (v.bottomM + v.heightM)), RETAIL_VOID.lintelBandM, 'the fanlight stands on the stone transom');
  }
  assert.deepEqual(report.fronts[0].retailVoids!.map(v => v.heightM), voids.map(v => v.heightM), 'the live layer fills the square bay');
  const group = compileCanalHouseRecipe(recipe).group;
  let names = '';
  group.traverse((o: any) => { names += `${o.name} `; });
  assert.ok(!/sign|awning|fascia/.test(names), 'no sign, awning or fascia');
});
const round3 = (v: number) => Math.round(v * 1000) / 1000;
