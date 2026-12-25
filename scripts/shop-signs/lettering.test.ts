import assert from 'node:assert/strict';
import test from 'node:test';
import {barsThrough, boardHidden, hiddenAnywhere, signsOf, twiceNamed, type BayRect, type Tri, type V3} from './lettering';

/** An upright rectangle facing +z, `out` m before the wall. */
const plate = (x0: number, x1: number, y0: number, y1: number, out: number): Tri[] => {
  const p = (x: number, y: number): V3 => [x, y, out];
  return [[p(x0, y0), p(x1, y0), p(x1, y1)], [p(x0, y0), p(x1, y1), p(x0, y1)]];
};
/** Eight letters from `x`, `h` high, `y` over the ground. */
const word = (x: number, y: number, h: number, out: number) => Array.from({length: 8}, (_, k) => plate(x + k * 0.25, x + k * 0.25 + 0.2, y, y + h, out)).flat();
const bay: BayRect = {a: [0, 0], b: [4, 0], y0: 0, y1: 3.2, lettersItself: true};

test('letters next to each other are one name, an upper line another', () => {
  const s = signsOf([...word(1, 3, 0.3, 0.1), ...word(1, 5, 0.3, 0.1)]);
  assert.equal(s.length, 2);
  assert.ok(Math.abs(s[0].wide - 1.95) < 1e-6 && Math.abs(s[0].high - 0.3) < 1e-6);
});
test('a name behind a plate is hidden, before it is not', () => {
  const [s] = signsOf(word(1, 3, 0.3, 0.1));
  assert.equal(hiddenAnywhere(s, plate(0, 4, 2.5, 4, 0.5)), 1);
  assert.equal(hiddenAnywhere(s, plate(0, 4, 2.5, 4, 0.05)), 0);
});
test('window bars cut a name on the glass, not one that hangs before them or fits its pane', () => {
  const on = signsOf(word(1, 2.3, 0.3, 0.02))[0], before = signsOf(word(1, 2.3, 0.3, 0.12))[0];
  assert.equal(barsThrough(on, [bay]), 2); // the middle upright and the crossbar
  assert.equal(barsThrough(before, [bay]), 0);
  assert.equal(barsThrough(on, [{...bay, glass: {paneM: 4, headM: 2.1}}]), 0);
});
test('a canopy over the street hides the live name board behind it', () => {
  assert.ok(boardHidden(bay, plate(-1, 5, 2.4, 3.6, 1)) > 0.9);
  assert.equal(boardHidden(bay, []), 0);
});
test('the model and the live shop may not both letter one shop', () => {
  const [s] = signsOf(word(1, 3.3, 0.3, 0.1));
  assert.ok(twiceNamed(s, [bay]));
  assert.ok(!twiceNamed(s, [{...bay, lettersItself: false}]));
});
