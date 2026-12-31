// Own-ground prototype: relief field, surface + decks, draped meshes, cross-sections, water, placement.
//   node --import tsx --test src/canalRecall/ownGround/ownGround.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { deflateSync, gunzipSync, inflateSync } from 'node:zlib';
import { readGeoTiff, undoFloatPredictor } from './geotiff';
import { applyLocalToRd, capLargeHoles, coarsenTile, dropSpecks, decodeTile, dilateMask, downsample, encodeTile, extendTile, findPits, readGroundTile, upsampleTile, fitLocalToRd, GroundField, NODATA, PIT_DEFAULTS, pullPushFill, type GroundIndex, type LocalToRd } from './heightField';
import { BANK_SIDE_GRADE, DECK_BLEND_M, DECK_MAX_GRADE, GroundSurface, clampDeckGrade, riderPose, type Vec2 } from './surface';
import type { RailWay } from './railTracks';
import { cutIntervals, disc, drapeTriangles, edgeWall, emptyMesh, endCap, gridHeight, merge, reliefGrid, ribbon, vertex, type MeshArrays } from './drape';
import { bandCoverage, deckStreetTop, DE_CLERCQSTRAAT, KNOWN_SPOT_M, RAIL_ON_BAND_M, shoreSamples, spotDistanceM } from './roadRegressions';
import { crossSection, parseMetres, areaKind, pavedAreaSurface, carriagewayClass, SURFACE_LEGEND } from './osmGround';
import { asphaltGrain, herringboneBricks, KLINKER_TONES } from './streetTextures';
import { mouthMarking, sharkTeeth, TEETH } from './roadMarkings';
import { inTouchRing, inViewSector, viewHalfAngleDeg, RADIUS_STEP_M, residentRadius, touchAheadMarginM, touchResidentRadius, viewCornerReachM, viewReachM, TOUCH_AHEAD_MAX_M, TOUCH_RADIUS_STEP_M } from '../engine/worldStreamer.js';
import { cellTileGrid, layerTiles, splitIntoTiles, tileTransferables } from './cellTiles';
import { groundReachFlag, REACH_M } from './gameGround';
import { rawTiles } from '../rendererShared/tiledGeometry.js';
import { compactCell } from './compactMesh';
import { basemapGroundPatches } from './basemapPalette';
import { GROUND_LOOK_DEFAULT, groundPalette } from './groundLook';
import { drawnGrey, flatGroundGain, flatGroundLuminance, FLAT_GROUND_GAIN } from './groundLight';
import { LEGACY_LIGHT_RIG } from '../rendererShared/lightRig';
import { GROUND_TONES, STREET_GROUND } from '../look/palette';
import { BgtIndex, classOf, polygonBox, sectionWidths, toDm, wayWidths, type BgtPolygon, type SurfaceClass } from './bgtWidth';
import { buildStreets, prepareWays, resolvePriorSidewalks, routeRibbon, shadowedWays, LIFT } from './streets';
import { benchesAlong, bgtParkSurface, buildParks, cullCovered, decodeLine, encodeLine, playgroundPiece, CULL_RES_M, PARK_LIFT, SURFACE_LAYER, SurfaceIndex, type ParksCell } from './parks';
import { closedRays, courtyardSurface, inBlockInterior, pixelVegetated, segmentsOf, vegetatedShare, BED_SHARE, COURTYARD_SURFACES, LAWN_SHARE, RAYS, SegmentIndex, type CourtyardsCell, type Segment as CourtyardSegment } from './courtyards';
import { bandedInPolygon, buildWaterMask, maskDistance, midSpanLand, openUnderFootbridges, quayWallMesh, DITCH, QUAY, splitAtRings, waterSurfaceMesh, waterZAt, type WaterGeometry } from './water';
import { buildFarBlock, farBlockCells, farBlockOf, farBlocksWithin, farRadiusM, simplify, FAR_BLOCK_BUDGET, FAR_LIFT, FAR_MAX_M } from './farRing';
import type { OsmGroundExtract, OsmWay } from './osmGround';
import { bridgeWayBundles, capDeckSides, deckEdgeSides, roadEdgeSides, joinChains, setDeckSides, crossingDipOn, wayDeckGroups, wayDeckProfile, wayEndWindows, wayOpeningDeck, WAY_OPENING_PAST_M, WAY_OPENING_REACH_M } from './wayDecks';
import { pointInRing, canalMouth, mouthFacts, parapetRuns, BAND_MARGIN_M, DECK_TOP_LIFT, FRAME, RAILING, WIDEN_PAST_WATER_M, WIDTH_PROBE_M, bandCorridor, deckWidths, flatDeckBody, isFlushDeck, movableLeaves, measuredDeckBody, measuredDeckTop, movableApproaches, movableFrame, APPROACH_MAX_M, type DeckBuildInfo } from './decks';
import { binByBase, drapeFoot, drapeRange, DRAPE_MIN_M, DRAPE_SINK_M, footprintBase, frontBase, FRONT_MAX_RAISE_M, liftRanges, pieceBase, standsOn } from './placement';
import { CAP_M, RAIL_VIADUCTS, STRIP_M, TOP_LIFT_M, capViaductFloor, floorZone, insideRing, planarRing, viaductMesh, type RailViaduct } from './railViaducts';
import { routeAhead } from './route';
import { PINNED_CROWNS, crownOverHigherEnd } from './bridgeCrowns';
import { FLUSH_PARAPET, KIT_BUDGET } from './bridgeKit';
import { fillPockets, POCKET_LIFT, SURVEY_GAP_MAX_R } from './pockets';
import { berthRect, openUnderHouseboats, MOORING_MARGIN_M } from './moorings';
import { houseboatsOnLand, HOUSEBOAT_LAND_CELLS } from './houseboatLand';
import type { DeckProfile } from '../elevation/bridgeDeck';
import { deckLevelHeight } from './roadSurfaces';
import { decodeProfile } from '../elevation/bridgeDeck';
import { localToLngLat, type BridgeExtract, type ElevationIndex } from '../elevation/elevationData';
import { fromLocal, toLocal } from '../galleryPipeline';
import { lngLatToRd } from '../facade/rdNew';
import { groundMercatorFromLocal, groundParticipant, mul4, ndcOf } from './sharedFrameGround';
import { compactIndex, groundVertices, liftPands, remapAttribute, separatePands } from './chunkBases';
import { mercatorOfLngLat, mercatorUnitsPerMetre } from '../rendererShared/frameMath';

// ------------------------------------------------------------- helpers
function faces(m: MeshArrays): { n: [number, number, number]; c: [number, number, number] }[] {
  const p = m.positions, out: { n: [number, number, number]; c: [number, number, number] }[] = [];
  for (let i = 0; i < m.indices.length; i += 3) {
    const [a, b, c] = [m.indices[i], m.indices[i + 1], m.indices[i + 2]].map(k => [p[k * 3], p[k * 3 + 1], p[k * 3 + 2]]);
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    out.push({ n: [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], c: [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3] });
  }
  return out;
}
const flatField = (h: (x: number, y: number) => number, step = 2, tile = 100, tiles: [number, number][] = [[0, 0], [1, 0], [0, 1], [1, 1]]) => {
  const f = new GroundField(step, tile), n = tile / step;
  for (const [tx, ty] of tiles) {
    const d = new Float32Array(n * n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) d[j * n + i] = h(tx * tile + (i + 0.5) * step, ty * tile + (j + 0.5) * step);
    f.addTile(tx, ty, d);
  }
  return f;
};
const IDENTITY: LocalToRd = { cx: 0, cy: 0, r: 1, a: [0, 1, 0, 0, 0, 0], b: [0, 0, 1, 0, 0, 0] };

/** A classic little-endian float32 TIFF with deflate + floating-point predictor, like PDOK's. */
function makeTiff(width: number, height: number, values: Float32Array, rowsPerStrip = 2, predictor = 3): Uint8Array {
  const strips: Uint8Array[] = [];
  for (let y0 = 0; y0 < height; y0 += rowsPerStrip) {
    const rows = Math.min(rowsPerStrip, height - y0), raw = new Uint8Array(rows * width * 4);
    for (let r = 0; r < rows; r++) {
      const bytes = new Uint8Array(new Float32Array(values.subarray((y0 + r) * width, (y0 + r + 1) * width)).buffer);
      if (predictor === 1) { raw.set(bytes, r * width * 4); continue; }
      const row = new Uint8Array(width * 4);
      for (let x = 0; x < width; x++) for (let b = 0; b < 4; b++) row[b * width + x] = bytes[x * 4 + 3 - b];
      for (let i = row.length - 1; i > 0; i--) row[i] = (row[i] - row[i - 1]) & 0xff;
      raw.set(row, r * width * 4);
    }
    strips.push(new Uint8Array(deflateSync(raw)));
  }
  const nodata = '3.4028234663852886e+38\0';
  const entries: [number, number, number[] | string][] = [
    [256, 3, [width]], [257, 3, [height]], [258, 3, [32]], [259, 3, [8]], [262, 3, [1]], [273, 4, []], [277, 3, [1]], [278, 3, [rowsPerStrip]],
    [279, 4, strips.map(s => s.length)], [317, 3, [predictor]], [339, 3, [3]], [33550, 12, [0.5, 0.5, 0]], [33922, 12, [0, 0, 0, 1000, 2000, 0]], [42113, 2, nodata],
  ];
  const size = (t: number) => (t === 3 ? 2 : t === 4 ? 4 : t === 12 ? 8 : 1);
  const count = (e: (typeof entries)[number]) => (typeof e[2] === 'string' ? e[2].length : e[0] === 273 ? strips.length : e[2].length);
  let extra = 8 + 2 + entries.length * 12 + 4;
  const extraOffsets = entries.map(e => { const bytes = size(e[1]) * count(e); if (bytes <= 4) return -1; const o = extra; extra += bytes; return o; });
  const dataStart = extra, total = dataStart + strips.reduce((s, x) => s + x.length, 0);
  const buf = new Uint8Array(total), view = new DataView(buf.buffer);
  view.setUint16(0, 0x4949); view.setUint16(2, 42, true); view.setUint32(4, 8, true); view.setUint16(8, entries.length, true);
  const stripOffsets: number[] = []; let at = dataStart;
  for (const s of strips) { stripOffsets.push(at); buf.set(s, at); at += s.length; }
  entries.forEach((e, i) => {
    const p = 10 + i * 12, values = e[0] === 273 ? stripOffsets : e[2];
    view.setUint16(p, e[0], true); view.setUint16(p + 2, e[1], true); view.setUint32(p + 4, count(e), true);
    const target = extraOffsets[i] >= 0 ? extraOffsets[i] : p + 8;
    if (extraOffsets[i] >= 0) view.setUint32(p + 8, extraOffsets[i], true);
    if (typeof values === 'string') { for (let k = 0; k < values.length; k++) buf[target + k] = values.charCodeAt(k); return; }
    values.forEach((v, k) => { if (e[1] === 3) view.setUint16(target + k * 2, v, true); else if (e[1] === 4) view.setUint32(target + k * 4, v, true); else view.setFloat64(target + k * 8, v, true); });
  });
  return buf;
}

// ------------------------------------------------------------- geotiff + field
test('GeoTIFF reader decodes deflate + floating-point predictor strips and nodata', () => {
  const w = 5, h = 3, values = new Float32Array([1.25, -2.5, 3.0625, 0, 7.75, 0.1, 0.2, 3.4028234663852886e38, 0.4, 0.5, -1, -1.5, -2, -2.5, -3]);
  const r = readGeoTiff(makeTiff(w, h, values), b => inflateSync(b));
  assert.equal(r.width, 5); assert.equal(r.height, 3);
  assert.equal(r.originX, 1000); assert.equal(r.originY, 2000); assert.equal(r.pixelX, 0.5);
  assert.ok(Number.isNaN(r.data[7]), 'GDAL nodata becomes NaN');
  for (const i of [0, 1, 2, 4, 5, 10, 14]) assert.equal(r.data[i], Math.fround(values[i]));
  // The predictor alone: a row of zeros stays zeros.
  const out = new Float32Array(2); undoFloatPredictor(new Uint8Array(8), 2, out, 0); assert.deepEqual([...out], [0, 0]);
});

test('GeoTIFF reader: predictor-1 blocks of several rows read each row, with a Node Buffer from zlib (lane canal-stoops)', () => {
  const w = 3, h = 4, values = Float32Array.from({ length: w * h }, (_, i) => i + 0.5);
  const r = readGeoTiff(makeTiff(w, h, values, 4, 1), b => inflateSync(b));
  assert.deepEqual([...r.data], [...values]);
});

test('GroundField keeps whole-centimetre tiles as int16 and returns the same heights', () => {
  const n = 4, measured = decodeTile(encodeTile(Float32Array.from([1.23, -4.56, NaN, 0, 12.5, 7.01, -0.07, 3, 2.99, 0.1, 0.2, 0.3, 99.99, -6.5, 1, 2]), n), n);
  const smooth = upsampleTile(Float32Array.from([0, 1.234567, 2.5, 3.333]), 2, 2);
  const f = new GroundField(1, n);
  f.addTile(0, 0, measured);
  f.addTile(1, 0, smooth);
  const stored = (f as unknown as { tiles: Map<number, ArrayLike<number> & { BYTES_PER_ELEMENT: number }> }).tiles;
  assert.deepEqual([...stored.values()].map(t => t.BYTES_PER_ELEMENT), [2, 4]);
  for (let k = 0; k < n * n; k++) {
    assert.ok(Object.is(f.sampleAt(k % n, Math.floor(k / n)), measured[k]), `measured sample ${k}`);
    assert.ok(Object.is(f.sampleAt(n + (k % n), Math.floor(k / n)), smooth[k]), `smooth sample ${k}`);
  }
  // The measured spacing per tile: the grid's own step unless the tile was measured coarser.
  f.addTile(1, 0, smooth, 2);
  assert.equal(f.dataStepRd(0.5 * n, 0.5), 1); assert.equal(f.dataStepRd(1.5 * n, 0.5), 2); assert.equal(f.dataStepRd(9 * n, 0.5), 1);
  f.removeTile(1, 0); assert.equal(f.dataStepRd(1.5 * n, 0.5), 1);
});

test('downsample flips to south-first rows and leaves sparse blocks as holes', () => {
  // 4×4 north-up raster, factor 2: top-left block measured, bottom-right has one valid pixel.
  const d = new Float32Array(16).fill(NaN);
  d[0] = 1; d[1] = 3; d[4] = 1; d[5] = 3; d[15] = 9;
  const g = downsample({ width: 4, height: 4, data: d }, 2, 2);
  assert.equal(g.width, 2);
  assert.equal(g.data[2], 2, 'north-west block lands in the top (north) output row');
  assert.ok(Number.isNaN(g.data[1]), 'one valid pixel of four is a hole when minValid=2');
});

test('pull-push fill keeps measured samples and fills holes within their range', () => {
  const w = 32, h = 32, data = new Float32Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) data[j * w + i] = i < 16 ? 1 : 2;
  for (let j = 10; j < 20; j++) for (let i = 10; i < 22; i++) data[j * w + i] = NaN; // a building
  const before = data.slice();
  const filled = pullPushFill({ width: w, height: h, data });
  assert.equal(filled, 120);
  for (let k = 0; k < data.length; k++) {
    if (before[k] === before[k]) assert.equal(data[k], before[k]);
    else assert.ok(data[k] >= 1 && data[k] <= 2, `filled ${data[k]}`);
  }
  assert.ok(data[15 * w + 11] < data[15 * w + 20], 'fill follows the sides it is nearer');
});

test('findPits: a stairwell in a level plaza is a pit; an embankment cut, a long ramp and a slope are not (issue #53)', () => {
  // 2 m grid, 60 × 60 samples (120 m): a plaza at +1.5 m with a gentle slope.
  const w = 60, h = 60, step = 2, data = new Float32Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) data[j * w + i] = 1.5 + 0.01 * i;
  const set = (i0: number, j0: number, i1: number, j1: number, f: (i: number, j: number) => number) => { for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) data[j * w + i] = f(i, j); };
  // Stationsplein's metro stairwell: 8 × 4 m, 3.5 m deep.
  set(10, 10, 14, 12, () => -2);
  // A rail embankment (+5 m, 20 m wide) across the east with an underpass cut through it at street level.
  set(40, 0, 50, h, () => 6.5);
  set(40, 30, 50, 34, () => 1.9);
  // A tunnel ramp: 6 m wide, 80 m long, falling to −2 m (larger than the area cap).
  set(10, 40, 50, 43, i => 1.5 - 3.5 * (i - 10) / 40);
  const grid = { width: w, height: h, data };
  const { mask, pits } = findPits(grid, { stepM: step, ...PIT_DEFAULTS });
  assert.equal(pits.length, 1, JSON.stringify(pits));
  assert.equal(pits[0].areaM2, 32);
  assert.ok(pits[0].depthM > 3 && pits[0].rimSpreadM < 0.2, JSON.stringify(pits[0]));
  assert.equal(mask[11 * w + 12], 1);
  assert.equal(mask[32 * w + 45], 0, 'the underpass cut is kept');
  assert.equal(mask[41 * w + 45], 0, 'the long ramp is kept');
  // Blanked with its rim and refilled, the plaza carries over the stairwell.
  const blank = dilateMask(mask, w, h, 1);
  for (let k = 0; k < blank.length; k++) if (blank[k]) data[k] = NaN;
  pullPushFill(grid);
  assert.ok(Math.abs(data[11 * w + 12] - 1.62) < 0.1, `filled ${data[11 * w + 12]}`);
  // Holes stay holes: NaN samples are neither pits nor rim.
  const holey = { width: 20, height: 20, data: new Float32Array(400).fill(NaN) };
  assert.equal(findPits(holey, { stepM: 2, ...PIT_DEFAULTS }).pits.length, 0);
});

test('dropSpecks and capLargeHoles: a glass-roofed hall fills at its street level, not its track bed (issue #53)', () => {
  // 2 m grid, 80 × 40: a hall (hole) 60 × 24 samples; its rim is street (+1 m) except the west end, the track bed (+5 m).
  const w = 80, h = 40, data = new Float32Array(w * h).fill(1);
  for (let j = 0; j < h; j++) for (let i = 0; i < 6; i++) data[j * w + i] = 5;
  for (let j = 8; j < 32; j++) for (let i = 6; i < 66; i++) data[j * w + i] = NaN;
  // Two returns through the roof onto a platform (+5 m), one a single sample, one 3 × 3 (36 m²).
  data[20 * w + 30] = 5;
  for (let j = 14; j < 17; j++) for (let i = 40; i < 43; i++) data[j * w + i] = 5;
  const grid = { width: w, height: h, data };
  assert.equal(dropSpecks(grid, 2, 40), 10);
  assert.ok(Number.isNaN(data[20 * w + 30]) && Number.isNaN(data[15 * w + 41]));
  assert.equal(dropSpecks({ width: 3, height: 3, data: new Float32Array(9).fill(1) }, 2, 40), 0, 'an island on the grid edge is kept');
  const holes = new Uint8Array(w * h);
  for (let k = 0; k < holes.length; k++) holes[k] = data[k] === data[k] ? 0 : 1;
  pullPushFill(grid);
  const before = data[20 * w + 10];
  assert.ok(before > 1.5, `the plain fill climbs toward the track bed: ${before}`);
  assert.equal(capLargeHoles(grid, holes, 2, 5000), 1);
  for (let j = 8; j < 32; j++) for (let i = 6; i < 66; i++) assert.ok(data[j * w + i] <= 1 + 1e-6, `capped at the rim median at ${i},${j}: ${data[j * w + i]}`);
  assert.equal(data[20 * w + 2], 5, 'measured samples never change');
  // A small hole (a house) keeps its plain fill.
  const small = { width: 10, height: 10, data: new Float32Array(100).fill(1) };
  for (let i = 0; i < 10; i++) small.data[i] = 5;
  small.data[44] = NaN;
  const sh = new Uint8Array(100); sh[44] = 1;
  pullPushFill(small);
  assert.equal(capLargeHoles(small, sh, 2, 5000), 0);
});

test('tile encoding round-trips centimetres, wraps deltas and keeps nodata', () => {
  const n = 4, h = new Float32Array([-5.03, 300, -300, 0.01, 1, 1, 1, 1, NaN, 2.5, 2.49, 2.51, 0, 0, 0, 327]);
  const back = decodeTile(encodeTile(h, n), n);
  for (let i = 0; i < h.length; i++) {
    if (Number.isNaN(h[i])) assert.ok(Number.isNaN(back[i]));
    else assert.ok(Math.abs(back[i] - h[i]) <= 0.005 + 1e-6, `${i}: ${back[i]} vs ${h[i]}`);
  }
});

test('planar predictor round-trips like delta-x, nodata included', () => {
  const n = 4, h = new Float32Array([-5.03, 300, -300, 0.01, 1, 1, 1, 1, NaN, 2.5, 2.49, 2.51, 0, 0, 0, 327]);
  const back = decodeTile(encodeTile(h, n, 'planar'), n, 'planar');
  for (let i = 0; i < h.length; i++) {
    if (Number.isNaN(h[i])) assert.ok(Number.isNaN(back[i]));
    else assert.ok(Math.abs(back[i] - h[i]) <= 0.005 + 1e-6, `${i}: ${back[i]} vs ${h[i]}`);
  }
  // A plane costs nothing past the first row and column: residuals are zero.
  const m = 8, plane = new Float32Array(m * m).map((_, k) => 0.07 * (k % m) - 0.03 * Math.floor(k / m));
  const res = new Int16Array(encodeTile(plane, m, 'planar').buffer);
  for (let j = 1; j < m; j++) for (let i = 1; i < m; i++) assert.equal(res[j * m + i], 0);
});

test('coarse (4 m) tiles decode onto the 2 m grid: a plane is kept, edges clamp', () => {
  const n = 8, h = new Float32Array(n * n).map((_, k) => 0.1 * (k % n) + 0.2 * Math.floor(k / n));
  const coarse = coarsenTile(h, n, 2);
  assert.equal(coarse.length, 16);
  const index = { stepM: 2, tileSizeM: 16, samples: n, predictor: 'planar' as const };
  const up = readGroundTile(index, [0, 0, 1, 4], encodeTile(coarse, 4, 'planar'));
  assert.equal(up.length, n * n);
  // Interior samples reproduce the plane to the centimetre; the clamped rim is within half a coarse step's slope.
  for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) assert.ok(Math.abs(up[j * n + i] - h[j * n + i]) < 0.011, `${i},${j}`);
  for (let k = 0; k < n * n; k++) assert.ok(Math.abs(up[k] - h[k]) < 0.5 * (0.1 + 0.2) + 0.006); // half a fine step of slope per axis
  // Full-resolution entries are untouched.
  const same = readGroundTile(index, [0, 0, 1], encodeTile(h, n, 'planar'));
  for (let k = 0; k < n * n; k++) assert.ok(Math.abs(same[k] - h[k]) < 0.006);
  assert.ok(upsampleTile(new Float32Array([1]), 1, 4).every(v => v === 1));
});

test('partly covered edge: a missing tile is extended from its neighbours, continuous at the seam', () => {
  // Tiles (0,0) and (0,1) exist; (1,0) is missing: extend it from them.
  const f = flatField((x, y) => 0.01 * x + 0.02 * y, 2, 100, [[0, 0], [0, 1]]);
  assert.ok(Number.isNaN(f.heightRd(150, 50)));
  f.addTile(1, 0, extendTile(f, 1, 0, (tx, ty) => (tx === 0 && ty === 0) || (tx === 0 && ty === 1)));
  // No step across the seam (x = 100): the extension starts at the neighbour's edge value.
  for (const y of [5, 50, 95]) assert.ok(Math.abs(f.heightRd(100.9, y) - f.heightRd(99.1, y)) < 0.05, `seam at y=${y}`);
  // Everywhere finite, and within the neighbours' range (no overshoot).
  for (let x = 101; x < 200; x += 7) for (let y = 1; y < 100; y += 7) { const z = f.heightRd(x, y); assert.ok(z === z && z >= 0 && z <= 0.01 * 100 + 0.02 * 200, `${x},${y}: ${z}`); }
});

test('GroundField samples bilinearly across tile seams', () => {
  const f = flatField((x, y) => 0.01 * x + 0.02 * y);
  for (const [x, y] of [[99.5, 50], [100, 100], [3, 197], [150.25, 99.9]]) assert.ok(Math.abs(f.heightRd(x, y) - (0.01 * x + 0.02 * y)) < 1e-5, `${x},${y}`);
  assert.ok(Number.isNaN(f.heightRd(-50, -50)));
});

test('local → RD quadratic fit is centimetre-exact over a prototype box', () => {
  const toRd = (x: number, y: number): [number, number] => { const p = lngLatToRd(fromLocal(x, y)); return [p.x, p.y]; };
  const [cx, cy] = toLocal(4.869, 52.37);
  const { map, maxResidualM } = fitLocalToRd(toRd, cx, cy, 1000);
  assert.ok(maxResidualM < 0.01, `residual ${maxResidualM}`);
  const [x, y] = applyLocalToRd(map, cx + 640, cy - 310), [ex, ey] = toRd(cx + 640, cy - 310);
  assert.ok(Math.hypot(x - ex, y - ey) < 0.01);
});

// ------------------------------------------------------------- surface + decks
function syntheticDeck(): DeckProfile {
  // A 40 m bridge along +x at y = 0, humped 1.5 m in the middle, 8 m wide on the deck.
  const n = 81, x = new Float64Array(n), y = new Float64Array(n), s = new Float64Array(n), h = new Float64Array(n), hw = new Float64Array(n);
  // Approach ramps 0–8 m and 32–40 m (relief carries them in reality), hump over the deck span 8–32 m.
  for (let i = 0; i < n; i++) { x[i] = i * 0.5; s[i] = i * 0.5; h[i] = s[i] < 8 ? 0.3 * s[i] / 8 : s[i] > 32 ? 0.3 * (40 - s[i]) / 8 : 0.3 + 1.2 * Math.sin(Math.PI * (s[i] - 8) / 24); hw[i] = s[i] >= 8 && s[i] <= 32 ? 4 : 2; }
  return { id: 'T', name: 'test', family: 'masonry-arch', x, y, s, h, halfWidth: hw, water: [12, 28], deck: [8, 32], bbox: [-5, -9, 45, 9] };
}

test('a deck placed on the relief meets the ground at its ends and humps between', () => {
  const field = flatField((x, y) => 1 + 0.01 * x, 2, 100, [[-1, -1], [0, -1], [-1, 0], [0, 0]]);
  const s = new GroundSurface(field, IDENTITY, 1);
  const deck = s.addDeck(syntheticDeck());
  assert.deepEqual(deck.span, [8, 32]);
  assert.ok(Math.abs(deck.ends[0] - s.ground(0, 0)) < 1e-9 && Math.abs(deck.ends[1] - s.ground(40, 0)) < 1e-9);
  assert.equal(s.height(4, 0), s.ground(4, 0), 'approaches are relief only');
  for (const y of [0, 3.9]) {
    assert.ok(Math.abs(s.height(8.01, y) - s.ground(8.01, y)) < 0.01, 'no step where the deck starts');
    assert.ok(Math.abs(s.height(31.99, y) - s.ground(31.99, y)) < 0.01, 'no step where the deck ends');
  }
  assert.ok(Math.abs(s.height(20, 0) - (s.ground(20, 0) + 1.5)) < 0.02, 'crown is the measured height above the re-based approach chord');
  // Continuity along the axis: no jump bigger than the hump's slope allows.
  let worst = 0, at = 0; for (let x = -2; x < 42; x += 0.25) { const d = Math.abs(s.height(x + 0.25, 1) - s.height(x, 1)); if (d > worst) { worst = d; at = x; } }
  // Continuous: the steepest 0.25 m step is the ease taking up the 0.3 m approach ramp this flat test relief lacks.
  assert.ok(worst < 0.12, `max step ${worst} at x=${at}`);
  // Laterally: full height on the deck, blended to the ground within DECK_BLEND_M of the edge.
  assert.ok(Math.abs(s.height(20, 3.9) - s.height(20, 0)) < 1e-6);
  assert.ok(Math.abs(s.height(20, 4 + DECK_BLEND_M + 0.01) - s.ground(20, 4 + DECK_BLEND_M + 0.01)) < 1e-9);
  assert.ok(s.height(20, -20) === s.ground(20, -20));
  const pose = riderPose(s.height, 12, 0, [1, 0]);
  assert.ok(pose.pitch > 0.05, 'nose up on the way up');
});

test('measured deck body: outward side faces, a soffit/vault over water, abutments buried over land', () => {
  const field = flatField(() => 1, 2, 100, [[-1, -1], [0, -1], [-1, 0], [0, 0]]);
  const s = new GroundSurface(field, IDENTITY, 1);
  const deck = s.addDeck(syntheticDeck());
  const water = (x: number) => x > 12 && x < 28;
  const body = measuredDeckBody(deck, s.ground, x => water(x), -1.77);
  const f = faces(body);
  assert.ok(f.length > 100);
  for (const { n, c } of f) {
    if (Math.abs(n[2]) > Math.hypot(n[0], n[1]) || Math.abs(n[1]) < Math.abs(n[0])) continue; // tops / soffits / post sides
    // The deck edge (side faces, the plinth's outer face) faces out; the plinth's inner face (RAILING.plinthWidth in) faces the road.
    if (Math.abs(c[1]) > 3.99) assert.ok(Math.sign(n[1]) === Math.sign(c[1]), `side face at y=${c[1].toFixed(2)} faces outward`);
    else if (Math.abs(Math.abs(c[1]) - (4 - RAILING.plinthWidth)) < 0.01) assert.ok(Math.sign(n[1]) === -Math.sign(c[1]), `parapet inner face at y=${c[1].toFixed(2)} faces the road`);
  }
  let lowest = Infinity;
  for (let i = 0; i < body.positions.length; i += 3) if (!water(body.positions[i])) lowest = Math.min(lowest, body.positions[i + 2]);
  assert.ok(lowest <= -0.39, `land abutments go below the relief (${lowest})`);
  assert.ok(f.some(x => water(x.c[0]) && x.n[2] < 0), 'downward faces over water');
});

test('measured deck: the top fills the footprint, railings on both edges, abutments at the water, piers only over long spans', () => {
  const field = flatField(() => 1, 2, 100, [[-1, -1], [0, -1], [-1, 0], [0, 0]]);
  const s = new GroundSurface(field, IDENTITY, 1);
  const deck = s.addDeck(syntheticDeck());
  const water = (x: number) => x > 12 && x < 28;
  const top = measuredDeckTop(deck, s.height);
  const tf = faces(top);
  assert.ok(tf.length > 0 && tf.every(x => x.n[2] > 0), 'deck top faces up');
  // Every point of the deck span, edge to edge, is under the top (no water between road and railing).
  for (const x of [9, 14, 20, 26, 31]) for (const y of [-3.9, -2, 0, 2, 3.9]) {
    const hit = tf.some(t => Math.abs(t.c[0] - x) < 0.5 && Math.abs(t.c[1] - y) < 0.8);
    assert.ok(hit, `deck top covers (${x}, ${y})`);
  }
  for (const t of tf) assert.ok(Math.abs(t.c[2] - s.height(t.c[0], t.c[1]) - DECK_TOP_LIFT) < 0.05, 'top drapes on the surface');
  const info: DeckBuildInfo[] = [];
  const body = measuredDeckBody(deck, s.ground, x => water(x), -1.77, s.height, info);
  assert.equal(info.length, 1);
  // The kit (bridgeKit.ts): a masonry deck is an arch bridge, within the near budget, stone pillars at the ends and at least one between on each side (the iron railing runs between them).
  assert.equal(info[0].kind, 'arch');
  assert.ok(info[0].triangles <= KIT_BUDGET.near, `triangles ${info[0].triangles}`);
  assert.ok(info[0].railingPosts >= 2 * 3, `posts ${info[0].railingPosts}`);
  const f = faces(body);
  const railTop = f.filter(x => x.n[2] > 0 && Math.abs(x.c[0] - 20) < 1 && Math.abs(x.c[1]) > 3.5);
  assert.ok(railTop.some(x => x.c[2] > s.height(20, 0) + RAILING.height - 0.1), 'rails stand a railing height over the crown');
  assert.equal(info[0].abutments, 2, 'one abutment at each bank');
  // The outer springing faces stand a pier's width off the banks, facing the opening, down past the water.
  const abut = f.filter(x => Math.abs(x.n[2]) < 1e-6 && Math.abs(x.c[1]) < 3 && Math.abs(x.n[0]) > Math.abs(x.n[1]) * 10 && (Math.abs(x.c[0] - 12) < 1.1 || Math.abs(x.c[0] - 28) < 1.1));
  assert.ok(abut.length >= 2 && abut.every(x => Math.sign(x.n[0]) === (x.c[0] < 20 ? 1 : -1)), 'abutments face the water');
  let lowest = Infinity; for (let i = 0; i < body.positions.length; i += 3) if (Math.abs(body.positions[i] - 12) < 0.6) lowest = Math.min(lowest, body.positions[i + 2]);
  assert.ok(lowest <= -1.77 - 0.3, `abutment reaches below the water (${lowest})`);
  // 16 m of measured water (over PIER_SPAN_M): three arches on two piers.
  assert.equal(info[0].piers, 2);
  assert.equal(info[0].arches, 3);
  const narrow = syntheticDeck(); narrow.water = [15, 25];
  const short: DeckBuildInfo[] = [];
  measuredDeckBody(s.addDeck(narrow), s.ground, x => x > 15 && x < 25, -1.77, s.height, short);
  assert.deepEqual([short[0].piers, short[0].arches], [0, 1], '10 m of water: one arch, no piers');
  // A 30 m span: three arches as well (five only past 60 m).
  const long = syntheticDeck(); long.water = [5, 35]; long.deck = [4, 36];
  const wide = (x: number) => x > 5 && x < 35;
  const info2: DeckBuildInfo[] = [];
  measuredDeckBody(s.addDeck(long), s.ground, x => wide(x), -1.77, s.height, info2);
  assert.ok(info2[0].piers === 2 && info2[0].arches === 3, JSON.stringify(info2[0]));
});

