/**
 * Street doors inside shop spans (lane r25-h-span-doors-20261129; src/canalRecall/spanDoors.ts says why).
 *
 *   node --import tsx scripts/retail-ground/span-doors.ts [--no-fetch] [--publish]
 *
 * For every span in the staged template extract (data/retail-ground/shop-templates.json `spans`, grouped by
 * data/retail-ground/shop-spans.json):
 * 1. the BAG units in use in its members (PDOK BAG OGC API v2, CC0: verblijfsobjecten and panden in a box round the
 *    run, cached under .cache/retail-ground/span-doors/<host>-{vbo,pand}.json), each resolved to its panden;
 * 2. the span's street (spanStreet) and each member's flats with an address on it (frontFlats);
 * 3. each member with such flats gets a door bay on its front (memberDoorBay): where a panorama read puts it
 *    (data/retail-ground/span-door-reads.json), else at its end away from the span's middle.
 * Writes `spanDoors` (pand -> [lng0, lat0, lng1, lat1] or with a fifth field, the read leaf colour) into the staged
 * extract, the per-member report data/retail-ground/span-doors.json, and with --publish copies the staged extract to
 * public/data/extracts/amsterdam/shop-templates.json. Re-running replaces `spanDoors` only.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { pathToFileURL } from 'node:url';
import { streetKey } from '../../src/canalRecall/bagUnits.ts';
import { SPAN_COS, SPAN_LINE_M } from '../../src/canalRecall/shopSpan.ts';
import { frontFlats, memberDoorBay, spanBoard, spanGroundM, spanStreet, type MemberUnit } from '../../src/canalRecall/spanDoors.ts';

const STAGING = 'data/retail-ground/shop-templates.json', PUBLISHED = 'public/data/extracts/amsterdam/shop-templates.json';
const GROUPS = 'data/retail-ground/shop-spans.json', READS = 'data/retail-ground/span-door-reads.json', REPORT = 'data/retail-ground/span-doors.json';
const CACHE = '.cache/retail-ground/span-doors', TILES = 'public/data/extracts/amsterdam/building-tiles/14';
const OGC = 'https://api.pdok.nl/kadaster/bag/ogc/v2/collections';
const UA = { 'User-Agent': 'MapRecall/1.0 (+https://github.com/blackmad/map-recall2)' };

type Ends = [number, number, number, number];
export type SpanDoorRow = Ends | [number, number, number, number, string];
/** A read: the door's centre as a fraction of the member's front from its start on the span line (the span's first
 *  end, `spans[pand]` [lng0, lat0]), the leaf colour, the panorama it was read on. `none`: the photo shows no street
 *  door on this front (the flats' door is round the corner or in a passage). */
export type DoorRead = { at?: number; hex?: string; none?: true; pano: string; note?: string };
export type ReportRow = { pand: string; host: string; name: string; street: string | null; flats: number; otherFlats: number; frontM: number; door: 'read' | 'edge' | null; why: string };

const fid = (k: string) => (k.startsWith('NL.') ? k : `NL.IMBAG.Pand.${k}`);
const tileOf = (lng: number, lat: number) => { const n = 2 ** 14, r = lat * Math.PI / 180; return [Math.floor((lng + 180) / 360 * n), Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n)]; };

async function items(coll: 'verblijfsobject' | 'pand', key: string, bbox: string, fetchOk: boolean): Promise<Array<{ id: string; properties: Record<string, any> }>> {
  const file = path.join(CACHE, `${key}-${coll}.json`);
  if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, 'utf8')).features;
  if (!fetchOk) return [];
  const out: Array<{ id: string; properties: Record<string, any> }> = [];
  let url: string | undefined = `${OGC}/${coll}/items?f=json&limit=1000&bbox=${bbox}`;
  while (url) {
    let j: any = null;
    for (let a = 0; a < 4 && !j; a++) { try { const r = await fetch(url, { headers: UA }); if (r.ok) j = await r.json(); } catch { /* retry */ } if (!j) await new Promise(r => setTimeout(r, 2000 * (a + 1))); }
    if (!j) throw new Error(`fetch failed: ${url}`);
    out.push(...j.features.map((f: any) => coll === 'pand' ? { id: f.id, properties: { identificatie: f.properties.identificatie } } : { id: f.id, properties: { status: f.properties.status, gebruiksdoel: f.properties.gebruiksdoel, openbare_ruimte_naam: f.properties.openbare_ruimte_naam, huisnummer: f.properties.huisnummer, huisletter: f.properties.huisletter, toevoeging: f.properties.toevoeging, 'pand.href': f.properties['pand.href'] } }));
    url = j.features.length === 1000 ? j.links?.find((l: { rel: string; href: string }) => l.rel === 'next')?.href : undefined;
  }
  fs.mkdirSync(CACHE, { recursive: true });
  fs.writeFileSync(file, JSON.stringify({ url: `${OGC}/${coll}/items?bbox=${bbox}`, fetched: new Date().toISOString().slice(0, 10), features: out }));
  return out;
}

