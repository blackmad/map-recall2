/**
 * One design per run (lane A2, `?runDesign`, 2026-12-12): what the game draws inside each wall run (the facts tiles'
 * `rows`, look/wallRows.ts) on one z14 tile.
 *
 * Per pand on the game's path (meshBuildingFor + buildFeatureChunk, photo look, the tile's streets/profiles/context):
 * its longest street run's storey grid (layoutProbe: storeys, ground and storey height, exposed wall), the crown it
 * draws (roof kind, the mesher's own cornice strip, the crown-group wall extras on its street walls), and the per-house
 * draws that show on the front (bay count and width, door bay, cell variant). Runs with at least three generic members
 * that no model hides (modelCovered.ts) are reported: spread of storey and ground height, the first-floor-line step
 * between party-wall neighbours, and how many crowns the run draws.
 *
 *   NODE_OPTIONS=--max-old-space-size=2048 node --import tsx scripts/look/run-design-census.ts --tile 8413/5385 [--json out.json] [--runs <seed,seed>]
 *   RUN_DESIGN=1 ... the same with the flag on.
 */
import '../world/useBrowserMath.ts';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { PreviewSession } from '../house-preview/preview.ts';
import { shellStreets, shellProfiles } from '../world/shellBake.ts';
import type { Feature } from '../world/pipeline.ts';
import { buildFeatureChunk, asPolygons, meshBuildingFor } from '../../src/canalRecall/threeBuildingFeatures.ts';
import { BuildingContextIndex } from '../../src/canalRecall/buildingContextIndex.ts';
import { layoutProbe, lookVariant, type LayoutProbeRun } from '../../src/canalRecall/threeBuildingMesh.ts';
import { extraUsage } from '../../src/canalRecall/facadeExtras.ts';
import { modelCoveredIds } from './modelCovered.ts';

const REPO_ROOT = new URL('../../', import.meta.url).pathname;
const args = process.argv.slice(2), opt = (k: string) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
const short = (id: unknown) => String(id).replace(/^.*\./, '');
const boxOf = (f: Feature) => { const b = [Infinity, Infinity, -Infinity, -Infinity] as [number, number, number, number]; for (const [x, y] of asPolygons(f.geometry).flat(2)) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); } return b; };
/** The crown-group wall extras (facadeExtras.ts, facadeOrnaments.ts `group: 'crown'`). */
const CROWN_IDS = new Set(['row-cornice', 'kroonlijst', 'console-cornice', 'corbel-roofline', 'stepped-parapet', 'white-fascia', 'cornice-brackets', 'gutter']);
const CORNICE_STYLES = new Set(['canal', 'c19', 'school']);

export type CensusPand = {
  id: string; run: string; style: string; heightM: number; described: string | null;
  /** Triangles: walls chunk (of which roof class), extras chunk. */ tris: { walls: number; roof: number; extras: number };
  grid: (LayoutProbeRun & { firstFloorZ: number }) | null; at: [number, number]; eaves: 'measured' | 'planned' | 'none'; crown: string; crownExtras: string[]; variant: number; doorBay: number | null;
  /** `?runDesign=groups`: the design group drawn (null: run mode, own dice or a group of one); a hash of the whole draw. */ group: string | null; hash: string;
};

