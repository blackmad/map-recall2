/**
 * How well the bridges meet the quays, counted in the built cells (thread bridges, David 2026-12-25: "gaps, doesn't look
 * continuous"). Read from the meshes alone, so an older checkout is counted alike:
 *  - see-in: places where one sees in behind the walls (quays and bridge bodies, cut level 0.6 m over the water) under the
 *    land (bridge-see-in.ts). Counting the walls' loose ends misled: most lie hidden in the bank, and whole stretches without a wall have none;
 *  - land: bridges with the land's sheet drawn over the water under them;
 *  - steps: where a bridge's railing (parapetTrace) turns more than 20 degrees and back within 2 m, away from its ends.
 *
 *   node --import tsx scripts/own-ground/bridge-join-faults.ts [--part=1/3] [--cells=-1_-1,0_0] [--json=out.json]
 */
import { insideRings } from '../../src/canalRecall/ownGround/wetGroundEdges.js';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { GroundStore } from '../../src/canalRecall/ownGround/groundStore.js';
import { buildCell, CANAL_WATER_Z, type BuiltCell } from '../../src/canalRecall/ownGround/groundCell.js';
import { parapetTrace } from '../../src/canalRecall/ownGround/bridgeKit.js';
import { waterZAt } from '../../src/canalRecall/ownGround/water.js';
import { seeIn, type P } from './bridge-see-in.js';

const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const ROOT = join(process.cwd(), 'public/data/extracts/amsterdam');
const SLICE_M = 0.6, NEAR_M = 8, SPAN_IN_M = 1.5;
/** A step: two turns of this much, one each way, within this far, m, and this far from the railing's ends. */
const STEP_TURN = 20 * Math.PI / 180, STEP_M = 2, STEP_END_M = 1.5;

/** The mesh cut level at `z`: a segment per triangle that crosses it. */
export function slice(m: { positions: ArrayLike<number>; indices: ArrayLike<number> } | undefined, z: number, box: readonly number[]): [P, P][] {
  const out: [P, P][] = [];
  if (!m) return out;
  const q = m.positions;
  for (let i = 0; i < m.indices.length; i += 3) {
    const v = [0, 1, 2].map(k => m.indices[i + k] * 3), hit: P[] = [];
    if (q[v[0]] < box[0] || q[v[0]] > box[2] || q[v[0] + 1] < box[1] || q[v[0] + 1] > box[3]) continue;
    for (let k = 0; k < 3; k++) {
      const a = v[k], b = v[(k + 1) % 3], za = q[a + 2] - z, zb = q[b + 2] - z;
      if ((za > 0) === (zb > 0)) continue;
      const t = za / (za - zb);
      hit.push([q[a] + (q[b] - q[a]) * t, q[a + 1] + (q[b + 1] - q[a + 1]) * t]);
    }
    if (hit.length === 2 && Math.hypot(hit[0][0] - hit[1][0], hit[0][1] - hit[1][1]) > 1e-3) out.push([hit[0], hit[1]]);
  }
  return out;
}

