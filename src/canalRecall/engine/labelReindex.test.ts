// Named regression, pose `postwar-row` (Theodorus Dobbestraat, Slotermeer: rider [4.833002, 52.379227], heading 284,
// first person): "Kebapçı" (Burgemeester De Vlugtlaan 53, pand 0363100012103311) stood on the storage annexes in front
// of its flat in a still frame. It was placed before the annexes' footprints were resident; a still camera draws no
// frame, so nothing tested it again. The idle re-index (labelOcclusion.ts reindexForLabels) now re-places the labels
// and asks for a frame when the resident list changes.
// Run: node --import tsx --test src/canalRecall/engine/labelReindex.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { groundEye, LabelOcclusion, reindexForLabels } from './labelOcclusion';
import { LabelLayer } from './overlays/labelLayer';
import { createLedger } from '../game/labelDrawLedger';
import type { LabelContext } from '../ownMap/labelPolicy';
import type { CameraFrame } from '../ownMap/mapCamera';
import type { LabelCandidate } from '../ownMap/labels';

type Ring = Array<[number, number]>;
const pand = (id: string, height: number, ring: Ring) => ({ type: 'Feature' as const, properties: { id: `NL.IMBAG.Pand.${id}`, height }, geometry: { type: 'Polygon' as const, coordinates: [ring] } });
const flat = pand('0363100012103311', 14.94, [[4.832799, 52.379455], [4.832741, 52.379464], [4.83274, 52.379467], [4.832736, 52.379466], [4.832734, 52.379469], [4.832701, 52.379463], [4.832684, 52.379466], [4.832648, 52.37938], [4.83276, 52.379362], [4.832799, 52.379455]]);
const annexes = [
  pand('0363100012202168', 3.49, [[4.83276, 52.379362], [4.832709, 52.37937], [4.832704, 52.379331], [4.832745, 52.379325], [4.83276, 52.379362]]),
  pand('0363100012202169', 3.52, [[4.832709, 52.37937], [4.832662, 52.379377], [4.832656, 52.379324], [4.832703, 52.379317], [4.832709, 52.37937]]),
  pand('0363100012202158', 2.63, [[4.832812, 52.379353], [4.83276, 52.379362], [4.832745, 52.379325], [4.832786, 52.379318], [4.832812, 52.379353]]),
  pand('0363100012202159', 3.49, [[4.832858, 52.379346], [4.832812, 52.379353], [4.832776, 52.379305], [4.832823, 52.379298], [4.832858, 52.379346]]),
];
const KEBAPCI: [number, number] = [4.832715, 52.379414];
const eye = { lng: 4.833002, lat: 52.379227, altitudeM: 1.6 };

function fakeContainer(): HTMLElement {
  const ctx = new Proxy({ measureText: (t: string) => ({ width: t.length * 6 }) } as Record<string, unknown>, {
    get: (o, k) => (k in o ? o[k as string] : () => undefined), set: () => true,
  });
  const el = () => ({ style: {} as Record<string, string>, className: '', width: 0, height: 0, appendChild() {}, getContext: () => ctx });
  return { ownerDocument: { createElement: el }, appendChild() {} } as unknown as HTMLElement;
}
const frame = { viewport: { width: 800, height: 600 }, distance: 500 } as unknown as CameraFrame;
const policy = { isLabelled: () => true, hiddenName: '', hiddenNames: [], spoilerIndex: null, quizQuiet: false, revision: 'r1' } as unknown as LabelContext;

test('reindexForLabels: a new resident list calls back; the same list or a first index does not', () => {
  const occ = new LabelOcclusion();
  const calls: number[] = [];
  const first = [flat];
  assert.equal(reindexForLabels(occ, first, [eye.lng, eye.lat], () => calls.push(1)), false, 'the first index is no change');
  assert.equal(reindexForLabels(occ, first, [eye.lng, eye.lat], () => calls.push(2)), false, 'the same list');
  assert.equal(reindexForLabels(occ, [flat, ...annexes], [eye.lng, eye.lat], () => calls.push(3)), true);
  assert.deepEqual(calls, [3]);
});

