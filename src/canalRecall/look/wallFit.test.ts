// The brick refit. node --import tsx --test src/canalRecall/look/wallFit.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bayLookFor } from '../bayLook.ts';
import { brickToneHex } from './c19Windows.ts';
import FACE_WALLS from './face-walls.json' with { type: 'json' };
import { FIT_TONE, WALL_FIT_CAP, DRAWN_BRICK_CAP, capModelBrick, fitStockBrick, fitWallHex, readHouseWall, readStockBrick, wallFitOn } from './wallFit.ts';
import { STATED_BRICK_MODELS, STOCK_BRICK_MODELS, STOCK_BRICK_TONES, readBrickOf } from './stockBrickRead.ts';
import { rgbToLab } from './brickTone.ts';
import { cityLookTint } from './cityLook.ts';
import fs from 'node:fs';
import { labOf, wallFamilyFor } from './wallFamilies.ts';
import TABLE from './wall-families.json' with { type: 'json' };

const lab = (hex: string) => labOf(hex);
const swatches = TABLE.swatches as Record<string, string[]>;
const drawn = (family: string) => swatches[family].map(h => fitWallHex(brickToneHex(h, 1, family, FIT_TONE), true));
const median = (v: number[]) => v.sort((a, b) => a - b)[v.length >> 1];

test('off is the identity; paint, render and near-white walls pass through', () => {
  assert.equal(wallFitOn('?wallFit=0'), false);
  assert.equal(wallFitOn(''), true);
  assert.equal(fitWallHex('#8f4833', false), '#8f4833');
  for (const hex of ['#e4dfd3', '#7b7770', '#48423e', '#ffffff', '#4f7f9a']) assert.equal(fitWallHex(hex, true), hex);
});

test('no wall is stronger than brick: the doubled readings are folded in, and stay in order', () => {
  for (const hex of ['#f58d73', '#dea07f', '#9f533a', '#ad7853']) assert.ok(lab(fitWallHex(hex, true)).C <= WALL_FIT_CAP.max + 0.6, hex);
  assert.ok(lab(fitWallHex('#9f533a', true)).C > lab(fitWallHex('#8a6859', true)).C);
});

test('red brick reads redder than brown', () => {
  const red = drawn('red-brick').map(lab), brown = drawn('brown-brick').map(lab);
  assert.ok(median(red.map(c => c.C)) > median(brown.map(c => c.C)) + 2);
  assert.ok(median(red.map(c => c.h)) < median(brown.map(c => c.h)) - 8);
});

test('a house in no run draws like a run of one: neighbours with consecutive ids differ, and nobody draws buff by chance', () => {
  const at: [number, number] = [4.884, 52.376], ids = Array.from({ length: 40 }, (_, i) => `NL.IMBAG.Pand.03631000121748${String(i + 10)}`);
  const walls = ids.map(id => wallFamilyFor(id, null, 1750, 'canal', at)!);
  assert.ok(new Set(walls.map(w => w.hex)).size > 12);
  assert.ok(walls.every(w => w.family !== 'buff-brick' && !w.painted));
});

test('a described house whose wall nothing states takes the same correction as its neighbours', () => {
  // The scarlet canal house of the street-colour sample (0363100012175297): described, no wall stated.
  const at: [number, number] = [4.8896, 52.3667], id = 'NL.IMBAG.Pand.0363100012175297';
  const wall = (described: boolean) => bayLookFor(id, 1700, 14, 'photo', undefined, undefined, undefined, undefined, undefined, undefined, at, id, undefined, described).wallHex;
  assert.equal(wall(true), wall(false));
  assert.ok(!Object.values(swatches).flat().includes(wall(true)), `${wall(true)} is a raw swatch`);
});

test('a hand-made model with no stated colour draws the fitted brick, a stated one its own', () => {
  assert.equal(fitStockBrick('#9a5240', true), fitWallHex('#9a5240', true));
  assert.notEqual(fitStockBrick('#9a5240', true), '#9a5240');
  assert.equal(fitStockBrick('#8c5b4d', true), '#8c5b4d');
  assert.equal(fitStockBrick('#9a5240', false), '#9a5240');
});

