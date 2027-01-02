// Builds the city's ready-made house chunks (src/canalRecall/finishedHouses/finishedHouses.ts) without riding: the game's
// own page, phone-sized, stands in one square of the map after another, waits until the houses round it are there, and
// has its own workers build the windows, door detail, rooms and close boats of its
// sixteen parts, or the far shells, boats and landmark kits of a larger square. So a file is what a phone there would have built itself.
//
//   npx tsx scripts/houses/build-houses.ts --stops 16828/10768,16828/10769    # squares of zoom 15 (750 m)
//   ... --stops far/8414/5384                                                 # the far shells of a square of zoom 14 (1.5 km)
//   npx tsx scripts/houses/build-houses.ts --all --shard 2/10 --out finished  # a share of the city (finished-houses.yml)
//   npx tsx scripts/houses/build-houses.ts --merge finished                   # one index from the shares in a folder
//   npx tsx scripts/houses/build-houses.ts --current live.json                # `true` when that index is out of date
//   ... --against <index.json>     compares the files with those of another build: the same chunks, seen from elsewhere
//   ... --start lat,lng            where the page's ride begins (the squares must not depend on it)
//
// Goes to public/data/extracts/amsterdam/finished-houses (not in git), or --out.
import fs from 'node:fs';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';
import { chromium, devices } from 'playwright';
import { SQUARE_KINDS, squareOf, type HouseIndex } from '../../src/canalRecall/finishedHouses/finishedHouses';
import { ARGS, CHROME, gameServer, init } from '../perf/quickPage';
import { housesInputs, housesSource } from './housesSource';
import { localHouses, packAll } from './packHouses';
import { record, takeRecorded } from './recorder';

const opt = (k: string, d = '') => { const i = process.argv.indexOf(`--${k}`); return i >= 0 ? process.argv[i + 1] ?? d : d; };
const root = path.resolve(import.meta.dirname, '../..'), ZOOM = 15, N = 2 ** ZOOM, PAD_M = 500;
const lngOf = (x: number) => x / N * 360 - 180, latOf = (y: number) => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / N))) * 180 / Math.PI;

const current = opt('current');
if (current) { const live = JSON.parse(fs.readFileSync(current, 'utf8')) as { inputs?: string }; console.log(String(live.inputs !== housesInputs())); process.exit(0); }
const merge = opt('merge');
if (merge) {
  const parts = fs.readdirSync(merge).filter(f => /^part-\d+\.json$/.test(f)).map(f => JSON.parse(fs.readFileSync(path.join(merge, f), 'utf8')) as HouseIndex & { of: number; missed: string[] });
  if (!parts.length || parts.length !== parts[0].of) throw new Error(`${parts.length} shares of ${parts[0]?.of}`);
  const index: HouseIndex & { inputs: string } = { version: 2, source: housesSource(), inputs: housesInputs(), files: Object.fromEntries(parts.flatMap(p => Object.entries(p.files)).sort(([a], [b]) => a < b ? -1 : 1)) }, missed = parts.flatMap(p => p.missed);
  for (const f of fs.readdirSync(merge)) if (/^part-\d+\.json$/.test(f)) fs.rmSync(path.join(merge, f));
  fs.writeFileSync(path.join(merge, 'index.json'), JSON.stringify(index));
  console.log(`${Object.keys(index.files).length} files${missed.length ? `; squares not finished: ${missed.join(' ')}` : ''}`);
  const held = new Set(Object.values(index.files)).size;
  if (held > 19_500) console.log(`${held} files: the host takes 20,000 a project`);
  process.exit(missed.length > 10 || held > 19_500 ? 1 : 0);
}

