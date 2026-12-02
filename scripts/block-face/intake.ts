/**
 * Block-face intake: facts for every pand on one side of a street between two
 * cross streets, their ground-floor uses (BAG + OSM), and ONE rectified facade
 * strip of the whole face with each pand's frontage span marked.
 *
 *   node --import tsx scripts/block-face/intake.ts --face=bilder-124-136 --street=Bilderdijkstraat --seed=0363100012156287 \
 *        [--from=<pand> --to=<pand>] [--date=YYYY-MM-DD] [--span-date=<pand6>:YYYY-MM-DD,...] [--ppm=40] [--no-strip]
 *        [--camera-height=2.44]  camera z = the face's ground + this (m), not the published panorama height (which drifts by year)
 *        [--bay-outline=<pand6>,...|auto]  pands whose BAG outline carries an overhanging erker (auto: every front chain with a bay, blockFace/bayOutline.ts frontBump): front rebuilt on the facade
 *                                      chord, footprint and roofs clipped behind it (blockFace/bayOutline.ts)
 *
 * Writes (committed, small, derived):
 *   scripts/block-face/faces/<face>/discovery.json         members in street order, why the face ends, rejected pands
 *   scripts/block-face/faces/<face>/pands/<pand>/{3dbag.json,facts.json}
 *   scripts/block-face/faces/<face>/uses.json               BAG units (gebruiksdoel, address) + OSM businesses per pand
 *   scripts/block-face/faces/<face>/strip.json              strip geometry: scale, ground, per-pand pixel spans, panoramas, dates
 * and (untracked, cited by the intent): staging/block-face/<face>/{strip.jpg,strip-labelled.png}.
 * Raw API responses are cached under .cache/pand-reference (URL-keyed) and .cache/block-face/<face>/.
 */
import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import {decodeThreeDBag, type CityJsonItem, type RD, type StreetPath} from '../../src/canalRecall/buildingRecipe/facts.ts';
import {lngLatToRd, rdToLngLat} from '../../src/canalRecall/facade/rdNew.ts';
import {AMSTERDAM_WORLD_ALIGNED, rectifyFacade} from '../../src/canalRecall/facade/rectify.ts';
import {chunkFrame} from '../../src/canalRecall/streetChunks/compileChunk.ts';
import {discoverBlockFace} from '../../src/canalRecall/blockFace/discover.ts';
import {chordOverBay, chordOverFrontBump, frontBump} from '../../src/canalRecall/blockFace/bayOutline.ts';
import {sharedTerrain} from '../lib/terrainField.ts';
import {footprintsOf, medianFuse, planStrip, sightClear, stripHold, withoutDays, type Footprint, type FrontSpan, type PanoRecord} from '../../src/canalRecall/blockFace/strip.ts';
import {assignUses, type OsmBusiness, type BagUnit} from '../../src/canalRecall/blockFace/uses.ts';
import {cachedJson} from '../pand-reference/core.ts';
import {businessesFrom, cutExtract, poiQuery} from '../../src/canalRecall/blockFace/osmPoiExtract.ts';
import {loadExtract, localExtractPath} from './osm-pois.ts';
import {threeDBagBbox, threeDBagDataset, threeDBagItem} from './three-d-bag-source.ts';
import {listPanos} from '../pand-reference/select.ts';
import {loadPano} from '../pand-reference/rectify.ts';
import {lensFor} from '../da-costa-block/neighbourhood-core.ts';

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
export const FACES = 'scripts/block-face/faces', STAGING = 'staging/block-face';
const toRD = (p: [number, number]): RD => { const r = lngLatToRd(p); return [r.x, r.y]; };
const round = (v: number, d = 2) => +v.toFixed(d);

/** OSM businesses in the face's bbox. Order: the face's own cache; BLOCK_FACE_OVERPASS_AREA (a buurt-wide response);
 *  the local city extract (scripts/block-face/osm-pois.ts, osmPoiExtract.ts); live Overpass only when none covers it. */
