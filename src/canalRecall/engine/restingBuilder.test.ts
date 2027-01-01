import assert from 'node:assert/strict';
import { test } from 'node:test';
import { RestingBuilder, readerUrl, restBuilderOn, type ChunkWorkers } from './restingBuilder.js';

class Fake { onmessage: ((e: { data: unknown }) => void) | null = null; onerror: ((e: unknown) => void) | null = null; sent: unknown[] = []; ended = false; postMessage(m: unknown) { this.sent.push(m); } terminate() { this.ended = true; } }
const readers = () => { const posts: unknown[] = []; return { posts, size: 1, live: 1, alive: (w: number) => w === 0, post: (_w: number, m: unknown) => { posts.push(m); return true; }, subscribe: () => () => {} } satisfies ChunkWorkers & { posts: unknown[] }; };
const wait = (ms: number) => new Promise(r => setTimeout(r, ms));

test('the building worker starts with the first job, and ends a while after the last answer', async () => {
  const made: Fake[] = [], small = readers(), heard: unknown[] = [];
  const all = new RestingBuilder(small, 'b.js', () => { const f = new Fake(); made.push(f); return f as unknown as Worker; }, 20);
  all.subscribe((d, w) => { heard.push([d, w]); return true; });
  assert.deepEqual([all.size, all.live, all.builder, all.alive(1), all.awake, made.length], [2, 2, 1, true, false, 0]);
  all.post(0, 'read');
  assert.deepEqual([small.posts, made.length], [['read'], 0]);
  all.post(1, 'a'); all.post(1, 'b');
  made[0].onmessage!({ data: 'A' });
  await wait(40);
  assert.ok(all.awake, 'one answer is still to come');
  made[0].onmessage!({ data: 'B' });
  assert.ok(all.awake);
  await wait(40);
  assert.deepEqual([all.awake, made[0].ended, heard], [false, true, [['A', 1], ['B', 1]]]);
  all.post(1, 'c');
  assert.deepEqual([all.starts, made[1].sent], [2, ['c']]);
});

test('a building worker that fails is reported once and not started again', () => {
  const made: Fake[] = [], lost: number[] = [];
  const all = new RestingBuilder(readers(), 'b.js', () => { const f = new Fake(); made.push(f); return f as unknown as Worker; });
  all.subscribe(() => true, w => lost.push(w));
  all.post(1, 'a'); const warn = console.warn; console.warn = () => {}; made[0].onerror!('x'); console.warn = warn;
  assert.deepEqual([lost, all.alive(1), all.live, all.post(1, 'b'), made.length], [[1], false, 1, false, 1]);
});

test('off without its switch; the reader stands beside the building worker', () => {
  assert.deepEqual(['', '?restBuilder=0', '?restBuilder=1'].map(restBuilderOn), [false, false, true]);
  assert.equal(readerUrl('https://x/js/three-buildings-worker.bundle.js?v=3&look=a'), 'https://x/js/house-reader-worker.bundle.js?v=3&look=a');
});
