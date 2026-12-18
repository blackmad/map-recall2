// Reachability harness for the driving network.
//
// Reproduces exactly what the browser does — OSMLoader.fetchRoads →
// buildRoadSegments (Douglas-Peucker) → RoadNetwork._routingGraph (endpoint
// merge) — and reports how many separate components the routing graph falls
// into. A route between two components cannot be planned, and a player who
// drives into a small component is stuck as far as the game is concerned.
//
// Run: npm run test:reachability
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { isMotorOnlyHighway, motorOnlyNames } from '../src/canalRecall/routing/bikeAccess.ts';
import { loadRoutingFeatures, routingDirectory, routingSource } from './lib/routingFeatures.ts';
import { deadEndNodes } from '../src/canalRecall/routing/deadEnds.ts';
import { WALK_BRIDGES_EXTRACT, type WalkBridgeExtract } from '../src/canalRecall/routing/walkBridges.ts';
import { roundaboutRingKeys } from '../src/canalRecall/routing/roundaboutRings.ts';
import { PARK_PATHS_EXTRACT, type ParkPathsExtract } from '../src/canalRecall/routing/parkPaths.ts';
import { existsSync } from 'node:fs';

const PIXELS_PER_METER = 3;
const SIMPLIFICATION_TOLERANCE = 0.00003; // degrees, as constants.js
const MERGE_SIZE = 18; // px, as RoadNetwork._routingGraph

type LatLon = [number, number];
type Feature = { id: string; name?: string; path?: LatLon[]; paths?: LatLon[][]; highway?: string; type?: string };
type Point = { x: number; y: number };
type Segment = { name: string; wayId: string; points: Point[] };

const directory = path.resolve(routingDirectory());
const streetFeatures: Feature[] = await loadRoutingFeatures<Feature>(directory);
// Walk-the-bike footbridges (walkBridges.ts, #405 q3) load after the streets, as osm-loader.js appends them.
// WALK_BRIDGES=0 measures the graph without them (the game's `?walkBridges=0`).
// The staged v2 extract (stage-walk-links-v2.ts; every published link plus carried stepped bridges and park links) while
// it waits to be published, as check-canal-car.ts reads it.
const walkExtractFile = [path.join('public/data/extracts/amsterdam/staging/walk-bridges-v1', WALK_BRIDGES_EXTRACT), path.join('public/data/extracts/amsterdam', WALK_BRIDGES_EXTRACT)].find((file) => existsSync(file))!;
const walkExtract = JSON.parse(await readFile(walkExtractFile, 'utf8')) as WalkBridgeExtract;
const walkFeatures: Feature[] = walkExtract.links.flatMap((link) => link.paths.map((p, i) => ({ id: `${link.id}:${i}`, name: '', highway: 'footway', path: p })));
const features: Feature[] = process.env.WALK_BRIDGES === '0' ? streetFeatures : [...streetFeatures, ...walkFeatures];

// ---- osm-loader.js: fetchRoads (car) ----
type Way = { id: string; name: string; nodes: LatLon[] };
const ways: Way[] = [];
let closedRings = 0;
let roundabouts = 0;
let motorOnly = 0;
const motorNames = motorOnlyNames(streetFeatures as Parameters<typeof motorOnlyNames>[0]);
// Roundabout rings stay (roundaboutRings.ts, feedback 607c81d9); ROUNDABOUTS=0 measures the old drop (`?roundabouts=0`).
const motorClosed = (feature: Feature) => isMotorOnlyHighway(feature.highway) || (feature.name !== undefined && motorNames.has(feature.name));
const roundaboutKeys = process.env.ROUNDABOUTS === '0' ? new Set<string>()
  : roundaboutRingKeys(streetFeatures, (index) => motorClosed(streetFeatures[index]));
