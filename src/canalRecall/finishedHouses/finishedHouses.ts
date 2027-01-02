// Ready-made house chunks on the page (`?finishedHouses=1`, a trial): which files there are, and whether one fits.
//
// A chunk is what the worker makes of a list of buildings, their neighbours, the streets round them and the page's
// settings. The same square asks for the same list on every ride, but not at every moment: while the city streams in, a
// neighbour can still be missing. So each file carries a sign of what it was made from, and it is used only when the page
// would ask for exactly that; in any other case, or when the file does not come, the worker builds the chunk as before.
// The sign covers all the data of a chunk, so only the worker's code is left to compare (HouseIndex.source).
// Chunks that are asked for together share a file (fileOf), with their signs in front.

export const FINISHED_HOUSES = 'finished-houses';
/** A hosting project of their own: new files with every change of the building code, outside git and the site's 20,000. */
export const HOUSES_HOST = 'https://rideamsterdam-houses.pages.dev';
/** On the site only, beside the extracts: the building code it was deployed with (scripts/houses/housesSource.ts). */
export const HOUSES_SOURCE_FILE = 'finished-houses.json';
/** `files`: a file by what it holds (fileOf). `source`: the code that made them; a local build has none. */
export interface HouseIndex { version: 2; source?: string; files: Record<string, string> }
/**
 * In front of the chunks of a file: each one's sign and place, in bytes after this head. A chunk of no bytes has nothing to draw.
 * `parts`: for the landmark parts of a square, the marks of the buildings they stand on (houseMarks). A square of 1.5 km is
 * asked for before all of it is on the page; its file is as good when the page has nothing that the file does not know.
 */
export type FileHead = Record<string, [sign: string, from: number, length: number, parts?: number[]]>;

/** The zoom of the map square in a key, by the key's kind. */
export const SQUARE_KINDS: readonly (readonly [kind: string, zoom: number])[] = [['near:', 17], ['extras:', 17], ['rooms:', 18], ['cellrooms:', 20], ['boats:near:', 18], ['boats:', 16]];
/** The square a chunk stands in, at its own zoom or at the coarser one asked for; null for a far shell, a kit and what is not by square. */
export function squareOf(key: string, zoom?: number): [zoom: number, x: number, y: number] | null {
  const kind = SQUARE_KINDS.find(([k]) => key.startsWith(k)), at = kind && /^(\d+)\/(\d+)$/.exec(key.slice(kind[0].length));
  if (!kind || !at || (zoom ?? 0) > kind[1]) return null;
  const up = kind[1] - (zoom ?? kind[1]);
  return [kind[1] - up, +at[1] >> up, +at[2] >> up];
}
/**
 * The file a chunk is in. What is asked for together comes together: a square's windows and its door detail; the rooms and
 * boats seen from close by in such a square; the other boats and the landmark parts of 1.5 km, which are small. The
 * host takes 20,000 files.
 */
export function fileOf(key: string): string | null {
  if (isFarKey(key)) return key;
  if (key.startsWith('kit:')) return `wide/${key.slice(4)}`;
  const at = squareOf(key); if (!at) return null;
  if (at[0] < 17) return `wide/${squareOf(key, 14)!.slice(1).join('/')}`;
  const [, x, y] = squareOf(key, 17)!;
  return `${at[0] === 17 ? 'houses' : 'close'}/${x}/${y}`;
}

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
/** A far shell: up to 2,500 houses and 0.9 MB, so few at a time (FAR_AT_ONCE), or they hold up everything else on a phone's connection. */
export const isFarKey = (key: string): boolean => key.startsWith('coarse:');
const FAR_AT_ONCE = 2;

