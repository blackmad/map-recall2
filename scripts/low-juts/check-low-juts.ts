// Front steps, porches and entrances that are low in the street but stand as high as the roof in the game (David, 2026-12-27:
// "what's this brick wall?", Prinsengracht 309). Counts the buildings per tile; the count may only fall.
//
//   npm run check:low-juts [-- --tiles=8414/5384] [-- --list] [-- --update]
//
// Two kinds: the juts the laser measured (low-juts.json), and the front steps of houses older than frontSteps.ts's year. Each
// building is built as the ride builds it, and the wall is looked for at the jut's own corners. The whole city takes a minute and a half.
import '../world/useBrowserMath.ts';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PreviewSession } from '../house-preview/preview.ts';
import { shellStreets } from '../world/shellBake.ts';
import { ratchet } from '../lib/ratchet.ts';
import { chunkMetres } from '../../src/canalRecall/world/shellMesh.ts';
import { SegmentGrid } from '../../src/canalRecall/streetFronts.ts';
import { cutFrontStepsPolygons, STEPS_BUILT_BEFORE } from '../../src/canalRecall/frontSteps.ts';
import { asPolygons, buildFeatureChunk, builtAgainst, neighboursOf, wallSeesStreet } from '../../src/canalRecall/threeBuildingFeatures.ts';
import { unpackLowJuts, type LowJutTable } from '../../src/canalRecall/lowJuts/table.ts';

const KNOWN = new URL('./check-low-juts.known.json', import.meta.url), ROOT = fileURLToPath(new URL('../../', import.meta.url)), EXTRACT = path.join(ROOT, 'public/data/extracts/amsterdam');
/** A wall this far over the measured top is not the porch's own. */
const OVER_M = 1.2, STEPS_TOP_M = 2.5, AT_M = 0.12;
const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const table = JSON.parse(fs.readFileSync(path.join(EXTRACT, 'low-juts.json'), 'utf8')) as LowJutTable;
const everyTile = () => { const base = path.join(EXTRACT, 'building-tiles/14'); return fs.readdirSync(base).flatMap(x => fs.readdirSync(path.join(base, x)).filter(n => n.endsWith('.geojson.gz')).map(n => `${x}/${n.split('.')[0]}`)).sort(); };
const tiles = arg('tiles')?.split(',') ?? everyTile();

/** Metres from a point to the nearest wall: a corner the cut only merged with its twin is still on one. */
const fromWalls = ([x, y]: readonly number[], rings: readonly (readonly number[])[][]): number => Math.min(...rings.flatMap(r => r.slice(1).map((b, i) => {
  const a = r[i], dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy, t = l2 ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l2)) : 0;
  return Math.hypot(a[0] + t * dx - x, a[1] + t * dy - y);
})));

/** A building under a hand-made model is not drawn from these outlines (public/canal-drive/models/covers.json). */
const covers = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/canal-drive/models/covers.json'), 'utf8')) as { models: Record<string, { p: string[] }> };
const covered = new Set(Object.values(covers.models).flatMap(m => m.p));

const session = new PreviewSession('photo'), now: Record<string, number> = {};
let measured = 0, stepped = 0, split = 0, raised = 0;
for (const tile of tiles) {
  let n = 0;
  const rows = await session.rows(tile), pool = rows.map(r => r.styled);
  for (const row of rows) {
    const f = row.styled, p = f.properties as Record<string, unknown>, id = String(p.id).replace('NL.IMBAG.Pand.', ''), filed = asPolygons(f.geometry), year = Number(p.constructionYear);
    if (covered.has(id)) continue;
    const juts = unpackLowJuts(table.buildings[id], filed[0]?.[0]?.[0]).map(j => ({ corners: j.outline.slice(1, -1), topM: j.heightM }));
    const streets = juts.length || year < STEPS_BUILT_BEFORE ? shellStreets(ROOT, [f] as never) : undefined;
    measured += juts.length;
    if (year > 0 && year < STEPS_BUILT_BEFORE && streets?.length) {
      let near: number[][][][][] | undefined;
      const grid = new SegmentGrid(streets), cut = cutFrontStepsPolygons(filed, (a, b) => wallSeesStreet(a, b, grid), (a, b) => !builtAgainst(a, b, near ??= neighboursOf(filed, p.id, pool)));
      if (cut !== filed) {
        const walls = cut.map(r => r[0].map(q => chunkMetres(q[0], q[1]))), corners = filed.map(r => r[0]).flat().filter(q => fromWalls(chunkMetres(q[0], q[1]), walls) > 0.35);
        if (corners.length && !juts.some(j => j.corners.some(c => corners.some(q => q.join() === c.join())))) { juts.push({ corners, topM: STEPS_TOP_M }); stepped++; if (p.roofParts) split++; }
      }
    }
    if (!juts.length) continue;
    const chunk = buildFeatureChunk([f], 'photo', 'walls', streets), o = chunk.positions;
    const bad = juts.filter(j => j.corners.some(c => { const [x, y] = chunkMetres(c[0], c[1]); for (let k = 0; k < o.length; k += 3) if (Math.abs(o[k] - x) < AT_M && Math.abs(o[k + 1] - y) < AT_M && o[k + 2] > j.topM + OVER_M) return true; return false; }));
    if (!bad.length) continue;
    n++;
    if (process.argv.includes('--list')) console.log(`  ${id} ${p.height} m, ${bad.length} of ${juts.length}${['kitWall', 'kitRoof', 'largeTier', 'frontCarrier', 'rowSeries', 'rowFront', 'archUnit', 'streetAppearance', 'specRecipe', 'roofParts'].filter(k => p[k]).map(k => ` ${k}`).join('')}`);
  }
  if (n) now[tile] = n;
  raised += n;
  session.tiles.delete(tile);
}
console.log(`${tiles.length} tiles: ${measured} juts measured low and ${stepped} older houses with front steps (${split} of more than one height); ${raised} buildings still raise one to the roof`);
const known = fs.existsSync(KNOWN) ? JSON.parse(fs.readFileSync(KNOWN, 'utf8')) as { note: string; tiles: Record<string, number> } : null;
const { fails, next } = ratchet(known && Object.fromEntries(Object.entries(known.tiles).filter(([k]) => tiles.includes(k))), now);
if (process.argv.includes('--update')) fs.writeFileSync(KNOWN, `${JSON.stringify({ note: 'Buildings per tile that raise a low jut to the roof (check-low-juts.ts). Only shrinks.', tiles: Object.fromEntries(Object.entries({ ...known?.tiles, ...next }).filter(([k]) => !tiles.includes(k) || k in next).sort(([a], [b]) => (a < b ? -1 : 1))) }, null, 1)}\n`);
else if (fails.length) { console.error(fails.map(f => `${f.key} ${f.kind}: ${f.why}`).join('\n')); process.exit(1); }
