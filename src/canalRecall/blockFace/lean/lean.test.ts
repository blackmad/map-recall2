import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {bestNcc, groupingAgreement, mirror, partitionPlots, regroup, type Grey, type PlotFeature} from './partition.ts';
import {assembleDesign, deltaE, measuredPalette, medianHex, normaliseAxes, completeCrowns, settleRefusals, measuredCrown, type AuthorAnswer} from './author.ts';
import {colourCheck, openingChecks, scaleWall, type PlotReading} from './selfCheck.ts';
import {faceVerdict} from './judge.ts';
import {cheapestWithin, fieldAgreement, maskIoU, openingAgreement} from './calibrate.ts';
import {chooseEaves, groundUseOf, type PlotFacts} from './facts.ts';
import {expandToIntent} from './designs.ts';
import {leanContinuity} from './continuity.ts';
import {houseIntents, validateBlockFace, type BlockFaceIntent} from '../intent.ts';

/** A synthetic facade: dark window cells on a wall, `axes` columns, `rows` rows, optionally mirrored door. */
function facade(axes: number, rows: number, seed = 0, w = 24, h = 48): Grey {
  const v = new Float32Array(w * h).fill(0.6);
  for (let r = 0; r < rows; r++) for (let a = 0; a < axes; a++) {
    const x0 = Math.round((a + 0.25) * w / axes), x1 = Math.round((a + 0.75) * w / axes), y0 = Math.round((r + 0.2) * h / rows), y1 = Math.round((r + 0.7) * h / rows);
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) v[y * w + x] = 0.15;
  }
  for (let i = 0; i < v.length; i++) v[i] += ((Math.sin(i * 12.9898 + seed) * 43758.5453) % 1) * 0.02;
  return {w, h, v};
}
const plot = (id: string, axes: number, rows: number, seed: number, extra: Partial<PlotFeature> = {}): PlotFeature =>
  ({pandId: id, widthM: 5.5, eavesM: 15, year: 1900, body: facade(axes, rows, seed), ground: facade(2, 1, seed, 24, 20), crown: null, rows, cols: axes, ...extra});

test('partition: identical facades form one design; a different rhythm is its own', () => {
  const p = partitionPlots([plot('a', 3, 4, 1), plot('b', 3, 4, 2), plot('c', 3, 4, 3), plot('d', 2, 3, 4), plot('e', 3, 4, 5)]);
  assert.deepEqual(p.designs.map(d => d.plots), [['a', 'b', 'c', 'e'], ['d']]);
});

test('partition: incompatible build years never share a design', () => {
  const p = partitionPlots([plot('a', 3, 4, 1), plot('b', 3, 4, 2, {year: 1930})]);
  assert.equal(p.designs.length, 2);
});

test('bestNcc: an image correlates with itself; its mirror is found by mirroring', () => {
  const g = facade(3, 4, 7);
  assert.ok(bestNcc(g, g) > 0.99);
  assert.ok(bestNcc(mirror(mirror(g)), g) > 0.99);
});

test('groupingAgreement and regroup', () => {
  assert.deepEqual(groupingAgreement([['a', 'b'], ['c']], [['a', 'b'], ['c']]), {rand: 1, recall: 1, precision: 1, pairs: 3});
  const g = groupingAgreement([['a'], ['b'], ['c']], [['a', 'b', 'c']]);
  assert.equal(g.recall, 0); assert.equal(g.precision, 1);
  const p = regroup(partitionPlots([plot('a', 3, 4, 1), plot('b', 2, 3, 2)]), [['a', 'b']]);
  assert.equal(p.designs.length, 1); assert.equal(p.method, 'code+model');
});

test('facts: eaves choice and ground use', () => {
  assert.equal(chooseEaves(15.7, 15.1).useM, 15.1);
  assert.equal(chooseEaves(15.7, 11).useM, 15.7);
  assert.equal(groundUseOf({groundUnits: [{use: 'woonfunctie'}], osm: []}, '2020-04-29').use, 'residential');
  assert.equal(groundUseOf({groundUnits: [{use: 'woonfunctie'}], osm: [{category: 'amenity=cafe', name: 'X'}]}, '2020-04-29').use, 'cafe');
});

