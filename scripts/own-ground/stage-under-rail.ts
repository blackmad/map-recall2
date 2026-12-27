// Plans src/canalRecall/ownGround/underRailFloors.json: the streets and paths inside the A10 ring whose relief climbs
// under a rail bridge (underRail.ts). A street's centreline is sampled every metre; the stretch under rail bridge ways
// (stretches closer than JOIN_M joined: the Westerdokskade passes under a dozen tracks) is widened at both ends to the
// lowest ground within RIM_M, and where the relief stands HUMP_MIN_M over the line between those rims, the line is its floor.
//   node --import tsx scripts/own-ground/stage-under-rail.ts [--dry] [--to=<folder>] [--stack]     CANAL_AREA=city: every cell
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { GroundStore, fromLocal, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { FLOOR_BLEND_M, FLOOR_PAD_M, HUMP_MIN_M, WALL_PAD_M, joinFloorEnds, planUnderRailRuns, underRailRelief, type UnderRailFloor } from '../../src/canalRecall/ownGround/underRail.ts';
import { STACK_DECKS } from '../../src/canalRecall/ownGround/stackDecks.ts';
import { inPolygon } from '../../src/canalRecall/ownGround/levels/levels.ts';
import { ringCells } from './levels/ringCells.ts';

/** `--stack`: the streets under the measured decks (stackDecks.ts) that no floor of underRailFloors.json covers, into stackDeckFloors.json; that file and underRailBack.json stay as they are. */
const STACK = process.argv.includes('--stack');
type V = [number, number];
const ROOT = 'public/data/extracts/amsterdam', RAIL_HALF_M = 2.6, TO = process.argv.find(a => a.startsWith('--to='))?.slice(5) ?? 'src/canalRecall/ownGround', OUT = `${TO}/underRailFloors.json`;
const HALF: Record<string, number> = { primary: 6, secondary: 5.5, tertiary: 4.5, residential: 3.5, unclassified: 3.5, living_street: 3, service: 2.5, busway: 3.5, pedestrian: 3, cycleway: 2, footway: 1.5, path: 1.5 };
/** Streets left as AHN has them: on their floor the check still finds the track itself under 2.5 m up, so the rails' level there is not over a street (a yard, a ramp or a rail way wrongly tagged a bridge); check:under-rail, 2026-12-19. */
const EXCLUDED = new Set([1023788384, 1024339129, 1024339130, 604727373, 112515068, 43278123, 532747587, 737950168, 1361458551, 1389653794, 35400277, 35400278]);
/** Streets whose floor runs on past the deck beside a bank the panorama shows walled (metres): the Westerdokskade service road, on to the bridge BRU0095 (Track14_Sphere_00114). */
const RUN_ON = new Map([[738234410, 4]]);
/** Where a street's last wall runs on to, with its top (metres NAP): the Westerdokskade's bank wall meets the road deck BRU0095's abutment; the bank stood as a pale strip in the 1.7 m between them. */
const WALL_TO = new Map<number, { at: V; hi: number }>([[738234410, { at: [4.890472, 52.382194], hi: 5.47 }]]);
/** Streets whose panorama shows a wall at the embankment: the only ones that get one. The rest slope back to the relief. */
const PANORAMA = new Map([
  [738234410, 'Track14_Sphere_00114'], [388105845, 'Track14_Sphere_00114'],
  // Seen 2026-12-19, each aimed at the bank that could not stand without a wall: board-marked concrete to the deck ...
  [1413821200, 'TMX7316010203-000834_pano_0000_002816'], [37746966, 'TMX7315120208-000110_pano_0000_002906'],
  // ... ribbed grey cladding, a pale painted abutment, and the grey panels of the station hall at Zuid.
  [35582942, 'TMX7316010203-002918_pano_0000_000110'], [1014938186, 'b_20241121_1354_Track01_Sphere_00269'],
  [1284599850, 'TMX7316010203-002473_pano_0005_001110'], [66188104, 'TMX7316010203-002473_pano_0005_001110'],
  // Outside the ring, seen 2026-12-19: pale tiles up to the deck on both sides of the station at Bijlmer, jointed concrete north of it.
  [1066645308, 'recording_2024-10-24_07-57-43_01983'], [1482305034, 'recording_2024-10-24_07-57-43_01996'], [7051327, 'recording_2024-10-24_07-57-43_01994'],
  [700438205, 'TMX7316010203-002608_pano_0000_000633'],
  // The Oostertoegang: a dark brick wall straight beside the cycle path, seen 2026-12-19.
  [609828090, 'recording_2025-06-16_08-26-12_00083'],
  // Not 38751333 (Van der Madeweg) nor 909763528 (Isolatorweg): the photos show the stations' own rooms set back, no wall at the bank.
]);
/** Streets a floor does not help, drawn as today, each with its reason. */
const AS_TODAY = new Map([
  [7037658, 'the cycle paths and the pavement of the underpass lie 1 to 2 m over the road: a floor laid them all at its level (52.311041, 5.045494); STACK_BESIDE has the three'],
  [408640599, 'the cycle path climbs from -2.6 to 3.3 m NAP, the deck, just past the floor: a fault of the path, the floor changes nothing (lost the blind review of 2026-12-19)']]);
/**
 * A bank is made as wide as 45 degrees asks, up to BANK_MAX_M. Where the ground beside it still leaves more than 1 m2 over
 * BANK_CLIFF (60 degrees) the street cannot close without a wall and is drawn as today (BACK, with the reason). The blind
 * review of 2026-12-19 took an unwalled bank of 1.3 m/m and tied ones of 1.5 to 1.7; the two it refused stood at 2.0 and 2.4.
 */
const BANK_SLOPE = 1, BANK_CLIFF = 1.7, BANK_MAX_M = 8, BACK = `${TO}/underRailBack.json`;
/** A floor stops this far short of the next street's edge, so the step between the two levels lies on the pavement, not on the road. */
const STEP_ROOM_M = 1.2;
const read = async (p: string) => { const b = readFileSync(`${ROOT}/${p}`); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
const store = new GroundStore(read, { parks: true, roads: true, rails: true, underRail: false, stackDecks: STACK });
await store.init();
const datum = store.surface.datumNAP;
/**
 * The decks themselves, rail (railDeckRings.json) and the reviewed road crossings' (data/crossings/runtime.json): AHN has no ground under
 * any of them, and a station's deck runs metres past its outer track (check-under-decks.ts, 2026-12-20: 132 streets and paths under a deck
 * had something across the rider, most of them climbing such a hump that no rail line's own width reached).
 */
type Deck = { ring: V[]; box: readonly [number, number, number, number] };
const deckOf = (geo: V[]): Deck => { const ring = geo.map(p => toLocal(p[0], p[1]) as V), xs = ring.map(p => p[0]), ys = ring.map(p => p[1]); return { ring, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] }; };
const crossings = JSON.parse(readFileSync('data/crossings/runtime.json', 'utf8')), records = (Array.isArray(crossings) ? crossings : crossings.records) as { reviewed?: boolean; plan: { decks: { ring: V[] }[] } }[];
const DECKS: Deck[] = [...(JSON.parse(readFileSync('src/canalRecall/ownGround/railDeckRings.json', 'utf8')) as { ring: V[] }[]).map(d => deckOf(d.ring)), ...records.filter(r => r.reviewed).flatMap(r => r.plan.decks.map(d => deckOf(d.ring)))];
/** The measured decks (stackDecks.ts) as this store places them: AHN's fill stands under them too, and a street under one may be mapped as a tunnel. */
const stackRing = (d: { profile: { id: string; x: ArrayLike<number>; y: ArrayLike<number>; s: ArrayLike<number>; under?: [number, number][]; halfWidth: ArrayLike<number>; edges?: { left: ArrayLike<number>; right: ArrayLike<number> } } }): Deck => {
  const q = d.profile, n = q.x.length, L: V[] = [], R: V[] = [];
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), dx = q.x[b] - q.x[a], dy = q.y[b] - q.y[a], l = Math.hypot(dx, dy) || 1, wl = Math.max(q.halfWidth[i], q.edges?.left[i] ?? 0), wr = Math.max(q.halfWidth[i], q.edges?.right[i] ?? 0);
    L.push([q.x[i] - dy / l * wl, q.y[i] + dx / l * wl]); R.push([q.x[i] + dy / l * wr, q.y[i] - dx / l * wr]);
  }
  const ring = [...L, ...R.reverse()], xs = ring.map(p => p[0]), ys = ring.map(p => p[1]);
  return { ring, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] };
};
const STACK_IDS = new Set(STACK_DECKS.decks.map(d => `OSM${d.id}`)), stackRings = new Map<string, Deck>();
const inDeck = (d: Deck, x: number, y: number) => x >= d.box[0] && x <= d.box[2] && y >= d.box[1] && y <= d.box[3] && inPolygon([x, y], [d.ring]);
const out = new Map<string, UnderRailFloor & { hump: number; line: V[]; z: number[]; runOn?: boolean[] }>(), allRails: V[][] = [], streets = new Map<number, { half: number; pts: V[] }>(), waters: ((x: number, y: number) => boolean)[] = [];
for (const key of ringCells()) {
  const input = await store.cellInput(key, 0), rails = [...(input.rails ?? []), ...(input.railsAround ?? [])].filter(r => r.bridge).map(r => r.points as V[]);
  const around = new Set([key, ...GroundStore.neighbours(key)]), decks = DECKS.filter(d => d.ring.some(p => around.has(store.cellAt(p[0], p[1]))));
  const stack = [...new Set([key, ...GroundStore.neighbours(key)].flatMap(k => store.decks(k)))].filter(d => STACK_IDS.has(d.profile.id)).map(d => { let r = stackRings.get(d.profile.id); if (!r) { stackRings.set(d.profile.id, r = stackRing(d)); DECKS.push(r); } return r; });
  decks.push(...stack.filter(d => !decks.includes(d)));
  if (!rails.length && !decks.length) continue;
  allRails.push(...rails);
  const polys = input.waterAround.flatMap(w => w.polygons);
  const boxes = polys.map(r => { const xs = r[0].map(q => q[0]), ys = r[0].map(q => q[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; });
  waters.push((x, y) => polys.some((r, i) => x >= boxes[i][0] && x <= boxes[i][2] && y >= boxes[i][1] && y <= boxes[i][3] && inPolygon([x, y], r as readonly (readonly V[])[])));
  const underRail = (x: number, y: number) => decks.some(d => inDeck(d, x, y)) || rails.some(p => p.some((a, i) => { const b = p[i + 1]; if (!b) return false; const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1e-9))); return Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y) <= RAIL_HALF_M; }));
  // Ways of one street joined end to end, so a rim may lie on the next way.
  const ways = [input.osm, ...(input.osmAround ?? [])].flatMap(o => o?.ways ?? []).filter(w => HALF[w.tags.highway] && !(w.tags.bridge && w.tags.bridge !== 'no') && (!w.tags.tunnel || w.tags.tunnel === 'no' || w.tags.tunnel === 'building_passage' || (stack.length > 0 && Number(w.tags.layer ?? 0) >= 0 && w.g.some((p, i) => { const [x, y] = toLocal(p[0], p[1]), q = w.g[i + 1] ?? p, [u, v] = toLocal(q[0], q[1]), n = Math.max(1, Math.ceil(Math.hypot(u - x, v - y) / 2)); for (let k = 0; k <= n; k++) if (stack.some(d => inDeck(d, x + (u - x) * k / n, y + (v - y) * k / n))) return true; return false; })))).map(w => ({ id: w.id, tags: w.tags, half: HALF[w.tags.highway], pts: w.g.map(p => toLocal(p[0], p[1]) as V) }));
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
    const z = st.map(p => store.surface.relief(p[0], p[1])), under = st.map(p => underRail(p[0], p[1]));
    for (let [i0, i1] of planUnderRailRuns(z, under)) {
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
      if (near(allRails, p, 6) || DECKS.some(d => inDeck(d, p[0], p[1]))) for (let d = f.half + 0.5; d <= REACH_M && !to; d += 0.5) {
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
// Banks: wide enough to slope back to the relief; a street that cannot goes back to today's drawing, with the reason.
const wayOf = (f: { id: string }) => Number(/^w(\d+)@/.exec(f.id)![1]), today = store.surface.relief, back: Record<string, string> = {};
for (const f of list) {
  const pano = PANORAMA.get(wayOf(f));
  const to = WALL_TO.get(wayOf(f)), last = f.walls?.[f.walls.length - 1];
  if (to && last) { last.pts.push(to.at); last.lo.push(last.lo[last.lo.length - 1]); last.hi.push(to.hi); }
  if (pano) { f.pano = pano; continue; }
  delete f.walls; f.bl = []; f.br = [];
  const why = AS_TODAY.get(wayOf(f)); if (why) back[f.id] = why;
  for (const [side, reach, out] of [[1, f.l, f.bl], [-1, f.r, f.br]] as const) {
    const need = f.line.map((p, i) => {
      const a = f.line[Math.max(0, i - 1)], b = f.line[Math.min(f.line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let w = FLOOR_BLEND_M; w < BANK_MAX_M; w += 0.5) { let top = 0; for (let d = 0; d <= w; d += 0.5) top = Math.max(top, today(p[0] - (b[1] - a[1]) / l * side * (reach[i] + d), p[1] + (b[0] - a[0]) / l * side * (reach[i] + d)) - f.z[i]); if (1.5 * top / w <= BANK_SLOPE) return w; }
      return BANK_MAX_M;
    });
    need.forEach((w, i) => out.push(Math.max(w, need[i - 1] ?? 0, need[i + 1] ?? 0)));
  }
}
/**
 * Floors beside the plan: the Westerdokskade's road goes on from under the tracks to under the Haarlemmer Houttuinen's road deck, where
 * AHN's fill stood up to 3 m over it (panorama TMX7316010203-002924_pano_0001_000041 shows it level through both). No rail bridge lies over it.
 */
const BESIDE: UnderRailFloor[] = [{id: 'w7376066@4.8903,52.3821', pts: [[4.890477, 52.382251], [4.890428, 52.382206], [4.89037, 52.382152], [4.89031, 52.382095], [4.89024, 52.38203], [4.890193, 52.382008]], nap: [0.73, 0.8, 0.95, 1.1, 1.3, 1.42], half: 3.5, l: [6, 6, 6, 6, 6, 6], r: [6, 6, 6, 6, 6, 6], bl: [2, 2, 2, 2, 2, 2], br: [2, 2, 2, 2, 2, 2]}];
/**
 * The same for `--stack`: under the Stationsplein in Weesp the road lies 1.8 m below the cycle paths on both its sides, all three level across
 * (AHN 0.5 m ground just before and after the deck). One floor for the street laid the paths at its level, and the 2 m relief has walls smeared over them.
 */
const STACK_BESIDE: UnderRailFloor[] = [
  {"id":"w1142940876@5.0455,52.3110","pts":[[5.045279,52.310898],[5.04534,52.310937],[5.045401,52.310976],[5.045442,52.311003],[5.045523,52.311055],[5.045564,52.311081],[5.045605,52.311107]],"nap":[-2.45,-2.65,-2.87,-2.97,-3.17,-3.23,-3.23],"half":3.45,"l":[4,4,4,4,4,4,4],"r":[4,4,4,4,4,4,4],"bl":[0.5,0.5,0.5,0.5,0.5,0.5,0.5],"br":[0.5,0.5,0.5,0.5,0.5,0.5,0.5]},
  {"id":"w1142940874@5.0455,52.3110","pts":[[5.045338,52.310863],[5.045399,52.310902],[5.04546,52.310941],[5.045501,52.310967],[5.045583,52.31102],[5.045623,52.311046],[5.045664,52.311072]],"nap":[-0.68,-0.89,-1.11,-1.24,-1.32,-1.34,-1.34],"half":1.6,"l":[1.4,1.4,1.4,1.4,1.4,1.4,1.4],"r":[1.5,1.5,1.5,1.5,1.5,1.5,1.5],"bl":[0.5,0.5,0.5,0.5,0.5,0.5,0.5],"br":[0.5,0.5,0.5,0.5,0.5,0.5,0.5]},
  {"id":"w1142940871@5.0454,52.3111","pts":[[5.045201,52.310944],[5.045262,52.310983],[5.045323,52.311022],[5.045364,52.311048],[5.045446,52.3111],[5.045486,52.311127],[5.045527,52.311153]],"nap":[-0.63,-0.87,-1.11,-1.28,-1.31,-1.34,-1.34],"half":1.45,"l":[2.6,2.6,2.6,2.6,2.6,2.6,2.6],"r":[2.6,2.6,2.6,2.6,2.6,2.6,2.6],"bl":[0.5,0.5,0.5,0.5,0.5,0.5,0.5],"br":[0.5,0.5,0.5,0.5,0.5,0.5,0.5]}
];
const strip = ({ hump: _h, line: _l, z: _z, runOn: _r, ...f }: (typeof list)[number]): UnderRailFloor => f;
for (let again = true; again;) {
  again = false;
  const now = underRailRelief(today, datum, list.filter(f => !back[f.id]).map(strip));
  for (const f of list) {
    if (back[f.id] || f.pano) continue;
    const R = Math.max(...f.l, ...f.r) + BANK_MAX_M + 1, xs = f.line.map(p => p[0]), ys = f.line.map(p => p[1]); let steep = 0, worst = 0, at: V = [0, 0];
    for (let x = Math.min(...xs) - R; x <= Math.max(...xs) + R; x += 0.5) for (let y = Math.min(...ys) - R; y <= Math.max(...ys) + R; y += 0.5) {
      if (!(now(x, y) < today(x, y) - 0.05) || waters.some(w => w(x, y))) continue;
      const g = (z: typeof now) => Math.hypot(z(x + 0.5, y) - z(x - 0.5, y), z(x, y + 0.5) - z(x, y - 0.5)), s = g(now);
      if (s <= BANK_CLIFF || s <= g(today) + 0.1) continue;
      steep += 0.25; if (s > worst) { worst = s; at = [x, y]; }
    }
    if (steep > 1) { back[f.id] = `its bank would stand ${worst.toFixed(1)} m/m over ${steep.toFixed(0)} m2 without a wall (at ${fromLocal(...at).map(v => v.toFixed(5)).join(',')})`; if (process.argv.includes('--why')) console.log(`  back ${f.id}: hump ${f.hump.toFixed(1)}, ${back[f.id]}`); }
  }
}
console.log(`${walls} walls, ${filled} points widened to the water or the next street`);
console.log(`${Object.keys(back).length} streets back to today's drawing`);
const all = [...out.values()].filter(f => !back[f.id]).sort((a, b) => (a.id < b.id ? -1 : 1));
console.log(`${all.length} streets under a rail bridge on a hump of ${HUMP_MIN_M} m or more; highest ${all.slice().sort((a, b) => b.hump - a.hump).slice(0, 8).map(f => `${f.id} ${f.hump.toFixed(1)} m`).join(' | ')}; over 1 m: ${all.filter(f => f.hump >= 1).length}`);
// BACK keeps their lines: check:under-rail still judges those streets.
if (STACK) {
  const have = (JSON.parse(readFileSync(OUT, 'utf8')) as UnderRailFloor[]).map(f => f.pts.map(p => toLocal(p[0], p[1]) as V)), under = [...stackRings.values()];
  const mine = all.filter(f => f.line.some((p, i) => { const q = f.line[i + 1] ?? p; for (let k = 0; k < 6; k++) { const x = p[0] + (q[0] - p[0]) * k / 6, y = p[1] + (q[1] - p[1]) * k / 6; if (under.some(d => inDeck(d, x, y))) return true; } return false; }) && !have.some(h => f.line.every(p => near([h], p, 3))));
  console.log(`${mine.length} of them under a measured deck and new`);
  if (!process.argv.includes('--dry')) writeFileSync(`${TO}/stackDeckFloors.json`, `[\n${[...mine.map(strip), ...STACK_BESIDE].sort((a, b) => (a.id < b.id ? -1 : 1)).map(f => `  ${JSON.stringify(f)}`).join(',\n')}\n]\n`);
} else if (!process.argv.includes('--dry')) writeFileSync(OUT, `[\n${joinFloorEnds([...all.map(strip), ...BESIDE]).sort((a, b) => (a.id < b.id ? -1 : 1)).map(f => `  ${JSON.stringify(f)}`).join(',\n')}\n]\n`), writeFileSync(BACK, `{\n${list.filter(f => back[f.id]).sort((a, b) => (a.id < b.id ? -1 : 1)).map(f => `  ${JSON.stringify(f.id)}: ${JSON.stringify({ why: back[f.id], pts: f.pts, nap: f.nap, half: f.half })}`).join(',\n')}\n}\n`);
