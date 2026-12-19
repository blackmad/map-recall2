// Plans src/canalRecall/ownGround/underRailFloors.json: the streets and paths inside the A10 ring whose relief climbs
// under a rail bridge (underRail.ts). A street's centreline is sampled every metre; the stretch under rail bridge ways
// (stretches closer than JOIN_M joined: the Westerdokskade passes under a dozen tracks) is widened at both ends to the
// lowest ground within RIM_M, and where the relief stands HUMP_MIN_M over the line between those rims, the line is its floor.
//   node --import tsx scripts/own-ground/stage-under-rail.ts [--dry]
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { GroundStore, fromLocal, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { FLOOR_PAD_M, HUMP_MIN_M, WALL_PAD_M, type UnderRailFloor } from '../../src/canalRecall/ownGround/underRail.ts';
import { inPolygon } from '../../src/canalRecall/ownGround/levels/levels.ts';
import { ringCells } from './levels/ringCells.ts';

type V = [number, number];
const ROOT = 'public/data/extracts/amsterdam', RAIL_HALF_M = 2.6, JOIN_M = 12, RIM_M = 15, OUT = 'src/canalRecall/ownGround/underRailFloors.json';
const HALF: Record<string, number> = { primary: 6, secondary: 5.5, tertiary: 4.5, residential: 3.5, unclassified: 3.5, living_street: 3, service: 2.5, pedestrian: 3, cycleway: 2, footway: 1.5, path: 1.5 };
/** Streets left as AHN has them: on their floor the check still finds the track itself under 2.5 m up, so the rails' level there is not over a street (a yard, a ramp or a rail way wrongly tagged a bridge); check:under-rail, 2026-12-19. */
const EXCLUDED = new Set([1023788384, 1024339129, 1024339130, 604727373, 112515068, 43278123, 532747587, 737950168, 1361458551, 1389653794, 35400277, 35400278]);
/** Streets whose floor runs on past the deck beside a bank the panorama shows walled (metres): the Westerdokskade service road, on to the bridge BRU0095 (Track14_Sphere_00114). */
const RUN_ON = new Map([[738234410, 12]]);
/** A floor stops this far short of the next street's edge, so the step between the two levels lies on the pavement, not on the road. */
const STEP_ROOM_M = 1.2;
const read = async (p: string) => { const b = readFileSync(`${ROOT}/${p}`); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
const store = new GroundStore(read, { parks: true, roads: true, rails: true, underRail: false });
await store.init();
const datum = store.surface.datumNAP;
const out = new Map<string, UnderRailFloor & { hump: number; line: V[]; z: number[]; runOn?: boolean[] }>(), allRails: V[][] = [], streets = new Map<number, { half: number; pts: V[] }>(), waters: ((x: number, y: number) => boolean)[] = [];
for (const key of ringCells()) {
  const input = await store.cellInput(key, 0), rails = [...(input.rails ?? []), ...(input.railsAround ?? [])].filter(r => r.bridge).map(r => r.points as V[]);
  if (!rails.length) continue;
  allRails.push(...rails);
  const polys = input.waterAround.flatMap(w => w.polygons);
  const boxes = polys.map(r => { const xs = r[0].map(q => q[0]), ys = r[0].map(q => q[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; });
  waters.push((x, y) => polys.some((r, i) => x >= boxes[i][0] && x <= boxes[i][2] && y >= boxes[i][1] && y <= boxes[i][3] && inPolygon([x, y], r as readonly (readonly V[])[])));
  const underRail = (x: number, y: number) => rails.some(p => p.some((a, i) => { const b = p[i + 1]; if (!b) return false; const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1e-9))); return Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y) <= RAIL_HALF_M; }));
  // Ways of one street joined end to end, so a rim may lie on the next way.
  const ways = [input.osm, ...(input.osmAround ?? [])].flatMap(o => o?.ways ?? []).filter(w => HALF[w.tags.highway] && !(w.tags.bridge && w.tags.bridge !== 'no') && !(w.tags.tunnel && w.tags.tunnel !== 'no')).map(w => ({ id: w.id, tags: w.tags, half: HALF[w.tags.highway], pts: w.g.map(p => toLocal(p[0], p[1]) as V) }));
  for (const w of ways) streets.set(w.id, w);
  for (const w of ways) {
    if (EXCLUDED.has(w.id) || Number(w.tags.layer ?? 0) > 0) continue;
    if (!w.pts.some((a, i) => { const b = w.pts[i + 1]; if (!b) return underRail(a[0], a[1]); const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2)); for (let k = 0; k <= n; k++) if (underRail(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n)) return true; return false; })) continue;
    const grow = (pts: V[], used: Set<number>): V[] => {
      for (let guard = 0; guard < 4; guard++) {
        const end = pts[pts.length - 1], prev = pts[pts.length - 2], dir = Math.atan2(end[1] - prev[1], end[0] - prev[0]);
        const next = ways.filter(o => !used.has(o.id)).flatMap(o => [o.pts, [...o.pts].reverse()].filter(q => Math.hypot(q[0][0] - end[0], q[0][1] - end[1]) < 0.3).map(q => ({ o, q, turn: Math.abs(Math.atan2(Math.sin(Math.atan2(q[1][1] - q[0][1], q[1][0] - q[0][0]) - dir), Math.cos(Math.atan2(q[1][1] - q[0][1], q[1][0] - q[0][0]) - dir))) }))).sort((a, b) => a.turn - b.turn)[0];
        if (!next || next.turn > 0.9) break;
        used.add(next.o.id); pts = [...pts, ...next.q.slice(1)];
      }
      return pts;
    };
    const used = new Set([w.id]), line = grow([...grow([...w.pts], used)].reverse(), used);
    const st: V[] = [];
    for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l)); for (let k = 0; k < n; k++) st.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
    st.push(line[line.length - 1]);
    const z = st.map(p => store.surface.relief(p[0], p[1])), under = st.map(p => underRail(p[0], p[1])), runs: [number, number][] = [];
    for (let i = 0; i < st.length; i++) if (under[i]) { const l = runs[runs.length - 1]; if (l && i - l[1] <= JOIN_M) l[1] = i; else runs.push([i, i]); }
    for (const [a, b] of runs) {
      let i0 = a, i1 = b;
      for (let i = a; i >= Math.max(0, a - RIM_M); i--) if (z[i] < z[i0]) i0 = i;
      for (let i = b; i <= Math.min(st.length - 1, b + RIM_M); i++) if (z[i] < z[i1]) i1 = i;
      if (i0 === a && a === 0 || i1 === b && b === st.length - 1 || i1 - i0 < 3) continue;
      const end0 = i1, at = (i: number) => z[i0] + (z[end0] - z[i0]) * (i - i0) / (end0 - i0);
      const level = (i: number) => (i <= end0 ? at(i) : z[i]);
      let hump = 0; for (let i = i0; i <= i1; i++) hump = Math.max(hump, z[i] - at(i));
      if (hump < HUMP_MIN_M) continue;
      const mid = fromLocal(...st[(i0 + i1) >> 1]), id = `${mid[0].toFixed(4)},${mid[1].toFixed(4)}`;
      // Past the deck the street is on its own relief: the floor only holds its sides to that level.
      i1 = Math.min(st.length - 1, i1 + (RUN_ON.get(w.id) ?? 0));
      const keepPts = [i0, ...[...Array(i1 - i0 - 1).keys()].map(k => i0 + 1 + k).filter(i => (i - i0) % 6 === 0), i1];
      const old = out.get(id);
      if (!old || old.half < w.half) out.set(id, { id: `w${w.id}@${id}`, pts: keepPts.map(i => fromLocal(...st[i]).map(v => +v.toFixed(6)) as V), nap: keepPts.map(i => +(level(i) + datum).toFixed(2)), half: w.half, l: [], r: [], hump, line: keepPts.map(i => st[i]), z: keepPts.map(level), ...(i1 > end0 ? { runOn: keepPts.map(i => i > end0) } : {}) });
    }
  }
}
// Sideways: on to the water or the edge of a street at the same level under the same deck (no heap of paving left between them); else to
// the embankment, behind a wall where it stands over 1 m up under the deck and no other street is in the way.
const REACH_M = 12, SAME_LEVEL_M = 0.7, WALL_MIN_M = 1;
const toSeg = (p: V, a: V, b: V) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1e-9))); return { d: Math.hypot(a[0] + dx * t - p[0], a[1] + dy * t - p[1]), t }; };
const near = (lines: Iterable<V[]>, p: V, r: number) => { for (const l of lines) for (let i = 0; i + 1 < l.length; i++) if (toSeg(p, l[i], l[i + 1]).d <= r) return true; return false; };
const list = [...out.values()];
let walls = 0, filled = 0;
for (const f of list) {
  for (const [side, reach] of [[1, f.l], [-1, f.r]] as const) {
    let wall: { pts: [number, number][]; lo: number[]; hi: number[] } | null = null;
    const end = () => { if (wall && wall.pts.length > 1) { (f.walls ??= []).push(wall); walls++; } wall = null; };
    f.line.forEach((p, i) => {
      const a = f.line[Math.max(0, i - 1)], b = f.line[Math.min(f.line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n: V = [-(b[1] - a[1]) / l * side, (b[0] - a[0]) / l * side];
      const at = (d: number): V => [p[0] + n[0] * d, p[1] + n[1] * d], pad = f.half + FLOOR_PAD_M;
      let to = 0;
      const on = !!f.runOn?.[i];
      if (near(allRails, p, 6)) for (let d = f.half + 0.5; d <= REACH_M && !to; d += 0.5) {
        const q = at(d);
        if (waters.some(w => w(q[0], q[1]))) to = d; else if (list.some(o => o !== f && o.line.some((c, k) => { const e = o.line[k + 1]; if (!e) return false; const h = toSeg(q, c, e); return h.d < o.half && Math.abs(o.z[k] + (o.z[k + 1] - o.z[k]) * h.t - f.z[i]) < SAME_LEVEL_M; }))) to = Math.max(0.1, d - STEP_ROOM_M);
      }
      if (to) filled++;
      reach.push(+Math.max(pad, to).toFixed(1));
      const q = at(f.half + WALL_PAD_M), behind = at(pad + 2), hi = store.surface.relief(behind[0], behind[1]);
      const clear = ![...streets.values()].some(o => o.pts !== undefined && !f.line.some(c => near([o.pts], c, 0.3)) && near([o.pts], q, o.half + 1));
      if (!to && hi - f.z[i] > WALL_MIN_M && (on || near(allRails, q, 8)) && clear) { wall ??= { pts: [], lo: [], hi: [] }; wall.pts.push(fromLocal(...q).map(v => +v.toFixed(6)) as V); wall.lo.push(+(f.z[i] + datum).toFixed(2)); wall.hi.push(+(hi + datum).toFixed(2)); } else end();
    });
    end();
  }
}
console.log(`${walls} walls, ${filled} points widened to the water or the next street`);
const all = [...out.values()].sort((a, b) => (a.id < b.id ? -1 : 1));
console.log(`${all.length} streets under a rail bridge on a hump of ${HUMP_MIN_M} m or more; highest ${all.slice().sort((a, b) => b.hump - a.hump).slice(0, 8).map(f => `${f.id} ${f.hump.toFixed(1)} m`).join(' | ')}; over 1 m: ${all.filter(f => f.hump >= 1).length}`);
if (!process.argv.includes('--dry')) writeFileSync(OUT, `[\n${all.map(({ hump: _h, line: _l, z: _z, runOn: _r, ...f }) => `  ${JSON.stringify(f)}`).join(',\n')}\n]\n`);
