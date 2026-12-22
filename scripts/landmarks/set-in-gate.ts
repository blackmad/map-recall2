/**
 * The gates the window set-in pass is held to, read on one exported GLB (set-in-parts.ts setInPartsGated): the openings gate
 * (check-glb-openings.ts), the geometry-audit regressions against scripts/landmarks/geometry-audit-baseline.json and the failing
 * glbQuality findings (audit:glb). Counts compare a model with and without the pass; offenders carry a position so the pass can
 * leave the openings next to a new one alone. Quality findings have no position: a new one abandons the pass for the model.
 */
import fs from 'node:fs';
import path from 'node:path';
import {analyseSoup} from '../../src/canalRecall/landmarks/glbQuality';
import {geometryAudit, regressions} from '../../src/canalRecall/landmarks/geometryAudit';
import type {ElevationsFile} from '../../src/canalRecall/landmarks/facadeCompare';
import {LAYERED_SHEET_IDS, loadSoup} from '../audit-glb-quality';
import {measureSoup, overAllowance} from './check-glb-openings';
import {loadMaterialSoup} from './material-soup';
import type {GateReading} from './set-in-parts';

const ROOT = path.resolve(import.meta.dirname, '../..');
const BASELINE = path.join(ROOT, 'scripts/landmarks/geometry-audit-baseline.json');

/** The regression strings' gate key (`opening-floating 9 > baseline 0` -> opening-floating; the new-export coplanar sum -> zfight-new). */
export const regressionKey = (r: string) => r.startsWith('coplanar overlap') ? 'zfight-new' : r.split(' ')[0];

export async function setInGateReading(id: string, file: string): Promise<GateReading> {
  const counts: Record<string, number> = {};
  const offenders: GateReading['offenders'] = [];
  const specFile = path.join(ROOT, 'scripts/landmarks', `${id}-elevations.json`);
  const spec = fs.existsSync(specFile) ? (JSON.parse(fs.readFileSync(specFile, 'utf8')) as ElevationsFile) : undefined;
  const soup = await loadMaterialSoup(file);
  const g = geometryAudit(soup, {facades: spec?.facades, th: LAYERED_SHEET_IDS.has(id) ? {floatTol: 0.10, joinTol: 0.10} : undefined});
  const open = measureSoup(id, soup, g);
  for (const [k, v] of Object.entries(open.counts)) counts[`open:${k}`] = v;
  for (const o of open.offenders) offenders.push({kind: `open:${o.kind}`, at: o.at});

  const base = fs.existsSync(BASELINE) ? (JSON.parse(fs.readFileSync(BASELINE, 'utf8')) as {models: Record<string, Record<string, number>>}).models[id] : undefined;
  for (const r of regressions(g.counts, base)) {
    const k = regressionKey(r);
    counts[`geo:${k}`] = k === 'zfight-new' ? (g.counts['zfight-m2'] ?? 0) + (g.counts['zfight-tight-m2'] ?? 0) : g.counts[k] ?? 1;
  }
  const at = (c: number[]) => c.map(v => +v.toFixed(2)) as [number, number, number];
  for (const i of g.openings.issues) {
    const k = i.kind === 'floating' ? 'opening-floating' : i.kind === 'overhang' ? 'opening-overhang' : 'opening-buried';
    offenders.push({kind: `geo:${k}`, at: at(i.centre)});
    if (i.severity === 'fail' && k !== 'opening-buried') offenders.push({kind: `geo:${k}-fail`, at: at(i.centre)});
  }
  for (const o of g.withinWalls.failing) for (const k of ['opening-outside-parts', 'opening-outside-m2']) offenders.push({kind: `geo:${k}`, at: at(o.centre)});
  for (const p of g.zfight.patches) {
    const kinds = p.near ? (p.tight ? ['zfight-tight-m2', 'zfight-new'] : []) : ['zfight-m2', 'zfight-new'];
    for (const k of kinds) offenders.push({kind: `geo:${k}`, at: at(p.centre)});
  }

  for (const f of analyseSoup(await loadSoup(file)).findings) if (f.severity === 'fail') counts[`quality:${f.kind}`] = 1;
  return {counts, offenders, over: overAllowance(id, open.counts)};
}