test('deck widths (ride review J6, BRU0063): the outline widens the deck over the water only, the top stays under the bands on land', () => {
  const field = flatField(() => 1, 2, 100, [[-1, -1], [0, -1], [-1, 0], [0, 0]]);
  const s = new GroundSurface(field, IDENTITY, 1);
  // A 4 m road on an outline 12 m to its left over a deck span 8–32 m, the water only 14–26 m (BRU0063's span runs 4–10 m past its water).
  const p = syntheticDeck(); p.sides = [12, 4]; p.water = [14, 26];
  const deck = s.addDeck(p);
  const water = (x: number) => x > 14 && x < 26;
  const at = (x: number) => p.s.findIndex(v => v >= x);
  const w = deckWidths(deck, (x) => water(x));
  assert.equal(w.left[at(20)], 12, 'over the water: the outline');
  assert.equal(w.left[at(10)], 4, 'over land in the deck span: the road half-width, not the outline');
  assert.ok(w.left[at(13.5)] === 12, 'within WIDEN_PAST_WATER_M of the water: the outline (the deck lands on the quay)');
  assert.equal(w.right[at(20)], 4);
  // The top: no vertex past the road on land, the outline over the water.
  const top = measuredDeckTop(deck, s.height, 4, 2, undefined, w);
  let landMax = 0, waterMax = 0;
  for (let i = 0; i < top.positions.length; i += 3) {
    const x = top.positions[i], y = top.positions[i + 1];
    if (x < 13 - WIDEN_PAST_WATER_M || x > 27 + WIDEN_PAST_WATER_M) landMax = Math.max(landMax, y); else waterMax = Math.max(waterMax, y);
  }
  assert.ok(landMax <= 4 + 1e-9 && waterMax > 11.9, `top reaches ${landMax.toFixed(2)} m on land, ${waterMax.toFixed(2)} m over water`);
  // With the street bands: past the span (land not culled) the road part is clipped to the band (1 m either side); inside it keeps the road (no hole).
  const band = bandCorridor([{ points: [[0, 0], [40, 0]], half: 1 }]);
  const wb = deckWidths(deck, (x) => water(x), band);
  assert.ok(Math.abs(wb.left[at(4)] - (1 + BAND_MARGIN_M + BAND_MARGIN_M)) < WIDTH_PROBE_M + 1e-9 && wb.left[at(10)] === 4 && wb.left[at(20)] === 12, `banded: ${wb.left[at(4)]} past the span, ${wb.left[at(10)]} on land in it, ${wb.left[at(20)]} over water`);
  // Without an outline (no sides) and no bands the widths are the road's: the top is byte-identical to the unclipped one.
  const plain = s.addDeck(syntheticDeck());
  assert.deepEqual(measuredDeckTop(plain, s.height, 4, 2, undefined, deckWidths(plain, (x) => water(x))), measuredDeckTop(plain, s.height));
});

test('flush deck (ride review J8, BRU0124): a kerb and a heavy top rail, the water under it left open', () => {
  const field = flatField(() => 1, 2, 100, [[-1, -1], [0, -1], [-1, 0], [0, 0]]);
  const s = new GroundSurface(field, IDENTITY, 1);
  const flat = syntheticDeck(); flat.family = 'steel-deck';
  for (let i = 0; i < flat.h.length; i++) flat.h[i] = flat.s[i] >= 8 && flat.s[i] <= 32 ? 0.35 * Math.sin(Math.PI * (flat.s[i] - 8) / 24) : 0;
  flat.water = [15, 25];
  const humped = syntheticDeck(); humped.family = 'steel-deck';
  const d0 = s.addDeck(flat), d1 = s.addDeck(humped);
  assert.ok(isFlushDeck(d0) && !isFlushDeck(d1), 'a 0.3 m crown is flush, a 1.2 m hump is not');
  const water = (x: number) => x > 15 && x < 25; // 10 m: one opening, no piers
  // The plinth's top face: its height over the deck edge at mid-span.
  const kerbTop = (m: MeshArrays) => {
    let best = 0;
    for (const { n, c } of faces(m)) if (n[2] > 0.9 && Math.abs(c[0] - 20) < 2 && Math.abs(c[1]) > 3.5 && Math.abs(c[1]) < 4) best = Math.max(best, c[2] - s.height(c[0], Math.sign(c[1]) * 4));
    return best;
  };
  const flushBody = measuredDeckBody(d0, s.ground, x => water(x), -1.77, s.height), humpBody = measuredDeckBody(d1, s.ground, x => water(x), -1.77, s.height);
  assert.ok(kerbTop(flushBody) >= FLUSH_PARAPET.kerb - 0.02, `flush kerb ${kerbTop(flushBody).toFixed(2)} m`);
  assert.ok(kerbTop(humpBody) < FLUSH_PARAPET.kerb - 0.05, `humped deck keeps its plinth (${kerbTop(humpBody).toFixed(2)} m)`);
  // Open under the deck: over the water's middle no wall across the canal stands between the water and the deck (vault and soffit are the opening).
  const zDeck = s.height(20, 0);
  for (const { n, c } of faces(flushBody)) if (Math.abs(c[0] - 20) < 3 && Math.abs(c[1]) < 3 && Math.abs(n[0]) > 3 * Math.hypot(n[1], n[2])) assert.ok(c[2] > zDeck - 0.5 || c[2] < -1.77, `face at z ${c[2].toFixed(2)} closes the opening`);
});

test('parapet runs (user 2026-10-16, BRU0160): a side whose edge turns in at the span end stops before it; untouched widths change nothing', () => {
  const field = flatField(() => 1, 2, 100, [[-1, -1], [0, -1], [-1, 0], [0, 0]]);
  const s = new GroundSurface(field, IDENTITY, 1);
  const p = syntheticDeck(); p.sides = [12, 4];
  const deck = s.addDeck(p);
  const n = p.s.length, left = new Float64Array(n), right = new Float64Array(n);
  for (let i = 0; i < n; i++) { const on = p.s[i] >= 8 && p.s[i] <= 32; left[i] = on ? 12 : 2; right[i] = on ? 4 : 2; }
  assert.equal(parapetRuns(deck, { left: left.slice(), right: right.slice() }), undefined, 'the deck ends on stations: nothing turns in');
  // Past a skewed quay the last two stations pull the left edge back toward the road (9, then 5 m).
  const at = (x: number) => p.s.findIndex(v => v >= x);
  left[at(31.5)] = 9; left[at(32)] = 5;
  const runs = parapetRuns(deck, { left, right })!;
  assert.deepEqual(runs[0], [8, 31], 'the left parapet ends on the last station at the outline');
  assert.deepEqual(runs[1], [8, 32], 'the right parapet keeps the span');
});

test('canal-mouth class (BRU0160): flush, wider than long, pre-1940: brick-rail parapet and a flat girder opening; a humped or narrow deck is not', () => {
  const field = flatField(() => 1, 2, 100, [[-1, -1], [0, -1], [-1, 0], [0, 0]]);
  const s = new GroundSurface(field, IDENTITY, 1);
  const p = syntheticDeck(); p.family = 'steel-deck'; p.deck = [17, 23]; p.water = [17.5, 22.5]; p.sides = [16, 8];
  for (let i = 0; i < p.h.length; i++) p.h[i] = 0;
  const deck = s.addDeck(p), classic = { material: 'steel' as const, classic: true, light: false, movable: false };
  assert.ok(canalMouth(deck, true, 7, classic), '24 m across a 6 m span');
  assert.ok(!canalMouth(deck, false, 7, classic), 'not flush');
  assert.ok(!canalMouth(deck, true, 7, { ...classic, classic: false }), 'post-war steel');
  const narrow = syntheticDeck(); narrow.family = 'steel-deck'; narrow.deck = [17, 23]; narrow.water = [17.5, 22.5];
  assert.ok(!canalMouth(s.addDeck(narrow), true, 7, classic), 'an 8 m deck is not a street over a mouth');
  assert.deepEqual(mouthFacts(null, false, 5), { named: false, parapet: 'brick-rail', arches: 1, shapes: ['flat'] });
  assert.deepEqual(mouthFacts({ named: true, parapet: 'iron-rail', arches: 3 }, false, 5), { named: true, parapet: 'iron-rail', arches: 3 }, 'measured facts win');
  assert.deepEqual(mouthFacts(null, true, 5), { named: false, parapet: 'brick-rail' }, 'a masonry mouth keeps its arch');
});

test('way decks (user 2026-10-16, Jan Evertsenstraat): a bridge way over water with no deck gets one; parallel ways share it; claimed or dry ways do not', () => {
  // A canal 10 m wide along y (x 20..30); a carriageway along x at y = 0 and cycle paths at y = ±9.
  const wet = (x: number) => x > 20 && x < 30;
  const road: [number, number][] = [[12, 0], [38, 0]], north: [number, number][] = [[12, 9], [38, 9]], south: [number, number][] = [[12, -9], [38, -9]];
  const p = wayDeckProfile('OSM1', 'test', road, 6, wet, () => false)!;
  assert.ok(p && Math.abs(p.water![1] - p.water![0] - 9) < 1.01 && Math.abs(p.x[0] + p.water![0] - 20.5) < 0.6, `water run ${p?.water} from x ${p?.x[0]}`);
  assert.ok(p.deck[0] < p.water![0] && p.deck[1] > p.water![1] && p.h.every(v => v === 0), 'a flush deck over the water plus the abutments');
  assert.equal(wayDeckProfile('OSM1', 'test', road, 6, wet, (x) => x > 24 && x < 26), null, 'another bridge there');
  assert.equal(wayDeckProfile('OSM1', 'test', [[0, 0], [15, 0]], 6, wet, () => false), null, 'no water crossed');
  const g = wayDeckGroups([{ id: 1, name: '', points: road, halfWidth: 6 }, { id: 2, name: '', points: north, halfWidth: 1.5 }, { id: 3, name: '', points: south, halfWidth: 1.5 }], wet, () => false);
  assert.equal(g.profiles.length, 1, 'one deck for the three ways');
  assert.deepEqual(g.covered.sort(), [1, 2, 3]);
  assert.ok(Math.abs(g.profiles[0].halfWidth[0] - 10.5) < 1e-9 && Math.abs(g.profiles[0].y[0]) < 1e-9, `half ${g.profiles[0].halfWidth[0]}`);
});

test('way decks over consecutive ways (Satellietbaan OSM 24343390 + 1252138995): bridge ways meeting end to end join before profiling; a turn or a gap keeps them apart', () => {
  // A 40 m water (x 20..60); the bridge mapped as two ways meeting mid-span at x 40, the second drawn backwards.
  const wet = (x: number) => x > 20 && x < 60;
  const a = { id: 1, name: 'Satellietbaan', points: [[12, 0], [40, 0]] as [number, number][], halfWidth: 4 };
  const b = { id: 2, name: '', points: [[68, 0], [40.4, 0.1]] as [number, number][], halfWidth: 5 };
  assert.equal(wayDeckProfile('OSM1', '', a.points, 4, wet, () => false), null, 'alone each ends over the water');
  assert.equal(wayDeckGroups([a, b], wet, () => false).profiles.length, 0, 'unjoined: no deck');
  const j = joinChains([a, b]);
  assert.equal(j.ways.length, 1);
  assert.deepEqual(j.members.get(1), [1, 2]);
  assert.equal(j.ways[0].halfWidth, 5, 'the wider half width');
  assert.deepEqual(j.ways[0].points.at(-1), [68, 0], 'the reversed second way continues the first');
  assert.ok(wayDeckGroups(j.ways, wet, () => false).profiles.length === 1, 'the joined way gets a deck');
  const turn = { ...b, points: [[40, 0.5], [40, 14]] as [number, number][] };
  assert.equal(joinChains([a, turn]).ways.length, 2, 'a 90° turn (a side street) is not the same bridge');
  const gap = { ...b, points: [[42, 0], [68, 0]] as [number, number][] };
  assert.equal(joinChains([a, gap]).ways.length, 2, 'a 2 m gap is not a joint');
  for (const ways of [[a, b], [a, turn], [a, gap], [b, a]]) assert.deepEqual(joinChains(ways, true), joinChains(ways), 'indexed: the same joins');
});

test('joinChains indexed (?loadSlice ground) joins exactly as the plain scan: chains, reversed pieces, forks, turns, near misses', () => {
  let seed = 7;
  const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  for (let trial = 0; trial < 40; trial++) {
    const ways: { id: number; name: string; points: [number, number][]; halfWidth: number }[] = [];
    let id = 1;
    const chains = 3 + Math.floor(rnd() * 25);
    for (let c = 0; c < chains; c++) {
      let x = rnd() * 300, y = rnd() * 300, ang = rnd() * Math.PI * 2;
      const pieces = 1 + Math.floor(rnd() * 4);
      for (let k = 0; k < pieces; k++) {
        const pts: [number, number][] = [[x, y]];
        for (let m = 0; m < 3; m++) { x += Math.cos(ang) * 6; y += Math.sin(ang) * 6; pts.push([x, y]); }
        ways.push({ id: id++, name: rnd() < 0.5 ? `n${c}` : '', points: rnd() < 0.4 ? pts.reverse() : pts, halfWidth: 2 + Math.floor(rnd() * 4) });
        // The next piece starts within ~1.3 m of this end (some miss CHAIN_JOIN_M) and turns by up to ~50° (some past CHAIN_TURN).
        x += (rnd() - 0.5) * 1.8; y += (rnd() - 0.5) * 1.8; ang += (rnd() - 0.5) * 1.8;
        // Sometimes a fork: a second piece from the same end.
        if (rnd() < 0.15) ways.push({ id: id++, name: '', points: [[x, y], [x + 6 * Math.cos(ang + 0.2), y + 6 * Math.sin(ang + 0.2)]], halfWidth: 3 });
      }
    }
    // Shuffle so chains are not in order.
    for (let i = ways.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [ways[i], ways[j]] = [ways[j], ways[i]]; }
    assert.deepEqual(joinChains(ways, true), joinChains(ways), `trial ${trial}`);
  }
});

test('way decks at the road edge (motorway viaducts OSM 7382983, 7041280; Jan Evertsenstraat): the sides reach the roads-v1 surfaces\' outer edges; no surface keeps the way half-width', () => {
  // A canal x 20..30; a carriageway way along x at y = 0 drawn 3 m half-wide, the carriageway polygon y −2..7.5.
  const wet = (x: number) => x > 20 && x < 30;
  const p = wayDeckProfile('OSM1', '', [[12, 0], [38, 0]], 3, wet, () => false)!;
  const sides = roadEdgeSides(p, (_x, y) => y > -2 && y < 7.5);
  assert.ok(sides && Math.abs(sides[0] - 7.5) < 0.3 && Math.abs(sides[1] - 3) < 1e-9, `sides ${sides}`);
  assert.equal(roadEdgeSides(p, () => false), undefined, 'no carriageway: the way half-width');
  assert.equal(roadEdgeSides(p, (_x, y) => Math.abs(y) < 3.1), undefined, 'the way already reaches its edge');
  // The Jan Evertsenstraat: the group's half-width 12 m lands on the cycle path and footway, past a tram bed without a
  // polygon (y 5..8); the walk starts there and reaches the footway's edge at 15 m on both sides.
  const wide = wayDeckProfile('OSM1', '', [[12, 0], [38, 0]], 12, wet, () => false)!;
  const both = roadEdgeSides(wide, (_x, y) => Math.abs(y) < 5 || (Math.abs(y) > 8 && Math.abs(y) < 15));
  assert.ok(both && both.every(w => Math.abs(w - 15) < 0.3), `sides ${both}`);
});

test('way decks over a hole (Jan Evertsenstraat, OSM 323258135): the deck runs on over an underpass past the water to the bank, level; a slope that never climbs back keeps the deck', () => {
  // The canal x 20..30; the bridge way 12..45; the relief 1 m on the west bank, an underpass hole at −1 from the water to
  // x 50, the bank at 0.8 beyond.
  const wet = (x: number) => x > 20 && x < 30;
  const road: [number, number][] = [[12, 0], [45, 0]];
  const hole = (x: number) => (x <= 20 ? 1 : x < 50 ? -1 : 0.8);
  const p = wayDeckProfile('OSM1', 'test', road, 6, wet, () => false, hole)!;
  const end = p.x[0] + p.deck[1];
  assert.ok(end > 49 && end < 53, `deck ends at x ${end.toFixed(1)} (the bank at 50)`);
  assert.ok(p.under && p.under.length === 1 && Math.abs(p.x[0] + p.under[0][0] - 30) < 0.6, `hole past the water ${JSON.stringify(p.under)}`);
  // Without the relief (or a way ending at the water): as before.
  const before = wayDeckProfile('OSM1', 'test', road, 6, wet, () => false)!;
  assert.ok(Math.abs(before.x[0] + before.deck[1] - 31) < 0.6 && !before.under, 'no relief: the water plus the abutment');
  // A slope away from the water that never climbs back (a dike down to a polder): no hole.
  const slope = (x: number) => (x <= 20 ? 1 : -1);
  assert.ok(!wayDeckProfile('OSM1', 'test', road, 6, wet, () => false, slope)!.under, 'a slope keeps the deck');
  // A way that ends at the water: the bank beside it is not under the bridge.
  assert.ok(!wayDeckProfile('OSM1', 'test', [[12, 0], [31, 0]], 6, wet, () => false, hole)!.under, 'the way ends at the quay');
});

test('way decks over a hole run on to the top of the bank (Lelylaan, OSM 7382983, 07ec0473): not half-way up its climb', () => {
  // The canal x 20..30; the bridge way 12..45; the west bank 1, the underpass −1.5 to x 45, then the DTM climbs at 40 %
  // to 3 at x 56.25 (an embankment the ground filter dropped), level beyond.
  const wet = (x: number) => x > 20 && x < 30;
  const road: [number, number][] = [[12, 0], [45, 0]];
  const climb = (x: number) => (x <= 20 ? 1 : x < 45 ? -1.5 : Math.min(3, -1.5 + 0.4 * (x - 45)));
  const p = wayDeckProfile('OSM1', 'test', road, 6, wet, () => false, climb)!;
  const end = p.x[0] + p.deck[1];
  assert.ok(end > 56 && end < 59, `deck ends at x ${end.toFixed(1)} (the top of the climb at 56.25)`);
  // HOLE_CLIMB_GRADE off: the first station within HOLE_M of the west bank, half-way up (x ~ 49).
  const before = wayDeckProfile('OSM1', 'test', road, 6, wet, () => false, climb, false, false)!;
  const was = before.x[0] + before.deck[1];
  assert.ok(was > 48 && was < 52, `without the climb rule the deck ends at x ${was.toFixed(1)}`);
  // A bank that climbs at an approach grade (8 %) stops where it did.
  const gentle = (x: number) => (x <= 20 ? 1 : x < 45 ? -1.5 : Math.min(3, -1.5 + 0.08 * (x - 45)));
  const g = wayDeckProfile('OSM1', 'test', road, 6, wet, () => false, gentle)!, gb = wayDeckProfile('OSM1', 'test', road, 6, wet, () => false, gentle, false, false)!;
  assert.equal(g.deck[1], gb.deck[1], 'a gentle bank keeps its end');
});

test('movable leaves from the OSM way (ride review P4, BRU0237): a 12.7 m movable stretch on a 21.5 m footprint is a double bascule at its heels', () => {
  // The footprint along +x (0–21.5 m, 6 m wide), the movable way 4.4–17.1 m, the fixed ways beyond it.
  const ring: Vec2[] = [[0, -3], [21.5, -3], [21.5, 3], [0, 3]];
  const moving: Vec2[][] = [[[4.4, 0.2], [17.1, -0.1]]];
  const plan = movableLeaves(ring, [1, 0], moving)!;
  const c = 21.5 / 2;
  assert.ok(plan.double, 'longer than FRAME.maxLeaf: two leaves');
  assert.ok(Math.abs(plan.leaves[0][0] + c - 4.4) < 1e-6 && Math.abs(plan.leaves[1][1] + c - 17.1) < 1e-6, `leaves ${JSON.stringify(plan.leaves)}`);
  assert.ok(Math.abs(plan.leaf - 6.35) < 1e-6);
  // The guess from the footprint alone: one 9 m leaf, one portal.
  assert.equal(movableFrame(ring, () => 0.5, [[[-2, 0], [24, 0]]]).units, 1);
  assert.equal(movableFrame(ring, () => 0.5, [[[-2, 0], [24, 0]]], 0.02, true, plan).units, 2);
  // A short stretch is one leaf at the heel; no movable way, or one beside the footprint, gives no plan.
  const single = movableLeaves(ring, [1, 0], [[[6, 0], [13, 0]]])!;
  assert.ok(!single.double && Math.abs(single.leaves[0][0] + c - 6) < 1e-6 && Math.abs(single.leaves[0][1] + c - 13) < 1e-6);
  assert.equal(movableLeaves(ring, [1, 0], []), null);
  assert.equal(movableLeaves(ring, [1, 0], [[[4, 20], [17, 20]]]), null);
  // The kit draws the leaves where the way says: flatDeckBody takes them through opts.movableWays (byte-identical without).
  const water = (x: number) => x > 3 && x < 18.5;
  assert.deepEqual(flatDeckBody(ring, () => 0.5, water, 0.02, 0.45, { axis: [1, 0] }), flatDeckBody(ring, () => 0.5, water, 0.02, 0.45, { axis: [1, 0], movableWays: [] }));
});

test('deck grade clamp: spikes over 1:8 come out, the crown stays', () => {
  const s = Float64Array.from({ length: 41 }, (_, i) => i * 0.5), h = Float64Array.from(s, v => 1 - Math.abs(v - 10) * 0.05);
  h[10] += 0.4; // a parked van on the DSM
  const out = clampDeckGrade(s, h, [2, 18], DECK_MAX_GRADE);
  assert.ok(out[10] < h[10] - 0.3, 'the spike is gone');
  assert.ok(Math.abs(Math.max(...out) - 1) < 1e-9, 'the crown is kept');
  assert.equal(out[0], h[0], 'outside the deck span untouched');
});

test('movable frame: one portal unit across the crossing axis, two on a long double bascule', () => {
  const ring: Vec2[] = [[0, -4], [14, -4], [14, 4], [0, 4]];
  const one = movableFrame(ring, () => 0.5);
  assert.equal(one.units, 1);
  let zMax = -Infinity, yMax = 0; for (let i = 0; i < one.mesh.positions.length; i += 3) { zMax = Math.max(zMax, one.mesh.positions[i + 2]); yMax = Math.max(yMax, Math.abs(one.mesh.positions[i + 1])); }
  assert.ok(zMax > 0.5 + FRAME.postHeight && zMax < 0.5 + FRAME.postHeight + 1.2, `frame top ${zMax}`);
  assert.ok(yMax > 4.3 && yMax < 5.2, `posts stand beside the deck (|y| ${yMax})`);
  // A footprint 8 m long but 20 m wide, with the road along +y through it: the posts go either side of the road, not of the long axis.
  const squat: Vec2[] = [[0, 0], [20, 0], [20, 8], [0, 8]];
  const across = movableFrame(squat, () => 0, [[[10, -5], [10, 13]]]);
  let xs = [Infinity, -Infinity]; for (let i = 0; i < across.mesh.positions.length; i += 3) { xs = [Math.min(xs[0], across.mesh.positions[i]), Math.max(xs[1], across.mesh.positions[i])]; }
  assert.ok(xs[0] < 0 && xs[1] > 20, 'posts outside the 20 m width');
  const dbl = movableFrame([[0, -4], [40, -4], [40, 4], [0, 4]], () => 0);
  assert.equal(dbl.units, 2);
});

test('flat deck: draped top, fascia only over water', () => {
  const ring: Vec2[] = [[0, -4], [20, -4], [20, 4], [0, 4]];
  const { top, body } = flatDeckBody(ring, () => 0.5, (x) => x > 5 && x < 15);
  for (const { n, c } of faces(top)) { assert.ok(n[2] > 0); assert.ok(Math.abs(c[2] - 0.52) < 1e-6); }
  const sides = faces(body).filter(x => Math.abs(x.n[2]) < 1e-9 && Math.abs(Math.abs(x.c[1]) - 4) < 1e-6);
  assert.ok(sides.length > 0 && sides.every(x => x.c[0] > 4 && x.c[0] < 16), 'fascia only along the water');
  for (const x of sides) assert.ok(Math.sign(x.n[1]) === Math.sign(x.c[1]), 'fascia faces out');
  // Railings along the water edges only, posts inside the footprint.
  const { railingPosts } = flatDeckBody(ring, () => 0.5, (x) => x > 5 && x < 15);
  assert.ok(railingPosts >= 2 * 5 && railingPosts <= 2 * 8, `posts ${railingPosts}`);
  for (let i = 0; i < body.positions.length; i += 3) if (body.positions[i + 2] > 0.6) assert.ok(body.positions[i] > 4 && body.positions[i] < 16 && Math.abs(body.positions[i + 1]) <= 4 + 1e-6, 'railing parts stay on the water edges');
});

// ------------------------------------------------------------- drape
test('ribbons, walls and caps are wound the way they face', () => {
  const h = (x: number, y: number) => 0.1 * x + 0.05 * y;
  const m = emptyMesh();
  ribbon(m, [[0, 0], [10, 0], [20, 5]], 1, 4, h, 0.03, { step: 2 });
  for (const { n, c } of faces(m)) { assert.ok(n[2] > 0, 'ribbon faces up'); assert.ok(Math.abs(c[2] - h(c[0], c[1]) - 0.03) < 0.05); }
  const w = emptyMesh(); edgeWall(w, [[0, 0], [10, 0]], 2, () => 0, 0.14, 0, 1);
  for (const { n } of faces(w)) assert.ok(n[1] > 0 && Math.abs(n[2]) < 1e-9, 'facing +1 is the left (+y) side');
  const r = emptyMesh(); edgeWall(r, [[0, 0], [10, 0]], -2, () => 0, 0.14, 0, -1);
  for (const { n } of faces(r)) assert.ok(n[1] < 0);
  const cap = emptyMesh(); endCap(cap, [10, 0], [1, 0], 0, 2, () => 0, 0.14, 0, true);
  for (const { n } of faces(cap)) assert.ok(n[0] > 0, 'forward cap faces forward');
  const tri = emptyMesh(); drapeTriangles(tri, [0, 0, 20, 0, 0, 20], [0, 2, 1], h, 0.01, 3);
  assert.ok(faces(tri).length >= 49 && faces(tri).every(f => f.n[2] > 0), 'subdivided and turned up');
  const grid = reliefGrid(0, 0, 20, 20, 5, h, (x) => x < 10);
  assert.equal(grid.indices.length / 3, 2 * 2 * 4);
});

test('cutIntervals removes station ranges and keeps the rest', () => {
  const pieces = cutIntervals([[0, 0], [100, 0]], [[10, 20], [15, 30], [90, 120]]);
  assert.deepEqual(pieces.map(p => [p[0][0], p[p.length - 1][0]]), [[0, 10], [30, 90]]);
});

// ------------------------------------------------------------- OSM cross-sections + streets
test('cross-sections use tags first and priors second', () => {
  assert.equal(parseMetres('3,5 m'), 3.5); assert.equal(parseMetres('wide'), null);
  const tagged = crossSection({ highway: 'residential', width: '7', sidewalk: 'left', cycleway: 'lane' })!;
  assert.equal(tagged.bands[0].width, 7); assert.equal(tagged.source.width, 'tag');
  assert.deepEqual(tagged.bands.filter(b => b.kind === 'sidewalk').map(b => Math.sign(b.offset)), [1]);
  assert.equal(tagged.bands.filter(b => b.kind === 'cycle_lane').length, 2);
  const lanes = crossSection({ highway: 'primary', lanes: '2', oneway: 'yes', sidewalk: 'separate', 'cycleway:right': 'track' })!;
  assert.equal(lanes.bands[0].width, 6.4); assert.equal(lanes.source.width, 'lanes');
  assert.equal(lanes.bands.filter(b => b.kind === 'sidewalk').length, 0, 'separately mapped sidewalks are not doubled');
  const track = lanes.bands.find(b => b.kind === 'cycle_track')!;
  assert.ok(track.offset < 0 && track.raised > 0);
  const prior = crossSection({ highway: 'residential' })!;
  assert.equal(prior.source.sidewalk, 'prior'); assert.equal(prior.bands.filter(b => b.kind === 'sidewalk').length, 2);
  assert.equal(crossSection({ highway: 'service', tunnel: 'yes' }), null);
  assert.equal(crossSection({ highway: 'platform' }), null);
  const zebra = crossSection({ highway: 'footway', footway: 'crossing', crossing: 'zebra' })!;
  assert.equal(zebra.paint.length, 1);
  assert.equal(crossSection({ highway: 'footway', footway: 'crossing', crossing: 'traffic_signals' })!.paint.length, 0);
  assert.equal(crossSection({ highway: 'cycleway' })!.bands[0].surface, 'cycle');
  assert.equal(areaKind({ highway: 'pedestrian', area: 'yes' }), 'square');
  assert.equal(areaKind({ leisure: 'park' }), 'park');
});

test('raised sidewalks stop at a side street on their side only; bands drape onto decks', () => {
  const field = flatField(() => 1, 2, 100, [[-1, -1], [0, -1], [-1, 0], [0, 0]]);
  const s = new GroundSurface(field, IDENTITY, 1);
  s.addDeck(syntheticDeck());
  const ll = (p: Vec2): [number, number] => p as [number, number];
  const ways = prepareWays([
    { id: 1, tags: { highway: 'residential', sidewalk: 'both' }, g: [[-40, 0], [0, 0], [40, 0], [60, 0]] },
    { id: 2, tags: { highway: 'residential', sidewalk: 'no' }, g: [[0, 0], [0, 40]] }, // side street to the left at x = 0
  ], p => ll(p as Vec2));
  const streets = buildStreets(ways, s.height);
  // Left sidewalk (y ≈ +3.5) has a gap around x = 0; the right one does not.
  const kerbX = (side: number) => faces(streets.paving).filter(f => Math.sign(f.c[1]) === side && Math.abs(f.c[0]) < 2).length;
  assert.equal(kerbX(1), 0, 'left sidewalk cut at the side street');
  assert.ok(kerbX(-1) > 0, 'right sidewalk continues');
  // The carriageway over the deck carries the hump.
  const onDeck = faces(streets.klinker).filter(f => Math.abs(f.c[0] - 20) < 1 && Math.abs(f.c[1]) < 2);
  assert.ok(onDeck.length > 0 && onDeck.every(f => Math.abs(f.c[2] - (s.height(f.c[0], f.c[1]) + LIFT.carriageway)) < 0.05));
  assert.ok(onDeck[0].c[2] > 1.1, 'carriageway is up on the crown');
  const route = routeRibbon([[-30, 0], [50, 0]], s.height);
  assert.ok(Math.max(...faces(route).map(f => f.c[2])) > 1.2, 'route ribbon rides over the hump');
});

test('junctions: one fill from the incoming cross-sections; lanes, paint and paths stop at its edge', () => {
  const flat = () => 0;
  const ll = (p: Vec2): [number, number] => p as [number, number];
  const ways = prepareWays([
    { id: 1, tags: { highway: 'tertiary', 'cycleway:both': 'lane', sidewalk: 'both' }, g: [[-60, 0], [0, 0], [60, 0]] },
    { id: 2, tags: { highway: 'residential', sidewalk: 'both' }, g: [[0, 0], [0, 60]] },
    { id: 3, tags: { highway: 'residential', sidewalk: 'both' }, g: [[0, -60], [0, 0]] },
    { id: 4, tags: { highway: 'cycleway' }, g: [[40, 40], [0, 0]] }, // a cycle path ending at the junction node
  ], p => ll(p as Vec2));
  const s = buildStreets(ways, flat);
  assert.equal(s.stats.junctions, 1);
  assert.equal(s.stats.corners, 4, 'four kerb corners');
  const inside = (m: MeshArrays, r: number) => faces(m).filter(f => Math.abs(f.c[0]) < r && Math.abs(f.c[1]) < r);
  // The junction box: tertiary road half (3 + 1.6 lanes) one way, residential half 2.6 the other.
  assert.equal(inside(s.cycle, 2.4).length, 0, 'no red in the junction: lanes and the cycle path end at its edge');
  assert.equal(inside(s.paint, 2.4).length, 0, 'no paint across the junction');
  assert.equal(inside(s.paving, 4.4).length, 0, 'sidewalks stop at the kerb corners');
  assert.ok(inside(s.asphalt, 2).length > 0, 'the junction is filled with the main road\'s asphalt');
  // Corner patches at kerb height join the two sidewalks at each corner.
  const corner = faces(s.paving).filter(f => f.c[0] > 2.6 && f.c[0] < 4.4 && f.c[1] > 4.6 && f.c[1] < 6.4);
  assert.ok(corner.length > 0 && corner.every(f => Math.abs(f.c[2] - (LIFT.raisedBase + 0.11)) < 1e-6), 'corner patch at kerb height');
  // A one-way fietsstraat has no centre line.
  assert.ok(!crossSection({ highway: 'residential', lanes: '2', cyclestreet: 'yes' })!.paint.some(p => p.offset === 0));
  assert.ok(crossSection({ highway: 'residential', lanes: '2' })!.paint.some(p => p.offset === 0));
});

