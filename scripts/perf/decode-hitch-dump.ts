// Decode a hitch recorder dump (engine/hitchRecorder.ts, smoothness P-A) and print the one classifier's summary.
//
//   npx tsx scripts/perf/decode-hitch-dump.ts <file...> [--json] [--hitches N] [--union]
//
// <file> is any of: a raw "hr1:..." string; a dev-server dump (artifacts/perf/hitch-dumps/<iso>.json, `{ dump, machine }`);
// a feedback note (`context.hitch`), or the feedback queue's JSON (an array of notes, or `{ notes: [...] }`): every
// note with a `context.hitch` is decoded. Prints per-minute counts at 25 / 34 / 50 / 100 ms (snapped holds), the
// longest frame, cadence breaks, slot overruns, ms by class and by arrival kind, and the longest hitches.
// Several files may be given. `--union` merges every dump found by page load (scripts/perf/hitchUnion.ts: the time origin
// is the header's loadWall, else wall time minus the last stamp; rAF rows de-duplicated by stamp) and prints one summary
// per load. Dump v1 (before 2026-11-30) recycled its 256 label slots, so its LoAF and mark names may be stale; v2 interns them.
// Dump v3 adds the machine: the share of time in each Compute Pressure state and the main-thread steal median/p90/max,
// printed as `machine:` (older dumps print "machine: not recorded").
// `--ride-hold[=<log>]` (2026-11-30) says for each dump (or, with --union, each window) whether the ride hold covered its
// wall-clock window, from the ride watcher's log (default /tmp/canal-ride-hold.log, scripts/ride-watch/): `covered` means
// no queued lane job started then and every timed run was stopped; `partly` / `not covered` mean lane work may have run.
// The window is placed by the dump's load origin (header loadWall, else the note's createdAt minus its last stamp).
import fs from 'node:fs';
import { decodeDump } from '../../src/canalRecall/engine/hitchRecorder.ts';
import { classifyHitches, evidenceOf, type HitchSummary } from '../../src/canalRecall/engine/hitchClassify.ts';
import { loadOriginOf, unionByLoad, type UnionInput } from './hitchUnion.ts';
import { holdCoverage, parseHoldLog, type HoldInterval } from '../ride-watch/rideWatch.ts';

const r1 = (v: number) => Math.round(v * 10) / 10;
const argv = process.argv.slice(2);
const nAt = argv.indexOf('--hitches');
const files = argv.filter((a, i) => !a.startsWith('--') && !(nAt >= 0 && i === nAt + 1));
if (!files.length) { console.error('usage: decode-hitch-dump.ts <file...> [--json] [--hitches N] [--union] [--ride-hold[=<log>]]'); process.exit(2); }
const holdArg = argv.find(a => a === '--ride-hold' || a.startsWith('--ride-hold='));
const holdLog = holdArg ? (holdArg.split('=')[1] || '/tmp/canal-ride-hold.log') : null;
let holds: HoldInterval[] | null = null;
if (holdLog) {
  try { holds = parseHoldLog(fs.readFileSync(holdLog, 'utf8'), Date.now()); }
  catch { console.error(`--ride-hold: cannot read ${holdLog}; every window will read "no hold log"`); holds = []; }
}
/** The ride-hold verdict for a wall-clock window (ms since the epoch), or a reason it cannot be placed. */
function holdVerdict(from: number | null, to: number | null) {
  if (!holds) return undefined;
  if (from == null || to == null || !Number.isFinite(from) || !Number.isFinite(to)) return { verdict: 'unknown (no wall time)' as const };
  const c = holdCoverage(holds, from, to);
  return { verdict: c.verdict, coveredS: r1(c.coveredMs / 1000), windowS: r1(c.windowMs / 1000), from: new Date(from).toISOString(), to: new Date(to).toISOString() };
}
const holdText = (v: ReturnType<typeof holdVerdict>) => !v ? '' : 'windowS' in v ? `${v.verdict} (${v.coveredS} of ${v.windowS} s, ${v.from} – ${v.to})` : v.verdict;
const asJson = argv.includes('--json'), union = argv.includes('--union');
const nHitches = Number(argv[nAt + 1]) || 12;

