// Metres of kerb that do not meet the street, per ground cell (kerbContact.ts): the pavement sticking out in front of
// the stone, air under the stone, and a dark strip that hangs over the street or is hidden by it.
// David, 2026-12-25, Saltetstraat 52.34614, 4.93499: "looks like part meets the street, parts doesn't".
//
//   npm run check:kerb-contact                 the cells in GATE_CELLS, against check-kerb-contact.known.json
//   … -- --all | --cells=2_-3,-5_1   … -- --update   … -- --out=file.json   … -- --jobs=3
import { fork } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { buildCell } from '../../src/canalRecall/ownGround/groundCell.ts';
import { fromLocal, GroundStore } from '../../src/canalRecall/ownGround/groundStore.ts';
import { kerbContact, type KerbContact } from '../../src/canalRecall/ownGround/kerbContact.ts';
import { ratchet } from '../lib/ratchet.ts';

const ROOT = 'public/data/extracts/amsterdam', KNOWN = fileURLToPath(new URL('./check-kerb-contact.known.json', import.meta.url));
/** The two reported streets (Saltetstraat, Burgemeester De Vlugtlaan); a change to the kerbs needs --all. */
const GATE_CELLS = ['2_-3', '-5_1'];
/** Metres a cell may differ by before it counts: the kerbs are asked every half metre. */
const SLACK_M = 5;
const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3), has = (n: string) => process.argv.includes(`--${n}`);
const read = async (path: string): Promise<Uint8Array> => { const b = readFileSync(join(ROOT, path)); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };

type Count = Omit<KerbContact, 'worst'> & { triangles: number; at: Partial<Record<string, [number, number]>> };
/** The metres that are wrong. */
const bad = (c: Count) => c.behindM + c.faceGapM + c.shadeFloatM + c.shadeHiddenM;

async function measure(store: GroundStore, key: string): Promise<Count | null> {
  if (!store.covers(key)) return null;
  const { layers } = buildCell(await store.cellInput(key, 0)), { worst, ...rest } = kerbContact(layers as Parameters<typeof kerbContact>[0]);
  const at: Count['at'] = {};
  for (const w of worst) at[w.kind] ??= fromLocal(w.x, w.y);
  return { ...rest, triangles: (layers.kerb?.indices.length ?? 0) / 3, at };
}

if (process.send) {
  const store = new GroundStore(read, { parks: true, roads: true, rails: true }), ready = store.init();
  process.on('message', (key: string) => { if (!key) process.exit(0); void ready.then(() => measure(store, key)).then(c => process.send!([key, c]), e => { console.error(key, e); process.exit(1); }); });
} else {
  const cells = arg('cells')?.split(',') ?? (has('all') ? (JSON.parse(readFileSync(`${ROOT}/roads-v1/cells.json`, 'utf8')) as { cells: string[] }).cells : GATE_CELLS), queue = [...cells], counts: Record<string, Count> = {};
  await Promise.all(Array.from({ length: Math.min(Number(arg('jobs') ?? 3), queue.length) }, () => new Promise<void>((done, fail) => {
    const child = fork(fileURLToPath(import.meta.url), [], { execArgv: ['--import', 'tsx'] }), next = () => { child.send(queue.shift() ?? ''); };
    child.on('message', (m: [string, Count | null]) => { if (m[1]) counts[m[0]] = m[1]; next(); });
    child.on('exit', code => (code ? fail(new Error('a cell could not be measured')) : done())); next();
  })));
  const all = Object.entries(counts), km = (f: (c: Count) => number) => (all.reduce((s, [, c]) => s + f(c), 0) / 1000).toFixed(1);
  console.log(`${all.length} cells, ${km(c => c.faceM)} km of kerb: pavement in front of the stone along ${km(c => c.behindM)} km, air under it along ${km(c => c.faceGapM)} km; dark strip over the street ${km(c => c.shadeFloatM)} km, hidden ${km(c => c.shadeHiddenM)} km; ${km(c => c.triangles)} thousand triangles`);
  for (const [k, c] of all.sort((a, b) => bad(b[1]) - bad(a[1])).slice(0, 12)) console.log(`  ${k}: ${Math.round(bad(c))} of ${Math.round(c.faceM)} m; ${Object.entries(c.at).map(([kind, p]) => `${kind} at ${p![1].toFixed(6)},${p![0].toFixed(6)}`).join(', ')}`);
  if (arg('out')) writeFileSync(arg('out')!, JSON.stringify(counts));
  const known = existsSync(KNOWN) ? JSON.parse(readFileSync(KNOWN, 'utf8')) as { note: string; cells: Record<string, number> } : null;
  const now = Object.fromEntries(all.filter(([, c]) => bad(c) >= SLACK_M).map(([k, c]) => [k, Math.round(bad(c))]));
  const { fails, next } = ratchet(known ? Object.fromEntries(Object.entries(known.cells).filter(([k]) => k in counts)) : null, now, SLACK_M);
  if (has('update')) {
    const list = { ...(known?.cells ?? {}) };
    for (const k of Object.keys(counts)) { if (next[k]) list[k] = next[k]; else delete list[k]; }
    writeFileSync(KNOWN, `${JSON.stringify({ note: 'Metres of kerb per cell that do not meet the street (check-kerb-contact.ts). May only fall.', cells: Object.fromEntries(Object.entries(list).sort(([a], [b]) => (a < b ? -1 : 1))) }, null, 1)}\n`);
  }
  const left = has('update') ? fails.filter(f => f.kind !== 'fixed') : fails;
  if (left.length && !arg('out')) { console.error(`check:kerb-contact FAILED\n${left.map(f => `  ${f.key}: ${f.why}`).join('\n')}`); process.exit(1); }
}
