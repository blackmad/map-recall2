import test from 'node:test';
import assert from 'node:assert/strict';
import { WHOLE_FRONT, closeGaps, unitCapM, wallMaxFor, wholeWall } from './wholeFront.ts';
import { maxFrontageM } from './shopExtent.ts';
import { glassNameFor } from './glassName.ts';

const cap = (t: string) => maxFrontageM(t);

test('one tenant fronts its whole wall: Captain Candy 9.6 m, Bershka 17.2 m (Kalverstraat)', () => {
  assert.deepEqual(wholeWall(9.6, 2.8, 9.3, cap('nuts'), []), [0.3, 9.6 - 0.3]);
  // Captain Candy's own register points, 10 m back in the building, are no second shop.
  assert.ok(wholeWall(9.6, 2.8, 9.3, cap('nuts'), [{ s: 1, off: 10 }]));
  assert.deepEqual(wholeWall(17.2, 0.3, 9.3, cap('boutique'), [{ s: 4, off: 1 }]), [0.3, 17.2 - 0.3]);
  assert.equal(wholeWall(18.5, 0.3, 9.3, cap('boutique'), [], 9.1), null, 'a shop of 64 m2 does not fill 18.5 m (note 0e9cbce2)');
});

test("a block's wall keeps the trade's cap (GSM West f3fd3d12, HEMA 228f57ec)", () => {
  assert.equal(wholeWall(22, 5, 11.5, cap('phone'), []), null);
  assert.equal(wholeWall(40, 5, 21, cap('hema'), []), null);
  assert.equal(unitCapM(30, cap('phone')), cap('phone'));
  assert.ok(wallMaxFor(cap('phone')) < wallMaxFor(cap('boutique')) && wallMaxFor(cap('boutique')) < wallMaxFor(cap('ah')));
});

test('another registered business past the front keeps its part of the wall', () => {
  assert.equal(wholeWall(17, 0.3, 9.3, cap('boutique'), [{ s: 14, off: 2 }]), null);
  assert.ok(wholeWall(17, 0.3, 9.3, cap('boutique'), [{ s: 14, off: WHOLE_FRONT.onWallM + 1 }]), 'off the wall');
});

test('several shops on a wall meet: half a gap each, the whole of a small one at the end', () => {
  assert.deepEqual(closeGaps(20, 0.3, 8, [[10, 19.7]]), [0.3, 9]);
  assert.deepEqual(closeGaps(20, 10, 18, [[0.3, 8]]), [9, 19.7]);
  assert.deepEqual(closeGaps(30, 0.3, 8, [[16, 24]]), [0.3, 8], 'a gap wide enough for a shop stays');
});

test('a wide front keeps its name on its board, never an empty board with letters on one pane (Captain Candy)', () => {
  const seeds = Array.from({ length: 60 }, (_, i) => `NL.IMBAG.Pand.${i}`);
  assert.ok(seeds.some(s => glassNameFor('coffeeBar', s, { word: 'DE KOFFIE', spanM: 6 }, true)));
  assert.ok(!seeds.some(s => glassNameFor('coffeeBar', s, { word: 'DE KOFFIE', spanM: cap('coffeeBar') + 1 }, true)));
});
