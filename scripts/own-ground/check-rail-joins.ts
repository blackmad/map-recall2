// City-wide rail join check (lane R2-A 2026-11-13; player notes bc28e25e "rails don't connect to bridges" at the
// Cornelis Lelylaan tram viaduct and 3997ffb6 "do we need a bigger regression check?" at the Zaanstraat rail viaduct).
// Builds every rail-v1 cell as the game does (LOD 0, default flags) and checks, from railJoins.ts:
//
//   join      every bridge-to-ground join: ballast every 0.5 m over ±8 m, no gap, no step over 0.15 m, no slope over
//             1.5 × RAIL_GRADE;
//   free      every free bridge end meets land or another bed;
//   crossing  every road bridge over a track and rail bridge over a road: the upper one at least 3 m over the lower.
//
//   npx tsx scripts/own-ground/check-rail-joins.ts                 (exit 1 on a failure not in the allow-list, or an
//                                                                    allow-list entry that now passes: shrink it)
//   npx tsx scripts/own-ground/check-rail-joins.ts --print         (counts and the worst 20, never fails)
//   npx tsx scripts/own-ground/check-rail-joins.ts --at=lng,lat,halfM   (the cells around a spot only)
//   npx tsx scripts/own-ground/check-rail-joins.ts --json=out.json --shard=i/n --write-allow
//   npx tsx scripts/own-ground/check-rail-joins.ts --jobs=4        (the whole run as 4 shard processes, merged and judged
//                                                                    as one: pins and the ratchet both ways; check:canal)
//
// The allow-list (scripts/own-ground/rail-joins-allow.json) is a ratchet: failures it lists pass, entries that pass
// must be removed (the check fails until they are), and nothing new may be added except with an ortho verdict.
// Named pins (RAIL_JOIN_PINS) must be found at their spot; they guard the check's liveness.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { GroundStore, toLocal, fromLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { buildCell, type GroundLayer } from '../../src/canalRecall/ownGround/groundCell.ts';
import { RAIL_SECTION, type RailWay } from '../../src/canalRecall/ownGround/railTracks.ts';
import { bedOrSetInRails, SET_IN_TOP_LIFT_M, trackAt, joinSites, judgeCrossing, judgeFree, judgeJoin, measureJoin, railRoadCrossings, ratchet, uniqueWays, type JoinFailure, type RailJoinAllow, type RoadLine } from '../../src/canalRecall/ownGround/railJoins.ts';
import type { Vec2 } from '../../src/canalRecall/ownGround/surface.ts';
import { hitsAt, triIndex, type TriIndex } from './probe-rails-class.ts';
import { readExtract } from './probe-rails.ts';

/** How far a listed join's step may pass the one it was listed with, metres. */
const WORSE_STEP_M = 0.1;
export const ALLOW_FILE = 'scripts/own-ground/rail-joins-allow.json';

/**
 * Named spots that must be in the run's failures before their fix and out of them after (lane R2-A): `live` the
 * baseline failure count within radiusM at main 61f08cf3e, `maxAfter` after the lane's fix.
 */
