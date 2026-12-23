// Where a measured deck (stackDecks.ts) ends, does the road carry on? Past each end of each piece the nearest level there,
// another deck's top (one it ends beside too) or the ground, is compared with the piece's own: a step over MAX_STEP_M is a cliff on the road.
// Known ones (check-stack-ends.known.json: the piece's end, ceiling in metres, why) may shrink, never grow.
//
//   node --import tsx scripts/own-ground/check-stack-ends.ts [--json=<file>]
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { GroundStore, fromLocal, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { STACK_DECKS } from '../../src/canalRecall/ownGround/stackDecks.ts';

export const MAX_STEP_M = 0.4, PAST_M = [0, 1, 2, 3] as const, BESIDE_M = 3;
export interface End { id: string; end: 0 | 1; step: number; z: number; at: [number, number]; name: string }
type Top = { x: number; y: number; w: number; z: number };

/** The smallest step from level `z` at a deck's end to what lies just past it. */
export function stepPast(z: number, past: readonly { ground: number; tops: readonly number[] }[]): number {
  return Math.min(...past.map(p => Math.min(Math.abs(z - p.ground), ...p.tops.map(t => Math.abs(z - t)))));
}

async function main(): Promise<void> {
  const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3), ROOT = 'public/data/extracts/amsterdam';
  let store!: GroundStore, cells = 0;
  const fresh = async () => { store = new GroundStore(async p => { const b = readFileSync(join(ROOT, p)); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); }, { parks: true, roads: true, rails: true }); await store.init(); cells = 0; };
  await fresh();
  const wanted = new Map<string, Set<string>>(), out: End[] = [];
  for (const d of STACK_DECKS.decks) for (const e of [0, 1] as const) { const p = e ? d.p[d.p.length - 1] : d.p[0], [x, y] = toLocal(p[0], p[1]), k = store.cellAt(x, y); (wanted.get(k) ?? wanted.set(k, new Set()).get(k)!).add(`${d.id} ${e}`); }
  for (const [k, ends] of [...wanted].sort(([a], [b]) => (a < b ? -1 : 1))) {
    if (!store.osmCells.has(k)) continue;
    if (cells++ > 12) await fresh();
    await store.cellInput(k, 0);
    const decks = [...new Set([k, ...GroundStore.neighbours(k)].flatMap(c => store.decks(c)))];
    for (const key of ends) {
      const [id, e] = key.split(' '), d = decks.find(q => q.profile.id === `OSM${id}`); if (!d) continue;
      const q = d.profile, n = q.x.length, i = e === '1' ? n - 1 : 0, j = e === '1' ? n - 2 : 1, l = Math.hypot(q.x[i] - q.x[j], q.y[i] - q.y[j]) || 1, ux = (q.x[i] - q.x[j]) / l, uy = (q.y[i] - q.y[j]) / l;
      const past = PAST_M.map(t => {
        const x = q.x[i] + ux * t, y = q.y[i] + uy * t, tops: number[] = [];
        for (const o of decks) { if (o === d || x < o.profile.bbox[0] - 8 || x > o.profile.bbox[2] + 8 || y < o.profile.bbox[1] - 8 || y > o.profile.bbox[3] + 8) continue; let best: Top | null = null, bd = Infinity; for (let m = 0; m < o.profile.x.length; m++) { const g = Math.hypot(o.profile.x[m] - x, o.profile.y[m] - y); if (g < bd) { bd = g; best = { x: o.profile.x[m], y: o.profile.y[m], w: Math.max(o.profile.halfWidth[m], o.profile.edges?.left[m] ?? 0, o.profile.edges?.right[m] ?? 0), z: o.z[m] }; } } if (best && bd <= best.w + (t ? 1 : BESIDE_M)) tops.push(best.z); }
        return { ground: t ? store.surface.relief(x, y) : -Infinity, tops };
      });
      const step = stepPast(d.z[i], past), at = fromLocal(q.x[i], q.y[i]);
      out.push({ id, end: e === '1' ? 1 : 0, step: +step.toFixed(2), z: +(d.z[i] + store.surface.datumNAP).toFixed(2), at: [+at[1].toFixed(6), +at[0].toFixed(6)], name: q.name });
    }
  }
  const file = new URL('./check-stack-ends.known.json', import.meta.url), known = (existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {}) as Record<string, { m: number; why: string }>, bad = out.filter(q => q.step > MAX_STEP_M).sort((a, b) => b.step - a.step);
  if (arg('json')) writeFileSync(arg('json')!, JSON.stringify(out, null, 1));
  const fails = bad.filter(q => !(q.step <= (known[`${q.id} ${q.end}`]?.m ?? 0)));
  console.log(`${out.length} deck ends, ${bad.length} with a step over ${MAX_STEP_M} m`);
  for (const q of fails) console.log(`FAIL ${q.id} end ${q.end} ${q.name}: ${q.step} m at ${q.at.join(',')}`);
  if (fails.length) process.exitCode = 1; else console.log(`none outside the ${Object.keys(known).length} known`);
}
if (process.argv[1]?.endsWith('check-stack-ends.ts')) void main();
