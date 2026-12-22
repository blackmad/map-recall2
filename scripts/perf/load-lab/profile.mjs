// Where a run.mjs --profile load spent its main thread, by source function (bundles' .map files beside them) in a window.
// Reads run.mjs's trace: every thread with samples (main, workers), times from the navigation's first sample.
//   node scripts/perf/load-lab/profile.mjs <file.trace.json> [fromMs] [toMs] [--self] [--top 40] [--under name] [--thread main|<n>] [--native]
import fs from 'node:fs'; import path from 'node:path';
import { TraceMap, originalPositionFor } from '@jridgewell/trace-mapping';
const argv = process.argv.slice(2), nums = argv.filter((a, k) => /^\d+$/.test(a) && !/^--(thread|top)$/.test(argv[k - 1] ?? "")).map(Number), i = argv.indexOf('--top'), top = i >= 0 ? Number(argv[i + 1]) : 40;
const ui = argv.indexOf('--under'), under = ui >= 0 ? argv[ui + 1] : '';
const js = path.resolve(import.meta.dirname, '../../../public/canal-drive/js');
const trace = JSON.parse(fs.readFileSync(argv[0])).traceEvents, tn = new Map();
for (const e of trace) if (e.name === 'thread_name') tn.set(`${e.pid}:${e.tid}`, e.args.name);
const profs = new Map();
for (const e of trace) {
  if (e.name !== 'Profile' && e.name !== 'ProfileChunk') continue;
  const k = `${e.pid}:${e.id}`; if (!profs.has(k)) profs.set(k, { key: null, start: 0, nodes: [], samples: [], timeDeltas: [] });
  const q = profs.get(k), d = e.args.data; if (e.name === 'Profile') { q.key = `${e.pid}:${e.tid}`; q.start = d.startTime; continue; }
  if (d.cpuProfile?.nodes) q.nodes.push(...d.cpuProfile.nodes); if (d.cpuProfile?.samples) { q.samples.push(...d.cpuProfile.samples); q.timeDeltas.push(...d.timeDeltas); }
}
const list = [...profs.values()].filter(q => q.samples.length > 50).map(q => ({ ...q, name: tn.get(q.key) ?? q.key })).sort((a, b) => a.start - b.start);
const nav = trace.filter(e => e.name === 'navigationStart').map(e => e.ts).sort((a, b) => b - a)[0] ?? list[0].start;
const ti = argv.indexOf('--thread'), want = ti >= 0 ? argv[ti + 1] : 'main';
const maps = new Map();
const mapOf = f => { if (!maps.has(f)) { const m = path.join(js, `${f}.map`); maps.set(f, fs.existsSync(m) ? new TraceMap(fs.readFileSync(m, 'utf8')) : null); } return maps.get(f); };
const src = new Map();
const lineOf = (m, f, l) => { const k = f; if (!src.has(k)) { const ix = m.sources.indexOf(f); src.set(k, (m.sourcesContent?.[ix] ?? '').split('\n')); } return src.get(k)[l - 1]?.trim().slice(0, 60) ?? ''; };
const nameOf = n => {
  const c = n.callFrame, f = path.basename((c.url ?? '').replace(/\?.*/, '')); if (!f) return c.functionName || '(anon)';
  const m = mapOf(f); if (!m) return `${c.functionName || '(anon)'} ${f}:${c.lineNumber + 1}`;
  const o = originalPositionFor(m, { line: (c.lineNumber ?? 0) + 1, column: c.columnNumber ?? 0 }); if (!o.source) return `${c.functionName} ${f}`;
  return `${path.basename(o.source)}:${o.line} ${lineOf(m, o.source, o.line)}`;
};
const mainThread = list.find(q => q.name === 'CrRendererMain' && q.nodes.some(n => /\/js\//.test(n.callFrame.url ?? '')));
list.forEach((q, k) => { const urls = new Set(q.nodes.map(n => path.basename((n.callFrame.url ?? '').replace(/\?.*/, ''))).filter(Boolean)); let t = (q.start - nav) / 1000, busy = 0; const idle = new Set(q.nodes.filter(n => n.callFrame.functionName === '(idle)').map(n => n.id)), sec = []; q.samples.forEach((s, x) => { const d = q.timeDeltas[x] / 1000; t += d; if (!idle.has(s)) { busy += d; const u = Math.floor(t / 1000); sec[u] = (sec[u] || 0) + d; } }); console.log(`thread ${k}${q === mainThread ? ' (main)' : ''} ${q.name} ${[...urls].find(u => /worker/.test(u)) ?? ''} busy ${busy | 0} ms; tenths busy per second: ${Array.from(sec, v => Math.min(9, Math.round((v || 0) / 100))).join('')}`); });
const p = want === 'main' ? mainThread : list[Number(want)];
if (argv.includes('--native')) {
  const ev = {}; for (const e of trace) if (e.ph === 'X' && `${e.pid}:${e.tid}` === p.key && e.dur && (e.ts - nav) / 1000 >= (nums[0] ?? 0) && (e.ts - nav) / 1000 <= (nums[1] ?? 1e9)) { (ev[e.name] ??= [0, 0]); ev[e.name][0] += e.dur / 1000; ev[e.name][1]++; }
  for (const [n, [d, c]] of Object.entries(ev).sort((a, b) => b[1][0] - a[1][0]).slice(0, top)) console.log(String(d | 0).padStart(7), c, n);
  process.exit();
}
const parent = new Map(); for (const n of p.nodes) if (n.parent != null) parent.set(n.id, n.parent);
const names = new Map(p.nodes.map(n => [n.id, nameOf(n)]));
const from = (nums[0] ?? 0), to = nums[1] ?? 1e9; let t = (p.start - nav) / 1000; const self = {}, inc = {}; let busy = 0, idle = 0;
const chain = new Map(); const chainOf = id => { if (!chain.has(id)) { const s = new Set(); for (let x = id; x; x = parent.get(x)) s.add(names.get(x)); chain.set(id, s); } return chain.get(id); };
for (let k = 0; k < p.samples.length; k++) {
  const dt = p.timeDeltas[k] / 1000; t += dt; if (t < from || t > to) continue;
  const id = p.samples[k], nm = names.get(id);
  if (nm === '(idle)') { idle += dt; continue; } busy += dt;
  if (under && ![...chainOf(id)].some(n => n.includes(under))) continue;
  self[nm] = (self[nm] || 0) + dt; for (const n of chainOf(id)) inc[n] = (inc[n] || 0) + dt;
}
console.log(`busy ${busy | 0} ms, idle ${idle | 0} ms in ${from}-${Math.min(to, t) | 0}`);
const show = (o, h) => { console.log(h); for (const [n, v] of Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, top)) console.log(String(v | 0).padStart(7), n); };
show(self, 'self'); if (!argv.includes('--self')) show(inc, 'inclusive');
