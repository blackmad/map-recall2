/**
 * Lane r25-a-fsq-20261129: Foursquare OS Places against the high-street census's (b) fronts (generic shop ground floors
 * with no OSM business on them; high-street-census.ts --json). Measures, before anything is wired:
 *   - the join: an FSQ place is on a pand when its point lies in the footprint, or within NEAR_M of it and nearer it than
 *     any other footprint (the census's poisOn), or when its own address is a BAG verblijfsobject inside the pand (PDOK
 *     BAG, cached per pand by bag-vbo.ts). The address join measures how far off FSQ points sit;
 *   - the fill rate, the template each fill would take (retailFsq.ts fsqTags -> retailTemplates.ts templateForTags),
 *     freshness (date_refreshed) and how many disagree with the pand's BAG function (horeca on winkel-only, shop on
 *     bijeenkomst-only).
 *   node --max-old-space-size=8192 --import tsx scripts/retail-ground/fsq-join.ts --census=artifacts/retail-fsq/census-before.json
 *     [--out=artifacts/retail-fsq/join.json]
 */
import fs from 'node:fs';
import { grid, local, near, bagUses, bagKey, type Building } from './city.ts';
import { vbosNear } from './bag-vbo.ts';
import { insideRing, segDist } from '../../src/canalRecall/retailHosting.ts';
import { matchAddress } from '../../src/canalRecall/retailAddress.ts';
import { fsqTags, fsqFresh } from '../../src/canalRecall/retailFsq.ts';
import { templateForTags } from '../../src/canalRecall/retailTemplates.ts';

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const census = JSON.parse(fs.readFileSync(arg('census') ?? 'artifacts/retail-fsq/census-before.json', 'utf8')) as { rows: Array<{ id: string; street: string; state: string; why?: string }> };
const fsqFile = fs.readdirSync('data/retail-ground').filter(f => /^fsq-places-amsterdam-\d+\.json$/.test(f)).sort().pop()!;
const fsq = JSON.parse(fs.readFileSync(`data/retail-ground/${fsqFile}`, 'utf8')) as { labels: string[]; places: Array<[string, string, number, number, string | null, number[], string | null, string | null]> };
type Place = { id: string; name: string; lat: number; lng: number; address: string | null; labels: string[]; refreshed: string | null; x: number; y: number };
const places: Place[] = fsq.places.map(p => { const [x, y] = local(p[3], p[2]); return { id: p[0], name: p[1], lat: p[2], lng: p[3], address: p[4], labels: p[5].map(i => fsq.labels[i]), refreshed: p[6], x, y }; });
const CELL = 30, pgrid = new Map<string, Place[]>();
for (const p of places) { const k = `${Math.floor(p.x / CELL)},${Math.floor(p.y / CELL)}`; (pgrid.get(k) ?? pgrid.set(k, []).get(k)!).push(p); }
const placesNear = (x: number, y: number, r: number) => { const out: Place[] = []; const g = Math.ceil(r / CELL); for (let dx = -g; dx <= g; dx++) for (let dy = -g; dy <= g; dy++) out.push(...(pgrid.get(`${Math.floor(x / CELL) + dx},${Math.floor(y / CELL) + dy}`) ?? [])); return out; };
const ringD = (r: [number, number][], x: number, y: number) => { if (insideRing(r, x, y)) return 0; let d = Infinity; for (let i = 1; i < r.length; i++) d = Math.min(d, segDist(r[i - 1][0], r[i - 1][1], r[i][0], r[i][1], x, y)); return d; };
const byId = new Map<string, Building>(); for (const l of grid.values()) for (const b of l) byId.set(b.id, b);

/** The census's host tolerance (high-street-census.ts HOST_M). */
const NEAR_M = 6, ADDR_SEARCH_M = 40;
const parseAddr = (a: string | null) => { const m = /^(.*?)\s+(\d+.*)$/.exec((a ?? '').trim()); return m ? { street: m[1], nr: m[2] } : null; };

