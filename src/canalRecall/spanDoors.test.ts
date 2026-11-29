// Lane r25-h-span-doors-20261129: street doors inside shop spans, the level fascia and the one board (spanDoors.ts).
// The pure rules, both flags, byte-identity off, the front's geometry round a door bay, and the staged extract's Jan
// Pieter Heijestraat regressions (the Albert Heijn at 142-H over seven panden, Wiel tot Wiel at 154-160).
//   node --import tsx --test src/canalRecall/spanDoors.test.ts
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { SPAN_DOOR, frontFlats, frontPieces, houseDoorHex, memberDoorBay, spanBoard, spanDoorOnRun, spanDoorsEnabled, spanEvenEnabled, spanGroundM, spanStreet } from './spanDoors.js';
import { decorateShopTemplate, setShopTemplates, type ShopTemplateExtract } from './shopfronts.js';
import { ORIGIN, buildFeatureChunk, meshBuildingFor, type Feature } from './threeBuildingFeatures.js';
import { RETAIL_TEMPLATES } from './retailTemplates.js';
import { FRONT, retailDoor, retailFrontTris, retailWindowBays } from './retailFront.js';

test('flags: on by default, URL beats env', () => {
  assert.equal(spanDoorsEnabled(null, null), true);
  assert.equal(spanDoorsEnabled('?spanDoors=0', '1'), false);
  assert.equal(spanDoorsEnabled(null, '0'), false);
  assert.equal(spanEvenEnabled(null, null), true);
  assert.equal(spanEvenEnabled('?x=1&spanEven=0', null), false);
  assert.equal(spanEvenEnabled('?spanEvenX=0', null), true);
});

test('BAG evidence: only flats addressed on the span street count', () => {
  // JPH 144's corner pand: three flats on the front street (144C-E), three round the corner, the AH unit.
  const units = [{ street: 'Jan Pieter Heijestraat', use: 'winkelfunctie' }, ...[0, 1, 2].map(() => ({ street: 'Jan Pieter Heijestraat', use: 'woonfunctie' })), ...[0, 1, 2].map(() => ({ street: 'Bellamystraat', use: 'woonfunctie' }))];
  assert.equal(frontFlats(units, 'Jan Pieter Heijestraat'), 3);
  assert.equal(frontFlats(units, 'Kinkerstraat'), 0);
  assert.equal(spanStreet(units), 'Jan Pieter Heijestraat');
  assert.equal(spanStreet([{ street: 'A', use: 'woonfunctie' }]), 'A');
  assert.equal(spanStreet([]), null);
});

test('memberDoorBay: the end away from the span middle, a read, no door on a short front', () => {
  assert.deepEqual(memberDoorBay(0, 5, 0, 35), [SPAN_DOOR.postM, SPAN_DOOR.postM + SPAN_DOOR.bayM]);
  const [a, b] = memberDoorBay(30, 35, 0, 35)!;
  assert.ok(Math.abs(b - (35 - SPAN_DOOR.postM)) < 1e-9 && Math.abs(b - a - SPAN_DOOR.bayM) < 1e-9);
  const [r0] = memberDoorBay(10, 15, 0, 35, 0.5)!;
  assert.ok(Math.abs(r0 + SPAN_DOOR.bayM / 2 - 12.5) < 1e-9);
  assert.ok(Math.abs(memberDoorBay(10, 15, 0, 35, 1)![1] - (15 - SPAN_DOOR.postM)) < 1e-9);
  assert.equal(memberDoorBay(0, 2.8, 0, 10), null);
});

