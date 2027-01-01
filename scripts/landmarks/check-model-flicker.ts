/**
 * No two faces on one plane, in any building model (docs/reports/face-resolver.md): a GLB may show at most 0.5 m2 of faces less than 3 cm
 * apart that look the same way in different materials (geometryAudit.ts auditZFight), which the graphics card cannot keep apart.
 *
 *   npm run check:model-flicker                     # every landmark and ordinary-building GLB
 *   npm run check:model-flicker -- --id=valley      # some models, with the worst patches
 *   npm run check:model-flicker -- --update         # lower the known list; it never grows
 *
 * The models that still flickered on 25 December 2026 are listed in model-flicker.known.json (m2 per model). A model outside the list has no
 * allowance: run `node --import tsx scripts/landmarks/resolve-models.ts --id=<id> --write` on it, or fix its builder. A verdict is remembered
 * by the GLB's content (scripts/gate/derived.ts), so a run costs only the models that changed.
 */
import {spawn} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {auditZFight} from '../../src/canalRecall/landmarks/geometryAudit';
import {codeKey, Derived, fileKey} from '../gate/derived';
import {ratchet} from '../lib/ratchet';
import {loadMaterialSoup} from './material-soup';
import {flicker} from './resolve-file';
import {listModels} from './zfight-survey';

export const FLICKER_LIMIT_M2 = 0.5;
const KNOWN = path.join(import.meta.dirname, 'model-flicker.known.json'), SELF = 'scripts/landmarks/check-model-flicker.ts';

/** Only the models over the limit, to a tenth of a square metre. */
export const faults = (m2: Readonly<Record<string, number>>): Record<string, number> =>
  Object.fromEntries(Object.entries(m2).filter(([, v]) => v > FLICKER_LIMIT_M2).sort(([a], [b]) => a.localeCompare(b)).map(([id, v]) => [id, +v.toFixed(1)]));

const arg = (name: string) => process.argv.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3);

async function measure(models: ReturnType<typeof listModels>): Promise<Record<string, number>> {
  const memo = new Derived<number>('model-flicker', codeKey({closures: ['src/canalRecall/landmarks/geometryAudit.ts', 'scripts/landmarks/material-soup.ts']}).key), out: Record<string, number> = {};
  for (const m of models) out[m.id] = await memo.through([fileKey(m.file)], async () => flicker(await loadMaterialSoup(m.file)), m.id);
  return out;
}

/** One child process per core: the audit is plain computing, and a single process would take a quarter of an hour on a cold memory. */
async function measureAll(jobs: number): Promise<Record<string, number>> {
  const parts = await Promise.all(Array.from({length: jobs}, (_, i) => new Promise<Record<string, number>>((done, fail) => {
    const child = spawn(process.execPath, ['--import', 'tsx', SELF, `--shard=${i}/${jobs}`], {stdio: ['ignore', 'pipe', 'inherit']});
    let text = '';
    child.stdout.on('data', d => { text += d; });
    child.on('error', fail);
    child.on('close', code => { if (code) fail(new Error(`shard ${i} ended with ${code}`)); else done(JSON.parse(text)); });
  })));
  return Object.assign({}, ...parts);
}

async function main(): Promise<void> {
  const models = listModels('all'), shard = arg('shard')?.split('/').map(Number), ids = arg('id')?.split(',');
  if (shard) { process.stdout.write(JSON.stringify(await measure(models.filter((_, i) => i % shard[1] === shard[0])))); return; }
  const known: Record<string, number> | null = fs.existsSync(KNOWN) ? JSON.parse(fs.readFileSync(KNOWN, 'utf8')) : null;
  if (ids) {
    for (const id of ids) {
      const model = models.find(m => m.id === id);
      if (!model) throw new Error(`no such model: ${id}`);
      const z = auditZFight(await loadMaterialSoup(model.file), undefined, undefined, true), total = z.area + z.tightArea;
      console.log(`${id}: ${total.toFixed(2)} m2${known?.[id] ? `, known ${known[id]}` : ''}`);
      for (const p of z.patches.filter(p => !p.sameMaterial && (!p.near || p.tight)).slice(0, 8)) console.log(`  ${p.materials.join(' / ')} ${p.area.toFixed(2)} m2, ${(p.gap * 100).toFixed(1)} cm apart at ${p.centre.map(v => v.toFixed(1)).join(',')}`);
      if (total > FLICKER_LIMIT_M2 && total > (known?.[id] ?? 0) + 0.1) process.exitCode = 1;
    }
    return;
  }
  const now = faults(await measureAll(Number(arg('jobs') ?? Math.min(4, os.availableParallelism())))), {fails, next} = ratchet(known, now, 0.1);
  const sum = (r: Record<string, number>) => Object.values(r).reduce((s, v) => s + v, 0).toFixed(0);
  if (process.argv.includes('--update')) { fs.writeFileSync(KNOWN, `${JSON.stringify(next, null, 1)}\n`); console.log(`known list: ${Object.keys(next).length} models, ${sum(next)} m2`); }
  const bad = process.argv.includes('--update') ? fails.filter(f => f.kind !== 'fixed') : fails;
  for (const f of bad) console.error(`${f.kind}: ${f.key}: ${f.why}`);
  console.log(`model flicker: ${Object.keys(now).length} of ${models.length} models over ${FLICKER_LIMIT_M2} m2, ${sum(now)} m2 in all`);
  if (bad.length) { console.error('Run scripts/landmarks/resolve-models.ts --id=<id> --write on a new or worse model; the list never grows.'); process.exitCode = 1; }
}

if (process.argv[1]?.endsWith('check-model-flicker.ts')) await main();