const keptRing = (featureIndex: number, pathIndex: number) => roundaboutKeys.has(`${featureIndex}:${pathIndex}`);
const waysOf = (list: Feature[]) => list.flatMap((feature, featureIndex) => {
  if (isMotorOnlyHighway(feature.highway) || (feature.name !== undefined && motorNames.has(feature.name))) return [];
  return (feature.paths || (feature.path ? [feature.path] : [])).flatMap((line, index) => {
    if (!line || line.length < 2) return [];
    const first = line[0], last = line[line.length - 1];
    if (line.length > 3 && first[0] === last[0] && first[1] === last[1] && !keptRing(featureIndex, index)) return [];
    return [{ id: `${feature.id}:${index}`, name: feature.name || '', nodes: line }];
  });
});
for (let featureIndex = 0; featureIndex < features.length; featureIndex++) {
  const feature = features[featureIndex];
  // Street mode is cycling: the loader drops motorways, trunk autowegen and
  // names that are mostly motor road.
  const closed = isMotorOnlyHighway(feature.highway) || (feature.name !== undefined && motorNames.has(feature.name));
  if (closed && process.env.KEEP_MOTOR_ONLY !== '1') { motorOnly++; continue; }
  const paths = feature.paths || (feature.path ? [feature.path] : []);
  for (let index = 0; index < paths.length; index++) {
    const line = paths[index];
    if (!line || line.length < 2) continue;
    const first = line[0], last = line[line.length - 1];
    if (line.length > 3 && first[0] === last[0] && first[1] === last[1]) {
      if (!keptRing(featureIndex, index)) { closedRings++; continue; }
      roundabouts++;
    }
    ways.push({ id: `${feature.id}:${index}`, name: feature.name || '', nodes: line });
  }
}

// ---- osm-loader.js: buildRoadSegments ----
const centreLat = 52.372851, centreLng = 4.8936;
const metersPerDegreeLat = 111320;
const metersPerDegreeLng = 111320 * Math.cos(centreLat * Math.PI / 180);
const project = ([lat, lon]: LatLon): Point => ({
  x: (lon - centreLng) * metersPerDegreeLng * PIXELS_PER_METER,
  y: -(lat - centreLat) * metersPerDegreeLat * PIXELS_PER_METER,
});

function perpendicularDist(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x, dy = b.y - a.y;
  const lengthSquared = dx * dx + dy * dy;
  if (lengthSquared === 0) return Math.hypot(p.x - a.x, p.y - a.y);
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lengthSquared));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}
function simplify(points: Point[], tolerance: number, depth = 0): Point[] {
  if (points.length <= 2 || depth > 50) return points;
  let maxDist = 0, maxIndex = 0;
  const first = points[0], last = points[points.length - 1];
  for (let i = 1; i < points.length - 1; i++) {
    const d = perpendicularDist(points[i], first, last);
    if (d > maxDist) { maxDist = d; maxIndex = i; }
  }
  if (maxDist > tolerance) {
    return simplify(points.slice(0, maxIndex + 1), tolerance, depth + 1).slice(0, -1)
      .concat(simplify(points.slice(maxIndex), tolerance, depth + 1));
  }
  return [first, last];
}

const tolerancePx = SIMPLIFICATION_TOLERANCE * metersPerDegreeLat * PIXELS_PER_METER;
const buildSegments = (simplifyGeometry: boolean, list: Way[] = ways): Segment[] => list.flatMap((way) => {
  const points = way.nodes.map(project);
  const geometry = simplifyGeometry ? simplify(points, tolerancePx) : points;
  return geometry.length >= 2 ? [{ name: way.name, wayId: way.id, points: geometry }] : [];
});

// ---- road-network.js: _routingGraph + components ----
type Node = { key: string; x: number; y: number; edges: Node[]; segments: Set<string> };
function buildGraph(segments: Segment[], mergeSize = MERGE_SIZE) {
  const nodes = new Map<string, Node>();
  const nodeFor = (point: Point, wayId: string): Node => {
    const key = `${Math.round(point.x / mergeSize)},${Math.round(point.y / mergeSize)}`;
    let node = nodes.get(key);
    if (!node) { node = { key, x: point.x, y: point.y, edges: [], segments: new Set() }; nodes.set(key, node); }
    node.segments.add(wayId);
    return node;
  };
  for (const segment of segments) {
    for (let i = 1; i < segment.points.length; i++) {
      const a = nodeFor(segment.points[i - 1], segment.wayId);
      const b = nodeFor(segment.points[i], segment.wayId);
      if (a === b) continue;
      a.edges.push(b);
      b.edges.push(a);
    }
  }
  return nodes;
}

function components(nodes: Map<string, Node>) {
  const seen = new Set<string>();
  const found: Node[][] = [];
  for (const node of nodes.values()) {
    if (seen.has(node.key)) continue;
    const stack = [node], group: Node[] = [];
    seen.add(node.key);
    while (stack.length) {
      const current = stack.pop()!;
      group.push(current);
      for (const next of current.edges) {
        if (seen.has(next.key)) continue;
        seen.add(next.key);
        stack.push(next);
      }
    }
    found.push(group);
  }
  return found.sort((a, b) => b.length - a.length);
}

