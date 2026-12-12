/**
 * Lane E (depth round, 2026-12-11) step 1: which buildings draw a paint or render wall, by what route, and what the
 * wall surface under the colour is. Counts only; nothing is drawn.
 *
 *   node --import tsx scripts/look/wall-finish-census.ts [--tiles=x/y,...] [--json=<out>] [--list=<out.tsv>]
 *
 * For every feature of the named z14 building tiles (default: all of them), `meshBuildingFor(..., 'photo')` as the
 * game builds it (the game chain's styled rows, scripts/world/pipeline.ts, as house:preview loads them). Per pand:
 *  - route: row (a house-row record), design (a design unit), kit (landmark kit wall, hand-modelled front, large tier),
 *    spec (a HouseSpec read), industrial, bare (no facade: flat colour), modern (a post-1945 vocabulary: modern,
 *    contemporary or post-war kit), generic (a pre-1945 bay draw);
 *  - surface: the wall pixels under the tint of its upper cell: `brick` (the brick photo), `smooth` (bayTextures.ts
 *    wall(): white with 5 % vertical lines every 130 px, i.e. a flat colour), `flat` (the roof/flat layer: a bare
 *    quad), `glass` (ribbon/curtain cells, mostly glass and spandrel);
 *  - family: wallFamilyOf(wallHex) (look/wallFamilies.ts), so "painted" = light paint, grey render or dark paint;
 *  - evidence (modern route): what today's draw (the finish rule forced off) rests on: own (the pand's measured wall),
 *    measured (a draw from its buurt's measured modern walls), contemporary area/pooled draws, dice;
 *  - inGame: 0 when a model hides the generic mesh in the game (modelCovered.ts: coverage model tiers, building-type
 *    instances, block-face chunks), so the generic draw counted here is never seen. Tables count in-game pands first
 *    and every meshed pand ("raw") second.
 */
import '../world/useBrowserMath.ts';
import fs from 'node:fs';
import path from 'node:path';
import { PreviewSession } from '../house-preview/preview.ts';
import { meshBuildingFor } from '../../src/canalRecall/threeBuildingFeatures.ts';
import { BAY_ENTRIES, BAY_LAYER_COUNT, bayVariant } from '../../src/canalRecall/bayLook.ts';
import { PAINTED_FAMILIES, labOf, rgbOf, wallFamilyOf } from '../../src/canalRecall/look/wallFamilies.ts';
import { modernVocabulary, modernUseFor } from '../../src/canalRecall/modernFacades.ts';
import { contemporaryLookFor } from '../../src/canalRecall/contemporaryFamily.ts';
import { buurtProfileAt } from '../../src/canalRecall/buurtProfiles/data.ts';
import { modernPandWall } from '../../src/canalRecall/buurtProfiles/modernPandWalls.ts';
import { terraceSeedOf } from '../../src/canalRecall/terraceRows.ts';
import { modelCoveredIds } from './modelCovered.ts';

const argv = process.argv.slice(2);
const opt = (k: string) => argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const ROOT = path.resolve(import.meta.dirname, '../../public/data/extracts/amsterdam/building-tiles/14');
const tiles = opt('tiles') ? opt('tiles')!.split(',') : fs.readdirSync(ROOT).flatMap(x => fs.readdirSync(path.join(ROOT, x)).map(f => `${x}/${f.split('.')[0]}`)).sort();
const session = new PreviewSession('photo');
const covered = modelCoveredIds();

