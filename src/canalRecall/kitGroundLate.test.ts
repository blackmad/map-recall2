// Note 0560d7e1 (Hazenstraat, "business crashing into window"): the kit chunk of the tile a ride starts in, installed before
// the ground heights were known, was left out of the one-time rebuild and stood at z 0, up to 0.9 m off its house.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ThreeBuildings } from './threeBuildingsBrowser.ts';

test('0560d7e1: a kit chunk installed before the ground is rebuilt once the ground is known, as its house is', () => {
  const b = new ThreeBuildings({ triggerRepaint() {}, getZoom: () => 17, getCanvas: () => ({}), getPixelRatio: () => 1 } as never, {} as never) as any;
  const chunk = () => ({ source: [], mesh: {}, info: {}, ranges: new Map() });
  for (const key of ['kit:8414/5384', 'near:33656/21537', 'boats:8414/5384']) b.chunks.set(key, chunk());
  b.chunks.set('kit:lifted', { ...chunk(), lift: { applied: new Map(), pending: new Set(), features: new Map() } });
  b.pump = () => {};
  b.setGroundBase(() => -0.6);
  const queued = [...b.pending.keys()];
  assert.ok(queued.includes('kit:8414/5384') && queued.includes('near:33656/21537'), queued.join());
  assert.ok(!queued.includes('kit:lifted'), 'a chunk that has its lift stays');
});
