import assert from 'node:assert/strict';
import test from 'node:test';
import { paintedTexture, PixelRelease, releasesPixels } from './pixelRelease';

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

test('a painted sign goes once uploaded and is painted again after a lost context', () => {
  const release = new PixelRelease(true), THREE = { CanvasTexture: class { needsUpdate = false; onUpdate = null; constructor(public image: any) {} } };
  let painted = 0;
  const t = paintedTexture(THREE, release, () => { painted++; return { width: 64, height: 32, getContext: () => null }; });
  t.onUpdate(t);
  assert.equal(t.image.width, 0);
  release.restore();
  assert.deepEqual([painted, t.image.width, t.needsUpdate], [2, 64, true]);
  assert.equal(paintedTexture(THREE, release, () => null), null);
});

test('only touch screens let pictures go, and the switch keeps them', () => {
  const page = (coarse: boolean, search = '') => ({ location: { search }, matchMedia: () => ({ matches: coarse }) });
  assert.deepEqual([releasesPixels(page(true)), releasesPixels(page(false)), releasesPixels(page(true, '?texturePixels=1')), releasesPixels({})], [true, false, false, false]);
});
