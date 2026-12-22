// Lays the tables of the permits with several separate polygons again, one grid per polygon (placement.ts, note 82b42b7d:
// Orontes West had one table on two strips). The published extract predates that rule, and a whole rebuild would also bring
// in today's permits, which need a review of their own. Only a permit that gains tables changes. Then levels the units.
//   npx tsx scripts/terraces/relay-multi.ts [--check]     --check: write nothing, fail when a permit would gain tables
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { toLocal, type Polygon, type TerracesExtract, type UnitRow } from '../../src/canalRecall/terraces/extract.ts';
import { levelUnits } from '../../src/canalRecall/terraces/level.ts';
import { placeTerrace, type TerraceModelId } from '../../src/canalRecall/terraces/placement.ts';
import { PUBLISHED, STAGING, SurveyProbe } from './build.ts';

const check = process.argv.includes('--check'), probe = new SurveyProbe();
let gained = 0;
for (const dir of [PUBLISHED, STAGING]) {
  const path = `${dir}/index.json`;
  if (!existsSync(path)) continue;
  const before = readFileSync(path, 'utf8'), extract = JSON.parse(before) as TerracesExtract;
  const model = new Map(extract.models.map((m, i) => [m as TerraceModelId, i]));
  const tables = (units: readonly UnitRow[]) => units.filter(u => extract.models[u[0]].startsWith('set-')).length;
  let permits = 0, more = 0;
  for (const t of extract.terraces) {
    if (t.poly.length < 2) continue;
    const anchor = toLocal(t.lng, t.lat);
    const polys: Polygon[] = t.poly.map(p => p.map(ring => ring.map(([x, y]) => [anchor[0] + x / 10, anchor[1] + y / 10] as [number, number])));
    probe.ensure(anchor);
    const units: UnitRow[] = placeTerrace(t.id, t.style, polys, probe.probe).units.map(u => {
      const row: UnitRow = [model.get(u.model)!, Math.round((u.x - anchor[0]) * 10), Math.round((u.y - anchor[1]) * 10), Math.round(((u.yawDeg % 360) + 360) % 360)];
      if (u.colour !== undefined || u.level) row.push(u.colour ?? 0);
      if (u.level) row.push(u.level);
      return row;
    });
    const n = tables(units) - tables(t.units);
    if (n <= 0) continue;
    permits++; more += n; t.units = units;
  }
  gained += more;
  levelUnits(extract, toLocal, p => { probe.ensure(p); return probe.classesAt(p); });
  console.log(`${path}: ${more} more tables on ${permits} permits`);
  if (!check && more) writeFileSync(path, JSON.stringify(extract) + (before.endsWith('\n') ? '\n' : ''));
}
if (check && gained) { console.error('run npx tsx scripts/terraces/relay-multi.ts'); process.exitCode = 1; }
