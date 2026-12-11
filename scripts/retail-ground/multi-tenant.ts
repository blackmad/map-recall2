/**
 * Multi-tenant pands (lane shop-host-fit, R1 blocker 1): every templated pand with at least MULTI.wallM of street wall
 * whose extract row names one tenant while the open sources put two or more businesses along that wall.
 *
 *   node --import tsx scripts/retail-ground/multi-tenant.ts [--out=data/retail-ground/multi-tenant.json]
 *
 * Sources: OSM (the Overpass shop cache and the broad census, named nodes), Foursquare OS Places
 * (data/retail-ground/fsq-places-amsterdam-*.json, fresh rows only: retailFsq.ts fsqFresh), the city's horeca
 * register (data/retail-ground/horeca-licences-*.json, granted licences not yet expired). Each business must map to a
 * template kind (retailTemplates.ts templateForTags), stand within MULTI.reachM of one of the pand's street walls, and
 * have this pand as its nearest footprint; the same name within MULTI.sameM across sources is one business.
 * Writes the list (pand, street wall m, the row's word, the businesses with source and position). template-units.ts
 * reads it as a seat source, so these businesses get units like the staleness list's unseated ones.
 */
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { ringEdges } from '../../src/canalRecall/retailHosting.ts';
import { sameName } from '../../src/canalRecall/retailSources.ts';
import { fsqFresh, fsqTags } from '../../src/canalRecall/retailFsq.ts';
import { signWord, templateForTags } from '../../src/canalRecall/retailTemplates.ts';
import { facing, local, near, type Building } from './city.ts';

export const MULTI = { wallM: 20, reachM: 8, sameM: 25, minBusinesses: 2 } as const;
export const OUT = 'data/retail-ground/multi-tenant.json';
export type Business = { id: string; name: string; t: string; at: [number, number]; src: 'osm' | 'fsq' | 'horeca' };
export type MultiPand = { pand: string; wallM: number; row: string; businesses: Business[] };

const TODAY = new Date().toISOString().slice(0, 10);
const read = <T>(f: string): T => JSON.parse(fs.readFileSync(f, 'utf8')) as T;
const latest = (dir: string, re: RegExp) => fs.readdirSync(dir).filter(f => re.test(f)).sort().pop();
const LICENCE_TAGS: Record<string, Record<string, string>> = { 'Café': { amenity: 'bar' }, 'Café met zaalverhuur': { amenity: 'bar' }, Restaurant: { amenity: 'restaurant' }, 'Restaurant met zaalverhuur': { amenity: 'restaurant' }, Eethuis: { amenity: 'restaurant' }, Fastfood: { amenity: 'fast_food' }, Alcoholvrij: { amenity: 'cafe' } };

/** The open businesses the three sources list, each mapped to a template kind. */
export function openBusinesses(): Business[] {
  const out: Business[] = [];
  const seen = new Set<string>();
  for (const f of ['.cache/retail-ground/overpass.json', (() => { const l = latest('.cache/retail-ground', /^overpass-broad-.*\.json$/); return l && `.cache/retail-ground/${l}`; })()]) {
    if (!f || !fs.existsSync(f)) continue;
    for (const e of read<{ elements: Array<{ type: string; id: number; lat?: number; lon?: number; tags?: Record<string, string> }> }>(f).elements) {
      const id = `osm:${e.type}/${e.id}`;
      if (seen.has(id) || e.type !== 'node' || e.lat === undefined || !e.tags?.name || Number(e.tags.level) > 0) continue;
      const t = templateForTags(e.tags); if (!t) continue;
      seen.add(id); out.push({ id, name: e.tags.name, t, at: [e.lon!, e.lat], src: 'osm' });
    }
  }
  const fsqFile = latest('data/retail-ground', /^fsq-places-amsterdam-\d+\.json$/);
  if (fsqFile) {
    const x = read<{ labels: string[]; places: Array<[string, string, number, number, string | null, number[], string | null, string | null]> }>(`data/retail-ground/${fsqFile}`);
    for (const [id, name, lat, lng, , li, refreshed, closed] of x.places) {
      if (!name || !fsqFresh(refreshed, closed)) continue;
      const tags = fsqTags(name, li.map(i => x.labels[i])), t = tags && templateForTags(tags);
      if (t) out.push({ id: `fsq:${id}`, name, t, at: [lng, lat], src: 'fsq' });
    }
  }
  const horeca = latest('data/retail-ground', /^horeca-licences-\d+\.json$/);
  if (horeca) for (const r of read<{ rows: Array<{ id: number; name: string; category: string; status: string; end: string | null; at: [number, number] | null }> }>(`data/retail-ground/${horeca}`).rows) {
    const name = (r.name ?? '').split(/\r?\n/)[0].trim();
    if (!r.at || !name || (r.end && r.end < TODAY) || !/^(Deels )?[Vv]erleend$/.test(r.status) || !LICENCE_TAGS[r.category]) continue;
    const t = templateForTags({ ...LICENCE_TAGS[r.category], name });
    if (t) out.push({ id: `horeca:${r.id}`, name, t, at: r.at, src: 'horeca' });
  }
  return out;
}

