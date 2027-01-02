/**
 * Finished ground cells in the worker: a cell listed in the index is fetched and unpacked (finishedCell.ts) instead of
 * built, so nothing of its own data is read. Standard on the live site (David, 2026-12-25), on phones too: building
 * took the page 0.3-0.6 GB there, and an iPhone closes a page at 2 GB;
 * `?finishedGround=0` builds every cell as before. The files hold what this worker would have sent. They are used only
 * when they were built from this site's own ground code and data (`source`) with this page's settings (`sign`); in any
 * other case, and for a file that is missing or does not read, the cell is built.
 * Written by scripts/own-ground/build-finished-ground.ts, kept up to date by .github/workflows/finished-ground.yml.
 */
import type { BuiltCell, CellDetail } from './groundCell.js';
import { readFinishedCell, type FinishedDecoder } from './finishedCell.js';
import { cutCell, type Pieces } from './cellPieces.js';
import { maybeGunzip } from './groundStore.js';
import { readPlan, type CellPlan } from './cellPlan.js';

export const FINISHED_EXTRACT = 'finished-ground';
/** A hosting project of their own: about 1,450 files that change with every ground change, outside git and the site's 20,000. */
export const FINISHED_HOST = 'https://rideamsterdam-ground.pages.dev';
/** On the site only, beside the extracts: the ground code and data it was deployed with (scripts/own-ground/finishedSource.ts). */
export const FINISHED_SOURCE_FILE = 'finished-ground.json';
/** `cells`: `<key>.lod<lod>.<detail>` to its file, named by content, so an unchanged square stays in a returning rider's cache. */
export interface FinishedIndex { version: 2; source: string; sign: string; cells: Record<string, string> }

/** Where finished cells come from: the live store, or this checkout's own build (`source` is not compared then). */
export type FinishedFrom = 'site' | 'local';
const SITES = new Set(['rideamsterdam.nl', 'www.rideamsterdam.nl', 'rideamsterdam.pages.dev']);
/** `?finishedGround=0|1|site` (or `window.__canalRecallFinishedGround`); without it only the live site. */
export function finishedGroundFlag(): FinishedFrom | null {
  const g = globalThis as { __canalRecallFinishedGround?: boolean; location?: { search?: string; hostname?: string } };
  const site = SITES.has(g.location?.hostname ?? ''), asked = g.__canalRecallFinishedGround ?? /[?&]finishedGround=(\w+)/.exec(g.location?.search ?? '')?.[1];
  if (asked === false || asked === '0' || asked === 'false' || asked === 'off') return null;
  if (asked === 'site') return 'site';
  if (asked !== undefined) return site ? 'site' : 'local';
  return site ? 'site' : null;
}

/**
 * `?keepGround=1` (a trial, off): the worker keeps the squares it unpacked last. A rider's squares are asked for again every
 * 60 m with other pieces (cellPieces.ts), and each time the whole file was unpacked for it. Kept, they take 18 MB each.
 */
export const keepGroundFlag = (search = (globalThis as { location?: { search?: string } }).location?.search ?? ''): boolean => /[?&]keepGround=(1|on|true)\b/.test(search);
/** How many: a rider near an edge goes back and forth between two. */
const KEPT_CELLS = 2;

/** The part of the Network Information API read here; browsers without it say nothing. */
interface Connection { saveData?: boolean; effectiveType?: string }
/** On a slow or counted connection a near square (2.6 MB) takes longer to fetch than to build. */
export const connectionFits = (c: Connection | undefined): boolean => !c || !c.saveData && (c.effectiveType === undefined || c.effectiveType === '4g');

/** The fields of a worker's init that cannot change a cell's surface: where and how it runs, the far ring, the tiles. */
const NOT_THE_GROUND = new Set(['type', 'root', 'index', 'pageOrigin', 'sharePort', 'finishedGround', 'light', 'groundLook', 'farRails', 'farRailDrape', 'parallelInit', 'planShare', 'railRetry', 'railManifest', 'railManifestFollows', 'compact', 'detail', 'tiles', 'nearTiles', 'tileMin', 'keepUnpacked']);
/** The settings a cell is built with, as text: equal text, equal ground (of the same data). An unknown new field counts. */
export function groundSign(init: object): string {
  return JSON.stringify(Object.entries(init).filter(([k, v]) => !NOT_THE_GROUND.has(k) && v !== undefined).sort(([a], [b]) => a < b ? -1 : 1));
}

export const finishedName = (key: string, lod: 0 | 1, detail: CellDetail): string => `${key}.lod${lod}.${detail}`;

/** What is planned for a cell (cellPlan.ts) lies beside its surface, as a name of the index like the others. */
export const planName = (key: string): string => `${key}.plan.all`;

