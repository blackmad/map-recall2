// node --import tsx --test src/canalRecall/look/atlasPaint.test.ts
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { atlasWorkerName, atlasWorkerUrl, paintAtlasInWorker, type AtlasPaintReply, type AtlasWorkerJob } from './atlasPaint.ts';

test('the worker sits beside the building bundle and carries its stamp and the page query', () => {
  assert.equal(atlasWorkerUrl('https://x/js/three-buildings.bundle.js?v=9', '?doorRecess=0'), 'https://x/js/look-atlas-worker.bundle.js?v=9&doorRecess=0');
  assert.equal(atlasWorkerUrl('https://x/js/three-buildings.bundle.js', ''), 'https://x/js/look-atlas-worker.bundle.js');
  assert.equal(atlasWorkerUrl('', '?a=1'), '');
});

test('the page switches travel in the worker name, objects and functions left out', () => {
  const env = JSON.parse(atlasWorkerName({ __canalRecallCityGlass: false, __canalRecallWallK: 2, __canalRecallWorkerPool: {}, other: true }, 'https://x/ride', true));
  assert.deepEqual(env, { baseURI: 'https://x/ride', coarse: true, globals: { __canalRecallCityGlass: false, __canalRecallWallK: 2 } });
});

const g = globalThis as Record<string, unknown>;
const saved = ['Worker', 'OffscreenCanvasRenderingContext2D', 'document', 'Image', 'location'].map(k => [k, Object.getOwnPropertyDescriptor(g, k)] as const);
afterEach(() => { for (const [k, d] of saved) if (d) Object.defineProperty(g, k, d); else delete g[k]; });

/** A page whose brick photo does not load, and a worker that answers with `reply` (null: it fails). */
function page(reply: AtlasPaintReply | null, search = '?earlyLoad=1'): { make: (url: string) => Worker; jobs: AtlasWorkerJob[]; ended: () => number } {
  const jobs: AtlasWorkerJob[] = [];
  let ended = 0;
  const set = (k: string, value: unknown) => Object.defineProperty(g, k, { value, configurable: true, writable: true });
  set('Worker', class {}); set('OffscreenCanvasRenderingContext2D', class {}); set('document', { baseURI: 'https://x/ride' }); set('location', { search });
  set('Image', class { src = ''; async decode() { throw new Error('no picture'); } });
  const make = () => {
    const worker = {
      onmessage: null as ((e: unknown) => void) | null, onerror: null as ((e: unknown) => void) | null,
      postMessage(job: AtlasWorkerJob) { jobs.push(job); queueMicrotask(() => (reply ? worker.onmessage?.({ data: reply }) : worker.onerror?.({ message: 'broken' }))); },
      terminate() { ended++; },
    };
    return worker as unknown as Worker;
  };
  return { make, jobs, ended: () => ended };
}
const JOB = { look: 'photo', size: 128, slotLayers: true } as const, SRC = 'https://x/js/three-buildings.bundle.js';

test('the painted arrays come back and the worker ends', async () => {
  const atlas = { colour: new Uint8Array(4), mask: new Uint8Array(2), size: 1, layers: 1, total: 1 };
  const p = page({ atlas });
  assert.equal(await paintAtlasInWorker(SRC, JOB, p.make), atlas);
  assert.equal(p.ended(), 1);
  assert.deepEqual(p.jobs, [{ ...JOB, brick: undefined }]);
});

test('null, so the page paints, when the worker fails, the painter throws or a desktop has not asked', async () => {
  const warn = console.warn; console.warn = () => {};
  try {
    for (const reply of [null, { error: 'drum radius' }]) {
      const p = page(reply);
      assert.equal(await paintAtlasInWorker(SRC, JOB, p.make), null);
      assert.equal(p.ended(), 1);
    }
    for (const search of ['', '?earlyLoad=1&atlasWorker=0']) {
      const off = page({ error: 'unused' }, search);
      assert.equal(await paintAtlasInWorker(SRC, JOB, off.make), null);
      assert.equal(off.jobs.length, 0);
    }
  } finally { console.warn = warn; }
});
