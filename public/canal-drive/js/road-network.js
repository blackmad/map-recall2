// ============================================================
// ROAD NETWORK — replaces Track for OSM open-road mode
// ============================================================
//
// This file is the adapter half. Every decision it used to make inline — the
// surface bands, which road the player is on at a junction, which same-name
// ways are one feature, and the whole routing graph — lives in
// src/canalRecall/routing/, is typed, and is tested by `npm run
// test:road-surface`, `test:road-graph` and `test:reachability`. What is left
// here is caching, canvas work, and the shape the rest of the game calls.
//
// Both bundles are loaded unconditionally by index.html. Reaching this file
// without them is a build error, not a runtime condition to fall back from:
// the fallbacks that used to be here were dead code that could silently
// diverge from the tested versions.
const SURFACE = window.CanalRecallRoadSurface;
const GRAPH = window.CanalRecallRoadGraph;
// `?offViewPins=0`: names behind the eye are drawn (mirrored) as before (game/offView.ts, feedback 6297869b).
// Read once: it is asked for every name of every frame.
let offViewPins = null;
const offViewPinsOn = () => {
  if (offViewPins === null) { try { offViewPins = new URLSearchParams(location.search).get('offViewPins') === '0'; } catch (_) { offViewPins = false; } }
  return offViewPins;
};
if (!SURFACE || !GRAPH) {
  throw new Error('road-network.js needs road-surface.bundle.js and road-graph.bundle.js');
}

// A walk-the-bike link (walkBridges.ts) costs the planner walkLinkCostScale x its length: 3 for a level footbridge,
// 6 for steps the bike is carried up or a park's bicycle=no paths (stale bundle: 3 for all).
// The graph keeps `metadata` for the whole ride and only its name is read (_edgeNames): one record per name, not per segment.
const routingNames = new Map();
const routingName = name => routingNames.get(name) || (routingNames.set(name, { name }), routingNames.get(name));
const routingSegmentsOf = segments => segments.map(segment => ({
  points: segment.points,
  width: segment.width || 0,
  metadata: routingName(segment.name || ''),
  ...(segment.walkBike ? { costScale: SURFACE.walkLinkCostScale ? SURFACE.walkLinkCostScale(segment) : (SURFACE.WALK_LINK_COST_SCALE || 3) } : {}),
}));

// Ferry crossings are not street surface and must not be stitched to streets
// they pass over; CanalRecallFerry.connectFerryGraph adds them afterwards.
// Blank their geometry rather than filtering them out, so every other
// segment keeps its index (graph edges and surface contacts carry indexes).
const landOnly = segments => segments.map(segment => (segment.type === 'ferry' ? { ...segment, points: [] } : segment));
const connectFerries = (graph, segments) => (window.CanalRecallFerry
  ? window.CanalRecallFerry.connectFerryGraph(graph, segments)
  : graph);

// How far outside a way's edge the rider may be for its level to matter: past it the way cannot take him, px.
const LEVEL_REACH_PX = 24;

class RoadNetwork {
  // `scheduling` ({ cancelled, budgetMs }, read on every slice) lets the briefing's city-world build run in short
  // slices and lengthen them once a ride waits on it (game-route.js _prepareCityWorld).
  static async prepareRoutingGraph(segments, cancelled, scheduling = null) {
    const graph = await GRAPH.buildRoadGraphAsync(routingSegmentsOf(landOnly(segments)),
      { mergeSize: 18, junctionStitchRadius: JUNCTION_STITCH_RADIUS }, scheduling || { cancelled, budgetMs: ROAD_SETUP_SLICE_MS });
    return connectFerries(graph, segments);
  }

  static prepareSurfaceIndex(segments, routingGraph, cancelled, scheduling = null) {
    return SURFACE.buildRoadSpatialIndexAsync(landOnly(segments), ROAD_GRID_CELL, routingGraph.connectors || [], scheduling || { cancelled, budgetMs: ROAD_SETUP_SLICE_MS });
  }

  /**
   * The device cache of the built routing graph and surface index (roadWorldCache.ts). `worldCache(segments, parts)`
   * names the record for these exact segments ({ key, fingerprint }), or null when the cache is off
   * (`?worldCache=0`, an older bundle). `parts`: { cityId, travelMode, extractVersion }.
   */
  static worldCache(segments, parts) {
    try {
      if (!GRAPH.readRoadWorld || new URLSearchParams(window.location.search).get('worldCache') === '0') return null;
      return {
        key: GRAPH.roadWorldCacheKey({ ...parts, options: `m18|s${JUNCTION_STITCH_RADIUS}|g${ROAD_GRID_CELL}` }),
        fingerprint: GRAPH.roadSegmentsFingerprint(segments),
      };
    } catch (error) {
      console.warn('Road world cache unavailable; building.', error);
      return null;
    }
  }

  /**
   * The cached graph and surface index for `cache` ({ routingGraph, surfaceIndex }), or null. The record must name
   * exactly these segments and pass every array check; any mismatch, storage error or private window is null, never
   * an error. Run alongside the build (game-route.js _prepareCityWorld): a slow store never delays the ride.
   */
  static async restoreWorld(segments, cache) {
    if (!cache) return null;
    try {
      const record = await GRAPH.readRoadWorld(cache.key);
      if (!record) return null;
      const restored = GRAPH.unpackRoadWorld(record, cache.fingerprint, routingSegmentsOf(segments).map(s => s.metadata), landOnly(segments));
      if (!restored) {
        console.warn(`Road world cache refused (${GRAPH.lastRoadWorldRefusal ? GRAPH.lastRoadWorldRefusal() : '?'}); building.`);
        return null;
      }
      return { routingGraph: restored.graph, surfaceIndex: restored.surface };
    } catch (error) {
      console.warn('Road world cache unreadable; building.', error);
      return null;
    }
  }

