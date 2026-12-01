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
// `--causes` (with --union) adds the cause table (freeRideHitches.ts causeTable): per mark kind calls and ms a minute,
// p50/p90/max and long-frame share; the unmarked frame steps; late starts. `--json` carries it as `causes`.
// `--range a-b` (seconds since page load; `20-` is open-ended) clips each load before classifying, so the load stretch
// and steady riding rank apart. `--period P` overrides the learned display period. `--frames` lists every frame >= 34 ms with the marks inside it (ms, bytes, id).
import fs from 'node:fs';
import { decodeDump } from '../../src/canalRecall/engine/hitchRecorder.ts';
import { classifyHitches, evidenceOf, type HitchSummary } from '../../src/canalRecall/engine/hitchClassify.ts';
import { unionByLoad, type UnionInput } from './hitchUnion.ts';
import { causeTable, frameArrivals } from './freeRideHitches.ts';

const argv = process.argv.slice(2);
const nAt = argv.indexOf('--hitches');
const files = argv.filter((a, i) => !a.startsWith('--') && !(nAt >= 0 && i === nAt + 1) && !(argv[i - 1] === '--range') && !(argv[i - 1] === '--period'));
if (!files.length) { console.error('usage: decode-hitch-dump.ts <file...> [--json] [--hitches N] [--union]'); process.exit(2); }
const asJson = argv.includes('--json'), union = argv.includes('--union'), withCauses = argv.includes('--causes');
const nHitches = Number(argv[nAt + 1]) || 12;
const rAt = argv.indexOf('--range');
const range: [number, number] | null = rAt >= 0 ? (() => { const [a, b] = argv[rAt + 1].split('-'); return [Number(a || 0) * 1000, b ? Number(b) * 1000 : Infinity]; })() : null;
const withFrames = argv.includes('--frames');
// --period P: classify on a known display period (ms) instead of the dump's learned one. The harness's timer-paced
// 120 Hz pump can teach the recorder 10 ms (or more), which snaps ordinary 2-period holds to 25+ ms ("pacing").
const pAt = argv.indexOf('--period'), periodOverride = pAt >= 0 ? Number(argv[pAt + 1]) : null;
const evOf = (d: Parameters<typeof evidenceOf>[0]) => { const e = evidenceOf(d); if (periodOverride) e.period = periodOverride; return e; };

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

const r1 = (v: number) => Math.round(v * 10) / 10;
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
  for (const f of found) { const d = await decodeDump(f.dump); inputs.push({ label: f.label, header: d.header, evidence: evOf(d), wall: f.wall ?? null }); }
  for (const load of unionByLoad(inputs, undefined, range)) {
    const s = load.summary;
    const at = load.origin != null ? new Date(load.origin).toISOString() : 'unknown (no wall time)';
    const label = `load at ${at}: ${load.labels.length} dumps, windows ${load.windows.map(w => `${w.fromS}-${w.toS} s`).join(', ')}`;
    const causes = withCauses ? causeTable(s, load.evidence.marks) : null;
    const frames = withFrames ? frameArrivals(s.hitchList, load.evidence.marks, load.evidence.rafs) : null;
    results.push({ origin: load.origin, labels: load.labels, windows: load.windows, range, summary: { ...s, hitchList: [...s.hitchList].sort((a, b) => b.ms - a.ms).slice(0, nHitches) }, causes, frames });
    if (!asJson) print({ label, dump: '' }, { ...(inputs.find(x => x.label === load.labels[0])?.header ?? {}), keyTimes: undefined }, s);
    if (!asJson && causes) {
      console.log(`   causes over ${causes.minutes} min (${causes.longMsPerMin} long-frame ms a minute): kind  calls/min  ms/min  p50  p90  max  long ms/min  long share`);
      for (const r of causes.marks) console.log(`     ${r.kind.padEnd(16)} ${String(r.perMin).padStart(7)} ${String(r.msPerMin).padStart(7)} ${String(r.p50).padStart(5)} ${String(r.p90).padStart(5)} ${String(r.max).padStart(6)} ${String(r.longMsPerMin).padStart(7)} ${(r.longShare * 100).toFixed(1).padStart(6)} %`);
      for (const f of causes.frames) console.log(`     ${f.what.padEnd(34)} ${f.n} frames, ${f.perMin}/min, ${f.msPerMin} ms/min, max ${f.maxMs} ms, ${(f.share * 100).toFixed(1)} % of long-frame ms`);
    }
    if (!asJson && frames) {
      console.log(`   frames >= 34 ms with what landed in them (s after load, ms, cause, idle, marks ms: kind ms [bytes] id):`);
      for (const f of frames) console.log(`     ${String(f.atLoadS).padStart(6)} s ${String(f.ms).padStart(6)} ms  ${f.cause.slice(0, 40).padEnd(40)} idle ${f.idle}  marks ${f.marksMs}: ${f.marks.slice(0, 6).map(m => `${m.kind} ${m.ms}${m.bytes ? ` [${(m.bytes / 1e6).toFixed(1)} MB]` : ''}${m.id ? ` ${m.id}` : ''}`).join(', ')}`);
    }
  }
} else for (const f of found) {
  const d = await decodeDump(f.dump);
  const s = classifyHitches(evOf(d));
  results.push({ label: f.label, header: d.header, chars: f.dump.length, summary: { ...s, hitchList: s.hitchList.slice(0, nHitches) } });
  if (!asJson) print(f, { ...d.header }, s);
}
if (asJson) console.log(JSON.stringify(results, null, 1));
