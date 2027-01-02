import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { placementFor, type SignatureModelSpec } from './signaturePlacement.js';

const spec = (ownHeights?: boolean) => ({ id: 'x', groundAltitudeMetres: 0, facingOffsetDegrees: 0, surveyed: { anchor: [4.87, 52.36], northOffsetDegrees: 0, source: 't', ...(ownHeights ? { ownHeights } : {}) } }) as unknown as SignatureModelSpec;
/** Where y = 0 of the scene lands: the loaders move a model down by its lowest point first. */
const origin = (low: number, own?: boolean) => placementFor(spec(own), { min: [-5, low, -5], max: [5, 15, 5] }).altitudeMetres - low;

test('an area of houses stands at the same height whichever level of its houses was loaded first', () => {
  // Vondelstraat 166-186, lifts from 0.70 m: near meshes have a foot 1.3 m deep, far meshes have none. Loaded from afar, the houses sank 0.7 m.
  for (const low of [0.7 - 1.3, 0.7, 2.3]) assert.ok(Math.abs(origin(low, true)) < 1e-9, `lowest point ${low}`);
});
test('another surveyed model still comes down to the ground', () => {
  assert.equal(origin(0.7), -0.7);
  assert.equal(origin(-2.1), 0);
});
test('the building types ask for it', () => {
  assert.match(readFileSync('public/canal-drive/js/signature-landmarks-source.js', 'utf8'), /surveyed: \{ anchor, northOffsetDegrees: 0, ownHeights: true, source: 'Building types/);
});
