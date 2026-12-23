// Pass 3 Lane L (2026-12-14): systemic regressions for road paint continuity & jagged red bike-lane strips
// (cbb6c708 Leidseplein) and mid-road U-shaped raised sidewalk islands / kerb walls across zebra crossings
// (2cf12154 Marnixstraat).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { emptyMesh } from './drape.js';
import { encodeLine } from './parks.js';
import type { Vec2 } from './surface.js';
import { buildRoadSurfaces, RoadIndex } from './roadSurfaces.js';
import { laneStrips, planLaneStrips } from './laneStrips.js';
import { findStopIslands } from './stopIslands.js';
import { buildSurveyMarkings, crossingStripPoints } from './surveyMarkings.js';
import { prepareWays, ROAD_MARK_LIFT } from './streets.js';
import { GroundStore, toLocal } from './groundStore.js';
import { buildCell } from './groundCell.js';
import { HitIndex } from './bridgeGaps.js';

const ROOT = 'public/data/extracts/amsterdam';
const read = async (path: string) => {
  const b = readFileSync(join(ROOT, path));
  return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b);
};

test('laneStrips holds full fietspad width across oblique junction mouths without pinching or sawtooth steps', () => {
  // Two 3.0 m wide east-west fietspads meeting a carriageway along oblique 45° corners so the outermost onF
  // station clips to a narrow sliver (~0.8 m).
  const westF: Vec2[] = [[0, -1.5], [10, -1.5], [8, 1.5], [0, 1.5]];
  const eastF: Vec2[] = [[18, -1.5], [28, -1.5], [28, 1.5], [16, 1.5]];
  const road: Vec2[] = [[10, -6], [18, -6], [16, 6], [8, 6]];
  const cell = {
    version: 1,
    key: '0_0',
    surfaces: [
      { k: 'cycle', c: 'cycle', h: 0, r: [encodeLine(westF)] },
      { k: 'cycle', c: 'cycle', h: 0, r: [encodeLine(eastF)] },
      { k: 'asphalt', c: 'carriage', h: 0, r: [encodeLine(road)] },
    ],
    kerbs: [],
    coverWays: [],
  } as never;
  const idx = new RoadIndex([cell]);
  const [way] = prepareWays(
    [{ id: 1, tags: { highway: 'cycleway' }, g: [[0, 0], [28, 0]] } as never],
    p => p as Vec2,
  );
  const { strips, stats } = planLaneStrips([way], idx);
  assert.equal(stats.mouths, 1, 'mouth should be bridged');
  assert.equal(strips.length, 1, 'single continuous strip across mouth');
  const w = strips[0].wid;
  // Width across the mouth stays near 3.0 m (never pinched down to BGT_WIDTH_MIN_M = 1.25 m).
  assert.ok(Math.min(...w) >= 2.6, `expected mouth width >= 2.6 m, got min ${Math.min(...w).toFixed(2)} m`);
  // No sawtooth step > 0.35 m between consecutive 1 m stations.
  let maxStep = 0;
  for (let i = 1; i < w.length; i++) maxStep = Math.max(maxStep, Math.abs(w[i] - w[i - 1]));
  assert.ok(maxStep <= 0.35, `max width step ${maxStep.toFixed(2)} m should be <= 0.35 m`);
});

