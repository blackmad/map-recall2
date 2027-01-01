// Ready-made house chunks on the page (`?finishedHouses=1`, a trial): which files there are, and whether one fits.
//
// A chunk is what the worker makes of a list of buildings, their neighbours, the streets round them and the page's
// settings. The same square asks for the same list on every ride, but not at every moment: while the city streams in, a
// neighbour can still be missing. So each file carries a sign of what it was made from, and it is used only when the page
// would ask for exactly that; in any other case, or when the file does not come, the worker builds the chunk as before.
// The sign covers all the data of a chunk, so only the worker's code is left to compare (finishedSource).

export const FINISHED_HOUSES = 'finished-houses';
/** A hosting project of their own: new files with every change of the building code, outside git and the site's 20,000. */
export const HOUSES_HOST = 'https://rideamsterdam-houses.pages.dev';
/** On the site only, beside the extracts: the building code it was deployed with (scripts/houses/housesSource.ts). */
export const HOUSES_SOURCE_FILE = 'finished-houses.json';
/** `squares`: the chunk's key to its sign and its file. `source`: the code that made them; a local build has none. */
export interface HouseIndex { version: 1; source?: string; squares: Record<string, { sign: string; file: string }> }

const SITES = new Set(['rideamsterdam.nl', 'www.rideamsterdam.nl', 'rideamsterdam.pages.dev']);
export interface FinishedFlag { /** The live files, this checkout's own, or (`record`) none: every job is signed, for the builder. */ from: 'site' | 'local' | 'record'; /** Windows and door detail. */ near: boolean; /** The far shells. */ far: boolean }
/** `finishedHouses=1` reads the detail, `far` the far shells, `all` both: the live files on the site, this checkout's own elsewhere
 * (`site`, `sitefar`, `siteall`: the live ones there too). Off without a word. */
export function finishedHousesFlag(at: { search?: string; hostname?: string } = (globalThis as { location?: { search?: string; hostname?: string } }).location ?? {}): FinishedFlag | null {
  const asked = /[?&]finishedHouses=(\w+)/.exec(at.search ?? '')?.[1];
  if (asked === 'record') return { from: 'record', near: true, far: true };
  const m = /^(?:(site)?(1|far|all)|site)$/.exec(asked ?? '');
  return m ? { from: m[1] || asked === 'site' || SITES.has(at.hostname ?? '') ? 'site' : 'local', near: m[2] !== 'far', far: m[2] === 'far' || m[2] === 'all' } : null;
}
/** Where the files are for a page with its extract at `extract`. */
export const housesAt = (extract: string, flag = finishedHousesFlag()): { root: string; own?: string } =>
  flag?.from === 'site' ? { root: HOUSES_HOST, own: `${extract}/${HOUSES_SOURCE_FILE}` } : { root: `${extract}/${FINISHED_HOUSES}` };
/** Windows and door detail. */
export const finishable = (key: string): boolean => /^(near|extras):/.test(key);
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

export class FinishedHouses {
  readonly stats = { used: 0, otherSign: 0, noFile: 0, failed: 0 };
  /** Why nothing is read from files; null when it is. */
  off: string | null = 'index not read';
  private index: HouseIndex['squares'] | null = null;
  private asked = false;
  private readonly files = new Map<string, Uint8Array | 'loading' | 'failed'>();
  /** `came`: something that was waited for is there, or never will be. */
  constructor(private readonly at: { root: string; own?: string }, private readonly came: (key: string) => void, private readonly get: (url: string) => Promise<Uint8Array> = fetchBytes) {}

  /** The chunk's file when there is one of this very sign; `loading`: ask again after `came`; null: build it. */
  ask(key: string, sign: () => string): Uint8Array | 'loading' | null {
    if (!this.index) { this.load(key); return this.index ? null : 'loading'; }
    const square = this.index[key];
    if (!square) { this.stats.noFile++; return null; }
    const far = isFarKey(key);
    if (square.sign !== sign()) { this.stats.otherSign++; this.files.delete(key); return null; }
    const held = this.files.get(key);
    if (held === 'loading') return held;
    if (held === 'failed') { this.stats.failed++; this.files.delete(key); return null; }
    if (held) { this.files.delete(key); this.stats.used++; return held; }
    this.files.set(key, 'loading');
    if (far) this.farLoading++;
    this.get(`${this.at.root}/${square.file}`).then(b => this.files.set(key, b), () => this.files.set(key, 'failed')).finally(() => {
      if (far) { this.farLoading--; const next = [...this.farWaiting]; this.farWaiting.clear(); for (const k of next) this.came(k); }
      this.came(key);
    });
    return 'loading';
  }
  private farLoading = 0;
  private readonly farWaiting = new Set<string>();
  /** There is a file, or the index is not read yet: worth preparing for. */
  has(key: string): boolean { return !this.index || !!this.index[key]; }
  /** A far shell's file is on its way, or waits for others to come first: `came` says when to ask. Cheap, so asked before anything else. */
  waits(key: string): boolean {
    if (!this.index?.[key]) return false;
    const held = this.files.get(key);
    if (held || this.farLoading < FAR_AT_ONCE) return held === 'loading';
    this.farWaiting.add(key); return true;
  }
  /** The worker could not read this one's file: built from here on. */
  drop(key: string): void { this.stats.failed++; if (this.index) delete this.index[key]; }
  private readonly early = new Set<string>();
  private load(key: string): void {
    this.early.add(key);
    if (this.asked) return;
    this.asked = true;
    const json = async (url: string): Promise<unknown> => JSON.parse(new TextDecoder().decode(await this.get(url)));
    Promise.all([json(`${this.at.root}/index.json`) as Promise<HouseIndex>, this.at.own ? json(this.at.own) as Promise<{ source: string }> : null])
      .then(([index, own]) => { this.off = index.version !== 1 ? `index version ${index.version}` : own && own.source !== index.source ? 'made by other building code' : null; this.index = this.off ? {} : index.squares; },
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
