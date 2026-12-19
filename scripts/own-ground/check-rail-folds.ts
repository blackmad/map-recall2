// Bridge railings that fold in across the path at their end, like a closing gate (David on the Geert Geertsenbrug, 2026-12-19: "why
// does the gate still fold in here?"). Every railing the kit draws is read off as its line (parapetTrace) and its ends measured
// (railingRuns.ts railEndFolds). A census, not a gate: a deck that narrows over the water keeps its railing on its edge, and that is
// listed too. The pins are railEnds.test.ts.
//   npm run check:rail-folds [-- --cells=-4_0,...] [--shard=1/4] [--root=<checkout>] [--json=<file>]
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

type V = [number, number];
const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const root = resolve(arg('root') ?? '.'), at = (p: string) => pathToFileURL(`${root}/src/canalRecall/ownGround/${p}`).href, data = `${root}/public/data/extracts/amsterdam`;
const { GroundStore, fromLocal } = await import(at('groundStore.ts')) as typeof import('../../src/canalRecall/ownGround/groundStore.ts');
const { buildCell } = await import(at('groundCell.ts')) as typeof import('../../src/canalRecall/ownGround/groundCell.ts');
const { parapetTrace } = await import(at('bridgeKit.ts')) as typeof import('../../src/canalRecall/ownGround/bridgeKit.ts');
// The measure is this checkout's whatever --root is, so two builds are judged alike.
const { railEndFolds } = await import('../../src/canalRecall/ownGround/railingRuns.ts');

const read = async (p: string) => { const b = readFileSync(`${data}/${p}`); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
const store = new GroundStore(read, { parks: true, roads: true, rails: true });
await store.init();
const [si, sn] = (arg('shard') ?? '1/1').split('/').map(Number);
const all = [...new Set(readdirSync(`${data}/own-ground-osm-v1`, { recursive: true }).map(f => /(-?\d+_-?\d+)\.json/.exec(String(f))?.[1]).filter((k): k is string => !!k))].sort();
const keys = arg('cells')?.split(',') ?? all.filter((_, i) => i % sn === si - 1);
interface Fold { id: string; at: V; side: number; in: number; deg: number; flat: boolean }
const folds: Fold[] = [];
let lines = 0, decks = 0;
for (const key of keys) {
  const input = await store.cellInput(key, 0).catch(() => null);
  if (!input) continue;
  const seen = new Set<string>(), flat = input.flatDecks ?? [];
  parapetTrace.fn = (id, side, pts) => {
    if (pts.length < 2) return;
    const tag = `${id}:${side}:${pts[0].p}:${pts[pts.length - 1].p}`; // the kit may try several levels of one deck
    if (seen.has(tag)) return;
    seen.add(tag); lines++;
    // A footprint deck's railing: the middle of the line lies on the outline (its ends may run on to the bank).
    const a0 = pts[Math.floor((pts.length - 1) / 2)].p, b0 = pts[Math.floor((pts.length - 1) / 2) + 1].p, m: V = [(a0[0] + b0[0]) / 2, (a0[1] + b0[1]) / 2];
    const isFlat = flat.some(ring => ring.some((a, i) => { const b = ring[(i + 1) % ring.length], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((m[0] - a[0]) * dx + (m[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(a[0] + dx * t - m[0], a[1] + dy * t - m[1]) < 0.6; }));
    for (const f of railEndFolds(pts)) if (f) folds.push({ id: id || '-', at: fromLocal(f.at[0], f.at[1]) as V, side, in: +f.in.toFixed(2), deg: Math.round(f.deg), flat: isFlat });
  };
  decks += flat.length;
  buildCell(input);
  parapetTrace.fn = null;
}
const bridges: Fold[] = [];
for (const f of folds.sort((a, b) => b.in - a.in)) if (!bridges.some(p => Math.hypot((p.at[0] - f.at[0]) * 68000, (p.at[1] - f.at[1]) * 111200) < 30)) bridges.push(f);
console.log(`${keys.length} cells, ${decks} footprint decks, ${lines} railings; ${folds.length} folded ends at ${bridges.length} bridges`);
for (const f of bridges.slice(0, 40)) console.log(`  ${f.at.map(v => v.toFixed(5)).join(',')} ${f.id}: ${f.in} m in at ${f.deg} degrees${f.flat ? ' (footprint deck)' : ''}`);
if (arg('json')) writeFileSync(arg('json')!, JSON.stringify(folds));
