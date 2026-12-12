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
import { designGroupOf, frontAxisDeg, GROUP_BEARING_STEP_DEG } from '../../src/canalRecall/look/runDesign.ts';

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

// --proxy (pass 3, `?runDesign=groups`): how often a member's own street-axis estimate (frontAxisDeg) agrees with the
// direction to its party-wall neighbour (the street), per plot rule; and the groups the proxy draws on these runs.
if (args.includes('--proxy')) {
  const KXm = 111_320 * Math.cos((52.37 * Math.PI) / 180), KYm = 110_540;
  const rules: Array<[string, number]> = [['shorter side', 1], ['deep 1.25 else longer', 1.25], ['deep 1.5 else longer', 1.5], ['longer side', Infinity]];
  const ok = rules.map(() => 0), snapSame = rules.map(() => 0); let n = 0, nPairs = 0;
  const sizes = new Map<string, number>(); let members = 0, singles = 0;
  for (const [run, fs0] of runs) {
    const gen = fs0.filter(f => !byId.get(short(f.properties.id))?.described);
    const rings = gen.map(f => (asPolygons(f.geometry)[0]?.[0] ?? []) as [number, number][]);
    const cen = rings.map(r => [r.reduce((a, p) => a + p[0], 0) / r.length * KXm, r.reduce((a, p) => a + p[1], 0) / r.length * KYm]);
    for (const [i, j] of partyWallPairs(gen.map((f, k) => ({ id: String(k), ring: rings[k], year: null })))) {
      const dir = ((Math.atan2(cen[j][1] - cen[i][1], cen[j][0] - cen[i][0]) * 180) / Math.PI + 360) % 180; nPairs++;
      rules.forEach(([, deep], k) => {
        const a = frontAxisDeg(rings[i], deep), b = frontAxisDeg(rings[j], deep);
        for (const x of [a, b]) { if (x === null) continue; const d = Math.abs(((x - dir + 270) % 180) - 90); if (d <= 15) ok[k]++; }
        if (a !== null && b !== null && Math.round(a / GROUP_BEARING_STEP_DEG) % 12 === Math.round(b / GROUP_BEARING_STEP_DEG) % 12) snapSame[k]++;
      });
      n += 2;
    }
    for (const f of gen) { members++; const g = designGroupOf(`run:${run}`, f.geometry); if (!g) singles++; else sizes.set(g, (sizes.get(g) ?? 0) + 1); }
  }
  rules.forEach(([name], k) => console.log(`axis rule ${name}: within 15 deg of the neighbour direction ${(100 * ok[k] / n).toFixed(1)} %; party-wall pairs snapping alike ${(100 * snapSame[k] / nPairs).toFixed(1)} %`));
  const byGroup = { 1: singles, 2: 0, '3-5': 0, '6+': 0 } as Record<string, number>, gl: number[] = [...Array(singles).fill(1)];
  for (const v of sizes.values()) { gl.push(v); if (v === 1) byGroup['1'] += 1; else if (v === 2) byGroup['2'] += 2; else if (v <= 5) byGroup['3-5'] += v; else byGroup['6+'] += v; }
  gl.sort((a, b) => a - b);
  console.log(`proxy groups: ${members} members; members by group size ${Object.entries(byGroup).map(([k, v]) => `${k}: ${(100 * v / members).toFixed(1)} %`).join(', ')}; groups ${gl.length}, median ${gl[gl.length >> 1]}, quartiles ${gl[gl.length >> 2]}-${gl[(3 * gl.length) >> 2]}, singles ${(100 * gl.filter(x => x === 1).length / gl.length).toFixed(1)} % of groups, longest ${gl[gl.length - 1]}`);
}
