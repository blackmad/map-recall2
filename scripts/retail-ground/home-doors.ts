/**
 * Street doors of the homes over shops (src/canalRecall/homeDoors.ts says why).
 *
 *   node --import tsx scripts/retail-ground/home-doors.ts --lines=<census.json,...> [--only=pand,...] [--no-fetch] [--publish]
 *
 * For every shop pand in the staged template extract that is not a span member (span-doors.ts) or a custom model's bay:
 * 1. the BAG units in use in it (PDOK BAG WFS v2, CC0), fetched per ~300 m tile and split until a page is complete (the
 *    service returns unsorted pages, so paging loses units), cached under .cache/retail-ground/home-doors/;
 * 2. the wall its front stands on in the game, from scripts/retail-ground/home-door-census.ts (`--lines`);
 * 3. the doors: a panorama read (data/retail-ground/home-door-reads.json) first, else planHomeDoors.
 * Writes `homeDoors` (pand -> [lng, lat, leaves?, hex?][]) into the staged extract and a summary to
 * data/retail-ground/home-doors.json; --publish copies the staged table into the published extract. Re-running replaces
 * `homeDoors` and `homeWhole` only.
 */
import fs from 'node:fs';
import path from 'node:path';
import { planHomeDoors, sameDoors, type ReadDoorAt, type AddressUnit, type HomePorch } from '../../src/canalRecall/homeDoors.ts';
import { ORIGIN } from '../../src/canalRecall/threeBuildingFeatures.ts';

/** threeBuildingMesh.ts's local metres. */
const M_PER_DEG_LAT = 110_540, mPerDegLng = (lat: number) => 111_320 * Math.cos(lat * Math.PI / 180);

const STAGING = 'data/retail-ground/shop-templates.json', PUBLISHED = 'public/data/extracts/amsterdam/shop-templates.json';
const READS = 'data/retail-ground/home-door-reads.json', REPORT = 'data/retail-ground/home-doors.json', CACHE = '.cache/retail-ground/home-doors';
const BAYS = 'public/data/extracts/amsterdam/retail-bays.json';
const WFS = 'https://service.pdok.nl/lv/bag/wfs/v2_0?service=WFS&version=2.0.0&request=GetFeature&typeNames=bag:verblijfsobject&outputFormat=application/json&srsName=EPSG:4326&count=1000';
const DX = 0.0044, DY = 0.0027, FULL = 700;
const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);

/** [unit id, pand, use, street, number, lng, lat] */
type Unit = [string, string, string, string, number, number, number];
/** t: the door's centre as a share of the front from its left end seen from the street; none: the photo shows no door. */
type Read = { doors?: Array<{ t: number; leaves?: 2; hex?: string; porch?: HomePorch }>; /** The shop's own door, as `t`. */ shop?: number; /** The wall in the photo, its left end then its right seen from the street; `t` runs along it (else along the front the game draws). */ run?: [[number, number], [number, number]]; none?: true; /** The shop fills the whole street run. */ whole?: true; pano: string; note?: string };
type Line = { id: string; L: number; s0: number; s1: number; line: { x0: number; y0: number; ux: number; uy: number } };

async function box(w: number, s: number, e: number, n: number): Promise<any[]> {
  let j: any = null;
  for (let a = 0; a < 5 && !j; a++) {
    try { const r = await fetch(`${WFS}&bbox=${s.toFixed(6)},${w.toFixed(6)},${n.toFixed(6)},${e.toFixed(6)},urn:ogc:def:crs:EPSG::4326`, { headers: { 'User-Agent': 'MapRecall/1.0' } }); if (r.ok) j = await r.json(); } catch { /* retry */ }
    if (!j) await new Promise(r => setTimeout(r, 2000 * (a + 1)));
  }
  if (!j) throw new Error(`BAG WFS failed at ${w},${s}`);
  // A cut-off page holds 990 to 999 since December 2026, not 1,000: anything near full is split.
  if (j.features.length < FULL) return j.features;
  const x = (w + e) / 2, y = (s + n) / 2;
  return [...await box(w, s, x, y), ...await box(x, s, e, y), ...await box(w, y, x, n), ...await box(x, y, e, n)];
}
async function tileUnits(x: number, y: number, fetchOk: boolean): Promise<Unit[]> {
  const file = path.join(CACHE, `${x}_${y}.json`);
  if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!fetchOk) return [];
  const out = (await box(x * DX - 0.0005, y * DY - 0.0003, (x + 1) * DX + 0.0005, (y + 1) * DY + 0.0003)).flatMap((f): Unit[] => {
    const p = f.properties; return /in gebruik|Verbouwing/.test(p.status) ? [[p.identificatie, p.pandidentificatie, p.gebruiksdoel, p.openbare_ruimte, p.huisnummer, f.geometry.coordinates[0], f.geometry.coordinates[1]]] : [];
  });
  fs.mkdirSync(CACHE, { recursive: true }); fs.writeFileSync(file, JSON.stringify(out));
  return out;
}

