// The rows that stand on one level (src/canalRecall/ownGround/rowLevels.ts), from what the block faces declare.
//
//   node --import tsx scripts/row-levels/build.ts            # prints the rows and what they change
//   node --import tsx scripts/row-levels/build.ts --write    # also src/canalRecall/ownGround/rowLevelsData.ts
//
// A row is every run of houses a face intent calls one line: `continuity.canopy` (one canopy), `continuity.level` (level
// by the height survey or the strip) and `continuity.corniceGroups` (one cornice, while the houses' own bases lie within
// CORNICE_SPREAD_M: beyond that the strip's one line may be a misread, so it needs a `level` with its evidence). Runs that
// share a house are one row. The row takes the base of its middle house; run this again when a face, or the ground under
// one, changes, then scripts/retail-bays/build.ts (the shop fronts' floors).
import fs from 'node:fs';
import path from 'node:path';
import { GroundStore, maybeGunzip } from '../../src/canalRecall/ownGround/groundStore.ts';
import { toLocal } from '../../src/canalRecall/ownGround/gameFrame.ts';
import { FRONT_OUT_M, frontBase } from '../../src/canalRecall/ownGround/placement.ts';
import type { RowLevel } from '../../src/canalRecall/ownGround/rowLevels.ts';
import type { BlockFaceIntent } from '../../src/canalRecall/blockFace/intent.ts';

type P2 = [number, number];
export const CORNICE_SPREAD_M = 0.35;
/** A shop floor nearer the row's level than this needs no floor of its own (m). */
export const FLOOR_MIN_M = 0.08;

/** Lists that share a member, joined; each in `order`. */
export function joinRuns(runs: readonly (readonly string[])[], order: readonly string[]): string[][] {
  let sets: Set<string>[] = [];
  for (const run of runs) {
    const hit = sets.filter(s => run.some(p => s.has(p)));
    sets = [...sets.filter(s => !hit.includes(s)), new Set([...hit.flatMap(s => [...s]), ...run])];
  }
  return sets.map(s => order.filter(p => s.has(p)));
}

/** The middle house by its own base (the lower one of two). */
export const middle = <T extends { base: number }>(houses: readonly T[]): T => [...houses].sort((a, b) => a.base - b.base)[(houses.length - 1) >> 1];

/** A point deep inside a ring: of a grid over its box, the one farthest from every wall. */
export function deepPoint(ring: readonly P2[], n = 24): P2 {
  const xs = ring.map(p => p[0]), ys = ring.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0;
  let best: P2 = ring[0], far = 0;
  for (let i = 1; i < n; i++) for (let j = 1; j < n; j++) {
    const p: P2 = [x0 + w * i / n, y0 + h * j / n];
    let odd = false, d = Infinity;
    for (let a = 0, b = ring.length - 1; a < ring.length; b = a++) {
      const [ax, ay] = ring[a], [bx, by] = ring[b], dx = bx - ax, dy = by - ay;
      if ((ay > p[1]) !== (by > p[1]) && p[0] < dx * (p[1] - ay) / dy + ax) odd = !odd;
      const t = Math.max(0, Math.min(1, ((p[0] - ax) * dx + (p[1] - ay) * dy) / (dx * dx + dy * dy || 1)));
      d = Math.min(d, Math.hypot(ax + dx * t - p[0], ay + dy * t - p[1]));
    }
    if (odd && d > far) { far = d; best = p; }
  }
  return best;
}

export interface GroundedFace {
  id: string; face: string; pands: string[];
  /** Outlines (lng, lat), outlines (own ground metres), and each house's own base. */
  outlines: P2[][]; rings: P2[][]; bases: number[];
  /** Each house's front: its ends along the chunk's x and its outermost wall (chunk z). */
  fronts: { x0: number; x1: number; z: number }[];
  /** The pavement at a house's front, 1 m out: the lowest of three samples. */
  pavement: (i: number) => number;
  /** The base of an outline by the game's rule. */
  baseOf: (ring: readonly P2[]) => number;
}
export interface ChunkRow {
  id: string; modelUrl: string;
  footprint: { coordinates: P2[][][] };
  instance: { anchor: P2; northOffsetDegrees: number };
  pands: { pandId: string; frontage: { x0: number; x1: number } }[];
}
export const readChunks = (root: string): ChunkRow[] => JSON.parse(fs.readFileSync(path.join(root, 'public/canal-drive/ordinary-buildings-data/chunks.json'), 'utf8')).chunks;

export async function openGround(root: string): Promise<GroundStore> {
  const extract = path.join(root, 'public/data/extracts/amsterdam');
  const store = new GroundStore((async (p: string) => maybeGunzip(new Uint8Array(await fs.promises.readFile(path.join(extract, p))))) as never, { parks: true, roads: true, rails: true });
  await store.init();
  return store;
}