test('laneStrips emits 3 vertices per row so wide strips hug concave hollows and stay under zebra paint', () => {
  const fietspad: Vec2[] = [[0, -1.5], [12, -1.5], [12, 1.5], [0, 1.5]];
  const cell = {
    version: 1,
    key: '0_0',
    surfaces: [{ k: 'cycle', c: 'cycle', h: 0, r: [encodeLine(fietspad)] }],
    kerbs: [],
    coverWays: [],
  } as never;
  const idx = new RoadIndex([cell]);
  const [way] = prepareWays(
    [{ id: 1, tags: { highway: 'cycleway' }, g: [[0, 0], [12, 0]] } as never],
    p => p as Vec2,
  );
  // Concave hollow across y: 0 at centreline y=0, +0.02 m at edges y=±1.5 (would float +20 mm at centre with 2-vertex quads).
  const hollow = (_x: number, y: number) => 0.009 * y * y;
  const mesh = emptyMesh();
  laneStrips(mesh, [way], idx, hollow);
  assert.ok(mesh.indices.length > 0);
  // Find centreline vertices (|y| < 0.1): they must lie at hollow(x, 0) + ROAD_MARK_LIFT.lane, strictly under zebra paint.
  let centreVerts = 0;
  for (let i = 0; i < mesh.positions.length; i += 3) {
    const y = mesh.positions[i + 1], z = mesh.positions[i + 2];
    if (Math.abs(y) < 0.1) {
      centreVerts++;
      assert.ok(z < ROAD_MARK_LIFT.paint - 0.004, `centre vertex z=${z.toFixed(4)} must stay under paint ${ROAD_MARK_LIFT.paint}`);
    }
  }
  assert.ok(centreVerts >= 10, `expected centreline vertices along strip, got ${centreVerts}`);
});

test('surveyMarkings red cycle crossing seals flush to oblique fietspad edges without leaving carriageway gaps', () => {
  // Carriageway running along y in [-4, 4] with oblique 45° edges meeting fietspads on both sides.
  const westF: Vec2[] = [[-12, -5], [-4, -5], [-2, 5], [-12, 5]];
  const road: Vec2[] = [[-4, -5], [2, -5], [4, 5], [-2, 5]];
  const eastF: Vec2[] = [[2, -5], [12, -5], [12, 5], [4, 5]];
  const cell = {
    version: 1,
    key: '0_0',
    surfaces: [
      { k: 'cycle', c: 'cycle', h: 0, r: [encodeLine(westF)] },
      { k: 'klinker', c: 'carriage', h: 0, r: [encodeLine(road)] },
      { k: 'cycle', c: 'cycle', h: 0, r: [encodeLine(eastF)] },
    ],
    kerbs: [],
    coverWays: [],
  } as never;
  const idx = new RoadIndex([cell]);
  const ways = prepareWays([
    { id: 1, tags: { highway: 'residential' }, g: [[0, -10], [0, 10]] },
    { id: 2, tags: { highway: 'cycleway' }, g: [[-10, 0], [10, 0]] },
  ] as never, p => p as Vec2);
  const mk = buildSurveyMarkings({
    ways,
    ownsWay: () => true,
    ownsPoint: () => true,
    marks: [{ p: [0, 0], kind: 'blocks', signalised: false, dir: 0 }],
    index: idx,
    height: () => 0,
    lift: { paint: ROAD_MARK_LIFT.paint, red: ROAD_MARK_LIFT.lane },
  });
  assert.equal(mk.stats.cycleCrossings, 1);
  // Red bar must span past the oblique carriageway boundaries x = -3 and x = +3 to seal into both fietspads.
  let minX = Infinity, maxX = -Infinity;
  for (let i = 0; i < mk.red.positions.length; i += 3) {
    minX = Math.min(minX, mk.red.positions[i]);
    maxX = Math.max(maxX, mk.red.positions[i]);
  }
  assert.ok(minX <= -3.0 && maxX >= 3.0, `red crossing [${minX.toFixed(2)}, ${maxX.toFixed(2)}] should seal into both fietspads`);
});

