// Shop bays that stand empty in the normal game. A model with a live shop leaves a hole in its ground floor and the game
// fills it from the prebuilt world cells: a house whose compiled record lacks its bays (or that is in no cell at all)
// shows the hole, a black void. The Gideon corner (Jan van Galenstraat 168, 2026-12-22) looked right with `world=live`
// and stood empty in the game people play. Reads the compiled cells only, so the whole city takes seconds.
//
//   npm run check:empty-bays [-- --landed] [--update]
//
// Bays newer than the cells (retail-bays.json changed since the compile) wait for the integrator's recompile: they are
// listed and pass. `--landed` fails on them too: run it on the tree that lands.
import '../world/useBrowserMath.ts';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { EXTRACT } from '../world/pipeline.ts';
import { readCell, readGlobalStrings } from '../world/cellFiles.ts';
import { rawFeature, styledFeature } from '../../src/canalRecall/world/cellFormat.ts';
import type { RetailBay, RetailBaysExtract } from '../../src/canalRecall/retailBays/types.ts';
import { ratchet } from '../lib/ratchet.ts';
import { emptyBays } from './emptyBays.ts';

const WORLD = path.join(EXTRACT, 'world-v1'), TABLE = path.join(EXTRACT, 'retail-bays.json');

/** The bays each building's compiled record carries, for the buildings asked about; a building in no cell is absent. */
export function compiledBays(ids: ReadonlySet<string>, dir = WORLD): Map<string, readonly RetailBay[]> {
  const index = JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8')) as { cells: Record<string, unknown> };
  const globals = readGlobalStrings(dir), out = new Map<string, readonly RetailBay[]>();
  for (const key of Object.keys(index.cells)) for (const b of readCell(dir, key, globals).buildings) {
    const id = String(b.id).replace(/^.*\./, '');
    if (ids.has(id)) out.set(id, (styledFeature(b, rawFeature(b)).properties as { retailBays?: RetailBay[] }).retailBays ?? []);
  }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const has = (k: string) => process.argv.includes(`--${k}`), file = fileURLToPath(new URL('./check-empty-bays.known.json', import.meta.url));
  const table = JSON.parse(fs.readFileSync(TABLE, 'utf8')) as RetailBaysExtract;
  const faults = emptyBays(table.bays, compiledBays(new Set(Object.keys(table.bays))));
  const index = JSON.parse(fs.readFileSync(path.join(WORLD, 'index.json'), 'utf8')) as { sources: Record<string, string> };
  const waiting = index.sources['public/data/extracts/amsterdam/retail-bays.json'] !== createHash('sha256').update(fs.readFileSync(TABLE)).digest('hex');
  const known = JSON.parse(fs.readFileSync(file, 'utf8')) as { note: string; bays: Record<string, number> };
  // A house in no cell stays empty after a recompile too, so only the others can be waiting for one.
  const held = faults.filter(f => waiting && f.why === 'not compiled'), now = Object.fromEntries(faults.filter(f => has('landed') || !held.includes(f)).map(f => [f.pand, f.bays]));
  console.log(`${faults.length} of ${Object.keys(table.bays).length} shop buildings stand empty in the compiled world`);
  for (const f of faults) console.log(`  ${f.pand} ${f.model}: ${f.bays} bay${f.bays > 1 ? 's' : ''}, ${f.why}${held.includes(f) ? ' (waits for npm run world:compile)' : ''}`);
  if (has('update')) fs.writeFileSync(file, `${JSON.stringify({ ...known, bays: ratchet(known.bays, now).next }, null, 1)}\n`);
  const fails = ratchet(has('update') ? ratchet(known.bays, now).next : known.bays, now).fails;
  for (const f of fails) console.log(`FAIL ${f.key}: ${f.why}`);
  if (fails.length) process.exitCode = 1;
}