test('a short carriageway lying inside a wider one draws nothing; cycle slivers left by a junction cut are dropped', () => {
  const flat = () => 0;
  const ll = (p: Vec2): [number, number] => p as [number, number];
  const ways = prepareWays([
    { id: 1, tags: { highway: 'primary', lanes: '4' }, g: [[-60, 0], [0, 0], [60, 0]] },
    { id: 2, tags: { highway: 'residential', sidewalk: 'both' }, g: [[0, 0], [0, 60]] },
    // De Clercqstraat's 13 m stub, mapped through the Rozengracht asphalt: klinker, 2.4 m wide, inside the wider road.
    { id: 3, tags: { highway: 'residential', oneway: 'yes' }, g: [[-13, 0.5], [0, 0.5]] },
    // A 12 m cycleway across a junction: the road's half-width cut either side leaves slivers under 3 m.
    { id: 4, tags: { highway: 'cycleway' }, g: [[-6, 8], [0, 8], [6, 8]] },
    { id: 5, tags: { highway: 'primary', lanes: '2' }, g: [[0, 8], [0, 50]] },
    { id: 6, tags: { highway: 'primary', lanes: '2' }, g: [[-60, 8], [0, 8]] },
    { id: 7, tags: { highway: 'primary', lanes: '2' }, g: [[0, 8], [60, 8]] },
  ], p => ll(p as Vec2));
  assert.deepEqual([...shadowedWays(ways)], [3], 'only the stub is a duplicate of the wider road');
  const s = buildStreets(ways, flat);
  assert.equal(faces(s.klinker).filter(f => f.c[0] < -3 && Math.abs(f.c[1] - 0.5) < 1.5).length, 0, 'no brown parallelogram on the asphalt');
  assert.equal(faces(s.cycle).filter(f => Math.abs(f.c[0]) < 6 && Math.abs(f.c[1] - 8) < 2).length, 0, 'no red sliver between the cuts');
});

test('area:highway areas draw as what they are: carriageway asphalt, red cycleway, platforms as tiles, verges as grass', () => {
  assert.equal(pavedAreaSurface({ hw: 'tertiary' }), 'asphalt');
  assert.equal(pavedAreaSurface({ hw: 'residential', surface: 'sett' }), 'klinker');
  assert.equal(pavedAreaSurface({ hw: 'cycleway' }), 'cycle');
  assert.equal(pavedAreaSurface({ hw: 'platform' }), 'paving');
  assert.equal(pavedAreaSurface({ hw: 'verge' }), 'park');
  assert.equal(pavedAreaSurface({}), 'square');
  assert.equal(pavedAreaSurface({ hw: 'something_new' }), 'square');
});

test('resident radius follows what the camera sees: chase stays on the base ring, the user\'s aerial shot grows, capped', () => {
  const chase = viewReachM(17, 60, 52.37);
  assert.ok(chase > 500 && chase < 1100, `chase reach ${chase.toFixed(0)} m`);
  assert.equal(residentRadius(chase, 1400, 2600), 1400);
  // zoom 15.8, pitch 76: ~285 m up, the top of the screen ~2.9 km past the rider.
  const aerial = viewReachM(15.8, 76, 52.37);
  assert.ok(aerial > 2500 && aerial < 3300, `aerial reach ${aerial.toFixed(0)} m`);
  assert.equal(residentRadius(aerial, 1400, 2600), 2600, 'capped');
  const mid = residentRadius(1900, 1400, 2600);
  assert.ok(mid > 1400 && mid < 2600 && (mid - 1400) % RADIUS_STEP_M === 0, `${mid}`);
  assert.equal(residentRadius(5000, 1400, 1400), 1400, 'no growth when the cap equals the base');
  assert.ok(viewReachM(15.8, 76, 52.37) > viewReachM(15.8, 60, 52.37), 'a steeper pitch sees further');
});

test('touch ring fits the iPad chase view: 464 m to the top corners, a 500 m ring, not the desktop 800 m (CANAL-RECALL-7)', () => {
  // The iPad profile at the Westerkerk (scripts/gpu-load-ipad.mjs): 1180×734, zoom 17.81, pitch 60. The script
  // measures 464 m from the map centre to the farthest unprojected corner; the formula must agree.
  const corner = viewCornerReachM(17.81, 60, 52.3745, 1180, 734);
  assert.ok(Math.abs(corner - 464) < 3, `corner reach ${corner.toFixed(1)} m`);
  assert.ok(corner > viewReachM(17.81, 60, 52.3745) * 734 / 900 * 0.99, 'the corner is past the top centre');
  assert.equal(touchResidentRadius(corner, 400, 2000), 500);
  // The desktop rule on the same view stepped to 800 m (6–7 resident cells): unchanged for desktops.
  assert.equal(residentRadius(viewReachM(17.81, 60, 52.3745), 400, 2000), 800);
  // Steps, base and cap.
  assert.equal(touchResidentRadius(100, 400, 2000), 400, 'never below the base');
  assert.equal(touchResidentRadius(5000, 400, 2000), 2000, 'capped from the air');
  assert.equal(touchResidentRadius(560, 400, 2000) % TOUCH_RADIUS_STEP_M, 0);
  // A phone in portrait sees less wide than an iPad in landscape.
  assert.ok(viewCornerReachM(17.81, 60, 52.37, 390, 844) < viewCornerReachM(17.81, 60, 52.37, 1180, 734));
});

test('touch ring reaches further only ahead of a moving rider', () => {
  assert.equal(touchAheadMarginM(0), 0);
  assert.equal(touchAheadMarginM(20), 80);
  assert.equal(touchAheadMarginM(500), TOUCH_AHEAD_MAX_M, 'capped');
  assert.ok(inTouchRing(560, 1, 500, 100), 'straight ahead: the margin applies');
  assert.ok(!inTouchRing(560, 0, 500, 100), 'beside: the plain disc');
  assert.ok(!inTouchRing(560, -1, 500, 100), 'behind: the plain disc');
  assert.ok(inTouchRing(480, -1, 500, 100), 'the disc itself always counts');
});

test('a phone holds the ground ahead of the camera, not the squares beside and behind it', () => {
  // The profiled ride: Prinsengracht heading south, zoom 16.1, pitch 60, 393 x 659.
  const half = viewHalfAngleDeg(16.1, 60, 52.374, 393, 659);
  assert.ok(half > 10 && half < 45, `corner at ${half}`);
  const at: [number, number] = [900, 500], south: [number, number] = [0, -1];
  const wanted = (halfDeg: number) => [-1, 0, 1].flatMap(j => [-1, 0, 1].filter(i => inViewSector([i * 1000, j * 1000, i * 1000 + 1000, j * 1000 + 1000], at, south, halfDeg, 1200)).map(i => `${i}_${j}`));
  assert.deepEqual(wanted(half + 20), ['0_-1', '1_-1', '0_0', '1_0'], 'ahead, both sides of the seam, and its own');
  assert.ok(!wanted(half + 45).includes('0_1'), 'nothing behind stays after a turn');
  assert.ok(inViewSector([0, 1000, 1000, 2000], at, south, 180, 1200), 'half a turn either side is the disc');
});

test('cell tiles partition a layer\'s triangles exactly once, each tile bounded by its own sphere', () => {
  // A 1 km strip of 2×2 m quads (two triangles each) over 0..1000 × 0..20.
  const nx = 500, ny = 10, pos: number[] = [], idx: number[] = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) pos.push(i * 2, j * 2, 0.1 * j);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
    idx.push(a, b, d, a, d, c);
  }
  const positions = new Float32Array(pos), indices = new Uint32Array(idx);
  assert.equal(splitIntoTiles(positions, indices, 1), null, 'one tile: keep the mesh');
  assert.equal(splitIntoTiles(positions, indices, 3, indices.length), null, 'below the minimum: keep the mesh');
  const tiles = splitIntoTiles(positions, indices, 3)!;
  assert.equal(tiles.length, 9, 'a 3×3 grid over the extent');
  assert.equal(tiles.reduce((n, t) => n + t.indices.length, 0), indices.length, 'every triangle once');
  const seen = new Set<string>();
  for (const t of tiles) {
    assert.ok(t.indices instanceof Uint32Array);
    for (let k = 0; k < t.indices.length; k += 3) {
      const key = `${t.indices[k]},${t.indices[k + 1]},${t.indices[k + 2]}`;
      assert.ok(!seen.has(key)); seen.add(key);
      for (let v = 0; v < 3; v++) {
        const o = t.indices[k + v] * 3, dist = Math.hypot(positions[o] - t.center[0], positions[o + 1] - t.center[1], positions[o + 2] - t.center[2]);
        assert.ok(dist <= t.radius + 1e-6, 'vertex inside its tile sphere');
      }
    }
    assert.ok(t.radius < 200, `a tile is about a third of the strip (${t.radius.toFixed(0)} m)`);
  }
  assert.ok(splitIntoTiles(positions, new Uint16Array(6).map((_, i) => idx[i]), 2)!.every(t => t.indices instanceof Uint16Array), 'keeps a 16-bit index');
});

// The one-pass scatter (#130) gives the per-tile rescan's tiles exactly: the same index order, centres and radii, with
// and without groups, 16- and 32-bit indices, an interleaved stride, NaN positions and an off-extent vertex.
test('cell tiles: the one-pass split equals the per-tile rescan exactly', () => {
  const reference = (positions: ArrayLike<number>, indices: Uint16Array | Uint32Array, n: number, stride: number, groups?: { start: number; count: number }[]) => {
    const triangles = indices.length / 3;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let i = 0; i < indices.length; i++) { const o = indices[i] * stride, x = positions[o], y = positions[o + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const w = Math.max(1e-6, x1 - x0), h = Math.max(1e-6, y1 - y0), tileOf = new Uint16Array(triangles), counts = new Uint32Array(n * n);
    const cellOf = (cx: number, cy: number) => Math.min(n - 1, Math.max(0, Math.floor((cy - y0) / h * n))) * n + Math.min(n - 1, Math.max(0, Math.floor((cx - x0) / w * n)));
    let groupTile: Int32Array | null = null;
    if (groups?.length) {
      let vertices = 0; for (const g of groups) vertices = Math.max(vertices, g.start + g.count);
      groupTile = new Int32Array(vertices).fill(-1);
      for (const g of groups) { if (!g.count) continue; let gx0 = Infinity, gy0 = Infinity, gx1 = -Infinity, gy1 = -Infinity;
        for (let v = g.start; v < g.start + g.count; v++) { const x = positions[v * stride], y = positions[v * stride + 1]; if (x < gx0) gx0 = x; if (x > gx1) gx1 = x; if (y < gy0) gy0 = y; if (y > gy1) gy1 = y; }
        groupTile.fill(cellOf((gx0 + gx1) / 2, (gy0 + gy1) / 2), g.start, g.start + g.count); }
    }
    for (let t = 0; t < triangles; t++) { const ia = indices[3 * t], a = ia * stride, b = indices[3 * t + 1] * stride, c = indices[3 * t + 2] * stride;
      const grouped = groupTile && ia < groupTile.length ? groupTile[ia] : -1;
      const k = grouped >= 0 ? grouped : cellOf((positions[a] + positions[b] + positions[c]) / 3, (positions[a + 1] + positions[b + 1] + positions[c + 1]) / 3);
      tileOf[t] = k; counts[k]++; }
    const out = [], Ctor = indices instanceof Uint16Array ? Uint16Array : Uint32Array;
    for (let k = 0; k < n * n; k++) {
      if (!counts[k]) continue;
      const idx = new Ctor(counts[k] * 3);
      let m = 0, bx0 = Infinity, by0 = Infinity, bz0 = Infinity, bx1 = -Infinity, by1 = -Infinity, bz1 = -Infinity;
      for (let t = 0; t < triangles; t++) { if (tileOf[t] !== k) continue;
        for (let v = 0; v < 3; v++) { const vi = indices[3 * t + v], o = vi * stride; idx[m++] = vi; const x = positions[o], y = positions[o + 1], z = positions[o + 2];
          if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y; if (z < bz0) bz0 = z; if (z > bz1) bz1 = z; } }
      out.push({ indices: idx, center: [(bx0 + bx1) / 2, (by0 + by1) / 2, (bz0 + bz1) / 2], radius: Math.hypot(bx1 - bx0, by1 - by0, bz1 - bz0) / 2, cell: k });
    }
    return out;
  };
  let seed = 7;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
  for (const [stride, vertices, triangles, n, bits, grouped] of [[3, 3000, 5000, 8, 32, false], [5, 2000, 4000, 4, 16, false], [3, 4000, 6000, 6, 32, true], [3, 50, 40, 8, 16, true]] as const) {
    const positions = new Float32Array(vertices * stride).map(() => rnd() * 1000 - 200);
    positions[7 * stride] = NaN; positions[11 * stride + 1] = 1e7;
    const indices = new (bits === 16 ? Uint16Array : Uint32Array)(triangles * 3).map(() => Math.floor(rnd() * vertices));
    const groups = grouped ? Array.from({ length: 40 }, (_, i) => ({ start: i * Math.floor(vertices / 50), count: i % 7 === 0 ? 0 : Math.floor(vertices / 60) })) : undefined;
    const got = splitIntoTiles(positions, indices, n, 0, stride, groups)!, want = reference(positions, indices, n, stride, groups);
    assert.equal(got.length, want.length);
    got.forEach((t, i) => {
      const r = want[i];
      assert.equal(t.cell, r.cell); assert.equal(t.indices.constructor, r.indices.constructor);
      assert.deepEqual([...t.indices], [...r.indices], `tile ${t.cell} index order`);
      assert.ok(t.center.every((c, j) => Object.is(c, r.center[j])) && Object.is(t.radius, r.radius), `tile ${t.cell} sphere`);
    });
  }
});

test('basemap ground layers take the own ground palette; buildings and labels are left alone', () => {
  const layers = [
    { id: 'background', type: 'background' }, { id: 'water', type: 'fill', 'source-layer': 'water' }, { id: 'waterway_river', type: 'line', 'source-layer': 'waterway' },
    { id: 'park', type: 'fill', 'source-layer': 'park' }, { id: 'road_minor', type: 'line', 'source-layer': 'transportation' }, { id: 'road_path_pedestrian', type: 'line', 'source-layer': 'transportation' },
    { id: 'building', type: 'fill', 'source-layer': 'building' }, { id: 'label_road', type: 'symbol', 'source-layer': 'transportation_name' },
  ];
  const by = Object.fromEntries(basemapGroundPatches(layers, groundPalette('default')).map(p => [`${p.id}:${p.property}`, p.value]));
  assert.equal(by['water:fill-color'], GROUND_TONES.water);
  assert.equal(by['waterway_river:line-color'], GROUND_TONES.water);
  assert.equal(by['road_minor:line-color'], `rgb(${STREET_GROUND.asphalt.base.join(',')})`);
  assert.equal(by['road_path_pedestrian:line-color'], `rgb(${STREET_GROUND.pavement.base.join(',')})`);
  assert.equal(by['park:fill-color'], `rgb(${GROUND_TONES.park.join(',')})`);
  assert.ok(by['background:background-color']);
  assert.ok(!Object.keys(by).some(k => k.startsWith('building') || k.startsWith('label_road')));
});

test('prior sidewalks are dropped where another mapped way lies (split carriageways, separate cycle paths)', () => {
  const ll = (p: Vec2): [number, number] => p as [number, number];
  const ways = resolvePriorSidewalks(prepareWays([
    { id: 1, tags: { highway: 'tertiary', oneway: 'yes' }, g: [[-50, 3.5], [50, 3.5]] },
    { id: 2, tags: { highway: 'tertiary', oneway: 'yes' }, g: [[50, -3.5], [-50, -3.5]] },
    { id: 3, tags: { highway: 'tertiary', oneway: 'yes', sidewalk: 'both' }, g: [[-50, 40], [50, 40]] },
    { id: 4, tags: { highway: 'tertiary', oneway: 'yes', sidewalk: 'both' }, g: [[50, 33], [-50, 33]] },
  ], p => ll(p as Vec2)));
  const sides = (id: number) => ways.find(w => w.id === id)!.section.bands.filter(b => b.kind === 'sidewalk').map(b => Math.sign(b.offset));
  assert.deepEqual(sides(1), [1], 'way 1 keeps only its outer (left, north) sidewalk');
  assert.deepEqual(sides(2), [1], 'way 2 (westbound) keeps its left (south) sidewalk');
  assert.deepEqual(sides(3).sort(), [-1, 1], 'tagged sidewalks stay');
});

test('street vocabulary: tram rails, cycle-path edge lines, kerb line, Amsterdammertjes on canal-side pavements', () => {
  const flat = () => 0;
  const ll = (p: Vec2): [number, number] => p as [number, number];
  const ways = prepareWays([
    { id: 1, tags: { highway: 'tertiary', embedded_rails: 'tram', sidewalk: 'both' }, g: [[0, 0], [100, 0]] },
    { id: 2, tags: { highway: 'cycleway', width: '2.5' }, g: [[0, 30], [100, 30]] },
  ], p => ll(p as Vec2));
  // Water north of y = 6 (the left pavement's kerb at y ≈ 3 is canal-side; the right one is not).
  // guessedPaint: this exercises the prior generator (the cycle path's edge lines are a prior, off in the game since issue #63).
  const s = buildStreets(ways, flat, { canalSide: (_x, y) => y > 0 && y < 8, guessedPaint: true });
  const rails = faces(s.tram);
  const ys = [...new Set(rails.map(f => Math.round(f.c[1] * 10) / 10))].sort((a, b) => a - b);
  assert.deepEqual(ys, [-2.2, -0.8, 0.8, 2.2], 'two tracks 3 m apart, rails at standard gauge (1.435 m)');
  assert.ok(faces(s.paint).some(f => Math.abs(f.c[1] - (30 + 1.1)) < 0.05) && faces(s.paint).some(f => Math.abs(f.c[1] - (30 - 1.1)) < 0.05), 'white edge lines on the cycle path');
  const kerbTop = faces(s.kerb).filter(f => Math.abs(f.n[2]) > 0.9 * Math.hypot(...f.n));
  assert.ok(kerbTop.some(f => f.c[1] > 0) && kerbTop.some(f => f.c[1] < 0), 'kerb line on both pavements');
  const posts = faces(s.bollard);
  assert.ok(posts.length > 0 && posts.every(f => f.c[1] > 0), 'bollards only on the canal-side pavement');
  assert.ok(Math.max(...posts.map(f => f.c[2])) > 0.8, 'posts stand ~0.8 m');
});

test('BGT widths read inside a junction are capped by class and lanes', () => {
  assert.equal(crossSection({ highway: 'tertiary', lanes: '1', oneway: 'yes' }, [213, 0, 0])!.bands[0].width, 5.25);
  assert.equal(crossSection({ highway: 'cycleway', oneway: 'yes' }, [142, 0, 0])!.bands[0].width, 4.5);
  assert.equal(crossSection({ highway: 'cycleway', width: '1.8' }, [40, 0, 0])!.source.width, 'tag', 'a tagged path width wins over a BGT reading 1.8× wider');
});

test('routeAhead leaves along the facing direction and prefers the named street', () => {
  const ways = prepareWays([
    { id: 1, tags: { highway: 'residential', name: 'A' }, g: [[0, 0], [50, 0], [100, 0]] },
    { id: 2, tags: { highway: 'residential', name: 'B' }, g: [[50, 0], [80, 40]] },
  ], p => p as Vec2);
  const east = routeAhead(ways, [10, 1], [1, 0], 200);
  assert.deepEqual(east[east.length - 1], [100, 0]);
  const pref = routeAhead(ways, [10, 1], [1, 0], 200, 'B');
  assert.deepEqual(pref[pref.length - 1], [80, 40]);
});

// ------------------------------------------------------------- water + placement
test('quay walls: a polder ditch gets a grass bank, a deep polder quay and the canal belt keep the brick', () => {
  const shore: Vec2[] = [[0, 0], [10, 0]];
  const tones = (bank: number, level: number) => { const c = quayWallMesh({ polygons: [], shores: [shore], shoreLevels: [level] }, () => bank, -1.77, 4, 0.35).colors!; return new Set(Array.from({ length: c.length / 3 }, (_, i) => c[3 * i].toFixed(2))); };
  const has = (s: Set<string>, rgb: readonly number[]) => s.has(rgb[0].toFixed(2));
  assert.ok(has(tones(-2.6, -3.1), DITCH.grass) && !has(tones(-2.6, -3.1), QUAY.brick));
  assert.ok(has(tones(-1.2, -3.1), QUAY.brick) && has(tones(-1, -1.77), QUAY.brick));
});

test('water mask: exact signed distance at the shore; quay walls face the water and follow the bank', () => {
  // A 10 m canal along x between y = 0 and y = 10; shores run with the water on their left.
  const geo = { polygons: [[[[-50, 0], [50, 0], [50, 10], [-50, 10]] as Vec2[]]], shores: [[[-50, 0], [50, 0]] as Vec2[], [[50, 10], [-50, 10]] as Vec2[]] };
  const mask = buildWaterMask(geo, -60, -20, 60, 30, 1, 4);
  assert.ok(Math.abs(maskDistance(mask, 0, -1.3) - 1.3) < 0.05);
  assert.ok(Math.abs(maskDistance(mask, 3, 0.6) + 0.6) < 0.05);
  assert.ok(maskDistance(mask, 0, 5) <= -4 + 1e-6);
  const bank = (x: number, y: number) => (y < 5 ? 0.3 + 0.01 * x : 0);
  const walls = quayWallMesh(geo, bank, -1.77);
  const f = faces(walls);
  assert.ok(f.length > 0);
  for (const { n, c } of f) assert.ok(c[1] < 5 ? n[1] > 0 : n[1] < 0, 'walls face into the canal');
  const tops = walls.positions.filter((_, i) => i % 3 === 2);
  assert.ok(Math.max(...tops) > 0.75 && Math.max(...tops) < 0.81, 'top follows the sloping bank');
  // A bank at water level gets no wall.
  assert.equal(quayWallMesh(geo, () => -1.7, -1.77).indices.length, 0);
  // Coping cap (phone stair steps at the cut): faces up, sits just over the land, reaches 0.35 m inland, never over the water.
  const capped = faces(quayWallMesh(geo, bank, -1.77, 2, 0.35)).filter(t => Math.abs(t.n[2]) > 1e-9 && Math.abs(t.n[0]) + Math.abs(t.n[1]) < 1e-6 * Math.abs(t.n[2]) + 0.05 * Math.abs(t.n[2]));
  assert.ok(capped.length > 0 && capped.every(t => t.n[2] > 0), 'cap faces up');
  for (const t of capped) {
    const inland = t.c[1] < 5 ? -t.c[1] : t.c[1] - 10;
    assert.ok(inland > 0 && inland < 0.35, `cap centroid ${inland.toFixed(2)} m inland`);
    assert.ok(t.c[2] > bank(t.c[0], t.c[1]) && t.c[2] - bank(t.c[0], t.c[1]) < 0.03, 'a centimetre over the land');
  }
  // A bridge deck across the canal: the land channel still says water there, the street channel says deck.
  const decked = buildWaterMask(geo, -60, -20, 60, 30, 1, 4, [[[-4, -2], [4, -2], [4, 12], [-4, 12]]]);
  const fx = (m: typeof decked, x: number, y: number) => maskDistance({ ...m, sdf: m.sdfStreets }, x, y);
  assert.ok(maskDistance(decked, 0, 5) < 0, 'land is cut under the deck');
  assert.ok(fx(decked, 0, 5) > 0, 'street bands survive on the deck');
  assert.ok(fx(decked, 5.5, 5) < 0 && Math.abs(fx(decked, 5.5, 5) + 1.5) < 0.1, 'and stop at its edge over water');
  assert.ok(fx(decked, 20, 5) <= -4 + 1e-6);
  const surf = waterSurfaceMesh(geo, -1.77);
  assert.ok(faces(surf).every(x => x.n[2] > 0 && Math.abs(x.c[2] + 1.77) < 1e-9));
});

test('model bases: footprint minimum, floor binning, per-building range lift', () => {
  const h = (x: number) => 0.1 * x;
  const b = footprintBase([[0, 0], [10, 0], [10, 10], [0, 10]], h);
  assert.equal(b.base, 0); assert.equal(b.max, 1);
  const bins = binByBase([0.05, 0.19, 0.21, -0.01], z => z, 0.2);
  assert.deepEqual([...bins.keys()].sort((a, c) => a - c), [-0.2, 0, 0.2]);
  const pos = new Float32Array(12);
  assert.equal(liftRanges(pos, [{ id: 'a', start: 0, count: 2 }, { id: 'b', start: 2, count: 2 }], id => (id === 'a' ? 1.5 : undefined)), 1);
  assert.deepEqual([pos[2], pos[5], pos[8]], [1.5, 1.5, 0]);
});

test('front bases (lane F4): the street wall level over the yards, capped; feet drape to the relief, re-lifts keep them', () => {
  // A row house, street to the south (y < 0) 2.5 m over its yard to the north: the Postjesweg profile at the Kinkerbrug.
  const street = (x: number, y: number) => (y < 0 ? 1 : y > 10 ? -1.5 : 1 - 0.25 * y);
  const ring: Vec2[] = [[0, 0], [6, 0], [6, 10], [0, 10]];
  const low = footprintBase(ring, street), fb = frontBase(ring, street);
  assert.equal(low.base, -1.5);
  assert.equal(fb.base, 1, 'the street side wins (quantile of the outside samples)');
  assert.equal(fb.low, -1.5);
  assert.equal(frontBase([...ring].reverse(), street).base, 1, 'either ring orientation');
  // Flat ground: the same base as before, nothing draped.
  const flat = () => 0.4;
  assert.equal(frontBase(ring, flat).base, 0.4);
  assert.equal(drapeFoot(3, 10, 0.4, flat), 0.4);
  assert.equal(drapeFoot(3, 10, 0.4, () => 0.4 - DRAPE_MIN_M + 0.01), 0.4, 'within DRAPE_MIN_M: no drop');
  // An embankment beside a low house: never more than FRONT_MAX_RAISE_M over the lowest relief.
  const dike = (x: number, y: number) => (y < 0 ? 8 : 0);
  assert.equal(frontBase(ring, dike).base, FRONT_MAX_RAISE_M);
  // A small building on a bank stands on the level ground, a large one and a small one on a street keep the street.
  const bank = (x: number, y: number) => Math.max(0, 0.5 * -y), cabin: Vec2[] = [[0, -2], [4, -2], [4, 3], [0, 3]];
  assert.ok(frontBase(cabin, bank).base < 0.3, 'the slope of a dike does not lift a cabin (Uitdammerdijk)');
  assert.ok(frontBase([[0, -2], [40, -2], [40, 3], [0, 3]], bank).base > 1, 'a large footprint keeps the old rule');
  const terrace = (x: number, y: number) => (y < -2 ? 1 : 0);
  assert.equal(frontBase(cabin, terrace).base, 1, 'level ground over the yard is a street: the front follows it');
  // Feet: the yard wall's foot drops to the yard (less the sink), the street wall's stays at the base, the rest moves.
  assert.ok(Math.abs(drapeFoot(3, 10, 1, street) - (-1.5 - DRAPE_SINK_M)) < 1e-9);
  assert.equal(drapeFoot(3, 0, 1, () => 1.04), 1, 'a foot on the street stays at the base');
  const pos = new Float32Array([3, 0, 0, 3, 10, 0, 3, 10, 4]);
  assert.equal(drapeRange(pos, 0, 3, 0, 1, street), 1);
  assert.deepEqual([pos[2], +pos[5].toFixed(4), pos[8]], [1, -1.6, 5]);
  // A re-lift to 1.5 (over the street now): the roof moves, both feet stay on the relief (a drape only lowers).
  drapeRange(pos, 0, 3, 1, 1.5, street);
  assert.deepEqual([+pos[2].toFixed(4), +pos[5].toFixed(4), pos[8]], [0.9, -1.6, 5.5]);
  // No foot function: a plain lift, as before.
  const plain = new Float32Array([3, 10, 0, 3, 10, 4]);
  drapeRange(plain, 0, 2, 0, 1, null);
  assert.deepEqual([...plain].filter((_, i) => i % 3 === 2), [1, 5]);
  // On an Int16 decimetre grid (a baked shell): grid steps, feet on the grid.
  const grid = new Int16Array([30, 100, 0, 30, 100, 40]);
  drapeRange(grid, 0, 2, 0, 1, street, 0.1);
  assert.deepEqual([grid[2], grid[5]], [Math.round((-1.5 - DRAPE_SINK_M) / 0.1), 50]);
});

test('standsOn: a tower takes the base of the building under it, everything else its own', () => {
  const f = (id: string, pand?: string) => ({ properties: { id, ...(pand && { pand }) } });
  const podium = f('NL.IMBAG.Pand.1'), tower = f('tower:NL.IMBAG.Pand.1', 'NL.IMBAG.Pand.1'), deck = f('passage:NL.IMBAG.Pand.1:1', 'NL.IMBAG.Pand.1');
  const byId = (id: string) => (id === 'NL.IMBAG.Pand.1' ? podium : undefined);
  assert.equal(standsOn(tower, byId), podium);
  assert.equal(standsOn(tower, () => undefined), tower);
  assert.equal(standsOn(deck, byId), deck);
  assert.equal(standsOn(podium, byId), podium);
});

test('pieceBase: a building cut open for a street stands at one level, its deck clear of the street', () => {
  const piece = (id: string, side: number, base: number | null | undefined, minHeight = 0) => ({ id, base, properties: { minHeight }, geometry: { type: 'Polygon', coordinates: [[[4.9, 52.3], [4.9 + side, 52.3], [4.9 + side, 52.3 + side], [4.9, 52.3 + side], [4.9, 52.3]]] } });
  const base = (p: ReturnType<typeof piece>, all: ReturnType<typeof piece>[]) => pieceBase(p, all, f => f.base);
  const a = piece('a', 4e-4, -1.16), b = piece('b', 3e-4, -4.04), sliver = piece('s', 4e-5, 2), deck = piece('d', 1e-4, -3.9, 4.5), high = piece('h', 1e-4, 0.5, 4.5);
  const all = [a, b, sliver, deck, high];
  assert.deepEqual([a, b, sliver, deck].map(p => base(p, all)), [-1.16, -1.16, -1.16, -1.16]);
  assert.equal(base(high, all), 0.5, 'a street above the building keeps its headroom');
  assert.equal(base(deck, [deck]), -3.9, 'no piece on the ground');
  assert.equal(base(b, [piece('a', 4e-4, undefined), b]), undefined, 'waits for the relief');
  assert.equal(base(piece('n', 4e-4, null), all), null);
});

test('shared-frame adapter maps the ground frame to Mercator like the facades', () => {
  const m = groundMercatorFromLocal();
  const [x, y] = [523.4, -1210.7], [lng, lat] = fromLocal(x, y);
  const want = mercatorOfLngLat(lng, lat, 0);
  const got = [m[0] * x + m[4] * y + m[12], m[1] * x + m[5] * y + m[13]];
  const metre = mercatorUnitsPerMetre(want[1]);
  assert.ok(Math.hypot(got[0] - want[0], got[1] - want[1]) / metre < 0.5, 'within half a metre 1.3 km from the origin');
  const p = groundParticipant({});
  assert.equal(p.mercatorFromLocal!({} as never), p.mercatorFromLocal!({} as never));
  const seen: Float64Array[] = [];
  const p2 = groundParticipant({}, { onMainPass: c => seen.push(c) });
  const id = { elements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] };
  p2.beforeRender!({ pass: 'main', clipFromWorld: id, worldFromMercator: id, zoom: 17 } as never);
  p2.beforeRender!({ pass: 'main', clipFromWorld: id, worldFromMercator: id, zoom: 17 } as never);
  assert.equal(seen.length, 2);
  assert.equal(seen[0], seen[1], 'reuses scratch Float64Array across frames');
  assert.deepEqual(Array.from(seen[0]), m);
});

// ------------------------------------------------------------- named regressions on the published extracts
const EXTRACT = 'public/data/extracts/amsterdam';
const haveExtracts = existsSync(`${EXTRACT}/ground-height-v1/index.json`) && existsSync(`${EXTRACT}/elevation-v1/bridges.json`);