const [share, of] = (opt('shard') || '1/1').split('/').map(Number);
const listed = new Set<string>();
{
  const file = fs.readFileSync(path.join(root, 'public/data/extracts/amsterdam/building-tiles/index-z14.json')), text = (file[0] === 0x1f ? gunzipSync(file) : file).toString();
  const tiles = [...new Set([...text.matchAll(/(?:14\/)?(\d{4})\/(\d{4})/g)].map(m => `${m[1]}/${m[2]}`))];
  for (const t of tiles) listed.add(`14/${t}`);
}
const city = (): string[] => [...listed].flatMap(t => { const [, x, y] = t.split('/').map(Number); return [[0, 0], [1, 0], [0, 1], [1, 1]].map(([i, j]) => `${2 * x + i}/${2 * y + j}`); });
const stops = (process.argv.includes('--all') ? [...city(), ...[...listed].map(t => t.replace('14/', 'far/'))] : opt('stops').split(',').filter(Boolean)).filter((_, i) => i % of === share - 1);
const out = path.resolve(opt('out') || localHouses(root));
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });

const server = gameServer(root);
await new Promise<void>(r => server.listen(0, '127.0.0.1', r));
const { port } = server.address() as { port: number };
const browser = await chromium.launch({ ...(CHROME ? { executablePath: CHROME } : {}), args: ARGS });
async function open() {
  const page = await (await browser.newContext(devices['iPhone 13'])).newPage();
  page.setDefaultTimeout(90_000);
  page.on('pageerror', e => console.log(`page error: ${String(e).slice(0, 200)}`));
  await page.addInitScript('globalThis.__name = f => f');
  await page.addInitScript({ path: path.join(root, 'scripts/perf/no-draw.js') });
  await page.addInitScript(init); await page.addInitScript(record);
  await page.route(u => !/^(127\.0\.0\.1|localhost)$/.test(u.hostname) && /^http/.test(u.protocol), r => r.abort());
  const [lat, lng] = (opt('start') || '52.37437,4.88373').split(',').map(Number);
  await page.goto(`http://127.0.0.1:${port}/ride?travel=car&governor=0&cam=fps&finishedHouses=record&poolWorkers=4#race=${lat},${lng},${lat},${lng},${lat - 0.004},${lng}`);
  await page.waitForFunction(() => { const g = (window as any).canalRecallGame; return g?.player?.x && g.state === 4 && !g.camera?.introOverview && g.vectorMap._threeBuildings?.ready; });
  await page.evaluate(() => {
    const w = window as any, g = w.canalRecallGame, p = g.player, tb = g.vectorMap._threeBuildings, tiles = g.vectorMap._completeCity;
    g._quizFreezesRide = () => false; p.handleInput = () => {};
    const H = w.__houses = { at: { x: p.x, y: p.y }, wanted: null as Set<string> | null, need: [] as string[] };
    const hold = tiles.setSuspended.bind(tiles); hold(true); tiles.setSuspended = () => {}; // only the area asked for, whatever the camera sees
    setInterval(() => { p.x = H.at.x; p.y = H.at.y; }, 50);
    p.update = function () { this.x = H.at.x; this.y = H.at.y; this.speed = this.vx = this.vy = 0; };
    tb.setDetailCentre = function (lng: number, lat: number) { this.rider = [lng, lat]; };
    const rebuild = tb.rebuild;
    tb.rebuild = function (key: string, source: unknown) { if (H.wanted?.has(key)) rebuild.call(this, key, source); };
    w.__stand = (lng: number, lat: number, pad: number[], need: string[]) => {
      H.wanted = null; H.need = need; w.__kept.clear(); H.at = g.osmLoader.latLngToWorld(lat, lng);
      tb.detailTiles = new Set(); tb.roomTiles = new Set(); tb.cellRoomTiles = new Set();
      tiles.preloadArea({ west: pad[0], south: pad[1], east: pad[2], north: pad[3] });
    };
    // A tile on the list whose part near here holds no houses is never asked for.
    const comes = (k: string) => { const [, x, y] = k.split('/').map(Number); return tiles.ringCellsOf({ x, y }).length > 0; };
    // Houses go tiles -> publish stages -> houses drawn, a frame or more each: on a slow machine the last step came late
    // and dense squares read as "no houses" (31 Dec 2026).
    const handedOn = () => !g.vectorMap._publishStages?.pending && tb.lastFeatures === (g.vectorMap._tileFeatures ?? tb.lastFeatures) && tb.lastFeatures.length === tiles.cache.collection().features.length;
    w.__inside = ([w0, s0, e0, n0]: number[]) => tiles.cache.collection().features.filter((f: any) => { let c = f.geometry.coordinates; while (Array.isArray(c[0])) c = c[0]; return c[0] > w0 && c[0] < e0 && c[1] > s0 && c[1] < n0; }).length;
    w.__loading = () => `${H.need.filter(k => !tiles.cache.has(k) && !tiles.empty.has(k) && comes(k)).length + tiles.queue.length + tiles.controllers.size + (tiles.styling ? 1 : 0) + (handedOn() ? 0 : 1)}/${tb.lastFeatures.length}`;
    const openings = tb.openingsFor;
    // The camera looks one way, and a room waits for its walls: neither matters here.
    tb.filterOffscreenGroups = () => {}; tb.holdRoom = () => false;
    // The kinds and zooms of finishedHouses.ts squareOf, with the stop's own square: "near:|2|16828|10768".
    const ofStop = (key: string, mine: Set<string>) => { for (const m of mine) { const [kind, up, x, y] = m.split('|'); if (key.startsWith(kind)) { const at = key.slice(kind.length).split('/').map(Number); return at[0] >> +up === +x && at[1] >> +up === +y; } } return false; };
    w.__build = (keys: string[], far: string, names: string[]) => {
      // A far shell is asked for before the models near it are there, so without the doorways cut for some of those.
      tb.openingsFor = far ? () => [] : openings;
      // Detail one square further than asked: a shop on the edge has its neighbours in the next one.
      const [x0, y0] = (keys[0] ?? '0/0').split('/').map(Number), n = Math.sqrt(keys.length), tilesOf = (zoom: number, edge = 0) => {
        const out: string[] = [], up = 2 ** (zoom - 17);
        for (let i = -edge; i < n * up + edge; i++) for (let j = -edge; j < n * up + edge; j++) out.push(`${x0 * up + i}/${y0 * up + j}`);
        return out;
      };
      tb.detailTiles = new Set(n ? tilesOf(17, 1) : []); tb.roomTiles = new Set(n ? tilesOf(18) : []); tb.cellRoomTiles = new Set(n ? tilesOf(20) : []);
      tb.nearBoatKeys = new Set(n ? tilesOf(18).filter(k => tb.boatNearTiles.has(k)) : []);
      tb.setFeaturesNow(tb.lastFeatures);
      const mine = new Set(names), wanted = [...tb.sourceGroups].filter(([k]: [string, unknown]) => far ? k.startsWith(`coarse:${far}~`) || k === `kit:${far}` || ofStop(k, mine) : ofStop(k, mine));
      H.wanted = new Set(wanted.map(([k]: [string, unknown]) => k));
      for (const [k, source] of wanted) { tb.chunks.delete(k); tb.pending.push(k, () => tb.rebuild(k, source)); }
      tb.pump(); return wanted.length;
    };
    w.__left = () => [...(H.wanted ?? [])].filter(k => !w.__kept.has(k)).length;
  });
  return page;
}

