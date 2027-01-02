/**
 * The ground worker only while there is ground to build (phones, 2 Jan 2027; `?groundReader=0`: always, as before).
 *
 * With ready-made ground (finishedGround.ts) a ride reads files and builds nothing, but the ground worker stays: a whole
 * JavaScript machine with 2 MB of code, its tables and its garbage, about 110 MB of the 2 GB an iPhone gives the page. So
 * a small worker reads the files (groundReaderWorker.ts), and the ground worker starts at the first thing without a
 * file (a far block seen from above, a square that is missing) and ends REST_MS after its last. To the page it is one worker.
 */
import { REST_MS } from '../engine/restingBuilder.js';
import type { CellDetail } from './groundCell.js';

export type GroundAsk =
  | { type: 'build'; key: string; lod: 0 | 1; gen: number; detail?: CellDetail; pieces?: string; patch?: [number, number, number, number] }
  | { type: 'roads'; key: string; gen: number };

/** What the page uses of a worker. */
export interface GroundWorkerLike { onmessage: ((event: MessageEvent) => void) | null; onerror: ((event: ErrorEvent) => void) | null; postMessage(message: unknown): void; terminate(): void }

/** On for touch devices with ready-made ground; `?groundReader=0|1` decides by hand. */
export function groundReaderOn(touch: boolean, search: string = (globalThis as { location?: { search?: string } }).location?.search ?? ''): boolean {
  const asked = new URLSearchParams(search).get('groundReader');
  return asked === '0' ? false : asked === '1' ? true : touch;
}
export const groundReaderUrl = (url: string): string => url.replace('own-ground-worker.bundle.js', 'ground-reader-worker.bundle.js');

type Message = { type: string; key?: string; roads?: string; far?: unknown; finishedGround?: string; ask?: GroundAsk; keys?: string[] | null } & Record<string, unknown>;

export class RestingGround implements GroundWorkerLike {
  onmessage: ((event: MessageEvent) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;
  /** Times the ground worker was started, for the tests and the diagnostics. */
  starts = 0;
  private reader: Worker | null = null;
  private builder: Worker | null = null;
  private init: Message | null = null;
  private railKeys: string[] | null | undefined;
  /** Asked of the ground worker and not answered. */
  private open = 0;
  /** Asked of the reader and not answered, for when it fails. */
  private readonly reading = new Map<string, GroundAsk>();
  /** No files for this page: the ground worker does everything and stays. */
  private stays = false;
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor(private readonly url: string, private readonly make: (url: string) => Worker = u => new Worker(u), private readonly restMs = REST_MS) {
    const reader = this.reader = make(groundReaderUrl(url));
    reader.onmessage = event => this.fromReader(event);
    reader.onerror = event => { console.warn('the ground reader failed', event.message); this.withoutReader(); };
  }
  /** Whether the ground worker is running now. */
  get awake(): boolean { return !!this.builder; }

  postMessage(message: unknown): void {
    const msg = message as Message;
    switch (msg.type) {
      case 'init': this.init = msg; this.reader?.postMessage(msg); if (this.stays) this.wake(); return;
      case 'rail-manifest': this.railKeys = msg.keys ?? null; this.builder?.postMessage(msg); return;
      case 'evict': this.reader?.postMessage(msg); this.builder?.postMessage(msg); return;
      case 'build': case 'roads': {
        const ask = message as GroundAsk;
        if (!this.reader) { this.build(ask); return; }
        this.reading.set(`${ask.type} ${ask.key}`, ask);
        this.reader.postMessage(ask);
        return;
      }
      default: this.build(msg);
    }
  }
  terminate(): void { clearTimeout(this.timer); this.reader?.terminate(); this.reader = null; this.end(); this.reading.clear(); }

  private fromReader(event: MessageEvent): void {
    const msg = event.data as Message;
    if (msg.type === 'cannot') { this.reading.delete(`${msg.ask!.type} ${msg.ask!.key}`); this.build(msg.ask!); return; }
    if (msg.type === 'cell') this.reading.delete(`build ${(msg.cell as { key: string }).key}`);
    if (msg.type === 'roads') this.reading.delete(`roads ${msg.key}`);
    if (msg.type === 'ready' && msg.finishedGround !== 'on') { this.withoutReader(); return; } // the ground worker says itself that it is ready, and why it builds
    this.onmessage?.(event);
  }
  /** As if there were only the ground worker, from here on. */
  private withoutReader(): void {
    if (this.stays) return;
    this.stays = true;
    this.reader?.terminate(); this.reader = null;
    if (this.init) this.wake();
    for (const ask of this.reading.values()) this.build(ask);
    this.reading.clear();
  }

  private build(message: unknown): void {
    clearTimeout(this.timer);
    this.wake();
    this.open++;
    this.builder?.postMessage(message);
  }
  private wake(): void {
    if (this.builder) return;
    const worker = this.builder = this.make(this.url);
    this.starts++;
    worker.onmessage = event => {
      const msg = event.data as Message;
      if (msg.type === 'ready' && !this.stays) return; // the page has had the reader's
      // A patch is the first part of a cell still to come; an error without a name is a remark.
      if (msg.type === 'cell' || msg.type === 'roads' || msg.type === 'far' || (msg.type === 'error' && (msg.key || msg.roads || msg.far))) this.open = Math.max(0, this.open - 1);
      this.onmessage?.(event);
      clearTimeout(this.timer);
      if (!this.open && !this.stays) this.timer = setTimeout(() => this.end(), this.restMs);
    };
    worker.onerror = event => this.onerror?.(event);
    const { railManifestFollows, ...init } = this.init ?? { type: 'init' };
    // The page hands its rail list over once; a worker that starts later gets it with its settings.
    worker.postMessage(railManifestFollows ? this.railKeys === undefined ? this.init : { ...init, ...(this.railKeys ? { railManifest: this.railKeys } : {}) } : init);
  }
  private end(): void { clearTimeout(this.timer); this.builder?.terminate(); this.builder = null; this.open = 0; }
}