function realSurface(lng: number, lat: number): GroundSurface {
  const index = JSON.parse(readFileSync(`${EXTRACT}/ground-height-v1/index.json`, 'utf8')) as GroundIndex;
  const field = new GroundField(index.stepM, index.tileSizeM);
  const [cx, cy] = toLocal(lng, lat);
  const toRd = (x: number, y: number): [number, number] => { const p = lngLatToRd(fromLocal(x, y)); return [p.x, p.y]; };
  // Only the tiles within 3 km (the city-wide extract has ~300).
  const [rx, ry] = toRd(cx, cy), T = index.tileSizeM;
  for (const entry of index.tiles) {
    const [tx, ty] = entry;
    if (Math.hypot((tx + 0.5) * T - rx, (ty + 0.5) * T - ry) > 3000) continue;
    field.addTile(tx, ty, readGroundTile(index, entry, gunzipSync(readFileSync(`${EXTRACT}/ground-height-v1/tiles/${tx}_${ty}.bin`))));
  }
  return new GroundSurface(field, fitLocalToRd(toRd, cx, cy, 2000).map, index.sceneDatumNAP);
}
function realDeck(s: GroundSurface, id: string) {
  const eIndex = JSON.parse(readFileSync(`${EXTRACT}/elevation-v1/index.json`, 'utf8')) as ElevationIndex;
  const bridges = JSON.parse(readFileSync(`${EXTRACT}/elevation-v1/bridges.json`, 'utf8')) as BridgeExtract;
  const b = bridges.measured.find(m => m.id === id)!;
  const toScene = (x: number, y: number): Vec2 => { const [lng, lat] = localToLngLat(eIndex, x, y); return toLocal(lng, lat); };
  // The raw approach ends (first / last station by s), for checking our relief against the bridge pipeline's AHN.
  const q = eIndex.quantization.xy, st: { s: number; p: Vec2 }[] = [];
  for (let i = 0; i + 3 < b.p.length; i += 4) st.push({ s: b.p[i + 2], p: toScene(b.p[i] * q, b.p[i + 1] * q) });
  st.sort((a, c) => a.s - c.s);
  return { bridge: b, deck: s.addDeck(decodeProfile(b, q, toScene)), rawEnds: [st[0].p, st[st.length - 1].p] as [Vec2, Vec2] };
}

test('regression: Nassaukade bridge over the Bilderdijkgracht mouth (BRU0166) joins the kade', { skip: !haveExtracts }, () => {
  const s = realSurface(4.8747, 52.3731);
  const { bridge, deck, rawEnds } = realDeck(s, 'BRU0166');
  // Our relief at the approach ends agrees with the AHN heights the bridge pipeline measured there.
  rawEnds.forEach((p, k) => { const err = s.ground(p[0], p[1]) + s.datumNAP - bridge.endpointNAP[k]; assert.ok(Math.abs(err) < 0.15, `approach end ${k}: relief vs bridge pipeline ${err.toFixed(2)} m`); });
  // Ride the deck axis: continuous, and it rises above the kade.
  const p = deck.profile;
  let worst = 0, crown = -Infinity;
  for (let i = 0; i + 1 < p.x.length; i++) {
    worst = Math.max(worst, Math.abs(s.height(p.x[i + 1], p.y[i + 1]) - s.height(p.x[i], p.y[i])));
    crown = Math.max(crown, s.height(p.x[i], p.y[i]));
  }
  assert.ok(worst < 0.15, `largest 0.5 m step on the deck ${worst.toFixed(3)} m`);
  // The crown sits where AHN measured it: the profile's maximum above the approach-end chord (0.83 m here).
  const chord = (s.ground(rawEnds[0][0], rawEnds[0][1]) + s.ground(rawEnds[1][0], rawEnds[1][1])) / 2, maxH = Math.max(...bridge.p.filter((_, i) => i % 4 === 3)) / 100;
  assert.ok(Math.abs(crown - chord - maxH) < 0.25, `crown ${(crown - chord).toFixed(2)} above the approaches vs AHN ${maxH}`);
  // The Nassaukade quay sits near the old flat street level (scene z ≈ 0), not metres off.
  const [qx, qy] = toLocal(4.87445, 52.37286);
  assert.ok(Math.abs(s.ground(qx, qy)) < 1.2, `kade z ${s.ground(qx, qy).toFixed(2)}`);
});

test('regression: Leidsegracht masonry arch (BRU0044) humps over the canal belt', { skip: !haveExtracts }, () => {
  const s = realSurface(4.8875, 52.3665);
  const { bridge, deck, rawEnds } = realDeck(s, 'BRU0044');
  const p = deck.profile;
  let crown = -Infinity;
  for (let i = 0; i < p.x.length; i++) crown = Math.max(crown, s.height(p.x[i], p.y[i]));
  // AHN puts this crown 1.64 m above the approach-end chord; the relief carries the ramps, the profile the deck span.
  const chord = (s.ground(rawEnds[0][0], rawEnds[0][1]) + s.ground(rawEnds[1][0], rawEnds[1][1])) / 2, maxH = Math.max(...bridge.p.filter((_, i) => i % 4 === 3)) / 100;
  assert.ok(Math.abs(crown - chord - maxH) < 0.3, `crown ${(crown - chord).toFixed(2)} above the approaches vs AHN ${maxH}`);
  assert.ok(crown - chord > 1.2);
  assert.equal(s.height(p.x[0], p.y[0]), s.ground(p.x[0], p.y[0]), 'approach ramps are relief');
});

test('regression: relief is present (Postjeskade polder side lower than the Herengracht quay)', { skip: !haveExtracts }, () => {
  const s = realSurface(4.866, 52.366);
  // −0.59 m NAP west of the Kostverlorenvaart (RD 118150, 486500) vs +0.79 m NAP on the Herengracht at the Leidsegracht.
  const [wx, wy] = toLocal(4.84618, 52.36515), [ex, ey] = toLocal(4.88557, 52.36728);
  assert.ok(s.ground(ex, ey) - s.ground(wx, wy) > 0.5, `canal belt ${s.ground(ex, ey).toFixed(2)} vs west ${s.ground(wx, wy).toFixed(2)}`);
});

// ------------------------------------------------------------- streaming in the game (groundStore / groundCell)
import { GroundStore, groundCrossing, toLocal as storeToLocal, fromLocal as storeFromLocal, GAME_ORIGIN } from './groundStore';
import { buildCell, type BuiltCell, kitDeck as kitDeckOf, layersAt, packMesh, vertexNormals } from './groundCell';
import { ORIGIN } from '../threeBuildingFeatures';

test('ground frame is the facades\' frame (duplicated to keep the worker bundle small)', () => {
  assert.deepEqual({ ...GAME_ORIGIN }, { ...ORIGIN });
  for (const [lng, lat] of [[4.87445, 52.37286], [4.95, 52.33]]) {
    assert.deepEqual(storeToLocal(lng, lat), toLocal(lng, lat));
    const [x, y] = toLocal(lng, lat);
    assert.deepEqual(storeFromLocal(x, y), fromLocal(x, y));
  }
});

test('vertexNormals: a flat upward quad', () => {
  const n = vertexNormals(new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]), new Uint32Array([0, 1, 2, 0, 2, 3]));
  for (let i = 0; i < 4; i++) assert.deepEqual([...n.slice(i * 3, i * 3 + 3)], [0, 0, 1]);
});

test('street chunks: a vertex shared by two pands is split, each pand lifts alone', () => {
  // Two quads (pand 0: tris 0–1, pand 1: tris 2–3) sharing the edge 1–2 (a party wall corner).
  const index = [0, 1, 2, 0, 2, 3, 1, 4, 5, 1, 5, 2];
  const sep = separatePands(index, 6, [[0, 0, 2], [1, 2, 2]]);
  assert.equal(sep.duplicated, 2, 'the two shared vertices are duplicated for the second pand');
  assert.equal(sep.source.length, 8);
  for (let t = 0; t < 4; t++) { const pand = t < 2 ? 0 : 1; for (let k = 0; k < 3; k++) assert.equal(sep.owner[sep.index[t * 3 + k]], pand); }
  // Model up is +y here; pand 1 sits 0.5 m higher.
  const base = remapAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 1, 3, 0, 0, 3, 0, 2, 0, 0, 2, 3, 0]), 3, sep.source);
  const ground = groundVertices(sep.owner, i => base[i * 3 + 1], 0.3);
  assert.deepEqual([...ground.keys()].sort(), [0, 1]);
  for (const list of ground.values()) for (const i of list) assert.equal(base[i * 3 + 1], 0, 'ground vertices are the bottom ones');
  const lifted = liftPands(base, sep.owner, [0, 1, 0], p => (p === 1 ? 0.5 : 0));
  for (let i = 0; i < sep.owner.length; i++) assert.equal(lifted[i * 3 + 1] - base[i * 3 + 1], sep.owner[i] === 1 ? 0.5 : 0);
  assert.equal(base[1 * 3 + 1], 0, 'the unlifted copy is kept');
});

test('street chunks: separated attributes keep their stored type, interleaved ones are read by stride', () => {
  const sep = separatePands([0, 1, 2, 0, 2, 3, 1, 4, 5, 1, 5, 2], 6, [[0, 0, 2], [1, 2, 2]]);
  // Normalized Uint8 tint (4 per vertex): the copy is Uint8 with the same bytes, not a widened float.
  const tint = new Uint8Array(24).map((_, i) => (i * 37) % 256);
  const t = remapAttribute(tint, 4, sep.source);
  assert.ok(t instanceof Uint8Array);
  for (let v = 0; v < sep.source.length; v++) assert.deepEqual([...t.slice(v * 4, v * 4 + 4)], [...tint.slice(sep.source[v] * 4, sep.source[v] * 4 + 4)]);
  // Interleaved Int16 [x y z nx ny nz u v] (stride 8): the uv at offset 6 comes out packed.
  const inter = new Int16Array(48).map((_, i) => i * 3 - 70);
  const uv = remapAttribute(inter, 2, sep.source, 8, 6);
  assert.ok(uv instanceof Int16Array);
  assert.equal(uv.length, sep.source.length * 2);
  for (let v = 0; v < sep.source.length; v++) assert.deepEqual([uv[v * 2], uv[v * 2 + 1]], [inter[sep.source[v] * 8 + 6], inter[sep.source[v] * 8 + 7]]);
  // The default stride is the packed one (unchanged behaviour).
  assert.deepEqual([...remapAttribute(inter, 8, sep.source)], [...remapAttribute(inter, 8, sep.source, 8, 0)]);
  // Index: Uint16 while every vertex fits, the same values.
  const small = compactIndex(sep.index, sep.source.length);
  assert.ok(small instanceof Uint16Array);
  assert.deepEqual([...small], [...sep.index]);
  const big = new Uint32Array([0, 65536, 3]);
  assert.equal(compactIndex(big, 65537), big);
  assert.ok(compactIndex(new Uint32Array([0, 65535, 1]), 65536) instanceof Uint16Array);
});

test('canvas pin lift: clip ← local product and NDC of a raised point', () => {
  // A camera looking down −y with z up on screen: raising a point moves it up in NDC.
  const clip = [1, 0, 0, 0, 0, 0, 0, -1, 0, 1, 0, 0, 0, 0, 0, 10]; // column-major: x→x, z→y, w = 10 − y
  const a = ndcOf(clip, 2, 0, 0)!, b = ndcOf(clip, 2, 0, 1.5)!;
  assert.ok(Math.abs(a[0] - 0.2) < 1e-12 && Math.abs(b[1] - a[1] - 0.15) < 1e-12);
  assert.equal(ndcOf(clip, 0, 20, 0), null, 'behind the eye');
  const id = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  assert.deepEqual([...mul4(id, clip)], clip);
  assert.deepEqual([...mul4(clip, id)], clip);
});

const haveCells = existsSync('public/data/extracts/amsterdam/own-ground-osm-v1/cells.json');
const fsStore = () => new GroundStore(async path => {
  const bytes = readFileSync(`public/data/extracts/amsterdam/${path}`);
  return new Uint8Array(bytes[0] === 0x1f && bytes[1] === 0x8b ? gunzipSync(bytes) : bytes);
});
/**
 * One store and its built cells for the tests that only read them: a 1 km cell takes ~15 s to build, and De Clercqstraat's
 * was built seven times. A cell is the same whatever its store prepared before it (groundDeterminism.test.ts). A test
 * that changes a cell, times a build or counts what a store did makes its own.
 */
let sharedStore: Promise<GroundStore> | undefined;
const readStore = () => (sharedStore ??= (async () => { const store = fsStore(); await store.init(); return store; })());
const sharedCells = new Map<string, Promise<BuiltCell>>();
const readCell = (key: string, lod: 0 | 1 = 0): Promise<BuiltCell> => {
  const id = `${key}/${lod}`;
  let cell = sharedCells.get(id);
  if (!cell) sharedCells.set(id, cell = readStore().then(async store => buildCell(await store.cellInput(key, lod))));
  return cell;
};

// The main thread's store is prepareOnly (gameGround.ts): it keeps OSM ways without the areas and road surfaces without
// kerbs and cover ways, because it only prepares cells. Preparing must come out the same as with the full extracts: the
// heights the rider and the buildings read, the decks, the way decks and the tunnel cuts. Places: a way deck on roads-v1
// (De Clercqstraat), tunnel portals, a canal-belt bridge cell.
test('GroundStore prepareOnly: prepared heights, decks and cuts match the full store; building refuses', { skip: !haveCells }, async () => {
  const read = async (path: string) => { const bytes = readFileSync(`public/data/extracts/amsterdam/${path}`); return new Uint8Array(bytes[0] === 0x1f && bytes[1] === 0x8b ? gunzipSync(bytes) : bytes); };
  const full = new GroundStore(read, { roads: true }), slim = new GroundStore(read, { roads: true, prepareOnly: true });
  await full.init(); await slim.init();
  const places: [number, number][] = [[DE_CLERCQSTRAAT.at[0], DE_CLERCQSTRAAT.at[1]], [4.91165, 52.37250], [4.94032, 52.35678], [4.8835, 52.3700]];
  let samples = 0;
  for (const [lng, lat] of places) {
    const [x, y] = storeToLocal(lng, lat), key = full.cellAt(x, y);
    await full.prepareCell(key); await slim.prepareCell(key);
    const [x0, y0, x1, y1] = full.cellRect(key);
    for (let py = y0; py <= y1; py += 3) for (let px = x0; px <= x1; px += 3) {
      const a = full.surface.height(px, py), b = slim.surface.height(px, py);
      assert.ok(Object.is(a, b), `${key} height at ${px.toFixed(1)},${py.toFixed(1)}: ${a} vs ${b}`);
      const ga = full.surface.ground(px, py), gb = slim.surface.ground(px, py);
      assert.ok(Object.is(ga, gb), `${key} ground at ${px.toFixed(1)},${py.toFixed(1)}: ${ga} vs ${gb}`);
      samples++;
    }
  }
  const internals = (s: GroundStore) => {
    const o = s as unknown as { decksByCell: Map<string, unknown[]>; wayDeckIds: Set<number>; cutPlans: Map<string, unknown>; cutScanned: Set<number>; wayOpeningSides: Map<number, unknown> };
    return { decks: [...o.decksByCell].map(([k, v]) => `${k}:${v.length}`).sort(), wayDecks: [...o.wayDeckIds].sort((a, b) => a - b), plans: [...o.cutPlans.keys()].sort(), scanned: [...o.cutScanned].sort((a, b) => a - b), openings: [...o.wayOpeningSides.keys()].sort((a, b) => a - b) };
  };
  assert.deepEqual(internals(slim), internals(full));
  assert.ok(internals(full).wayDecks.length > 0 && internals(full).scanned.length > 0, 'the places exercise way decks and tunnel cuts');
  assert.ok(samples > 50_000, `${samples} samples`);
  const key = full.cellAt(...storeToLocal(4.8835, 52.3700));
  await assert.rejects(slim.cellInput(key, 0), /prepareOnly/);
  await assert.rejects(slim.farInput('0_0'), /prepareOnly/);
});

// GroundStore.init loads once (2026-10-16): a second load replaced the surface and dropped the decks earlier cells had
// registered, so check:own-ground-cells' -1_-1 pin read 58 deck road polygons over no deck instead of 13.
test('GroundStore.init: a second call reuses the first load (the surface and its decks stay)', { skip: !haveCells }, async () => {
  let reads = 0;
  const store = new GroundStore(async path => { reads++; const bytes = readFileSync(`public/data/extracts/amsterdam/${path}`); return new Uint8Array(bytes[0] === 0x1f && bytes[1] === 0x8b ? gunzipSync(bytes) : bytes); });
  await store.init();
  const surface = store.surface, first = reads;
  await store.init();
  assert.equal(store.surface, surface);
  assert.equal(reads, first);
});

// BRU0009 Torensluis (2026-10-14): its e2e hump readout flipped on main while this deck, its body and top were
// byte-identical to the bridge lane's; the crown (1.66 m over the higher end) is pinned here, not only in pixels.
for (const [id, lng, lat] of [['BRU0166', 4.87445, 52.37286], ['BRU0044', 4.8875, 52.3665], ['BRU0009', 4.88938, 52.37455]] as const) {
  test(`regression (streamed cell): ${id} deck is placed and street bands ride over it`, { skip: !haveCells }, async () => {
    const store = await readStore();
    const [x, y] = storeToLocal(lng, lat);
    let owner = '';
    for (const k of GroundStore.neighbours(store.cellAt(x, y))) { await store.prepareCell(k); if (store.decks(k).some(d => d.profile.id === id)) { owner = k; break; } }
    assert.ok(owner, `${id} placed in a streamed cell`);
    const deck = store.surface.decks.find(d => d.profile.id === id)!;
    let crown = -Infinity;
    for (let i = 0; i < deck.profile.x.length; i++) crown = Math.max(crown, store.surface.height(deck.profile.x[i], deck.profile.y[i]));
    assert.ok(crown - Math.max(...deck.ends) > 0.4, `crown ${crown.toFixed(2)} over ends ${deck.ends}`);
    const cell = await readCell(owner, 0);
    assert.ok(cell.layers.deckBody && cell.layers.water && cell.layers.quay && cell.layers.land);
    assert.ok(cell.mask && cell.mask.texels.length === cell.mask.width * cell.mask.height * 2);
    const far = await readCell(owner, 1);
    assert.ok(far.stats.triangles < cell.stats.triangles * 0.6, 'LOD 1 lighter');
  });
}

/**
 * #129: the ground worker cuts each layer's tiles (cellTiles.ts layerTiles) so the install only wraps them. Exact:
 * for every layer of real Jordaan/centre cells, packed and compact, the worker's tiles are byte-identical to what
 * `cutMesh` computes on the main thread from the geometry `gameGround.packedGeometry` builds (rawTiles).
 */
test('worker-cut ground tiles are byte-identical to the main-thread cut (Jordaan + centre cells, packed and compact)', { skip: !haveCells }, async () => {
  const store = await readStore();
  const same = (a: ReturnType<typeof splitIntoTiles>, b: ReturnType<typeof splitIntoTiles>, what: string) => {
    if (a === null || b === null) { assert.equal(a, b, what); return; }
    assert.equal(a.length, b.length, `${what}: tile count`);
    for (let i = 0; i < a.length; i++) {
      assert.equal(a[i].cell, b[i].cell, `${what}: tile ${i} cell`);
      assert.deepEqual(a[i].center, b[i].center, `${what}: tile ${i} centre`);
      assert.equal(a[i].radius, b[i].radius, `${what}: tile ${i} radius`);
      assert.equal(a[i].indices.constructor, b[i].indices.constructor, `${what}: tile ${i} index type`);
      assert.ok(Buffer.from(a[i].indices.buffer, a[i].indices.byteOffset, a[i].indices.byteLength).equals(Buffer.from(b[i].indices.buffer, b[i].indices.byteOffset, b[i].indices.byteLength)), `${what}: tile ${i} indices`);
    }
  };
  // Westerkerk / Jordaan (the stutter ride) and the Dam.
  const keys = new Set([[4.8839, 52.3745], [4.8790, 52.3770], [4.8930, 52.3730]].map(([lng, lat]) => { const [x, y] = storeToLocal(lng, lat); return store.cellAt(x, y); }));
  let layers = 0, cut = 0;
  for (const key of keys) for (const lod of [0, 1] as const) {
    const built = await readCell(key, lod);
    for (const cell of [built, compactCell(built)]) {
      const tiles = layerTiles(cell.layers, 3, 4000);
      assert.equal(tileTransferables(tiles).length, Object.values(tiles).reduce((n, t) => n + (t?.length ?? 0), 0));
      for (const [layer, m] of Object.entries(cell.layers)) {
        if (!m) continue;
        // gameGround.packedGeometry: a plain xyz attribute (packed) or an interleaved stride-3 buffer (compact).
        const compact = m.normals instanceof Int8Array;
        const position = compact ? { itemSize: 3, isInterleavedBufferAttribute: true, offset: 0, data: { array: m.positions, stride: 3 } } : { itemSize: 3, array: m.positions };
        const base = { index: { array: m.indices, count: m.indices.length }, attributes: { position }, drawRange: { start: 0, count: Infinity } };
        const main = rawTiles(base, 3, 4000);
        same(tiles[layer], main, `${key}/lod${lod}/${compact ? 'compact' : 'packed'}/${layer}`);
        assert.equal(rawTiles(base, 3, 4000, undefined, tiles[layer]), tiles[layer], 'cutMesh takes the worker tiles as given');
        layers++; if (main) cut++;
      }
    }
  }
  assert.ok(layers > 60 && cut > 10, `${layers} layers, ${cut} cut`);
});

/**
 * CANAL-RECALL-7: a `touch` cell (a touch device, far from the rider) draws every layer a `full` one draws — the same
 * footprints, so the seams with the near ring have no holes — at coarser steps: fewer triangles, a 2 m water mask, no
 * bollards and no park furniture. The near ring and the desktop stay `full` (byte-identical, the other tests' pins).
 */
test('detail level: a touch cell keeps every layer, with no bollards or furniture and fewer triangles', { skip: !haveCells }, async () => {
  const store = fsStore();
  await store.init();
  const [x, y] = storeToLocal(4.87445, 52.37286), key = store.cellAt(x, y);
  const full = await readCell(key), touch = buildCell(await store.cellInput(key, 0, 'touch'));
  // Wall-clock build time is noisy under load (other test runs, other lanes): take the best of three interleaved builds of each.
  let fullMs = full.stats.buildMs, touchMs = touch.stats.buildMs;
  for (let i = 0; i < 2; i++) {
    fullMs = Math.min(fullMs, buildCell(await store.cellInput(key, 0)).stats.buildMs);
    touchMs = Math.min(touchMs, buildCell(await store.cellInput(key, 0, 'touch')).stats.buildMs);
  }
  assert.equal(full.detail, 'full'); assert.equal(touch.detail, 'touch');
  const optional = new Set(['bollard', 'furniture']);
  for (const layer of new Set([...Object.keys(full.layers), ...Object.keys(touch.layers)])) {
    if (optional.has(layer)) continue;
    assert.ok(full.layers[layer as keyof typeof full.layers] && touch.layers[layer as keyof typeof touch.layers], `${layer} drawn by both builds`);
  }
  for (const layer of ['bollard', 'furniture'] as const) assert.equal(touch.layers[layer], undefined, `${layer} left out`);
  assert.ok(touch.mask && touch.mask.res === 2 && full.mask && full.mask.res === 1, 'water mask at 2 m');
  assert.ok(touch.stats.triangles < full.stats.triangles * 0.8, `${touch.stats.triangles} triangles against ${full.stats.triangles}`);
  assert.ok(touchMs <= fullMs * 1.5, `touch build ${touchMs} ms against ${fullMs} (best of three)`);
});

test('regression (streamed cells): De Clercqstraat Bilderdijkstraat → Kostverlorenvaart reads as street at both LODs', { skip: !haveCells }, async () => {
  const store = await readStore();
  const [x, y] = storeToLocal(DE_CLERCQSTRAAT.at[0], DE_CLERCQSTRAAT.at[1]), key = store.cellAt(x, y);
  const input = await store.cellInput(key, 0), ids = new Set(DE_CLERCQSTRAAT.ways), seen = new Set<number>();
  const ways = resolvePriorSidewalks([input.osm, ...input.osmAround].flatMap(e => (e ? prepareWays(e.ways, input.project) : [])).filter(w => !seen.has(w.id) && seen.add(w.id))).filter(w => ids.has(w.id));
  assert.equal(ways.length, DE_CLERCQSTRAAT.ways.length);
  // The block sits on the seam with the next cell east: build both, as the game does.
  const keys = [key, ...GroundStore.neighbours(key).filter(k => k !== key && store.covers(k) && store.cellRect(k)[0] > store.cellRect(key)[0] && store.cellRect(k)[1] === store.cellRect(key)[1])];
  for (const lod of [0, 1] as const) {
    const cells = [];
    for (const k of keys) cells.push(await readCell(k, lod));
    const r = bandCoverage(cells, ways);
    assert.ok(r.share >= DE_CLERCQSTRAAT.minShare, `LOD ${lod}: ${(100 * r.share).toFixed(1)} % street, misses ${JSON.stringify(r.misses.slice(0, 5))}`);
  }
});

// Every bridge the bridge-fidelity e2e names: its crown over the higher end is the pinned value (the e2e reads the same in the page).
test('pinned deck crowns (bridge-fidelity e2e set)', { skip: !haveCells }, async () => {
  const store = fsStore();
  await store.init();
  const { bridgesFromExtract } = await import('../../../tests/e2e/ownGroundBridges');
  for (const b of bridgesFromExtract(Object.keys(PINNED_CROWNS))) {
    const [x, y] = storeToLocal(b.lng, b.lat);
    for (const k of GroundStore.neighbours(store.cellAt(x, y))) { await store.prepareCell(k); if (store.decks(k).some(d => d.profile.id === b.id)) break; }
    const deck = store.surface.decks.find(d => d.profile.id === b.id)!;
    assert.ok(deck, `${b.id} placed`);
    const crown = crownOverHigherEnd(Array.from(deck.profile.x, (_, i) => store.surface.height(deck.profile.x[i], deck.profile.y[i])), deck.ends), pin = PINNED_CROWNS[b.id];
    assert.ok(Math.abs(crown - pin.crownM) <= pin.tolM, `${b.id} crown ${crown.toFixed(3)} vs pinned ${pin.crownM}`);
  }
});

test('gridHeight is the relief grid\'s own surface (its vertices and its two triangles per quad)', () => {
  const h = (x: number, y: number) => Math.sin(x * 0.3) * 2 + Math.cos(y * 0.2) * 1.5 + x * y * 0.001;
  const g = gridHeight(h, 5);
  assert.ok(Math.abs(g(10, 15) - h(10, 15)) < 1e-12 && Math.abs(g(-35, 20) - h(-35, 20)) < 1e-12, 'exact at grid vertices');
  const grid = reliefGrid(0, 0, 10, 10, 5, h);
  // Centroid of every grid triangle sits on gridHeight.
  for (let t = 0; t < grid.indices.length; t += 3) {
    const [a, b, c] = [grid.indices[t] * 3, grid.indices[t + 1] * 3, grid.indices[t + 2] * 3], p = grid.positions;
    const cx = (p[a] + p[b] + p[c]) / 3, cy = (p[a + 1] + p[b + 1] + p[c + 1]) / 3, cz = (p[a + 2] + p[b + 2] + p[c + 2]) / 3;
    assert.ok(Math.abs(g(cx, cy) - cz) < 1e-9, `triangle ${t / 3}`);
  }
});

// ------------------------------------------------------------- per-polder water levels
test('water levels: each polygon sits at its own level, each shore wall measures from its own', () => {
  const sq = (x: number): Vec2[] => [[x, 0], [x + 10, 0], [x + 10, 10], [x, 10]];
  const geo = { polygons: [[sq(0)], [sq(20)]], shores: [[[0, 0], [0, 10]] as Vec2[], [[20, 0], [20, 10]] as Vec2[]], levels: [-1.77, -3.47], shoreLevels: [-1.77, -3.47] };
  const surf = waterSurfaceMesh(geo, -1.77), zs = (lo: number, hi: number) => { const out: number[] = []; for (let i = 0; i < surf.positions.length; i += 3) if (surf.positions[i] >= lo && surf.positions[i] <= hi) out.push(surf.positions[i + 2]); return out; };
  assert.ok(zs(0, 10).every(z => z === -1.77) && zs(20, 30).every(z => z === -3.47));
  const bank = () => 0.2; // 0.2 m above the datum on both banks
  const wall = (lines: Vec2[][], levels?: number[]) => quayWallMesh({ polygons: [], shores: lines, shoreLevels: levels }, bank, -1.77);
  const lowest = (m: { positions: ArrayLike<number> }) => { let lo = Infinity; for (let i = 2; i < m.positions.length; i += 3) lo = Math.min(lo, m.positions[i]); return lo; };
  assert.ok(Math.abs(lowest(wall([geo.shores[0]], [-1.77])) - (-1.77 - 0.25)) < 1e-4);
  assert.ok(Math.abs(lowest(wall([geo.shores[1]], [-3.47])) - (-3.47 - 0.25)) < 1e-4, 'polder wall reaches its own water');
  assert.ok(Math.abs(lowest(wall([geo.shores[1]])) - (-1.77 - 0.25)) < 1e-4, 'no shore levels: the default');
  assert.equal(waterZAt([geo], 25, 5, -9), -3.47);
  assert.equal(waterZAt([geo], 15, 5, -9), -9, 'land: the fallback');
});

test('regression (polder levels): Osdorpplein ground sits above its local water; the canal belt stays at −1.77', { skip: !haveCells || !existsSync('public/data/extracts/amsterdam/elevation-v1/water-levels.json') }, async () => {
  const store = fsStore();
  await store.init();
  assert.ok(store.waterLevels, 'water-levels.json loaded');
  const probe = async (lng: number, lat: number) => {
    const [x, y] = storeToLocal(lng, lat), key = store.cellAt(x, y);
    await store.cellInput(key, 0);
    return { ground: store.surface.height(x, y), key, water: (await store.waterCell(key))! };
  };
  // Osdorpplein (AGV peilgebied 3640-2, vast peil −2.17 m NAP): ground ≈ −2.1 m scene, polder water ≈ −3.5 m.
  const osdorp = await probe(4.8076, 52.3585);
  const lowest = Math.min(...(osdorp.water.levels ?? [0]));
  assert.ok(lowest < -3, `polder water well below the datum: ${lowest}`);
  assert.ok(osdorp.ground > lowest + 0.5, `Osdorp ground ${osdorp.ground.toFixed(2)} above local water ${lowest.toFixed(2)}`);
  assert.ok(osdorp.ground < -1.77, 'the old single level would have flooded it');
  // Canal belt: the Herengracht cell is uniformly the stadsboezem.
  const belt = await probe(4.8985, 52.3695);
  assert.ok(belt.water.levels!.every(z => Math.abs(z + 1.77) < 0.011) && belt.water.shoreLevels!.every(z => Math.abs(z + 1.77) < 0.011), 'canal belt at −1.77');
  assert.equal(store.sceneZ(-0.4), -1.77);
});

// ------------------------------------------------------------- 2026-10-13 ground review regressions
test('regression: a junction disc follows a ramp (bridge-end seam: 56 of 365 deck ends tore by 0.10-0.29 m under centre-and-rim fans)', () => {
  // A deck approach: height rises quadratically; the old fan chorded across it.
  const ramp = (x: number) => 0.012 * Math.max(0, x) ** 2;
  const m = emptyMesh();
  disc(m, [0, 0], 6, x => ramp(x), 0.03, 14);
  let worst = 0;
  const p = m.positions, idx = m.indices;
  for (let t = 0; t < idx.length; t += 3) {
    const [a, b, c] = [idx[t] * 3, idx[t + 1] * 3, idx[t + 2] * 3];
    for (const [u, v] of [[1 / 3, 1 / 3], [0.6, 0.2], [0.2, 0.6]]) {
      const w = 1 - u - v, x = u * p[a] + v * p[b] + w * p[c], z = u * p[a + 2] + v * p[b + 2] + w * p[c + 2];
      worst = Math.max(worst, Math.abs(z - (ramp(x) + 0.03)));
    }
    assert.ok((p[b] - p[a]) * (p[c + 1] - p[a + 1]) - (p[b + 1] - p[a + 1]) * (p[c] - p[a]) > 0, 'disc triangle wound CCW');
  }
  assert.ok(worst < 0.03, `disc deviates ${worst.toFixed(3)} m from the surface it drapes`);
});

test('regression: allotments are the park ground class (Westerpark / Sloterdijkermeer allotments were painted as dark land)', () => {
  assert.equal(areaKind({ landuse: 'allotments' }), 'park');
});

// ------------------------------------------------------------- BGT widths
test('BGT widths: own surface, footpath and cycle path per side from a cross-line', () => {
  const rect = (x0: number, x1: number): Vec2[][] => [[[x0, -50], [x1, -50], [x1, 50], [x0, 50]]];
  const poly = (cls: SurfaceClass, x0: number, x1: number): BgtPolygon => { const rings = rect(x0, x1); return { cls, h: 0, rings, bbox: polygonBox(rings) }; };
  // A street running north: footpath 2 m | cycle path 2 m | carriageway 5.5 m | footpath 2.4 m, offset so the centreline is x = 0.
  const polys = [poly('foot', -9.1, -7.1), poly('cycle', -7.1, -5.1), poly('carriage', -5.1, 0.4), poly('foot', 0.4, 2.8)].map(p => ({ ...p }));
  // Re-centre: the way's own run is −5.1…0.4, so the centreline x = −2.35.
  const s = sectionWidths(polys, [-2.35, 0], [1, 0], new Set<SurfaceClass>(['carriage']))!;
  assert.ok(Math.abs(s.widthM - 5.5) < 1e-6, `carriageway ${s.widthM}`);
  assert.ok(Math.abs(s.cycleM - 2) < 1e-6 && Math.abs(s.sidewalkM - (2 + 2.4) / 2) < 1e-6, `cycle ${s.cycleM}, footpath ${s.sidewalkM}`);
  // A parking bay is not the carriageway; a centreline far from any own surface finds nothing.
  assert.equal(sectionWidths([poly('parking', -5, 5)], [0, 0], [1, 0], new Set<SurfaceClass>(['carriage'])), null);
  assert.equal(sectionWidths(polys, [30, 0], [1, 0], new Set<SurfaceClass>(['carriage'])), null);
  // Median over stations along a way drops a junction that inflates one of three.
  const wideRings: Vec2[][] = [[[-5.1, 10], [12, 10], [12, 30], [-5.1, 30]]];
  const idx = new BgtIndex([poly('carriage', -5.1, 0.4), { cls: 'carriage', h: 0, rings: wideRings, bbox: polygonBox(wideRings) }]);
  const w = wayWidths(idx, [[-2.35, -40], [-2.35, 40]], new Set<SurfaceClass>(['carriage']))!;
  assert.ok(Math.abs(w.widths.widthM - 5.5) < 1e-6 && w.stations === 3);
  // A dual carriageway merged with its tram bed: the way on one half measures its own half.
  const dual = [poly('carriage', -3, 9)];
  assert.ok(Math.abs(sectionWidths(dual, [0, 0], [1, 0], new Set<SurfaceClass>(['carriage']))!.widthM - 6) < 1e-6, 'twice the distance to the near edge');
  assert.ok(Math.abs(sectionWidths(dual, [3, 0], [1, 0], new Set<SurfaceClass>(['carriage']))!.widthM - 12) < 1e-6, 'a centred way keeps the whole run');
  assert.equal(classOf('rijbaan lokale weg'), 'carriage');
  assert.equal(classOf('voetpad op trap'), 'foot');
  assert.equal(classOf('fietspad'), 'cycle');
  assert.equal(toDm(5.54), 55);
});

