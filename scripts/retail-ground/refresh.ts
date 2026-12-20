/**
 * Wave 3A (fresher shop tenants, TODO "Fresher shop tenants" #2):
 * Monthly retail tenant refresh orchestrator (`npm run retail:refresh` once wired in package.json).
 *
 * Refreshes open tenant sources in order, then runs staleness.ts and prints + writes a
 * structured before/after diff of changed shops:
 *   1. Gemeenteblad "(Nieuw)" exploitatievergunning notices (fetch-gemeenteblad.ts)
 *   2. Amsterdam horeca licence register (fetch-horeca.ts)
 *   3. All the Places chain locations (fetch-atp.ts)
 *   4. Foursquare OS Places open + closed (fsq-places.py, when --fsq-release=<YYYY-MM-DD> is set)
 *   5. Overture Maps places (overture-places.py, when --overture-release=<release> is set)
 *   6. OSM node metadata (--fetch-meta in staleness.ts)
 *   7. Staleness scoring + diff (staleness.ts -> data/retail-ground/staleness.json + diff report)
 *
 * GUARDRAIL: NEVER runs `build-shop-refine.ts --publish` (which overwrites the whole refine map).
 *
 * Usage:
 *   node --import tsx scripts/retail-ground/refresh.ts [--dry-run] [--skip=atp,horeca,...] [--only=gemeenteblad,staleness]
 *     [--since=2025-07-01] [--today=YYYY-MM-DD] [--fsq-release=YYYY-MM-DD] [--overture-release=YYYY-MM-DD.0]
 *     [--fetch-meta] [--stage] [--diff-out=data/retail-ground/staleness-diff.json]
 */
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const has = (k: string) => process.argv.includes(`--${k}`);

const dryRun = has('dry-run');
const skip = new Set((arg('skip') ?? '').split(',').filter(Boolean));
const only = new Set((arg('only') ?? '').split(',').filter(Boolean));
const today = arg('today') ?? new Date().toISOString().slice(0, 10);
const since = arg('since') ?? '2025-07-01';
const fsqRelease = arg('fsq-release');
const overtureRelease = arg('overture-release');
const stalenessPath = 'data/retail-ground/staleness.json';
const diffOut = arg('diff-out');

const shouldRun = (step: string) => (only.size ? only.has(step) : !skip.has(step));

function runStep(label: string, cmd: string, args: string[]): void {
  console.log(`\n=== [retail:refresh] ${label} ===`);
  console.log(`$ ${cmd} ${args.join(' ')}`);
  if (dryRun) return;
  execFileSync(cmd, args, { stdio: 'inherit' });
}

type StaleOutRow = {
  name: string; t: string; addr?: string; verdict: string; score: number;
  successor?: { name: string; source: string; id: string; addr?: string | null; date?: string | null; t?: string };
};
type StalenessSnapshot = {
  today: string;
  counts: Record<string, unknown>;
  stale: Record<string, [string, number, number, string, (0 | 1)?]>;
  staleSure: string[];
  gapSure?: string[];
  rows: Record<string, StaleOutRow>;
};

const before: StalenessSnapshot | null = fs.existsSync(stalenessPath)
  ? JSON.parse(fs.readFileSync(stalenessPath, 'utf8')) as StalenessSnapshot
  : null;

if (shouldRun('gemeenteblad')) {
  runStep('Gemeenteblad (Nieuw) horeca notices', 'node', ['--import', 'tsx', 'scripts/retail-ground/fetch-gemeenteblad.ts', `--since=${since}`]);
}
if (shouldRun('horeca')) {
  runStep('Amsterdam horeca licences', 'node', ['--import', 'tsx', 'scripts/retail-ground/fetch-horeca.ts']);
}
if (shouldRun('atp')) {
  runStep('All the Places chains', 'node', ['--import', 'tsx', 'scripts/retail-ground/fetch-atp.ts']);
}
if (shouldRun('fsq') && fsqRelease) {
  runStep('Foursquare OS Places (open)', 'uv', ['run', '--with', 'duckdb', 'python', '-I', 'scripts/retail-ground/fsq-places.py', `--release=${fsqRelease}`]);
  runStep('Foursquare OS Places (closed)', 'uv', ['run', '--with', 'duckdb', 'python', '-I', 'scripts/retail-ground/fsq-places.py', `--release=${fsqRelease}`, '--closed']);
} else if (shouldRun('fsq')) {
  console.log('\n=== [retail:refresh] Foursquare OS Places (skipped: pass --fsq-release=YYYY-MM-DD to stream a new HF release) ===');
}
if (shouldRun('overture') && overtureRelease) {
  fs.mkdirSync('.cache/retail-ground/overture', { recursive: true });
  runStep('Overture Maps places', 'uv', ['run', '--with', 'duckdb', 'python', 'scripts/retail-ground/overture-places.py', overtureRelease, `.cache/retail-ground/overture/places-${overtureRelease}.json`]);
} else if (shouldRun('overture')) {
  console.log('\n=== [retail:refresh] Overture Maps places (skipped: pass --overture-release=<release> to stream a new S3 release) ===');
}

