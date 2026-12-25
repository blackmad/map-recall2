// Offices, schools, halls and clubs named by the register (random city ride, 2026-12-22).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { gunzipSync } from 'node:zlib';
import path from 'node:path';
import { isPublicUse, type PublicUseFacts } from './publicUse.ts';
import type { IndustrialTable } from './industrialTable.ts';
import { ORIGIN, meshBuildingFor, type Feature } from '../threeBuildingFeatures.ts';
import { HOME_EXTRAS, ROOF_COMPONENTS, roofExtras, wallExtras } from '../facadeExtras.ts';
import { ExtraSink, type ExtraContext } from '../facadeExtraCore.ts';

const office: PublicUseFacts = { year: 1975, heightM: 14, minHeightM: 0, areaM2: 900, uses: { kantoorfunctie: 4000 }, dwelling: false };

test('a registered office, school or sports hall is public; a dwelling, an old house, a small unit and a church are not', () => {
  assert.ok(isPublicUse(office));
  for (const use of ['onderwijsfunctie', 'sportfunctie', 'gezondheidszorgfunctie', 'bijeenkomstfunctie']) assert.ok(isPublicUse({ ...office, uses: { [use]: 1 } }), use);
  assert.ok(!isPublicUse({ ...office, dwelling: true }), 'any registered dwelling keeps the house grammar');
  assert.ok(!isPublicUse({ ...office, uses: { kantoorfunctie: 4000, woonfunctie: 60 } }), 'also when only the floor areas say so');
  assert.ok(!isPublicUse({ ...office, year: 1912 }), 'a canal-house office stays a canal house');
  assert.ok(!isPublicUse({ ...office, year: null }));
  assert.ok(!isPublicUse({ ...office, areaM2: 120 }));
  assert.ok(!isPublicUse({ ...office, areaM2: 250, uses: { winkelfunctie: 250 } }), 'a shop unit');
  assert.ok(isPublicUse({ ...office, areaM2: 2500, uses: { winkelfunctie: 2500 } }), 'a supermarket hall');
  assert.ok(!isPublicUse({ ...office, osmBuilding: 'church' }));
  assert.ok(!isPublicUse({ ...office, reserved: true }), 'landmarks, kits and monuments keep their model');
  assert.ok(!isPublicUse({ ...office, uses: undefined }));
});

test('the published table holds the buildings the ride found, and keeps the first build\'s rows', () => {
  const { ids } = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, '../../../public/data/extracts/amsterdam/industrial-buildings.json'), 'utf8')) as IndustrialTable;
  const P = 'NL.IMBAG.Pand.';
  // Karspeldreef hall, the Willinklaan club, the 1960s yard office on the water (glazed bands in the panorama).
  for (const id of ['0363100012238995', '0363100012066251', '0363100012227125']) assert.equal(ids[P + id], 'office', id);
  assert.equal(ids[`${P}0363100012102831`], undefined, 'the J.G. Suurhoffstraat row houses');
  assert.equal(ids[`${P}0363100012212203`], 'tank', 'Isarweg tank, first build');
  // A rebuild of the base table (build-industrial-buildings.ts) drops the extension until extend-from-bag.ts runs again.
  assert.ok(Object.keys(ids).length > 9500, `${Object.keys(ids).length} rows`);
});

const block = (industrial?: string): Feature => {
  const kx = 111_320 * Math.cos(ORIGIN.lat * Math.PI / 180), ky = 110_540;
  const ring = [[0, 0], [30, 0], [30, 16], [0, 16], [0, 0]].map(([x, y]) => [ORIGIN.lng + x / kx, ORIGIN.lat + y / ky]);
  return { type: 'Feature', properties: { id: 'NL.IMBAG.Pand.0363100099990010', height: 14, constructionYear: 1975, ...(industrial ? { industrial } : {}) }, geometry: { type: 'Polygon', coordinates: [ring] } } as unknown as Feature;
};

test('an office is nobody\'s home: the mesher carries notHome only for the office stamp', () => {
  assert.equal(meshBuildingFor(block('office'), 'photo')!.notHome, true);
  assert.equal(meshBuildingFor(block(), 'photo')!.notHome, undefined);
});

