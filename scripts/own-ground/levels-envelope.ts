// Clear envelopes under the decks (levels step 3a): each lower section's own BGT road footprint (roads-v1 polygons at
// h 0 under the record's deck rings, on the lower street's corridor where the model has one) extruded from its floor to
// its clearance height must stay empty. The measure: the solid area inside the envelopes, any built triangle of any
// layer (deck body, piers, abutment walls, embankment fill, ballast and track plates, a lifted road) crossing the column
// between ENVELOPE_FLOOR_M over the floor and the clearance top. Per record and ring-wide; ratcheted toward zero.
//
//   npx tsx scripts/own-ground/levels-envelope.ts --opts '{"levels":true}' --out on.json [--records=a,b]
//   npx tsx scripts/own-ground/levels-envelope.ts --opts '{"levels":true}' --check      # the ratchet (levels-envelope.ratchet.json)
//   npx tsx scripts/own-ground/levels-envelope.ts --compare before.json after.json
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { GroundStore, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { buildCell, type BuiltCell } from '../../src/canalRecall/ownGround/groundCell.ts';
import { CROSSINGS, insideRing, slopeOf, type CrossingRuntime } from '../../src/canalRecall/ownGround/crossings.ts';
import { RoadIndex } from '../../src/canalRecall/ownGround/roadSurfaces.ts';
import { LEVELS_HEIGHTS_PATH, withLevelHeights, type LevelHeightsFile } from '../../src/canalRecall/ownGround/levels/levelHeights.ts';
import type { Vec2 } from '../../src/canalRecall/ownGround/levels/levels.ts';
import { ENVELOPE_FLOOR_M, envelopeAt, RAIL_DECK_DEPTH_M, type EnvelopeRecord } from '../../src/canalRecall/ownGround/levels/envelopes.ts';

const ROOT = 'public/data/extracts/amsterdam';
const STEP = 0.5;
const args = process.argv.slice(2);
const flag = (k: string): string | undefined => { const a = args.find(x => x.startsWith(`--${k}=`)); if (a) return a.slice(k.length + 3); const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : undefined; };
const read = async (p: string) => { const b = readFileSync(join(ROOT, p)); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
const DATUM: number = (JSON.parse(readFileSync(`${ROOT}/ground-height-v1/index.json`, 'utf8')) as { sceneDatumNAP: number }).sceneDatumNAP;

interface RecOut { id: string; envelopeM2: number; solidM2: number; byLayer: Record<string, number> }

/** Triangles of a built cell's layers in a coarse grid, for column queries. */
function columns(cell: BuiltCell) {
  const G = 4, grid = new Map<number, { l: string; P: Float32Array; I: Uint32Array; t: number }[]>();
  for (const [l, m] of Object.entries(cell.layers)) {
    if (!m) continue;
    const P = m.positions, I = m.indices;
    for (let t = 0; t < I.length; t += 3) {
      const xs = [P[I[t] * 3], P[I[t + 1] * 3], P[I[t + 2] * 3]], ys = [P[I[t] * 3 + 1], P[I[t + 1] * 3 + 1], P[I[t + 2] * 3 + 1]];
      for (let gx = Math.floor(Math.min(...xs) / G); gx <= Math.floor(Math.max(...xs) / G); gx++) for (let gy = Math.floor(Math.min(...ys) / G); gy <= Math.floor(Math.max(...ys) / G); gy++) {
        const k = gx * 100003 + gy; (grid.get(k) ?? grid.set(k, []).get(k)!).push({ l, P, I, t });
      }
    }
  }
  /** The layers with a surface crossing (x, y) between z0 and z1 (vertical faces: any triangle whose z-range overlaps and that covers the point within 0.25 m). */
  return (x: number, y: number, z0: number, z1: number): string | null => {
    for (const { l, P, I, t } of grid.get(Math.floor(x / G) * 100003 + Math.floor(y / G)) ?? []) {
      const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
      const zs = [P[a + 2], P[b + 2], P[c + 2]];
      if (Math.max(...zs) <= z0 || Math.min(...zs) >= z1) continue;
      const d = (P[b + 1] - P[c + 1]) * (P[a] - P[c]) + (P[c] - P[b]) * (P[a + 1] - P[c + 1]);
      if (Math.abs(d) < 1e-9) {
        // A vertical face: inside if (x, y) lies within 0.25 m of its footprint segment.
        const xs = [P[a], P[b], P[c]], ys = [P[a + 1], P[b + 1], P[c + 1]];
        let best = Infinity;
        for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) { const dx = xs[j] - xs[i], dy = ys[j] - ys[i], l2 = dx * dx + dy * dy; const u = l2 ? Math.max(0, Math.min(1, ((x - xs[i]) * dx + (y - ys[i]) * dy) / l2)) : 0; best = Math.min(best, Math.hypot(xs[i] + dx * u - x, ys[i] + dy * u - y)); }
        if (best <= STEP / 2) return `${l}:wall`;
        continue;
      }
      const l1 = ((P[b + 1] - P[c + 1]) * (x - P[c]) + (P[c] - P[b]) * (y - P[c + 1])) / d, l2 = ((P[c + 1] - P[a + 1]) * (x - P[c]) + (P[a] - P[c]) * (y - P[c + 1])) / d, l3 = 1 - l1 - l2;
      if (l1 < -1e-6 || l2 < -1e-6 || l3 < -1e-6) continue;
      const z = l1 * zs[0] + l2 * zs[1] + l3 * zs[2];
      if (z > z0 && z < z1) { const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = zs[1] - zs[0], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = zs[2] - zs[0]; const nz = ux * vy - uy * vx, len = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, nz) || 1; return `${l}:${Math.abs(nz) / len < 0.7 ? 'steep' : 'flat'}`; }
    }
    return null;
  };
}

