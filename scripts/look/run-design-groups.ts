/**
 * One design per run, pass 2 (lane A2, 2026-12-12): split each wall run into design groups and measure them.
 *
 * A design group: the members of one Ordekaart design-unit segment (design-units-v1/segments.json, 2+ members) inside
 * the run; otherwise a maximal chain of party-wall neighbours (look/wallRows.ts partyWallPairs) of the run with the same
 * BAG construction year, the same drawn storey count and street-front widths within GROUP_WIDTH_TOL of each other.
 * Storey count and front width come from a run-design census JSON (run-design-census.ts --json, flag on: the count then
 * depends on the wall top only, not on the pand's dice).
 *
 *   node --import tsx scripts/look/run-design-groups.ts --tile 8413/5385 --census <tile>-after.json [--json out.json] [--run 22tm8n]
 */
import '../world/useBrowserMath.ts';
import fs from 'node:fs';
import path from 'node:path';
import { PreviewSession } from '../house-preview/preview.ts';
import { EXTRACT } from '../world/pipeline.ts';
import { asPolygons } from '../../src/canalRecall/threeBuildingFeatures.ts';
import { partyWallPairs } from '../../src/canalRecall/look/wallRows.ts';

const args = process.argv.slice(2), opt = (k: string) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
const short = (id: unknown) => String(id).replace(/^.*\./, '');
/** Front widths of one group differ by at most this share of the wider. */
export const GROUP_WIDTH_TOL = 0.1;

const tile = opt('--tile')!, census = JSON.parse(fs.readFileSync(opt('--census')!, 'utf8')) as { pands: Array<{ id: string; run: string; described: string | null; grid: { storeys: number; lengthM: number } | null }> };
const byId = new Map(census.pands.map(p => [p.id, p]));
const segOf = new Map<string, string>();
for (const s of (JSON.parse(fs.readFileSync(path.join(EXTRACT, 'design-units-v1/segments.json'), 'utf8')) as { segments: { seed: string; members: string[] }[] }).segments)
  if (s.members.length >= 2) for (const m of s.members) segOf.set(m, s.seed);
const session = new PreviewSession('photo');
const styled = (await session.rows(tile)).map(r => r.styled);
const runs = new Map<string, typeof styled>();
for (const f of styled) { const r = f.properties.wallRun; if (typeof r === 'string' && byId.has(short(f.properties.id))) runs.set(r, [...runs.get(r) ?? [], f]); }

type Member = { id: string; year: number | null; storeys: number | null; widthM: number | null; described: string | null; group: string; rule: 'segment' | 'chain' | 'single' };
const out: Record<string, { members: Member[]; order: string[] }> = {};
const ruleCount = { segment: 0, chain: 0, single: 0 };
for (const [run, fs0] of runs) {
  const ids = fs0.map(f => short(f.properties.id));
  const pairs = partyWallPairs(fs0.map(f => ({ id: ids[fs0.indexOf(f)], ring: (asPolygons(f.geometry)[0]?.[0] ?? []) as [number, number][], year: null })));
  const info = fs0.map((f, i) => { const c = byId.get(ids[i])!; return { id: ids[i], year: Number.isFinite(Number(f.properties.constructionYear)) ? Number(f.properties.constructionYear) : null, storeys: c.grid?.storeys ?? null, widthM: c.grid?.lengthM ?? null, described: c.described }; });
  // Union-find: segments first, then same-design party-wall chains among the rest.
  const parent = ids.map((_, i) => i), find = (i: number): number => parent[i] === i ? i : (parent[i] = find(parent[i]));
  const join = (a: number, b: number) => { parent[find(a)] = find(b); };
  const seg = ids.map(id => segOf.get(id) ?? null);
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) if (seg[i] && seg[i] === seg[j]) join(i, j);
  const same = (a: typeof info[number], b: typeof info[number]) => a.year !== null && a.year === b.year && a.storeys !== null && a.storeys === b.storeys
    && a.widthM !== null && b.widthM !== null && Math.abs(a.widthM - b.widthM) <= GROUP_WIDTH_TOL * Math.max(a.widthM, b.widthM);
  for (const [i, j] of pairs) if (!seg[i] && !seg[j] && same(info[i], info[j])) join(i, j);
  const size = new Map<number, number>(); ids.forEach((_, i) => size.set(find(i), (size.get(find(i)) ?? 0) + 1));
  const members: Member[] = info.map((m, i) => {
    const rule = seg[i] ? 'segment' as const : size.get(find(i))! > 1 ? 'chain' as const : 'single' as const;
    ruleCount[rule]++;
    return { ...m, group: `${run}/${ids[find(i)]}`, rule };
  });
  // Street order: walk the party-wall graph from an end (a member with one neighbour), else from the first.
  const nb = ids.map(() => [] as number[]); for (const [i, j] of pairs) { nb[i].push(j); nb[j].push(i); }
  const order: string[] = [], seen = new Set<number>();
  const walk = (s: number) => { const stack = [s]; while (stack.length) { const i = stack.pop()!; if (seen.has(i)) continue; seen.add(i); order.push(ids[i]); stack.push(...nb[i].filter(j => !seen.has(j))); } };
  const ends = ids.map((_, i) => i).filter(i => nb[i].length <= 1);
  for (const s of [...ends, ...ids.map((_, i) => i)]) if (!seen.has(s)) walk(s);
  out[run] = { members, order };
}
const all = Object.values(out).flatMap(r => r.members), groups = new Map<string, number>();
for (const m of all) groups.set(m.group, (groups.get(m.group) ?? 0) + 1);
const bucket = (n: number) => n === 1 ? '1' : n === 2 ? '2' : n <= 5 ? '3-5' : '6+';
const share: Record<string, number> = { '1': 0, '2': 0, '3-5': 0, '6+': 0 };
for (const m of all) share[bucket(groups.get(m.group)!)]++;
console.log(`tile ${tile}: ${Object.keys(out).length} runs, ${all.length} run members, ${groups.size} groups`);
console.log(`members by rule: segment ${ruleCount.segment}, chain ${ruleCount.chain}, single ${ruleCount.single}`);
console.log(`members by group size: ${Object.entries(share).map(([k, v]) => `${k}: ${v} (${(100 * v / all.length).toFixed(1)} %)`).join(', ')}`);
const want = opt('--run');
if (want && out[want]) {
  const ms = new Map(out[want].members.map(m => [m.id, m]));
  for (const id of out[want].order) { const m = ms.get(id)!; console.log(`${id} year ${m.year} width ${m.widthM?.toFixed(2)} storeys ${m.storeys} ${m.rule} ${m.group.split('/')[1]} (${groups.get(m.group)})${m.described ? ` described:${m.described}` : ''}`); }
}
const json = opt('--json');
if (json) fs.writeFileSync(json, JSON.stringify(out));