test('no flower box, balcony or roof garden on an office, whatever its dice; a house still gets them', () => {
  const drawn = (notHome: boolean) => {
    const used = new Set<string>();
    for (let i = 0; i < 200; i++) {
      const f = { ox: 0, oy: 0, ux: 1, uy: 0, nx: 0, ny: -1, len: 20 };
      const c = { id: `office-${i}`, wallKey: 'front', f, style: 'modern', period: 'modern', base: 0, top: 14, layout: { bays: 5, bayWidthM: 4, storeys: 3, groundM: 3.6, storeyM: 3.2, doorBays: [0] }, wallHex: '#999999', accentHex: '#666666', streetSide: true, groundLevel: true, shopfront: false, ...(notHome ? { notHome: true } : {}) } as unknown as ExtraContext;
      for (const id of wallExtras(c, new ExtraSink(5000))) used.add(id);
      for (const id of roofExtras({ id: `office-${i}`, style: 'modern', rect: { cx: 0, cy: 0, ux: 1, uy: 0, len: 30, wid: 16 }, z: 14, wallHex: '#999999', ...(notHome ? { notHome: true } : {}) }, new ExtraSink(5000))) used.add(id);
    }
    return used;
  };
  const house = drawn(false), work = drawn(true);
  assert.ok(house.has('flower-boxes') && house.has('roof-garden'), [...house].join());
  assert.deepEqual([...work].filter(id => HOME_EXTRAS.has(id)), []);
  assert.ok(work.has('ac-units'), 'the plant on the roof stays');
});

test('no lift shaft or air conditioning on a low house, whatever its dice, and a water tank on nothing', () => {
  const on = (z: number, notHome = false) => new Set(Array.from({ length: 300 }, (_, i) => roofExtras({ id: `roof-${i}`, style: 'postwar', rect: { cx: 0, cy: 0, ux: 1, uy: 0, len: 9, wid: 7 }, z, wallHex: '#999999', ...(notHome ? { notHome: true } : {}) }, new ExtraSink(5000))).flat());
  const low = on(8), tall = on(20);
  assert.ok(!low.has('lift-housing') && !low.has('ac-units') && !low.has('water-tank'), [...low].join());
  assert.ok(low.has('solar-panels') && low.has('skylights'), 'what a house does have stays');
  assert.ok(tall.has('lift-housing') && tall.has('ac-units') && !tall.has('water-tank'));
  assert.ok(on(8, true).has('ac-units') && !on(8, true).has('lift-housing'), 'an office of two storeys has plant but no lift shaft');
});

test('nothing on a roof sticks out over its edge, however small the roof', () => {
  const out = new Set<string>();
  for (const comp of ROOF_COMPONENTS) for (const [len, wid] of [[4.1, 4.1], [5, 9], [7, 4.5], [9, 7], [12, 30]]) for (let i = 0; i < 20; i++) {
    const sink = new ExtraSink(5000);
    comp.build({ id: `edge-${i}`, style: 'postwar', rect: { cx: 0, cy: 0, ux: 1, uy: 0, len, wid }, z: 20, wallHex: '#999999' }, sink, .5);
    if (sink.tris.some(t => t.p.some(p => Math.abs(p[0]) > len / 2 + 1e-9 || Math.abs(p[1]) > wid / 2 + 1e-9))) out.add(comp.id);
  }
  assert.deepEqual([...out], []);
});

// Random ride of 2026-12-22, Ankerweg: the pieces of one office (`part:`, `passage:`, `tower:`) that start above the
// street or are too small alone stood as flats with front doors beside its office pieces. 184 buildings, 399 pieces.
const EXTRACT = new URL('../../../public/data/extracts/amsterdam', import.meta.url).pathname;
test('a building drawn in pieces has one use: no office piece beside a piece drawn as homes', () => {
  const of = new Map<string, string[]>();
  for (const x of fs.readdirSync(`${EXTRACT}/building-tiles/14`)) for (const file of fs.readdirSync(`${EXTRACT}/building-tiles/14/${x}`)) {
    for (const m of gunzipSync(fs.readFileSync(`${EXTRACT}/building-tiles/14/${x}/${file}`)).toString().matchAll(/"id":\s*"((?:part|passage|tower):NL\.IMBAG\.Pand\.(\d{16})[^"]*)"/g)) (of.get(m[2]) ?? of.set(m[2], []).get(m[2])!).push(m[1]);
  }
  assert.ok(of.size > 100, `${of.size} buildings in pieces`);
  const { ids } = JSON.parse(fs.readFileSync(`${EXTRACT}/industrial-buildings.json`, 'utf8')) as { ids: Record<string, string> };
  assert.equal(ids['part:NL.IMBAG.Pand.0363100012255036:0c'], 'office');
  assert.deepEqual([...of.values()].filter(list => list.some(id => ids[id] === 'office') && list.some(id => !ids[id])).map(list => list[0]), []);
});
