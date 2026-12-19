// The outlines of the rail bridges' decks (BGT overbruggingsdeel, type dek, PDOK, CC0), for the closed deck the game draws between the
// tracks' slabs (src/canalRecall/ownGround/railDecks.ts). Every deck polygon that carries MIN_M metres or more of a rail bridge's line.
// A road's own bridge is not one, though a tram runs on it or the metro under it: the Nieuwe Leeuwarderweg's viaduct got the metro's
// deck drawn over its carriageway (check:bridge-gaps, 2026-12-19). Such an outline carries about as many metres of road bridge as of track.
//   node --import tsx scripts/own-ground/build-rail-decks.ts [--out=<file>] [--from=<file>]     --from: the outlines of an earlier run, not PDOK's
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { bgt, type BgtFeature } from '../crossings/sources.ts';
import { GroundStore, fromLocal, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';

const MIN_M = 6, TILE = 0.01, SIMPLIFY_M = 0.08;
type P = [number, number];
const out = process.argv.find(a => a.startsWith('--out='))?.slice(6) ?? 'src/canalRecall/ownGround/railDeckRings.json';
const read = async (p: string) => { const b = readFileSync(`public/data/extracts/amsterdam/${p}`); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
const store = new GroundStore(read, { rails: true });
await store.init();
const samples: P[] = [], tiles = new Set<string>();
for (const k of store.railCells) for (const w of await store.railCell(k)) if (w.bridge) for (let i = 0; i + 1 < w.points.length; i++) {
  const [a, b] = [w.points[i], w.points[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  for (let s = 0.5; s < L; s++) { const p: P = [a[0] + (b[0] - a[0]) * s / L, a[1] + (b[1] - a[1]) * s / L], g = fromLocal(p[0], p[1]); samples.push(p); tiles.add(`${Math.floor(g[0] / TILE)},${Math.floor(g[1] / TILE)}`); }
}
console.log(`${samples.length} m of rail bridge in ${tiles.size} tiles`);
const from = process.argv.find(a => a.startsWith('--from='))?.slice(7), decks = new Map<string, BgtFeature>(), list = from ? [] : [...tiles];
await Promise.all([0, 1, 2, 3].map(async () => { for (let t = list.pop(); t; t = list.pop()) { const [x, y] = t.split(',').map(Number); for (const f of await bgt('overbruggingsdeel', [x * TILE, y * TILE, (x + 1) * TILE, (y + 1) * TILE])) decks.set(f.id, f); } }));
const inside = (r: readonly P[], x: number, y: number) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
/** Douglas-Peucker on an open line. */
const simple = (p: P[]): P[] => {
  let w = 0, at = 0; const [a, b] = [p[0], p[p.length - 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-9;
  for (let i = 1; i + 1 < p.length; i++) { const d = Math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-6 ? Math.hypot(p[i][0] - a[0], p[i][1] - a[1]) : Math.abs((b[0] - a[0]) * (p[i][1] - a[1]) - (b[1] - a[1]) * (p[i][0] - a[0])) / L; if (d > w) { w = d; at = i; } }
  return w <= SIMPLIFY_M ? [a, b] : [...simple(p.slice(0, at + 1)).slice(0, -1), ...simple(p.slice(at))];
};
const kinds: Record<string, number> = {}, rows: { id: string; ring: P[]; railM: number }[] = [];
for (const f of decks.values()) {
  const type = String(f.props.type_overbruggingsdeel ?? f.props.bgt_type ?? f.props.type ?? ''); kinds[type] = (kinds[type] ?? 0) + 1;
  if (type && type !== 'dek') continue;
  const ring = f.coords[0].map(p => toLocal(p[0], p[1]) as P), xs = ring.map(p => p[0]), ys = ring.map(p => p[1]), b = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  const railM = samples.filter(p => p[0] >= b[0] && p[0] <= b[2] && p[1] >= b[1] && p[1] <= b[3] && inside(ring, p[0], p[1])).length;
  if (railM < MIN_M) continue;
  const s = simple(ring).slice(0, -1);
  if (s.length >= 3) rows.push({ id: f.id, ring: s.map(p => fromLocal(p[0], p[1]).map(v => Math.round(v * 1e6) / 1e6) as P), railM });
}
if (from) for (const r of JSON.parse(readFileSync(from, 'utf8')) as { id: string; ring: P[] }[]) { const l = r.ring.map(p => toLocal(p[0], p[1]) as P); rows.push({ ...r, railM: samples.filter(p => inside(l, p[0], p[1])).length }); }
// The motor roads' bridge metres in each outline. ProRail's own decks (L0004) stay: there only a service road crosses.
const ROAD_SHARE = 0.4, MOTOR = /^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street|service|busway)(_link)?$/;
const roadM = new Map<string, number>(), boxes = rows.filter(r => !r.id.startsWith('L0004.')).map(r => { const l = r.ring.map(p => toLocal(p[0], p[1]) as P), xs = l.map(p => p[0]), ys = l.map(p => p[1]); return { id: r.id, l, b: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] }; });
const seen = new Set<number>();
for (const k of store.osmCells) for (const w of (await store.osmCell(k))?.ways ?? []) {
  if (seen.has(w.id) || !w.tags.bridge || w.tags.bridge === 'no' || !MOTOR.test(w.tags.highway ?? '')) continue;
  seen.add(w.id); const g = w.g.map(p => toLocal(p[0], p[1]) as P);
  for (let i = 0; i + 1 < g.length; i++) { const [a, b] = [g[i], g[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let s = 0.5; s < L; s++) { const x = a[0] + (b[0] - a[0]) * s / L, y = a[1] + (b[1] - a[1]) * s / L; for (const r of boxes) if (x >= r.b[0] && x <= r.b[2] && y >= r.b[1] && y <= r.b[3] && inside(r.l, x, y)) roadM.set(r.id, (roadM.get(r.id) ?? 0) + 1); } }
}
for (const r of [...rows]) if ((roadM.get(r.id) ?? 0) >= ROAD_SHARE * r.railM) { rows.splice(rows.indexOf(r), 1); console.log(`left out ${r.id} (${r.railM} m of track, ${roadM.get(r.id)} m of road bridge: the road's deck)`); }
// A path's bridge under the tracks lies in the rail decks' own outlines: a polygon whose rail metres mostly lie in larger decks is not one.
// ProRail's own (L0004) go before another keeper's.
const rail = (id: string) => id.startsWith('L0004.');
const area = (r: readonly P[]) => Math.abs(r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2, local = new Map(rows.map(r => [r.id, r.ring.map(p => toLocal(p[0], p[1]) as P)]));
for (const r of [...rows].sort((a, b) => area(local.get(a.id)!) - area(local.get(b.id)!))) {
  const own = local.get(r.id)!, mine = samples.filter(p => inside(own, p[0], p[1])), rest = rows.filter(q => q !== r && (rail(r.id) === rail(q.id) ? area(local.get(q.id)!) > area(own) : rail(q.id)));
  if (mine.length && mine.filter(p => rest.some(q => inside(local.get(q.id)!, p[0], p[1]))).length > 0.6 * mine.length) { rows.splice(rows.indexOf(r), 1); console.log(`left out ${r.id} (${r.railM} m, in a larger deck)`); }
}
rows.sort((a, b) => (a.id < b.id ? -1 : 1));
writeFileSync(out, `[\n${rows.map(r => `  ${JSON.stringify({ id: r.id, ring: r.ring })}`).join(',\n')}\n]\n`);
const covered = samples.filter(p => rows.some(r => inside(r.ring.map(q => toLocal(q[0], q[1]) as P), p[0], p[1]))).length;
console.log(JSON.stringify(kinds), `${rows.length} decks carry ${covered} of ${samples.length} m; ${out}`);
