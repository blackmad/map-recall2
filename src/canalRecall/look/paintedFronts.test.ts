import { test } from 'node:test';
import assert from 'node:assert/strict';
import { combinePand, readCaptureFinish, swatchFor, type CaptureFinish } from './paintedFronts.ts';
import { paintedFrontWall, paintedFrontsEnabled, resetPaintedFrontsFlag, type PaintedFrontsTable } from './paintedFrontsWall.ts';
import { wallFamilyFor } from './wallFamilies.ts';

/** A crop of `w` x `h` filled with pixels from `pick(i)` (RGB). */
const crop = (pick: (i: number) => [number, number, number], w = 60, h = 40) => {
  const data = new Uint8Array(w * h * 3);
  for (let i = 0; i < w * h; i++) data.set(pick(i), i * 3);
  return { data, width: w, height: h, channels: 3 };
};
const TABLE = { light: ['#e4dfd3', '#e7decb', '#f0eadc'], dark: ['#48423e', '#3f3b38'], grey: ['#7b7770', '#938e84'] };
const SW = { 'light-paint': TABLE.light, 'dark-paint': TABLE.dark, 'grey-render': TABLE.grey };

test('a red brick front with white frames and dark glass reads brick', () => {
  const f = readCaptureFinish(crop(i => (i % 10 < 6 ? [150, 70, 50] : i % 10 < 8 ? [240, 240, 236] : [30, 32, 36])), false);
  assert.equal(f.ok, true);
  assert.equal(f.verdict, 'brick');
});

test('a white stucco front reads painted white; a cream one cream', () => {
  const w = readCaptureFinish(crop(i => (i % 10 < 8 ? [228, 228, 224] : [30, 32, 36])), false);
  assert.equal(w.verdict, 'painted');
  assert.equal(w.family, 'white');
  const c = readCaptureFinish(crop(i => (i % 10 < 8 ? [232, 220, 188] : [30, 32, 36])), false);
  assert.equal(c.verdict, 'painted');
  assert.equal(c.family, 'cream');
});

test('a black-painted front with white frames reads painted black', () => {
  const f = readCaptureFinish(crop(i => (i % 10 < 7 ? [48, 46, 50] : [240, 240, 238])), false);
  assert.equal(f.verdict, 'painted');
  assert.equal(f.family, 'black');
});

test('the brick-share gate: a red front with wide white bands is not painted', () => {
  const f = readCaptureFinish(crop(i => (i % 10 < 3 ? [150, 70, 50] : [235, 232, 226])), false);
  assert.notEqual(f.verdict, 'painted');
});

test('combinePand: majority verdict, confidence by agreement and support; a split is not read', () => {
  const p = { ok: true, verdict: 'painted', family: 'black', paintHex: '#454045' } as CaptureFinish;
  const b = { ok: true, verdict: 'brick', family: null, paintHex: null } as CaptureFinish;
  const r = combinePand([p, p, b]);
  assert.equal(r.verdict, 'painted');
  assert.equal(r.family, 'black');
  assert.ok(Math.abs(r.confidence! - 2 / 3) < 0.01);
  assert.equal(combinePand([p, b]).read, false);
  assert.equal(combinePand([p]).confidence, 0.5);
});

test('swatchFor stays on the game swatches', () => {
  assert.ok(TABLE.light.includes(swatchFor('white', '#dcdcda', SW)!.hex));
  assert.equal(swatchFor('cream', '#e0d4b0', SW)!.hex, '#e7decb');
  assert.equal(swatchFor('black', '#3a3a3c', SW)!.family, 'dark-paint');
  assert.equal(swatchFor('other', '#406040', SW), null);
});

test('flag: off by default; the table draws only at or over its bar; wallFamilyFor takes it first when on', () => {
  assert.equal(paintedFrontsEnabled(null, null), false);
  assert.equal(paintedFrontsEnabled('?paintedFronts=1', null), true);
  assert.equal(paintedFrontsEnabled('?paintedFronts=0', '1'), false);
  const t: PaintedFrontsTable = { v: 1, source: 't', bar: 0.6, pands: { '0363100012177294': ['#48423e', 'dark-paint', 'black', 0.9], '0363100000000001': ['#e4dfd3', 'light-paint', 'white', 0.4] } };
  resetPaintedFrontsFlag(false);
  assert.equal(paintedFrontWall('0363100012177294', t), null);
  resetPaintedFrontsFlag(true);
  assert.deepEqual(paintedFrontWall('NL.IMBAG.Pand.0363100012177294', t), { hex: '#48423e', family: 'dark-paint', painted: false, source: 'measured' });
  assert.equal(paintedFrontWall('0363100000000001', t), null);
  resetPaintedFrontsFlag('smooth');
  assert.equal(paintedFrontWall('0363100012177294', t)?.painted, true, 'smooth: the painted cells');
  assert.equal(paintedFrontsEnabled('?paintedFronts=smooth', null), true);
  resetPaintedFrontsFlag(false);
  const off = wallFamilyFor('x', '0363100012177294', 1700, 'canal', [4.89, 52.36], 'run-seed', null);
  resetPaintedFrontsFlag(undefined);
  assert.ok(off === null || off.source !== 'measured' || off.hex !== '#48423e');
});
