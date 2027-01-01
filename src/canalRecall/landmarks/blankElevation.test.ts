import assert from 'node:assert/strict';
import {test} from 'node:test';
import {blankPatches, CLASS_CODE, surfaceClass, type ElevationSoup} from './blankElevation.ts';

/** An upright rectangle facing north (-z), x0..x1 wide, y0..y1 high, standing at z. */
type Rect = [x0: number, x1: number, y0: number, y1: number, z: number, cls: keyof typeof CLASS_CODE];
function soup(rects: Rect[]): ElevationSoup {
  const positions: number[] = [], cls: number[] = [];
  for (const [x0, x1, y0, y1, z, c] of rects) {
    positions.push(x0, y0, z, x0, y1, z, x1, y1, z, x0, y0, z, x1, y1, z, x1, y0, z);
    cls.push(CLASS_CODE[c], CLASS_CODE[c]);
  }
  return {positions: Float32Array.from(positions), indices: Uint32Array.from({length: positions.length / 3}, (_, i) => i), triClass: Uint8Array.from(cls)};
}
const windows: Rect[] = [0, 1, 2, 3, 4, 5].flatMap(i => [1, 4.5, 8].map(y => [i * 3.2 + 0.8, i * 3.2 + 2.2, y, y + 2, -0.05, 'opening'] as Rect));

test('a plain wall is one patch of its own size', () => {
  const [p] = blankPatches(soup([[0, 20, 0, 12, 0, 'wall']]));
  assert.ok(p && p.areaM2 > 200, `area ${p?.areaM2}`);
  assert.ok(Math.abs(p.bearingDeg) < 2 || Math.abs(p.bearingDeg - 360) < 2, `faces ${p.bearingDeg}`);
});

test('the same wall with windows in it has none', () => assert.deepEqual(blankPatches(soup([[0, 20, 0, 12, 0, 'wall'], ...windows]), [0]), []));

// The Dam side of the Nieuwe Kerk: buttresses cut the wall into strips under the size the per-plane check looks at.
test('buttresses do not break a plain wall up', () => {
  const buttresses = [3, 8, 13, 18].map(x => [x, x + 1, 0, 12, -0.8, 'wall'] as Rect);
  const [p] = blankPatches(soup([[0, 22, 0, 12, 0, 'wall'], ...buttresses]));
  assert.ok(p && p.areaM2 > 200, `area ${p?.areaM2}`);
});

test('windows the shader paints and glass count as openings, brick does not', () => {
  assert.equal(surfaceClass({name: 'brick', slot: 'wall', windowGrid: true}), 'opening');
  assert.equal(surfaceClass({name: 'glass', slot: 'glass'}), 'opening');
  assert.equal(surfaceClass({name: 'leafpaint-40413f', slot: 'paint'}), 'opening'); // the panels of a door
  assert.equal(surfaceClass({name: 'brick', slot: 'wall'}), 'wall');
});
