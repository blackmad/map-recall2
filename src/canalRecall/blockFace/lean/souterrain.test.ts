/**
 * Lean souterrain and stoop (David 2026-12-01 on koninginneweg-5-13: four window rows per house, a half-height souterrain
 * under a raised ground floor with a stoop; the model drew three storeys over a plinth with doors at the street): the row
 * reading, the design consensus, the settlement, the check, the sky roof and the relative wall.
 *   node --import tsx --test src/canalRecall/blockFace/lean/souterrain.test.ts
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import {designRows, readOpeningRows, type Grid, type OpeningRows} from './openingRows.ts';
import {settleSouterrain, shiftStoreys, souterrainCheck, souterrainWeight} from './souterrain.ts';
import {flatRoofFromSky, skyBand, SKY_ROOF} from './skyRoof.ts';
import {relativeWalls, scaleBrick} from './wallRelative.ts';
import type {FaceDesigns} from './designs.ts';

/** A synthetic 6 m span to `topM`, two window columns (1-2.2 m, 3.8-5 m), openings on the given [sill, head] rows. */
function grid(rows: [number, number][], topM = 13, occluded?: [number, number]): Grid {
  const cell = 0.1, cols = 60, n = Math.round(topM / cell), open = new Float32Array(cols * n);
  for (let j = 0; j < n; j++) {
    const v = topM - (j + 0.5) * cell;
    for (let i = 0; i < cols; i++) {
      const x = (i + 0.5) * cell, inCol = (x > 1 && x < 2.2) || (x > 3.8 && x < 5);
      open[j * cols + i] = occluded && v >= occluded[0] && v < occluded[1] ? NaN : inCol && rows.some(([s, h]) => v >= s && v < h) ? 1 : 0;
    }
  }
  return {open, cols, rows: n, cell, topM};
}

test('rows: a half-height souterrain row under a raised bel-etage votes yes with its floor line', () => {
  // koninginneweg-5-13 163144: lights 0.1-1.7, bel-etage 2.0-4.1, then two upper rows.
  const r = readOpeningRows(grid([[0.1, 1.7], [2.0, 4.1], [5.8, 8.4], [8.7, 11.4]], 13.3), 13.3)!;
  assert.equal(r.vote, 'yes');
  assert.ok(r.souterrain && r.souterrain.floorM > 1.2 && r.souterrain.floorM < 1.9, `floor ${r.souterrain?.floorM}`);
  assert.equal(r.upper, 2);
});

test('rows: a street-level ground (tall foot row) is no souterrain; an occluded foot abstains', () => {
  const street = readOpeningRows(grid([[0.6, 3.2], [4.2, 6.8], [7.6, 10]]), 11)!;
  assert.notEqual(street.vote, 'yes');
  assert.equal(street.souterrain, null);
  // Bikes and railings over the foot: unknown cells, no row read there.
  const hidden = readOpeningRows(grid([[0.1, 1.5], [2.2, 4.4], [5.6, 8.2]], 11, [0, 1.9]), 11)!;
  assert.equal(hidden.vote, 'abstain');
});

const yes = (floorM: number): OpeningRows => ({rows: [], souterrain: {sillM: 0.2, headM: 1.5, floorM}, upper: 2, columnsM: [], vote: 'yes'});
const no: OpeningRows = {rows: [], souterrain: null, upper: 2, columnsM: [], vote: 'no'};
const abstain: OpeningRows = {rows: [], souterrain: null, upper: 2, columnsM: [], vote: 'abstain'};

test('design consensus: a minority never decides (hals-69-79 d1: one plot of seven)', () => {
  assert.deepEqual(designRows('d3', [yes(1.5), yes(1.6)]).souterrain, {floorM: 1.6, headM: 1.5, sillM: 0.2});
  assert.equal(designRows('d1', [yes(1.5), no, no, no, abstain, abstain, abstain]).souterrain, false);
  // One voter of three read plots: under minReadShare of the read plots, no consensus.
  assert.equal(designRows('d2', [yes(1.4), abstain, abstain]).souterrain, null);
  assert.equal(designRows('d0', [abstain, null]).souterrain, null);
});

