/**
 * Kit retail slot (lane r25-g): live names fill a kit house's baked sign only when newer than the strip; side street
 * faces with shop use get a shopfront; byte-identical without the input.
 *   node --import tsx --test src/canalRecall/kitRetail/kitRetail.test.ts
 */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {decidePand, decideShopSlot, fillIntentSlots, fillShopSlot, liveShopOf, nameChainFromOsm, nameKey, namesAgree, SIDE_EVIDENCE, sideHasShopGlass, sideShopEvidence, sideShopExtent, sideStreetFaces, type P2, type PandGroundUse, signTextOf, sourceDateOf, type KitRetailPand, type LiveShop, type ShopTemplateTable} from './kitRetail.ts';
import {kitRetailEnabled} from './flag.ts';
import {addCornerShop, clearOfNeighbours, CORNER_SHOP} from './cornerShop.ts';
import {variantRefusal} from '../../../scripts/kit-retail/variantGate.ts';
import * as T from 'three';
import {lngLatToRd, rdToLngLat} from '../rdCoordinates.ts';
import {chunkSpecWith} from '../landmarks/ordinaryChunks.ts';
// Kit tenant dress (kitDress.ts) runs with the shopfront gate.
import './kitDress.test.ts';
import type {ShopfrontIntent} from '../buildingRecipe/intent.ts';

const table: ShopTemplateTable = {source: '© OpenStreetMap contributors (ODbL), Overpass 2026-11-14', templates: ['boutique', 'souvenir', 'cafe'],
  buildings: {'NL.IMBAG.Pand.1': [0, 4.88, 52.36, 'CANADA GOOSE'], 'NL.IMBAG.Pand.2': [1, 4.88, 52.36], 'NL.IMBAG.Pand.3': [2, 4.88, 52.36, '@starbucks']}, fsq: ['NL.IMBAG.Pand.2'], awnings: {'NL.IMBAG.Pand.1': '#112233'}};
const sf = (o: Partial<ShopfrontIntent> = {}): ShopfrontIntent => ({colour: '#1c1c1a', fascia: true, fasciaColour: '#1c1c1a', name: 'Canada Goose', sign: {text: 'CANADA GOOSE', textColour: '#f0ece4', span: 0.6}, evidence: 'strip 2024-12-11 x 0-205', ...o});
const live = (word: string | undefined, asOf: string | null = '2026-11-14'): LiveShop => ({template: 'boutique', ...(word ? {word} : {}), at: [4.88, 52.36], fsq: false, asOf});

test('live rows: template, word, chain word, source date, fsq, awning', () => {
  assert.equal(sourceDateOf(table.source), '2026-11-14');
  assert.deepEqual(liveShopOf(table, '1'), {template: 'boutique', word: 'CANADA GOOSE', at: [4.88, 52.36], fsq: false, asOf: '2026-11-14', awning: '#112233'});
  assert.equal(liveShopOf(table, 'NL.IMBAG.Pand.2')!.word, undefined);
  assert.equal(liveShopOf(table, '2')!.fsq, true);
  assert.equal(liveShopOf(table, '3', k => (k === 'starbucks' ? 'Starbucks' : undefined))!.word, 'Starbucks');
  assert.equal(liveShopOf(table, '9'), null);
  // An OSM check_date newer than the table dates the row.
  assert.equal(liveShopOf(table, '1', undefined, '2026-11-20')!.asOf, '2026-11-20');
});

test('names: shortened signs, articles, ampersands and misspellings agree; different shops do not', () => {
  for (const [a, b] of [['AMSTERDAM BIKE STORE', 'BIKE STORE'], ['De Peperbol', 'PEPERBOL'], ['Arie Op De Hoek', 'ARIE OP HOEK'], ['N&N Stoffen', 'N N STOFFEN'], ['Massimo Dutti', 'MASSIMU DUTTI'], ['Bvlgari', 'BULGARI'], ['Tommy Hilfiger', 'HILFIGER'], ["Vishandel 't Centrum", 'T CENTRUM']]) assert.ok(namesAgree(a, b), `${a} / ${b}`);
  for (const [a, b] of [['Jil Sander', "CHURCH S"], ['Ralph Lauren', 'KOOPLES'], ['Mevibite', 'DONER FACTORY'], ['Paris XL', 'PARFUMERIE']]) assert.ok(!namesAgree(a, b), `${a} / ${b}`);
  assert.equal(nameKey('Café Peep'), 'CAFEPEEP');
  assert.equal(signTextOf('Claudia Sträter'), 'CLAUDIA STRATER');
  assert.equal(signTextOf('Hermès'), 'HERMES');
  assert.equal(signTextOf('龍'), null);
});

