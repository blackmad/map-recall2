// Build the ground-height extract (AHN DTM → 2 m RD grid, holes filled) into a
// staging directory, with a coverage report. Review, then publish:
//
//   npx tsx scripts/own-ground/build-ground-height.ts            # the two prototype boxes
//   npx tsx scripts/own-ground/build-ground-height.ts --area west # boxes + the game's streaming area(s)
//   npx tsx scripts/own-ground/build-ground-height.ts --city     # every 1 km tile touching Amsterdam (≈1.6 GB of AHN downloads)
//   npx tsx scripts/own-ground/build-ground-height.ts --game --core-km 4 --outer-step 4 --predictor planar
//       # the game's riding area (game-cells.ts) + the store's relief pad; 2 m within
//       # --core-km of the game origin (Dam), 4 m beyond (published size budget)
//   # review artifacts/own-ground/staging/ground-height-v1/report.json, then
//   cp -R artifacts/own-ground/staging/ground-height-v1 public/data/extracts/amsterdam/
//
// Source: AHN `dtm_05m` from PDOK's WCS (open data, CC0), fetched as 500 m GeoTIFFs
// and cached under artifacts/own-ground/raw/ahn (not committed; re-fetchable).
// See src/canalRecall/ownGround/heightField.ts for the tile format.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gzipSync, inflateSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { readGeoTiff } from '../../src/canalRecall/ownGround/geotiff.ts';
import { capLargeHoles, coarsenTile, dilateMask, dropSpecks, LARGE_HOLE_M2, SPECK_MAX_M2, downsample, encodeTile, findPits, PIT_DEFAULTS, pullPushFill, smooth3, type GroundIndex, type Grid, type Predictor } from '../../src/canalRecall/ownGround/heightField.ts';
import { GAME_ORIGIN } from '../../src/canalRecall/ownGround/groundStore.ts';
import { cellBounds, elevationIndex, gameCells } from './game-cells.ts';
import { lngLatToRd } from '../../src/canalRecall/facade/rdNew.ts';
import { cellKey, localToLngLat, type ElevationIndex, type WaterCell } from '../../src/canalRecall/elevation/elevationData.ts';
import { OWN_GROUND_BOXES, areaById } from '../../src/canalRecall/ownGround/boxes.ts';
import { applySharpRelief, STALE_RELIEF } from '../../src/canalRecall/ownGround/staleRelief.ts';
import { RAIL_VIADUCTS, capViaductFloor, capRecordFloors, type GridFloorCap, type GridCapResult } from '../../src/canalRecall/ownGround/railViaducts.ts';
import { CROSSINGS, floorCaps } from '../../src/canalRecall/ownGround/crossings.ts';

const args = process.argv.slice(2);
const opt = (k: string, d: string) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const STEP = Number(opt('step', '2'));
const TILE = 1000;
const SRC = 500; // AHN request size, metres (1000 × 1000 px at 0.5 m)
const PX = 0.5;
const RAW = opt('raw', 'artifacts/own-ground/raw/ahn');
const OUT = opt('out', 'artifacts/own-ground/staging/ground-height-v1');
const MARGIN = Number(opt('margin', '500'));
const WATER_LEVEL_NAP = -0.40, FREEBOARD = 1.77;
/** Tiles whose centre lies farther than this from the game origin are stored at OUTER_STEP. */
const CORE_KM = Number(opt('core-km', 'Infinity'));
const OUTER_STEP = Number(opt('outer-step', String(STEP)));
const PREDICTOR = opt('predictor', 'dx') as Predictor;
const ORIGIN_RD = lngLatToRd([GAME_ORIGIN.lng, GAME_ORIGIN.lat]);
/**
 * Floor caps from the reviewed crossing records (data/crossings runtime.json, crossings.ts floorCaps): each deck ring at
 * the record's street level under it, lowering only (capRecordFloors). `--no-record-caps`: the build before them.
 */
const RECORD_CAPS: GridFloorCap[] = args.includes('--no-record-caps') ? [] : floorCaps(CROSSINGS, ll => { const p = lngLatToRd(ll); return [p.x, p.y]; })
  .map(c => ({ id: c.id, rings: c.rings, z: c.streetNAP, ...(c.levels ? { levels: c.levels.map(l => ({ ring: l.ring, z: l.nap })) } : {}) })).sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