test('shiftStoreys: storey-indexed fields move down one storey; a component on the old ground only goes', () => {
  const f: Record<string, unknown> = {windowHead: {kind: 'relieving', storeys: [1, 2]}, balconies: {storeys: [0]}, windowHeights: [0.5, 0.6, 0.7]};
  const changed = shiftStoreys(f);
  assert.deepEqual((f.windowHead as {storeys: number[]}).storeys, [0, 1]);
  assert.equal(f.balconies, undefined);
  assert.deepEqual(f.windowHeights, [0.6, 0.7]);
  assert.deepEqual(changed.sort(), ['balconies', 'windowHead', 'windowHeights']);
});

const typeDesign = (id: string, body: Record<string, unknown>, grounds: Record<string, unknown> = {main: {basement: 'none'}}) =>
  ({id, type: {schemaVersion: 1, kind: 'house-type', id, body, crowns: {main: {gable: 'cornice'}}, grounds, palettes: {m: {brick: '#916044'}}, roof: {material: 'slate', source: 'front'}}});
const faceOf = (designs: unknown[], plots: [string, string][]) => ({designs, plots: plots.map(([pandId, design]) => ({pandId, design}))}) as unknown as FaceDesigns;
const consensus = (floorM: number, wallRatio?: number) => ({design: '', read: 2, voters: 2, souterrainPlots: 2, souterrain: {floorM, headM: 1.5, sillM: 0.1, ...(wallRatio !== undefined ? {wallRatio} : {})}, upper: 3});

test('settle: add a souterrain under a drawn ground storey, with stoop, low plinth and receipt', () => {
  const fd = faceOf([typeDesign('d3', {bays: 3, storeys: 3, storeyHeights: [4.6, 4.4, 4.3]})], [['163144', 'd3']]);
  const [s] = settleSouterrain(fd, new Map([['d3', {...consensus(1.54, 0.89), design: 'd3'}]]), new Map([['d3', {groundTopM: 5.02, eavesM: 13.31}]]), new Map([['d3', 2.0]]));
  assert.equal(s.mode, 'add');
  const t = (fd.designs[0] as any).type;
  assert.equal(t.body.storeys, 3);
  assert.equal(t.body.storeyHeights.length, 4);
  assert.equal(t.body.storeyHeights[0], souterrainWeight(1.54, 13.31, 4.6 + 4.4 + 4.3));
  assert.equal(t.body.plinth, 'low');
  assert.deepEqual(t.grounds.main, {basement: 'stoop-and-windows', souterrain: true, stoop: {steps: 9}});
  assert.ok(t.notes.some((n: string) => n.startsWith('lean souterrain')));
});

test('settle: convert a drawn ground storey that is the souterrain (one storey fewer, fields moved down)', () => {
  const fd = faceOf([typeDesign('d2', {bays: 3, storeys: 3, windowHead: {kind: 'segmental'}, balconies: {storeys: [1]}})], [['159961', 'd2']]);
  const [s] = settleSouterrain(fd, new Map([['d2', {...consensus(1.45, 0.98), design: 'd2'}]]), new Map([['d2', {groundTopM: 2.88, eavesM: 10.1}]]), new Map([['d2', 2.5]]));
  assert.equal(s.mode, 'convert');
  const b = (fd.designs[0] as any).type.body;
  assert.equal(b.storeys, 2);
  assert.equal(b.storeyHeights.length, 3);
  // "every storey above the ground" (no list) keeps the old storeys 1-2, now 0-1.
  assert.deepEqual(b.windowHead.storeys, [0, 1]);
  assert.deepEqual(b.balconies.storeys, [0]);
});