test('postwar-row: a still camera, the annexes arrive after placement, the name is hidden at the next frame', () => {
  const perf = globalThis.performance as { now: () => number };
  const real = perf.now;
  let t = 10_000;
  perf.now = () => t;
  const g = globalThis as { __canalRecallLabelLedger?: unknown };
  const prior = g.__canalRecallLabelLedger;
  g.__canalRecallLabelLedger = createLedger();
  try {
    const layer = new LabelLayer(fakeContainer(), () => policy, { lazyPolicy: true, fade: false });
    layer.occlusionInline = true;
    layer.setPois([{ id: 'brand:local-food-2384', text: 'Kebapçı', kind: 'poi', lngLat: KEBAPCI, priority: 3000, minZoom: 0 }]);
    const c = [...(layer as unknown as { poiBuckets: Map<string, { c: LabelCandidate }[]> }).poiBuckets.values()].flat()[0].c;
    const project = (p: readonly number[]) => ({ x: 400 + (p[0] - c.at![0]) * 3, y: 300 - (p[1] - c.at![1]) * 3, depth: 30 });
    const occ = new LabelOcclusion();
    let resident: readonly ReturnType<typeof pand>[] = [flat];
    layer.setOcclusion(x => { occ.index(resident, [eye.lng, eye.lat], 250); return occ.occluded(x.id, KEBAPCI, eye); }, () => null);
    const pose: [number, number, number, number, number] = [c.at![0], c.at![1], 19, 284, 85];
    const draw = () => layer.draw(frame, [c.at![0] - 400, c.at![1] - 300, c.at![0] + 400, c.at![1] + 300], 19, 1, project, pose);
    draw();
    assert.deepEqual(layer.placed.map(l => l.text), ['Kebapçı'], 'placed while only the flat is resident (its back wall in view)');
    // The annexes' tile arrives; the idle re-index sees a new list. The camera has not moved, 100 ms later.
    resident = [flat, ...annexes];
    let repaints = 0;
    assert.equal(reindexForLabels(occ, resident, [eye.lng, eye.lat], () => { layer.occlusionChanged(); repaints++; }), true);
    assert.equal(repaints, 1, 'the view asks for a frame');
    t += 100;
    const before = layer.stats.full;
    draw();
    assert.equal(layer.stats.full, before + 1, 'that frame is a full placement, though the camera is still and under 400 ms passed');
    assert.deepEqual(layer.placed.map(l => l.text), [], 'Kebapçı is behind the annexes');
  } finally { perf.now = real; g.__canalRecallLabelLedger = prior; }
});

test('postwar-row: the sightline eye stands 1.6 m over the street, not at its NAP altitude', () => {
  // As probed in game at the pose: camera centre elevation (the rider's ground) -1.99 m NAP, eye -0.39 m NAP.
  const nap = { lng: eye.lng, lat: eye.lat, altitudeM: -0.3894 };
  assert.ok(Math.abs(groundEye(nap, -1.9894).altitudeM - 1.6) < 1e-9);
  assert.equal(groundEye(nap, 0), nap, 'a detached or intro camera at elevation 0 is unchanged');
  assert.equal(groundEye(nap, NaN), nap);
  const occ = new LabelOcclusion();
  occ.index([flat, ...annexes], [eye.lng, eye.lat], 250);
  assert.equal(occ.occluded('k', KEBAPCI, groundEye(nap, -1.9894)), true, 'Kebapçı stays behind the annexes at 1.6 m');
});

test('postwar-row: a new list met inside a placement (the lazy index) also re-places and asks for a frame', () => {
  const perf = globalThis.performance as { now: () => number };
  const real = perf.now;
  let t = 20_000;
  perf.now = () => t;
  const g = globalThis as { __canalRecallLabelLedger?: unknown };
  const prior = g.__canalRecallLabelLedger;
  g.__canalRecallLabelLedger = createLedger();
  try {
    const layer = new LabelLayer(fakeContainer(), () => policy, { lazyPolicy: true, fade: false });
    layer.setPois([{ id: 'own:30ML:4.83240', text: '30ML', kind: 'poi', lngLat: KEBAPCI, priority: 3000, minZoom: 0 }]);
    const c = [...(layer as unknown as { poiBuckets: Map<string, { c: LabelCandidate }[]> }).poiBuckets.values()].flat()[0].c;
    const project = (p: readonly number[]) => ({ x: 400 + (p[0] - c.at![0]) * 3, y: 300 - (p[1] - c.at![1]) * 3, depth: 30 });
    const occ = new LabelOcclusion();
    let repaints = 0;
    occ.onListChanged = () => { layer.occlusionChanged(); repaints++; };
    let resident: readonly ReturnType<typeof pand>[] = [flat];
    layer.setOcclusion(x => { occ.index(resident, [eye.lng, eye.lat], 250); return occ.occluded(x.id, KEBAPCI, eye); }, () => null);
    const pose: [number, number, number, number, number] = [c.at![0], c.at![1], 19, 284, 85];
    layer.draw(frame, [c.at![0] - 400, c.at![1] - 300, c.at![0] + 400, c.at![1] + 300], 19, 1, project, pose);
    assert.equal(repaints, 0, 'the first index is no change');
    // A still frame with unchanged inputs is skipped outright (labelLayer draw): only a placement that runs meets the
    // new list in its lazy index, here a turn of the camera as the annexes' tile arrives.
    resident = [flat, ...annexes];
    t += 50;
    const turned: [number, number, number, number, number] = [pose[0], pose[1], 19, 290, 85];
    layer.draw(frame, [c.at![0] - 400, c.at![1] - 300, c.at![0] + 400, c.at![1] + 300], 19, 1, project, turned);
    assert.equal(repaints, 1, 'the lazy rebuild met the new list and asked for a frame');
    t += 16;
    const before = layer.stats.full;
    layer.draw(frame, [c.at![0] - 400, c.at![1] - 300, c.at![0] + 400, c.at![1] + 300], 19, 1, project, turned);
    assert.equal(layer.stats.full, before + 1, 'the asked-for frame is a full placement, not skipped');
    assert.deepEqual(layer.placed.map(l => l.text), []);
  } finally { perf.now = real; g.__canalRecallLabelLedger = prior; }
});