const report = (label: string, segments: Segment[], mergeSize = MERGE_SIZE) => {
  const nodes = buildGraph(segments, mergeSize);
  const groups = components(nodes);
  const largest = groups[0]?.length || 0;
  const stranded = nodes.size - largest;
  const names = new Set<string>();
  for (const group of groups.slice(1)) for (const node of group) for (const wayId of node.segments) names.add(wayId);
  console.log(`${label}: ${nodes.size} nodes, ${groups.length} components, largest ${largest} (${(100 * largest / nodes.size).toFixed(1)}%), stranded ${stranded}`);
  return { nodes, groups, stranded, strandedWays: names };
};

console.log(`streets-routing (${routingSource()}): ${features.length} features, ${ways.length} open paths (${closedRings} closed rings skipped, ${roundabouts} roundabout rings kept)`);
const simplified = buildSegments(true);
const raw = buildSegments(false);
console.log(`geometry: ${raw.reduce((n, s) => n + s.points.length, 0)} points raw → ${simplified.reduce((n, s) => n + s.points.length, 0)} after simplification`);

const live = report('vertex-sharing only (pre-fix)', simplified);
const unsimplified = report('no simplification            ', raw);

// Which junctions does simplification destroy? A junction is an OSM coordinate
// shared by two or more different ways; if simplification drops it from one of
// them, that way loses its only connection at that point.
const occurrences = new Map<string, Set<string>>();
for (const way of ways) {
  for (const node of way.nodes) {
    const key = `${node[0].toFixed(7)},${node[1].toFixed(7)}`;
    (occurrences.get(key) || occurrences.set(key, new Set()).get(key)!).add(way.id);
  }
}
const junctionKeys = new Set([...occurrences].filter(([, wayIds]) => wayIds.size > 1).map(([key]) => key));
let keptJunctions = 0, droppedJunctions = 0;
for (const way of ways) {
  const points = way.nodes.map(project);
  const kept = new Set(simplify(points, tolerancePx).map((p) => `${p.x},${p.y}`));
  for (let i = 0; i < way.nodes.length; i++) {
    const key = `${way.nodes[i][0].toFixed(7)},${way.nodes[i][1].toFixed(7)}`;
    if (!junctionKeys.has(key)) continue;
    if (kept.has(`${points[i].x},${points[i].y}`)) keptJunctions++;
    else droppedJunctions++;
  }
}
console.log(`junction vertices: ${keptJunctions} kept, ${droppedJunctions} dropped by simplification (${(100 * droppedJunctions / (keptJunctions + droppedJunctions)).toFixed(1)}%)`);

// ---- Candidate fixes ----
// (1) merge near-coincident nodes even when they straddle a grid cell edge, and
// (2) stitch a way's endpoint to any edge that passes within `radius` px of it —
// the T-junction case OSM models with an interior node that simplification, or
// a slightly-off separate mapping, removes.
type Stitched = { nodes: Map<string, Node>; links: number };
function stitch(segments: Segment[], radius: number): Stitched {
  const nodes = buildGraph(segments, MERGE_SIZE);
  // Spatial index of graph edges.
  const cell = 40;
  const buckets = new Map<string, Array<[Node, Node]>>();
  const seenEdge = new Set<string>();
  for (const node of nodes.values()) {
    for (const other of node.edges) {
      const id = node.key < other.key ? `${node.key}|${other.key}` : `${other.key}|${node.key}`;
      if (seenEdge.has(id)) continue;
      seenEdge.add(id);
      const minX = Math.min(node.x, other.x), maxX = Math.max(node.x, other.x);
      const minY = Math.min(node.y, other.y), maxY = Math.max(node.y, other.y);
      for (let gx = Math.floor((minX - radius) / cell); gx <= Math.floor((maxX + radius) / cell); gx++) {
        for (let gy = Math.floor((minY - radius) / cell); gy <= Math.floor((maxY + radius) / cell); gy++) {
          const key = `${gx},${gy}`;
          const bucket = buckets.get(key) || [];
          bucket.push([node, other]);
          buckets.set(key, bucket);
        }
      }
    }
  }
  const nodeAt = (point: Point) => nodes.get(`${Math.round(point.x / MERGE_SIZE)},${Math.round(point.y / MERGE_SIZE)}`);
  let links = 0;
  for (const segment of segments) {
    for (const end of [segment.points[0], segment.points[segment.points.length - 1]]) {
      const from = nodeAt(end);
      if (!from) continue;
      const gx = Math.floor(end.x / cell), gy = Math.floor(end.y / cell);
      const near = buckets.get(`${gx},${gy}`) || [];
      for (const [a, b] of near) {
        if (a === from || b === from) continue;
        if (a.segments.has(segment.wayId) && b.segments.has(segment.wayId)) continue;
        const abx = b.x - a.x, aby = b.y - a.y;
        const lengthSquared = abx * abx + aby * aby || 1;
        const t = Math.max(0, Math.min(1, ((end.x - a.x) * abx + (end.y - a.y) * aby) / lengthSquared));
        const distance = Math.hypot(end.x - (a.x + t * abx), end.y - (a.y + t * aby));
        if (distance > radius) continue;
        const target = t < 0.5 ? a : b;
        if (target === from) continue;
        from.edges.push(target);
        target.edges.push(from);
        links++;
      }
    }
  }
  return { nodes, links };
}

