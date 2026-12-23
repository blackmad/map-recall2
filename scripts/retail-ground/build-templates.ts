/**
 * Shopfront templates (lane retail-ground-20261114): host every OSM shop/amenity node that asks for a template
 * (src/canalRecall/retailTemplates.ts templateForTags) on its pand, as build-shopfronts.ts hosts shops
 * (shopGate.ts hostForPoi, the BAG gate), count each template city-wide, in the centre (inside the Singelgracht
 * polygon below) and in the ring (within RING_KM of the Dam), and stage the extract.
 *
 *   node --import tsx scripts/retail-ground/build-templates.ts [--cache=.cache/retail-ground/overpass.json] [--samples=10]
 *   [--publish]
 *
 * Output: data/retail-ground/shop-templates.json (staged, reviewed) and, with --publish (the integrator's), the
 * browser copy public/data/extracts/amsterdam/shop-templates.json. Without --cache it fetches Overpass (the request
 * names the repo URL as contact) and writes the answer to .cache/retail-ground/overpass.json.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { hostForPoi, type BagUsesTable } from '../../src/canalRecall/shopGate.ts';
import { hostOnFront, ringEdges, insideRing as insideRingOf } from '../../src/canalRecall/retailHosting.ts';
import { FRONT_HIGHWAYS, SegmentGrid, streetDistance } from '../../src/canalRecall/streetFronts.ts';
import { CHAIN_TEMPLATES, RETAIL_TEMPLATES, TEMPLATE_LOOKS, signWord, templateForTags as typeForTags, type RetailTemplate } from '../../src/canalRecall/retailTemplates.ts';
import { RETAIL_CHAINS, chainForTags } from '../../src/canalRecall/retailChains.ts';
import { retailRealOn } from '../../src/canalRecall/retailPages.ts';
import { isIndieTemplate } from '../../src/canalRecall/retailIndependents.ts';
import { retailFsqOn } from '../../src/canalRecall/retailFsq.ts';
import { otherAddressUnit } from '../../src/canalRecall/retailFsqUnits.ts';
// Lane retail-real: a chain round 6 does not template (retailChains.ts) takes its type's template and the word '@<key>';
// RETAIL_REAL=0 stages round n's extract.
const chainOf = (tags: Record<string, string>): string | null => { if (!retailRealOn()) return null; const t = typeForTags(tags); return t && CHAIN_TEMPLATES.includes(t) ? null : chainForTags(tags); };
const templateForTags = (tags: Record<string, string>): RetailTemplate | null => { const c = chainOf(tags); return c ? RETAIL_CHAINS[c].template : typeForTags(tags); };
import { insideCentre, RING_KM, DAM } from '../../src/canalRecall/retailArea.ts';
import { streetPriors, type StreetRead } from '../../src/canalRecall/retailPuiPaint.ts';
import { bikeShopClass, bikeCode } from '../../src/canalRecall/retailBikes.ts';
import { closedByOverture, sameName, MATCH_M } from '../../src/canalRecall/retailSources.ts';
import { READ_PUBLISH_FLOOR, correctionFor, type SignRead } from '../../src/canalRecall/retailSignReads.ts';
import { addressPand, atOnStreetWall, matchAddress, type Vbo } from '../../src/canalRecall/retailAddress.ts';
import { addressVerdict, indexUnits, parseAddress, unitsAt, unitsOf, SHOP_USE, CENSUS_STREETS, type AddressVerdict, type BagUnit, type BagUnitsExtract } from '../../src/canalRecall/bagUnits.ts';
import { fillTemplate, spanOf, type SpanCandidate } from '../../src/canalRecall/shopSpan.ts';
import { bagAllowsShop } from '../../src/canalRecall/shopGate.ts';
import { segDist } from '../../src/canalRecall/retailHosting.ts';
import { memberRow, sameNameNeighbours, shopSpanNameOn } from '../../src/canalRecall/shopSpanByName.ts';

import { routingWaySegments, type RoutingWay } from '../../src/canalRecall/routingWayParts.ts';
import { CACHE, nodes, LAT0, KX, KY, local, grid, streets, walls, facing, open, near, bagUses, bagKey, namedSegs, lngLatOf, type Building, type Node } from './city.ts';
import { foldBoards } from './fold-boards.ts';
import { restoreStaleness } from '../../src/canalRecall/shopExtractStage.ts';

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const STAGING = 'data/retail-ground/shop-templates.json', PUBLISHED = 'public/data/extracts/amsterdam/shop-templates.json';

// `--explain=<osm node id>,...`: every footprint within 30 m of the node, with its distance, BAG uses and the host picked.
const explain = new Set((arg('explain') ?? '').split(',').filter(Boolean));
const placed = new Map<string, { node: number; chain?: string; t: RetailTemplate; at: [number, number]; front: 'street' | 'nearest'; name: string; tags: string; centre: boolean; ring: boolean; bike?: ReturnType<typeof bikeShopClass> }>();
const pois: Record<string, number> = {}, unhosted: Record<string, number> = {}, moved = { host: 0, nearest: 0, lost: 0, gained: 0 };
// Round 5: the pands some template POI sits on by the plain rules; a POI moves to a bigger shop next door
// (retailHosting.ts SPILL) only when no other POI holds it.
// Round 7: the address hosts staged by --addresses (retailAddress.ts): a node whose BAG address lies in another pand
// than its geometry picks is hosted on the address's pand, from the matching VBO's point.
const ADDRESS_HOSTS = 'data/retail-ground/address-hosts.json';
// Then the second sources' moves (second-sources.ts --apply, source-hosts.json); an address host outranks them. Its
// adds (businesses OSM lacks) join the OSM nodes.
const SOURCE_HOSTS = 'data/retail-ground/source-hosts.json';
const sourceHosts = (fs.existsSync(SOURCE_HOSTS) ? JSON.parse(fs.readFileSync(SOURCE_HOSTS, 'utf8')) : { hosts: {}, adds: [] }) as { hosts: Record<string, { pand: string; at: [number, number] }>; adds: Array<{ id: string; lon: number; lat: number; tags: Record<string, string>; source?: string; pand?: string; at?: [number, number] }> };
const addressHosts = new Map<string, { pand: string; at: [number, number] }>([...Object.entries(sourceHosts.hosts), ...(fs.existsSync(ADDRESS_HOSTS) ? Object.entries((JSON.parse(fs.readFileSync(ADDRESS_HOSTS, 'utf8')) as { hosts: Record<string, { pand: string; at: [number, number] }> }).hosts) : [])]);
const addressHostsFsq = new Map<string, { pand: string; at: [number, number] }>();
const sourceAdds: Node[] = sourceHosts.adds.filter(a => a.source !== 'fsq').map((a, i) => ({ id: -(i + 1), lat: a.lat, lon: a.lon, tags: { ...a.tags, 'source:retail': a.id } }));
// Lane r25-a-fsq-20261129: Foursquare OS Places adds (second-sources.ts --source=fsq), the lowest precedence: their own
// id range, placed after every other node, hosted on the pand their address names, never displacing a pand any other
// node holds, and kept out of the spill test's `occupied`, so every other row is unchanged. Listed in the extract's
// `fsq` (shopfronts.ts ignores those rows with `?retailFsq=0`); RETAIL_FSQ=0 stages without them.
const FSQ_ID0 = -1_000_000;
const isFsq = (n: Node) => n.id <= FSQ_ID0;
const fsqAdds = retailFsqOn() ? sourceHosts.adds.filter(a => a.source === 'fsq' && a.pand && a.at) : [];
// The node stands on its address's unit (inside the pand), not at FSQ's point, so the front faces that unit.
const fsqNodes: Node[] = fsqAdds.map((a, i) => ({ id: FSQ_ID0 - i, lat: a.at![1], lon: a.at![0], tags: { ...a.tags, 'source:retail': a.id } }));
for (const [i, a] of fsqAdds.entries()) addressHostsFsq.set(String(FSQ_ID0 - i), { pand: a.pand!, at: a.at! });
const osmNodes = await nodes();
// Lane r25-c-shop-looks-20261129 (round 4b): health practices (`healthcare=*` with no shop or amenity tag: physios,
// psychologists, clinics) are not in the shop/amenity cache; they come from the census's broad Overpass cache
// (.cache/retail-ground/overpass-broad-20261129.json, nodes and way centres), their own id range, and only round 4
// classifies them (famHealth), so they are placed last and never displace a row (r4Only below).
const BROAD = '.cache/retail-ground/overpass-broad-20261129.json', HEALTH_ID0 = 9_000_000_000_000;
const known = new Set(osmNodes.map(n => n.id));
const healthNodes: Node[] = fs.existsSync(BROAD) ? (JSON.parse(fs.readFileSync(BROAD, 'utf8')).elements as Array<{ type: string; id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> }>)
  .filter(e => e.tags?.healthcare && !e.tags.shop && !e.tags.amenity && !(e.type === 'node' && known.has(e.id)) && (e.lat ?? e.center?.lat) !== undefined)
  .map((e, i) => ({ id: HEALTH_ID0 + i, lat: (e.lat ?? e.center!.lat), lon: (e.lon ?? e.center!.lon), tags: { ...e.tags!, 'source:retail': `osm-${e.type}/${e.id}` } })) : [];
// Lane r25-d-shop-hosting-20261129 (join failures): the other OSM businesses the census counts (craft, office, leisure,
// tourism, the amenities outside the shop cache's list, and shop/amenity ways and areas as their centres) were never
// placed, so a trade round 4 classifies (famServices, famHoreca, gallery, ...) or a mapped way (Ice Bakery,
// w266639539) stayed generic: the census's (c). From the same broad cache, their own id range, after every other node
// (they never displace a node the shop cache holds). BROAD_JOIN=0 stages without them.
const BROAD_ID0 = 8_000_000_000_000;
const broadNodes: Node[] = process.env.BROAD_JOIN !== '0' && fs.existsSync(BROAD) ? (JSON.parse(fs.readFileSync(BROAD, 'utf8')).elements as Array<{ type: string; id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> }>)
  .filter(e => e.tags && !(e.type === 'node' && known.has(e.id)) && (e.lat ?? e.center?.lat) !== undefined && !(e.tags.healthcare && !e.tags.shop && !e.tags.amenity)
    && !(e.tags.building && !e.tags.shop && !e.tags.amenity) && (e.tags.shop || e.tags.amenity || e.tags.craft || e.tags.office || e.tags.leisure || e.tags.tourism))
  .map((e, i) => ({ id: BROAD_ID0 + i, lat: (e.lat ?? e.center!.lat), lon: (e.lon ?? e.center!.lon), tags: { ...e.tags!, 'source:retail': `osm-${e.type}/${e.id}` } })) : [];
const allNodes0 = [...osmNodes, ...sourceAdds, ...fsqNodes, ...healthNodes, ...broadNodes];
// Lane r25-c-shop-looks-20261129: a node only round 4 classifies (`?retailIndie3=0` gives it no template, or another one)
// is placed after every other node, never displaces a row and stays out of the spill test's `occupied`, so with the flag
// off every other row is exactly as before (the round-4 rows are then undrawn: the plain pui they had).
const r4Only = (tags: Record<string, string>): boolean => {
  const g = globalThis as { __canalRecallRetailIndie3?: boolean }, was = g.__canalRecallRetailIndie3;
  if (was === false) return false;
  g.__canalRecallRetailIndie3 = false; const off = templateForTags(tags);
  if (was === undefined) delete g.__canalRecallRetailIndie3; else g.__canalRecallRetailIndie3 = was;
  return off !== templateForTags(tags);
};
const allNodes = [...allNodes0.filter(n => !r4Only(n.tags ?? {})), ...allNodes0.filter(n => r4Only(n.tags ?? {}))];
const isBroad = (n: Node) => n.id >= BROAD_ID0 && n.id < HEALTH_ID0;
let addressed = 0;
// Lane r25-d-shop-hosting-20261129: an OSM business's own address is settled on the BAG units in use
// (src/canalRecall/bagUnits.ts addressVerdict, data/retail-ground/bag-units.json), not on round 7's VBO points: the
// geometric host is kept when it holds one of the address's units (any letter of a bare number: Warung Celebes 131 in
// 131A's pand), the business moves to the unit's pand when the address names a shop unit elsewhere (Abyssinia 190), and
// an address that names no unit in use says nothing (Arzu's withdrawn 112). Round 7's address hosts are superseded for
// a node with an address; a second source's move still applies when the node's address says nothing. BAG_UNITS=0
// stages as before.
const UNITS = 'data/retail-ground/bag-units.json';
const unitList = process.env.BAG_UNITS !== '0' && fs.existsSync(UNITS) ? unitsOf(JSON.parse(fs.readFileSync(UNITS, 'utf8')) as BagUnitsExtract) : null;
const unitIdx = unitList ? indexUnits(unitList) : null;
/** pand -> its biggest shop or horeca unit in use (for the multi-pand unit test of a span). */
const bigUnit = new Map<string, BagUnit>();
for (const u of unitList ?? []) if (SHOP_USE.test(u.use)) for (const k of u.pands) if (!bigUnit.has(k) || bigUnit.get(k)!.m2 < u.m2) bigUnit.set(k, u);
const verdicts = new Map<number, { v: AddressVerdict; geom: string | null }>();
const hostOn = (pandKey: string, at: [number, number]) => {
  const [x, y] = local(at[0], at[1]), pand = near(x, y).find(c => bagKey(c.id) === pandKey);
  return pand ? hostOnFront([pand], x, y, id => bagUses[bagKey(id)], facing, open) : null;
};
// The pand each template business's own point lies in and stays in (OSM, sources, health; not FSQ or the broad join), for byAddress.
let pointsInCache: Map<string, Set<number>> | null = null;
const pointsIn = () => {
  if (pointsInCache) return pointsInCache;
  pointsInCache = new Map();
  for (const n of allNodes) {
    if (isFsq(n) || isBroad(n) || Number(n.tags?.level) > 0 || !templateForTags(n.tags ?? {})) continue;
    const [x, y] = local(n.lon, n.lat), c = near(x, y).find(c => insideRingOf(c.ring, x, y)); if (!c) continue;
    const k = bagKey(c.id), t = n.tags ?? {};
    // A point whose own address moves it on (Body & Beauty's node in 152's pand, its address 150) does not take the pand.
    if (unitIdx && t['addr:street'] && t['addr:housenumber'] && addressVerdict(t['addr:street'], t['addr:housenumber'], k, unitIdx).kind === 'move') continue;
    (pointsInCache.get(k) ?? pointsInCache.set(k, new Set()).get(k)!).add(n.id);
  }
  return pointsInCache;
};
const byAddress = (n: Node) => {
  const tags = n.tags ?? {}, src = sourceHosts.hosts[String(n.id)];
  if (unitIdx && !isFsq(n) && tags['addr:street'] && tags['addr:housenumber']) {
    const [x, y] = local(n.lon, n.lat), geom = hostOnFront(near(x, y), x, y, id => bagUses[bagKey(id)], facing, open);
    const v = addressVerdict(tags['addr:street'], tags['addr:housenumber'], geom ? bagKey(geom.id) : null, unitIdx);
    verdicts.set(n.id, { v, geom: geom ? bagKey(geom.id) : null });
    if (v.kind === 'keep') return geom;
    if (v.kind === 'move') {
      // The address's shop unit lies in another pand. A target whose footprint holds another business's point is taken
      // (Pearle on Specsavers' 209, Frango on Pekelhaaring's 129, the Kinkerstraat 231-263 block on Zeeman's 241): try
      // the address's other shop pands (Specsavers' 207), then stay on the point's own pand when nothing else is in it.
      const others = (k: string) => [...(pointsIn().get(k) ?? [])].some(id => id !== n.id);
      const free = [v.pand, ...v.pands.filter(k => k !== v.pand)].find(k => !others(k));
      if (free) { const u = free === v.pand ? v.at : unitList!.find(u => SHOP_USE.test(u.use) && u.pands.includes(free))?.at ?? v.at; return hostOn(free, u) ?? geom; }
      if (geom && !others(bagKey(geom.id))) return geom;
      return hostOn(v.pand, v.at) ?? geom;
    }
    return src ? hostOn(src.pand, src.at) : null;
  }
  const a = (unitIdx && !isFsq(n) ? src : addressHosts.get(String(n.id))) ?? addressHostsFsq.get(String(n.id)); if (!a) return null;
  return hostOn(a.pand, a.at);
};
// Lane retail-real round 5 (`--r5`, off): drop a POI Overture lists only as permanently closed (retailSources.ts
// closedByOverture; the pand falls to the next POI hosted on it, else plain) and host by PARTY (retailHosting.ts).
// Held: the blind on 18 changed pands went 4 to today, 1 to the rules, 13 ties: a closed shop still leaves a
// shopfront (a plain house door is further off), and Overture's closed flag was wrong on 2 of the 2 visible drops.
const R5 = process.argv.includes('--r5');
const OVERTURE = '.cache/retail-ground/overture/places-2026-10-21.0.json', CLOSED_DROPS = 'data/retail-ground/closed-drops.json';
type Place = { id: string; name: string | null; status: string | null; lng: number; lat: number };
const placeGrid = new Map<string, Place[]>();
if (fs.existsSync(OVERTURE)) for (const p of (JSON.parse(fs.readFileSync(OVERTURE, 'utf8')) as { places: Place[] }).places) { if (!p.name) continue; const [x, y] = local(p.lng, p.lat), k = `${Math.floor(x / 100)},${Math.floor(y / 100)}`; let l = placeGrid.get(k); if (!l) placeGrid.set(k, l = []); l.push(p); }
const closedDrops: Array<{ node: number; name: string; overture: string[] }> = [];
const closedNode = new Map<number, boolean>();
const isClosed = (n: Node): boolean => {
  if (!R5) return false;
  if (closedNode.has(n.id)) return closedNode.get(n.id)!;
  const tags = n.tags ?? {}, [x, y] = local(n.lon, n.lat), gx = Math.floor(x / 100), gy = Math.floor(y / 100), ps: (Place & { d: number })[] = [];
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (const p of placeGrid.get(`${gx + dx},${gy + dy}`) ?? []) { const [px, py] = local(p.lng, p.lat); ps.push({ ...p, d: Math.hypot(px - x, py - y) }); }
  const name = tags.name ?? tags.brand, closed = closedByOverture(name, ps.map(p => ({ name: p.name!, status: p.status, d: p.d })), tags.check_date, tags.brand ?? chainOf(tags) ?? undefined);
  if (closed) closedDrops.push({ node: n.id, name: name!, overture: ps.filter(p => p.d <= MATCH_M && sameName(name, p.name!)).map(p => `overture:${p.id}`) });
  closedNode.set(n.id, closed);
  return closed;
};
const occupied = new Set<string>();
// Lane fsq-units-20261212: FSQ adds that met a held pand, with the verdict (another BAG unit or the same business).
const fsqHeld: Array<{ id: string; name: string; pand: string; holder: number; holderName: string; other: boolean; at: [number, number]; t: RetailTemplate; addr: string; holderAddr: string }> = [];
let nodeIdx: Map<number, Node> | null = null;
const nodeById = () => (nodeIdx ??= new Map(allNodes.map(n => [n.id, n])));
for (const n of allNodes) {
  const tags = n.tags ?? {};
  if (Number(tags.level) > 0 || !templateForTags(tags) || isClosed(n) || isFsq(n) || isBroad(n) || r4Only(tags)) continue;
  const [x, y] = local(n.lon, n.lat), h = byAddress(n) ?? hostOnFront(near(x, y), x, y, id => bagUses[bagKey(id)], facing, open);
  if (h) occupied.add(h.id);
}
let spilled = 0, added = 0, onStreet = 0;
const records: { n: Node; t: RetailTemplate; hit: ReturnType<typeof hostOnFront>; plain: ReturnType<typeof hostOnFront> }[] = [];
for (const n of allNodes) {
  const tags = n.tags ?? {};
  if (Number(tags.level) > 0 || isClosed(n)) continue;
  const t = templateForTags(tags);
  if (t && n.id < 0) added++;
  if (!t) continue;
  pois[t] = (pois[t] ?? 0) + 1;
  const [x, y] = local(n.lon, n.lat);
  const plain = hostOnFront(near(x, y), x, y, id => bagUses[bagKey(id)], facing, open), moved1 = t !== 'redLight' ? hostOnFront(near(x, y), x, y, id => bagUses[bagKey(id)], facing, open, true, R5) : plain;
  const addr = byAddress(n); if (addr) addressed++;
  // An FSQ add goes only where its address put it (second-sources.ts checked that pand), never by the point.
  const hit = isFsq(n) ? addr : addr ?? (moved1 && plain && moved1.id !== plain.id && occupied.has(moved1.id) ? plain : moved1);
  records.push({ n, t, hit, plain });
  if (hit && plain && hit.id !== plain.id) { spilled++; if (explain.size) console.log(`spill ${n.id} ${tags.name ?? ''}: ${bagKey(plain.id)} -> ${bagKey(hit.id)}`); }
  if (explain.has(String(n.id))) {
    console.log(`explain ${n.id} ${tags.name ?? ''} -> ${t} host ${hit ? `${bagKey(hit.id)} ${hit.inside ? 'inside' : 'outside'}, ${hit.front} front ${hit.distanceM.toFixed(1)} m` : 'none'}`);
    for (const c of near(x, y).map(c => ({ c, d: edgeDistM(c.ring, x, y) })).filter(v => v.d < 30).sort((a, b) => a.d - b.d)) {
      console.log(`  ${bagKey(c.c.id)} ${c.d.toFixed(1)} m ${JSON.stringify(bagUses[bagKey(c.c.id)] ?? null)}`);
      if (c.d < 8) for (const e of ringEdges(c.c.ring)) { const d = Math.hypot(...[0, 0]) + edgeDistM([[e.x0, e.y0], [e.x1, e.y1]], x, y); if (d < 12) console.log(`    wall ${e.len.toFixed(1)} m at ${d.toFixed(1)} m: street ${facing(c.c, e)} open ${open(c.c, e)}`); }
    }
  }
  const old = hostForPoi(near(x, y), x, y, id => bagUses[bagKey(id)]);
  if (old && !hit) moved.lost++; else if (!old && hit) moved.gained++; else if (old && hit && old.id !== hit.id) moved.host++;
  if (hit?.front === 'nearest') moved.nearest++;
  if (!hit) { unhosted[t] = (unhosted[t] ?? 0) + 1; continue; }
  // A chain outranks a type on one pand (an AH with a bar upstairs mapped at street level stays the AH).
  const held = placed.get(hit.id);
  if (held && (isFsq(n) || isBroad(n) || r4Only(tags) || RETAIL_TEMPLATES.indexOf(held.t) <= RETAIL_TEMPLATES.indexOf(t))) {
    // Lane fsq-units-20261212: an FSQ add whose address names another BAG unit than the pand's holder is a second
    // business there (TTH Oldenbarneveldt, 48A, on the Frederik Hendrikstraat 81 AH's block): template-units.ts seats it
    // as its own unit. The holder's row is not touched.
    if (isFsq(n)) {
      const hn = nodeById().get(held.node), apart = hn ? Math.hypot((hn.lon - n.lon) * KX, (hn.lat - n.lat) * KY) : 0;
      const other = hn && otherAddressUnit(tags, hn.tags ?? {}, apart);
      fsqHeld.push({ id: tags['source:retail'], name: tags.name ?? '', pand: bagKey(hit.id), holder: held.node, holderName: held.name, other: !!other, at: [n.lon, n.lat], t, addr: `${tags['addr:street'] ?? ''} ${tags['addr:housenumber'] ?? ''}`.trim(), holderAddr: hn ? `${hn.tags?.['addr:street'] ?? ''} ${hn.tags?.['addr:housenumber'] ?? ''}`.trim() : '' });
      if (other) continue;
    }
    // Storefronts 2.0: enrich an unnamed OSM shopfront from a matching Foursquare / second-source record on the same pand.
    if (held && !held.name && !held.chain && tags.name) {
      placed.set(hit.id, { ...held, name: tags.name, tags: `${held.tags} name=${tags.name} source=${isFsq(n) ? 'fsq-name' : 'second-name'}` });
    }
    continue;
  }
  const ring = Math.hypot((n.lon - DAM[0]) * KX, (n.lat - DAM[1]) * KY) / 1000 <= RING_KM;
  // Round 8: on a corner pand, the front goes on the wall facing the node's addr:street (retailAddress.ts atOnStreetWall).
  let at: [number, number] = [n.lon, n.lat];
  const pand = tags['addr:street'] && hit.front === 'street' ? near(x, y).find(c => c.id === hit.id) : undefined;
  if (pand) { const p = atOnStreetWall(pand.ring, x, y, tags['addr:street'], namedSegs.filter(s => Math.abs(s.x0 - x) < 80 && Math.abs(s.y0 - y) < 80)); if (p && Math.hypot(p[0] - x, p[1] - y) > 0.5) { at = lngLatOf(p[0], p[1]); onStreet++; } }
  placed.set(hit.id, { node: n.id, ...(chainOf(tags) ? { chain: chainOf(tags)! } : {}), t, at: [Math.round(at[0] * 1e6) / 1e6, Math.round(at[1] * 1e6) / 1e6], front: hit.front, name: tags.name ?? '', tags: Object.entries(tags).filter(([k]) => /^(shop|amenity|cuisine|brand|name|addr:street|addr:housenumber|bar|origin)$/.test(k)).map(([k, v]) => `${k}=${v}`).join(' '), centre: insideCentre(n.lon, n.lat), ring, ...(t === 'bike' ? { bike: bikeShopClass(tags) } : {}) });
}

