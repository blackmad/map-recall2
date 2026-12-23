// Compresses one painted texture array off the main thread (blockCompress.ts) and hands the levels back.
import { compressArray } from './blockCompress.js';

export interface CompressRequest { id: number; bytes: Uint8Array; size: number; depth: number; channels: 4 | 1 }

const scope = globalThis as unknown as { onmessage: ((e: { data: CompressRequest }) => void) | null; postMessage(m: unknown, transfer: Transferable[]): void };
scope.onmessage = ({ data: { id, bytes, size, depth, channels } }) => {
  const started = performance.now();
  const levels = compressArray(bytes, size, depth, channels);
  scope.postMessage({ id, levels, ms: Math.round(performance.now() - started) }, levels.map(l => l.data.buffer as ArrayBuffer));
};
