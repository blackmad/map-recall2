// Lane r25-d-shop-hosting-20261129: BAG units as the address authority (bagUnits.ts). The fixture is Jan Pieter
// Heijestraat's units as data/retail-ground/bag-units.json holds them (PDOK BAG, in use), and each case is one of the
// street's join failures, pinned as a named regression.
//   node --import tsx --test src/canalRecall/bagUnits.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addressVerdict, indexUnits, parseAddress, streetKey, unitsAt, unitsOf, type BagUnitsExtract } from './bagUnits.js';

const P = (n: string) => `0363100012${n}`;
const W = 0, S = 1, B = 2; // woon, winkel, bijeenkomst
const JPH: Array<[number, string, string, number, number, string]> = [
  [96, '', '1', W, 43, P('236700')], [96, '', 'H', S, 55, P('236700')], [98, '', '1', W, 43, P('236700')], [98, '', 'H', B, 61, P('236700')],
  [112, '', '1', W, 48, P('160253')], [112, '', '2', W, 42, P('160253')],
  [124, '', '1', W, 44, P('165487')], [124, '', 'H', S, 59, P('165487')],
  [131, '', '1', W, 43, P('156754')], [131, '', 'H', S, 65, P('156754')],
  [131, 'A', '1', W, 43, P('166256')], [131, 'A', 'H', S, 51, P('166256')],
  [131, 'B', '1', W, 34, P('166730')], [131, 'B', 'H', S, 84, P('166730')],
  [132, '', '1', W, 50, P('236166')],
  [142, '', '1', W, 50, P('236184')], [142, '', 'H', S, 829, ['163879', '236166', '236184', '236322', '236965', '237087', '237154'].map(P).join(',')],
  [150, '', '1', W, 51, P('164915')], [150, '', 'H', S, 211, P('164915')],
  [152, '', '1', W, 45, P('164223')], [152, '', 'H', S, 170, P('164223')],
  [154, '', '1', W, 93, P('236639')], [156, '', '1', W, 90, P('159965')], [158, '', '1', W, 51, P('159905')],
  [160, '', '1', W, 70, P('114626')], [160, 'H', '', S, 304, P('114626')],
  [170, '', '1', W, 53, P('158033')], [170, '', 'H', B, 167, P('158033')],
  [172, '', '1', W, 54, P('158034')], [172, '', '2', W, 54, P('158034')],
  [190, '', '1', W, 55, P('237073')], [190, '', 'H', B, 151, P('237073')],
];
const extract: BagUnitsExtract = { version: 1, source: 'test', streets: ['Jan Pieter Heijestraat'], uses: ['woonfunctie', 'winkelfunctie', 'bijeenkomstfunctie'],
  units: JPH.map(([nr, letter, add, use, m2, pands], i) => [0, nr, letter, add, use, m2, 4.86 + i * 1e-5, 52.36, pands]) };
const idx = indexUnits(unitsOf(extract));
const ST = 'Jan Pieter Heijestraat';

test('parseAddress: numbers, letters, toevoegingen, ranges and lists', () => {
  assert.deepEqual(parseAddress('88'), { nrs: [88], letter: '', add: '' });
  assert.deepEqual(parseAddress('54B-H'), { nrs: [54], letter: 'B', add: 'H' });
  assert.deepEqual(parseAddress('172-H'), { nrs: [172], letter: '', add: 'H' });
  assert.deepEqual(parseAddress('154-160'), { nrs: [154, 156, 158, 160], letter: '', add: '' });
  assert.deepEqual(parseAddress('29-33')?.nrs, [29, 31, 33]);
  assert.deepEqual(parseAddress('15-H;17-H'), { nrs: [15, 17], letter: '', add: 'H' });
  assert.equal(parseAddress('2-40')?.nrs.length, 1, 'a run over RANGE_MAX is not a range');
  assert.equal(parseAddress(undefined), null);
  assert.equal(parseAddress('bij de brug'), null);
});