// The runtime stitches at JUNCTION_STITCH_RADIUS (10 px); the sweep shows what
// the choice of radius buys and what it would cost to go wider.
for (const radius of [10, 8, 14, 20, 28]) {
  const { nodes, links } = stitch(simplified, radius);
  const groups = components(nodes);
  const largest = groups[0]?.length || 0;
  console.log(`${radius === 10 ? 'live graph, stitched @10px' : `  sweep, stitched @${String(radius).padStart(2)}px`}: ${links} new links, ${groups.length} components, largest ${(100 * largest / nodes.size).toFixed(1)}%`);
}
{
  const { nodes, links } = stitch(raw, 14);
  const groups = components(nodes);
  const largest = groups[0]?.length || 0;
  console.log(`stitched @14px, no simplification: ${links} new links, ${groups.length} components, largest ${(100 * largest / nodes.size).toFixed(1)}%`);
}

// Biggest stranded islands, named, so they can be checked on a map.
console.log('\nlargest stranded islands (vertex-sharing graph):');
for (const group of live.groups.slice(1, 11)) {
  const names = new Set<string>();
  for (const node of group) for (const wayId of node.segments) names.add(ways.find((w) => w.id === wayId)?.name || wayId);
  const centre = group.reduce((sum, node) => ({ x: sum.x + node.x / group.length, y: sum.y + node.y / group.length }), { x: 0, y: 0 });
  const lat = centreLat - centre.y / (metersPerDegreeLat * PIXELS_PER_METER);
  const lon = centreLng + centre.x / (metersPerDegreeLng * PIXELS_PER_METER);
  console.log(`  ${String(group.length).padStart(4)} nodes @ ${lat.toFixed(5)},${lon.toFixed(5)} — ${[...names].slice(0, 5).join(', ')}`);
}
console.log(`\nunsimplified reference: ${unsimplified.groups.length} components`);

