/**
 * Face round 11: plumb-sided gable blocks (mieris-14-22 plots 3-4, bree-151-195 plots 4 and 6) were read "point" and drawn
 * as a triangle or a stepped point rising from the cornice over a third of the front: spikes. The kit already says the
 * block (a neck with a wide neck, low shoulders and a pediment cap); the reader, the author's glossary and the reconcile
 * comparison now let it be said.
 *   node --import tsx --test src/canalRecall/blockFace/lean/round11.test.ts
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import type {AuthorAnswer} from './author.ts';
import {FRONT_READ_SYSTEM, type FrontReadFields} from './frontRead.ts';
import {KIT_GLOSSARY} from './kitDigest.ts';
import {plumbBlock, readMismatches, type ReadPlot} from './reconcile.ts';
import {validateIntent} from '../../buildingRecipe/intent.ts';

const read = (o: Partial<FrontReadFields> = {}): FrontReadFields => ({gable: 'none', stepCap: 'none', windowHead: 'flat', ground: 'house', erker: 'none', cols: 3, wideCols: 0, colsSure: false, ...o});
const BLOCK = {gable: 'neck', crownAt: {from: 0.6, to: 1}, crownNeckWidth: 0.8, crownShoulderRise: 0.2, crownCap: 'pediment', crownRise: 0.85};
const answer = (crown: Record<string, unknown>): AuthorAnswer => ({description: 'x', design: {fronts: [{id: 'front0', storeys: 5, bays: 3, gable: 'cornice', cornice: 'bracketed'}], roof: {material: 'slate'}, palette: {}} as never,
  crowns: {block: crown as never}, plots: [{n: 1}, {n: 2, crown: 'block'}], rhythm: {}, schemaLimits: []});
const plots: ReadPlot[] = [{n: 1, use: 'residential', read: read()}, {n: 2, use: 'residential', read: read({gable: 'point'})}];

test('reconcile: a plumb block (neck or bell with a pediment cap) agrees with a "point" read; a plain neck does not', () => {
  assert.ok(plumbBlock(BLOCK));
  assert.deepEqual(readMismatches('d1', answer(BLOCK), plots).filter(m => m.field === 'gable'), []);
  const plain = {...BLOCK, crownCap: 'flat'};
  assert.equal(readMismatches('d1', answer(plain), plots).filter(m => m.field === 'gable').length, 1, 'a flat-capped neck is no point');
  assert.ok(!plumbBlock({gable: 'step', crownCap: 'pediment'}));
});

test('the reader and the author are told the plumb block is a neck, not a point or step', () => {
  assert.match(FRONT_READ_SYSTEM, /plumb brick sides standing over the cornice[^)]*: the plumb sides make it a neck/);
  assert.match(FRONT_READ_SYSTEM, /point \(a plain triangle whose flanks slope straight from the cornice\)/);
  const line = KIT_GLOSSARY.find(l => l.startsWith('PLUMB-SIDED GABLE BLOCK'));
  assert.ok(line && /gable neck/.test(line) && /crownCap pediment/.test(line) && /Never point or step/.test(line));
});

test('the kit accepts the plumb block the glossary names (neck 0.8, shoulders 0.2, pediment cap, over part of the front)', () => {
  const intent = {schemaVersion: 1, kind: 'canal-house', id: 'mieris-block', pandId: '0363100012132153', address: 'Test', sources: [{id: 'strip', kind: 'street-panorama', capturedAt: '2024-12-11'}],
    palette: {brick: '#7b5645', frame: 'white', door: '#9a5a2a'}, roof: {material: 'slate'},
    fronts: [{id: 'front0', street: 'Frans van Mierisstraat', storeys: 5, bays: 3, cornice: 'bracketed', doorBay: 0, basement: 'none', windows: 'sash', hoist: false, ...BLOCK}]};
  assert.doesNotThrow(() => validateIntent(intent as never));
});

test('a stoop under a door against the party wall stays on the front: ruysdael-41-57 compiles (570892 refused "Invalid measured entrance")', async () => {
  // A computed specifier: the lint program covers src/ only (scripts/ carry their own type debts).
  const compileModule = '../../../../scripts/block-face/compile.ts';
  const {compileFace} = await import(compileModule) as {compileFace: (face: string, o: {intent: unknown; outDir: string}) => Promise<unknown>};
  const intent = JSON.parse(fs.readFileSync('src/canalRecall/blockFace/lean/fixtures/ruysdael-41-57-r11.json', 'utf8'));
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'r11-stoop-'));
  try { await assert.doesNotReject(compileFace('ruysdael-41-57', {intent, outDir: out})); } finally { fs.rmSync(out, {recursive: true, force: true}); }
});