test('crossSection prefers the BGT width, takes painted lanes off it, and says where each width came from', () => {
  const tags = { highway: 'residential', cycleway: 'lane', sidewalk: 'both' };
  const prior = crossSection(tags)!;
  assert.equal(prior.source.width, 'prior');
  const measured = crossSection({ ...tags, width: '4' }, [74, 22, 0])!;
  assert.equal(measured.source.width, 'bgt');
  assert.ok(Math.abs(measured.bands[0].width - (7.4 - 2 * 1.6)) < 1e-9, 'two painted lanes come off the BGT rijbaan');
  const sidewalk = measured.bands.find(b => b.kind === 'sidewalk')!;
  assert.ok(Math.abs(sidewalk.width - 2.2) < 1e-9 && measured.source.sidewalk === 'bgt');
  // Without a measurement nothing changes.
  assert.deepEqual(crossSection(tags, undefined), prior);
  assert.equal(crossSection({ highway: 'cycleway' }, [31, 0, 0])!.bands[0].width, 3.1);
  assert.equal(crossSection({ highway: 'cycleway' }, [31, 0, 0])!.source.width, 'bgt');
  assert.equal(crossSection({ highway: 'footway', width: '1' }, [0, 0, 0])!.source.width, 'tag', 'bw zero = not measured');
  const track = crossSection({ highway: 'secondary', cycleway: 'track' }, [70, 0, 22])!;
  assert.ok(Math.abs(track.bands.find(b => b.kind === 'cycle_track')!.width - (2.2 + 0.8)) < 1e-9 && track.source.cycleway === 'bgt');
});

// The bridge kit's own tests (lane bridge-kit 2026-10-13), run with this file.
import './bridgeKit.test';
import './railingRuns.test';
// ------------------------------------------------------------- parks (lane parks 2026-10-13)

test('parks: BGT terrain classes map to park surfaces; streets and yards are not parks', () => {
  assert.equal(bgtParkSurface('begroeidterreindeel', { fysiek_voorkomen: 'groenvoorziening', plus_fysiek_voorkomen: 'gras- en kruidachtigen' }), 'lawn');
  assert.equal(bgtParkSurface('begroeidterreindeel', { fysiek_voorkomen: 'groenvoorziening', plus_fysiek_voorkomen: null }), 'lawn');
  assert.equal(bgtParkSurface('begroeidterreindeel', { fysiek_voorkomen: 'groenvoorziening', plus_fysiek_voorkomen: 'heesters' }), 'shrub');
  assert.equal(bgtParkSurface('begroeidterreindeel', { fysiek_voorkomen: 'groenvoorziening', plus_fysiek_voorkomen: 'bosplantsoen' }), 'shrub');
  assert.equal(bgtParkSurface('begroeidterreindeel', { fysiek_voorkomen: 'groenvoorziening', plus_fysiek_voorkomen: 'struikrozen' }), 'bed');
  assert.equal(bgtParkSurface('begroeidterreindeel', { fysiek_voorkomen: 'groenvoorziening', plus_fysiek_voorkomen: 'boomschors' }), 'bark');
  assert.equal(bgtParkSurface('begroeidterreindeel', { fysiek_voorkomen: 'loofbos' }), 'shrub');
  assert.equal(bgtParkSurface('onbegroeidterreindeel', { fysiek_voorkomen: 'zand' }), 'sand');
  assert.equal(bgtParkSurface('onbegroeidterreindeel', { fysiek_voorkomen: 'half verhard' }), 'gravel');
  assert.equal(bgtParkSurface('onbegroeidterreindeel', { fysiek_voorkomen: 'erf' }), null);
  assert.equal(bgtParkSurface('wegdeel', { functie: 'voetpad', fysiek_voorkomen: 'gesloten verharding' }), 'path');
  assert.equal(bgtParkSurface('wegdeel', { functie: 'fietspad', fysiek_voorkomen: 'gesloten verharding' }), 'cycle');
  assert.equal(bgtParkSurface('wegdeel', { functie: 'voetpad', fysiek_voorkomen: 'half verhard' }), 'gravel');
  assert.equal(bgtParkSurface('wegdeel', { functie: 'rijbaan lokale weg', fysiek_voorkomen: 'gesloten verharding' }), null);
  assert.equal(bgtParkSurface('waterdeel', {}), 'pond');
  assert.equal(playgroundPiece('basketswing'), 'swing');
  assert.equal(playgroundPiece('climbingframe'), 'climb');
  assert.equal(playgroundPiece('bench'), null);
});

test('parks: benches follow a path at the spacing, facing it', () => {
  const benches = benchesAlong([[[0, 0], [100, 0]]], 40, 2, () => true);
  assert.deepEqual(benches.map(b => b.p.map(v => +v.toFixed(3))), [[20, 2], [60, 2]]);
  // Left of an eastbound path, facing south (toward it): a = −π/2.
  for (const b of benches) assert.ok(Math.abs(b.a + Math.PI / 2) < 1e-9);
  assert.equal(benchesAlong([[[0, 0], [100, 0]]], 40, 2, x => x > 50).length, 1, 'vetoed spots are skipped');
});

test('parks: surfaces drape between the OSM areas and the street bands; furniture only in the near ring', () => {
  const sq = (x: number, y: number, s: number) => encodeLine([[x, y], [x + s, y], [x + s, y + s], [x, y + s], [x, y]]);
  const cell: ParksCell = {
    version: 2, key: '0_0', parks: [{ id: 'a1', kind: 'park' }],
    surfaces: [{ k: 'lawn', r: [sq(0, 0, 20)] }, { k: 'path', r: [sq(20, 0, 3)] }, { k: 'sand', r: [sq(30, 0, 5)] }],
    hedges: [[sq(40, 0, 2)]],
    lines: [{ k: 'hedge', g: encodeLine([[0, -2], [20, -2]]) }, { k: 'fence', g: encodeLine([[0, -4], [20, -4]]) }],
    points: [{ k: 'bench', p: [50, 50], a: 0 }, { k: 'lamp', p: [100, 100] }, { k: 'swing', p: [320, 100], a: 0, gen: 1 }],
    dropWays: [7],
  };
  assert.deepEqual(decodeLine(encodeLine([[1.04, -2.26], [1.04, -2.26], [3, 4]])), [[1, -2.3], [3, 4]], 'decimetres, duplicates dropped');
  const ground = (x: number, y: number) => 0.01 * x;
  const near = buildParks(cell, ground, 0);
  assert.ok(near.layers.lawn && near.layers.parkPath && near.layers.sand && near.layers.hedge && near.layers.furniture);
  const lawn = near.layers.lawn!;
  for (let i = 0; i < lawn.positions.length; i += 3) assert.ok(Math.abs(lawn.positions[i + 2] - ground(lawn.positions[i], lawn.positions[i + 1]) - PARK_LIFT.lawn) < 1e-9);
  assert.ok(PARK_LIFT.lawn > LIFT.area && PARK_LIFT.path < LIFT.carriageway && PARK_LIFT.cycle < LIFT.carriageway, 'park lifts sit between areas and street bands');
  assert.deepEqual([near.stats.benches, near.stats.lamps, near.stats.play, near.stats.generated], [1, 1, 1, 1]);
  assert.ok(Math.abs(near.stats.hedgeM - 20) < 1e-9 && Math.abs(near.stats.fenceM - 20) < 1e-9);
  let top = -Infinity;
  const f = near.layers.furniture!;
  for (let i = 2; i < f.positions.length; i += 3) top = Math.max(top, f.positions[i]);
  assert.ok(top > 4.5 && top < 5, `lamp head ${top}`);
  const far = buildParks(cell, ground, 1);
  // A park cycle path repeats a fietspad of the road survey and takes its colour: grey there, grey here (5_-2, Diemerpark).
  const path: ParksCell = { ...cell, surfaces: [{ k: 'cycle', r: [sq(0, 0, 4)] }] };
  assert.deepEqual(Object.keys(buildParks(path, ground, 0).layers).filter(l => l === 'cycle' || l === 'asphalt'), ['cycle']);
  assert.deepEqual(Object.keys(buildParks(path, ground, 0, undefined, false, undefined, { greyCycle: x => x < 4 }).layers).filter(l => l === 'cycle' || l === 'asphalt'), ['asphalt']);
  assert.ok(far.layers.lawn && far.layers.hedge && !far.layers.furniture, 'far ring: surfaces and hedges, no furniture');
  assert.ok(far.layers.lawn!.indices.length < lawn.indices.length);
});

test('belt audit deck top: a tram rail lying on a street band is street, over the deck top it is not (BRU0030, 2026-10-14)', () => {
  assert.equal(deckStreetTop([{ layer: 'tram', z: 1.134 }, { layer: 'asphalt', z: 1.114 }, { layer: 'deckTop', z: 1.084 }]), true);
  assert.equal(deckStreetTop([{ layer: 'tram', z: 1.134 }, { layer: 'deckTop', z: 1.114 }]), false);
  assert.equal(deckStreetTop([{ layer: 'tram', z: 1.2 }, { layer: 'asphalt', z: 1.2 - RAIL_ON_BAND_M - 0.01 }]), false);
  assert.equal(deckStreetTop([{ layer: 'deckBody', z: 2.517 }, { layer: 'cycle', z: 2.422 }]), false);
  assert.equal(deckStreetTop([]), false);
});

test('belt audit quay samples: a shore split into 0.5 m pieces near a berth samples as the uncut shore (Westerdok, 2026-10-14)', () => {
  // The berth rule (moorings.ts) re-cuts shores near a houseboat into collinear 0.5 m pieces; the audit sampled
  // each piece, so the reviewed Westerdok spot went from 16 to 106 samples and its key moved off KNOWN.
  const shore: [number, number][] = [[0, 0], [40, 0], [40, 23]];
  const split: [number, number][] = [[0, 0]];
  for (let i = 1; i <= 80; i++) split.push([i * 0.5, 0]);
  for (let i = 1; i <= 46; i++) split.push([40, i * 0.5]);
  assert.deepEqual(shoreSamples(split), shoreSamples(shore));
  assert.equal(shoreSamples(shore).length, 8 + 4);
  // A real corner is kept, a doubled vertex is dropped, a hairpin is not merged into one segment.
  assert.equal(shoreSamples([[0, 0], [10, 0], [10, 0], [10, 10]]).length, 4);
  assert.equal(shoreSamples([[0, 0], [10, 0], [5, 0]]).length, 3);
  // Reviewed spots match a finding a metre or two off, not the next spot along the dock.
  assert.ok(spotDistanceM('4.90719,52.38449', '4.90721,52.38449') < KNOWN_SPOT_M);
  assert.ok(spotDistanceM('4.90719,52.38449', '4.90768,52.38468') > KNOWN_SPOT_M);
});

test('bridge bands carry vertices across: a 5 m band over a 4.2 m deck follows it instead of sagging under it (BRU0292)', () => {
  // The Schottenburchsbrug: the deck rises 0.35 m over the relief beside it, the mapped carriageway is wider than the deck.
  const height = (_x: number, y: number) => (Math.abs(y) <= 2.1 ? 1.06 : 0.71);
  const ways = prepareWays([{ id: 1, tags: { highway: 'residential', bridge: 'yes', width: '5', sidewalk: 'no', surface: 'asphalt' }, g: [[0, 0], [12, 0]] }], p => p as [number, number]);
  const centre = (acrossStep?: number) => faces(buildStreets(ways, height, { step: 0.75, acrossStep }).asphalt).filter(f => Math.abs(f.c[1]) < 1).map(f => f.c[2]);
  const before = centre(), after = centre(2);
  assert.ok(before.length && Math.min(...before) < 1.06 - 0.05, `edges-only band sags under the deck (${Math.min(...before).toFixed(3)})`);
  assert.ok(after.length && Math.min(...after) >= 1.06 + LIFT.carriageway - 1e-6, `band on the deck (${Math.min(...after).toFixed(3)})`);
});

test('land pockets: a small gap enclosed by sidewalks near a junction is paved; open land, far gaps and park-bordered gaps are not', () => {
  // A 40 m cell; four 2 m sidewalks enclose a 4 × 4 m gap at (10..14, 10..14); a park ring encloses another at (26..30, 10..14).
  const quad = (m: MeshArrays, x0: number, y0: number, x1: number, y1: number) => { const b = m.positions.length / 3; m.positions.push(x0, y0, 0, x1, y0, 0, x1, y1, 0, x0, y1, 0); m.uvs.push(0, 0, 0, 0, 0, 0, 0, 0); m.indices.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  const paving = emptyMesh(), park = emptyMesh();
  quad(paving, 8, 8, 16, 10); quad(paving, 8, 14, 16, 16); quad(paving, 8, 10, 10, 14); quad(paving, 14, 10, 16, 14);
  quad(park, 24, 8, 32, 10); quad(park, 24, 14, 32, 16); quad(park, 24, 10, 26, 14); quad(park, 30, 10, 32, 14);
  const cover = [{ meshes: [paving], as: 'paving' as const }, { meshes: [park], as: null }];
  const r = fillPockets(cover, [0, 0, 40, 40], [[12, 20]], () => 0, POCKET_LIFT);
  assert.equal(r.stats.pockets, 1, 'the sidewalk pocket only (the park one is skipped, the open land touches the cell edge)');
  assert.equal(r.stats.skipped, 1);
  assert.equal(r.stats.m2, 16);
  const tris = faces(r.meshes.paving!);
  assert.ok(tris.every(f => f.c[0] > 9.7 && f.c[0] < 14.3 && f.c[1] > 9.7 && f.c[1] < 14.3), 'inside the gap, grown by half a pixel');
  assert.ok(tris.every(f => Math.abs(f.c[2] - POCKET_LIFT) < 1e-9), 'under every band');
  assert.equal(fillPockets(cover, [0, 0, 40, 40], [[12, 80]], () => 0, POCKET_LIFT).stats.pockets, 0, 'no junction within POCKET_NEAR_M');
  assert.equal(fillPockets(cover, [0, 0, 40, 40], [[12, 20]], () => 0, POCKET_LIFT, { maxM2: 10 }).stats.pockets, 0, 'larger than the cap');
});

test('survey gaps (roads-v1): a junction node in a gap of the survey paves the open land within its disc; a park-ringed disc stays land', () => {
  // A plein the survey does not cover (Nieuwmarkt): klinker polygons along two sides of a 60 m cell, open land
  // between them that touches the cell edge, so the pocket flood alone never paves it.
  const quad = (m: MeshArrays, x0: number, y0: number, x1: number, y1: number) => { const b = m.positions.length / 3; m.positions.push(x0, y0, 0, x1, y0, 0, x1, y1, 0, x0, y1, 0); m.uvs.push(0, 0, 0, 0, 0, 0, 0, 0); m.indices.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  const klinker = emptyMesh(), park = emptyMesh();
  quad(klinker, 0, 20, 60, 24); quad(klinker, 28, 0, 32, 60);
  quad(park, 50, 0, 60, 10);
  const cover = [{ meshes: [klinker], as: 'klinker' as const }, { meshes: [park], as: null }];
  const plain = fillPockets(cover, [0, 0, 60, 60], [[30, 22]], () => 0, POCKET_LIFT);
  assert.equal(plain.stats.pockets, 0, 'the open land touches the cell edge: no pocket');
  const r = fillPockets(cover, [0, 0, 60, 60], [[30, 22]], () => 0, POCKET_LIFT, { gaps: [{ p: [30, 22], r: 10 }] });
  assert.equal(r.stats.gaps, 1);
  const disc = Math.PI * 100, covered = 4 * 20 + 4 * 20 - 16;
  assert.ok(Math.abs(r.stats.gapM2! - (disc - covered)) < 12, `the bare part of the disc is paved (${r.stats.gapM2} m²)`);
  const tris = faces(r.meshes.klinker!);
  assert.ok(tris.every(f => Math.hypot(f.c[0] - 30, f.c[1] - 22) < 10.5), 'inside the disc');
  // The radius is capped; a disc mostly over a park stays land.
  const big = fillPockets(cover, [0, 0, 60, 60], [], () => 0, POCKET_LIFT, { gaps: [{ p: [30, 22], r: 40 }] });
  assert.ok(big.stats.gapM2! <= Math.PI * SURVEY_GAP_MAX_R ** 2);
  const parkDisc = fillPockets(cover, [0, 0, 60, 60], [], () => 0, POCKET_LIFT, { gaps: [{ p: [55, 5], r: 4 }] });
  assert.equal(parkDisc.stats.gaps ?? 0, 0);
});

test('water opens under a footbridge whose water polygon stops at it (Melkmeisjesbrug), not under a wide deck', () => {
  // A canal along x (y 0..10) cut by a 3 m land strip at x 19..21; a footbridge along y at x = 20, 2.4 m wide.
  const west: Vec2[] = [[0, 0], [19, 0], [19, 10], [0, 10]], east: Vec2[] = [[21, 0], [40, 0], [40, 10], [21, 10]];
  const geo = { polygons: [[west], [east]], shores: [[[19, 10], [19, 0]], [[21, 0], [21, 10]], [[0, 0], [19, 0]]] as Vec2[][] };
  const n = 31, deck = (hw: number) => ({ id: 'B', x: Float64Array.from({ length: n }, () => 20), y: Float64Array.from({ length: n }, (_, i) => -2.5 + i * 0.5), s: Float64Array.from({ length: n }, (_, i) => i * 0.5), halfWidth: Float64Array.from({ length: n }, () => hw), deck: [2, 13] as [number, number] });
  const r = openUnderFootbridges(geo, [deck(1.2)], [0, -5, 40, 15], -1.77);
  assert.deepEqual(r.opened, ['B']);
  assert.equal(r.geo.polygons.length, 3, 'one opening polygon added');
  // The two walls across the canal dropped where the opening covers them (0.5 m stubs stay at the bank, beside the
  // land the opening's last station leaves), the bank kept whole.
  assert.ok(r.geo.shores.every(l => l.every(p => p[1] >= 9.5 || p[1] === 0)), 'no wall across the canal inside the opening');
  assert.ok(r.geo.shores.some(l => l[0][0] === 0 && l[l.length - 1][0] === 19 && l.every(p => p[1] === 0)), 'the bank kept whole');
  const mask = buildWaterMask(r.geo, 0, -5, 40, 15, 0.5, 4);
  for (const y of [1, 5, 9]) assert.ok(maskDistance(mask, 20, y) < 0, `water under the deck at y ${y}`);
  for (const x of [18.5, 21.5]) assert.ok(maskDistance(mask, x, 5) < 0, 'the overlap with the water either side stays water (OR, not even-odd)');
  assert.ok(maskDistance(mask, 20, 12) > 0, 'land beyond the bank');
  assert.equal(openUnderFootbridges(geo, [deck(4)], [0, -5, 40, 15], -1.77).opened.length, 0, 'an 8 m deck (a road on a dam) is left alone');
});

test('water opens under an OSM road bridge whose water stops at it (Kinkerbrug, Postjesweg, OSM 743740428), and the way deck then finds it', () => {
  // A canal along x (y 0..20) cut by a 20 m land band at x 20..40, as the OpenFreeMap water stops at both deck edges;
  // a 15 m road along y at x = 30 with its end nodes on the banks.
  const west: Vec2[] = [[0, 0], [20, 0], [20, 20], [0, 20]], east: Vec2[] = [[40, 0], [60, 0], [60, 20], [40, 20]];
  const geo = { polygons: [[west], [east]], shores: [[[20, 20], [20, 0]], [[40, 0], [40, 20]], [[0, 0], [60, 0]], [[0, 20], [60, 20]]] as Vec2[][] };
  const way = { id: 743740428, name: 'Postjesweg', points: [[30, 0], [30, 20]] as Vec2[], halfWidth: 7.5 };
  const rect = [0, -10, 60, 30] as [number, number, number, number], opts = { maxWidth: Infinity, reach: WAY_OPENING_REACH_M };
  assert.equal(openUnderFootbridges(geo, [wayOpeningDeck(way)], rect, -1.77).opened.length, 0, 'the footbridge rule alone leaves a 15 m deck (the cause)');
  const before = (x: number, y: number) => geo.polygons.some(p => pointInRing(p[0], x, y));
  assert.equal(wayDeckProfile('OSM743740428', 'Postjesweg', way.points, 7.5, before, () => false), null, 'no water under the way: no way deck');
  const r = openUnderFootbridges(geo, [wayOpeningDeck(way)], rect, -1.77, opts);
  assert.deepEqual(r.opened, ['OSM743740428']);
  const [l, rr] = r.sides.get('OSM743740428')!;
  assert.ok(Math.abs(l - 10.5) < 0.3 && Math.abs(rr - 10.5) < 0.3, `water 10 m beside each edge (+0.5 overlap): ${l}, ${rr}`);
  const wet = (x: number, y: number) => r.geo.polygons.some(p => pointInRing(p[0], x, y));
  for (const y of [1, 10, 19]) assert.ok(wet(30, y), `water under the bridge at y ${y}`);
  assert.ok(!wet(30, 21) && !wet(30, -1), 'the opening stops at the ends (WAY_OPENING_PAST_M), not on the quays');
  assert.ok(Math.max(...r.geo.polygons[2][0].map(p => p[1])) <= 20 + WAY_OPENING_PAST_M + 1e-6);
  const p = wayDeckProfile('OSM743740428', 'Postjesweg', way.points, 7.5, wet, () => false)!;
  assert.ok(p && p.water![1] - p.water![0] > 18, 'a way deck over the whole crossing');
  // A street at ground level crossing under the bridge (a viaduct between two ponds): not opened there.
  const under = openUnderFootbridges(geo, [wayOpeningDeck(way)], rect, -1.77, { ...opts, under: (x, y, ux, uy) => Math.abs(y - 10) < 1.5 && Math.abs(ux) < 0.9 && Math.abs(uy) > 0.1 });
  assert.ok(!under.geo.polygons.slice(2).some(q => pointInRing(q[0], 30, 10)), 'the station over the street below stays land');
});

test('a shore segment crossing a bridge opening loses only the part inside (Bilderdijkgracht end quay at De Clercqstraat, feedback 7be6c55a)', () => {
  // The Postjesweg layout: a canal cut by a 20 m land band at x 20..40, a 15 m road along y at x = 30; the bank along
  // y = 0 is one 60 m segment whose midpoint lies on the opening (x 19.25..40.5, y 0..19.5).
  const west: Vec2[] = [[0, 0], [20, 0], [20, 20], [0, 20]], east: Vec2[] = [[40, 0], [60, 0], [60, 20], [40, 20]];
  const geo = { polygons: [[west], [east]], shores: [[[20, 20], [20, 0]], [[40, 0], [40, 20]], [[0, 0], [60, 0]], [[0, 20], [60, 20]]] as Vec2[][] };
  const way = { id: 1, name: 'x', points: [[30, 0], [30, 20]] as Vec2[], halfWidth: 7.5 };
  const rect = [0, -10, 60, 30] as [number, number, number, number], opts = { maxWidth: Infinity, reach: WAY_OPENING_REACH_M };
  const len = (lines: Vec2[][]) => lines.reduce((a, l) => a + l.reduce((b, p, i) => (i ? b + Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) : 0), 0), 0);
  const before = openUnderFootbridges(geo, [wayOpeningDeck(way)], rect, -1.77, { ...opts, splitShores: false });
  assert.ok(!before.geo.shores.some(l => l.some(p => p[1] === 0)), 'the before: the whole 60 m bank at y 0 went with the opening');
  const r = openUnderFootbridges(geo, [wayOpeningDeck(way)], rect, -1.77, opts);
  const ring = r.geo.polygons[2][0], xs = ring.map(p => p[0]), x0 = Math.min(...xs), x1 = Math.max(...xs);
  const bank = r.geo.shores.filter(l => l.every(p => p[1] === 0));
  assert.ok(Math.abs(len(bank) - 60) < 1e-6, `the bank at y 0 kept, along the opening's edge too (land beyond it): ${len(bank).toFixed(2)} m`);
  assert.ok(len(r.geo.shores) > len(before.geo.shores));
  for (const l of r.geo.shores) for (let i = 1; i < l.length; i++) {
    const mx = (l[i][0] + l[i - 1][0]) / 2, my = (l[i][1] + l[i - 1][1]) / 2;
    assert.ok(!(mx > x0 + 1e-6 && mx < x1 - 1e-6 && my > 1e-6 && my < 19.5 - 1e-6), `no wall inside the opening (${mx}, ${my})`);
  }
  // Byte-identical where no shore crosses an opening edge.
  assert.deepEqual(splitAtRings([0, -5], [60, -5], [ring]), [[[0, -5], [60, -5]]]);
});

test('groundCrossing: a ground street across the bridge axis counts, its approach along the axis and a bridge way do not', () => {
  const ll = (x: number, y: number) => storeFromLocal(x, y) as [number, number];
  const osm = { version: 1, box: '', centre: ll(0, 0), fetched: '', attribution: '', areas: [], ways: [
    { id: 1, tags: { highway: 'residential' }, g: [ll(-20, 10), ll(20, 10)] },
    { id: 2, tags: { highway: 'tertiary' }, g: [ll(0, 20), ll(0, 40)] },
    { id: 3, tags: { highway: 'footway', bridge: 'yes' }, g: [ll(-20, 5), ll(20, 5)] },
  ] } as unknown as OsmGroundExtract;
  const under = groundCrossing([osm]);
  assert.ok(under(0, 10, 0, 1), 'the street across');
  assert.ok(!under(0, 21, 0, 1), 'the approach carries on along the axis');
  assert.ok(!under(0, 5, 0, 1), 'another bridge is not at ground level');
});

test('bridgeWayBundles: the Beltbrug\'s two carriageways and two cycle paths are one line over the crossing; a bridge 40 m off stays apart', () => {
  const way = (id: number, x: number, hw: number) => ({ id, name: '', points: [[x, 0], [x, 12]] as Vec2[], halfWidth: hw });
  const out = bridgeWayBundles([way(1, 27, 2.6), way(2, 33, 2.6), way(3, 23.5, 0.75), way(4, 36.5, 0.75), way(5, 75, 2)]);
  assert.equal(out.length, 2);
  const b = out.find(w => w.id !== 5)!;
  assert.ok(Math.abs(b.points[0][0] - 30) < 1e-6 && Math.abs(b.halfWidth - 7.25) < 1e-6, `centred on the crossing: x ${b.points[0][0]}, half ${b.halfWidth}`);
  assert.deepEqual(out.find(w => w.id === 5)!.points, [[75, 0], [75, 12]]);
});

test('setDeckSides / deckEdgeSides: a way deck over opened water re-centres on the deck-level survey outline (De Clercqstraat, OSM 38282912)', () => {
  // A bundle axis along x at y = 0 with a 20 m half-width; the bridge's deck-level polygons run from y = -3 to y = 23.
  const n = 41, prof = (): DeckProfile => ({ id: 'OSM38282912', name: '', family: 'way-deck', x: Float64Array.from({ length: n }, (_, i) => i * 0.5), y: new Float64Array(n), s: Float64Array.from({ length: n }, (_, i) => i * 0.5), h: new Float64Array(n), halfWidth: new Float64Array(n).fill(20), water: [4, 16], deck: [3, 17], bbox: [-20, -20, 40, 20] });
  const onDeck = (_x: number, y: number) => y >= -3 && y <= 23 && !(y > 6 && y < 7);
  const e = deckEdgeSides(prof(), onDeck, 32);
  assert.ok(Math.abs(e[0]! - 23.1) < 0.2 && Math.abs(e[1]! - 3.1) < 0.2, `left ${e[0]}, right ${e[1]} (a 1 m verge gap crossed)`);
  const p = prof();
  setDeckSides(p, [e[0]!, e[1]!]);
  assert.ok(Math.abs(p.y[10] - 10) < 0.15 && Math.abs(p.halfWidth[10] - 13.1) < 0.15 && !p.sides, `axis y ${p.y[10]}, half ${p.halfWidth[10]}`);
  assert.ok(p.bbox[1] < -3 && p.bbox[3] > 23);
  // Without the survey: capped at the water beside the opening; a deck already inside stays as it was.
  const q = prof();
  capDeckSides(q, [12, 12]);
  assert.ok(Math.abs(q.halfWidth[0] - 12) < 1e-9 && Math.abs(q.y[0]) < 1e-9);
  const k = prof();
  capDeckSides(k, [25, 25]);
  assert.equal(k.halfWidth[0], 20);
});

test('mid-span land: a short land run under a deck with water both sides along it (BRU0067), not a dam', () => {
  // A canal along y (x 0..20) split by a 1.5 m gap at y 9.25..10.75; a deck along y over it, span y 2..18.
  const south: Vec2[] = [[0, 0], [20, 0], [20, 9.25], [0, 9.25]], north: Vec2[] = [[0, 10.75], [20, 10.75], [20, 20], [0, 20]];
  const n = 41, deck = { x: Float64Array.from({ length: n }, () => 10), y: Float64Array.from({ length: n }, (_, i) => i * 0.5), s: Float64Array.from({ length: n }, (_, i) => i * 0.5), deck: [2, 18] as [number, number] };
  assert.deepEqual(midSpanLand(deck, [[south], [north]]), [[9.5, 10.5]]);
  assert.deepEqual(midSpanLand(deck, [[south]]), [], 'land to the span end: a bank, not a strip');
  assert.deepEqual(midSpanLand(deck, [[[[0, 0], [20, 0], [20, 4], [0, 4]]], [north]]), [], 'a land run over 4 m is not a strip');
});

test('deck footprint over the reach: the street mask keeps the survey ground polygons between the bank and the span', () => {
  const field = flatField(() => 1, 2, 100, [[-1, -1], [0, -1], [-1, 0], [0, 0]]);
  const d = new GroundSurface(field, IDENTITY, 1).addDeck(syntheticDeck());
  const span = GroundSurface.footprint(d), reach = GroundSurface.footprint(d, [d.span[0] - 3, d.span[1] + 3]);
  const along = (ring: Vec2[]) => { const xs = ring.map(p => p[0]); return Math.max(...xs) - Math.min(...xs); };
  assert.ok(Math.abs(along(reach) - along(span) - 6) < 1.1, `reach footprint ${along(reach).toFixed(1)} m vs span ${along(span).toFixed(1)} m`);
  assert.deepEqual(GroundSurface.footprint(d, [d.span[0] + 2, d.span[1] - 2]), span, 'a range inside the span never shrinks it');
});

test('a houseboat half over the generalised shore gets its berth opened: water under the hull, the wall behind it', () => {
  // A canal y 0..10 along x with its north bank at y = 10; a 4 x 12 m boat at y 7..11 (1 m over the bank), one wholly in the water, one on land.
  const geo = { polygons: [[[[0, 0], [40, 0], [40, 10], [0, 10]] as Vec2[]]], shores: [[[0, 10], [40, 10]]] as Vec2[][] };
  const box = (x: number, y0: number, y1: number): Vec2[] => [[x, y0], [x + 12, y0], [x + 12, y1], [x, y1], [x, y0]];
  const boats = [{ id: 'over', ring: box(2, 7, 11) }, { id: 'afloat', ring: box(20, 2, 6) }, { id: 'yard', ring: box(26, 14, 18) }];
  const r = openUnderHouseboats(geo, boats, [0, -5, 40, 25], -1.77);
  assert.deepEqual(r.opened, ['over']);
  const berth = berthRect(boats[0].ring, MOORING_MARGIN_M)!;
  assert.ok(Math.abs(berth.area - 48) < 1e-6, 'min-area rectangle of the hull');
  const mask = buildWaterMask(r.geo, -2, -5, 42, 25, 0.25, 4);
  for (const [x, y] of [[3, 10.8], [8, 10.5], [13.5, 10.9]] as Vec2[]) assert.ok(maskDistance(mask, x, y) < 0, `water under the hull at ${x},${y}`);
  assert.ok(maskDistance(mask, 8, 12) > 0, 'land past the berth');
  // The old wall no longer runs through the hull; a new one stands behind it (water on its left).
  const crosses = (line: Vec2[]) => line.some((a, i) => i > 0 && (a[0] + line[i - 1][0]) / 2 > 2 && (a[0] + line[i - 1][0]) / 2 < 14 && Math.abs((a[1] + line[i - 1][1]) / 2 - 10) < 0.01);
  assert.ok(!r.geo.shores.some(crosses), 'no wall through the boat');
  const behind = r.geo.shores.filter(l => l.some(p => Math.abs(p[1] - 11.4) < 1e-6));
  assert.equal(behind.length, 1, 'one wall around the berth on the land side');
  const top = behind[0].filter(p => Math.abs(p[1] - 11.4) < 1e-6);
  assert.ok(top[0][0] > top[top.length - 1][0], 'its back runs west (water on its left, to the south)');
  assert.ok(behind[0].every(p => p[1] > 9.9), 'only where the berth is on land');
});

test('houseboat berths: the polygon-box prefilter (lane E6 #219) gives the same water, shores and berths as the plain scan', () => {
  // Many canals (some with holes) and many boats over their banks, as a dense city cell has.
  let s = 4242; const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32;
  const polygons: Vec2[][][] = [], shores: Vec2[][] = [];
  for (let k = 0; k < 40; k++) {
    const x = rnd() * 900, y = rnd() * 900, w = 20 + rnd() * 60, h = 8 + rnd() * 12;
    // Every fourth canal has a wiggly south bank of 100+ vertices (the banded test's case).
    const outer: Vec2[] = k % 4 ? [[x, y], [x + w, y], [x + w, y + h], [x, y + h]] : [...Array.from({ length: 120 }, (_, i) => [x + w * i / 119, y + Math.sin(i) * 0.7] as Vec2), [x + w, y + h], [x, y + h]];
    polygons.push(k % 5 ? [outer] : [outer, [[x + 2, y + 2], [x + 6, y + 2], [x + 6, y + 5], [x + 2, y + 5]]]);
    shores.push([[x, y + h], [x + w, y + h]], [[x + w, y], [x, y]]);
  }
  const boats: { id: string; ring: Vec2[] }[] = [];
  polygons.forEach(([o], k) => {
    for (let b = 0; b < 3; b++) {
      const bx = o[0][0] + 2 + rnd() * 10, by = o[2][1] - 3 + rnd() * 2.5, r = rnd() * 0.3;
      const pts: Vec2[] = [[0, 0], [12, 0], [12, 4], [0, 4]].map(([u, v]) => [bx + u * Math.cos(r) - v * Math.sin(r), by + u * Math.sin(r) + v * Math.cos(r)] as Vec2);
      boats.push({ id: `b${k}-${b}`, ring: [...pts, pts[0]] });
    }
  });
  const geo = { polygons, shores, levels: polygons.map((_, k) => -0.4 - k / 100) };
  const fast = openUnderHouseboats(geo, boats, [0, 0, 1000, 1000], -1.77);
  const plain = openUnderHouseboats(geo, boats, [0, 0, 1000, 1000], -1.77, false);
  assert.ok(fast.opened.length > 20, `berths opened (${fast.opened.length})`);
  assert.deepEqual(fast, plain);
});

const haveBoats = existsSync('public/data/extracts/amsterdam/houseboats.json') && existsSync('public/data/extracts/amsterdam/own-ground-osm-v1/cells.json');
test('regression (houseboats, user 2026-10-14): no houseboat in the Frederik Hendrikbuurt / Westerkanaal / Spaarndammerbuurt cells lies under land', { skip: !haveBoats }, async () => {
  const store = await readStore();
  const boats = (JSON.parse(readFileSync('public/data/extracts/amsterdam/houseboats.json', 'utf8')).boats as { id: string; ring: [number, number][] }[]).map(b => ({ id: b.id, ring: b.ring.map(([lng, lat]) => storeToLocal(lng, lat)) }));
  let total = 0;
  const covered: unknown[] = [];
  for (const key of HOUSEBOAT_LAND_CELLS) {
    if (!store.covers(key)) continue;
    const r = houseboatsOnLand(await readCell(key), boats);
    total += r.boats; covered.push(...r.covered.map(c => ({ key, ...c })));
  }
  assert.ok(total > 300, `boats checked: ${total}`);
  assert.deepEqual(covered, [], 'houseboat footprints under land');
});

// ------------------------------------------------------------- surface classes (user 2026-10-14, Houtmankade)
/** CIE76 ΔE between two sRGB colours. */
function deltaE(a: readonly number[], b: readonly number[]): number {
  const lab = (c: readonly number[]) => {
    const lin = c.map(v => { const u = v / 255; return u <= 0.04045 ? u / 12.92 : ((u + 0.055) / 1.055) ** 2.4; });
    const X = (0.4124 * lin[0] + 0.3576 * lin[1] + 0.1805 * lin[2]) / 0.95047, Y = 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2], Z = (0.0193 * lin[0] + 0.1192 * lin[1] + 0.9505 * lin[2]) / 1.08883;
    const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
    return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))];
  };
  const p = lab(a), q = lab(b);
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
}

