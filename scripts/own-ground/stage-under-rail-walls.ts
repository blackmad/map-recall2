// The walls of underRailFloors.json, straightened: run after stage-under-rail.ts, on its output.
//   node --import tsx scripts/own-ground/stage-under-rail-walls.ts [--in=<dir>] [--to=<dir>] [--dry]
// The planner gave each wall the height of the bank behind it, point by point. Under a deck that bank is AHN's guess, up
// and down by 2 m from one point to the next, so the Bijlmerdreef's wall had a sawtooth top (David 2026-12-19: "what's
// with the zig-zagging of this wall?"). The photos show one straight face up to the deck. A street's walls now share one
// top, the deck's underside over them, and step down where they run out from under it; the street's level runs on behind the wall, so no bank comes through its foot.
import { readFileSync, writeFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { GroundStore, fromLocal, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts'; import { buildCell } from '../../src/canalRecall/ownGround/groundCell.ts';
import { WALL_PAD_M, type UnderRailFloor } from '../../src/canalRecall/ownGround/underRail.ts';
type V = [number, number];
const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.split('=')[1], SRC = 'src/canalRecall/ownGround', IN = arg('in') ?? SRC, TO = arg('to') ?? IN;
/** The bank wall of the Westerdokskade climbs with the road beside it, as its panorama shows; 700438205's photo (TMX7316010203-002608_pano_0000_000633) shows a low bank that slopes, not a wall up to the deck. Kept as planned. */
const KEEP = new Set([738234410, 700438205]);
/** Where the survey's pavement ends farther out than the planner's wall: the wall stands there, metres from the street's middle (roads-v1: 4.8 to 4.9 m beside the Oostertoegang's cycle path). */
const AT_M = new Map([[609828090, 4.9]]);
/** Streets whose level stays as wide as planned: w1413821200's bank tore open 2 m behind the wall (check:under-rail-edges: 3 hole points, 3 open edges, 2026-12-20). */
const NARROW = new Set([1413821200]);
/** Rider's headroom: what hangs lower over a wall is a girder or a lamp, not the deck. */
const CLEAR_M = 2.2, INTO_DECK_M = 0.2;
const read = async (p: string) => { const b = readFileSync(`public/data/extracts/amsterdam/${p}`); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
const store = new GroundStore(read, { parks: true, roads: true, rails: true }); await store.init();
const datum = store.surface.datumNAP, floors = JSON.parse(readFileSync(`${IN}/underRailFloors.json`, 'utf8')) as UnderRailFloor[], wayOf = (f: UnderRailFloor) => Number(/^w(\d+)@/.exec(f.id)![1]);
const bodies = new Map<string, { positions: ArrayLike<number>; indices: ArrayLike<number> } | undefined>();
/** The lowest structure over a point above `z`, scene metres; null: open sky. */
const over = async (x: number, y: number, z: number): Promise<number | null> => {
  const key = store.cellAt(x, y); if (!bodies.has(key)) bodies.set(key, buildCell({ ...(await store.cellInput(key, 0)), underRail: [] }).layers.deckBody);
  const m = bodies.get(key); let best = Infinity; if (!m) return null;
  for (let t = 0; t < m.indices.length; t += 3) { const [a, b, c] = [m.indices[t] * 3, m.indices[t + 1] * 3, m.indices[t + 2] * 3], P = m.positions, det = (P[b] - P[a]) * (P[c + 1] - P[a + 1]) - (P[c] - P[a]) * (P[b + 1] - P[a + 1]); if (Math.abs(det) < 1e-6) continue;
    const u = ((x - P[a]) * (P[c + 1] - P[a + 1]) - (P[c] - P[a]) * (y - P[a + 1])) / det, v = ((P[b] - P[a]) * (y - P[a + 1]) - (x - P[a]) * (P[b + 1] - P[a + 1])) / det; if (u < 0 || v < 0 || u + v > 1) continue;
    const h = P[a + 2] + (P[b + 2] - P[a + 2]) * u + (P[c + 2] - P[a + 2]) * v; if (h > z && h < best) best = h; }
  return best === Infinity ? null : best;
};
const byWay = new Map<number, UnderRailFloor[]>(); for (const f of floors) if (f.pano && f.walls?.length && !KEEP.has(wayOf(f))) byWay.set(wayOf(f), [...(byWay.get(wayOf(f)) ?? []), f]);
for (const [way, list] of byWay) {
  const off = AT_M.get(way), hits: number[] = [], under = new Map<object, boolean[]>();
  for (const f of list) {
    const line = f.pts.map(p => toLocal(p[0], p[1]) as V), from = f.half + WALL_PAD_M, l = [...f.l], r = [...f.r];
    for (const w of f.walls!) w.pts = w.pts.map(q => {
      const p = toLocal(q[0], q[1]) as V; let i = -1, best = 0.7; line.forEach((c, k) => { const d = Math.abs(Math.hypot(c[0] - p[0], c[1] - p[1]) - from); if (d < best) { best = d; i = k; } });
      if (i < 0) return q;
      const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], left = (b[0] - a[0]) * (p[1] - line[i][1]) - (b[1] - a[1]) * (p[0] - line[i][0]) > 0, at = off ?? from, reach = left ? l : r;
      // Keep 2 m of flat floor behind the wall's face (1 m for NARROW) so coarse paving triangles never poke through its foot, while staying within the solid retaining wall's depth.
      reach[i] = +(at + (NARROW.has(way) ? 1 : 2)).toFixed(1);
      return off === undefined ? q : fromLocal(line[i][0] + (p[0] - line[i][0]) * at / from, line[i][1] + (p[1] - line[i][1]) * at / from).map(v => +v.toFixed(6)) as V;
    });
    f.l = l; f.r = r;
    for (const w of f.walls!) for (const [k, q] of w.pts.entries()) { const [x, y] = toLocal(q[0], q[1]), h = await over(x, y, w.lo[k] - datum + CLEAR_M); (under.get(w) ?? under.set(w, []).get(w)!).push(h !== null); if (h !== null) hits.push(+(h + datum).toFixed(2)); }
  }
  const was = list.flatMap(f => f.walls!.flatMap(w => w.hi)), mid = [...hits].sort((a, b) => a - b)[hits.length >> 1];
  console.log(`w${way}: ${list.reduce((n, f) => n + f.walls!.length, 0)} walls, tops ${Math.min(...was)} to ${Math.max(...was)} m NAP; deck over ${hits.length} of ${was.length} points at ${hits.join(' ')} -> ${mid === undefined ? 'kept' : (mid + INTO_DECK_M).toFixed(2)}`);
  if (mid !== undefined) for (const f of list) for (const w of f.walls!) {
    const u = under.get(w)!, first = u.indexOf(true), last = u.lastIndexOf(true), top = +(mid + INTO_DECK_M).toFixed(2), was = w.hi;
    // Out in the open a wall only has to hold the bank beyond it: level, or down, away from the deck.
    w.hi = was.map((_, i) => (first < 0 ? Math.max(...was) : i < first ? Math.min(top, Math.max(...was.slice(0, i + 1))) : i > last ? Math.min(top, Math.max(...was.slice(i))) : top));
  }
}
if (!process.argv.includes('--dry')) writeFileSync(`${TO}/underRailFloors.json`, `[\n${floors.map(f => `  ${JSON.stringify(f)}`).join(',\n')}\n]\n`);
