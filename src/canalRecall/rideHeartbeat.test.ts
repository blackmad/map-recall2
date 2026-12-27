import assert from 'node:assert/strict';
import test from 'node:test';
import { HEARTBEAT_KEY, type HeartbeatSample, PeerTabs, RideHeartbeat, phaseName, readStamp, unendedReport } from './rideHeartbeat';
import { LOAD_STEPS_MAX, LOAD_STEPS_REPORTED, type LoadStep, loadStepSummary, markLoadStep } from './loadSteps';

function memory() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, m };
}

function harness(storage = memory(), sample: () => HeartbeatSample = () => ({ engine: 'own', tier: 'high', phase: 'racing', heapMB: 300 }), t0 = 1_000_000) {
  let t = t0, tick: (() => void) | null = null, cleared = 0;
  const hb = new RideHeartbeat({ storage, sample, now: () => t, intervalMs: 5000, setInterval: fn => { tick = fn; return 1; }, clearInterval: () => { cleared++; } });
  return { hb, storage, advance: (ms: number) => { t += ms; tick?.(); }, now: () => t, cleared: () => cleared };
}

test('a page that crashed mid-ride is reported by the next load, once', () => {
  const storage = memory();
  const a = harness(storage);
  assert.equal(a.hb.start(), null, 'no previous page');
  a.advance(5000); a.advance(5000);
  const s = readStamp(storage)!;
  assert.deepEqual([s.seq, s.engine, s.tier, s.phase, s.ended, s.at - s.startedAt], [3, 'own', 'high', 'racing', false, 10_000]);
  // The renderer dies here: no end(). The same tab reloads.
  const b = harness(storage, undefined, a.now() + 20_000);
  const previous = b.hb.start();
  const report = unendedReport(previous, b.now());
  assert.equal(report?.message, 'previous ride ended without unload');
  assert.deepEqual(report?.tags, { heartbeat: 'unended', previousVisible: 'true', engine: 'own', tier: 'high', phase: 'racing' });
  assert.equal(report?.extra.uptimeS, 10);
  assert.equal(report?.extra.peakHeapMB, 300);
  // The new page's own stamp replaced it: a third load finds a live (unended) stamp of the second page only.
  assert.equal(readStamp(storage)!.seq, 1);
});

test('a normal unload is not reported, a resumed bfcache page beats again', () => {
  const storage = memory();
  const a = harness(storage);
  a.hb.start(); a.advance(5000); a.hb.end();
  assert.equal(a.cleared(), 1);
  assert.equal(readStamp(storage)!.ended, true);
  assert.equal(unendedReport(readStamp(storage), a.now() + 1000), null);
  a.hb.resume();
  assert.equal(readStamp(storage)!.ended, false);
});

test('stale, future, missing and malformed stamps are not reported', () => {
  const storage = memory();
  const a = harness(storage);
  a.hb.start();
  const s = readStamp(storage)!;
  assert.equal(unendedReport(s, s.at + 7 * 3600_000), null, 'too old');
  assert.equal(unendedReport(s, s.at - 1), null, 'clock went back');
  assert.equal(unendedReport(null, 0), null);
  storage.setItem(HEARTBEAT_KEY, '{nope');
  assert.equal(readStamp(storage), null);
  storage.setItem(HEARTBEAT_KEY, JSON.stringify({ v: 2, at: 1, startedAt: 1 }));
  assert.equal(readStamp(storage), null);
});

test('visibility and peak heap ride along; a throwing sample or storage never breaks the page', () => {
  let heap = 200;
  const a = harness(memory(), () => ({ heapMB: heap }));
  a.hb.start();
  heap = 900; a.advance(5000); heap = 400; a.advance(5000);
  a.hb.setVisible(false);
  const s = a.hb.current()!;
  assert.deepEqual([s.heapMB, s.peakHeapMB, s.visible], [400, 900, false]);
  assert.equal(unendedReport(s, a.now())?.tags.previousVisible, 'false');
  const broken = new RideHeartbeat({ storage: { getItem: () => { throw new Error('x'); }, setItem: () => { throw new Error('quota'); } }, sample: () => { throw new Error('torn'); }, setInterval: () => 1 });
  assert.equal(broken.start(), null);
  broken.beat(); broken.end();
});