test('surface legend: six classes on five meshes; a fietsstraat is a red road, a brick fietsstraat stays brick', () => {
  assert.deepEqual(Object.keys(SURFACE_LEGEND).sort(), ['asphalt', 'brick', 'concrete', 'cycle', 'fietsstraat', 'gravel']);
  const fiets = crossSection({ highway: 'residential', cyclestreet: 'yes', surface: 'asphalt' })!;
  assert.equal(carriagewayClass({ highway: 'residential', cyclestreet: 'yes' }, 'klinker'), 'fietsstraat');
  assert.equal(fiets.bands[0].kind, 'carriageway');
  assert.equal(fiets.bands[0].surface, 'cycle', 'red asphalt');
  assert.ok(!fiets.paint.some(p => p.offset === 0), 'no centre line');
  assert.equal(fiets.paint.filter(p => p.dash === null && Math.abs(p.offset) > 1).length, 2, 'edge lines: drawn as a road');
  assert.equal(crossSection({ highway: 'residential', bicycle_road: 'yes', surface: 'paving_stones' })!.bands[0].surface, 'klinker', 'brick fietsstraat stays brick');
  assert.equal(crossSection({ highway: 'tertiary', 'surface:colour': 'red', surface: 'asphalt' })!.bands[0].surface, 'cycle');
  assert.equal(carriagewayClass({ highway: 'residential' }, 'klinker'), 'brick');
});

test('klinker reads as brick, not cycle red: base colours ΔE ≥ 22 (was 18), herringbone covers its tile once, the tone mix keeps the base', () => {
  assert.ok(deltaE(STREET_GROUND.klinker.base, STREET_GROUND.cycle.base) >= 22, `ΔE ${deltaE(STREET_GROUND.klinker.base, STREET_GROUND.cycle.base).toFixed(1)}`);
  const units = 20, grid = new Uint8Array(units * units * 16);
  for (const b of herringboneBricks(units, KLINKER_TONES.length)) {
    for (let y = Math.max(0, b.y * 4); y < Math.min(units * 4, (b.y + b.h) * 4); y++) for (let x = Math.max(0, b.x * 4); x < Math.min(units * 4, (b.x + b.w) * 4); x++) grid[y * units * 4 + x]++;
  }
  assert.ok(grid.every(v => v === 1), 'every quarter-unit covered exactly once (seamless, no overlaps)');
  for (let c = 0; c < 3; c++) assert.ok(Math.abs(KLINKER_TONES.reduce((s, t) => s + t[c], 0) / KLINKER_TONES.length - 1) < 0.02);
});

test('asphalt grain (issue #63): zero mean, bounded, seamless mottle, deterministic', () => {
  const amp = { fine: 14, stones: 22, mottle: 6 }, size = 64, g = asphaltGrain(size, amp);
  assert.equal(g.length, size * size);
  assert.ok(Math.abs(g.reduce((s, v) => s + v, 0) / g.length) < 1e-4, 'mean 0: the tile averages to the palette base');
  assert.ok(g.every(v => Math.abs(v) <= amp.fine / 2 + amp.stones * 2 + amp.mottle + 1), 'bounded');
  assert.deepEqual(asphaltGrain(size, amp), g, 'same seed, same tile');
  // The mottle alone (no fine grain, no stones) wraps: the last column continues into the first.
  const m = asphaltGrain(size, { fine: 0, stones: 0, mottle: 10 });
  let edge = 0, inner = 0;
  for (let y = 0; y < size; y++) { edge = Math.max(edge, Math.abs(m[y * size + size - 1] - m[y * size])); inner = Math.max(inner, Math.abs(m[y * size + 1] - m[y * size])); }
  assert.ok(edge <= inner * 1.5 + 1e-6, `seam step ${edge.toFixed(2)} against an inner step ${inner.toFixed(2)}`);
});

test('regression (Houtmankade pair, user 2026-10-14): the west quay is asphalt with a centre line, the east quay klinker with tram rails', { skip: !haveCells }, () => {
  const ways = new Map<number, { tags: Record<string, string> }>();
  for (const k of ['-2_1', '-2_2']) for (const w of (JSON.parse(gunzipSync(readFileSync(`public/data/extracts/amsterdam/own-ground-osm-v1/cells/${k}.json.gz`)).toString()) as OsmGroundExtract).ways) ways.set(w.id, w);
  // 118447399: Houtmankade, primary, surface=asphalt (BGT rijbaan regionale weg, gesloten verharding), separate red cycleway beside it.
  const west = crossSection(ways.get(118447399)!.tags)!;
  assert.equal(west.bands[0].surface, 'asphalt');
  assert.ok(west.paint.some(p => p.offset === 0 && p.dash), 'centre dashes');
  // 743746050: Houtmankade, residential, embedded_rails=tram, no surface tag (BGT rijbaan lokale weg, open verharding = klinkers).
  const east = crossSection(ways.get(743746050)!.tags)!;
  assert.equal(carriagewayClass(ways.get(743746050)!.tags, 'klinker'), 'brick');
  assert.equal(east.bands[0].surface, 'klinker');
  assert.ok(east.rails.length > 0, 'the two dark lines are tram rails');
  assert.ok(!east.bands.some(b => b.surface === 'cycle'), 'nothing on the east quay is cycle red');
});

// ------------------------------------------------------------- junction road markings (user 2026-10-14)
test('junction markings: a side street gives way with shark teeth, a signalised junction gets stop lines, a painted cycle lane runs through', () => {
  assert.equal(mouthMarking('residential', 5, false), 'giveWay');
  assert.equal(mouthMarking('primary', 5, false), null, 'the main road keeps priority, unmarked');
  assert.equal(mouthMarking('residential', 1, false), null, 'equal classes: rechts voorrang, unmarked');
  assert.equal(mouthMarking('residential', 5, true), 'stop');
  assert.equal(mouthMarking('service', 5, false), null, 'an exit is not a junction arm to mark');
  const m = emptyMesh();
  assert.equal(sharkTeeth(m, { o: [0, 0], u: [1, 0] }, 0.15, 2.9, () => 0, 0.05), 4, '2.75 m inbound half: four teeth at a 0.75 m pitch');
  assert.ok(m.positions.length > 0);
  // A T: primary along x (two-way, painted cycle lanes both sides), a residential side street north from x = 0.
  const main: OsmWay = { id: 1, tags: { highway: 'primary', cycleway: 'lane', lanes: '2', sidewalk: 'no' }, g: [[-60, 0], [0, 0], [60, 0]] };
  const side: OsmWay = { id: 2, tags: { highway: 'residential', sidewalk: 'no' }, g: [[0, 0], [0, 50]] };
  const local = (ways: OsmWay[]) => prepareWays(ways, p => [p[0], p[1]]);
  // guessedPaint: the graph's mouth marks are priors, off in the game since issue #63; this tests the generator itself.
  const plain = buildStreets(local([main, side]), () => 0, { guessedPaint: true });
  assert.equal(plain.stats.markings.giveWays, 1, 'the side street gives way');
  assert.ok(plain.stats.markings.teeth >= 2);
  assert.equal(plain.stats.markings.stopLines, 0);
  assert.equal(plain.stats.markings.laneLinks, 2, 'both cycle lanes carried through the junction');
  assert.equal(plain.stats.markings.cycleCrossings, 1, 'the north lane crosses the side street mouth: block markings');
  const teeth = faces(plain.paint).filter(f => f.c[1] > 3 && f.c[1] < 12 && f.c[0] < 0 && f.c[0] > -3);
  assert.ok(teeth.length >= 2, 'teeth on the side street, on its inbound (west) half');
  const crossing: OsmWay = { id: 3, tags: { highway: 'footway', footway: 'crossing', crossing: 'traffic_signals' }, g: [[-4, 8], [4, 8]] };
  const lit = buildStreets(local([main, side, crossing]), () => 0, { guessedPaint: true });
  assert.equal(lit.stats.markings.stopLines, 3, 'signalised: every arm gets a stop line across its inbound half');
  assert.equal(lit.stats.markings.giveWays, 0, 'and no teeth');
});

test('regression (Nassaukade / Frederik Hendrikplantsoen, OSM n2306196651, user 2026-10-14): the junction carries its road paint', { skip: !haveCells }, async () => {
  const store = await readStore();
  const [x, y] = storeToLocal(4.8776303, 52.3785795);
  const cell = await readCell(store.cellAt(x, y));
  const area = (layer: 'paint' | 'cycle') => {
    const mesh = cell.layers[layer]!, p = mesh.positions, idx = mesh.indices;
    let a = 0;
    for (let t = 0; t < idx.length; t += 3) {
      const i = idx[t] * 3, j = idx[t + 1] * 3, k = idx[t + 2] * 3;
      if (Math.hypot((p[i] + p[j] + p[k]) / 3 - x, (p[i + 1] + p[j + 1] + p[k + 1]) / 3 - y) > 30) continue;
      a += Math.abs((p[j] - p[i]) * (p[k + 1] - p[i + 1]) - (p[k] - p[i]) * (p[j + 1] - p[i + 1])) / 2;
    }
    return a;
  };
  // Within 30 m: paint 43 m² and red 224 m² before the junction markings, 70 m² and 296 m² after. Issue #63
  // (2026-10-25): the band model draws no prior paint (centre and edge lines, graph teeth and stop lines, lane-link
  // blocks), so of the 70 m² only the mapped crossings' paint stays (18.6 m²); the red lanes carried through stay.
  assert.ok(area('paint') >= 15 && area('paint') < 43, `paint ${area('paint').toFixed(1)} m² (mapped crossings only)`);
  assert.ok(area('cycle') >= 270, `cycle red ${area('cycle').toFixed(1)} m² (lanes carried through)`);
});

test('park fill culling: a fill triangle inside one BGT surface goes; one over a hole or across two surfaces stays', () => {
  // Lawn A covers 0..20 x 0..20 with a 3 x 3 m hole at (12..15, 12..15); lawn B covers 20..40 x 0..20.
  const cell = { version: 2, key: 't', parks: [], hedges: [], lines: [], points: [], dropWays: [], surfaces: [
    { k: 'lawn', r: [encodeLine([[0, 0], [20, 0], [20, 20], [0, 20]]), encodeLine([[12, 12], [12, 15], [15, 15], [15, 12]])] },
    { k: 'lawn', r: [encodeLine([[20, 0], [40, 0], [40, 20], [20, 20]])] },
  ] } as unknown as ParksCell;
  const index = new SurfaceIndex([cell]), raster = index.raster([-1, -1, 41, 21], CULL_RES_M);
  assert.equal(index.own, 2, 'both surfaces belong to the first cell');
  const tri = (pts: [number, number][]) => { const m = emptyMesh(); for (const [x, y] of pts) { m.positions.push(x, y, 0); m.uvs.push(0, 0); } m.indices.push(0, 1, 2); return m; };
  assert.equal(cullCovered(tri([[2, 2], [8, 2], [2, 8]]), raster).dropped, 1, 'inside lawn A, clear of its edges');
  assert.equal(cullCovered(tri([[10, 10], [17, 10], [10, 17]]), raster).dropped, 0, 'over the hole');
  assert.equal(cullCovered(tri([[17, 2], [24, 2], [17, 8]]), raster).dropped, 0, 'across the seam between A and B');
  assert.equal(cullCovered(tri([[0.2, 2], [6, 2], [0.2, 8]]), raster).dropped, 0, 'within CULL_MARGIN_M of the edge');
  const kept = cullCovered(merge([tri([[2, 2], [8, 2], [2, 8]]), tri([[10, 10], [17, 10], [10, 17]])]), raster);
  assert.equal(kept.mesh.indices.length, 3);
  assert.equal(kept.mesh.positions.length, 9, 'vertices compacted');
});

test('far ring: radius only past the resident ring, blocks nearest first, one part per covered cell, under budget', () => {
  assert.equal(farRadiusM(1800, 2000), 0, 'the resident ring reaches the view');
  assert.equal(farRadiusM(3200, 2000), 4000);
  assert.equal(farRadiusM(40000, 2000), FAR_MAX_M);
  assert.deepEqual(farBlockCells('-1_0'), ['-2_0', '-1_0', '-2_1', '-1_1']);
  assert.equal(farBlockOf('-1_1'), '-1_0');
  const cellRect = (k: string): [number, number, number, number] => { const [cx, cy] = k.split('_').map(Number); return [cx * 1000, cy * 1000, cx * 1000 + 1000, cy * 1000 + 1000]; };
  const blocks = farBlocksWithin([500, 500], '0_0', 2500, 1000, cellRect);
  assert.equal(blocks[0].key, '0_0');
  assert.ok(blocks.every((b, i) => i === 0 || b.d >= blocks[i - 1].d), 'nearest first');
  assert.ok(blocks.some(b => b.key === '1_0') && !blocks.some(b => b.key === '2_0'), 'block 2_0 starts 3.5 km away');
  assert.deepEqual(simplify([[0, 0], [10, 0.5], [20, 0], [30, 10]], 1), [[0, 0], [20, 0], [30, 10]]);
  const ll = (p: Vec2): [number, number] => p as [number, number];
  const osm = { version: 1, box: '', centre: [0, 0], fetched: '', attribution: '', areas: [{ id: 'a', kind: 'park', rings: [[[100, 100], [300, 100], [300, 300], [100, 300], [100, 100]]] }],
    ways: [{ id: 1, tags: { highway: 'residential' }, g: [[0, 500], [1000, 500]] }, { id: 2, tags: { highway: 'primary' }, g: [[500, 0], [500, 1000]] }] } as unknown as OsmGroundExtract;
  const water = { polygons: [[[[600, 600], [900, 600], [900, 900], [600, 900]]]], shores: [] } as WaterGeometry;
  const b = buildFarBlock({ key: '0_0', rect: [0, 0, 1000, 1000], ground: () => 1, project: p => ll(p as Vec2), cells: [{ key: '0_0', rect: [0, 0, 1000, 1000], osm, water }] });
  assert.deepEqual(b.parts.map(p => p.key), ['0_0']);
  assert.equal(b.stats.byLayer.land, 2 * 20 * 20, 'a 50 m grid over 1 km');
  assert.equal(b.stats.byLayer.green, 2);
  assert.equal(b.stats.byLayer.water, 2);
  assert.equal(b.stats.byLayer.street, 4, 'two straight bands, one quad each');
  assert.ok(b.stats.triangles <= FAR_BLOCK_BUDGET && b.parts[0].mesh.colors, 'vertex coloured, under budget');
  const zs = [...b.parts[0].mesh.positions].filter((_, i) => i % 3 === 2);
  assert.equal(Math.min(...zs), 1, 'land on the relief');
  assert.ok(Math.abs(Math.max(...zs) - 1 - FAR_LIFT.street) < 1e-6, 'streets lifted over the relief');
});

test('ground light: level sunlit ground draws its palette luminance; the road stays above the shade floor in cast shadow (live play 2026-10-14)', () => {
  // Before the gain the rig drew level ground at 0.83 of its albedo (sRGB ≈ 0.92): the "city too dark".
  assert.ok(Math.abs(flatGroundLuminance(LEGACY_LIGHT_RIG) - 0.828) < 0.01, `legacy rig lights level ground at ${flatGroundLuminance(LEGACY_LIGHT_RIG)}`);
  // The sunny look (look/sunny.ts, default since 2026-10-16) folds its exposure into the rig and white-balances it:
  // level ground received neutral light at 1.004 (gain 0.996). Since the 0.55 shade ratio (look/sunny.ts
  // SUNNY_SHADE_RATIO, 2026-10-16 one-material lane) the stronger sky fill lights it at 1.116, and the gain (0.896)
  // divides that out, so the ground still draws its palette, hue included.
  assert.ok(Math.abs(flatGroundLuminance() - 1.116) < 0.01, `sunny rig lights level ground at ${flatGroundLuminance()}`);
  assert.ok(Math.abs(flatGroundGain(LEGACY_LIGHT_RIG) - 1.208) < 0.01 && Math.abs(FLAT_GROUND_GAIN - 0.896) < 0.01, `gains ${flatGroundGain(LEGACY_LIGHT_RIG)} / ${FLAT_GROUND_GAIN}`);
  assert.ok(Math.abs(FLAT_GROUND_GAIN * flatGroundLuminance() - 1) < 1e-9);
  for (const v of [60, 104, 164, 220]) assert.ok(Math.abs(drawnGrey(v, FLAT_GROUND_GAIN) - v) < 0.01, `palette ${v} draws ${drawnGrey(v, FLAT_GROUND_GAIN)}`);
  const asphalt = 0.2126 * STREET_GROUND.asphalt.base[0] + 0.7152 * STREET_GROUND.asphalt.base[1] + 0.0722 * STREET_GROUND.asphalt.base[2];
  const klinker = 0.2126 * STREET_GROUND.klinker.base[0] + 0.7152 * STREET_GROUND.klinker.base[1] + 0.0722 * STREET_GROUND.klinker.base[2];
  // docs/LOOK.md §Driving corridor readability: the road under the rider never below the shade-side range (65–75).
  // At shadow depth 0.85 (2026-12-17, David's pick) asphalt in cast shadow draws ~74.5, inside the range; the floor is
  // the range's bottom.
  assert.ok(drawnGrey(asphalt, FLAT_GROUND_GAIN, true) >= 65, `asphalt in cast shadow draws ${drawnGrey(asphalt, FLAT_GROUND_GAIN, true)}`);
  assert.ok(asphalt < klinker, 'asphalt stays darker than the klinker carriageway');
});

// ------------------------------------------------------------- Westerkanaal lock island (live play 2026-10-14)
// The "mid-canal land blob" on the Westerkanaal off the Houtmankade is the middle head of the
// Westerkanaalschutsluis (OSM w797542031 / w1308281538, Q85308137): an inner ring of the water
// multipolygon r1142453, ~75 m² of concrete with the lock's lamps and posts, flanked by the two
// lock passages and the bank heads (PDOK aerial 2025; docs/images/live-play-20261014/anomaly-blob-before-after.jpg).
// It is real ground and must stay land; the berth rule (moorings.ts) must not open it.
const WESTERKANAAL_LOCK_ISLAND = { at: [4.884192, 52.387752] as const, areaM2: [50, 120] as const };
test('regression: the Westerkanaalschutsluis middle head stays an island, with and without houseboat berths', { skip: !haveCells }, async () => {
  for (const moorings of [true, false]) {
    const store = new GroundStore(async path => {
      const bytes = readFileSync(`public/data/extracts/amsterdam/${path}`);
      return new Uint8Array(bytes[0] === 0x1f && bytes[1] === 0x8b ? gunzipSync(bytes) : bytes);
    }, { moorings });
    await store.init();
    const [x, y] = storeToLocal(...WESTERKANAAL_LOCK_ISLAND.at);
    const geo = (await store.waterCell(store.cellAt(x, y)))!;
    const holes = geo.polygons.flatMap(poly => poly.slice(1)).filter(ring => {
      const cx = ring.reduce((s, p) => s + p[0], 0) / ring.length, cy = ring.reduce((s, p) => s + p[1], 0) / ring.length;
      return Math.hypot(cx - x, cy - y) < 30;
    });
    assert.equal(holes.length, 1, `moorings=${moorings}: one island at the lock`);
    let a = 0; const ring = holes[0];
    for (let i = 0; i < ring.length; i++) { const p = ring[i], q = ring[(i + 1) % ring.length]; a += p[0] * q[1] - q[0] * p[1]; }
    assert.ok(Math.abs(a / 2) > WESTERKANAAL_LOCK_ISLAND.areaM2[0] && Math.abs(a / 2) < WESTERKANAAL_LOCK_ISLAND.areaM2[1], `island ${Math.abs(a / 2).toFixed(1)} m²`);
    const mask = buildWaterMask(geo, x - 40, y - 40, x + 40, y + 40, 0.5);
    assert.ok(maskDistance(mask, x, y) > 0, 'land on the island');
    assert.ok(maskDistance(mask, x - 12, y) < 0 && maskDistance(mask, x + 12, y) < 0, 'both lock passages are water');
  }
});

// ------------------------------------------------------------- ground look variants (user 2026-10-14, "city too dark")
test('ground looks: default is palette.ts untouched; bright hits its luma targets and keeps the legend ΔE ≥ 20', () => {
  const luma = (c: readonly number[]) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  const rgbOf = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const d = groundPalette('default');
  assert.deepEqual(d.street, { ...STREET_GROUND, brick: STREET_GROUND.klinker }); assert.equal(d.tones, GROUND_TONES);
  const def = basemapGroundPatches([{ id: 'road_minor', type: 'line', 'source-layer': 'transportation' }, { id: 'water', type: 'fill', 'source-layer': 'water' }], groundPalette('default'));
  assert.deepEqual(def.map(p => p.value), ['rgb(86,88,93)', '#46707c', '#46707c'], 'default basemap patches unchanged');
  // Targets: bright road ~144 (road look v2; 130 before) / pavement ~175 / water ~124 (docs/ground-tones-20261014.md).
  assert.equal(GROUND_LOOK_DEFAULT, 'bright');
  const { street, tones } = groundPalette('bright');
  assert.ok(Math.abs(luma(street.asphalt.base) - 144) <= 4, `road luma ${luma(street.asphalt.base).toFixed(0)}`);
  assert.ok(Math.abs(luma(street.pavement.base) - 175) <= 4, `pavement luma ${luma(street.pavement.base).toFixed(0)}`);
  assert.ok(Math.abs(luma(rgbOf(tones.water)) - 124) <= 4, `water luma ${luma(rgbOf(tones.water)).toFixed(0)}`);
  // Option C1 on issue #7 (user 2026-10-24, "C1 sure"): photo-like klinker, the herringbone pattern carries the
  // klinker/asphalt legend, so that pair's colour rule is the C1 tone's ΔE (9.4, gate 9); cycle red stays ≥ 20 from both.
  for (const [a, b, min] of [['asphalt', 'cycle', 20], ['asphalt', 'klinker', 9], ['klinker', 'cycle', 20]] as const) {
    const e = deltaE(street[a].base, street[b].base);
    assert.ok(e >= min, `${a}/${b} ΔE ${e.toFixed(1)}`);
  }
  // Road look v2 (2026-10-16): inrit / parking klinker is a muted grey brick near the pavement (ΔE ≤ 10, luma within
  // 20 of it) and still warmer than the asphalt; the klinker carriageway stays brick (legend above) but is no longer
  // the saturated brown (chroma under 60, luma ≥ 110).
  assert.ok(deltaE(street.brick.base, street.pavement.base) <= 10, `brick/pavement ΔE ${deltaE(street.brick.base, street.pavement.base).toFixed(1)}`);
  assert.ok(Math.abs(luma(street.brick.base) - luma(street.pavement.base)) <= 20, 'inrit brick near the pavement');
  assert.ok(street.brick.base[0] - street.brick.base[2] > street.asphalt.base[0] - street.asphalt.base[2], 'inrit brick warmer than asphalt');
  // C1 (#7): road klinker and inrit brick are both photo-like greyish brick now; ΔE ≥ 10 (was 15), the tone mix differs.
  assert.ok(deltaE(street.klinker.base, street.brick.base) >= 10, `road klinker distinct from inrit brick: ΔE ${deltaE(street.klinker.base, street.brick.base).toFixed(1)}`);
  assert.ok(Math.max(...street.klinker.base) - Math.min(...street.klinker.base) < 60 && luma(street.klinker.base) >= 110, `klinker ${street.klinker.base}`);
  // Tram rails are dark grooves (issue #52, user 2026-10-24: light rails read as "thin white lines"; the orthophoto
  // has them darker than the asphalt beside them): at least 40 under the asphalt's luma.
  assert.ok(luma(rgbOf(street.rail)) < luma(street.asphalt.base) - 40, `rail ${street.rail} a dark groove on the asphalt`);
  // Only ground: paint, bollards, parks and woods are today's.
  for (const k of ['paint', 'bollard'] as const) assert.equal(street[k], STREET_GROUND[k]);
  for (const k of ['park', 'wood', 'lawn', 'shrub', 'bed', 'bark', 'sand', 'gravel', 'parkGravel'] as const) assert.equal(tones[k], GROUND_TONES[k]);
  assert.equal(tones.pond, tones.water);
  // The canal is blue, not grey-green (user 2026-10-16: "why is the water this color now?", "just pick a good blue").
  { const [r, g, b] = rgbOf(tones.water); assert.ok(b > g && g > r && b - r >= 60, `bright canal blue: ${tones.water}`); }
  const bright = basemapGroundPatches([{ id: 'water', type: 'fill', 'source-layer': 'water' }], groundPalette('bright'));
  assert.equal(bright[0].value, groundPalette('bright').tones.water);
});

test('a movable leaf gets fixed spans to the quays its bridge way reaches (Nijlpaardenbrug BRU1907)', () => {
  // A 10 x 4 m leaf along x at x 15..25; the OSM bridge way runs quay to quay, x 0..40.
  const leaf: Vec2[] = [[15, -2], [25, -2], [25, 2], [15, 2]];
  const spans = movableApproaches(leaf, [[[0, 0.3], [40, 0.3]]]);
  assert.equal(spans.length, 2, 'one span either side');
  const xs = spans.map(r => r.map(p => p[0])).map(x => [Math.min(...x), Math.max(...x)]).sort((a, b) => a[0] - b[0]);
  assert.ok(Math.abs(xs[0][0] - 0) < 1e-6 && Math.abs(xs[0][1] - 15.05) < 1e-6, `west span to the way's end, overlapping the leaf (${xs[0]})`);
  assert.ok(Math.abs(xs[1][0] - 24.95) < 1e-6 && Math.abs(xs[1][1] - 40) < 1e-6, `east span (${xs[1]})`);
  for (const r of spans) { const ys = r.map(p => p[1]); assert.ok(Math.abs(Math.min(...ys) + 2) < 1e-6 && Math.abs(Math.max(...ys) - 2) < 1e-6, 'as wide as the leaf'); }
  assert.equal(movableApproaches(leaf, [[[16, 0], [24, 0]]]).length, 0, 'a way that ends on the leaf adds nothing');
  assert.equal(movableApproaches(leaf, [[[0, 30], [40, 30]]]).length, 0, 'a way that misses the leaf adds nothing');
  const long = movableApproaches(leaf, [[[-100, 0], [40, 0]]]).flatMap(r => r.map(p => p[0]));
  assert.ok(Math.abs(Math.min(...long) - (15 - APPROACH_MAX_M)) < 1e-6, 'capped at APPROACH_MAX_M');
});

// ------------------------------------------------------------------ courtyards (ride review J4, BGT block interiors)

test('courtyards: BGT class → courtyard surface (erf by the aerial vegetated share)', () => {
  const b = (fysiek_voorkomen: string, plus_fysiek_voorkomen: string | null = null) => ({ fysiek_voorkomen, plus_fysiek_voorkomen });
  assert.equal(courtyardSurface('begroeidterreindeel', b('groenvoorziening')), 'lawn');
  assert.equal(courtyardSurface('begroeidterreindeel', b('groenvoorziening', 'heesters')), 'shrub');
  assert.equal(courtyardSurface('begroeidterreindeel', b('groenvoorziening', 'planten')), 'bed');
  assert.equal(courtyardSurface('begroeidterreindeel', b('groenvoorziening', 'boomschors')), 'bark');
  assert.equal(courtyardSurface('begroeidterreindeel', b('struiken')), 'shrub');
  assert.equal(courtyardSurface('onbegroeidterreindeel', b('zand')), 'sand');
  assert.equal(courtyardSurface('onbegroeidterreindeel', b('half verhard')), 'gravel');
  assert.equal(courtyardSurface('onbegroeidterreindeel', b('onverhard')), 'gravel');
  assert.equal(courtyardSurface('onbegroeidterreindeel', b('open verharding')), 'paving');
  assert.equal(courtyardSurface('onbegroeidterreindeel', b('gesloten verharding')), 'paving');
  assert.equal(courtyardSurface('ondersteunendwegdeel', { ...b('groenvoorziening'), functie: 'berm' }), 'lawn');
  assert.equal(courtyardSurface('ondersteunendwegdeel', { ...b('open verharding'), functie: 'verkeerseiland' }), 'paving');
  // An erf (yard): BGT says nothing of its cover; the aerial decides, and an unknown share draws nothing.
  assert.equal(courtyardSurface('onbegroeidterreindeel', b('erf'), null), null);
  assert.equal(courtyardSurface('onbegroeidterreindeel', b('erf'), LAWN_SHARE), 'lawn');
  assert.equal(courtyardSurface('onbegroeidterreindeel', b('erf'), BED_SHARE), 'bed');
  assert.equal(courtyardSurface('onbegroeidterreindeel', b('erf'), BED_SHARE - 0.01), 'paving');
  assert.equal(courtyardSurface('onbegroeidterreindeel', b('transitie')), null);
  assert.equal(courtyardSurface('pand', b('erf'), 1), null);
  for (const s of COURTYARD_SURFACES) assert.ok(SURFACE_LAYER[s], `${s} has a park layer`);
});

