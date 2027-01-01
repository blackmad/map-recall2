/**
 * The building worker only while there is something to build (`?restBuilder=1`, phones; off without it, 1 Jan 2027).
 *
 * A worker is a whole JavaScript machine in the page's process: its memory counts towards the limit at which Safari cleans
 * up the page's own more often, and its clean-ups and compiles share the page's helper threads. With the houses from files
 * (`?finishedHouses=all`) hardly anything is left to build, so the pool is a small worker that reads
 * (finishedHouses/houseReaderWorker.ts), and the building worker starts at the first house that has no file and ends
 * REST_MS after the last.
 */
import type { PoolFailure, PoolMessage } from './workerPool.js';

/** Starting it again costs its script once more, so not between two houses of one street. */
export const REST_MS = 4000;

/** The part of WorkerPool the building layer uses. */
export interface ChunkWorkers {
  readonly size: number; readonly live: number;
  alive(worker: number): boolean;
  post(worker: number, message: unknown, transfer?: Transferable[]): boolean;
  subscribe(onMessage: PoolMessage, onFailure?: PoolFailure): () => void;
  /** The worker that can build, when only one can; the others read. Undefined: every worker does both. */
  readonly builder?: number;
}

export function restBuilderOn(search: string = typeof location !== 'undefined' ? location.search : ''): boolean {
  return new URLSearchParams(search).get('restBuilder') === '1';
}
/** The reading worker's script, beside the building worker's. */
export const readerUrl = (url: string): string => url.replace('three-buildings-worker.bundle.js', 'house-reader-worker.bundle.js');

export class RestingBuilder implements ChunkWorkers {
  /** Starts, for the phone test and the tests. */
  starts = 0;
  private worker: Worker | null = null;
  private open = 0;
  private broken = false;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private readonly heard = new Set<PoolMessage>();
  private readonly failed = new Set<PoolFailure>();
  constructor(private readonly readers: ChunkWorkers, private readonly url: string, private readonly make: (url: string) => Worker = url => new Worker(url), private readonly restMs = REST_MS) {}

  /** After the readers, which keep their numbers: the other layers know them by those. */
  get builder(): number { return this.readers.size; }
  get size(): number { return this.readers.size + 1; }
  get live(): number { return this.readers.live + (this.broken ? 0 : 1); }
  /** Whether it is running now. */
  get awake(): boolean { return !!this.worker; }
  alive(worker: number): boolean { return worker === this.builder ? !this.broken : this.readers.alive(worker); }

  post(worker: number, message: unknown, transfer: Transferable[] = []): boolean {
    if (worker !== this.builder) return this.readers.post(worker, message, transfer);
    clearTimeout(this.timer);
    if (!this.start()) return false;
    this.open++;
    this.worker!.postMessage(message, transfer);
    return true;
  }
  subscribe(onMessage: PoolMessage, onFailure?: PoolFailure): () => void {
    const leave = this.readers.subscribe(onMessage, onFailure);
    this.heard.add(onMessage); if (onFailure) this.failed.add(onFailure);
    return () => { leave(); this.heard.delete(onMessage); if (onFailure) this.failed.delete(onFailure); if (!this.heard.size) this.end(); };
  }

  private start(): boolean {
    if (this.worker) return true;
    if (this.broken) return false;
    try { this.worker = this.make(this.url); } catch (error) { this.fail(error); return false; }
    this.starts++;
    this.worker.onmessage = event => {
      this.open = Math.max(0, this.open - 1);
      const data: unknown = event.data;
      for (const s of this.heard) if (s(data, this.builder)) break;
      clearTimeout(this.timer);
      if (!this.open) this.timer = setTimeout(() => this.end(), this.restMs);
    };
    this.worker.onerror = error => this.fail(error);
    return true;
  }
  private end(): void { clearTimeout(this.timer); this.worker?.terminate(); this.worker = null; this.open = 0; }
  private fail(error: unknown): void {
    console.warn('the building worker failed', error);
    this.broken = true; this.end();
    for (const f of this.failed) f(this.builder, error);
  }
}