test('phase names', () => {
  assert.equal(phaseName(4), 'racing');
  assert.equal(phaseName(2), 'loading');
  assert.equal(phaseName(9), '9');
  assert.equal(phaseName(undefined), undefined);
});

test('peer tabs: ids heard recently, this page included, stale ones dropped', () => {
  const t = new PeerTabs('me', 15_000);
  assert.equal(t.count(0), 1);
  t.heard('a', 1000); t.heard('b', 2000); t.heard('me', 2000);
  assert.equal(t.count(10_000), 3);
  assert.equal(t.count(16_500), 2, 'a went quiet');
});

// Lane R1-C (#225): the shared copy and the stall watch.
import { ORPHAN_HIDDEN_MS, SHARED_HEARTBEAT_PREFIX, StallWatch, orphanReport, rideFlags, takeOrphans } from './rideHeartbeat';

function keyed() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, removeItem: (k: string) => { m.delete(k); },
    key: (i: number) => [...m.keys()][i] ?? null, get length() { return m.size; }, m };
}

test('a hung tab that was closed is reported by the next load in another tab, once', () => {
  const shared = keyed();
  let t = 1_000_000;
  const a = new RideHeartbeat({ storage: memory(), shared, id: 'a', sample: () => ({ engine: 'own', tier: 'high', phase: 'racing', heapMB: 900, gpuMB: 950, models: 627 }), now: () => t, setInterval: () => 1, clearInterval: () => {} });
  a.start();
  t += 5000; a.beat();
  assert.ok(shared.m.has(`${SHARED_HEARTBEAT_PREFIX}a`));
  // The tab locks (no more beats) and is closed: its sessionStorage goes with it. A new tab opens 2 minutes later.
  t += 120_000;
  const orphans = takeOrphans(shared, 'b', t);
  assert.equal(orphans.length, 1);
  const r = orphanReport(orphans[0], t)!;
  assert.equal(r.message, 'previous ride stopped beating (tab closed or hung)');
  assert.equal(r.tags.heartbeat, 'orphaned');
  assert.deepEqual([r.extra.gpuMB, r.extra.models, r.extra.sinceLastStampS], [950, 627, 120]);
  assert.equal(takeOrphans(shared, 'c', t + 1000).length, 0, 'reported once');
});

test('a clean close removes the shared copy; a live peer and a recently hidden page are left alone', () => {
  const shared = keyed();
  let t = 5_000_000;
  const mk = (id: string) => new RideHeartbeat({ storage: memory(), shared, id, sample: () => ({}), now: () => t, setInterval: () => 1, clearInterval: () => {} });
  const clean = mk('clean'), live = mk('live'), hidden = mk('hidden');
  clean.start(); live.start(); hidden.start(false);
  clean.end();
  assert.equal(shared.m.has(`${SHARED_HEARTBEAT_PREFIX}clean`), false);
  t += 10_000; live.beat();
  t += 60_000; live.beat();
  assert.deepEqual(takeOrphans(shared, 'me', t).map(s => s.id), [], 'live beats; hidden is under its throttled allowance');
  t += ORPHAN_HIDDEN_MS;
  assert.deepEqual(takeOrphans(shared, 'me', t).map(s => s.id).sort(), ['hidden', 'live']);
});

test('stall watch: six long frames in 10 s, or one of 2 s, is a stall; at most twice, 2 minutes apart', () => {
  const w = new StallWatch();
  assert.equal(w.note(0, 120), null, 'under 250 ms is not counted');
  for (let i = 0; i < 5; i++) assert.equal(w.note(1000 + i * 500, 300), null);
  const s = w.note(4000, 400)!;
  assert.deepEqual([s.count, s.longest, s.totalMs], [6, 400, 1900]);
  assert.equal(w.note(5000, 2500), null, 'within the 2 minute gap');
  const single = w.note(200_000, 2500)!;
  assert.equal(single.longest, 2500);
  assert.equal(w.note(400_000, 3000), null, 'two reports a page');
});

test('a crash report says which trial ride it was, from the address of the page that died', () => {
  assert.deepEqual(rideFlags('https://x/ride?ride=free&phoneTest=shops&roomKit=1&groundWorkers=2'), { phoneTest: 'shops', groundWorkers: '2' });
  assert.equal(rideFlags('https://x/ride?to=home'), undefined);
  assert.equal(rideFlags('https://x/ride?phoneTest=a%20b'), undefined, 'plain values only');
  assert.equal(rideFlags('not an address'), undefined);
  const storage = memory();
  const hb = new RideHeartbeat({ storage, now: () => 1000, sample: () => ({ phase: 'loading', flags: { phoneTest: 'shops' } }), setInterval: () => 1 });
  hb.start();
  assert.equal(unendedReport(readStamp(storage), 2000)?.tags.phoneTest, 'shops');
});