const store = new GroundStore(async p => { const f = join(ROOT, p); if (!existsSync(f)) throw new Error(p); const b = readFileSync(f); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); }, { parks: true, roads: true, rails: true });
await store.init();
const [part, parts] = (arg('part') ?? '1/1').split('/').map(Number);
const cells = arg('cells')?.split(',') ?? [...store.osmCells].sort().filter((_, i) => i % parts === part - 1);
const out: Record<string, { seeIn: { at: P; m2: number }[]; land: boolean; steps: number; rail: number; kind: string; cell: string }> = {};
for (const key of cells) {
  await store.prepareCell(key);
  const decks = store.decks(key);
  if (!decks.length) continue;
  const corners = new Map<string, Map<string, { n: number; long: number }>>();
  parapetTrace.fn = (id, side, line, { level, piece }) => {
    let n = 0, along = 0, last: { at: number; turn: number } | null = null;
    const long = line.reduce((a, q, i) => a + (i ? Math.hypot(q.p[0] - line[i - 1].p[0], q.p[1] - line[i - 1].p[1]) : 0), 0);
    for (let i = 1; i + 1 < line.length; i++) {
      const u = [line[i].p[0] - line[i - 1].p[0], line[i].p[1] - line[i - 1].p[1]], w = [line[i + 1].p[0] - line[i].p[0], line[i + 1].p[1] - line[i].p[1]], lu = Math.hypot(u[0], u[1]), lw = Math.hypot(w[0], w[1]);
      along += lu;
      const turn = lu > 0.02 && lw > 0.02 ? Math.atan2(u[0] * w[1] - u[1] * w[0], u[0] * w[0] + u[1] * w[1]) : 0;
      if (Math.abs(turn) < STEP_TURN) continue;
      if (last && last.turn * turn < 0 && along - last.at < STEP_M && along > STEP_END_M && long - last.at > STEP_END_M) n++;
      last = { at: along, turn };
    }
    const m = corners.get(id) ?? new Map<string, { n: number; long: number }>();
    for (const k of m.keys()) if (!k.startsWith(`${level}:`)) m.delete(k);
    corners.set(id, m.set(`${level}:${side}:${piece}`, { n, long }));
  };
  const input = await store.cellInput(key, 0), cell: BuiltCell = buildCell(input), L = cell.layers as Record<string, { positions: ArrayLike<number>; indices: ArrayLike<number> } | undefined>;
  const [cx0, cy0, cx1, cy1] = store.cellRect(key);
  for (const info of cell.stats.bridges.decks) {
    const p = decks.find(d => d.profile.id === info.id)?.profile;
    if (!p || p.id.startsWith('OSM')) continue;
    const [bx0, by0, bx1, by1] = p.bbox, z = waterZAt(input.waterAround, (bx0 + bx1) / 2, (by0 + by1) / 2, CANAL_WATER_Z);
    // A bridge across the cells' border has its other half in the neighbour's mesh.
    if (bx0 - NEAR_M < cx0 || by0 - NEAR_M < cy0 || bx1 + NEAR_M > cx1 || by1 + NEAR_M > cy1) continue;
    const box = [bx0 - 40, by0 - 40, bx1 + 40, by1 + 40], walls = [...slice(L.quay, z + SLICE_M, box), ...slice(L.deckBody, z + SLICE_M, box)];
    const core = p.core ?? p.deck, mid = [...p.s.keys()].filter(i => p.s[i] >= core[0] && p.s[i] <= core[1]);
    const near = (q: P) => mid.some(i => Math.hypot(p.x[i] - q[0], p.y[i] - q[1]) < (p.edges ? Math.max(p.edges.left[i], p.edges.right[i]) : p.halfWidth[i]) + 3);
    const places = cell.mask ? seeIn(cell.mask, walls, [bx0 - 6, by0 - 6, bx1 + 6, by1 + 6], z + SLICE_M, (x, y) => store.surface!.ground(x, y), near) : [];
    // The land's sheet over the span's own water: a triangle under the middle of the deck that the mask does not cut.
    let land = false;
    const m = cell.mask, w = p.water ?? null, onHead = insideRings(input.wetGround ?? []);
    if (m && w) for (const i of mid) {
      // Not on a quay head: the measured water runs on over it (wetGround.ts).
      if (land || p.s[i] < w[0] + SPAN_IN_M || p.s[i] > w[1] - SPAN_IN_M || onHead(p.x[i], p.y[i])) continue;
      const u = Math.floor((p.x[i] - m.x0) / m.res), v = Math.floor((p.y[i] - m.y0) / m.res);
      if (u < 0 || v < 0 || u >= m.width || v >= m.height || m.texels[(v * m.width + u) * 2] < 128) continue;
      land = covers(L.land, p.x[i], p.y[i]);
    }
    const rails = [...(corners.get(p.id)?.values() ?? [])], sum = (f: (r: { n: number; long: number }) => number) => rails.reduce((a, r) => a + f(r), 0);
    out[p.id] = { seeIn: places, land, steps: sum(r => r.n), rail: +sum(r => r.long).toFixed(1), kind: info.kind, cell: key };
  }
}
function covers(m: { positions: ArrayLike<number>; indices: ArrayLike<number> } | undefined, x: number, y: number): boolean {
  if (!m) return false;
  const q = m.positions;
  for (let i = 0; i < m.indices.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map(k => m.indices[i + k] * 3), s = (u: number, v: number) => (q[v] - q[u]) * (y - q[u + 1]) - (q[v + 1] - q[u + 1]) * (x - q[u]);
    const d = s(a, b), e = s(b, c), f = s(c, a);
    if ((d >= 0 && e >= 0 && f >= 0) || (d <= 0 && e <= 0 && f <= 0)) return true;
  }
  return false;
}
const all = Object.values(out), n = (f: (b: (typeof all)[number]) => boolean) => all.filter(f).length;
console.log(`${all.length} bridges: ${all.reduce((a, b) => a + b.seeIn.length, 0)} places to see in behind the walls, at ${n(b => b.seeIn.length > 0)}; ${n(b => b.land)} with land drawn under them, ${n(b => b.steps > 0)} with a step in the railing; ${Math.round(all.reduce((a, b) => a + b.rail, 0))} m of railing`);
if (arg('json')) writeFileSync(arg('json')!, JSON.stringify(out));
