// Eye-level label caps (lane fps-view-20261128, the user on Valkenburgerstraat: "the street names in the distance are
// super distracting"). Run: node --import tsx --test src/canalRecall/engine/fpsLabels.test.ts
// A camera at the origin looking north: depth is the northing. Cross streets every 20 m ahead, POIs every 10 m.
import test from 'node:test';
import assert from 'node:assert/strict';
import { LabelLayer } from './overlays/labelLayer';
import { FPS_LABEL_CAPS } from './fpsCamera';
import { fromLocal } from '../ownMap/frame';
import type { LabelContext } from '../ownMap/labelPolicy';
import type { OverviewData } from '../ownMap/overviewFormat';
import type { CameraFrame } from '../ownMap/mapCamera';

function fakeContainer(): HTMLElement {
  const ctx = new Proxy({ measureText: (t: string) => ({ width: t.length * 6 }) } as Record<string, unknown>, {
    get: (o, k) => (k in o ? o[k as string] : () => undefined), set: () => true,
  });
  const el = () => ({ style: {} as Record<string, string>, className: '', width: 0, height: 0, appendChild() {}, getContext: () => ctx });
  return { ownerDocument: { createElement: el }, appendChild() {} } as unknown as HTMLElement;
}
// Perspective-ish: x spreads less with depth, y climbs to the horizon; each cross street ahead gets its own band.
const project = (p: readonly number[]) => ({ x: 640 + p[0] * 400 / Math.max(1, p[1]), y: 700 - 600 * (1 - 8 / Math.max(8, p[1])), depth: p[1] });
const frame = { viewport: { width: 1280, height: 720 }, distance: 18, eye: [0, 0, 1.75] } as unknown as CameraFrame;
const view: [number, number, number, number] = [-400, -10, 400, 400];
const policy = { isLabelled: () => true, hiddenName: '', spoilerIndex: null, quizQuiet: false, revision: 'r' } as unknown as LabelContext;
function overview(withStreets = true): OverviewData {
  const streets = [];
  if (withStreets) for (let d = 10; d <= 70; d += 20) streets.push({ name: `Cross ${d}`, cls: 'minor', points: [[-200, d], [0, d], [200, d]] });
  return { bounds: [-500, -500, 500, 500], water: [], parks: [], streets, waterLines: [], hoods: [], landuse: [], rail: [], piers: [], pierLines: [], hoodRings: [] } as unknown as OverviewData;
}
function layer(caps: typeof FPS_LABEL_CAPS | null, withStreets = true): LabelLayer {
  const l = new LabelLayer(fakeContainer(), () => policy, { lazyPolicy: true, fade: false });
  l.setOverview(overview(withStreets));
  l.setPois(Array.from({ length: 8 }, (_, i) => ({ id: `p${i}`, text: `Cafe ${i}`, kind: 'poi' as const, priority: 500 - i, lngLat: fromLocal((i - 3.5) * 140 * (12 + i * 10) / 400, 12 + i * 10), minZoom: 0 })));
  l.setPoints('answered', [{ id: 'a0', text: 'Answered', kind: 'street', priority: 10, lngLat: fromLocal(0, 65) }]);
  // The calm frame's top-third rule (ownMap/labelCalm.ts) would drop the far POIs on its own; measure the caps alone.
  l.calm = false;
  l.fpsCaps = caps;
  l.draw(frame, view, 22, 1, project, [0, 0, 22, 0, 85]);
  return l;
}
const names = (l: LabelLayer) => l.placed.map(p => p.text).sort();

test('without caps the far cross streets and every POI compete (the chase rules)', () => {
  const n = names(layer(null));
  assert.ok(n.includes('Cross 70'), n.join(','));
  const pois = names(layer(null, false));
  assert.ok(pois.filter(t => t.startsWith('Cafe')).length > FPS_LABEL_CAPS.poiMax, pois.join(','));
  const capped = names(layer(FPS_LABEL_CAPS, false));
  assert.equal(capped.filter(t => t.startsWith('Cafe')).length, FPS_LABEL_CAPS.poiMax, capped.join(','));
});

test('at eye level only the near cross streets and the nearest few POIs are named; game points are exempt', () => {
  const n = names(layer(FPS_LABEL_CAPS));
  assert.ok(n.includes('Cross 10') && n.includes('Cross 30'), n.join(','));
  assert.ok(!n.includes('Cross 50') && !n.includes('Cross 70'), `no far street names: ${n.join(',')}`);
  const cafes = n.filter(t => t.startsWith('Cafe'));
  assert.ok(cafes.length <= FPS_LABEL_CAPS.poiMax, cafes.join(','));
  assert.ok(cafes.every(t => Number(t.slice(5)) < FPS_LABEL_CAPS.poiMax), `nearest first: ${cafes.join(',')}`);
  assert.ok(n.includes('Answered'), 'the answered street (a game point) is still drawn past the cap');
});