test('crossingStripPoints handles footway crossing ways, kerbRuns drops mid-road kerb walls, and stopIslands skips tram-crossed polygons', () => {
  // Synthetic Marnixstraat-like setup: northbound carriageway (x in [0, 6]) split by a BGT voetpad crossing strip
  // (y in [-2, 2]), flanked by sidewalks on x < 0 and x > 6, with a merged kerb loop wrapping both sidewalk and strip,
  // an OSM footway crossing=zebra (no crossing node!), and an embedded tram track along x = 3.
  const southRoad: Vec2[] = [[0, -12], [6, -12], [6, -2], [0, -2]];
  const stripFoot: Vec2[] = [[0, -2], [6, -2], [6, 2], [0, 2]];
  const northRoad: Vec2[] = [[0, 2], [6, 2], [6, 12], [0, 12]];
  const westFoot: Vec2[] = [[-4, -12], [0, -12], [0, 12], [-4, 12]];
  const eastFoot: Vec2[] = [[6, -12], [10, -12], [10, 12], [6, 12]];
  // Merged kerb run that follows the west sidewalk north to y=-2, crosses the road to x=6, then continues along east.
  const mergedKerb: Vec2[] = [[0, -12], [0, -2], [6, -2], [6, -12]];
  const cell = {
    version: 1,
    key: '0_0',
    surfaces: [
      { k: 'asphalt', c: 'carriage', h: 0, r: [encodeLine(southRoad)] },
      { k: 'paving', c: 'foot', h: 0, r: [encodeLine(stripFoot)] },
      { k: 'asphalt', c: 'carriage', h: 0, r: [encodeLine(northRoad)] },
      { k: 'paving', c: 'foot', h: 0, r: [encodeLine(westFoot)] },
      { k: 'paving', c: 'foot', h: 0, r: [encodeLine(eastFoot)] },
    ],
    kerbs: [encodeLine(mergedKerb)],
    coverWays: [],
  } as never;
  const ways = prepareWays([
    { id: 1, tags: { highway: 'residential', embedded_rails: 'tram' }, g: [[3, -12], [3, 12]] },
    { id: 2, tags: { highway: 'footway', crossing: 'zebra' }, g: [[-2, 0], [8, 0]] },
  ] as never, p => p as Vec2);

  // Even BEFORE crossingStrips runs, stopIslands must NOT raise stripFoot (index 1) because the tram track runs through it!
  const idxBefore = new RoadIndex([cell]);
  const trams = [ways[0].points];
  assert.ok(!findStopIslands(idxBefore, trams).includes(1), 'stopIslands must reject a polygon crossed through its interior by a tram track');

  // crossingStripPoints with empty marks[] must still find the footway crossing way intersection.
  const pts = crossingStripPoints(ways, []);
  assert.ok(pts.length > 0, 'crossingStripPoints must seed from footway crossing ways');
  const idx = new RoadIndex([cell]);
  assert.equal(idx.crossingStrips(pts), 1, 'stripFoot converted to carriageway');
  assert.equal(idx.drawClass(1), 'carriage');
  assert.equal(idx.mesh(1), 'asphalt');

  // Building road surfaces must drop the mid-road kerb segment (0,-2)->(6,-2) while keeping the sidewalk kerbs.
  const built = buildRoadSurfaces(cell, idx, { height: () => 0, deckHeight: () => 0, deckWeight: () => 0, overWater: () => false, lod: 0 });
  const kerb = built.layers.kerb;
  assert.ok(kerb && kerb.indices.length > 0, 'sidewalk kerbs still drawn');
  let midRoadKerbVerts = 0;
  for (let i = 0; i < kerb.positions.length; i += 3) {
    const x = kerb.positions[i], y = kerb.positions[i + 1];
    if (x > 1 && x < 5 && Math.abs(y + 2) < 0.5) midRoadKerbVerts++;
  }
  assert.equal(midRoadKerbVerts, 0, 'merged kerb segment across crossing strip must be dropped');
});

test('2cf12154 Marnixstraat pinned on published extract: no U-shaped raised sidewalk or kerb wall across NB carriageway', async () => {
  const store = new GroundStore(read, { parks: true, roads: true, rails: true });
  await store.init();
  const [x, y] = toLocal(4.87965, 52.36652);
  const input = await store.cellInput(store.cellAt(x, y), 0);
  const built = buildCell(input);
  const hitIdx = new HitIndex([built], 2, undefined, [x - 16, y - 16, x + 16, y + 16]);
  // Sample along the northbound carriageway through the former U-shaped crossing block (dy = -14..-7 at dx = +4).
  for (let dy = -14; dy <= -7; dy += 1) {
    const top = hitIdx.at(x + 4, y + dy).find(h => !h.cut);
    assert.ok(top, `missing surface at dy=${dy}`);
    assert.ok(
      top.layer === 'asphalt' || top.layer === 'paint' || top.layer === 'tram',
      `expected road/paint/tram at Marnixstraat NB carriageway dy=${dy}, got ${top.layer}@${top.z.toFixed(3)}`,
    );
  }
});

