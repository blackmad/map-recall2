// The one worker pool (engine/workerPool.ts): subscribers share workers, claim only their own replies, and hear
// when a worker dies. Run: node --import tsx --test src/canalRecall/engine/workerPool.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { TOUCH_POOL_WORKERS, WorkerPool, existingWorkerPool, pagePoolSize, poolWorkerUrl, sharedWorkerPool, withWorkerFlags } from './workerPool.js';
import { roomKitOn } from '../roomKit/roomKitOn.js';

class Echo {
  onmessage: ((event: { data: unknown }) => void) | null = null;
  onerror: ((error: unknown) => void) | null = null;
  terminated = false;
  postMessage(message: unknown) { setTimeout(() => this.onmessage?.({ data: structuredClone(message) })); }
  terminate() { this.terminated = true; }
}

test('pool: replies go to the subscriber that claims them; a dead worker is reported and skipped', async () => {
  const fakes: Echo[] = [];
  const pool = new WorkerPool('w.js', 3, () => { const e = new Echo(); fakes.push(e); return e as unknown as Worker; });
  assert.equal(pool.size, 3); assert.equal(pool.live, 3);
  const a: unknown[] = [], b: unknown[] = [], failed: number[] = [];
  pool.subscribe(d => (d as { to?: string }).to === 'a' && (a.push(d), true));
  pool.subscribe((d, w) => (d as { to?: string }).to === 'b' && (b.push([w, d]), true), w => failed.push(w));
  pool.post(0, { to: 'a', n: 1 }); pool.post(2, { to: 'b', n: 2 });
  await new Promise(r => setTimeout(r, 5));
  assert.deepEqual(a, [{ to: 'a', n: 1 }]);
  assert.deepEqual(b, [[2, { to: 'b', n: 2 }]]);
  fakes[1].onerror?.(new Error('boom'));
  assert.deepEqual(failed, [1]);
  assert.ok(fakes[1].terminated);
  assert.equal(pool.alive(1), false); assert.equal(pool.size, 3); assert.equal(pool.live, 2);
  assert.equal(pool.post(1, { to: 'a' }), false, 'no post to a dead worker');
  assert.equal(pool.messages, 2);
});

test('pool: worker URL next to any bundle, with the building A/B flags', () => {
  assert.equal(poolWorkerUrl('https://x/canal-drive/js/own-ground-game.bundle.js?v=3'), 'https://x/canal-drive/js/three-buildings-worker.bundle.js?v=3');
  assert.equal(poolWorkerUrl('https://x/canal-drive/js/game.js'), '');
  assert.equal(withWorkerFlags('w.js', '?paletteLevel=1&world=v1'), 'w.js?paletteLevel=1');
  assert.equal(withWorkerFlags('w.js?v=2', '?buurtProfiles=debug'), 'w.js?v=2&buurtProfiles=debug');
  // brickLift and specWalls are read where meshBuildingFor runs (the worker): `?brickLift=v1` must reach it.
  assert.equal(withWorkerFlags('w.js?v=2', '?brickLift=v1&specWalls=0&world=live'), 'w.js?v=2&brickLift=v1&specWalls=0');
  assert.equal(withWorkerFlags('w.js', '?a=1&paletteLevel=0'), 'w.js?paletteLevel=0');
  // The measured wall pool (look/measuredWallPool.ts) is read in bayLookFor, in the worker: `?wallPool=0` must reach it.
  assert.equal(withWorkerFlags('w.js', '?world=live&wallPool=0'), 'w.js?wallPool=0');
  assert.equal(withWorkerFlags('w.js', '?look=legacy&roofFamily=1&treeCalm=1&labelCalm=1'), 'w.js?look=legacy&roofFamily=1&treeCalm=1');
  assert.equal(withWorkerFlags('w.js', '?world=live&pilasterTone=0'), 'w.js?pilasterTone=0');
  // The shop-board crown rule (shopCornice.ts, feedback 78e22104) runs in the mesh worker: `?shopCornice=0` must reach it.
  assert.equal(withWorkerFlags('w.js', '?world=live&shopCornice=0'), 'w.js?shopCornice=0');
  // The barber mirror's frame bars (shopProps/flags.ts, feedback 91f17bb1/586ae05c) are built in the worker too.
  assert.equal(withWorkerFlags('w.js', '?barberMirror=0'), 'w.js?barberMirror=0');
  // Lane facade-fits-20261212: the shop pilaster stop (shopVerticals.ts) and the shutters' door clearance (wallDressFit.ts).
  assert.equal(withWorkerFlags('w.js', '?world=live&shopPilaster=0&shutterDoorClear=0&pilasterRunEnds=0'), 'w.js?shopPilaster=0&shutterDoorClear=0&pilasterRunEnds=0');
});