const facts = (id: string, wall: string): PlotFacts => ({pandId: id, slug: `t-${id.slice(-6)}`, address: `Teststraat ${id.slice(-2)}`, builtYear: 1900, widthM: 5.5, px: [0, 220],
  eaves: {bagM: 15.5, skylineM: 15, useM: 15, why: ''}, crown: null, storeys: {bag: 4, strip: 4}, windowCols: 3, pitchColumns: 3, windowWidthM: 1, storey: null, upperWindowRows: 3, glazing: 0.3,
  wall: {hex: wall, pick: 'dominant', brickSplit: false, neutralised: false, pixels: 5000}, palette: {wall, accent: null, frame: '#e8e4da', band: null, cornice: null, stucco: false}, bandRunsM: [],
  structure: null, register: null, roofType: 'slanted', ground: {use: 'residential', bag: ['woonfunctie'], photoDate: '2020-04-29', agreement: 'bag-only'}, retailTemplate: false, quality: {usable: 1, bad: []}});

test('author assembly: the wall is measured (never the model\'s), identical plots resolve identically, a far wall keeps its own', () => {
  const schuyt: BlockFaceIntent = JSON.parse(fs.readFileSync('scripts/block-face/faces/schuyt-18-34/intent.json', 'utf8'));
  const design = JSON.parse(JSON.stringify(schuyt.houses[2].design));
  design.palette.brick = '#ff0000';
  delete design.fronts[0].shopfront;
  delete design.fronts[0].retailSlot; // the face migrated to a retail slot (retail-slot-migrate.ts, 2026-12-17)
  const plots = [facts('0000000000000101', '#6a5048'), facts('0000000000000102', '#6c5249'), facts('0000000000000103', '#d8d0c0')];
  const answer: AuthorAnswer = {description: 'row', design, plots: plots.map((_, i) => ({n: i + 1, crown: 'main', ground: 'main'})), rhythm: {bays: '3', windowsPerStorey: '3', symmetry: 's', groundFloor: 'door', signage: 'none', roofline: 'step gable'}, schemaLimits: []};
  const {design: d, plots: lp} = assembleDesign({face: 'test-1-3', street: 'Teststraat', stripDate: '2020-04-29', d: {id: 'd1', plots: plots.map(p => p.pandId), crowns: [plots.map(p => p.pandId)], mirrored: []}, plots, answer, number: id => plots.findIndex(p => p.pandId === id) + 1});
  const brick = Object.values(d.type!.palettes)[0].brick;
  assert.notEqual(brick, '#ff0000');
  assert.ok(deltaE(brick, '#6c5249') < 5);
  assert.equal(lp[2].placement?.paletteOverrides?.brick, '#d8d0c0');
  const intent = expandToIntent({face: 'test-1-3', street: 'Teststraat', sources: schuyt.sources, designs: [d], plots: lp, continuity: {streetLevel: 'shared', corniceGroups: [], identical: []}});
  validateBlockFace(JSON.parse(JSON.stringify(intent)));
  const hi = houseIntents(intent), key = (x: any) => JSON.stringify({...x, id: 0, pandId: 0, address: 0, notes: 0});
  assert.equal(key(hi[0]), key(hi[1]));
  assert.notEqual(key(hi[0]), key(hi[2]));
});

test('measuredPalette: brick from wallFit median, wallTint measured, white point from light frames', () => {
  const p = measuredPalette({fronts: [], roof: {material: 'slate'}, palette: {brick: '#ff0000', frame: 'white', door: '#222222'}} as any, [facts('1', '#605040'), facts('2', '#706050'), facts('3', '#504030')]);
  assert.equal(p.brick, '#605040'); assert.equal(p.wallTint, 'measured'); assert.equal(p.whitePoint, '#e8e4da');
  assert.equal(medianHex(['#000000', '#ffffff', '#808080']), '#808080');
});