test('stall watch: the report names the scripts of the longest frame, not of the last one', () => {
  const w = new StallWatch();
  const script = (duration: number, sourceURL: string, sourceCharPosition?: number) => ({ duration, invoker: 'Scheduler.yield.then', sourceURL, sourceCharPosition });
  w.note(0, 1800, [script(4, ''), script(1700, 'https://x/js/ground.js?v=1', 4321)]);
  for (let i = 1; i < 5; i++) w.note(i * 1900, 300);
  const s = w.note(9600, 552, [script(540, 'https://x/js/engine.js')])!;
  assert.equal(s.longest, 1800);
  assert.deepEqual(s.longestFrameScripts, ['1700 ms Scheduler.yield.then ground.js?v=1@4321', '4 ms Scheduler.yield.then']);
});

test('loading steps: the last completed step and its trail ride in the stamp and the report (CANAL-RECALL-V, 2026-11-27)', () => {
  const scope: { __canalRecallLoadSteps?: LoadStep[]; performance: { now(): number }; dispatchEvent(e: Event): boolean } = {
    performance: { now: () => 0 }, dispatchEvent: () => { events++; return true; },
  };
  let events = 0, ms = 0;
  scope.performance.now = () => ms;
  for (const [name, at] of [['world:start', 900], ['pool:1', 1400], ['world:fetched', 4200], ['world:segments', 9800]] as const) { ms = at; markLoadStep(name, scope); }
  assert.equal(events, 4, 'each step asks for an immediate beat');
  const summary = loadStepSummary(scope.__canalRecallLoadSteps);
  assert.deepEqual(summary, { step: 'world:segments', stepAtS: 9.8, steps: 'world:start@0.9,pool:1@1.4,world:fetched@4.2,world:segments@9.8' });
  // The memory proxy Safari can fill (no performance.memory): counts of what the page decoded.
  const sample = { engine: 'maplibre', tier: 'high', phase: 'loading', geometries: 812, textures: 64, groundCells: 0, worldSegments: 41_230, ...summary };
  const storage = memory();
  const a = harness(storage, () => sample);
  a.hb.start(); a.advance(5000); a.advance(5000);
  const report = unendedReport(readStamp(storage), a.now() + 5000);
  assert.equal(report?.tags.loadStep, 'world:segments');
  assert.equal(report?.tags.phase, 'loading');
  assert.deepEqual([report?.extra.stepAtS, report?.extra.steps, report?.extra.geometries, report?.extra.textures, report?.extra.worldSegments, report?.extra.groundCells],
    [9.8, summary.steps, 812, 64, 41_230, 0]);
  // A page that marked nothing reports nulls and no loadStep tag (the old payload).
  const b = harness(memory());
  b.hb.start();
  const plain = unendedReport(readStamp(b.storage), b.now() + 1000)!;
  assert.equal('loadStep' in plain.tags, false);
  assert.equal(plain.extra.steps, null);
});

test('loading steps: the page list is bounded, malformed entries are skipped, a broken scope never throws', () => {
  const scope: { __canalRecallLoadSteps?: LoadStep[] } = {};
  for (let i = 0; i < LOAD_STEPS_MAX + 10; i++) markLoadStep(`s${i}`, scope);
  assert.equal(scope.__canalRecallLoadSteps!.length, LOAD_STEPS_MAX);
  assert.equal(scope.__canalRecallLoadSteps![0][0], 's10');
  assert.equal(loadStepSummary(scope.__canalRecallLoadSteps)!.steps!.split(',').length, LOAD_STEPS_REPORTED);
  assert.deepEqual(loadStepSummary(null), {});
  assert.deepEqual(loadStepSummary([['ok', 1200], [3 as unknown as string, 5], ['nan', Number.NaN]] as LoadStep[]), { step: 'ok', stepAtS: 1.2, steps: 'ok@1.2' });
  const frozen = Object.freeze({}) as { __canalRecallLoadSteps?: LoadStep[] };
  assert.doesNotThrow(() => markLoadStep('x', frozen));
});
