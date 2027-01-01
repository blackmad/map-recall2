// Every street door the game draws near a terrace: the drawn houses' and live shops' (threeBuildingMesh.ts doorProbe) and the
// placed models' (their `door` material). Local metres (terraces/extract.ts toLocal) with the wall's outward normal.
//   node --max-old-space-size=8192 --import tsx scripts/terraces/doors.ts      # writes artifacts/terraces/doors.json
import '../world/useBrowserMath.ts';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { PreviewSession } from '../house-preview/preview.ts';
import { shellProfiles, shellStreets } from '../world/shellBake.ts';
import { buildFeatureChunk, ORIGIN } from '../../src/canalRecall/threeBuildingFeatures.ts';
import { BuildingContextIndex } from '../../src/canalRecall/buildingContextIndex.ts';
import { doorProbe } from '../../src/canalRecall/threeBuildingMesh.ts';
import { toLocal, type TerracesExtract } from '../../src/canalRecall/terraces/extract.ts';
import { doorLeaves, type Door } from '../../src/canalRecall/terraces/doors.ts';
import { onTriangles } from '../../src/canalRecall/terraces/clearModels.ts';
import { lowParts, placedNear, readPlaced, turn } from './placed.ts';
import { ROOT, tileXY } from '../lib/placedFootprints.ts';
import { boxOf, coveredPands } from '../look/open-seam-census.ts';
import { PUBLISHED } from './build.ts';
import { DOORS_FILE } from './doorsFile.ts';

export interface CollectDoorsOptions {
  onlyTiles?: string[];
  write?: boolean;
  /** Also return `lowParts` for every placed model near a terrace so `check-doors.ts` reuses them without a second GLB read. */
  includeAllLowParts?: boolean;
}

export async function collectTerraceDoors(options: CollectDoorsOptions = {}): Promise<{ doors: Door[]; lowTriangles: number[][] }> {
  const terraces = ['index.json', 'fallback.json']
    .flatMap(f => (JSON.parse(readFileSync(`${PUBLISHED}/${f}`, 'utf8')) as TerracesExtract).terraces)
    .filter(t => t.units.length);
  const tiles = new Set(terraces.map(t => tileXY(t.lng, t.lat).join('/')));
  const rawDoors: Door[] = [];
  const lowTriangles: number[][] = [];

  const KX = 111_320 * Math.cos(ORIGIN.lat * Math.PI / 180), KY = 110_540;
  const covered = coveredPands(), session = new PreviewSession('photo');
  const only = options.onlyTiles;
  let n = 0;
  for (const tile of [...tiles].filter(t => !only || only.includes(t)).sort()) {
    const styled = (await session.rows(tile)).map(r => r.styled as never as { properties: { id: string }; geometry: unknown }).filter(f => f?.geometry);
    const context = new BuildingContextIndex(styled as never, boxOf as never).neighbors(styled as never, () => false);
    doorProbe.sink = d => {
      if (covered.has(d.id.replace(/^.*\./, ''))) return; // its model draws it, doors and all
      const [x, y] = toLocal(ORIGIN.lng + d.x / KX, ORIGIN.lat + d.y / KY);
      rawDoors.push({ id: d.id, x, y, nx: d.nx, ny: d.ny, widthM: d.widthM });
    };
    buildFeatureChunk(styled as never, 'photo', 'walls', shellStreets(ROOT + '/', styled as never), shellProfiles(ROOT + '/'), context as never);
    doorProbe.sink = undefined;
    console.log(`${++n} of ${tiles.size} ${tile}: ${rawDoors.length} doors`);
  }
  const drawn = rawDoors.length;
  for (const s of placedNear(terraces.map(t => toLocal(t.lng, t.lat)))) {
    const doc = await readPlaced(s);
    if (!doc) continue;
    const leaves = doorLeaves(doc);
    if (!leaves.length && !options.includeAllLowParts) continue;
    const low = lowParts(s, doc);
    if (options.includeAllLowParts) for (const tri of low) lowTriangles.push(tri);
    if (!leaves.length) continue;
    const at = toLocal(...s.surveyed.anchor), t = turn(s);
    for (const d of leaves) {
      const [x, y] = t(d.x, d.z), [nx, ny] = t(d.nx, d.nz), door: Door = { id: s.id, x: at[0] + x, y: at[1] + y, nx, ny, widthM: d.widthM };
      // Its steps: as far as the model's low parts go on before the door, over gaps of up to 0.6 m (a recess, the lowest treads).
      for (let o = 0.2, gap = 0; o < 8 && gap < 0.6; o += 0.1) if (onTriangles([door.x + nx * o, door.y + ny * o], low)) { door.stepsM = +(o + 0.4).toFixed(1); gap = 0; } else gap += 0.1;
      rawDoors.push(door);
    }
  }
  const doors = rawDoors.map(d => ({ ...d, x: +d.x.toFixed(2), y: +d.y.toFixed(2), nx: +d.nx.toFixed(3), ny: +d.ny.toFixed(3), widthM: +d.widthM.toFixed(2) }));
  if (options.write !== false) {
    mkdirSync('artifacts/terraces', { recursive: true });
    writeFileSync(DOORS_FILE, JSON.stringify(doors));
    console.log(`${doors.length} doors: ${drawn} drawn, ${doors.length - drawn} in models -> ${DOORS_FILE}`);
  } else {
    console.log(`${doors.length} doors: ${drawn} drawn, ${doors.length - drawn} in models`);
  }
  return { doors, lowTriangles };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const only = process.argv.find(a => a.startsWith('--tiles='))?.slice(8).split(',');
  await collectTerraceDoors({ onlyTiles: only, write: true });
}