const tileStep = (tx: number, ty: number) => Math.hypot((tx + 0.5) * TILE - ORIGIN_RD.x, (ty + 0.5) * TILE - ORIGIN_RD.y) <= CORE_KM * 1000 ? STEP : OUTER_STEP;

function wantedTiles(): Set<string> {
  const keys = new Set<string>();
  const addBox = (lng0: number, lat0: number, lng1: number, lat1: number) => {
    const corners = [[lng0, lat0], [lng1, lat0], [lng0, lat1], [lng1, lat1]].map(c => lngLatToRd(c as [number, number]));
    const xs = corners.map(c => c.x), ys = corners.map(c => c.y);
    for (let tx = Math.floor(Math.min(...xs) / TILE); tx <= Math.floor(Math.max(...xs) / TILE); tx++)
      for (let ty = Math.floor(Math.min(...ys) / TILE); ty <= Math.floor(Math.max(...ys) / TILE); ty++) keys.add(`${tx}_${ty}`);
  };
  // `--tiles 121_487,122_488`: just these RD tiles (a local rebuild; the rest of the extract stays as published).
  if (opt('tiles', '')) { for (const k of opt('tiles', '').split(',')) keys.add(k); return keys; }
  if (args.includes('--game')) {
    // Every RD tile under a game cell or within --pad metres of one (streets and decks reach past a cell edge).
    const pad = Number(opt("pad", "150")), index = elevationIndex(), padLat = pad / 111_320;
    for (const k of gameCells()) {
      const [w, s, e, n] = cellBounds(index, k), padLng = pad / (111_320 * Math.cos(s * Math.PI / 180));
      addBox(w - padLng, s - padLat, e + padLng, n + padLat);
    }
    return keys;
  }
  if (args.includes('--city')) {
    const b = JSON.parse(readFileSync('public/data/extracts/amsterdam/boundaries.json', 'utf8')) as Array<{ kind: string; name: string; geometry: [number, number][][][] }>;
    const city = b.find(x => x.kind === 'municipality' && x.name === 'Amsterdam')!;
    for (const poly of city.geometry) for (const ring of poly) for (const [lat, lng] of ring) addBox(lng, lat, lng, lat);
    // Fill the interior: every tile between the ring's tiles on each row.
    const rows = new Map<number, number[]>();
    for (const k of keys) { const [tx, ty] = k.split('_').map(Number); rows.set(ty, [...(rows.get(ty) ?? []), tx]); }
    for (const [ty, txs] of rows) for (let tx = Math.min(...txs); tx <= Math.max(...txs); tx++) keys.add(`${tx}_${ty}`);
    return keys;
  }
  for (const box of OWN_GROUND_BOXES) {
    const dLng = box.halfM / (111_320 * Math.cos(box.lat * Math.PI / 180)), dLat = box.halfM / 111_320;
    addBox(box.lng - dLng, box.lat - dLat, box.lng + dLng, box.lat + dLat);
  }
  // `--area west[,…]`: the game's streaming areas (boxes.ts OWN_GROUND_AREAS), on top of the boxes.
  for (const id of opt('area', '').split(',').filter(Boolean)) {
    const a = areaById(id);
    if (!a) throw new Error(`unknown area ${id}`);
    addBox(a.west, a.south, a.east, a.north);
  }
  return keys;
}

const ELEVATION = 'public/data/extracts/amsterdam/elevation-v1';
/** Water rings in RD for an RD box, from the same water extract the renderer draws (elevation-v1). */
function waterRingsRd(x0: number, y0: number, x1: number, y1: number): [number, number][][] {
  const index = JSON.parse(readFileSync(join(ELEVATION, 'index.json'), 'utf8')) as ElevationIndex;
  const q = index.quantization.xy, size = index.cellSizeM, rings: [number, number][][] = [];
  for (const [cx, cy] of index.cells) {
    const corners = [[cx, cy], [cx + 1, cy], [cx, cy + 1], [cx + 1, cy + 1]].map(([a, b]) => lngLatToRd(localToLngLat(index, a * size, b * size)));
    if (Math.max(...corners.map(c => c.x)) < x0 || Math.min(...corners.map(c => c.x)) > x1 || Math.max(...corners.map(c => c.y)) < y0 || Math.min(...corners.map(c => c.y)) > y1) continue;
    const cell = JSON.parse(readFileSync(join(ELEVATION, 'cells', `${cellKey(cx, cy)}.json`), 'utf8')) as WaterCell;
    for (const poly of cell.water) for (const ring of poly) {
      const out: [number, number][] = [];
      for (let i = 0; i < ring.length; i += 2) { const p = lngLatToRd(localToLngLat(index, cx * size + ring[i] * q, cy * size + ring[i + 1] * q)); out.push([p.x, p.y]); }
      rings.push(out);
    }
  }
  return rings;
}