test('streetKey folds Eerste/1e and punctuation', () => {
  assert.equal(streetKey('Eerste Constantijn Huygensstraat'), streetKey('1e Constantijn Huygensstraat'));
  assert.equal(streetKey("Jan Pieter Heijestraat"), 'janpieterheijestraat');
});

test('unitsAt: a stated letter must match; a bare number takes every letter; "98 H" is the toevoeging', () => {
  assert.deepEqual(unitsAt(ST, '131A', idx).map(u => u.pands[0]), [P('166256'), P('166256')]);
  assert.deepEqual(new Set(unitsAt(ST, '131', idx).map(u => u.pands[0])), new Set([P('156754'), P('166256'), P('166730')]));
  const h = unitsAt(ST, '98 H', idx);
  assert.equal(h.length, 1); assert.equal(h[0].use, 'bijeenkomstfunctie');
  assert.equal(unitsAt(ST, '131', idx)[0].use, 'winkelfunctie', 'shop units sort first');
  assert.deepEqual(unitsAt('Nergensstraat', '1', idx), []);
});

test('JPH regression: Arzu "112" names only rear flats, so the butcher stays on its geometric host 124-H', () => {
  assert.deepEqual(addressVerdict(ST, '112', P('165487'), idx), { kind: 'none' });
});

test('JPH regression: Warung Celebes "131" keeps 131A (its point), Tony Hairstyling keeps 131-H', () => {
  assert.equal(addressVerdict(ST, '131', P('166256'), idx).kind, 'keep');
  assert.equal(addressVerdict(ST, '131', P('156754'), idx).kind, 'keep');
  // Round 7 took the biggest letter (131B); a bare number with no host goes to the letterless unit.
  const v = addressVerdict(ST, '131', null, idx);
  assert.equal(v.kind, 'move'); assert.equal(v.kind === 'move' && v.pand, P('156754'));
});

test('JPH regression: Wiel tot Wiel "154-160" keeps its host and names all four houses', () => {
  const v = addressVerdict(ST, '154-160', P('159905'), idx);
  assert.equal(v.kind, 'keep');
  assert.deepEqual(new Set(unitsAt(ST, '154-160', idx).flatMap(u => u.pands)), new Set(['236639', '159965', '159905', '114626'].map(P)));
  // From the flats' pand (round 7's host) it still keeps: the run is the business's.
  assert.equal(addressVerdict(ST, '154-160', P('236639'), idx).kind, 'keep');
});

test('JPH regression: Night Kitchen "172-H" (flats only) keeps 172; its licence 170-H is a bijeenkomst unit', () => {
  assert.deepEqual(addressVerdict(ST, '172-H', P('158034'), idx), { kind: 'keep', pands: [P('158034')] });
  assert.equal(addressVerdict(ST, '170-H', P('158034'), idx).kind, 'move');
});

test('JPH regression: Abyssinia "190" moves from the Overtoom corner pand to 190-H', () => {
  const v = addressVerdict(ST, '190', P('149625'), idx);
  assert.equal(v.kind, 'move'); assert.equal(v.kind === 'move' && v.pand, P('237073'));
});

test('JPH regression: Body & Beauty is one building (150), Electro-Walst is 152', () => {
  assert.deepEqual(addressVerdict(ST, '150', P('164915'), idx), { kind: 'keep', pands: [P('164915')] });
  const v = addressVerdict(ST, '152', P('236639'), idx);
  assert.equal(v.kind, 'move'); assert.equal(v.kind === 'move' && v.pand, P('164223'));
});

test('JPH regression: the Albert Heijn unit 142-H lists seven panden', () => {
  const v = addressVerdict(ST, '142-H', P('236184'), idx);
  assert.equal(v.kind, 'keep'); assert.equal(v.kind === 'keep' && v.pands.length, 7);
});

test('JPH regression: My Broodje 98-H and MyCorner 96-H share pand 236700 (one front per pand: unfixed)', () => {
  assert.equal(addressVerdict(ST, '98 H', P('236700'), idx).kind, 'keep');
  assert.equal(addressVerdict(ST, '96-H', P('236700'), idx).kind, 'keep');
});
