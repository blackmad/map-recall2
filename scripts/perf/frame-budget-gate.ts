// The frame-count merge gate (perf end-game lane 1, 2026-11-28): exits 1 when a pinned pose is over a ceiling in
// tests/perf/frame-budget.json, or was not measured. Reads what tests/e2e/frame-counts.spec.ts wrote.
//
//   npx tsx scripts/perf/frame-budget-gate.ts [<results dir> (artifacts/frame-counts)] [--profile desktop|iphone]
//     [--budget tests/perf/frame-budget.json] [--fixture <results.json: an array of PoseResult>]
// The full gate (spec + this), both profiles, in the normal browser slot:
//   rm -rf artifacts/frame-counts; PW_PORT=<port> /tmp/canal-pw.sh npx playwright test tests/e2e/frame-counts.spec.ts --workers=1; npx tsx scripts/perf/frame-budget-gate.ts
// There is deliberately no "pin" mode: a ceiling is a fixed limit, not the last measurement plus headroom.
import fs from 'node:fs';
import path from 'node:path';
import { evaluateFrameBudget, formatFrameGate, PROFILES, type FrameBudget, type PoseResult, type Profile } from './frameBudgetGate';

const argv = process.argv.slice(2);
const opt = (k: string) => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : undefined; };
const valueIdx = new Set(['profile', 'budget', 'fixture'].map(k => argv.indexOf(`--${k}`) + 1).filter(i => i > 0));
const dir = argv.find((a, i) => !a.startsWith('--') && !valueIdx.has(i)) ?? 'artifacts/frame-counts';
const budget: FrameBudget = JSON.parse(fs.readFileSync(opt('budget') ?? 'tests/perf/frame-budget.json', 'utf8'));
const profiles: readonly Profile[] = opt('profile') ? [opt('profile') as Profile] : PROFILES;

let results: PoseResult[] = [];
const fixture = opt('fixture');
if (fixture) results = JSON.parse(fs.readFileSync(fixture, 'utf8'));
else for (const p of profiles) {
  const d = path.join(dir, p);
  if (!fs.existsSync(d)) continue;
  for (const f of fs.readdirSync(d).filter(f => f.endsWith('.json'))) results.push(JSON.parse(fs.readFileSync(path.join(d, f), 'utf8')));
}
const v = evaluateFrameBudget(budget, results, profiles);
const shas = [...new Set(results.map(r => r.sha).filter(Boolean))];
console.log(`frame budget (${budget.source.date}, main ${budget.source.main}, +${budget.source.headroomPct} %) vs ${fixture ?? dir}${shas.length ? ` at ${shas.join(',')}` : ''}`);
console.log(formatFrameGate(v.rows));
console.log(v.exitCode ? 'frame budget: FAIL' : `frame budget: pass (${v.rows.length} rows)`);
process.exitCode = v.exitCode;