if (shouldRun('staleness')) {
  const staleArgs = ['--import', 'tsx', 'scripts/retail-ground/staleness.ts', `--today=${today}`];
  if (has('fetch-meta')) staleArgs.push('--fetch-meta');
  if (has('stage')) staleArgs.push('--stage');
  runStep('Shop staleness scoring', 'node', staleArgs);
}

if (!dryRun && fs.existsSync(stalenessPath)) {
  const after = JSON.parse(fs.readFileSync(stalenessPath, 'utf8')) as StalenessSnapshot;
  const beforeSure = new Set(before?.staleSure ?? []);
  const afterSure = new Set(after.staleSure ?? []);

  type ChangedShop = {
    kind: 'added' | 'removed' | 'changed';
    pand: string;
    address: string;
    oldTenant: string;
    newTenant: string;
    source: string;
    date: string;
    template: string;
    sureBefore: boolean;
    sureAfter: boolean;
  };
  const changes: ChangedShop[] = [];
  const allPands = new Set([...Object.keys(before?.stale ?? {}), ...Object.keys(after.stale ?? {})]);
  for (const pand of [...allPands].sort()) {
    const bRow = before?.stale[pand];
    const aRow = after.stale[pand];
    const bMeta = before?.rows[pand];
    const aMeta = after.rows[pand];
    const bSure = beforeSure.has(pand);
    const aSure = afterSure.has(pand);
    if (!bRow && aRow) {
      changes.push({
        kind: 'added',
        pand,
        address: aMeta?.addr ?? aMeta?.successor?.addr ?? '(no address)',
        oldTenant: aMeta?.name || '(unnamed)',
        newTenant: aMeta?.successor?.name ?? aRow[3],
        source: aMeta?.successor?.source ?? 'unknown',
        date: aMeta?.successor?.date ?? '',
        template: aRow[0],
        sureBefore: false,
        sureAfter: aSure,
      });
    } else if (bRow && !aRow) {
      changes.push({
        kind: 'removed',
        pand,
        address: bMeta?.addr ?? bMeta?.successor?.addr ?? '(no address)',
        oldTenant: bMeta?.name || '(unnamed)',
        newTenant: bMeta?.successor?.name ?? bRow[3],
        source: bMeta?.successor?.source ?? 'unknown',
        date: bMeta?.successor?.date ?? '',
        template: bRow[0],
        sureBefore: bSure,
        sureAfter: false,
      });
    } else if (bRow && aRow && (bRow[3] !== aRow[3] || bRow[0] !== aRow[0] || bSure !== aSure)) {
      changes.push({
        kind: 'changed',
        pand,
        address: aMeta?.addr ?? aMeta?.successor?.addr ?? bMeta?.addr ?? '(no address)',
        oldTenant: `${bMeta?.name || '(unnamed)'} [was -> ${bMeta?.successor?.name ?? bRow[3]}]`,
        newTenant: aMeta?.successor?.name ?? aRow[3],
        source: aMeta?.successor?.source ?? 'unknown',
        date: aMeta?.successor?.date ?? '',
        template: aRow[0],
        sureBefore: bSure,
        sureAfter: aSure,
      });
    }
  }

  const sureAdded = changes.filter(c => c.sureAfter && !c.sureBefore);
  const sureRemoved = changes.filter(c => c.sureBefore && !c.sureAfter);
  console.log('\n=== [retail:refresh] Staleness Diff ===');
  console.log(`Before counts: ${JSON.stringify(before?.counts ?? null)}`);
  console.log(`After  counts: ${JSON.stringify(after.counts)}`);
  console.log(`Total stale map changes: ${changes.length} (default-on sure tier: +${sureAdded.length} / -${sureRemoved.length})`);
  for (const c of sureAdded.slice(0, 50)) {
    console.log(`  + [sure] ${c.address} (${c.pand}): ${c.oldTenant} -> ${c.newTenant} [${c.source} ${c.date}] (${c.template})`);
  }
  if (sureAdded.length > 50) console.log(`  ... and ${sureAdded.length - 50} more sure-tier additions`);
  for (const c of sureRemoved.slice(0, 20)) {
    console.log(`  - [sure] ${c.address} (${c.pand}): ${c.oldTenant} -> ${c.newTenant} [${c.source} ${c.date}]`);
  }
  if (diffOut) {
    fs.writeFileSync(diffOut, JSON.stringify({ today, beforeCounts: before?.counts ?? null, afterCounts: after.counts, sureAdded: sureAdded.length, sureRemoved: sureRemoved.length, changes }, null, 1));
    console.log(`Diff report -> ${diffOut}`);
  }
}
