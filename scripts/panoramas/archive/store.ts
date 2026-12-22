/**
 * The local panorama archive: Gemeente Amsterdam street panoramas copied once to the external drive.
 *
 *   <archive>/index.sqlite     what was captured where (`pano`), which images are stored (`image`), what to fetch (`want`)
 *   <archive>/packs/<year>/NNNN.pack   the JPEGs, byte for byte, one after the other (1 GB per file)
 *
 * Packs instead of loose files: the drive is exFAT with 1 MB allocation blocks, so a loose 1.1 MB JPEG would take 2 MB.
 * A row in `image` is written only after its bytes are on the disk, so a killed run or a pulled cable loses at most the
 * images of the last batch; bytes in a pack that no row points at are cut off by the next run (`openPack`).
 *
 * Reading (`archivedImage`) never throws: no drive, no index, a busy index or a damaged image all mean "not here", and
 * the caller goes on to its cache and the web. Writing is copy.ts's alone.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';

export const DEFAULT_ARCHIVE = '/Volumes/Extreme SSD/amsterdam-panoramas';
/** `PANO_ARCHIVE=off` turns the archive off; another value is its folder. */
export const archiveDir = (): string | null => {
  const v = process.env.PANO_ARCHIVE;
  return v === 'off' ? null : v || DEFAULT_ARCHIVE;
};
export const PACK_BYTES = 1_000_000_000;
export const SIZES = [2000, 4000, 8000] as const;
export type Size = typeof SIZES[number];
const IMAGE_BASE = 'https://t1.data.amsterdam.nl/panorama/';
const IMAGE_URL = /^https:\/\/t1\.data\.amsterdam\.nl\/panorama\/(.+)\/equirectangular\/panorama_(2000|4000|8000)\.jpg$/;

export function parseImageUrl(url: string): { path: string; size: Size } | null {
  const m = IMAGE_URL.exec(url);
  return m ? { path: m[1], size: Number(m[2]) as Size } : null;
}
export const imageUrl = (p: string, size: Size): string => `${IMAGE_BASE}${p}/equirectangular/panorama_${size}.jpg`;

/** A whole JPEG: starts with SOI and ends with EOI (a cut-off download does not). */
export const isWholeJpeg = (b: Uint8Array): boolean =>
  b.length > 1000 && b[0] === 0xff && b[1] === 0xd8 && b[b.length - 2] === 0xff && b[b.length - 1] === 0xd9;
export const sha256 = (b: Uint8Array): string => crypto.createHash('sha256').update(b).digest('hex');

const SCHEMA = `
CREATE TABLE IF NOT EXISTS pano(
  path TEXT PRIMARY KEY, id TEXT NOT NULL, year INTEGER NOT NULL, ts TEXT NOT NULL, lng REAL NOT NULL, lat REAL NOT NULL, z REAL,
  x REAL NOT NULL, y REAL NOT NULL, cx INTEGER NOT NULL, cy INTEGER NOT NULL,
  heading REAL, pitch REAL, roll REAL, surface TEXT, mission TEXT, street_m REAL) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS pano_cell ON pano(cx, cy, year);
CREATE TABLE IF NOT EXISTS image(
  path TEXT NOT NULL, size INTEGER NOT NULL, pack TEXT NOT NULL, offset INTEGER NOT NULL, bytes INTEGER NOT NULL,
  sha256 TEXT NOT NULL, fetched_at TEXT NOT NULL, PRIMARY KEY(path, size)) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS image_pack ON image(pack, offset);
CREATE TABLE IF NOT EXISTS want(
  path TEXT NOT NULL, size INTEGER NOT NULL, ord INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'todo', PRIMARY KEY(path, size)) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS want_todo ON want(status, ord);
CREATE TABLE IF NOT EXISTS day(day TEXT PRIMARY KEY, count INTEGER NOT NULL, listed_at TEXT NOT NULL) WITHOUT ROWID;
`;
/** Side of an index cell (m, RD). */
export const CELL_M = 50;

export function openForWriting(dir: string): DatabaseSync {
  const drive = /^\/Volumes\/[^/]+/.exec(dir)?.[0];
  // Without this a pulled drive would turn into a folder of the same name on the internal disk.
  if (drive && !fs.existsSync(drive)) throw new Error(`drive not connected: ${drive}`);
  fs.mkdirSync(path.join(dir, 'packs'), { recursive: true });
  const db = new DatabaseSync(path.join(dir, 'index.sqlite'));
  db.exec('PRAGMA busy_timeout=20000; PRAGMA synchronous=FULL;');
  db.exec(SCHEMA);
  return db;
}