function censusPand(f: Feature, ctx: BuildingContextIndex<Feature>): CensusPand | null {
  const b = meshBuildingFor(f, 'photo');
  if (!b) return null;
  const p = f.properties as Record<string, unknown>;
  // CENSUS_NO_CONTEXT=1: draw each pand alone (no neighbours), to separate its own draw from its neighbours' walls.
  const context = process.env.CENSUS_NO_CONTEXT === "1" ? undefined : ctx.neighbors([f], g => g.properties.id === f.properties.id);
  const streets = shellStreets(REPO_ROOT, [f]), profiles = shellProfiles(REPO_ROOT);
  const runs: LayoutProbeRun[] = [];
  layoutProbe.sink = (_id, r) => runs.push(r);
  const w = buildFeatureChunk([f], 'photo', 'walls', streets, profiles, context);
  layoutProbe.sink = undefined;
  let roofTris = 0;
  for (let t = 0; t < w.indices.length; t += 3) if ((w.thin?.[w.indices[t] * 2 + 1] ?? 0) === 2) roofTris++;
  const wallsTris = w.indices.length / 3;
  const crownExtras = new Set<string>();
  let doorBay: number | null = null, doorLen = 0;
  extraUsage.record = (c, used) => {
    const cc = c as unknown as { streetSide?: boolean; f: { len: number }; layout: { doorBays: number[]; bays: number } };
    if (!cc.streetSide || cc.f.len <= 2) return;
    for (const u of used) if (CROWN_IDS.has(u)) crownExtras.add(u);
    if (cc.f.len > doorLen) { doorLen = cc.f.len; doorBay = cc.layout.doorBays.length ? cc.layout.doorBays[0] : null; }
  };
  const x = buildFeatureChunk([f], 'photo', 'extras', streets, profiles, context);
  extraUsage.record = null;
  const main = runs.filter(r => r.street && r.storeys > 0).sort((x, y) => y.lengthM - x.lengthM)[0];
  const described = b.specRecipe ? 'spec' : b.rowSeries ? 'row' : b.designSlice ? 'design' : b.layoutScale ? 'kit-scale' : p.kitWall ? 'kit' : p.frontCarrier ? 'front' : p.largeTier ? 'large' : p.houseSpec ? 'houseSpec' : main?.recipe ? 'recipe' : null;
  const roof = b.roof ? `${b.roof.plan.kind}${b.roof.plan.streetRidge ? '/street' : ''}` : 'flat';
  const strip = !b.surveyedEnvelope && !b.roof && CORNICE_STYLES.has(b.style) ? '+strip' : '';
  const ex = [...crownExtras].sort();
  const ring = asPolygons(f.geometry)[0]?.[0] ?? [[0, 0]];
  const at: [number, number] = [+(ring.reduce((s, c) => s + c[0], 0) / ring.length).toFixed(6), +(ring.reduce((s, c) => s + c[1], 0) / ring.length).toFixed(6)];
  const eaves = p.roofPlanned ? 'planned' as const : typeof p.roofEavesHeightM === 'number' ? 'measured' as const : 'none' as const;
  return { tris: { walls: wallsTris, roof: roofTris, extras: x.indices.length / 3 }, id: short(f.properties.id), at, eaves, run: String(p.wallRun ?? ''), style: b.style, heightM: b.heightM, described,
    grid: main ? { ...main, firstFloorZ: main.base + main.groundM } : null, crown: `${roof}${strip}${ex.length ? `+${ex.join('+')}` : ''}`, crownExtras: ex,
    variant: lookVariant(b.seed ?? b.id), doorBay, group: (b as { runGroup?: string }).runGroup ?? null,
    // Identity of the pand's whole draw (walls, roof, extras), for byte-identical proofs between flag modes and commits.
    hash: createHash('sha256').update(new Uint8Array(new Float32Array(w.positions).buffer)).update(new Uint8Array(new Uint32Array(w.indices).buffer)).update(new Uint8Array(new Float32Array(w.tints ?? []).buffer)).update(new Uint8Array(new Float32Array(x.positions).buffer)).update(new Uint8Array(new Uint32Array(x.indices).buffer)).digest('hex').slice(0, 16) };
}