test('slot decision: baked stays without live data, without a live name, when agreeing or older; live wins when fresher', () => {
  assert.equal(decideShopSlot(sf(), null, '2024-12-11').why, 'no-live');
  assert.equal(decideShopSlot(sf(), live(undefined), '2024-12-11').why, 'no-live-name');
  assert.equal(decideShopSlot(sf(), live('1'), '2024-12-11').why, 'no-live-name');
  assert.equal(decideShopSlot(sf(), live('CANADA GOOSE'), '2024-12-11').why, 'agree');
  // David 2026-11-29: a nameless strip front takes a fresher live name, except a logo-only sign; an older live row does not.
  const unnamed = decideShopSlot(sf({name: undefined, sign: undefined}), live('THE GIFTSHOP'), '2024-12-11');
  assert.deepEqual([unnamed.use, unnamed.why, unnamed.word], ['live', 'live-fresher', 'THE GIFTSHOP']);
  assert.equal(decideShopSlot(sf({name: undefined, sign: undefined, evidence: 'strip 2024-12-11: black pui, a small gold monogram on the fascia'}), live('THE GIFTSHOP'), '2024-12-11').why, 'baked-unnamed');
  assert.equal(decideShopSlot(sf({name: undefined, sign: undefined}), live('THE GIFTSHOP', '2024-06-01'), '2024-12-11').why, 'baked-fresher');
  assert.equal(decideShopSlot(sf(), live('TESLA', '2024-06-01'), '2024-12-11').why, 'baked-fresher');
  assert.equal(decideShopSlot(sf(), live('TESLA', null), '2024-12-11').why, 'live-undated');
  const d = decideShopSlot(sf(), live('Tesla'), '2024-12-11');
  assert.deepEqual([d.use, d.why, d.word], ['live', 'live-fresher', 'TESLA']);
  assert.equal(decideShopSlot(undefined, live('Tesla'), null).why, 'no-shopfront');
});

