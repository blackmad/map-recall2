import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';

// The page module takes three.js and the catalogue from the window.
(globalThis as any).window ??= globalThis;
(globalThis as any).CanalRecallThree ??= { THREE };
(globalThis as any).CanalRecallSignatureLandmarks ??= await import('./browser.ts');
// @ts-expect-error the legacy page module has no types
const { SignatureLandmarks } = await import('../../../public/canal-drive/js/signature-landmarks-source.js');

const model = (id: string) => ({ spec: { id }, units: 2, groundBase: 0, placement: { anchor: [5, 52] }, transform: new THREE.Matrix4(), holder: { matrix: new THREE.Matrix4(), matrixWorldNeedsUpdate: false } });
/** The layer's own methods on the few fields they read. */
const layer = (heights: Record<string, number | undefined>, asked: string[]) => {
  const l = Object.create(SignatureLandmarks.prototype);
  return Object.assign(l, { _entries: Object.keys(heights).map(model), map: { triggerRepaint() {} }, _groundBase: (_at: unknown, _half: number, id: string) => { asked.push(id); return heights[id]; } });
};

test('a model that was here before its ground stands on it as soon as the height is known (Driemond fire station, 25 Dec 2026)', () => {
  const asked: string[] = [], heights: Record<string, number | undefined> = { 'fire-station-driemond': undefined, 'the-curve': -1 }, l = layer(heights, asked);
  l.refreshGroundBases();
  const [station, curve] = l._entries;
  assert.deepEqual([station.groundBase, curve.groundBase], [0, -1]);
  assert.equal(l.standArrived(), 0, 'its ground is not here yet');
  heights['fire-station-driemond'] = -2.56; asked.length = 0;
  assert.equal(l.standArrived(), 1);
  assert.deepEqual(asked, ['fire-station-driemond'], 'a model that stands is not measured again');
  assert.equal(station.groundBase, -2.56); assert.equal(station.holder.matrix.elements[14], -5.12);
  asked.length = 0; assert.equal(l.standArrived(), 0); assert.deepEqual(asked, []);
});
