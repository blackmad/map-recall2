// Houses a model takes off the map and does not draw (feedback 5f6f820c: an "alley" that was Prinsengracht 330). A model
// hides the pands covers.json lists for it; one it does not stand on is a hole in the row. Counted over the city in m² per
// pand; the list may only shrink (scripts/lib/ratchet.ts). A model with no plan is judged by
// its mesh; one with neither is not judged, and that number is printed. Also runs the merged-outline check, the cause of most of them (scripts/split-shared-outlines.ts).
//
//   npm run check:hidden-houses            # -- --update after a gain, -- --each for places to look at
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { ROOT, allSpecs, glbFootprint } from './lib/placedFootprints.ts';
import { loadBagTiles } from './lib/bagTileIndex.ts';
import { ratchet } from './lib/ratchet.ts';
import { fullPandId, shortPandId, type CoversFile } from '../src/canalRecall/bagTiles.ts';
import { MISSING_M2, undrawnM2 } from '../src/canalRecall/sharedOutlines.ts';
import { nativeRingToLngLat, outerRings, ringsFootprint, type Footprint, type Ring } from '../src/canalRecall/landmarks/osmUnderModels.ts';

const has = (k: string) => process.argv.includes(`--${k}`), KNOWN = fileURLToPath(new URL('./check-hidden-houses.known.json', import.meta.url));
const covers = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/canal-drive/models/covers.json'), 'utf8')) as CoversFile;
const TILES = path.join(ROOT, 'public/data/extracts/amsterdam/bag-tiles/14'), index = loadBagTiles(TILES);
// The index keeps outer rings only; a courtyard in the register is open on purpose.
const holes = new Map<string, Ring[]>();
for (const f of (fs.readdirSync(TILES, { recursive: true }) as string[]).filter(f => f.endsWith('.geojson.gz'))) {
  for (const { properties: { id }, geometry: g } of (JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(TILES, f))).toString()) as { features: Array<{ properties: { id: string }; geometry: { type: string; coordinates: unknown } }> }).features) {
    const inner = (g.type === 'Polygon' ? [g.coordinates as Ring[]] : g.coordinates as Ring[][]).flatMap(p => p.slice(1));
    if (inner.length) holes.set(id, inner);
  }
}

// A model's plan: the outline it was built on, and its catalogue plan, else its mesh. Never the covered pands themselves.
const plans = new Map<string, Footprint>(), specs = new Map(allSpecs().map(s => [s.id, s])), meshes = new Map<string, Promise<Footprint | null>>();
let noPlan = 0;
for (const spec of specs.values()) {
  const rings = [...outerRings(spec.buildingFootprint as Parameters<typeof outerRings>[0])], file = path.join(ROOT, `scripts/landmarks/${spec.id}-footprints.json`);
  if (fs.existsSync(file)) { const f = JSON.parse(fs.readFileSync(file, 'utf8')); if (f.nativeRing && f.anchor) rings.push(nativeRingToLngLat(f.nativeRing, f.anchor)); }
  if (rings.length) { plans.set(spec.id, ringsFootprint(rings)); continue; }
  if (!covers.models[spec.id]?.p.length) continue;
  const mesh = await glbFootprint(spec);
  if (mesh) plans.set(spec.id, mesh); else noPlan++;
}
const all = [...plans.values()], hiders = new Map<string, string[]>();
for (const [id, e] of Object.entries(covers.models)) for (const p of e.p) hiders.set(p, [...(hiders.get(p) ?? []), id]);

const now: Record<string, number> = {}, where: string[] = [];
let judged = 0;
for (const [short, models] of hiders) {
  const pand = index.pands.get(fullPandId(short));
  if (!pand || !models.every(m => plans.has(m))) continue;
  judged++;
  const xs = pand.rings.flat().map(p => p[0]), ys = pand.rings.flat().map(p => p[1]), w = Math.min(...xs), e = Math.max(...xs), s = Math.min(...ys), n = Math.max(...ys);
  const near = all.filter(f => f.bounds.w < e && f.bounds.e > w && f.bounds.s < n && f.bounds.n > s);
  if (holes.has(pand.id)) near.push(ringsFootprint(holes.get(pand.id)!));
  let open = undrawnM2(pand.rings, p => near.some(f => f.contains(p as [number, number])));
  if (open <= MISSING_M2) continue;
  // The plan leaves it open; the model itself may still stand there (a wing outside its plan). Few get here, so read the GLB.
  for (const m of models) {
    if (!meshes.has(m)) meshes.set(m, glbFootprint(specs.get(m)!));
    const mesh = await meshes.get(m);
    if (mesh) near.push(mesh);
  }
  open = undrawnM2(pand.rings, p => near.some(f => f.contains(p as [number, number])));
  if (open <= MISSING_M2) continue;
  now[shortPandId(pand.id)] = open;
  where.push(`${String(open).padStart(6)} m²  ${short}  ${models.join(', ')}  ${pand.centroid[1].toFixed(6)},${pand.centroid[0].toFixed(6)}`);
}
console.log(`${where.length} of ${judged} hidden pands have more than ${MISSING_M2} m² nobody draws (${noPlan} models have neither plan nor mesh and are not judged)`);
if (has('each')) for (const l of where.sort().reverse()) console.log(l);
const known = fs.existsSync(KNOWN) ? JSON.parse(fs.readFileSync(KNOWN, 'utf8')) as { note: string; pands: Record<string, number> } : null;
const { fails, next } = ratchet(known?.pands ?? null, now, 5);
if (has('update') || !known) {
  const note = known?.note ?? 'Pands a model hides with more than 25 m² that no model stands on, in m². May only shrink. Not all are faults: a yard or a pool can be rightly open.';
  fs.writeFileSync(KNOWN, `${JSON.stringify({ note, pands: Object.fromEntries(Object.entries(next).sort()) }, null, 1)}\n`);
}
const left = has('update') ? fails.filter(f => f.kind !== 'fixed') : fails;
for (const f of left) console.log(`FAIL ${f.key}: ${f.why}`);
if (left.length) process.exitCode = 1;
