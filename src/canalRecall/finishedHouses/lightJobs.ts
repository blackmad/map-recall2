// The jobs of the page's workers that need none of the building code: reading ready-made houses, the city's cells and the
// ground's relief, welding shadow stand-ins, the overview's shapes. The building worker does them on every device; with
// `?restBuilder=1` a small worker of its own does (houseReaderWorker.ts), so the building worker can be ended.
import { MeshoptDecoder } from 'meshoptimizer';
import type { Chunk } from '../threeBuildingMesh.js';
import { answerOverview, isOverviewRequest } from '../ownMap/overviewPool.js';
import { planTiles, plannedTransferables } from '../ownGround/cellTiles.js';
import { answerRelief, isReliefRequest } from '../ownGround/reliefDecode.js';
import { answerStandIn, isStandInRequest } from '../rendererShared/shadowStandIns.js';
import { WorldCellWorkerHost, isWorldRequest } from '../world/worldCells.js';
import { isFar, onlyThese, readFar } from './farChunk.js';
import { emptyChunk, readChunk } from './finishedChunk.js';

/** What every chunk job carries, built or read. */
export interface ChunkJob { key: string; gen: number; appearanceRevision?: string; hostOpeningRevision?: string; surveyedEnvelopeRevision?: string; /** Facade tiles per side and the smallest chunk worth cutting (cellTiles.ts planTiles). */ tiles?: number; tileMin?: number }
/** A ready-made chunk, gzipped; no bytes: one with nothing to draw. `houses`: for a far shell, the marks of the houses the page has (farChunk.ts). */
export interface FinishedJob extends ChunkJob { finished: Uint8Array; houses?: number[] }

const post = (message: unknown, transfer?: Transferable[]): void => (self as unknown as Worker).postMessage(message, transfer ?? []);

/** Answers a chunk job. The tiles' x/y partition is cut here; the main thread's ground lift leaves x and y alone (threeBuildingsBrowser.ts install). */
export function postChunk(job: ChunkJob, t0: number, chunk: Chunk, boundParentIds: readonly string[], neighbours?: readonly number[], more: readonly ArrayBufferView[] = []): void {
  const { key, gen, appearanceRevision, hostOpeningRevision, surveyedEnvelopeRevision, tiles: n = 0 } = job;
  const tiles = n > 1 ? { n, plan: planTiles(chunk.positions, chunk.indices, n, job.tileMin ?? 0, 3, chunk.ranges) } : undefined;
  const buffers = [chunk.positions, chunk.uvs, chunk.layers, chunk.tints, chunk.accents, chunk.indices, ...(chunk.thin ? [chunk.thin] : []), ...more].map(a => a.buffer as ArrayBuffer);
  post({ key, gen, appearanceRevision, hostOpeningRevision, surveyedEnvelopeRevision, boundParentIds, chunk, ms: performance.now() - t0, tiles, neighbours }, [...buffers, ...plannedTransferables(tiles?.plan)]);
}

/** As groundStore.ts maybeGunzip, which would bring the ground with it. */
async function gunzip(bytes: Uint8Array): Promise<Uint8Array> {
  return new Uint8Array(await new Response(new Blob([bytes as BlobPart]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
}
async function readFinished(job: FinishedJob): Promise<void> {
  const t0 = performance.now();
  try {
    if (!job.finished.length) { postChunk(job, t0, emptyChunk(), []); return; }
    const [bytes] = await Promise.all([gunzip(job.finished), MeshoptDecoder.ready]);
    if (!isFar(bytes)) { postChunk(job, t0, readChunk(bytes, MeshoptDecoder), []); return; }
    const { from, ...whole } = readFar(bytes), chunk = from && onlyThese(whole, from, job.houses ?? []);
    if (!chunk) throw new Error('a house the file does not know');
    postChunk(job, t0, chunk, [], from.neighbours);
  } catch { post({ key: job.key, gen: job.gen, unread: true }); }
}

/** Takes a message and says whether it was one of these jobs. */
export function lightJobs(): (data: unknown) => boolean {
  // world-v1 (`?world=v1`): the streamer's cell reads (fetch, inflate, decode, decoded-cell cache) run here, off the
  // main thread, and come back as batches of styled features (world/worldCells.ts).
  const world = new WorldCellWorkerHost(post);
  return data => {
    if (isWorldRequest(data)) world.handle(data);
    else if (isReliefRequest(data)) answerRelief(data, post);
    else if (isStandInRequest(data)) answerStandIn(data, post);
    else if (isOverviewRequest(data)) void answerOverview(data, post);
    else if ((data as FinishedJob | null)?.finished) void readFinished(data as FinishedJob);
    else return false;
    return true;
  };
}
