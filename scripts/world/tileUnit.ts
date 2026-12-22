/**
 * Tiles through the default runtime path (pipeline.ts loadTile) as worker tasks (pool.ts): one tile in, its rows out.
 * Unless `sourceBags` (--debug, --no-policy), a row's raw feature comes back with the geometry alone: a runtime cell
 * carries the styled bag only, and the city's source bags cost the main thread as much again to receive.
 */
import './useBrowserMath.js'; // first: the browser's Math.cos/sin (browserMath.ts)
import { parentPort, workerData } from 'node:worker_threads';
import { gameChain, loadTile, type Row, type TileStats } from './pipeline.js';

export type TileResult = { rows: Row[]; stats: TileStats; styledChanged: number };
const { sourceBags } = workerData as { sourceBags: boolean };
const chain = gameChain();
parentPort!.on('message', async (tile: string) => {
  try {
    const stats: TileStats = { sourceFeatures: 0, droppedNested: 0, noCell: 0, geometryChangedByDecorator: 0 };
    const full = await loadTile(tile, chain, stats), styledChanged = full.filter(r => r.styled !== r.raw).length;
    const rows = sourceBags ? full : full.map(r => ({ ...r, raw: { type: 'Feature' as const, properties: {}, geometry: r.raw.geometry } }));
    parentPort!.postMessage({ ok: true, result: { rows, stats, styledChanged } satisfies TileResult });
  } catch (e) { parentPort!.postMessage({ ok: false, error: e instanceof Error ? e.stack ?? e.message : String(e) }); }
});