interface Found { label: string; dump: string; machine?: unknown; text?: string; wall?: number | null }
const wallOf = (o: any): number | null => {
  for (const v of [o?.at, o?.createdAt, o?.note?.createdAt]) {
    const t = typeof v === 'string' ? Date.parse(v) : typeof v === 'number' ? v : typeof v?._seconds === 'number' ? v._seconds * 1000 : NaN;
    if (Number.isFinite(t)) return t;
  }
  return null;
};
function findDumps(raw: string, file: string): Found[] {
  const t = raw.trim();
  if (t.startsWith('hr1:')) return [{ label: file, dump: t }];
  const j = JSON.parse(t);
  const out: Found[] = [];
  const visit = (o: any, label: string) => {
    if (!o || typeof o !== 'object') return;
    if (typeof o.dump === 'string' && o.dump.startsWith('hr1:')) { out.push({ label, dump: o.dump, machine: o.machine, text: o.text, wall: wallOf(o) }); return; }
    const h = o.context?.hitch ?? o.note?.context?.hitch;
    if (typeof h === 'string' && h.startsWith('hr1:')) { out.push({ label: o.id ?? o.noteId ?? label, dump: h, text: o.text ?? o.note?.text, wall: wallOf(o) }); return; }
    if (Array.isArray(o)) o.forEach((x, i) => visit(x, `${label}[${i}]`));
    else for (const k of ['notes', 'items', 'queue']) if (Array.isArray(o[k])) o[k].forEach((x: unknown, i: number) => visit(x, `${k}[${i}]`));
  };
  visit(j, file);
  return out;
}

