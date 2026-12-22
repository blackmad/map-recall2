/**
 * Two faults David met on a ride (2026-12-22), counted on two city-centre tiles; the counts may only fall.
 *
 *   node --import tsx scripts/look/check-bare-fronts.ts            fails when a count is over check-bare-fronts.known.json
 *   node --import tsx scripts/look/check-bare-fronts.ts --update   writes the counts down where they fell (never up)
 *   node --import tsx scripts/look/check-bare-fronts.ts --list     also names the buildings
 *
 *  - emptyColumns: pieces of wall that draw no window although the wall they belong to has room for it (windowlessProbe;
 *    note 2ff4eeb2, Damrak: "looks stretched also why empty column?"). bentFrontFacets.ts straightPieces.
 *  - bareRoofs: roofs cut at their walls that keep less than half of the cornice, barge and eaves boards their remaining slope
 *    should carry (roofCutProbe; note 3b59f783, Beursstraat: "these tops look way too flat"). roofs/cutEdges.ts. Measured
 *    against the slope since 2026-12-22: a fitted box twice the size of its house loses half its boards rightly. With the
 *    fix off (CUT_TRIM=0) tile 8414/5384 still counts 907 of 1,407 cut roofs.
 */
import '../world/useBrowserMath.ts';
import fs from 'node:fs';
import { PreviewSession } from '../house-preview/preview.ts';
import { roofCutProbe, type RoofTri } from '../../src/canalRecall/roofMesh.ts';
import { buildFeatureChunk } from '../../src/canalRecall/threeBuildingFeatures.ts';
import { windowlessProbe } from '../../src/canalRecall/threeBuildingMesh.ts';

const KNOWN = new URL('./check-bare-fronts.known.json', import.meta.url);
type Counts = { emptyColumns: number; bareRoofs: number };
const TILES = ['8414/5384', '8413/5384'];
const areaM2 = (t: RoofTri) => {
  const [p, q, r] = t.p, a = q.map((v, i) => v - p[i]), b = r.map((v, i) => v - p[i]);
  return Math.hypot(a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]) / 2;
};
const partsM2 = (tris: readonly RoofTri[], ...parts: RoofTri['part'][]) => tris.reduce((s, t) => s + (parts.includes(t.part) ? areaM2(t) : 0), 0);
const trimM2 = (tris: readonly RoofTri[]) => partsM2(tris, 'trim', 'decal');
/** The share of the slope the cut leaves standing. */
const slopeKept = (before: readonly RoofTri[], after: readonly RoofTri[]) => Math.min(1, partsM2(after, 'slope') / Math.max(0.01, partsM2(before, 'slope')));

const session = new PreviewSession('photo');
const found: Record<string, Counts> = {};
for (const tile of TILES) {
  const walls = new Set<string>(), roofs = new Set<string>(); let id = '';
  windowlessProbe.sink = (_, lenM, street) => { if (street || lenM > 0.8) walls.add(`${id} ${lenM.toFixed(2)}`); };
  roofCutProbe.sink = (plan, before, after) => { const m2 = trimM2(before); if (plan.accents && m2 > 0.5 && trimM2(after) < m2 / 2 * slopeKept(before, after)) roofs.add(id); };
  for (const row of await session.rows(tile)) { id = String(row.styled.properties.id); buildFeatureChunk([row.styled], 'photo', 'walls'); }
  found[tile] = { emptyColumns: walls.size, bareRoofs: roofs.size };
  console.log(`${tile}: ${walls.size} walls with an empty column, ${roofs.size} roofs without their edge`);
  if (process.argv.includes('--list')) console.log([...walls, ...roofs].join('\n'));
}
const known = fs.existsSync(KNOWN) ? JSON.parse(fs.readFileSync(KNOWN, 'utf8')) as { note: string; tiles: Record<string, Counts> } : { note: 'Ceilings of check-bare-fronts.ts: lowered by --update, never raised.', tiles: {} };
let worse = 0;
for (const [tile, now] of Object.entries(found)) for (const k of ['emptyColumns', 'bareRoofs'] as const) {
  const ceiling = known.tiles[tile]?.[k] ?? Infinity;
  if (now[k] > ceiling) { worse++; console.error(`${tile} ${k}: ${now[k]}, was ${ceiling}. Name them with --list.`); }
}
if (process.argv.includes('--update') && !worse) fs.writeFileSync(KNOWN, `${JSON.stringify({ ...known, tiles: found }, null, 1)}\n`);
process.exit(worse ? 1 : 0);
