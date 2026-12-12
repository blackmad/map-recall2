/**
 * Audit kit-retail variant GLBs (`.kr.glb`) the way block-face/compile.ts audits a face: the landmark geometry audit
 * (geometryAudit) and the install gate's `regressions` (a new export: no baseline). Tabulates zfight / zfight-tight m²,
 * opening-outside, open loops (holes) and the material pairs of the z-fight patches.
 *
 *   node --import tsx scripts/kit-retail/audit-variants.ts [--dir=public/canal-drive/models/ordinary-buildings/chunks]
 *        [--glob=.kr.glb] [--faces=a,b] [--out=artifacts/kit-retail/variant-audit.json]
 *   --staged=<stage-dir>: audit <stage-dir>/<face>/after/chunk.glb instead (and print each report.json `passed`).
 */
import fs from 'node:fs';
import path from 'node:path';
import {geometryAudit, regressions} from '../../src/canalRecall/landmarks/geometryAudit.ts';
import {analyseSoup, DEFAULT_THRESHOLDS} from '../../src/canalRecall/landmarks/glbQuality.ts';
import {loadMaterialSoup} from '../landmarks/material-soup.ts';
import {loadSoup} from '../audit-glb-quality.ts';

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const staged = arg('staged');
const dir = arg('dir') ?? 'public/canal-drive/models/ordinary-buildings/chunks';
let targets: {face: string; file: string; report?: string}[];
if (staged) targets = fs.readdirSync(staged).filter(f => fs.existsSync(path.join(staged, f, 'after', 'chunk.glb'))).map(f => ({face: f, file: path.join(staged, f, 'after', 'chunk.glb'), report: path.join(staged, f, 'after', 'report.json')}));
else targets = fs.readdirSync(dir).filter(f => f.endsWith('.kr.glb')).map(f => ({face: f.replace(/^chunk-face-/, '').replace(/\.kr\.glb$/, ''), file: path.join(dir, f)}));
const only = arg('faces')?.split(',');
if (only) targets = targets.filter(t => only.includes(t.face));
targets.sort((a, b) => a.face.localeCompare(b.face));

const rows = [];
for (const t of targets) {
  const g = geometryAudit(await loadMaterialSoup(t.file));
  const grown = regressions(g.counts, undefined);
  const holes = (analyseSoup(await loadSoup(t.file), DEFAULT_THRESHOLDS as any) as any).holes;
  const pairs = new Map<string, number>();
  for (const p of g.zfight.patches) if (!p.hidden && !p.sameMaterial && (!p.near || p.tight)) { const k = [...p.materials].sort().join('|'); pairs.set(k, (pairs.get(k) ?? 0) + p.area); }
  const reportPassed = t.report && fs.existsSync(t.report) ? JSON.parse(fs.readFileSync(t.report, 'utf8')).passed : undefined;
  const row = {face: t.face, zfightM2: g.counts['zfight-m2'], zfightTightM2: g.counts['zfight-tight-m2'], outsideParts: g.counts['opening-outside-parts'], outsideM2: g.counts['opening-outside-m2'],
    floatingFail: g.counts['opening-floating-fail'], overhangFail: g.counts['opening-overhang-fail'], holeLoops: holes.loops, largestHoleM: holes.details?.length ? +Math.max(...holes.details.map((d: any) => d.perimeter)).toFixed(2) : 0,
    gateFail: grown.length > 0, regressions: grown, ...(reportPassed !== undefined ? {reportPassed} : {}),
    pairs: [...pairs].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => `${k} ${v.toFixed(1)}`)};
  rows.push(row);
  console.log(`${t.face.padEnd(24)} zf ${String(row.zfightM2).padStart(6)} tight ${String(row.zfightTightM2).padStart(6)} outside ${row.outsideParts}/${row.outsideM2} float ${row.floatingFail} overhang ${row.overhangFail} holes ${row.holeLoops} (max ${row.largestHoleM} m) ${row.gateFail ? 'FAIL' : 'pass'}${reportPassed !== undefined ? ` report.passed=${reportPassed}` : ''} | ${row.pairs.slice(0, 3).join('; ')}`);
}
const failing = rows.filter(r => r.gateFail);
console.log(`${failing.length} of ${rows.length} variants fail the new-export geometry gate`);
const out = arg('out');
if (out) { fs.mkdirSync(path.dirname(out), {recursive: true}); fs.writeFileSync(out, JSON.stringify({rows}, null, 1) + '\n'); }