  /**
   * The graph and surface index built in a worker (roadWorldClient.ts), with the packed `record` storeWorld wants, or
   * null when the page has to build them: `?roadWorker=0`, an older bundle, a failed worker, a cancelled build.
   */
  static async buildWorldInWorker(segments, cache, cancelled) {
    if (!GRAPH.buildRoadWorldInWorker) return null;
    const fingerprint = cache ? cache.fingerprint : '';
    const record = await GRAPH.buildRoadWorldInWorker(segments,
      { mergeSize: 18, junctionStitchRadius: JUNCTION_STITCH_RADIUS, cellSize: ROAD_GRID_CELL }, fingerprint, cancelled);
    if (!record || cancelled()) return null;
    const built = GRAPH.unpackRoadWorld(record, fingerprint, routingSegmentsOf(segments).map(s => s.metadata), landOnly(segments));
    if (!built) { console.warn(`Road worker's build refused (${GRAPH.lastRoadWorldRefusal()}); building on the page.`); return null; }
    return { routingGraph: built.graph, surfaceIndex: built.surface, record };
  }

  /**
   * Store a fresh build for the next visit. Packed now, as built: the ride adds to what it is handed (a record packed
   * mid-ride failed its checks on restore). Written once the ride is under way (the structured clone is ~17 MB).
   */
  static storeWorld(cache, segments, routingGraph, surfaceIndex, packed = null) {
    if (!cache || !GRAPH.writeRoadWorld) return;
    let record;
    try { record = packed || GRAPH.packRoadWorld(routingGraph, surfaceIndex, cache.fingerprint, landOnly(segments)); } catch (error) {
      console.warn('Road world not cached.', error);
      return;
    }
    const write = () => { GRAPH.writeRoadWorld(cache.key, record).catch(() => {}); };
    setTimeout(() => (window.requestIdleCallback ? window.requestIdleCallback(write, { timeout: 5000 }) : write()), 3000);
  }

  constructor(segments, startPoint, finishPoint, tiles, routingGraph = null, surfaceIndex = null) {
    this.isOpenTrack = true;
    this.segments = segments; // [{points, width, type}]
    this.tiles = tiles || []; // [{img, gameX, gameY, gameW, gameH}]
    this.startPoint = { ...startPoint };
    this.finishPoint = { ...finishPoint };
    this.roadIndex = surfaceIndex;
    this.numCheckpoints = 10;
    this._frameCache = new Map();
    // Per-frame road queries fill this in place (roadSurface.ts RoadQueryScratch): no array or object per query.
    this._roadScratch = SURFACE.RoadQueryScratch ? new SURFACE.RoadQueryScratch() : null;
    this._graphCache = routingGraph;
    this._routeMastery = {};
    this._homeBias = null;
    this._preferredCorridorName = null;

    if (!surfaceIndex) this._buildGrid();
    this._computeBounds();
    this._buildLabels();

    // Total "as the crow flies" distance from start to finish
    this.totalLength = dist(
      this.startPoint.x, this.startPoint.y,
      this.finishPoint.x, this.finishPoint.y
    );

    // Compute start/finish angles from nearest road tangent
    this._computeEndpointAngles();

    // Pre-render the track canvas
    this.trackCanvas = null;
    this.trackBounds = null;
    // Open waterways are rendered live at screen resolution by Renderer so
    // zooming never magnifies a cached bitmap.
    // The corners as plain numbers from here on: fewer objects, so Safari's memory clean-ups stop the ride for less long (packedPoints.ts).
    if (GRAPH.packStreetPoints && GRAPH.flatTablesOn()) GRAPH.packStreetPoints(segments);
  }

  /** Move the ride's ends on the same network: a review ride re-picks its
   *  pair after planning a few (routeSelection.choosePlannedReview). */
  setEndpoints(startPoint, finishPoint) {
    this.startPoint = { ...startPoint };
    this.finishPoint = { ...finishPoint };
    this.totalLength = dist(this.startPoint.x, this.startPoint.y, this.finishPoint.x, this.finishPoint.y);
    this._computeEndpointAngles();
  }

  // Nothing per segment stays resident. The per-point normals and edge
  // polylines (three {x,y} objects per OSM point, ~47 MB of heap on a phone
  // at ride start, 2026-10-23) were read only by preRender, which the ride
  // never calls (the network is an open track); it derives them on demand.
  // The boxes (5.6 MB) had no reader at all (2026-12-26).

  /** Per-point unit normals and the two edge polylines of one segment (for preRender). */
  _segmentEdges(seg) {
    const normals = [], leftBound = [], rightBound = [];
    for (let i = 0; i < seg.points.length; i++) {
      const prev = i > 0 ? seg.points[i - 1] : seg.points[i];
      const next = i < seg.points.length - 1 ? seg.points[i + 1] : seg.points[i];
      const dx = next.x - prev.x;
      const dy = next.y - prev.y;
      const len = Math.sqrt(dx * dx + dy * dy) || 1;
      const nx = -dy / len, ny = dx / len;
      normals.push({ x: nx, y: ny });
      leftBound.push({ x: seg.points[i].x + nx * seg.width, y: seg.points[i].y + ny * seg.width });
      rightBound.push({ x: seg.points[i].x - nx * seg.width, y: seg.points[i].y - ny * seg.width });
    }
    return { normals, leftBound, rightBound };
  }

  _buildGrid() {
    // Surface and router agree: every gap the routing graph bridges between
    // two ways (merged ends, stitched T-junctions) is rideable too.
    const connectors = this.segments.length ? (this._routingGraph().connectors || []) : [];
    this.roadIndex = SURFACE.buildRoadSpatialIndex(landOnly(this.segments), ROAD_GRID_CELL, connectors);
  }

