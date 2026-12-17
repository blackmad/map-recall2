// Compact summary of a city ground audit (lane 0-A ground-census, 2026-12-17), for committing beside a report: the
// city and ride-priority totals, the causes, the ranked cells and every cell's defects in one line, and where each named
// place (GROUND_SPOTS and FEEDBACK_GROUND_SPOTS) ranks among the 125 m tiles. Reads <dir>/baseline.json and the shard
// parts beside it (audit-ground.ts --city --shard=i/n, then --merge); --baseline names another file (a dated copy:
// the tracked baseline.json stays the 2026-11-10 G0 baseline that --named reads).
//
//   node --import tsx scripts/own-ground/audit-summary.ts [--dir artifacts/ground-audit] [--baseline file.json] [--prev old-baseline.json] --out docs/reports/x.json
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { FEEDBACK_GROUND_SPOTS, GROUND_SPOTS, GROUND_SPOT_RADIUS_M } from '../../src/canalRecall/ownGround/groundRegressions.ts';

const arg = (n: string) => { const a = process.argv.find(x => x.startsWith(`--${n}=`)); if (a) return a.slice(n.length + 3); const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] : undefined; };
const DIR = arg('dir') ?? 'artifacts/ground-audit', OUT = arg('out');
if (!OUT) { console.log('usage: audit-summary.ts [--dir artifacts/ground-audit] [--baseline file.json] [--prev old.json] --out <file.json>'); process.exit(1); }
const BASELINE = arg('baseline') ?? join(DIR, 'baseline.json');
const base = JSON.parse(readFileSync(BASELINE, 'utf8'));
const KEYS = ['shardM2', 'sliverM2', 'sliverN', 'thinM2', 'pokeM2', 'pokeSevereM2', 'zfightM2', 'crackM2', 'voidM2', 'floatM2', 'floatSevereM2', 'tjN', 'tjSevereN', 'openGroundShardM2'] as const;
type Cell = Record<(typeof KEYS)[number], number> & { key: string; priorityShare: number; triangles: number };
const cells = base.cells as Cell[];
const round = (o: Record<string, number>) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Math.round(v)]));
const sum = (cs: Cell[], w: (c: Cell) => number = () => 1) => round(Object.fromEntries(KEYS.map(k => [k, cs.reduce((a, c) => a + (c[k] ?? 0) * w(c), 0)])));
// Gate score as audit-ground.ts (tear: > 5 cm poke + cracks + 20 per severe T-junction), weighted 1 + priority share.
const tear = (d: any) => (d.pokeSevereM2 ?? 0) + (d.crackM2 ?? 0) + 20 * (d.tjSevereN ?? 0);

// Tiles from the shard parts (tiles with >= 1 m2 shard).
const parts = [0, 1, 2, 3, 4, 5, 6, 7].map(i => join(DIR, `part${i}.json`)).filter(f => existsSync(f)).map(f => JSON.parse(readFileSync(f, 'utf8')));
const tiles = parts.flatMap(p => p.tiles as { cell: string; tile: string; x: number; y: number; weight: number; tally: any }[]);
const ranked = (score: (t: typeof tiles[number]) => number) => { const s = [...tiles].sort((a, b) => score(b) - score(a)); return new Map(s.map((t, i) => [t, i + 1])); };
const byTear = ranked(t => tear(t.tally) * (1 + t.weight)), byShard = ranked(t => t.tally.shardM2 * (1 + t.weight)), byPoke = ranked(t => t.tally.pokeSevereM2 * (1 + t.weight));
const placeRank = (lng: number, lat: number, r: number) => {
  const [x, y] = toLocal(lng, lat), near = tiles.filter(t => Math.hypot(t.x - x, t.y - y) <= Math.max(r, 90));
  const best = (m: Map<unknown, number>) => (near.length ? Math.min(...near.map(t => m.get(t)!)) : null);
  return { tiles: near.length, tear: best(byTear), shard: best(byShard), poke5cm: best(byPoke) };
};

const prio = cells.filter(c => c.priorityShare >= 0.5);
const prev = arg('prev') && existsSync(arg('prev')!) ? JSON.parse(readFileSync(arg('prev')!, 'utf8')) : null;
const summary = {
  generated: base.generated, source: `${BASELINE} (audit-ground.ts --city, 4 shards merged)`, resM: base.resM, lod: base.lod, thresholds: base.thresholds,
  tilesRanked: tiles.length,
  city: { cells: cells.length, ...sum(cells) },
  ridePriority: {
    note: 'cells with priorityShare >= 0.5 (the 100 m sample grid inside the ride-priority gebieden, ridePriority.ts); weighted: every cell x its share',
    cells: prio.length, ...sum(prio), weighted: sum(cells, c => c.priorityShare),
  },
  previous: prev ? { generated: prev.generated, base: prev.base, totals: round(prev.totals) } : null,
  causes: Object.fromEntries(Object.entries(base.causes as Record<string, number>).slice(0, 25)),
  cellRank: (base.cellRank as any[]).slice(0, 30).map(r => ({ ...r, priorityShare: cells.find(c => c.key === r.key)?.priorityShare })),
  ridePriorityCellRank: [...cells].filter(c => c.priorityShare > 0).sort((a, b) => tear(b) * (1 + b.priorityShare) - tear(a) * (1 + a.priorityShare)).slice(0, 30).map((c, i) => ({ rank: i + 1, key: c.key, priorityShare: c.priorityShare, tear: Math.round(tear(c)), shardM2: Math.round(c.shardM2), pokeSevereM2: Math.round(c.pokeSevereM2), crackM2: Math.round(c.crackM2), zfightM2: Math.round(c.zfightM2), floatM2: Math.round(c.floatM2) })),
  g0Places: (base.spotRanks as any[]),
  feedbackPlaces: FEEDBACK_GROUND_SPOTS.map(s => ({ id: s.id, kind: s.kind, notes: s.notes, shardM2: s.shardM2, ...placeRank(s.lng, s.lat, s.r) })),
  g0PlaceRanksHere: GROUND_SPOTS.map(s => ({ id: s.id, ...placeRank(s.lng, s.lat, GROUND_SPOT_RADIUS_M) })),
  cells: cells.map(c => [c.key, c.priorityShare, ...KEYS.map(k => Math.round(c[k] ?? 0))]),
  cellColumns: ['key', 'priorityShare', ...KEYS],
};
writeFileSync(OUT, JSON.stringify(summary) + '\n');
console.log(`wrote ${OUT}`);
console.log(JSON.stringify({ city: summary.city, ridePriority: { cells: summary.ridePriority.cells, shardM2: summary.ridePriority.shardM2, pokeM2: summary.ridePriority.pokeM2, pokeSevereM2: summary.ridePriority.pokeSevereM2, zfightM2: summary.ridePriority.zfightM2, crackM2: summary.ridePriority.crackM2, floatM2: summary.ridePriority.floatM2, sliverM2: summary.ridePriority.sliverM2 } }, null, 1));