test('fillShopSlot keeps the measured front and changes only the name', () => {
  const base = sf(), kept = fillShopSlot(base, decideShopSlot(base, live('CANADA GOOSE'), '2024-12-11'));
  assert.equal(kept, base);
  const filled = fillShopSlot(base, decideShopSlot(base, live('Tesla'), '2024-12-11'));
  assert.equal(filled.sign!.text, 'TESLA');
  assert.equal(filled.name, 'Tesla');
  for (const k of ['colour', 'fascia', 'fasciaColour'] as const) assert.equal(filled[k], base[k]);
  assert.equal(filled.sign!.textColour, base.sign!.textColour);
  assert.equal(filled.sign!.span, base.sign!.span);
  assert.match(filled.evidence!, /kit retail: live name "Tesla" \(2026-11-14\) replaces the 2024-12-11 strip's "Canada Goose"/);
});

test('one live business per pand: a pand with two baked shops keeps both', () => {
  const two = [{shopfront: sf()}, {shopfront: sf({name: 'Other', sign: {text: 'OTHER', textColour: '#ffffff'}})}];
  assert.equal(decidePand(two, live('Tesla'), '2024-12-11').decision.why, 'multi-shop');
  const intents = [{pandId: '1', fronts: [{shopfront: sf()}]}, {pandId: '2', fronts: [{shopfront: sf()}]}];
  const pands = new Map<string, KitRetailPand>([['1', {live: live('Tesla'), sides: []}]]);
  const {intents: out, decisions} = fillIntentSlots(intents, () => '2024-12-11', {pands});
  assert.equal(out[0].fronts[0].shopfront!.sign!.text, 'TESLA');
  assert.equal(out[1], intents[1]);
  assert.equal(decisions.get('2')!.why, 'no-live');
});

test('side street faces: an L corner sees its side street; a party side and the back do not', () => {
  // A 6 x 12 m pand, front on y = 0 facing -y; a side street 6 m east (x = 12); a neighbour against its west side.
  const ring: [number, number][] = [[0, 0], [6, 0], [6, 12], [0, 12]];
  const streets = [{a: [-50, -6] as [number, number], b: [50, -6] as [number, number]}, {a: [12, -50] as [number, number], b: [12, 50] as [number, number]}];
  const neighbour = [{a: [-0.01, 0] as [number, number], b: [-0.01, 12] as [number, number]}];
  const faces = sideStreetFaces([ring], [0, -1], neighbour, streets);
  assert.equal(faces.length, 1);
  assert.deepEqual([faces[0].a, faces[0].b, faces[0].n.map(v => Math.round(v) + 0), faces[0].streetM], [[6, 0], [6, 12], [1, 0], 5.95]);
  // A building across the side gap blocks it.
  assert.equal(sideStreetFaces([ring], [0, -1], [...neighbour, {a: [9, -1], b: [9, 13]}], streets).length, 0);
  const side = faces[0], front = {a: [0, 0] as [number, number], b: [6, 0] as [number, number]}, id = (p: [number, number]) => p;
  assert.equal(sideShopEvidence(side, front, 'Front St', {osm: [{lngLat: [6.5, 9], tags: {shop: 'car'}}]}, true, id), 'osm-shop-on-side');
  assert.equal(sideShopEvidence(side, front, 'Front St', {groundUnits: [{address: 'Side St 2', use: 'winkelfunctie'}]}, false, id), 'bag-shop-on-side-street');
  assert.equal(sideShopEvidence(side, front, 'Front St', {groundUnits: [{address: 'Front St 29-H', use: 'winkelfunctie'}]}, true, id), 'bag-shop-corner');
  assert.equal(sideShopEvidence(side, front, 'Front St', {groundUnits: [{address: 'Front St 29-H', use: 'winkelfunctie'}]}, false, id), null);
  assert.equal(sideShopEvidence(side, front, 'Front St', {groundUnits: [{address: 'Side St 2', use: 'woonfunctie'}]}, true, id), null);
});

test('side evidence reaches: an OSM shop 6 m, a BAG unit only round the corner with the front, 9 m along it', () => {
  // The 6 x 12 m pand of the test above, its side street face 12 m long.
  const side = {a: [6, 0] as P2, b: [6, 12] as P2, n: [1, 0] as P2, lengthM: 12, streetM: 6}, front = {a: [0, 0] as P2, b: [6, 0] as P2}, id = (p: P2) => p;
  // A node 7 m out from the side is nearer it than the front, but not on it.
  assert.equal(sideShopEvidence(side, front, 'Front St', {osm: [{lngLat: [13, 9], tags: {shop: 'car'}}]}, true, id, SIDE_EVIDENCE), null);
  assert.equal(sideShopEvidence(side, front, 'Front St', {osm: [{lngLat: [13, 9], tags: {shop: 'car'}}]}, true, id, null), 'osm-shop-on-side');
  // A side 10 m behind the front (not meeting it) takes no BAG unit.
  const back = {...side, a: [6, 10] as P2, b: [6, 16] as P2, lengthM: 6};
  assert.equal(sideShopEvidence(back, front, 'Front St', {groundUnits: [{address: 'Side St 2', use: 'winkelfunctie'}]}, true, id), null);
  // A BAG reason's 12 m side is drawn the 9 m from the corner; an OSM side whole.
  const c = sideShopExtent(side, front, 'bag-shop-corner')!;
  assert.deepEqual([c.a, c.b, c.lengthM], [[6, 0], [6, SIDE_EVIDENCE.wrapM], SIDE_EVIDENCE.wrapM]);
  assert.equal(sideShopExtent(side, front, 'osm-shop-on-side'), side);
});

test('Hudsonhof (evertsen-91-135, pand 0363100012085815): the Dirk on the Mercatorplein side dresses none of the block\'s side faces', () => {
  // Jan Evertsenstraat 121-125 is a 94-unit courtyard block; the Dirk node and its template point stand on its
  // Mercatorplein side. Before the reach, four side faces (115 m, the 24 m Hudsonhof return among them) drew Dirk glass.
  const dir = 'scripts/block-face/faces/evertsen-91-135';
  const facts = JSON.parse(fs.readFileSync(path.join(dir, 'pands/0363100012085815/facts.json'), 'utf8'));
  const use = JSON.parse(fs.readFileSync(path.join(dir, 'uses.json'), 'utf8')).pands.find((p: {pandId: string}) => p.pandId === '0363100012085815') as PandGroundUse;
  const evidence: PandGroundUse = {...use, osm: [...(use.osm ?? []), {lngLat: [4.851822, 52.369358], tags: {shop: 'dirk'}}]};
  const f = facts.fronts[0], front = {a: f.endpointsRD[0] as P2, b: f.endpointsRD[1] as P2}, toPlane = (p: P2) => lngLatToRd(p[0], p[1]) as P2;
  // The side faces as kit-retail.ts finds them (named front-door streets within 150 m; no neighbour walls, so more
  // sides see a street than the inventory's 4: a stricter pin).
  const FRONT = new Set(['residential', 'living_street', 'pedestrian', 'unclassified', 'tertiary', 'secondary', 'primary', 'cycleway']);
  const streets = (JSON.parse(fs.readFileSync('public/data/extracts/amsterdam/streets-routing.json', 'utf8')) as {name?: string; highway?: string; path?: number[][]}[])
    .filter(w => (!w.highway || FRONT.has(w.highway)) && w.path?.some(q => Math.abs(q[1] - 4.8521) < 0.002 && Math.abs(q[0] - 52.3698) < 0.0015))
    .flatMap(w => w.path!.slice(1).map((q, i) => ({a: lngLatToRd(w.path![i][1], w.path![i][0]) as P2, b: lngLatToRd(q[1], q[0]) as P2, ...(w.name ? {name: w.name} : {})})));
  const sides = sideStreetFaces(facts.surveyFootprintPolygonsRD.map((p: P2[][]) => p[0]), f.outwardNormalRD as P2, [], streets);
  assert.ok(sides.length >= 4);
  const was = sides.filter(s => sideShopEvidence(s, front, f.street, evidence, true, toPlane, null));
  const ret = was.find(s => { const m = rdToLngLat((s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2); return Math.abs(m[0] - 4.852278) < 0.00003 && Math.abs(m[1] - 52.370011) < 0.00003; });
  assert.ok(ret && ret.lengthM > 20, 'without the reach the Hudsonhof return took the Dirk');
  assert.deepEqual(sides.map(s => sideShopEvidence(s, front, f.street, evidence, true, toPlane)).filter(Boolean), []);
});

test('?kitRetail=0 draws the baked chunk; a chunk without a variant is the same either way', () => {
  assert.equal(kitRetailEnabled('?kitRetail=0'), false);
  assert.equal(kitRetailEnabled('?x=1'), true);
  assert.equal(kitRetailEnabled(null, '0'), false);
  const manifest = JSON.parse(fs.readFileSync('public/canal-drive/ordinary-buildings-data/chunks.json', 'utf8'));
  // The entry as it is without a variant (an installed variant is set below).
  const {kitRetail: _installed, ...c} = manifest.chunks.find((x: {id: string}) => x.id === 'chunk-face-hooft-29-63');
  void _installed;
  const g = globalThis as {__canalRecallKitRetail?: boolean; __canalRecallKitDress?: boolean};
  g.__canalRecallKitRetail = true;
  const plain = chunkSpecWith(c, new Set());
  const variant = {...c, kitRetail: {modelUrl: './models/ordinary-buildings/chunks/chunk-face-hooft-29-63.kr.glb', sha256: 'x', bytes: 1, triangles: 1, asOf: '2026-11-14'}};
  assert.equal(chunkSpecWith(variant, new Set()).modelUrl, variant.kitRetail.modelUrl);
  g.__canalRecallKitRetail = false;
  assert.deepEqual(chunkSpecWith(variant, new Set()), plain);
  delete g.__canalRecallKitRetail;
  // Lane shop-kit-dress: kitDress is on by default; ?kitDress=0 falls back to the kitRetail variant.
  const dressed = {...variant, kitDress: {modelUrl: './models/ordinary-buildings/chunks/chunk-face-hooft-29-63.kd.glb', sha256: 'y', bytes: 1, triangles: 1, asOf: '2026-11-14'}};
  assert.equal(chunkSpecWith(dressed, new Set()).modelUrl, dressed.kitDress.modelUrl);
  g.__canalRecallKitDress = false;
  assert.deepEqual(chunkSpecWith(dressed, new Set()), chunkSpecWith(variant, new Set()));
  delete g.__canalRecallKitDress;
});

test('photo-verified conflicts keep the strip name against stale unverified OSM; a newer check_date still wins', () => {
  const mcqueen = sf({name: 'Alexander McQueen', sign: {text: 'ALEXANDER MCQUEEN', textColour: '#f0ece4', span: 0.7}});
  assert.equal(decideShopSlot(mcqueen, live('CORNELIANI', '2026-11-14'), '2024-12-11', 'Corneliani').use, 'baked');
  const verified: LiveShop = {...live('CORNELIANI', '2026-11-14'), checkDate: '2025-06-01'};
  assert.equal(decideShopSlot(mcqueen, verified, '2024-12-11', 'Corneliani').use, 'live');
});

test('cornerShop uses indexed brand logo quad (signLogo) instead of stick lettering when available', () => {
  const grp = wallGroup();
  const side = {a: [0, 0] as P2, b: [8, 0] as P2, n: [0, -1] as P2, lengthM: 8, streetM: 4, why: 'osm' as const};
  addCornerShop(grp, side, [0, 0], 4.2, {pui: '#8a5a30', fascia: '#7a4e2a', glass: '#2a3a42', sign: 'LOUIS VUITTON'}, '0363100012254583');
  const logoMesh = grp.children.find(c => c.name === 'shop/corner-logo') as T.Mesh | undefined;
  assert.ok(logoMesh, 'LOUIS VUITTON corner shop should emit shop/corner-logo');
  assert.equal(logoMesh.userData.surface, 'signLogo');
  assert.equal(logoMesh.userData.signLogo.slug, 'louis-vuitton');
});

test('block-face compile: an empty kit retail input is byte-identical; a live name and a corner change only the shop', async () => {
  const {compileBlockFace} = await import('../blockFace/compile.ts');
  const {validateBlockFace} = await import('../blockFace/intent.ts');
  const {fileTypeLoader} = await import('../blockFace/typeLibrary.ts');
  const dir = 'scripts/block-face/faces/hooft-29-63', read = (f: string) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  const face = validateBlockFace(read('intent.json'), read('discovery.json').members, fileTypeLoader());
  // Three houses keep the compile quick; the first is PC Hooftstraat 29, the Hobbemastraat corner.
  const small = {...face, houses: face.houses.slice(0, 3), continuity: {...face.continuity, corniceGroups: [], measuredEaves: [], crownFromPhoto: [], canopy: [], streetLevelPands: undefined}};
  const facts = new Map(small.houses.map(h => [h.pandId, read(`pands/${h.pandId}/facts.json`)]));
  const opts = {roofSource: 'survey' as const};
  const plain = await compileBlockFace(small as any, facts, 'face-t', opts);
  const empty = await compileBlockFace(small as any, facts, 'face-t', {...opts, kitRetail: {pands: new Map()}});
  assert.deepEqual(Buffer.from(empty.chunk.glb), Buffer.from(plain.chunk.glb));
  // PCH 29: a fresher live name, and its Hobbemastraat face (the footprint edge at right angles to the front, on the street side).
  const f29 = facts.get('0363100012158272'), ring = f29.surveyFootprintPolygonsRD[0][0] as [number, number][], nf = f29.fronts[0].outwardNormalRD;
  let best: {a: [number, number]; b: [number, number]; n: [number, number]; len: number} | null = null;
  const area = ring.reduce((s, p, i) => s + p[0] * ring[(i + 1) % ring.length][1] - ring[(i + 1) % ring.length][0] * p[1], 0), sg = area > 0 ? 1 : -1;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]), n: [number, number] = [sg * (b[1] - a[1]) / len, -sg * (b[0] - a[0]) / len];
    // Not a party wall of the slice's other houses (cornerShop.ts clearOfNeighbours would skip it).
    const side = {a, b, n, lengthM: len, streetM: 6}, others = [...facts.entries()].filter(([id]) => id !== '0363100012158272').flatMap(([, f]: [string, any]) => f.surveyFootprintPolygonsRD.map((p: number[][][]) => p[0]));
    if (Math.abs(n[0] * nf[0] + n[1] * nf[1]) < 0.5 && len > 4 && clearOfNeighbours(side, others) === side && (!best || len > best.len)) best = {a, b, n, len};
  }
  assert.ok(best);
  const pands = new Map<string, KitRetailPand>([['0363100012158272', {live: live('Tesla'), sides: [{a: best!.a, b: best!.b, n: best!.n, lengthM: best!.len, streetM: 6, why: 'bag-shop-corner'}]}]]);
  const filled = await compileBlockFace(small as any, facts, 'face-t', {...opts, kitRetail: {pands}});
  assert.equal(filled.kitRetail!.decisions['0363100012158272'].use, 'live');
  assert.equal(filled.kitRetail!.decisions['0363100012155334'].why, 'no-live');
  const corner = filled.kitRetail!.corners[0];
  assert.equal(corner.skipped, undefined, JSON.stringify(corner));
  assert.ok(corner.panes >= 1 && corner.triangles > 6);
  assert.notDeepEqual(Buffer.from(filled.chunk.glb), Buffer.from(plain.chunk.glb));
  // The corner shop counts against the pand budget (the inferred rear grid spends what is left), so the chunk stays in budget.
  assert.ok(filled.chunk.report.triangles.chunk - plain.chunk.report.triangles.chunk < 600);
  // Lane kitretail-gate-20261212: the `.kr.glb` variant passes the same GLB audit as the face (compile.ts geometryAudit +
  // the install gate's regressions). The corner shop's sheets 1.5-2 cm off the brick read as 31-104 m2 of z-fight per
  // variant; the pui box with the panes in reveals adds none.
  const {geometryAudit, regressions} = await import('../landmarks/geometryAudit.ts');
  const {loadMaterialSoup} = await import('../../../scripts/landmarks/material-soup.ts');
  const os = await import('node:os');
  const auditOf = async (glb: Uint8Array) => { const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'kit-retail-')), 'chunk.glb'); fs.writeFileSync(f, glb); return geometryAudit(await loadMaterialSoup(f), {}); };
  const [a, b] = [await auditOf(filled.chunk.glb), await auditOf(plain.chunk.glb)];
  const z = (x: typeof a) => x.counts['zfight-m2'] + x.counts['zfight-tight-m2'];
  assert.ok(z(a) <= z(b) + 0.1, `corner shop z-fight: ${z(a)} m2 with, ${z(b)} m2 without`);
  assert.deepEqual(regressions(a.counts, undefined), regressions(b.counts, undefined), JSON.stringify(a.counts));
});