/** The members' outer rings (lng/lat) from the building tiles round the spans. */
function rings(spans: Record<string, Ends>): Map<string, number[][]> {
  const want = new Set(Object.keys(spans)), tiles = new Set<string>(), out = new Map<string, number[][]>();
  for (const [lng0, lat0, lng1, lat1] of Object.values(spans)) for (const [lng, lat] of [[lng0, lat0], [lng1, lat1]]) {
    const [x, y] = tileOf(lng, lat); for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) tiles.add(`${x + dx}/${y + dy}`);
  }
  for (const t of tiles) {
    const f = path.join(TILES, `${t}.geojson.gz`); if (!fs.existsSync(f)) continue;
    for (const ft of JSON.parse(zlib.gunzipSync(fs.readFileSync(f)).toString()).features) {
      const id = String(ft.properties.id); if (!want.has(id) || out.has(id) || Number(ft.properties.minHeight) > 2) continue;
      const g = ft.geometry, ring = g.type === 'Polygon' ? g.coordinates[0] : g.type === 'MultiPolygon' ? g.coordinates[0][0] : null;
      if (ring) out.set(id, ring);
    }
  }
  return out;
}

/** The member's front on the span line [m0, m1] (metres from the span's first end): its ring edges parallel to the
 *  line and on it (shopSpan.ts SPAN_COS, SPAN_LINE_M), projected, clamped to the span. */
export function memberOnLine(ring: readonly number[][], ends: Ends): { m0: number; m1: number; L: number } | null {
  const [lng0, lat0, lng1, lat1] = ends, kx = 111_320 * Math.cos(lat0 * Math.PI / 180), ky = 110_540;
  const P = (lng: number, lat: number) => [(lng - lng0) * kx, (lat - lat0) * ky];
  const [ex, ey] = P(lng1, lat1), L = Math.hypot(ex, ey); if (L < 1) return null;
  const ux = ex / L, uy = ey / L;
  let m0 = Infinity, m1 = -Infinity;
  for (let i = 0; i + 1 < ring.length; i++) {
    const [ax, ay] = P(ring[i][0], ring[i][1]), [bx, by] = P(ring[i + 1][0], ring[i + 1][1]), l = Math.hypot(bx - ax, by - ay);
    if (l < 0.5) continue;
    const cos = Math.abs(((bx - ax) * ux + (by - ay) * uy) / l), off = Math.abs(((ax + bx) / 2) * -uy + ((ay + by) / 2) * ux);
    if (cos < SPAN_COS || off > SPAN_LINE_M) continue;
    const a = ax * ux + ay * uy, b = bx * ux + by * uy;
    m0 = Math.min(m0, a, b); m1 = Math.max(m1, a, b);
  }
  m0 = Math.max(0, m0); m1 = Math.min(L, m1);
  return m1 - m0 >= 1 ? { m0, m1, L } : null;
}

