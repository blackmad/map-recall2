// The small ground worker of phones (restingGround.ts): sends ready-made cells (finishedGround.ts) as the ground worker
// would, with a fraction of its code and none of its data. What has no file goes back as `cannot`, for the ground worker.
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { cutCell, pieceTileGrid } from './cellPieces.js';
import { cellTileGrid, layerTiles, tileTransferables } from './cellTiles.js';
import { cellGpuTransferables } from './compactMesh.js';
import { finishedFrom, finishedName, groundSign, type FinishedFrom, type FinishedGround } from './finishedGround.js';
import { httpFetchBytes } from './groundStore.js';
import type { CellDetail } from './groundCell.js';
import type { GroundAsk } from './restingGround.js';

interface Init { type: 'init'; root: string; finishedGround?: FinishedFrom; detail?: CellDetail; tiles?: number; nearTiles?: number; tileMin?: number; index?: number; pageOrigin?: number }
type In = Init | GroundAsk | { type: 'evict'; keep: string[] };

const ctx = self as unknown as { postMessage(message: unknown, transfer?: Transferable[]): void; onmessage: ((event: MessageEvent<In>) => void) | null };
let files: FinishedGround | null = null, init: Init | null = null, ready: Promise<void> = Promise.resolve(), clockOffset = 0;

/** As groundWorker.ts sendFinished: the same message, so the page can't tell them apart. */
async function send(ask: GroundAsk & { type: 'build' }, askedAt: number): Promise<void> {
  const detail = ask.detail ?? (init!.detail === 'touch' ? 'touch' : 'full'), name = finishedName(ask.key, ask.lod, detail);
  const whole = (v: number | undefined) => Math.max(0, Math.floor(v ?? 0));
  const t0 = performance.now();
  await MeshoptDecoder.ready;
  let cell = await files!.take(name, MeshoptDecoder);
  if (ask.pieces) cell = cutCell(cell, ask.pieces);
  const t1 = performance.now(), tiles = whole(init!.tiles);
  if (tiles > 1) cell.tiles = layerTiles(cell.layers, pieceTileGrid(cellTileGrid(tiles, whole(init!.nearTiles), cell.lod, cell.detail), cell.pieces), Math.max(0, init!.tileMin ?? 0));
  const timing = { finished: true, waitMs: Math.round(t0 - askedAt), inputMs: Math.round(t1 - t0), buildMs: 0, tileMs: Math.round(performance.now() - t1), worker: init!.index ?? 0, queuedBehind: 0, askedAt: Math.round(askedAt + clockOffset), startAt: Math.round(t0 + clockOffset) };
  ctx.postMessage({ type: 'cell', gen: ask.gen, cell, railFetch: 'finished', timing }, [...cellGpuTransferables(cell), ...tileTransferables(cell.tiles)]);
}

// One cell at a time, in the order asked: the page asks for the next when it has the last.
let last: Promise<void> = Promise.resolve();
async function answer(ask: GroundAsk, askedAt: number): Promise<void> {
  await ready;
  if (ask.type === 'roads' && files?.has(ask.key)) { ctx.postMessage({ type: 'roads', gen: ask.gen, key: ask.key, far: null, inputMs: 0, buildMs: 0, worker: init!.index ?? 0 }); return; }
  if (ask.type === 'build' && files?.ask(finishedName(ask.key, ask.lod, ask.detail ?? (init!.detail === 'touch' ? 'touch' : 'full')))) {
    try { await send(ask, askedAt); return; } catch (error) { ctx.postMessage({ type: 'error', message: `finished ${ask.key}: ${String((error as Error)?.message ?? error)}` }); }
  }
  ctx.postMessage({ type: 'cannot', ask });
}

ctx.onmessage = ({ data: msg }) => {
  if (msg.type === 'init') {
    const t0 = performance.now();
    init = msg;
    clockOffset = typeof msg.pageOrigin === 'number' ? performance.timeOrigin - msg.pageOrigin : 0;
    files = finishedFrom(msg.finishedGround, groundSign(msg), httpFetchBytes(msg.root), async path => {
      const r = await fetch(`${msg.root}/${path}`);
      if (!r.ok) throw new Error(`${path}: ${r.status}`);
      return new Uint8Array(await r.arrayBuffer());
    });
    ready = (files?.init() ?? Promise.resolve()).then(() => ctx.postMessage({ type: 'ready', index: msg.index ?? 0, finishedGround: files ? files.off ?? 'on' : 'no files on this connection', initMs: Math.round(performance.now() - t0) }));
  } else if (msg.type === 'evict') files?.forget(new Set(msg.keep));
  else if (msg.type === 'roads') void answer(msg, performance.now());
  else if (msg.type === 'build') { const at = performance.now(); last = last.then(() => answer(msg, at)); }
};
