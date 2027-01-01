import test from 'node:test';
import assert from 'node:assert/strict';
import { CallWatch, CleanUpWatch, HeldWatch, type Drawn, hitchesText, marksIn, stepsOf } from './watch.ts';
import { rideFields, sendResults } from './send.ts';
import { HITCH_KINDS } from '../engine/hitchRecorder.ts';
import { newTest, withOutcome, type Figures } from './model.ts';

const nothing = { t: 0, pictures: 0, pictureKB: 0, shapes: 0, shapeKB: 0, programs: 0 };
const frame = (t: number, ms: number, more: Partial<Drawn> = {}): Drawn => ({ t, ms, busy: 0, steps: [], sent: nothing, ...more });

test('a step is told without the steps measured inside it', () => {
  assert.deepEqual(stepsOf({ 'game frame': 140, 'sync: building detail centre': 120, 'sync: far shells': 5, 'three render main': 9, 'three shadow map (inside render main)': 2, labels: 3, 'labels: policy': 3, 'labels: occlusion index (inside occlusion)': 1 }),
    [['building detail centre', 120], ['game frame', 15], ['three render main', 7], ['far shells', 5], ['labels: policy', 3], ['shadow map', 2]]);
});

test('a hitch tells when, how long, what cleaned up, what ran, and for a wait what the chip was sent', () => {
  const frames = [frame(1000, 17), frame(1139, 139, { busy: 135, steps: [['building detail centre', 120]] }), frame(1156, 17, { sent: { ...nothing, pictures: 3, pictureKB: 4096 } }), frame(1206, 50, { busy: 5, sent: { ...nothing, shapes: 2, shapeKB: 80, programs: 1 } })];
  assert.equal(hitchesText(frames, 0, [{ t: 1050, name: 'texSubImage2D', ms: 95 }, { t: 1160, name: 'flush', ms: 9 }], [{ t: 1139, full: true }]),
    '1.1s 139F building detail centre 120, texSubImage2D 95; 1.2s 50 flush 9, waited 45, pictures 3/4096, shapes 2/80, new programs 1');
});

test('a page held by something that no step names did not wait', () => {
  const held = new HeldWatch();
  for (const t of [1000, 1004, 1008, 1100, 1104]) held.tick(t);
  assert.deepEqual(held.held, [{ from: 1012, to: 1100 }]);
  assert.equal(hitchesText([frame(1110, 105, { busy: 8 })], 0, [], [], held.held), '1.1s 105 unnamed 80');
  assert.match(hitchesText([frame(1110, 105, { busy: 8 })], 0, [], []), /waited 97/);
});

test('clean-ups: any takes the new object, only a full one the old', () => {
  const live = new Set<object>(), refs: object[] = [];
  const watch = new CleanUpWatch(o => { live.add(o); refs.push(o); return { deref: () => (live.has(o) ? o : undefined) } as WeakRef<object>; });
  watch.look(1); live.delete(refs[0]); watch.look(2); live.delete(refs[1]); watch.look(3);
  assert.deepEqual(watch.seen, [{ t: 2, full: false }, { t: 3, full: false }]);
  watch.look(4); assert.equal(watch.seen.length, 2);
  live.clear(); watch.look(5);
  assert.deepEqual(watch.seen.at(-1), { t: 5, full: true });
});

test('a graphics call that holds the page is kept, the others only counted', () => {
  let now = 0;
  const gl: Record<string, any> = { texSubImage2D() { now += 90; return this === gl; }, bufferData() {}, useProgram() {}, drawElements() {} };
  const watch = new CallWatch(() => now); watch.watch(gl);
  assert.equal(gl.texSubImage2D(0, new Uint8Array(2048)), true, 'the call keeps its context and its answer');
  gl.bufferData(0, 1024, 0); const program = {};
  for (let i = 0; i < 2; i++) { gl.useProgram(program); gl.drawElements(); }
  assert.deepEqual(watch.slow, [{ t: 0, name: 'texSubImage2D', ms: 90 }]);
  assert.deepEqual(watch.take(5), { t: 5, pictures: 1, pictureKB: 2, shapes: 1, shapeKB: 1, programs: 1 });
});

test('the work that named itself in a hitch, and whether it ran between frames', () => {
  const k = HITCH_KINDS.indexOf('ground-install');
  const rec = { events: 2, et: [100, 400], ems: [40, 60], ekind: [k, k], ewhere: [2, 0], eid: [1, 0], labels: ['cell 3/4'] as (string | null)[] };
  rec.labels = [null, 'cell 3/4'];
  assert.deepEqual(marksIn(rec, 90, 200), [{ name: 'ground-install cell 3/4', ms: 40, outside: true }]);
  assert.deepEqual(marksIn(null, 0, 1), []);
});

test('a ride goes in one document and its hitches in up to three more, within what the database takes', async () => {
  const figures = { loadS: 9, rodeS: 25, fps: 54, medianMs: 17, p95Ms: 27, pauses: 2, hitches: 30, late: 40, longestMs: 144, dprStart: 1, dprEnd: 1, tier: 'high', why: 'w'.repeat(380), each: 'x'.repeat(5000) } as Figures;
  const s = withOutcome(newTest('edges', ['a', 'b', 'c', 'd'], 1), { variant: 'a', kind: 'done', figures }), sent: { ride: number; of: number; result: string }[] = [];
  const post = async (_: string, init: RequestInit) => { const f = JSON.parse(String(init.body)).fields; sent.push({ ride: +f.ride.integerValue, of: +f.of.integerValue, result: f.result.stringValue }); return { ok: true, status: 200 }; };
  assert.equal(await sendResults(s, '', '', post), 1);
  assert.deepEqual(sent.map(d => d.ride), [0, 4, 8, 12]);
  for (const d of sent) { assert.ok(d.result.length <= 600 && d.ride < d.of && d.of <= 20); JSON.parse(d.result); }
  assert.equal(JSON.parse(sent[0].result).figures.each, undefined);
  assert.equal(rideFields(withOutcome(newTest('quick', ['a'], 1), { variant: 'a', kind: 'interrupted' }), 0, '', '', 1), null);
});