export type Stored = { path: string; size: Size; bytes: Buffer };
/** Appends images to one year's packs. `add` a batch, then its rows are committed after the bytes are flushed. */
export class PackWriter {
  private fd = -1; private name = ''; private at = 0;
  constructor(private dir: string, private db: DatabaseSync, private year: number) {}
  private open() {
    const folder = path.join(this.dir, 'packs', String(this.year));
    fs.mkdirSync(folder, { recursive: true });
    const last = this.db.prepare('SELECT pack, offset + bytes AS end FROM image WHERE pack LIKE ? ORDER BY pack DESC, offset DESC LIMIT 1').get(`${this.year}/%`) as { pack: string; end: number } | undefined;
    let n = last ? Number(path.basename(last.pack, '.pack')) : 0, end = last ? Number(last.end) : 0;
    if (end >= PACK_BYTES) { n++; end = 0; }
    this.name = `${this.year}/${String(n).padStart(4, '0')}.pack`;
    const file = path.join(this.dir, 'packs', this.name);
    this.fd = fs.openSync(file, fs.existsSync(file) ? 'r+' : 'w+');
    const have = fs.fstatSync(this.fd).size;
    if (have < end) throw new Error(`${this.name} is ${have} bytes, the index expects ${end}: run verify`);
    if (have > end) fs.ftruncateSync(this.fd, end); // bytes of an interrupted batch, in no row
    this.at = end;
  }
  add(batch: Stored[]): void {
    if (this.fd < 0) this.open();
    const rows: [string, number, string, number, number, string][] = [];
    for (const s of batch) {
      for (let done = 0; done < s.bytes.length;) done += fs.writeSync(this.fd, s.bytes, done, s.bytes.length - done, this.at + done);
      rows.push([s.path, s.size, this.name, this.at, s.bytes.length, sha256(s.bytes)]);
      this.at += s.bytes.length;
    }
    fs.fsyncSync(this.fd);
    const now = new Date().toISOString();
    const image = this.db.prepare('INSERT INTO image VALUES (?,?,?,?,?,?,?)'), want = this.db.prepare("UPDATE want SET status='done' WHERE path=? AND size=?");
    this.db.exec('BEGIN IMMEDIATE');
    try { for (const r of rows) { image.run(...r, now); want.run(r[0], r[1]); } this.db.exec('COMMIT'); } catch (e) { this.db.exec('ROLLBACK'); throw e; }
    if (this.at >= PACK_BYTES) this.close();
  }
  close(): void { if (this.fd >= 0) fs.closeSync(this.fd); this.fd = -1; }
}

export type ImageRow = { path: string; size: Size; pack: string; offset: number; bytes: number; sha256: string };
export function readImage(dir: string, row: ImageRow): Buffer {
  const fd = fs.openSync(path.join(dir, 'packs', row.pack), 'r');
  try {
    const b = Buffer.allocUnsafe(row.bytes);
    let done = 0;
    while (done < b.length) { const n = fs.readSync(fd, b, done, b.length - done, row.offset + done); if (!n) throw new Error(`${row.pack} ends early`); done += n; }
    return b;
  } finally { fs.closeSync(fd); }
}

let reader: { dir: string; db: DatabaseSync } | null = null;
/** The index opened for reading, or null when the drive or the archive is not there. */
export function openForReading(): { dir: string; db: DatabaseSync } | null {
  const dir = archiveDir();
  if (!dir || !fs.existsSync(path.join(dir, 'index.sqlite'))) { reader = null; return null; }
  if (reader?.dir === dir) return reader;
  const db = new DatabaseSync(path.join(dir, 'index.sqlite'), { readOnly: true });
  db.exec('PRAGMA busy_timeout=3000');
  return reader = { dir, db };
}
/** The stored bytes of a t1.data.amsterdam.nl equirectangular URL (exactly what the city serves), or null. */
export function archivedImage(url: string): Buffer | null {
  const want = parseImageUrl(url);
  if (!want) return null;
  try {
    const r = openForReading();
    const row = r?.db.prepare('SELECT * FROM image WHERE path=? AND size=?').get(want.path, want.size) as ImageRow | undefined;
    if (!r || !row) return null;
    const b = readImage(r.dir, row);
    return isWholeJpeg(b) ? b : null;
  } catch { reader = null; return null; }
}