test('a nameless chain-template row takes its pand\'s OSM name; everything else is the same object', () => {
  const gg: LiveShop = {template: 'gallgall', at: [4.87, 52.35], fsq: false, asOf: '2026-11-14'};
  const chain = (t: Record<string, string>) => (/^gall ?& ?gall/i.test(t.name ?? '') ? 'gallgall' : null);
  const use = {osm: [{tags: {shop: 'alcohol', name: 'Gall & Gall'}}]};
  assert.deepEqual(nameChainFromOsm(gg, use, chain), {...gg, word: 'Gall & Gall'});
  assert.equal(nameChainFromOsm(gg, {osm: [{tags: {shop: 'alcohol', name: 'Wijnhuis'}}]}, chain), gg);
  assert.equal(nameChainFromOsm(gg, undefined, chain), gg);
  const named = live('CANADA GOOSE');
  assert.equal(nameChainFromOsm(named, use, chain), named);
  const keyed: LiveShop = {...gg, chainKey: 'gallgall'};
  assert.equal(nameChainFromOsm(keyed, use, chain), keyed);
  assert.equal(nameChainFromOsm(null, use, chain), null);
  // The filled word letters a nameless baked slot like any live name.
  assert.equal(decideShopSlot(sf({name: undefined, sign: undefined}), nameChainFromOsm(gg, use, chain), '2022-03-21').word, 'GALL & GALL');
});

