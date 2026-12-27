/**
 * Faults David met on rides (2026-12-22, 2026-12-25), counted on three city-centre tiles; the counts may only fall.
 *
 *   node --import tsx scripts/look/check-bare-fronts.ts            fails when a count is over check-bare-fronts.known.json
 *   node --import tsx scripts/look/check-bare-fronts.ts --update   writes the counts down where they fell (never up)
 *   node --import tsx scripts/look/check-bare-fronts.ts --list     also names the buildings
 *
 *  - emptyColumns: pieces of wall that draw no window although the wall they belong to has room for it (windowlessProbe;
 *    note 2ff4eeb2, Damrak: "looks stretched also why empty column?"). bentFrontFacets.ts straightPieces.
 *  - stepWalls: the same on a building drawn at several heights (roofPartsMesh.ts), for pieces that exist only because of the
 *    height step: 1 to 2 m of brick beside it, too narrow for a window (NARROW_FACET_MIN_M). Seen on four previews
 *    2026-12-23 as plain piers. A piece that is empty without the parts too stays in emptyColumns.
 *  - bareRoofs: roofs cut at their walls that keep less than half of the cornice, barge and eaves boards their remaining slope
 *    should carry (roofCutProbe; note 3b59f783, Beursstraat: "these tops look way too flat"). roofs/cutEdges.ts. Measured
 *    against the slope since 2026-12-22: a fitted box twice the size of its house loses half its boards rightly. With the
 *    fix off (CUT_TRIM=0) tile 8414/5384 still counts 907 of 1,407 cut roofs.
 *  - steppedFronts: houses drawn with a flat front in short stepped pieces, each too narrow for a window, so the whole front is
 *    blank brick (joggedFronts.ts; Prinsengracht 126 and 114, 2026-12-25)). What is left has an outline of its own source.
 *  - pushedFronts: houses built before 1915 drawn with one small step in the front and a narrow piece beside it, which pushes the
 *    windows off the middle (joggedFronts.ts isSteppedHouseFront; Prinsengracht 122 and 120, 2026-12-26). What is left has an
 *    outline of its own source.
 *  - lostRoofs: planned roofs of which the cut at the walls leaves under a fifth, so the house ends in a flat lid
 *    (roofMesh.ts planOnOutline: a plan placed from a point the drawn outline no longer has).
 */
import '../world/useBrowserMath.ts';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PreviewSession } from '../house-preview/preview.ts';
import { shellStreets } from '../world/shellBake.ts';
import { SegmentGrid } from '../../src/canalRecall/streetFronts.ts';
import { roofCutProbe, type RoofTri } from '../../src/canalRecall/roofMesh.ts';
import { straightenJoggedPolygons } from '../../src/canalRecall/joggedFronts.ts';
import { buildFeatureChunk, drawnOutline, isOldHouse } from '../../src/canalRecall/threeBuildingFeatures.ts';
import { windowlessProbe } from '../../src/canalRecall/threeBuildingMesh.ts';

const KNOWN = new URL('./check-bare-fronts.known.json', import.meta.url);
type Counts = { emptyColumns: number; stepWalls: number; bareRoofs: number; steppedFronts: number; pushedFronts: number; lostRoofs: number };
const TILES = ['8414/5384', '8413/5384', '8414/5383'];
const areaM2 = (t: RoofTri) => {
  const [p, q, r] = t.p, a = q.map((v, i) => v - p[i]), b = r.map((v, i) => v - p[i]);
  return Math.hypot(a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]) / 2;
};
const partsM2 = (tris: readonly RoofTri[], ...parts: RoofTri['part'][]) => tris.reduce((s, t) => s + (parts.includes(t.part) ? areaM2(t) : 0), 0);
const trimM2 = (tris: readonly RoofTri[]) => partsM2(tris, 'trim', 'decal');
/** The share of the slope the cut leaves standing. */
const slopeKept = (before: readonly RoofTri[], after: readonly RoofTri[]) => Math.min(1, partsM2(after, 'slope') / Math.max(0.01, partsM2(before, 'slope')));

