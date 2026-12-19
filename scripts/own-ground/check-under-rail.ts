// The streets under rail bridges are clear to ride (underRail.ts; David on the Westerdokskade, 2026-12-18): along each
// planned street's line, at rider width (+-0.6 m) and from 0.4 m over its ground to 2.5 m up, no drawn triangle of the deck,
// its abutments, the ground or the paving crosses it.
//   npm run check:under-rail [-- --before]     --before: the relief as AHN has it, judged on the same lines
//   --only=51202955,w1413821200@4.9336,...  (ways, or whole ids separated by ;)   --where: every half metre blocked, with its layer, heights and place
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { fromLocal, GroundStore, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { buildCell } from '../../src/canalRecall/ownGround/groundCell.ts';
import type { UnderRailFloor } from '../../src/canalRecall/ownGround/underRail.ts';

const before = process.argv.includes('--before'), HALF = 0.6, LOW = 0.4, HIGH = 2.5;
const read = async (p: string) => { const b = readFileSync(`public/data/extracts/amsterdam/${p}`); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
const laid = JSON.parse(readFileSync('src/canalRecall/ownGround/underRailFloors.json', 'utf8')) as UnderRailFloor[];
// The streets drawn as today (stage-under-rail.ts BACK) are judged on their own lines too.
const back = JSON.parse(readFileSync('src/canalRecall/ownGround/underRailBack.json', 'utf8')) as Record<string, Omit<UnderRailFloor, 'id' | 'l' | 'r'>>;
const only = process.argv.find(a => a.startsWith('--only='))?.slice(7).split(/;|,(?=w?\d{5})/), where = process.argv.includes('--where');
const floors: UnderRailFloor[] = [...laid, ...Object.entries(back).map(([id, b]) => ({ ...b, id, l: [], r: [] }))].filter(f => !only || only.some(o => f.id === o || f.id.startsWith(`w${o.replace(/^w/, '')}@`)));
/** --where: per street, half metre and layer: the lowest and highest point of what crosses the rider there, and its place. */
const spots = new Map<string, Map<string, { lo: number; hi: number; at: [number, number]; tone?: string }>>();
const store = new GroundStore(read, { parks: true, roads: true, rails: true, ...(before ? { underRail: false } : {}), ...(process.argv.includes('--levels') ? { levels: true } : {}) });
await store.init();
const cells = new Map<string, { f: UnderRailFloor; pts: [number, number][] }[]>();
for (const f of floors) { const pts = f.pts.map(p => toLocal(p[0], p[1]) as [number, number]); for (const k of new Set(pts.map(p => store.cellAt(p[0], p[1])))) (cells.get(k) ?? cells.set(k, []).get(k)!).push({ f, pts }); }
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
        if (where) {
          const list = spots.get(f.id) ?? spots.set(f.id, new Map()).get(f.id)!, sm = poly.reduce((a, q) => a + q[0], 0) / poly.length, k = `${String(Math.floor((s0 + sm) * 2) / 2).padStart(6)} ${layer}`, e = list.get(k) ?? { lo: 99, hi: -99, at: fromLocal(ax + ux * sm, ay + uy * sm) as [number, number] };
          for (const q of poly) { e.lo = Math.min(e.lo, q[2]); e.hi = Math.max(e.hi, q[2]); }
          if (m.colors) e.tone = [0, 1, 2].map(n => m.colors![I[t] * 3 + n].toFixed(2)).join('/');
          list.set(k, e);
        }
        b.set(layer, Math.min(b.get(layer) ?? 99, ...poly.map(q => q[2])));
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
  for (const l of kinds.values()) console.log(l.join('\n'));
}
for (const [id, list] of spots) { console.log(`${id} nap ${floors.find(f => f.id === id)!.nap[0]}`); for (const [k, e] of [...list].sort((a, b) => parseFloat(a[0]) - parseFloat(b[0]))) console.log(`  ${k} ${e.lo.toFixed(2)}..${e.hi.toFixed(2)} ${e.at.map(v => v.toFixed(6)).join(',')} ${e.tone ?? ''}`); }
