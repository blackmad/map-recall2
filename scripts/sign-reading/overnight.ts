/**
 * The long reading, unattended on David's Mac: takes the queue in order, cuts each picture again from the panoramas on the SSD (nothing
 * lies on the disk but the few being read), asks `agy`, and adds the answers to a file line by line.
 *
 *   nohup node --import tsx scripts/sign-reading/overnight.ts --dir=~/Code/_agy-photo-reading/bulk > /dev/null 2>&1 &
 *     --queue=<jsonl>  data/sign-reading/queue.jsonl.gz: {kind: 'front' or 'shop', cut}, or {kind, key} for a ready photo, in the order to read
 *     --photos=<dir>   the ready photos, <kind>/<key>.jpg (default --dir)     --only=<kind>
 *     --week-floor=<n> stop when this much of the week's Gemini limit is left (default 25)     --free-gb=<n> with less free, fetch nothing (default 15)
 *     --five-floor=<n> wait while this much or less of the five-hour limit is left (default 5)     --first=<n> only the first n of the queue
 *     --model=gemini-4-neon-low --per=5 (10 for shops) --at-once=2 --max=<pictures>
 *
 * The limits are shared with other work, so a file limits.json in --dir goes over the arguments while it runs:
 * {"week": 39, "five": 65, "per": 10, "free": 15, "quiet": ["2026-12-26T00:50Z", "2026-12-26T01:50Z"]}; in the quiet hour it holds still.
 * The briefs are read afresh for every call, so those can be changed too.
 *
 * With less than --free-gb free it reads only what needs no fetch: ready photos, and cuts whose panorama is on the SSD. The others wait for room.
 *
 * A kind other than front is asked with its own <kind>-brief.md and <kind>-schema.json beside this file (panes: window panes of
 * old houses; shop: ordinary shop fronts, a shorter list than front that finds as many signs).
 *
 * In --dir: answers.jsonl, log.txt, state.json (where it stands). A file named PAUSE there holds it (it looks every 20 s, and lets calls
 * under way finish); one named STOP ends it. Started again, it goes on where it was. It runs at the lowest priority. When calls fail
 * (the Mac slept, no network) it waits ten minutes and tries again, and gives up after six such waits in a row. When the five-hour limit
 * is nearly spent it waits for the next one. If it cannot read the limits it stops.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import {http} from '../pand-reference/core.ts';
import {ask, left} from './agy.ts';
import {recut, type Cut} from './cutWall.ts';

type Item = {kind: 'front' | 'shop'; cut: Cut} | {kind: string; key: string};
const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3), here = import.meta.dirname, home = (p: string) => p.replace(/^~(?=\/)/, os.homedir());
const dir = home(arg('dir')!), ready = home(arg('photos') ?? dir), FLOOR = Number(arg('week-floor') ?? 25), FREE = Number(arg('free-gb') ?? 15), PER = Number(arg('per') ?? 5), AT_ONCE = Number(arg('at-once') ?? 2);
/** What needs no fetch takes hardly any room, so it goes on below --free-gb, down to this. */
const READY_FREE = 8;
const FIVE = Number(arg('five-floor') ?? 5), FIRST = Number(arg('first') ?? Infinity);
const model = arg('model') ?? 'gemini-4-neon-low', read = (f: string) => fs.readFileSync(path.join(here, f), 'utf8');
const asked = (kind: string) => { const pre = kind === 'front' ? '' : `${kind}-`; return {model, brief: read(`${pre}brief.md`), schema: path.join(here, `${pre}schema.json`)}; };
http.userAgent = 'street-photo-reader/1.0';
try { os.setPriority(19); } catch { /* already lower (started under nice) */ }
fs.mkdirSync(dir, {recursive: true});
const at = (f: string) => path.join(dir, f), idOf = (i: Item) => 'cut' in i ? i.cut.key : i.key;
const say = (s: string) => fs.appendFileSync(at('log.txt'), `${new Date().toISOString().slice(0, 19)} ${s}\n`), sleep = (s: number) => new Promise(r => setTimeout(r, s * 1000));

const raw = fs.readFileSync(arg('queue') ?? path.join(here, '../../data/sign-reading/queue.jsonl.gz'));
const queue = (raw[0] === 0x1f ? zlib.gunzipSync(raw) : raw).toString('utf8').trim().split('\n').map(l => JSON.parse(l) as Item);
const had = new Set((fs.existsSync(at('answers.jsonl')) ? fs.readFileSync(at('answers.jsonl'), 'utf8').split('\n') : []).filter(l => l.endsWith('}')).map(l => { const a = JSON.parse(l); return `${a.kind} ${a.photo}`; }));
const todo = queue.slice(0, FIRST).filter(i => !had.has(`${i.kind} ${idOf(i)}`) && (!arg('only') || i.kind === arg('only'))).slice(0, Number(arg('max') ?? Infinity));
/** Cuts whose panorama is not on the SSD, found while the disk was low: they wait for room. */
const needFetch = new Set<string>();
let room = 'all', answered = 0, failed = 0, waits = 0, over = '', limits: Awaited<ReturnType<typeof left>> = null, looked = 0, asking: Promise<void> = Promise.resolve();
const state = (now: string) => fs.writeFileSync(at('state.json'), JSON.stringify({now, pid: process.pid, at: new Date().toISOString(), answered, had: had.size, todo: todo.length, room, failed, limits}));

