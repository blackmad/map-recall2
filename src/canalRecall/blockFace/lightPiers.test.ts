/**
 * Light piers (face round 9): with `windowFrames` set, a multi-light casement's mullions are as wide as the frame, so
 * honthorst-42-50's three white-framed lights between stone piers read as three at street distance; sashes and fronts
 * without `windowFrames` keep their bars.
 *   node --import tsx --test src/canalRecall/blockFace/lightPiers.test.ts
 */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import type {BuildingFacts} from '../buildingRecipe/facts.ts';
import {compileBuilding} from '../buildingRecipe/compile.ts';
import {barsThatFit, fitOpeningBars, lightPiers} from '../buildingRecipe/fit.ts';
import {validateIntent, type CanalHouseIntent} from '../buildingRecipe/intent.ts';
import {resolvePlacement} from './houseType.ts';
import {defaultTypeLoader} from './typeLibrary.ts';

test('light piers: casement mullions take the frame width; sashes, thin frames and absent frames are unchanged', () => {
  const triple = {verticalBars: [.27, .73], mullionWidthM: .05};
  assert.deepEqual(lightPiers('casement-triple', triple, 0.15), {verticalBars: [.27, .73], mullionWidthM: 0.15});
  assert.equal(lightPiers('casement-triple', triple, undefined), triple);
  assert.deepEqual(lightPiers('casement-triple', triple, 0.04), {verticalBars: [.27, .73], mullionWidthM: 0.05});
  const sash = {verticalBars: [.5], horizontalBars: [.55]};
  assert.equal(lightPiers('sash', sash, 0.12), sash);
  assert.equal(lightPiers('casement-toplight', {horizontalBars: [.8]}, 0.12).mullionWidthM, undefined);
});

const FACE = 'leijnsen-2-30-r1', PAND = '064868', TYPE = 'landlust-1934-tile-pair';
const facts = (): BuildingFacts => JSON.parse(fs.readFileSync(`scripts/block-face/faces/${FACE}/pands/0363100012${PAND}/facts.json`, 'utf8'));
function house(edit: (f: Record<string, unknown>) => void): CanalHouseIntent {
  const t = defaultTypeLoader(TYPE)!, street = JSON.parse(fs.readFileSync(`scripts/block-face/faces/${FACE}/intent.json`, 'utf8')).street as string, design = resolvePlacement(t, {type: TYPE} as never, street).design;
  design.fronts.forEach(edit as never);
  return validateIntent({schemaVersion: 1, kind: 'canal-house', id: `piers-${PAND}`, pandId: `0363100012${PAND}`, address: 'Test', sources: [{id: 'strip', kind: 'street-panorama', capturedAt: '2024-11-21'}], ...design} as never);
}

test('light piers: a casement-triple front with 0.16 m frames compiles (mullion range up to the frame, at most 0.18 m)', async () => {
  const intent = house(fr => { fr.windows = 'casement-triple'; fr.windowFrames = {frame: 0.16}; });
  await assert.doesNotReject(async () => { await compileBuilding(intent, facts()); });
});

test('bars that fit: a storey window squeezed to 0.39 m drops the toplight transom that would leave its pane (evertsen-145-155 plot 1, round 10)', () => {
  const toplight = {verticalBars: [.5], horizontalBars: [.8], horizontalBarWidthsM: [.05], mullionWidthM: .05};
  // the compile refused this face: transom y 0.289 + 0.05 > 0.392 - 0.07
  assert.deepEqual(barsThatFit(toplight, 0.9, 0.392, 0.07), {verticalBars: [.5], mullionWidthM: .05});
  assert.equal(barsThatFit(toplight, 0.9, 1.6, 0.07), toplight, 'a full-height window keeps the same object');
});

test('fit opening bars: the shop light squeezed to 0.24 m loses its transom, a full one is the same object (evertsen-145-155 shop-0)', () => {
  const shop = {id: 'shop-0', widthM: 4.87, heightM: 0.243, trimWidthM: 0.08, horizontalBars: [.8], frameSurface: 'trim'};
  assert.deepEqual(fitOpeningBars(shop), {id: 'shop-0', widthM: 4.87, heightM: 0.243, trimWidthM: 0.08, frameSurface: 'trim'});
  const tall = {...shop, heightM: 2.2};
  assert.equal(fitOpeningBars(tall), tall);
  const plain = {id: 'p', widthM: 1, heightM: 0.2, trimWidthM: 0.07};
  assert.equal(fitOpeningBars(plain), plain);
});
