/**
 * Same-plane walls and roofs of generated buildings, over the whole city: the two overlap audits
 * (audit-building-coplanar.ts, audit-near-coplanar-walls.ts) on every building tile, in parallel.
 *
 *   node --import tsx scripts/rider-eye/overlap-city.ts [--jobs=4] [--tiles=8415/5383,…] [--out=artifacts/rider-eye/overlap]
 *
 * Each tile is measured twice: `raw`, the source features as those audits read them, and `game`, the features the game
 * draws (its decorator chain, the buildings a custom model replaces left out, the near tier's walls). Only `game` is what a
 * rider can see. Writes <out>/tiles.jsonl (one line per tile) and <out>/summary.json.
 */
import '../world/useBrowserMath.js';
import { fork } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { dropNestedDuplicates } from '../../src/canalRecall/buildingNesting.js';
import { ORIGIN, buildFeatureChunk } from '../../src/canalRecall/threeBuildingFeatures.js';
import { coversHides } from '../../src/canalRecall/world/tileCovers.js';
import { auditChunk } from '../audit-building-coplanar.js';
import { OFFSET_BANDS_M, auditNearCoplanar } from '../audit-near-coplanar-walls.js';
import { COVERS, EXTRACT, ROOT, gameChain, loadTile, readJson, type Chain, type Feature } from '../world/pipeline.js';
import { shellProfiles, shellStreets } from '../world/shellBake.js';

export interface Pair { ids: string[]; kind: string; areaM2: number; /** exact: m² where both faces look the same way, and where their look differs too. */ facingM2?: number; unlikeM2?: number; /** near: m² per offset band (OFFSET_BANDS_M). */ byOffset?: number[]; at?: [number, number] }
export interface TileResult { tile: string; buildings: number; hidden: number; ms: number; raw: { exact: Pair[]; near: Pair[] }; game: { exact: Pair[]; near: Pair[] } }

const arg = (k: string): string | undefined => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const TILES = path.join(EXTRACT, 'building-tiles/14');

/** The middle of a feature's outer ring, lat then lng. */
export function middleOf(f: Feature): [number, number] | undefined {
  let ring = f.geometry?.coordinates;
  while (Array.isArray(ring?.[0]?.[0])) ring = ring[0];
  if (!ring?.length) return undefined;
  const mid = (k: number): number => ring.reduce((s: number, p: number[]) => s + p[k], 0) / ring.length;
  return [+mid(1).toFixed(6), +mid(0).toFixed(6)];
}

let chain: Chain | null = null, hides: ReturnType<typeof coversHides> | null = null;
async function measure(tile: string): Promise<TileResult> {
  const t0 = Date.now();
  chain ??= gameChain();
  hides ??= coversHides(readJson(COVERS));
  const audits = (features: Feature[], mode: 'coarse' | 'walls', game: boolean): { exact: Pair[]; near: Pair[] } => {
    const at = new Map(features.map(f => [String(f.properties.id), middleOf(f)]));
    const chunk = game ? buildFeatureChunk(features as never, 'photo', mode, shellStreets(ROOT, features), shellProfiles(ROOT)) : buildFeatureChunk(features as never, 'photo', mode);
    const place = (ids: string[]) => at.get(ids[0]) ?? at.get(ids[1]);
    return {
      exact: auditChunk(chunk).map(h => ({ ids: h.ids, kind: h.kind, areaM2: +h.areaM2.toFixed(2), facingM2: +h.facingM2.toFixed(2), unlikeM2: +h.unlikeM2.toFixed(2), at: place(h.ids) })),
      near: auditNearCoplanar(chunk).map(h => ({ ids: h.ids, kind: `${Math.round(h.maxOffsetM * 1000)} mm`, areaM2: +h.areaM2.toFixed(2), byOffset: h.byOffset.map(a => +a.toFixed(2)), at: place(h.ids) })),
    };
  };
  const source = dropNestedDuplicates(JSON.parse(gunzipSync(fs.readFileSync(path.join(TILES, `${tile}.geojson.gz`))).toString()).features) as Feature[];
  const rows = (await loadTile(tile, chain)).map(r => r.styled), drawn = rows.filter(f => !hides!.has(String(f.properties.id)));
  return { tile, buildings: drawn.length, hidden: rows.length - drawn.length, raw: audits(source, 'coarse', false), game: audits(drawn, 'walls', true), ms: Date.now() - t0 };
}