/**
 * Blank water out of a 0.5 m AHN raster before averaging: the DTM keeps a few
 * returns off the water surface near quays, and averaged into a 2 m cell they
 * pull the quay line down toward the water (quay-wall tops with V notches).
 * Pixels inside the water polygons (dilated one pixel), and pixels within 2 m
 * of them that sit within 0.25 m of the canal level, become holes.
 */
/** Even-odd scanline fill of RD rings onto a north-up raster (row 0 at yTop), `px` metres per pixel. */
function ringRaster(rings: [number, number][][], x0: number, yTop: number, w: number, h: number, px: number): Uint8Array {
  const out = new Uint8Array(w * h), edges: [number, number, number, number][] = [], xs: number[] = [];
  for (const ring of rings) for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length]; if (a[1] !== b[1]) edges.push([a[0], a[1], b[0], b[1]]); }
  for (let j = 0; j < h; j++) {
    const y = yTop - (j + 0.5) * px;
    xs.length = 0;
    for (const [ax, ay, bx, by] of edges) if ((ay <= y) !== (by <= y)) xs.push(ax + (y - ay) * (bx - ax) / (by - ay));
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const i0 = Math.max(0, Math.ceil((xs[k] - x0) / px - 0.5)), i1 = Math.min(w - 1, Math.floor((xs[k + 1] - x0) / px - 0.5));
      for (let i = i0; i <= i1; i++) out[j * w + i] ^= 1;
    }
  }
  return out;
}

function maskWater(r: { width: number; height: number; data: Float32Array }, x0: number, yTop: number, rings: [number, number][][]): number {
  const w = r.width, h = r.height, water = new Uint8Array(w * h);
  const edges: [number, number, number, number][] = [];
  for (const ring of rings) for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length]; if (a[1] !== b[1]) edges.push([a[0], a[1], b[0], b[1]]); }
  const xs: number[] = [];
  for (let j = 0; j < h; j++) {
    const y = yTop - (j + 0.5) * PX;
    xs.length = 0;
    for (const [ax, ay, bx, by] of edges) if ((ay <= y) !== (by <= y)) xs.push(ax + (y - ay) * (bx - ax) / (by - ay));
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const i0 = Math.max(0, Math.ceil((xs[k] - x0) / PX - 0.5)), i1 = Math.min(w - 1, Math.floor((xs[k + 1] - x0) / PX - 0.5));
      for (let i = i0; i <= i1; i++) water[j * w + i] ^= 1;
    }
  }
  // Distance (in pixels, chessboard) to water, up to 4 px = 2 m.
  const near = new Uint8Array(w * h).fill(255);
  for (let k = 0; k < water.length; k++) if (water[k]) near[k] = 0;
  for (let pass = 1; pass <= 4; pass++) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const k = j * w + i; if (near[k] !== 255) continue;
    if ((i > 0 && near[k - 1] === pass - 1) || (i < w - 1 && near[k + 1] === pass - 1) || (j > 0 && near[k - w] === pass - 1) || (j < h - 1 && near[k + w] === pass - 1)) near[k] = pass;
  }
  let blanked = 0;
  for (let k = 0; k < water.length; k++) {
    const v = r.data[k];
    if (v !== v) continue;
    if (near[k] <= 1 || (near[k] <= 4 && v < WATER_LEVEL_NAP + 0.25)) { r.data[k] = NaN; blanked++; }
  }
  return blanked;
}

