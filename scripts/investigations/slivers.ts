/**
 * Job B fault 3 (slivers), branch mistral/investigations, 2026-12-23.
 *
 *   node --import tsx scripts/investigations/slivers.ts [--json=docs/investigations/slivers.json]
 *
 * Counts:
 *   narrow   generated buildings under 4 m wide, measured on the OSM building stock the ride draws from
 *            (.cache/osm-source/derived/amsterdam-buildings.geojsonseq). Width = the polygon's minimum
 *            caliper width (min over edge normals of the projection span) — the narrowest side of the
 *            footprint, so a normal 5 x 10 m house reads 5 m, not its average thickness.
 *            Nothing enforces a 4 m floor: row splits keep BAG frontage shares (houseSpec/row/solve.ts:360),
 *            the large-kit split floors at 3 m (buildingRecipe/rowSplit.ts:14,167), pandFit holds 3.0-9.0 m
 *            (blockFace/pandFit.ts:25,106).
 *   roofbox  pands with measured roof furniture (public/data/extracts/amsterdam/roof-facts z14 tiles): every
 *            furniture item draws as one flat-coloured closed box (src/canalRecall/roofs/roofFurniture.ts:20,
 *            overrun hex #a7a49c). The invented lift-house box on flat roofs >= 400 m2 without measured
 *            furniture (roofs/flatRoofSurface.ts:10-12,105-111, BOX_HEX #a7a49c, drawn at
 *            threeBuildingMesh.ts:2351-2354) is documented but not counted here (needs the mesher's per-roof
 *            data, not staged).
 *
 * Case study: the What's New note "Hotels look like hotels" (public/canal-drive/whats-new-notes.json:1384-1404,
 * where [4.881974, 52.385074]) is the former bridge-keeper's house at the Willemsbrug, Nassauplein 64 — BAG
 * VBO 0363010012076258, 38 m2 logiesfunctie, bouwjaar 1994, pand 0363100012196113 — let as SWEETS hotel
 * suites. It took the 'hotel' template look because its OSM node is tourism=apartment
 * (src/canalRecall/retailIndependents.ts:196); the fix is src/canalRecall/hotelFront.ts (HOTEL_PLAIN_DEFAULT).
 * Note text says 245 hotels, the code comment says 261 hotel rows.
 */
import { createReadStream, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import * as readline from 'node:readline';

const flag = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);

async function narrowCount() {
  // Non-building structures mapped with a building=* tag (retaining walls, chimneys, rolling doors, bunkers):
  // excluded — they are not generated houses.
  const NOT_A_HOUSE = new Set(['wall', 'chimney', 'rolling_door', 'bunker', 'bridge', 'culvert', 'dam', 'pier', 'platform', 'grandstand', 'toilets', 'storage_tank', 'silo', 'roof', 'carport', 'garage_doors', 'digester', 'tower']);
  const rl = readline.createInterface({ input: createReadStream('.cache/osm-source/derived/amsterdam-buildings.geojsonseq'), crlfDelay: Infinity });
  let total = 0, narrow = 0, excluded = 0;
  const smallest: Array<{ w: number; lng: number; lat: number; id: string }> = [];
  for await (const line of rl) {
    if (!line.trim()) continue;
    let f: any;
    try { f = JSON.parse(line.replace(/^\u001e/, '')); } catch { continue; }
    total++;
    if (NOT_A_HOUSE.has(String(f.properties?.building ?? ''))) { excluded++; continue; }
    const g = f.geometry;
    if (!g) continue;
    const polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
    for (const poly of polys) {
      const ring = poly[0];
      if (!ring || ring.length < 4) continue;
      // minimum caliper width: min over edge normals of the projection span (metres)
      const pts = ring.slice(0, -1).map(p => [(p[0] - ring[0][0]) * 67900, (p[1] - ring[0][1]) * 110540] as [number, number]);
      let w = Infinity;
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length];
        const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
        if (l === 0) continue;
        const nx = -dy / l, ny = dx / l;
        let lo = Infinity, hi = -Infinity;
        for (const p of pts) { const d = p[0] * nx + p[1] * ny; if (d < lo) lo = d; if (d > hi) hi = d; }
        if (hi - lo < w) w = hi - lo;
      }
      if (!isFinite(w)) continue;
      if (w < 4) {
        narrow++;
        let cx = 0, cy = 0;
        for (const p of ring) { cx += p[0]; cy += p[1]; }
        cx /= ring.length; cy /= ring.length;
        smallest.push({ w: +w.toFixed(2), lng: +cx.toFixed(6), lat: +cy.toFixed(6), id: String(f.properties?.['@id'] ?? f.id ?? '') });
      }
    }
  }
  smallest.sort((a, b) => a.w - b.w);
  return { total, excludedNonHouses: excluded, narrow, smallest20: smallest.slice(0, 20) };
}

function roofBoxCount() {
  const dir = 'public/data/extracts/amsterdam/roof-facts/14';
  let tiles = 0, pands = 0, items = 0;
  const sample: Array<{ pand: string; items: number }> = [];
  for (const x of readdirSync(dir)) for (const f of readdirSync(join(dir, x))) {
    if (!f.endsWith('.json.gz')) continue;
    tiles++;
    const j = JSON.parse(gunzipSync(readFileSync(join(dir, x, f))).toString());
    const slots = j.slots ?? {};
    for (const [pand, s] of Object.entries(slots as Record<string, any>)) {
      const n = Array.isArray(s) ? s.length : (s?.furniture?.length ?? (s?.items?.length ?? 0));
      const cnt = Array.isArray(s) ? s.length : Object.keys(s ?? {}).length;
      if (cnt > 0) { pands++; items += Array.isArray(s) ? s.length : cnt; if (sample.length < 20) sample.push({ pand, items: cnt }); }
    }
  }
  return { tiles, pandsWithFurniture: pands, furnitureItems: items, sample };
}

const narrow = await narrowCount();
console.error('narrow done:', narrow.total, 'buildings,', narrow.narrow, 'under 4 m');
const roof = roofBoxCount();
const out = { rule: 'scripts/investigations/slivers.ts', date: '2026-12-23', narrow, roof };
console.log(JSON.stringify({ ...out, narrow: { ...narrow, smallest20: undefined }, roof: { ...roof, sample: undefined } }, null, 1));
console.log('smallest 20:'); for (const s of narrow.smallest20) console.log(`  ${s.w} m ${s.lng},${s.lat} (${s.id})`);
if (flag('json')) writeFileSync(flag('json')!, JSON.stringify(out, null, 1));
