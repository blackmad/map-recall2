/**
 * Lean faces round 6: the misses that repeated across faces (nassau-145-152) fixed at the source, and the tighter judge.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import {recipeRoofFacts} from '../recipeRoof.ts';
import {chordOverFrontStep, frontSteps} from '../bayOutline.ts';
import {dormersOnRoofCheck} from './selfCheck.ts';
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

// Round 6, roofs: dormers in the sky (hals-69-79) and slabs over a parapet (nassau-139-144).
const dormered = (rise: number | undefined) => ({id: 'd', design: {fronts: [{gable: 'cornice', cornice: 'bracketed', storeys: 4, storeyHeights: [4.7, 3, 2.9, 3.2], dormers: 1, dormerStyle: 'pediment', dormerSize: {sill: 0.4, rise: 1.6, setback: 0.5}}], roof: {material: 'slate', source: 'front', ...(rise !== undefined ? {rise} : {})}, palette: {}},
  crowns: {boxDormer: {gable: 'cornice', dormers: 1, dormerStyle: 'flat', dormerSize: {sill: 0.4, rise: 1.8, setback: 0.5}}}, plots: [{n: 1}, {n: 2}]} as unknown as AuthorAnswer);
// hals-69-79 plots: strip eaves 14.8 m, 3DBAG max 16.85 and 15.04 m.
const halsPlots: ReadPlot[] = [{n: 1, use: 'residential', eavesM: 14.8, roofMaxM: 16.85}, {n: 2, use: 'residential', eavesM: 14.8, roofMaxM: 15.04}];

test('dormers in the sky: a roof that cannot carry its dormers rises to them, dormerFloor set, with a receipt', () => {
  const r = measuredFixes('d', dormered(0.7), halsPlots, () => []);
  const roof = r.answer.design.roof as any;
  assert.equal(roof.dormerFloor, true);
  // The highest dormer: pediment 0.4 + 1.6 + 0.6 roof = 2.6 m (+ 0.15) over the eaves = 2.75 m = 0.86 of the 3.2 m top storey.
  assert.ok(roof.rise * 3.2 >= 2.75 - 1e-9 && roof.rise <= 0.87, `rise ${roof.rise}`);
  const rc = r.receipts.find(x => x.field === 'roof')!;
  assert.equal(rc.how, 'code');
  assert.match(rc.drawn, /roof\.rise 0\.7 \(2\.24 m\); 3DBAG max under the dormers on plots 1 \(2\.05 m\), 2 \(0\.24 m\)/);
  // A saddle form on a cornice front draws the attic face: carried the same way (bilder-236022 plot 1).
  const saddle = dormered(0.6); (saddle.design.roof as any).form = 'saddle';
  assert.equal((measuredFixes('d', saddle, halsPlots, () => []).answer.design.roof as any).dormerFloor, true);
  // A roof that already carries them and a survey that clears them: untouched.
  const ok = measuredFixes('d', dormered(1.2), [{n: 1, use: 'residential', eavesM: 13, roofMaxM: 16.5}], () => []);
  assert.equal(ok.receipts.length, 0); assert.equal((ok.answer.design.roof as any).dormerFloor, undefined);
});

test('dormers rule never fires without dormers; the parapet rule draws a parapet front flat', () => {
  // nassau-139-144 d3: flat parapet crowns, no dormers, no rise; 3DBAG rises 2.9 m behind (a set-back roof storey).
  const parapet = {id: 'd3', design: {fronts: [{gable: 'flat', cornice: 'simple', storeys: 4, storeyHeights: [3.8, 3.5, 3.5, 3.8]}], roof: {material: 'slate', source: 'front'}, palette: {}}, plots: [{n: 2}]} as unknown as AuthorAnswer;
  const r = measuredFixes('d3', parapet, [{n: 2, use: 'residential', eavesM: 14.73, roofMaxM: 17.6, read: {gable: 'none'} as any}], () => []);
  assert.equal((r.answer.design.roof as any).form, 'flat');
  assert.equal((r.answer.design.roof as any).dormerFloor, undefined);
  assert.deepEqual(r.receipts.map(x => [x.field, x.how]), [['roof', 'code']]);
  assert.match(r.receipts[0].drawn, /plots 2 \(2\.87 m\)/);
  // A cornice front keeps the kit's attic; a parapet with a dormer is the dormer rule's, not flat.
  const cornice = JSON.parse(JSON.stringify(parapet)); cornice.design.fronts[0].gable = 'cornice';
  assert.equal(measuredFixes('d3', cornice, [{n: 2, use: 'residential', eavesM: 14.73, roofMaxM: 17.6}], () => []).receipts.length, 0);
  const withDormer = JSON.parse(JSON.stringify(parapet)); Object.assign(withDormer.design.fronts[0], {dormers: 1, dormerStyle: 'flat'});
  assert.equal((measuredFixes('d3', withDormer, [{n: 2, use: 'residential', eavesM: 14.73, roofMaxM: 17.6}], () => []).answer.design.roof as any).form, undefined);
});

test('dormers-on-roof self-check fails a pand whose dormer top stands over its roof', () => {
  assert.equal(dormersOnRoofCheck([{pand: '0363100012164121', dormers: {topM: 17.32, roofTopM: 15.02}}, {pand: 'x'}]).pass, false);
  assert.equal(dormersOnRoofCheck([{pand: '0363100012164121', dormers: {topM: 17.32, roofTopM: 17.47}}]).pass, true);
  assert.equal(dormersOnRoofCheck([{pand: 'x'}]).detail, 'no dormers drawn');
});

test('kit: an attic band with floorM carries its dormers over the 3DBAG max and the group line', () => {
  const f = JSON.parse(fs.readFileSync('scripts/block-face/faces/hals-69-79/pands/0363100012164121/facts.json', 'utf8'));
  const input = {eavesM: 14.8, storeyHeightsM: [4.7, 3, 2.9, 3.2], street: f.fronts[0].street, frontId: 'front0', ridgeCapM: 15.0};
  const base = recipeRoofFacts(f, {...input, forms: {front0: {form: 'attic', riseM: 2.24}}}).report;
  assert.ok(base.ridgeM <= 15.04, `without the floor the 3DBAG max / group line hold it: ${base.ridgeM}`);
  const lifted = recipeRoofFacts(f, {...input, forms: {front0: {form: 'attic', riseM: 2.24, floorM: 17.47}}}).report;
  assert.equal(lifted.ridgeM, 17.47);
  assert.ok(lifted.notes.some(n => /carries its dormers/.test(n)), lifted.notes.join('; '));
});

test('stepped front (hartplein-13-21 164462): the 1.86 m pier stretch 1.8 m back is filled to the front plane', () => {
  const f = JSON.parse(fs.readFileSync('scripts/block-face/faces/hartplein-13-21/pands/0363100012164462/facts-front-step.json', 'utf8'));
  assert.deepEqual(frontSteps(f).map(s => [s.side, s.depthM, s.widthM]), [['left', 1.8, 1.86]]);
  const r = chordOverFrontStep(f)!;
  assert.ok(Math.abs(r.fronts[0].widthM - 5.9) < 0.02, `width ${r.fronts[0].widthM}`);
  // Every footprint vertex stays on or behind the new front plane; the old 4.03 m front end is gone from the ring.
  const [a] = r.fronts[0].endpointsRD, n = r.fronts[0].outwardNormalRD;
  for (const q of r.bagFootprintRD[0]) assert.ok((q[0] - a[0]) * n[0] + (q[1] - a[1]) * n[1] < 0.02);
  assert.ok(!r.bagFootprintRD[0].some((q: number[]) => Math.hypot(q[0] - f.fronts[0].endpointsRD[0][0], q[1] - f.fronts[0].endpointsRD[0][1]) < 1e-3));
  assert.equal(r.roofsRD.length, f.roofsRD.length + 1);
  // A straight front has no step (159008, the neighbour).
  assert.equal(chordOverFrontStep(JSON.parse(fs.readFileSync('scripts/block-face/faces/hartplein-13-21/pands/0363100012159008/facts.json', 'utf8'))), null);
});