const reading = (id: string, design: string, strip: [number, number], model: number[], luma: [number, number]): PlotReading =>
  ({pandId: id, design, stripRows: strip[0], stripCols: strip[1], modelUpper: model, stripEavesM: 15, modelEavesM: 15.2, stripWallLuma: luma[0], drawnWallLuma: luma[1]});

test('self-check: openings by strip consensus per design, colour by the linear ratio', () => {
  const ok = openingChecks([reading('a', 'd1', [3, 3], [3, 3, 3], [90, 90]), reading('b', 'd1', [3, 3], [3, 3, 3], [90, 90]), reading('c', 'd1', [2, 1], [3, 3, 3], [90, 90])]);
  assert.ok(ok.every(c => c.pass));
  const bad = openingChecks([reading('a', 'd1', [3, 3], [3, 3], [90, 90]), reading('b', 'd1', [3, 3], [3, 3], [90, 90])]);
  assert.equal(bad.find(c => c.id === 'opening-rows')!.pass, false);
  assert.equal(colourCheck([reading('a', 'd1', [3, 3], [3], [90, 90])]).pass, true);
  assert.equal(colourCheck([reading('a', 'd1', [3, 3], [3], [140, 90])]).pass, false);
  assert.equal(scaleWall('#808080', 1), '#808080');
  assert.ok(parseInt(scaleWall('#808080', 1.5).slice(1, 3), 16) > 0x80);
});

test('judge verdict: any plot hold, or identical plots drawn different, holds the face', () => {
  assert.equal(faceVerdict({plots: [{n: 1, verdict: 'pass', tags: []}], identicalPlots: 'drawn-identical', verdict: 'pass', note: ''}).verdict, 'pass');
  assert.equal(faceVerdict({plots: [{n: 1, verdict: 'hold', tags: ['gable']}], identicalPlots: 'none-identical', verdict: 'hold', note: ''}).verdict, 'hold');
  assert.deepEqual(faceVerdict({plots: [{n: 1, verdict: 'pass', tags: []}], identicalPlots: 'drawn-different', verdict: 'pass', note: ''}).tags, ['identical-plots-differ']);
});

test('calibration scoring: fields, openings, IoU, cheapest within tolerance', () => {
  const f: BlockFaceIntent = JSON.parse(fs.readFileSync('scripts/block-face/faces/hooft-13-27/intent.json', 'utf8'));
  const hi = houseIntents(f);
  assert.equal(fieldAgreement(hi, hi).overall, 1);
  assert.deepEqual(openingAgreement([[3, 3]], [[3, 3]]), {rows: 1, cols: 1});
  assert.equal(maskIoU(Uint8Array.from([1, 1, 0, 0]), Uint8Array.from([1, 0, 1, 0])), 0.333);
  assert.equal(cheapestWithin([{model: 'h', score: 0.7}, {model: 's', score: 0.82}, {model: 'o', score: 0.85}], 'o', 0.05), 's');
  assert.equal(cheapestWithin([{model: 'h', score: 5 / 7}, {model: 's', score: 6 / 7}, {model: 'o', score: 4 / 7}], 'best', 0), 's');
  assert.equal(cheapestWithin([{model: 'h', score: NaN}, {model: 's', score: 0.6}], 'best', 0.05), 's');
});

test('normaliseAxes: storeyAxes on a single bay count becomes per-storey bays on that grid; arrays are left alone', () => {
  assert.deepEqual(normaliseAxes({storeys: 4, bays: 5, storeyAxes: {'1': [1, 2, 3], last: [0, 1, 2, 3]}}), {storeys: 4, bays: [5, 3, 5, 4], axisGrid: 5, storeyAxes: {'1': [1, 2, 3], last: [0, 1, 2, 3]}});
  const arr = {storeys: 2, bays: [3, 2], storeyAxes: {'1': [0, 2]}};
  assert.equal(normaliseAxes(arr), arr);
  assert.deepEqual(normaliseAxes({storeys: 3, bays: 3}), {storeys: 3, bays: 3});
});