type Hit = { place: Place; how: 'inside' | 'near' | 'address'; d: number; addrAgrees: boolean | null; tags: Record<string, string> | null; template: string | null; fresh: boolean };
const out: Array<{ id: string; street: string; bag: string; hits: Hit[] }> = [];
const bRows = census.rows.filter(r => r.state === 'generic' && r.why?.startsWith('b'));
for (const r of bRows) {
  const b = byId.get(r.id); if (!b) continue;
  const vbos = await vbosNear(`pand-${bagKey(b.id)}`, ...lngLatOfCentroid(b));
  const inPand = (vs: typeof vbos) => (vs ?? []).filter(v => { const [x, y] = local(v.at[0], v.at[1]); return insideRing(b.ring, x, y); });
  const hits: Hit[] = [];
  for (const p of placesNear(b.cx, b.cy, ADDR_SEARCH_M + 30)) {
    const d = ringD(b.ring, p.x, p.y), a = parseAddr(p.address);
    const addrHit = a ? inPand(matchAddress(a.street, a.nr, vbos ?? [])).length > 0 : false;
    let how: Hit['how'] | null = null;
    if (d === 0) how = 'inside';
    else if (d <= NEAR_M && !near(p.x, p.y).some(o => o.id !== b.id && ringD(o.ring, p.x, p.y) < d)) how = 'near';
    else if (addrHit && d <= ADDR_SEARCH_M) how = 'address';
    if (!how) continue;
    const tags = fsqTags(p.name, p.labels);
    hits.push({ place: p, how, d: +d.toFixed(1), addrAgrees: a ? addrHit : null, tags, template: tags ? templateForTags(tags) : null, fresh: fsqFresh(p.refreshed) });
  }
  const u = bagUses[bagKey(b.id)], w = u?.area.winkelfunctie ?? 0, bj = u?.area.bijeenkomstfunctie ?? 0;
  out.push({ id: r.id, street: r.street, bag: w && bj ? 'both' : w ? 'winkel' : bj ? 'bijeenkomst' : 'none', hits });
}
function lngLatOfCentroid(b: Building): [number, number] { return [b.cx / (111_320 * Math.cos(52.37 * Math.PI / 180)) + 4.9, b.cy / 110_540 + 52.37]; }

// ---- numbers
const pct = (a: number, b: number) => `${a} of ${b} (${b ? Math.round(100 * a / b) : 0} %)`;
const horecaLabel = (h: Hit) => h.place.labels[0]?.startsWith('Dining and Drinking');
const pick = (hs: Hit[]) => [...hs].sort((a, b) => Number(!!b.template) - Number(!!a.template) || Number(b.fresh) - Number(a.fresh) || (b.place.refreshed ?? '').localeCompare(a.place.refreshed ?? '') || a.d - b.d)[0];
const any = out.filter(o => o.hits.length), withTpl = out.filter(o => o.hits.some(h => h.template)), freshTpl = out.filter(o => o.hits.some(h => h.template && h.fresh));
const lines: string[] = [];
lines.push(`(b) fronts: ${out.length}`, `any FSQ place on the pand: ${pct(any.length, out.length)}`, `a place whose category maps to a template: ${pct(withTpl.length, out.length)}`, `... and refreshed since the fresh cut: ${pct(freshTpl.length, out.length)}`);
const allHits = out.flatMap(o => o.hits);
const how = allHits.reduce((m, h) => (m[h.how] = (m[h.how] ?? 0) + 1, m), {} as Record<string, number>);
lines.push(`hits by join: ${JSON.stringify(how)}`);
const withAddr = allHits.filter(h => h.addrAgrees !== null);
lines.push(`hits with a parseable address: ${withAddr.length}; the address is a VBO in the pand: ${withAddr.filter(h => h.addrAgrees).length}`);
for (const k of ['inside', 'near'] as const) { const hs = withAddr.filter(h => h.how === k); lines.push(`  ${k}: address agrees ${pct(hs.filter(h => h.addrAgrees).length, hs.length)}`); }
const dists = allHits.filter(h => h.how === 'address').map(h => h.d).sort((a, b) => a - b);
lines.push(`address-only hits, point-to-pand distance m: ${dists.join(', ')}`);
/** A hit counts when its own address is a VBO in the pand, or it has no parseable address and its point is on the pand.
 *  A point on the pand whose address names another unit is dropped (the address outranks the point). */
