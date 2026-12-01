/**
 * Round 6 audit, dormers in the sky: compiles each pilot face's current lean intent (artifacts/lean-faces/<face>/
 * intent.json, never installed) into a scratch dir and runs the `dormers-on-roof` self-check on the compile's perPand.
 *   node --import tsx scripts/block-face/lean/r6/dormer-audit.ts --out=<dir> [--faces=a,b]
 */
import fs from 'node:fs';
import path from 'node:path';
import {compileFace} from '../../compile.ts';
import {dormersOnRoofCheck} from '../../../../src/canalRecall/blockFace/lean/selfCheck.ts';

const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const out = arg('out') ?? 'artifacts/lean-faces/dormer-audit';
const faces = arg('faces')?.split(',') ?? JSON.parse(fs.readFileSync('review-data/lean-pilot/pilot.json', 'utf8')).faces.map((f: {face: string}) => f.face);
const rows: unknown[] = [];
for (const face of [...new Set<string>(faces)]) {
  const file = path.join('artifacts/lean-faces', face, 'intent.json');
  if (!fs.existsSync(file)) { console.log(`${face}: no lean intent (held before compile)`); rows.push({face, check: null}); continue; }
  try {
    const {report} = await compileFace(face, {intent: JSON.parse(fs.readFileSync(file, 'utf8')), outDir: path.join(out, face)});
    const c = dormersOnRoofCheck(report.perPand);
    console.log(`${face}: ${c.pass ? 'pass' : 'FAIL'} ${c.detail}`);
    rows.push({face, check: c, dormers: report.perPand.filter(p => p.dormers).map(p => ({pand: p.pand.slice(-6), ...p.dormers}))});
  } catch (e) { console.log(`${face}: compile failed ${(e as Error).message.slice(0, 200)}`); rows.push({face, error: (e as Error).message.slice(0, 300)}); }
}
fs.mkdirSync(out, {recursive: true});
fs.writeFileSync(path.join(out, 'audit.json'), JSON.stringify(rows, null, 1) + '\n');
