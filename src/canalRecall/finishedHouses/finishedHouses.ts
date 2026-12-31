// Ready-made house chunks on the page (`?finishedHouses=1`, a trial): which files there are, and whether one fits.
//
// A chunk is what the worker makes of a list of buildings, their neighbours, the streets round them and the page's
// settings. The same square asks for the same list on every ride, but not at every moment: while the city streams in, a
// neighbour can still be missing. So each file carries a sign of what it was made from, and it is used only when the page
// would ask for exactly that; in any other case, or when the file does not come, the worker builds the chunk as before.
// The sign names the buildings, not their contents: an index belongs to one release of the data and the code.

export const FINISHED_HOUSES = 'finished-houses';
/** `squares`: the chunk's key to its sign and its file. */
export interface HouseIndex { version: 1; squares: Record<string, { sign: string; file: string }> }

/** `1` reads this checkout's own files; `record` signs every job, for the builder. Off without a word. */
export function finishedHousesFlag(search: string = (globalThis as { location?: { search?: string } }).location?.search ?? ''): 'read' | 'record' | null {
  const asked = /[?&]finishedHouses=(\w+)/.exec(search)?.[1];
  return asked === 'record' ? 'record' : asked === '1' ? 'read' : null;
}
export const finishable = (key: string): boolean => /^(near|extras|coarse):/.test(key);

const mix = (h: number, v: number): number => Math.imul(h ^ v, 0x01000193) >>> 0;
const text = (h: number, s: string): number => { for (let i = 0; i < s.length; i++) h = mix(h, s.charCodeAt(i)); return mix(h, 0x1f); };
type Named = { properties: Record<string, unknown> };
export interface SignedJob { features: readonly Named[]; contextFeatures?: readonly Named[]; streets?: Float32Array; settings: readonly string[] }
/** What a chunk is made from, in 14 signs. */
export function houseSign(job: SignedJob): string {
  let a = 0x811c9dc5, b = 0x2f0b4c47;
  const both = (s: string) => { a = text(a, s); b = text(b, s); };
  for (const f of job.features) both(String(f.properties.id));
  both('|');
  for (const f of job.contextFeatures ?? []) both(String(f.properties.id));
  both('|');
  if (job.streets) { const s = new Uint32Array(job.streets.buffer, job.streets.byteOffset, job.streets.length); for (let i = 0; i < s.length; i++) { a = mix(a, s[i]); b = mix(b, s[i] >>> 7); } }
  for (const s of job.settings) both(s);
  return a.toString(36).padStart(7, '0') + b.toString(36).padStart(7, '0');
}

export class FinishedHouses {
  readonly stats = { used: 0, otherSign: 0, noFile: 0, failed: 0 };
  private index: HouseIndex['squares'] | null = null;
  private asked = false;
  private readonly files = new Map<string, Uint8Array | 'loading' | 'failed'>();
  /** `came`: something that was waited for is there, or never will be. */
  constructor(private readonly root: string, private readonly came: (key: string) => void, private readonly get: (url: string) => Promise<Uint8Array> = fetchBytes) {}

  /** The chunk's file when there is one of this very sign; `loading`: ask again after `came`; null: build it. */
  ask(key: string, sign: () => string): Uint8Array | 'loading' | null {
    if (!this.index) { this.load(key); return this.index ? null : 'loading'; }
    const square = this.index[key];
    if (!square) { this.stats.noFile++; return null; }
    if (square.sign !== sign()) { this.stats.otherSign++; this.files.delete(key); return null; }
    const held = this.files.get(key);
    if (held === 'loading') return held;
    if (held === 'failed') { this.stats.failed++; this.files.delete(key); return null; }
    if (held) { this.files.delete(key); this.stats.used++; return held; }
    this.files.set(key, 'loading');
    this.get(`${this.root}/${square.file}`).then(b => this.files.set(key, b), () => this.files.set(key, 'failed')).finally(() => this.came(key));
    return 'loading';
  }
  /** The worker could not read this one's file: built from here on. */
  drop(key: string): void { this.stats.failed++; if (this.index) delete this.index[key]; }
  private readonly early = new Set<string>();
  private load(key: string): void {
    this.early.add(key);
    if (this.asked) return;
    this.asked = true;
    this.get(`${this.root}/index.json`).then(b => { const i = JSON.parse(new TextDecoder().decode(b)) as HouseIndex; this.index = i.version === 1 ? i.squares : {}; }, () => { this.index = {}; })
      .finally(() => { for (const k of this.early) this.came(k); this.early.clear(); });
  }
}
async function fetchBytes(url: string): Promise<Uint8Array> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return new Uint8Array(await r.arrayBuffer());
}