// Lane kitretail-gate-20261212: the corner shop's depth, its party-wall clip, and the variant install gate.
/** A 10 m side wall on local z = 0 facing +z (south), 6 m high: what rear.ts `wallAt` finds on a kit house. */
function wallGroup() {
  const g = new T.Group(), pos = [0, 0, 0, 10, 0, 0, 10, 6, 0, 0, 0, 0, 10, 6, 0, 0, 6, 0];
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  const m = new T.Mesh(geo, new T.MeshStandardMaterial()); m.name = 'shell/wall'; m.userData = {surface: 'wall'};
  g.add(m);
  return g;
}

test('corner shop: an applied pui with the glass in reveals; every face out, nothing within 3 cm of a parallel face', () => {
  const g = wallGroup();
  // RD: the anchor at the origin, RD y north; the side faces south (RD n = [0, -1], local +z).
  const r = addCornerShop(g, {a: [0, 0], b: [10, 0], n: [0, -1], lengthM: 10, streetM: 6}, [0, 0], 3.6, {pui: '#1c1c1a', fascia: '#1c1c1a', glass: '#2a3a42', sign: 'TESLA'}, 'p');
  assert.equal(r.skipped, undefined);
  assert.ok(r.panes >= 3);
  // Every triangle of the shop, its winding normal (what back-face culling reads) and its plane offset from the wall.
  const tris: {part: string; n: number[]; z: number; c: number[]}[] = [];
  for (const m of g.children.filter(o => o.name.startsWith('shop/corner-')) as T.Mesh[]) {
    const p = m.geometry.getAttribute('position');
    for (let k = 0; k < p.count; k += 3) {
      const v = [0, 1, 2].map(j => [p.getX(k + j), p.getY(k + j), p.getZ(k + j)]);
      const u = v[1].map((x, i) => x - v[0][i]), w = v[2].map((x, i) => x - v[0][i]);
      const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n);
      tris.push({part: m.name.slice(12), n: n.map(x => x / l), z: (v[0][2] + v[1][2] + v[2][2]) / 3, c: [0, 1, 2].map(i => (v[0][i] + v[1][i] + v[2][i]) / 3)});
    }
  }
  const facing = tris.filter(t => t.n[2] > 0.99);
  // Nothing on the street side faces into the wall.
  assert.equal(tris.filter(t => t.n[2] < -0.5).length, 0, 'no triangle faces into the wall');
  // Parallel faces stand at the pui face, the glass at the back of the reveal, and the letters in front: no two depths
  // (nor the brick at 0) closer than the audit's 3 cm tight tolerance.
  const depths = [...new Set(facing.map(t => +t.z.toFixed(3)))].sort((a, b) => a - b);
  assert.deepEqual(depths, [CORNER_SHOP.puiDepthM - CORNER_SHOP.revealM, CORNER_SHOP.puiDepthM, CORNER_SHOP.puiDepthM + CORNER_SHOP.lettersProudM].map(x => +x.toFixed(3)));
  for (const [i, d] of [0, ...depths].entries()) if (i) assert.ok(d - [0, ...depths][i - 1] >= 0.03, `faces ${[0, ...depths][i - 1]} and ${d} m off the wall are under 3 cm apart`);
  assert.ok(facing.filter(t => t.part === 'glass').every(t => Math.abs(t.z - (CORNER_SHOP.puiDepthM - CORNER_SHOP.revealM)) < 1e-6), 'glass at the back of the reveal');
  // The reveals and box ends exist and face out of the solid (into the opening, out of the box).
  assert.ok(tris.some(t => t.part === 'board' && t.n[1] > 0.99) && tris.some(t => t.part === 'board' && t.n[1] < -0.99), 'sill and soffit reveals');
  assert.ok(tris.some(t => t.part === 'fascia' && t.n[1] > 0.99 && t.c[2] < CORNER_SHOP.puiDepthM), 'the closed top');
  const ends = tris.filter(t => Math.abs(t.n[0]) > 0.99 && t.c[2] < CORNER_SHOP.puiDepthM - CORNER_SHOP.revealM);
  assert.ok(ends.length >= 4 && ends.every(t => (t.c[0] < 5) === (t.n[0] < 0)), 'box ends face out of the box');
});