// Named regression (user report 2026-09-28): with the IJ-tunnel closed to
// bikes, Amsterdam-Noord must still be reachable from the centre on the live
// graph, or every Noord route fails to plan.
{
  const { nodes } = stitch(simplified, 10);
  const groups = components(nodes);
  const componentOf = new Map<Node, number>();
  groups.forEach((group, index) => { for (const node of group) componentOf.set(node, index); });
  const nearest = (lat: number, lon: number) => {
    const target = project([lat, lon]);
    let best: Node | null = null, bestDistance = Infinity;
    for (const node of nodes.values()) {
      const distance = Math.hypot(node.x - target.x, node.y - target.y);
      if (distance < bestDistance) { best = node; bestDistance = distance; }
    }
    return best!;
  };
  const places: Array<[string, number, number, number?]> = [
    ['Dam', 52.37310, 4.89260],
    ['Buikslotermeerplein (Noord)', 52.40030, 4.93240],
    ['NDSM-werf (Noord)', 52.40090, 4.89150],
    ['Oosterdokskade', 52.37655, 4.90750],
    // Feedback 3e7f0aa4: the cycle bridge Brug 228 by the Odebrug, reached over
    // the paved link at its west landing (pavedLinks.ts), leads on to the city.
    ['Brug 228 by the Odebrug', 52.3770640, 4.9034365],
    // User report 2026-11-09 ("I'm stuck here"): the Javaplantsoen promenade's
    // east end is a cul-de-sac at the steps to Insulindeweg, but the promenade
    // itself leads back to the city (the bike turns round: check-canal-car.ts).
    ['Javaplantsoen promenade east end', 52.362966, 4.946304],
    // User report 2026-11-09 (Houthaven, newer than the first basemap): the Gevlebrug deck and the Karlskrona-eiland
    // street behind it, and Haparandadam (the dam the 1966 pand stands on), join the city (land-mask lane
    // 2026-11-09; the land and deck pins are scripts/land-mask/check-land-mask.ts).
    ['Gevlebrug (Houthaven)', 52.39183, 4.88458],
    ['Karlskrona-eiland (Houthaven)', 52.39208, 4.88343],
    ['Haparandadam (Houthaven)', 52.39624, 4.87985],
    // Lane D2 (#322, 2026-11-09 feedback queue). The fourth value is how far the
    // nearest graph node may be. The Oosterpark path by the Tropenmuseum is a
    // bicycle=yes footway (w376383016) the extract used to drop: nearest node
    // 26 m before, on the path after. The ASC SDW square (Heathrowstraat) and
    // the Radarweg office courtyard have no rideable OSM way inside them (no
    // highway=pedestrian area; private parking): they are pinned at their
    // nearest street, 27 m and 26 m, so a regression that loses those is seen.
    ['Oosterpark path by the Tropenmuseum', 52.36227, 4.92220, 12],
    ['ASC SDW square, Heathrowstraat', 52.38599, 4.83218, 30],
    ['Radarweg office courtyard', 52.38745, 4.83378, 30],
    // Feedback round 2026-11-28..30 (lane feedback-older-20261211). 607c81d9 "got stuck in here": the Derkinderenstraat
    // roundabout's centre, 10.2 m from its ring and arms (the ride across the island is pinned in check-canal-car.ts).
    // 3364e549 "can't drive here, should I be able to?": the rider stood on the A10 (Ringweg-West, a motorway bridge),
    // closed to bikes by law (bikeAccess.ts); the service road beside it (4.3 m) joins the city.
    // 48c3a4fe "need to not get stuck here": the Oosterdok quay's parking strip by the Prins Hendrikkade, 17.9 m from
    // the quay path's nearest node. The 64 m way round to the Prins Hendrikkade (25 m off) is real: the strip between the
    // parking and the quay path is a BGT scheiding muur (G0363.dc96085bd8434028ab0ff8b43e93af5f, a 0.4 m x 100 m seat
    // wall, in the 2025 panorama), which the game now draws (groundExtras.ts plaza walls) so the guard has a cause.
    ['Derkinderenstraat roundabout (607c81d9)', 52.359338, 4.840589, 12],
    ['Service road beside the A10 (3364e549)', 52.351889, 4.842700, 10],
    ['Oosterdok quay by the Prins Hendrikkade (48c3a4fe)', 52.372276, 4.910159, 20],
  ];
  const centre = componentOf.get(nearest(places[0][1], places[0][2]));
  console.log(`\nmotor-only ways dropped for cycling: ${motorOnly}`);
  let failed = false;
  for (const [label, lat, lon, maxMeters] of places) {
    const node = nearest(lat, lon);
    const component = componentOf.get(node);
    const target = project([lat, lon]);
    const meters = Math.hypot(node.x - target.x, node.y - target.y) / PIXELS_PER_METER;
    const tooFar = maxMeters !== undefined && meters > maxMeters;
    console.log(`  ${label}: component ${component}, nearest node ${meters.toFixed(1)} m${component === centre ? '' : '  <-- cut off from the Dam'}${tooFar ? `  <-- no graph within ${maxMeters} m` : ''}`);
    if (component !== centre || tooFar) failed = true;
  }
  if (failed) { console.error('Some named places are cut off from the centre.'); process.exitCode = 1; }
}

