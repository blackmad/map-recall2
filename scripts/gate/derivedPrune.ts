/**
 * Pruning for the per-item memory (scripts/gate/derived.ts). It lives apart from that module because it reads file
 * times, and a gate unit that loads code reading file times is not cached (scripts/gate/results.ts): the audits
 * load derived.ts, only the gate runner loads this.
 */
import { existsSync, readdirSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { DERIVED_DIR } from './derived.ts';

/** Forget the files (one per kind and code key) nobody has asked in `days` days: a hit touches its file. Returns how many went. */
export function prune(days = 7, dir = DERIVED_DIR, now = Date.now()): number {
  let gone = 0;
  const walk = (at: string) => {
    let names: string[];
    try { names = readdirSync(at); } catch { return; }
    for (const name of names) {
      const path = join(at, name);
      let stat;
      try { stat = statSync(path); } catch { continue; }
      if (stat.isDirectory()) walk(path);
      else if (now - stat.mtimeMs > days * 86_400_000) { try { rmSync(path); gone += 1; } catch { /* someone else's turn */ } }
    }
  };
  if (existsSync(dir)) walk(dir);
  return gone;
}
