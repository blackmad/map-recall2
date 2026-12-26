// node --import tsx --test src/canalRecall/game/vehicleGlyph.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { drawVehicleGlyph, GLYPH_LENGTH, glyphLengthPx, glyphTransform, type Affine, type VehicleGlyphKind } from './vehicleGlyph.ts';

const put = (m: Affine, x: number, y: number) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]].map(v => Math.round(v * 1000) / 1000);
const nose = GLYPH_LENGTH / 2;

test('seen straight from above the glyph is only turned, at its asked length', () => {
  // Heading up the screen: ahead is -y, the rider's right is +x.
  const m = glyphTransform({ x: 100, y: 200 }, { x: 100, y: 190 }, { x: 110, y: 200 }, 40);
  assert.deepEqual(put(m, nose, 0), [100, 180]);
  assert.deepEqual(put(m, 0, nose), [120, 200]);
});

test('in a tilted view it is foreshortened along the street, not across it', () => {
  const m = glyphTransform({ x: 0, y: 0 }, { x: 0, y: -6 }, { x: 10, y: 0 }, 40);
  assert.deepEqual(put(m, nose, 0), [0, -12]);
  assert.deepEqual(put(m, 0, nose), [20, 0]);
});

test('a projection that collapses still gives a finite transform', () => {
  const at = { x: 5, y: 6 };
  assert.deepEqual(glyphTransform(at, at, at, 50), [0.5, 0, 0, 0.5, 5, 6]);
  assert.ok(glyphTransform(at, { x: NaN, y: 0 }, at, 50).every(Number.isFinite));
});

test('the bike never gets too small to read, nor fills a street', () => {
  for (const zoom of [0.05, 0.2, 0.65, 1, 3]) {
    assert.ok(glyphLengthPx('bike', zoom, false) >= 50 && glyphLengthPx('bike', zoom, false) <= 78);
    assert.ok(glyphLengthPx('bike', zoom, true) >= 56 && glyphLengthPx('bike', zoom, true) <= 80);
  }
});

test('every vehicle draws, and leaves the canvas state as it found it', () => {
  for (const kind of ['bike', 'boat', 'ferry', 'transit'] as VehicleGlyphKind[]) {
    let depth = 0, painted = 0;
    const ctx = new Proxy({} as Record<string, unknown>, {
      get: (_, key) => key === 'save' ? () => { depth++; } : key === 'restore' ? () => { depth--; } : key === 'fill' || key === 'stroke' ? () => { painted++; } : () => undefined,
      set: () => true,
    });
    drawVehicleGlyph(ctx as unknown as CanvasRenderingContext2D, kind, [1, 0, 0, 1, 0, 0]);
    assert.equal(depth, 0, kind);
    assert.ok(painted > 6, kind);
  }
});
