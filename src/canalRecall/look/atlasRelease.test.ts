// node --import tsx --test src/canalRecall/look/atlasRelease.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

// A context that draws nothing and reads back blank pixels: what counts here is which canvases are still held.
const context = (): unknown => new Proxy({ getImageData: (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }) }, {
  get: (o: Record<string, unknown>, k: string) => k in o ? o[k] : () => context(), set: () => true,
});
const canvases: { width: number; height: number }[] = [];
Object.assign(globalThis, {
  document: { baseURI: 'https://x/ride', createElement: () => { const c = { width: 300, height: 150, getContext: context }; canvases.push(c); return c; } },
  Image: class { src = ''; async decode() { throw new Error('no picture'); } },
  ImageData: class { data: Uint8ClampedArray; constructor(data: Uint8ClampedArray) { this.data = data; } },
});

test('painting the wall pictures never holds more than a few of them', async () => {
  const { paintLookArrays } = await import('./paintLookAtlas.js');
  let most = 0, open = 0, closed = 0;
  const drawable = async () => {
    most = Math.max(most, canvases.filter(c => c.width * c.height > 128 * 128).length);
    open++;
    return { close: () => { closed++; } } as unknown as ImageBitmap;
  };
  await paintLookArrays('photo', 128, { drawable, sliceMs: Infinity });
  assert.ok(open > 300, `${open} pictures drawn`);
  assert.ok(most <= 6, `${most} held at once`);
  assert.ok(closed > 300, `${closed} given back`);
});
