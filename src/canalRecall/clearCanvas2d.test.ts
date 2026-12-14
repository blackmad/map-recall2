import test from 'node:test';
import assert from 'node:assert/strict';
import { clearCanvas2d, isWebKitBrowser, type Canvas2dClearTarget } from './clearCanvas2d.ts';

test('isWebKitBrowser detects iPadOS, iOS, and Safari without matching desktop Chrome or Firefox', () => {
  assert.equal(isWebKitBrowser({
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15',
    maxTouchPoints: 5,
  }), true);
  assert.equal(isWebKitBrowser({
    userAgent: 'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
    maxTouchPoints: 5,
  }), true);
  assert.equal(isWebKitBrowser({
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15',
    maxTouchPoints: 0,
  }), true);
  assert.equal(isWebKitBrowser({
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    maxTouchPoints: 0,
  }), false);
  assert.equal(isWebKitBrowser({
    userAgent: 'Mozilla/5.0 (X11; Linux x86_64; rv:132.0) Gecko/20100101 Firefox/132.0',
    maxTouchPoints: 0,
  }), false);
  assert.equal(isWebKitBrowser(undefined), false);
});

test('clearCanvas2d resets leaked state, clears pixel bounds, flushes WebKit tiles with copy, and restores scale', () => {
  const ops: string[] = [];
  const ctx: Canvas2dClearTarget = {
    globalAlpha: 0.35,
    globalCompositeOperation: 'multiply',
    shadowColor: 'rgba(0,0,0,0.4)',
    shadowBlur: 6,
    fillStyle: '#fff',
    setTransform(a, b, c, d, e, f) { ops.push(`setTransform(${a},${b},${c},${d},${e},${f})`); },
    clearRect(x, y, w, h) { ops.push(`clearRect(${x},${y},${w},${h})@${this.globalCompositeOperation}:${this.globalAlpha}`); },
    fillRect(x, y, w, h) { ops.push(`fillRect(${x},${y},${w},${h})@${this.globalCompositeOperation}:${String(this.fillStyle)}`); },
  };

  clearCanvas2d(ctx, 2360, 1640, 2, true);

  assert.deepEqual(ops, [
    'setTransform(1,0,0,1,0,0)',
    'clearRect(0,0,2360,1640)@source-over:1',
    'fillRect(0,0,2360,1640)@copy:rgba(0, 0, 0, 0)',
    'setTransform(2,0,0,2,0,0)',
  ]);
  assert.equal(ctx.globalAlpha, 1);
  assert.equal(ctx.globalCompositeOperation, 'source-over');
  assert.equal(ctx.shadowColor, 'transparent');
  assert.equal(ctx.shadowBlur, 0);
});

test('clearCanvas2d skips the copy fillRect when forceCopyClear is false', () => {
  const ops: string[] = [];
  const ctx: Canvas2dClearTarget = {
    globalAlpha: 1,
    globalCompositeOperation: 'source-over',
    shadowColor: 'transparent',
    shadowBlur: 0,
    fillStyle: '#000',
    setTransform(a, b, c, d, e, f) { ops.push(`setTransform(${a},${b},${c},${d},${e},${f})`); },
    clearRect(x, y, w, h) { ops.push(`clearRect(${x},${y},${w},${h})`); },
    fillRect(x, y, w, h) { ops.push(`fillRect(${x},${y},${w},${h})`); },
  };

  clearCanvas2d(ctx, 1280, 720, 1, false);

  assert.deepEqual(ops, [
    'setTransform(1,0,0,1,0,0)',
    'clearRect(0,0,1280,720)',
  ]);
});
