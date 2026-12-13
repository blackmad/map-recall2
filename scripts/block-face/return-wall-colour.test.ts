// Return wall readings (return-wall-colour.ts, lane return-ground round 54b).
// node --import tsx --test scripts/block-face/return-wall-colour.test.ts
import assert from 'node:assert/strict';
import test from 'node:test';
import { anchorToFront, RETURN_WALL_PPM, RETURN_WALL_STREET_BAND_M, streetReading } from './return-wall-colour.ts';

test('streetReading: the wall pixels of the eye-level band only, with no tile or shadow selection', () => {
  // A 4 m wide, 12 m tall wall: dark brick to 8 m, light brick above (a panorama sees the upper wall lighter).
  const width = 4 * RETURN_WALL_PPM, height = 12 * RETURN_WALL_PPM, rgb = new Uint8Array(width * height * 3);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const m = (height - y) / RETURN_WALL_PPM, c = m > 8 ? [140, 110, 95] : [90, 70, 60], o = (y * width + x) * 3;
    rgb[o] = c[0]; rgb[o + 1] = c[1]; rgb[o + 2] = c[2];
  }
  assert.deepEqual(RETURN_WALL_STREET_BAND_M, [1, 8]);
  assert.equal(streetReading({rgb, width, height})?.colour, '#5a463c');
  assert.equal(streetReading({rgb, width, height}, [9, 11])?.colour, '#8c6e5f');
  assert.equal(streetReading({rgb: rgb.slice(0, width * 3 * 10), width, height: 10}), null, 'too few pixels');
});

test('anchorToFront: the return takes its stated front\'s exposure, keeping its own hue', () => {
  // Hudsonhof 085815: front stated #473a28 (strip), read #64584e in the return's panorama; the return reads #62504a.
  const a = anchorToFront('#62504a', '#64584e', '#473a28');
  const l = (h: string) => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  assert.ok(Math.abs(l(a) - l('#473a28') * l('#62504a') / l('#64584e')) < 3, `${a} at the front's level`);
  const [r, g, b] = [1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16));
  assert.ok(r > g && g > b, 'still red-brown');
  assert.equal(anchorToFront('#62504a', '#473a28', '#473a28'), '#62504a', 'same exposure: unchanged');
});
