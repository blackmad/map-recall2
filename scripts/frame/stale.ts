/**
 * Why a change might not show in the default game although the code is right: a committed bundle built before the last
 * source edit, or a building input newer than the compiled world cells the game loads.
 */
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

/** The stale bundles scripts/check-bundles-fresh.ts names, or null when all match. About 10 s. */
export function staleBundles(root: string): string | null {
  const r = spawnSync(process.execPath, ['--import', 'tsx', 'scripts/check-bundles-fresh.ts'], { cwd: root, encoding: 'utf8' });
  return r.status === 0 ? null : (r.stdout.trim() || r.stderr.trim().slice(-600));
}

/** World cell inputs that changed since the cells were compiled (world-v1/index.json `sources`). */
export async function staleWorldInputs(root: string): Promise<string[]> {
  const index = JSON.parse(fs.readFileSync(path.join(root, 'public/data/extracts/amsterdam/world-v1/index.json'), 'utf8')) as { sources: Record<string, string> };
  const stale = Object.entries(index.sources).filter(([rel]) => rel.endsWith('.json')).filter(([rel, sha]) => {
    const file = path.join(root, rel);
    return (fs.existsSync(file) ? crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex') : 'absent') !== sha;
  }).map(([rel]) => path.basename(rel));
  const { CODE, inputHash } = await import('../world/pipeline.ts');
  if (index.sources.code && inputHash(CODE) !== index.sources.code) stale.push('the building code (CODE in scripts/world/pipeline.ts)');
  return stale;
}
