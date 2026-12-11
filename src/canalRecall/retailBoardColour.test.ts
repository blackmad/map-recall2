import test from 'node:test';
import assert from 'node:assert/strict';
import { SIGN_BLACK, SIGN_WHITE, correctRead, decideBoard, deltaE, hexToRgb, rgbToHex, snapToPalette, whiteGains } from './retailBoardColour.ts';

test('white balance: a shaded blue-grey white board comes back white; a dim or coloured reference is refused', () => {
  // vanHaren Nieuwendijk: the board read #cdd1b8 beside a cornice reading #dee9d3.
  const c = correctRead({ raw: hexToRgb('#cdd1b8'), ref: hexToRgb('#dee9d3') }, [SIGN_WHITE, SIGN_BLACK]);
  assert.ok(c.balanced);
  assert.equal(c.snapped?.hex, SIGN_WHITE);
  assert.equal(whiteGains(hexToRgb('#606468')), null, 'too dim to be a white');
  assert.equal(whiteGains(hexToRgb('#c08040')), null, 'a colour, not a cast');
});

test('palette snap: within tolerance to the logo colour, else the corrected colour stands (a grey board stays grey)', () => {
  assert.equal(snapToPalette(hexToRgb('#4a5a8d'), ['#034694', SIGN_WHITE, SIGN_BLACK])?.hex, '#034694');
  assert.equal(snapToPalette(hexToRgb('#7a7d80'), ['#034694', SIGN_WHITE, SIGN_BLACK]), null);
  assert.ok(deltaE(hexToRgb('#ffffff'), hexToRgb('#ffffff')) < 1e-9);
});

test('decideBoard: the majority snap wins, else the median of balanced reads', () => {
  const white = correctRead({ raw: hexToRgb('#e0e0e0') }, [SIGN_WHITE]), grey = correctRead({ raw: hexToRgb('#707070') }, [SIGN_WHITE]);
  assert.deepEqual(decideBoard([white, white, grey]), { hex: SIGN_WHITE, how: 'snap' });
  assert.equal(decideBoard([grey]).how, 'median');
  assert.equal(rgbToHex([300, -4, 16]), '#ff0010');
});
