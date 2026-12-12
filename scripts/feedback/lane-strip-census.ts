// Census for lane feedback-older-20261211 round 3, cause 4 (the cycle lane drawn as pieces, David 2026-12-11: "why still
// breaks in bike lane?" 696a0b23). Counts, per cell built as the game builds it (GroundStore.cellInput + buildCell, LOD 0),
// the red bands cycleThrough.ts lays across junction mouths: how many there are, how many whose OSM way lay more than
// LANE_JOG_M off the BGT fietspad's centre at an end (a jog the rider sees as a break in the lane), and how many laneAlign
// re-laid on the fietspad centres. Before: `jogs`; after: 0 of them, with `unaligned` bands left on their OSM way.
//
//   npx tsx scripts/feedback/lane-strip-census.ts [--cells=x0..x1,y0..y1] [--json=out.json] [--trials=laneStrips] [--at=lng,lat]
// --trials: ground trials moved from their defaults (groundFixes.ts GROUND_TRIALS); with laneStrips the strips' own counts
// (laneStrips.ts StripStats: chains, strips, metres, mouths bridged, ends by reason) are added (lane street-leftovers round 2).
// --at: only the cell holding that point. With stopIslands / streetDips the platforms raised and the dips filled.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { GroundStore } from '../../src/canalRecall/ownGround/groundStore.ts';
import { buildCell } from '../../src/canalRecall/ownGround/groundCell.ts';
import { toLocal } from '../../src/canalRecall/terraces/extract.ts';
import { TRAM_PLATFORMS_FILE } from '../../src/canalRecall/ownGround/stopIslands.ts';

const ROOT = 'public/data/extracts/amsterdam';
const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
// tram-platforms-v1 (stopIslands) from the lane's staging until the integrator publishes it.
const staged = (p: string) => (p === TRAM_PLATFORMS_FILE && !existsSync(join(ROOT, p)) ? join('staging/tram-platforms', p) : p);
const read = async (p: string) => { const f = join(ROOT, staged(p)); if (!existsSync(f)) throw new Error(`${p}: missing`); const b = readFileSync(f); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
const [xr, yr] = (arg('cells') ?? '-7..2,-5..2').split(',').map(r => r.split('..').map(Number));
const trials = arg('trials') ? Object.fromEntries(arg('trials')!.split(',').map(t => [t.replace(/=0$/, ''), !t.endsWith('=0')])) : null;
const store = new GroundStore(read, { parks: true, roads: true, rails: true, ...(trials ? { trials } : {}) });
await store.init();
const totals = { cells: 0, drawn: 0, jogs: 0, aligned: 0, unaligned: 0 }, per: Record<string, unknown> = {};
const stripTotals = { chains: 0, strips: 0, metres: 0, mouths: 0, mouthMetres: 0, ends: { long: 0, bent: 0, other: 0, owned: 0, crossing: 0 } };
const islandTotals = { islands: 0, stops: 0, refuges: 0, areaM2: 0, kerbM: 0 };
const atKey = arg('at') ? store.cellAt(...toLocal(...(arg('at')!.split(',').map(Number) as [number, number]))) : null;
for (let x = xr[0]; x <= xr[1]; x++) for (let y = yr[0]; y <= yr[1]; y++) {
  const key = `${x}_${y}`;
  if (atKey && key !== atKey) continue;
  let input;
  try { input = await store.cellInput(key, 0); } catch { continue; }
  if (!input.roads?.surfaces.length) { store.forgetCells(new Set(GroundStore.neighbours(key))); continue; }
  const built = buildCell(input).stats.roads, t = built?.through, sp = built?.strips, si = built?.stopIslands;
  if (si) { islandTotals.islands += si.islands; islandTotals.stops += si.stops; islandTotals.refuges += si.refuges; islandTotals.areaM2 += si.areaM2; islandTotals.kerbM += si.kerbM; }
  store.forgetCells(new Set(GroundStore.neighbours(key)));
  if (sp) {
    stripTotals.chains += sp.chains; stripTotals.strips += sp.strips; stripTotals.metres += sp.metres; stripTotals.mouths += sp.mouths; stripTotals.mouthMetres += sp.mouthMetres;
    for (const k of Object.keys(sp.ends) as (keyof typeof sp.ends)[]) stripTotals.ends[k] += sp.ends[k];
    console.log(key, 'strips', JSON.stringify({ ...sp, metres: Math.round(sp.metres) }));
  }
  if (!t) continue;
  totals.cells++; totals.drawn += t.drawn; totals.jogs += t.jogs ?? 0; totals.aligned += t.aligned ?? 0;
  per[key] = { drawn: t.drawn, jogs: t.jogs ?? 0, aligned: t.aligned ?? 0 };
  console.log(key, JSON.stringify(per[key]));
}
// Bands left on the OSM way (no fietspad read at one end): drawn - aligned. A jog is counted only where both ends read, so every counted jog is re-laid.
totals.unaligned = totals.drawn - totals.aligned;
console.log('TOTAL', JSON.stringify(totals));
if (trials?.laneStrips) console.log('STRIPS', JSON.stringify({ ...stripTotals, metres: Math.round(stripTotals.metres) }));
// stopIslands / streetDips (lane street-leftovers round 2): the platforms raised in the cells built; the dips the store
// filled while preparing them (its 3×3s, each plan once: a little past the cells' own box).
if (trials?.stopIslands) console.log('ISLANDS', JSON.stringify({ ...islandTotals, areaM2: Math.round(islandTotals.areaM2), kerbM: Math.round(islandTotals.kerbM) }));
if (trials?.streetDips) console.log('DIPS', JSON.stringify(store.dipStats));
const out = arg('json'); if (out) writeFileSync(out, JSON.stringify({ totals, per, ...(trials?.laneStrips ? { strips: stripTotals } : {}), ...(trials?.stopIslands ? { islands: islandTotals } : {}), ...(trials?.streetDips ? { dips: store.dipStats } : {}) }, null, 1));
