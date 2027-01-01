import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findFaults, formProblems, offCentre, sameName, type FrontForm } from './whatsNewFrontForms.ts';

const good: FrontForm = {
  id: 'house', building: true, x0: 20, x1: 40, upperX: [22, 38], windows: true, columnsGame: 3, columnsPhoto: 3, signGame: 'STACH', signPhoto: 'Stach food',
  goodsGame: 'sandwiches', usePhoto: 'sandwich shop', sameUse: 'yes', photoMatch: 'sure', photoCentred: 'yes', strips: [], odd: [],
};
const kinds = (f: Partial<FrontForm>): string[] => findFaults({ pic: 'p', fronts: [{ ...good, ...f }], objects: [] }).map(x => x.kind);

test('a front that agrees with its photo gives nothing', () => assert.deepEqual(kinds({}), []));

test('the house beside Duijn Horecamakelaars (26 Dec 2026): windows left, bare brick right', () => {
  const f = { x0: 71, x1: 84.6, upperX: [72.36, 79.7] as [number, number], photoMatch: 'maybe' as const, photoCentred: 'unseen' as const };
  assert.deepEqual(kinds(f), ['off centre']);
  assert.deepEqual(kinds({ ...f, photoCentred: 'no' }), [], 'really off centre in the street');
  assert.deepEqual(kinds({ ...f, columnsGame: 2, photoMatch: 'sure' }), ['off centre', 'window count']);
});

test('margins are not judged where the picture cuts the front, or when the reading is impossible', () => {
  assert.equal(offCentre({ x0: 0, x1: 20, upperX: [0, 12] }), null);
  assert.equal(offCentre({ x0: 80, x1: 100, upperX: [88, 100] }), null);
  assert.equal(offCentre({ x0: 54, x1: 62, upperX: [53, 59] }), null);
  assert.equal(offCentre({ x0: 20, x1: 40, upperX: [21, 38] }), null, 'one percent of the picture is a reading error');
});

test('the wall by the Atlas Maiorbrug: no windows, also when the photo misses it; not a stall or a sliver', () => {
  const f = { x0: 90, x1: 94, upperX: null, windows: false, photoMatch: 'none' as const };
  assert.deepEqual(kinds(f), ['blank wall']);
  assert.deepEqual(kinds({ ...f, building: false }), []);
  assert.deepEqual(kinds({ ...f, x1: 92 }), []);
  assert.deepEqual(kinds({ ...f, x0: 0, x1: 6 }), [], 'cut by the picture edge');
  assert.deepEqual(kinds({ ...f, x0: 0, x1: 15 }), ['blank wall'], 'the red wall beside the Zaandijkstraat school');
});

test('Fantasieland is a daycare: the right name does not excuse the toys, and is reported once', () => {
  assert.deepEqual(kinds({ signGame: 'FANTASIELAND', signPhoto: 'Fantasieland kindercentrum', sameUse: 'no' }), ['wrong use']);
  assert.deepEqual(kinds({ sameUse: 'no', photoMatch: 'none' }), [], 'no photo of it: nothing to compare');
});

test('names: a longer reading is the same name, an unreadable one says nothing', () => {
  assert.ok(sameName('CAFÉ LOS', 'Los'));
  assert.ok(sameName('DE KNAPPE KNIP', 'Kapsalon De Knappe Knip'));
  assert.ok(!sameName('SIX AND SONS', 'Pure Ink'));
  assert.deepEqual(kinds({ signGame: 'SIX AND SONS', signPhoto: 'Pure Ink' }), ['wrong name']);
  assert.deepEqual(kinds({ signGame: 'SIX AND SONS', signPhoto: 'unreadable' }), []);
  assert.deepEqual(kinds({ signGame: 'SIX AND SONS', signPhoto: '' }), []);
  assert.deepEqual(kinds({ signGame: 'CAFECITO', signPhoto: 'ITO (partial)' }), []);
});

test('strips and odd parts count unless the photo has them too', () => {
  assert.deepEqual(kinds({ strips: [{ what: 'orange brick', inPhoto: 'no' }], odd: [{ what: 'half circle', inPhoto: 'unseen' }] }), ['strip', 'broken or missing']);
  assert.deepEqual(kinds({ strips: [{ what: 'grey brick', inPhoto: 'yes' }] }), []);
  assert.deepEqual(findFaults({ pic: 'p', fronts: [], objects: ['leaf as wide as a house'] }).map(f => f.kind), ['object']);
});

test('the four places a reader has to look at count unless the photo has them too; older forms lack them', () => {
  assert.deepEqual(kinds({ details: [{ what: 'two red stripes run across the porch', inPhoto: 'no' }, { what: 'the gutter steps down at the joint', inPhoto: 'yes' }] }), ['detail']);
  assert.equal(formProblems([{ pic: 'p', fronts: [{ ...good, details: ['a black box'] }], objects: [] }]).length, 1);
});

test('a reader\'s mistakes are named, not judged', () => {
  assert.deepEqual(formProblems([{ pic: 'p', fronts: [good], objects: [] }]), []);
  const bad = formProblems([{ pic: 'p', fronts: [{ ...good, x1: 10, sameUse: 'perhaps', strips: [''] }], objects: [] }]);
  assert.equal(bad.length, 3);
  assert.equal(formProblems({}).length, 1);
});
