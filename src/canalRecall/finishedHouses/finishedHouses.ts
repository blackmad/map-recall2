// Ready-made house chunks on the page (`?finishedHouses=1`, a trial): which files there are, and whether one fits.
//
// A chunk is what the worker makes of a list of buildings, their neighbours, the streets round them and the page's
// settings. The same square asks for the same list on every ride, but not at every moment: while the city streams in, a
// neighbour can still be missing. So each file carries a sign of what it was made from, and it is used only when the page
// would ask for exactly that; in any other case, or when the file does not come, the worker builds the chunk as before.
// The sign covers all the data of a chunk. The code that made it may be older: then a house can have the look of the version
// before for the half hour until the new files are there. Only files of another format are refused (chunkSign.ts).
// Chunks that are asked for together share a file (fileOf), with their signs in front.

import { fileOf, isFarKey, splitChunks, type HouseFile, type HouseIndex } from './chunkSign.js';
export * from './chunkSign.js';

export const FINISHED_HOUSES = 'finished-houses';
/** A hosting project of their own: new files with every change of the building code, outside git and the site's 20,000. */
export const HOUSES_HOST = 'https://rideamsterdam-houses.pages.dev';
/** On the site only, beside the extracts: the format of files it reads (scripts/houses/housesSource.ts). */
export const HOUSES_SOURCE_FILE = 'finished-houses.json';
const SITES = new Set(['rideamsterdam.nl', 'www.rideamsterdam.nl', 'rideamsterdam.pages.dev']);
export interface FinishedFlag { /** The live files, this checkout's own, or (`record`) none: every job is signed, for the builder. */ from: 'site' | 'local' | 'record'; /** All round the rider: windows, door detail, rooms, boats. */ near: boolean; /** The far shells. */ far: boolean }
/** `finishedHouses=1` reads the detail, `far` the far shells, `all` both: the live files on the site, this checkout's own elsewhere
 * (`site`, `sitefar`, `siteall`: the live ones there too). Off without a word. */
export function finishedHousesFlag(at: { search?: string; hostname?: string } = (globalThis as { location?: { search?: string; hostname?: string } }).location ?? {}): FinishedFlag | null {
  const asked = /[?&]finishedHouses=(\w+)/.exec(at.search ?? '')?.[1];
  // The files hold straight houses (crooked/crooked.ts, a trial).
  if (/[?&]crooked=(?!0(&|$))/.test(at.search ?? '')) return null;
  if (asked === 'record') return { from: 'record', near: true, far: true };
  const m = /^(?:(site)?(1|far|all)|site)$/.exec(asked ?? '');
  return m ? { from: m[1] || asked === 'site' || SITES.has(at.hostname ?? '') ? 'site' : 'local', near: m[2] !== 'far', far: m[2] === 'far' || m[2] === 'all' } : null;
}
/** Where the files are for a page with its extract at `extract`. */
export const housesAt = (extract: string, flag = finishedHousesFlag()): { root: string; own?: string } =>
  flag?.from === 'site' ? { root: HOUSES_HOST, own: `${extract}/${HOUSES_SOURCE_FILE}` } : { root: `${extract}/${FINISHED_HOUSES}` };
/** All but the far shells: windows, door detail, rooms, boats, and the parts of landmarks made by rule. */
export const finishable = (key: string): boolean => !isFarKey(key) && fileOf(key) !== null;
const FAR_AT_ONCE = 2;

/** Files kept at hand once they came: some of their chunks are asked for later. At most some 5 MB. */
const KEPT = 16;
/**
 * How long a chunk that does not fit its file waits before it is built. Mostly its last neighbours are still on their way:
 * on the live site 9 of 11 such chunks fitted within 2.6 s, after they had been built for nothing (2 Jan 2027). The page asks
 * again by itself when a neighbour comes, and detail is asked for some 7 s before the rider is there.
 */
const MISFIT_MS = 4000;
/** So many that don't fit and none that does: the files are of other data or settings, and waiting for each would only leave the city bare. */
const NONE_FITS = 8;

export class FinishedHouses {
  readonly stats = { used: 0, otherSign: 0, noFile: 0, failed: 0 };
  /** Why nothing is read from files; null when it is. */
  off: string | null = 'index not read';
  private index: HouseIndex['files'] | null = null;
  private asked = false;
  /** By name of what it holds; the latest used last. `Set`: on its way, for these chunks. `failed`: did not come, for these. */
  private readonly files = new Map<string, HouseFile | { waiting: Set<string> } | { failed: Set<string> }>();
  /** Chunks whose bytes could not be read, or that hold something the page knows otherwise. */
  private readonly refused = new Set<string>();
  /** `came`: something that was waited for is there, or never will be. */
  constructor(private readonly at: { root: string; own?: string }, private readonly came: (key: string) => void, private readonly get: (url: string) => Promise<Uint8Array> = fetchBytes, private readonly misfitMs = MISFIT_MS) {}

