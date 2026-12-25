// Metres of quay whose stone edge lies buried under the pavement or the land drawn beside it, per ground cell.
// David, 2026-12-23, Weteringschans 52.358156, 4.898509: "why doesn't grey bar continue".
//
//   npm run check:quay-coping                  the cells in GATE_CELLS, against check-quay-coping.known.json
//   … -- --all | --cells=0_0,-1_0   … -- --before   the coping at the relief's height, as it was   … -- --update
//
// Whole city about 25 minutes on 4 cores. A quay whose bank ends in grass is not counted (quayCap.ts copingBase).
import { fork } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { drawnOver } from '../../src/canalRecall/ownGround/decks.ts';
import { buildCell, QUAY_CAP_M, type GroundLayer } from '../../src/canalRecall/ownGround/groundCell.ts';
import { fromLocal, GroundStore } from '../../src/canalRecall/ownGround/groundStore.ts';
import { buriedCoping, copingBase, COPING_ON, COPING_UNDER } from '../../src/canalRecall/ownGround/quayCap.ts';
import type { MeshArrays } from '../../src/canalRecall/ownGround/drape.ts';
import { ratchet } from '../lib/ratchet.ts';

const ROOT = 'public/data/extracts/amsterdam', KNOWN = fileURLToPath(new URL('./check-quay-coping.known.json', import.meta.url));
/** The reported quay's cell and two more of the old canals; a change to the quays needs --all. */
const GATE_CELLS = ['-1_-2', '0_0', '-2_1'];
/** Metres a cell may differ by before it counts: the quays are asked every quarter of a metre. */
const SLACK_M = 1;
const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3), has = (n: string) => process.argv.includes(`--${n}`);
const read = async (path: string): Promise<Uint8Array> => { const b = readFileSync(join(ROOT, path)); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };

interface Count { quayM: number; buriedM: number; worst: { m: number; at: [number, number] } | null }

async function measure(store: GroundStore, key: string, before: boolean): Promise<Count> {
  const none: Count = { quayM: 0, buriedM: 0, worst: null };
  if (!store.covers(key)) return none;
  const input = await store.cellInput(key, 0);
  if (!input.water?.shores.length) return none;
  const { layers } = buildCell(before ? { ...input, copingOnPaving: false } : input);
  const drawn = (ls: readonly GroundLayer[]) => ls.flatMap(l => { const m = layers[l]; return m ? [m as unknown as MeshArrays] : []; });
  const [x0, y0, x1, y1] = input.rect, quay = drawnOver(drawn(['quay']), [x0 - 50, y0 - 50, x1 + 50, y1 + 50]);
  const found = buriedCoping(input.water.shores, quay, copingBase(drawn(COPING_ON), drawn(COPING_UNDER), input.water.shores, store.surface.height), QUAY_CAP_M);
  return { quayM: found.quayM, buriedM: found.buriedM, worst: found.worst ? { m: found.worst.m, at: fromLocal(found.worst.at[0], found.worst.at[1]) } : null };
}

if (process.send) {
  const store = new GroundStore(read, { parks: true, roads: true, rails: true }), ready = store.init();
  process.on('message', (key: string) => { if (!key) process.exit(0); void ready.then(() => measure(store, key, has('before'))).then(c => process.send!([key, c]), e => { console.error(key, e); process.exit(1); }); });
} else {
  const cells = arg('cells')?.split(',') ?? (has('all') ? (JSON.parse(readFileSync(`${ROOT}/roads-v1/cells.json`, 'utf8')) as { cells: string[] }).cells : GATE_CELLS), queue = [...cells], counts: Record<string, Count> = {};
  await Promise.all(Array.from({ length: Math.min(Number(arg('jobs') ?? 3), queue.length) }, () => new Promise<void>((done, fail) => {
    const child = fork(fileURLToPath(import.meta.url), has('before') ? ['--before'] : [], { execArgv: ['--import', 'tsx'] }), next = () => { child.send(queue.shift() ?? ''); };
    child.on('message', (m: [string, Count]) => { counts[m[0]] = m[1]; next(); });
    child.on('exit', code => (code ? fail(new Error('a cell could not be measured')) : done())); next();
  })));
  const all = Object.entries(counts), sum = (f: (c: Count) => number) => Math.round(all.reduce((s, [, c]) => s + f(c), 0));
  console.log(`${all.length} cells: the stone edge is buried along ${sum(c => c.buriedM)} m of ${sum(c => c.quayM)} m of quay, in ${all.filter(([, c]) => c.buriedM >= SLACK_M).length} cells`);
  for (const [k, c] of all.filter(([, q]) => q.worst && q.buriedM >= SLACK_M).sort((a, b) => b[1].buriedM - a[1].buriedM).slice(0, 12)) console.log(`  ${k}: ${c.buriedM.toFixed(0)} of ${c.quayM.toFixed(0)} m, longest ${c.worst!.m.toFixed(1)} m at ${c.worst!.at[1].toFixed(6)},${c.worst!.at[0].toFixed(6)}`);
  if (has('before')) process.exit(0);
  const known = existsSync(KNOWN) ? JSON.parse(readFileSync(KNOWN, 'utf8')) as { note: string; cells: Record<string, number> } : null;
  const now = Object.fromEntries(all.filter(([, c]) => c.buriedM >= SLACK_M).map(([k, c]) => [k, Math.round(c.buriedM)]));
  const { fails, next } = ratchet(known ? Object.fromEntries(Object.entries(known.cells).filter(([k]) => k in counts)) : null, now, SLACK_M);
  if (has('update')) {
    const list = { ...(known?.cells ?? {}) };
    for (const k of Object.keys(counts)) { if (next[k]) list[k] = next[k]; else delete list[k]; }
    writeFileSync(KNOWN, `${JSON.stringify({ note: 'Metres of quay per cell whose coping lies under the pavement or land beside it (check-quay-coping.ts). May only fall.', cells: Object.fromEntries(Object.entries(list).sort(([a], [b]) => (a < b ? -1 : 1))) }, null, 1)}\n`);
  }
  const left = has('update') ? fails.filter(f => f.kind !== 'fixed') : fails;
  if (left.length) { console.error(`check:quay-coping FAILED\n${left.map(f => `  ${f.key}: ${f.why}`).join('\n')}`); process.exit(1); }
}