async function main(): Promise<void> {
  if (process.argv.includes('--child')) {
    process.on('message', (tile: string) => { if (!tile) process.exit(0); measure(tile).then(r => process.send!(r), e => { console.error(tile, e); process.exit(1); }); });
    process.send!('ready');
    return;
  }
  const out = path.resolve(ROOT, arg('out') ?? 'artifacts/rider-eye/overlap'), file = path.join(out, 'tiles.jsonl');
  fs.mkdirSync(out, { recursive: true });
  const size = (t: string): number => fs.statSync(path.join(TILES, `${t}.geojson.gz`)).size;
  // The dense tiles first, so the last ones to finish are small.
  const queue = (arg('tiles')?.split(',') ?? fs.readdirSync(TILES).flatMap(x => fs.readdirSync(path.join(TILES, x)).filter(y => y.endsWith('.geojson.gz')).map(y => `${x}/${y.slice(0, -11)}`))).sort((a, b) => size(b) - size(a));
  const total = queue.length, done: TileResult[] = [];
  fs.writeFileSync(file, '');
  await Promise.all(Array.from({ length: Math.min(Number(arg('jobs') ?? 4), total) }, () => new Promise<void>((ok, no) => {
    const child = fork(fileURLToPath(import.meta.url), ['--child'], { execArgv: ['--max-old-space-size=3000', '--import', 'tsx'] });
    let busy = false;
    child.on('message', m => {
      if (m !== 'ready') { done.push(m as TileResult); fs.appendFileSync(file, `${JSON.stringify(m)}\n`); if (done.length % 20 === 0) console.error(`${done.length} of ${total} tiles`); }
      const next = queue.shift(); busy = next !== undefined; child.send(next ?? '');
    });
    child.on('exit', code => (code || busy ? no(new Error(`a tile process exited ${code}`)) : ok()));
  })));
  const sum = (which: 'raw' | 'game', audit: 'exact' | 'near') => {
    const pairs = done.flatMap(t => t[which][audit].map(p => ({ tile: t.tile, ...p }))).sort((a, b) => (b.unlikeM2 ?? b.areaM2) - (a.unlikeM2 ?? a.areaM2));
    const kinds: Record<string, number> = {}, total = (f: (p: Pair) => number | undefined, some = pairs) => Math.round(some.reduce((t, p) => t + (f(p) ?? 0), 0));
    if (audit === 'exact') for (const p of pairs) kinds[p.kind] = Math.round(((kinds[p.kind] ?? 0) + (p.unlikeM2 ?? 0)) * 100) / 100;
    return { pairs: pairs.length, buildings: new Set(pairs.flatMap(p => p.ids)).size, areaM2: total(p => p.areaM2), ...(audit === 'exact' ? { facingM2: total(p => p.facingM2), unlikeM2: total(p => p.unlikeM2), unlikeBuildings: new Set(pairs.filter(p => (p.unlikeM2 ?? 0) >= 0.05).flatMap(p => p.ids)).size, unlikeWithinOneBuildingM2: total(p => p.unlikeM2, pairs.filter(p => p.ids[0] === p.ids[1])) } : { byOffsetM2: OFFSET_BANDS_M.map((b, i) => ({ upToM: b, m2: total(p => p.byOffset?.[i]) })) }), over1m2: pairs.filter(p => p.areaM2 >= 1).length, tiles: new Set(pairs.map(p => p.tile)).size, sameBuilding: pairs.filter(p => p.ids[0] === p.ids[1]).length, kinds, largest: pairs.slice(0, 15) };
  };
  const summary = { tiles: total, buildings: done.reduce((s, t) => s + t.buildings, 0), hidden: done.reduce((s, t) => s + t.hidden, 0), origin: ORIGIN, raw: { exact: sum('raw', 'exact'), near: sum('raw', 'near') }, game: { exact: sum('game', 'exact'), near: sum('game', 'near') } };
  fs.writeFileSync(path.join(out, 'summary.json'), JSON.stringify(summary, null, 1));
  console.log(JSON.stringify(summary, (k, v) => (k === 'largest' ? (v as Pair[]).slice(0, 5) : v), 1));
}
if (process.argv[1]?.endsWith('overlap-city.ts')) await main();