const rows = RETAIL_TEMPLATES.map(t => {
  const all = [...placed.values()].filter(p => p.t === t);
  return { t, pois: pois[t] ?? 0, unhosted: unhosted[t] ?? 0, pands: all.length, ring: all.filter(p => p.ring).length, centre: all.filter(p => p.centre).length };
});
console.log('template        POIs  unhosted  pands  ring(<=' + RING_KM + 'km Dam)  centre(Singelgracht)');
for (const r of rows) console.log(`${r.t.padEnd(14)} ${String(r.pois).padStart(5)} ${String(r.unhosted).padStart(9)} ${String(r.pands).padStart(6)} ${String(r.ring).padStart(8)} ${String(r.centre).padStart(8)}`);
// The named hosting regressions (retailGround.test.ts): each node's candidates within 30 m, rings in local metres
// around the node, and each wall's street/open reading, so the test runs hostOnFront without the city.
const REGRESSIONS: Record<string, string> = { '2809217417': 'Kinkerstraat 252-H, MapFour (bike)', '2809219299': 'Kinkerstraat 288, Cycle (bike)', '5198582619': 'Nieuwe Hemweg 11, AH to go at a BP station: its front, not the car wash', '10829630288': 'Haarlemmerdijk 95, Keurslagerij Pouw: the 15 m white shopfront next door (349 m2 shop), not the 23 m2 unit its node falls in', '2138577015': 'Leidsestraat 94, FEBO: its Leidsestraat front, a street wall once the routing way\'s later parts count (routingWayParts.ts), not the nearest wall' };
if (process.argv.includes('--fixture')) {
  const cases = [];
  for (const n of await nodes()) {
    if (!REGRESSIONS[String(n.id)]) continue;
    const [x, y] = local(n.lon, n.lat), cands = near(x, y).filter(c => edgeDistM(c.ring, x, y) < 30 || insideRingOf(c.ring, x, y));
    const hit = hostOnFront(cands, x, y, id => bagUses[bagKey(id)], facing, open, true);
    cases.push({ node: n.id, what: REGRESSIONS[String(n.id)], expect: hit && { pand: bagKey(hit.id), front: hit.front },
      candidates: cands.map(c => ({ id: bagKey(c.id), uses: bagUses[bagKey(c.id)] ?? null, ring: c.ring.map(([px, py]) => [+(px - x).toFixed(2), +(py - y).toFixed(2)]), street: ringEdges(c.ring).map(e => facing(c, e)), open: ringEdges(c.ring).map(e => open(c, e)) })) });
  }
  fs.writeFileSync('data/retail-ground/hosting-regressions.json', JSON.stringify({ note: 'scripts/retail-ground/build-templates.ts --fixture; node at the origin, metres east/north', cases }, null, 1));
  console.log(`fixture: ${cases.length} regressions -> data/retail-ground/hosting-regressions.json`);
}
console.log(`hosting vs shopGate.hostForPoi: ${moved.host} on another pand, ${moved.lost} dropped, ${moved.gained} gained; ${moved.nearest} fronts on the node's nearest open wall (no street wall within ${6} m)`);
const samples = Number(arg('samples') ?? 0);
if (samples) {
  let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (const t of RETAIL_TEMPLATES) {
    const all = [...placed].filter(([, p]) => p.t === t), pick = all.map(v => [rnd(), v] as const).sort((a, b) => a[0] - b[0]).slice(0, samples).map(v => v[1]);
    for (const [id, p] of pick) console.log(`sample ${t} ${bagKey(id)} ${p.at.join(',')} ${p.tags}`);
  }
}
// Lane retail-real round 6: the sign reads (retailSignReads.ts correctionFor), a correction layer over OSM read off the
// newest facing panorama; on by default since round t at READ_PUBLISH_FLOOR (0.6) after its blind (`--no-reads` builds OSM only). Receipts (panorama, date, reader, confidence) stay in READS.
const READS = 'data/retail-ground/sign-reads.json', neutral: string[] = [], quiet: string[] = [], readCount: Record<string, number> = {};
if (!process.argv.includes('--no-reads') && fs.existsSync(READS)) {
  const reads = (JSON.parse(fs.readFileSync(READS, 'utf8')) as { reads: Record<string, SignRead> }).reads;
  // Lane R's De Wallen audit read every red-light row on its own measured panorama: it outranks a sign read.
  const RED_AUDIT = 'data/retail-ground/dewallen-redlight-audit.json', audited = new Set<string>();
  if (fs.existsSync(RED_AUDIT)) { const a = JSON.parse(fs.readFileSync(RED_AUDIT, 'utf8')) as Record<string, Array<{ pandId: string }>>; for (const k of ['fronts', 'notWindow', 'readNotDrawn']) for (const f of a[k] ?? []) audited.add(bagKey(f.pandId)); }
  for (const [id, p] of [...placed]) {
    const r = reads[bagKey(id)]; if (!r || r.node !== p.node) continue;
    if (p.t === 'redLight' && audited.has(bagKey(id))) { readCount.audited = (readCount.audited ?? 0) + 1; continue; }
    const floor = Number(arg('read-floor') ?? READ_PUBLISH_FLOOR);
    const c = correctionFor(r, templateForTags, floor);
    readCount[c.action] = (readCount[c.action] ?? 0) + 1;
    if (c.action === 'keep') {
      // Storefronts 2.0: keep a verified sign-read name on an unnamed OSM shopfront rather than discarding r.name.
      if (!p.name && !p.chain && r.name && (r.conf ?? 0) >= floor) {
        placed.set(id, { ...p, name: r.name, tags: `${p.tags} name=${r.name} source=sign-read` });
        readCount.namedFromRead = (readCount.namedFromRead ?? 0) + 1;
      }
      continue;
    }
    if (c.action === 'template') {
      // Same template: keep the row, but a read that names a different business renames it (r25-i 2026-11-29: Al
      // Basha -> Jammou, Seafood Bistro -> Noodlebar; the old OSM name otherwise stayed lettered on the front).
      if (c.template === p.t) {
        readCount.sameTemplate = (readCount.sameTemplate ?? 0) + 1;
        if (c.tags.name && !p.chain && !sameName(c.tags.name, p.name)) { placed.set(id, { ...p, name: c.tags.name, tags: `${p.tags} name=${c.tags.name} source=sign-read` }); readCount.renamed = (readCount.renamed ?? 0) + 1; }
        continue;
      }
      // Lane retail-categories: a read that names an independents' business (retailIndependents.ts) was a neutral front
      // before those templates; it stays listed neutral, so `?retailIndie=0` draws it as before.
      if (isIndieTemplate(c.template)) neutral.push(id);
      const chain = chainOf(c.tags);
      placed.set(id, { ...p, chain: chain ?? undefined, t: c.template, name: c.tags.name ?? '', tags: Object.entries(c.tags).map(([k, v]) => `${k}=${v}`).join(' ') + ' source=sign-read', bike: c.template === 'bike' ? bikeShopClass(c.tags) : undefined });
      if (!chain) delete placed.get(id)!.chain;
      if (c.template !== 'bike') delete placed.get(id)!.bike;
      continue;
    }
    placed.delete(id);
    (c.action === 'quiet' ? quiet : neutral).push(id);
  }
  console.log(`sign reads (${READS}): ${JSON.stringify(readCount)}; ${neutral.length} neutral fronts, ${quiet.length} quiet pands`);
}
// Lane r25-d-shop-hosting-20261129 (step 5, src/canalRecall/shopSpan.ts): a business over several buildings. Every
// template row's neighbours named by its address range, its multi-pand BAG unit, a second source's same-name host or
// its own point (node in one shop pand, address in the next) join it when they touch the chain, face its street line
// and hold no other business; each joined pand without a row takes the host's row at its own front. SHOP_SPAN_BUILD=0
// stages without spans.
const spans: Record<string, [number, number, number, number]> = {}, spanAdded: string[] = [], spanLog: Array<{ host: string; name: string; t: string; members: string[]; why: string[] }> = [];
const nameSpan = shopSpanNameOn(process.env);
if (unitIdx && process.env.SHOP_SPAN_BUILD !== '0') {
  const byId = new Map<string, Building>(); for (const list of grid.values()) for (const b of list) byId.set(b.id, b);
  const fid = (k: string) => k.startsWith('NL.') ? k : `NL.IMBAG.Pand.${k}`;
  const cand = (id: string): SpanCandidate | null => { const b = byId.get(id); return b ? { id, ring: b.ring, fronts: ringEdges(b.ring).filter(e => facing(b, e)) } : null; };
  const nodeOf = new Map(allNodes.map(n => [n.id, n]));
  const quietSet = new Set([...quiet, ...neutral]), claimed = new Set<string>();
  // Bigger businesses first, so a multi-bay supermarket claims its bays before a neighbour's row is copied in.
  const hosts = [...placed].sort((a, b) => (bagUses[bagKey(b[0])]?.area.winkelfunctie ?? 0) - (bagUses[bagKey(a[0])]?.area.winkelfunctie ?? 0) || (a[0] < b[0] ? -1 : 1));
  for (const [hid, p] of hosts) {
    if (claimed.has(hid) || p.t === 'redLight') continue;
    const n = nodeOf.get(p.node), tags = n?.tags ?? {}, wanted = new Map<string, string>(), H = bagKey(hid);
    const want = (k: string, why: string) => { if (k !== H && !wanted.has(k)) wanted.set(k, why); };
    const v = n ? verdicts.get(n.id) : undefined;
    if (v && v.v.kind !== 'none') {
      const q = parseAddress(tags['addr:housenumber']), units = unitsAt(tags['addr:street'], tags['addr:housenumber'], unitIdx);
      if (q && q.nrs.length > 1) for (const u of units) for (const k of u.pands) want(k, 'range');
      // Its point in a shop pand next door, its address here (or the reverse): the business has both.
      if (v.geom && v.geom !== H && bagAllowsShop(bagUses[v.geom])) want(v.geom, 'point');
      const src = sourceHosts.hosts[String(p.node)] as { pand: string; name?: string } | undefined;
      if (src && src.pand !== H && sameName(src.name ?? '', p.name)) want(src.pand, 'source');
    }
    // The host's own biggest shop unit lies in several panden (a multi-bay supermarket: AH at JPH 142-H, seven).
    const big = bigUnit.get(H);
    if (big && big.pands.length > 1) for (const k of big.pands) want(k, 'unit');
    // Lane shop-small-fixes R6a (SHOP_SPAN_NAME=1, shopSpanByName.ts; note 7089a49b, Sterk): the same business named on
    // a touching pand of the street line is the same tenant.
    if (nameSpan) {
      const xy = (q: { at: [number, number] }) => local(q.at[0], q.at[1]) as [number, number];
      for (const k of sameNameNeighbours(hid, { name: p.name, xy: xy(p) }, [...placed].filter(([q]) => !claimed.has(q)).map(([q, r]) => [q, { name: r.name, xy: xy(r) }] as const))) want(bagKey(k), 'name');
    }
    if (!wanted.size) continue;
    const host = cand(hid); if (!host?.fronts.length) continue;
    const [px, py] = local(p.at[0], p.at[1]);
    const hostFront = [...host.fronts].sort((e, f) => segDist(e.x0, e.y0, e.x1, e.y1, px, py) - segDist(f.x0, f.y0, f.x1, f.y1, px, py))[0];
    const free = (id: string) => !claimed.has(id) && !quietSet.has(id) && (!placed.has(id) || sameName(placed.get(id)!.name, p.name));
    const sp = spanOf(host, hostFront, [...wanted.keys()].map(k => cand(fid(k))).filter((c): c is SpanCandidate => !!c), free);
    if (!sp) continue;
    const ends = [...lngLatOf(sp.from[0], sp.from[1]), ...lngLatOf(sp.to[0], sp.to[1])].map(v => Math.round(v * 1e7) / 1e7) as [number, number, number, number];
    for (const m of sp.members) {
      claimed.add(m); spans[m] = ends;
      // One tenant, one template: a same-name member draws the host's (the bigger shop's) template.
      if (placed.has(m)) { if (nameSpan && m !== hid) placed.set(m, memberRow(placed.get(m)!, p)); continue; }
      const f = sp.fronts[m], at = lngLatOf((f.x0 + f.x1) / 2, (f.y0 + f.y1) / 2);
      placed.set(m, { ...p, at: [Math.round(at[0] * 1e6) / 1e6, Math.round(at[1] * 1e6) / 1e6], front: 'street' });
      spanAdded.push(m);
    }
    spanLog.push({ host: H, name: p.name, t: p.t, members: sp.members.map(bagKey), why: sp.members.filter(m => m !== hid).map(m => wanted.get(bagKey(m)) ?? '?') });
  }
  console.log(`shop spans (shopSpan.ts): ${spanLog.length} businesses over ${Object.keys(spans).length} pands, ${spanAdded.length} rows added`);
  fs.writeFileSync('data/retail-ground/shop-spans.json', JSON.stringify({ rule: 'src/canalRecall/shopSpan.ts; build-templates.ts', spans: spanLog }, null, 1));
}
// Lane r25-d-shop-hosting-20261129 (plan steps 4 and 6, shopSpan.ts fillTemplate; `?shopFill=0` drops these rows).
// A shop front no source gives a trade: an OSM vacant unit (shop=vacant, disused:*) draws the vacant look; a pand with
// no business at all draws by its BAG function (winkel: the goods family, bijeenkomst: the horeca family). Fronts are
// the generic shop cells (shopfronts.json) and the quiet BAG shop pands whose shop unit stands on a street front under
// its own street's name. A front some business stands on (a trade no template covers) is left to the trade families;
// a sign read's quiet or neutral pand is left as read. SHOP_FILL_BUILD=0 stages without the fill.
const fill: string[] = [], fillCount: Record<string, number> = {};
if (unitIdx && process.env.SHOP_FILL_BUILD !== '0') {
  const shopfronts = JSON.parse(fs.readFileSync('public/data/extracts/amsterdam/shopfronts.json', 'utf8')) as { buildings: Record<string, number> };
  const readSet = new Set([...quiet, ...neutral]);
  const censusStreet = new Set(CENSUS_STREETS.map(s => s.toLowerCase()));
  // Every OSM business the census counts (high-street-census.ts: ground floor, not an outline tagged with a use, not
  // street furniture), and whether it is a vacant unit.
  const SKIP = /^(bench|waste_basket|bicycle_parking|parking|parking_entrance|vending_machine|post_box|telephone|recycling|drinking_water|toilets|atm|charging_station|clock|fountain|motorcycle_parking|parcel_locker|grit_bin|shelter|loading_dock|bicycle_repair_station|letter_box|taxi|car_sharing|waste_disposal|public_bookcase|compressed_air|water_point|bbq|picnic_table|playground|pitch|garden|park|outdoor_seating|hunting_stand|street_lamp)$/;
  const biz: Array<{ x: number; y: number; vacant: boolean }> = [];
  for (const e of fs.existsSync(BROAD) ? JSON.parse(fs.readFileSync(BROAD, 'utf8')).elements as Array<{ lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> }> : []) {
    const lat = e.lat ?? e.center?.lat, lon = e.lon ?? e.center?.lon, t = e.tags; if (lat == null || lon == null || !t) continue;
    if (t.building && !t.shop && !t.amenity) continue;
    if (Number(String(t.level ?? '0').split(';')[0]) > 0 || SKIP.test(t.amenity ?? t.leisure ?? '')) continue;
    const vacant = t.shop === 'vacant' || !!t['disused:shop'] || !!t['disused:amenity'];
    if (!vacant && !(t.shop || t.amenity || t.office || t.craft || t.healthcare || t.tourism || t.leisure)) continue;
    const [x, y] = local(lon, lat); biz.push({ x, y, vacant });
  }
  const BIZ_CELL = 30, bizGrid = new Map<string, typeof biz>();
  for (const b of biz) { const k = `${Math.floor(b.x / BIZ_CELL)},${Math.floor(b.y / BIZ_CELL)}`; (bizGrid.get(k) ?? bizGrid.set(k, []).get(k)!).push(b); }
  const ringD = (r: [number, number][], x: number, y: number) => { if (insideRingOf(r, x, y)) return 0; let d = Infinity; for (let i = 1; i < r.length; i++) d = Math.min(d, segDist(r[i - 1][0], r[i - 1][1], r[i][0], r[i][1], x, y)); return d; };
  // The census's host test: inside the pand, or within 6 m and nearer it than any other footprint.
  const bizOn = (b: Building) => {
    const out: typeof biz = [], gx = Math.floor(b.cx / BIZ_CELL), gy = Math.floor(b.cy / BIZ_CELL);
    for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) for (const p of bizGrid.get(`${gx + dx},${gy + dy}`) ?? []) {
      const d = ringD(b.ring, p.x, p.y); if (d > 6) continue;
      if (d > 0 && near(p.x, p.y).some(o => o.id !== b.id && ringD(o.ring, p.x, p.y) < d)) continue;
      out.push(p);
    }
    return out;
  };
  const streetNear = (x: number, y: number) => { let best = '', bd = 25; for (const s of namedSegs) { if (Math.abs(s.x0 - x) > 120 || Math.abs(s.y0 - y) > 120) continue; const d = segDist(s.x0, s.y0, s.x1, s.y1, x, y); if (d < bd) { bd = d; best = s.name; } } return best; };
  for (const list of grid.values()) for (const b of list) {
    if (placed.has(b.id) || readSet.has(b.id)) continue;
    const k = bagKey(b.id), uses = bagUses[k];
    if (!bagAllowsShop(uses)) continue;
    const generic = shopfronts.buildings[b.id] !== undefined, unit = bigUnit.get(k);
    const fronts = ringEdges(b.ring).filter(e => facing(b, e));
    if (!fronts.length) continue;
    // The front: the street wall nearest the pand's shop unit (else its longest street wall).
    const [ux, uy] = unit ? local(unit.at[0], unit.at[1]) : [b.cx, b.cy];
    const wall = unit ? [...fronts].sort((e, f) => segDist(e.x0, e.y0, e.x1, e.y1, ux, uy) - segDist(f.x0, f.y0, f.x1, f.y1, ux, uy))[0] : [...fronts].sort((e, f) => f.len - e.len)[0];
    if (!generic) {
      // A quiet BAG shop pand: only when its unit stands within 6 m of a street wall facing the unit's own street.
      // Plan step 6 is the census streets' quiet shop pands; elsewhere a quiet BAG shop is often an office or a back room.
      if (!unit || !censusStreet.has(unit.street.toLowerCase()) || segDist(wall.x0, wall.y0, wall.x1, wall.y1, ux, uy) > 6 || wall.len < 2.5) continue;
      const st = streetNear((wall.x0 + wall.x1) / 2, (wall.y0 + wall.y1) / 2);
      if (!st || st.toLowerCase() !== unit.street.toLowerCase()) continue;
    }
    const on = bizOn(b), vacant = on.some(p => p.vacant);
    if (on.some(p => !p.vacant)) continue;
    const t = fillTemplate(vacant, uses?.area.winkelfunctie ?? 0, uses?.area.bijeenkomstfunctie ?? 0);
    if (!t) continue;
    const tt = segDist(wall.x0, wall.y0, wall.x1, wall.y1, ux, uy) <= 12 ? Math.max(0.15, Math.min(0.85, ((ux - wall.x0) * (wall.x1 - wall.x0) + (uy - wall.y0) * (wall.y1 - wall.y0)) / (wall.len * wall.len))) : 0.5;
    const at = lngLatOf(wall.x0 + (wall.x1 - wall.x0) * tt, wall.y0 + (wall.y1 - wall.y0) * tt);
    placed.set(b.id, { node: 0, t, at: [Math.round(at[0] * 1e6) / 1e6, Math.round(at[1] * 1e6) / 1e6], front: 'street', name: '', tags: `fill=${generic ? 'generic' : 'quiet'} bag=${t}`, centre: insideCentre(at[0], at[1]), ring: false });
    fill.push(b.id);
    fillCount[`${generic ? 'generic' : 'quiet'} ${t}`] = (fillCount[`${generic ? 'generic' : 'quiet'} ${t}`] ?? 0) + 1;
  }
  console.log(`shop fill (shopSpan.ts fillTemplate): ${fill.length} fronts ${JSON.stringify(fillCount)}`);
}
// Storefronts 2.0: skip non-chain shopfront rows that expect a real business name (`word === 'name'`) and still lack
// one after OSM + Foursquare + Mapillary/panorama sign-read enrichment (demote to neutral; zero invented signage).
let skippedUnnamed = 0;
const fillSet = new Set(fill);
for (const [id, p] of [...placed]) {
  if (p.chain || p.t === 'redLight' || p.t === 'vacant' || fillSet.has(id)) continue;
  if (TEMPLATE_LOOKS[p.t].word === 'name' && !signWord(p.name)) {
    placed.delete(id);
    neutral.push(id);
    skippedUnnamed++;
  }
}
if (skippedUnnamed) console.log(`unnamed shops skipped (demoted to neutral, no verified name): ${skippedUnnamed}`);
const out = { version: 1, source: '© OpenStreetMap contributors (ODbL), Overpass ' + new Date(fs.statSync(CACHE).mtime).toISOString().slice(0, 10), templates: [...RETAIL_TEMPLATES], buildings: Object.fromEntries([...placed].sort().map(([id, p]) => [id, [RETAIL_TEMPLATES.indexOf(p.t), p.at[0], p.at[1], ...(p.chain ? [`@${p.chain}`] : TEMPLATE_LOOKS[p.t].word === 'name' && signWord(p.name) ? [signWord(p.name)] : p.front === 'nearest' ? [''] : []), ...(p.front === 'nearest' ? [1] : [])]])) };
if (neutral.length) Object.assign(out, { neutral: neutral.sort() });
if (Object.keys(spans).length) Object.assign(out, { spans: Object.fromEntries(Object.entries(spans).sort((a, b) => a[0] < b[0] ? -1 : 1)), spanAdded: spanAdded.sort() });
if (fill.length) Object.assign(out, { fill: fill.sort() });
const fsqRows = [...placed].filter(([, p]) => p.node <= FSQ_ID0).map(([id]) => id).sort();
if (fsqRows.length) Object.assign(out, { fsq: fsqRows });
console.log(`fsq (Foursquare OS Places, lowest precedence): ${fsqAdds.length} adds, ${fsqRows.length} pands filled`);
if (quiet.length) Object.assign(out, { quiet: quiet.sort() });
// Lane retail-real (coordinator 2026-11-16): lane R's De Wallen audit (data/retail-ground/dewallen-redlight-audit.json,
// from 394d2f52b, used as data). The 27 window rows carry their measured window front as the row's sixth field
// ({s: [lng0, lat0, lng1, lat1] the span on the front line, d doors, t tube, c curtains, f frame hex}); the 18 closed or
// not-a-window pands and the 3 read-not-drawn ones lose the redLight template under retailReal ({x: 1}); the 21 with no
// view keep it.
const AUDIT = 'data/retail-ground/dewallen-redlight-audit.json';
if (fs.existsSync(AUDIT)) {
  type WF = { a0: number; a1: number; doors?: number; tube?: string; curtains?: string; frameHex?: string };
  const audit = JSON.parse(fs.readFileSync(AUDIT, 'utf8')) as { fronts: Array<{ pandId: string; frontLine: [[number, number], [number, number]]; windowFront: WF }>; notWindow: Array<{ pandId: string }>; readNotDrawn: Array<{ pandId: string }> };
  const rows = out.buildings as Record<string, unknown[]>, red = RETAIL_TEMPLATES.indexOf('redLight');
  const key = (id: string) => (rows[id] ? id : rows[`NL.IMBAG.Pand.${id}`] ? `NL.IMBAG.Pand.${id}` : null);
  let drawn = 0, dropped = 0;
  for (const f of audit.fronts) {
    const k = key(f.pandId); if (!k || rows[k][0] !== red) continue;
    const [[x0, y0], [x1, y1]] = f.frontLine, w = f.windowFront, at = (t: number) => [+(x0 + (x1 - x0) * t).toFixed(7), +(y0 + (y1 - y0) * t).toFixed(7)];
    const [ax, ay] = at(w.a0), [bx, by] = at(w.a1), mid = at((w.a0 + w.a1) / 2);
    rows[k] = [red, mid[0], mid[1], '', 0, { s: [ax, ay, bx, by], ...(w.doors ? { d: w.doors } : {}), ...(w.tube ? { t: w.tube } : {}), ...(w.curtains ? { c: w.curtains } : {}), ...(w.frameHex ? { f: w.frameHex } : {}) }];
    drawn++;
  }
  // Marked {x: 1} rather than deleted, so `?retailReal=0` still draws round n's front there.
  for (const f of [...audit.notWindow, ...audit.readNotDrawn]) { const k = key(f.pandId); if (k && rows[k][0] === red) { const r = rows[k]; rows[k] = [r[0], r[1], r[2], r[3] ?? '', r[4] ?? 0, { x: 1 }]; dropped++; } }
  console.log(`De Wallen audit: ${drawn} measured window fronts, ${dropped} redLight templates dropped (closed, not a window, or read not drawn)`);
}
// Round 4: the pui paint measured on street panoramas (measure-pui.ts; receipts stay in its file), for any shop pand.
const PUI = 'data/retail-ground/pui-paint.json';
if (fs.existsSync(PUI)) {
  const pui = JSON.parse(fs.readFileSync(PUI, 'utf8')) as { buildings: Record<string, { paint?: string }> };
  const paint = Object.fromEntries(Object.entries(pui.buildings).filter(([, v]) => typeof v.paint === 'string').map(([id, v]) => [id, v.paint!]).sort((a, b) => a[0] < b[0] ? -1 : 1));
  Object.assign(out, { paint });
  // Round 5b: which readings were dark (only a pale guess gives way to them: retailPuiPaint.ts paintOverGuess).
  Object.assign(out, { dark: Object.entries(pui.buildings as Record<string, { cls?: string }>).filter(([id, v]) => v.cls === 'dark' && paint[id]).map(([id]) => id).sort() });
  console.log(`pui paint: ${Object.keys(paint).length} pands (${Object.keys(paint).filter(id => out.buildings[id]).length} with a template)`);
  // Round 5: the street prior for unmeasured plain shops (retailPuiPaint.ts streetPriors). A pand's street is the named
  // street way nearest its centroid within PRIOR_STREET_M.
  const PRIOR_STREET_M = 30;
  const named: { name: string; x0: number; y0: number; x1: number; y1: number }[] = [];
  for (const w of JSON.parse(fs.readFileSync('public/data/extracts/amsterdam/streets-routing.json', 'utf8')) as Array<RoutingWay & { name?: string; highway?: string }>) {
    if (!w.name || (w.highway && !FRONT_HIGHWAYS.has(w.highway))) continue;
    for (const [p, q] of routingWaySegments(w)) { const a = local(p[1], p[0]), b = local(q[1], q[0]); named.push({ name: w.name, x0: a[0], y0: a[1], x1: b[0], y1: b[1] }); }
  }
  const namedGrid = new SegmentGrid(Float32Array.from(named.flatMap(n => [n.x0, n.y0, n.x1, n.y1])));
  const byId = new Map<string, Building>(); for (const list of grid.values()) for (const b of list) byId.set(b.id, b);
  const streetOf = (id: string): string => {
    const b = byId.get(id); if (!b) return '';
    let best = '', bd = PRIOR_STREET_M;
    for (const i of namedGrid.near(b.cx - PRIOR_STREET_M, b.cy - PRIOR_STREET_M, b.cx + PRIOR_STREET_M, b.cy + PRIOR_STREET_M)) { const n = named[i], d = edgeDistM([[n.x0, n.y0], [n.x1, n.y1]], b.cx, b.cy); if (d < bd) { bd = d; best = n.name; } }
    return best;
  };
  const reads: StreetRead[] = Object.entries(pui.buildings as Record<string, { paint?: string; cls?: StreetRead['cls'] }>).filter(([, v]) => v.paint && v.cls).map(([id, v]) => ({ street: streetOf(id), cls: v.cls!, paint: v.paint! }));
  const priors = streetPriors(reads);
  // Lane retail-categories: an independents' template pand keeps the prior it had as a plain shop (`?retailIndie=0` byte-identity).
  // Lane r25-a-fsq: and so does a pand only FSQ filled (`?retailFsq=0` byte-identity).
  const fsqSet = new Set(fsqRows);
  const plainShops = Object.keys((JSON.parse(fs.readFileSync('public/data/extracts/amsterdam/shopfronts.json', 'utf8')) as { buildings: Record<string, number> }).buildings).filter(id => (!out.buildings[id] || isIndieTemplate(RETAIL_TEMPLATES[out.buildings[id][0] as number]) || fsqSet.has(id)) && !paint[id]);
  const prior: Record<string, string> = {};
  for (const id of plainShops.sort()) { const p = priors.get(streetOf(id)); if (p) prior[id] = p.paint; }
  Object.assign(out, { prior });
  const cls = [...priors.values()].reduce((m, p) => (m[p.cls] = (m[p.cls] ?? 0) + 1, m), {} as Record<string, number>);
  console.log(`street priors: ${priors.size} streets (${JSON.stringify(cls)}); ${Object.keys(prior).length} of ${plainShops.length} unmeasured plain shops take one`);
}
// Round 7: the awnings measured on panoramas (measure-awning.ts), for template pands.
{
  const AWN = 'data/retail-ground/awnings.json';
  if (fs.existsSync(AWN)) {
    const a = (JSON.parse(fs.readFileSync(AWN, 'utf8')) as { buildings: Record<string, { hex: string }> }).buildings;
    const awnings = Object.fromEntries(Object.entries(a).map(([k, v]) => [`NL.IMBAG.Pand.${k}`, v.hex] as const).filter(([id]) => out.buildings[id]).sort((p, q) => p[0] < q[0] ? -1 : 1));
    if (Object.keys(awnings).length) Object.assign(out, { awnings });
    console.log(`awnings: ${Object.keys(awnings).length} of ${Object.keys(a).length} measured pands have a template`);
  }
}
// Lane retail-r3-20261129: each independent's own board measured on panoramas (measure-board.ts, fold-boards.ts).
{
  const r = foldBoards(out as unknown as Parameters<typeof foldBoards>[0]);
  console.log(`boards: ${r.boards} of ${r.measured} measured pands keep their template`);
}
// Round 6: each bike shop's class (retailBikes.ts BIKE_RULE: used, premium or rental), which decides what stands outside
// and in the window; the rule, the counts per class and step, and the panorama spot check go to bike-classes.json.
{
  const bikes = [...placed].filter(([, p]) => p.bike).sort((a, b) => a[0] < b[0] ? -1 : 1);
  Object.assign(out, { bikes: Object.fromEntries(bikes.map(([id, p]) => [id, bikeCode(p.bike!)])) });
  const count = (f: (b: ReturnType<typeof bikeShopClass>) => string) => bikes.reduce((m, [, p]) => (m[f(p.bike!)] = (m[f(p.bike!)] ?? 0) + 1, m), {} as Record<string, number>);
  const BIKES = 'data/retail-ground/bike-classes.json', prev = fs.existsSync(BIKES) ? JSON.parse(fs.readFileSync(BIKES, 'utf8')) : {};
  fs.writeFileSync(BIKES, JSON.stringify({ ...prev, rule: 'src/canalRecall/retailBikes.ts BIKE_RULE (header comment), first match wins', classes: count(b => b.cls), steps: count(b => `${b.step} ${b.cls}: ${b.why}`), ringByClass: bikes.filter(([, p]) => p.ring).reduce((m, [, p]) => (m[p.bike!.cls] = (m[p.bike!.cls] ?? 0) + 1, m), {} as Record<string, number>) }, null, 1));
  console.log(`bike classes: ${JSON.stringify(count(b => b.cls))} (ring ${bikes.filter(([, p]) => p.ring).length}) -> ${BIKES}`);
}
if (process.argv.includes('--addresses')) await auditAddresses();
// Lane retail-real round 5 (`--trace=<file>`): every template POI's hosting, for audit-assignment.ts.
if (arg('trace')) {
  const inPand = (n: Node) => { const [x, y] = local(n.lon, n.lat); const c = near(x, y).find(c => insideRingOf(c.ring, x, y)); return c ? bagKey(c.id) : null; };
  fs.writeFileSync(arg('trace')!, JSON.stringify(records.map(r => ({ node: r.n.id, t: r.t, chain: chainOf(r.n.tags ?? {}), tags: r.n.tags ?? {}, lon: r.n.lon, lat: r.n.lat, inPand: inPand(r.n), plain: r.plain ? bagKey(r.plain.id) : null, host: r.hit ? bagKey(r.hit.id) : null, front: r.hit?.front ?? null, distM: r.hit ? +r.hit.distanceM.toFixed(2) : null, won: !!r.hit && placed.get(r.hit.id)?.node === r.n.id }))));
  console.log(`trace: ${records.length} template POIs -> ${arg('trace')}`);
}
console.log(`address and source hosts (${ADDRESS_HOSTS}, ${SOURCE_HOSTS}): ${addressed} POIs hosted by an address or second source; ${added} template POIs added by a second source`);
if (R5) fs.writeFileSync(CLOSED_DROPS, JSON.stringify({ rule: 'src/canalRecall/retailSources.ts closedByOverture', source: `Overture Maps places ${OVERTURE.match(/places-(.*)\.json/)?.[1]} (CDLA-Permissive-2.0)`, drops: closedDrops.filter(d => templateForTags(allNodes.find(n => n.id === d.node)?.tags ?? {})) }, null, 1));
if (R5) console.log(`closed by Overture (closedByOverture): ${closedDrops.length} template POIs dropped -> ${CLOSED_DROPS}`);
fs.mkdirSync(path.dirname(STAGING), { recursive: true });
// The homes' street doors (homeDoors.ts) are keyed by building, not by tenant: carry the last table over a rebuild.
if (fs.existsSync(STAGING)) { const { homeDoors, homeWhole, homeShopDoor } = JSON.parse(fs.readFileSync(STAGING, 'utf8')); if (homeDoors) Object.assign(out, { homeDoors, homeWhole, homeShopDoor }); }
fs.writeFileSync(STAGING, JSON.stringify(out));
console.log(`fronts moved onto the wall facing addr:street (atOnStreetWall): ${onStreet}`);
console.log(`spill (retailHosting.ts SPILL): ${spilled} POIs moved to a much bigger shop next door`);
console.log(`staged ${placed.size} pands -> ${STAGING} (${(fs.statSync(STAGING).size / 1024).toFixed(0)} KB)`);
// Lane r25-h-span-doors-20261129: the spans' street doors, level fascia and one board (span-doors.ts, spanDoors.ts).
if (process.env.SHOP_SPAN_BUILD !== '0' && process.env.SPAN_DOORS_BUILD !== '0') await (await import('./span-doors.ts')).patchSpanExtras({ fetch: true });
// Lane shop-host-fit (groundFloor/units.ts, template-units.ts): the other businesses on a templated pand, one unit each.
const fsqOther = fsqHeld.filter(f => f.other);
console.log(`fsq on a held pand: ${fsqHeld.length} (${fsqOther.length} at another BAG address unit, offered to template-units.ts; ${fsqHeld.length - fsqOther.length} the same unit, dropped)`);
fs.writeFileSync('data/retail-ground/fsq-held.json', JSON.stringify({ note: 'build-templates.ts: FSQ adds whose pand another business holds; other = their address names another BAG unit (retailFsqUnits.ts otherAddressUnit), seated by template-units.ts', rows: fsqHeld }, null, 1));
if (process.env.TEMPLATE_UNITS_BUILD !== '0') (await import('./template-units.ts')).patchUnits({ fsq: fsqOther.map(f => ({ id: f.id, name: f.name, at: f.at, t: f.t, pand: `NL.IMBAG.Pand.${f.pand}`, fsq: true as const })) });
// Lane shopdata-20261217: the staleness maps (staleness.ts --stage) ride along. This build writes the stage from scratch,
// so without this a rebuild dropped `stale` / `staleSure` / `gapSure` and the published extract drew no swap at all
// (notes 2d5109da, 9d0e94b4, ed8e0628, 4c8f913e). Re-run staleness.ts after a build whose rows moved.
if (fs.existsSync('data/retail-ground/staleness.json')) {
  const staged = JSON.parse(fs.readFileSync(STAGING, 'utf8'));
  const carried = restoreStaleness(staged, JSON.parse(fs.readFileSync('data/retail-ground/staleness.json', 'utf8')));
  fs.writeFileSync(STAGING, JSON.stringify(staged));
  console.log(`staleness maps carried forward: ${JSON.stringify(carried)}`);
}
if (process.argv.includes('--publish')) { fs.copyFileSync(STAGING, PUBLISHED); console.log(`published -> ${PUBLISHED}`); }