const files: HouseIndex['files'] = {}, missed: string[] = [], left: string[] = [], t0 = Date.now();
let bytes = 0, page = await open();
// On GitHub's machines some squares stall while loading, and the densest need longer than the limit: 15 of 1,475 on
// 1 January 2027, so nothing was published. Such a square goes to the back of the queue once, with three times as long.
const queue = [...stops], again = new Set<string>();
for (const stop of queue) {
  const patience = again.has(stop) ? 3 : 1;
  const t1 = Date.now(), far = stop.startsWith('far/') ? stop.slice(4) : '', wide = far ? 2 : 1, [x, y] = (far || stop).split('/').map(v => +v * wide), box = [lngOf(x), latOf(y + wide), lngOf(x + wide), latOf(y)], lng = (box[0] + box[2]) / 2, lat = (box[1] + box[3]) / 2;
  const dy = PAD_M / 111_320, dx = dy / Math.cos(lat * Math.PI / 180);
  const px = PAD_M / 756, lo = [Math.floor((x - px) / 2), Math.floor((y - px) / 2)], hi = [Math.floor((x + wide + px) / 2), Math.floor((y + wide + px) / 2)], near: string[] = [];
  for (let i = lo[0]; i <= hi[0]; i++) for (let j = lo[1]; j <= hi[1]; j++) near.push(`14/${i}/${j}`);
  const until = async (what: string, ms: number, ok: () => Promise<boolean>) => { const end = Date.now() + ms * patience; while (!await ok()) { if (Date.now() > end) throw new Error(what); await page.waitForTimeout(100); } };
  try {
    await page.evaluate(([lng, lat, pad, need]: any) => (window as any).__stand(lng, lat, pad, need), [lng, lat, [box[0] - dx, box[1] - dy, box[2] + dx, box[3] + dy], near.filter(k => listed.has(k))]);
    let was = '', still = 0;
    await until('its houses did not come', 60_000, async () => { const now: string = await page.evaluate(() => (window as any).__loading()); still = now === was && now.startsWith('0/') ? still + 1 : 0; was = now; return still >= 8; });
    const t2 = Date.now(), keys = far ? [] : Array.from({ length: 16 }, (_, i) => `${4 * x + i % 4}/${4 * y + (i >> 2)}`), n = await page.evaluate(([k, f, m]) => (window as any).__build(k, f, m), [keys, far, SQUARE_KINDS.filter(([kind]) => (kind === 'boats:') === !!far).map(([kind, zoom]) => far ? `${kind}|${zoom - ZOOM + 1}|${x / 2}|${y / 2}` : `${kind}|${zoom - ZOOM}|${x}|${y}`)] as const);
    if (n) {
      await until('not all built', 120_000, async () => await page.evaluate(() => (window as any).__left()) === 0);
      const recorded = (await takeRecorded(page)).filter(r => far ? r.key.startsWith(`coarse:${far}~`) || r.key === `kit:${far}` || (r.key.startsWith('boats:') && squareOf(r.key, ZOOM - 1)?.join('/') === `${ZOOM - 1}/${far}`) : !/^boats:\d/.test(r.key) && squareOf(r.key, ZOOM)?.join('/') === `${ZOOM}/${stop}`), done = await packAll(out, recorded, files);
      bytes += done.bytes; left.push(...done.left);
      console.log(`${stop} ${recorded.length} of ${n} chunks, ${(done.bytes / 1e6).toFixed(1)} MB; loaded in ${((t2 - t1) / 1000).toFixed(1)} s, built and packed in ${((Date.now() - t2) / 1000).toFixed(1)} s`);
    } else {
      const inside = await page.evaluate(b => (window as any).__inside(b), box);
      if (inside > 20) throw new Error(`${inside} buildings loaded, none grouped`);
      console.log(`${stop} no houses, ${inside} buildings, ${((Date.now() - t1) / 1000).toFixed(1)} s`);
    }
  } catch (error) {
    const last = again.has(stop); console.log(`${stop} ${last ? 'NOT FINISHED' : 'once more at the end'}: ${String((error as Error).message).slice(0, 200)}`);
    if (last) missed.push(stop); else { again.add(stop); queue.push(stop); }
    await page.context().close().catch(() => {}); page = await open();
  }
}
await browser.close(); server.close();
if (opt('shard')) fs.writeFileSync(path.join(out, `part-${share}.json`), JSON.stringify({ version: 2, files, of, missed }));
else fs.writeFileSync(path.join(out, 'index.json'), JSON.stringify({ version: 2, files } satisfies HouseIndex));
console.log(`${Object.keys(files).length} files of ${stops.length} squares, ${(bytes / 1e6).toFixed(1)} MB, ${((Date.now() - t0) / 1000).toFixed(0)} s${missed.length ? `; not finished: ${missed.join(' ')}` : ''}${left.length ? `; left out: ${left.join(', ')}` : ''}`);
if (opt('against')) {
  const other = (JSON.parse(fs.readFileSync(opt('against'), 'utf8')) as HouseIndex).files, both = Object.keys(files).filter(k => other[k]), differ = both.filter(k => other[k] !== files[k]);
  console.log(`${both.length} in both, ${differ.length} differ: ${differ.slice(0, 30).join(' ')}`);
}
