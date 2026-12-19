"use strict";
var CanalRecallRoadProjection = (() => {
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

  // src/canalRecall/osm/roadProjection.ts
  var roadProjection_exports = {};
  __export(roadProjection_exports, {
    ENDPOINT_SAMPLE_LIMIT: () => ENDPOINT_SAMPLE_LIMIT,
    METRES_PER_DEGREE_LAT: () => METRES_PER_DEGREE_LAT,
    PIXELS_PER_METER: () => PIXELS_PER_METER,
    RoadSnapIndex: () => RoadSnapIndex,
    WORLD_ORIGIN: () => WORLD_ORIGIN,
    buildRoadSegments: () => buildRoadSegments,
    buildRoadSegmentsAsync: () => buildRoadSegmentsAsync,
    centringOffset: () => centringOffset,
    closestPointOnSegment: () => closestPointOnSegment,
    decodeRoadExtract: () => decodeRoadExtract,
    findStartFinish: () => findStartFinish,
    haversineMetres: () => haversineMetres,
    isMotorOnlyHighway: () => isMotorOnlyHighway,
    latToTileY: () => latToTileY,
    lngToTileX: () => lngToTileX,
    loadRoadExtract: () => loadRoadExtract,
    metresPerDegreeLng: () => metresPerDegreeLng,
    motorOnlyNames: () => motorOnlyNames,
    projectToWorld: () => projectToWorld,
    roundaboutRingKeys: () => roundaboutRingKeys,
    roundaboutRingsEnabled: () => roundaboutRingsEnabled,
    segmentBounds: () => segmentBounds,
    simplifyPath: () => simplifyPath,
    snapToRoad: () => snapToRoad,
    tileXToLng: () => tileXToLng,
    tileYToLat: () => tileYToLat
  });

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

  // src/canalRecall/osm/roadSnapIndex.ts
  function* roadSnapStages(segments) {
    const segList = [], ptList = [];
    for (let s = 0; s < segments.length; s++) for (let i = 1; i < segments[s].points.length; i++) {
      segList.push(s);
      ptList.push(i);
      if (segList.length % 4096 === 0) yield;
    }
    const count = segList.length;
    if (!count) return void 0;
    yield;
    const spanSeg = Int32Array.from(segList), spanPt = Int32Array.from(ptList);
    const a = (id) => segments[spanSeg[id]].points[spanPt[id] - 1], b = (id) => segments[spanSeg[id]].points[spanPt[id]];
    const keyX = new Float64Array(count), keyY = new Float64Array(count);
    for (let i = 0; i < count; i++) {
      const p = a(i), q = b(i);
      keyX[i] = p.x + q.x;
      keyY[i] = p.y + q.y;
    }
    const ids = new Int32Array(count);
    for (let i = 0; i < count; i++) ids[i] = i;
    const select = (lo, hi, middle, key) => {
      let left2 = lo, right2 = hi;
      while (left2 < right2) {
        const pivot = key[ids[left2 + right2 >>> 1]];
        let i = left2, j = right2;
        while (i <= j) {
          while (key[ids[i]] < pivot) i++;
          while (key[ids[j]] > pivot) j--;
          if (i <= j) {
            const t = ids[i];
            ids[i] = ids[j];
            ids[j] = t;
            i++;
            j--;
          }
        }
        if (middle <= j) right2 = j;
        else if (middle >= i) left2 = i;
        else break;
      }
    };
    const cap = Math.max(1, 2 * Math.ceil(count / 4));
    const minX = new Float64Array(cap), minY = new Float64Array(cap), maxX = new Float64Array(cap), maxY = new Float64Array(cap);
    const left = new Int32Array(cap), right = new Int32Array(cap);
    let nodes = 0, work = 0;
    function* build(lo, hi) {
      const node = nodes++;
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (let k = lo; k < hi; k++) {
        const p = a(ids[k]), q = b(ids[k]);
        if (p.x < x0) x0 = p.x;
        if (q.x < x0) x0 = q.x;
        if (p.y < y0) y0 = p.y;
        if (q.y < y0) y0 = q.y;
        if (p.x > x1) x1 = p.x;
        if (q.x > x1) x1 = q.x;
        if (p.y > y1) y1 = p.y;
        if (q.y > y1) y1 = q.y;
      }
      minX[node] = x0;
      minY[node] = y0;
      maxX[node] = x1;
      maxY[node] = y1;
      work += hi - lo;
      if (work >= 8192) {
        work = 0;
        yield;
      }
      if (hi - lo <= 8) {
        left[node] = -1 - lo;
        right[node] = hi;
      } else {
        const middle = lo + Math.floor((hi - lo) / 2);
        select(lo, hi - 1, middle, x1 - x0 >= y1 - y0 ? keyX : keyY);
        left[node] = yield* build(lo, middle);
        right[node] = yield* build(middle, hi);
      }
      return node;
    }
    yield* build(0, count);
    return { segments, spanSeg, spanPt, ids, minX: minX.slice(0, nodes), minY: minY.slice(0, nodes), maxX: maxX.slice(0, nodes), maxY: maxY.slice(0, nodes), left: left.slice(0, nodes), right: right.slice(0, nodes) };
  }
  var RoadSnapIndex = class _RoadSnapIndex {
    tree;
    constructor(segments) {
      const stages = roadSnapStages(segments);
      let step = stages.next();
      while (!step.done) step = stages.next();
      this.tree = step.value;
    }
    static async create(segments, scheduling = {}) {
      const index = new _RoadSnapIndex([]);
      index.tree = await finishBatchedBuild(roadSnapStages(segments), scheduling);
      return index;
    }
    nearest(point) {
      const t = this.tree;
      if (!t) return null;
      let best = null, order = Infinity;
      const distanceTo = (node) => Math.hypot(
        Math.max(t.minX[node] - point.x, 0, point.x - t.maxX[node]),
        Math.max(t.minY[node] - point.y, 0, point.y - t.maxY[node])
      );
      const visit = (node) => {
        if (best && distanceTo(node) > best.distance + 1e-8) return;
        const l = t.left[node];
        if (l < 0) {
          for (let k = -1 - l, hi = t.right[node]; k < hi; k++) {
            const id = t.ids[k], points = t.segments[t.spanSeg[id]].points, at = t.spanPt[id];
            const candidate = closestPointOnSegment(point, points[at - 1], points[at]);
            if (!best || candidate.distance < best.distance || candidate.distance === best.distance && id < order) {
              best = candidate;
              order = id;
            }
          }
        } else {
          const r = t.right[node];
          if (distanceTo(l) <= distanceTo(r)) {
            visit(l);
            visit(r);
          } else {
            visit(r);
            visit(l);
          }
        }
      };
      visit(0);
      return best;
    }
  };

  // src/canalRecall/routing/cycleTrack.ts
  var TRACK = /^(track|separate)$/;
  function hasSeparatedCycleTrack(tags) {
    if (TRACK.test(tags.cycleway || "")) return true;
    if (TRACK.test(tags["cycleway:both"] || "")) return true;
    if (TRACK.test(tags["cycleway:left"] || "")) return true;
    if (TRACK.test(tags["cycleway:right"] || "")) return true;
    if (tags["cycleway:both:segregated"] === "yes") return true;
    if (tags["cycleway:left:segregated"] === "yes") return true;
    if (tags["cycleway:right:segregated"] === "yes") return true;
    return false;
  }

  // src/canalRecall/routing/bikeAccess.ts
  var MOTOR_ONLY_HIGHWAYS = /* @__PURE__ */ new Set(["motorway", "motorway_link", "trunk", "trunk_link"]);
  function isMotorOnlyHighway(highway) {
    return MOTOR_ONLY_HIGHWAYS.has(highway || "");
  }
  var BICYCLE_DENIED = /* @__PURE__ */ new Set(["no", "dismount", "private", "customers"]);
  function isBicycleRestricted(tags) {
    return BICYCLE_DENIED.has(tags.bicycle || "") || tags.bicycleRestricted === "yes";
  }
  function motorOnlyNames(features, share = 0.5) {
    const motor = /* @__PURE__ */ new Map(), total = /* @__PURE__ */ new Map();
    for (const feature of features) {
      if (!feature.name) continue;
      let length = 0;
      for (const path of feature.paths ?? (feature.path ? [feature.path] : [])) {
        for (let i = 1; i < path.length; i++) {
          const dLat = path[i][0] - path[i - 1][0];
          const dLon = (path[i][1] - path[i - 1][1]) * Math.cos(path[i][0] * Math.PI / 180);
          length += Math.hypot(dLat, dLon);
        }
      }
      total.set(feature.name, (total.get(feature.name) ?? 0) + length);
      if (isMotorOnlyHighway(feature.highway)) motor.set(feature.name, (motor.get(feature.name) ?? 0) + length);
    }
    const names = /* @__PURE__ */ new Set();
    for (const [name, length] of motor) if (length > share * (total.get(name) ?? 0)) names.add(name);
    return names;
  }

  // src/canalRecall/routing/walkBridges.ts
  function walkKindOf(value) {
    if (value === "yes" || value === true) return "bridge";
    if (value === "carry") return "carry";
    if (value === "park") return "park";
    return null;
  }

  // src/canalRecall/routing/roadExtract.ts
  var ROAD_EXTRACT_MAGIC = "CRRX";
  var ROAD_EXTRACT_VERSION = 1;
  var HEADER_BYTES = 88;
  var GRID = 1e6;
  var FLAG_BRIDGE = 1;
  var FLAG_BICYCLE_RESTRICTED = 2;
  var FLAG_PATHS = 4;
  var FLAG_EXACT = 8;
  var FLAG_RAILWAY = 16;
  var FLAG_BICYCLE = 32;
  var FLAG_ONEWAY = 64;
  var KNOWN_FLAGS = 127;
  var ID_PREFIXES = ["routing_", "routing_restricted_"];
  function fail(message) {
    throw new Error(`road extract: ${message}`);
  }
  function readRoadExtractHeader(data) {
    const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
    if (bytes.length < HEADER_BYTES) fail(`${bytes.length} bytes is shorter than the header`);
    for (let i = 0; i < 4; i++) if (bytes[i] !== ROAD_EXTRACT_MAGIC.charCodeAt(i)) fail("bad magic");
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const version = view.getUint16(4, true);
    if (version !== ROAD_EXTRACT_VERSION) fail(`version ${version}, this decoder reads ${ROAD_EXTRACT_VERSION}`);
    if (view.getUint16(6, true) !== 0) fail("reserved header field is not zero");
    const u = (i) => view.getUint32(8 + i * 4, true);
    const header = {
      version,
      byteLength: u(0),
      featureCount: u(1),
      pathCount: u(2),
      pointCount: u(3),
      stringCount: u(4),
      exactCount: u(5),
      stringsOffset: u(6),
      stringsLength: u(7),
      featuresOffset: u(8),
      featuresLength: u(9),
      exactOffset: u(10),
      exactLength: u(11),
      sourceSha256: Array.from(bytes.subarray(56, 88), (b) => b.toString(16).padStart(2, "0")).join("")
    };
    if (header.byteLength !== bytes.length) fail(`header says ${header.byteLength} bytes, buffer has ${bytes.length}`);
    if (header.stringsOffset !== HEADER_BYTES) fail("strings do not follow the header");
    if (header.featuresOffset !== header.stringsOffset + header.stringsLength) fail("features do not follow the strings");
    if (header.exactOffset % 8 || header.exactOffset < header.featuresOffset + header.featuresLength || header.exactOffset - (header.featuresOffset + header.featuresLength) >= 8) fail("exact section is misplaced");
    if (header.exactLength !== header.exactCount * 8) fail("exact length does not match its count");
    if (header.exactOffset + header.exactLength !== bytes.length) fail("leftover bytes after the exact section");
    return header;
  }
  function decodeRoadExtract(data) {
    const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
    const header = readRoadExtractHeader(bytes);
    let pos = 0;
    let end = 0;
    const uvarint = () => {
      let result = 0, scale = 1;
      for (; ; ) {
        if (pos >= end) fail("truncated varint");
        const byte = bytes[pos++];
        result += (byte & 127) * scale;
        if (byte < 128) break;
        scale *= 128;
        if (scale > 2 ** 49) fail("varint too long");
      }
      return result;
    };
    const svarint = () => {
      const z = uvarint();
      return z % 2 ? -(z + 1) / 2 : z / 2;
    };
    const utf8 = new TextDecoder("utf-8", { fatal: true });
    const strings = new Array(header.stringCount);
    pos = header.stringsOffset;
    end = header.stringsOffset + header.stringsLength;
    for (let i = 0; i < header.stringCount; i++) {
      const length = uvarint();
      if (pos + length > end) fail("string runs past its section");
      strings[i] = utf8.decode(bytes.subarray(pos, pos + length));
      pos += length;
    }
    if (pos !== end) fail("leftover bytes in the string section");
    const string = () => {
      const index = uvarint();
      if (index >= strings.length) fail(`string index ${index} out of range`);
      return strings[index];
    };
    const exactView = new DataView(bytes.buffer, bytes.byteOffset + header.exactOffset, header.exactLength);
    let exactIndex = 0;
    const exactValue = () => {
      if (exactIndex >= header.exactCount) fail("exact coordinates exhausted");
      return exactView.getFloat64(8 * exactIndex++, true);
    };
    const features = new Array(header.featureCount);
    pos = header.featuresOffset;
    end = header.featuresOffset + header.featuresLength;
    let lastLat = 0, lastLon = 0;
    let pathCount = 0, pointCount = 0;
    for (let f = 0; f < header.featureCount; f++) {
      const idKind = uvarint();
      let id;
      if (idKind === 2) id = string();
      else if (idKind < ID_PREFIXES.length) id = ID_PREFIXES[idKind] + uvarint();
      else fail(`unknown id kind ${idKind}`);
      const name = string();
      const type = string();
      const cityId = string();
      const highway = string();
      const flags = uvarint();
      if (flags & ~KNOWN_FLAGS) fail(`unknown flags ${flags}`);
      const railway = flags & FLAG_RAILWAY ? string() : void 0;
      const bicycle = flags & FLAG_BICYCLE ? string() : void 0;
      const pathTotal = flags & FLAG_PATHS ? uvarint() : 1;
      const isExact = (flags & FLAG_EXACT) !== 0;
      const paths = new Array(pathTotal);
      let first = null;
      for (let p = 0; p < pathTotal; p++) {
        const count = uvarint();
        if (count > end - pos + header.exactCount) fail("path longer than the file");
        const path = new Array(count);
        for (let i = 0; i < count; i++) {
          if (isExact) {
            path[i] = [exactValue(), exactValue()];
          } else {
            lastLat += svarint();
            lastLon += svarint();
            path[i] = [lastLat / GRID, lastLon / GRID];
          }
          if (!first) first = path[i];
        }
        paths[p] = path;
        pathCount++;
        pointCount += count;
      }
      if (!first) fail(`feature ${id} has no points`);
      const center = isExact ? [exactValue(), exactValue()] : [(Math.round(first[0] * GRID) + svarint()) / GRID, (Math.round(first[1] * GRID) + svarint()) / GRID];
      const feature = { id, name, type, cityId, center, highway, path: paths[0] };
      if (flags & FLAG_PATHS) feature.paths = paths;
      if (flags & FLAG_BRIDGE) feature.bridge = true;
      if (railway !== void 0) feature.railway = railway;
      if (flags & FLAG_BICYCLE_RESTRICTED) feature.bicycleRestricted = true;
      if (bicycle !== void 0) feature.bicycle = bicycle;
      if (flags & FLAG_ONEWAY) feature.oneway = true;
      features[f] = feature;
    }
    if (pos !== end) fail("leftover bytes in the feature section");
    if (exactIndex !== header.exactCount) fail("leftover exact coordinates");
    if (pathCount !== header.pathCount || pointCount !== header.pointCount) fail("path or point count does not match the header");
    return { header, features };
  }
  async function loadRoadExtract(data) {
    const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
    if (bytes.length >= 2 && bytes[0] === 31 && bytes[1] === 139) {
      const inflated = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
      return decodeRoadExtract(inflated);
    }
    return decodeRoadExtract(bytes);
  }

  // src/canalRecall/routing/roundaboutRings.ts
  var ROUNDABOUT_RINGS_FLAG = "roundabouts";
  var MAX_RADIUS_M = 40;
  var MAX_ROUNDNESS = 0.15;
  var MIN_COMPACTNESS = 0.8;
  var MIN_JOINS = 2;
  var JOIN_TOLERANCE_M = 1.5;
  var AREA_HIGHWAYS = /* @__PURE__ */ new Set(["pedestrian", "footway", "path", "steps", "track"]);
  var pathsOf = (street) => street.paths ?? (street.path ? [street.path] : []);
  function isClosedRing(path) {
    if (path.length <= 3) return false;
    const first = path[0], last = path[path.length - 1];
    return first[0] === last[0] && first[1] === last[1];
  }
  function ringShape(path) {
    const ring = path.slice(1);
    const ky = 111320, kx = ky * Math.cos(path[0][0] * Math.PI / 180);
    const lat = ring.reduce((t, q) => t + q[0], 0) / ring.length;
    const lon = ring.reduce((t, q) => t + q[1], 0) / ring.length;
    const radii = ring.map((q) => Math.hypot((q[0] - lat) * ky, (q[1] - lon) * kx));
    const radius = radii.reduce((t, r) => t + r, 0) / radii.length;
    const spread = Math.sqrt(radii.reduce((t, r) => t + (r - radius) ** 2, 0) / radii.length);
    let area = 0, perimeter = 0;
    for (let i = 1; i < path.length; i++) {
      const ax = path[i - 1][1] * kx, ay = path[i - 1][0] * ky, bx = path[i][1] * kx, by = path[i][0] * ky;
      area += (ax - bx) * (ay + by) / 2;
      perimeter += Math.hypot(bx - ax, by - ay);
    }
    const compactness = perimeter > 0 ? 4 * Math.PI * Math.abs(area) / perimeter ** 2 : 0;
    return { radius, roundness: radius > 0 ? spread / radius : Infinity, compactness, lat, lon };
  }
  function looksLikeRoundabout(street, path) {
    if (street.bridge) return false;
    if (AREA_HIGHWAYS.has(street.highway || "")) return false;
    if (!isClosedRing(path)) return false;
    const { radius, roundness, compactness } = ringShape(path);
    return radius > 2 && radius <= MAX_RADIUS_M && roundness <= MAX_ROUNDNESS && compactness >= MIN_COMPACTNESS;
  }
  function roundaboutRingKeys(features, skip = () => false) {
    const candidates = [];
    features.forEach((street, f) => {
      if (skip(f)) return;
      pathsOf(street).forEach((path, p) => {
        if (path && looksLikeRoundabout(street, path)) candidates.push({ key: `${f}:${p}`, feature: f, path });
      });
    });
    const kept = /* @__PURE__ */ new Set();
    if (!candidates.length) return kept;
    const cell = (lat, lon) => `${Math.floor(lat * 1e4)},${Math.floor(lon * 1e4)}`;
    const ends = /* @__PURE__ */ new Map();
    features.forEach((street, f) => {
      if (skip(f)) return;
      pathsOf(street).forEach((path, p) => {
        if (!path || path.length < 2 || isClosedRing(path)) return;
        for (const q of [path[0], path[path.length - 1]]) {
          const k = cell(q[0], q[1]);
          if (!ends.has(k)) ends.set(k, []);
          ends.get(k).push({ lat: q[0], lon: q[1], id: `${f}:${p}` });
        }
      });
    });
    for (const candidate of candidates) {
      const ky = 111320, kx = ky * Math.cos(candidate.path[0][0] * Math.PI / 180);
      const joined = /* @__PURE__ */ new Set();
      for (const [lat, lon] of candidate.path) {
        const la = Math.floor(lat * 1e4), lo = Math.floor(lon * 1e4);
        for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
          for (const end of ends.get(`${la + i},${lo + j}`) ?? []) {
            if (Math.hypot((end.lat - lat) * ky, (end.lon - lon) * kx) <= JOIN_TOLERANCE_M) joined.add(end.id);
          }
        }
      }
      if (joined.size >= MIN_JOINS) kept.add(candidate.key);
    }
    return kept;
  }
  function roundaboutRingsEnabled(search) {
    const value = new URLSearchParams(search || "").get(ROUNDABOUT_RINGS_FLAG);
    return value !== "0" && value !== "false" && value !== "off";
  }

  // src/canalRecall/osm/roadProjection.ts
  var PIXELS_PER_METER = 3;
  var METRES_PER_DEGREE_LAT = 111320;
  var WORLD_ORIGIN = { x: 1300, y: 1e3 };
  function metresPerDegreeLng(latitude) {
    return METRES_PER_DEGREE_LAT * Math.cos(latitude * Math.PI / 180);
  }
  function projectToWorld(point, centre) {
    return {
      x: (point.lon - centre.lon) * metresPerDegreeLng(centre.lat) * PIXELS_PER_METER,
      y: -(point.lat - centre.lat) * METRES_PER_DEGREE_LAT * PIXELS_PER_METER
    };
  }
  function closestPointOnSegment(point, a, b) {
    const abx = b.x - a.x;
    const aby = b.y - a.y;
    const lengthSquared = abx * abx + aby * aby;
    if (lengthSquared === 0) {
      return { x: a.x, y: a.y, distance: Math.hypot(point.x - a.x, point.y - a.y) };
    }
    const t = Math.max(0, Math.min(
      1,
      ((point.x - a.x) * abx + (point.y - a.y) * aby) / lengthSquared
    ));
    const x = a.x + abx * t;
    const y = a.y + aby * t;
    return { x, y, distance: Math.hypot(point.x - x, point.y - y) };
  }
  function simplifyPath(points, tolerance) {
    if (points.length <= 2) return points.slice();
    const keep = new Array(points.length).fill(false);
    keep[0] = true;
    keep[points.length - 1] = true;
    const stack = [[0, points.length - 1]];
    while (stack.length) {
      const [first, last] = stack.pop();
      let furthest = 0;
      let furthestIndex = -1;
      for (let i = first + 1; i < last; i++) {
        const distance = closestPointOnSegment(points[i], points[first], points[last]).distance;
        if (distance > furthest) {
          furthest = distance;
          furthestIndex = i;
        }
      }
      if (furthestIndex !== -1 && furthest > tolerance) {
        keep[furthestIndex] = true;
        stack.push([first, furthestIndex], [furthestIndex, last]);
      }
    }
    return points.filter((_, index) => keep[index]);
  }
  function segmentBounds(segments) {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    let seen = false;
    for (const segment of segments) {
      for (const point of segment.points) {
        seen = true;
        if (point.x < minX) minX = point.x;
        if (point.y < minY) minY = point.y;
        if (point.x > maxX) maxX = point.x;
        if (point.y > maxY) maxY = point.y;
      }
    }
    return seen ? { minX, minY, maxX, maxY } : null;
  }
  function centringOffset(segments) {
    const bounds = segmentBounds(segments);
    if (!bounds) return { x: 0, y: 0 };
    return {
      x: WORLD_ORIGIN.x - (bounds.minX + bounds.maxX) / 2,
      y: WORLD_ORIGIN.y - (bounds.minY + bounds.maxY) / 2
    };
  }
  function* roadSegmentStages(ways, centre, options) {
    const tolerance = options.simplificationToleranceDegrees * METRES_PER_DEGREE_LAT * PIXELS_PER_METER;
    const segments = [];
    for (let wayIndex = 0; wayIndex < ways.length; wayIndex++) {
      if (wayIndex % 32 === 0) yield;
      const way = ways[wayIndex];
      const points = way.nodes.map((node) => projectToWorld(node, centre));
      if (points.length < 2) continue;
      const simplified = simplifyPath(points, tolerance);
      if (simplified.length < 2) continue;
      segments.push({
        points: simplified,
        width: options.roadWidths[way.highway] ?? options.defaultRoadWidth,
        type: way.highway,
        oneway: way.tags.oneway === "yes",
        name: way.tags.name || "",
        separatedCycleTrack: hasSeparatedCycleTrack(way.tags),
        ...way.tags.bridge === "yes" ? { bridge: true } : {},
        bicycleRestricted: way.tags.bicycleRestricted === "yes" || isBicycleRestricted(way.tags),
        bicycle: isBicycleRestricted(way.tags) || way.tags.bicycleRestricted === "yes" ? way.tags.bicycle || "no" : void 0,
        ...walkKindOf(way.tags.walkBike) ? { walkBike: true } : {},
        // Only the new kinds add the field, so a footbridge segment is as it was.
        ...walkKindOf(way.tags.walkBike) === "carry" || walkKindOf(way.tags.walkBike) === "park" ? { walkKind: walkKindOf(way.tags.walkBike) } : {}
      });
    }
    const offset = centringOffset(segments);
    for (let i = 0; i < segments.length; i++) {
      if (i % 32 === 0) yield;
      const segment = segments[i];
      for (const point of segment.points) {
        point.x += offset.x;
        point.y += offset.y;
      }
    }
    return { segments, offset };
  }
  function buildRoadSegments(ways, centre, options) {
    const stages = roadSegmentStages(ways, centre, options);
    let step = stages.next();
    while (!step.done) step = stages.next();
    return step.value;
  }
  async function buildRoadSegmentsAsync(ways, centre, options, scheduling = {}) {
    return finishBatchedBuild(roadSegmentStages(ways, centre, options), scheduling);
  }
  function snapToRoad(point, centre, offset, segments, maxSnapDistance, index) {
    const projected = projectToWorld(point, centre);
    const target = { x: projected.x + offset.x, y: projected.y + offset.y };
    let best = index?.nearest(target) ?? null;
    if (!index) for (const segment of segments) {
      for (let i = 0; i < segment.points.length - 1; i++) {
        const candidate = closestPointOnSegment(target, segment.points[i], segment.points[i + 1]);
        if (!best || candidate.distance < best.distance) best = candidate;
      }
    }
    if (!best) return null;
    if (Number.isFinite(maxSnapDistance) && best.distance > maxSnapDistance) return null;
    return { x: best.x, y: best.y, snapDistance: best.distance };
  }
  var ENDPOINT_SAMPLE_LIMIT = 200;
  function findStartFinish(segments) {
    const endpoints = [];
    for (const segment of segments) {
      if (!segment.points.length) continue;
      endpoints.push(segment.points[0]);
      endpoints.push(segment.points[segment.points.length - 1]);
    }
    if (!endpoints.length) return null;
    let start = endpoints[0];
    let nearest = Infinity;
    for (const point of endpoints) {
      const d = (point.x - WORLD_ORIGIN.x) ** 2 + (point.y - WORLD_ORIGIN.y) ** 2;
      if (d < nearest) {
        nearest = d;
        start = point;
      }
    }
    const sampled = endpoints.length > ENDPOINT_SAMPLE_LIMIT ? endpoints.filter((_, i) => i % Math.ceil(endpoints.length / ENDPOINT_SAMPLE_LIMIT) === 0) : endpoints;
    let finish = start;
    let furthest = 0;
    for (const point of sampled) {
      const d = (point.x - start.x) ** 2 + (point.y - start.y) ** 2;
      if (d > furthest) {
        furthest = d;
        finish = point;
      }
    }
    return { start, finish, distance: Math.sqrt(furthest) };
  }
  function haversineMetres(a, b) {
    const earthRadius = 6371e3;
    const dLat = (b.lat - a.lat) * Math.PI / 180;
    const dLon = (b.lon - a.lon) * Math.PI / 180;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * Math.PI / 180) * Math.cos(b.lat * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
    return earthRadius * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  }
  function lngToTileX(lng, zoom) {
    return (lng + 180) / 360 * 2 ** zoom;
  }
  function latToTileY(lat, zoom) {
    const radians = lat * Math.PI / 180;
    return (1 - Math.log(Math.tan(radians) + 1 / Math.cos(radians)) / Math.PI) / 2 * 2 ** zoom;
  }
  function tileXToLng(x, zoom) {
    return x / 2 ** zoom * 360 - 180;
  }
  function tileYToLat(y, zoom) {
    const n = Math.PI - 2 * Math.PI * y / 2 ** zoom;
    return 180 / Math.PI * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
  }
  return __toCommonJS(roadProjection_exports);
})();
