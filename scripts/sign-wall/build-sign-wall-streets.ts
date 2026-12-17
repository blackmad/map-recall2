/**
 * The sign wall's gaps (design rethink 2026-12-17, classic change 6): the
 * named streets of each buurt, so the knowledge screen can show the signs a
 * player owns beside the greyed signs they have not earned yet.
 *
 * A street belongs to every buurt one of its ways has its centre in, by the
 * same `buurtAt` the knowledge map uses (knowledgeMap.ts), so a name owned on
 * the wall and a buurt lit on the map agree. Service roads, cycle tracks,
 * motorways and links are left out: they carry no street sign.
 *
 *   npx tsx scripts/sign-wall/build-sign-wall-streets.ts            # stage + report
 *   npx tsx scripts/sign-wall/build-sign-wall-streets.ts --publish  # write the extract
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { BUURT_KIND_RANKS, buurtAt } from '../../src/canalRecall/knowledgeMap.ts';
import { geometryFromOutline, type KnowledgeMapOutline } from '../../src/canalRecall/knowledgeMapOutline.ts';
import { SIGN_WALL_VERSION, SIGNED_HIGHWAYS, type SignWallStreets } from '../../src/canalRecall/signWall.ts';

const EXTRACT = 'public/data/extracts/amsterdam';
const STAGING = 'artifacts/sign-wall/sign-wall-streets.json';
const PUBLISHED = join(EXTRACT, 'sign-wall-streets.json');

interface RoutingWay { name?: string; highway?: string; center?: [number, number]; path?: [number, number][] }

const outline = JSON.parse(readFileSync(join(EXTRACT, 'knowledge-map-outline.json'), 'utf8')) as KnowledgeMapOutline;
const geometry = geometryFromOutline(outline, BUURT_KIND_RANKS);
const ways = JSON.parse(readFileSync(join(EXTRACT, 'streets-routing.json'), 'utf8')) as RoutingWay[];

const lengthM = (path: [number, number][] | undefined): number => {
  let total = 0;
  for (let i = 1; i < (path?.length ?? 0); i++) {
    const [aLat, aLng] = path![i - 1];
    const [bLat, bLng] = path![i];
    const dy = (bLat - aLat) * 111_320;
    const dx = (bLng - aLng) * 111_320 * Math.cos(aLat * Math.PI / 180);
    total += Math.hypot(dx, dy);
  }
  return total;
};

// buurt → street → metres of that street inside it
const byBuurt = new Map<string, Map<string, number>>();
let kept = 0, unplaced = 0;
for (const way of ways) {
  const name = (way.name || '').trim();
  if (!name || !SIGNED_HIGHWAYS.has(way.highway || '')) continue;
  const buurt = buurtAt(geometry, way.center ?? null);
  if (!buurt) { unplaced++; continue; }
  kept++;
  const streets = byBuurt.get(buurt.name) ?? new Map<string, number>();
  streets.set(name, (streets.get(name) ?? 0) + lengthM(way.path));
  byBuurt.set(buurt.name, streets);
}

const out: SignWallStreets = { version: SIGN_WALL_VERSION, buurts: {} };
for (const [buurt, streets] of [...byBuurt].sort(([a], [b]) => a.localeCompare(b))) {
  // Longest first: the streets a buurt is known by come first in its gaps.
  out.buurts[buurt] = [...streets].filter(([, m]) => m >= 25).sort((a, b) => b[1] - a[1]).map(([name]) => name);
}
const names = new Set(Object.values(out.buurts).flat());
console.log(`sign wall: ${Object.keys(out.buurts).length} of ${geometry.buurts.length} buurts, ${names.size} street names, ${kept} ways kept, ${unplaced} outside every buurt`);
for (const [buurt, list] of Object.entries(out.buurts).sort((a, b) => b[1].length - a[1].length).slice(0, 8)) {
  console.log(`  ${buurt}: ${list.length} (${list.slice(0, 5).join(', ')}…)`);
}
const target = process.argv.includes('--publish') ? PUBLISHED : STAGING;
mkdirSync(dirname(target), { recursive: true });
writeFileSync(target, `${JSON.stringify(out)}\n`);
console.log(`wrote ${target} (${(JSON.stringify(out).length / 1024).toFixed(0)} kB)`);
