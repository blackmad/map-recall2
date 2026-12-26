// Do the road viaducts stand on their surveyed pillars? (viaductPillars.ts, 2026-12-26: they were slabs with nothing under them.)
//   node --import tsx scripts/own-ground/check-viaduct-pillars.ts [--cells=<key>,<key>] [--city]
// Two viaducts by name with the fewest pillars each keeps; the same cells without them draw none (the pin is live). --city counts every
// cell with a pillar, and lists each one that stands within NEAR_WAY_M of the middle of a mapped way at ground level.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { GroundStore, fromLocal, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { buildCell } from '../../src/canalRecall/ownGround/groundCell.ts';
import { PILLAR_WAY_M, unpackOutline, type ViaductPillarsExtract } from '../../src/canalRecall/ownGround/viaductPillars.ts';

const ROOT = 'public/data/extracts/amsterdam/', NEAR_WAY_M = PILLAR_WAY_M;
const PINS = [{ name: 'Basisweg', lat: 52.391846, lng: 4.8184, min: 20 }, { name: 'Diemerzeedijk', lat: 52.360588, lng: 4.969729, min: 10 }];
const read = async (p: string) => { const b = readFileSync(ROOT + p); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
const store = new GroundStore(read, { parks: true, roads: true, rails: true });
await store.init();
let failed = 0;
const say = (ok: boolean, text: string) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${text}`); if (!ok) failed++; };

const cells = process.argv.find(a => a.startsWith('--cells='))?.slice(8).split(',');
if (cells || process.argv.includes('--city')) {
  const { g } = JSON.parse(new TextDecoder().decode(await read('viaduct-pillars-v1/pillars.json.gz'))) as ViaductPillarsExtract;
  const keys = cells ?? [...new Set(g.map(p => { const [lng, lat] = unpackOutline(p.slice(0, 2)); return store.cellAt(...toLocal(lng, lat)); }))].sort();
  let total = 0, near = 0;
  for (const key of keys) {
    const input = await store.cellInput(key, 0).catch(() => null);
    if (!input) continue;
    const drawn = buildCell(input).stats.bridges.pillars ?? [];
    const lines = (input.osmAround ?? []).flatMap(o => o.ways).filter(w => w.tags.highway && !w.tags.bridge && !w.tags.tunnel && !(Number(w.tags.layer) > 0)).map(w => ({ id: w.id, p: w.g.map(q => toLocal(q[0], q[1])) }));
    for (const [x, y] of drawn) for (const w of lines) if (w.p.some((a, i) => {
      const b = w.p[i + 1]; if (!b) return false;
      const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
      return Math.hypot(a[0] + t * dx - x, a[1] + t * dy - y) < NEAR_WAY_M;
    })) { near++; const [lng, lat] = fromLocal(x, y); console.log(`  on way ${w.id}: ${lat.toFixed(6)},${lng.toFixed(6)}`); break; }
    total += drawn.length;
    if (drawn.length) console.log(`${key}: ${drawn.length} pillars`);
  }
  console.log(`${total} pillars under road decks in ${keys.length} cells; ${near} on the middle of a way`);
} else for (const pin of PINS) {
  const input = await store.cellInput(store.cellAt(...toLocal(pin.lng, pin.lat)), 0), n = (i: typeof input) => buildCell(i).stats.bridges.pillars?.length ?? 0;
  const now = n(input), without = n({ ...input, pillars: [] });
  say(now >= pin.min, `${pin.name}: ${now} pillars under the viaduct (>= ${pin.min})`);
  say(without === 0, `${pin.name}: ${without} without the survey's outlines (the pin is live)`);
}
console.log(failed ? `${failed} viaduct pillar pin(s) failed` : 'viaduct pillars passed');
if (failed) process.exitCode = 1;