function edgeDistM(ring: [number, number][], x: number, y: number): number {
  let best = Infinity;
  for (let i = 0; i + 1 < ring.length; i++) { const [ax, ay] = ring[i], [bx, by] = ring[i + 1], dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l)) : 0; best = Math.min(best, Math.hypot(x - ax - dx * t, y - ay - dy * t)); }
  return best;
}

// Round 7 audit (--addresses): every bike shop, every POI sharing its host pand with another POI and every POI
// within AUDIT_NEIGHBOUR_M of another POI hosted elsewhere. For each with addr:street + addr:housenumber, fetch the BAG
// VBOs within VBO_BOX_M (PDOK BAG OGC v2, cached per node), find the pand holding the address and compare it with the
// geometric host. Writes data/retail-ground/hosting-audit.json and stages the differing ones in address-hosts.json.
async function auditAddresses() {
  const AUDIT_NEIGHBOUR_M = 12, VBO_BOX_M = 30, DIR = '.cache/retail-ground/vbo';
  fs.mkdirSync(DIR, { recursive: true });
  const byHost = new Map<string, number>(); for (const r of records) if (r.hit) byHost.set(r.hit.id, (byHost.get(r.hit.id) ?? 0) + 1);
  const pts = records.map(r => local(r.n.lon, r.n.lat));
  const why = (i: number): string => {
    const r = records[i];
    if (r.t === 'bike') return 'bike';
    if (r.hit && byHost.get(r.hit.id)! > 1) return 'shared';
    for (let j = 0; j < records.length; j++) if (j !== i && Math.abs(pts[j][0] - pts[i][0]) < AUDIT_NEIGHBOUR_M && Math.abs(pts[j][1] - pts[i][1]) < AUDIT_NEIGHBOUR_M && Math.hypot(pts[j][0] - pts[i][0], pts[j][1] - pts[i][1]) < AUDIT_NEIGHBOUR_M && records[j].hit?.id !== r.hit?.id) return 'neighbour';
    return '';
  };
  const audit: Array<{ node: number; name: string; t: string; why: string; addr: string; status: string; host: string | null; address: string | null; vbo?: [number, number] }> = [];
  const dLat = VBO_BOX_M / KY, dLon = VBO_BOX_M / KX;
  let fetched = 0;
  for (let i = 0; i < records.length; i++) {
    const w = why(i); if (!w) continue;
    const { n, t, hit } = records[i], tags = n.tags ?? {}, addr = `${tags['addr:street'] ?? ''} ${tags['addr:housenumber'] ?? ''}`.trim();
    const row = { node: n.id, name: tags.name ?? '', t, why: w, addr, status: 'no-address', host: hit ? bagKey(hit.id) : null, address: null as string | null } as (typeof audit)[number];
    audit.push(row);
    if (!tags['addr:street'] || !tags['addr:housenumber']) continue;
    const file = path.join(DIR, `${n.id}.json`);
    if (!fs.existsSync(file)) {
      const url = `https://api.pdok.nl/kadaster/bag/ogc/v2/collections/verblijfsobject/items?f=json&limit=1000&bbox=${(n.lon - dLon).toFixed(6)},${(n.lat - dLat).toFixed(6)},${(n.lon + dLon).toFixed(6)},${(n.lat + dLat).toFixed(6)}`;
      const res = await fetch(url, { headers: { 'User-Agent': 'MapRecall/1.0 (+https://github.com/blackmad/map-recall2)' } });
      if (!res.ok) { row.status = `fetch ${res.status}`; continue; }
      const j = await res.json() as { features: Array<{ properties: Record<string, unknown>; geometry: { coordinates: [number, number] } }> };
      const slim: Vbo[] = j.features.map(f => ({ street: String(f.properties.openbare_ruimte_naam ?? ''), short: String(f.properties.openbare_ruimte_naam_kort ?? ''), nr: Number(f.properties.huisnummer), letter: (f.properties.huisletter as string | null) ?? null, add: (f.properties.toevoeging as string | null) ?? null, use: String(f.properties.gebruiksdoel ?? ''), m2: Number(f.properties.oppervlakte ?? 0), at: [+f.geometry.coordinates[0].toFixed(7), +f.geometry.coordinates[1].toFixed(7)] }));
      fs.writeFileSync(file, JSON.stringify({ url, fetched: new Date().toISOString().slice(0, 10), vbos: slim }));
      fetched++;
    }
    const vbos = (JSON.parse(fs.readFileSync(file, 'utf8')) as { vbos: Vbo[] }).vbos;
    const hits = matchAddress(tags['addr:street'], tags['addr:housenumber'], vbos);
    if (!hits.length) { row.status = 'no-match'; continue; }
    const [x, y] = local(n.lon, n.lat);
    const local1 = hits.map(v => ({ ...v, at: local(v.at[0], v.at[1]) }));
    const pand = addressPand(local1, near(x, y), insideRingOf);
    if (!pand) { row.status = 'no-pand'; continue; }
    row.address = bagKey(pand.id);
    const best = hits.find(v => insideRingOf(pand.ring, ...local(v.at[0], v.at[1])))!;
    row.vbo = best.at;
    row.status = row.address === row.host ? 'match' : 'moved';
  }
  const count = (k: 'status' | 'why') => audit.reduce((m, r) => (m[r[k]] = (m[r[k]] ?? 0) + 1, m), {} as Record<string, number>);
  const byWhy: Record<string, Record<string, number>> = {};
  for (const r of audit) { byWhy[r.why] ??= {}; byWhy[r.why][r.status] = (byWhy[r.why][r.status] ?? 0) + 1; }
  fs.writeFileSync('data/retail-ground/hosting-audit.json', JSON.stringify({ rule: 'src/canalRecall/retailAddress.ts; build-templates.ts auditAddresses', date: new Date().toISOString().slice(0, 10), source: 'BAG verblijfsobject, PDOK OGC API v2 (CC0)', status: count('status'), byWhy, moved: audit.filter(r => r.status === 'moved'), rows: audit }));
  const hosts = Object.fromEntries(audit.filter(r => r.status === 'moved').map(r => [String(r.node), { pand: r.address!, at: r.vbo!, addr: r.addr, name: r.name, was: r.host }]));
  fs.writeFileSync(ADDRESS_HOSTS, JSON.stringify({ note: 'build-templates.ts --addresses: OSM nodes whose BAG address lies in another pand than the geometric host; the build hosts them here', hosts }, null, 1));
  console.log(`address audit: ${audit.length} POIs (${JSON.stringify(count('why'))}), ${fetched} fetched; ${JSON.stringify(count('status'))} -> data/retail-ground/hosting-audit.json, ${ADDRESS_HOSTS}`);
}