test('courtyards: CIR pixels (NIR, red, green) and the vegetated share', () => {
  assert.equal(pixelVegetated(200, 90, 100), true);
  assert.equal(pixelVegetated(110, 120, 110), false);
  assert.equal(pixelVegetated(40, 30, 30), null, 'shadow is unknown');
  assert.equal(vegetatedShare({ veg: 30, bare: 10, shadow: 10 }), 0.75);
  assert.equal(vegetatedShare({ veg: 3, bare: 2, shadow: 0 }), null, 'too few lit pixels');
  assert.equal(vegetatedShare({ veg: 10, bare: 0, shadow: 100 }), null, 'mostly shadow');
});

test('courtyards: a yard enclosed by buildings is a block interior, a front garden facing a street is not', () => {
  const box = (x0: number, y0: number, x1: number, y1: number): CourtyardSegment[] => segmentsOf([[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]], true);
  // A closed block: four 10 m deep building rows round a 40 × 40 m yard (centre 0, 0), streets outside them.
  const north = box(-30, 20, 30, 30), south = box(-30, -30, 30, -20), west = box(-30, -20, -20, 20), east = box(20, -20, 30, 20);
  const streets = [...segmentsOf([[-200, 40], [200, 40]], false), ...segmentsOf([[-200, -40], [200, -40]], false)];
  const closed = new SegmentIndex([...north, ...south, ...west, ...east, ...streets]);
  assert.equal(closedRays(closed, 0, 0), RAYS);
  assert.ok(inBlockInterior(closed, 5, -5));
  // A 4 m gate in the east row: one gap is allowed.
  const gate = new SegmentIndex([...north, ...south, ...west, ...box(20, -20, 30, -2), ...box(20, 2, 30, 20), ...streets]);
  assert.ok(inBlockInterior(gate, 0, 0));
  // A front garden between the north row and the street: half its rays meet the street first.
  assert.ok(!inBlockInterior(closed, 0, 35));
  // An open square (no buildings within RAY_M): nothing closes.
  assert.equal(closedRays(new SegmentIndex(streets), 0, 0), 0);
});

test('regression (streamed cell): a courtyards-v1 lawn draws in the muted garden layer over the land', { skip: !haveCells }, async () => {
  const store = fsStore();
  await store.init();
  const [x, y] = storeToLocal(4.88513, 52.37724), key = store.cellAt(x, y);
  const input = await store.cellInput(key, 0);
  const ring = encodeLine([[x - 40, y - 40], [x - 10, y - 40], [x - 10, y - 10], [x - 40, y - 10], [x - 40, y - 40]]);
  const yard: CourtyardsCell = { version: 1, key, areas: [{ id: 'test', k: 'lawn', r: [ring] }] };
  const cell = buildCell({ ...input, courtyards: yard, courtyardsAround: [yard], pockets: false });
  assert.equal(cell.stats.courtyards, 1);
  // Courtyard green (lane road-look-continuity 2026-10-29): block-interior grass is the muted garden, not park lawn.
  assert.equal(layersAt(cell, x - 25, y - 25).top, 'garden');
  assert.ok(!layersAt(cell, x - 25, y - 25).hits.some(h => h.layer === 'land'), 'the land under a 30 m yard is culled');
});

// A mapped square paints its whole area, grass beds included. The two fills drape the same relief on their own
// triangulations, so on a few metres of slope they cross by up to 2 cm, and at 300 m one depth quantum is ~4 mm:
// the pair interleaved per triangle and the grass shimmered through the paving in shards that crawled with the
// camera (Rembrandtplein, 2026-10-23). The paved fill is cut where the green is, so nothing is drawn over it.
test('regression (streamed cell): Rembrandtplein\'s grass beds are cut out of the square\'s paving', { skip: !haveCells }, async () => {
  const store = await readStore();
  const [x, y] = storeToLocal(4.8966, 52.3662), key = store.cellAt(x, y);
  const input = await store.cellInput(key, 0);
  const cell = await readCell(key);
  assert.ok((cell.stats.greenCut ?? 0) > 0, 'green rings are cut out of the paved fills');
  assert.ok((cell.stats.byLayer.square ?? 0) > 0, 'the square itself is still drawn');
  // Every OSM green ring near the square: no paved area triangle covers any point inside it.
  const green = (input.osm?.areas ?? []).filter(a => a.kind === 'grass' || a.kind === 'park' || a.kind === 'wood');
  const inRing = (p: Vec2, ring: Vec2[]) => {
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i], [xj, yj] = ring[j];
      if ((yi > p[1]) !== (yj > p[1]) && p[0] < (xj - xi) * (p[1] - yi) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  };
  let probes = 0;
  for (const a of green) for (const r of a.rings) {
    const ring = r.slice(0, -1).map(q => input.project(q));
    const cx = ring.reduce((s, p) => s + p[0], 0) / ring.length, cy = ring.reduce((s, p) => s + p[1], 0) / ring.length;
    if (Math.hypot(cx - x, cy - y) > 220) continue;
    const xs = ring.map(p => p[0]), ys = ring.map(p => p[1]);
    for (let px = Math.min(...xs) + 0.5; px < Math.max(...xs) - 0.5; px += 1.5) for (let py = Math.min(...ys) + 0.5; py < Math.max(...ys) - 0.5; py += 1.5) {
      if (!inRing([px, py], ring)) continue;
      probes++;
      const paved = layersAt(cell, px, py).hits.filter(h => h.layer === 'square' || h.layer === 'parking');
      assert.equal(paved.length, 0, `no paved fill at (${px.toFixed(1)}, ${py.toFixed(1)}): ${paved.map(h => `${h.layer}@${h.z}`).join(' ')}`);
    }
  }
  assert.ok(probes > 200, `probes inside the beds (${probes})`);
});

// A fill drapes the 5 m land grid at its own vertices, so on a crest of that grid the plane between them dipped
// under it — 9 cm at p99 in the park cells — and the bare land poked through the grass as beige specks (the
// Vondelpark lawn once its fill stopped hiding them). drapeBisect now splits a fill that would sag under the land.
test('regression (streamed cell): no green fill sags under the land it covers (Vondelpark)', { skip: !haveCells }, async () => {
  const store = await readStore();
  const [x, y] = storeToLocal(4.8780, 52.35385), key = store.cellAt(x, y);
  const input = await store.cellInput(key, 0);
  const cell = await readCell(key);
  const rings = [
    ...(input.osm?.areas ?? []).filter(a => a.kind === 'grass' || a.kind === 'park' || a.kind === 'wood')
      .flatMap(a => a.rings.map(r => r.slice(0, -1).map(q => input.project(q)))),
    ...(input.parks?.surfaces ?? []).flatMap(s => s.r.map(decodeLine)),
  ];
  const inside = (p: Vec2, ring: Vec2[]) => {
    let hit = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i], [xj, yj] = ring[j];
      if ((yi > p[1]) !== (yj > p[1]) && p[0] < (xj - xi) * (p[1] - yi) / (yj - yi) + xi) hit = !hit;
    }
    return hit;
  };
  const green: string[] = ['park', 'lawn', 'bed', 'shrub', 'bark', 'sand', 'parkGravel', 'parkPath', 'pond', 'wood'];
  let probes = 0;
  const sags: number[] = [];
  for (const ring of rings) {
    const xs = ring.map(p => p[0]), ys = ring.map(p => p[1]);
    for (let px = Math.ceil(Math.min(...xs) / 5) * 5; px < Math.max(...xs); px += 5) for (let py = Math.ceil(Math.min(...ys) / 5) * 5; py < Math.max(...ys); py += 5) {
      if (!inside([px, py], ring)) continue;
      const hits = layersAt(cell, px, py).hits.filter(h => !h.cut);
      const land = hits.find(h => h.layer === 'land'), fills = hits.filter(h => green.includes(h.layer));
      if (!land || !fills.length) continue;
      probes++;
      sags.push(land.z - Math.max(...fills.map(h => h.z)));
    }
  }
  sags.sort((a, b) => a - b);
  assert.ok(probes > 500, `green nodes sampled (${probes})`);
  const at = (q: number) => sags[Math.min(sags.length - 1, Math.floor(q * sags.length))];
  assert.ok(at(0.999) < 0.02, `the land stays under the green fills at p99.9 (${(at(0.999) * 100).toFixed(1)} cm)`);
  // A bank steeper than the 1 m refinement floor still cuts a corner: a handful of nodes, never a field.
  assert.ok(sags.filter(s => s > 0.05).length <= 2, `no more than two bank corners over 5 cm (${sags.filter(s => s > 0.05).length})`);
});

// Landed platforms (landedPlatforms.ts, 2026-10-16): the Homomonument's stepped stone brings its own granite walls from the quay
// into the Keizersgracht, so the municipal quay wall skips the shore across it, as it does under a bridge deck.
test('landed platform: the quay wall leaves out the shore across the Homomonument steps, pinned to the builder', async () => {
  const {LANDED_PLATFORMS, inLandedPlatform, landedPlatformRings} = await import('./landedPlatforms');
  const {homomonumentQuayPlatformRing, homomonumentStones} = await import('../../../scripts/landmarks/memorial-builders');
  const pinned = LANDED_PLATFORMS.find(p => p.id === 'homomonument-steps')!, fromBuilder = homomonumentQuayPlatformRing();
  assert.equal(pinned.ring.length, 3);
  pinned.ring.forEach((p, i) => { assert.ok(Math.abs(p[0] - fromBuilder[i][0]) < 2e-7 && Math.abs(p[1] - fromBuilder[i][1]) < 2e-7, `ring vertex ${i} matches the builder's padded stone`); });
  // In the game frame: the stepped stone's tip (east, into the canal), its base corners and the BGT quay crossing on its axis are inside; the podium and the flush stone are not.
  const rings = landedPlatformRings(toLocal), inside = inLandedPlatform(rings);
  const anchor = [4.8846925, 52.37443243333333] as const, sx = 111320 * Math.cos(anchor[1] * Math.PI / 180);
  const at = (x: number, ySouth: number) => toLocal(anchor[0] + x / sx, anchor[1] - ySouth / 111320);
  const [north, east, southWest] = homomonumentStones();
  for (const p of [east.tip, east.left, east.right]) assert.ok(inside(...at(p.x, p.y)), `stepped stone vertex (${p.x.toFixed(1)}, ${p.y.toFixed(1)}) is on the platform`);
  assert.ok(inside(...at(12.56 * 0.975, 12.56 * 0.223)), 'the BGT quay crossing 12.56 m along the axis is on the platform');
  for (const p of [north.tip, southWest.tip, new (await import('three')).Vector2(0, 0)]) assert.ok(!inside(...at(p.x, p.y)), 'the other stones and the centroid are not');
  // A shore running through the platform gets no quay wall there; the same shore elsewhere does.
  const ring = rings[0], cx = ring.reduce((s, p) => s + p[0], 0) / 3, cy = ring.reduce((s, p) => s + p[1], 0) / 3;
  const shore: Vec2[] = [[cx - 40, cy], [cx + 40, cy]];
  const walled = quayWallMesh({ polygons: [], shores: [shore] }, () => 0.5, -1.77, 2, 0, inside), plain = quayWallMesh({ polygons: [], shores: [shore] }, () => 0.5, -1.77, 2, 0);
  assert.ok(walled.indices.length > 0 && walled.indices.length < plain.indices.length, `fewer wall triangles with the platform skipped (${walled.indices.length} < ${plain.indices.length})`);
  for (let i = 0; i < walled.positions.length; i += 3) assert.ok(Math.hypot(walled.positions[i] - cx, walled.positions[i + 1] - cy) > 1.5, 'no wall vertex at the platform\'s middle');
  assert.ok(Array.from({length: plain.positions.length / 3}, (_, k) => k).some(k => Math.hypot(plain.positions[k * 3] - cx, plain.positions[k * 3 + 1] - cy) <= 1.5), 'without the skip the wall runs through it');
});

// Road diagnosis by source (sourceTrace.ts, lane roads-diagnose 2026-10-23): tracing must not change a byte of the
// build, must tag every triangle, and must tell the BGT fietspad, the cycle-lane ribbons and the paint apart.
test('source tracing: byte-identical build, every triangle tagged (De Clercqstraat × Bilderdijkstraat, roads-v1)', { skip: !haveCells }, async () => {
  const { setSourceTracing, sourceOfCode } = await import('./sourceTrace');
  const store = new GroundStore(async path => { const b = readFileSync(`public/data/extracts/amsterdam/${path}`); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); }, { roads: true });
  await store.init();
  const [x, y] = storeToLocal(4.87059, 52.37102), key = store.cellAt(x, y);
  const plain = buildCell(await store.cellInput(key, 0));
  setSourceTracing(true);
  let traced: ReturnType<typeof buildCell>;
  try { traced = buildCell(await store.cellInput(key, 0)); } finally { setSourceTracing(false); }
  assert.equal(plain.sources, undefined);
  const seen = new Set<string>();
  for (const [layer, m] of Object.entries(plain.layers)) {
    const t = traced.layers[layer as keyof typeof traced.layers]!;
    assert.deepEqual(Buffer.from(t.positions.buffer), Buffer.from(m!.positions.buffer), `${layer} positions`);
    assert.deepEqual(Buffer.from(t.indices.buffer), Buffer.from(m!.indices.buffer), `${layer} indices`);
    const src = traced.sources![layer as keyof typeof traced.layers]!;
    assert.equal(src.length, m!.indices.length / 3, `${layer}: one source per triangle`);
    for (const c of src) { assert.ok(c > 0, `${layer}: untagged triangle`); seen.add(`${layer}:${sourceOfCode(c)}`); }
  }
  for (const k of ['asphalt:bgtCarriage', 'cycle:bgtCycle', 'paving:bgtFoot', 'land:land', 'paint:nodePaint']) assert.ok(seen.has(k), `${k} in ${[...seen].sort().join(' ')}`);
});

test('compact meshes (phones): the same vertices, normals within a degree, linear colours, 16-bit indices, uv from the position', async () => {
  const { compactMesh, compactCell, isCompact, gpuMeshBytes, cellGpuTransferables } = await import('./compactMesh');
  const m = emptyMesh(true);
  for (let i = 0; i < 40; i++) vertex(m, i, i * 0.5, Math.sin(i) * 0.3, [i / 40, 0.5, 1]);
  for (let i = 0; i + 2 < 40; i++) m.indices.push(i, i + 1, i + 2);
  const p = packMesh(m), c = compactMesh(p);
  assert.ok(isCompact(c) && !isCompact(p));
  assert.equal(c.positions, p.positions, 'positions shared, not copied');
  assert.ok(c.indices instanceof Uint16Array); assert.deepEqual([...c.indices], [...p.indices]);
  for (let v = 0; v < 40; v++) {
    // The uv the game reads from the position buffer is the uv the build wrote.
    assert.equal(p.uvs[v * 2], c.positions[v * 3]); assert.equal(p.uvs[v * 2 + 1], c.positions[v * 3 + 1]);
    const a = [p.normals[v * 3], p.normals[v * 3 + 1], p.normals[v * 3 + 2]], b = [c.normals[v * 3] / 127, c.normals[v * 3 + 1] / 127, c.normals[v * 3 + 2] / 127];
    const cos = (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / Math.hypot(...b);
    assert.ok(cos > Math.cos(Math.PI / 180), `normal ${v} within a degree`);
    for (let k = 0; k < 3; k++) assert.ok(Math.abs(c.colors![v * 3 + k] / 65535 - Math.pow(p.colors![v * 3 + k], 2.2)) < 1e-4);
  }
  assert.ok(gpuMeshBytes(c) < 0.6 * gpuMeshBytes(p), `${gpuMeshBytes(c)} vs ${gpuMeshBytes(p)}`);
  // Over 65,536 vertices the indices stay 32-bit.
  const big = emptyMesh();
  for (let i = 0; i < 70000; i++) vertex(big, i % 300, Math.floor(i / 300), 0);
  big.indices.push(0, 1, 69999);
  assert.ok(compactMesh(packMesh(big)).indices instanceof Uint32Array);
  const cell = compactCell({ key: '0_0', lod: 0, rect: [0, 0, 1, 1], layers: { land: p }, mask: null, stats: { bytes: 0 } } as never);
  assert.equal(cell.stats.bytes, gpuMeshBytes(cell.layers.land as never)); assert.equal(cellGpuTransferables(cell).length, 4);
});

// Rail viaducts over streets (railViaducts.ts, issue #57), on a synthetic passage in a planar frame: 40 m between the
// abutments (x = 0 and x = 40), 60 m deep; track bed at 5.6 m beyond them, streets at 0.5 (south) and 1.3 (north).
const testViaduct = (): RailViaduct => ({
  id: 'test', label: 'test', evidence: 'synthetic',
  ring: [[0, 0], [40, 0], [40, 60], [0, 60]], abutments: [1, 3], deck: [[0, -4], [40, -4], [40, 60], [0, 60]],
  piers: [{ at: [20, 20], size: [2.7, 3.5], angleDeg: 90 }, { at: [80, 20], size: [2.7, 3.5], angleDeg: 90 }],
  columns: [{ at: [20, -2], r: 0.5 }], deckDepthM: 1.1,
});
const flatProject = (p: [number, number]): Vec2 => [p[0], p[1]];

test('capViaductFloor: the passage and the strips behind its abutments drop to the open sides\' street level, the bed beyond stays (issue #57)', () => {
  const step = 2, ox = -60, oy = -40, w = 90, h = 80, data = new Float32Array(w * h), measured = new Uint8Array(w * h);
  const v = testViaduct();
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = ox + (i + 0.5) * step, y = oy + (j + 0.5) * step, k = j * w + i;
    const inPassage = x > 0 && x < 40 && y > -4 && y < 60;
    data[k] = inPassage ? 3 : y < -4 && x > 0 && x < 40 ? 0.5 : y > 60 && x > 0 && x < 40 ? 1.3 : 5.6;
    measured[k] = inPassage ? 0 : 1;
  }
  const grid = { width: w, height: h, data };
  const r = capViaductFloor(grid, [ox, oy], step, v, flatProject, measured);
  assert.deepEqual(r.levels, [0.5, 1.3]);
  const at = (x: number, y: number) => data[Math.floor((y - oy) / step) * w + Math.floor((x - ox) / step)];
  assert.ok(at(20, 1) < 0.6 && at(20, 59) > 1.1 && at(20, 59) <= 1.3, `floor climbs from the south side to the north: ${at(20, 1)} … ${at(20, 59)}`);
  assert.ok(Math.abs(at(20, 30) - 0.9) < 0.15, `mid-passage ${at(20, 30)}`);
  // The strip behind the west abutment is floor, the bed past it untouched.
  assert.ok(at(-STRIP_M + 1, 30) < 1.3, `strip ${at(-STRIP_M + 1, 30)}`);
  assert.ok(Math.abs(at(-STRIP_M - 3, 30) - 5.6) < 1e-5);
  assert.ok(Math.abs(at(55, 30) - 5.6) < 1e-5);
  // No street measured at any open side: nothing capped.
  const none = capViaductFloor({ width: w, height: h, data: data.slice() }, [ox, oy], step, v, flatProject, new Uint8Array(w * h));
  assert.equal(none.capped, 0);
});

test('viaductMesh: deck at the bed, abutment faces from the floor to the soffit facing the passage, piers inside only (issue #57)', () => {
  const v = testViaduct();
  const ground = (x: number, y: number) => (x < -STRIP_M - 2 || x > 40 + STRIP_M + 2) && y > -4 && y < 64 ? 5.6 : 0.9;
  const { body, top, deckTop, info } = viaductMesh(v, flatProject, ground, 0);
  assert.equal(info.deckZ, 5.6);
  assert.equal(info.soffitZ, 4.5);
  assert.equal(info.floorZ, 0.9);
  assert.ok(Math.abs(info.wallFaceM - 3.75) < 1e-6, `wall face ${info.wallFaceM}`);
  assert.equal(info.piers, 1);
  assert.equal(info.columns, 1);
  // The deck top: flat at the bed plus its lift over the deck ring.
  for (let k = 2; k < deckTop.positions.length; k += 3) assert.ok(Math.abs(deckTop.positions[k] - 5.6 - TOP_LIFT_M) < 1e-9);
  // The blocks' tops never dip under the deck level over the ramp, and stay on the bed past it.
  for (let k = 0; k < top.positions.length; k += 3) assert.ok(top.positions[k + 2] >= 5.6 + TOP_LIFT_M - 1e-9);
  const xs = top.positions.filter((_, k) => k % 3 === 0);
  assert.ok(Math.min(...xs) <= -CAP_M + 1e-6 && Math.max(...xs) >= 40 + CAP_M - 1e-6, 'blocks reach CAP_M back into the bed');
  // West wall (x = 0) faces +x, east wall (x = 40) faces −x: the passage side.
  const n = vertexNormals(Float32Array.from(body.positions), Uint32Array.from(body.indices));
  let west = 0, east = 0;
  for (let k = 0; k < body.positions.length; k += 3) {
    const x = body.positions[k], y = body.positions[k + 1], z = body.positions[k + 2];
    if (y <= 1 || y >= 59 || z > 4.5 + 1e-9 || Math.abs(n[k + 2]) > 0.1) continue;
    if (Math.abs(x) < 1e-9 && n[k] > 0.99) west++;
    if (Math.abs(x - 40) < 1e-9 && n[k] < -0.99) east++;
  }
  assert.ok(west > 0 && east > 0, `wall faces west ${west} east ${east}`);
  assert.equal(body.colors!.length, body.positions.length);
  // LOD 1: no piers or columns.
  const far = viaductMesh(v, flatProject, ground, 1);
  assert.equal(far.info.piers + far.info.columns, 0);
});

test('RAIL_VIADUCTS: rings are quads with two abutments, decks cover their passages', () => {
  for (const v of RAIL_VIADUCTS) {
    assert.equal(v.ring.length, 4);
    assert.equal(v.abutments.length, 2);
    const ring = planarRing(v, p => [p[0] * 67960, p[1] * 111250]), deck = planarRing(v, p => [p[0] * 67960, p[1] * 111250], 'deck');
    const c: Vec2 = [ring.reduce((s, p) => s + p[0], 0) / 4, ring.reduce((s, p) => s + p[1], 0) / 4];
    assert.ok(insideRing(deck, c[0], c[1]));
    assert.ok(floorZone(v, p => [p[0] * 67960, p[1] * 111250]).length === 4);
  }
});

test('tram rails: measured BGT track offsets replace the ±1.5 m prior (lane road-look-continuity 2026-10-29)', () => {
  assert.deepEqual(crossSection({ highway: 'residential', embedded_rails: 'tram', 'embedded_rails:offsets': '-1.9;1.9' })!.rails, [-1.9, 1.9]);
  assert.deepEqual(crossSection({ highway: 'residential', embedded_rails: 'tram', 'embedded_rails:offsets': '2.4' })!.rails, [2.4]);
  const prior = crossSection({ highway: 'residential', embedded_rails: 'tram' })!.rails;
  assert.ok(prior.length >= 1 && prior.every(v => v === 0 || Math.abs(v) === 1.5), `prior ${prior}`);
  assert.deepEqual(crossSection({ highway: 'residential', embedded_rails: 'tram', 'embedded_rails:offsets': 'x;40' })!.rails, prior, 'nonsense offsets: the prior');
});

// Railway tracks (rail-v1, railTracks.ts; issue #124, user 2026-10-30: "we need to draw train tracks especially where
// they are separated otherwise it looks incorrectly empty" at Dijksgracht / Piet Heinkade).
test('rail tracks: tunnels dropped, bridges and yard tracks flagged, cells round-trip', async () => {
  const { decodeRail, encodeRail, railOf, RAIL_VERSION } = await import('./railTracks');
  assert.equal(railOf({ railway: 'rail', tunnel: 'yes' }), null);
  assert.equal(railOf({ railway: 'subway', layer: '-1' }), null);
  assert.equal(railOf({ railway: 'platform' }), null);
  assert.deepEqual(railOf({ railway: 'rail', bridge: 'yes', layer: '1' }), { kind: 'rail', bridge: true, service: false });
  assert.deepEqual(railOf({ railway: 'rail', service: 'crossover' }), { kind: 'rail', bridge: false, service: true });
  assert.ok(railOf({ railway: 'subway', bridge: 'viaduct', layer: '-1' }), 'a bridge is drawn whatever its layer');
  const ways = [{ kind: 'rail' as const, bridge: true, service: false, points: [[1.2, -3.4], [50.5, 7.1]] as Vec2[] }, { kind: 'tram' as const, bridge: false, service: true, points: [[0, 0], [10, 0], [20, 5]] as Vec2[] }];
  assert.deepEqual(decodeRail({ version: RAIL_VERSION, key: 'k', w: encodeRail(ways) }), ways);
});

test('rail tracks: a bridge rides the line between its ends, a level crossing is flat, two cells draw each piece once', async () => {
  const { railMeshes, crossingTest, RAIL_SECTION } = await import('./railTracks');
  // A 100 m bridge over a 6 m dip: the bed never follows the dip.
  const dip = (x: number) => (x > 20 && x < 80 ? -6 : 0);
  const bridge = railMeshes({ ways: [{ kind: 'rail', bridge: true, service: false, points: [[0, 0], [100, 0]] }], inCell: () => true, height: x => dip(x) });
  for (let i = 0; i < bridge.ballast.positions.length; i += 3) assert.ok(bridge.ballast.positions[i + 2] > -0.01, `bed vertex at ${bridge.ballast.positions[i]} sank to ${bridge.ballast.positions[i + 2]}`);
  assert.ok(bridge.slab.indices.length > 0 && bridge.stats.bridgeMetres === 100);
  // At grade across a street at x = 50: the bed there is flat with the road, elsewhere it stands topLift over it.
  const flat = railMeshes({ ways: [{ kind: 'rail', bridge: false, service: false, points: [[0, 0], [48, 0], [100, 0]] }], inCell: () => true, height: () => 0, atGrade: crossingTest([[[50, -10], [50, 10]]]) });
  const tops = (x: number) => { const z: number[] = []; for (let i = 0; i < flat.ballast.positions.length; i += 3) if (Math.abs(flat.ballast.positions[i] - x) < 0.01) z.push(flat.ballast.positions[i + 2]); return Math.max(...z); };
  assert.ok(Math.abs(tops(48) - RAIL_SECTION.flatLift) < 1e-6, `flat at the crossing (${tops(48)})`);
  assert.ok(Math.abs(tops(0) - RAIL_SECTION.topLift) < 1e-6, `raised away from it (${tops(0)})`);
  assert.ok(flat.track.indices.length > 0 && flat.stats.levelCrossingMetres > 0);
  // Split at x = 37: the two halves draw every piece exactly once.
  const way = [{ kind: 'rail' as const, bridge: false, service: false, points: [[0, 0], [100, 3]] as Vec2[] }];
  const whole = railMeshes({ ways: way, inCell: () => true, height: () => 0 });
  const west = railMeshes({ ways: way, inCell: x => x < 37, height: () => 0 }), east = railMeshes({ ways: way, inCell: x => x >= 37, height: () => 0 });
  assert.equal(west.ballast.indices.length + east.ballast.indices.length, whole.ballast.indices.length);
  assert.ok(Math.abs(west.stats.metres + east.stats.metres - whole.stats.metres) < 1e-6);
});

// Lane rails-class 2026-11-10 (feedback 2026-11-09: the Arlandabrug / Kimpoweg tram and rail crossings "very broken"):
// a piece that ends a few metres short of a carriageway, or lies along a street, was raised 0.32 m over the asphalt.
test('rail tracks: the bed is flat on any street within its half width plus the bed reach, not only where a piece crosses the centreline', async () => {
  const { railMeshes, crossingTest, onStreetTest, segmentDistance, RAIL_SECTION } = await import('./railTracks');
  assert.equal(segmentDistance([0, 0], [10, 0], [5, -3], [5, 3]), 0, 'crossing segments');
  assert.ok(Math.abs(segmentDistance([0, 0], [10, 0], [14, 3], [14, 9]) - 5) < 1e-9, 'end to end');
  // A 7 m street (half 3.5) whose centreline starts 2 m off the track at x = 50 and never crosses it: the old test
  // misses it, the bed (3.5 + 1.55 m of reach) lies on its surface.
  const way = [{ kind: 'rail' as const, bridge: false, service: false, points: [[0, 0], [100, 0]] as Vec2[] }];
  const street: [Vec2, Vec2][] = [[[50, 2], [50, 12]]], strips: [Vec2, Vec2, number][] = [[[50, 2], [50, 12], 3.5]];
  const only = crossingTest(street), onStreet = onStreetTest(strips);
  const top = (m: ReturnType<typeof railMeshes>, x: number) => { const z: number[] = []; for (let i = 0; i < m.ballast.positions.length; i += 3) if (Math.abs(m.ballast.positions[i] - x) < 0.01) z.push(m.ballast.positions[i + 2]); return Math.max(...z); };
  const before = railMeshes({ ways: way, inCell: () => true, height: () => 0, atGrade: only });
  const after = railMeshes({ ways: way, inCell: () => true, height: () => 0, atGrade: (a, b) => only(a, b) || onStreet(a, b) });
  const nearEdge = (m: ReturnType<typeof railMeshes>) => { let worst = 0; for (let i = 0; i < m.ballast.positions.length; i += 3) { const x = m.ballast.positions[i]; if (x > 46.6 && x < 53.4) worst = Math.max(worst, m.ballast.positions[i + 2]); } return worst; };
  assert.ok(nearEdge(before) > RAIL_SECTION.topLift * 0.5, `before: the bed stands over the carriageway (${nearEdge(before)})`);
  assert.ok(nearEdge(after) < RAIL_SECTION.flatLift + 1e-6, `after: flat on the carriageway (${nearEdge(after)})`);
  assert.ok(Math.abs(top(after, 0) - RAIL_SECTION.topLift) < 1e-6, 'raised well away from it');
  // A street 20 m off the track changes nothing: byte-identical.
  const far = onStreetTest([[[0, 20], [100, 20], 3.5]]);
  const plain = railMeshes({ ways: way, inCell: () => true, height: () => 0 }), withFar = railMeshes({ ways: way, inCell: () => true, height: () => 0, atGrade: (a, b) => far(a, b) });
  assert.deepEqual(withFar.ballast.positions, plain.ballast.positions);
  // A tram along the street (parallel, centre 1 m off the street's centreline) is flat its whole length.
  const along = onStreetTest([[[0, 1], [100, 1], 3.5]]);
  const tram = railMeshes({ ways: way, inCell: () => true, height: () => 0, atGrade: along });
  assert.ok(tram.stats.levelCrossingMetres > 99, `${tram.stats.levelCrossingMetres}`);
});

// Rail levels (railProfile.ts; lane rail-look 2026-10-31, three player notes on build 04e3c88).
test('rail levels: a bridge chain runs level between its embankments, whatever the fill under its ends', async () => {
  const { railLevels, levelAt } = await import('./railProfile');
  // Embankment at +4.4 west of x = 40 and east of x = 160; the fill smears it down to −0.7 over the water between.
  const relief = (x: number) => (x <= 40 || x >= 160 ? 4.4 : x < 60 ? 4.4 - (x - 40) * 0.25 : x > 140 ? 4.4 - (160 - x) * 0.25 : -0.7);
  const ways: RailWay[] = [
    { kind: 'rail', bridge: false, service: false, points: [[0, 0], [50, 0]] },
    // Three bridge ways end to end, split where OSM splits them (the Oostertoegang: 17 m, 46 m, 10 m).
    { kind: 'rail', bridge: true, service: false, points: [[50, 0], [67, 0]] },
    { kind: 'rail', bridge: true, service: false, points: [[67, 0], [113, 0]] },
    { kind: 'rail', bridge: true, service: false, points: [[113, 0], [150, 0]] },
    { kind: 'rail', bridge: false, service: false, points: [[150, 0], [200, 0]] },
  ];
  const { levels, stats } = railLevels(ways, [], x => relief(x));
  assert.equal(stats.components, 1);
  assert.equal(stats.anchored, 1);
  for (const w of ways) {
    const l = levels.get(w)!;
    for (let s = 0; s <= l.s[l.s.length - 1]; s += 1) assert.ok(Math.abs(levelAt(l, s) - 4.4) < 0.35, `${w.points[0]}: ${levelAt(l, s).toFixed(2)} at ${s} m`);
  }
  // The approach's smeared last metres (relief 1.9 at x = 50) are lifted to the embankment's line at grade.
  assert.ok(levelAt(levels.get(ways[0])!, 50) > 4.0, `approach end ${levelAt(levels.get(ways[0])!, 50)}`);
});

test('rail levels: a ramp at grade is left on the relief, a bridge on a measured road deck is drawn plain on it', async () => {
  const { railLevels, levelAt, RAIL_GRADE } = await import('./railProfile');
  const ramp: RailWay = { kind: 'subway', bridge: false, service: false, points: [[0, 0], [200, 0]] };
  const g = RAIL_GRADE.subway * 0.8, relief = (x: number) => -x * g;
  const l = railLevels([ramp], [], x => relief(x)).levels.get(ramp)!;
  for (let s = 0; s <= 200; s += 10) assert.ok(Math.abs(levelAt(l, s) - relief(s)) < 1e-9, `ramp at ${s}: ${levelAt(l, s)} vs ${relief(s)}`);
  const lone: RailWay = { kind: 'rail', bridge: true, service: false, points: [[0, 50], [40, 50]] };
  // A tram bridge riding a measured road deck: the deck surface already carries it.
  const r = railLevels([lone], [], () => 1, undefined, undefined, () => true);
  assert.equal(r.levels.get(lone)!.plain, true);
  assert.equal(r.stats.plain, 1);
  assert.equal(r.stats.onDeck, 1);
});

