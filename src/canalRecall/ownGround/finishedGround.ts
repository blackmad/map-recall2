/**
 * Finished ground cells in the worker (`?finishedGround=1`, a trial, off by default): a cell listed in
 * finished-ground/index.json is fetched and unpacked (finishedCell.ts) instead of built, so nothing of its own data is
 * read. The files hold what this worker would have sent for the settings in the index; with any other setting, a
 * missing file or one that does not read, the cell is built as always. Written by scripts/own-ground/build-finished-ground.ts.
 */
import type { BuiltCell, CellDetail } from './groundCell.js';
import { readFinishedCell, type FinishedDecoder } from './finishedCell.js';

export const FINISHED_EXTRACT = 'finished-ground';
/** `cells` lists `<key>.lod<lod>.<detail>`; `build` names one publication and is part of every file's address. */
export interface FinishedIndex { version: 1; build: string; sign: string; cells: string[] }

/** `?finishedGround=1` (or `window.__canalRecallFinishedGround = true`). */
export function finishedGroundFlag(): boolean {
  const g = globalThis as { __canalRecallFinishedGround?: boolean; location?: { search?: string } };
  return typeof g.__canalRecallFinishedGround === 'boolean' ? g.__canalRecallFinishedGround : /[?&]finishedGround=(1|true|on)\b/.test(g.location?.search ?? '');
}

/** The fields of a worker's init that cannot change a cell's surface: where and how it runs, the far ring, the tiles. */
const NOT_THE_GROUND = new Set(['type', 'root', 'index', 'pageOrigin', 'sharePort', 'finishedGround', 'light', 'groundLook', 'farRails', 'farRailDrape', 'parallelInit', 'planShare', 'railRetry', 'railManifest', 'railManifestFollows', 'compact', 'detail', 'tiles', 'nearTiles', 'tileMin']);
/** The settings a cell is built with, as text: equal text, equal ground (of the same data). An unknown new field counts. */
export function groundSign(init: object): string {
  return JSON.stringify(Object.entries(init).filter(([k, v]) => !NOT_THE_GROUND.has(k) && v !== undefined).sort(([a], [b]) => a < b ? -1 : 1));
}

export const finishedName = (key: string, lod: 0 | 1, detail: CellDetail): string => `${key}.lod${lod}.${detail}`;

export class FinishedGround {
  private build = '';
  private names: ReadonlySet<string> = new Set();
  /** Why no cell is taken from a file; null when they are. */
  off: string | null = 'index not read';
  private readonly asked = new Map<string, Promise<Uint8Array>>();
  constructor(private readonly read: (path: string) => Promise<Uint8Array>, private readonly sign: string) {}

  async init(): Promise<void> {
    try {
      const index = JSON.parse(new TextDecoder().decode(await this.read(`${FINISHED_EXTRACT}/index.json`))) as FinishedIndex;
      if (index.version !== 1) { this.off = `index version ${index.version}`; return; }
      if (index.sign !== this.sign) { this.off = 'built with other settings'; return; }
      this.build = index.build; this.names = new Set(index.cells); this.off = null;
    } catch (error) { this.off = String((error as Error)?.message ?? error); }
  }

  /** Whether cell `key` has a file for near or far, at either detail. */
  has(key: string): boolean { return [0, 1].some(lod => this.names.has(finishedName(key, lod as 0 | 1, 'full')) || this.names.has(finishedName(key, lod as 0 | 1, 'touch'))); }

  /** Starts fetching a cell's file ahead of its turn. False: there is none, build it. */
  ask(name: string): boolean {
    if (!this.names.has(name)) return false;
    if (!this.asked.has(name)) { const file = this.read(`${FINISHED_EXTRACT}/${this.build}/${name}.bin.gz`); file.catch(() => { /* told by take */ }); this.asked.set(name, file); }
    return true;
  }

  /** Drops the files asked for cells no longer near (a dropped job never takes its file). */
  forget(keep: ReadonlySet<string>): void { for (const name of this.asked.keys()) if (!keep.has(name.split('.')[0])) this.asked.delete(name); }

  /** The cell from its file; throws when the file is missing or does not read. */
  async take(name: string, decoder: FinishedDecoder): Promise<BuiltCell> {
    if (!this.ask(name)) throw new Error('no file');
    const file = this.asked.get(name)!;
    this.asked.delete(name);
    return readFinishedCell(await file, this.sign, decoder);
  }
}