test('leanContinuity: off-line plots are measured at the run line, the rest grouped, never both', () => {
  const ps = ['0000000000000201', '0000000000000202', '0000000000000203'].map(id => facts(id, '#6a5048'));
  ps[0].eaves = ps[1].eaves = {bagM: 15.1, skylineM: 15, useM: 15, why: ''};
  ps[2].eaves = {bagM: 16.4, skylineM: 15, useM: 15, why: ''};
  const ff = {face: 't', street: 'T', stripDate: 'd', pixelsPerMetre: 40, strip: {width: 660, height: 800, heightM: 20, image: ''}, plots: ps} as any;
  const c = leanContinuity(ff, {designs: [{id: 'd1', plots: ps.map(p => p.pandId), crowns: [], mirrored: []}], unclear: [], scores: [], method: 'code'} as any);
  assert.deepEqual(c.measuredEaves!.map(m => [m.pand, m.stripRow]), [['0000000000000203', 200]]);
  assert.deepEqual(c.corniceGroups.map(g => g.pands), [['0000000000000201', '0000000000000202']]);
});

test('completeCrowns: a flat variant keeps the main cornice, a gable variant takes none, a stated one stays', () => {
  assert.deepEqual(completeCrowns({dormer: {dormers: {count: 1}}, neck: {gable: 'neck'}, own: {gable: 'flat', cornice: 'simple'}}, {cornice: 'frieze'}),
    {dormer: {dormers: {count: 1}, cornice: 'frieze'}, neck: {gable: 'neck', cornice: 'none'}, own: {gable: 'flat', cornice: 'simple'}});
});

test('settleRefusals: drops a refused optional field everywhere, fills a missing cornice and roof covering, reports each', () => {
  const ans = {description: '', design: {fronts: [{storeys: 4, bays: 3, balconies: {storeys: [1], bays: [1], rail: 'iron'}, groundFront: {bays: [0, 1]}}], roof: {form: 'gable'}, palette: {door: 'x'}},
    crowns: {neck: {gable: 'neck', crownFinial: true}}, plots: [], rhythm: {} as any, schemaLimits: []} as unknown as AuthorAnswer;
  const {answer, limits} = settleRefusals(ans, ['front front0.balconies.rail: only a timber-bracketed balcony has a rail choice', 'front front0.groundFront.bays[0]: 0 not in door', 'front front0.cornice: undefined not in none|simple',
    'front front0.crownFinial: needs a step, neck or bell gable', 'roof.material: undefined not in slate|zinc', 'palette.door: unknown colour x', 'front front0.storeys: bad']);
  const f = answer.design.fronts[0] as any;
  assert.deepEqual(f.balconies, {storeys: [1], bays: [1]});
  assert.equal(f.groundFront, undefined); assert.equal(f.cornice, 'none'); assert.equal(f.storeys, 4);
  assert.deepEqual(answer.crowns!.neck, {gable: 'neck', cornice: 'none'});
  assert.equal((answer.design as any).roof.material, 'slate'); assert.equal((answer.design as any).palette.door, undefined);
  assert.equal(limits.length, 6);
});

test('settleRefusals: an undefined colour drops the part that needs it', () => {
  const ans = {description: '', design: {fronts: [{storeys: 3, bays: 3, shopfront: {colour: '#111111', awning: {style: 'rigid'}}}], roof: {}, palette: {}}, plots: [], rhythm: {} as any, schemaLimits: []} as unknown as AuthorAnswer;
  const {answer} = settleRefusals(ans, ['front front0.shopfront.awning.colour: unknown colour undefined']);
  assert.deepEqual((answer.design.fronts[0] as any).shopfront, {colour: '#111111'});
});