export interface RailJoinPin { id: string; note: string; at: [number, number]; radiusM: number; liveBefore: number; maxAfter: number }
export const RAIL_JOIN_PINS: readonly RailJoinPin[] = [
  { id: 'lelylaan-tram-decks', note: 'bc28e25e "rails don\'t connect to bridges" (build 4bbff45, 2026-11-13): the tram decks on the Cornelis Lelylaan viaduct over the Ringweg-West', at: [4.8425, 52.35798], radiusM: 60, liveBefore: 3, maxAfter: 0 },
  { id: 'zaanstraat-rail-yard-viaduct', note: '3997ffb6 "I thought we fixed rails & overpasses everywhere?" (build 4bbff45, 2026-11-13): the Haarlem line viaduct over the Zaanstraat', at: [4.88147, 52.38644], radiusM: 60, liveBefore: 57, maxAfter: 1 },
  // maxAfter 1 at the Zaanstraat: the footway under the viaduct's west end measures 2.96 m of the 3 m clearance (allow-listed).
  // Lane 0 ground-tunnel-joins (2026-12-17, main 69651034fe): a dry road deck over the tracks with one end mid-structure
  // (BGT h1 there, DTM void under it) took that end's level from the relief's void and tilted down onto the ballast.
  // surface.ts addDeck voidEnds holds the void end at the other end's level.
  { id: 'ringweg-west-rail-deck-ends', note: 'Ringweg-West (A10) over the Hemboog / Sloterdijk tracks: OSM 293658313, 75922269, 221205615 deck ends in the void, 1.6-2.2 m over the ballast', at: [4.85525, 52.40625], radiusM: 25, liveBefore: 3, maxAfter: 0 },
  // Lane 0 ground-rail-ends (2026-12-18, main 2a9071bc64): De Bogen's 6.5 m masonry floor ran to the deck ends over
  // the embankment toward Centraal (ballast 6.8 against 4.8 on the embankment): seven tracks stepped 1.7 m or climbed
  // 0.1-0.9. railBridge.ts eastTaperM drops the floor at the rail grade toward the box's east edge.
  { id: 'de-bogen-east-end', note: 'Haarlemmer Houttuinen (De Bogen) rail viaduct\'s east end onto the embankment toward Centraal, seven tracks at 4.8906-4.8910, 52.3822-52.3825', at: [4.8908, 52.38237], radiusM: 25, liveBefore: 7, maxAfter: 0 },
  { id: 'a10-ijburglaan-tram-deck-end', note: 'A10 Oost / IJburglaan over the IJburg tram: OSM 866749025 deck end in the void, 0.65-1.12 m over the ballast', at: [4.97226, 52.3673], radiusM: 20, liveBefore: 3, maxAfter: 0 },
  { id: 'amstel-metro-beside-floors', note: 'The metro by Amstel station beside the levelled streets under it: the floors lowered the tracks too, steps of 0.27-0.51 m (PR 449); the slope of 0.112 at 4.91699,52.34779 is older and listed', at: [4.91679, 52.34776], radiusM: 12, liveBefore: 4, maxAfter: 1 },
];

const BED = new Set<GroundLayer>(['ballast']);
const ROAD = new Set<GroundLayer>(['asphalt', 'klinker', 'brick', 'cycle', 'paving', 'deckTop', 'tram']);
const LAND = new Set<GroundLayer>([...ROAD, 'land', 'park', 'wood', 'square', 'parking', 'lawn', 'garden', 'bed', 'shrub', 'bark', 'sand', 'parkGravel', 'parkPath', 'gravel', 'quay', 'bare', 'hedge']);
/** Rails without a bed: a tram's, set into a paved street. */
const RAILS = new Set<GroundLayer>(['track']);
const ALL = new Set<GroundLayer>([...BED, ...RAILS, ...LAND]);

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);

export interface RunResult { cells: number; sites: { join: number; free: number; crossing: number }; failures: JoinFailure[] }