export async function spanDoors(opts: { fetch: boolean; log?: (s: string) => void }): Promise<{ doors: Record<string, SpanDoorRow>; report: ReportRow[] }> {
  const staged = JSON.parse(fs.readFileSync(STAGING, 'utf8')) as { spans?: Record<string, Ends> };
  const spans = staged.spans ?? {}, groups = (JSON.parse(fs.readFileSync(GROUPS, 'utf8')) as { spans: Array<{ host: string; name: string; members: string[] }> }).spans;
  const reads = (fs.existsSync(READS) ? JSON.parse(fs.readFileSync(READS, 'utf8')).reads : {}) as Record<string, DoorRead>;
  const ringOf = rings(spans), doors: Record<string, SpanDoorRow> = {}, report: ReportRow[] = [];
  let n = 0;
  for (const g of groups) {
    const members = g.members.filter(m => spans[fid(m)]);
    if (!members.length) continue;
    const ends = spans[fid(members[0])];
    // A box round the members' rings, 3 m out.
    let w = Infinity, s = Infinity, e = -Infinity, nn = -Infinity;
    for (const m of members) for (const [lng, lat] of ringOf.get(fid(m)) ?? []) { w = Math.min(w, lng); e = Math.max(e, lng); s = Math.min(s, lat); nn = Math.max(nn, lat); }
    if (!Number.isFinite(w)) continue;
    const bbox = `${(w - 0.00005).toFixed(6)},${(s - 0.00003).toFixed(6)},${(e + 0.00005).toFixed(6)},${(nn + 0.00003).toFixed(6)}`;
    const pandUuid = new Map((await items('pand', g.host, bbox, opts.fetch)).map(p => [String(p.id), String(p.properties.identificatie)]));
    const byMember = new Map<string, MemberUnit[]>(members.map(m => [m, []]));
    for (const v of await items('verblijfsobject', g.host, bbox, opts.fetch)) {
      const p = v.properties; if (!/in gebruik/i.test(String(p.status ?? '')) || !p.openbare_ruimte_naam) continue;
      for (const h of (p['pand.href'] ?? []) as string[]) byMember.get(pandUuid.get(h.split('/').pop()!) ?? '')?.push({ street: String(p.openbare_ruimte_naam), use: String(p.gebruiksdoel ?? '') });
    }
    const street = spanStreet([...byMember.values()].flat());
    opts.log?.(`\r${++n}/${groups.length} spans`);
    for (const m of members) {
      const units = byMember.get(m)!, flats = street ? frontFlats(units, street, streetKey) : 0, otherFlats = units.filter(u => /woonfunctie/.test(u.use)).length - flats;
      const ring = ringOf.get(fid(m)), on = ring ? memberOnLine(ring, spans[fid(m)]) : null, read = reads[m];
      const row: ReportRow = { pand: m, host: g.host, name: g.name, street, flats, otherFlats, frontM: on ? +(on.m1 - on.m0).toFixed(2) : 0, door: null, why: '' };
      report.push(row);
      if (!units.length) { row.why = 'no BAG unit in use'; continue; }
      if (!flats) { row.why = otherFlats ? `flats only on another street (${otherFlats})` : 'no flats'; continue; }
      if (read?.none) { row.why = `read: no street door (${read.pano})`; continue; }
      if (!on) { row.why = 'no front on the span line'; continue; }
      const bay = memberDoorBay(on.m0, on.m1, 0, on.L, read?.at);
      if (!bay) { row.why = `front ${row.frontM} m too short for a door and glass`; continue; }
      const [lng0, lat0, lng1, lat1] = spans[fid(m)], f = (t: number) => [lng0 + (lng1 - lng0) * t / on.L, lat0 + (lat1 - lat0) * t / on.L].map(v => Math.round(v * 1e7) / 1e7);
      const ends2 = [...f(bay[0]), ...f(bay[1])] as Ends;
      doors[fid(m)] = read?.hex ? [...ends2, read.hex] : ends2;
      row.door = read?.at !== undefined ? 'read' : 'edge';
      row.why = read?.at !== undefined ? `read on ${read.pano}` : 'end away from the span middle';
    }
  }
  opts.log?.('\n');
  return { doors, report };
}

/** Patch the staged extract's `spanDoors`, `spanGround` and `spanBoards` (build-templates.ts calls this after it stages;
 *  SPAN_DOORS_BUILD=0 skips it there). */