test('a touch page tells its workers to keep the old shop interiors; a desktop page and the switch say what they mean', t => {
  const g = globalThis as { matchMedia?: unknown; location?: unknown };
  const was = { matchMedia: Object.getOwnPropertyDescriptor(g, 'matchMedia'), location: Object.getOwnPropertyDescriptor(g, 'location') };
  t.after(() => { for (const k of ['matchMedia', 'location'] as const) { const d = was[k]; if (d) Object.defineProperty(g, k, d); else delete g[k]; } });
  const page = (coarse: boolean, search: string) => {
    Object.defineProperty(g, 'matchMedia', { configurable: true, value: () => ({ matches: coarse }) });
    Object.defineProperty(g, 'location', { configurable: true, value: { search } });
    return [roomKitOn(), withWorkerFlags('w.js', search)];
  };
  assert.deepEqual(page(false, ''), [true, 'w.js']);
  assert.deepEqual(page(true, ''), [false, 'w.js?roomKit=0']);
  assert.deepEqual(page(true, '?roomKit=1'), [true, 'w.js?roomKit=1']);
  assert.deepEqual(page(false, '?roomKit=0'), [false, 'w.js?roomKit=0']);
  // In a worker: no pointer to ask, so its own address decides, and without a word the rooms are on.
  delete g.matchMedia;
  Object.defineProperty(g, 'location', { configurable: true, value: { search: '?v=2&roomKit=0' } });
  assert.equal(roomKitOn(), false);
});

test('pool: the page shares one; none without Worker', () => {
  delete (globalThis as Record<string, unknown>).__canalRecallWorkerPool;
  assert.equal(sharedWorkerPool('w.js'), null, 'Node: no Worker');
  assert.equal(sharedWorkerPool('w.js'), null, 'remembered');
  assert.equal(existingWorkerPool(), null, 'joins only a started pool');
  delete (globalThis as Record<string, unknown>).__canalRecallWorkerPool;
});

test('pool size: a touch device starts TOUCH_POOL_WORKERS (iPhone start memory, 2026-11-27); ?touchPool=0 and ?poolWorkers=N override', () => {
  assert.equal(TOUCH_POOL_WORKERS, 1);
  assert.equal(pagePoolSize({ cores: 6, coarse: true, search: '' }), 1, 'an iPhone: one building worker');
  assert.equal(pagePoolSize({ cores: 6, coarse: true, search: '?touchPool=0' }), 3, 'off-switch: the desktop count');
  assert.equal(pagePoolSize({ cores: 10, coarse: false, search: '' }), 3, 'desktop unchanged');
  assert.equal(pagePoolSize({ cores: 2, coarse: false, search: '' }), 1);
  assert.equal(pagePoolSize({ cores: 6, coarse: true, search: '?poolWorkers=2' }), 2);
  assert.equal(pagePoolSize({ cores: 10, coarse: false, search: '?poolWorkers=1' }), 1);
  assert.equal(pagePoolSize({ cores: 10, coarse: false, search: '?poolWorkers=9' }), 3, 'out of range: ignored');
});
