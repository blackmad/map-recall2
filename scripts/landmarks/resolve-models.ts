/**
 * Face resolver on shipped GLBs: cuts away every face that lies on, or less than 3 cm behind, another one (faceResolver.ts), and proves the
 * result with the geometry audit's own coplanar measure.
 *
 *   node --import tsx scripts/landmarks/resolve-models.ts --id=a,b [--out=dir | --write]
 *   node --import tsx scripts/landmarks/resolve-models.ts --from-report=artifacts/zfight-audit/report.json --shard=0/4 --out=dir   every model with flicker
 * `--write` replaces a shipped GLB only when it passes: flicker gone, no hole, no opening count of check-glb-openings.ts higher; --out also writes <dir>/proof-<shard>.json.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {proven, resolveFile, resolveLine} from './resolve-file';
import {updateRecords, type Rewritten} from './resolve-records';
import {listModels} from './zfight-survey';

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const [shard, of] = (arg('shard') ?? '0/1').split('/').map(Number), report = arg('from-report');
const flagged = report ? (JSON.parse(fs.readFileSync(report, 'utf8')).models as {id: string; total: number}[]).filter(m => m.total > 0).map(m => m.id) : [];
const ids = (arg('id')?.split(',') ?? flagged).filter((_, i) => i % of === shard), rows: Record<string, unknown> = {}, write = process.argv.includes('--write'), out = arg('out') ?? 'artifacts/resolved';
if (!write) fs.mkdirSync(out, {recursive: true});
const all = new Map(listModels('all').map(m => [m.id, m.file]));
const rewritten: Rewritten[] = [];
for (const id of ids) {
  const file = all.get(id); if (!file) throw new Error(`Unknown model: ${id}`);
  const t = Date.now(), staged = path.join(write ? os.tmpdir() : out, `${id}.glb`), r = await resolveFile(id, file, staged);
  if (write) { if (proven(r)) { fs.copyFileSync(staged, file); rewritten.push({id, file, triangles: r.trianglesAfter}); } fs.rmSync(staged); }
  rows[id] = {...r, ok: proven(r), set: file.includes('ordinary-buildings') ? 'ordinary' : 'landmark'};
  if (!write) fs.writeFileSync(path.join(out, `proof-${shard}.json`), JSON.stringify(rows, null, 1));
  console.log(`${resolveLine(id, r)}, ${Date.now() - t} ms`);
}
if (rewritten.length) {
  updateRecords(rewritten);
  console.log(`${rewritten.length} files rewritten with their records. Next: npm run build:landmark-lods -- --only=<ids> (and -- --ordinary --only=<ids>), npm run check:model-flicker -- --update.`);
}
