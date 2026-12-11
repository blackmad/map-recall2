// Prior-klinker census (lane street-leftovers-20261211, feedback 3802ecd9): carriageway metres of residential,
// unclassified, living_street and service ways with no surface tag and no BGT survey polygon under them (the street
// band falls back to the class prior, klinker), and what surveySurface.ts would draw there instead.
//   npx tsx scripts/own-ground/klinker-prior-census.ts
// 2026-12-11: 299.6 km on 4,668 ways; the vote: asphalt 1,187 ways (79.6 km), klinker 851 (31.4 km), no say 2,630 (188.7 km).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { GroundStore, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { RoadIndex } from '../../src/canalRecall/ownGround/roadSurfaces.ts';
import { surveyedCarriageMesh } from '../../src/canalRecall/ownGround/surveySurface.ts';
const ROOT = 'public/data/extracts/amsterdam';
const read = async (p: string) => { const b = readFileSync(join(ROOT, p)); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
const store = new GroundStore(read, { roads: true });
await store.init();
const PRIOR = new Set(['unclassified', 'residential', 'living_street', 'service']);
const way = new Set<number>();
const vote = { klinker: 0, asphalt: 0, none: 0 }, voteKm = { klinker: 0, asphalt: 0, none: 0 };
const m = { coveredGap: 0, priorKlinker: 0, surveyed: 0, surveyKlinker: 0, surveyAsphalt: 0, tagged: 0, noRoadCell: 0 };
let n = 0;
for (const k of [...store.osmCells].sort()) {
  const osm = await store.osmCell(k);
  const ways = (osm?.ways ?? []).map(w => ({ id: w.id, tags: w.tags, points: w.g.map(q => toLocal(q[0], q[1])) }));
  const rc = store.roadCells.has(k) ? await store.roadCell(k) : null;
  const idx = rc ? new RoadIndex([rc]) : null;
  const r = store.cellRect(k);
  const covered = new Set<number>(((rc as { coverWays?: number[] } | null)?.coverWays ?? []));
  for (const w of ways) {
    const hw = w.tags.highway; if (!hw || !PRIOR.has(hw) || w.tags.bridge || w.tags.tunnel) continue;
    const before = m.priorKlinker;
    for (let i = 1; i < w.points.length; i++) {
      const [ax, ay] = w.points[i - 1], [bx, by] = w.points[i], len = Math.hypot(bx - ax, by - ay), steps = Math.max(1, Math.round(len / 2));
      for (let s = 0; s < steps; s++) {
        const x = ax + (bx - ax) * (s + 0.5) / steps, y = ay + (by - ay) * (s + 0.5) / steps, d = len / steps;
        if (x < r[0] || x >= r[2] || y < r[1] || y >= r[3]) continue;
        if (w.tags.surface) { m.tagged += d; continue; }
        if (!idx) { m.noRoadCell += d; m.priorKlinker += d; continue; }
        const mesh = idx.meshAt(x, y, false);
        if (mesh) { m.surveyed += d; if (mesh === 'klinker') m.surveyKlinker += d; else if (mesh === 'asphalt') m.surveyAsphalt += d; }
        else if (covered.has(w.id)) m.coveredGap += d; else { m.priorKlinker += d; way.add(w.id); }
      }
    }
    if (m.priorKlinker > before && idx) { const v = surveyedCarriageMesh(w.points, idx) ?? 'none'; vote[v]++; voteKm[v] += m.priorKlinker - before; }
  }
  if (++n % 100 === 0) console.error(n, JSON.stringify(Object.fromEntries(Object.entries(m).map(([a, b]) => [a, Math.round(b / 1000)]))));
}
console.log('ways', way.size, 'vote', JSON.stringify(vote), JSON.stringify(Object.fromEntries(Object.entries(voteKm).map(([a, b]) => [a, +(b / 1000).toFixed(1)]))), JSON.stringify(Object.fromEntries(Object.entries(m).map(([a, b]) => [a + 'Km', +(b / 1000).toFixed(1)]))));
