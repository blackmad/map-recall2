// The flight recorder (spec §2): zero allocation on the frame path, the dump round trip, and the one classifier reading
// a decoded dump exactly as it reads the live rings.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HITCH_KINDS, isArrivalKind, HitchRecorder, HR_FLAG, FRAME_SLOTS, decodeDump, encodeSnapshot, hitchMark, hitchRecorder, resetHitchRecorderForTests, DUMP_MAX_CHARS, DUMP_VERSION, LABEL_SLOTS, LABEL_OTHER } from './hitchRecorder';
import { classifyHitches, evidenceOf, machineSummary } from './hitchClassify';

type Heap = { total_allocated_bytes?: number };

const info = { programs: { length: 40 }, memory: { geometries: 100, textures: 20 } };
/** The same loop with the recorder calls taken out: what the test's own arithmetic allocates. */
class NoRecorder { readonly motion = new Float64Array(4); frameBegin(_s: number) {} open(_k: number) {} close(_k: number) {} participantBegin() {} participantEnd(_l: number) {} frameEnd(_f: number, _i: unknown) {} begin() {} end(_k: string, _b?: number, _id?: string) {} commitMotion() {} }
function drive(rec: HitchRecorder, frames: number, clock: { t: number }, P = 1000 / 120) {
  for (let i = 0; i < frames; i++) {
    const stamp = clock.t;
    clock.t += 0.3;
    rec.frameBegin(stamp);
    if (i % 2) { clock.t += 0.05; rec.frameEnd(HR_FLAG.capSkip, info); clock.t = stamp + P; continue; }
    for (let k = 0; k < 8; k++) { rec.open(k); clock.t += 0.2; rec.close(k); }
    rec.participantBegin(); clock.t += 0.6; rec.participantEnd(3);
    rec.begin(); clock.t += 0.7; rec.end('chunk-install', 128 * 1024, 'chunk-a');
    rec.begin(); clock.t += 0.2; rec.end('label-place');
    const m = rec.motion; m[0] = 100 + i * 0.05; m[1] = 200; m[2] = 37.5; m[3] = 8.7; rec.commitMotion();
    clock.t += 5;
    rec.frameEnd(HR_FLAG.drawn, info);
    clock.t = stamp + P;
  }
}
/** A literal copy of `drive`, so the two loops keep separate, monomorphic call feedback. */
function driveNone(rec: NoRecorder, frames: number, clock: { t: number }, P = 1000 / 120) {
  for (let i = 0; i < frames; i++) {
    const stamp = clock.t;
    clock.t += 0.3;
    rec.frameBegin(stamp);
    if (i % 2) { clock.t += 0.05; rec.frameEnd(HR_FLAG.capSkip, info); clock.t = stamp + P; continue; }
    for (let k = 0; k < 8; k++) { rec.open(k); clock.t += 0.2; rec.close(k); }
    rec.participantBegin(); clock.t += 0.6; rec.participantEnd(3);
    rec.begin(); clock.t += 0.7; rec.end('chunk-install', 128 * 1024, 'chunk-a');
    rec.begin(); clock.t += 0.2; rec.end('label-place');
    const m = rec.motion; m[0] = 100 + i * 0.05; m[1] = 200; m[2] = 37.5; m[3] = 8.7; rec.commitMotion();
    clock.t += 5;
    rec.frameEnd(HR_FLAG.drawn, info);
    clock.t = stamp + P;
  }
}

