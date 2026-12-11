/**
 * Row seeds for the measured period walls (look/wallRows.ts, look/measuredWalls.ts) and for runs (`?wallRuns=1`,
 * look/wallFamilies.ts), stamped into the building-facts tiles as `rows: [[<row seed>, <index into
 * Object.keys(buildings)>, ...], ...]` next to `buildings` (decodeWallRows), and `runWalls: {<row seed>: <hex>}`, the
 * measured wall of a run with a measured member (wallFamilies.ts runEvidence: painted only on two or more agreeing
 * readings, else the median measured brick; decodeWallRunHexes).
 *
 *   node --import tsx scripts/look/build-wall-rows.ts [--publish] [--legacy]
 *
 * Runs (lane wall-runs-20261211): an Ordekaart design-unit segment (design-units-v1/segments.json, two or more members)
 * is one run and overrides the party-wall rows of its members; a party-wall row also breaks where neighbouring heights
 * differ by more than RUN_EAVES_BREAK_M (the street-ensembles rule), as well as on the year gap. `--legacy` stamps the old
 * rows (party walls and years only, no runWalls).
 *
 * Reads every building-tiles z14 feature (outer ring, height) and the year the runtime stamps from building-facts; writes
 * the stamped tiles to public/data/extracts/amsterdam/staging/building-facts-rows/ and reports coverage (all and pre-1945),
 * row sizes, year spans and the byte cost against the published tiles; --publish copies them over building-facts/ (the
 * tiles' other keys are kept as they are). Publishing is the integrator's.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { RUN_EAVES_BREAK_M, decodeWallRows, partyWallPairs, rowSeedKey, wallRows } from '../../src/canalRecall/look/wallRows.ts';
import { PAINTED_FAMILIES, resetWallRunsFlag, runEvidence, wallFamilyFor } from '../../src/canalRecall/look/wallFamilies.ts';
import TABLE from '../../src/canalRecall/look/wall-families.json' with { type: 'json' };
const fullId = (short: string) => short.startsWith('P') ? `NL.IMBAG.Pand.${short.slice(1)}` : short;
import { EXTRACT, loadCity } from './cityIndex.ts';

const legacy = process.argv.includes('--legacy');
const city = loadCity();
const t0 = Date.now();
const pairs = partyWallPairs(city);
const segments = new Map<string, string>();
if (!legacy) for (const s of (JSON.parse(fs.readFileSync(path.join(EXTRACT, 'design-units-v1/segments.json'), 'utf8')) as { segments: { seed: string; members: string[] }[] }).segments)
  if (s.members.length >= 2) for (const m of s.members) segments.set(`NL.IMBAG.Pand.${m}`, s.seed);
// Options: --eaves=0 drops the height rule; --segments=join|override|none. Default join: measured on the street-ensembles
// gate (scripts/check-street-ensembles.ts), override (a segment cuts its members out of their row, the brief's wording)
// split one campaign into its Ordekaart units and dropped the share of one-family ensembles from 91.5 % to 64.6 %.
const eavesArg = process.argv.find(a => a.startsWith('--eaves='))?.slice(8), segArg = process.argv.find(a => a.startsWith('--segments='))?.slice(11) ?? 'join';
const rows = legacy ? wallRows(city, pairs) : wallRows(city, pairs, undefined, { ...(eavesArg === '0' ? {} : { eavesBreakM: RUN_EAVES_BREAK_M }), ...(segArg === 'none' ? {} : { segments, segmentMode: segArg === 'join' ? 'join' as const : 'override' as const }) });
if (!legacy) console.log(`options: eaves ${eavesArg === '0' ? 'off' : RUN_EAVES_BREAK_M + ' m'}, segments ${segArg}`);
const byId = new Map(city.map(b => [b.id, b]));
const pct = (v: number[], p: number) => v[Math.min(v.length - 1, Math.floor(p * v.length))];
const share = (a: number, b: number) => `${(100 * a / Math.max(1, b)).toFixed(1)} %`;

/** Coverage of one row map: all buildings, pre-1945 dated, sizes, year spans, from segments. */
function coverage(label: string, map: Map<string, string>) {
  const members = new Map<string, string[]>();
  for (const [id, seed] of map) (members.get(seed) ?? members.set(seed, []).get(seed)!).push(id);
  const sizes = [...members.values()].map(m => m.length).sort((a, b) => a - b);
  const spans = [...members.values()].map(m => { const ys = m.map(id => byId.get(id)!.year).filter((y): y is number => y !== null); return ys.length ? Math.max(...ys) - Math.min(...ys) : 0; }).sort((a, b) => a - b);
  const pre = city.filter(b => b.year !== null && b.year < 1945), preIn = pre.filter(b => map.has(b.id)).length;
  console.log(`${label}: in a run ${map.size} of ${city.length} (${share(map.size, city.length)}); pre-1945 dated ${preIn} of ${pre.length} (${share(preIn, pre.length)})`);
  console.log(`${label}: runs ${members.size}: size p50 ${pct(sizes, 0.5)} p90 ${pct(sizes, 0.9)} p99 ${pct(sizes, 0.99)} max ${sizes[sizes.length - 1]}; year span p50 ${pct(spans, 0.5)} p90 ${pct(spans, 0.9)} max ${spans[spans.length - 1]}`);
  return members;
}
console.log(`buildings ${city.length}; party-wall pairs ${pairs.length}; segment members ${segments.size} (${Date.now() - t0} ms)`);
if (!legacy) coverage('old rows (party wall + year)', wallRows(city, pairs));
const members = coverage(legacy ? 'rows' : `runs (party wall + year${eavesArg === '0' ? '' : ' + eaves'}, segments ${segArg})`, rows);

