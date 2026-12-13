/**
 * Citywide 3D building overlap audit across all placed landmarks.
 *
 * Checks three overlap classes using each model's actual placed GLB geometry
 * (via scripts/lib/placedFootprints.ts -> soupFootprint):
 *   1. model-vs-neighbor : placed GLB overlapping an unsuppressed city-tile building
 *   2. model-vs-model    : two placed landmark GLBs overlapping each other
 *   3. model-vs-own-bag  : placed GLB protruding > 0.5 m past its own suppressed BAG/OSM parcel(s)
 *
 * Usage:
 *   npx tsx scripts/landmarks/audit-building-overlaps.ts [--top=25] [--min-m2=4] [--cell=1] [--only=id1,id2] [--json=path]
 */
import fs from 'node:fs';
import zlib from 'node:zlib';
import {
  ROOT, allSpecs, buildingsIn, glbFootprint, kindOf, tileXY,
} from '../lib/placedFootprints';
import {claimedIds, LANDMARK_KINDS} from '../lib/landmarkAbutterCandidates';
import {outerRings, ringsFootprint, type Footprint, type LngLat, type Ring, type TileBuilding} from '../../src/canalRecall/landmarks/osmUnderModels';

const M_PER_DEG_LAT = 111_320;
const args = process.argv.slice(2);
const numArg = (name: string, fallback: number) => {
  const hit = args.find(a => a.startsWith(`--${name}=`));
  return hit ? Number(hit.slice(name.length + 3)) : fallback;
};
const strArg = (name: string) => {
  const hit = args.find(a => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : null;
};

const TOP = numArg('top', 25);
const MIN_M2 = numArg('min-m2', 4);
const CELL_M = numArg('cell', 1);
const ONLY = strArg('only')?.split(',').filter(Boolean) ?? [];
const JSON_OUT = strArg('json');

interface Box { w: number; s: number; e: number; n: number }
const boxesIntersect = (a: Box, b: Box) => a.w <= b.e && a.e >= b.w && a.s <= b.n && a.n >= b.s;
const intersectBox = (a: Box, b: Box): Box => ({
  w: Math.max(a.w, b.w), s: Math.max(a.s, b.s),
  e: Math.min(a.e, b.e), n: Math.min(a.n, b.n),
});

function sampleGrid(box: Box, cellM: number, fn: (p: LngLat) => void): number {
  const midLat = (box.s + box.n) / 2;
  const dLat = cellM / M_PER_DEG_LAT;
  const dLng = cellM / (M_PER_DEG_LAT * Math.cos((midLat * Math.PI) / 180));
  const cellArea = cellM * cellM;
  for (let lat = box.s + dLat / 2; lat <= box.n; lat += dLat) {
    for (let lng = box.w + dLng / 2; lng <= box.e; lng += dLng) {
      fn([lng, lat]);
    }
  }
  return cellArea;
}

/** True if point or any of 4 cardinal offsets at `bufM` is inside `fp` (ignores normal cornices/sills). */
function inBuffered(fp: Footprint, p: LngLat, bufM: number): boolean {
  if (fp.contains(p)) return true;
  if (bufM <= 0) return false;
  const dLat = bufM / M_PER_DEG_LAT;
  const dLng = bufM / (M_PER_DEG_LAT * Math.cos((p[1] * Math.PI) / 180));
  return fp.contains([p[0] + dLng, p[1]]) || fp.contains([p[0] - dLng, p[1]])
    || fp.contains([p[0], p[1] + dLat]) || fp.contains([p[0], p[1] - dLat]);
}

interface LoadedModel {
  id: string;
  name: string;
  kind: string;
  centre: LngLat;
  suppress: Set<string>;
  glb: Footprint;
  own: Footprint | null;
}

/** Raw (pre-dropNestedDuplicates) tile polygons by id, so stepped building:part complexes keep their base tiers. */
const TILES_DIR = `${ROOT}/public/data/extracts/amsterdam/building-tiles/14`;
const rawTileLoaded = new Set<string>();
const rawById = new Map<string, Ring[]>();
function indexRawAround(centre: LngLat, radiusDeg = 0.004) {
  const [x0, y1] = tileXY(centre[0] - radiusDeg, centre[1] - radiusDeg);
  const [x1, y0] = tileXY(centre[0] + radiusDeg, centre[1] + radiusDeg);
  for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) {
    const key = `${x}/${y}`;
    if (rawTileLoaded.has(key)) continue;
    rawTileLoaded.add(key);
    const file = `${TILES_DIR}/${x}/${y}.geojson.gz`;
    if (!fs.existsSync(file)) continue;
    const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync(file)).toString()).features as Array<{ properties: { id?: string }; geometry: { type: string; coordinates: unknown } }>;
    for (const f of raw) {
      if (!f.properties?.id) continue;
      const id = String(f.properties.id);
      const rings = outerRings(f.geometry);
      if (!rings.length) continue;
      const prev = rawById.get(id);
      if (prev) prev.push(...rings);
      else rawById.set(id, [...rings]);
    }
  }
}

