import { test } from 'node:test';
import assert from 'node:assert/strict';
import { connectFerryGraph } from '../ferry/network.ts';
import { buildRoadGraph } from './roadGraph.ts';
import { buildRoadSpatialIndex } from './roadSurface.ts';
import { packRoadWorld, roadSegmentsFingerprint, type PackedRoadWorld, type RoadWorldSegment } from './roadWorldCache.ts';
import { buildRoadWorldInWorker, roadWorkerUrl, roadWorldJobOf, type RoadWorldJob, type RoadWorldReply } from './roadWorldClient.ts';
import { buildRoadWorld, recordBuffers } from './roadWorldJob.ts';
import { walkLinkCostScale } from './walkBridges.ts';

const OPTIONS = { mergeSize: 18, junctionStitchRadius: 10, cellSize: 100 };
/** A street grid with near-miss ends, a walk link and a ferry between two of its corners. */
const segments: RoadWorldSegment[] = [];
for (let i = 0; i < 12; i++) {
  segments.push({ points: Array.from({ length: 9 }, (_, k) => ({ x: k * 60, y: i * 70 + (k % 3) })), width: 9 + (i % 3) * 5, name: `row ${i}`, wayId: `r${i}`, type: 'residential' });
  segments.push({ points: [{ x: i * 45 + 7, y: 6 + (i % 4) }, { x: i * 45 + 7, y: 390 }, { x: i * 45 + 9, y: 777 }], width: 13, name: `column ${i}`, wayId: `c${i}`, type: 'service' });
}
segments.push({ points: [{ x: 480, y: 770 }, { x: 600, y: 800 }], width: 6, name: '', wayId: 'steps', type: 'steps', walkBike: true, walkKind: 'carry' });
segments.push({ points: [{ x: 481, y: 1 }, { x: 700, y: 300 }, { x: 601, y: 798 }], width: 45, name: '', type: 'ferry', ferryLink: { id: 'F3:a:b' } });
const print = roadSegmentsFingerprint(segments);

/** As road-network.js builds it on the page. */
function onPage(): PackedRoadWorld {
  const land = segments.map(s => (s.type === 'ferry' ? { ...s, points: [] } : s)) as { points: { x: number; y: number }[]; width: number }[];
  const street = buildRoadGraph<unknown>(land.map((s, i) => ({ points: s.points, width: s.width, metadata: { segmentIndex: i }, ...(segments[i].walkBike ? { costScale: walkLinkCostScale(segments[i]) } : {}) })), OPTIONS);
  const graph = connectFerryGraph(street, segments);
  return packRoadWorld(graph, buildRoadSpatialIndex(land, OPTIONS.cellSize, graph.connectors), print, land);
}

test('the worker builds exactly what the page builds', () => {
  const job = structuredClone(roadWorldJobOf(segments, OPTIONS, print)), page = onPage();
  assert.ok(page.graph.linkMetadata.size > 0, 'fixture: the ferry is linked');
  assert.ok(page.graph.connectorSeg.length > 0, 'fixture: a near-miss end is stitched');
  assert.deepEqual(buildRoadWorld(job), page);
});

test('the worker sits beside the graph bundle, and ?roadWorker=0 turns it off', () => {
  assert.equal(roadWorkerUrl('https://x/js/road-graph.bundle.js?v=2', '?a=1'), 'https://x/js/road-world-worker.bundle.js?v=2');
  assert.equal(roadWorkerUrl('https://x/js/road-graph.bundle.js', '?a=1&roadWorker=0'), '');
  assert.equal(roadWorkerUrl('', ''), '');
});

const SRC = 'https://x/js/road-graph.bundle.js';
function fakeWorker(answer: (job: RoadWorldJob) => RoadWorldReply | null) {
  const state = { ended: 0 };
  const make = () => {
    const worker = {
      onmessage: null as ((e: { data: RoadWorldReply }) => void) | null, onerror: null,
      postMessage(job: RoadWorldJob, transfer: Transferable[]) {
        const got = structuredClone(job, { transfer: transfer as never }), reply = answer(got);
        if (reply) queueMicrotask(() => worker.onmessage?.({ data: reply.record ? structuredClone(reply, { transfer: recordBuffers(reply.record) }) : reply }));
      },
      terminate() { state.ended++; },
    };
    return worker as unknown as Worker;
  };
  return { make, state };
}

test('the record comes back through the worker and the worker ends', async () => {
  const w = fakeWorker(job => ({ record: buildRoadWorld(job), ms: 1 }));
  assert.deepEqual(await buildRoadWorldInWorker(segments, OPTIONS, print, undefined, w.make, SRC), onPage());
  assert.equal(w.state.ended, 1);
});

test('null, so the page builds, when the worker fails or nobody waits any more', async () => {
  const warn = console.warn; console.warn = () => {};
  try {
    const broken = fakeWorker(() => ({ error: 'no memory' })), silent = fakeWorker(() => null);
    assert.equal(await buildRoadWorldInWorker(segments, OPTIONS, print, undefined, broken.make, SRC), null);
    assert.equal(await buildRoadWorldInWorker(segments, OPTIONS, print, () => true, silent.make, SRC), null);
    assert.equal(await buildRoadWorldInWorker(segments, OPTIONS, print, undefined, () => { throw new Error('blocked'); }, SRC), null);
    assert.deepEqual([broken.state.ended, silent.state.ended], [1, 1]);
  } finally { console.warn = warn; }
});
