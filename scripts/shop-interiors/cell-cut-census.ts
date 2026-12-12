// Lane shopfront-feedback-20261212 (note ccd27292 "why flat?", Club 204, Overtoom): city census of the painted shop
// cells a ground quad cuts part-way (a template front's end, a stepped run), which drew no pane and so stayed painted
// shelves beside 3D rooms, and what `cellCutPanes` (shopCellRooms.ts) gives them. Through the runtime's default path
// (pipeline.ts loadTile + buildFeatureChunk 'walls'), each tile built alone.
//
//   npx tsx scripts/shop-interiors/cell-cut-census.ts [--tiles=8413/5385,...] [--json=out.json]
import '../world/useBrowserMath.js';
import fs from 'node:fs';
import path from 'node:path';
import { EXTRACT, ROOT, gameChain, loadTile, type Feature } from '../world/pipeline.js';
import { shellProfiles, shellStreets } from '../world/shellBake.js';
import { buildFeatureChunk } from '../../src/canalRecall/threeBuildingFeatures.js';
import { frontGroundProbe } from '../../src/canalRecall/threeBuildingMesh.js';

const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const dir = path.join(EXTRACT, 'building-tiles/14');
const tiles = arg('tiles')?.split(',') ?? fs.readdirSync(dir).flatMap(x => fs.readdirSync(path.join(dir, x)).map(y => `${x}/${y.replace(/\.geojson\.gz$/, '')}`));
const T = { cellPands: new Set<string>(), whole: 0, drawn: 0, addedM: 0, cutPands: new Map<string, { panes: number; m: number }>() };
frontGroundProbe.cells = (id, whole, drawn, addedM) => {
  T.cellPands.add(id); T.whole += whole; T.drawn += drawn; T.addedM += addedM;
  if (drawn > whole) { const c = T.cutPands.get(id) ?? { panes: 0, m: 0 }; c.panes += drawn - whole; c.m += addedM; T.cutPands.set(id, c); }
};
const chain = gameChain();
let n = 0;
for (const tile of tiles) {
  const features = (await loadTile(tile, chain)).map(r => r.styled) as Feature[];
  if (!features.length) continue;
  buildFeatureChunk(features, 'photo', 'walls', shellStreets(ROOT, features), shellProfiles(ROOT), features);
  if (++n % 20 === 0) console.error(`${n}/${tiles.length} tiles`);
}
const out = { cellCutPanes: process.env.CELL_CUT_PANES ?? '', tiles: n, storesWithCells: T.cellPands.size, wholePanes: T.whole, panesDrawn: T.drawn,
  cutPanes: T.drawn - T.whole, cutPaneM: Math.round(T.addedM), storesWithCutPanes: T.cutPands.size,
  top: [...T.cutPands].sort((a, b) => b[1].m - a[1].m).slice(0, 20).map(([id, c]) => ({ id, panes: c.panes, m: +c.m.toFixed(1) })) };
console.log(JSON.stringify(out, null, 1));
if (arg('json')) fs.writeFileSync(arg('json')!, JSON.stringify({ ...out, all: [...T.cutPands].map(([id, c]) => ({ id, ...c })) }, null, 1));
