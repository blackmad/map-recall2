/**
 * Kit retail (lane r25-g): inventory of the shopfronts baked into installed kit houses, and the staged compile that puts
 * the live retail layer into their sign slots and onto their side street faces (src/canalRecall/kitRetail/).
 *
 *   node --import tsx scripts/kit-retail/kit-retail.ts [--out=artifacts/kit-retail/inventory.json]
 *        [--stage=hooft-29-63,...] [--stage-dir=staging/kit-retail] [--after-only] [--dress] [--reads=data/kit-retail/side-face-reads.json | --reads=none]
 *
 * Inventory: every installed block-face chunk (chunks.json) and installed per-house recipe model (catalogue.json) with a
 * baked `shopfront`; how many disagree with shop-templates.json today (name, trade); how many have a side street face
 * where BAG or OSM shows a shop and the model draws wall. `--stage` compiles each face twice (as installed, and with
 * the kit retail input) into <stage-dir>/<face>/{before,after}/chunk.glb plus report.json. Nothing is installed: the
 * integrator installs a staged after-GLB as the chunk's `kitRetail` variant (streetChunks/manifest.ts).
 *
 * Photo reads (lane r25-l, sideFaceReads.ts): when data/kit-retail/side-face-reads.json exists, a side read as 'wall'
 * (conf >= 0.6) is dropped and a 'partial' one clipped to its shop run; the rows then carry `read` on each side and
 * `vetoed` sides, and the summary `sideFaces.reads`. Absent the file (or `--reads=none`) the output is unchanged.
 */