// Evidence (wall-families.json `pands`): runEvidence's rule, painted only on agreeing readings, else the median brick.
const runWalls = new Map<string, string>();
if (!legacy) {
  let paintedRuns = 0, brickRuns = 0, kept = 0, overridden = 0, measuredInRuns = 0;
  for (const [seed, ids] of members) {
    const e = runEvidence(ids);
    measuredInRuns += e.measured; kept += e.paintKept; overridden += e.paintOverridden;
    if (e.value) { runWalls.set(seed, e.value); if (e.paintKept) paintedRuns++; else brickRuns++; }
  }
  const pands = (TABLE as { pands: Record<string, [string, string]> }).pands;
  const inCity = new Set(city.map(b => b.id.replace('NL.IMBAG.Pand.', '')));
  const paintedAll = Object.entries(pands).filter(([, r]) => PAINTED_FAMILIES.has(r[1] as never));
  const paintedLoose = paintedAll.filter(([id]) => inCity.has(id) && !rows.has(`NL.IMBAG.Pand.${id}`)).length;
  console.log(`measured pands ${Object.keys(pands).length} (painted or rendered ${paintedAll.length}); measured members of runs ${measuredInRuns}`);
  console.log(`runs with a measured wall: ${runWalls.size} (${[...runWalls.keys()].reduce((n, s) => n + members.get(s)!.length, 0)} pands): painted or rendered runs ${paintedRuns}, brick runs ${brickRuns}`);
  console.log(`painted or rendered readings in runs: kept (carry a painted run) ${kept}, overridden (take the run's brick) ${overridden}; in no run (kept as today) ${paintedLoose}`);
  // City-wide: the family the default path draws for every dated pre-1945 pand, today and under `?wallRuns=1`.
  let drawn = 0, changedFamily = 0, paintedToday = 0, paintedUnderRuns = 0, paintedMeasuredToday = 0, paintedMeasuredRuns = 0;
  for (const b of city) {
    if (b.year === null || b.year >= 1945) continue;
    const seed = rows.get(b.id), value = seed ? runWalls.get(seed) ?? null : null;
    resetWallRunsFlag(false); const today = wallFamilyFor(b.id, b.id, b.year, 'c19', b.centre);
    resetWallRunsFlag(true); const next = wallFamilyFor(b.id, b.id, b.year, 'c19', b.centre, seed ?? null, value);
    if (!today || !next) continue;
    drawn++; if (today.family !== next.family) changedFamily++;
    if (today.painted) { paintedToday++; if (today.source === 'measured') paintedMeasuredToday++; }
    if (next.painted) { paintedUnderRuns++; if (next.source === 'measured' || next.source === 'run-measured') paintedMeasuredRuns++; }
  }
  resetWallRunsFlag(undefined);
  console.log(`dated pre-1945 pands drawn by the family path ${drawn}: family changes under wallRuns ${changedFamily} (${share(changedFamily, drawn)}); painted or rendered fronts today ${paintedToday} (measured ${paintedMeasuredToday}), under wallRuns ${paintedUnderRuns} (from a measurement ${paintedMeasuredRuns}; the rest are pands in no run, drawn as today)`);
}

