/**
 * Stoop evidence census over the canal belt (lane canal-stoops, 2026-12-12): every BAG pand whose centre lies in the
 * Grachtengordel-West and -Zuid buurten (coverage-v1/buurten.json wijk), and what says it has a stoop:
 *   - the HouseSpec view (published extract, or HOUSE_SPECS_DIR) by the stoop's source (monument-text = register
 *     `stoep`, streetlevel-measured = a block face or hand read, reviewed/author, vision-judge = a panorama read);
 *   - the register's raw description words (stoopEvidence.ts registerStoopWords: stoep, stoephek, bordes, stoeptrap,
 *     souterrain/bel-etage) by the RCE record's own BAG pand ids;
 *   - a house-row series that draws a stoop (rowDress.stoop) or a raised entrance recipe;
 *   - which pands an installed model draws (the generic path's stoop never reaches them).
 *
 *   node --import tsx scripts/kit-stoep/census.ts [--json out.json]
 */
import '../world/useBrowserMath.ts';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { PreviewSession, coverOf } from '../house-preview/preview.ts';
import { asPolygons } from '../../src/canalRecall/threeBuildingFeatures.ts';
import { registerStoopWords, STATING_WORDS, type StoopWord } from '../../src/canalRecall/stoopEvidence.ts';

const argv = process.argv.slice(2), jsonOut = argv.includes('--json') ? argv[argv.indexOf('--json') + 1] : '';
const EXTRACT = 'public/data/extracts/amsterdam';
const BELT_WIJKEN = new Set(['Grachtengordel-West', 'Grachtengordel-Zuid']);
type Ring = number[][];
const inside = ([x, y]: number[], ring: Ring) => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) if ((ring[i][1] > y) !== (ring[j][1] > y) && x < ((ring[j][0] - ring[i][0]) * (y - ring[i][1])) / (ring[j][1] - ring[i][1]) + ring[i][0]) c = !c; return c; };
const buurten = (JSON.parse(fs.readFileSync(`${EXTRACT}/coverage-v1/buurten.json`, 'utf8')).features as { properties: { code: string; wijk: string }; geometry: { type: string; coordinates: unknown } }[])
  .filter(b => BELT_WIJKEN.has(b.properties.wijk));
const polys = (g: { type: string; coordinates: unknown }) => (g.type === 'Polygon' ? [g.coordinates as Ring[]] : g.coordinates as Ring[][]);
const buurtAt = (p: number[]) => buurten.find(b => polys(b.geometry).some(poly => inside(p, poly[0])))?.properties.code;
const tileOf = (lng: number, lat: number) => { const n = 2 ** 14, r = lat * Math.PI / 180; return `${Math.floor(((lng + 180) / 360) * n)}/${Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n)}`; };
const tiles = new Set<string>();
for (const b of buurten) for (const poly of polys(b.geometry)) for (const [lng, lat] of poly[0]) tiles.add(tileOf(lng, lat));

const register = JSON.parse(zlib.gunzipSync(fs.readFileSync('scripts/data/amsterdam-monument-register/records.json.gz')).toString('utf8'));
const words = new Map<string, StoopWord[]>();
for (const r of register.rce) { const w = registerStoopWords(r.descriptions.map((d: { text: string }) => d.text).join(' ')); for (const id of r.bagPandIds ?? []) words.set(id, [...new Set([...(words.get(id) ?? []), ...w])]); }

const session = new PreviewSession('photo');
const rows: { pand: string; buurt: string; spec: string | null; read: string | null; register: StoopWord[]; row: boolean; installed: string | null }[] = [];
const seen = new Set<string>();
for (const t of [...tiles].sort()) for (const r of await session.rows(t)) {
  const f = r.styled, p = f?.properties as Record<string, unknown> | undefined;
  const id = String(p?.id ?? '');
  if (!f?.geometry || !id.startsWith('NL.IMBAG.Pand.') || seen.has(id)) continue;
  const ring = asPolygons(f.geometry)[0]?.[0] as number[][] | undefined;
  if (!ring?.length) continue;
  const c = [ring.reduce((s, q) => s + q[0], 0) / ring.length, ring.reduce((s, q) => s + q[1], 0) / ring.length];
  const buurt = buurtAt(c);
  if (!buurt) continue;
  seen.add(id);
  const hs = (r.raw.properties.houseSpec ?? p!.houseSpec) as { stoop?: unknown; stoopRead?: unknown; src?: Record<string, string> } | undefined;
  const bare = id.slice('NL.IMBAG.Pand.'.length), cover = coverOf(bare);
  const dress = p!.rowDress as { stoop?: unknown } | undefined;
  rows.push({ pand: bare, buurt, spec: hs?.stoop ? hs.src?.stoop ?? '?' : null, read: hs?.stoopRead === undefined ? null : hs.stoopRead === false ? 'no' : 'yes', register: words.get(bare) ?? [], row: !!dress?.stoop, installed: cover ? cover.kind : null });
}

const count = (pred: (r: typeof rows[number]) => boolean) => rows.filter(pred).length;
const bySpec: Record<string, number> = {};
for (const r of rows) if (r.spec) bySpec[r.spec] = (bySpec[r.spec] ?? 0) + 1;
const byWord: Record<string, number> = {};
for (const r of rows) for (const w of r.register) byWord[w] = (byWord[w] ?? 0) + 1;
const stated = (r: typeof rows[number]) => !!r.spec || r.row || r.register.some(w => STATING_WORDS.includes(w));
const summary = {
  pands: rows.length, installed: count(r => !!r.installed), generic: count(r => !r.installed),
  specStoop: { total: count(r => !!r.spec), bySource: bySpec },
  panoramaReads: { yes: count(r => r.read === 'yes'), no: count(r => r.read === 'no') },
  rowSeriesStoop: count(r => r.row),
  registerWords: byWord,
  registerStatesButNoSpec: count(r => !r.spec && r.register.some(w => STATING_WORDS.includes(w))),
  registerSouterrainOnly: count(r => !r.spec && r.register.length > 0 && !r.register.some(w => STATING_WORDS.includes(w))),
  anyStatedStoop: count(stated), anyStatedOnGeneric: count(r => stated(r) && !r.installed),
  byBuurt: Object.fromEntries([...new Set(rows.map(r => r.buurt))].sort().map(b => [b, { pands: count(r => r.buurt === b), stated: count(r => r.buurt === b && stated(r)) }])),
};
console.log(JSON.stringify(summary, null, 1));
if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify({ summary, rows }, null, 1));