  _computeBounds() {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const seg of this.segments) {
      for (const p of seg.points) {
        if (p.x - seg.width < minX) minX = p.x - seg.width;
        if (p.y - seg.width < minY) minY = p.y - seg.width;
        if (p.x + seg.width > maxX) maxX = p.x + seg.width;
        if (p.y + seg.width > maxY) maxY = p.y + seg.width;
      }
    }
    this._bounds = { minX: minX - 100, minY: minY - 100, maxX: maxX + 100, maxY: maxY + 100 };
  }

  _computeEndpointAngles() {
    // Find the road segment closest to start/finish and get its tangent
    const startInfo = this.getNearestRoad(this.startPoint.x, this.startPoint.y);
    const finishInfo = this.getNearestRoad(this.finishPoint.x, this.finishPoint.y);
    this.startPoint.angle = startInfo ? startInfo.angle : 0;
    this.finishPoint.angle = finishInfo ? finishInfo.angle : 0;
  }

  getBounds() {
    return this._bounds;
  }

  // Surface detection — is (x,y) on a road?
  getSurface(x, y) {
    const surfaceKey = `surface:${Math.round(x / 4)},${Math.round(y / 4)}`;
    if (this._frameCache.has(surfaceKey)) return this._frameCache.get(surfaceKey);
    if (this.waterTest && this.waterTest(x, y)) {
      this._frameCache.set(surfaceKey, 'asphalt');
      return 'asphalt';
    }
    let minDist = Infinity;
    let nearestWidth = DEFAULT_ROAD_WIDTH;
    const scratch = this._roadScratch;
    const spans = scratch ? scratch.spans : SURFACE.roadsNear(this.roadIndex, x, y);
    const spanCount = scratch ? SURFACE.roadsNearInto(this.roadIndex, x, y, 1, scratch) : spans.length;
    for (let i = 0; i < spanCount; i++) {
      const road = spans[i];
      const d = this._pointToSegDist(x, y, road.a, road.b);
      if (d < minDist) { minDist = d; nearestWidth = road.width; }
    }
    // The inside of a corner is filleted (see `filletedExcess`), so a cut
    // corner reads as asphalt/curb rather than dragging like grass.
    if (SURFACE.filletedExcess && Number.isFinite(minDist) && minDist > nearestWidth - SURFACE.CURB_INNER_MARGIN) {
      const excess = scratch
        ? SURFACE.filletedExcess(scratch.contacts, x, y, undefined, SURFACE.contactsInto(scratch, x, y))
        : SURFACE.filletedExcess(SURFACE.contactsAt(spans, x, y), x, y);
      if (excess < minDist - nearestWidth) minDist = nearestWidth + excess;
    }
    let surface = SURFACE.classifySurface(minDist, nearestWidth);
    // Open squares are paving here as in getGuardRoad: read as grass, their
    // drag left a stopped bike able only to reverse (pedestrianAreas.ts).
    if (this.plazaIndex && SURFACE.plazaSurface) surface = SURFACE.plazaSurface(surface, this.plazaIndex, x, y);
    this._frameCache.set(surfaceKey, surface);
    return surface;
  }

  // Clear per-frame result cache (call at start of each game frame)
  clearFrameCache() {
    this._frameCache.clear();
  }

  // Find nearest road point + tangent angle (with per-frame caching)
  getNearestRoad(x, y, preferredAngle = null) {
    // Quantize position to nearest 5px for cache key
    const qx = Math.round(x / 5) * 5;
    const qy = Math.round(y / 5) * 5;
    const headingKey = preferredAngle == null ? '' : `:${Math.round(preferredAngle * 12)}`;
    const corridorKey = this._preferredCorridorName ? `:c:${this._preferredCorridorName}` : '';
    const cacheKey = `${qx},${qy}${headingKey}${corridorKey}`;
    const cached = this._frameCache.get(cacheKey);
    if (cached !== undefined) return cached;

    // A 5x5 ring rather than the 3x3 the surface check uses: this one has to
    // see the *cross* street at a junction, not only the one underfoot, so the
    // heading rule has something to choose between.
    const preferName = this._preferredCorridorName && SURFACE.pickRoadContactPreferName;
    const scratch = preferName ? null : this._roadScratch;
    const best = scratch
      // The pick is copied: the scratch is overwritten by the next query, and this result is cached and handed out.
      ? SURFACE.copyContact(SURFACE.pickRoadContact(scratch.contacts, preferredAngle, this._onLevel(scratch.contacts, x, y, SURFACE.nearbyContacts(this.roadIndex, x, y, 2, scratch))))
      : preferName
        ? SURFACE.pickRoadContactPreferName(
          this._levelContacts(x, y, 2),
          (segIdx) => (this.segments[segIdx] && this.segments[segIdx].name) || '',
          this._preferredCorridorName,
          preferredAngle,
        )
        : SURFACE.pickRoadContact(this._levelContacts(x, y, 2), preferredAngle);

    this._frameCache.set(cacheKey, best);
    return best;
  }

  /** Every corridor around a point, for street following (streetFollow.ts):
   *  the same 5x5 ring as getNearestRoad, so the cross street at a junction
   *  is among them. Only those near enough to follow (FOLLOW_REACH_PX). */
  getRoadContacts(x, y) {
    const scratch = this._roadScratch;
    const contacts = scratch
      ? SURFACE.contactsWithin(scratch.contacts, this._onLevel(scratch.contacts, x, y, SURFACE.nearbyContacts(this.roadIndex, x, y, 2, scratch)), SURFACE.FOLLOW_REACH_PX)
      : this._levelContacts(x, y, 2);
    // Named, so a gentle split between two ways of one street is not a fork.
    for (const contact of contacts) contact.name = (this.segments[contact.segIdx] && this.segments[contact.segIdx].name) || '';
    return contacts;
  }

  // The contact the road guard judges the vehicle against: the heading pick
  // while it contains the vehicle, else whichever corridor it is most inside
  // of, so turning into a cross street is not read as leaving the road.
  getGuardRoad(x, y, preferredAngle = null) {
    if (!SURFACE.pickGuardContact || this._preferredCorridorName) return this.getNearestRoad(x, y, preferredAngle);
    const qx = Math.round(x / 5) * 5;
    const qy = Math.round(y / 5) * 5;
    const cacheKey = `g:${qx},${qy}:${preferredAngle == null ? '' : Math.round(preferredAngle * 12)}`;
    const cached = this._frameCache.get(cacheKey);
    if (cached !== undefined) return cached;
    let best = this._guardPick(x, y, preferredAngle, 2);
    // Open squares (Dam, Leidseplein) are paving, not off-road: inside one the
    // nearest corridor is reported as underfoot. See pedestrianAreas.ts.
    if (this.plazaIndex && SURFACE.plazaGuardContact) {
      if (!best && SURFACE.plazaAt(this.plazaIndex, x, y)) best = this._guardPick(x, y, preferredAngle, 4);
      best = SURFACE.plazaGuardContact(best, this.plazaIndex, x, y);
    }
    this._frameCache.set(cacheKey, best);
    return best;
  }

  /** The ways on the rider's own level (ownGround/riderLevel.ts). `levelTest(x, y, bridge)`, set by the game, says
   *  whether a way at a point is; only ways near enough to take him are asked, and the way he is on always stays. The
   *  kept contacts come first in `contacts`; returns how many (all when none is left, so there is always a road). */
  _onLevel(contacts, x, y, count = contacts.length) {
    const test = this.levelTest;
    if (!test) return count;
    let kept = 0;
    for (let i = 0; i < count; i++) {
      const c = contacts[i];
      if (c.segIdx !== this.riddenSeg && c.dist < c.width + LEVEL_REACH_PX) {
        // One number (the cache's other keys are texts): asked for every contact, some dozens of times a frame.
        const key = (c.segIdx * 131072 + Math.round(c.x / 5) + 65536) * 131072 + Math.round(c.y / 5) + 65536;
        let ok = this._frameCache.get(key);
        if (ok === undefined) { ok = test(c.x, c.y, !!this.segments[c.segIdx].bridge); this._frameCache.set(key, ok); }
        if (!ok) continue;
      }
      if (kept !== i) { contacts[i] = contacts[kept]; contacts[kept] = c; }
      kept++;
    }
    return kept || count;
  }
  _levelContacts(x, y, ring) {
    const contacts = SURFACE.contactsAt(SURFACE.roadsNear(this.roadIndex, x, y, ring), x, y);
    contacts.length = this._onLevel(contacts, x, y);
    return contacts;
  }

  // Contacts within `ring` cells, picked for the guard. A scratch pick is copied: the result is cached and handed out.
  _guardPick(x, y, preferredAngle, ring) {
    const scratch = this._roadScratch;
    if (!scratch) return SURFACE.pickGuardContact(this._levelContacts(x, y, ring), preferredAngle, { x, y });
    const count = this._onLevel(scratch.contacts, x, y, SURFACE.nearbyContacts(this.roadIndex, x, y, ring, scratch));
    return SURFACE.copyContact(SURFACE.pickGuardContact(scratch.contacts, preferredAngle, { x, y }, count));
  }

  // Name of the road the player is on. Prefer `preferredAngle` (player heading)
  // at junctions: without it the geometrically nearest centreline is often the
  // cross street, and the HUD/quiz would teach the wrong name.
  getRoadName(x, y, preferredAngle = null) {
    return SURFACE.roadNameAt(this.segments, this.getNearestRoad(x, y, preferredAngle));
  }

  // Once a quiz name has settled, choose the closest span carrying that name
  // for its overlay. Heading was important while identifying the road at a
  // junction, but can otherwise pull a curved-road highlight onto a straighter
  // parallel segment beside the player.
  getNearestRoadForName(x, y, name) {
    const contacts = SURFACE.contactsAt(SURFACE.roadsNear(this.roadIndex, x, y, 2), x, y);
    return SURFACE.pickNearestRoadContactForName(
      contacts,
      (segIdx) => (this.segments[segIdx] && this.segments[segIdx].name) || '',
      name,
    );
  }

  // Return the connected run of same-name OSM ways containing the triggering
  // segment. OSM commonly splits one canal at bridges and tag boundaries, so
  // one visible feature is often several source paths.
  getConnectedNamedSegments(seedIndex) {
    return SURFACE.connectedNamedSegments(this.segments, seedIndex);
  }

  // Distance from (x,y) to the finish point
  getDistanceToFinish(x, y) {
    return dist(x, y, this.finishPoint.x, this.finishPoint.y);
  }

  // Get race progress as 0..1
  getRaceProgress(x, y) {
    const dToFinish = this.getDistanceToFinish(x, y);
    return clamp(1 - dToFinish / this.totalLength, 0, 1);
  }

  // Interface compatibility with Track — these are used by the car for getNearestT
  getNearestT(x, y) {
    return this.getRaceProgress(x, y);
  }

  // Stub methods for interface compatibility
  getPointAt(t) {
    // Lerp between start and finish
    return {
      x: lerp(this.startPoint.x, this.finishPoint.x, clamp(t, 0, 1)),
      y: lerp(this.startPoint.y, this.finishPoint.y, clamp(t, 0, 1))
    };
  }

  getTangentAt(t) {
    const dx = this.finishPoint.x - this.startPoint.x;
    const dy = this.finishPoint.y - this.startPoint.y;
    const len = Math.sqrt(dx * dx + dy * dy) || 1;
    return { x: dx / len, y: dy / len };
  }

  getNormalAt(t) {
    const tan = this.getTangentAt(t);
    return { x: -tan.y, y: tan.x };
  }

  getWidthAt(t) {
    return DEFAULT_ROAD_WIDTH;
  }

  getCurvatureAt(t) {
    return 0;
  }

  // Build a lightweight topology from waterway polyline points and run
  // Dijkstra. Nearby endpoints are merged so separately mapped OSM ways can
  // form one playable route through a junction.
  // The routing graph is identical for every query against this network, so
  // build it once. Retargeting an unreachable destination would otherwise
  // rebuild it for each candidate it tries.
  // Sharing a vertex is not enough on its own. OSM models a side street
  // meeting a through street as a node *inside* the through way, and both the
  // extract builder and the loader run Douglas-Peucker, which is free to drop
  // exactly that vertex — 10% of shared junction vertices disappear. The
  // through street then runs straight past the side street with no shared
  // point, and the side street becomes its own island: drivable, but with no
  // route in or out. Stitching every way's endpoint onto any centreline that
  // passes within a few metres puts those T-junctions back. It cuts the
  // Amsterdam street graph from 1679 components to 469 and lifts the largest
  // component from 56% of the network to 75%. See scripts/check-road-reachability.ts.
  // Build a lightweight topology from the polyline points and run Dijkstra.
  // Nearby endpoints are merged so separately mapped OSM ways can form one
  // playable route through a junction.
  //
  // Sharing a vertex is not enough on its own. OSM models a side street meeting
  // a through street as a node *inside* the through way, and both the extract
  // builder and the loader run Douglas-Peucker, which is free to drop exactly
  // that vertex — 10% of shared junction vertices disappear. The through street
  // then runs straight past the side street with no shared point, and the side
  // street becomes its own island: drivable, but with no route in or out.
  // Stitching every way's endpoint onto any centreline that passes within a few
  // metres puts those T-junctions back. It cuts the Amsterdam street graph from
  // 1679 components to 469 and lifts the largest component from 56% of the
  // network to 75%. See scripts/check-road-reachability.ts.
  //
  // The graph is identical for every query against this network, so it is built
  // once. Retargeting an unreachable destination would otherwise rebuild it for
  // each candidate it tries.
  _routingGraph() {
    if (this._graphCache) return this._graphCache;
    this._graphCache = connectFerries(GRAPH.buildRoadGraph(
      routingSegmentsOf(landOnly(this.segments)),
      { mergeSize: 18, junctionStitchRadius: JUNCTION_STITCH_RADIUS }
    ), this.segments);
    return this._graphCache;
  }

  _nearestGraphNode(point) {
    return GRAPH.nearestRoadGraphNode(this._routingGraph(), point);
  }

  // Dijkstra from `startPoint` over the whole graph. `stopAt` short-circuits
  // once that node is settled; omit it to settle everything reachable.
  _shortestPaths(startPoint, stopAt = null) {
    return GRAPH.shortestRoadPaths(this._routingGraph(), startPoint, {
      stopAt, edgeCost: this._learningEdgeCost()
    });
  }

  findRoute(startPoint, finishPoint) {
    return this.planRoute(startPoint, finishPoint)?.path || [];
  }

  setRouteMastery(mastery) {
    this._routeMastery = mastery || {};
  }

  setHomeBias(bias) {
    this._homeBias = bias && bias.radius > 0 ? bias : null;
  }

  /** Lock road-guard + learning path cost onto one named corridor (transit leg). */
  setPreferredCorridor(name) {
    const next = name || null;
    if (next === this._preferredCorridorName) return;
    this._preferredCorridorName = next;
    this.clearFrameCache();
  }

  _edgeNames(edge) {
    return edge.segmentMetadata.map(metadata => metadata && metadata.name).filter(Boolean);
  }

  _masteryForName(name) {
    const key = String(name).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    return this._routeMastery[key] || 0;
  }

  _learningEdgeCost() {
    if (!Object.keys(this._routeMastery).length && !this._homeBias && !this._preferredCorridorName) {
      return undefined;
    }
    const familiarityPenalty = 0.18;
    const homeBias = this._homeBias;
    const outsidePenalty = homeBias?.outsidePenalty ?? 0.25;
    const preferred = this._preferredCorridorName;
    const offCorridorPenalty = 3.5;
    return ({ edge, distance, from, to }) => {
      const familiarity = Object.keys(this._routeMastery).length
        ? Math.max(0, ...this._edgeNames(edge).map(name => this._masteryForName(name)))
        : 0;
      let outside = 0;
      if (homeBias) {
        const midX = (from.x + to.x) * 0.5;
        const midY = (from.y + to.y) * 0.5;
        const dist = Math.hypot(midX - homeBias.x, midY - homeBias.y);
        outside = Math.max(0, Math.min(1, dist / homeBias.radius - 1));
      }
      let offCorridor = 0;
      if (preferred) {
        const names = this._edgeNames(edge);
        if (!names.includes(preferred)) offCorridor = 1;
      }
      return distance * (1 + familiarityPenalty * familiarity + outsidePenalty * outside
        + offCorridorPenalty * offCorridor);
    };
  }

  /** `via`: a review ride's waypoint (routeSelection.choosePlannedReview),
   *  kept only within roadGraph's via detour cap. */
  planRoute(startPoint, finishPoint, via = null) {
    return GRAPH.planLearningRoadRoute(this._routingGraph(), startPoint, finishPoint, {
      via: via || undefined,
      masteryForName: name => this._masteryForName(name),
      namesForEdge: edge => this._edgeNames(edge),
      familiarityPenalty: 0.18,
      maxDetourRatio: 0.12,
      homeBias: this._homeBias || undefined,
      // Review rides ride the due streets instead of avoiding them as familiar.
      dueNames: this._reviewDueNames || undefined,
    });
  }

  // One Dijkstra pass, then pick the first candidate that is actually
  // reachable. Candidates should already be ordered by preference.
  findRouteToFirstReachable(startPoint, candidatePoints) {
    return GRAPH.findRoadRouteToFirstReachable(
      this._routingGraph(), startPoint, candidatePoints, this._learningEdgeCost()
    );
  }

  // ---- Internal helpers ----

  _pointToSegDist(px, py, a, b) {
    return this._closestPointOnSeg(px, py, a, b).dist;
  }

  _closestPointOnSeg(px, py, a, b) {
    const abx = b.x - a.x, aby = b.y - a.y;
    const apx = px - a.x, apy = py - a.y;
    const lenSq = abx * abx + aby * aby;
    if (lenSq === 0) return { x: a.x, y: a.y, dist: dist(px, py, a.x, a.y) };
    const t = clamp((apx * abx + apy * aby) / lenSq, 0, 1);
    const cx = a.x + abx * t, cy = a.y + aby * t;
    return { x: cx, y: cy, dist: dist(px, py, cx, cy) };
  }

  // ---- Pre-rendering ----

  preRender() {
    const bounds = this.getBounds();
    this.trackBounds = bounds;
    const w = bounds.maxX - bounds.minX;
    const h = bounds.maxY - bounds.minY;

    // Cap canvas size to avoid memory issues
    let scale = 1;
    if (w > MAX_CANVAS_DIM || h > MAX_CANVAS_DIM) {
      scale = MAX_CANVAS_DIM / Math.max(w, h);
    }

    this.trackCanvas = document.createElement('canvas');
    this.trackCanvas.width = Math.ceil(w * scale);
    this.trackCanvas.height = Math.ceil(h * scale);
    this.renderScale = scale;
    const tc = this.trackCanvas.getContext('2d');
    tc.scale(scale, scale);
    tc.translate(-bounds.minX, -bounds.minY);

    // Keep the game layer transparent; MapLibre renders a live vector map
    // underneath it. Only the highlighted navigable waterways are baked here.

    // Draw all road surfaces (wider roads first for proper layering)
    const sortedSegs = [...this.segments].sort((a, b) => b.width - a.width);

    // Pass 1: Road surface (no curbs for road network — clean look)
    for (const seg of sortedSegs) {
      if (seg.points.length < 2) continue;

      const edges = this._segmentEdges(seg);
      // Road surface — color by road type
      const roadCol = ROAD_COLORS[seg.type] || { fill: COLORS.road, light: COLORS.roadLight };
      tc.beginPath();
      tc.moveTo(edges.leftBound[0].x, edges.leftBound[0].y);
      for (let i = 1; i < edges.leftBound.length; i++) {
        tc.lineTo(edges.leftBound[i].x, edges.leftBound[i].y);
      }
      for (let i = edges.rightBound.length - 1; i >= 0; i--) {
        tc.lineTo(edges.rightBound[i].x, edges.rightBound[i].y);
      }
      tc.closePath();
      tc.fillStyle = roadCol.fill;
      tc.fill();

      // Lighter center
      tc.beginPath();
      const innerFrac = 0.7;
      tc.moveTo(
        seg.points[0].x + edges.normals[0].x * seg.width * innerFrac,
        seg.points[0].y + edges.normals[0].y * seg.width * innerFrac
      );
      for (let i = 1; i < seg.points.length; i++) {
        tc.lineTo(
          seg.points[i].x + edges.normals[i].x * seg.width * innerFrac,
          seg.points[i].y + edges.normals[i].y * seg.width * innerFrac
        );
      }
      for (let i = seg.points.length - 1; i >= 0; i--) {
        tc.lineTo(
          seg.points[i].x - edges.normals[i].x * seg.width * innerFrac,
          seg.points[i].y - edges.normals[i].y * seg.width * innerFrac
        );
      }
      tc.closePath();
      tc.fillStyle = roadCol.light;
      tc.fill();
    }

    // Pass 2: Center dashed lines
    tc.strokeStyle = 'rgba(255,255,255,0.3)';
    tc.lineWidth = 2;
    tc.setLineDash([15, 15]);
    for (const seg of this.segments) {
      if (seg.points.length < 2) continue;
      tc.beginPath();
      tc.moveTo(seg.points[0].x, seg.points[0].y);
      for (let i = 1; i < seg.points.length; i++) {
        tc.lineTo(seg.points[i].x, seg.points[i].y);
      }
      tc.stroke();
    }
    tc.setLineDash([]);

    // Pass 3: Edge lines
    tc.strokeStyle = 'rgba(255,255,255,0.4)';
    tc.lineWidth = 1.5;
    for (const seg of this.segments) {
      if (seg.points.length < 2) continue;
      const edges = this._segmentEdges(seg);
      // Left edge
      tc.beginPath();
      tc.moveTo(edges.leftBound[0].x, edges.leftBound[0].y);
      for (let i = 1; i < edges.leftBound.length; i++) tc.lineTo(edges.leftBound[i].x, edges.leftBound[i].y);
      tc.stroke();
      // Right edge
      tc.beginPath();
      tc.moveTo(edges.rightBound[0].x, edges.rightBound[0].y);
      for (let i = 1; i < edges.rightBound.length; i++) tc.lineTo(edges.rightBound[i].x, edges.rightBound[i].y);
      tc.stroke();
    }

    // Road names are drawn in real-time (see drawLabels) to avoid blur from pre-render scaling

    // Start marker (green checkered)
    this._drawCheckered(tc, this.startPoint, '#4CAF50');

    // Finish marker (gold checkered)
    this._drawCheckered(tc, this.finishPoint, '#FFD700');

    // Note: START/FINISH text labels are drawn in real-time via drawLabels()
  }

  // Pre-compute road name label positions (called once at construction)
  _buildLabels() {
    this.labels = [];

    for (const seg of this.segments) {
      if (!seg.name || seg.points.length < 2) continue;

      let totalLen = 0;
      for (let i = 0; i < seg.points.length - 1; i++) {
        totalLen += dist(seg.points[i].x, seg.points[i].y, seg.points[i + 1].x, seg.points[i + 1].y);
      }

      if (totalLen < 120) continue; // skip very short segments

      // Place labels every ~1500px along the segment
      const spacing = 1500;
      let nextLabel = Math.min(totalLen / 2, spacing * 0.4);
      let cumDist = 0;

      for (let i = 0; i < seg.points.length - 1 && nextLabel < totalLen; i++) {
        const a = seg.points[i], b = seg.points[i + 1];
        const segLen = dist(a.x, a.y, b.x, b.y);

        while (nextLabel >= cumDist && nextLabel < cumDist + segLen) {
          const t = (nextLabel - cumDist) / segLen;
          const lx = a.x + (b.x - a.x) * t;
          const ly = a.y + (b.y - a.y) * t;
          let angle = Math.atan2(b.y - a.y, b.x - a.x);
          if (angle > Math.PI / 2) angle -= Math.PI;
          if (angle < -Math.PI / 2) angle += Math.PI;

          this.labels.push({ text: seg.name, x: lx, y: ly, angle });
          nextLabel += spacing;
        }
        cumDist += segLen;
      }
    }
  }

  // Draw road names + endpoint labels at screen resolution (called each frame from renderer)
  // `hiddenName` is the street currently being asked about: its label would
  // otherwise sit on the map spelling out the answer.
  // `isLabelled(text, worldX, worldY)` rather than a name set: a long street can
  // be known at one end and unlearned at the other, and writing the name across
  // the unlearned end would hand the player the answer before the question.
  // `candidatesFor(labels, cx, cy, reach)`, when given, returns the anchors that
  // could pass the reach box and `isLabelled`, in `labels` order (the game's
  // per-cell index, src/canalRecall/game/streetLabelCandidates.ts): the walk
  // below still applies every test, so the result is unchanged.
  // `shownText(name)`, when given, is what is printed for a raw way name (a
  // bridge's official spelling); every test still runs on the raw name.
  // `hiddenBy(label)`, when given, is true when a building stands between the
  // camera and the label's anchor (src/canalRecall/labels/streetLabelOcclusion.ts):
  // the HUD canvas paints over every map layer, so without it the alleys behind
  // a canal row were named across its roofs (user 2026-10-25).
  // `placement`, when given (src/canalRecall/labels/labelFade.ts
  // StreetLabelPlacement): names fade in and out and hold their place for a
  // moment instead of snapping (user 2026-10-30, #122), and each name follows
  // its street's direction on screen, which in a pitched camera is not the
  // world angle less the camera's rotation. A withheld name never fades: it
  // is dropped at once.
  drawLabels(ctx, camera, isLabelled, hiddenName = '', player = null, candidatesFor = null, shownText = null, hiddenBy = null, placement = null) {
    const z = camera.zoom || 1;
    const fontSize = Math.max(8, Math.round(9 * z));
    ctx.font = `bold ${fontSize}px Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Only draw labels visible in the viewport (expand bounds for zoom-out)
    const halfW = (CANVAS_W / 2 + 150) / z;
    const halfH = (CANVAS_H / 2 + 150) / z;

    // Road name labels — with screen-space overlap + same-name proximity rejection
    const drawnRects = []; // [{x, y, w, h, text}] in screen space
    this.lastDrawnLabels = drawnRects;

    // Cheap world-space cull before the knowledge test: the test ran for every
    // label in the city each frame (~15% of a throttled phone frame). A
    // pitched camera sees much further up-screen, hence the wider reach.
    const reach = Math.hypot(halfW, halfH) * (camera.projector ? 4 : 1.2);
    const cx = camera.x, cy = camera.y;

    const fade = placement ? placement.fade : null;
    if (fade) fade.begin(performance.now());
    const allowed = (lbl) => !(isLabelled && !isLabelled(lbl.text, lbl.x, lbl.y)) && !(hiddenName && lbl.text === hiddenName);
    // Every name painted this frame with its strength, held and fading ones included (for the e2e).
    const painted = [];
    this.lastPaintedLabels = painted;
    const draw = (lbl, screenX, screenY, printed, textAngle, alpha) => {
      painted.push({ text: lbl.text, wx: lbl.x, wy: lbl.y, alpha });
      ctx.save();
      if (alpha < 1) ctx.globalAlpha = alpha;
      ctx.translate(screenX, screenY);
      ctx.rotate(textAngle);
      // Match the basemap rather than laying black UI capsules over roads.
      // A quiet paper halo remains readable above route geometry and roofs.
      ctx.strokeStyle = 'rgba(250,249,244,.92)';
      ctx.lineWidth = 4;
      ctx.lineJoin = 'round';
      ctx.strokeText(printed, 0, 0);
      ctx.fillStyle = 'rgba(38,56,59,.78)';
      ctx.fillText(printed, 0, 0);
      ctx.restore();
    };
    // Upright whichever way the camera faces: a heading-up or chase camera
    // turned the text upside down on half the streets.
    const angleOf = (lbl) => {
      if (placement) return placement.place(camera, lbl);
      let textAngle = lbl.angle - (camera.rotation || 0);
      textAngle = Math.atan2(Math.sin(textAngle), Math.cos(textAngle));
      if (textAngle > Math.PI / 2) textAngle -= Math.PI;
      else if (textAngle < -Math.PI / 2) textAngle += Math.PI;
      return { angle: textAngle, scale: z };
    };

    const found = candidatesFor ? candidatesFor(this.labels, cx, cy, reach) : this.labels;
    // Names on screen last frame claim their place first: a neighbour cannot take it on a one-frame jitter.
    const labels = fade && found ? fade.order(found) : found;
    if (labels && labels.length > 0) {
      for (const lbl of labels) {
        if (Math.abs(lbl.x - cx) > reach || Math.abs(lbl.y - cy) > reach) continue;
        if (!allowed(lbl)) { if (fade) fade.drop(lbl); continue; }
        const screen = camera.worldToScreen(lbl.x, lbl.y);
        const screenX = screen.x;
        const screenY = screen.y;
        // Behind the eye (first person) the projection mirrors into the view: not a name to draw (feedback 6297869b).
        if (screen.offView && !offViewPinsOn()) { if (fade) fade.drop(lbl); continue; }
        if (screenX < -150 || screenX > CANVAS_W + 150 || screenY < -150 || screenY > CANVAS_H + 150) continue;
        const printed = shownText ? shownText(lbl.text) : lbl.text;
        const tw = ctx.measureText(printed).width;
        const pad = 5;
        const rectW = tw + pad * 2 + 10; // margin
        const rectH = fontSize + 10;
        let shown = true, noHold = false;
        if (player && Math.hypot(lbl.x - player.x, lbl.y - player.y) * z < 145) shown = false;

        // Check overlap with any drawn label AND same-name proximity
        const minNameDist = 520; // one readable label per nearby connected run
        if (shown) for (const r of drawnRects) {
          const dx = Math.abs(screenX - r.x), dy = Math.abs(screenY - r.y);
          // Axis-aligned overlap
          if (dx < (rectW + r.w) / 2 && dy < (rectH + r.h) / 2) { shown = false; break; }
          // Same road name too close
          if (r.text === lbl.text && dx * dx + dy * dy < minNameDist * minNameDist) { shown = false; break; }
        }
        // Lost its place and not on screen before: nothing to draw, nothing to fade.
        if (!shown && (!fade || fade.alpha(lbl) <= 0)) continue;
        const at = angleOf(lbl);
        // Pitched views: a name standing on end along a receding street is not drawn (labels/labelSteep.ts,
        // feedback 7a59211a / f0231957); it fades out like a name that lost its room.
        if (shown && placement && placement.steep && placement.steep(at.angle)) { shown = false; noHold = true; }
        // After the cheap screen tests: only a label that would otherwise draw pays for a sightline.
        // The text's two ends are tested as well as its middle: a name whose
        // end runs across a facade in front is hidden too (#122, Oosterdok).
        if (shown && hiddenBy) {
          // Most of the text, not its last letters: a tail over a facade corner is tolerable, a lost name is not.
          const half = 0.7 * tw / 2 / Math.max(1e-3, at.scale);
          const c = Math.cos(lbl.angle) * half, s = Math.sin(lbl.angle) * half;
          if (hiddenBy(lbl, [{ x: lbl.x - c, y: lbl.y - s }, { x: lbl.x + c, y: lbl.y + s }])) { shown = false; noHold = true; }
        }
        if (!fade) {
          if (!shown) continue;
          drawnRects.push({ x: screenX, y: screenY, w: rectW, h: rectH, text: lbl.text, wx: lbl.x, wy: lbl.y, screenAngle: at.angle, alpha: 1 });
          draw(lbl, screenX, screenY, printed, at.angle, 1);
          continue;
        }
        const alpha = fade.want(lbl, shown, { noHold });
        if (alpha <= 0) continue;
        // A held name keeps its room; a fading one gives it up.
        if (shown || fade.placed(lbl)) drawnRects.push({ x: screenX, y: screenY, w: rectW, h: rectH, text: lbl.text, wx: lbl.x, wy: lbl.y, screenAngle: at.angle, alpha });
        draw(lbl, screenX, screenY, printed, at.angle, alpha);
      }
    }
    // Names shown a moment ago and now out of reach or off the candidate list fade out where they are,
    // unless they are withheld now: those go at once.
    if (fade) {
      for (const lbl of fade.leftovers()) {
        if (!allowed(lbl)) { fade.drop(lbl); continue; }
        const alpha = fade.want(lbl, false, { noHold: true });
        if (alpha <= 0) continue;
        const screen = camera.worldToScreen(lbl.x, lbl.y);
        if (screen.offView && !offViewPinsOn()) { fade.drop(lbl); continue; }
        draw(lbl, screen.x, screen.y, shownText ? shownText(lbl.text) : lbl.text, angleOf(lbl).angle, alpha);
      }
    }

    // Free Ride has no start or finish to tag (game/freeRideRuntime.ts).
    // Gone once the rider is ~50 m on or the first question is up (startTagGone, vehicleScreenBox.ts, d18eca).
    if (!this.hideStartTag && !this.startTagGone) this._drawScreenLabel(ctx, camera, this.startPoint, 'START');
    else this._lastStartTagBox = null;
  }

  _drawScreenLabel(ctx, camera, point, text) {
    const z = camera.zoom || 1;
    const screen = camera.worldToScreen(point.x, point.y);
    const screenX = screen.x;
    const screenY = screen.y;
    // Behind the camera or past the far plane (projectWorld's offView): the projection is meaningless there.
    if (screen.offView || screenX < -150 || screenX > CANVAS_W + 150 || screenY < -150 || screenY > CANVAS_H + 150) {
      if (text === 'START') this._lastStartTagBox = null;
      return;
    }

    ctx.save();
    const surface = window.CanalRecallUi.hudSurface;
    const shown = text === 'START' ? window.CanalI18n?.t?.('ride.startTag') || 'Start' : text;
    ctx.font = `600 14px ${surface.fontUi}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const info = this.getNearestRoad(point.x, point.y);
    const w = info ? info.width : DEFAULT_ROAD_WIDTH;
    // Background pill
    const tw = ctx.measureText(shown).width;
    const pw = tw + 22, ph = 30;
    // The presentation moves the START tag above the vehicle when they would overlap (vehicleScreenBox.ts).
    const defaultY = screenY - (w + 20) * z;
    const labelY = text === 'START' && typeof this.placeStartTag === 'function'
      ? this.placeStartTag(screenX, defaultY, { width: pw, height: ph })
      : defaultY;
    this._lastStartTagBox = text === 'START' ? { left: screenX - pw / 2, top: labelY - ph / 2, right: screenX + pw / 2, bottom: labelY + ph / 2 } : this._lastStartTagBox;
    // The same paper tag as game/mapMarker.ts.
    ctx.shadowColor = surface.shadow;
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 2;
    ctx.fillStyle = surface.cardSolid;
    roundRect(ctx, screenX - pw / 2, labelY - ph / 2, pw, ph, 6);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = surface.ink;
    ctx.fillText(shown, screenX, labelY + 0.5);
    ctx.restore();
  }

  _drawCheckered(tc, point, color) {
    const info = this.getNearestRoad(point.x, point.y);
    if (!info) return;
    const w = info.width || DEFAULT_ROAD_WIDTH;
    tc.save();
    tc.translate(point.x, point.y);
    tc.rotate(info.angle + Math.PI / 2);
    const sz = 12;
    for (let row = -Math.floor(w / sz); row <= Math.floor(w / sz); row++) {
      for (let col = -2; col <= 2; col++) {
        tc.fillStyle = (row + col) % 2 === 0 ? color : '#222';
        tc.fillRect(col * sz, row * sz, sz, sz);
      }
    }
    tc.restore();
  }

}