/** Pairs of pands sharing a party wall (an edge of one on an edge of the other, over 1 m). */
function partyPairs(fs2: readonly Feature[]): Array<[string, string]> {
  const segs = new Map<string, Array<[number, number, number, number]>>();
  for (const f of fs2) { const ring = asPolygons(f.geometry)[0]?.[0] ?? []; segs.set(short(f.properties.id), ring.slice(0, -1).map((p, i) => [p[0], p[1], ring[i + 1][0], ring[i + 1][1]])); }
  const ids = [...segs.keys()], boxes = new Map(fs2.map(f => [short(f.properties.id), boxOf(f)]));
  const out: Array<[string, string]> = [];
  const kx = 111320 * Math.cos(52.37 * Math.PI / 180), ky = 110540;
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    const A = boxes.get(ids[i])!, B = boxes.get(ids[j])!;
    if (A[0] > B[2] + 1e-5 || B[0] > A[2] + 1e-5 || A[1] > B[3] + 1e-5 || B[1] > A[3] + 1e-5) continue;
    let shared = 0;
    for (const s of segs.get(ids[i])!) for (const t of segs.get(ids[j])!) {
      const ax = (s[2] - s[0]) * kx, ay = (s[3] - s[1]) * ky, L = Math.hypot(ax, ay); if (L < 0.5) continue;
      const ux = ax / L, uy = ay / L, d = (px: number, py: number) => [((px - s[0]) * kx) * ux + ((py - s[1]) * ky) * uy, -((px - s[0]) * kx) * uy + ((py - s[1]) * ky) * ux];
      const [p0, o0] = d(t[0], t[1]), [p1, o1] = d(t[2], t[3]);
      if (Math.abs(o0) > 0.1 || Math.abs(o1) > 0.1) continue;
      shared += Math.max(0, Math.min(L, Math.max(p0, p1)) - Math.max(0, Math.min(p0, p1)));
    }
    if (shared > 1) out.push([ids[i], ids[j]]);
  }
  return out;
}

const q = (xs: number[], p: number) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : NaN; };
const f2 = (x: number) => x.toFixed(2);