async function fetchAhn(x0: number, y0: number): Promise<{ data: Float32Array; width: number; height: number; file: string } | null> {
  const file = join(RAW, `dtm_05m_${x0}_${y0}.tif`);
  if (!existsSync(file)) {
    const url = `https://service.pdok.nl/rws/ahn/wcs/v1_0?service=WCS&request=GetCoverage&version=2.0.1&coverageId=dtm_05m&format=image/tiff&subset=x(${x0},${x0 + SRC})&subset=y(${y0},${y0 + SRC})`;
    for (let attempt = 0; ; attempt++) {
      // Network errors (ETIMEDOUT on a long city build) retry like HTTP errors.
      let status = 'network';
      try {
        const r = await fetch(url, { signal: AbortSignal.timeout(120_000) });
        status = String(r.status);
        if (r.ok && (r.headers.get('content-type') ?? '').includes('tiff')) { writeFileSync(file, Buffer.from(await r.arrayBuffer())); break; }
      } catch (error) { status = String(error); }
      if (attempt >= 6) { console.warn(`AHN ${x0},${y0}: ${status}`); return null; }
      await new Promise(res => setTimeout(res, 1000 * (attempt + 1)));
    }
  }
  const raster = readGeoTiff(readFileSync(file), b => inflateSync(b));
  if (raster.originX !== x0 || raster.originY !== y0 + SRC || raster.pixelX !== PX) throw new Error(`AHN ${file}: unexpected georeference ${raster.originX},${raster.originY} @ ${raster.pixelX}`);
  return { ...raster, file };
}

