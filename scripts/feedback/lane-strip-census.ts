// Census for lane feedback-older-20261211 round 3, cause 4 (the cycle lane drawn as pieces, David 2026-12-11: "why still
// breaks in bike lane?" 696a0b23). Counts, per cell built as the game builds it (GroundStore.cellInput + buildCell, LOD 0),
// the red bands cycleThrough.ts lays across junction mouths: how many there are, how many whose OSM way lay more than
// LANE_JOG_M off the BGT fietspad's centre at an end (a jog the rider sees as a break in the lane), and how many laneAlign
// re-laid on the fietspad centres. Before: `jogs`; after: 0 of them, with `unaligned` bands left on their OSM way.
//
//   npx tsx scripts/feedback/lane-strip-census.ts [--cells=x0..x1,y0..y1] [--json=out.json]
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { GroundStore } from '../../src/canalRecall/ownGround/groundStore.ts';
import { buildCell } from '../../src/canalRecall/ownGround/groundCell.ts';

const ROOT = 'public/data/extracts/amsterdam';
const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const read = async (p: string) => { const f = join(ROOT, p); if (!existsSync(f)) throw new Error(`${p}: missing`); const b = readFileSync(f); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
const [xr, yr] = (arg('cells') ?? '-7..2,-5..2').split(',').map(r => r.split('..').map(Number));
const store = new GroundStore(read, { parks: true, roads: true, rails: true });
await store.init();
const totals = { cells: 0, drawn: 0, jogs: 0, aligned: 0, unaligned: 0 }, per: Record<string, unknown> = {};
for (let x = xr[0]; x <= xr[1]; x++) for (let y = yr[0]; y <= yr[1]; y++) {
  const key = `${x}_${y}`;
  let input;
  try { input = await store.cellInput(key, 0); } catch { continue; }
  if (!input.roads?.surfaces.length) { store.forgetCells(new Set(GroundStore.neighbours(key))); continue; }
  const t = buildCell(input).stats.roads?.through;
  store.forgetCells(new Set(GroundStore.neighbours(key)));
  if (!t) continue;
  totals.cells++; totals.drawn += t.drawn; totals.jogs += t.jogs ?? 0; totals.aligned += t.aligned ?? 0;
  per[key] = { drawn: t.drawn, jogs: t.jogs ?? 0, aligned: t.aligned ?? 0 };
  console.log(key, JSON.stringify(per[key]));
}
// Bands left on the OSM way (no fietspad read at one end): drawn - aligned. A jog is counted only where both ends read, so every counted jog is re-laid.
totals.unaligned = totals.drawn - totals.aligned;
console.log('TOTAL', JSON.stringify(totals));
const out = arg('json'); if (out) writeFileSync(out, JSON.stringify({ totals, per }, null, 1));