/** An installed face on the game's relief. */
export async function groundFace(store: GroundStore, c: ChunkRow): Promise<GroundedFace> {
  const outlines = c.footprint.coordinates.map(p => p[0]), rings = outlines.map(o => o.map(q => toLocal(q[0], q[1]) as P2)), all = rings.flat();
  const xs = all.map(p => p[0]), ys = all.map(p => p[1]), pad = FRONT_OUT_M + 8;
  await store.ensureRelief([Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) + pad, Math.max(...ys) + pad] as never);
  const height = store.surface.ground.bind(store.surface), baseOf = (r: readonly P2[]) => frontBase(r, height).base;
  // Chunk x runs along the front, its z towards the street.
  const t = c.instance.northOffsetDegrees * Math.PI / 180, [ax, ay] = toLocal(c.instance.anchor[0], c.instance.anchor[1]), cos = Math.cos(t), sin = Math.sin(t);
  const fronts = c.pands.map(({ frontage: { x0, x1 } }, i) => {
    const own = rings[i].map(([x, y]) => [(x - ax) * cos - (y - ay) * sin, -(x - ax) * sin - (y - ay) * cos]).filter(p => p[0] > x0 - 1 && p[0] < x1 + 1);
    return { x0, x1, z: Math.max(...own.map(p => p[1])) };
  });
  const pavement = (i: number): number => {
    const { x0, x1, z } = fronts[i], out = z + 1, at = (x: number) => height(ax + x * cos - out * sin, ay - x * sin - out * cos);
    return Math.min(at(x0 + 0.5), at((x0 + x1) / 2), at(x1 - 0.5));
  };
  return { id: c.id, face: c.id.replace(/^chunk-face-/, ''), pands: c.pands.map(p => p.pandId), outlines, rings, bases: rings.map(baseOf), fronts, pavement, baseOf };
}

export async function buildRowLevels(root: string): Promise<{ rows: RowLevel[]; skipped: string[] }> {
  const store = await openGround(root), rows: RowLevel[] = [], skipped: string[] = [], deg = (v: number) => Math.round(v * 1e6) / 1e6;
  for (const c of readChunks(root).sort((a, b) => a.id < b.id ? -1 : 1)) {
    const face = c.id.replace(/^chunk-face-/, ''), file = path.join(root, 'scripts/block-face/faces', face, 'intent.json');
    if (!fs.existsSync(file)) continue;
    const k = (JSON.parse(fs.readFileSync(file, 'utf8')) as BlockFaceIntent).continuity;
    const firm = [...(k.canopy ?? []), ...(k.level ?? [])], cornices = k.corniceGroups ?? [];
    if (!firm.length && !cornices.length) continue;
    const g = await groundFace(store, c), order = g.pands, baseOf = (p: string) => g.bases[order.indexOf(p)], runs = firm.map(f => f.pands);
    for (const f of cornices) {
      const b = f.pands.filter(p => order.includes(p)).map(baseOf), spread = Math.max(...b) - Math.min(...b);
      if (spread <= CORNICE_SPREAD_M || runs.some(r => f.pands.every(p => r.includes(p)))) runs.push(f.pands);
      else skipped.push(`${face}: one cornice over ${f.pands.length} houses whose ground differs ${spread.toFixed(2)} m; state it in continuity.level with its evidence`);
    }
    joinRuns(runs, order).filter(run => run.length > 1).forEach((run, n) => {
      const like = middle(run.map(p => ({ p, base: baseOf(p) })));
      rows.push({
        id: `${face}${n ? `-${n + 1}` : ''}`, like: like.p, ring: g.outlines[order.indexOf(like.p)].map(q => [deg(q[0]), deg(q[1])] as const),
        houses: run.map(p => {
          const j = order.indexOf(p), q = deepPoint(g.outlines[j]), floor = Math.round((g.pavement(j) - like.base) * 100) / 100;
          return { pand: p, at: [deg(q[0]), deg(q[1])] as const, movedM: Math.round((like.base - g.bases[j]) * 100) / 100, ...(floor >= FLOOR_MIN_M ? { floorM: floor } : {}) };
        }),
      });
    });
  }
  return { rows, skipped };
}

export const rowLevelsSource = (rows: readonly RowLevel[]): string => `// Generated by scripts/row-levels/build.ts --write; do not edit.
import type { RowLevel } from './rowLevels.js';

export const ROW_LEVELS: readonly RowLevel[] = [
${rows.map(r => `  { id: '${r.id}', like: '${r.like}', ring: ${JSON.stringify(r.ring)}, houses: [\n${r.houses.map(h => `    { pand: '${h.pand}', at: ${JSON.stringify(h.at)}, movedM: ${h.movedM}${h.floorM === undefined ? '' : `, floorM: ${h.floorM}`} },\n`).join('')}  ] },\n`).join('')}];
`;

if (import.meta.url === `file://${process.argv[1]}`) {
  const root = path.resolve(import.meta.dirname, '../..'), { rows, skipped } = await buildRowLevels(root);
  for (const r of rows) console.log(r.id, `like ${r.like.slice(-6)}`, r.houses.map(h => `${h.pand.slice(-6)} ${h.movedM > 0 ? '+' : ''}${h.movedM}${h.floorM ? ` floor ${h.floorM}` : ''}`).join(' | '));
  for (const s of skipped) console.log('skipped', s);
  if (process.argv.includes('--write')) fs.writeFileSync(path.join(root, 'src/canalRecall/ownGround/rowLevelsData.ts'), rowLevelsSource(rows));
}