async function main(): Promise<void> {
  mkdirSync(RAW, { recursive: true });
  mkdirSync(join(OUT, 'tiles'), { recursive: true });
  const t0 = performance.now();
  const tiles = [...wantedTiles()].map(k => k.split('_').map(Number) as [number, number]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  if (args.includes('--dry')) { console.log(JSON.stringify({ tiles: tiles.length, ahnRequests: tiles.length * (TILE / SRC) ** 2 })); return; }
  // Process row bands of tiles so the city build never holds more than a few km² at once.
  const bands = new Map<number, number[]>();
  for (const [tx, ty] of tiles) bands.set(ty, [...(bands.get(ty) ?? []), tx]);
  const factor = Math.round(STEP / PX);
  const n = TILE / STEP;
  const index: GroundIndex = {
    version: 1, crs: 'EPSG:28992', vertical: 'NAP', stepM: STEP, tileSizeM: TILE, samples: n, heightUnitM: 0.01, tiles: [], ...(PREDICTOR !== 'dx' ? { predictor: PREDICTOR } : {}),
    sceneDatumNAP: +(WATER_LEVEL_NAP + FREEBOARD).toFixed(2), waterLevelNAP: WATER_LEVEL_NAP,
    sources: { dtm: { service: 'https://service.pdok.nl/rws/ahn/wcs/v1_0', coverage: 'dtm_05m', licence: 'CC0 (AHN via PDOK)', fetched: new Date().toISOString().slice(0, 10) }, method: `water (elevation-v1 polygons, +0.5 m, and canal-level returns within 2 m of them) blanked; staleRelief.ts rings blanked (or set to their levelNAP); mean of measured 0.5 m pixels per ${STEP} m cell (≥ 1/4 measured); pits (findPits: ${PIT_DEFAULTS.radiusM} m closing, > ${PIT_DEFAULTS.minDepthM} m deep, ≤ ${PIT_DEFAULTS.maxAreaM2} m², level rim) and enclosed measured specks ≤ ${SPECK_MAX_M2} m² blanked; holes (buildings, water, bridges, pits) pull-push filled over the tile plus ${MARGIN} m margin, holes ≥ ${LARGE_HOLE_M2} m² capped at their rim's median; one 3×3 binomial smoothing pass; rail viaduct passages (railViaducts.ts) capped at their open sides' street level${RECORD_CAPS.length ? '; reviewed crossing records\' deck rings (data/crossings, crossings.ts floorCaps) capped at their street level, lowering only' : ''}` },
    attribution: 'Heights: AHN (Rijkswaterstaat / PDOK), CC0',
  };
  const report: Record<string, unknown>[] = [];
  const sourceHashes: Record<string, string> = {};
  const viaductCaps: { id: string; levelsNAP: number[]; capped: number; mouthSamples: number }[] = [];
  const recordCaps: (GridCapResult & { band: number })[] = [];
  let rawBytes = 0, gzBytes = 0, waterBlanked = 0, pitsBlanked = 0, staleBlanked = 0, specksDropped = 0, holesCapped = 0, coreTiles = 0, coreGz = 0, outerTiles = 0, outerGz = 0;
  for (const [ty, txs] of bands) {
    const minTx = Math.min(...txs), maxTx = Math.max(...txs);
    const x0 = minTx * TILE - MARGIN, x1 = (maxTx + 1) * TILE + MARGIN, y0 = ty * TILE - MARGIN, y1 = (ty + 1) * TILE + MARGIN;
    const gw = (x1 - x0) / STEP, gh = (y1 - y0) / STEP;
    const grid: Grid = { width: gw, height: gh, data: new Float32Array(gw * gh).fill(NaN) };
    const rings = waterRingsRd(x0, y0, x1, y1);
    let blanked = 0;
    const requests: [number, number][] = [];
    // Only source squares within the margin of a wanted tile of this band (city rows have gaps).
    const near = (sx: number) => txs.some(tx => sx + SRC > tx * TILE - MARGIN && sx < (tx + 1) * TILE + MARGIN);
    for (let sx = x0; sx < x1; sx += SRC) if (near(sx)) for (let sy = y0; sy < y1; sy += SRC) requests.push([sx, sy]);
    // A few requests in flight; PDOK answers a 500 m tile in about a second.
    for (let i = 0; i < requests.length; i += 6) {
      const batch = await Promise.all(requests.slice(i, i + 6).map(([sx, sy]) => fetchAhn(sx, sy).then(r => ({ sx, sy, r }))));
      for (const { sx, sy, r } of batch) {
        if (!r) continue;
        sourceHashes[r.file.split('/').pop()!] = createHash('sha256').update(readFileSync(r.file)).digest('hex').slice(0, 16);
        blanked += maskWater(r, sx, sy + SRC, rings);
        // Building sites paved since AHN flew (staleRelief.ts): holes, filled from today's level around them.
        // A ring with `levelNAP` is set to today's measured street level instead (a site beside water: a hole there
        // would fill from the water side). Pixels the survey left out (water, buildings) stay blank, unless the ring is `covered`.
        for (const s of STALE_RELIEF) {
          if (s.sharp) continue;
          const stale = ringRaster([s.rd], sx, sy + SRC, r.width, r.height, PX), level = s.levelNAP ?? NaN;
          for (let k = 0; k < stale.length; k++) if (stale[k] && (s.covered || r.data[k] === r.data[k])) { r.data[k] = level; staleBlanked++; }
        }
        const small = downsample(r, factor);
        const ox = (sx - x0) / STEP, oy = (sy - y0) / STEP;
        for (let j = 0; j < small.height; j++) grid.data.set(small.data.subarray(j * small.width, (j + 1) * small.width), (oy + j) * gw + ox);
      }
    }
    // Stairwells, escalator shafts and garage ramps in level paving (Stationsplein, issue #53): blanked, so the
    // fill carries the pavement over them instead of a 3 m crater (heightField.ts findPits).
    const pitScan = findPits(grid, { stepM: STEP, ...PIT_DEFAULTS }), pitBlank = dilateMask(pitScan.mask, gw, gh, 1);
    for (let i = 0; i < pitBlank.length; i++) if (pitBlank[i]) grid.data[i] = NaN;
    pitsBlanked += pitScan.pits.length;
    // Returns through glass roofs (platform specks inside Centraal's hall) would pull the hall's fill up as spikes.
    specksDropped += dropSpecks(grid, STEP, SPECK_MAX_M2);
    const measured = new Uint8Array(grid.data.length);
    for (let i = 0; i < measured.length; i++) measured[i] = grid.data[i] === grid.data[i] ? 1 : 0;
    // Water is a hole the fill bridges between quays, not a covered space: it is never capped.
    const wet = ringRaster(rings, x0, y1, gw, gh, STEP), holes = new Uint8Array(measured.length);
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) holes[j * gw + i] = !measured[j * gw + i] && !wet[(gh - 1 - j) * gw + i] ? 1 : 0;
    pullPushFill(grid);
    // A large hole stays at the street level most of its rim stands on (not the viaduct's track bed).
    holesCapped += capLargeHoles(grid, holes, STEP, LARGE_HOLE_M2);
    smooth3(grid);
    // A retaining wall's two sides, after the smoothing so the drop stays within one sample (staleRelief.ts `sharp`).
    staleBlanked += applySharpRelief(grid.data, gw, gh, [x0, y0], STEP);
    // Rail viaducts over streets (railViaducts.ts, issue #57): the passage under the deck and a strip behind each
    // abutment at the street level of its open sides, after the smoothing so the step stays within one sample.
    for (const v of RAIL_VIADUCTS) {
      const r = capViaductFloor(grid, [x0, y0], STEP, v, ll => { const p = lngLatToRd(ll); return [p.x, p.y]; }, measured);
      if (r.capped) viaductCaps.push({ id: v.id, levelsNAP: r.levels, capped: r.capped, mouthSamples: r.mouthSamples });
    }
    // The crossing register's floor caps (lane viaduct-decks-20261217): after the Droogbak, never lifting.
    if (RECORD_CAPS.length) for (const r of capRecordFloors(grid, [x0, y0], STEP, RECORD_CAPS)) recordCaps.push({ ...r, band: ty });
    for (const tx of txs) {
      const heights = new Float32Array(n * n);
      let meas = 0, min = Infinity, max = -Infinity, sum = 0;
      const ox = (tx * TILE - x0) / STEP, oy = (ty * TILE - y0) / STEP;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const g = (oy + j) * gw + ox + i, v = grid.data[g];
        heights[j * n + i] = v; meas += measured[g];
        if (v === v) { min = Math.min(min, v); max = Math.max(max, v); sum += v; }
      }
      // The outer ring is stored coarser (2×2 means of the finished 2 m grid); decode upsamples.
      const step = tileStep(tx, ty), factor = Math.round(step / STEP), m = n / factor;
      const bin = encodeTile(factor > 1 ? coarsenTile(heights, n, factor) : heights, m, PREDICTOR), gz = gzipSync(bin, { level: 9 });
      writeFileSync(join(OUT, 'tiles', `${tx}_${ty}.bin`), gz);
      rawBytes += bin.byteLength; gzBytes += gz.byteLength;
      if (step === STEP) { coreTiles++; coreGz += gz.byteLength; } else { outerTiles++; outerGz += gz.byteLength; }
      const frac = meas / (n * n);
      index.tiles.push(step === STEP ? [tx, ty, +frac.toFixed(3)] : [tx, ty, +frac.toFixed(3), step]);
      report.push({ tile: `${tx}_${ty}`, stepM: step, measured: +frac.toFixed(3), filled: +(1 - frac).toFixed(3), minNAP: +min.toFixed(2), maxNAP: +max.toFixed(2), meanNAP: +(sum / (n * n)).toFixed(2), gzBytes: gz.byteLength });
    }
    waterBlanked += blanked;
    console.log(`band ty=${ty}: ${txs.length} tiles, ${requests.length} AHN requests, ${rings.length} water rings, ${blanked} water-surface px blanked, ${Math.round(performance.now() - t0)} ms`);
  }
  (index.sources as Record<string, unknown>).rawHashes = sourceHashes;
  writeFileSync(join(OUT, 'index.json'), JSON.stringify(index) + '\n');
  const summary = {
    tiles: index.tiles.length, stepM: STEP, samplesPerTile: n * n,
    measuredFraction: +(index.tiles.reduce((s, t) => s + t[2], 0) / index.tiles.length).toFixed(3),
    waterPixelsBlanked: waterBlanked, pitsBlanked, staleBlanked, specksDropped, holesCapped, viaductCaps, recordCaps, rawBytes, gzBytes, predictor: PREDICTOR,
    core: { km: CORE_KM, stepM: STEP, tiles: coreTiles, gzBytes: coreGz }, outer: { stepM: OUTER_STEP, tiles: outerTiles, gzBytes: outerGz }, gzBytesPerKm2: Math.round(gzBytes / index.tiles.length), buildMs: Math.round(performance.now() - t0),
    note: 'gzBytes is what the browser downloads (tiles are served as gzip; DecompressionStream inflates them).',
  };
  writeFileSync(join(OUT, 'report.json'), JSON.stringify({ summary, tiles: report }, null, 2) + '\n');
  console.log(JSON.stringify(summary, null, 2));
}

main().catch(e => { console.error(e); process.exit(1); });