const staged = JSON.parse(fs.readFileSync(STAGING, 'utf8')) as { buildings: Record<string, [number, number, number]>; spans?: Record<string, unknown>; homeDoors?: Record<string, unknown>; homeWhole?: string[]; homeShopDoor?: Record<string, [number, number]> };
const reads = (fs.existsSync(READS) ? JSON.parse(fs.readFileSync(READS, 'utf8')).reads : {}) as Record<string, Read>;
const only = arg('only')?.split(',').map(p => `NL.IMBAG.Pand.${p}`), inBays = fs.readFileSync(BAYS, 'utf8');
const lines = new Map<string, Line>(), KX = mPerDegLng(ORIGIN.lat);
/** How far the shop's own point stands from a front (m). */
const offFront = (l: Line): number => {
  const b = staged.buildings[l.id]; if (!b) return 0;
  const { x0, y0, ux, uy } = l.line, px = (b[1] - ORIGIN.lng) * KX - x0, py = (b[2] - ORIGIN.lat) * M_PER_DEG_LAT - y0, a = Math.max(l.s0, Math.min(l.s1, px * ux + py * uy));
  return Math.hypot(px - a * ux, py - a * uy);
};
for (const f of (arg('lines') ?? '').split(',').filter(Boolean)) for (const l of JSON.parse(fs.readFileSync(f, 'utf8')) as Line[]) {
  // A pand's front on its own shop's wall: the one by the shop's own point where it turns a corner or holds several
  // units (Kaldi, Van Woustraat 199: its front on the side street is the longer), then the longest.
  const had = lines.get(l.id), d = had ? offFront(l) - offFront(had) : 0;
  if (!had || d < -0.5 || d < 0.5 && l.s1 - l.s0 > had.s1 - had.s0 + 0.01) lines.set(l.id, l);
}
if (!lines.size) throw new Error('--lines: run scripts/retail-ground/home-door-census.ts first');

const tiles = [...new Set(Object.values(staged.buildings).map(b => `${Math.floor(b[1] / DX)}_${Math.floor(b[2] / DY)}`))].map(t => t.split('_').map(Number));
const byPand = new Map<string, Map<string, Unit>>();
let next = 0;
await Promise.all(Array.from({ length: 6 }, async () => {
  while (next < tiles.length) {
    const [x, y] = tiles[next++];
    for (const u of await tileUnits(x, y, !process.argv.includes('--no-fetch'))) for (const p of String(u[1]).split(',')) {
      const k = `NL.IMBAG.Pand.${p.trim()}`; (byPand.get(k) ?? byPand.set(k, new Map()).get(k)!).set(u[0], u);
    }
  }
}));