export async function patchSpanExtras(opts: { fetch: boolean }): Promise<void> {
  const { doors, report } = await spanDoors({ fetch: opts.fetch, log: s => process.stderr.write(s) });
  const staged = JSON.parse(fs.readFileSync(STAGING, 'utf8')) as Record<string, unknown>;
  delete staged.spanDoors;
  if (Object.keys(doors).length) staged.spanDoors = Object.fromEntries(Object.entries(doors).sort((a, b) => (a[0] < b[0] ? -1 : 1)));
  fs.writeFileSync(STAGING, JSON.stringify(staged));
  fs.writeFileSync(REPORT, JSON.stringify({ rule: 'src/canalRecall/spanDoors.ts; scripts/retail-ground/span-doors.ts', source: 'BAG verblijfsobjecten and panden in use (Kadaster, CC0), PDOK BAG OGC API v2', members: report }, null, 1));
  const count = (f: (r: ReportRow) => boolean) => report.filter(f).length;
  console.log(`span doors: ${report.length} span members; ${count(r => r.flats > 0)} with flats on the span's street; doors ${count(r => r.door === 'read')} read, ${count(r => r.door === 'edge')} at the end; not placed: ${count(r => r.flats > 0 && !r.door)} (${[...new Set(report.filter(r => r.flats > 0 && !r.door).map(r => r.why.replace(/[\d.]+ m/, 'n m')))].join('; ')}); no flats ${count(r => !r.flats)} -> ${STAGING} spanDoors, ${REPORT}`);
  // Lane r25-h, second part (spanDoors.ts spanGroundM, spanBoard; `?spanEven=0` ignores both): one ground storey and
  // one board per span. Each member's ground storey as the game lays it out (house-line/structure/probe.ts, the game's
  // own chunk builder in Node; cached in .cache/retail-ground/span-doors/ground.json), and the span's board from
  // span-door-reads.json `boards` (by host), else the host's or a member's measured board (`boards`).
  const GROUND = path.join(CACHE, 'ground.json'), groups2 = (JSON.parse(fs.readFileSync(GROUPS, 'utf8')) as { spans: Array<{ host: string; members: string[] }> }).spans;
  const ground = (fs.existsSync(GROUND) ? JSON.parse(fs.readFileSync(GROUND, 'utf8')) : {}) as Record<string, number | null>;
  const todo = groups2.flatMap(g => g.members).filter(m => !(m in ground));
  if (todo.length) {
    const { StructureProbe } = await import('../house-line/structure/probe.ts');
    const probe = new StructureProbe();
    let k = 0;
    for (const m of todo) { try { ground[m] = (await probe.probe(m)).drawn?.groundM ?? null; } catch { ground[m] = null; } process.stderr.write(`\rground storeys ${++k}/${todo.length}`); }
    process.stderr.write('\n');
    fs.mkdirSync(CACHE, { recursive: true }); fs.writeFileSync(GROUND, JSON.stringify(ground));
  }
  const boardReads = (fs.existsSync(READS) ? JSON.parse(fs.readFileSync(READS, 'utf8')).boards ?? {} : {}) as Record<string, { board: string }>;
  const measured = Object.fromEntries(Object.entries((staged.boards ?? {}) as Record<string, string>).map(([k, v]) => [k.replace(/^NL\.IMBAG\.Pand\./, ''), v]));
  const spanGround: Record<string, number> = {}, spanBoards: Record<string, string> = {};
  let levelled = 0, boarded = 0;
  for (const g of groups2) {
    const members = g.members.filter(m => (staged.spans as Record<string, Ends> | undefined)?.[fid(m)]);
    if (members.length < 2) continue;
    const gm = spanGroundM(ground[g.host], members.map(m => ground[m]));
    if (gm) { for (const m of members) spanGround[fid(m)] = Math.round(gm * 100) / 100; levelled++; }
    const board = spanBoard(boardReads[g.host]?.board, g.host, members, measured);
    if (board) { for (const m of members) spanBoards[fid(m)] = board; boarded++; }
  }
  delete staged.spanGround; delete staged.spanBoards;
  if (Object.keys(spanGround).length) staged.spanGround = Object.fromEntries(Object.entries(spanGround).sort((a, b) => (a[0] < b[0] ? -1 : 1)));
  if (Object.keys(spanBoards).length) staged.spanBoards = Object.fromEntries(Object.entries(spanBoards).sort((a, b) => (a[0] < b[0] ? -1 : 1)));
  fs.writeFileSync(STAGING, JSON.stringify(staged));
  console.log(`span even: ${levelled} spans on one ground storey (${Object.keys(spanGround).length} pands), ${boarded} under one board (${Object.keys(spanBoards).length} pands) -> ${STAGING} spanGround, spanBoards`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  await patchSpanExtras({ fetch: !process.argv.includes('--no-fetch') });
  if (process.argv.includes('--publish')) { fs.copyFileSync(STAGING, PUBLISHED); console.log(`published -> ${PUBLISHED}`); }
}