test('the frame path allocates nothing: sampled heap of the loop with the recorder against the loop without it', async () => {
  // Runs on every Node (CI's 24 too). V8's sampling heap profiler sees every allocation, inlined ones included (it
  // charges them to the caller, so the whole profile is summed, not the recorder's frames), but not GC bookkeeping,
  // which makes total_allocated_bytes (below) noisy. An object or boxed number per frame would add 16+ bytes a frame.
  const { Session } = await import('node:inspector/promises');
  // The recorder reads the fake clock: Node 22 boxes performance.now's result in the recorder's own functions, 74-82
  // bytes a frame that are the clock's and not the recorder's.
  const clock = { t: 0 };
  const rec = new HitchRecorder(() => clock.t);
  const none = new NoRecorder();
  rec.setNotch(3); rec.setPixelRatio(2); rec.setState(true, false, false);
  drive(rec, 3 * FRAME_SLOTS, clock);
  driveNone(none, 3 * FRAME_SLOTS, clock);
  const session = new Session(); session.connect();
  const n = 25 * FRAME_SLOTS;
  const sampled = async (run: () => void) => {
    await session.post('HeapProfiler.startSampling', { samplingInterval: 64, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
    run();
    const { profile } = await session.post('HeapProfiler.stopSampling') as { profile: { head: SampleNode } };
    let bytes = 0, own = 0;
    const walk = (node: SampleNode) => {
      if (!/^node:/.test(node.callFrame.url) || /now/.test(node.callFrame.functionName)) bytes += node.selfSize;
      if (/hitchRecorder\.ts/.test(node.callFrame.url) && node.callFrame.functionName !== 'now') own += node.selfSize;
      node.children.forEach(walk);
    };
    walk(profile.head);
    return { bytes, own };
  };
  // The lowest of four rounds: now and then V8 leaves one double boxed for a round (16 bytes a frame); a real object is in all.
  let own = Infinity, perFrame = Infinity;
  for (let round = 0; round < 4; round++) {
    const base = await sampled(() => driveNone(none, n, clock));
    const withRec = await sampled(() => drive(rec, n, clock));
    own = Math.min(own, withRec.own / n); perFrame = Math.min(perFrame, (withRec.bytes - base.bytes) / n);
  }
  session.disconnect();
  // The recorder's own functions stay under half an object a frame (16 bytes). The loop has its own bar because V8 charges an
  // object made in an inlined function to the loop that called it.
  // Measured 2026-12-25 on Node 22 and 24: at most 7 bytes a frame in 40 runs, and 16 or more with a one-field object added
  // to any one of frameBegin, frameEnd, commitMotion, begin and end.
  assert.ok(own < 8, `${own.toFixed(3)} sampled bytes a frame inside hitchRecorder.ts`);
  assert.ok(perFrame < 14, `${perFrame.toFixed(3)} sampled bytes a frame over the loop's own`);
});
type SampleNode = { callFrame: { url: string; functionName: string }; selfSize: number; children: SampleNode[] };

test('total_allocated_bytes: the recorder adds no per-frame object to the loop (coarse; skipped on Node 24)', async (t) => {
  const v8 = await import('node:v8');
  const heap = () => (v8.getHeapStatistics() as unknown as Heap).total_allocated_bytes;
  // total_allocated_bytes is newer than CI's Node 24; without it the measurement is NaN, not a failure.
  if (typeof heap() !== 'number') { t.skip('v8 heap statistics have no total_allocated_bytes on this Node'); return; }
  const clock = { t: 0 };
  const rec = new HitchRecorder();
  const none = new NoRecorder();
  for (let w = 0; w < 6; w++) { drive(rec, 4 * FRAME_SLOTS, clock); driveNone(none, 4 * FRAME_SLOTS, clock); }
  const n = 4 * FRAME_SLOTS;
  let before = heap()!;
  driveNone(none, n, clock);
  const harness = (heap()! - before) / n;
  before = heap()!;
  drive(rec, n, clock);
  const perFrame = (heap()! - before) / n - harness;
  // This counter also moves with GC bookkeeping (it read 30-55 bytes a frame here while the sampling profiler, above,
  // attributed ~0 to the recorder), so the bar only catches a real object or array per frame (a row object is ~200 bytes).
  assert.ok(perFrame < 96, `${perFrame.toFixed(1)} bytes a frame over the loop's own ${harness.toFixed(1)}`);
});

test('the dump round-trips: "hr1:" + base64(deflate-raw), every column and label back, under the cap', async () => {
  const clock = { t: 1000 };
  const rec = new HitchRecorder(() => clock.t);
  rec.setNotch(2); rec.setPixelRatio(1.5); rec.setState(true, false, false);
  drive(rec, 1200, clock); // 10 s at 120 Hz
  rec.mark('landmark-add', clock.t - 50, 31.5, 4 << 20, 'rijksmuseum');
  rec.mark('gc-canary', clock.t - 40, 0);
  rec.loaf(clock.t - 60, 70, 40, clock.t - 10, clock.t - 12, [{ ms: 30, label: 'onMessage host.js', inv: 2 }]);
  rec.hitchKey(clock.t - 5);
  drive(rec, 2, clock);
  const live = rec.evidence(10);
  const dump = await rec.dumpLast(10, { build: 'test' });
  assert.match(dump, /^hr1:[A-Za-z0-9+/=]+$/);
  assert.ok(dump.length < DUMP_MAX_CHARS, `${dump.length} chars`);
  const d = await decodeDump(dump);
  assert.equal(d.header.build, 'test');
  assert.equal(d.counts.frames, live.counts.frames);
  assert.ok(d.counts.frames >= 1199 && d.counts.frames <= 1203, String(d.counts.frames));
  for (const g of ['frames', 'events', 'loaf', 'heap', 'pressure', 'steal'] as const) for (const [k, a] of Object.entries(live[g])) assert.deepEqual(Array.from(d[g][k]), Array.from(a), `${g}.${k}`);
  assert.ok(d.labels.includes('rijksmuseum') && d.labels.includes('chunk-a'));
  const ev = evidenceOf(d);
  assert.equal(ev.rafs.filter(r => (r.flags! & HR_FLAG.hitchKey) !== 0).length, 1);
  assert.equal(ev.canary!.length, 1);
  assert.equal(ev.loaf![0].scripts[0].fn, 'onMessage host.js');
  const big = ev.marks.find(m => m.kind === 'landmark-add')!;
  assert.equal(big.id, 'rijksmuseum'); assert.equal(big.bytes, 4 << 20); assert.ok(Math.abs(big.ms - 31.5) < 1e-4);
  assert.ok(Math.abs(ev.rafs[0].pr! - 1.5) < 1e-9 && ev.rafs[0].notch === 2);
  assert.deepEqual(classifyHitches(ev), classifyHitches(evidenceOf(live)));
});

test('the last kind slot (tiles-publish, bit 31) is an arrival, decodes with its step id and charges its frame', async () => {
  assert.ok(HITCH_KINDS.length <= 32, 'a frame\'s kinds are one u32 mask');
  assert.equal(HITCH_KINDS.indexOf('tiles-publish'), 31);
  assert.ok(isArrivalKind('tiles-publish'));
  const clock = { t: 1000 };
  const rec = new HitchRecorder(() => clock.t);
  drive(rec, 10, clock);
  rec.mark('tiles-publish', clock.t - 2, 6.5, 0, 'deliver');
  drive(rec, 2, clock);
  const ev = evidenceOf(await decodeDump(await rec.dumpLast(10)));
  const m = ev.marks.find(x => x.kind === 'tiles-publish')!;
  assert.equal(m.id, 'deliver'); assert.ok(Math.abs(m.ms - 6.5) < 1e-4);
  const row = Array.from(rec.arrMask).findIndex(mask => (mask & 0x80000000) !== 0);
  assert.ok(row >= 0 && rec.arrMs[row] * 0.02 >= 6.4, 'its bit and ms are charged to a frame as arrival work');
});

test('?hitchRecorder=0 turns every mark into a no-op', () => {
  const g = globalThis as { location?: { search: string } };
  const had = g.location;
  try {
    resetHitchRecorderForTests(undefined);
    g.location = { search: '?ride=free&hitchRecorder=0' };
    assert.equal(hitchRecorder(), null);
    hitchMark('chunk-install', 0, 5);
    resetHitchRecorderForTests(undefined);
    g.location = { search: '?ride=free' };
    const rec = hitchRecorder()!;
    hitchMark('chunk-install', 0, 5, 0, 'x');
    assert.equal(rec.events, 1);
  } finally { g.location = had; resetHitchRecorderForTests(undefined); }
});

test('labels are interned, never recycled while a row points at them (v1 reused 256 slots as a ring)', async () => {
  const clock = { t: 1000 };
  const rec = new HitchRecorder(() => clock.t);
  drive(rec, 4, clock);
  // 600 distinct landmark names, each a stored mark, and LoAF rows naming 3 scripts each: v1 wrapped at 256.
  for (let i = 0; i < 600; i++) { rec.mark('landmark-add', clock.t, 2, 0, `landmark-${i}`); clock.t += 1; }
  for (let i = 0; i < 60; i++) { rec.loaf(clock.t, 60, 10, 0, 0, [0, 1, 2].map(s => ({ ms: 10 + s, label: `script-${i}-${s}`, inv: 2 }))); clock.t += 1; }
  drive(rec, 4, clock);
  const d = await decodeDump(await rec.dumpLast(60));
  assert.equal(d.header.v, DUMP_VERSION);
  const ev = evidenceOf(d);
  const ids = ev.marks.filter(m => m.kind === 'landmark-add').map(m => m.id);
  assert.deepEqual(ids, Array.from({ length: 600 }, (_, i) => `landmark-${i}`));
  assert.deepEqual(ev.loaf!.flatMap(l => l.scripts.map(s => s.fn)), Array.from({ length: 60 }, (_, i) => [0, 1, 2].map(s => `script-${i}-${s}`)).flat());
  // Present labels are found again, not added twice.
  assert.equal(rec.labelOf('landmark-7'), rec.labelOf('landmark-7'));
});

test('a full label table frees only slots no ring row refers to; with none free a new label reads "other"', () => {
  const clock = { t: 1000 };
  const rec = new HitchRecorder(() => clock.t);
  // Fill the table with labels the event ring then overwrites: they become free.
  for (let i = 0; i < LABEL_SLOTS; i++) { rec.mark('landmark-add', clock.t, 2, 0, `old-${i}`); clock.t += 1; }
  for (let i = 0; i < 2048; i++) { rec.mark('landmark-add', clock.t, 2, 0, `live-${i % 64}`); clock.t += 1; }
  const before = rec.labels.length;
  const id = rec.labelOf('fresh');
  assert.ok(id > 1 && rec.labels.length === before, 'a freed slot is reused, the table does not grow past its cap');
  assert.equal(rec.labels[id], 'fresh');
  // Every live event still decodes to its own name.
  const ev = evidenceOf(rec.evidence(3600));
  assert.ok(ev.marks.length >= 2048 - 1);
  for (const m of ev.marks.slice(-64)) assert.match(m.id!, /^live-\d+$/);
  assert.deepEqual(ev.marks.slice(-64).map(m => m.id), Array.from({ length: 64 }, (_, i) => `live-${i}`));
  // A table full of referenced labels: every frame row's beforeRender top a distinct label.
  const full = new HitchRecorder(() => clock.t);
  for (let i = 0; i < FRAME_SLOTS; i++) { full.frameBegin(clock.t); full.beforeRenderTop(full.labelOf(`participant-${i}`), 1); full.frameEnd(HR_FLAG.drawn, info); clock.t += 8; }
  assert.equal(full.labelOf('one-too-many'), LABEL_OTHER);
  assert.equal(full.labels[LABEL_OTHER], 'other');
  assert.ok(full.labelOverflows >= 1);
});

/** 10 s at 120 Hz with machine pressure: 'fair' before the window, 'serious' from 4 s in, steal samples every 250 ms. */
function drivePressured(rec: HitchRecorder, clock: { t: number }) {
  rec.pressure(clock.t - 30_000, 'fair');
  const start = clock.t;
  for (let s = 0; s < 40; s++) {
    if (s === 16) rec.pressure(clock.t, 'serious');
    drive(rec, 30, clock); // 250 ms
    rec.steal(s < 16 ? 1 + (s % 4) : 6 + (s % 4)); // ms
    if (s % 4 === 3) rec.stealSecond(clock.t);
  }
  return start;
}

test('dump v3 carries machine pressure: state changes (with the state at the window start) and per-second steal', async () => {
  const clock = { t: 100_000 };
  const rec = new HitchRecorder(() => clock.t);
  rec.setState(true, false, false);
  rec.pressureStatus = 'observing';
  const start = drivePressured(rec, clock);
  assert.equal(DUMP_VERSION, 3);
  const d = await decodeDump(await rec.dumpLast(10));
  assert.equal(d.header.v, 3);
  assert.equal(d.header.pressureStatus, 'observing');
  assert.equal(d.counts.pressure, 2, "the 'fair' reading 30 s before the window is carried in as its start state");
  assert.deepEqual(Array.from(d.pressure.state), [2, 3]);
  assert.equal(d.counts.steal, 10);
  const ev = evidenceOf(d);
  assert.deepEqual(ev.pressure!.map(p => p.state), ['fair', 'serious']);
  assert.deepEqual(ev.steal!.slice(0, 2).map(x => [x.med, x.max, x.n]), [[3, 4, 4], [3, 4, 4]]);
  const m = classifyHitches(ev).machine!;
  assert.ok(m, 'the summary has a machine field');
  assert.equal(m.pressureStatus, 'observing');
  assert.equal(m.pressureWorst, 'serious');
  // 4 s of 10 'fair', the rest 'serious' (the span is first to last rAF stamp).
  assert.ok(Math.abs(m.pressure!.fair - 0.4) < 0.01 && Math.abs(m.pressure!.serious - 0.6) < 0.01, JSON.stringify(m.pressure));
  // The tenth second's row is stamped after the last rAF row, outside the judged span.
  assert.equal(m.steal!.seconds, 9);
  assert.equal(m.steal!.medMs, 8); // per-second medians: four seconds of 3, five of 8
  assert.equal(m.steal!.p90Ms, 8);
  assert.equal(m.steal!.maxMs, 9);
  assert.ok(start < ev.rafs[0].t + 1);
});

test('a dump from before v3 (no pressure or steal groups) decodes, classifies alike, and reads machine null', async () => {
  const clock = { t: 100_000 };
  const rec = new HitchRecorder(() => clock.t);
  rec.setState(true, false, false);
  drivePressured(rec, clock);
  const snap = rec.snapshot(10);
  // What the v2 encoder wrote: four groups, no machine header.
  const { pressure: _p, steal: _s, ...v2 } = snap;
  const { pressureStates: _a, pressureStatus: _b, hardwareConcurrency: _c, ...h2 } = v2.header;
  const old = await decodeDump(await encodeSnapshot({ ...v2, header: { ...h2, v: 2 } }));
  assert.equal(old.counts.pressure, 0); assert.equal(old.counts.steal, 0);
  assert.deepEqual(old.pressure, {}); assert.deepEqual(old.steal, {});
  const sOld = classifyHitches(evidenceOf(old));
  assert.equal(sOld.machine, null);
  const sNew = classifyHitches(evidenceOf(await decodeDump(await encodeSnapshot(snap))));
  assert.deepEqual({ ...sOld, machine: null }, { ...sNew, machine: null });
  assert.ok(sNew.machine);
});

test('the steal probe subtracts our own frame callbacks; a second\'s row is its median and max', () => {
  const clock = { t: 0 };
  const rec = new HitchRecorder(() => clock.t);
  const own0 = rec.ownFrameMs();
  rec.frameBegin(0); clock.t += 7; rec.frameEnd(HR_FLAG.drawn);
  rec.frameBegin(8); clock.t += 3; rec.frameEnd(HR_FLAG.drawn);
  assert.equal(rec.ownFrameMs() - own0, 10);
  rec.stealSecond(1000);
  assert.equal(rec.steals, 0, 'no probe landed: no row');
  for (const v of [5, 1, -2, 40]) rec.steal(v);
  rec.stealSecond(1000);
  assert.equal(rec.steals, 1);
  assert.equal(rec.smed[0] / 50, 5); assert.equal(rec.smax[0] / 50, 40); assert.equal(rec.sn[0], 4);
  // Only state changes are stored.
  rec.pressure(1, 'nominal'); rec.pressure(2, 'nominal'); rec.pressure(3, 'critical'); rec.pressure(4, 'bogus');
  assert.equal(rec.pressures, 3);
  assert.deepEqual(Array.from(rec.pstate.slice(0, 3)), [1, 4, 0]);
});

test('machineSummary: shares over several spans, unknown before the first reading, null without anything', () => {
  assert.equal(machineSummary([], [], [[0, 1000]], null), null);
  const m = machineSummary([{ t: 500, state: 'nominal' }, { t: 1500, state: 'critical' }, { t: 2500, state: 'fair' }],
    [{ t: 100, med: 1, max: 2, n: 4 }, { t: 2100, med: 30, max: 90, n: 4 }, { t: 5000, med: 99, max: 99, n: 4 }],
    [[0, 1000], [2000, 3000]], { cores: 10, pressureStatus: 'observing' })!;
  // 0-500 unknown, 500-1000 nominal, 2000-2500 critical, 2500-3000 fair.
  assert.deepEqual(m.pressure, { unknown: 0.25, nominal: 0.25, fair: 0.25, critical: 0.25 });
  assert.equal(m.pressureWorst, 'critical');
  assert.equal(m.steal!.seconds, 2, 'the sample outside every span is left out');
  assert.equal(m.steal!.maxMs, 90);
  assert.equal(m.cores, 10);
  const noPressure = machineSummary([], [{ t: 10, med: 2, max: 3, n: 4 }], [[0, 100]], { cores: 8, pressureStatus: 'absent' })!;
  assert.equal(noPressure.pressure, null);
  assert.equal(noPressure.steal!.medMs, 2);
});
