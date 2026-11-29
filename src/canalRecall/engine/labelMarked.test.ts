// The own engine's label layer leaves out a map POI a Free Ride marker names (lane r25-j; feedback 3d41abb5
// Sexmuseum on Damrak, a06617a3 The Movies on the Haarlemmerdijk, 2026-11-29: the marker pill and the canvas label
// were both drawn). Pure placement with a fake canvas, as labelLayerPolicy.test.ts.
import test from 'node:test';
import assert from 'node:assert/strict';
import { LabelLayer } from './overlays/labelLayer';
import type { LabelContext } from '../ownMap/labelPolicy';
import type { CameraFrame } from '../ownMap/mapCamera';
import { toLocal } from '../ownMap/frame';

function fakeContainer(): HTMLElement {
  const ctx = new Proxy({ measureText: (t: string) => ({ width: t.length * 6 }) } as Record<string, unknown>, {
    get: (o, k) => (k in o ? o[k as string] : () => undefined), set: () => true,
  });
  const el = () => ({ style: {} as Record<string, string>, className: '', width: 0, height: 0, appendChild() {}, getContext: () => ctx });
  return { ownerDocument: { createElement: el }, appendChild() {} } as unknown as HTMLElement;
}

const MOVIES: [number, number] = [4.8846118, 52.384009];
const centre = toLocal(MOVIES[0], MOVIES[1]);
const frame = { viewport: { width: 800, height: 600 }, distance: 500 } as unknown as CameraFrame;
const project = (p: readonly number[]) => ({ x: 400 + (p[0] - centre[0]), y: 300 - (p[1] - centre[1]), depth: 100 });
const view: [number, number, number, number] = [centre[0] - 400, centre[1] - 300, centre[0] + 400, centre[1] + 300];
const policy = { isLabelled: () => true, hiddenName: '', spoilerIndex: null, quizQuiet: false, revision: 'r' } as unknown as LabelContext;

test('Haarlemmerdijk 161: The Movies is drawn by the engine until a Free Ride marker names it, and again after', () => {
  const layer = new LabelLayer(fakeContainer(), () => policy, { lazyPolicy: true, fade: false });
  layer.setPois([
    { id: 'extract_landmarks_1215417346', text: 'The Movies', kind: 'poi', priority: 5269, lngLat: MOVIES, minZoom: 15 },
    { id: "own:Café 't Blauwhooft:4.88889", text: "Café 't Blauwhooft", kind: 'poi', priority: 100, lngLat: [4.8850, 52.3838], minZoom: 15 },
  ]);
  const names = () => layer.placed.map(l => l.text).sort();
  layer.draw(frame, view, 17, 1, project);
  assert.deepEqual(names(), ["Café 't Blauwhooft", 'The Movies']);
  layer.setMarked([{ id: 'extract_landmarks_1215417346', name: 'The Movies', lng: MOVIES[0], lat: MOVIES[1] }]);
  layer.draw(frame, view, 17, 1, project);
  assert.deepEqual(names(), ["Café 't Blauwhooft"], 'one label per place: the marker pill');
  layer.setMarked([]);
  layer.draw(frame, view, 17, 1, project);
  assert.deepEqual(names(), ["Café 't Blauwhooft", 'The Movies'], 'the label returns when the marker goes');
});
