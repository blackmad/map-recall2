// T-junction cracks along a record's deck edges (lane viaduct-draw 2026-12-17, David's "pale scratch lines" at the Jan
// van Galenstraat): groundAudit.ts tJunctions per layer over the built cells, the hits within EDGE_BAND_M of the
// record's rings, with `?dryWayDecks=registered`.
//   node --import tsx scripts/own-ground/measure-edge-tj.ts <record id,...> [--off]
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { GroundStore, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { CROSSINGS } from '../../src/canalRecall/ownGround/crossings.ts';
import { buildCell, type BuiltCell, type GroundLayer } from '../../src/canalRecall/ownGround/groundCell.ts';
import { tJunctions } from '../../src/canalRecall/ownGround/groundAudit.ts';
import { EDGE_BAND_M } from '../../src/canalRecall/ownGround/viaductCheck.ts';
import type { Vec2 } from '../../src/canalRecall/ownGround/surface.ts';

const ROOT = 'public/data/extracts/amsterdam';
const read = async (p: string) => { const f = join(ROOT, p); if (!existsSync(f)) throw new Error(`${p}: missing`); const b = readFileSync(f); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
const ids = process.argv[2].split(','), off = process.argv.includes('--off');
const store = new GroundStore(read, { parks: true, roads: true, rails: true, ...(off ? {} : { dryWayDecks: 'registered' as const }) });
await store.init();
for (const id of ids) {
  const r = CROSSINGS.find(q => q.id === id)!;
  const rings = r.plan.decks.map(d => d.ring.map(p => toLocal(p[0], p[1])) as Vec2[]);
  const near = (x: number, y: number) => rings.some(q => { for (let i = 0, j = q.length - 1; i < q.length; j = i++) { const [ax, ay] = q[j], [bx, by] = q[i], dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1e-12, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2)); if (Math.hypot(ax + dx * t - x, ay + dy * t - y) <= EDGE_BAND_M) return true; } return false; });
  const keys = new Set<string>();
  for (const q of rings) for (const [x, y] of q) for (const dx of [-EDGE_BAND_M, 0, EDGE_BAND_M]) for (const dy of [-EDGE_BAND_M, 0, EDGE_BAND_M]) keys.add(store.cellAt(x + dx, y + dy));
  const by: Record<string, { n: number; severe: number; worst: number }> = {};
  for (const k of [...keys].sort()) {
    if (!store.covers(k)) continue;
    const cell: BuiltCell = buildCell(await store.cellInput(k, 0));
    for (const layer of Object.keys(cell.layers) as GroundLayer[]) {
      const one = { ...cell, layers: { [layer]: cell.layers[layer] } } as BuiltCell;
      for (const h of tJunctions(one).hits) if (near(h.x, h.y)) { const e = (by[layer] ??= { n: 0, severe: 0, worst: 0 }); e.n++; if (h.dz >= 0.05) e.severe++; e.worst = Math.max(e.worst, h.dz); }
    }
  }
  const tot = Object.values(by).reduce((a, e) => ({ n: a.n + e.n, severe: a.severe + e.severe }), { n: 0, severe: 0 });
  console.log(`${off ? 'off' : 'registered'} ${id}: ${tot.n} T-junctions (${tot.severe} >= 5 cm) within ${EDGE_BAND_M} m of the rings; ${Object.entries(by).sort((a, b) => b[1].n - a[1].n).map(([l, e]) => `${l} ${e.n}/${e.severe} worst ${e.worst.toFixed(2)}`).join(', ')}`);
}
