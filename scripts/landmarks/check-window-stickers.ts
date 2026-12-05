/**
 * Sticker-window ratchet (lane window-setin-20261205): per installed model GLB the share of its glass panes that are stickers (proud
 * of or flush with their wall, no reveal; windowGridAudit.ts `stickerFrac`), held to scripts/landmarks/window-sticker-baseline.json.
 *
 *   node --import tsx scripts/landmarks/check-window-stickers.ts [--id=a,b]   # gate (exit 1 on a rise, a new model over 20 %, or a stale entry)
 *   node --import tsx scripts/landmarks/check-window-stickers.ts --write      # LOWER entries to today's shares and record new models (never raises)
 *   node --import tsx scripts/landmarks/check-window-stickers.ts --write --seed   # one-off: also record models over NEW_MODEL_MAX at today's share
 *
 * A model in the baseline fails when its share rises past its entry; a model without an entry (a new export) fails above
 * NEW_MODEL_MAX. A share below its entry is stale until `--write` lowers it, so the file only moves down. The window set-in pass
 * (set-in-parts.ts) is the usual way down. Shares are kept to three decimals; the GLB hash caches each measurement.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {measureWindowGrid} from '../../src/canalRecall/landmarks/windowGridAudit';
import {loadMaterialSoup} from './material-soup';

const ROOT = path.resolve(import.meta.dirname, '../..');
const MODELS = path.join(ROOT, 'public/canal-drive/models');
export const BASELINE = path.join(ROOT, 'scripts/landmarks/window-sticker-baseline.json');
const CACHE_DIR = path.join(ROOT, '.cache/window-stickers');
const CHECK_VERSION = 1; // bump when windowGridAudit's sticker reading changes (invalidates the cache)
/** Largest sticker share a model without a baseline entry may ship with. */
export const NEW_MODEL_MAX = 0.2;

export type Baseline = {generated: string; note: string; models: Record<string, number>};
export const share = (x: number) => Math.round(x * 1000) / 1000;

/** Pure verdict, unit-tested: over the entry (or over NEW_MODEL_MAX without one) fails; under the entry is stale. */
export function verdict(today: number, entry: number | undefined): 'ok' | 'over' | 'new-over' | 'stale' {
  if (entry === undefined) return today > NEW_MODEL_MAX ? 'new-over' : 'ok';
  if (today > entry) return 'over';
  return today < entry ? 'stale' : 'ok';
}

/** `--write`: entries only go down; a model without one is recorded when it is within NEW_MODEL_MAX (else it stays failing). */
export function lowered(today: number, entry: number | undefined): number | undefined {
  if (entry === undefined) return today <= NEW_MODEL_MAX ? today : undefined;
  return Math.min(today, entry);
}

async function measure(file: string): Promise<number> {
  const key = crypto.createHash('sha1').update(fs.readFileSync(file)).update(String(CHECK_VERSION)).digest('hex').slice(0, 16);
  const cf = path.join(CACHE_DIR, `${path.basename(file, '.glb')}.${key}.json`);
  if (fs.existsSync(cf)) return JSON.parse(fs.readFileSync(cf, 'utf8')).share;
  const s = share(measureWindowGrid(await loadMaterialSoup(file)).stickerFrac);
  fs.mkdirSync(CACHE_DIR, {recursive: true});
  for (const old of fs.readdirSync(CACHE_DIR)) if (old.startsWith(`${path.basename(file, '.glb')}.`) && old !== path.basename(cf)) fs.rmSync(path.join(CACHE_DIR, old));
  fs.writeFileSync(cf, JSON.stringify({share: s}));
  return s;
}

async function main() {
  const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
  const ids = arg('id')?.split(',');
  const base: Baseline = fs.existsSync(BASELINE) ? JSON.parse(fs.readFileSync(BASELINE, 'utf8')) : {generated: '', note: '', models: {}};
  const files = fs.readdirSync(MODELS).filter(f => f.endsWith('.glb') && !/\.lod\d\.glb$/.test(f)).map(f => f.replace(/\.glb$/, '')).filter(id => !ids || ids.includes(id)).sort();
  const today = new Map<string, number>();
  for (const id of files) {
    try { today.set(id, await measure(path.join(MODELS, `${id}.glb`))); } catch (e) { console.log(`skipped ${id}: ${(e as Error).message}`); }
  }
  if (process.argv.includes('--write')) {
    const models: Record<string, number> = ids ? {...base.models} : {};
    const seed = process.argv.includes('--seed');
    for (const [id, s] of today) { const v = seed && base.models[id] === undefined ? s : lowered(s, base.models[id]); if (v !== undefined) models[id] = v; else delete models[id]; }
    const sorted = Object.fromEntries(Object.entries(models).sort(([a], [b]) => a.localeCompare(b)));
    const note = base.note || 'Sticker share per model (windowGridAudit stickerFrac, 3 dp). Ratchet: lowered by --write only; a new model may ship at most 0.2. scripts/landmarks/check-window-stickers.ts';
    fs.writeFileSync(BASELINE, `${JSON.stringify({generated: new Date().toISOString().slice(0, 10), note, models: sorted}, null, 1)}\n`);
    console.log(`Wrote ${path.relative(ROOT, BASELINE)} (${Object.keys(sorted).length} models)`);
    return;
  }
  let failed = 0, stale = 0;
  for (const [id, s] of today) {
    const v = verdict(s, base.models[id]);
    if (v === 'over') { failed++; console.log(`FAIL ${id}: sticker share ${s} > baseline ${base.models[id]}`); }
    else if (v === 'new-over') { failed++; console.log(`FAIL ${id}: sticker share ${s} > ${NEW_MODEL_MAX} for a model without a baseline entry (set its windows into the wall: set-in-parts.ts)`); }
    else if (v === 'stale') { stale++; console.log(`STALE ${id}: sticker share ${s} < baseline ${base.models[id]} (lower with --write)`); }
  }
  if (!ids) for (const id of Object.keys(base.models)) if (!today.has(id)) { stale++; console.log(`STALE ${id}: baseline entry for a model that is not installed`); }
  console.log(`${today.size} models: ${today.size - failed - stale} ok, ${failed} over, ${stale} stale`);
  if (failed || stale) process.exit(1);
}

if (process.argv[1]?.endsWith('check-window-stickers.ts')) await main();