/** A part of a house drawn at its own height that keeps less of the slope than this has no roof edge to dress. */
const SLIVER = 0.02;

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const session = new PreviewSession('photo');
const found: Record<string, Counts> = {};
for (const tile of TILES) {
  const walls = new Set<string>(), steps = new Set<string>(), roofs = new Set<string>(), stepped = new Set<string>(), pushed = new Set<string>(), lost = new Set<string>(); let id = '', into = walls;
  windowlessProbe.sink = (_, lenM, street) => { const wall = `${id} ${lenM.toFixed(2)}`; if ((street || lenM > 0.8) && !(into === steps && walls.has(wall))) into.add(wall); };
  // Of the whole house: a part drawn at its own height keeps only its own piece of the roof.
  const cutAway = (before: readonly RoofTri[], after: readonly RoofTri[]) => { if (into === walls && partsM2(before, 'slope') > 5 && slopeKept(before, after) < 0.2) lost.add(id); };
  roofCutProbe.sink = (plan, before, after) => { cutAway(before, after); const m2 = trimM2(before), kept = slopeKept(before, after); if (plan.accents && m2 > 0.5 && kept > SLIVER && trimM2(after) < m2 / 2 * kept) roofs.add(id); };
  // With the streets, as the ride builds it: which wall is a front decides where a roof ends and which steps are drawn.
  for (const row of await session.rows(tile)) {
    const streets = shellStreets(ROOT, [row.styled] as never);
    const { roofParts, ...whole } = row.styled.properties as Record<string, unknown>;
    id = String(row.styled.properties.id); into = walls;
    const drawn = drawnOutline(row.styled, [], [], streets?.length ? new SegmentGrid(streets) : null);
    if (straightenJoggedPolygons(drawn) !== drawn) stepped.add(id);
    else if (straightenJoggedPolygons(drawn, undefined, isOldHouse(row.styled.properties)) !== drawn) pushed.add(id);
    if (roofParts) {
      const sink = roofCutProbe.sink; roofCutProbe.sink = (_, before, after) => cutAway(before, after);
      buildFeatureChunk([{ ...row.styled, properties: whole } as typeof row.styled], 'photo', 'walls', streets);
      roofCutProbe.sink = sink; into = steps;
    }
    buildFeatureChunk([row.styled], 'photo', 'walls', streets);
  }
  found[tile] = { emptyColumns: walls.size, stepWalls: steps.size, bareRoofs: roofs.size, steppedFronts: stepped.size, pushedFronts: pushed.size, lostRoofs: lost.size };
  console.log(`${tile}: ${walls.size} walls with an empty column, ${steps.size} narrow walls at a height step, ${roofs.size} roofs without their edge, ${stepped.size} fronts in short steps, ${pushed.size} pushed off the middle by a step, ${lost.size} roofs cut away`);
  if (process.argv.includes('--list')) console.log([...walls, ...[...steps].map(w => `${w} step`), ...roofs, ...[...stepped].map(w => `${w} stepped`), ...[...pushed].map(w => `${w} pushed`), ...[...lost].map(w => `${w} roof lost`)].join('\n'));
}
const known = fs.existsSync(KNOWN) ? JSON.parse(fs.readFileSync(KNOWN, 'utf8')) as { note: string; tiles: Record<string, Counts> } : { note: 'Ceilings of check-bare-fronts.ts: lowered by --update, never raised.', tiles: {} };
let worse = 0;
for (const [tile, now] of Object.entries(found)) for (const k of ['emptyColumns', 'stepWalls', 'bareRoofs', 'steppedFronts', 'pushedFronts', 'lostRoofs'] as const) {
  const ceiling = known.tiles[tile]?.[k] ?? Infinity;
  if (now[k] > ceiling) { worse++; console.error(`${tile} ${k}: ${now[k]}, was ${ceiling}. Name them with --list.`); }
}
if (process.argv.includes('--update') && !worse) fs.writeFileSync(KNOWN, `${JSON.stringify({ ...known, tiles: found }, null, 1)}\n`);
process.exit(worse ? 1 : 0);