test('settle: a shopfront ground is read, not drawn; a basement door takes windows and no stoop', () => {
  const shop = faceOf([typeDesign('s', {bays: 3, storeys: 3}, {main: {basement: 'none', shopfront: {}}})], [['1', 's']]);
  assert.equal(settleSouterrain(shop, new Map([['s', {...consensus(1.5), design: 's'}]]), new Map([['s', {groundTopM: 4, eavesM: 12}]]), new Map([['s', 2]]))[0].mode, 'skip');
  const door = faceOf([typeDesign('b', {bays: 3, storeys: 3}, {main: {basement: 'none', basementDoor: 'left'}})], [['1', 'b']]);
  settleSouterrain(door, new Map([['b', {...consensus(1.5), design: 'b'}]]), new Map([['b', {groundTopM: 4, eavesM: 12}]]), new Map([['b', 2]]));
  const g = (door.designs[0] as any).type.grounds.main;
  assert.equal(g.basement, 'windows');
  assert.equal(g.stoop, undefined);
});

test('souterrain check: a consensus souterrain must be drawn on every plot near the floor line', () => {
  const dr = {...consensus(1.5), design: 'd3'};
  assert.equal(souterrainCheck([dr], [{pandId: 'a', design: 'd3', souterrain: true, basementM: 1.48}])[0].pass, true);
  const bad = souterrainCheck([dr], [{pandId: 'a', design: 'd3', souterrain: true, basementM: 1.48}, {pandId: 'b', design: 'd3', souterrain: false, basementM: 0.5}])[0];
  assert.equal(bad.pass, false);
  assert.deepEqual(bad.pands, ['b']);
  assert.equal(souterrainCheck([{design: 'd1', read: 0, voters: 0, souterrainPlots: 0, souterrain: null, upper: null}], [])[0].pass, true);
});

test('sky roof: sky over a plain cornice gives a flat roof only with the front read naming it (or asked for)', () => {
  const w = 10, h = 40, ppm = 10, rgb = new Uint8Array(w * h * 3);
  for (let i = 0; i < w * h; i++) rgb.set([150, 190, 240], i * 3); // blue sky
  const band = skyBand({rgb, width: w, height: h, ppm, topM: 4}, 0, w, 1, () => false);
  assert.equal(band.sky, 1);
  assert.equal(band.roof, 0);
  const make = () => faceOf([typeDesign('d3', {bays: 3, storeys: 3})], [['a', 'd3']]);
  const bands = [{pandId: 'a', ...band}];
  const plain = make();
  assert.deepEqual(flatRoofFromSky(plain, bands, new Map([['a', 'Flat cornice/gutter at ~13.3 m']])), []);
  const said = make();
  assert.equal(flatRoofFromSky(said, bands, new Map([['a', 'Flat roof with a stucco cornice']])).length, 1);
  assert.equal((said.designs[0] as any).type.roof.form, 'flat');
  const asked = make();
  assert.equal(flatRoofFromSky(asked, bands, 'sky').length, 1);
  // A dark slate band over the eaves keeps the attic.
  assert.equal(flatRoofFromSky(make(), [{pandId: 'a', sky: 0.2, leaf: 0, roof: SKY_ROOF.maxRoof + 0.1, read: 1}], 'sky').length, 0);
});

test('relative wall: the cast cancels; a design brighter and more orange than its neighbours in the render than in the photo moves', () => {
  // koninginneweg-5-13 souterrain round: d3 drawn #af7554 where the photo shows it as dark as d2.
  const pairs = [
    {pandId: '162397', design: 'd1', photo: [115, 105, 78], model: [133, 98, 81]},
    {pandId: '156316', design: 'd2', photo: [113, 106, 83], model: [137, 100, 83]},
    {pandId: '159961', design: 'd2', photo: [94, 90, 67], model: [118, 83, 66]},
    {pandId: '163144', design: 'd3', photo: [131, 117, 90], model: [175, 117, 84]},
    {pandId: '167359', design: 'd3', photo: [91, 84, 66], model: [175, 117, 84]},
  ];
  const out = relativeWalls(pairs);
  assert.deepEqual(out.map(o => o.design), ['d3']);
  assert.ok(out[0].off[0] < 0.8, `red scaled down: ${out[0].off}`);
  const moved = scaleBrick('#af7554', out[0].off);
  assert.ok(parseInt(moved.slice(1, 3), 16) < 0xaf);
  // Two plots of one design: nothing to stand against.
  assert.deepEqual(relativeWalls(pairs.filter(p => p.design === 'd3')), []);
});

import {settleEntrances, type FootReadPlot} from './entrance.ts';
import {whiteCornices} from './cornice.ts';

