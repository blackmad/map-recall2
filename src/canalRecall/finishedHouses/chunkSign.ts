// What ties a ready-made house chunk to the job it was made for: the squares and files, the sign, the head of a file.
//
// This file, finishedChunk.ts and farChunk.ts ARE the format. The site uses files made by an older version of the building
// code until the new ones are there (half an hour after a landing, and hardly one in a hundred differs), but only when
// these three files, the fields of a chunk and the places in the look's pictures are the same (scripts/houses/housesSource.ts).
// So a change here refuses every file until the next build: keep what only loads them in finishedHouses.ts.
//
// One thing no check can see: a number in a chunk that gets another MEANING, as when the shader reads the accent's alpha
// for something new. Then raise this.
export const MEANING = 1;

/** `files`: a file by what it holds (fileOf). `source`: the format they have (scripts/houses/housesSource.ts); a local build has none. */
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

/** A far shell: up to 2,500 houses and 0.9 MB, so few at a time (FAR_AT_ONCE), or they hold up everything else on a phone's connection. */
export const isFarKey = (key: string): boolean => key.startsWith('coarse:');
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
/** One file of chunks, each packed by itself. */
export function joinChunks(chunks: readonly { key: string; sign: string; bytes: Uint8Array; parts?: number[] }[]): Uint8Array {
  const head: FileHead = {}; let size = 0;
  for (const c of chunks) { head[c.key] = c.parts ? [c.sign, size, c.bytes.length, c.parts] : [c.sign, size, c.bytes.length]; size += c.bytes.length; }
  const json = new TextEncoder().encode(JSON.stringify(head)), out = new Uint8Array(8 + json.length + size), view = new DataView(out.buffer);
  view.setUint32(0, MAGIC, true); view.setUint32(4, json.length, true); out.set(json, 8);
  for (const c of chunks) out.set(c.bytes, 8 + json.length + head[c.key][1]);
  return out;
}
export interface HouseFile { head: FileHead; bytes: Uint8Array }
export function splitChunks(file: Uint8Array): HouseFile {
  const view = new DataView(file.buffer, file.byteOffset, file.byteLength);
  if (file.length < 8 || view.getUint32(0, true) !== MAGIC) throw new Error('not a file of house chunks');
  const from = 8 + view.getUint32(4, true), head = JSON.parse(new TextDecoder().decode(file.subarray(8, from))) as FileHead;
  if (Object.values(head).some(([, at, length]) => from + at + length > file.length)) throw new Error('a file of house chunks cut short');
  return { head, bytes: file.subarray(from) };
}
