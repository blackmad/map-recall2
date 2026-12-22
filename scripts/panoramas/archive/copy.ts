/**
 * npm run pano:archive -- <command>: copy the city's panoramas to the external drive (docs/panorama-archive.md).
 *
 *   list   --from=2025-01-01 --to=2025-12-31      captures per day into the index (metadata only, ~1.6 KB each over the wire)
 *   list   --bbox=w,s,e,n --years=2025,2024          the same for one area (its days are not marked complete)
 *   plan   --years=2025 --sizes=4000,8000 [--bbox=w,s,e,n] [--street=20] [--gap=8] [--write]   count a set; --write queues it
 *   copy   [--rate=3] [--parallel=2] [--max=N] [--minutes=N]     fetch the queue; Ctrl-C or a kill is safe, run again to go on
 *   verify [--sample=N]                           read stored images back and compare their checksums
 *   status                                        what is stored and what is left
 *
 * Gentle by default: 2 requests at a time and at most 3 a second; 429 and 5xx wait (Retry-After honoured), and 20 failures in
 * a row stop the run. An image already in the shared cache (PAND_REFERENCE_CACHE) is taken from there, not downloaded.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { CACHE_DIR, UA, loadRoads, lngLatToRd } from '../../pand-reference/core.ts';
import { captureYear, panoramaListUrl, type ListQuery } from '../../../src/canalRecall/panoramas/recency.ts';
import { archiveDir, CELL_M, imageUrl, isWholeJpeg, openForWriting, PackWriter, parseImageUrl, readImage, sha256, type ImageRow, type PanoRow, type Size, type Stored } from './store.ts';
import { streetDistance, thin } from './select.ts';

const [command, ...rest] = process.argv.slice(2);
const args = new Map(rest.map(a => { const [k, ...v] = a.replace(/^--/, '').split('='); return [k, v.join('=')] as const; }));
const num = (k: string, d: number) => args.has(k) ? Number(args.get(k)) : d;
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
let stopping = false;
for (const s of ['SIGINT', 'SIGTERM'] as const) process.on(s, () => { console.log('stopping after the images in flight'); stopping = true; });

const rate = num('rate', 3), parallel = num('parallel', 2), MAX_FAILURES = 20, MAX_LIMITED = 5, MIN_FREE_BYTES = 50e9;
let next = 0, failuresInARow = 0, limited = 0, serverErrors = 0;
/** null: the server says the thing does not exist. */
async function get(url: string): Promise<Buffer | null> {
  for (let attempt = 0; ; attempt++) {
    const at = Math.max(Date.now(), next); next = at + 1000 / rate;
    await sleep(Math.max(0, at - Date.now()));
    let wait = 2000 * 2 ** attempt;
    try {
      const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(90_000) });
      if (res.status === 404) { failuresInARow = 0; return null; }
      if (res.status === 429) { limited++; console.log(`${new Date().toISOString()} rate limited (429), retry-after ${res.headers.get('retry-after') ?? 'not given'}`); if (limited >= MAX_LIMITED) { console.log(`stopping: the city limited us ${limited} times`); stopping = true; } }
      else if (!res.ok) { serverErrors++; console.log(`${new Date().toISOString()} HTTP ${res.status}`); }
      if (!res.ok) { wait = Math.max(wait, Math.min(Number(res.headers.get('retry-after')) || 0, 600) * 1000); throw new Error(`HTTP ${res.status}`); }
      const b = Buffer.from(await res.arrayBuffer()), length = Number(res.headers.get('content-length'));
      if (length && !res.headers.get('content-encoding') && b.length !== length) throw new Error(`${b.length} of ${length} bytes`);
      failuresInARow = 0;
      return b;
    } catch (e) {
      if (++failuresInARow >= MAX_FAILURES) { stopping = true; throw new Error(`stopping: ${MAX_FAILURES} failures in a row, last ${String(e)}`); }
      if (attempt >= 5 || stopping) throw e;
      await sleep(wait);
    }
  }
}
async function pool<T>(n: number, items: Iterable<T>, f: (t: T) => Promise<void>) {
  const it = items[Symbol.iterator]();
  await Promise.all(Array.from({ length: n }, async () => { for (let r = it.next(); !r.done && !stopping; r = it.next()) await f(r.value); }));
}