const valid = (h: Hit) => h.addrAgrees === true || (h.addrAgrees === null && h.how !== 'address');
const validPands = out.filter(o => o.hits.some(h => valid(h) && h.template));
lines.push(`valid (address agrees, or no address and on the pand) with a template: ${pct(validPands.length, out.length)}; and fresh: ${pct(out.filter(o => o.hits.some(h => valid(h) && h.template && h.fresh)).length, out.length)}`);
const chosen = out.map(o => ({ o, h: pick(o.hits.filter(h => h.template && valid(h))) })).filter(v => v.h);
const tpl = chosen.reduce((m, v) => (m[v.h!.template!] = (m[v.h!.template!] ?? 0) + 1, m), {} as Record<string, number>);
lines.push(`templates of the chosen fills (any freshness): ${JSON.stringify(Object.fromEntries(Object.entries(tpl).sort((a, b) => b[1] - a[1])))}`);
const yr = chosen.reduce((m, v) => { const y = (v.h!.place.refreshed ?? 'none').slice(0, 4); m[y] = (m[y] ?? 0) + 1; return m; }, {} as Record<string, number>);
lines.push(`chosen fills by refresh year: ${JSON.stringify(Object.fromEntries(Object.entries(yr).sort()))}`);
const yrAll = allHits.reduce((m, h) => { const y = (h.place.refreshed ?? 'none').slice(0, 4); m[y] = (m[y] ?? 0) + 1; return m; }, {} as Record<string, number>);
lines.push(`all hits by refresh year: ${JSON.stringify(Object.fromEntries(Object.entries(yrAll).sort()))}`);
const dis = chosen.filter(v => (horecaLabel(v.h!) && v.o.bag === 'winkel') || (!horecaLabel(v.h!) && v.o.bag === 'bijeenkomst'));
lines.push(`chosen fills that disagree with BAG function: ${pct(dis.length, chosen.length)} (${dis.map(v => `${v.h!.place.name} [${v.h!.place.labels[0]}] on ${v.o.bag}`).join('; ')})`);
const bagMix = out.reduce((m, o) => (m[o.bag] = (m[o.bag] ?? 0) + 1, m), {} as Record<string, number>);
lines.push(`(b) fronts by BAG function: ${JSON.stringify(bagMix)}`);
const unmapped = out.filter(o => o.hits.length && !o.hits.some(h => h.template)).flatMap(o => o.hits.map(h => h.place.labels[0] ?? '?'));
const um = unmapped.reduce((m, l) => (m[l] = (m[l] ?? 0) + 1, m), {} as Record<string, number>);
lines.push(`labels on pands with no template-mapping place: ${JSON.stringify(Object.fromEntries(Object.entries(um).sort((a, b) => b[1] - a[1]).slice(0, 25)))}`);
console.log(lines.join('\n'));
fs.writeFileSync(arg('out') ?? 'artifacts/retail-fsq/join.json', JSON.stringify({ fsqFile, fronts: out.map(o => ({ ...o, hits: o.hits.map(h => ({ ...h, place: { id: h.place.id, name: h.place.name, lat: h.place.lat, lng: h.place.lng, address: h.place.address, labels: h.place.labels, refreshed: h.place.refreshed } })) })), chosen: chosen.map(v => ({ fresh: v.h!.fresh, addrAgrees: v.h!.addrAgrees, id: v.o.id, street: v.o.street, bag: v.o.bag, name: v.h!.place.name, template: v.h!.template, label: v.h!.place.labels[0], refreshed: v.h!.place.refreshed, how: v.h!.how, d: v.h!.d, at: [v.h!.place.lng, v.h!.place.lat], aim: v.h!.how === 'address' ? lngLatOfCentroid(byId.get(v.o.id)!).map(c => +c.toFixed(6)) : [v.h!.place.lng, v.h!.place.lat], fsq: v.h!.place.id, address: v.h!.place.address })) }, null, 1));