export async function run(opts: { /** GroundStore options (A/B of a flag). */ store?: Record<string, unknown>; keys?: string[]; shard?: [number, number]; log?: (s: string) => void; /** Print the samples of the joins within 25 m of this point (game frame). */ trace?: Vec2 } = {}): Promise<RunResult> {
  const store = new GroundStore(readExtract, { roads: true, ...opts.store });
  await store.init();
  const all = opts.keys ?? [...store.railCells].filter(k => store.covers(k)).sort();
  // Built cells as tri indexes (bed, roads, land), least recently used dropped past CACHE.
  // Cells are judged column by column, so a cell is wanted again within a column or not at all: 16 build as few as 24
  // did, in two thirds of the memory.
  const CACHE = 16, cache = new Map<string, TriIndex | null>();
  const cell = async (k: string): Promise<TriIndex | null> => {
    if (cache.has(k)) { const v = cache.get(k)!; cache.delete(k); cache.set(k, v); return v; }
    let v: TriIndex | null = null;
    if (store.covers(k)) v = triIndex(buildCell(await store.cellInput(k, 0)), ALL);
    cache.set(k, v);
    if (cache.size > CACHE) cache.delete(cache.keys().next().value!);
    return v;
  };
  // Cells near a set of points (a piece is drawn by the cell owning its middle: a seam's samples need both).
  const cellsNear = async (pts: readonly Vec2[]): Promise<TriIndex[]> => {
    const ks = new Set<string>();
    for (const [x, y] of pts) for (const dx of [-4, 4]) for (const dy of [-4, 4]) ks.add(store.cellAt(x + dx, y + dy));
    return (await Promise.all([...ks].sort().map(cell))).filter((c): c is TriIndex => !!c);
  };
  // A point exactly on a shared mesh vertex or edge can miss both triangles in float32: nudge 5 cm when nothing is hit.
  const sampler = (ixs: TriIndex[], layers: ReadonlySet<GroundLayer>) => (x: number, y: number) => {
    for (const [dx, dy] of [[0, 0], [0.05, 0], [-0.05, 0], [0, 0.05], [0, -0.05]]) {
      const zs = ixs.flatMap(ix => hitsAt(ix, x + dx, y + dy)).filter(h => layers.has(h.layer)).map(h => h.z);
      if (zs.length) return zs;
    }
    return [];
  };
  // What a cell has to judge, read from the maps alone (~5 s for the city; building the cells is the rest of the run).
  const sitesOf = async (k: string) => {
    const [x0, y0, x1, y1] = store.cellRect(k), inside = (p: Vec2) => p[0] >= x0 && p[0] < x1 && p[1] >= y0 && p[1] < y1;
    const rails = uniqueWays((await Promise.all(GroundStore.neighbours(k).map(c => store.railCell(c).catch(() => [] as RailWay[])))).flat());
    const own = joinSites(rails, inside), osm = await store.osmCell(k);
    const seen = new Set<number>(), roads: RoadLine[] = [];
    for (const w of osm?.ways ?? []) {
      const t = w.tags;
      if (!t.highway || seen.has(w.id)) continue;
      seen.add(w.id);
      const bridge = !!t.bridge && t.bridge !== 'no', tunnel = !!t.tunnel && t.tunnel !== 'no';
      roads.push({ id: String(w.id), highway: t.highway, bridge, tunnel, layer: Number((t.layer ?? '0').split(';')[0]) || 0, name: t.name, points: w.g.map(p => toLocal(p[0], p[1])) });
    }
    return { own, crossings: railRoadCrossings(rails, roads, inside) };
  };
  const work: { key: string; own: ReturnType<typeof joinSites>; crossings: ReturnType<typeof railRoadCrossings> }[] = [];
  for (const key of all) { const s = await sitesOf(key); if (s.own.length || s.crossings.length) work.push({ key, ...s }); }
  // A site on a seam needs both cells, so a shard takes a run of neighbours: dealing them out built 122 cells for 94.
  const mine = contiguous(work, ...(opts.shard ?? [0, 1]));
  const failures: JoinFailure[] = [], sites = { join: 0, free: 0, crossing: 0 };
  let n = 0;
  for (const { own, crossings } of mine) {
    n++;
    for (const s of own) {
      const ixs = await cellsNear(s.path), gravel = sampler(ixs, BED), bed = bedOrSetInRails(s, gravel, sampler(ixs, RAILS));
      if (s.cls === 'join') {
        sites.join++;
        const m = measureJoin(s.path, s.join, bed), f = judgeJoin(s, m);
        if (opts.trace && Math.hypot(s.at[0] - opts.trace[0], s.at[1] - opts.trace[1]) < 25) opts.log?.(`trace ${s.id} gap ${s.gap} join@${s.join}: ${m.zs.map(z => (Number.isFinite(z) ? z.toFixed(2) : '--')).join(' ')}`);
        if (f) failures.push(f);
      } else {
        sites.free++;
        const tops = bed(s.at[0], s.at[1]);
        const f = judgeFree(s, tops.length ? Math.max(...tops) : NaN, gravel(s.at[0], s.at[1]).length ? RAIL_SECTION.topLift : SET_IN_TOP_LIFT_M, sampler(ixs, LAND), (x, y) => gravel(x, y));
        if (f) failures.push(f);
      }
    }
    for (const c of crossings) {
      sites.crossing++;
      const ixs = await cellsNear([c.at]), [x, y] = c.at;
      const f = judgeCrossing(c, bedOrSetInRails(trackAt(c.rail, c.at), sampler(ixs, BED), sampler(ixs, RAILS))(x, y), sampler(ixs, ROAD)(x, y), store.surface.height(x, y));
      if (f) failures.push(f);
    }
    if (n % 10 === 0) opts.log?.(`${n} cells, ${failures.length} failures so far`);
  }
  for (const f of failures) (f.detail ??= {}).lngLat = fromLocal(f.at[0], f.at[1]).map(v => v.toFixed(5)).join(',');
  failures.sort((a, b) => b.score - a.score);
  return { cells: n, sites, failures };
}