test('mesher helpers: the bay on a front, the pieces round it, a stable leaf colour', () => {
  assert.deepEqual(spanDoorOnRun(0, 5, 4.2, 3.0), [3.0, 4.2]);
  assert.equal(spanDoorOnRun(0, 5, 4.6, 5.6), null);
  assert.equal(spanDoorOnRun(0, 5, -1, 0.5), null);
  assert.deepEqual(frontPieces(0, 5), [[0, 5]]);
  assert.deepEqual(frontPieces(0, 5, [3, 4.2]), [[0, 3], [4.2, 5]]);
  assert.deepEqual(frontPieces(0, 5, [0, 1.2]), [[1.2, 5]]);
  assert.equal(houseDoorHex('a'), houseDoorHex('a'));
  assert.match(houseDoorHex('a'), /^#[0-9a-f]{6}$/);
});

test('even span: the host when it fits every member, else the median, else the lowest; one board', () => {
  assert.equal(spanGroundM(3.2, [3.2, 3.25, 3.3]), 3.2);
  assert.equal(spanGroundM(3.6, [3.2, 3.25, 3.6]), 3.25);
  assert.equal(spanGroundM(3.6, [2.9, 3.4, 3.6]), 2.9);
  assert.equal(spanGroundM(null, []), null);
  assert.equal(spanBoard('#ffffff/#1f4e9c', 'h', ['h', 'm'], { h: '#000000/#ffffff' }), '#ffffff/#1f4e9c');
  assert.equal(spanBoard(undefined, 'h', ['h', 'm'], { m: '#111111/#ffffff' }), '#111111/#ffffff');
  assert.equal(spanBoard(undefined, 'h', ['h', 'm'], {}), undefined);
});

test('the front round a door bay: no glass or board over it, posts either side, the shop door clear of it', () => {
  const e = { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: -1 }, input = { template: 'bike' as const, seed: 's', word: 'WIEL TOT WIEL' };
  const sd = { a0: 3.6, a1: 4.75, hex: '#ece8de', wallHex: '#8a4f3c' };
  const bays = retailWindowBays({ ...input, spanDoor: sd }, 0, 5);
  assert.ok(bays.every(([c0, c1]) => c1 <= sd.a0 - FRONT.postM + 1e-6 || c0 >= sd.a1 + FRONT.postM - 1e-6), 'no glass in the bay');
  const d = retailDoor({ ...input, spanDoor: sd }, 0, 5)!;
  assert.ok(d && d.a1 <= sd.a0, 'the shop door in the longer piece');
  const tris = retailFrontTris({ ...input, spanDoor: sd }, e, 0, 5, 0, 3.4);
  // The board (its lit front at fasciaOutM) stops for the bay: no board triangle spans its middle.
  const mid = (sd.a0 + sd.a1) / 2, top = Math.min(Math.max(2.8, 3.4), 4.6) - FRONT.fasciaGapM;
  const boardOver = tris.filter(t => t.p.every(p => Math.abs(p[1] + FRONT.fasciaOutM) < 1e-6 && p[2] >= top - FRONT.fasciaM - 1e-6) && Math.min(...t.p.map(p => p[0])) < mid && Math.max(...t.p.map(p => p[0])) > mid);
  assert.equal(boardOver.length, 0);
  assert.ok(tris.some(t => t.hex === '#ece8de' && t.p.every(p => p[1] > 0.1)), 'the leaf stands set back');
});

// ---- decorator and mesh: byte-identical off
const KX = 111_320 * Math.cos(ORIGIN.lat * Math.PI / 180), KY = 110_540;
const ll = (x: number, y: number) => [ORIGIN.lng + x / KX, ORIGIN.lat + y / KY];
const box = (x: number, w: number): number[][] => [[x, 0], [x + w, 0], [x + w, 12], [x, 12], [x, 0]].map(([a, b]) => ll(a, b));
const ID = (n: number) => `NL.IMBAG.Pand.036310001299990${n}`;
const pand = (n: number): Feature => ({ type: 'Feature', properties: { id: ID(n), height: 14, minHeight: 0, shopKind: 'groundShop' }, geometry: { type: 'Polygon', coordinates: [box(n * 6, 6)] } } as Feature);
const T = (t: string) => RETAIL_TEMPLATES.indexOf(t as never);
const spanned: ShopTemplateExtract = {
  version: 1, templates: [...RETAIL_TEMPLATES],
  buildings: { [ID(0)]: [T('bike'), ...ll(3, 0), 'WIEL TOT WIEL'] as never, [ID(1)]: [T('bike'), ...ll(9, 0), 'WIEL TOT WIEL'] as never },
  spans: Object.fromEntries([0, 1].map(n => [ID(n), [...ll(0, 0), ...ll(12, 0)]])) as never,
};
const withDoors: ShopTemplateExtract = {
  ...spanned,
  spanDoors: { [ID(0)]: [...ll(0.3, 0), ...ll(1.45, 0)] as never, [ID(1)]: [...ll(10.5, 0), ...ll(11.65, 0), '#2b2a27'] as never },
  spanGround: { [ID(0)]: 3.1, [ID(1)]: 3.1 }, spanBoards: { [ID(0)]: '#f1f1ec/#1f4e9c/#ece9e2', [ID(1)]: '#f1f1ec/#1f4e9c/#ece9e2' },
};
const g = globalThis as { __canalRecallSpanDoors?: boolean; __canalRecallSpanEven?: boolean };
const draw = (x: ShopTemplateExtract, doors: boolean, even: boolean) => {
  g.__canalRecallSpanDoors = doors; g.__canalRecallSpanEven = even; setShopTemplates(x);
  try {
    const fs = [0, 1].map(n => decorateShopTemplate(pand(n)));
    const digest = (['walls', 'extras'] as const).map(m => { const h = createHash('sha1'); for (const [k, v] of Object.entries(buildFeatureChunk(fs, 'photo', m) as never as Record<string, unknown>).sort()) if (ArrayBuffer.isView(v)) { h.update(k); h.update(new Uint8Array(v.buffer, v.byteOffset, v.byteLength)); } return h.digest('hex'); }).join('/');
    return { f: JSON.stringify(fs), mesh: fs.map(f => meshBuildingFor(f, 'photo')), digest };
  } finally { setShopTemplates(null); delete g.__canalRecallSpanDoors; delete g.__canalRecallSpanEven; }
};

test('byte-identical off: ?spanDoors=0&spanEven=0 draws the spans as before', () => {
  const plain = draw(spanned, true, true), off = draw(withDoors, false, false);
  assert.equal(off.f, plain.f);
  assert.equal(off.digest, plain.digest);
  const doors = draw(withDoors, true, false), even = draw(withDoors, false, true);
  assert.notEqual(doors.digest, plain.digest);
  assert.notEqual(even.digest, plain.digest);
  assert.deepEqual(doors.mesh[1]?.retailFront?.spanDoor, { at: (withDoors.spanDoors![ID(1)] as unknown[]).slice(0, 4), hex: '#2b2a27' });
  assert.equal(doors.mesh[0]?.retailFront?.spanGround, undefined);
  assert.equal(even.mesh[0]?.retailFront?.spanGround, 3.1);
  assert.deepEqual(even.mesh[1]?.retailFront?.board, { fascia: '#f1f1ec', letters: '#1f4e9c' });
  assert.equal(even.mesh[1]?.retailFront?.frameHex, '#ece9e2');
});

// ---- the staged extract (scripts/retail-ground/span-doors.ts): David's named rows
const STAGED = 'data/retail-ground/shop-templates.json';
test('regressions: AH Jan Pieter Heijestraat 142-H keeps a house door in each of its seven panden; Wiel tot Wiel runs level under one white board', { skip: !existsSync(STAGED) }, () => {
  const x = JSON.parse(readFileSync(STAGED, 'utf8')) as ShopTemplateExtract;
  const ah = ['0363100012163879', '0363100012236184', '0363100012237154', '0363100012236965', '0363100012236322', '0363100012237087', '0363100012236166'].map(k => `NL.IMBAG.Pand.${k}`);
  for (const id of ah) assert.ok(x.spanDoors?.[id], `${id} has its street door`);
  const wtw = ['0363100012114626', '0363100012159905', '0363100012159965', '0363100012236639'].map(k => `NL.IMBAG.Pand.${k}`);
  const grounds = new Set(wtw.map(id => x.spanGround?.[id]));
  assert.equal(grounds.size, 1, 'one ground storey for the run');
  assert.ok([...grounds][0]! > 2.5);
  for (const id of wtw) assert.match(x.spanBoards?.[id] ?? '', /^#f[0-9a-f]{5}\/#1f4e9c/i, `${id}: white board, blue letters`);
});
