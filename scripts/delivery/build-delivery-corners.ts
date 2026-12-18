/**
 * Corners for the delivery round (design rethink 2026-12-17, "Delivery round in
 * detail"): every place two differently named, signed streets meet, so a ticket
 * can say "Elandsgracht, corner Prinsengracht" and the ride can put an enamel
 * sign on the corner.
 *
 * Two ways meet where their paths share an OSM node, which streets-routing.json
 * keeps as an identical [lat, lng] pair. A pair of names keeps one corner (the
 * first met; long streets cross many times, but one corner is one address).
 * Only corners within REACH_M of a stand are kept.
 * Each corner carries its buurt by the knowledge map's `buurtAt`, the same
 * buurt the sign wall and the "Which buurt?" help use.
 *
 *   npx tsx scripts/delivery/build-delivery-corners.ts            # stage + report
 *   npx tsx scripts/delivery/build-delivery-corners.ts --publish  # write the extract
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { BUURT_KIND_RANKS, buurtAt } from '../../src/canalRecall/knowledgeMap.ts';
import { geometryFromOutline, type KnowledgeMapOutline } from '../../src/canalRecall/knowledgeMapOutline.ts';
import { SIGNED_HIGHWAYS } from '../../src/canalRecall/signWall.ts';
import { DELIVERY_CORNERS_VERSION, metresBetween, STANDS, type DeliveryCornersFile } from '../../src/canalRecall/game/delivery.ts';

/** Only corners a round can deal: within this of some stand (dealTicket's maxM is 1100 m). */
const REACH_M = 1300;

const EXTRACT = 'public/data/extracts/amsterdam';
const STAGING = 'artifacts/delivery/delivery-corners.json';
const PUBLISHED = join(EXTRACT, 'delivery-corners.json');

interface RoutingWay { name?: string; highway?: string; path?: [number, number][] }

const outline = JSON.parse(readFileSync(join(EXTRACT, 'knowledge-map-outline.json'), 'utf8')) as KnowledgeMapOutline;
const geometry = geometryFromOutline(outline, BUURT_KIND_RANKS);
const ways = JSON.parse(readFileSync(join(EXTRACT, 'streets-routing.json'), 'utf8')) as RoutingWay[];

// node key → names of signed streets through it
const atNode = new Map<string, Set<string>>();
const lengthOf = new Map<string, number>();
for (const way of ways) {
  const name = (way.name || '').trim();
  if (!name || !SIGNED_HIGHWAYS.has(way.highway || '') || !way.path?.length) continue;
  for (let i = 0; i < way.path.length; i++) {
    const [lat, lng] = way.path[i];
    const key = `${lat.toFixed(6)},${lng.toFixed(6)}`;
    const names = atNode.get(key) ?? new Set<string>();
    names.add(name);
    atNode.set(key, names);
    if (i > 0) {
      const [aLat, aLng] = way.path[i - 1];
      const m = Math.hypot((lat - aLat) * 111_320, (lng - aLng) * 111_320 * Math.cos(lat * Math.PI / 180));
      lengthOf.set(name, (lengthOf.get(name) ?? 0) + m);
    }
  }
}

const streets: string[] = [];
const streetIndex = new Map<string, number>();
const buurts: string[] = [];
const buurtIndex = new Map<string, number>();
const idx = (list: string[], map: Map<string, number>, value: string) => {
  let at = map.get(value);
  if (at === undefined) { at = list.length; list.push(value); map.set(value, at); }
  return at;
};
const seenPairs = new Set<string>();
const corners: DeliveryCornersFile['corners'] = [];
let unplaced = 0;
for (const [key, names] of atNode) {
  if (names.size < 2) continue;
  const [lat, lng] = key.split(',').map(Number);
  if (!STANDS.some(stand => metresBetween(stand, { lat, lng }) <= REACH_M)) continue;
  const list = [...names].sort();
  for (let a = 0; a < list.length; a++) {
    for (let b = a + 1; b < list.length; b++) {
      // A street shorter than a block is not an address anyone gives.
      if ((lengthOf.get(list[a]) ?? 0) < 60 || (lengthOf.get(list[b]) ?? 0) < 60) continue;
      const pair = `${list[a]}|${list[b]}`;
      if (seenPairs.has(pair)) continue;
      const buurt = buurtAt(geometry, [lat, lng]);
      if (!buurt) { unplaced++; continue; }
      seenPairs.add(pair);
      corners.push([
        idx(streets, streetIndex, list[a]), idx(streets, streetIndex, list[b]),
        Math.round(lat * 1e5), Math.round(lng * 1e5), idx(buurts, buurtIndex, buurt.name),
      ]);
    }
  }
}

const out: DeliveryCornersFile = { version: DELIVERY_CORNERS_VERSION, streets, buurts, corners };
const text = `${JSON.stringify(out)}\n`;
console.log(`delivery corners: ${corners.length} corners, ${streets.length} streets, ${buurts.length} buurts, ${unplaced} outside every buurt`);
const target = process.argv.includes('--publish') ? PUBLISHED : STAGING;
mkdirSync(dirname(target), { recursive: true });
writeFileSync(target, text);
console.log(`wrote ${target} (${(text.length / 1024).toFixed(0)} kB)`);