const t0 = Date.now();
const claimed = claimedIds();
const specs = allSpecs().filter(s => ONLY.length ? ONLY.includes(s.id) : LANDMARK_KINDS.has(kindOf(s)));

const loaded: LoadedModel[] = [];
let skippedNoGlb = 0;

for (const spec of specs) {
  const glb = await glbFootprint(spec);
  if (!glb) { skippedNoGlb++; continue; }
  const centre = (spec.surveyed?.anchor ?? spec.footprint?.centre ?? [(glb.bounds.w + glb.bounds.e) / 2, (glb.bounds.s + glb.bounds.n) / 2]) as LngLat;
  const suppress = new Set(spec.suppressOsmIds.map(String));
  indexRawAround(centre);
  const ownRings = [...suppress].flatMap(id => rawById.get(id) ?? []);
  loaded.push({
    id: spec.id,
    name: spec.name ?? spec.id,
    kind: kindOf(spec),
    centre,
    suppress,
    glb,
    own: ownRings.length ? ringsFootprint(ownRings) : null,
  });
}

// 1. Model vs. unsuppressed neighbor city building
interface NeighborHit {
  model: string; name: string; neighbor: string;
  overlapM2: number; neighborAreaM2: number; overlapPct: number;
}
const neighborHits: NeighborHit[] = [];

// 3. Model vs. its own BAG parcel (> 0.5 m overhang)
interface OverhangHit {
  model: string; name: string;
  outsideM2: number; glbAreaM2: number; outsidePct: number;
}
const overhangHits: OverhangHit[] = [];

const CORNICE_BUF_M = 0.5;
const tileFpCache = new Map<string, { fp: Footprint; areaM2: number }>();
function getTileFp(t: TileBuilding) {
  let entry = tileFpCache.get(t.id);
  if (!entry) {
    const fp = ringsFootprint(t.rings);
    let cells = 0;
    const area = sampleGrid(fp.bounds, CELL_M, p => { if (fp.contains(p)) cells++; });
    entry = { fp, areaM2: cells * area };
    tileFpCache.set(t.id, entry);
  }
  return entry;
}

for (const m of loaded) {
  // Check overhang against own suppressed BAG/OSM parcel(s)
  if (m.own) {
    let glbCells = 0, outCells = 0;
    const cellArea = sampleGrid(m.glb.bounds, CELL_M, p => {
      if (!m.glb.contains(p)) return;
      glbCells++;
      if (!inBuffered(m.own!, p, CORNICE_BUF_M)) outCells++;
    });
    const outsideM2 = outCells * cellArea;
    const glbAreaM2 = glbCells * cellArea;
    if (outsideM2 >= MIN_M2 && glbAreaM2 > 0) {
      overhangHits.push({
        model: m.id, name: m.name,
        outsideM2: +outsideM2.toFixed(1),
        glbAreaM2: +glbAreaM2.toFixed(1),
        outsidePct: +((outsideM2 / glbAreaM2) * 100).toFixed(1),
      });
    }
  }

  // Check overlap against unsuppressed neighbor city-tile buildings
  for (const t of buildingsIn(m.glb.bounds)) {
    if (m.suppress.has(t.id)) continue;
    const owner = claimed.get(t.id);
    if (owner && owner !== m.id) continue;
    const { fp: tFp, areaM2: tArea } = getTileFp(t);
    if (!boxesIntersect(m.glb.bounds, tFp.bounds)) continue;
    const box = intersectBox(m.glb.bounds, tFp.bounds);
    let overlapCells = 0;
    const cellArea = sampleGrid(box, CELL_M, p => {
      if (m.glb.contains(p) && tFp.contains(p)) overlapCells++;
    });
    const overlapM2 = overlapCells * cellArea;
    if (overlapM2 >= MIN_M2) {
      neighborHits.push({
        model: m.id, name: m.name, neighbor: t.id,
        overlapM2: +overlapM2.toFixed(1),
        neighborAreaM2: +tArea.toFixed(1),
        overlapPct: tArea > 0 ? +((overlapM2 / tArea) * 100).toFixed(1) : 0,
      });
    }
  }
}