test('cbb6c708 Leidseplein pinned on published extract: no pinched bike-lane mouths across cell -2_-1', async () => {
  const store = new GroundStore(read, { parks: true, roads: true, rails: true });
  await store.init();
  const [x, y] = toLocal(4.88221, 52.36383);
  const input = await store.cellInput(store.cellAt(x, y), 0);
  const roadIdx = new RoadIndex([input.roads, ...(input.roadsAround ?? [])]);
  const ways = prepareWays([...(input.osm?.ways ?? []), ...(input.osmAround ?? []).flatMap(o => o.ways ?? [])], input.project);
  roadIdx.crossingStrips(crossingStripPoints(ways, input.marks ?? []));
  const { strips } = planLaneStrips(ways, roadIdx);
  let pinched = 0;
  for (const s of strips) {
    for (let i = 0; i < s.pts.length;) {
      if (roadIdx.classAt(s.pts[i][0], s.pts[i][1]) === 'cycle') { i++; continue; }
      let j = i;
      while (j + 1 < s.pts.length && roadIdx.classAt(s.pts[j + 1][0], s.pts[j + 1][1]) !== 'cycle') j++;
      if (i >= 3 && j + 3 < s.pts.length) {
        const wBefore = s.wid[i - 3], wAfter = s.wid[j + 3];
        let wMin = Infinity;
        for (let k = i; k <= j; k++) wMin = Math.min(wMin, s.wid[k]);
        if (wMin < 0.78 * Math.min(wBefore, wAfter)) pinched++;
      }
      i = j + 1;
    }
  }
  assert.equal(pinched, 0, `expected 0 pinched bike-lane mouths in cell -2_-1 (was 110), got ${pinched}`);
});

test('a grey fietspad gets no red strip, and a mouth is red only between two red stretches (David 2026-12-22, Slibveldenweg)', () => {
  const west: Vec2[] = [[0, -1.5], [40, -1.5], [40, 1.5], [0, 1.5]], east: Vec2[] = [[48, -1.5], [88, -1.5], [88, 1.5], [48, 1.5]], road: Vec2[] = [[40, -6], [48, -6], [48, 6], [40, 6]];
  const redFrom = (w: 'cycle' | 'asphalt', e: 'cycle' | 'asphalt'): [number, number] | null => {
    const index = new RoadIndex([{ version: 1, key: '0_0', surfaces: [{ k: w, c: 'cycle', h: 0, r: [encodeLine(west)] }, { k: e, c: 'cycle', h: 0, r: [encodeLine(east)] }, { k: 'asphalt', c: 'carriage', h: 0, r: [encodeLine(road)] }], kerbs: [], coverWays: [] } as never]);
    const [way] = prepareWays([{ id: 1, tags: { highway: 'cycleway' }, g: [[0, 0], [88, 0]] } as never], p => p as Vec2), m = emptyMesh();
    laneStrips(m, [way], index, () => 0);
    const xs = m.indices.map(i => m.positions[i * 3]);
    return xs.length ? [Math.min(...xs), Math.max(...xs)] : null;
  };
  assert.ok(redFrom('cycle', 'cycle')![1] > 80, 'red all the way');
  assert.equal(redFrom('asphalt', 'asphalt'), null);
  assert.ok(redFrom('cycle', 'asphalt')![1] <= 40.5, 'stops at the road');
  assert.ok(redFrom('asphalt', 'cycle')![0] >= 47.5);
});