// Walk-the-bike footbridges (walkBridges.ts, #405 q3): the live graph with and without them, and named links
// (feedback bdbf1bf2's Kleine Jan Wilsbrug and two joining bridges) that must ride on the Dam's component, with the
// nearest graph node on the deck only when the links are loaded.
{
  const withoutWays = waysOf(streetFeatures), withWays = waysOf([...streetFeatures, ...walkFeatures]);
  const measure = (list: Way[]) => {
    const { nodes } = stitch(buildSegments(true, list), 10);
    const groups = components(nodes);
    return { nodes, groups, largest: groups[0]?.length || 0 };
  };
  const before = measure(withoutWays), after = measure(withWays);
  const deadBefore = deadEndNodes(streetFeatures as Parameters<typeof deadEndNodes>[0]).length;
  const deadAfter = deadEndNodes([...streetFeatures, ...walkFeatures] as Parameters<typeof deadEndNodes>[0]).length;
  console.log(`\nwalk-the-bike footbridges (${walkExtractFile}): ${walkExtract.links.length} links (${['join', 'island', 'park'].map((kind) => `${walkExtract.links.filter((l) => l.kind === kind).length} ${kind}`).join(', ')}; ${walkExtract.links.filter((l) => l.carry).length} carried)`);
  console.log(`  without: ${before.groups.length} components, largest ${(100 * before.largest / before.nodes.size).toFixed(1)}%, ${deadBefore} dead ends`);
  console.log(`  with:    ${after.groups.length} components, largest ${(100 * after.largest / after.nodes.size).toFixed(1)}%, ${deadAfter} dead ends`);
  const nearestIn = (graph: ReturnType<typeof measure>, lat: number, lon: number) => {
    const target = project([lat, lon]);
    let best: Node | null = null, bestDistance = Infinity;
    for (const node of graph.nodes.values()) {
      const distance = Math.hypot(node.x - target.x, node.y - target.y);
      if (distance < bestDistance) { best = node; bestDistance = distance; }
    }
    return { node: best!, meters: bestDistance / PIXELS_PER_METER };
  };
  const componentOf = new Map<Node, number>();
  after.groups.forEach((group, index) => { for (const node of group) componentOf.set(node, index); });
  const dam = componentOf.get(nearestIn(after, 52.37310, 4.89260).node);
  // 36bb3f52 Trapjesbrug (carried over its steps) and 218082f3 Desideriusbrug (into the bike-free Erasmuspark), walk-the-bike
  // v2 (David, 2026-12-17): passable now, on the Dam's component.
  const pins: Array<[string, string]> = [['Kleine Jan Wilsbrug (bdbf1bf2)', 'walk_27302446'], ['Zebrabrug', 'walk_27687894'], ['Pier de Boerbrug', 'walk_39403370'],
    ['Trapjesbrug (36bb3f52)', 'walk_38300074'], ['Desideriusbrug (218082f3)', 'walk_35928211']];
  let failed = false;
  for (const [label, id] of pins) {
    const link = walkExtract.links.find((l) => l.id === id);
    if (!link) { console.error(`  ${label}: walk link ${id} missing`); failed = true; continue; }
    // Every graph node of the link's bridge chain is on the Dam's component, and both landings are graph nodes.
    const way = `${link.id}:0:0`; // feature `<link>:<path>`, way `:<line>`
    const chainNodes = [...after.nodes.values()].filter((node) => node.segments.has(way));
    const onDam = chainNodes.filter((node) => componentOf.get(node) === dam).length;
    const chain = link.paths[0];
    const landings = [chain[0], chain[chain.length - 1]].map(([lat, lon]) => nearestIn(after, lat, lon).meters);
    const ok = chainNodes.length >= 2 && onDam === chainNodes.length && landings.every((m) => m < 3);
    console.log(`  ${label} (${id}, ${link.kind}${link.detourMetres !== null ? `, saves ${link.detourMetres} m` : ''}): ${onDam}/${chainNodes.length} chain nodes on the Dam's component, landings ${landings.map((m) => m.toFixed(1)).join('/')} m${ok ? '' : '  <-- not a crossable walk link on the Dam component'}`);
    if (!ok) failed = true;
  }
  if (failed) { console.error('A named walk link is not crossable.'); process.exitCode = 1; }
}