// 2. Model vs. Model overlaps
interface PairHit {
  modelA: string; modelB: string; overlapM2: number;
}
const pairHits: PairHit[] = [];

for (let i = 0; i < loaded.length; i++) {
  const a = loaded[i];
  for (let j = i + 1; j < loaded.length; j++) {
    const b = loaded[j];
    if (!boxesIntersect(a.glb.bounds, b.glb.bounds)) continue;
    const box = intersectBox(a.glb.bounds, b.glb.bounds);
    let cells = 0;
    const cellArea = sampleGrid(box, CELL_M, p => {
      if (a.glb.contains(p) && b.glb.contains(p)) cells++;
    });
    const overlapM2 = cells * cellArea;
    if (overlapM2 >= MIN_M2) {
      pairHits.push({ modelA: a.id, modelB: b.id, overlapM2: +overlapM2.toFixed(1) });
    }
  }
}

neighborHits.sort((a, b) => b.overlapM2 - a.overlapM2);
pairHits.sort((a, b) => b.overlapM2 - a.overlapM2);
overhangHits.sort((a, b) => b.outsideM2 - a.outsideM2);

const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
console.log(`\nScanned ${loaded.length} placed landmarks (${skippedNoGlb} skipped without GLB) at ${CELL_M} m grid in ${elapsed}s`);
console.log(`Threshold: >= ${MIN_M2} m² (overhang cornice buffer: ${CORNICE_BUF_M} m)\n`);

console.log(`=== 1. MODEL vs. UNSUPPRESSED NEIGHBOR CITY BUILDING (${neighborHits.length} hits) ===`);
for (const h of neighborHits.slice(0, TOP)) {
  console.log(`  ${String(h.overlapM2).padStart(7)} m² (${String(h.overlapPct).padStart(5)}% of ${String(h.neighborAreaM2).padStart(6)} m²)  ${h.model}  <->  ${h.neighbor}`);
}

console.log(`\n=== 2. MODEL vs. MODEL (${pairHits.length} hits) ===`);
for (const h of pairHits.slice(0, TOP)) {
  console.log(`  ${String(h.overlapM2).padStart(7)} m²  ${h.modelA}  <->  ${h.modelB}`);
}

console.log(`\n=== 3. MODEL OVERHANGING OWN BAG PARCEL > ${CORNICE_BUF_M} m (${overhangHits.length} hits) ===`);
for (const h of overhangHits.slice(0, TOP)) {
  console.log(`  ${String(h.outsideM2).padStart(7)} m² (${String(h.outsidePct).padStart(5)}% of ${String(h.glbAreaM2).padStart(6)} m²)  ${h.model}`);
}

if (JSON_OUT) {
  fs.writeFileSync(JSON_OUT, JSON.stringify({
    generatedAt: new Date().toISOString(),
    scannedModels: loaded.length,
    cellM: CELL_M,
    minM2: MIN_M2,
    corniceBufferM: CORNICE_BUF_M,
    neighborHits,
    pairHits,
    overhangHits,
  }, null, 2) + '\n');
  console.log(`\nWrote full JSON report to ${JSON_OUT}`);
}