const factRoot = path.join(EXTRACT, 'building-facts/14'), staging = path.join(EXTRACT, 'staging/building-facts-rows/14');
let before = 0, after = 0, stamped = 0, changed = 0, compared = 0;
const seedKeys = new Map<string, string>();
const keyOf = (seed: string) => seedKeys.get(seed) ?? seedKeys.set(seed, rowSeedKey(seed)).get(seed)!;
for (const x of fs.readdirSync(factRoot)) for (const f of fs.readdirSync(path.join(factRoot, x))) {
  const file = path.join(factRoot, x, f), bytes = fs.readFileSync(file);
  const tile = JSON.parse((bytes[0] === 0x1f ? zlib.gunzipSync(bytes) : bytes).toString('utf8'));
  // Compact: [seed key, index into Object.keys(tile.buildings), ...] per row present in this tile.
  const keys = Object.keys(tile.buildings ?? {}), groups = new Map<string, number[]>(), walls: Record<string, string> = {};
  keys.forEach((short, index) => {
    const seed = rows.get(fullId(short));
    if (!seed) return;
    const key = keyOf(seed);
    (groups.get(key) ?? groups.set(key, []).get(key)!).push(index);
    const hex = runWalls.get(seed);
    if (hex) walls[key] = hex;
  });
  // Diff against the published seeds: pands that gained, lost or changed their seed.
  const old = decodeWallRows(tile.buildings ?? {}, tile.rows);
  for (const short of keys) {
    const seed = rows.get(fullId(short)), was = old.get(short) ?? null, now = seed ? keyOf(seed) : null;
    if (was !== null || now !== null) { compared++; if (was !== now) changed++; }
  }
  const out = [...groups].map(([key, idx]) => [key, ...idx]);
  const { rows: _old, runWalls: _oldWalls, ...rest } = tile;
  const next = { ...rest, ...(out.length ? { rows: out } : {}), ...(Object.keys(walls).length ? { runWalls: walls } : {}) };
  stamped += out.reduce((n, r) => n + r.length - 1, 0);
  const gz = zlib.gzipSync(JSON.stringify(next), { level: 9 });
  before += bytes.length; after += gz.length;
  fs.mkdirSync(path.join(staging, x), { recursive: true });
  fs.writeFileSync(path.join(staging, x, f), gz);
}
console.log(`facts tiles stamped: ${stamped} row entries; pands whose seed differs from the published tiles ${changed} of ${compared} with a seed either side; bytes ${(before / 1e6).toFixed(2)} MB published -> ${(after / 1e6).toFixed(2)} MB staged`);
if (process.argv.includes('--publish')) {
  for (const x of fs.readdirSync(staging)) for (const f of fs.readdirSync(path.join(staging, x))) fs.copyFileSync(path.join(staging, x, f), path.join(factRoot, x, f));
  console.log('published -> building-facts/');
}