test('clearOfNeighbours: a side along a neighbour\'s wall is cut to its clear run; a neighbour square on at the end is not', () => {
  const side = {a: [0, 0] as [number, number], b: [10, 0] as [number, number], n: [0, -1] as [number, number], lengthM: 10, streetM: 6};
  // A neighbour whose wall runs along x 0..4 just south of the side (2 cm off: the BAG party wall in sub-segments).
  const along = [[0, -0.02], [4, -0.02], [4, -5], [0, -5]];
  const cut = clearOfNeighbours(side, [along])!;
  assert.ok(Math.abs(cut.a[0] - 4.1) < 0.11 && cut.b[0] === 10, JSON.stringify(cut));
  assert.ok(Math.abs(cut.lengthM - 5.9) < 0.11);
  // A neighbour meeting the side's end square on (its wall along y at x = 10): the side is untouched.
  const square = [[10, 0], [15, 0], [15, 8], [10, 8]];
  assert.equal(clearOfNeighbours(side, [square]), side);
  // Wholly against a neighbour: no run.
  assert.equal(clearOfNeighbours(side, [[[-1, -0.05], [11, -0.05], [11, -5], [-1, -5]]]), null);
});

test('a variant installs only on a passed staged report; a failed one names its cause', () => {
  assert.equal(variantRefusal({passed: true}), null);
  const why = variantRefusal({passed: false, gates: [{pass: true}], interference: [], audit: {passWithPartyExemption: false, out: ['  FAIL geometry-regression: geometry audit grew past ...: coplanar overlap 73.9 m2', '  FAIL holes: 3 open loops'], holes: {verdict: 'pass (all large loops are trimmed party walls covered by the neighbour)'}}});
  assert.match(why!, /^audit geometry-regression: /);
  assert.doesNotMatch(why!, /holes/);
  assert.match(variantRefusal({passed: false, gates: [{pass: false, pand: '0363100012158272', id: 'triangles'}], audit: {passWithPartyExemption: true}})!, /^gates 158272\/triangles$/);
  assert.equal(variantRefusal({}), 'no staged report verdict');
});

test('a side already glazed from a photo (wall-windows "shop" rows) takes no kit corner shop (note 1965242d)', () => {
  // A side facing east (normal +x), from (10, 0) to (10, 8); walls are placed by identity in the plane.
  const side = {a: [10, 0] as P2, b: [10, 8] as P2, n: [1, 0] as P2, lengthM: 8, streetM: 10};
  const id = (p: P2) => p;
  const shop = {at: [10.4, 4] as [number, number], bearing: 92, rows: [{kind: 'shop'}]};
  assert.equal(sideHasShopGlass(side, [shop], id), true);
  // Plain windows only, the wrong bearing, or too far: the kit corner shop stays.
  assert.equal(sideHasShopGlass(side, [{...shop, rows: [{}]}], id), false);
  assert.equal(sideHasShopGlass(side, [{...shop, bearing: 180}], id), false);
  assert.equal(sideHasShopGlass(side, [{...shop, at: [16, 4]}], id), false);
  assert.equal(sideHasShopGlass(side, [], id), false);
});