/** Shard `i` of `n`: an equal run of the cells ordered column by column, so a shard's cells lie side by side. */
export function contiguous<T extends { key: string }>(cells: readonly T[], i: number, n: number): T[] {
  const at = (c: T) => c.key.split('_').map(Number);
  const sorted = [...cells].sort((a, b) => at(a)[0] - at(b)[0] || at(a)[1] - at(b)[1]);
  return sorted.slice(Math.floor(i * sorted.length / n), Math.floor((i + 1) * sorted.length / n));
}

export function loadAllow(): RailJoinAllow[] { return existsSync(ALLOW_FILE) ? (JSON.parse(readFileSync(ALLOW_FILE, 'utf8')) as { allow: RailJoinAllow[] }).allow : []; }

/** Failures within a pin's radius. */
export function pinCount(failures: readonly JoinFailure[], pin: RailJoinPin): number {
  const [x, y] = toLocal(...pin.at);
  return failures.filter(f => Math.hypot(f.at[0] - x, f.at[1] - y) <= pin.radiusM).length;
}

async function main(): Promise<void> {
  const print = process.argv.includes('--print'), t0 = performance.now();
  const shardArg = arg('shard'), shard = shardArg ? (shardArg.split('/').map(Number) as [number, number]) : undefined;
  let keys: string[] | undefined;
  const at = arg('at');
  if (at) {
    const [lng, lat, half] = at.split(',').map(Number), store = new GroundStore(readExtract, { roads: true });
    await store.init();
    const [x, y] = toLocal(lng, lat), set = new Set<string>();
    for (let dx = -half; dx <= half; dx += 25) for (let dy = -half; dy <= half; dy += 25) set.add(store.cellAt(x + dx, y + dy));
    keys = [...set].filter(k => store.railCells.has(k) && store.covers(k)).sort();
  }
  const tr = arg('trace')?.split(',').map(Number), flags = Object.fromEntries((arg('flags') ?? '').split(',').filter(Boolean).map(f => f.split('=')).map(([k, v]) => [k, v === '1' || v === 'true' ? true : v === '0' || v === 'false' ? false : Number(v)]));
  const jobs = Math.max(1, Number(arg('jobs') ?? 1) || 1);
  const r = jobs > 1 && !keys && !shard && !tr
    ? await runSharded(jobs)
    : await run({ store: flags, keys, shard, log: s => console.error(s), ...(tr ? { trace: toLocal(tr[0], tr[1]) } : {}) });
  const byCls = (c: string) => r.failures.filter(f => f.cls === c).length;
  console.log(`rail joins: ${r.cells} cells, ${r.sites.join} joins, ${r.sites.free} free ends, ${r.sites.crossing} road/rail crossings; failures ${r.failures.length} (join ${byCls('join')}, free ${byCls('free')}, crossing ${byCls('crossing')}) in ${((performance.now() - t0) / 1000).toFixed(0)} s`);
  const byKind: Record<string, number> = {};
  for (const f of r.failures) byKind[`${f.cls}/${f.kind}`] = (byKind[`${f.cls}/${f.kind}`] ?? 0) + 1;
  console.log(`  by class/kind: ${JSON.stringify(byKind)}`);
  console.log('  worst 20:');
  for (const f of r.failures.slice(0, 20)) console.log(`    ${f.cls.padEnd(8)} ${String(f.kind).padEnd(7)} ${f.detail?.lngLat}  ${f.reasons.join('; ')}${f.detail?.road ? `  (${f.detail.road})` : ''}`);
  const json = arg('json');
  if (json) writeFileSync(json, JSON.stringify(r, null, 1));
  let failed = false;
  const whole = !keys && !shard;
  const [aLng, aLat, aHalf] = (at ?? '').split(',').map(Number);
  for (const pin of RAIL_JOIN_PINS) {
    // A focused run (--at) judges only the pins inside its square; a shard judges none (its cells are partial).
    if (shard || (at && Math.max(Math.abs(toLocal(...pin.at)[0] - toLocal(aLng, aLat)[0]), Math.abs(toLocal(...pin.at)[1] - toLocal(aLng, aLat)[1])) > aHalf)) continue;
    const c = pinCount(r.failures, pin), ok = c <= pin.maxAfter;
    if (!ok) failed = true;
    console.log(`${ok ? 'ok  ' : 'FAIL'} pin ${pin.id}: ${c} failures within ${pin.radiusM} m (pin <= ${pin.maxAfter}; ${pin.liveBefore} before the fix)`);
  }
  if (process.argv.includes('--write-allow')) {
    const allow = r.failures.map(f => ({ id: f.id, reason: `baseline ${f.detail?.lngLat}: ${f.reasons.join('; ')}` }));
    writeFileSync(ALLOW_FILE, `${JSON.stringify({ note: 'check:rail-joins ratchet (lane R2-A 2026-11-13). May only shrink: fix a join and delete its line; add one only with an orthophoto verdict in its reason.', allow }, null, 1)}\n`);
    console.log(`wrote ${allow.length} entries to ${ALLOW_FILE}`);
    return;
  }
  if (whole || shard) {
    const allow = loadAllow(), { fresh, fixed } = ratchet(r.failures, allow);
    // A shard sees only its cells: an allowed id it did not visit is not "fixed".
    const fixedHere = shard ? [] : fixed;
    console.log(`allow-list ${allow.length}: ${fresh.length} new failures, ${fixedHere.length} allowed ids now pass (remove them)`);
    for (const f of fresh) console.log(`  NEW ${f.id} ${f.detail?.lngLat} ${f.reasons.join('; ')}`);
    // Ten ids a line: the gate shows only the last 40 lines of a failing unit, and a long list must fit in them.
    for (let i = 0; i < fixedHere.length; i += 10) console.log(`  PASSES (remove from allow-list) ${fixedHere.slice(i, i + 10).join(' ')}`);
    // A listed join may not get worse than the step it was listed with: PR 449 took one from 0.18 to 3.43 m unseen.
    const listed = new Map(allow.map(x => [x.id, x.reason])), stepOf = (s: string) => Number(/step ([\d.]+) m/.exec(s)?.[1] ?? 0);
    const worse = r.failures.filter(f => f.cls === 'join' && listed.has(f.id) && stepOf(f.reasons.join('; ')) > stepOf(listed.get(f.id)!) + WORSE_STEP_M);
    for (const f of worse) console.log(`  WORSE ${f.id} ${f.detail?.lngLat} ${f.reasons.join('; ')} (listed: ${listed.get(f.id)})`);
    if (fresh.length || fixedHere.length || worse.length) failed = true;
  }
  if (failed && !print) process.exit(1);
}
/**
 * The whole run as `jobs` shard processes (check:canal, 2026-11-29: 425 s in one process was the gate's long pole).
 * Cells are judged independently, so the shards' failures together are the whole run's; the caller then judges the
 * pins and the ratchet on the union exactly as a whole run does. Flags other than --jobs are passed to every shard.
 */
