/**
 * Storefront spec fit (lane chain-fronts-specs-20261212, storefrontSpecFit.ts): for every panorama storefront spec,
 *   - the other businesses on its pand (template extract units and row) and the spec's span without their stretches;
 *   - its host's ground storey, measured by the game's own mesher (layoutProbe, the host's street runs) on the
 *     compile's styled features (scripts/world/pipeline.ts), so a spec taller than it is cut to it.
 * Prints the census; --write writes src/canalRecall/storefrontSpecFit.generated.ts (review the diff before committing).
 *   node --import tsx scripts/storefronts/spec-fit.ts [--write] [--slug=<slug>]
 */
import fs from 'node:fs';
import path from 'node:path';
import { gameChain, loadTile, ROOT, EXTRACT, readJson, type Feature } from '../world/pipeline.ts';
import { STOREFRONT_SPECS } from '../../src/canalRecall/storefrontSpecs.ts';
import { STOREFRONT_WALLS } from '../../src/canalRecall/storefrontWalls.generated.ts';
import { compileStorefront } from '../../src/canalRecall/storefronts.ts';
import { specBeside, SPEC_GROUND_MIN_M, SPEC_TALL_OVER_M, type FrontSpecStamp, type SpecFit, type UnitRow } from '../../src/canalRecall/storefrontSpecFit.ts';
import { buildFeatureChunk } from '../../src/canalRecall/threeBuildingFeatures.ts';
import { layoutProbe } from '../../src/canalRecall/threeBuildingMesh.ts';

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const only = arg('slug');
const templates = readJson(path.join(EXTRACT, 'shop-templates.json')) as { templates: string[]; buildings: Record<string, [number, number, number, string?]>; units?: Record<string, UnitRow[]> };
const tileOf = (lng: number, lat: number) => `${Math.floor((lng + 180) / 360 * 2 ** 14)}/${Math.floor((1 - Math.log(Math.tan(lat * Math.PI / 180) + 1 / Math.cos(lat * Math.PI / 180)) / Math.PI) / 2 * 2 ** 14)}`;
const chain = gameChain();
const tiles = new Map<string, Feature[]>();
async function styledAround(lng: number, lat: number): Promise<Feature[]> {
  const [tx, ty] = tileOf(lng, lat).split('/').map(Number), out: Feature[] = [];
  for (let x = tx - 1; x <= tx + 1; x++) for (let y = ty - 1; y <= ty + 1; y++) {
    const t = `${x}/${y}`;
    if (!tiles.has(t)) tiles.set(t, (await loadTile(t, chain)).map(r => r.styled));
    out.push(...tiles.get(t)!);
  }
  return out;
}
const kx = 111_320 * Math.cos(52.37 * Math.PI / 180), ky = 110_540;
const near = (f: Feature, lng: number, lat: number, r: number) => {
  const g = f.geometry; if (!g) return false;
  const ring: number[][] = g.type === 'Polygon' ? g.coordinates[0] : g.type === 'MultiPolygon' ? g.coordinates[0][0] : [];
  return ring.some(([a, b]) => Math.hypot((a - lng) * kx, (b - lat) * ky) <= r);
};

const fits: Record<string, SpecFit> = {};
const rows: string[] = [];
const tall: string[] = [];
let multi = 0, besideN = 0, capped = 0, measured = 0;
const slugs = Object.keys(STOREFRONT_SPECS).filter(s => STOREFRONT_SPECS[s] && STOREFRONT_WALLS[s] && (!only || s === only)).sort();
for (const slug of slugs) {
  const spec = STOREFRONT_SPECS[slug]!, wall = STOREFRONT_WALLS[slug];
  const front = compileStorefront(slug, spec, wall);
  if (!front.storefront) { rows.push(`${slug}\tfacade spec: not fitted`); continue; }
  const L = wall.lengthM, x0 = front.outline[0][0], x1 = front.outline[front.outline.length - 1][0];
  const stamp: FrontSpecStamp = [wall.start[0], wall.start[1], wall.end[0], wall.end[1], x0 / L, x1 / L, slug];
  const units = templates.units?.[wall.pand], row = templates.buildings[wall.pand];
  if ((units?.length ?? 0) > 1) multi++;
  const beside = specBeside(spec.name, stamp, units, row);
  const fit: SpecFit = {};
  if (beside && (Math.abs(beside.span[0] * L - x0) > 0.01 || Math.abs(beside.span[1] * L - x1) > 0.01)) fit.span = [+(beside.span[0] * L).toFixed(2), +(beside.span[1] * L).toFixed(2)];
  if (beside) besideN++;
  // The host's ground storey: the least over its street runs, as the mesher draws the pand's shop fronts (groundSeen).
  const [mlng, mlat] = [(wall.start[0] + wall.end[0]) / 2, (wall.start[1] + wall.end[1]) / 2];
  const all = await styledAround(mlng, mlat), host = all.find(f => String(f.properties.id) === wall.pand);
  let ground = Infinity;
  if (host) {
    layoutProbe.sink = (id, run) => { if (id === wall.pand && run.street) ground = Math.min(ground, run.groundM); };
    try { buildFeatureChunk(all.filter(f => near(f, mlng, mlat, 40)) as never, 'photo'); } finally { layoutProbe.sink = undefined; }
  }
  const h = spec.heightM ?? 3.6;
  if (Number.isFinite(ground)) { measured++; if (ground < h - 0.05) { fit.groundM = +ground.toFixed(2); if (h - ground >= SPEC_TALL_OVER_M) tall.push(`${slug} (${h} m over ${ground.toFixed(2)} m)`); else if (Math.max(SPEC_GROUND_MIN_M, ground) < h - 0.05) capped++; } }
  if (fit.span || fit.groundM !== undefined) fits[slug] = fit;
  rows.push(`${slug}\tunits=${units?.length ?? 0}\tspan=[${x0.toFixed(1)},${x1.toFixed(1)}]/${L.toFixed(1)}${fit.span ? ` -> [${fit.span.join(',')}] beside ${beside!.units.map(u => `${templates.templates[u[0]]}:${u[5] ?? ''}`).join('|')}` : beside ? ` beside ${beside.units.map(u => `${templates.templates[u[0]]}:${u[5] ?? ''}`).join('|')}` : ''}\th=${h} ground=${Number.isFinite(ground) ? ground.toFixed(2) : host ? 'no street run' : 'no host'}`);
}
console.log(rows.join('\n'));
console.log(`\n${slugs.length} specs; ${multi} on pands with 2+ template units; ${besideN} with neighbours beside (${Object.values(fits).filter(f => f.span).length} cut); ground measured on ${measured}, ${capped} cut to it; ${tall.length} double-height kept as read: ${tall.join(', ')}`);
if (process.argv.includes('--write')) {
  const file = path.join(ROOT, 'src/canalRecall/storefrontSpecFit.generated.ts');
  fs.writeFileSync(file, `// Generated by scripts/storefronts/spec-fit.ts --write; do not edit. Read by landmarkFrontData.ts under \`?specFit\` (storefrontSpecFit.ts).\nimport type { SpecFit } from './storefrontSpecFit.js';\nexport const STOREFRONT_SPEC_FIT: Record<string, SpecFit> = ${JSON.stringify(fits, null, 0).replace(/\},"/g, '},\n  "').replace(/^\{"/, '{\n  "').replace(/\}\}$/, '}\n}')};\n`);
  console.log(`wrote ${path.relative(ROOT, file)}`);
}