// Park footways (parkPaths.ts, lane street-leftovers-20261211, feedback 8ad71fbf "I should be able to bike into the
// park"): the live graph with and without them, appended after the streets and walk links as osm-loader.js does under
// `?parkPaths=1`, and the Vondelpark side paths by the Reyer Anslostraat pinned on the Dam's component. Reads the
// published extract, else the staged one (PARK_PATHS_FILE overrides); with neither it says so and pins nothing.
{
  const file = process.env.PARK_PATHS_FILE
    || [path.join('public/data/extracts/amsterdam', PARK_PATHS_EXTRACT), path.join('public/data/extracts/amsterdam/staging/park-paths', PARK_PATHS_EXTRACT)].find((f) => existsSync(f));
  if (!file) console.log(`\npark paths: no ${PARK_PATHS_EXTRACT} published or staged; not measured`);
  else {
    const park = JSON.parse(await readFile(file, 'utf8')) as ParkPathsExtract;
    const parkFeatures: Feature[] = park.ways.map((w) => ({ id: w.id, name: '', highway: 'footway', path: w.path }));
    const base = process.env.WALK_BRIDGES === '0' ? streetFeatures : [...streetFeatures, ...walkFeatures];
    const measure = (list: Feature[]) => {
      const { nodes } = stitch(buildSegments(true, waysOf(list)), 10);
      const groups = components(nodes);
      return { nodes, groups, largest: groups[0]?.length || 0 };
    };
    const before = measure(base), after = measure([...base, ...parkFeatures]);
    const km = (list: Feature[]) => list.reduce((m, f) => {
      const line = f.path ?? [];
      for (let i = 1; i < line.length; i++) {
        const a = project(line[i - 1]), b = project(line[i]);
        m += Math.hypot(a.x - b.x, a.y - b.y) / PIXELS_PER_METER;
      }
      return m;
    }, 0) / 1000;
    const deadBefore = deadEndNodes(base as Parameters<typeof deadEndNodes>[0]).length;
    const deadAfter = deadEndNodes([...base, ...parkFeatures] as Parameters<typeof deadEndNodes>[0]).length;
    console.log(`\npark paths (${file}): ${park.ways.length} ways, ${km(parkFeatures).toFixed(1)} km`);
    console.log(`  without: ${before.nodes.size} nodes, ${before.groups.length} components, largest ${before.largest} (${(100 * before.largest / before.nodes.size).toFixed(1)}%), ${deadBefore} dead ends`);
    console.log(`  with:    ${after.nodes.size} nodes, ${after.groups.length} components, largest ${after.largest} (${(100 * after.largest / after.nodes.size).toFixed(1)}%), ${deadAfter} dead ends; +${after.largest - before.largest} nodes on the largest component`);
    const nearestIn = (graph: ReturnType<typeof measure>, lat: number, lon: number) => {
      const target = project([lat, lon]);
      let best: Node | null = null, bestDistance = Infinity;
      for (const node of graph.nodes.values()) {
        const distance = Math.hypot(node.x - target.x, node.y - target.y);
        if (distance < bestDistance) { best = node; bestDistance = distance; }
      }
      return { node: best!, meters: bestDistance / PIXELS_PER_METER };
    };
    const componentOf = new Map<Node, number>();
    after.groups.forEach((group, index) => { for (const node of group) componentOf.set(node, index); });
    const dam = componentOf.get(nearestIn(after, 52.37310, 4.89260).node);
    // [label, lat, lon, max metres to a graph node with park paths, min metres without them]
    const pins: Array<[string, number, number, number, number]> = [
      // 8ad71fbf: the Vondelpark side path (OSM w166764378, an untagged footway) 59 m west of the Reyer Anslostraat
      // entrance, and the entrance footway (w7381922) itself.
      ['Vondelpark side path west of the Reyer Anslostraat (8ad71fbf)', 52.357067, 4.858192, 3, 40],
      ['Vondelpark entrance footway at the Reyer Anslostraat (8ad71fbf)', 52.357663, 4.860102, 3, 8],
    ];
    let failed = false;
    for (const [label, lat, lon, maxWith, minWithout] of pins) {
      const on = nearestIn(after, lat, lon), off = nearestIn(before, lat, lon);
      const ok = componentOf.get(on.node) === dam && on.meters <= maxWith && off.meters >= minWithout;
      console.log(`  ${label}: with ${on.meters.toFixed(1)} m${componentOf.get(on.node) === dam ? ' on the Dam component' : '  <-- cut off from the Dam'}, without ${off.meters.toFixed(1)} m${ok ? '' : '  <-- pin failed'}`);
      if (!ok) failed = true;
    }
    if (failed) { console.error('A park-path pin failed.'); process.exitCode = 1; }
  }
}
