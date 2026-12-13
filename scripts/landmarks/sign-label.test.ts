import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSignLabelGeometry, getSignFontAtlas } from './sign-label.ts';

test('sign-label atlas builds compact white-on-transparent PNG', async () => {
  const atlas = await getSignFontAtlas();
  assert.ok(atlas.png.length > 500 && atlas.png.length < 30_000, `unexpected atlas size: ${atlas.png.length}`);
  assert.equal(atlas.png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  assert.ok(atlas.metrics.has('A'));
  assert.ok(atlas.metrics.has('9'));
  assert.ok(atlas.metrics.has('é'));
});

test('buildSignLabelGeometry emits 2 triangles per glyph and respects maxWidth', async () => {
  const atlas = await getSignFontAtlas();
  const geo = buildSignLabelGeometry(atlas, 'CONCERT GEBOUW', 0, 10, 5, 0.15);
  assert.ok(geo);
  // 13 non-space characters -> 13 * 6 = 78 vertices
  assert.equal(geo.getAttribute('position').count, 78);
  assert.equal(geo.getAttribute('normal').count, 78);
  assert.equal(geo.getAttribute('uv').count, 78);

  const clamped = buildSignLabelGeometry(atlas, 'AMSTERDAM SLOTERDIJK', 0, 10, 5, 0.2, 4.0);
  assert.ok(clamped);
  clamped.computeBoundingBox();
  const width = clamped.boundingBox!.max.x - clamped.boundingBox!.min.x;
  assert.ok(width <= 4.3, `expected clamped width near <= 4.0, got ${width}`);
});
