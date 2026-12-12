/**
 * Stage the centrum look (lane centrum-generic-20261211, src/canalRecall/centrumLook/generate.ts): the held centrum and
 * belt look records plus a generated front for every other undescribed pre-1915 street-front pand in the ten Centrum
 * wijken. Writes data/buurt-generators/centrum-look/row-front.json (staged; the integrator publishes it as
 * public/data/front-records/centrum-look.json) and report.json beside it. Never publishes.
 *
 *   node --max-old-space-size=8000 --import tsx scripts/centrum-generic/stage.ts [--out dir] [--include id,id…]
 *
 * --include (frames only, never the staged file): draw these pands with the look even though a model covers them, for a
 * "what would the generic path draw here" frame beside the model (node-frame.ts --unhide). Requires --out.
 *
 * Not touched (never in the file): pands a model, chunk, recipe or building type draws (covers.json), a published
 * row-front record, or a published HouseSpec with any field read from a photo (vision-judge, streetlevel-measured,
 * reviewed, author, strip-measured...). A HouseSpec stating only register facts (monument-text) is drawn by the look
 * with the register's gable, wall material and hoist.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { districtRows } from '../../src/canalRecall/buurtGenerator/rows.ts';
import { namedStreets } from '../buurt-generators/generate.ts';
import { WorldCellReader } from '../../src/canalRecall/world/worldCells.ts';
import { cellOf } from '../../src/canalRecall/world/cellGrid.ts';
import { centrumPands, type CentrumWijk } from '../../src/canalRecall/centrumLook/census.ts';
import { applyEvidence, type PhotoRead } from '../../src/canalRecall/centrumLook/evidence.ts';
import { buildPriors, generateCentrumLook, houseSubFronts, splitHouses, roofStoreyFor, SPLIT, HELD_LOOKS, LIMITS, LOOK_REF, type CentrumTarget, type HeldLook, type PriorSample } from '../../src/canalRecall/centrumLook/generate.ts';
import { CENTRUM_LOOK_STAGED_PATH } from '../../src/canalRecall/centrumLook/flag.ts';
import { wallFamilyFor } from '../../src/canalRecall/look/wallFamilies.ts';
import type { RowFrontRecord } from '../../src/canalRecall/houseLine/rowFront.ts';
import type { JudgedFamily } from '../../src/canalRecall/houseSpec/judgedColour.ts';

const args = process.argv.slice(2);
const opt = (n: string, d?: string) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const EX = 'public/data/extracts/amsterdam';
const OUT = opt('out', path.dirname(CENTRUM_LOOK_STAGED_PATH))!;
const INCLUDE = new Set((opt('include', '') ?? '').split(',').filter(Boolean).map(s => s.replace(/^NL\.IMBAG\.Pand\./, '')));
if (INCLUDE.size && !args.includes('--out')) throw Error('--include writes a frames-only file: give --out');
const norm = (s: string) => String(s).replace(/^NL\.IMBAG\.Pand\./, '');
const readJson = (p: string) => JSON.parse(fs.readFileSync(p, 'utf8'));
const gz = (f: string) => JSON.parse((f.endsWith('.gz') ? zlib.gunzipSync(fs.readFileSync(f)) : fs.readFileSync(f)).toString('utf8'));

const { pands, buurtOf } = centrumPands(readJson(`${EX}/coverage-v1/buurten.json`), (x, y) => {
  const f = `${EX}/bag-tiles/14/${x}/${y}.geojson.gz`; return fs.existsSync(f) ? gz(f).features : [];
});
const pandById = new Map(pands.map(p => [norm(p.id), p]));
console.error(`centrum pands ${pands.length}`);

// ---- described: never touched
const described = new Map<string, string>();
const covers = readJson('public/canal-drive/models/covers.json');
for (const [mid, m] of Object.entries<any>(covers.models ?? {})) for (const id of m.p ?? []) described.set(norm(id), `model ${mid}`);
for (const id of covers.buildingTypes ?? []) described.set(norm(id), 'building type');
for (const r of readJson('public/data/front-records/row-front.json').records ?? []) described.set(norm(r.pandId), 'published row-front');
const REGISTER_ONLY = new Set(['monument-text', 'register', 'bag', 'default', '3dbag']);
const register = new Map<string, { gable?: string; wallMaterial?: string; hoist?: boolean }>();
const specDir = `${EX}/house-specs/14`;
for (const x of fs.readdirSync(specDir)) for (const f of fs.readdirSync(path.join(specDir, x))) {
  for (const [id, b] of Object.entries<any>(gz(path.join(specDir, x, f)).buildings ?? {})) {
    const short = norm(id); if (!pandById.has(short)) continue;
    const srcs = Object.values<string>(b.s ?? {});
    const photo = srcs.find(s => !REGISTER_ONLY.has(s));
    if (photo) { described.set(short, `house-spec (${photo})`); continue; }
    register.set(short, { gable: b.d?.fronts?.[0]?.gable, wallMaterial: b.d?.palette?.wallMaterial, hoist: b.d?.fronts?.[0]?.hoist });
  }
}
for (const [id, g] of Object.entries<string>(readJson(`${EX}/monument-gables.json`).buildings ?? {})) {
  const short = norm(id); if (!pandById.has(short) || described.has(short)) continue;
  const r = register.get(short) ?? {}; if (!r.gable) register.set(short, { ...r, gable: g });
}
for (const id of INCLUDE) described.delete(id);
const walls = new Map<string, string>(Object.entries<[string, string]>(readJson('src/canalRecall/look/wall-families.json').pands ?? {}).map(([k, v]) => [norm(k), v[0]]));

// ---- the compiled world's bag: shop ground
const fetcher = (async (url: string) => { try { return new Response(fs.readFileSync(url)); } catch { return new Response(null, { status: 404 }); } }) as unknown as typeof fetch;
const reader = new WorldCellReader(EX, fetcher, 400);
// The cell pass is the slow part (minutes under load): --cells <file> reuses an earlier run's (each run writes
// .cache/centrum-generic/cells.json).
const shop = new Set<string>(), roofSlot = new Map<string, string>(), wallIn = new Map<string, [string | null, string | null, string]>();
const cellsCache = opt('cells');
if (cellsCache) {
  const c = readJson(cellsCache) as { v?: number; shop: string[]; roofSlot: Record<string, string>; wall?: Record<string, [string | null, string | null, string]> };
  if (c.v !== 2) throw Error(`${cellsCache}: an old cells cache (no walls): run without --cells`);
  for (const id of c.shop) shop.add(id);
  for (const [k, v] of Object.entries(c.roofSlot)) roofSlot.set(k, v);
  for (const [k, v] of Object.entries(c.wall ?? {})) wallIn.set(k, v);
} else for (const k of new Set(pands.map(p => cellOf(p.ring[0][0], p.ring[0][1]).join('_')))) {
  let cell; try { cell = await reader.cell(k); } catch { continue; }
  for (const b of cell.buildings) {
    const s = (b.styled ?? b.attr) as Record<string, unknown>, id = norm(b.id);
    if (!pandById.has(id)) continue;
    if (s.shopKind && !s.shopQuiet) shop.add(id);
    if (typeof s.roofSlot === 'string') roofSlot.set(id, s.roofSlot);
    // What the default path's wall reads (threeBuildingFeatures wallRunOf, bayLook wallFamilyFor): run seed, run hex, style.
    if (typeof s.facadeStyle === 'string') wallIn.set(id, [typeof s.wallRun === 'string' ? s.wallRun : null, typeof s.wallRunHex === 'string' ? s.wallRunHex : null, s.facadeStyle]);
  }
}

// ---- the wall the default path draws for each pand (look/wallFamilies.ts wallFamilyFor, read only)
const defaultWall = new Map<string, NonNullable<CentrumTarget['defaultWall']>>();
for (const p of pands) {
  const id = norm(p.id), w = wallIn.get(id);
  if (!w) continue;
  const n = p.ring.length, at: [number, number] = [p.ring.reduce((s, c) => s + c[0], 0) / n, p.ring.reduce((s, c) => s + c[1], 0) / n];
  const d = wallFamilyFor(p.id, id, p.year, w[2], at, w[0], w[1]);
  if (d) defaultWall.set(id, { hex: d.hex, family: d.family, painted: d.painted, source: String(d.source) });
}
console.error(`default-path walls: ${defaultWall.size}`);

// ---- street rows (fronts and series)
const rows = districtRows(pands, namedStreets(), { singles: true });
const frontWidth = new Map<string, number>();
const frontDeg = new Map<string, number>();
for (const r of rows.rows) for (const m of r.members) {
  frontWidth.set(norm(m.pand.id), m.front.lengthM);
  const [a, b] = [m.front.aLngLat, m.front.bLngLat];
  if (a && b) frontDeg.set(norm(m.pand.id), (Math.atan2(b[1] - a[1], (b[0] - a[0]) * Math.cos(a[1] * Math.PI / 180)) * 180 / Math.PI + 360) % 180);
}

// ---- held looks and the priors measured on them
const held = new Map<string, { look: HeldLook; rec: RowFrontRecord }>();
const samples: PriorSample[] = [];
for (const look of HELD_LOOKS) for (const rec of readJson(`data/buurt-generators/${look}/row-front.json`).records as RowFrontRecord[]) {
  const id = norm(rec.pandId), p = pandById.get(id);
  const wallFamily = /judged ([a-z-]+)/.exec(String(rec.sources?.wall ?? ''))?.[1] as JudgedFamily | undefined;
  const year = rec.series?.look?.year ?? p?.year ?? null;
  const eaves = rec.eavesM ?? null;
  samples.push({
    look, year, crown: rec.crown.family, gableable: !!p && p.eavesM !== null && p.ridgeM !== null && p.ridgeM - p.eavesM >= LIMITS.gableMinRiseM && p.roofCode !== 1 && p.roofCode !== 2,
    narrow: (rec.spanM ?? 99) < LIMITS.narrowM || (rec.bays ?? 9) <= 3,
    cornice: rec.series?.cornice, corniceDress: rec.series?.corniceDress, glazing: rec.series?.glazing?.kind, whiteFrames: rec.series?.look?.whiteFrames,
    wallFamily, pitchM: eaves && rec.storeys ? eaves / rec.storeys : undefined,
  });
  // Held records after LIMITS.maxYear stay with the depth/row-colour lane's run designs (integrator, round 46).
  if (p && !described.has(id) && (p.year === null || p.year <= LIMITS.maxYear)) {
    // A held record with no roof storey drew a flat lid at its top; under a 3DBAG crown it takes the pitched roof storey
    // (generate.ts roofStoreyFor; a gabled front's roof from the gable's foot to its apex).
    let out = rec;
    // Round 3: a held gable stays unless the photo reads a cornice (centrumLook/evidence.ts, after the generator).
    if (out.series && (out.series.roofStorey?.kind ?? 'none') === 'none' && out.eavesM !== null) {
      const gabled = out.crown.family !== 'cornice' && out.topM !== null && out.topM - out.eavesM! > 0.5;
      const roof = roofStoreyFor(out.eavesM!, gabled ? out.topM : p.ridgeM, roofSlot.get(id));
      if (roof.storey.kind === 'pitched') out = { ...out, series: { ...out.series, roofStorey: roof.storey }, sources: { ...out.sources, roof: `${LOOK_REF}: ${gabled ? `the gable's apex ${out.topM} m over its foot ${out.eavesM} m: the saddle behind it` : roof.why}` } };
    }
    // A held wall that is a draw takes the street's own wall instead (blind A/B round 1). A draw from photo reads (its
    // own or its run's) stays; of the rest only the head counts: a draw's tail cites the measured brick it was drawn from.
    const dw = defaultWall.get(id), ws = String(out.sources?.wall ?? '');
    if (dw && !/photo/.test(ws) && !/measured|reviewed|survey/.test(ws.slice(0, 48))) out = { ...out, wall: { hex: dw.hex, source: 'judged', finish: dw.painted ? 'painted-brick' : 'brick' }, sources: { ...out.sources, wall: `the default path's wall ${dw.hex} (${dw.family}, ${dw.source}; look/wallFamilies.ts wallFamilyFor) over the held draw (${ws.slice(0, 60)})` } };
    held.set(id, { look, rec: out });
  }
}
const priors = buildPriors(samples);
// A held record that is all period default (no photo read: its eaves are a period default, no traced windows or
// sub-fronts) on a wide old pand drew one front with one window grid over several houses (Prins Hendrikkade 176, 27 m,
// David's slab): split it as the look splits its own (generate.ts SPLIT, houseSubFronts), keeping its line and design.
let heldSplit = 0;
for (const [id, h] of held) {
  const p = pandById.get(id)!, rec = h.rec, w = frontWidth.get(id);
  if (!w || rec.subFronts?.length || rec.windows?.length || rec.topM === null || rec.crown.family !== 'cornice') continue;
  if (!/^period-default/.test(String(rec.sources?.eaves ?? '')) || register.get(id)?.gable) continue;
  if (!(w >= SPLIT.minM && w <= SPLIT.maxM && (p.year === null || p.year <= SPLIT.maxYear))) continue;
  const sp = splitHouses(id, w, SPLIT.houseM);
  const subFronts = houseSubFronts(sp.fr, { pandId: id, topM: rec.topM, wallHex: rec.wall?.hex ?? '#7a4a3a', roofed: rec.series?.roofStorey?.kind === 'pitched' });
  const look = rec.series?.look ? { ...rec.series.look, bays: sp.bays } : undefined;
  held.set(id, { look: h.look, rec: { ...rec, subFronts, bays: sp.bays, spanM: +w.toFixed(2), ...(rec.series ? { series: { ...rec.series, ...(look ? { look } : {}), ...(rec.series.door ? { door: { ...rec.series.door, bays: sp.bays, index: Math.min(rec.series.door.index, sp.bays - 1) } } : {}) } } : {}),
    sources: { ...rec.sources, subFronts: `period-default: ${LOOK_REF}: ${subFronts.length} houses (${sp.houseBays.join('+')} bays) on a ${w.toFixed(1)} m pand of all period defaults (BAG merges houses), each its own wall (a tone of the pand's, or one in five painted) and cornice line (HOUSE_DROPS_M)` } } });
  heldSplit++;
}
console.error(`held records split into houses: ${heldSplit}`);

// ---- rows and targets
const targets: CentrumTarget[] = [];
const skipped: Array<{ pandId: string; reason: string }> = [];
for (const r of rows.rows) for (const s of r.series) for (const m of s.members) {
  const id = norm(m.pand.id);
  if (described.has(id) || held.has(id)) continue;
  const p = m.pand, wijk = buurtOf.get(p.id)!.slice(0, 2) as CentrumWijk;
  targets.push({
    pandId: id, wijk, buurt: buurtOf.get(p.id)!, year: p.year, eavesM: p.eavesM, ridgeM: p.ridgeM, heightM: p.heightM ?? null, roofCode: p.roofCode ?? null,
    front: { street: m.front.street, lengthM: m.front.lengthM }, row: r.id, series: s.id,
    ...(register.has(id) ? { register: register.get(id) } : {}), ...(walls.has(id) ? { wallSample: walls.get(id) } : {}), shop: shop.has(id), roofSlot: roofSlot.get(id) ?? null, ...(defaultWall.has(id) ? { defaultWall: defaultWall.get(id) } : {}),
  });
}
for (const u of rows.unplaced) if (!described.has(norm(u.id)) && !held.has(norm(u.id))) skipped.push({ pandId: norm(u.id), reason: u.reason });
const gen = generateCentrumLook(targets, priors);
skipped.push(...gen.skipped);
const drafted = [...[...held.values()].map(h => ({ ...h.rec, pandId: norm(h.rec.pandId) })), ...gen.records].sort((a, b) => (a.pandId < b.pandId ? -1 : 1));

// ---- round 3: the panorama evidence (centrumLook/evidence.ts): the held looks' photo reads, 3DBAG's ridge direction
const reads = new Map<string, PhotoRead>();
for (const look of HELD_LOOKS) for (const [k, v] of Object.entries<PhotoRead>(readJson(`data/buurt-generators/${look}/photo-reads.json`).reads ?? {})) reads.set(norm(k), v);
const ridgeDeg = new Map<string, number>();
for (const x of fs.readdirSync(`${EX}/ridge-axes/14`)) for (const f of fs.readdirSync(`${EX}/ridge-axes/14/${x}`)) {
  if (!(+x >= 8411 && +x <= 8418)) continue;
  for (const [k, v] of Object.entries<number>(gz(`${EX}/ridge-axes/14/${x}/${f}`).ridge ?? {})) if (pandById.has(norm(k))) ridgeDeg.set(norm(k), v);
}
const tally: Record<string, number> = {};
const records: RowFrontRecord[] = [];
for (const r of drafted) {
  const p = pandById.get(r.pandId);
  const { rec, why } = applyEvidence(r, { read: reads.get(r.pandId), register: register.get(r.pandId), ridgeM: p?.ridgeM ?? null, eaves3dM: p?.eavesM ?? null, ridgeDeg: ridgeDeg.get(r.pandId) ?? null, frontDeg: frontDeg.get(r.pandId) ?? null, frontM: frontWidth.get(r.pandId), roofSlot: roofSlot.get(r.pandId) ?? null });
  for (const w of why) { const k = w.startsWith('wall') ? 'wall from read' : w; tally[k] = (tally[k] ?? 0) + 1; }
  if (rec) records.push(rec); else skipped.push({ pandId: r.pandId, reason: why[0] });
}
console.error(`evidence: reads ${reads.size}, ridges ${ridgeDeg.size}; ${JSON.stringify(tally)}`);

fs.mkdirSync(OUT, { recursive: true });
if (!cellsCache) fs.mkdirSync('.cache/centrum-generic', { recursive: true }), fs.writeFileSync('.cache/centrum-generic/cells.json', JSON.stringify({ v: 2, shop: [...shop].sort(), roofSlot: Object.fromEntries([...roofSlot].sort()), wall: Object.fromEntries([...wallIn].sort()) }));
fs.writeFileSync(path.join(OUT, 'row-front.json'), JSON.stringify({ version: 1, district: 'centrum-look', generatedAt: new Date().toISOString().slice(0, 10), records }));
const byWijk: Record<string, { held: number; generated: number; gabled: number; skipped: number }> = {};
for (const r of records) { const w = (buurtOf.get(`NL.IMBAG.Pand.${r.pandId}`) ?? buurtOf.get(r.pandId) ?? '??').slice(0, 2); const o = byWijk[w] ??= { held: 0, generated: 0, gabled: 0, skipped: 0 }; held.has(r.pandId) ? o.held++ : o.generated++; if (r.crown.family !== 'cornice') o.gabled++; }
for (const s of skipped) { const w = (buurtOf.get(`NL.IMBAG.Pand.${s.pandId}`) ?? '??').slice(0, 2); (byWijk[w] ??= { held: 0, generated: 0, gabled: 0, skipped: 0 }).skipped++; }
const reasons: Record<string, number> = {};
for (const s of skipped) { const k = s.reason.replace(/[\d.]+/g, 'N'); reasons[k] = (reasons[k] ?? 0) + 1; }
const report = {
  generatedAt: new Date().toISOString(), pands: pands.length, described: described.size, held: held.size, generated: gen.records.length, skipped: skipped.length,
  skippedReasons: reasons, byWijk, priors: Object.fromEntries([...priors.entries()].map(([k, p]) => [k, { n: p.n, gableShare: +p.gableShare.toFixed(2), gableN: p.gableN, gables: p.gables, glazing: p.glazing.slice(0, 5), whiteFrames: +p.whiteFrames.toFixed(2), walls: p.walls.slice(0, 8), pitchM: +p.pitchM.toFixed(2) }])),
};
fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(report, null, 1));
console.log(JSON.stringify({ ...report, priors: undefined }, null, 1));