type Edge = ReturnType<typeof ringEdges>[number];
const segDist = (x: number, y: number, e: Edge) => { const dx = e.x1 - e.x0, dy = e.y1 - e.y0, L2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((x - e.x0) * dx + (y - e.y0) * dy) / L2)); return Math.hypot(x - (e.x0 + t * dx), y - (e.y0 + t * dy)); };
const inside = (x: number, y: number, ring: [number, number][]) => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [xi, yi] = ring[i], [xj, yj] = ring[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
const keyOf = (b: Building) => (b.id.startsWith('NL.') ? b.id : `NL.IMBAG.Pand.${b.id}`);
const footDist = (x: number, y: number, b: Building) => (inside(x, y, b.ring) ? 0 : Math.min(...ringEdges(b.ring).map(e => segDist(x, y, e))));

/** The multi-tenant pands of the template extract. */
export function multiTenantPands(buildings: Record<string, [number, number, number, string?, ...unknown[]]>, businesses: readonly Business[]): MultiPand[] {
  const byPand = new Map<string, { b: Building; list: Business[] }>();
  for (const biz of businesses) {
    const [x, y] = local(biz.at[0], biz.at[1]);
    const host = near(x, y).map(b => ({ b, d: footDist(x, y, b) })).sort((p, q) => p.d - q.d)[0];
    if (!host || host.d > MULTI.reachM || !buildings[keyOf(host.b)]) continue;
    const k = keyOf(host.b);
    let p = byPand.get(k); if (!p) byPand.set(k, p = { b: host.b, list: [] });
    p.list.push(biz);
  }
  const out: MultiPand[] = [];
  for (const [k, { b, list }] of byPand) {
    const walls = ringEdges(b.ring).filter(e => e.len >= 1 && facing(b, e));
    const wallM = walls.reduce((s, e) => s + e.len, 0);
    if (wallM < MULTI.wallM) continue;
    const along = list.filter(biz => { const [x, y] = local(biz.at[0], biz.at[1]); return walls.some(e => segDist(x, y, e) <= MULTI.reachM); });
    // One business per name: the first source in OSM, FSQ, horeca order, within sameM.
    const uniq: Business[] = [];
    for (const biz of along) if (!uniq.some(u => (sameName(u.name, biz.name) || signWord(u.name) === signWord(biz.name)) && Math.hypot((u.at[0] - biz.at[0]) * 68_000, (u.at[1] - biz.at[1]) * 111_000) <= MULTI.sameM)) uniq.push(biz);
    if (uniq.length < MULTI.minBusinesses) continue;
    out.push({ pand: k, wallM: +wallM.toFixed(1), row: String(buildings[k][3] ?? ''), businesses: uniq });
  }
  return out.sort((p, q) => q.businesses.length - p.businesses.length || (p.pand < q.pand ? -1 : 1));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
  const ext = read<{ buildings: Record<string, [number, number, number, string?]>; spans?: Record<string, unknown> }>('public/data/extracts/amsterdam/shop-templates.json');
  const biz = openBusinesses();
  const list = multiTenantPands(ext.buildings, biz).filter(p => !ext.spans?.[p.pand]);
  const bySrc = (s: string) => list.reduce((n, p) => n + p.businesses.filter(b => b.src === s).length, 0);
  const stats = { businesses: biz.length, pands: list.length, tenants: list.reduce((n, p) => n + p.businesses.length, 0), osm: bySrc('osm'), fsq: bySrc('fsq'), horeca: bySrc('horeca'), rule: MULTI };
  fs.writeFileSync(arg('out') ?? OUT, JSON.stringify({ note: 'scripts/retail-ground/multi-tenant.ts: templated pands with >= 20 m of street wall and >= 2 open businesses along it (OSM ODbL, Foursquare OS Places Apache-2.0, Gemeente Amsterdam horeca register CC BY 4.0)', stats, pands: list.map(p => ({ ...p, businesses: p.businesses.map(b => ({ ...b, at: [+b.at[0].toFixed(6), +b.at[1].toFixed(6)] })) })) }, null, 1));
  console.log(JSON.stringify(stats));
}