const periodOf = (y: number | null) => y === null ? 'unknown' : y < 1900 ? 'pre1900' : y < 1945 ? '1900-44' : y < 1965 ? '1945-64' : y < 1980 ? '1965-79' : y < 2000 ? '1980-99' : '2000+';
type Row = { id: string; inGame: boolean; tile: string; lng: number; lat: number; year: number | null; route: string; surface: string; family: string; painted: boolean; evidence: string; wallHex: string; cell: string; tone: string };
const rows: Row[] = [];
let n = 0;
const t0 = Date.now();
for (const tile of tiles) {
  let tileRows;
  try { tileRows = await session.rows(tile); } catch (e) { console.error(`tile ${tile}: ${(e as Error).message}`); continue; }
  for (const r of tileRows) {
    const f = r.styled, p = f.properties as Record<string, unknown>;
    const b = meshBuildingFor(f as never, 'photo');
    if (!b) continue;
    n++;
    const year = p.constructionYear === null || p.constructionYear === undefined || !Number.isFinite(Number(p.constructionYear)) ? null : Number(p.constructionYear);
    const at = (f.geometry.type === 'Polygon' ? f.geometry.coordinates[0][0] : f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates[0][0][0] : [0, 0]) as number[];
    const upper = b.bare || b.plainWalls ? b.plainLayer : b.layers?.upper;
    const e = upper !== undefined && upper < BAY_LAYER_COUNT ? BAY_ENTRIES[upper] : undefined;
    const v = e ? bayVariant(e) : undefined;
    const surface = b.industrial ? 'flat' : upper === undefined ? 'none' : upper >= BAY_LAYER_COUNT ? 'flat'
      : v && (v.family === 'ribbon' || v.family === 'curtain') ? 'glass'
        : v && (v.wallMaterial === 'smooth' || (v.archetype === 'modern' && v.wallMaterial !== 'brick')) ? 'smooth' : 'brick';
    const modernCell = e?.archetype === 'modern';
    const route = typeof p.rowFront === 'string' ? 'row' : p.designUnit ? 'design' : p.kitWall || p.frontCarrier || p.largeTier ? 'kit' : b.industrial ? 'industrial'
      : b.bare ? 'bare' : p.specRecipe || p.houseSpec ? 'spec' : modernCell ? 'modern' : 'generic';
    let family = 'unknown', painted = false;
    try { family = wallFamilyOf(rgbOf(b.wallHex)); painted = PAINTED_FAMILIES.has(family as never); } catch { /* malformed hex */ }
    // Tone of the drawn colour (the smooth cells draw whatever family the route chose; wallFamilyOf re-reads a dark paint as dark brick).
    const L = labOf(b.wallHex).L, tone = L < 40 ? 'dark' : L < 64 ? 'mid' : 'light';
    let evidence = '';
    if (route === 'modern' && year !== null && year >= 1945) {
      const sid = terraceSeedOf(p) ?? String(p.id), heightM = Number(p.height) || b.heightM, use = modernUseFor({ id: sid, year, heightM, buildingType: typeof p.buildingType === 'string' ? p.buildingType : null });
      const c = contemporaryLookFor({ id: sid, year, heightM, use, at: [at[0], at[1]] }, false);
      if (c) evidence = c.wallSource === 'own' ? 'own' : `contemporary-${c.wallSource}`;
      else {
        const own = modernPandWall(sid), prof = buurtProfileAt(at[0], at[1]);
        const vocab = modernVocabulary({ id: sid, year, heightM, buildingType: typeof p.buildingType === 'string' ? p.buildingType : null }, prof?.eras.modern, own, null, false);
        evidence = !vocab ? 'none' : vocab.family.startsWith('own') ? 'own' : vocab.family.startsWith('measured') ? 'measured' : `dice-${vocab.family}`;
      }
    }
    const sid16 = String(p.id).replace(/^NL\.IMBAG\.Pand\./, '');
    rows.push({ id: sid16, inGame: !covered.has(sid16), tile, lng: +at[0].toFixed(6), lat: +at[1].toFixed(6), year, route, surface, family, painted, evidence, wallHex: b.wallHex, tone, cell: e ? `${e.archetype}:${e.style}:${e.kind}${e.smooth ? ':smooth' : ''}` : String(upper) });
  }
  if (tiles.indexOf(tile) % 20 === 0) console.error(`${tiles.indexOf(tile) + 1}/${tiles.length} tiles, ${n} pands, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}

const blank = (r: Row) => r.surface === 'smooth' || r.surface === 'flat';
const tab = (key: (r: Row) => string, filter: (r: Row) => boolean = () => true) => {
  const m = new Map<string, { all: number; raw: number; paintColour: number; blank: number; blankRaw: number; blankPaint: number; brickPaint: number }>();
  for (const r of rows.filter(filter)) {
    const k = key(r), t = m.get(k) ?? { all: 0, raw: 0, paintColour: 0, blank: 0, blankRaw: 0, blankPaint: 0, brickPaint: 0 };
    t.raw++; if (blank(r)) t.blankRaw++;
    m.set(k, t);
    if (!r.inGame) continue;
    t.all++; if (r.painted) t.paintColour++; if (blank(r)) t.blank++; if (blank(r) && r.painted) t.blankPaint++; if (r.painted && r.surface === 'brick') t.brickPaint++;
    m.set(k, t);
  }
  return [...m].sort((a, b) => b[1].all - a[1].all);
};
const print = (title: string, t: ReturnType<typeof tab>) => {
  console.log(`\n## ${title} (in game; raw = every meshed pand, models included)\nkey | pands | raw pands | paint/render colour | blank surface (smooth or flat) | raw blank | blank + paint colour | paint colour on brick cells`);
  for (const [k, v] of t) console.log(`${k} | ${v.all} | ${v.raw} | ${v.paintColour} | ${v.blank} | ${v.blankRaw} | ${v.blankPaint} | ${v.brickPaint}`);
};
console.log(`pands meshed: ${n} in ${tiles.length} tiles; drawn on the generic route in the game: ${rows.filter(r => r.inGame).length} (${covered.size} pands under models)`);
print('by route', tab(r => r.route));
print('by period', tab(r => periodOf(r.year)));
print('by route x surface', tab(r => `${r.route} ${r.surface}`));
print('blank surfaces by route x period', tab(r => `${r.route} ${periodOf(r.year)}`, blank));
print('blank surfaces by tone', tab(r => r.tone, blank));
print('blank surfaces by route x tone', tab(r => `${r.route} ${r.tone}`, blank));
print('modern route: evidence for the wall (blank surfaces only)', tab(r => r.evidence, r => r.route === 'modern' && blank(r)));
print('blank surfaces by cell', tab(r => r.cell, blank));
if (opt('json')) fs.writeFileSync(opt('json')!, JSON.stringify({ n, tiles: tiles.length }, null, 1));
if (opt('list')) fs.writeFileSync(opt('list')!, ['id\tinGame\ttile\tlng\tlat\tyear\troute\tsurface\tfamily\tpainted\tevidence\twallHex\tcell\ttone', ...rows.map(r => [r.id, r.inGame ? 1 : 0, r.tile, r.lng, r.lat, r.year ?? '', r.route, r.surface, r.family, r.painted ? 1 : 0, r.evidence, r.wallHex, r.cell, r.tone].join('\t'))].join('\n') + '\n');
