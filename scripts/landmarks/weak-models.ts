/**
 * Which hand-made models look weakest for how often they are ridden past.
 *
 *   node --max-old-space-size=6144 --import tsx scripts/landmarks/weak-models.ts [--routes=600] [--seed=7] [--top=40] [--out=artifacts/landmarks/weak-models.json]
 *
 * Seen: `ride-visibility.ts` over every BAG pand the model stands for (metres ridden × visible wall). Detail: the model's triangles per
 * m² of wall a rider can see (visible wall length × model height). MODELING-GUIDE-antigravity.md asks for 2.5 and other lanes average 3.4,
 * so `need` runs from 1 (no detail) to 0 (at the average). Rank = seen × need. It only orders what to look at: a dense model can still be
 * wrong and a plain hall can be right.
 */
import fs from 'node:fs';
import path from 'node:path';
import {loadFootprints, sampleRoutes, scorer} from '../building-recipes/ride-visibility.ts';

const AVERAGE_DENSITY = 3.4;
const arg = (name: string, fallback: string) => process.argv.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;

interface CatalogueEntry {id: string; name: string; modelUrl: string; suppressOsmIds?: string[]; held?: boolean}
interface Installed {modelUrl: string; triangles: number; bounds?: {min: number[]; max: number[]}; heightMetres?: number}
const read = <V>(file: string) => JSON.parse(fs.readFileSync(file, 'utf8')) as V;

const installed = new Map(Object.values(read<{models: Record<string, Installed>}>('public/canal-drive/models/signature-landmarks.json').models).map(m => [m.modelUrl, m]));
const footprints = loadFootprints();
const score = scorer(sampleRoutes(Number(arg('routes', '600')), Number(arg('seed', '7'))).samples, footprints);

const rows = read<CatalogueEntry[]>('src/canalRecall/landmarks/manualCatalogue.json').flatMap(entry => {
  const model = installed.get(entry.modelUrl);
  const pands = (entry.suppressOsmIds ?? []).filter(id => id.startsWith('NL.IMBAG.Pand.'));
  const heightM = model?.bounds ? model.bounds.max[1] - Math.max(0, model.bounds.min[1]) : model?.heightMetres;
  if (!model || !heightM || !pands.length || entry.held) return [];
  let seen = 0, wallM = 0, routes = 0;
  for (const pand of pands) {
    const v = score(pand);
    if (v) { seen += v.score; wallM += v.wallM; routes = Math.max(routes, v.routes); }
  }
  if (!wallM) return [];
  const density = model.triangles / (wallM * heightM);
  const need = Math.max(0, 1 - density / AVERAGE_DENSITY);
  return [{id: entry.id, name: entry.name, triangles: model.triangles, heightM: Math.round(heightM), wallM, density: Number(density.toFixed(2)), routes, seen, rank: Math.round(seen * need)}];
}).sort((a, b) => b.rank - a.rank);

const out = arg('out', 'artifacts/landmarks/weak-models.json');
fs.mkdirSync(path.dirname(out), {recursive: true});
fs.writeFileSync(out, JSON.stringify(rows, null, 1) + '\n');
console.log(`${rows.length} models seen on the sampled rides; ${rows.filter(r => r.density < 1.5).length} under 1.5 triangles per m²`);
for (const [i, r] of rows.slice(0, Number(arg('top', '40'))).entries()) console.log(`${String(i + 1).padStart(3)} ${r.id.padEnd(40)} rank ${String(r.rank).padStart(8)}  ${String(r.triangles).padStart(6)} tris  ${r.density}/m²  ${r.wallM} m × ${r.heightM} m  ${r.routes} rides`);
