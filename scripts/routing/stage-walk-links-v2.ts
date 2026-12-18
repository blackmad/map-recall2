/**
 * Stage the walk-the-bike v2 links (walkBridgeLinks.ts header; David, 2026-12-17: carry over stepped bridges, walk
 * into parks whose paths ban bikes) on a machine without the OSM pbf.
 *
 *   node --max-old-space-size=8000 --import tsx scripts/routing/stage-walk-links-v2.ts
 *
 * Inputs are extracts already in the repo (walk-links-own-ground.ts): own-ground-osm-v1 highways (OSM 2026-10-10;
 * tags trimmed, so `access`/`foot`/`indoor` are not there), own-map water, parks.json outlines. Because of the trimmed
 * tags it does not rebuild the published links: it runs the builder twice on the same input, with the v1 rule
 * (stepped bridges and parks off) and the v2 rule, and adds only the links the rule change makes, to the published
 * links unchanged. Writes public/data/extracts/amsterdam/staging/walk-bridges-v1/{walk-bridges-v1.json,report.json};
 * the integrator publishes (copy over public/data/extracts/amsterdam/walk-bridges-v1.json). A full rebuild from the
 * pbf is `npm run build:walk-bridges -- --osm=… --water=…` (it applies v2 with parks.json).
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { findWalkBridgeLinks, WaterIndex } from '../../src/canalRecall/routing/walkBridgeLinks.ts';
import type { RoutingFeatureLike } from '../../src/canalRecall/routing/deadEnds.ts';
import { WALK_BRIDGES_EXTRACT, type WalkBridgeExtract, type WalkBridgeLink } from '../../src/canalRecall/routing/walkBridges.ts';
import { ownGroundHighways, ownMapWater, parkPolygons } from './walk-links-own-ground.ts';

const BASE = 'public/data/extracts/amsterdam';
const STAGING = `${BASE}/staging/walk-bridges-v1`;
const routing = JSON.parse(readFileSync(`${BASE}/streets-routing.json`, 'utf8')) as RoutingFeatureLike[];
const published = JSON.parse(readFileSync(`${BASE}/${WALK_BRIDGES_EXTRACT}`, 'utf8')) as WalkBridgeExtract;
const osm = ownGroundHighways();
const water = new WaterIndex(ownMapWater());
const parks = new WaterIndex(parkPolygons());

const v1 = findWalkBridgeLinks(routing, osm, water, { maxStepFlightMetres: 0, maxStepsBridgeMetres: 0 });
const v2 = findWalkBridgeLinks(routing, osm, water, { inPark: (point) => parks.contains(point) });
const v1Ids = new Set(v1.links.map((link) => link.id));
const publishedBridges = new Set(published.links.flatMap((link) => link.bridges));
const added: WalkBridgeLink[] = [];
const skipped: Array<{ id: string; why: string }> = [];
for (const link of v2.links) {
  if (v1Ids.has(link.id)) continue;
  if (link.bridges.some((id) => publishedBridges.has(id))) { skipped.push({ id: link.id, why: 'a bridge already in a published link' }); continue; }
  added.push(link);
}
const changed = v2.links.filter((link) => v1Ids.has(link.id) && JSON.stringify(link) !== JSON.stringify(v1.links.find((l) => l.id === link.id)));

const extract: WalkBridgeExtract = {
  version: 1, generatedAt: new Date().toISOString(),
  source: `${published.source}; v2 (stepped bridges carried, park links) added from own-ground-osm-v1 + own-map water + parks.json`,
  links: [...published.links, ...added].sort((a, b) => a.id.localeCompare(b.id)),
};
const report = {
  generatedAt: extract.generatedAt, published: published.links.length, added: added.length, links: extract.links.length,
  byKind: Object.fromEntries(['join', 'island', 'park'].map((kind) => [kind, added.filter((link) => link.kind === kind).length])),
  carried: added.filter((link) => link.carry).length,
  walkMetresAdded: Math.round(added.reduce((sum, link) => sum + link.lengthMetres, 0)),
  changedByRule: changed.map((link) => link.id), skipped,
  addedLinks: added.map(({ paths, ...rest }) => ({ ...rest, at: paths[0][0], paths: paths.length })),
  note: 'own-ground-osm-v1 has no access/foot/indoor tags: review the added links, or rebuild from the pbf.',
};
mkdirSync(STAGING, { recursive: true });
writeFileSync(`${STAGING}/${WALK_BRIDGES_EXTRACT}`, `${JSON.stringify(extract)}\n`);
writeFileSync(`${STAGING}/report.json`, `${JSON.stringify(report, null, 1)}\n`);
console.log(`published ${published.links.length}; v1 rule on own-ground ${v1.links.length}, v2 ${v2.links.length}; added ${added.length} `
  + `(${JSON.stringify(report.byKind)}, carried ${report.carried}, ${report.walkMetresAdded} m of walk), changed ${changed.length}, skipped ${skipped.length}`);
for (const link of added) {
  console.log(`  + ${link.id} ${link.kind.padEnd(5)} ${link.carry ? 'carry' : '     '} ${(link.bridgeName || '(unnamed)').padEnd(24)} `
    + `${link.lengthMetres} m${link.detourMetres !== null ? `, saves ${link.detourMetres} m` : ''} @ ${link.paths[0][0].join(',')}`);
}
console.log(`staged ${STAGING}/${WALK_BRIDGES_EXTRACT}`);
