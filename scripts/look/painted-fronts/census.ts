/**
 * Painted fronts lane (2026-12-12) step 1: of the canal-belt and old-centre pands the game draws on the generic or
 * default route, how many already carry a stated wall colour or finish in some evidence store, and how many are painted
 * by some store but still drawn as brick. Counts only.
 *
 *   node --max-old-space-size=4096 --import tsx scripts/look/painted-fronts/census.ts --drawn=<wall-finish-census --list tsv>
 *        --pands=<centrum census.pands.json> [--out=<json>] [--list=<tsv>]
 *
 * Population: the Centrum census's pands (stadsdeel Centrum, wijken AA-AK, which hold the canal belt), as the game draws
 * them (`scripts/look/wall-finish-census.ts --list`, meshBuildingFor 'photo' on the world tiles): in game (no model
 * hides them, modelCovered.ts) and on the generic, spec, row or modern route. Left out: kit (landmark kits, front
 * carriers, large tier), bare (no facade) and industrial.
 *
 * Stores (memory note "count all evidence stores"):
 *  - spec: the HouseSpec extract (house-specs/14, `d.palette.brick | wallTint | wallMaterial`); painted = wallMaterial
 *    stucco or painted-brick;
 *  - survey: the wall survey (look/wall-families.json `pands`); painted = a painted family;
 *  - row: published house-row front records (front-records/row-front.json `wall`); painted = wallFamilyOf(hex) painted;
 *  - face: block-face intents (scripts/block-face/faces/<face>/intent.json houses[].pandId); these pands are drawn by
 *    the face chunk, so they fall outside the population by construction and are counted for the record only;
 *  - register: the monument register finish (monument-facts.json, facade/registerFacts.ts); painted = plaster or painted.
 * "Drawn as brick": the drawn upper cell is a brick cell and the drawn colour is not a painted family.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { PAINTED_FAMILIES, rgbOf, wallFamilyOf, type WallFamily } from '../../../src/canalRecall/look/wallFamilies.ts';

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const ROOT = path.resolve(import.meta.dirname, '../../..');
const EX = path.join(ROOT, 'public/data/extracts/amsterdam');
const short = (id: string) => String(id).replace(/^NL\.IMBAG\.Pand\./, '');
const readJson = (p: string) => JSON.parse(fs.readFileSync(p, 'utf8'));

export type Evidence = { store: 'spec' | 'survey' | 'row' | 'face' | 'register'; colour: boolean; painted: boolean; what: string };

export function loadEvidence(): Map<string, Evidence[]> {
  const ev = new Map<string, Evidence[]>();
  const add = (id: string, e: Evidence) => { const k = short(id); (ev.get(k) ?? ev.set(k, []).get(k)!).push(e); };
  // HouseSpec extract
  const hs = path.join(EX, 'house-specs/14');
  for (const x of fs.readdirSync(hs)) for (const f of fs.readdirSync(path.join(hs, x))) {
    if (!f.endsWith('.json.gz')) continue;
    const j = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(hs, x, f))).toString('utf8'));
    for (const [id, b] of Object.entries<any>(j.buildings)) {
      const p = b?.d?.palette ?? {};
      const mat = typeof p.wallMaterial === 'string' ? p.wallMaterial : null;
      const hex = typeof p.brick === 'string' ? p.brick : null;
      if (!mat && !hex && !p.wallTint) continue;
      add(id, { store: 'spec', colour: !!hex, painted: mat === 'stucco' || mat === 'painted-brick', what: [mat, hex, b?.s?.['palette/wallMaterial'] ?? b?.s?.['palette/brick']].filter(Boolean).join(' ') });
    }
  }
  // wall survey
  for (const [id, [hex, fam]] of Object.entries<[string, WallFamily]>(readJson(path.join(ROOT, 'src/canalRecall/look/wall-families.json')).pands))
    add(id, { store: 'survey', colour: true, painted: PAINTED_FAMILIES.has(fam), what: `${fam} ${hex}` });
  // house-row front records
  for (const r of readJson(path.join(ROOT, 'public/data/front-records/row-front.json')).records as any[]) {
    const hex = r.wall?.hex;
    if (typeof hex !== 'string') continue;
    const fam = wallFamilyOf(rgbOf(hex));
    add(r.pandId, { store: 'row', colour: true, painted: PAINTED_FAMILIES.has(fam), what: `${r.wall.source ?? ''} ${fam} ${hex}` });
  }
  // block-face intents
  const faces = path.join(ROOT, 'scripts/block-face/faces');
  for (const d of fs.readdirSync(faces)) {
    const f = path.join(faces, d, 'intent.json');
    if (!fs.existsSync(f)) continue;
    let j: any; try { j = readJson(f); } catch { continue; }
    for (const h of j.houses ?? []) if (h?.pandId) {
      const pal = h.type?.paletteOverrides ?? {}, word = String(h.type?.palette ?? '');
      add(h.pandId, { store: 'face', colour: !!(pal.brick || word), painted: /white|cream|paint|stucco|render|plaster/i.test(word), what: `${d} ${word}` });
    }
  }
  // monument register finish
  for (const [id, f] of Object.entries<any>(readJson(path.join(EX, 'monument-facts.json')).buildings)) {
    if (!f.finish) continue;
    add(id, { store: 'register', colour: false, painted: f.finish === 'plaster' || f.finish === 'painted', what: `finish ${f.finish}` });
  }
  return ev;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const drawnFile = arg('drawn'), pandsFile = arg('pands');
  if (!drawnFile || !pandsFile) { console.error('--drawn=<tsv> --pands=<census.pands.json> required'); process.exit(2); }
  const centrum = new Map<string, any>((readJson(pandsFile) as any[]).map(r => [r.id, r]));
  const lines = fs.readFileSync(drawnFile, 'utf8').trim().split('\n'), head = lines[0].split('\t');
  const drawn = new Map<string, Record<string, string>>();
  for (const l of lines.slice(1)) { const c = l.split('\t'), o: Record<string, string> = {}; head.forEach((h, i) => (o[h] = c[i])); drawn.set(o.id, o); }
  const ev = loadEvidence();
  const ROUTES = new Set(['generic', 'spec', 'row', 'modern']);
  type Row = { id: string; buurt: string; route: string; surface: string; family: string; year: string; stores: string; colour: boolean; painted: boolean; paintStores: string; drawnBrick: boolean };
  const rows: Row[] = [];
  const skipped: Record<string, number> = {};
  const inc = (o: Record<string, number>, k: string) => { o[k] = (o[k] ?? 0) + 1; };
  for (const [id, c] of centrum) {
    const d = drawn.get(id);
    if (!d) { inc(skipped, 'not meshed'); continue; }
    if (d.inGame !== '1') { inc(skipped, 'model-covered'); continue; }
    if (!ROUTES.has(d.route)) { inc(skipped, `route ${d.route}`); continue; }
    const e = ev.get(id) ?? [];
    const paintE = e.filter(x => x.painted && x.store !== 'face');
    rows.push({
      id, buurt: c.buurt, route: d.route, surface: d.surface, family: d.family, year: d.year,
      stores: [...new Set(e.map(x => x.store))].join(','), colour: e.some(x => x.colour || x.store === 'register' || x.store === 'spec'),
      painted: paintE.length > 0, paintStores: [...new Set(paintE.map(x => x.store))].join(','),
      drawnBrick: d.surface === 'brick' && !PAINTED_FAMILIES.has(d.family as WallFamily),
    });
  }
  const tally = (f: (r: Row) => boolean) => rows.filter(f).length;
  const byStore: Record<string, number> = {}, paintByStore: Record<string, number> = {}, paintBrickByStore: Record<string, number> = {}, byRoute: Record<string, number> = {};
  for (const r of rows) {
    inc(byRoute, r.route);
    for (const s of r.stores.split(',').filter(Boolean)) inc(byStore, s);
    for (const s of r.paintStores.split(',').filter(Boolean)) { inc(paintByStore, s); if (r.drawnBrick) inc(paintBrickByStore, s); }
  }
  const pre1945 = (r: Row) => r.year !== '' && Number(r.year) < 1945;
  const out = {
    generatedAt: new Date().toISOString(),
    population: { centrumPands: centrum.size, skipped, drawnGenericOrDefault: rows.length, byRoute, pre1945: tally(pre1945) },
    stated: { anyStore: tally(r => r.colour), byStore, none: tally(r => !r.colour), pre1945None: tally(r => pre1945(r) && !r.colour) },
    painted: { anyStore: tally(r => r.painted), byStore: paintByStore, stillDrawnBrick: tally(r => r.painted && r.drawnBrick), stillDrawnBrickByStore: paintBrickByStore },
    drawn: { brick: tally(r => r.drawnBrick), paintedOrSmooth: tally(r => !r.drawnBrick) },
  };
  console.log(JSON.stringify(out, null, 1));
  if (arg('out')) fs.writeFileSync(arg('out')!, JSON.stringify(out, null, 1));
  if (arg('list')) fs.writeFileSync(arg('list')!, ['id\tbuurt\troute\tsurface\tfamily\tyear\tstores\tpaintStores\tdrawnBrick', ...rows.map(r => [r.id, r.buurt, r.route, r.surface, r.family, r.year, r.stores, r.paintStores, r.drawnBrick ? 1 : 0].join('\t'))].join('\n') + '\n');
}