async function runSharded(jobs: number): Promise<RunResult> {
  const dir = mkdtempSync(join(tmpdir(), 'rail-joins-'));
  const pass = process.argv.slice(2).filter(a => !/^--(jobs|json|shard|write-allow|print)(=|$)/.test(a));
  try {
    const parts = await Promise.all(Array.from({ length: jobs }, (_, i) => new Promise<RunResult>((resolve, reject) => {
      const out = join(dir, `${i}.json`);
      const child = spawn(process.execPath, [...process.execArgv, process.argv[1], ...pass, `--shard=${i}/${jobs}`, `--json=${out}`, '--print'], { stdio: ['ignore', 'ignore', 'pipe'] });
      const err: Buffer[] = [];
      child.stderr.on('data', (b: Buffer) => err.push(b));
      child.on('close', code => {
        if (code === 0 && existsSync(out)) resolve(JSON.parse(readFileSync(out, 'utf8')) as RunResult);
        else reject(new Error(`rail-joins shard ${i}/${jobs} exited ${code}:\n${Buffer.concat(err).toString('utf8').slice(-4000)}`));
      });
    })));
    const failures = parts.flatMap(p => p.failures).sort((a, b) => b.score - a.score);
    const sites = { join: 0, free: 0, crossing: 0 };
    for (const p of parts) for (const k of Object.keys(sites) as (keyof typeof sites)[]) sites[k] += p.sites[k];
    console.error(`rail joins: ${jobs} shards merged`);
    return { cells: parts.reduce((n, p) => n + p.cells, 0), sites, failures };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

if (process.argv[1]?.endsWith('check-rail-joins.ts')) main().catch(e => { console.error(e); process.exit(1); });
