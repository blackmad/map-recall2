/**
 * Survey of a large recipe's shader-grid walls (lane large-ordinary-20261122): compiles today's intent and lists the
 * unlisted, non-party panels that take the shader window grid, by outward bearing, with their area and height, and the
 * archived panorama crops (map-recall2-source-data pand-reference-walls/<pand>) facing each side. Read-only.
 *
 *   node --import tsx scripts/large-grid/survey.ts --ids=a,b,c [--json=<file>] [--source-data=~/Code/map-recall2-source-data]
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {compileBuilding} from '../../src/canalRecall/buildingRecipe/compile.ts';
import {validateLargeIntent} from '../../src/canalRecall/buildingRecipe/largeIntent.ts';
import {trustFactsGround, type BuildingFacts} from '../../src/canalRecall/buildingRecipe/facts.ts';
import {bearingOfNormal} from '../../src/canalRecall/buildingRecipe/fitLarge.ts';
import {isPartyPanel, resolveOtherWalls} from '../../src/canalRecall/buildingRecipe/otherWalls.ts';
import {sharedTerrain} from '../lib/terrainField.ts';

const arg = (k: string, d = '') => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const ids = arg('ids').split(',').filter(Boolean);
const sourceData = arg('source-data', path.join(os.homedir(), 'Code/map-recall2-source-data'));
const out: unknown[] = [];
type Crop = {tag: string; bearing: number; lengthM: number; crop: boolean; foliage?: number; washedOut?: number; obliquityDeg?: number; capturedAt?: string; cameraDistM?: number};
for (const id of ids) {
  const dir = `scripts/building-recipes/houses/${id}`;
  const intent = validateLargeIntent(JSON.parse(fs.readFileSync(`${dir}/intent.json`, 'utf8')));
  const facts: BuildingFacts = trustFactsGround(JSON.parse(fs.readFileSync(`${dir}/facts.json`, 'utf8')), sharedTerrain());
  const built = compileBuilding(intent, facts);
  if (built.kind !== 'large') continue;
  const r = built.recipe, resolved = resolveOtherWalls(intent);
  const sides = new Map<number, {bearing: number; areaM2: number; panels: number[]; maxTopM: number; widest: number}>();
  for (const p of built.panels) {
    if (r.panelGroup[p.index] >= 0 || !resolved.windowGrid || isPartyPanel(p)) continue;
    const b = Math.round(bearingOfNormal(p.n)), k = Math.round(b / 15) % 24;
    const s = sides.get(k) ?? {bearing: k * 15, areaM2: 0, panels: [], maxTopM: 0, widest: 0};
    s.areaM2 += p.area; s.panels.push(p.index); s.maxTopM = Math.max(s.maxTopM, p.vMax); s.widest = Math.max(s.widest, p.uMax - p.uMin);
    sides.set(k, s);
  }
  const wallsJson = path.join(sourceData, 'pand-reference-walls', intent.pandId, 'walls.json');
  const crops: Crop[] = fs.existsSync(wallsJson) ? JSON.parse(fs.readFileSync(wallsJson, 'utf8')).walls : [];
  const used = new Set(intent.sources.map(s => path.basename(String(s.image ?? '')).replace(/\.jpg$/, '')));
  const list = [...sides.values()].sort((a, b) => b.areaM2 - a.areaM2).map(s => ({...s, areaM2: Math.round(s.areaM2), maxTopM: +s.maxTopM.toFixed(1), widest: +s.widest.toFixed(1),
    crops: crops.filter(c => c.crop && Math.abs(((c.bearing - s.bearing + 540) % 360) - 180) <= 20).map(c => `${c.tag}${used.has(c.tag) ? '*' : ''} L${c.lengthM} fol${(c.foliage ?? 0).toFixed(2)} obl${c.obliquityDeg} ${c.capturedAt}`)}));
  const row = {id, pand: intent.pandId, address: intent.address.slice(0, 90), groups: intent.walls.length, gridAreaM2: list.reduce((a, s) => a + s.areaM2, 0), sides: list};
  out.push(row);
  console.log(`\n${id} ${row.pand} grid ${row.gridAreaM2} m2 — ${row.address}`);
  for (const s of list.slice(0, 6)) console.log(`  ${String(s.bearing).padStart(3)}° ${String(s.areaM2).padStart(5)} m2 top ${s.maxTopM} widest ${s.widest} panels ${s.panels.length} | ${s.crops.join(' ; ')}`);
}
if (arg('json')) fs.writeFileSync(arg('json'), JSON.stringify(out, null, 1));