/** The floors, the photos a call and the quiet hour as they are now: limits.json, when there, goes over the arguments. */
function floors(): {week: number; five: number; per?: number; free: number; quiet: number[]} {
  const f = fs.existsSync(at('limits.json')) ? JSON.parse(fs.readFileSync(at('limits.json'), 'utf8')) : {};
  return {week: Number(f.week ?? FLOOR), five: Number(f.five ?? FIVE), per: f.per === undefined ? undefined : Number(f.per), free: Number(f.free ?? FREE), quiet: (f.quiet ?? [0, 0]).map((t: string) => +new Date(t))};
}
/** Holds or ends the run: PAUSE and STOP files, the quiet hour, the limits. False when it is over. */
async function mayGo(): Promise<boolean> {
  while (!over) {
    if (fs.existsSync(at('STOP'))) { over = 'STOP file'; break; }
    if (fs.existsSync(at('PAUSE'))) { state('paused'); await sleep(20); continue; }
    const [from, to] = floors().quiet;
    if (Date.now() >= from && Date.now() < to) { state('quiet hour'); await sleep(20); continue; }
    if (Date.now() - looked > 5 * 60_000) {
      looked = Date.now();
      asking = left().catch(() => null).then(l => { limits = l; if (l) say(`left of the week ${l.week} %, of five hours ${l.fiveHours} %`); });
    }
    await asking;
    if (!limits) { over = 'the limits cannot be read from `agy usage`'; break; }
    const floor = floors();
    if (limits!.week <= floor.week) { over = `the week's limit is at ${limits!.week} %`; break; }
    if (limits!.fiveHours <= floor.five) { state('waiting for the next five hours'); await sleep(300); continue; }
    return true;
  }
  return false;
}
async function batch(items: Item[]) {
  const photos: Record<string, Buffer> = {}, kind = items[0].kind;
  let put = false; // put back to wait for a fetch
  for (const i of items) try { photos[idOf(i)] = 'cut' in i ? await recut(i.cut) : fs.readFileSync(path.join(ready, i.kind, `${i.key}.jpg`)); } catch (e) {
    if (String(e).includes('offline')) { put = true; needFetch.add(idOf(i)); todo.push(i); } else say(`${idOf(i)}: no picture, ${String(e).slice(0, 120)}`);
  }
  if (!Object.keys(photos).length) { if (put) return; throw Error('no pictures'); }
  const got = await ask(asked(kind), photos);
  if (!got.answers.length) throw Error('an empty answer');
  fs.appendFileSync(at('answers.jsonl'), got.answers.map(a => `${JSON.stringify({kind, ...a, model})}\n`).join(''));
  answered += got.answers.length;
  say(`${kind} ${items.length}: ${got.answers.length} read in ${got.seconds.toFixed(0)} s ${got.tokens}`);
}
/** The next photos of one kind. Low on disk nothing is fetched (`http.offline`), and what needs no fetch goes on down to READY_FREE. */
async function take(): Promise<Item[]> {
  while (todo.length) {
    const d = fs.statfsSync(dir), free = d.bavail * d.bsize / 1e9, {per, free: floor} = floors(), low = free < floor, first = free < Math.min(floor, READY_FREE) ? -1 : todo.findIndex(i => !low || !needFetch.has(idOf(i)));
    http.offline = low;
    if (!low && needFetch.size) { needFetch.clear(); const place = new Map(queue.map((i, k) => [i, k])); todo.sort((p, q) => place.get(p)! - place.get(q)!); }
    const now = first < 0 ? 'none' : low ? 'ready' : 'all';
    if (now !== room) { room = now; say(`${free.toFixed(1)} GB free: ${{none: 'waiting for room', ready: 'only what needs no fetch', all: 'everything'}[now]}`); }
    if (first < 0) { state('waiting for disk space'); await sleep(60); if (!await mayGo()) return []; continue; }
    const most = per ?? (todo[first].kind === 'shop' ? 2 * PER : PER);
    let n = 1;
    while (n < most && todo[first + n]?.kind === todo[first].kind && !(low && needFetch.has(idOf(todo[first + n])))) n++;
    return todo.splice(first, n);
  }
  return [];
}
async function worker() {
  while (await mayGo()) {
    const items = await take();
    if (!items.length) return;
    const kind = items[0].kind;
    state('reading');
    for (let go = 0; go < 2; go++) try { await batch(items); failed = 0; waits = 0; break; } catch (e) {
      failed++; say(`${kind} ${idOf(items[0])}: failed, ${String(e).slice(0, 300)}`);
      if (failed >= 3) { if (++waits > 6) { over = 'calls keep failing'; return; } failed = 0; looked = 0; state('waiting after failures'); await sleep(600); }
      if (!await mayGo()) return;
    }
  }
}
say(`start: ${todo.length} to read, ${had.size} read before`);
await Promise.all(Array.from({length: AT_ONCE}, worker));
say(`end: ${answered} read${over ? `, stopped by ${over}` : ', nothing left in the queue'}`);
state(`ended${over ? `: ${over}` : ''}`);
