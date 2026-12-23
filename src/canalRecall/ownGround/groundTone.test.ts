// The ground's colours under the livelier light. node --import tsx --test <this file>
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { flatLayerTones, toneRgb } from '../overviewTiles/layerColours.js';
import { farColours } from './farRing.js';
import { drawnTone, keepsLift, litTone } from './groundLight.js';
import { groundPalette, luma709, roadLookTones } from './groundLook.js';

const palette = groundPalette('bright'), BRIGHT = '?light=bright', off = (a: readonly number[], b: readonly number[]) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));

test('level sunlit ground draws its own colour under every light (Uitdammerdijk, 2026-12-23: salmon path, white paving, lime grass)', () => {
  const pavement = roadLookTones(palette.street, 'B').pavement;
  assert.ok(luma709(drawnTone(pavement, BRIGHT)) > 220, 'uncorrected, the Bright light takes paving to near white');
  for (const light of [BRIGHT, '?light=soft']) for (const [layer, tone] of [...Object.entries(flatLayerTones(palette)), ['road look paving', pavement] as const]) {
    if (keepsLift(layer) || tone === 'vertex' || !tone) continue;
    const c = toneRgb(tone as string | readonly number[]);
    assert.ok(off(drawnTone(litTone(c, light), light), c) < 1.5, `${layer} ${c} draws ${drawnTone(litTone(c, light), light).map(Math.round)}`);
  }
});

test('what keeps the lift is a road, its marks, rails or water, and stays under the sunlit asphalt of the aerial photo (luma 156 to 175)', () => {
  const road = roadLookTones(palette.street, 'B');
  for (const c of [road.asphalt, road.klinker]) assert.ok(luma709(drawnTone(c, BRIGHT)) < 156);
  for (const layer of ['paving', 'land', 'square', 'cycle', 'lawn', 'park', 'garden', 'kerb', 'gravel', 'brick', 'bare', 'turf']) assert.ok(!keepsLift(layer), layer);
});

test('the far ground takes the same correction, and none without a tone curve', () => {
  const plain = farColours(palette, 'B'), lit = farColours(palette, 'B', 'bright');
  for (const k of ['land', 'park', 'wood', 'cycle'] as const) {
    assert.ok(luma709(lit[k]) < luma709(plain[k]) * 0.95, k);
    assert.ok(off(drawnTone(lit[k].map(v => v * 255), BRIGHT), plain[k].map(v => v * 255)) < 1.5, k);
  }
  assert.deepEqual([lit.asphalt, lit.klinker, lit.water], [plain.asphalt, plain.klinker, plain.water]);
  assert.deepEqual(litTone([200, 195, 186], '?light=today'), [200, 195, 186]);
});