const foot = (n: number, o: Partial<FootReadPlot>): FootReadPlot => ({n, entrance: 'stoop', doorSillM: 1.5, doorHeadM: 4, base: 'brick', baseTopM: 1.5, firstRowSillM: 2.4, note: '', ...o});

test('entrance: one plot of a stoop design with its door in the base takes a street-door ground and its own base (156316)', () => {
  const fd = faceOf([typeDesign('d2', {bays: 3, storeys: 2, storeyHeights: [1.27, 3.8, 3.7]}, {main: {basement: 'stoop-and-windows', souterrain: true, doorBay: 2, stoop: {steps: 8}}})], [['156316', 'd2'], ['159961', 'd2']]);
  const out = settleEntrances(fd, new Map([['156316', foot(2, {entrance: 'low-stoop', doorSillM: 0.5, doorHeadM: 2.43, firstRowSillM: 2.65})], ['159961', foot(3, {entrance: 'unsure'})]]), new Map([['156316', 10.1], ['159961', 10.1]]));
  assert.deepEqual(out.map(o => o.mode), ['plot']);
  const t = (fd.designs[0] as any).type, p = (fd.plots[0] as any).placement;
  assert.deepEqual(t.grounds['street-door'], {basement: 'windows', souterrain: true, doorBay: null, basementDoor: 2});
  assert.equal(p.ground, 'street-door');
  assert.equal(p.overrides.storeyHeights.length, 3);
  assert.equal((fd.plots[1] as any).placement, undefined);
});

test('entrance: an own design entered at the street converts its drawn ground storey into a white base (162397)', () => {
  const own = {id: 'own-1', design: {fronts: [{id: 'front0', street: 's', basement: 'none', doorBay: 3, bays: 4, storeys: 3, storeyHeights: [2.6, 3.8, 3.7], windowHead: {kind: 'segmental', storeys: [1, 2]}, plinth: 'low'}], palette: {}, roof: {}}};
  const fd = faceOf([own], [['162397', 'own-1']]);
  const [s] = settleEntrances(fd, new Map([['162397', foot(1, {entrance: 'low-stoop', doorSillM: 0.5, doorHeadM: 2.83, base: 'white', firstRowSillM: 2.73})]]), new Map([['162397', 9.07]]));
  assert.equal(s.mode, 'design');
  const f = (fd.designs[0] as any).design.fronts[0];
  assert.equal(f.storeys, 2);
  assert.deepEqual([f.basement, f.souterrain, f.basementDoor, f.doorBay, f.plinth], ['windows', true, 3, null, undefined]);
  assert.deepEqual(f.windowHead.storeys, [0, 1]);
});

test('entrance: a tall door off a short stoop is read, not drawn (163144)', () => {
  const fd = faceOf([typeDesign('d3', {bays: 3, storeys: 3}, {main: {basement: 'stoop-and-windows', souterrain: true, doorBay: 2}})], [['163144', 'd3']]);
  const [s] = settleEntrances(fd, new Map([['163144', foot(4, {entrance: 'low-stoop', doorSillM: 0.65, doorHeadM: 3.4, firstRowSillM: 2.15})]]), new Map([['163144', 13.3]]));
  assert.equal(s.mode, 'read-not-drawn');
});

test('white cornice: the front read names it, the drawn cornice is dark: the front white is used; a light cornice stays', () => {
  const own = {id: 'o', design: {fronts: [{}], palette: {frame: '#ece9e0', cornice: '#8c806c'}, roof: {}}};
  const fd = faceOf([own], [['1', 'o']]);
  assert.equal(whiteCornices(fd, new Map([['1', 'White stucco cornice at ~9.9 m']])).length, 1);
  assert.equal((fd.designs[0] as any).design.palette.cornice, '#ece9e0');
  const fd2 = faceOf([{id: 'o', design: {fronts: [{}], palette: {frame: '#ece9e0', cornice: '#8c806c'}, roof: {}}}], [['1', 'o']]);
  assert.equal(whiteCornices(fd2, new Map([['1', 'Flat cornice/gutter at ~13.3 m']])).length, 0);
});
