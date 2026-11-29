// Decode a hitch recorder dump (engine/hitchRecorder.ts, smoothness P-A) and print the one classifier's summary.
//
//   npx tsx scripts/perf/decode-hitch-dump.ts <file> [--json] [--hitches N]
//
// <file> is any of: a raw "hr1:..." string; a dev-server dump (artifacts/perf/hitch-dumps/<iso>.json, `{ dump, machine }`);
// a feedback note (`context.hitch`), or the feedback queue's JSON (an array of notes, or `{ notes: [...] }`): every
// note with a `context.hitch` is decoded. Prints per-minute counts at 25 / 34 / 50 / 100 ms (snapped holds), the
// longest frame, cadence breaks, slot overruns, ms by class and by arrival kind, and the longest hitches.
import fs from 'node:fs';
import { decodeDump } from '../../src/canalRecall/engine/hitchRecorder.ts';
import { classifyHitches, evidenceOf, type HitchSummary } from '../../src/canalRecall/engine/hitchClassify.ts';

const argv = process.argv.slice(2);
const file = argv.find(a => !a.startsWith('--'));
if (!file) { console.error('usage: decode-hitch-dump.ts <file> [--json] [--hitches N]'); process.exit(2); }
const asJson = argv.includes('--json');
const nHitches = Number(argv[argv.indexOf('--hitches') + 1]) || 12;

interface Found { label: string; dump: string; machine?: unknown; text?: string }
function findDumps(raw: string): Found[] {
  const t = raw.trim();
  if (t.startsWith('hr1:')) return [{ label: file!, dump: t }];
  const j = JSON.parse(t);
  const out: Found[] = [];
  const visit = (o: any, label: string) => {
    if (!o || typeof o !== 'object') return;
    if (typeof o.dump === 'string' && o.dump.startsWith('hr1:')) { out.push({ label, dump: o.dump, machine: o.machine, text: o.text }); return; }
    const h = o.context?.hitch ?? o.note?.context?.hitch;
    if (typeof h === 'string' && h.startsWith('hr1:')) { out.push({ label: o.id ?? o.noteId ?? label, dump: h, text: o.text ?? o.note?.text }); return; }
    if (Array.isArray(o)) o.forEach((x, i) => visit(x, `${label}[${i}]`));
    else for (const k of ['notes', 'items', 'queue']) if (Array.isArray(o[k])) o[k].forEach((x: unknown, i: number) => visit(x, `${k}[${i}]`));
  };
  visit(j, file!);
  return out;
}

const r1 = (v: number) => Math.round(v * 10) / 10;
function print(f: Found, header: Record<string, unknown>, s: HitchSummary) {
  console.log(`\n== ${f.label}`);
  if (f.text) console.log(`   note: ${f.text}`);
  const h = header;
  console.log(`   build ${h.build ?? '?'} · page ${h.page ?? '?'} · dpr ${h.dpr ?? '?'} · pixel ratio ${h.pixelRatio ?? '?'} · cap ${h.cap ?? 'off'} · notch ${h.notch ?? '?'} · heap precise ${h.heapPrecise ?? '?'}`);
  if (f.machine) console.log(`   machine ${JSON.stringify(f.machine).slice(0, 300)}`);
  console.log(`   ${s.minutes} min, ${s.frames} rAF rows, ${s.drawn} drawn, period ${s.period} ms, n* ${s.nStar}, ${s.judged} judged, ${s.pauses} pauses`);
  console.log(`   per minute: ≥25 ${s.perMin.h25} · ≥34 ${s.perMin.h34} · ≥50 ${s.perMin.h50} · ≥100 ${s.perMin.h100}   (counts ${s.counts.h25} / ${s.counts.h34} / ${s.counts.h50} / ${s.counts.h100})`);
  console.log(`   longest ${s.longestMs} ms (hold ${s.longestHoldMs}), p99 ${s.p99Ms} ms · cadence breaks ${s.cadenceBreaks} (${s.cadenceBreaksPerMin}/min) · slot overruns ${s.slotOverruns ?? 'n/a'} (${s.slotOverrunsPerMin ?? 'n/a'}/min)`);
  console.log(`   named ${s.namedMs} of ${s.longMs} long-frame ms`);
  console.log('   ms by class:  ' + (s.byClass.map(c => `${c.class} ${c.ms} (${c.n}, max ${c.maxMs})`).join(' · ') || 'none'));
  const kinds = (o: Record<string, number>) => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${r1(v)}`).join(' · ') || 'none';
  console.log('   arrival ms in long frames:  ' + kinds(s.byKindLong));
  console.log('   arrival ms over everything: ' + kinds(s.byKindAll));
  const keys = (h.keyTimes as number[] | undefined) ?? [];
  if (keys.length) console.log(`   hitch key at ${keys.map(k => `${r1((k - Number(h.from ?? 0)) / 1000)} s`).join(', ')} into the dump`);
  for (const x of [...s.hitchList].sort((a, b) => b.ms - a.ms).slice(0, nHitches))
    console.log(`   ${String(x.atS).padStart(7)} s  ${String(x.ms).padStart(6)} ms (hold ${x.holdMs})  ${x.cause}  parts ${JSON.stringify(x.parts)}${x.afterStepMs != null ? `  after step ${x.afterStepMs} ms` : ''}`);
}

const found = findDumps(fs.readFileSync(file, 'utf8'));
if (!found.length) { console.error('no "hr1:" dump found'); process.exit(1); }
const results = [];
for (const f of found) {
  const d = await decodeDump(f.dump);
  const s = classifyHitches(evidenceOf(d));
  results.push({ label: f.label, header: d.header, chars: f.dump.length, summary: { ...s, hitchList: s.hitchList.slice(0, nHitches) } });
  if (!asJson) print(f, { ...d.header }, s);
}
if (asJson) console.log(JSON.stringify(results, null, 1));
