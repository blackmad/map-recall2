import assert from 'node:assert/strict';
import { test } from 'node:test';
import { RestingGround, groundReaderOn, groundReaderUrl } from './restingGround.js';

class Fake { onmessage: ((e: { data: unknown }) => void) | null = null; onerror: ((e: { message: string }) => void) | null = null; sent: any[] = []; ended = false; constructor(readonly url: string) {} postMessage(m: unknown) { this.sent.push(m); } terminate() { this.ended = true; } say(data: unknown) { this.onmessage!({ data }); } }
const start = (restMs = 20) => {
  const made: Fake[] = [], heard: any[] = [];
  const ground = new RestingGround('/js/own-ground-worker.bundle.js?v=1', u => { const f = new Fake(u); made.push(f); return f as unknown as Worker; }, restMs);
  ground.onmessage = e => heard.push(e.data);
  ground.postMessage({ type: 'init', root: 'r', railManifestFollows: true });
  ground.postMessage({ type: 'rail-manifest', keys: ['0_0'] });
  return { made, heard, ground };
};
const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
const build = (key: string) => ({ type: 'build', key, lod: 0, gen: 1, detail: 'touch' });

test('ready-made ground needs the reader alone', () => {
  const { made, heard, ground } = start();
  made[0].say({ type: 'ready', finishedGround: 'on' });
  ground.postMessage(build('0_0')); ground.postMessage({ type: 'roads', key: '0_0', gen: 1 }); ground.postMessage({ type: 'evict', keep: [] });
  made[0].say({ type: 'cell', gen: 1, cell: { key: '0_0' } });
  assert.deepEqual([made.map(m => m.url), made[0].sent.map(m => m.type), heard.map(m => m.type)], [['/js/ground-reader-worker.bundle.js?v=1'], ['init', 'build', 'roads', 'evict'], ['ready', 'cell']]);
});

test('what has no file wakes the ground worker, which ends after its last answer', async () => {
  const { made, heard, ground } = start();
  made[0].say({ type: 'ready', finishedGround: 'on' });
  ground.postMessage(build('9_9')); made[0].say({ type: 'cannot', ask: build('9_9') });
  ground.postMessage({ type: 'far', key: 'f', gen: 1 });
  const worker = made[1];
  assert.deepEqual(worker.sent, [{ type: 'init', root: 'r', railManifest: ['0_0'] }, build('9_9'), { type: 'far', key: 'f', gen: 1 }]);
  worker.say({ type: 'ready' }); worker.say({ type: 'patch', gen: 1, cell: { key: '9_9' } }); worker.say({ type: 'cell', gen: 1, cell: { key: '9_9' } });
  await wait(40);
  assert.ok(ground.awake, 'the far block is still to come');
  worker.say({ type: 'far', key: 'f', gen: 1, far: null });
  await wait(40);
  assert.deepEqual([ground.awake, worker.ended, heard.map(m => m.type)], [false, true, ['ready', 'patch', 'cell', 'far']]);
  ground.postMessage({ type: 'far', key: 'g', gen: 1 });
  assert.deepEqual([ground.starts, made[2].sent.map(m => m.type)], [2, ['init', 'far']]);
});

test('files of other ground, or a reader that fails: the ground worker does it all and stays', async () => {
  for (const fail of [(f: Fake) => f.say({ type: 'ready', finishedGround: 'built from other ground code or data' }), (f: Fake) => f.onerror!({ message: 'x' })]) {
    const { made, heard, ground } = start(), warn = console.warn;
    ground.postMessage(build('0_0'));
    console.warn = () => {}; fail(made[0]); console.warn = warn;
    assert.deepEqual([made[0].ended, made[1].sent.map(m => m.type)], [true, ['init', 'build']]);
    made[1].say({ type: 'ready', finishedGround: 'why' }); made[1].say({ type: 'cell', gen: 1, cell: { key: '0_0' } });
    ground.postMessage(build('0_1'));
    await wait(40);
    assert.deepEqual([ground.awake, made.length, made[1].sent.length, heard.map(m => m.type)], [true, 2, 3, ['ready', 'cell']]);
  }
});

test('ending the ground ends both', () => {
  const { made, ground } = start();
  ground.postMessage({ type: 'far', key: 'f', gen: 1 }); ground.terminate();
  assert.deepEqual(made.map(m => m.ended), [true, true]);
});

test('on for touch, by hand with a switch', () => {
  assert.deepEqual([groundReaderOn(true, ''), groundReaderOn(false, ''), groundReaderOn(true, '?groundReader=0'), groundReaderOn(false, '?groundReader=1')], [true, false, false, true]);
  assert.equal(groundReaderUrl('js/own-ground-worker.bundle.js?v=2'), 'js/ground-reader-worker.bundle.js?v=2');
});
