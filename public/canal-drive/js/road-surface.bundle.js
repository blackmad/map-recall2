"use strict";
var CanalRecallRoadSurface = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // src/canalRecall/routing/roadSurface.ts
  var roadSurface_exports = {};
  __export(roadSurface_exports, {
    ALIGNMENT_DISTANCE_SLACK: () => ALIGNMENT_DISTANCE_SLACK,
    ALIGNMENT_WIDTH_SLACK: () => ALIGNMENT_WIDTH_SLACK,
    ALLEYS_EXTRACT: () => ALLEYS_EXTRACT,
    BGT_PLAZAS_EXTRACT: () => BGT_PLAZAS_EXTRACT,
    CARRY_LINK_COST_SCALE: () => CARRY_LINK_COST_SCALE,
    CORNER_FILLET_RADIUS: () => CORNER_FILLET_RADIUS,
    CURB_INNER_MARGIN: () => CURB_INNER_MARGIN,
    CURB_OUTER_MARGIN: () => CURB_OUTER_MARGIN,
    FOLLOW_REACH_PX: () => FOLLOW_REACH_PX,
    GUARD_CROSS_ANGLE: () => GUARD_CROSS_ANGLE,
    NAME_MERGE_SIZE: () => NAME_MERGE_SIZE,
    NAME_WIDTH_SLACK: () => NAME_WIDTH_SLACK,
    PARK_PATHS_DEFAULT: () => PARK_PATHS_DEFAULT,
    PARK_PATHS_EXTRACT: () => PARK_PATHS_EXTRACT,
    RED_PATHS_EXTRACT: () => RED_PATHS_EXTRACT,
    ROAD_GRID_CELL: () => ROAD_GRID_CELL,
    RoadQueryScratch: () => RoadQueryScratch,
    WALK_BIKE_NOTICE: () => WALK_BIKE_NOTICE,
    WALK_BRIDGES_EXTRACT: () => WALK_BRIDGES_EXTRACT,
    WALK_LINK_COST_SCALE: () => WALK_LINK_COST_SCALE,
    WALK_SPEED_FRACTION: () => WALK_SPEED_FRACTION,
    alleyWays: () => alleyWays,
    alleysEnabled: () => alleysEnabled,
    bgtPlazasDefault: () => bgtPlazasDefault,
    bgtPlazasEnabled: () => bgtPlazasEnabled,
    buildPlazaIndex: () => buildPlazaIndex,
    buildRoadSpatialIndex: () => buildRoadSpatialIndex,
    buildRoadSpatialIndexAsync: () => buildRoadSpatialIndexAsync,
    capToWalkingPace: () => capToWalkingPace,
    classifySurface: () => classifySurface,
    connectedNamedSegments: () => connectedNamedSegments,
    contactsAt: () => contactsAt,
    contactsInto: () => contactsInto,
    contactsWithin: () => contactsWithin,
    copyContact: () => copyContact,
    filletedExcess: () => filletedExcess,
    headingDifference: () => headingDifference,
    initialWalkState: () => initialWalkState,
    nearbyContacts: () => nearbyContacts,
    parkPathWays: () => parkPathWays,
    parkPathsEnabled: () => parkPathsEnabled,
    pickGuardContact: () => pickGuardContact,
    pickNearestRoadContactForName: () => pickNearestRoadContactForName,
    pickRoadContact: () => pickRoadContact,
    pickRoadContactPreferName: () => pickRoadContactPreferName,
    plazaAt: () => plazaAt,
    plazaGuardContact: () => plazaGuardContact,
    plazaSurface: () => plazaSurface,
    redPathWays: () => redPathWays,
    redPathsEnabled: () => redPathsEnabled,
    roadNameAt: () => roadNameAt,
    roadQueryMemoOn: () => roadQueryMemoOn,
    roadsNear: () => roadsNear,
    roadsNearInto: () => roadsNearInto,
    updateWalkState: () => updateWalkState,
    walkBridgesEnabled: () => walkBridgesEnabled,
    walkKindOf: () => walkKindOf,
    walkLinkCostScale: () => walkLinkCostScale,
    walkLinkUnderfoot: () => walkLinkUnderfoot,
    walkLinkWays: () => walkLinkWays,
    walkNoticeKey: () => walkNoticeKey,
    walkSpeedCap: () => walkSpeedCap
  });

  // src/canalRecall/hypot2.ts
  function hypot2(x, y) {
    const ax = Math.abs(x), ay = Math.abs(y);
    if (ax === Infinity) return ax;
    if (ay === Infinity) return ay;
    if (ax !== ax) return ax;
    if (ay !== ay) return ay;
    const max = ax > ay ? ax : ay;
    if (max === 0) return max;
    const n0 = ax / max, n1 = ay / max;
    return Math.sqrt(n0 * n0 + n1 * n1) * max;
  }

  // src/canalRecall/buildScheduling.ts
  async function finishBatchedBuild(stages, scheduling = {}) {
    const yieldToBrowser = scheduling.yieldToBrowser ?? (() => new Promise((resolve) => setTimeout(resolve, 0)));
    while (true) {
      const started = performance.now();
      do {
        if (scheduling.cancelled?.()) throw new DOMException("Route loading cancelled", "AbortError");
        const step = stages.next();
        if (step.done) return step.value;
      } while (performance.now() - started < (scheduling.budgetMs ?? 8));
      await yieldToBrowser();
    }
  }

  // src/canalRecall/routing/pavedLinks.ts
  var PAVED_LINKS = [
    {
      // Feedback 3e7f0aa4 (2026-10-25): "I should probably be able to bike to
      // this red path but I'm blocked", by the Odebrug. The cycle bridge Brug 228
      // (OSM way 1168346867) over the Oosterdok inlet lands on a 1 m cycleway
      // stub (1168346869) that meets only the quay sidewalks 1156115657 and
      // 1156115659 and two steps (1156115658) at the end of a low wall
      // (1156115620). The bike stood on the paving between the busway
      // (1071670642) and the quay, 20 m from the stub. The ring follows the
      // busway's south edge, the quay edge (water 376762528), the bridge
      // landing, the lower sidewalk and the wall; it takes in the last 5 m of
      // the wall beside the steps so the passage is wider than the plaza inset.
      name: "Brug 228 landing, Oosterdok",
      path: [
        [52.3773224, 4.9029897],
        [52.3773367, 4.9031317],
        [52.3773674, 4.9032464],
        [52.3774118, 4.9033404],
        [52.3774556, 4.9034031],
        [52.3773879, 4.9035002],
        [52.3773704, 4.9035113],
        [52.3771433, 4.9032929],
        [52.3771233, 4.9032732],
        [52.3770935, 4.9032446],
        [52.3771054, 4.9031961],
        [52.3771467, 4.9032344],
        [52.3771785, 4.9031998],
        [52.3771899, 4.9031675],
        [52.3772026, 4.9031284],
        [52.3772141, 4.9030922],
        [52.3772254, 4.9030516],
        [52.3772364, 4.9030109],
        [52.3773224, 4.9029897]
      ]
    }
  ];

  // src/canalRecall/routing/bgtPlazas.ts
  var ERF_EXCEPTIONS = [
    {
      id: "G0363.c73ba53f3e7a407991ccb79c82622ea5",
      feedback: "637f346b",
      at: [52.38597, 4.8325],
      reason: "ASC / Sportpark SDW forecourt off Heathrowstraat: open paved forecourt and car-park approach (zebra markings, a parked car on the 2025 ortho), no fence; BGT maps it as erf of the club pand. The south-west corner, which lies on the club building roof terrace on the ortho, is cut out",
      exclude: [52.3857, 4.831, 52.38594, 4.83222]
    },
    {
      id: "G0363.9ad22f404d4b4199b03dc4ee80208d45",
      feedback: "4f47f105",
      at: [52.38745, 4.83346],
      reason: "Radarweg office forecourt off Barajasweg: paved access apron with a zebra crossing joining the car park; the INNER courtyard (separate erf polygons, gravel and planting) stays blocked"
    }
  ];
  var ERF_EXCEPTION_IDS = new Set(ERF_EXCEPTIONS.map((e) => e.id));
  var BGT_PAVED_FYSIEK = ["open verharding", "gesloten verharding"];
  var BGT_SQUARE_FYSIEK = [...BGT_PAVED_FYSIEK, "half verhard"];
  var BGT_PLAZA_MIN_AREA_M2 = 40;
  var BGT_PLAZAS_FLAG = "bgtPlazas";
  var BGT_PLAZAS_DEFAULT = false;
  var BGT_PLAZAS_DEFAULT_DESKTOP = true;
  var BGT_PLAZAS_DEFAULT_TOUCH = false;
  function bgtPlazasDefault(touch) {
    return touch ? BGT_PLAZAS_DEFAULT_TOUCH : BGT_PLAZAS_DEFAULT_DESKTOP;
  }
  var BGT_PLAZAS_EXTRACT = "bgt-plazas-v1.json";
  function bgtPlazasEnabled(search, fallback = BGT_PLAZAS_DEFAULT) {
    const match = new RegExp(`[?&]${BGT_PLAZAS_FLAG}=([^&#]*)`).exec(search || "");
    if (!match) return fallback;
    const value = match[1].toLowerCase();
    if (value === "1" || value === "true" || value === "on") return true;
    if (value === "0" || value === "false" || value === "off") return false;
    return fallback;
  }

  // src/canalRecall/routing/pedestrianAreas.ts
  var PLAZA_GRID_METRES = 100;
  var PLAZA_EDGE_INSET_METRES = 1.5;
  var PLAZA_MIN_AREA_M2 = 250;
  var GREEN_SQUARE_NAME = /(plantsoen|kerkhof|monument|hof)$/i;
  var GREEN_SQUARES = /* @__PURE__ */ new Set(["Frederiksplein", "Museum Square", "Museumplein", "Cantaplein"]);
  var isClosedRing = (path) => path.length > 3 && path[0][0] === path[path.length - 1][0] && path[0][1] === path[path.length - 1][1];
  function ringAreaSquareMetres(path) {
    const lat0 = path[0][0] * Math.PI / 180;
    const ky = 111320;
    const kx = 111320 * Math.cos(lat0);
    let twice = 0;
    for (let i = 0, j = path.length - 1; i < path.length; j = i++) {
      twice += path[j][1] * kx * path[i][0] * ky - path[i][1] * kx * path[j][0] * ky;
    }
    return Math.abs(twice / 2);
  }
  function isRideablePlaza(feature, path) {
    if (feature.source === "bgt") return isClosedRing(path) && ringAreaSquareMetres(path) >= BGT_PLAZA_MIN_AREA_M2;
    const name = (feature.name || "").trim();
    if (GREEN_SQUARES.has(name) || GREEN_SQUARE_NAME.test(name)) return false;
    return isClosedRing(path) && ringAreaSquareMetres(path) >= PLAZA_MIN_AREA_M2;
  }
  function buildPlazaIndex(features, project, worldUnitsPerMetre, links = PAVED_LINKS) {
    const plazas = [];
    for (const feature of [...features || [], ...links]) {
      const polygons = feature.polygons || (feature.paths || (feature.path ? [feature.path] : [])).map((path) => [path]);
      for (const [path, ...holePaths] of polygons) {
        if (!path || !isRideablePlaza(feature, path)) continue;
        const ring = path.map(([lat, lon]) => project(lat, lon));
        const holes = holePaths.map((hole) => hole.map(([lat, lon]) => project(lat, lon)));
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        for (const p of ring) {
          if (p.x < minX) minX = p.x;
          if (p.y < minY) minY = p.y;
          if (p.x > maxX) maxX = p.x;
          if (p.y > maxY) maxY = p.y;
        }
        plazas.push({ name: feature.name || "", ring, holes, minX, minY, maxX, maxY });
      }
    }
    const cellSize = PLAZA_GRID_METRES * worldUnitsPerMetre;
    const grid = /* @__PURE__ */ new Map();
    for (const plaza of plazas) {
      for (let gx = Math.floor(plaza.minX / cellSize); gx <= Math.floor(plaza.maxX / cellSize); gx++) {
        for (let gy = Math.floor(plaza.minY / cellSize); gy <= Math.floor(plaza.maxY / cellSize); gy++) {
          const key = `${gx},${gy}`;
          const list = grid.get(key);
          if (list) list.push(plaza);
          else grid.set(key, [plaza]);
        }
      }
    }
    return { plazas, inset: PLAZA_EDGE_INSET_METRES * worldUnitsPerMetre, grid, cellSize };
  }
  function insideRing(ring, x, y) {
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const a = ring[i], b = ring[j];
      if (a.y > y !== b.y > y && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) inside = !inside;
    }
    return inside;
  }
  function edgeDistance(ring, x, y) {
    let best = Infinity;
    for (let i = 0; i < ring.length - 1; i++) {
      const a = ring[i], b = ring[i + 1];
      const dx = b.x - a.x, dy = b.y - a.y;
      const len2 = dx * dx + dy * dy;
      const t = len2 ? Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / len2)) : 0;
      const d = Math.hypot(x - (a.x + t * dx), y - (a.y + t * dy));
      if (d < best) best = d;
    }
    return best;
  }
  function plazaAt(index, x, y) {
    if (!index) return null;
    const candidates = index.grid && index.cellSize ? index.grid.get(`${Math.floor(x / index.cellSize)},${Math.floor(y / index.cellSize)}`) ?? [] : index.plazas;
    for (const plaza of candidates) {
      if (x < plaza.minX || x > plaza.maxX || y < plaza.minY || y > plaza.maxY) continue;
      if (!insideRing(plaza.ring, x, y) || edgeDistance(plaza.ring, x, y) < index.inset) continue;
      if (plaza.holes.some((hole) => insideRing(hole, x, y) || edgeDistance(hole, x, y) < index.inset)) continue;
      return plaza;
    }
    return null;
  }
  function plazaSurface(surface, index, x, y) {
    if (surface === "asphalt") return surface;
    return plazaAt(index, x, y) ? "asphalt" : surface;
  }
  function plazaGuardContact(contact, index, x, y) {
    if (!contact || contact.dist <= contact.width) return contact;
    return plazaAt(index, x, y) ? { ...contact, dist: 0 } : contact;
  }

  // src/canalRecall/routing/walkBridges.ts
  var WALK_BRIDGES_EXTRACT = "walk-bridges-v1.json";
  var WALK_BRIDGES_FLAG = "walkBridges";
  function walkBridgesEnabled(search) {
    const match = new RegExp(`[?&]${WALK_BRIDGES_FLAG}=([^&#]*)`).exec(search || "");
    if (!match) return true;
    return !["0", "false", "off"].includes(match[1].toLowerCase());
  }
  var WALK_LINK_COST_SCALE = 3;
  var CARRY_LINK_COST_SCALE = 6;
  var WALK_TAG = { bridge: "yes", carry: "carry", park: "park" };
  function walkKindOf(value) {
    if (value === "yes" || value === true) return "bridge";
    if (value === "carry") return "carry";
    if (value === "park") return "park";
    return null;
  }
  function walkLinkCostScale(segment) {
    if (!segment.walkBike) return 1;
    return segment.walkKind === "carry" || segment.walkKind === "park" ? CARRY_LINK_COST_SCALE : WALK_LINK_COST_SCALE;
  }
  var WALK_SPEED_FRACTION = 0.08;
  function walkSpeedCap(maxSpeed) {
    return Math.max(0, maxSpeed) * WALK_SPEED_FRACTION;
  }
  var WALK_LINK_HIGHWAY = "footway";
  function walkPathKind(link, pathIndex) {
    if (pathIndex > 0 && link.kind === "park") return "park";
    return pathIndex === 0 && link.carry ? "carry" : "bridge";
  }
  function walkLinkWays(extract) {
    const ways = [];
    for (const link of extract?.links ?? []) {
      link.paths.forEach((path, index) => {
        if (!path || path.length < 2) return;
        ways.push({
          id: `${link.id}:${index}`,
          nodes: path.map(([lat, lon]) => ({ lat, lon })),
          tags: { name: "", highway: WALK_LINK_HIGHWAY, walkBike: WALK_TAG[walkPathKind(link, index)] },
          highway: WALK_LINK_HIGHWAY
        });
      });
    }
    return ways;
  }
  var WALK_BIKE_NOTICE = "Footbridge: walk your bike";
  function walkNoticeKey(kind) {
    if (kind === "carry") return "ride.carryBike";
    if (kind === "park") return "ride.walkBikePark";
    return "ride.walkBike";
  }
  function initialWalkState() {
    return { on: false, offFrames: 0 };
  }
  function updateWalkState(state, onWalkLink, releaseFrames = 6) {
    if (onWalkLink) {
      state.on = true;
      state.offFrames = 0;
      return true;
    }
    if (state.on && ++state.offFrames < releaseFrames) return true;
    state.on = false;
    state.offFrames = 0;
    return false;
  }
  function capToWalkingPace(vehicle, cap) {
    if (Math.abs(vehicle.speed) <= cap) return false;
    const scale = cap / Math.abs(vehicle.speed);
    vehicle.speed = Math.sign(vehicle.speed) * cap;
    vehicle.vx *= scale;
    vehicle.vy *= scale;
    return true;
  }
  function walkLinkUnderfoot(contacts, segments) {
    let walk = false;
    for (const contact of contacts) {
      if (contact.dist > contact.width) continue;
      if (segments[contact.segIdx]?.walkBike) walk = true;
      else return false;
    }
    return walk;
  }

  // src/canalRecall/routing/parkPaths.ts
  var PARK_PATHS_EXTRACT = "park-paths-v1.json";
  var PARK_PATHS_FLAG = "parkPaths";
  var PARK_PATHS_DEFAULT = true;
  function parkPathsEnabled(search, fallback = PARK_PATHS_DEFAULT) {
    const match = new RegExp(`[?&]${PARK_PATHS_FLAG}=([^&#]*)`).exec(search || "");
    if (!match) return fallback;
    const v = match[1].toLowerCase();
    if (["1", "true", "on"].includes(v)) return true;
    if (["0", "false", "off"].includes(v)) return false;
    return fallback;
  }
  var PARK_PATH_HIGHWAY = "footway";
  function parkPathWays(extract) {
    const ways = [];
    for (const way of extract?.ways ?? []) {
      if (!way.path || way.path.length < 2) continue;
      ways.push({
        id: `${way.id}:0`,
        nodes: way.path.map(([lat, lon]) => ({ lat, lon })),
        tags: { name: "", highway: PARK_PATH_HIGHWAY, parkPath: "yes" },
        highway: PARK_PATH_HIGHWAY
      });
    }
    return ways;
  }

  // src/canalRecall/routing/alleys.ts
  var ALLEYS_EXTRACT = "alleys-v1.json";
  var ALLEY_HIGHWAY = "footway";
  function alleysEnabled(search) {
    return !/[?&]alleys=(0|false|off)\b/i.test(search || "");
  }
  function alleyWays(extract) {
    return (extract?.ways ?? []).filter((way) => way.path?.length >= 2).map((way) => ({
      id: `${way.id}:0`,
      nodes: way.path.map(([lat, lon]) => ({ lat, lon })),
      tags: { name: way.name, highway: ALLEY_HIGHWAY, ...way.bicycle ? { bicycle: way.bicycle, bicycleRestricted: "yes" } : {} },
      highway: ALLEY_HIGHWAY
    }));
  }

  // src/canalRecall/routing/redPaths.ts
  var RED_PATHS_EXTRACT = "red-paths-v1.json";
  var redPathsEnabled = (search) => !/[?&]redPaths=(0|false|off)\b/i.test(search || "");
  var redPathWays = (extract) => parkPathWays(extract).map((w) => ({ ...w, tags: { ...w.tags, highway: "cycleway" }, highway: "cycleway" }));

  // src/canalRecall/routing/roadSurface.ts
  var ROAD_GRID_CELL = 100;
  var CURB_INNER_MARGIN = 6;
  var CURB_OUTER_MARGIN = 2;
  var NAME_MERGE_SIZE = 18;
  var CELL_LIMIT = 2 ** 25;
  var cellKey = (gx, gy) => Math.abs(gx) < CELL_LIMIT && Math.abs(gy) < CELL_LIMIT ? (gx + CELL_LIMIT) * 2 ** 26 + (gy + CELL_LIMIT) : `${gx},${gy}`;
  function closestPointOnSpan(px, py, a, b) {
    const abx = b.x - a.x;
    const aby = b.y - a.y;
    const lengthSquared = abx * abx + aby * aby;
    if (lengthSquared === 0) return { x: a.x, y: a.y, dist: Math.hypot(px - a.x, py - a.y) };
    const t = Math.max(0, Math.min(1, ((px - a.x) * abx + (py - a.y) * aby) / lengthSquared));
    const cx = a.x + abx * t;
    const cy = a.y + aby * t;
    return { x: cx, y: cy, dist: Math.hypot(px - cx, py - cy) };
  }
  function* roadSurfaceStages(segments, cellSize = ROAD_GRID_CELL, connectors = []) {
    let pairKeys = new Float64Array(1 << 16), pairIds = new Int32Array(1 << 16), pairs = 0;
    const stringBuckets = /* @__PURE__ */ new Map();
    const spanSegList = [], spanPtList = [];
    const add = (a, b, segIdx, ptCode, width) => {
      const id = spanSegList.length;
      spanSegList.push(segIdx);
      spanPtList.push(ptCode);
      const pad = width + 10;
      const gx0 = Math.floor((Math.min(a.x, b.x) - pad) / cellSize);
      const gx1 = Math.floor((Math.max(a.x, b.x) + pad) / cellSize);
      const gy0 = Math.floor((Math.min(a.y, b.y) - pad) / cellSize);
      const gy1 = Math.floor((Math.max(a.y, b.y) + pad) / cellSize);
      for (let gx = gx0; gx <= gx1; gx++) {
        for (let gy = gy0; gy <= gy1; gy++) {
          const key = cellKey(gx, gy);
          if (typeof key === "string") {
            const bucket = stringBuckets.get(key);
            if (bucket) bucket.push(id);
            else stringBuckets.set(key, [id]);
            continue;
          }
          if (pairs === pairKeys.length) {
            const k = new Float64Array(pairs * 2);
            k.set(pairKeys);
            pairKeys = k;
            const i = new Int32Array(pairs * 2);
            i.set(pairIds);
            pairIds = i;
          }
          pairKeys[pairs] = key;
          pairIds[pairs] = id;
          pairs++;
        }
      }
    };
    for (let segIdx = 0; segIdx < segments.length; segIdx++) {
      if (segIdx % 32 === 0) yield;
      const segment = segments[segIdx];
      for (let ptIdx = 0; ptIdx < segment.points.length - 1; ptIdx++) {
        add(segment.points[ptIdx], segment.points[ptIdx + 1], segIdx, ptIdx, segment.width);
      }
    }
    for (let i = 0; i < connectors.length; i++) {
      if (i % 64 === 0) yield;
      const connector = connectors[i];
      const segment = segments[connector.segmentIndex];
      if (!segment) continue;
      add(connector.a, connector.b, connector.segmentIndex, -1 - i, segment.width);
    }
    yield;
    const cellOf = /* @__PURE__ */ new Map();
    const counts = [];
    for (let p = 0; p < pairs; p++) {
      const c = cellOf.get(pairKeys[p]);
      if (c === void 0) {
        cellOf.set(pairKeys[p], counts.length);
        counts.push(1);
      } else counts[c]++;
      if ((p & 65535) === 65535) yield;
    }
    const order = Float64Array.from(cellOf.keys()).sort();
    const keys = order, offsets = new Int32Array(keys.length + 1), slot = new Int32Array(counts.length);
    for (let c = 0; c < keys.length; c++) {
      const first = cellOf.get(keys[c]);
      offsets[c + 1] = offsets[c] + counts[first];
      slot[first] = offsets[c];
    }
    yield;
    const ids = new Int32Array(pairs);
    for (let p = 0; p < pairs; p++) {
      ids[slot[cellOf.get(pairKeys[p])]++] = pairIds[p];
      if ((p & 65535) === 65535) yield;
    }
    const stringCells = /* @__PURE__ */ new Map();
    for (const [key, list] of stringBuckets) stringCells.set(key, Int32Array.from(list));
    const widths = new Float64Array(segments.length);
    for (let i = 0; i < segments.length; i++) widths[i] = segments[i].width;
    return {
      cellSize,
      keys,
      offsets,
      ids,
      stringCells,
      spanSeg: Int32Array.from(spanSegList),
      spanPt: Int32Array.from(spanPtList),
      widths,
      segments,
      connectors,
      spanCache: new Array(spanSegList.length)
    };
  }
  function spanOf(index, id) {
    const cached = index.spanCache[id];
    if (cached) return cached;
    const segIdx = index.spanSeg[id], code = index.spanPt[id], width = index.widths[segIdx];
    let span;
    if (code >= 0) {
      const points = index.segments[segIdx].points;
      span = { a: points[code], b: points[code + 1], segIdx, ptIdx: code, width };
    } else {
      const connector = index.connectors.at(-1 - code);
      span = { a: connector.a, b: connector.b, segIdx, ptIdx: -1, width };
    }
    index.spanCache[id] = span;
    return span;
  }
  function cellIndex(keys, key) {
    let lo = 0, hi = keys.length - 1;
    while (lo <= hi) {
      const mid = lo + hi >>> 1, k = keys[mid];
      if (k < key) lo = mid + 1;
      else if (k > key) hi = mid - 1;
      else return mid;
    }
    return -1;
  }
  function buildRoadSpatialIndex(segments, cellSize = ROAD_GRID_CELL, connectors = []) {
    const stages = roadSurfaceStages(segments, cellSize, connectors);
    let step = stages.next();
    while (!step.done) step = stages.next();
    return step.value;
  }
  async function buildRoadSpatialIndexAsync(segments, cellSize = ROAD_GRID_CELL, connectors = [], scheduling = {}) {
    return finishBatchedBuild(roadSurfaceStages(segments, cellSize, connectors), scheduling);
  }
  function roadsNear(index, x, y, ring = 1) {
    const gx = Math.floor(x / index.cellSize);
    const gy = Math.floor(y / index.cellSize);
    const found = [];
    for (let dx = -ring; dx <= ring; dx++) {
      for (let dy = -ring; dy <= ring; dy++) {
        const key = cellKey(gx + dx, gy + dy);
        if (typeof key === "string") {
          const list = index.stringCells.get(key);
          if (list) for (let i = 0; i < list.length; i++) found.push(spanOf(index, list[i]));
          continue;
        }
        const c = cellIndex(index.keys, key);
        if (c < 0) continue;
        for (let i = index.offsets[c], end = index.offsets[c + 1]; i < end; i++) found.push(spanOf(index, index.ids[i]));
      }
    }
    return found;
  }
  function classifySurface(distance, width) {
    if (!Number.isFinite(distance)) return "grass";
    if (distance < width - CURB_INNER_MARGIN) return "asphalt";
    if (distance < width + CURB_OUTER_MARGIN) return "curb";
    return "grass";
  }
  function contactsAt(spans, x, y) {
    const contacts = [];
    for (const span of spans) {
      const hit = closestPointOnSpan(x, y, span.a, span.b);
      const rdx = span.b.x - span.a.x;
      const rdy = span.b.y - span.a.y;
      const length = Math.hypot(rdx, rdy) || 1;
      contacts.push({
        x: hit.x,
        y: hit.y,
        dist: hit.dist,
        angle: Math.atan2(rdy, rdx),
        width: span.width,
        segIdx: span.segIdx,
        ptIdx: span.ptIdx,
        nx: -rdy / length,
        ny: rdx / length,
        length,
        along: Math.hypot(hit.x - span.a.x, hit.y - span.a.y)
      });
    }
    return contacts;
  }
  var RoadQueryScratch = class {
    spans = [];
    spanCount = 0;
    contacts = [];
    contactCount = 0;
    /**
     * The last query's arguments (desktop-perf 2026-11-27): the road guard and the HUD plaque both ask for the contacts
     * around the rider, at the same point, every frame. The same query on the same scratch returns what it already holds.
     * The index is never changed in place (a new network builds a new one), so its identity is the key. `memo = false`
     * (or `?roadMemo=0` through roadQueryMemoOn) recomputes every query.
     */
    memo = roadQueryMemoOn();
    spansFor = { index: null, x: NaN, y: NaN, ring: -1 };
    /** Bumped whenever `spans` is rewritten. */
    spanStamp = 0;
    contactsFor = { stamp: -1, x: NaN, y: NaN };
  };
  function roadQueryMemoOn() {
    const g = globalThis;
    if (typeof g.__canalRecallRoadMemo === "boolean") return g.__canalRecallRoadMemo;
    return !/[?&]roadMemo=(0|false|off)\b/.test(g.location?.search ?? "");
  }
  function roadsNearInto(index, x, y, ring, scratch) {
    const f = scratch.spansFor;
    if (scratch.memo && f.index === index && f.x === x && f.y === y && f.ring === ring) return scratch.spanCount;
    f.index = index;
    f.x = x;
    f.y = y;
    f.ring = ring;
    scratch.spanStamp++;
    const gx = Math.floor(x / index.cellSize);
    const gy = Math.floor(y / index.cellSize);
    const out = scratch.spans;
    let n = 0;
    for (let dx = -ring; dx <= ring; dx++) {
      for (let dy = -ring; dy <= ring; dy++) {
        const key = cellKey(gx + dx, gy + dy);
        if (typeof key === "string") {
          const list = index.stringCells.get(key);
          if (list) for (let i = 0; i < list.length; i++) out[n++] = spanOf(index, list[i]);
          continue;
        }
        const c = cellIndex(index.keys, key);
        if (c < 0) continue;
        for (let i = index.offsets[c], end = index.offsets[c + 1]; i < end; i++) out[n++] = spanOf(index, index.ids[i]);
      }
    }
    scratch.spanCount = n;
    return n;
  }
  function contactsInto(scratch, x, y) {
    const m = scratch.contactsFor;
    if (scratch.memo && m.stamp === scratch.spanStamp && m.x === x && m.y === y) return scratch.contactCount;
    m.stamp = scratch.spanStamp;
    m.x = x;
    m.y = y;
    const n = scratch.spanCount, spans = scratch.spans, out = scratch.contacts;
    for (let i = 0; i < n; i++) {
      const span = spans[i], a = span.a, b = span.b;
      const abx = b.x - a.x, aby = b.y - a.y, lengthSquared = abx * abx + aby * aby;
      let hx, hy, dist;
      if (lengthSquared === 0) {
        hx = a.x;
        hy = a.y;
        dist = hypot2(x - a.x, y - a.y);
      } else {
        const t = Math.max(0, Math.min(1, ((x - a.x) * abx + (y - a.y) * aby) / lengthSquared));
        hx = a.x + abx * t;
        hy = a.y + aby * t;
        dist = hypot2(x - hx, y - hy);
      }
      const rdx = b.x - a.x, rdy = b.y - a.y, length = hypot2(rdx, rdy) || 1;
      let c = out[i];
      if (!c) {
        c = { x: 0, y: 0, dist: 0, angle: 0, width: 0, segIdx: 0, ptIdx: 0, nx: 0, ny: 0, length: 0, along: 0 };
        out[i] = c;
      }
      c.x = hx;
      c.y = hy;
      c.dist = dist;
      c.angle = Math.atan2(rdy, rdx);
      c.width = span.width;
      c.segIdx = span.segIdx;
      c.ptIdx = span.ptIdx;
      c.nx = -rdy / length;
      c.ny = rdx / length;
      c.length = length;
      c.along = hypot2(hx - a.x, hy - a.y);
    }
    scratch.contactCount = n;
    return n;
  }
  function nearbyContacts(index, x, y, ring, scratch) {
    roadsNearInto(index, x, y, ring, scratch);
    return contactsInto(scratch, x, y);
  }
  function copyContact(contact) {
    return contact ? { ...contact } : contact;
  }
  var FOLLOW_REACH_PX = 60;
  function contactsWithin(contacts, count, reach) {
    let nearest = -1;
    for (let i = 0; i < count; i++) if (nearest < 0 || contacts[i].dist < contacts[nearest].dist) nearest = i;
    const out = [];
    for (let i = 0; i < count; i++) if (i === nearest || contacts[i].dist <= contacts[i].width + reach) out.push({ ...contacts[i] });
    return out;
  }
  var ALIGNMENT_DISTANCE_SLACK = 10;
  var ALIGNMENT_WIDTH_SLACK = 12;
  function headingDifference(angle, preferred) {
    const delta = Math.abs(Math.atan2(Math.sin(angle - preferred), Math.cos(angle - preferred)));
    return Math.min(delta, Math.PI - delta);
  }
  function pickRoadContact(contacts, preferredAngle = null, count = contacts.length) {
    let nearest = null;
    for (let i = 0; i < count; i++) {
      const contact = contacts[i];
      if (!nearest || contact.dist < nearest.dist) nearest = contact;
    }
    if (preferredAngle == null || !nearest) return nearest;
    return alignedContact(contacts, count, nearest, preferredAngle, false) ?? nearest;
  }
  function alignedContact(contacts, count, nearest, preferredAngle, containingOnly) {
    let aligned = null;
    for (let i = 0; i < count; i++) {
      const contact = contacts[i];
      if (containingOnly && !(contact.dist <= contact.width)) continue;
      if (!(contact.dist <= nearest.dist + ALIGNMENT_DISTANCE_SLACK && contact.dist <= contact.width + ALIGNMENT_WIDTH_SLACK)) continue;
      if (!aligned) {
        aligned = contact;
        continue;
      }
      const delta = headingDifference(contact.angle, preferredAngle) - headingDifference(aligned.angle, preferredAngle);
      if (delta < 0 || delta === 0 && contact.dist < aligned.dist) aligned = contact;
    }
    return aligned;
  }
  var GUARD_CROSS_ANGLE = Math.PI / 6;
  var CORNER_FILLET_RADIUS = 36;
  function perpendicularContact(contact, x, y) {
    const along = Math.abs((x - contact.x) * contact.ny - (y - contact.y) * contact.nx);
    return along <= 0.2 * contact.dist + 0.5;
  }
  function filletedExcess(contacts, x, y, radius = CORNER_FILLET_RADIUS, count = contacts.length) {
    filletedEdge(contacts, x, y, radius, count);
    return EDGE.excess;
  }
  var EDGE = { excess: 0, outward: false, ox: 0, oy: 0 };
  function inCorner(contact, x, y, radius) {
    const excess = contact.dist - contact.width;
    return excess > 0 && excess <= radius && perpendicularContact(contact, x, y);
  }
  function filletedEdge(contacts, x, y, radius, count) {
    let best = Infinity;
    EDGE.outward = false;
    for (let i = 0; i < count; i++) {
      const contact = contacts[i];
      best = Math.min(best, contact.dist - contact.width);
    }
    if (best <= 0) {
      EDGE.excess = best;
      return;
    }
    for (let i = 0; i < count; i++) {
      const a = contacts[i];
      if (!inCorner(a, x, y, radius)) continue;
      for (let j = i + 1; j < count; j++) {
        const b = contacts[j];
        if (!inCorner(b, x, y, radius)) continue;
        if (headingDifference(a.angle, b.angle) <= GUARD_CROSS_ANGLE) continue;
        const ea = a.dist - a.width, eb = b.dist - b.width;
        const excess = radius - Math.hypot(radius - ea, radius - eb);
        if (excess >= best) continue;
        best = excess;
        const ox = (radius - ea) * (x - a.x) / (a.dist || 1) + (radius - eb) * (x - b.x) / (b.dist || 1);
        const oy = (radius - ea) * (y - a.y) / (a.dist || 1) + (radius - eb) * (y - b.y) / (b.dist || 1);
        const length = Math.hypot(ox, oy) || 1;
        EDGE.outward = true;
        EDGE.ox = ox / length;
        EDGE.oy = oy / length;
      }
    }
    EDGE.excess = best;
  }
  function pickGuardContact(contacts, preferredAngle = null, point = null, count = contacts.length) {
    let nearestIn = null;
    for (let i = 0; i < count; i++) {
      const contact = contacts[i];
      if (contact.dist <= contact.width && (!nearestIn || contact.dist < nearestIn.dist)) nearestIn = contact;
    }
    if (nearestIn) return preferredAngle == null ? nearestIn : alignedContact(contacts, count, nearestIn, preferredAngle, true) ?? nearestIn;
    if (!count) return null;
    const aligned = pickRoadContact(contacts, preferredAngle, count);
    let chosen = aligned;
    for (let i = 0; i < count; i++) {
      const contact = contacts[i];
      if (contact.dist - contact.width < chosen.dist - chosen.width - 0.25) chosen = contact;
    }
    if (point) {
      filletedEdge(contacts, point.x, point.y, CORNER_FILLET_RADIUS, count);
      const excess = EDGE.excess;
      if (excess < chosen.dist - chosen.width) {
        const dist = chosen.width + Math.max(0, excess);
        if (!EDGE.outward || excess <= 0) return { ...chosen, dist };
        return { ...chosen, dist, x: point.x - EDGE.ox * dist, y: point.y - EDGE.oy * dist };
      }
    }
    return chosen;
  }
  function pickRoadContactPreferName(contacts, segmentNameAt, preferredName, preferredAngle = null, maxPreferDist = 90) {
    const named = contacts.filter((contact) => segmentNameAt(contact.segIdx) === preferredName && contact.dist <= maxPreferDist);
    if (named.length) return pickRoadContact(named, preferredAngle);
    return pickRoadContact(contacts, preferredAngle);
  }
  function pickNearestRoadContactForName(contacts, segmentNameAt, name) {
    let nearest = null;
    for (const contact of contacts) {
      if (segmentNameAt(contact.segIdx) !== name) continue;
      if (!nearest || contact.dist < nearest.dist) nearest = contact;
    }
    return nearest;
  }
  var NAME_WIDTH_SLACK = 20;
  function roadNameAt(segments, contact) {
    if (!contact || contact.dist > contact.width + NAME_WIDTH_SLACK) return "";
    return segments[contact.segIdx]?.name || "";
  }
  function connectedNamedSegments(segments, seedIndex, mergeSize = NAME_MERGE_SIZE) {
    const seed = segments[seedIndex];
    if (!seed || !seed.name) return [];
    const endpointCells = (segment) => {
      const points = segment.points || [];
      if (!points.length) return [];
      const key = (point) => `${Math.round(point.x / mergeSize)},${Math.round(point.y / mergeSize)}`;
      return [key(points[0]), key(points[points.length - 1])];
    };
    const buckets = /* @__PURE__ */ new Map();
    for (let index = 0; index < segments.length; index++) {
      if (segments[index].name !== seed.name) continue;
      for (const key of endpointCells(segments[index])) {
        const bucket = buckets.get(key);
        if (bucket) bucket.push(index);
        else buckets.set(key, [index]);
      }
    }
    const connected = [];
    const seen = /* @__PURE__ */ new Set([seedIndex]);
    const queue = [seedIndex];
    while (queue.length) {
      const index = queue.shift();
      connected.push(segments[index]);
      for (const key of endpointCells(segments[index])) {
        const [cx, cy] = key.split(",").map(Number);
        for (let dx = -1; dx <= 1; dx++) {
          for (let dy = -1; dy <= 1; dy++) {
            for (const neighbour of buckets.get(`${cx + dx},${cy + dy}`) || []) {
              if (seen.has(neighbour)) continue;
              seen.add(neighbour);
              queue.push(neighbour);
            }
          }
        }
      }
    }
    return connected;
  }
  return __toCommonJS(roadSurface_exports);
})();