async function main(): Promise<void> {
  const tile = opt('--tile');
  if (!tile) throw new Error('--tile x/y');
  const want = opt('--runs')?.split(',');
  const session = new PreviewSession('photo');
  const rows = await session.rows(tile), styled = rows.map(r => r.styled as Feature);
  const covered = modelCoveredIds(REPO_ROOT);
  const byRun = new Map<string, Feature[]>();
  for (const f of styled) {
    const run = (f.properties as Record<string, unknown>).wallRun;
    if (typeof run !== 'string' || !run || covered.has(short(f.properties.id))) continue;
    if (want && !want.includes(run)) continue;
    byRun.set(run, [...(byRun.get(run) ?? []), f]);
  }
  const ctx = new BuildingContextIndex(styled, boxOf);
  const pands: CensusPand[] = [];
  type RunRow = { run: string; members: number; generic: number; storeySpread: number; groundSpread: number; storeyCounts: string; firstFloorSteps: number[]; crowns: string[]; crownWhy: string; ids: string[]; bays: string; heights: string };
  const runRows: RunRow[] = [];
  const pairRows: Array<Record<string, unknown>> = [];
  for (const [run, fsRun] of byRun) {
    const got: CensusPand[] = [];
    for (const f of fsRun) { try { const r = censusPand(f, ctx); if (r) got.push(r); } catch (e) { console.log(`${short(f.properties.id)}: ${(e as Error).message}`); } }
    pands.push(...got);
    if (fsRun.length < 3) continue;
    const gen = got.filter(r => !r.described && r.grid);
    if (gen.length < 3) continue;
    const byId = new Map(gen.map(r => [r.id, r]));
    const pairs = partyPairs(fsRun.filter(f => byId.has(short(f.properties.id)))).map(([a, b]) => {
      const A = byId.get(a)!, B = byId.get(b)!, ga = A.grid!, gb = B.grid!;
      // Upper floor lines (each storey's top) for neighbours with one storey count: the largest step among them.
      const upper = ga.storeys === gb.storeys ? Math.max(0, ...Array.from({ length: ga.storeys }, (_, k) => Math.abs((ga.firstFloorZ + (k + 1) * ga.storeyM) - (gb.firstFloorZ + (k + 1) * gb.storeyM)))) : null;
      return { a, b, sameCount: ga.storeys === gb.storeys, sameStyle: A.style === B.style, first: Math.abs(ga.firstFloorZ - gb.firstFloorZ), storeyDiff: Math.abs(ga.storeyM - gb.storeyM), upper, wallTopDiff: Math.abs((ga.base + ga.exposedM) - (gb.base + gb.exposedM)) };
    });
    pairRows.push(...pairs.map(x => ({ run, ...x })));
    const steps = pairs.map(x => x.first);
    const st = gen.map(r => r.grid!.storeyM), gr = gen.map(r => r.grid!.groundM);
    const crowns = [...new Set(gen.map(r => r.crown))];
    const roofs = new Set(gen.map(r => r.crown.split('+')[0])), strips = new Set(gen.map(r => r.crown.includes('+strip'))), extras = new Set(gen.map(r => r.crownExtras.join('+')));
    const crownWhy = crowns.length < 2 ? '' : [roofs.size > 1 ? 'roof kind' : '', strips.size > 1 ? 'cornice strip' : '', extras.size > 1 ? 'crown extras dice' : ''].filter(Boolean).join(', ');
    runRows.push({ run, members: got.length, generic: gen.length, storeySpread: Math.max(...st) - Math.min(...st), groundSpread: Math.max(...gr) - Math.min(...gr),
      storeyCounts: [...new Set(gen.map(r => r.grid!.storeys))].join('/'), firstFloorSteps: steps, crowns, crownWhy, ids: gen.map(r => r.id),
      bays: gen.map(r => `${r.grid!.bays}@${f2(r.grid!.lengthM / Math.max(1, r.grid!.bays))}`).join(' '), heights: gen.map(r => f2(r.heightM)).join(' ') });
  }
  const allSteps = runRows.flatMap(r => r.firstFloorSteps);
  const sp = runRows.map(r => r.storeySpread), gs = runRows.map(r => r.groundSpread);
  console.log(`tile ${tile}: ${runRows.length} runs with >=3 generic undrawn-by-model members (${runRows.reduce((s, r) => s + r.generic, 0)} pands); described members skipped ${pands.filter(p => p.described).length} (${[...new Set(pands.filter(p => p.described).map(p => p.described))].join(', ')})`);
  console.log(`storey height spread in a run (m): median ${f2(q(sp, 0.5))}, p90 ${f2(q(sp, 0.9))}, max ${f2(Math.max(...sp))}`);
  console.log(`ground height spread in a run (m): median ${f2(q(gs, 0.5))}, p90 ${f2(q(gs, 0.9))}, max ${f2(Math.max(...gs))}`);
  console.log(`first-floor step, party-wall neighbours (m): ${allSteps.length} pairs, median ${f2(q(allSteps, 0.5))}, p90 ${f2(q(allSteps, 0.9))}, over 5 cm ${allSteps.filter(s => s > 0.05).length}`);
  const oneCrown = runRows.filter(r => r.crowns.length === 1).length, oneScale = runRows.filter(r => r.groundSpread < 0.01).length;
  console.log(`runs drawing one crown: ${oneCrown}/${runRows.length}; one ground height: ${oneScale}/${runRows.length}; distinct crowns per run: median ${q(runRows.map(r => r.crowns.length), 0.5)}, max ${Math.max(...runRows.map(r => r.crowns.length))}`);
  const why = new Map<string, number>(); for (const r of runRows) if (r.crownWhy) for (const w of r.crownWhy.split(', ')) why.set(w, (why.get(w) ?? 0) + 1);
  console.log(`why crowns differ (runs): ${JSON.stringify(Object.fromEntries(why))}`);
  if (args.includes('--each')) for (const r of runRows) console.log(`${r.run} n=${r.generic}/${r.members} storey ${f2(r.storeySpread)} ground ${f2(r.groundSpread)} storeys ${r.storeyCounts} steps [${r.firstFloorSteps.map(f2).join(' ')}] crowns ${r.crowns.length} (${r.crownWhy}) heights ${r.heights} bays ${r.bays}`);
  const out = opt('--json');
  if (out) fs.writeFileSync(out, JSON.stringify({ tile, runs: runRows, pairs: pairRows, pands }, null, 0));
}
await main();
