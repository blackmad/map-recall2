import assert from 'node:assert/strict';
import test from 'node:test';
import { PixelRelease } from './pixelRelease';

const texture = (image: any) => ({ image, needsUpdate: false, onUpdate: null as ((t: any) => void) | null });

test('pixels go after an upload and come back after a lost context', () => {
  const release = new PixelRelease(true), t = texture({ data: new Uint8Array(16) as Uint8Array | null, width: 2, height: 2 });
  release.after(t, x => { x.image = { data: new Uint8Array(16).fill(7), width: 2, height: 2 }; x.needsUpdate = true; });
  assert.equal(t.image.data.length, 16, 'kept until the upload');
  t.onUpdate!(t);
  assert.deepEqual(t.image, { data: null, width: 2, height: 2 });
  release.restore();
  assert.equal((t.image.data as Uint8Array | null)?.[0], 7);
  assert.equal(t.needsUpdate, true);
  t.onUpdate!(t);
  assert.equal(t.image.data, null, 'and go again');
});

test('a canvas shrinks, and off nothing changes', () => {
  const canvas = { width: 256, height: 256, getContext: () => null }, t = new PixelRelease(true).once(texture(canvas));
  t.onUpdate!(t);
  assert.deepEqual([canvas.width, canvas.height], [0, 0]);
  const kept = new PixelRelease(false).after(texture(canvas), () => assert.fail('never made again'));
  assert.equal(kept.onUpdate, null);
});
