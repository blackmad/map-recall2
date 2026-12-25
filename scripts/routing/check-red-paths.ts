/**
 * Drawn cycle paths a rider cannot ride (redPaths.ts), in m² per 1 km cell; the count may only fall
 * (check-red-paths.known.json). A spot counts when it lies outside every corridor and square the game loads and has the
 * network on all sides within NEAR_M, so the paths past the edge of the network are left out.
 *
 *   npm run check:red-paths            … -- --update   … -- --list   the largest pieces   … -- --without   without red-paths-v1
 */
import fs from 'node:fs';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';
import { GroundStore, fromLocal, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { RoadIndex } from '../../src/canalRecall/ownGround/roadSurfaces.ts';
import { buildRoadSegments, PIXELS_PER_METER, projectToWorld } from '../../src/canalRecall/osm/roadProjection.ts';
import { ALLEYS_EXTRACT, alleyWays } from '../../src/canalRecall/routing/alleys.ts';
import { isMotorOnlyHighway, motorOnlyNames } from '../../src/canalRecall/routing/bikeAccess.ts';
import { BGT_PLAZAS_EXTRACT } from '../../src/canalRecall/routing/bgtPlazas.ts';
import { PARK_PATHS_EXTRACT, parkPathWays } from '../../src/canalRecall/routing/parkPaths.ts';
import { buildPlazaIndex, plazaAt, plazaGuardContact } from '../../src/canalRecall/routing/pedestrianAreas.ts';
import { RED_PATHS_EXTRACT, redPathWays } from '../../src/canalRecall/routing/redPaths.ts';
import { buildRoadSpatialIndex, contactsAt, pickGuardContact, roadsNear } from '../../src/canalRecall/routing/roadSurface.ts';
import { isClosedRing, roundaboutRingKeys } from '../../src/canalRecall/routing/roundaboutRings.ts';
import { WALK_BRIDGES_EXTRACT, walkLinkWays } from '../../src/canalRecall/routing/walkBridges.ts';
import { ratchet } from '../lib/ratchet.ts';
import { loadRoutingFeatures } from '../lib/routingFeatures.ts';

const ROOT = 'public/data/extracts/amsterdam', KNOWN = 'scripts/routing/check-red-paths.known.json', has = (n: string) => process.argv.includes(`--${n}`);
/** Sample spacing, the smallest piece that counts, how near the network must be on every side, and what a cell may differ by. */
const STEP_M = 2, PIECE_M2 = 40, NEAR_M = 200, SLACK_M2 = 20;
const json = (p: string) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
type Way = { id: string; nodes: { lat: number; lon: number }[]; tags: Record<string, string>; highway: string };

// The network, way by way as osm-loader.js puts it together.
const streets = await loadRoutingFeatures(), motor = motorOnlyNames(streets), closed = (i: number) => isMotorOnlyHighway(streets[i].highway) || motor.has(streets[i].name ?? '');
const rings = roundaboutRingKeys(streets, closed), ways: Way[] = [];
streets.forEach((s, i) => { if (!closed(i)) (s.paths ?? (s.path ? [s.path] : [])).forEach((p, n) => {
  if (p.length < 2 || (isClosedRing(p) && !rings.has(`${i}:${n}`))) return;
  const highway = s.highway || 'residential';
  ways.push({ id: `${i}:${n}`, nodes: p.map(([lat, lon]) => ({ lat, lon })), tags: { name: s.name ?? '', highway }, highway });
}); });
ways.push(...walkLinkWays(json(WALK_BRIDGES_EXTRACT)) as unknown as Way[], ...parkPathWays(json(PARK_PATHS_EXTRACT)) as unknown as Way[], ...alleyWays(json(ALLEYS_EXTRACT)) as unknown as Way[]);
/** The network the red paths join: they must not move the edge the count stops at. */
const own = ways.length;
if (!has('without')) ways.push(...redPathWays(json(RED_PATHS_EXTRACT)) as unknown as Way[]);
/** game.js ROAD_WIDTHS. */
const roadWidths = { tertiary_link: 18, secondary_link: 22, primary_link: 24, primary: 30, secondary: 26, tertiary: 21, residential: 18, unclassified: 17, living_street: 16, service: 13, busway: 18, cycleway: 9, pedestrian: 14, footway: 7, path: 8 };
const centre = { lat: 52.37, lon: 4.9 }, built = buildRoadSegments(ways as never, centre, { simplificationToleranceDegrees: 0.00003, roadWidths, defaultRoadWidth: 32 });
const toWorld = (lat: number, lon: number) => { const p = projectToWorld({ lat, lon }, centre); return { x: p.x + built.offset.x, y: p.y + built.offset.y }; };
const index = buildRoadSpatialIndex(built.segments, 100), plazas = buildPlazaIndex([...json('squares.json'), ...json(BGT_PLAZAS_EXTRACT).features], toWorld, PIXELS_PER_METER);
/** Does the guard hold the bike here? (carRoadGuard.ts: the corridor's half-width and its shoulder of 4 px.) */
const shut = (lat: number, lon: number): boolean => {
  const { x, y } = toWorld(lat, lon);
  let best = pickGuardContact(contactsAt(roadsNear(index, x, y, 2), x, y), null, { x, y });
  if (!best && plazaAt(plazas, x, y)) best = pickGuardContact(contactsAt(roadsNear(index, x, y, 4), x, y), null, { x, y });
  best = plazaGuardContact(best, plazas, x, y);
  return !best || best.dist - best.width - 4 > 0;
};
// The network on a 50 m grid, for NEAR_M.
const G = 50, net = new Set<string>();
for (const w of ways.slice(0, own)) for (let i = 1; i < w.nodes.length; i++) {
  const a = toLocal(w.nodes[i - 1].lon, w.nodes[i - 1].lat), b = toLocal(w.nodes[i].lon, w.nodes[i].lat), n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 25));
  for (let k = 0; k <= n; k++) net.add(`${Math.floor((a[0] + (b[0] - a[0]) * k / n) / G)},${Math.floor((a[1] + (b[1] - a[1]) * k / n) / G)}`);
}
const within = (x: number, y: number): boolean => {
  const quarter = [false, false, false, false], r = NEAR_M / G, cx = Math.floor(x / G), cy = Math.floor(y / G);
  for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) if (net.has(`${cx + i},${cy + j}`)) { if (i <= 0 && j <= 0) quarter[0] = true; if (i >= 0 && j <= 0) quarter[1] = true; if (i <= 0 && j >= 0) quarter[2] = true; if (i >= 0 && j >= 0) quarter[3] = true; }
  return quarter.every(Boolean);
};