test('rail levels: an approachless bridge levels between the land at its ends; a bridge end short of its approach snaps on', async () => {
  const { railLevels, levelAt } = await import('./railProfile');
  // A tram bridge over a polder ditch whose street approaches are not in rail-v1: the relief dips to -0.5 between banks at +0.6.
  const relief = (x: number) => (x < 8 || x > 22 ? 0.6 : -0.5);
  const lone: RailWay = { kind: 'tram', bridge: true, service: false, points: [[0, 0], [30, 0]] };
  const r = railLevels([lone], [], x => relief(x), undefined, undefined, () => false);
  const l = r.levels.get(lone)!;
  assert.ok(!l.plain, 'drawn as a bridge');
  assert.equal(r.stats.endAnchored, 1);
  for (let s = 0; s <= 30; s += 2) assert.ok(Math.abs(levelAt(l, s) - 0.6) < 0.05, `deck at ${s}: ${levelAt(l, s)}`);
  // The same bridge 2.4 m short of the track it joins (an OSM gap): snapped, anchored on the embankment at +3.
  const bank = (x: number) => (x < 50 ? 3 : -1);
  const track: RailWay = { kind: 'tram', bridge: false, service: false, points: [[0, 0], [50, 0]] };
  const span: RailWay = { kind: 'tram', bridge: true, service: false, points: [[52.4, 0], [90, 0]] };
  const t = railLevels([track, span], [], x => bank(x), undefined, undefined, () => false);
  assert.equal(t.stats.snapped, 1);
  assert.equal(t.stats.anchored, 1);
  assert.ok(levelAt(t.levels.get(span)!, 0) > 2.5, `span start ${levelAt(t.levels.get(span)!, 0)}`);
});

test('rail levels: track beside a station platform under a roof stands at the measured track past its ends; the platform drawn over its rails', async () => {
  const { railLevels, levelAt, stationHulls } = await import('./railProfile');
  const { platformMeshes, PLATFORM_HEIGHT_M, RAIL_SECTION } = await import('./railTracks');
  // A hall from x = 0 to 300: AHN has no ground under it and the fill is the quay at +1.2; the measured track bed
  // outside is +5. A platform beside the track (its edge 1.7 m off the centreline), a and b halves 20 m apart.
  const relief = (x: number, y: number) => (x < 0 || x > 300 ? 5 : y > 1.7 && y < 9.7 && (x < 140 || x > 160) ? 5.5 : 1.2);
  const track: RailWay = { kind: 'rail', bridge: false, service: false, points: [[-150, 0], [450, 0]] };
  const a = { ring: [[10, 1.7], [140, 1.7], [140, 9.7], [10, 9.7]] as [number, number][] }, b = { ring: [[160, 1.7], [290, 1.7], [290, 9.7], [160, 9.7]] as [number, number][] };
  assert.equal(stationHulls([a, b]).length, 1, 'the two halves are one station');
  const flat = railLevels([track], [], (x, y) => relief(x, y)).levels.get(track)!;
  assert.ok(levelAt(flat, 300) < 2, `without the platforms the track sags into the hall: ${levelAt(flat, 300).toFixed(2)}`);
  const r = railLevels([track], [], (x, y) => relief(x, y), undefined, undefined, undefined, [a, b]);
  const l = r.levels.get(track)!;
  // Level through the hall at the track's level where the platforms begin (the grade envelope's 12 m into the hall, −0.36).
  for (let s = 150; s <= 450; s += 10) assert.ok(Math.abs(levelAt(l, s) - 4.8) < 0.25, `level at x = ${s - 150}: ${levelAt(l, s).toFixed(2)}`);
  for (let s = 170; s <= 430; s += 10) assert.ok(Math.abs(levelAt(l, s) - levelAt(l, s - 10)) < 1e-6 + 0.3 * (s < 180 || s > 420 ? 1 : 0), `level along the platforms at x = ${s - 150}`);
  assert.ok((r.stats.platformNodes ?? 0) > 50);
  // The platform tops' AHN (+5.5) is not land under the bed: the level is not lifted to it.
  const { mesh, stats } = platformMeshes([a, b], [track], r.levels, (x, y) => relief(x, y), () => true);
  assert.equal(stats.platforms, 2);
  const zs = mesh.positions.filter((_, k) => k % 3 === 2), top = Math.max(...zs);
  assert.ok(Math.abs(top - (levelAt(l, 300) + RAIL_SECTION.topLift + RAIL_SECTION.railHeight + PLATFORM_HEIGHT_M)) < 0.05, `platform top ${top.toFixed(2)}`);
  assert.ok(Math.min(...zs) < 1.2, 'walls reach the fill under the hall');
  // A platform beside a metro line only is left out (its height is not the NS one).
  const metro: RailWay = { ...track, kind: 'subway' };
  const m = railLevels([metro], [], (x, y) => relief(x, y), undefined, undefined, undefined, [a]);
  assert.equal(platformMeshes([a], [metro], m.levels, (x, y) => relief(x, y), () => true).stats.platforms, 0);
});

test('rail tracks: the bed never under the land between its stations, nor on an embankment flank', async () => {
  const { railMeshes, RAIL_SECTION } = await import('./railTracks');
  // A 0.6 m bump between two 12 m stations, and the land rising 0.8 m across the bed (a flank).
  const land = (x: number, y: number) => Math.max(0, 0.6 - Math.abs(x - 6) * 0.3) + Math.max(0, y) * 0.5;
  const way: RailWay = { kind: 'rail', bridge: false, service: false, points: [[0, 0], [48, 0]] };
  const m = railMeshes({ ways: [way], inCell: () => true, height: land });
  const old = railMeshes({ ways: [way], inCell: () => true, height: land, legacy: true });
  // Sample the bed top (u inside the sleepers) against the land under it.
  const worst = (mesh: typeof m) => {
    const p = mesh.ballast.positions, idx = mesh.ballast.indices;
    let w = Infinity;
    for (let t = 0; t < idx.length; t += 3) {
      const [a, b, c] = [idx[t] * 3, idx[t + 1] * 3, idx[t + 2] * 3];
      for (const [u, v] of [[1 / 3, 1 / 3], [0.5, 0.25], [0.25, 0.5], [0.25, 0.25]]) {
        const x = p[a] * u + p[b] * v + p[c] * (1 - u - v), y = p[a + 1] * u + p[b + 1] * v + p[c + 1] * (1 - u - v), z = p[a + 2] * u + p[b + 2] * v + p[c + 2] * (1 - u - v);
        if (Math.abs(y) <= RAIL_SECTION.topHalf) w = Math.min(w, z - land(x, y));
      }
    }
    return w;
  };
  assert.ok(worst(m) >= RAIL_SECTION.topLift - 0.02, `bed top over the land by ${worst(m).toFixed(2)} m`);
  assert.ok(worst(old) < 0, `the pin is live: rail-v1 (build 04e3c88) dips ${worst(old).toFixed(2)} m under`);
  // The far build's 24 m chords: issue #145's per-station ridge still dips under the bump; the floor does not.
  const farMain = railMeshes({ ways: [way], inCell: () => true, height: land, far: true, floor: false }), far = railMeshes({ ways: [way], inCell: () => true, height: land, far: true });
  assert.ok(worst(far) >= RAIL_SECTION.topLift - 0.02, `far bed over the land by ${worst(far).toFixed(2)} m`);
  assert.ok(worst(farMain) < RAIL_SECTION.topLift - 0.1, `#145's far chord sits only ${worst(farMain).toFixed(2)} m over the land`);
});

test('rail tracks: with levels, a bent piece takes the level stations and two cells still draw each piece once', async () => {
  const { railMeshes } = await import('./railTracks');
  const way: RailWay = { kind: 'rail', bridge: false, service: false, points: [[0, 0], [100, 0]] };
  const level = { s: [0, 20, 24, 28, 100], z: [0, 0, 1, 0, 0] };
  const levels = new Map([[way, level]]);
  const whole = railMeshes({ ways: [way], inCell: () => true, height: () => 0, levels });
  const top = Math.max(...Array.from({ length: whole.ballast.positions.length / 3 }, (_, i) => (Math.abs(whole.ballast.positions[i * 3] - 24) < 1e-6 ? whole.ballast.positions[i * 3 + 2] : -Infinity)));
  assert.ok(top >= 1.3, `the bed follows the level's bend at 24 m (${top})`);
  const west = railMeshes({ ways: [way], inCell: x => x < 25, height: () => 0, levels }), east = railMeshes({ ways: [way], inCell: x => x >= 25, height: () => 0, levels });
  assert.equal(west.ballast.indices.length + east.ballast.indices.length, whole.ballast.indices.length);
});

// Named regression (user 2026-10-30, screenshot at Dijksgracht / Piet Heinkade): the raised corridor between Piet
// Heinkade and the Dijksgracht drew as empty sand. OSM there: eight-plus parallel railway=rail ways (usage=main,
// electrified=contact_line) on the embankment east of Centraal.
test('rail tracks: Dijksgracht corridor has tracks (ballast and rails over the embankment)', { skip: !haveCells || !existsSync('public/data/extracts/amsterdam/rail-v1/cells.json') }, async () => {
  const store = new GroundStore(async path => { const b = readFileSync(`public/data/extracts/amsterdam/${path}`); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); }, { roads: true });
  await store.init();
  const [cx, cy] = storeToLocal(4.9150, 52.3765), key = store.cellAt(cx, cy);
  const input = await store.cellInput(key, 0);
  const near = (input.rails ?? []).filter(w => !w.bridge && w.points.some(p => Math.hypot(p[0] - cx, p[1] - cy) < 150));
  assert.ok(near.length >= 6, `parallel tracks in the corridor: ${near.length}`);
  const cell = buildCell(input);
  assert.ok((cell.stats.rails?.metres ?? 0) > 5000, `track metres in ${key}: ${cell.stats.rails?.metres}`);
  const ballast = cell.layers.ballast!, track = cell.layers.track!;
  assert.ok(ballast && track, 'ballast and rail layers drawn');
  // The bed covers the corridor: ballast within 3 m of every sample along the corridor's tracks near the spot,
  // standing over the land (top ≥ 0.25 m over the riding surface).
  let samples = 0, covered = 0, raised = 0;
  for (const w of near) for (const p of w.points) {
    if (Math.hypot(p[0] - cx, p[1] - cy) > 150 || !(p[0] >= cell.rect[0] && p[0] < cell.rect[2] && p[1] >= cell.rect[1] && p[1] < cell.rect[3])) continue;
    samples++;
    let best = Infinity, bz = -Infinity;
    for (let i = 0; i < ballast.positions.length; i += 3) { const d = Math.hypot(ballast.positions[i] - p[0], ballast.positions[i + 1] - p[1]); if (d < best) { best = d; bz = ballast.positions[i + 2]; } }
    if (best < 3) covered++;
    if (bz - input.surface.ground(p[0], p[1]) > 0.2) raised++;
  }
  assert.ok(samples >= 6 && covered === samples, `ballast over ${covered}/${samples} corridor track vertices`);
  assert.ok(raised >= samples * 0.8, `bed raised over the land at ${raised}/${samples}`);
});

test('bandedInPolygon answers as the even-odd test over every edge (water.ts inWater, #129)', () => {
  let seed = 7;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  const evenOdd = (poly: Vec2[][], x: number, y: number) => {
    let c = false;
    for (const ring of poly) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i], [xj, yj] = ring[j];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
    }
    return c;
  };
  for (let n = 0; n < 20; n++) {
    // A jagged star with a hole, vertices on and off band edges, some on integer y.
    const ring = (cx: number, cy: number, r: number, k: number): Vec2[] => Array.from({ length: k }, (_, i) => {
      const a = (i / k) * Math.PI * 2, d = r * (0.4 + 0.6 * rnd());
      return [cx + Math.cos(a) * d, n % 2 ? Math.round(cy + Math.sin(a) * d) : cy + Math.sin(a) * d] as Vec2;
    });
    const poly = [ring(0, 0, 80, 40 + n * 10), ring(5, 3, 10, 12)];
    const test = bandedInPolygon(poly);
    for (let i = 0; i < 4000; i++) {
      const x = (rnd() - 0.5) * 200, y = i % 5 === 0 ? Math.round((rnd() - 0.5) * 200) : (rnd() - 0.5) * 200;
      assert.equal(test(x, y), evenOdd(poly, x, y), `polygon ${n} at ${x},${y}`);
    }
    for (const r of poly) for (const [x, y] of r) assert.equal(test(x, y), evenOdd(poly, x, y), `vertex ${x},${y}`);
  }
});

// #129: the page plans way decks and tunnel cuts across tasks (groundStore pacer, planCutsSteps, the planning queue).
// With a task after every step, the decks and cuts placed are the same as one-task planning (the worker's), value for value.
test('GroundStore: paced planning on the page places the same decks, cuts and water openings as one-task planning', { skip: !haveCells }, async () => {
  const read = async (path: string) => { const b = readFileSync(`public/data/extracts/amsterdam/${path}`); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
  const places: Vec2[] = [[4.8835, 52.37], [4.8870, 52.3790], [4.91165, 52.3725], [4.94032, 52.35678]];
  const plan = async (paced: boolean) => {
    const store = new GroundStore(read, { roads: true, paceMs: 0 });
    await store.init();
    const g = globalThis as { document?: unknown };
    let yields = 0;
    const realSetTimeout = globalThis.setTimeout;
    if (paced) {
      g.document = {};
      (globalThis as { setTimeout: unknown }).setTimeout = (fn: () => void) => { yields++; return setImmediate(fn); }; // a task per step, without the timer's 1 ms wait
    }
    try {
      const keys = places.map(([lng, lat]) => { const [x, y] = storeToLocal(lng, lat); return store.cellAt(x, y); });
      for (const k of keys) await store.prepareCell(k);
      const decks = [...new Set(keys.flatMap(k => GroundStore.neighbours(k)))].sort().map(k => [k, store.decks(k).map(d => d.profile)]);
      // The water under the bridges (withOpenings: the way openings and the house-boat berths, paced on the page too).
      const cells = [...new Set(keys.flatMap(k => GroundStore.neighbours(k)))].sort();
      const water = await Promise.all(cells.map(async k => [k, await store.waterCell(k), store.openedDecks.get(k) ?? null, store.openedBerths.get(k) ?? null]));
      return { decks: JSON.stringify(decks), cuts: JSON.stringify(store.surface.cuts), water: JSON.stringify(water), yields };
    } finally {
      if (paced) { delete g.document; (globalThis as { setTimeout: unknown }).setTimeout = realSetTimeout; }
    }
  };
  const once = await plan(false), paced = await plan(true);
  assert.ok(paced.yields > 50, `the paced plan yielded (${paced.yields})`);
  assert.ok(once.cuts.length > 100 && once.decks.length > 1000, 'the places hold cuts and way decks');
  assert.equal(paced.decks, once.decks);
  assert.equal(paced.cuts, once.cuts);
  assert.ok(once.water.length > 100000 && /OSM/.test(once.water), 'the places hold water with way openings');
  assert.equal(paced.water, once.water);
});

test('cellTileGrid: a LOD 0 full-detail cell is cut finer; every other cell, and a one-mesh page, keeps the base grid', () => {
  assert.equal(cellTileGrid(3, 6, 0, 'full'), 6, 'the rider\'s own cell (touch) / the near ring (desktop)');
  assert.equal(cellTileGrid(3, 6, 0, 'touch'), 3, 'a touch-detail neighbour');
  assert.equal(cellTileGrid(3, 6, 1, 'full'), 3, 'a LOD 1 cell');
  assert.equal(cellTileGrid(3, 3, 0, 'full'), 3, '?groundNearTiles=3: the old grid');
  assert.equal(cellTileGrid(1, 6, 0, 'full'), 1, '?groundTiles=1: one mesh per layer stays one mesh');
  assert.equal(cellTileGrid(4, 2, 0, 'full'), 4, 'never coarser than the base grid');
});

test('groundReachFlag: a query without the key keeps the default; 0 and a distance are explicit', () => {
  const g = globalThis as any, saved = g.location;
  try {
    g.location = { search: '?engine=own' }; assert.equal(groundReachFlag(), REACH_M);
    g.location = { search: '' }; assert.equal(groundReachFlag(), REACH_M);
    g.location = { search: '?groundReach=0' }; assert.equal(groundReachFlag(), 0);
    g.location = { search: '?groundReach=220' }; assert.equal(groundReachFlag(), 220);
    g.location = { search: '?groundReach=x' }; assert.equal(groundReachFlag(), REACH_M);
  } finally { g.location = saved; }
});

test('streets under a way deck\'s hole range drape on the relief (lane F1b, Lelylaan 07ec0473): streetHeight', async () => {
  const n = 41, x = new Float64Array(n), y = new Float64Array(n), s = new Float64Array(n), h = new Float64Array(n), hw = new Float64Array(n).fill(4);
  for (let i = 0; i < n; i++) { x[i] = i; s[i] = i; }
  const profile = { id: 'OSM1', name: 'w', family: 'way-deck', x, y, s, h, halfWidth: hw, water: [25, 35] as [number, number], deck: [5, 38] as [number, number], bbox: [0, -4, 40, 4] as [number, number, number, number], under: [[5, 25]] as [number, number][] };
  const surface = new GroundSurface(flatField(() => 1, 2, 100, [[-1, -1], [0, -1], [-1, 0], [0, 0]]), IDENTITY, 1);
  surface.addDeck(profile as never);
  const d = surface.decks[0];
  for (let i = 0; i < n; i++) d.z[i] = 3;
  assert.ok(surface.height(15, 0) > 2.5, 'the riding surface is the deck over the hole');
  assert.equal(surface.streetHeight(15, 0), 0, 'a street under it: the relief');
  assert.equal(surface.streetHeight(15, 4.3), 0, 'no lateral blend up to the deck edge');
  assert.equal(surface.streetHeight(30, 0), surface.height(30, 0), 'over the water: as before');
  assert.equal(surface.streetDeckWeight(15, 0), 0);
});

test('way decks run on to the bank tops (bankClimb, Lelylaan 7382983, user 2026-11-14 "I don\'t dip down"): no dive down an interpolated embankment', () => {
  // The canal x 20..30; the bridge way 0..60; the relief climbs from the west bank's edge (-1.8 at x 20) at 10-30 % to
  // 3.3 at x 0 (an embankment the ground filter dropped); east of the water the underpass hole at -2.5 to x 45, then the
  // bank climbs to 2 (the hole climb's side).
  const wet = (x: number) => x > 20 && x < 30;
  const road: [number, number][] = [[0, 0], [60, 0]];
  const relief = (x: number) => (x >= 30 ? (x < 45 ? -2.5 : Math.min(2, -2.5 + 0.9 * (x - 45))) : x >= 20 ? -2.6 : Math.min(3.3, -1.8 + 0.17 * (20 - x) + 0.004 * (20 - x) ** 2));
  const bank = { hole: true, bank: true } as const;
  const p = wayDeckProfile('OSM1', 'test', road, 6, wet, () => false, relief, false, bank)!;
  const start = p.x[0] + p.deck[0];
  assert.ok(start < 2, `the deck starts at x ${start.toFixed(1)} (the bank top near 0)`);
  const before = wayDeckProfile('OSM1', 'test', road, 6, wet, () => false, relief)!;
  assert.ok(Math.abs(before.x[0] + before.deck[0] - 19) < 0.6, `without bankClimb the deck starts one metre onto the slope (x ${(before.x[0] + before.deck[0]).toFixed(1)})`);
  // A quay wall (a metre's step at the water, flat beyond) moves the abutment by at most a station or two.
  const quay = (x: number) => (x > 20 && x < 30 ? -1 : x > 19.5 && x <= 20 ? 0 : 1);
  const q = wayDeckProfile('OSM1', 'test', road, 6, wet, () => false, quay, false, bank)!, qb = wayDeckProfile('OSM1', 'test', road, 6, wet, () => false, quay)!;
  assert.ok(Math.abs((q.x[0] + q.deck[0]) - (qb.x[0] + qb.deck[0])) <= 1.01, 'a quay wall keeps its abutment');
  // An approach ramping up to a humped bridge (the relief falls away from the water): unchanged.
  const ramp = (x: number) => (x > 20 && x < 30 ? -1 : x <= 20 ? 1 + 0.05 * (x - 20) : 1 - 0.05 * (x - 30));
  const r = wayDeckProfile('OSM1', 'test', road, 6, wet, () => false, ramp, false, bank)!, rb = wayDeckProfile('OSM1', 'test', road, 6, wet, () => false, ramp)!;
  assert.deepEqual(r.deck, rb.deck, 'a ramp toward the bridge keeps its deck');
});

test('bank climb ranges (lane crossing-grade 2026-11-14): the deck keeps its core for the kit, a crossing that does not dip keeps its ends', () => {
  const wet = (x: number) => x > 20 && x < 30;
  const road: [number, number][] = [[0, 0], [60, 0]];
  const bank = { hole: true, bank: true } as const;
  // The Lelylaan slip's shape: an embankment the ground filter dropped either side of the canal.
  const embank = (x: number) => (x > 20 && x < 30 ? -2.6 : Math.min(3.3, -1.8 + 0.25 * (x <= 20 ? 20 - x : x - 30)));
  const p = wayDeckProfile('OSM1', 'test', road, 6, wet, () => false, embank, false, bank)!, before = wayDeckProfile('OSM1', 'test', road, 6, wet, () => false, embank)!;
  assert.ok(p.banks && p.banks.length === 2, 'both banks climbed');
  const off = p.x[0] - before.x[0];
  assert.deepEqual(p.core!.map(v => +(v + off).toFixed(6)), before.deck.map(v => +v.toFixed(6)), 'the core is the deck without the climb');
  for (const [a, b] of p.banks!) assert.ok(b > a);
  assert.equal(kitDeckOf({ profile: p, span: [p.deck[0], p.deck[1]] } as never).profile.deck, p.core, 'the kit draws the core');
  // A gentle bank (5 % up to 0.2 m past the quay): the crossing dips under BANK_DIP_MIN_M, so no climb, byte-identical.
  const gentle = (x: number) => (x > 20 && x < 30 ? -1 : Math.min(0.2, 0.05 * (x <= 20 ? 20 - x : x - 30)));
  assert.deepEqual(wayDeckProfile('OSM1', 'test', road, 6, wet, () => false, gentle, false, bank), wayDeckProfile('OSM1', 'test', road, 6, wet, () => false, gentle));
});

test('beside a bank climb the surface falls as an embankment\'s side, beside the bridge over its 0.75 m blend (BANK_SIDE_GRADE)', () => {
  const n = 61, x = new Float64Array(n), y = new Float64Array(n), s = new Float64Array(n), h = new Float64Array(n), hw = new Float64Array(n).fill(4);
  for (let i = 0; i < n; i++) { x[i] = i; s[i] = i; }
  const profile = { id: 'OSM1', name: 'w', family: 'way-deck', x, y, s, h, halfWidth: hw, water: [25, 35] as [number, number], deck: [5, 55] as [number, number], bbox: [0, -4, 60, 4] as [number, number, number, number], banks: [[5, 25]] as [number, number][], core: [24, 55] as [number, number] };
  const surface = new GroundSurface(flatField(() => 1, 2, 100, [[-1, -1], [0, -1], [-1, 0], [0, 0]]), IDENTITY, 1);
  surface.addDeck(profile as never);
  const d = surface.decks[0], g = surface.ground(15, 0);
  for (let i = 0; i < n; i++) d.z[i] = g + 4;
  // 4 m over the relief: a side of 4 / BANK_SIDE_GRADE = 8 m; 2 m past the edge it still stands well over the relief.
  assert.ok(surface.height(15, 6) - g > 2, `bank side 2 m out: ${(surface.height(15, 6) - g).toFixed(2)} m up`);
  assert.ok(surface.height(15, 4 + 4 / BANK_SIDE_GRADE + 0.1) - g < 1e-9, 'back on the relief past the side');
  assert.ok(surface.deckWeight(15, 6) > 0.5 && surface.deckWeight(15, 13) === 0);
  // Beside the core (station 45): the 0.75 m blend as before.
  assert.equal(surface.height(45, 4 + DECK_BLEND_M + 0.1), surface.ground(45, 4 + DECK_BLEND_M + 0.1));
});

test('deck-level polygons inside a deck ignore a bank-climbed deck beside it (deckLevelHeight, Lelylaan slip 7382983 beside 7382981)', () => {
  const mk = (id: string, y0: number, banks: boolean): DeckProfile => {
    const n = 41, x = new Float64Array(n), y = new Float64Array(n).fill(y0), s = new Float64Array(n), h = new Float64Array(n), hw = new Float64Array(n).fill(4);
    for (let i = 0; i < n; i++) { x[i] = i; s[i] = i; }
    return { id, name: id, family: 'way-deck', x, y, s, h, halfWidth: hw, water: [15, 25], deck: [5, 35], bbox: [0, y0 - 4, 40, y0 + 4], ...(banks ? { banks: [[0, 5], [35, 40]], core: [10, 30] } : {}) } as DeckProfile;
  };
  const level = (highBanks: boolean, at: [number, number]) => {
    const surface = new GroundSurface(flatField(() => 1, 2, 100, [[-1, -1], [0, -1], [-1, 0], [0, 0]]), IDENTITY, 1);
    surface.addDeck(mk('LOW', 0, false)); surface.addDeck(mk('HIGH', 12, highBanks));
    const [low, high] = surface.decks, g = surface.ground(20, 5);
    for (let i = 0; i < 41; i++) { low.z[i] = g + 0.5; high.z[i] = g + 4.5; }
    return deckLevelHeight(surface, [0, -10, 40, 20])(...at) - g;
  };
  assert.ok(Math.abs(level(true, [20, 3]) - 0.5) < 1e-9, 'inside the low deck, off the banked one: the low level');
  assert.ok(Math.abs(level(false, [20, 3]) - 4.5) < 1e-9, 'no banks: the highest within reach, as before');
  assert.ok(Math.abs(level(true, [20, 6]) - 4.5) < 1e-9, 'off both decks: the highest within reach');
  assert.ok(Math.abs(level(true, [20, 10]) - 4.5) < 1e-9, 'inside the banked deck: its level');
});

test('deckLevelHeight does not lift points >0.5m outside surveyed deck edges (Haarlemmer Houttuinen)', () => {
  const n = 41, x = new Float64Array(n), y = new Float64Array(n).fill(12), s = new Float64Array(n), h = new Float64Array(n), hw = new Float64Array(n).fill(4);
  for (let i = 0; i < n; i++) { x[i] = i; s[i] = i; }
  const edges = { left: new Float64Array(n).fill(4), right: new Float64Array(n).fill(4) };
  const surface = new GroundSurface(flatField(() => 1, 2, 100, [[-1, -1], [0, -1], [-1, 0], [0, 0]]), IDENTITY, 1);
  surface.addDeck({ id: 'EDGED', name: 'EDGED', family: 'way-deck', x, y, s, h, halfWidth: hw, edges, water: [15, 25], deck: [5, 35], bbox: [0, 8, 40, 16] } as DeckProfile);
  const deck = surface.decks[0], g = surface.ground(20, 5);
  for (let i = 0; i < n; i++) deck.z[i] = g + 4.0;
  const dh = deckLevelHeight(surface, [0, -10, 40, 20]);
  assert.ok(Math.abs(dh(20, 12) - g - 4.0) < 1e-9, 'inside surveyed edges: full deck height');
  assert.ok(dh(20, 6.5) - g < 1.0, 'outside surveyed edges (>0.5m): follows blended surface.height, not full deck height');
});

test('deckLevelHeight does not lift points >15m outside a deck without surveyed edges (Westerdokskade)', () => {
  const n = 41, x = new Float64Array(n), y = new Float64Array(n).fill(12), s = new Float64Array(n), h = new Float64Array(n), hw = new Float64Array(n).fill(4);
  for (let i = 0; i < n; i++) { x[i] = i; s[i] = i; }
  const surface = new GroundSurface(flatField(() => 1, 2, 100, [[-1, -1], [0, -1], [-1, 0], [0, 0]]), IDENTITY, 1);
  surface.addDeck({ id: 'PLAIN', name: 'PLAIN', family: 'way-deck', x, y, s, h, halfWidth: hw, water: [15, 25], deck: [5, 35], bbox: [0, 8, 40, 16] } as DeckProfile);
  const deck = surface.decks[0], g = surface.ground(20, -10);
  for (let i = 0; i < n; i++) deck.z[i] = g + 4.0;
  const dh = deckLevelHeight(surface, [0, -15, 40, 20]);
  assert.ok(Math.abs(dh(20, 12) - g - 4.0) < 1e-9, 'inside deck: full deck height');
  assert.ok(Math.abs(dh(20, -10) - g) < 1e-9, 'far outside halfWidth (>15m): ground height, not deck height');
});

test('way decks run on to the way\'s own end nodes over a sag (wayEnds, Haarlemmer Houttuinen 7376117 under BRU0095, lane dips-deck-ends 2026-11-14)', () => {
  // A 100 m viaduct way 0..100, water x 52..78, the relief filtered under it: 3.3 at x 0 sagging gently (no 4 % climb
  // anywhere near the water) to -0.1 beside the water, back up to 4.4 at x 100.
  const wet = (x: number) => x > 52 && x < 78;
  const road: [number, number][] = [[0, 0], [100, 0]];
  const relief = (x: number) => (x <= 52 ? -0.1 + 3.4 * ((52 - Math.max(0, x)) / 52) ** 2.5 : x >= 78 ? -0.2 + 0.25 * (Math.min(96, x) - 78) : -0.3);
  const ends = { hole: true, bank: true, ends: true } as const, bank = { hole: true, bank: true } as const;
  // Without a flat footprint the bank climb already carries the steep east bank: the crossing does not dip, the gate
  // keeps the deck without way ends (byte for byte).
  const p = wayDeckProfile('OSM1', 'test', road, 6, wet, () => false, relief, false, ends)!, b = wayDeckProfile('OSM1', 'test', road, 6, wet, () => false, relief, false, bank)!;
  assert.deepEqual([p.deck, p.wayEnds], [b.deck, b.wayEnds]);
  assert.ok(crossingDipOn([[-10, 0], [110, 0]], wet, relief, null) > 2.5, 'the relief alone dips like Haarlemmer Houttuinen (2.87 m)');
  // The forced build (a bundle member dips): the deck spans the way, the stretches past the water lifted whole.
  const forced = wayDeckProfile('OSM1', 'test', road, 6, wet, () => false, relief, false, { ...ends, endsForce: true })!;
  assert.ok(forced.x[0] + forced.deck[0] <= 0.6 && forced.x[0] + forced.deck[1] >= 99.4, `the forced deck spans the way (x ${(forced.x[0] + forced.deck[0]).toFixed(1)}..${(forced.x[0] + forced.deck[1]).toFixed(1)})`);
  assert.ok(!forced.under && forced.wayEnds?.length === 2, 'the stretches past the water are way-end stretches, lifted whole (not hole ranges)');
  assert.deepEqual(wayEndWindows([[0, 50]], [30, 35, 200]), [[20, 45]], 'a street crossing under opens a merged hole window');
  // A flat footprint over the whole way: claimed without `hard` (the before), an overFlat deck with it.
  const flat = () => true, none = () => false;
  assert.equal(wayDeckProfile('OSM1', 'test', road, 6, wet, flat, relief, false, bank), null);
  const f = wayDeckProfile('OSM1', 'test', road, 6, wet, flat, relief, false, { ...ends, hard: none })!;
  assert.ok(f && f.overFlat && f.x[0] + f.deck[0] <= 0.6, 'a flat footprint over the sag takes an overFlat deck to the way\'s ends');
  // A measured deck there (a hard claim) still keeps the way off.
  assert.equal(wayDeckProfile('OSM1', 'test', road, 6, wet, flat, relief, false, { ...ends, hard: flat }), null);
  // An ordinary canal bridge (quays level, a slope down to the water within HOLE_MIN_M): unchanged, under a flat footprint no deck.
  const quay = (x: number) => (x > 52 && x < 78 ? -0.4 : x > 50 && x <= 52 ? 1 - (x - 50) * 0.5 : x >= 78 && x < 80 ? 1 - (80 - x) * 0.5 : 1);
  assert.deepEqual(wayDeckProfile('OSM1', 'test', road, 6, wet, none, quay, false, ends)!.deck, wayDeckProfile('OSM1', 'test', road, 6, wet, none, quay, false, bank)!.deck);
  // Under a flat footprint the relief over the water is the riding surface: interpolated at the quays (the usual case)
  // the footprint stands alone; at the canal bed (the Kabouterbrug BRU0360) an overFlat deck lifts it over the water.
  const level = (x: number) => (x > 50 && x < 80 ? 0.9 : 1);
  assert.equal(wayDeckProfile('OSM1', 'test', road, 6, wet, flat, level, false, { ...ends, hard: none }), null, 'a level flat bridge keeps its footprint alone');
  const bed = wayDeckProfile('OSM1', 'test', road, 6, wet, flat, quay, false, { ...ends, hard: none })!;
  assert.ok(bed.overFlat && !bed.under, 'over the canal bed: an overFlat deck over the water, no hole ranges');
});
