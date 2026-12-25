// Awnings a passer-by would bump into, or that stick out past their wall, city-wide (David 2026-12-25, Willem de
// Zwijgerlaan: "real awning gap?"; ride note Café Pollux). Hand-made models against a list that may only shrink, and the
// live shops of two shopping tiles, where none may hang low (awningFit.ts).
//   node --import tsx scripts/awnings/census.ts [--update] [--only=<model id>,...] [--list] [--models]
import fs from 'node:fs';
import path from 'node:path';
import { ratchet } from '../lib/ratchet.js';
import type { FoundAwning } from '../../src/canalRecall/awningCensus.js';
import { GATE_TILES, isLow, liveAwnings } from './live.js';
import { MODELS_DIR, modelAwnings } from './models.js';

const ROOT = path.resolve(import.meta.dirname, '../..'), KNOWN = path.join(import.meta.dirname, 'census.known.json');
/** Lower than this over the model's own zero (its street can lie 0.2 m off it), or this far past the last wall behind it. */
const LOW_M = 2, PAST_M = 0.25;
const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3), has = (k: string) => process.argv.includes(`--${k}`);
const only = arg('only')?.split(',');
const ids = only ?? (JSON.parse(fs.readFileSync(path.join(ROOT, 'src/canalRecall/landmarks/manualCatalogue.json'), 'utf8')) as { id: string }[]).map(m => m.id).sort();
const found: Record<string, FoundAwning[]> = {}, now: Record<string, number> = {};
for (const id of ids) {
  const file = path.join(MODELS_DIR, `${id}.glb`); if (!fs.existsSync(file)) continue;
  const a = await modelAwnings(file); if (a.length) found[id] = a;
  const low = a.filter(w => w.footM < LOW_M).length, past = a.filter(w => w.pastM > PAST_M).length;
  if (low) now[`low ${id}`] = low; if (past) now[`past its wall ${id}`] = past;
}
console.log(`${Object.values(found).flat().length} awning-like sheets on ${Object.keys(found).length} hand-made models`);
if (has('list')) console.log(JSON.stringify(found));
if (!only) {
  const known = fs.existsSync(KNOWN) ? JSON.parse(fs.readFileSync(KNOWN, 'utf8')) as Record<string, number> : null, { fails, next } = ratchet(known, now);
  if (has('update') || !known) fs.writeFileSync(KNOWN, `${JSON.stringify(next, null, 1)}\n`);
  else for (const f of fails) { console.error(`awnings: ${f.key}: ${f.why}`); process.exitCode = 1; }
  if (!has('models')) {
    const live = await liveAwnings(GATE_TILES), low = live.filter(isLow);
    console.log(`${live.length} live awnings in the gate's tiles, ${live.filter(r => r.rolled).length} rolled up, ${low.length} too low`);
    for (const r of low) { console.error(`awnings: ${r.seed} hangs ${r.footM.toFixed(2)} m over the pavement`); process.exitCode = 1; }
  }
}