/** Every capture of one query; `whole` is false when the unsorted pages came back short of the count. */
async function listAll(query: ListQuery): Promise<{ records: any[]; whole: boolean; count: number } | null> {
  const seen = new Map<string, any>();
  let url: string | null = panoramaListUrl({ ...query, pageSize: 500 }), count = 0;
  while (url) {
    if (stopping) return null;
    const body = await get(url);
    if (!body) throw new Error(`404 ${url}`);
    const json: any = JSON.parse(body.toString('utf8'));
    count = json.count;
    for (const p of json._embedded.panoramas) seen.set(p.pano_id, p);
    url = json._links.next?.href ?? null;
  }
  return { records: [...seen.values()], whole: seen.size >= count, count };
}
async function list(db: DatabaseSync) {
  const from = args.get('from'), to = args.get('to'), bbox = args.get('bbox');
  if (!bbox && (!from || !to)) throw new Error('list needs --from and --to, or --bbox and --years');
  const street = streetDistance(await loadRoads());
  const insert = db.prepare('INSERT OR REPLACE INTO pano VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)');
  const save = (records: any[], day?: string, count = 0) => {
    db.exec('BEGIN IMMEDIATE');
    try {
      for (const p of records) {
        const image = parseImageUrl(p._links.equirectangular_full.href);
        if (!image) continue;
        const [lng, lat, z] = p.geometry.coordinates, rd = lngLatToRd([lng, lat]), d = street(rd);
        insert.run(image.path, p.pano_id, captureYear(p), p.timestamp, lng, lat, z ?? null, rd.x, rd.y, Math.floor(rd.x / CELL_M), Math.floor(rd.y / CELL_M),
          p.heading, p.pitch, p.roll, p.surface_type, p.mission_type, Number.isFinite(d) ? d : null);
      }
      if (day) db.prepare('INSERT OR REPLACE INTO day VALUES (?,?,?)').run(day, count, new Date().toISOString());
      db.exec('COMMIT');
    } catch (e) { db.exec('ROLLBACK'); throw e; }
  };
  if (bbox) {
    await pool(parallel, (args.get('years') ?? '').split(',').filter(Boolean), async y => {
      const r = await listAll({ bbox, tags: `mission-${y}` });
      if (r) { save(r.records); console.log(`${y}: ${r.records.length} of ${r.count} captures in the area`); }
    });
    return;
  }
  const days: string[] = [];
  for (let t = Date.parse(from!); t <= Date.parse(to!); t += 864e5) days.push(new Date(t).toISOString().slice(0, 10));
  const known = new Set((db.prepare('SELECT day FROM day').all() as { day: string }[]).map(d => d.day));
  let total = 0;
  await pool(parallel, days.filter(d => !known.has(d)), async day => {
    const r = await listAll({ timestampAfter: day, timestampBefore: new Date(Date.parse(day) + 864e5).toISOString().slice(0, 10) });
    if (!r) return;
    // A day that comes back short is saved but listed again by the next run.
    save(r.records, r.whole ? day : undefined, r.count);
    total += r.records.length;
    if (r.count) console.log(`${day}: ${r.records.length} of ${r.count} captures (${total} this run)`);
  });
}

/** Dam square (RD): each year is copied outward from here, so an unfinished copy is whole in the middle. */
const DAM = { x: 121390, y: 487360 };
function plan(db: DatabaseSync) {
  const years = (args.get('years') ?? '').split(',').map(Number).filter(Boolean), sizes = (args.get('sizes') ?? '4000').split(',').map(Number) as Size[];
  const reach = num('street', 20), gap = num('gap', 0), box = args.get('bbox')?.split(',').map(Number);
  if (!years.length) throw new Error('plan needs --years');
  const chosen: PanoRow[] = [];
  for (const y of years) {
    const rows = db.prepare(`SELECT * FROM pano WHERE year=? AND street_m<=? ${box ? 'AND lng BETWEEN ? AND ? AND lat BETWEEN ? AND ?' : ''} ORDER BY ts, id`)
      .all(y, reach, ...(box ? [box[0], box[2], box[1], box[3]] : [])) as unknown as PanoRow[];
    const kept = thin(rows, gap);
    console.log(`${y}: ${rows.length} captures within ${reach} m of a street, ${kept.length} at least ${gap} m apart`);
    kept.sort((a, b) => Math.hypot(a.x - DAM.x, a.y - DAM.y) - Math.hypot(b.x - DAM.x, b.y - DAM.y));
    for (const r of kept) chosen.push(r);
  }
  console.log(`${chosen.length} captures x ${sizes.length} sizes = ${chosen.length * sizes.length} images`);
  if (!args.has('write')) return;
  const put = db.prepare("INSERT OR IGNORE INTO want(path,size,ord,status) SELECT ?,?,?, CASE WHEN EXISTS(SELECT 1 FROM image WHERE path=? AND size=?) THEN 'done' ELSE 'todo' END");
  const base = Number((db.prepare('SELECT coalesce(max(ord),0) AS m FROM want').get() as any).m);
  db.exec('BEGIN IMMEDIATE');
  chosen.forEach((p, i) => { for (const s of sizes) put.run(p.path, s, base + i + 1, p.path, s); });
  db.exec('COMMIT');
  console.log('queued');
}