async function main(): Promise<void> {
  if (args[0] === '--compare') {
    const a = JSON.parse(readFileSync(args[1], 'utf8')) as RecOut[], b = new Map((JSON.parse(readFileSync(args[2], 'utf8')) as RecOut[]).map(r => [r.id, r]));
    const sum = (rs: RecOut[]) => Math.round(rs.reduce((s, r) => s + r.solidM2, 0));
    console.log(`solid inside the envelopes: ${sum(a)} m² → ${sum([...b.values()])} m² (envelopes ${Math.round(a.reduce((s, r) => s + r.envelopeM2, 0))} m²)`);
    for (const r of a) { const q = b.get(r.id); if (q && (r.solidM2 || q.solidM2)) console.log(`  ${r.id}: ${r.solidM2} → ${q.solidM2} m² ${JSON.stringify(q.byLayer)}`); }
    return;
  }
  const opts = flag('opts') ? JSON.parse(flag('opts')!) as Record<string, unknown> : {};
  const heights = JSON.parse(readFileSync(join(ROOT, LEVELS_HEIGHTS_PATH), 'utf8')) as LevelHeightsFile;
  // The envelopes are the model's (the same footprint and clearance in both states, so the numbers compare).
  const model = withLevelHeights(CROSSINGS, heights);
  const only = flag('records')?.split(',');
  const recs = model.filter(r => heights.records[r.id] && r.reviewed && r.plan.decks.length && (!only || only.includes(r.id)));
  const store = new GroundStore(read, { parks: true, roads: true, rails: true, ...opts });
  await store.init();
  const built = new Map<string, { cell: BuiltCell; col: ReturnType<typeof columns>; roads: RoadIndex }>();
  const out: RecOut[] = [];
  const cellOf = (r: CrossingRuntime) => store.cellAt(...toLocal(r.at[0], r.at[1]));
  for (const r of [...recs].sort((p, q) => cellOf(p).localeCompare(cellOf(q)))) out.push(await measure(r, store, built));
  writeFileSync(flag('out') ?? 'artifacts/levels/envelope.json', JSON.stringify(out, null, 1) + '\n');
  if (args.includes('--check')) {
    // The ratchet (levels-envelope.ratchet.json): no record's solid area above its number, the total not above its own.
    const ratchet = JSON.parse(readFileSync('scripts/own-ground/levels-envelope.ratchet.json', 'utf8')) as { totalM2: number; records: Record<string, number> };
    const worse = out.filter(r => r.solidM2 > (ratchet.records[r.id] ?? 0) + 1e-6).map(r => `${r.id}: ${r.solidM2} m² > ${ratchet.records[r.id] ?? 0}`);
    const total = out.reduce((s, r) => s + r.solidM2, 0);
    if (!only && total > ratchet.totalM2 + 1e-6) worse.push(`total ${total} m² > ${ratchet.totalM2}`);
    for (const w of worse) console.log(`FAIL ${w}`);
    if (worse.length) process.exitCode = 1; else console.log('levels-envelope: ok (ratchet holds)');
  }
  console.log(`${out.length} records; solid inside the envelopes ${Math.round(out.reduce((s, r) => s + r.solidM2, 0))} m² of ${Math.round(out.reduce((s, r) => s + r.envelopeM2, 0))} m²`);
}