test('a model that states no brick draws the one read off its photo; a stated brick stays', () => {
  const read = readBrickOf('portuguese-synagogue');
  assert.equal(readStockBrick('#9A5240', read), STOCK_BRICK_TONES.B.brick);
  assert.equal(readStockBrick('#ac624e', read), STOCK_BRICK_TONES.B.accent);
  assert.equal(readStockBrick('#8c5b4d', read), '#8c5b4d');
  assert.equal(readBrickOf('het-schip'), null, 'Het Schip is red brick: it keeps the fitted stock brick');
  assert.equal(readStockBrick('#9a5240', null), '#9a5240');
  for (const id of STOCK_BRICK_MODELS) assert.ok(fs.existsSync(`public/canal-drive/models/${id}.glb`), id);
});

test('a stated model brick is drawn no stronger than a photographed one; quiet bricks and red paint keep their colour', () => {
  const chroma = (hex: string) => { const [, a, b] = rgbToLab([1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))); return Math.hypot(a, b); };
  assert.ok(chroma(capModelBrick('#8c4c39', '#6b3a2c', true)) <= DRAWN_BRICK_CAP + 0.5);
  assert.ok(chroma(cityLookTint('brick', '#6b3a2c', undefined, undefined, undefined, false, true)) <= DRAWN_BRICK_CAP + 0.5);
  assert.equal(capModelBrick('#947360', '#7b6050', true), '#947360');
  assert.equal(capModelBrick('#b4423c', '#a8261f', true), '#b4423c');
  assert.equal(capModelBrick('#8c4c39', '#6b3a2c', false), '#8c4c39');
  assert.equal(capModelBrick('#7a2a22', '#7a2a22', true), '#7a2a22', 'Geldersekade 114 is painted red');
});

test('a brick stated from memory gives way to the one read off the photo, and only that hex', () => {
  const read = readBrickOf('waldorf-astoria-herengracht');
  assert.equal(readStockBrick('#6E4A3E', read), STOCK_BRICK_TONES.B.brick);
  assert.equal(readStockBrick('#c4bca9', read), '#c4bca9');
  assert.equal(readStockBrick('#9a5240', read), '#9a5240', 'its stock bricks stay with the fit');
  for (const [id, { stated }] of STATED_BRICK_MODELS) {
    assert.ok(fs.existsSync(`public/canal-drive/models/${id}.glb`), id);
    assert.match(stated, /^#[0-9a-f]{6}$/, id);
  }
});

test('a street block\'s house takes the brick its photo shows, and its neighbours stay apart', () => {
  const faces = FACE_WALLS as Record<string, string>, bad: string[] = [];
  let walls = 0;
  for (const [face, list] of Object.entries(faces)) {
    if (!fs.existsSync(`scripts/block-face/faces/${face}/install.json`)) bad.push(`${face} is not installed`);
    const read = readBrickOf(`chunk-face-${face}`);
    for (const x of list.split(' ')) {
      walls++;
      if (!/^[BDGCRK][0-9a-f]{6}$/.test(x)) { bad.push(`${face}: ${x}`); continue; }
      if (!readHouseWall(`#${x.slice(1).toUpperCase()}`, read)) bad.push(`${face}: ${x} is not looked up`);
    }
  }
  assert.deepEqual(bad, []);
  assert.ok(walls > 400);
  // Only the walls read: another colour of the same block, and the same colour elsewhere, stay.
  const [face, list] = Object.entries(faces).find(([, l]) => l.split(' ').filter(x => x[0] === 'B').length > 3)!, read = readBrickOf(`chunk-face-${face}`);
  assert.equal(readHouseWall('#123456', read), null);
  assert.equal(readHouseWall(`#${list.slice(1, 7)}`, readBrickOf('foam')), null);
  assert.equal(readBrickOf('chunk-face-not-there'), null);
  const drawn = list.split(' ').filter(x => x[0] === 'B').map(x => readHouseWall(`#${x.slice(1)}`, read));
  assert.ok(new Set(drawn).size > 1, 'a row is not one flat colour');
});
