/**
 * Centrum generic census (lane centrum-generic-20261211): for every BAG pand in the ten Centrum wijken (AA Haarlemmerbuurt …
 * AK Oostelijke Eilanden), the tier that draws it today and, for the generic tier, how the compiled world draws it
 * (the world-v1 cell's styled bag: crown, roof, facade style, height), and whether it is "slabbed":
 *
 *  - gableless: a narrow (front < 8.5 m) pre-1850 house whose 3DBAG crown rises 2 m or more over its eaves (a gable or a
 *    pitched roof end is standing there) and which the generic path draws with no gable front (no monumentGable in
 *    the gable shapes, so the facade ends in a straight top or a roof plane);
 *  - in a slab run: three or more consecutive generic members of one street row (buurtGenerator/rows.ts party-wall rows)
 *    drawn with one facade style, no gable front and drawn tops within SLAB_STEP_M of each other: the row reads as
 *    one front with one window grid;
 *  - flat lid: a pre-1915 pand drawn with no roof (roofShape absent, flat or parapet) under a 3DBAG crown of 1.5 m or more
 *    (Prins Hendrikkade 176, David's slab: roof-facts had no shape, the box ends in a flat lid);
 *  - wide box: an undated or pre-1851 pand with a front of 11 m or more drawn as one front with one window grid
 *    (BAG merges houses: Prins Hendrikkade 176 is one 27 m pand).
 * With `--look`, `after` counts what stays slabbed when the look's records draw their pands.
 * `--from <census.pands.json>` re-aggregates an earlier run's pands (no cell pass), with the current --look.
 *
 * Tiers: model (bespoke, chunk, recipe, GLB, building type, landmark kit: coverage-v1 pand modes plus covers.json),
 * row-front (published house-rows records, public/data/front-records/row-front.json), house-spec (coverage `described`),
 * generic (per-pand dice). Also counted: a staged look record (data/buurt-generators/<district>/row-front.json, held)
 * and the centrum look this lane stages (`--look <row-front.json>`).
 *
 *   node --max-old-space-size=8000 --import tsx scripts/centrum-generic/census.ts [--out census.json] [--look staged.json]
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { districtRows, type GenPand } from '../../src/canalRecall/buurtGenerator/rows.ts';
import { namedStreets } from '../buurt-generators/generate.ts';
import { WorldCellReader } from '../../src/canalRecall/world/worldCells.ts';
import { cellOf } from '../../src/canalRecall/world/cellGrid.ts';
import { CENTRUM_WIJKEN, GABLE_FRONTS, SLAB_STEP_M, centrumPands, isGableless, slabRuns, type CensusPand } from '../../src/canalRecall/centrumLook/census.ts';

const args = process.argv.slice(2);
const opt = (n: string, d?: string) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const EX = 'public/data/extracts/amsterdam';
const OUT = opt('out', '/Users/blackmad/Code/map-recall2-worktrees/_pruned-sheets/centrum-generic-20261211/census.json')!;
const norm = (s: string) => String(s).replace(/^NL\.IMBAG\.Pand\./, '');
const readJson = (p: string) => JSON.parse(fs.readFileSync(p, 'utf8'));

const FROM = opt('from');
const lookFile = opt('look');
const look = new Map<string, any>(lookFile && fs.existsSync(lookFile) ? (readJson(lookFile).records as any[]).map(r => [norm(r.pandId), r]) : []);
let recs: CensusPand[], buurtName: Map<string, string>;
if (FROM) {
  recs = (readJson(FROM) as CensusPand[]).map(r => ({ ...r, look: look.has(r.id) ? (look.get(r.id).crown?.family ?? 'cornice') : null }));
  const prev = readJson(FROM.replace(/\.pands\.json$/, '.json'));
  buurtName = new Map(Object.entries<any>(prev.perBuurt).map(([k, v]) => [k, v.name]));
} else ({ recs, buurtName } = await gather());

async function gather(): Promise<{ recs: CensusPand[]; buurtName: Map<string, string> }> {
// ---- pands per buurt
const buurtFc = readJson(`${EX}/coverage-v1/buurten.json`);
const { pands, buurtOf, buurtName } = centrumPands(buurtFc, (x, y) => {
  const f = `${EX}/bag-tiles/14/${x}/${y}.geojson.gz`;
  return fs.existsSync(f) ? JSON.parse(zlib.gunzipSync(fs.readFileSync(f)).toString('utf8')).features : [];
});
console.error(`centrum pands: ${pands.length}`);

// ---- tiers
const tier = new Map<string, string>();
const MODES = ['bespoke', 'chunk', 'largeRecipe', 'ordinaryGlb', 'buildingType', 'landmarkKit', 'described', 'houseRecipe'];
const tilesSeen = new Set<string>();
for (const p of pands) {
  const [x, y] = tileOf(p.ring[0][0], p.ring[0][1]);
  const k = `${x}/${y}`; if (tilesSeen.has(k)) continue; tilesSeen.add(k);
  const f = `${EX}/coverage-v1/pands/14/${k}.json.gz`; if (!fs.existsSync(f)) continue;
  const j = JSON.parse(zlib.gunzipSync(fs.readFileSync(f)).toString('utf8'));
  for (const [id, code] of Object.entries<number>(j.t)) { const m = MODES[code]; if (m) tier.set(id, m === 'described' ? 'house-spec' : m === 'houseRecipe' ? 'house-spec' : 'model'); }
}
const covers = readJson('public/canal-drive/models/covers.json');
for (const m of Object.values<any>(covers.models ?? {})) for (const id of m.p ?? []) tier.set(norm(id), 'model');
for (const id of covers.buildingTypes ?? []) tier.set(norm(id), 'model');
const rowFrontPub = new Set<string>((readJson('public/data/front-records/row-front.json').records ?? []).map((r: any) => norm(r.pandId)));
const staged = new Map<string, string>();
for (const d of ['belt', 'jordaan', 'nieuwmarkt-lastage', 'de-weteringschans']) for (const r of readJson(`data/buurt-generators/${d}/row-front.json`).records) staged.set(norm(r.pandId), d);

// ---- how the compiled world draws them
const fetcher = (async (url: string) => { try { return new Response(fs.readFileSync(url)); } catch { return new Response(null, { status: 404 }); } }) as unknown as typeof fetch;
const reader = new WorldCellReader(EX, fetcher, 400);
const styled = new Map<string, Record<string, any>>();
const cellKeys = new Set(pands.map(p => cellOf(p.ring[0][0], p.ring[0][1]).join('_')));
for (const k of cellKeys) {
  let cell; try { cell = await reader.cell(k); } catch { continue; }
  for (const b of cell.buildings) styled.set(norm(b.id), (b.styled ?? b.attr) as Record<string, any>);
}

// ---- rows
const rows = districtRows(pands, namedStreets(), { singles: true });
const frontOf = new Map<string, { street: string; lengthM: number; row: string; k: number }>();
for (const r of rows.rows) r.members.forEach((m, k) => frontOf.set(norm(m.pand.id), { street: r.street, lengthM: m.front.lengthM, row: r.id, k }));
const minor = new Set(rows.unplaced.filter(u => u.reason === 'minor').map(u => norm(u.id)));

const recs: CensusPand[] = pands.map(p => {
  const id = norm(p.id), s = styled.get(id) ?? {}, fr = frontOf.get(id);
  const t = tier.get(id) ?? (rowFrontPub.has(id) ? 'row-front' : 'generic');
  return {
    id, buurt: buurtOf.get(p.id)!, tier: minor.has(id) && t === 'generic' ? 'minor' : t, year: p.year, eavesM: p.eavesM, ridgeM: p.ridgeM,
    frontM: fr?.lengthM ?? null, street: fr?.street ?? null, row: fr?.row ?? null, k: fr?.k ?? null,
    drawn: { gable: s.monumentGable ?? null, roof: s.roofShape ?? null, style: s.facadeStyle ?? null, facade: s.facade ?? null, topM: typeof s.height === 'number' ? s.height : null, eavesM: typeof s.roofEavesHeightM === 'number' ? s.roofEavesHeightM : null },
    staged: staged.get(id) ?? null, look: look.has(id) ? (look.get(id).crown?.family ?? 'cornice') : null,
  };
});
return { recs, buurtName };
}
const FLAT_ROOFS = new Set([null, 'flat', 'parapet']);
const flatLid = (r: CensusPand) => (r.year === null || r.year <= 1914) && FLAT_ROOFS.has(r.drawn.roof) && r.eavesM !== null && r.ridgeM !== null && r.ridgeM - r.eavesM >= 1.5;
const wideBox = (r: CensusPand) => (r.year === null || r.year <= 1850) && (r.frontM ?? 0) >= 11 && !GABLE_FRONTS.has(r.drawn.gable ?? '');
const inSlab = slabRuns(recs);
type Count = Record<string, number>;
const inc = (c: Count, k: string, n = 1) => { c[k] = (c[k] ?? 0) + n; };
const perBuurt: Record<string, any> = {};
const G0 = () => ({ gableless: 0, inSlabRun: 0, flatLid: 0, wideBox: 0, slabbed: 0, stagedLook: 0, centrumLook: 0, pre1900: 0, pre1900Slabbed: 0, afterSlabbed: 0 });
const total: any = { pands: 0, tiers: {}, generic: G0() };
for (const r of recs) {
  const b = perBuurt[r.buurt] ??= { name: buurtName.get(r.buurt), wijk: r.buurt.slice(0, 2), pands: 0, tiers: {}, generic: G0() };
  for (const o of [b, total]) {
    o.pands++; inc(o.tiers, r.tier);
    if (r.tier !== 'generic' && r.tier !== 'house-spec') continue;
    const g = o.generic, gl = isGableless(r), sl = inSlab.has(r.id);
    const fl = flatLid(r), wb = wideBox(r), slab = gl || sl || fl || wb;
    if (gl) g.gableless++; if (sl) g.inSlabRun++; if (fl) g.flatLid++; if (wb) g.wideBox++; if (slab) g.slabbed++;
    if (r.staged) g.stagedLook++; if (r.look) g.centrumLook++;
    if (slab && !r.look) g.afterSlabbed++;
    if (r.year !== null && r.year < 1900) { g.pre1900++; if (slab) g.pre1900Slabbed++; }
  }
}
const perWijk: Record<string, any> = {};
for (const [code, b] of Object.entries<any>(perBuurt)) {
  const w = perWijk[b.wijk] ??= { name: CENTRUM_WIJKEN[b.wijk as keyof typeof CENTRUM_WIJKEN], pands: 0, tiers: {}, generic: {} };
  w.pands += b.pands; for (const [k, v] of Object.entries<number>(b.tiers)) inc(w.tiers, k, v); for (const [k, v] of Object.entries<number>(b.generic)) inc(w.generic, k, v);
}
const out = {
  generatedAt: new Date().toISOString(), lane: 'centrum-generic-20261211',
  definitions: {
    tiers: 'model = bespoke/chunk/recipe/GLB/building type/landmark kit (coverage-v1 pand modes + covers.json); row-front = published house-rows record; house-spec = published HouseSpec drawn by the generic mesher; generic = per-pand dice; minor = sheds/annexes (rows.ts MINOR_AREA/EAVES)',
    gableless: `generic or house-spec, BAG year < 1850, front < 8.5 m, 3DBAG ridge - eaves >= 2 m, drawn gable not in ${[...GABLE_FRONTS].join('/')}`,
    inSlabRun: `3+ consecutive generic/house-spec members of one party-wall street row with one facade style, no gable front and drawn tops within ${SLAB_STEP_M} m`,
    flatLid: 'generic or house-spec, built by 1914 (or undated), drawn with no roof (roofShape absent/flat/parapet) under a 3DBAG crown >= 1.5 m',
    wideBox: 'generic or house-spec, built by 1850 (or undated), front >= 11 m, drawn as one front with no gable',
    slabbed: 'gableless, in a slab run, flat lid or wide box', afterSlabbed: 'slabbed and not drawn by the --look records', stagedLook: 'has a held staged centrum/belt look record (data/buurt-generators)', centrumLook: 'drawn by this lane\'s centrum look under ?centrumLook=1',
  },
  total, perWijk, perBuurt,
  samples: { slabRuns: [...new Set(recs.filter(r => inSlab.has(r.id)).map(r => r.row))].slice(0, 40) },
};
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
if (!FROM) fs.writeFileSync(OUT.replace(/\.json$/, '.pands.json'), JSON.stringify(recs.map(r => ({ ...r, slab: inSlab.has(r.id), gableless: isGableless(r) }))));
console.log(JSON.stringify(total, null, 1));
for (const [k, w] of Object.entries<any>(perWijk)) console.log(k, w.name, w.pands, JSON.stringify(w.tiers), JSON.stringify(w.generic));

function tileOf(lng: number, lat: number): [number, number] {
  const r = lat * Math.PI / 180;
  return [Math.floor((lng + 180) / 360 * 2 ** 14), Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * 2 ** 14)];
}
export type { GenPand };