const kx = KX, out: Record<string, Array<[number, number, number?, (string | 0)?, string?]>> = {}, shopDoor: Record<string, [number, number]> = {}, n: Record<string, number> = {};
const readAt: Array<ReadDoorAt & { i: number }> = [];
const count = (k: string) => { n[k] = (n[k] ?? 0) + 1; };
for (const id of Object.keys(staged.buildings).sort()) {
  const units = [...(byPand.get(id)?.values() ?? [])], bare = id.split('.').pop()!, shops = units.filter(u => !/woonfunctie/.test(u[2]));
  const tally = new Map<string, number>(); for (const u of shops.length ? shops : units) tally.set(u[3], (tally.get(u[3]) ?? 0) + 1);
  const street = [...tally].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0]?.[0];
  if (!street || !units.some(u => /woonfunctie/.test(u[2]) && u[3] === street)) { count('no homes on the shop street'); continue; }
  count('homes on the shop street');
  if (staged.spans?.[id]) { count('.. in a shop span (span-doors.ts)'); continue; }
  if (inBays.includes(bare)) { count('.. custom model'); continue; }
  const l = lines.get(id); if (!l) { count('.. no template front in the game'); continue; }
  const read = reads[bare]; if (read?.none) { count('.. read: no door'); if (!only || only.includes(id)) out[id] = []; continue; }
  const { x0, y0, ux, uy } = l.line, at = (lng: number, lat: number) => (((lng - ORIGIN.lng) * kx - x0) * ux + ((lat - ORIGIN.lat) * M_PER_DEG_LAT - y0) * uy) / l.L;
  const addr: AddressUnit[] = units.map(u => ({ street: u[3], nr: u[4], use: u[2], t: Math.max(0, Math.min(1, at(u[5], u[6]))) }));
  const doors = read?.doors ?? planHomeDoors(addr, street, l.L, Math.max(0, Math.min(1, at(staged.buildings[id][1], staged.buildings[id][2]))));
  if (!doors.length) { count('.. block with shared stairs, or front too short'); continue; }
  count(read ? '.. door read on a photo' : '.. door by rule'); n.doors = (n.doors ?? 0) + doors.length;
  if (only && !only.includes(id)) continue;
  const run = read?.run, point = (t: number): [number, number] => run ? [+(run[0][0] + (run[1][0] - run[0][0]) * t).toFixed(7), +(run[0][1] + (run[1][1] - run[0][1]) * t).toFixed(7)] : [+(ORIGIN.lng + (x0 + ux * t * l.L) / kx).toFixed(7), +(ORIGIN.lat + (y0 + uy * t * l.L) / M_PER_DEG_LAT).toFixed(7)];
  if (read) doors.forEach((d, i) => { const [lng, lat] = point(d.t), wide = run ? Math.hypot((run[1][0] - run[0][0]) * kx, (run[1][1] - run[0][1]) * M_PER_DEG_LAT) : l.L; readAt.push({ pand: id, i, x: lng * kx, y: lat * M_PER_DEG_LAT, inM: Math.min(d.t, 1 - d.t) * wide, ...((d as { porch?: HomePorch }).porch ? { porch: (d as { porch?: HomePorch }).porch } : {}) }); });
  if (read?.shop !== undefined) shopDoor[id] = point(read.shop);
  out[id] = doors.map(d => {
    const p = point(d.t), { hex, porch } = d as { hex?: string; porch?: HomePorch };
    return porch ? [...p, d.leaves ?? 0, hex ?? 0, porch] : hex ? [...p, d.leaves ?? 0, hex] : d.leaves ? [...p, d.leaves] : p;
  });
}
// One door at a party wall, read in both neighbours' photos, is one door.
const twice = sameDoors(readAt).map(i => readAt[i]);
for (const id of new Set(twice.map(d => d.pand))) out[id] = out[id].filter((_, i) => !twice.some(d => d.pand === id && d.i === i));
n['read twice, from both neighbours'] = twice.length; n.doors -= twice.length;
staged.homeDoors = out;
staged.homeShopDoor = shopDoor;
staged.homeWhole = Object.keys(out).filter(id => reads[id.split('.').pop()!]?.whole);
fs.writeFileSync(STAGING, JSON.stringify(staged));
fs.writeFileSync(REPORT, `${JSON.stringify({ rule: 'src/canalRecall/homeDoors.ts; scripts/retail-ground/home-doors.ts', source: 'BAG verblijfsobjecten in use (Kadaster, CC0), PDOK BAG WFS v2', shopPands: Object.keys(staged.buildings).length, written: Object.keys(out).length, counts: n }, null, 1)}\n`);
if (process.argv.includes('--publish')) { const p = JSON.parse(fs.readFileSync(PUBLISHED, 'utf8')); p.homeDoors = out; p.homeWhole = staged.homeWhole; p.homeShopDoor = shopDoor; fs.writeFileSync(PUBLISHED, JSON.stringify(p)); }
console.log(Object.keys(out).length, 'pands', n);
