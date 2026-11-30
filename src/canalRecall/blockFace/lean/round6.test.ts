/**
 * Lean faces round 6: the misses that repeated across faces (nassau-145-152) fixed at the source, and the tighter judge.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import {fitWallColour} from '../wallFit.ts';
import {rgbToLab, type Rgb} from '../../look/brickTone.ts';
import {balanceAccent, balanceAccents, ACCENT_BALANCE, whiteBandToStone} from './white.ts';
import {measuredFixes, type ReadPlot} from './reconcile.ts';
import type {AuthorAnswer} from './author.ts';
import {codeTags, faceVerdict, wallsAgree} from './judge.ts';

const chroma = (hex: string) => { const l = rgbToLab([1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)) as Rgb); return Math.hypot(l[1], l[2]); };

test('a dark (black paint) family wall is drawn neutral, not olive', () => {
  // nassau 149's strip pixels under the golden-hour cast: dark olive (#3f3a2d family).
  const px: Rgb[] = Array.from({length: 400}, (_, i) => [60 + (i % 7), 56 + (i % 5), 42 + (i % 3)]);
  const fam = fitWallColour(px, {family: 'dark'})!;
  assert.ok(fam.neutralised, 'dark family neutralised');
  assert.ok(chroma(fam.hex) < 1.5, `chroma ${chroma(fam.hex)} of ${fam.hex}`);
  assert.equal(fam.brickSplit, false);
  // Other families are unchanged by the rule (a brown wall keeps its hue).
  const brown = fitWallColour(px.map(([r, g, b]) => [r + 50, g + 30, b + 10] as Rgb), {family: 'brown'})!;
  assert.equal(brown.neutralised, false);
});

test('accent balance: the strip white lands on the drawn white; grey stays grey; dark stays dark; swatches untouched', () => {
  assert.equal(balanceAccent('#b8b392', '#b8b392'), ACCENT_BALANCE.drawnWhite);
  const grey = balanceAccent('#7a7660', '#b8b392');
  assert.ok(chroma(grey) < chroma('#7a7660'), 'the cast leaves a grey band');
  assert.equal(balanceAccent('#2a2a28', '#2a2a28'.replace('2a2a28', 'b8b392')).startsWith('#'), true);
  assert.equal(balanceAccent('white', '#b8b392'), 'white');
  assert.equal(balanceAccents({frame: 'cream-painted', band: 'cream'}, '#bbb399').frame, ACCENT_BALANCE.drawnWhite, 'a cream swatch on white detail is the cast');
  assert.equal(balanceAccents({frame: 'cream-painted'}, undefined).frame, 'cream-painted');
  const pal = balanceAccents({frame: '#b8b392', door: '#2a2a28', band: '#b8b392', brick: '#444034'}, '#b8b392');
  assert.equal(pal.frame, ACCENT_BALANCE.drawnWhite); assert.equal(pal.band, ACCENT_BALANCE.drawnWhite);
  assert.equal(pal.door, '#2a2a28'); assert.equal(pal.brick, '#444034', 'the wall is not an accent');
  assert.deepEqual(balanceAccents({frame: '#b8b392'}, undefined), {frame: '#b8b392'});
});

const answer = (front: Record<string, unknown>, crowns?: Record<string, unknown>): AuthorAnswer => ({id: 'd', design: {fronts: [front], roof: {}, palette: {}}, plots: [{n: 1}], ...(crowns ? {crowns} : {})} as unknown as AuthorAnswer);
const plots = (year: number, storeys: {bag: number | null; strip: number}): ReadPlot[] => [{n: 1, use: 'residential', year, storeys}];

test('measured fixes: a 1.6 m frieze on a post-1850 row becomes heavy; the storey count is left to the author', () => {
  const r = measuredFixes('d', answer({cornice: 'frieze', storeys: 4, bays: 3}, {right: {gable: 'point', cornice: 'frieze'}}), plots(1900, {bag: 5, strip: 5}), () => []);
  const f = r.answer.design.fronts[0] as any;
  assert.equal(f.cornice, 'heavy'); assert.equal((r.answer.crowns as any).right.cornice, 'heavy');
  assert.equal(f.storeys, 4, 'BAG counts the attic (nassau 5 vs 4 window storeys): no storey rule');
  assert.deepEqual(r.receipts.map(x => [x.field, x.how]), [['cornice', 'code']]);
});

test('measured fixes leave an 18th-c. frieze alone and keep a refused change out', () => {
  const old = measuredFixes('d', answer({cornice: 'frieze', storeys: 4, bays: 3}), plots(1720, {bag: 4, strip: 4}), () => []);
  assert.equal((old.answer.design.fronts[0] as any).cornice, 'frieze'); assert.equal(old.receipts.length, 0);
  const refused = measuredFixes('d', answer({cornice: 'frieze', storeys: 5, bays: 3}), plots(1900, {bag: 5, strip: 5}), () => ['nope']);
  assert.equal((refused.answer.design.fronts[0] as any).cornice, 'frieze'); assert.equal(refused.receipts[0].how, 'not-drawn');
});

test('judge: counts and names hold a plot in code even when the model passed it', () => {
  assert.deepEqual(codeTags({photoUpperRows: 4, modelUpperRows: 3, photoWall: 'black-charcoal', modelWall: 'olive-khaki', whiteDetail: 'tan-or-grey'}), ['window-rows', 'wall-colour', 'white-detail']);
  assert.deepEqual(codeTags({photoUpperRows: 3, modelUpperRows: 3, photoWall: 'red-orange-brick', modelWall: 'red-brown-brick', whiteDetail: 'white'}), []);
  assert.ok(wallsAgree('black-charcoal', 'grey')); assert.ok(!wallsAgree('black-charcoal', 'brown-brick'));
  assert.deepEqual(codeTags({photoUpperRows: 2, modelUpperRows: 2, photoWall: 'red-brown-brick', modelWall: 'olive-khaki', whiteDetail: 'white'}), [], 'a brick tone is no class change');
  // The model's own wall-colour tag is dropped when the names stay in one class (hooft-13-27 plot 6).
  assert.equal(faceVerdict({plots: [{n: 6, verdict: 'hold', tags: ['wall-colour'], photoUpperRows: 2, modelUpperRows: 2, photoWall: 'red-brown-brick', modelWall: 'olive-khaki', whiteDetail: 'white'}], identicalPlots: 'none-identical', verdict: 'hold', note: ''}).verdict, 'pass');
  assert.equal(faceVerdict({plots: [{n: 4, verdict: 'hold', tags: ['gable'], photoUpperRows: 3, modelUpperRows: 3, photoWall: 'black-charcoal', modelWall: 'black-charcoal', whiteDetail: 'white'}], identicalPlots: 'none-identical', verdict: 'hold', note: ''}).verdict, 'hold');
  const v = faceVerdict({plots: [{n: 1, verdict: 'pass', tags: [], photoUpperRows: 4, modelUpperRows: 3, photoWall: 'brown-brick', modelWall: 'brown-brick', whiteDetail: 'white'}], identicalPlots: 'none-identical', verdict: 'pass', note: ''});
  assert.equal(v.verdict, 'hold'); assert.deepEqual(v.holds, [1]); assert.deepEqual(v.tags, ['window-rows']);
  // An answer from before round 6 (no counts) keeps the model's own verdict.
  assert.equal(faceVerdict({plots: [{n: 1, verdict: 'pass', tags: []}], identicalPlots: 'none-identical', verdict: 'pass', note: ''}).verdict, 'pass');
});

test('a white band slot is stone, not band brick; a brick band stays', () => {
  assert.deepEqual(whiteBandToStone({band: '#fff3d7', frame: '#ece9e0'}), {frame: '#ece9e0', stone: '#fff3d7'});
  assert.deepEqual(whiteBandToStone({band: '#fff3d7', stone: '#ffffff'}), {stone: '#ffffff'});
  assert.deepEqual(whiteBandToStone({band: '#5a3a30'}), {band: '#5a3a30'});
  assert.deepEqual(whiteBandToStone({band: 'cream'}), {band: 'cream'});
});