async function measure(r: CrossingRuntime, store: GroundStore, built: Map<string, { cell: BuiltCell; col: ReturnType<typeof columns>; roads: RoadIndex }>): Promise<RecOut> {
  const rings = r.plan.decks.map(d => d.ring.map(p => toLocal(p[0], p[1])) as Vec2[]);
  const su = (r.heights.streetsUnder ?? []).map(s => ({ ring: s.ring.map(p => toLocal(p[0], p[1])) as Vec2[], z: s.nap - DATUM, grad: s.from && s.to ? slopeOf(toLocal(s.from[0], s.from[1]), s.nap, toLocal(s.to.at[0], s.to.at[1]), s.to.nap) : undefined }));
  const streetZ = r.heights.streetUnder !== undefined ? r.heights.streetUnder - DATUM : su.length ? Math.min(...su.map(s => s.z)) : undefined;
  const top = r.heights.deckTop !== undefined ? r.heights.deckTop - DATUM : undefined;
  const res: RecOut = { id: r.id, envelopeM2: 0, solidM2: 0, byLayer: {} };
  if (streetZ === undefined || top === undefined) return res;
  const env: EnvelopeRecord = { id: r.id, rings, levels: su, streetZ, top, ...(r.plan.decks.some(d => d.carries === 'rail' || d.carries === 'metro' || d.carries === 'tram') ? { depth: RAIL_DECK_DEPTH_M } : {}) };
  const all = rings.flat(), bb = [Math.min(...all.map(p => p[0])), Math.min(...all.map(p => p[1])), Math.max(...all.map(p => p[0])), Math.max(...all.map(p => p[1]))];
  for (let x = Math.floor(bb[0]) + STEP / 2; x < bb[2]; x += STEP) for (let y = Math.floor(bb[1]) + STEP / 2; y < bb[3]; y += STEP) {
    if (!rings.some(g => insideRing(g, x, y))) continue;
    const key = store.cellAt(x, y);
    let b = built.get(key);
    if (!b) {
      const input = await store.cellInput(key, 0); const cell = buildCell(input);
      b = { cell, col: columns(cell), roads: new RoadIndex([input.roads, ...(input.roadsAround ?? [])], cell.rect) };
      // A few cells at a time (the records come in cell order): the whole ring's meshes do not fit in the heap.
      if (built.size >= 4) built.delete(built.keys().next().value!);
      built.set(key, b);
    } else { built.delete(key); built.set(key, b); }
    const roads = b.roads;
    const e = envelopeAt([env], (px, py) => { const k = roads.findAll(px, py).find(q => roads.records[q].h === 0); return k === undefined ? null : roads.drawClass(k); })(x, y);
    if (!e) continue;
    res.envelopeM2 += STEP * STEP;
    const hit = b.col(x, y, e.floor + ENVELOPE_FLOOR_M, e.top);
    if (hit) { res.solidM2 += STEP * STEP; res.byLayer[hit] = (res.byLayer[hit] ?? 0) + STEP * STEP; }
  }
  return res;
}

main().catch(e => { console.error(e); process.exit(1); });