/** The files of a site's finished ground: `extract` reads one of the site's own. Null: not on this connection. */
export function finishedFrom(from: FinishedFrom | undefined, sign: string, extract: (path: string) => Promise<Uint8Array>, own: (path: string) => Promise<Uint8Array> = extract): FinishedGround | null {
  if (!from || !connectionFits((globalThis as { navigator?: { connection?: Connection } }).navigator?.connection)) return null;
  // The store is another site: its files are not the extract's, so not in the fetch log or the share host either.
  if (from === 'local') return new FinishedGround(path => extract(`${FINISHED_EXTRACT}/${path}`), sign);
  return new FinishedGround(async path => {
    const res = await fetch(`${FINISHED_HOST}/${path}`);
    if (!res.ok) throw new Error(`${path}: ${res.status}`);
    return maybeGunzip(new Uint8Array(await res.arrayBuffer()));
  }, sign, () => own(FINISHED_SOURCE_FILE));
}

/** Longest wait for the index at the start, and for one file, before the cell is built after all. */
const INDEX_MS = 3000, FILE_MS = 20_000;
const within = <T>(work: Promise<T>, ms: number): Promise<T> => {
  let timer: ReturnType<typeof setTimeout>;
  return Promise.race([work, new Promise<never>((_, no) => { timer = setTimeout(() => no(new Error(`no answer in ${ms / 1000} s`)), ms); })]).finally(() => clearTimeout(timer));
};

export class FinishedGround {
  private files: ReadonlyMap<string, string> = new Map();
  /** Why no cell is taken from a file; null when they are. */
  off: string | null = 'index not read';
  private readonly asked = new Map<string, Promise<Uint8Array>>();
  /** Set: cells taken in pieces stay unpacked, the newest `KEPT_CELLS` (keepGroundFlag). */
  keepUnpacked = false;
  private readonly unpacked = new Map<string, BuiltCell>();
  /** `read` fetches a file of the store by name; `source` reads what this site was deployed with, null: not compared. */
  constructor(private readonly read: (path: string) => Promise<Uint8Array>, private readonly sign: string, private readonly source: (() => Promise<Uint8Array>) | null = null) {}

  async init(): Promise<void> {
    const json = async (bytes: Promise<Uint8Array>): Promise<unknown> => JSON.parse(new TextDecoder().decode(await within(bytes, INDEX_MS)));
    try {
      const [index, own] = await Promise.all([json(this.read('index.json')) as Promise<FinishedIndex>, this.source ? json(this.source()) as Promise<{ source: string }> : null]);
      if (index.version !== 2) this.off = `index version ${index.version}`;
      else if (own && own.source !== index.source) this.off = 'built from other ground code or data';
      else if (index.sign !== this.sign) this.off = 'built with other settings';
      else { this.files = new Map(Object.entries(index.cells)); this.off = null; }
    } catch (error) { this.off = String((error as Error)?.message ?? error); }
  }

  /** Whether cell `key` has a file for near or far, at either detail. */
  has(key: string): boolean { return [0, 1].some(lod => this.files.has(finishedName(key, lod as 0 | 1, 'full')) || this.files.has(finishedName(key, lod as 0 | 1, 'touch'))); }

  /** Starts fetching a cell's file ahead of its turn. False: there is none, build it. */
  ask(name: string): boolean {
    const path = this.files.get(name);
    if (path === undefined) return false;
    if (this.unpacked.has(name)) return true;
    if (!this.asked.has(name)) { const file = this.read(path); file.catch(() => { /* told by take */ }); this.asked.set(name, file); }
    return true;
  }

  /** Drops the files asked for cells no longer near (a dropped job never takes its file). */
  forget(keep: ReadonlySet<string>): void { for (const name of this.asked.keys()) if (!keep.has(name.split('.')[0])) this.asked.delete(name); for (const name of this.unpacked.keys()) if (!keep.has(name.split('.')[0])) this.unpacked.delete(name); }

  /** What was planned for `key`; null when it is not in the store, and must be planned here. */
  async plan(key: string): Promise<CellPlan | null> {
    const path = this.files.get(planName(key));
    if (path === undefined) return null;
    try { return readPlan(await within(this.read(path), FILE_MS)); } catch { return null; }
  }

  /** The cell from its file, only `pieces` of it when given; throws when the file is missing or does not read. */
  async take(name: string, decoder: FinishedDecoder, pieces?: Pieces): Promise<BuiltCell> {
    const kept = this.unpacked.get(name);
    if (kept && pieces) { this.keep(name, kept); return cutOf(kept, pieces); }
    this.unpacked.delete(name);
    if (!this.ask(name)) throw new Error('no file');
    const file = this.asked.get(name)!;
    this.asked.delete(name);
    const cell = readFinishedCell(await within(file, FILE_MS), this.sign, decoder);
    if (!pieces) return cell;
    if (!this.keepUnpacked) return cutCell(cell, pieces);
    this.keep(name, cell);
    return cutOf(cell, pieces);
  }

  private keep(name: string, cell: BuiltCell): void {
    this.unpacked.delete(name);
    this.unpacked.set(name, cell);
    for (const oldest of this.unpacked.keys()) { if (this.unpacked.size <= KEPT_CELLS) break; this.unpacked.delete(oldest); }
  }
}

/** `cutCell` of a cell that stays here: its water mask is copied too, because the worker hands what it posts away. */
const cutOf = (cell: BuiltCell, pieces: Pieces): BuiltCell => { const cut = cutCell(cell, pieces); return cut.mask ? { ...cut, mask: { ...cut.mask, texels: cut.mask.texels.slice() } } : cut; };