async function overpass(face: string, bboxLatLng: number[]): Promise<{businesses: OsmBusiness[]; via: string}> {
  const file = path.join('.cache/block-face', face, 'overpass.json');
  let json: any = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null);
  let via = json ? (json.cutFrom ? `local extract ${path.basename(json.cutFrom)}` : 'Overpass (face cache)') : '';
  const save = async () => { await fs.mkdir(path.dirname(file), {recursive: true}); await fs.writeFile(file, JSON.stringify(json)); };
  // A buurt-wide Overpass response (BLOCK_FACE_OVERPASS_AREA=<file> with {bbox: [s, w, n, e], elements, fetchedAt}).
  const area = !json && process.env.BLOCK_FACE_OVERPASS_AREA ? JSON.parse(await fs.readFile(process.env.BLOCK_FACE_OVERPASS_AREA, 'utf8')) : null;
  if (area && (json = cutExtract(area, bboxLatLng, process.env.BLOCK_FACE_OVERPASS_AREA!))) { via = 'Overpass (buurt area file)'; await save(); }
  const local = !json && !process.env.BLOCK_FACE_LIVE_OVERPASS ? localExtractPath() : null;
  if (local && (json = cutExtract(await loadExtract(local), bboxLatLng, local))) { via = `local extract ${path.basename(local)}`; await save(); }
  if (!json) {
    const q = poiQuery(bboxLatLng);
    // Three endpoints per round; between rounds back off (30 s, 90 s) instead of hammering a rate-limited server.
    for (let round = 0; round < 3 && !json; round++) {
      if (round) await new Promise(r => setTimeout(r, round === 1 ? 30_000 : 90_000));
      for (const endpoint of ['https://overpass-api.de/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']) {
        try {
          const r = await fetch(endpoint, {method: 'POST', headers: {'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'map-recall/1.0 (block-face intake)'}, body: new URLSearchParams({data: q})});
          if (!r.ok) continue;
          json = {...(await r.json()), fetchedAt: new Date().toISOString(), endpoint, query: q};
          break;
        } catch { /* next endpoint */ }
      }
    }
    if (!json) throw Error('Overpass unavailable');
    via = 'Overpass (live)';
    await save();
  }
  return {businesses: businessesFrom(json), via};
}

async function bagUnits(min: RD, max: RD): Promise<BagUnit[]> {
  const crs = 'http://www.opengis.net/def/crs/EPSG/0/28992';
  let url: string | null = `https://api.pdok.nl/kadaster/bag/ogc/v2/collections/verblijfsobject/items?bbox=${min[0].toFixed(0)},${min[1].toFixed(0)},${max[0].toFixed(0)},${max[1].toFixed(0)}&bbox-crs=${crs}&crs=${crs}&f=json&limit=1000`;
  const out: BagUnit[] = [];
  for (let page = 0; url && page < 10; page++) {
    const json: any = await cachedJson(url);
    for (const f of json.features ?? []) {
      const p = f.properties;
      out.push({id: p.identificatie, rd: f.geometry.coordinates.slice(0, 2), use: String(p.gebruiksdoel ?? ''), street: p.openbare_ruimte_naam, number: p.huisnummer, letter: p.huisletter ?? null, suffix: p.toevoeging ?? null, areaM2: p.oppervlakte, status: p.status});
    }
    url = json.links?.find((l: any) => l.rel === 'next')?.href ?? null;
  }
  return out;
}

const dayPublished = new Map<string, Promise<boolean>>();
/** Capture days of `panos` whose first panorama image answers 404 (probed once per day and process, HEAD on the medium image). */
async function unpublishedDays(panos: PanoRecord[]): Promise<string[]> {
  const first = new Map<string, any>();
  for (const p of panos) if (!first.has(p.timestamp.slice(0, 10))) first.set(p.timestamp.slice(0, 10), p.record);
  const out: string[] = [];
  for (const [d, rec] of first) {
    const href = rec?._links?.equirectangular_medium?.href ?? rec?._links?.equirectangular_full?.href;
    if (!href) continue;
    if (!dayPublished.has(d)) dayPublished.set(d, fetch(href, {method: 'HEAD'}).then(r => r.status !== 404, () => true));
    if (!(await dayPublished.get(d))) out.push(d);
  }
  return out.sort();
}

export async function intake(o: {face: string; street: string; seed: string; from?: string; to?: string; date?: string; spanDates?: Record<string, string>; ppm?: number; strip?: boolean; bayOutline?: string[]; cameraHeight?: number}) {
  const t0 = performance.now(), timings: Record<string, number> = {};
  const lap = (k: string, t: number) => { timings[k] = round((performance.now() - t) / 1000, 1); return performance.now(); };
  const streets: StreetPath[] = (JSON.parse(await fs.readFile('public/data/extracts/amsterdam/streets-routing.json', 'utf8')) as any[]).map(s => ({name: s.name, paths: s.paths ?? [s.path]}));
  const seedItem: any = await threeDBagItem(o.seed);
  const seedBag = decodeThreeDBag({feature: seedItem.feature, metadata: seedItem.metadata}).bag[0];
  const c: RD = [seedBag.reduce((s, p) => s + p[0], 0) / seedBag.length, seedBag.reduce((s, p) => s + p[1], 0) / seedBag.length];
  // Grow the area until the face stops short of its edge (a face can run a few hundred metres).
  let r = 90, found: ReturnType<typeof discoverBlockFace>, items: CityJsonItem[];
  for (;;) {
    items = await threeDBagBbox([c[0] - r, c[1] - r], [c[0] + r, c[1] + r]);
    found = discoverBlockFace(items, streets, {street: o.street, seed: o.seed, from: o.from, to: o.to, toRD, terrainAt: sharedTerrain(), meta: id => ({threeDBag: `https://api.3dbag.nl/collections/pand/items/NL.IMBAG.Pand.${id}`, ...threeDBagDataset(), fetchedAt: new Date().toISOString().slice(0, 10), streets: 'public/data/extracts/amsterdam/streets-routing.json'})});
    const ext = found.pands.flatMap(p => p.facts.bagFootprintRD.flat()), reach = Math.max(...ext.map(p => Math.max(Math.abs(p[0] - c[0]), Math.abs(p[1] - c[1]))));
    if (reach < r - 15 || r >= 360) break;
    r *= 2;
  }
  let t = lap('discoverS', t0);
  // Pands whose BAG outline carries an overhanging erker: rebuild the front on the facade chord (bayOutline.ts).
  const uncorrected = new Map<string, unknown>();
  // `--bay-outline=auto`: every pand whose front chain carries a bay in front of its own endpoints (frontBump).
  if (o.bayOutline?.includes('auto')) for (const p of found.pands) {
    const rebuilt = chordOverFrontBump(p.facts);
    if (!rebuilt) continue;
    uncorrected.set(p.pandId, p.facts);
    console.log(`  ${p.pandId.slice(-6)}: bay in the outline ${JSON.stringify(frontBump(p.facts.fronts[0]))} -> front on the facade line`);
    p.facts = rebuilt;
  }
  for (const p of found.pands) if (o.bayOutline?.some(id => id !== 'auto' && p.pandId.endsWith(id))) {
    const before = p.facts.fronts[0].widthM;
    uncorrected.set(p.pandId, p.facts);
    p.facts = chordOverBay(p.facts);
    console.log(`  ${p.pandId.slice(-6)}: bay outline -> facade chord ${round(before)} m -> ${round(p.facts.fronts[0].widthM)} m`);
  }
  const dir = path.join(FACES, o.face);
  await fs.mkdir(dir, {recursive: true});
  for (const p of found.pands) {
    const pd = path.join(dir, 'pands', p.pandId);
    await fs.mkdir(pd, {recursive: true});
    await fs.writeFile(path.join(pd, '3dbag.json'), JSON.stringify({...p.item, fetchedAt: p.facts.source.fetchedAt}) + '\n');
    await fs.writeFile(path.join(pd, 'facts.json'), JSON.stringify(p.facts, null, 1) + '\n');
    // Provenance of a bay-outline correction: the facts as discovered, before the chord rebuild.
    if (uncorrected.has(p.pandId)) await fs.writeFile(path.join(pd, 'facts-bay-outline.json'), JSON.stringify(uncorrected.get(p.pandId), null, 1) + '\n');
  }
  await fs.writeFile(path.join(dir, 'discovery.json'), JSON.stringify({...found.report, areaHalfSizeM: r, pands: found.pands.map(p => ({pandId: p.pandId, alongM: p.alongM, widthM: round(p.facts.fronts[0].widthM), eavesM: round(p.facts.fronts[0].eavesM), roofMaxM: round(p.facts.heights.roofMaxM), storeys3dbag: p.facts.heights.storeys, builtYear: p.facts.heights.builtYear, uncertainty: p.facts.fronts[0].uncertainty}))}, null, 1) + '\n');
  console.log(`${o.face}: ${found.pands.length} pands ${found.pands.map(p => p.pandId.slice(-6)).join(' ')}; ends: ${found.report.ends.map(e => `${e.side}: ${e.reason}`).join(' | ')}`);

  // Uses: BAG units (address + gebruiksdoel) and OSM businesses, per pand.
  const all = found.whole.flatMap(p => p.facts.bagFootprintRD.flat());
  const min: RD = [Math.min(...all.map(p => p[0])) - 12, Math.min(...all.map(p => p[1])) - 12], max: RD = [Math.max(...all.map(p => p[0])) + 12, Math.max(...all.map(p => p[1])) + 12];
  const [w, s] = rdToLngLat({x: min[0], y: min[1]}), [e, n] = rdToLngLat({x: max[0], y: max[1]});
  const tUses = t, units = await bagUnits(min, max);
  t = lap('bagS', t);
  const {businesses: osm, via: osmVia} = await overpass(o.face, [s, w, n, e]);
  t = lap('osmS', t);
  const members = new Set(found.pands.map(p => p.pandId));
  // Assign over the whole face (a business near a party wall goes to the nearer pand), then keep the members.
  const uses = assignUses(found.whole.map(p => ({pandId: p.pandId, rings: p.facts.bagFootprintRD, front: p.facts.fronts[0]})), units, osm.map(b => ({...b, rd: toRD(b.lngLat as [number, number])})), o.street).filter(u => members.has(u.pandId));
  await fs.writeFile(path.join(dir, 'uses.json'), JSON.stringify({street: o.street, sources: {bag: 'PDOK BAG OGC API v2 verblijfsobject (gebruiksdoel, address)', osm: `OpenStreetMap via ${osmVia}, fetched ${osm[0]?.fetchedAt ?? 'n/a'} (ODbL)`}, pands: uses}, null, 1) + '\n');
  for (const u of uses) console.log(`  ${u.pandId.slice(-6)} ${u.addresses.join(', ')} | ground: ${u.groundUnits.map(g => g.use).join('+') || '-'} | osm: ${u.osm.map(b => `${b.tags.name ?? '?'} (${b.tags.shop ?? b.tags.amenity ?? b.tags.craft ?? b.tags.office ?? ''})`).join('; ') || '-'}`);
  t = lap('usesS', tUses);
  if (o.strip === false) { timings.totalS = round((performance.now() - t0) / 1000, 1); console.log(JSON.stringify({face: o.face, timings, osm: osmVia})); return {found, timings}; }
  // Occluders for the sight test: every pand already fetched for the area (the face's own members included).
  const plan = await stripFace(o, found.pands, uses, footprintsOf(items));
  lap('stripS', t);
  timings.totalS = round((performance.now() - t0) / 1000, 1);
  console.log(JSON.stringify({face: o.face, timings, osm: osmVia, strip: plan.size, date: plan.date, coverage: plan.coverage, ...(plan.hold ? {held: 'strip', why: plan.hold} : {})}));
  return {found, timings};
}

/** The face's members in street order from its tracked records (discovery.json, pands/<id>/facts.json). */
function trackedPands(face: string): {pandId: string; facts: any}[] {
  const dir = path.join(FACES, face), disc = JSON.parse(fsSync.readFileSync(path.join(dir, 'discovery.json'), 'utf8'));
  return disc.members.map((pandId: string) => ({pandId, facts: JSON.parse(fsSync.readFileSync(path.join(dir, 'pands', pandId, 'facts.json'), 'utf8'))}));
}

/** 3DBAG outlines around the face's fronts (+ margin: panoramas stand up to 30 m off a span midpoint). */
async function footprintsAround(pands: {facts: any}[], marginM = 45): Promise<Footprint[]> {
  const pts: RD[] = pands.flatMap(p => p.facts.fronts[0].endpointsRD);
  return footprintsOf(await threeDBagBbox([Math.min(...pts.map(p => p[0])) - marginM, Math.min(...pts.map(p => p[1])) - marginM], [Math.max(...pts.map(p => p[0])) + marginM, Math.max(...pts.map(p => p[1])) + marginM]));
}

/**
 * Re-strip a face from its tracked records only (discovery, facts and uses stay as committed; the recorded capture day
 * unless --date): the sight test applied
 * to an existing face. `audit`: plan only, print the recorded panoramas the test now rejects, write nothing.
 */
export async function restrip(o: {face: string; date?: string; spanDates?: Record<string, string>; ppm?: number; cameraHeight?: number; audit?: boolean}) {
  const dir = path.join(FACES, o.face), pands = trackedPands(o.face);
  const old = JSON.parse(fsSync.readFileSync(path.join(dir, 'strip.json'), 'utf8'));
  const uses = fsSync.existsSync(path.join(dir, 'uses.json')) ? JSON.parse(fsSync.readFileSync(path.join(dir, 'uses.json'), 'utf8')).pands : [];
  const footprints = await footprintsAround(pands);
  return stripFace({face: o.face, date: o.date ?? old.date, spanDates: o.spanDates, ppm: o.ppm ?? old.pixelsPerMetre, cameraHeight: o.cameraHeight ?? old.cameraHeightM}, pands, uses, footprints, o.audit ? old : undefined);
}

/**
 * Plan and render ONE rectified strip of the face (strip.json, staging strip.jpg and strip-labelled.png). With `audit`
 * (the recorded strip.json), only plans and returns, per span, which recorded panoramas the sight test rejects.
 */
async function stripFace(o: {face: string; date?: string; spanDates?: Record<string, string>; ppm?: number; cameraHeight?: number}, pands: {pandId: string; facts: any}[], uses: {pandId: string; addresses: string[]}[], footprints: Footprint[], audit?: any) {
  const dir = path.join(FACES, o.face);
  // Facade strip in the chunk frame: x along the face (left→right from the street), one ground line.
  const found = {pands};
  const frame = chunkFrame(found.pands.map(p => ({id: p.pandId, intent: {} as any, facts: p.facts})));
  const xOf = (q: number[]) => (q[0] - frame.midRD[0]) * frame.uRD[0] + (q[1] - frame.midRD[1]) * frame.uRD[1];
  const spans: FrontSpan[] = found.pands.map(p => ({pandId: p.pandId, a: p.facts.fronts[0].endpointsRD[0], b: p.facts.fronts[0].endpointsRD[1], normal: p.facts.fronts[0].outwardNormalRD}));
  const groundNAP = [...found.pands.map(p => p.facts.heights.groundNAP)].sort((a, b) => a - b)[found.pands.length >> 1];
  const topM = Math.max(...found.pands.map(p => p.facts.heights.roofMaxM)) + 2;
  const ppm = o.ppm ?? 40;
  const midAll: RD = [frame.midRD[0], frame.midRD[1]];
  const raw = await listPanos({x: midAll[0], y: midAll[1]}, Math.max(45, (Math.max(...spans.map(s => xOf(s.b))) - Math.min(...spans.map(s => xOf(s.a)))) / 2 + 30));
  const listed: PanoRecord[] = raw.map((p: any) => ({panoId: p.pano_id, timestamp: p.timestamp, rd: toRD([p.geometry.coordinates[0], p.geometry.coordinates[1]]), record: p}));
  // Capture days whose images are not published (2023-04-03/11/17 in the centre: the API lists them, the image host
  // answers 404) would otherwise win the date ranking and leave a strip of placeholder grey with coverage 1.
  const unpublished = await unpublishedDays(listed);
  if (unpublished.length) console.log(`  panorama days listed but not published (image 404), skipped: ${unpublished.join(', ')}`);
  const panos = withoutDays(listed, unpublished);
  const plan = planStrip(spans, panos, {date: o.date, spanDates: o.spanDates, footprints});
  const hold = stripHold(plan.sight);
  if (audit) {
    const rd = new Map(panos.map(p => [p.panoId, p.rd]));
    const recorded = (audit.spans as any[]).map((sp, i) => ({pandId: sp.pandId, panos: (sp.panoramas as any[]).map(p => { const c = rd.get(p.panoId); const r = c ? sightClear(c, spans[i], footprints) : null; return {panoId: p.panoId, date: p.timestamp?.slice(0, 10) ?? sp.date, clear: r?.clear ?? null, rays: r?.rays ?? null, ok: r?.ok ?? null}; })}));
    return {date: plan.date, coverage: plan.coverage, size: '', hold, sight: plan.sight, recorded, planned: plan.spans};
  }
  const x0 = Math.min(...spans.map(s => xOf(s.a))), x1 = Math.max(...spans.map(s => xOf(s.b)));
  const W = Math.round((x1 - x0) * ppm), H = Math.round(topM * ppm);
  const canvas = new Uint8ClampedArray(W * H * 4);
  for (let i = 0; i < W * H; i++) { canvas[i * 4] = canvas[i * 4 + 1] = canvas[i * 4 + 2] = 128; canvas[i * 4 + 3] = 255; }
  const byId = new Map(panos.map(p => [p.panoId, p]));
  const spanRecords = [];
  for (const [i, sp] of plan.spans.entries()) {
    const s = spans[i], crops: Uint8ClampedArray[] = [];
    let dims = {width: 0, height: 0}, missing: number[] = [];
    for (const choice of sp.panos) {
      const rec = byId.get(choice.panoId)!.record as any;
      const pano = await loadPano({panoId: choice.panoId, record: rec} as any);
      if (!pano) continue;
      const lens = lensFor(rec, groundNAP);
      if (!lens) continue;
      // --camera-height: the published panorama heights drift by year (Boterdiepstraat: 2020-01-07 1.35 m over the
      // ground, 2023-01-03 3.44 m, 2022-03-24 2.11 m against a ~2.4 m mast), which shifts the whole strip up or down by
      // about the error; a fixed mast height over the face's ground keeps the strip on the 3DBAG eaves.
      if (o.cameraHeight !== undefined) lens.pose.z = groundNAP + o.cameraHeight;
      const out = rectifyFacade(pano.img, {...lens.pose, headingDeg: 0, pitchDeg: 0, rollDeg: 0}, {start: {x: s.a[0], y: s.a[1]}, end: {x: s.b[0], y: s.b[1]}, baseZ: groundNAP, topZ: groundNAP + topM}, {pixelsPerMetre: ppm, camera: AMSTERDAM_WORLD_ALIGNED, maxPixels: 4_000_000});
      dims = {width: out.width, height: out.height}; crops.push(out.data); missing.push(round(out.missingFraction));
    }
    const left = Math.round((xOf(s.a) - x0) * ppm), widthPx = Math.round((xOf(s.b) - xOf(s.a)) * ppm);
    if (crops.length) {
      const fused = medianFuse(crops, dims.width, dims.height);
      // Resample the span crop onto its pixel span of the strip (chord vs frame projection differ by mm).
      const scaled = await sharp(Buffer.from(fused), {raw: {width: dims.width, height: dims.height, channels: 4}}).resize(widthPx, H, {fit: 'fill'}).raw().toBuffer();
      for (let y = 0; y < H; y++) for (let x = 0; x < widthPx; x++) {
        const si = (y * widthPx + x) * 4, di = (y * W + left + x) * 4;
        if (left + x < 0 || left + x >= W || scaled[si + 3] < 128) continue;
        canvas[di] = scaled[si]; canvas[di + 1] = scaled[si + 1]; canvas[di + 2] = scaled[si + 2];
      }
    }
    spanRecords.push({pandId: s.pandId, x0M: round(xOf(s.a)), x1M: round(xOf(s.b)), px: [left, left + widthPx], date: sp.date, fallbackDate: sp.fallback, panoramas: sp.panos.map((p, k) => ({...p, missingFraction: missing[k] ?? null}))});
    console.log(`  strip ${s.pandId.slice(-6)}: ${sp.panos.length} panoramas ${sp.date}${sp.fallback ? ' (fallback date)' : ''} obl ${sp.panos.map(p => p.obliquityDeg).join('/')}`);
  }
  const stage = path.join(STAGING, o.face);
  await fs.mkdir(stage, {recursive: true});
  await sharp(Buffer.from(canvas), {raw: {width: W, height: H, channels: 4}}).removeAlpha().jpeg({quality: 88}).toFile(path.join(stage, 'strip.jpg'));
  const strip = {face: o.face, image: path.join(stage, 'strip.jpg'), pixelsPerMetre: ppm, width: W, height: H, groundNAP: round(groundNAP, 3), heightM: round(topM), frame: {midRD: frame.midRD, uRD: frame.uRD, nRD: frame.nRD}, x0M: round(x0), x1M: round(x1),
    date: plan.date, ...(o.cameraHeight !== undefined ? {cameraHeightM: o.cameraHeight} : {}), coverage: round(plan.coverage), spans: spanRecords, candidatesByDate: plan.candidatesByDate,
    ...(plan.sight ? {sight: {...plan.sight, blocked: Object.fromEntries(plan.sight.blocked.filter(b => b.panos.length).map(b => [b.pandId, b.panos.map(p => `${p.panoId} ${p.timestamp.slice(0, 10)} ${p.clear}/${p.rays}`)]))}, ...(hold ? {held: {status: 'held:strip', why: hold}} : {})} : {}),
    description: 'Rectified orthographic elevation of the whole face on the frontage planes: x = chunk-frame metres along the face (left→right seen from the street) from x0M, y = metres above the shared ground (groundNAP) from the bottom; grey = no panorama data. Per-pand spans list the panoramas median-fused for that frontage.',
    attribution: 'Gemeente Amsterdam, Panoramabeelden (CC BY 4.0; faces and number plates blurred by the publisher)'};
  await fs.writeFile(path.join(dir, 'strip.json'), JSON.stringify(strip, null, 1) + '\n');
  await labelledStrip(strip, path.join(stage, 'strip-labelled.png'), uses);
  if (hold) console.log(`  held:strip ${hold}`);
  return {date: plan.date, coverage: plan.coverage, size: `${W}x${H}`, hold, sight: plan.sight, recorded: null, planned: plan.spans};
}

/** The strip with pand boundaries, short ids, BAG addresses and a metre scale: what the intent author reads. */
export async function labelledStrip(strip: any, out: string, uses: {pandId: string; addresses: string[]}[]) {
  const img = await sharp(strip.image).toBuffer(), H = strip.height, W = strip.width, ppm = strip.pixelsPerMetre;
  const lines = strip.spans.map((s: any) => `<line x1="${s.px[0]}" y1="0" x2="${s.px[0]}" y2="${H}" stroke="#ff2d55" stroke-width="2"/>`).join('');
  const labels = strip.spans.map((s: any, i: number) => { const u = uses.find(x => x.pandId === s.pandId); return `<rect x="${s.px[0] + 2}" y="${H + 2}" width="${s.px[1] - s.px[0] - 4}" height="44" fill="${i % 2 ? '#2b2f36' : '#3a3f47'}"/><text x="${s.px[0] + 6}" y="${H + 20}" font-family="Helvetica" font-size="15" fill="#fff">${i + 1}. ${s.pandId.slice(-6)}</text><text x="${s.px[0] + 6}" y="${H + 39}" font-family="Helvetica" font-size="12" fill="#ddd">${(u?.addresses ?? []).slice(0, 2).join(', ').replace(/&/g, '&amp;')} · ${s.date}</text>`; }).join('');
  const ticks = Array.from({length: Math.floor(strip.heightM)}, (_, m) => `<line x1="0" y1="${H - m * ppm}" x2="${m % 5 ? 6 : 14}" y2="${H - m * ppm}" stroke="#fff" stroke-width="1"/>`).join('');
  const svg = `<svg width="${W}" height="${H + 48}" xmlns="http://www.w3.org/2000/svg">${lines}${ticks}${labels}</svg>`;
  await sharp({create: {width: W, height: H + 48, channels: 3, background: '#1f2328'}}).composite([{input: img, left: 0, top: 0}, {input: Buffer.from(svg), left: 0, top: 0}]).png().toFile(out);
}

if (process.argv[1]?.endsWith('block-face/intake.ts') && (process.argv.includes('--restrip') || process.argv.includes('--sight-audit'))) {
  // Re-strip (or audit) an existing face from its tracked records: --face=<id> [--date --span-date] [--sight-audit].
  const face = arg('face');
  if (!face) throw Error('Use --face [--restrip|--sight-audit] [--date --span-date]');
  const r = await restrip({face, date: arg('date'), spanDates: arg('span-date') ? Object.fromEntries(arg('span-date')!.split(',').map(x => x.split(':'))) : undefined, audit: process.argv.includes('--sight-audit')});
  console.log(JSON.stringify({face, date: r.date, coverage: r.coverage, seen: r.sight?.seen, unseen: r.sight?.unseen, hold: r.hold, recorded: r.recorded, planned: r.planned.map(p => ({pandId: p.pandId, date: p.date, panos: p.panos.map(x => x.panoId)}))}));
} else if (process.argv[1]?.endsWith('block-face/intake.ts')) {
  const face = arg('face'), street = arg('street'), seed = arg('seed');
  if (!face || !street || !seed) throw Error('Use --face --street --seed [--from --to --date --ppm --no-strip]');
  await intake({face, street, seed: seed.length === 6 ? `0363100012${seed}` : seed, from: arg('from') && (arg('from')!.length === 6 ? `0363100012${arg('from')}` : arg('from')), to: arg('to') && (arg('to')!.length === 6 ? `0363100012${arg('to')}` : arg('to')), date: arg('date'), spanDates: arg('span-date') ? Object.fromEntries(arg('span-date')!.split(',').map(x => x.split(':'))) : undefined, ppm: Number(arg('ppm')) || undefined, strip: !process.argv.includes('--no-strip'), bayOutline: arg('bay-outline')?.split(','), cameraHeight: arg('camera-height') ? Number(arg('camera-height')) : undefined});
}