  /** The chunk's bytes when there are any of this very sign (none at all: nothing to draw); `loading`: ask again after `came`; null: build it. */
  ask(key: string, sign: () => string, parts?: () => readonly number[]): Uint8Array | 'loading' | null {
    if (!this.index) { this.load(key); return this.index ? null : 'loading'; }
    const name = fileOf(key), file = name === null ? undefined : this.index[name];
    if (name === null || !file || this.refused.has(key)) { this.stats.noFile++; return null; }
    const held = this.files.get(name);
    if (!held) { this.fetch(name, file, key); return 'loading'; }
    if ('waiting' in held) { held.waiting.add(key); return 'loading'; }
    if ('failed' in held) { this.stats.failed++; held.failed.delete(key); if (!held.failed.size) this.files.delete(name); return null; }
    const entry = held.head[key];
    if (!entry) { this.stats.noFile++; return null; }
    if (entry[0] !== sign() || (parts && !parts().every(m => entry[3]?.includes(m)))) {
      if (this.tooEarly(key)) return 'loading';
      if (++this.stats.otherSign >= NONE_FITS && !this.stats.used) { this.off = 'made of other data'; this.index = {}; }
      return null;
    }
    this.misfits.delete(key);
    this.files.delete(name); if (!isFarKey(key)) this.files.set(name, held);
    this.stats.used++;
    return held.bytes.slice(entry[1], entry[1] + entry[2]); // a copy: it goes to the worker for good
  }
  /** When a chunk was first asked for that is not what its file was made of. */
  private readonly misfits = new Map<string, number>();
  private tooEarly(key: string): boolean {
    const first = this.misfits.get(key), now = performance.now();
    if (first !== undefined) return now - first < this.misfitMs;
    this.misfits.set(key, now);
    if (this.misfitMs > 0) setTimeout(() => { if (this.misfits.has(key)) this.came(key); }, this.misfitMs);
    return this.misfitMs > 0;
  }
  private fetch(name: string, file: string, key: string): void {
    const waiting = new Set([key]), far = isFarKey(key);
    this.files.set(name, { waiting });
    if (far) this.farLoading++;
    this.get(`${this.at.root}/${file}`).then(splitChunks).then(f => this.files.set(name, f), () => this.files.set(name, { failed: new Set(waiting) })).finally(() => {
      for (const [old, f] of this.files) { if (this.files.size <= KEPT) break; if ('head' in f && old !== name) this.files.delete(old); }
      if (far) { this.farLoading--; const next = [...this.farWaiting]; this.farWaiting.clear(); for (const k of next) this.came(k); }
      for (const k of waiting) this.came(k);
    });
  }
  private farLoading = 0;
  private readonly farWaiting = new Set<string>();
  /** There is a file, or the index is not read yet: worth preparing for. */
  has(key: string): boolean { return !this.index || (!!this.index[fileOf(key) ?? ''] && !this.refused.has(key)); }
  /** A far shell's file is on its way, or waits for others to come first: `came` says when to ask. Cheap, so asked before anything else. */
  waits(key: string): boolean {
    if (!this.index?.[key] || this.refused.has(key)) return false;
    const held = this.files.get(key);
    if (held && 'waiting' in held) { held.waiting.add(key); return true; }
    if (held || this.farLoading < FAR_AT_ONCE) return false;
    this.farWaiting.add(key); return true;
  }
  /** The worker could not read this one: built from here on. */
  drop(key: string): void { this.stats.failed++; this.refused.add(key); }
  private readonly early = new Set<string>();
  private load(key: string): void {
    this.early.add(key);
    if (this.asked) return;
    this.asked = true;
    const json = async (url: string): Promise<unknown> => JSON.parse(new TextDecoder().decode(await this.get(url)));
    Promise.all([json(`${this.at.root}/index.json`) as Promise<HouseIndex>, this.at.own ? json(this.at.own) as Promise<{ source: string }> : null])
      .then(([index, own]) => { this.off = index.version !== 2 ? `index version ${index.version}` : own && own.source !== index.source ? 'of another format' : null; this.index = this.off ? {} : index.files; },
        error => { this.off = String((error as Error)?.message ?? error); this.index = {}; })
      .finally(() => { for (const k of this.early) this.came(k); this.early.clear(); });
  }
}
async function fetchBytes(url: string): Promise<Uint8Array> {
  // After the hand-made models, which share the connection and have nothing to stand in for them.
  const r = await fetch(url, { priority: 'low' });
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return new Uint8Array(await r.arrayBuffer());
}