function fromCache(url: string): Buffer | null {
  try { return fs.readFileSync(path.join(CACHE_DIR, crypto.createHash('sha1').update(url).digest('hex') + '.jpg')); } catch { return null; }
}
async function copy(db: DatabaseSync, dir: string) {
  const until = args.has('minutes') ? Date.now() + num('minutes', 0) * 6e4 : Infinity, max = num('max', Infinity), t0 = Date.now();
  const writers = new Map<number, PackWriter>(), pending = new Map<number, Stored[]>();
  let web = 0, webBytes = 0, reused = 0, missing = 0, failed = 0, taken = 0, last = Date.now();
  const flush = (year?: number) => {
    for (const [y, batch] of pending) if ((year === undefined || y === year) && batch.length) {
      let w = writers.get(y); if (!w) writers.set(y, w = new PackWriter(dir, db, y));
      w.add(batch); pending.set(y, []);
    }
  };
  const line = () => { const s = (Date.now() - t0) / 1000; return `${web} downloaded (${(webBytes / 1e9).toFixed(2)} GB, ${(web / s).toFixed(2)}/s, ${(webBytes / 1e6 / s).toFixed(1)} MB/s), ${reused} from the cache, ${missing} not on the server, ${failed} failed, ${limited} rate limited, ${serverErrors} other HTTP errors`; };
  while (!stopping) {
    const todo = db.prepare("SELECT w.path, w.size, p.year FROM want w JOIN pano p USING(path) WHERE w.status='todo' ORDER BY w.ord LIMIT 200").all() as { path: string; size: Size; year: number }[];
    if (!todo.length) break;
    const before = web + reused + missing;
    await pool(parallel, todo, async t => {
      if (taken >= max || Date.now() > until) { stopping = true; return; }
      taken++;
      const url = imageUrl(t.path, t.size);
      let b = fromCache(url);
      if (b && isWholeJpeg(b)) reused++;
      else {
        try { b = await get(url); } catch (e) { failed++; console.log(`${url}: ${String(e)}`); return; }
        if (!b) { missing++; db.prepare("UPDATE want SET status='missing' WHERE path=? AND size=?").run(t.path, t.size); return; }
        if (!isWholeJpeg(b)) { failed++; console.log(`${url}: not a whole JPEG`); return; }
        web++; webBytes += b.length;
      }
      const batch = pending.get(t.year) ?? []; batch.push({ path: t.path, size: t.size, bytes: b }); pending.set(t.year, batch);
      if (batch.length >= 20) flush(t.year);
      if (Date.now() - last > 30_000) {
        last = Date.now(); console.log(line());
        const fsInfo = fs.statfsSync(dir);
        if (fsInfo.bavail * fsInfo.bsize < MIN_FREE_BYTES) { console.log('stopping: under 50 GB free on the drive'); stopping = true; }
      }
    });
    flush();
    if (web + reused + missing === before) break; // only failures left: the next run tries them again
  }
  for (const w of writers.values()) w.close();
  console.log(line());
}

function verify(db: DatabaseSync, dir: string) {
  const n = num('sample', 0);
  const rows = db.prepare(`SELECT * FROM image ${n ? 'ORDER BY random() LIMIT ?' : 'ORDER BY pack, offset'}`).all(...(n ? [n] : [])) as unknown as ImageRow[];
  let bad = 0;
  for (const r of rows) {
    if (stopping) break;
    let ok = false;
    try { ok = sha256(readImage(dir, r)) === r.sha256; } catch { /* unreadable */ }
    if (!ok) { bad++; console.log(`damaged: ${imageUrl(r.path, r.size)} in ${r.pack}`); }
  }
  console.log(`${rows.length} images read back, ${bad} damaged`);
  if (bad) process.exitCode = 1;
}

function status(db: DatabaseSync) {
  console.table(db.prepare('SELECT p.year, count(*) AS listed, sum(p.street_m<=20) AS by_street FROM pano p GROUP BY 1').all());
  console.table(db.prepare('SELECT p.year, i.size, count(*) AS images, round(sum(i.bytes)/1e9,2) AS gb, round(avg(i.bytes)/1e6,2) AS mb_each FROM image i JOIN pano p USING(path) GROUP BY 1,2').all());
  console.table(db.prepare('SELECT status, size, count(*) AS images FROM want GROUP BY 1,2').all());
}

const dir = archiveDir();
if (!dir) throw new Error('PANO_ARCHIVE=off');
const db = openForWriting(dir);
if (command === 'list') await list(db);
else if (command === 'plan') plan(db);
else if (command === 'copy') await copy(db, dir);
else if (command === 'verify') verify(db, dir);
else if (command === 'status') status(db);
else { console.error('usage: list | plan | copy | verify | status (see the head of scripts/panoramas/archive/copy.ts)'); process.exitCode = 2; }
db.close();
