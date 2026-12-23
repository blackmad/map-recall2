import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import sharp from 'sharp';
import { SCAN_TONE_ONE, SCANNED_SURFACES, scanOn, unpackScan } from './scannedSurfaces.js';
import { windowTableData, lookWindowLayers, WINDOW_TABLE_WIDTH } from './windowTable.js';

test('the brick is on, the clinker waits; the flag takes either', () => {
  const on = (q: string) => (['brick', 'klinker'] as const).filter(id => scanOn(id, q)).join('+');
  assert.deepEqual(['', '?scans=1', '?scans=0', '?scans=klinker', '?scans=brick'].map(on), ['brick+klinker', 'brick+klinker', '', 'klinker', 'brick']);
});

test('four stacked tiles become the channels of one, bottom row first', () => {
  const px = 2, rgba = new Uint8Array(px * px * 4 * 4);
  for (let i = 0; i < 16; i++) rgba[i * 4] = i + 1;
  assert.deepEqual([...unpackScan(rgba, px).subarray(0, 4)], [3, 7, 11, 15]);
});

for (const [id, s] of Object.entries(SCANNED_SURFACES)) test(`${id}: the shipped scan keeps the palette's brightness, is small and tiles`, async () => {
  const file = `public/canal-drive/${s.file}`;
  assert.ok(fs.statSync(file).size < 700 * 1024);
  const { data, info } = await sharp(file).raw().toBuffer({ resolveWithObject: true });
  assert.deepEqual([info.width, info.height], [s.px, s.px * 4]);
  const at = (tile: number, x: number, y: number) => data[((tile * s.px + y) * s.px + x) * info.channels];
  const mean = (tile: number) => { let v = 0; for (let y = 0; y < s.px; y++) for (let x = 0; x < s.px; x++) v += at(tile, x, y); return v / s.px ** 2; };
  assert.ok(Math.abs(mean(0) / SCAN_TONE_ONE - 1) < 0.03, `tone ${mean(0)}`);
  for (const tile of [1, 2, 3]) assert.ok(Math.abs(mean(tile) - 128) < 4, `tile ${tile} ${mean(tile)}`);
  let seam = 0, inside = 0;
  for (let y = 0; y < s.px; y++) { seam += Math.abs(at(0, 0, y) - at(0, s.px - 1, y)); inside += Math.abs(at(0, 101, y) - at(0, 100, y)); }
  assert.ok(seam < inside * 3 + s.px * 6, `seam ${seam / s.px} inside ${inside / s.px}`);
});

test('the window table names the brick cells', () => {
  const t = windowTableData('photo'), rows = lookWindowLayers('photo');
  const flag = (layer: number) => t.data[layer * WINDOW_TABLE_WIDTH * 4 + 2];
  assert.ok(rows.some(r => r.brick)); assert.ok(rows.some(r => !r.brick));
  for (const r of rows) assert.equal(flag(r.layer), r.brick ? 1 : 0);
});