const mix = (h: number, v: number): number => Math.imul(h ^ v, 0x01000193) >>> 0;
const text = (h: number, s: string): number => { for (let i = 0; i < s.length; i++) h = mix(h, s.charCodeAt(i)); return mix(h, 0x1f); };
/** A building by its contents, remembered: the page never changes one, a new tile brings new ones. */
const marks = new WeakMap<object, readonly [number, number]>();
function mark(building: object): readonly [number, number] {
  let m = marks.get(building);
  if (!m) { const s = JSON.stringify(building); marks.set(building, m = [text(0x811c9dc5, s), text(0x2f0b4c47, s)]); }
  return m;
}
/** Marks for the houses of a far shell, and whether they are all there by `deadline` (ms): a thousand new houses are 10 ms and more. */
export function houseMarks(buildings: readonly object[], deadline = Infinity): number[] | null {
  const out: number[] = [];
  for (let i = 0; i < buildings.length; i++) { if ((i & 31) === 31 && performance.now() > deadline) return null; out.push(mark(buildings[i])[0]); }
  return out;
}
export interface SignedJob { features: readonly object[]; contextFeatures?: readonly object[]; streets?: Float32Array; settings: readonly string[] }
/** What a chunk is made from, in 14 letters: its buildings and neighbours with all that is known of them, the streets, the settings.
 * Not their order: that is the order in which the tiles came. */
export function houseSign(job: SignedJob): string {
  let a = 0x811c9dc5, b = 0x2f0b4c47;
  const both = (s: string) => { a = text(a, s); b = text(b, s); };
  for (const list of [job.features, job.contextFeatures ?? []]) { let x = 0, y = 0; for (const f of list) { const m = mark(f); x = (x + m[0]) >>> 0; y = (y + m[1]) >>> 0; } a = mix(a, x); b = mix(b, y); both(`|${list.length}`); }
  if (job.streets) { const s = new Uint32Array(job.streets.buffer, job.streets.byteOffset, job.streets.length); for (let i = 0; i < s.length; i++) { a = mix(a, s[i]); b = mix(b, s[i] >>> 7); } }
  for (const s of job.settings) both(s);
  return a.toString(36).padStart(7, '0') + b.toString(36).padStart(7, '0');
}

const MAGIC = 0x31504346; // "FCP1"
/** Files kept at hand once they came: some of their chunks are asked for later. At most some 5 MB. */
const KEPT = 16;
/**
 * How long a chunk that does not fit its file waits before it is built. Mostly its last neighbours are still on their way:
 * on the live site 9 of 11 such chunks fitted within 2.6 s, after they had been built for nothing (2 Jan 2027). The page asks
 * again by itself when a neighbour comes, and detail is asked for some 7 s before the rider is there.
 */
const MISFIT_MS = 4000;
/** One file of chunks, each packed by itself. */
export function joinChunks(chunks: readonly { key: string; sign: string; bytes: Uint8Array; parts?: number[] }[]): Uint8Array {
  const head: FileHead = {}; let size = 0;
  for (const c of chunks) { head[c.key] = c.parts ? [c.sign, size, c.bytes.length, c.parts] : [c.sign, size, c.bytes.length]; size += c.bytes.length; }
  const json = new TextEncoder().encode(JSON.stringify(head)), out = new Uint8Array(8 + json.length + size), view = new DataView(out.buffer);
  view.setUint32(0, MAGIC, true); view.setUint32(4, json.length, true); out.set(json, 8);
  for (const c of chunks) out.set(c.bytes, 8 + json.length + head[c.key][1]);
  return out;
}
interface HouseFile { head: FileHead; bytes: Uint8Array }
export function splitChunks(file: Uint8Array): HouseFile {
  const view = new DataView(file.buffer, file.byteOffset, file.byteLength);
  if (file.length < 8 || view.getUint32(0, true) !== MAGIC) throw new Error('not a file of house chunks');
  const from = 8 + view.getUint32(4, true), head = JSON.parse(new TextDecoder().decode(file.subarray(8, from))) as FileHead;
  if (Object.values(head).some(([, at, length]) => from + at + length > file.length)) throw new Error('a file of house chunks cut short');
  return { head, bytes: file.subarray(from) };
}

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
      this.stats.otherSign++; return null;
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
      .then(([index, own]) => { this.off = index.version !== 2 ? `index version ${index.version}` : own && own.source !== index.source ? 'made by other building code' : null; this.index = this.off ? {} : index.files; },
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
