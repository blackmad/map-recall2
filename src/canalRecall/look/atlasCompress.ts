// Swaps the painted facade arrays for block-compressed copies once a worker has made them (lane lively-light 2026-12-22).
//
// The plain arrays still go up first, so nothing waits: the city draws at once and the compressed pair replaces them a
// few seconds later, colour as BC7 (a quarter of RGBA8) and the mask as BC4 (half of R8). `?texCompress=0` keeps the
// plain arrays; so does any page whose GPU has neither format (phones) or that keeps CPU levels for a probe.
import { compressedBytes, type CompressedLevel } from './blockCompress.js';
import type { CompressRequest } from './atlasCompressWorker.js';

export const TEX_COMPRESS_DEFAULT = true;

/** `?texCompress=0|1` (or `window.__canalRecallTexCompress`). */
export function texCompressEnabled(search?: string): boolean {
  const g = globalThis as { __canalRecallTexCompress?: unknown; location?: { search?: string } };
  const asked = g.__canalRecallTexCompress ?? /[?&]texCompress=([^&]*)/.exec(search ?? g.location?.search ?? '')?.[1];
  if (asked === undefined) return TEX_COMPRESS_DEFAULT;
  return !(asked === false || asked === '0' || asked === 'false' || asked === 'off');
}

/** The worker beside a bundle, with the bundle's own `?v=` stamp. */
export function compressWorkerUrl(bundleSrc: string): string {
  try { const u = new URL(bundleSrc); u.pathname = u.pathname.replace(/[^/]+$/, 'texture-compress-worker.bundle.js'); return u.href; } catch { return ''; }
}

/** Both formats, by the renderer's own extension list. */
export function canCompress(renderer: any): boolean {
  try { return !!renderer?.extensions?.has?.('EXT_texture_compression_bptc') && !!renderer.extensions.has('EXT_texture_compression_rgtc'); } catch { return false; }
}

const queue = { worker: null as Worker | null, next: 1, waiting: new Map<number, (levels: CompressedLevel[] | null, ms: number) => void>() };

/** Compress an array in the worker; null when there is no worker or it failed. The bytes are copied, not taken. */
export function compressInWorker(url: string, bytes: Uint8Array, size: number, depth: number, channels: 4 | 1): Promise<{ levels: CompressedLevel[]; ms: number } | null> {
  if (!url || typeof Worker === 'undefined') return Promise.resolve(null);
  const fail = () => { for (const done of queue.waiting.values()) done(null, 0); queue.waiting.clear(); queue.worker?.terminate(); queue.worker = null; };
  try {
    if (!queue.worker) {
      queue.worker = new Worker(url);
      queue.worker.onmessage = ({ data }) => {
        queue.waiting.get(data.id)?.(data.levels, data.ms); queue.waiting.delete(data.id);
        // Used once or twice a visit: an idle worker would keep its heap (the size of the atlas) for nothing.
        if (!queue.waiting.size) { queue.worker?.terminate(); queue.worker = null; }
      };
      queue.worker.onerror = fail;
    }
    const id = queue.next++;
    return new Promise(resolve => {
      queue.waiting.set(id, (levels, ms) => resolve(levels && { levels, ms }));
      queue.worker!.postMessage({ id, bytes, size, depth, channels } satisfies CompressRequest);
    });
  } catch { fail(); return Promise.resolve(null); }
}

function releaseLevels(texture: { mipmaps: { data: unknown }[] }): void { for (const m of texture.mipmaps) m.data = null; }

/** A compressed twin of a painted array texture: same wrap, filters and anisotropy, its own full mip chain. */
export function compressedTexture(THREE: any, plain: any, levels: CompressedLevel[], depth: number, channels: 4 | 1): any {
  const t = new THREE.CompressedArrayTexture(levels, levels[0].width, levels[0].height, depth, channels === 4 ? THREE.RGBA_BPTC_Format : THREE.RED_RGTC1_Format, THREE.UnsignedByteType);
  t.wrapS = plain.wrapS; t.wrapT = plain.wrapT; t.minFilter = plain.minFilter; t.magFilter = plain.magFilter; t.anisotropy = plain.anisotropy;
  t.colorSpace = plain.colorSpace; t.generateMipmaps = false;
  // `bytes` is level 0's, as on the plain arrays (their readers add the mips' third).
  t.userData = { bytes: levels[0].data.byteLength, compressedBytes: compressedBytes(levels) };
  t.onUpdate = releaseLevels; t.needsUpdate = true;
  return t;
}

export interface CompressStats { arrays: number; workerMs: number; plainMB: number; compressedMB: number; failed: number }
/** What this page's compression did (diagnostics: `window.__canalRecallTexCompressStats`). */
export function compressStats(): CompressStats {
  const g = globalThis as { __canalRecallTexCompressStats?: CompressStats };
  return g.__canalRecallTexCompressStats ??= { arrays: 0, workerMs: 0, plainMB: 0, compressedMB: 0, failed: 0 };
}

/**
 * Compress a painted colour and mask pair and hand the twins to `swap`, which binds them and disposes the plain ones.
 * Call it right after the pair is made: the CPU bytes go away at the pair's first upload.
 */
export async function compressPair(THREE: any, url: string, pair: { colour: any; mask: any }, swap: (twins: { colour: any; mask: any }) => void): Promise<void> {
  const { width: size, depth, data } = pair.colour.image, mask = pair.mask.image.data as Uint8Array | null;
  if (!data || !mask || size & (size - 1) || pair.mask.format !== THREE.RedFormat) return;
  const plain = (data.byteLength + mask.byteLength) * 4 / 3;
  const [colour, red] = await Promise.all([compressInWorker(url, data, size, depth, 4), compressInWorker(url, mask, size, depth, 1)]);
  const stats = compressStats();
  if (!colour || !red) { stats.failed++; return; }
  stats.arrays += 2; stats.workerMs += colour.ms + red.ms; stats.plainMB += plain / 1048576;
  stats.compressedMB += (compressedBytes(colour.levels) + compressedBytes(red.levels)) / 1048576;
  swap({ colour: compressedTexture(THREE, pair.colour, colour.levels, depth, 4), mask: compressedTexture(THREE, pair.mask, red.levels, depth, 1) });
}