function machineLine(s: HitchSummary): string {
  const m = s.machine;
  if (!m) return 'not recorded (dump before v3)';
  const pct = (v: number) => `${Math.round(v * 100)} %`;
  const pressure = m.pressure
    ? Object.entries(m.pressure).map(([k, v]) => `${k} ${pct(v)}`).join(' · ') + (m.pressureWorst ? ` (worst ${m.pressureWorst})` : '')
    : `no reading (${m.pressureStatus ?? 'unknown'})`;
  const steal = m.steal ? `steal median ${m.steal.medMs} ms, p90 ${m.steal.p90Ms} ms, max ${m.steal.maxMs} ms over ${m.steal.seconds} s` : 'steal: no samples';
  return `${m.cores ?? '?'} cores · pressure ${pressure} · ${steal}`;
}
function print(f: Found, header: Record<string, unknown>, s: HitchSummary) {
  console.log(`\n== ${f.label}`);
  if (f.text) console.log(`   note: ${f.text}`);
  const h = header;
  if (Number(h.v ?? 1) < 2) console.log('   dump v1: labels were a recycled 256-slot ring; LoAF and mark names may be stale');
  console.log(`   build ${h.build ?? '?'} · page ${h.page ?? '?'} · dpr ${h.dpr ?? '?'} · pixel ratio ${h.pixelRatio ?? '?'} · cap ${h.cap ?? 'off'} · notch ${h.notch ?? '?'} · heap precise ${h.heapPrecise ?? '?'}`);
  if (f.machine) console.log(`   machine ${JSON.stringify(f.machine).slice(0, 300)}`);
  console.log(`   ${s.minutes} min, ${s.frames} rAF rows, ${s.drawn} drawn, period ${s.period} ms, n* ${s.nStar}, ${s.judged} judged, ${s.pauses} pauses`);
  console.log(`   per minute: ≥25 ${s.perMin.h25} · ≥34 ${s.perMin.h34} · ≥50 ${s.perMin.h50} · ≥100 ${s.perMin.h100}   (counts ${s.counts.h25} / ${s.counts.h34} / ${s.counts.h50} / ${s.counts.h100})`);
  console.log(`   longest ${s.longestMs} ms (hold ${s.longestHoldMs}), p99 ${s.p99Ms} ms · cadence breaks ${s.cadenceBreaks} (${s.cadenceBreaksPerMin}/min) · slot overruns ${s.slotOverruns ?? 'n/a'} (${s.slotOverrunsPerMin ?? 'n/a'}/min)`);
  console.log(`   named ${s.namedMs} of ${s.longMs} long-frame ms`);
  console.log(`   machine: ${machineLine(s)}`);
  console.log('   ms by class:  ' + (s.byClass.map(c => `${c.class} ${c.ms} (${c.n}, max ${c.maxMs})`).join(' · ') || 'none'));
  const kinds = (o: Record<string, number>) => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${r1(v)}`).join(' · ') || 'none';
  console.log('   arrival ms in long frames:  ' + kinds(s.byKindLong));
  console.log('   arrival ms over everything: ' + kinds(s.byKindAll));
  const keys = (h.keyTimes as number[] | undefined) ?? [];
  if (keys.length) console.log(`   hitch key at ${keys.map(k => `${r1((k - Number(h.from ?? 0)) / 1000)} s`).join(', ')} into the dump`);
  for (const x of [...s.hitchList].sort((a, b) => b.ms - a.ms).slice(0, nHitches))
    console.log(`   ${String(x.atS).padStart(7)} s  ${String(x.ms).padStart(6)} ms (hold ${x.holdMs})  ${x.cause}  parts ${JSON.stringify(x.parts)}${x.afterStepMs != null ? `  after step ${x.afterStepMs} ms` : ''}`);
}

const found = files.flatMap(file => findDumps(fs.readFileSync(file, 'utf8'), file));
if (!found.length) { console.error('no "hr1:" dump found'); process.exit(1); }
const results = [];
if (union) {
  const inputs: UnionInput[] = [];
  for (const f of found) { const d = await decodeDump(f.dump); inputs.push({ label: f.label, header: d.header, evidence: evidenceOf(d), wall: f.wall ?? null }); }
  for (const load of unionByLoad(inputs)) {
    const s = load.summary;
    const at = load.origin != null ? new Date(load.origin).toISOString() : 'unknown (no wall time)';
    const rideHold = load.windows.map(w => holdVerdict(load.origin == null ? null : load.origin + w.fromS * 1000, load.origin == null ? null : load.origin + w.toS * 1000));
    const label = `load at ${at}: ${load.labels.length} dumps, windows ${load.windows.map((w, i) => `${w.fromS}-${w.toS} s${holds ? ` [ride hold ${holdText(rideHold[i])}]` : ''}`).join(', ')}`;
    results.push({ origin: load.origin, labels: load.labels, windows: load.windows, ...(holds ? { rideHold } : {}), summary: { ...s, hitchList: [...s.hitchList].sort((a, b) => b.ms - a.ms).slice(0, nHitches) } });
    if (!asJson) print({ label, dump: '' }, { ...(inputs.find(x => x.label === load.labels[0])?.header ?? {}), keyTimes: undefined }, s);
  }
} else for (const f of found) {
  const d = await decodeDump(f.dump);
  const ev = evidenceOf(d);
  const s = classifyHitches(ev);
  let rideHold: ReturnType<typeof holdVerdict>;
  if (holds) {
    const origin = loadOriginOf({ label: f.label, header: d.header, evidence: ev, wall: f.wall ?? null });
    const from = Number.isFinite(d.header.from) ? Number(d.header.from) : ev.rafs[0]?.t;
    const end = Number.isFinite(d.header.end) ? Number(d.header.end) : ev.rafs.at(-1)?.t;
    rideHold = holdVerdict(origin != null && from != null ? origin + from : null, origin != null && end != null ? origin + end : null);
  }
  results.push({ label: f.label, header: d.header, chars: f.dump.length, ...(holds ? { rideHold } : {}), summary: { ...s, hitchList: s.hitchList.slice(0, nHitches) } });
  if (!asJson) { print(f, { ...d.header }, s); if (holds) console.log(`   ride hold: ${holdText(rideHold)}`); }
}
if (asJson) console.log(JSON.stringify(results, null, 1));