/**
 * A smaller size made from the stored 8000 px image, or null. The archive keeps only the largest size (David, 2026-12-22);
 * the result is close to the city's own smaller file but not byte for byte the same.
 */
export async function resizedImage(url: string): Promise<Buffer | null> {
  const want = parseImageUrl(url);
  if (!want || want.size === 8000) return null;
  const full = archivedImage(imageUrl(want.path, 8000));
  if (!full) return null;
  try {
    const { default: sharp } = await import('sharp');
    return await sharp(full).resize(want.size, want.size / 2, { fit: 'fill', kernel: 'lanczos3' }).jpeg({ quality: 92, chromaSubsampling: '4:4:4' }).toBuffer();
  } catch { return null; }
}

/** Where the shared cache (pand-reference/core.ts) keeps an image; the archive's downloader takes images from there before the web. */
const sharedCacheFile = (url: string): string =>
  path.join(path.resolve(process.env.PAND_REFERENCE_CACHE ?? '.cache/pand-reference'), crypto.createHash('sha1').update(url).digest('hex') + '.jpg');

/**
 * `fetch` for scripts with their own downloader: a panorama image on the drive (archive, then shared cache) answers without a
 * request, anything else goes to the web. A fetched panorama is left in the shared cache, so nothing downloads it again.
 * `exact` accepts only the city's own bytes, never a resized image: for scripts that record a source's checksum.
 */
export async function fetchPanorama(url: string, init?: RequestInit, opts: { exact?: boolean } = {}): Promise<Response> {
  if (!parseImageUrl(url)) return fetch(url, init);
  const answer = (b: Uint8Array) => new Response(new Uint8Array(b), { headers: { 'content-type': 'image/jpeg', 'content-length': String(b.length) } });
  const file = sharedCacheFile(url);
  let cached: Buffer | null = null;
  try { cached = fs.readFileSync(file); } catch { /* not cached */ }
  const local = archivedImage(url) ?? (cached && isWholeJpeg(cached) ? cached : null) ?? (opts.exact ? null : await resizedImage(url));
  if (local) return answer(local);
  const res = await fetch(url, init);
  if (!res.ok) return res;
  const bytes = Buffer.from(await res.arrayBuffer());
  if (isWholeJpeg(bytes) && fs.existsSync(path.dirname(file))) {
    try { fs.writeFileSync(`${file}.${process.pid}.part`, bytes); fs.renameSync(`${file}.${process.pid}.part`, file); } catch { /* a full or pulled drive: the bytes are still good */ }
  }
  return answer(bytes);
}

export type PanoRow = { path: string; id: string; year: number; ts: string; lng: number; lat: number; z: number | null; x: number; y: number; heading: number; pitch: number; roll: number; surface: string; mission: string; street_m: number | null };
/** A row as the panorama API's record, so rankPanos, loadPano and the other pickers take it unchanged. */
export function toRecord(p: PanoRow): any {
  const link = (s: Size) => ({ href: imageUrl(p.path, s) });
  return {
    _links: { self: { href: `https://api.data.amsterdam.nl/panorama/panoramas/${encodeURIComponent(p.id)}/` }, equirectangular_full: link(8000), equirectangular_medium: link(4000), equirectangular_small: link(2000) },
    geometry: { type: 'Point', coordinates: [p.lng, p.lat, p.z ?? 0] }, pano_id: p.id, timestamp: p.ts, mission_year: String(p.year),
    mission_type: p.mission, surface_type: p.surface, heading: p.heading, pitch: p.pitch, roll: p.roll,
  };
}
/** Captures with a stored image within `radius` m of an RD point; `year` limits them to one mission year. */
export function archivedNear(db: DatabaseSync, at: { x: number; y: number }, radius: number, year?: number): PanoRow[] {
  const c = (v: number) => Math.floor(v / CELL_M);
  const rows = db.prepare(`SELECT p.* FROM pano p WHERE cx BETWEEN ? AND ? AND cy BETWEEN ? AND ? ${year ? 'AND year=?' : ''}
    AND EXISTS (SELECT 1 FROM image i WHERE i.path=p.path)`)
    .all(c(at.x - radius), c(at.x + radius), c(at.y - radius), c(at.y + radius), ...(year ? [year] : [])) as unknown as PanoRow[];
  return rows.filter(p => Math.hypot(p.x - at.x, p.y - at.y) <= radius);
}