test('settleRefusals: a trading ground without a shop gets a plain wall ground front on that plot only', () => {
  const ans = {description: '', design: {fronts: [{storeys: 4, bays: 3, doorBay: 0}], roof: {}, palette: {}}, plots: [{n: 1}, {n: 2, doorBay: 2}], rhythm: {} as any, schemaLimits: []} as unknown as AuthorAnswer;
  const {answer, limits} = settleRefusals(ans, ['house 161889: other ground floor needs a shopfront (or a historic groundFront)'], p => p === '161889' ? 2 : undefined);
  assert.deepEqual((answer.grounds as any)['plain-2'].groundFront.bays, ['window', 'window', 'door']);
  assert.equal(answer.plots[1].ground, 'plain-2'); assert.equal(answer.plots[0].ground, undefined); assert.equal(limits.length, 1);
});

test('measuredCrown: a gable far off the strip takes the measured rise; close ones and cornices stay', () => {
  const p = facts('0000000000000301', '#6a5048');
  p.eaves = {bagM: 15.9, skylineM: 15.65, useM: 15.65, why: ''}; p.crown = {widthM: 1.85, riseM: 1.92};
  const r = measuredCrown({gable: 'bell', crownRise: 1.4}, [p], 15.07, 3.2);
  assert.equal(r.crown.crownRise, 0.78); assert.ok(r.note);
  assert.equal(measuredCrown({gable: 'bell', crownRise: 0.85}, [p], 15.07, 3.2).note, undefined);
  assert.equal(measuredCrown({gable: 'cornice', dormers: 1}, [p], 15.07, 3.2).note, undefined);
  const sh = measuredCrown({gable: 'shouldered', shouldered: {shoulder: 2, rise: 3}}, [p], 15.07, 3.2).crown.shouldered as any;
  assert.ok(Math.abs(sh.shoulder + sh.rise - 2.5) < 0.02);
});

test('settle: a residential plot on its design\'s shop ground gets a plain house ground variant', async () => {
  const {settleRefusals} = await import('./author.ts');
  const answer: any = {description: 'x', design: {fronts: [{id: 'front0', gable: 'cornice', doorBay: 1, shopfront: {kind: 'kit'}}]}, plots: [{n: 1, ground: 'main'}, {n: 2, ground: 'main'}], rhythm: {}};
  const {answer: a, limits}: any = settleRefusals(answer, ['house 157345: residential ground floor must not have a shopfront'], p => p === '157345' ? 2 : undefined);
  assert.deepEqual(a.grounds['house-2'], {doorBay: 1, basement: 'none'});
  assert.equal(a.plots.find((p: any) => p.n === 2).ground, 'house-2');
  assert.equal(a.plots.find((p: any) => p.n === 1).ground, 'main');
  assert.equal(limits[0].component, 'shopfront');
});

test('measuredCrown ignores implausible skyline crowns (branches over the sky)', async () => {
  const {measuredCrown, plausibleCrown} = await import('./author.ts');
  assert.equal(plausibleCrown({widthM: 2.02, riseM: 6.8}), false);
  assert.equal(plausibleCrown({widthM: 5, riseM: 2.5}), true);
  const plot: any = {eaves: {useM: 12, skylineM: 12, bagM: 12}, crown: {widthM: 2.02, riseM: 6.8}};
  const r = measuredCrown({gable: 'step', crownRise: 0.6}, [plot], 12, 3.2);
  assert.equal(r.note, undefined);
  assert.equal(r.crown.crownRise, 0.6);
});

test('wallTowardPhoto moves a drawn olive wall toward the photographed red-brown, channel by channel, clamped', async () => {
  const {wallTowardPhoto} = await import('./selfCheck.ts');
  const out = wallTowardPhoto('#797053', [0x7f, 0x62, 0x45], [0x80, 0x77, 0x58]);
  const [r, g, b] = [1, 3, 5].map(i => parseInt(out.slice(i, i + 2), 16));
  assert.ok(r > g + 15 && g > b, `warmer than the input: ${out}`);
  assert.equal(wallTowardPhoto('#808080', [128, 128, 128], [128, 128, 128]), '#808080');
  assert.equal(wallTowardPhoto('#404040', [255, 255, 255], [10, 10, 10]), wallTowardPhoto('#404040', [255, 255, 255], [20, 20, 20]), 'ratio clamped');
});
