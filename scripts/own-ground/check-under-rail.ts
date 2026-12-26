// The streets under rail bridges are clear to ride (underRail.ts; David on the Westerdokskade, 2026-12-18): along each
// planned street's line, at rider width (+-0.6 m) and from 0.4 m over its ground to 2.5 m up, no drawn triangle of the deck,
// its abutments, the ground or the paving crosses it.
//   npm run check:under-rail [-- --before] [--where]     --before: the relief as AHN has it, judged on the same lines
//   VIADUCT_OPTS='{"stackDecks":false}': other store options, as in check-viaducts.ts
//   --where: the metres along each street where something stands, and how high over the line it starts
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { GroundStore, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { STACK_FLOORS } from '../../src/canalRecall/ownGround/stackDecks.ts';
import { buildCell } from '../../src/canalRecall/ownGround/groundCell.ts';
import type { UnderRailFloor } from '../../src/canalRecall/ownGround/underRail.ts';

const before = process.argv.includes('--before'), HALF = 0.6, LOW = 0.4, HIGH = 2.5;
const read = async (p: string) => { const b = readFileSync(`public/data/extracts/amsterdam/${p}`); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
const laid = JSON.parse(readFileSync('src/canalRecall/ownGround/underRailFloors.json', 'utf8')) as UnderRailFloor[];
// The streets drawn as today (stage-under-rail.ts BACK) are judged on their own lines too.
const back = JSON.parse(readFileSync('src/canalRecall/ownGround/underRailBack.json', 'utf8')) as Record<string, Omit<UnderRailFloor, 'id' | 'l' | 'r'>>;
const floors: UnderRailFloor[] = [...laid, ...Object.entries(back).map(([id, b]) => ({ ...b, id, l: [], r: [] }))];
// --only=<way id>,...: just those streets.
const only = process.argv.find(a => a.startsWith('--only='))?.slice(7).split(',');
if (only) floors.splice(0, floors.length, ...floors.filter(f => only.includes(/^w(\d+)@/.exec(f.id)![1])));
const store = new GroundStore(read, { parks: true, roads: true, rails: true, ...(before ? { underRail: false } : {}), ...(process.argv.includes('--levels') ? { levels: true } : {}), ...(process.env.VIADUCT_OPTS ? JSON.parse(process.env.VIADUCT_OPTS) as object : {}) });
await store.init();
// A street lowered further for a measured deck (stackDecks.ts) is drawn at that lower level: judged on it. Where the ground did not follow, it stands over this line and fails.
const opts = (process.env.VIADUCT_OPTS ? JSON.parse(process.env.VIADUCT_OPTS) : {}) as { stackDecks?: boolean; stackFloors?: boolean };
if (!before && (opts.stackFloors ?? opts.stackDecks ?? true)) {
  const wayOf = (id: string) => id.split('@')[0], M = (a: readonly number[], b: readonly number[]) => [(b[0] - a[0]) * 68000, (b[1] - a[1]) * 111000];
  for (const [n, f] of floors.entries()) for (const g of STACK_FLOORS) {
    if (wayOf(g.id) !== wayOf(f.id)) continue;
    const nap = f.nap.map((z, i) => { let low = z; for (let k = 0; k + 1 < g.pts.length; k++) { const [ux, uy] = M(g.pts[k], g.pts[k + 1]), [px, py] = M(g.pts[k], f.pts[i]), l2 = ux * ux + uy * uy || 1, t = Math.max(0, Math.min(1, (px * ux + py * uy) / l2)); if (Math.hypot(px - ux * t, py - uy * t) < 2) low = Math.min(low, g.nap[k] + (g.nap[k + 1] - g.nap[k]) * t); } return low; });
    floors[n] = { ...floors[n], nap: nap.map((z, i) => Math.min(z, floors[n].nap[i])) };
  }
}
const cells = new Map<string, { f: UnderRailFloor; pts: [number, number][] }[]>();
for (const f of floors) { const pts = f.pts.map(p => toLocal(p[0], p[1]) as [number, number]); for (const k of new Set(pts.map(p => store.cellAt(p[0], p[1])))) (cells.get(k) ?? cells.set(k, []).get(k)!).push({ f, pts }); }
/** For --where: per street and layer, the lowest height over the line in each metre along it. */
const spans = new Map<string, Map<string, Map<number, number>>>();
const blocked = new Map<string, Map<string, number>>(), walls = new Map<string, Set<number>>(); // walls: the half metres along a street with structure under 1.2 m up
for (const [k, list] of cells) {
  const c = buildCell(await store.cellInput(k, 0));
  for (const [layer, m] of Object.entries(c.layers)) {
    if (!m?.indices) continue;
    const P = m.positions, I = m.indices;
    for (const { f, pts } of list) for (let i = 0; i + 1 < pts.length; i++) {
      const [ax, ay] = pts[i], L = Math.hypot(pts[i + 1][0] - ax, pts[i + 1][1] - ay), ux = (pts[i + 1][0] - ax) / L, uy = (pts[i + 1][1] - ay) / L;
      const s0 = pts.slice(0, i).reduce((sum, p, n) => sum + Math.hypot(pts[n + 1][0] - p[0], pts[n + 1][1] - p[1]), 0);
      const z0 = f.nap[i] - store.surface.datumNAP, z1 = f.nap[i + 1] - store.surface.datumNAP;
      for (let t = 0; t < I.length; t += 3) {
        // The triangle clipped to the rider's box: (along, across, height over the street's own line).
        let poly: number[][] = [];
        for (let q = 0; q < 3; q++) { const j = I[t + q] * 3, x = P[j] - ax, y = P[j + 1] - ay, s = x * ux + y * uy; poly.push([s, y * ux - x * uy, P[j + 2] - (z0 + (z1 - z0) * s / L)]); }
        for (const [a, lo, hi] of [[0, 0, L], [1, -HALF, HALF], [2, LOW, HIGH]] as const) for (const [lim, sign] of [[lo, 1], [hi, -1]] as const) {
          if (!poly.length) break;
          const out: number[][] = [];
          for (let q = 0; q < poly.length; q++) { const A = poly[q], B = poly[(q + 1) % poly.length], da = (A[a] - lim) * sign, db = (B[a] - lim) * sign; if (da > 1e-6) out.push(A); if ((da > 1e-6) !== (db > 1e-6)) { const w = da / (da - db); out.push(A.map((v, n) => v + (B[n] - v) * w)); } }
          poly = out;
        }
        if (poly.length < 3) continue;
        const b = blocked.get(f.id) ?? blocked.set(f.id, new Map()).get(f.id)!;
        if (layer === 'deckBody') { const low = poly.filter(q => q[2] < 1.2).map(q => q[0]); if (low.length) { const w = walls.get(f.id) ?? walls.set(f.id, new Set()).get(f.id)!; for (let n = Math.floor((s0 + Math.min(...low)) * 2); n <= Math.floor((s0 + Math.max(...low)) * 2); n++) w.add(n); } }
        b.set(layer, Math.min(b.get(layer) ?? 99, ...poly.map(q => q[2])));
        { const s = poly.map(q => q[0] + s0), z = poly.map(q => q[2]), e = spans.get(f.id) ?? spans.set(f.id, new Map()).get(f.id)!; for (let n = Math.floor(Math.min(...s)); n <= Math.max(...s); n++) { const g = e.get(layer) ?? e.set(layer, new Map()).get(layer)!; g.set(n, Math.min(g.get(n) ?? 99, ...z)); } }
      }
    }
  }
}
console.log(`${before ? 'before' : 'now'}: ${floors.length} streets, ${blocked.size} with something drawn across the rider`);
const by = new Map<string, number>(); for (const b of blocked.values()) for (const l of b.keys()) by.set(l, (by.get(l) ?? 0) + 1);
console.log(`by layer ${JSON.stringify(Object.fromEntries(by))}`);
// What it is: ground or paving across the rider is a wrong mesh, as is structure low down for over 3 m of the way on end (a wall);
// a shorter piece is a pier on the line; structure only from 1.2 m up is a low deck.
const kindOf = (id: string, b: Map<string, number>): string => {
  if ([...b.keys()].some(l => l !== 'deckBody')) return 'wrong mesh';
  const w = [...(walls.get(id) ?? [])].sort((p, q) => p - q); let run = 0, longest = 0;
  w.forEach((n, i) => { run = i && n - w[i - 1] === 1 ? run + 1 : 1; longest = Math.max(longest, run); });
  return !longest ? 'low deck' : longest > 6 ? 'wrong mesh' : 'pier';
};
if (!before) {
  const kinds = new Map<string, string[]>();
  for (const [id, b] of blocked) { const k = kindOf(id, b); (kinds.get(k) ?? kinds.set(k, []).get(k)!).push(`  ${k} ${id}: ${[...b].map(([l, z]) => `${l} from ${z.toFixed(1)} m`).join(', ')}`); }
  console.log([...kinds].map(([k, l]) => `${k} ${l.length}`).join(', '));
  const where = (l: string) => { const id = l.match(/w\d+@[\d.,]+/)![0]; return [...spans.get(id)!].map(([layer, g]) => { const n = [...g.keys()].sort((p, q) => p - q), runs: string[] = []; for (let i = 0, j = 0; i < n.length; i = j) { for (j = i + 1; j < n.length && n[j] === n[j - 1] + 1;) j++; runs.push(`${n[i]}-${n[j - 1] + 1} m (from ${Math.min(...n.slice(i, j).map(q => g.get(q)!)).toFixed(1)})`); } return `\n      ${layer}: ${runs.join(', ')}`; }).join(''); };
  for (const l of kinds.values()) console.log(l.map(q => q + (process.argv.includes('--where') ? where(q) : '')).join('\n'));
}
