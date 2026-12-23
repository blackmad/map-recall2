// The worker half of roadWorldClient.ts: one job, one packed record.
import type { RoadWorldJob, RoadWorldReply } from './roadWorldClient.ts';
import { buildRoadWorld, recordBuffers } from './roadWorldJob.ts';

const scope = globalThis as unknown as { onmessage: ((event: MessageEvent<RoadWorldJob>) => void) | null; postMessage(reply: RoadWorldReply, transfer?: Transferable[]): void };

scope.onmessage = event => {
  try {
    const started = performance.now(), record = buildRoadWorld(event.data);
    scope.postMessage({ record, ms: Math.round(performance.now() - started) }, recordBuffers(record));
  } catch (error) {
    scope.postMessage({ error: String((error as Error)?.message ?? error) });
  }
};