import fs from 'node:fs';
import path from 'node:path';
import {houseIntents, type BlockFaceIntent} from '../../src/canalRecall/blockFace/intent.ts';
import {resolveIntent} from '../../src/canalRecall/buildingRecipe/compile.ts';
import type {BuildingFacts} from '../../src/canalRecall/buildingRecipe/facts.ts';
import type {CanalHouseIntent} from '../../src/canalRecall/buildingRecipe/intent.ts';
import {loadTile, tileKeyAt} from '../../src/canalRecall/galleryPipeline.ts';
import {lngLatToRd, rdToLngLat} from '../../src/canalRecall/rdCoordinates.ts';
import {RETAIL_CHAINS} from '../../src/canalRecall/retailChains.ts';
import {effectiveChainLook} from '../../src/canalRecall/retailChainLook.ts';
import {measuredBoard} from '../../src/canalRecall/retailChainBoards.ts';
import {indieTemplateForTags} from '../../src/canalRecall/retailIndependents.ts';
import {CHAIN_TEMPLATES, templateForTags} from '../../src/canalRecall/retailTemplates.ts';
import {applySideReads, bearingOf, parseSideFaceReads, readFor, type SideFaceRead, type SideFaceReads} from '../../src/canalRecall/kitRetail/sideFaceReads.ts';
import {bakedNameOf, decidePand, liveShopOf, nameChainFromOsm, osmCheckDateOf, segDistance, SIDE_EVIDENCE, sideHasShopGlass, sideShopEvidence, sideShopExtent, sideStreetFaces, fillIntentSlots, hasRetailSlot, kitChainLook, type GlassWall, type KitRetailInput, type KitRetailPand, type P2, type PandGroundUse, type Seg, type ShopTemplateTable, type SlotDecision} from '../../src/canalRecall/kitRetail/kitRetail.ts';

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const BASE = 'public/data/extracts/amsterdam', FACES = 'scripts/block-face/faces', HOUSES = 'scripts/building-recipes/houses';
const readJson = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8'));
const fetchImpl = (async (url: string) => {
  const p = String(url).replace(/^.*?amsterdam\//, `${BASE}/`);
  return fs.existsSync(p) ? new Response(fs.readFileSync(p)) : new Response(null, {status: 404});
}) as typeof fetch;

const table = readJson(`${BASE}/shop-templates.json`) as ShopTemplateTable;
const readsArg = arg('reads') ?? 'data/kit-retail/side-face-reads.json';
const reads: SideFaceReads | null = readsArg !== 'none' && fs.existsSync(readsArg) ? parseSideFaceReads(readJson(readsArg)) : null;
type Vetoed = {lengthM: number; why: string; bearingDeg: number; read: SideFaceRead['v']; conf: number};
const vetoedOf = new Map<string, Vetoed[]>(), clippedCount = {n: 0};
const chainWord = (k: string) => RETAIL_CHAINS[k]?.word;
// The kit dress board (kitChainLook): the chain's measured board where read, else the game's drawn board, in letters that read.
const chainLook = (k: string) => {
  const c = RETAIL_CHAINS[k], e = c ? effectiveChainLook(k) : null;
  return c ? kitChainLook({word: c.word, fascia: e?.board ?? c.fascia, letters: e?.letters ?? c.letters, ...(c.awning ? {awning: c.awning} : {})}, measuredBoard(k)) : undefined;
};
// A nameless chain-template row takes its pand's OSM name (nameChainFromOsm): only chain templates, matched by tags.
const chainTemplateOf = (tags: Record<string, string>) => { const t = templateForTags(tags); return t && (CHAIN_TEMPLATES as readonly string[]).includes(t) ? t : null; };

// Streets (front-door highways, streetFronts.ts FRONT_HIGHWAYS) in RD, bucketed by 100 m.
const FRONT = new Set(['residential', 'living_street', 'pedestrian', 'unclassified', 'tertiary', 'secondary', 'primary', 'tertiary_link', 'secondary_link', 'primary_link', 'cycleway', 'busway']);
const B = 100, key = (x: number, y: number) => `${Math.floor(x / B)},${Math.floor(y / B)}`;
const streetBuckets = new Map<string, Seg[]>();
for (const w of readJson(`${BASE}/streets-routing.json`) as {name?: string; highway?: string; path?: number[][]; paths?: number[][][]}[]) {
  if (w.highway && !FRONT.has(w.highway)) continue;
  for (const p of w.paths ?? (w.path ? [w.path] : [])) for (let i = 1; i < p.length; i++) {
    const a = lngLatToRd(p[i - 1][1], p[i - 1][0]) as P2, b = lngLatToRd(p[i][1], p[i][0]) as P2, s = {a, b, ...(w.name ? {name: w.name} : {})};
    for (const k of new Set([key(a[0], a[1]), key(b[0], b[1]), key((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)])) (streetBuckets.get(k) ?? streetBuckets.set(k, []).get(k)!).push(s);
  }
}
const near = <T>(buckets: Map<string, T[]>, x: number, y: number) => { const out = new Set<T>(); for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (const s of buckets.get(`${Math.floor(x / B) + dx},${Math.floor(y / B) + dy}`) ?? []) out.add(s); return [...out]; };

// Building walls (BAG tiles) in RD, with their pand id, bucketed the same way.
const tilesLoaded = new Set<string>(), wallBuckets = new Map<string, (Seg & {id: string})[]>();
async function ensureTiles(lng: number, lat: number) {
  for (const [dx, dy] of [[0, 0], [-0.002, 0], [0.002, 0], [0, -0.0012], [0, 0.0012]]) {
    const k = tileKeyAt(lng + dx, lat + dy);
    if (tilesLoaded.has(k)) continue;
    tilesLoaded.add(k);
    for (const f of await loadTile(k, BASE, fetchImpl).catch(() => [])) {
      const id = String(f.properties?.id ?? '').replace('NL.IMBAG.Pand.', ''), g = f.geometry as any;
      const polys: number[][][][] = g?.type === 'Polygon' ? [g.coordinates] : g?.type === 'MultiPolygon' ? g.coordinates : [];
      for (const poly of polys) for (const ring of poly) for (let i = 1; i < ring.length; i++) {
        const a = lngLatToRd(ring[i - 1][0], ring[i - 1][1]) as P2, b = lngLatToRd(ring[i][0], ring[i][1]) as P2;
        (wallBuckets.get(key((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)) ?? wallBuckets.set(key((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), []).get(key((a[0] + b[0]) / 2, (a[1] + b[1]) / 2))!).push({a, b, id});
      }
    }
  }
}

const tagsOf = (gf: any): Record<string, string> => {
  const t: Record<string, string> = {};
  for (const part of [gf?.category, gf?.osm?.tags].filter(Boolean).join(';').split(';')) { const [k, ...v] = part.split('='); if (k?.trim() && v.length) t[k.trim()] = v.join('=').trim(); }
  if (gf?.name && !t.name) t.name = gf.name;
  return t;
};

interface Row {
  kind: 'face' | 'recipe'; source: string; pandId: string; address?: string; baked: string | null; bakedTrade: string[]; photoDate: string | null;
  live: {template: string; word?: string; asOf: string | null} | null; decision: SlotDecision; nameDisagrees: boolean; tradeDisagrees: boolean;
  sides: {lengthM: number; streetM: number; why: string; bearingDeg: number; mid: number[]; read?: SideFaceRead['v']}[];
  vetoed?: Vetoed[];
  /** A retail-slot pand: only its photo-read side corners are the kit's. */
  slot?: true;
}

async function pandInput(facts: BuildingFacts, intent: CanalHouseIntent, use: PandGroundUse | undefined, slot = false): Promise<KitRetailPand> {
  const live = nameChainFromOsm(liveShopOf(table, intent.pandId, chainWord, osmCheckDateOf(use)), use, chainTemplateOf);
  const front = facts.fronts[0], c = front.endpointsRD[0], ll = rdToLngLat(c[0], c[1]);
  await ensureTiles(ll[0], ll[1]);
  const obstacles = near(wallBuckets, c[0], c[1]).filter(s => s.id !== intent.pandId);
  const streets = near(streetBuckets, c[0], c[1]);
  const rings = facts.surveyFootprintPolygonsRD.map(p => p[0] as P2[]);
  // Edges the intent already models as a front (a multi-front corner pand) are not blank.
  const chains = facts.fronts.flatMap(f => f.chainRD.slice(1).map((p, i) => ({a: f.chainRD[i] as P2, b: p as P2})));
  const modelled = (s: {a: P2; b: P2}) => chains.some(ch => segDistance([(s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2], ch.a, ch.b) < 0.5);
  // A retail-slot front is a shop too (the live layer draws it).
  const frontIsShop = intent.fronts.some(f => f.shopfront) || hasRetailSlot(intent) || !!live;
  const evidence: PandGroundUse = {...(use ?? {}), osm: [...(use?.osm ?? []), ...(live ? [{lngLat: live.at, tags: {shop: live.template}}] : [])]};
  const frontSeg = {a: front.endpointsRD[0] as P2, b: front.endpointsRD[1] as P2};
  const found = sideStreetFaces(rings, front.outwardNormalRD as P2, obstacles, streets).filter(s => !modelled(s))
    // Lane shopfront-feedback-20261212 (kitRetail.ts SIDE_EVIDENCE): an OSM shop reaches the sides within 6 m of it, a
    // BAG unit 9 m round the corner with the front; a side the panorama read as shop or partial keeps the old reach
    // (the read bounds it below, applySideReads).
    // A retail-slot pand's side is evidenced by its photo read alone (`photo-read-side`): OSM and BAG place the shop at
    // its front door, so Jan Pieter Heijestraat 119D's pub, whose glass wraps into the Kanaalstraat, had no evidence.
    // `--slot-corners=candidates` lists every slot side, read or not, for side-face-photos.ts.
    .map(s => { const r = readFor(reads, intent.pandId, bearingOf(s.n)), seen = r?.v === 'shop' || r?.v === 'partial'; return {...s, seen, why: sideShopEvidence(s, frontSeg, front.street, evidence, frontIsShop, p => lngLatToRd(p[0], p[1]) as P2, seen ? null : SIDE_EVIDENCE) ?? (slot && (seen || slotCorners === 'candidates') ? 'photo-read-side' as const : null)}; })
    .filter((s): s is typeof s & {why: NonNullable<typeof s.why>} => !!s.why)
    .flatMap(({seen, ...s}) => { const c = seen || s.why === 'photo-read-side' ? s : sideShopExtent(s, frontSeg, s.why); return c ? [c] : []; });
  const {kept: sides, vetoed, clipped} = applySideReads(intent.pandId, found, frontSeg, reads);
  if (vetoed.length) vetoedOf.set(intent.pandId, vetoed.map(s => ({lengthM: s.lengthM, why: s.why, bearingDeg: bearingOf(s.n), read: s.read.v, conf: s.read.conf})));
  clippedCount.n += clipped.length;
  return {live, sides};
}


function rowFor(kind: Row['kind'], source: string, intent: CanalHouseIntent, gf: any, input: KitRetailPand): Row | null {
  const sf = intent.fronts.find(f => f.shopfront)?.shopfront;
  const vetoed = vetoedOf.get(intent.pandId);
  if (!sf && !input.sides.length && !vetoed) return null;
  const {decision} = decidePand(intent.fronts, input.live, gf?.photoDate, gf?.agreement === 'conflict' ? gf?.osm?.name : undefined);
  const tags = tagsOf(gf), bakedTrade = [templateForTags(tags), indieTemplateForTags(tags)].filter((t): t is NonNullable<typeof t> => !!t) as string[];
  const live = input.live;
  return {kind, source, pandId: intent.pandId, address: intent.address, baked: bakedNameOf(sf) ?? null, bakedTrade, photoDate: decision.photoDate ?? gf?.photoDate ?? null,
    live: live ? {template: live.template, ...(live.word ? {word: live.word} : {}), asOf: live.asOf} : null, decision,
    nameDisagrees: !!sf && !!live?.word && !!bakedNameOf(sf) && decision.why !== 'agree',
    tradeDisagrees: !!sf && !!live && bakedTrade.length > 0 && !bakedTrade.includes(live.template),
    sides: input.sides.map(s => ({lengthM: s.lengthM, streetM: s.streetM, why: s.why, bearingDeg: Math.round((Math.atan2(s.n[0], s.n[1]) * 180 / Math.PI + 360) % 360), mid: rdToLngLat((s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2).map(v => +v.toFixed(6)),
      ...(reads && readFor(reads, intent.pandId, bearingOf(s.n)) ? {read: readFor(reads, intent.pandId, bearingOf(s.n))!.v} : {})})),
    ...(vetoed ? {vetoed} : {})};
}

const manifest = readJson('public/canal-drive/ordinary-buildings-data/chunks.json') as {chunks: {id: string; name: string; suppress: string[]}[]};
const rows: Row[] = [], faceInputs = new Map<string, KitRetailInput>(), faceIntents = new Map<string, CanalHouseIntent[]>();
// Lane shop-tenant-data-20261211: blank kit boards take the read or live name (kitRetail.ts letterBlank); `--no-letter-blank` stages without.
const letterBlank = !process.argv.includes('--no-letter-blank');
let faceHouses = 0, faceCount = 0, slotPands = 0;
const slotCorners: 'read' | 'candidates' | 'off' = arg('slot-corners') === 'candidates' ? 'candidates' : arg('slot-corners') === '0' ? 'off' : 'read';
let slotCornerPands = 0;
for (const c of manifest.chunks) {
  const id = c.name.replace(/^face-/, ''), dir = path.join(FACES, id);
  if (!fs.existsSync(path.join(dir, 'intent.json'))) continue;
  faceCount++;
  const face = readJson(path.join(dir, 'intent.json')) as BlockFaceIntent;
  const uses = fs.existsSync(path.join(dir, 'uses.json')) ? readJson(path.join(dir, 'uses.json')) : null;
  let intents: CanalHouseIntent[];
  try { intents = houseIntents(face); } catch (e) { console.warn(`${id}: ${(e as Error).message}`); continue; }
  const pands = new Map<string, KitRetailPand>();
  const glassFile = path.join(dir, 'wall-windows.json'), glassWalls: GlassWall[] = fs.existsSync(glassFile) ? readJson(glassFile).walls ?? [] : [];
  for (const [i, intent] of intents.entries()) {
    faceHouses++;
    const f = path.join(dir, 'pands', intent.pandId, 'facts.json');
    if (!fs.existsSync(f)) continue;
    const use = uses?.pands?.find((p: any) => p.pandId === intent.pandId) as PandGroundUse | undefined;
    // A retail-slot pand (buildingRecipe/retailSlot.ts) is the live retail-bay layer's: no kit row, sign or dress. Its
    // side street face takes a kit corner shop only where a street photo read that side as shop or partial (note
    // 1965242d, Jan Pieter Heijestraat 119D: "let retail wrap around corners"); `--slot-corners=candidates` lists every
    // evidenced side, read or not, for side-face-photos.ts; `--slot-corners=0` leaves slot pands out as before.
    if (hasRetailSlot(intent)) {
      slotPands++;
      if (slotCorners === 'off') continue;
      const input = await pandInput(readJson(f), intent, use, true);
      // A side the windowless-walls lane already glazed from a photo (wall-windows.json "shop" rows) keeps that glass.
      if (slotCorners === 'read') input.sides = input.sides.filter(s => { const r = readFor(reads, intent.pandId, bearingOf(s.n)); return (r?.v === 'shop' || r?.v === 'partial') && !sideHasShopGlass(s, glassWalls, p => lngLatToRd(p[0], p[1]) as P2); });
      if (!input.sides.length) continue;
      slotCornerPands++;
      pands.set(intent.pandId, {...input, slotSides: true});
      const row = rowFor('face', id, intent, face.houses[i].groundFloor, input);
      if (row) rows.push({...row, slot: true});
      continue;
    }
    const input = await pandInput(readJson(f), intent, use);
    pands.set(intent.pandId, input);
    const row = rowFor('face', id, intent, face.houses[i].groundFloor, input);
    if (row) rows.push(row);
  }
  faceInputs.set(id, {pands, ...(letterBlank ? {letterBlank} : {})});
  faceIntents.set(id, intents);
}

// Installed per-house recipe models (catalogue.json) with an intent under scripts/building-recipes/houses.
const catalogue = new Set((readJson('public/canal-drive/ordinary-buildings-data/catalogue.json').models as {buildingId?: string}[]).map(m => m.buildingId?.replace('NL.IMBAG.Pand.', '')));
const chunked = new Set(manifest.chunks.flatMap(c => c.suppress.map(s => s.replace('NL.IMBAG.Pand.', ''))));
const loadHouse = (id: string) => readJson(path.join(HOUSES, id, 'intent.json'));
let recipeHouses = 0;
for (const id of fs.readdirSync(HOUSES)) {
  const f = path.join(HOUSES, id, 'intent.json'), factsFile = path.join(HOUSES, id, 'facts.json');
  if (!fs.existsSync(f) || !fs.existsSync(factsFile)) continue;
  let intent: any;
  try { intent = resolveIntent(loadHouse(id), loadHouse); } catch { continue; }
  if (intent.kind === 'large' || !catalogue.has(intent.pandId) || chunked.has(intent.pandId)) continue;
  recipeHouses++;
  if (hasRetailSlot(intent)) { slotPands++; continue; }
  const input = await pandInput(readJson(factsFile), intent, undefined);
  const row = rowFor('recipe', id, intent, null, input);
  if (row) rows.push(row);
}

const baked = rows.filter(r => r.baked !== null || r.decision.why !== 'no-shopfront');
const withShop = rows.filter(r => r.decision.why !== 'no-shopfront');
const summary = {
  installed: {faces: faceCount, faceHouses, recipeHouses, retailSlotPandsSkipped: slotPands - slotCornerPands, retailSlotPandsWithCorners: slotCornerPands},
  bakedShopfronts: {total: withShop.length, faces: withShop.filter(r => r.kind === 'face').length, recipes: withShop.filter(r => r.kind === 'recipe').length, named: withShop.filter(r => r.baked).length},
  liveDecision: Object.fromEntries([...new Set(withShop.map(r => r.decision.why))].map(w => [w, withShop.filter(r => r.decision.why === w).length])),
  disagree: {name: withShop.filter(r => r.nameDisagrees).length, nameLiveWins: withShop.filter(r => r.decision.use === 'live').length, trade: withShop.filter(r => r.tradeDisagrees).length, nameOrTrade: withShop.filter(r => r.nameDisagrees || r.tradeDisagrees).length},
  sideFaces: {pands: rows.filter(r => r.sides.length).length, faces: rows.reduce((s, r) => s + r.sides.length, 0),
    byWhy: Object.fromEntries(['osm-shop-on-side', 'bag-shop-on-side-street', 'bag-shop-corner', 'photo-read-side'].map(w => [w, rows.flatMap(r => r.sides).filter(s => s.why === w).length])),
    ...(reads ? {reads: {vetoed: rows.reduce((s, r) => s + (r.vetoed?.length ?? 0), 0), clipped: clippedCount.n, unread: rows.flatMap(r => r.sides).filter(s => !s.read).length}} : {})},
};
void baked;
// Blank boards lettered (kitRetail.ts letterBlankSlot): shopfronts with no sign after the plain fill that the letterBlank fill letters.
{
  let before = 0, after = 0, own = 0, faces = 0;
  for (const [id, intents] of faceIntents) {
    const input = faceInputs.get(id)!;
    const base = fillIntentSlots(intents, () => null, {...input, letterBlank: false}).intents, out = fillIntentSlots(intents, () => null, {...input, letterBlank: true}).intents;
    let hit = false;
    base.forEach((it, i) => it.fronts.forEach((f, k) => {
      if (!f.shopfront || f.shopfront.sign) return;
      before++;
      if (out[i].fronts[k].shopfront?.sign) { after++; hit = true; if (f.shopfront.name) own++; }
    }));
    if (hit) faces++;
  }
  (summary as Record<string, unknown>).blankBoards = {unlettered: before, lettered: after, byOwnReadName: own, byLiveName: after - own, faces, on: letterBlank};
  console.log(`blank kit boards: ${before} shopfronts with no sign; ${after} lettered (${own} with the strip's own read name, ${after - own} with the live name) on ${faces} faces`);
}
const out = arg('out') ?? 'artifacts/kit-retail/inventory.json';
fs.mkdirSync(path.dirname(out), {recursive: true});
fs.writeFileSync(out, JSON.stringify({generatedFrom: {shopTemplates: table.source}, summary, rows}, null, 1) + '\n');
console.log(JSON.stringify(summary, null, 1));
console.log(`rows -> ${out}`);

const stage = arg('stage');
if (stage) {
  const {compileFace} = await import('../block-face/compile.ts');
  const dirOut = arg('stage-dir') ?? 'staging/kit-retail';
  for (const id of stage.split(',')) {
    const input = faceInputs.get(id);
    if (!input) { console.warn(`${id}: not an installed face`); continue; }
    // `--after-only`: skip the as-installed compile (the variant gate and audits read only the after GLB).
    const before = process.argv.includes('--after-only') ? null : await compileFace(id, {outDir: path.join(dirOut, id, 'before')});
    // `--dress`: the tenant dress (kitRetail.ts dressShopSlot): chain rows letter the kit's sign in the chain's colours.
    const after = await compileFace(id, {outDir: path.join(dirOut, id, 'after'), kitRetail: process.argv.includes('--dress') ? {...input, dress: chainLook} : input});
    const kr = (after.report as any).kitRetail;
    console.log(`${id}: tris ${before?.report.triangles.chunk ?? '-'} -> ${after.report.triangles.chunk}, primitives ${before?.report.primitives.chunk ?? '-'} -> ${after.report.primitives.chunk}; audit ${after.report.passed ? 'pass' : 'FAIL'}; live names ${Object.values(kr.decisions).filter((d: any) => d.use === 'live').length}; corner shops ${kr.corners.filter((c: any) => !c.skipped).length} (skipped ${kr.corners.filter((c: any) => c.skipped).map((c: any) => `${c.pandId.slice(-6)}:${c.skipped}`).join(' ') || 'none'})`);
  }
}