const store = new GroundStore(async p => { const b = fs.readFileSync(path.join(ROOT, p)); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); }, { roads: false });
await store.init();
type Ring = [number, number][];
const inRing = (r: Ring, x: number, y: number) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
const cells: Record<string, number> = {}, pieces: { m2: number; at: [number, number] }[] = [], dir = path.join(ROOT, 'roads-v1/cells-v3');
let drawn = 0;
for (const f of fs.readdirSync(dir)) {
  if (!f.endsWith('.gz')) continue;
  const roads = new RoadIndex([JSON.parse(gunzipSync(fs.readFileSync(path.join(dir, f))).toString())]);
  roads.records.forEach((r, k) => {
    if (r.c !== 'cycle') return;
    const [outer, ...holes] = roads.ringsOf(k) as Ring[], xs = outer.map(p => p[0]), ys = outer.map(p => p[1]);
    let m2 = 0, at: [number, number] | null = null;
    for (let x = Math.ceil(Math.min(...xs) / STEP_M) * STEP_M; x < Math.max(...xs); x += STEP_M) for (let y = Math.ceil(Math.min(...ys) / STEP_M) * STEP_M; y < Math.max(...ys); y += STEP_M) {
      if (!inRing(outer, x, y) || holes.some(h => inRing(h, x, y))) continue;
      drawn += STEP_M ** 2;
      const [lon, lat] = fromLocal(x, y);
      if (shut(lat, lon)) { m2 += STEP_M ** 2; at ??= [x, y]; }
    }
    if (!at || m2 < PIECE_M2 || !within(...at)) return;
    const cell = store.cellAt(...at), [lon, lat] = fromLocal(...at);
    cells[cell] = (cells[cell] ?? 0) + m2; pieces.push({ m2, at: [lat, lon] });
  });
}
console.log(`${pieces.length} drawn cycle paths inside the network cannot be ridden, ${pieces.reduce((s, p) => s + p.m2, 0)} m² of ${drawn} m²`);
if (has('list')) for (const p of pieces.sort((a, b) => b.m2 - a.m2).slice(0, 25)) console.log(`  ${p.m2} m²  ${p.at.map(v => v.toFixed(5)).join(',')}`);
if (has('without')) process.exit(0);
const known = fs.existsSync(KNOWN) ? (JSON.parse(fs.readFileSync(KNOWN, 'utf8')) as { cells: Record<string, number> }).cells : null, { fails, next } = ratchet(known, cells, SLACK_M2);
if (has('update')) fs.writeFileSync(KNOWN, `${JSON.stringify({ note: 'm² of drawn cycle path that cannot be ridden, per 1 km cell; may only fall (check-red-paths.ts)', cells: next }, null, 1)}\n`);
else if (fails.length) { console.error(fails.map(f => `${f.key}: ${f.why}`).join('\n')); process.exitCode = 1; }
