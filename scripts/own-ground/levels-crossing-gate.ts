// Levels gate on the plan's ordered crossings (plan section 13.3): with the store built as given (`--opts`), at every
// ordered crossing inside the A10 ring (levels.ts findCrossings: osm, osm+bgt, bgt, untagged ordered), the drawn
// surfaces over the crossing point:
//   no clearance  the rider underneath has no drawn clearance: nothing drawn under the upper's level by CLEAR_UNDER_M,
//                 or something solid drawn between the lowest rideable surface and CLEAR_UNDER_M over it
//   not on deck   the rider on top is not on a deck: no surface drawn CLEAR_UNDER_M or more over the lowest one
// Counts ring-wide and the first places of each, written to JSON; --compare a b prints before → after.
//
//   npx tsx scripts/own-ground/levels-crossing-gate.ts --opts '{"levels":true}' --out on.json
//   npx tsx scripts/own-ground/levels-crossing-gate.ts --compare reg.json on.json
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { fromLocal, GroundStore } from '../../src/canalRecall/ownGround/groundStore.ts';
import { buildCell, type BuiltCell } from '../../src/canalRecall/ownGround/groundCell.ts';
import { findCrossings, wayClass, type Crossing, type Vec2 } from '../../src/canalRecall/ownGround/levels/levels.ts';
import { dsmReader, loadRing, reliefNAP } from './levels/load.ts';

const ROOT = 'public/data/extracts/amsterdam';
/** The clearance a rider needs under a crossing deck (a cyclist's, check:viaducts' minimum), metres. */
export const CLEAR_UNDER_M = 2.5;
const RIDE = new Set(['asphalt', 'paving', 'cycle', 'klinker', 'brick', 'gravel', 'tram', 'ballast', 'track', 'deckTop']);
const args = process.argv.slice(2);
const flag = (k: string): string | undefined => { const a = args.find(x => x.startsWith(`--${k}=`)); if (a) return a.slice(k.length + 3); const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : undefined; };
const read = async (p: string) => { const b = readFileSync(join(ROOT, p)); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };

type SpanKind = 'canal bridge' | 'on relief' | 'missing span' | 'other';
interface Out { spans: { sections: number; noSpan: number; byKind: Record<SpanKind, number>; places: { id: number; name?: string; kind: SpanKind; at: [number, number] }[] }; crossings: number; noClearance: number; notOnDeck: number; bySource: Record<string, { n: number; noClearance: number; notOnDeck: number }>; places: { kind: string; upper: number; lower: number; source: string; at: [number, number] }[] }

/** Every non-vertical surface over (x, y): its layer and height. */
function surfaces(cell: BuiltCell) {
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
  return (x: number, y: number): { l: string; z: number }[] => {
    const out: { l: string; z: number }[] = [];
    for (const { l, P, I, t } of grid.get(Math.floor(x / G) * 100003 + Math.floor(y / G)) ?? []) {
      const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
      const d = (P[b + 1] - P[c + 1]) * (P[a] - P[c]) + (P[c] - P[b]) * (P[a + 1] - P[c + 1]);
      if (Math.abs(d) < 1e-9) continue;
      const l1 = ((P[b + 1] - P[c + 1]) * (x - P[c]) + (P[c] - P[b]) * (y - P[c + 1])) / d, l2 = ((P[c + 1] - P[a + 1]) * (x - P[c]) + (P[a] - P[c]) * (y - P[c + 1])) / d, l3 = 1 - l1 - l2;
      if (l1 < -1e-6 || l2 < -1e-6 || l3 < -1e-6) continue;
      out.push({ l, z: l1 * P[a + 2] + l2 * P[b + 2] + l3 * P[c + 2] });
    }
    return out.sort((p, q) => p.z - q.z);
  };
}

/** A raised section with nothing drawn under it stands this far (DSM over the relief) or more before it needs a span, metres. */
export const SPAN_CLEAR_M = CLEAR_UNDER_M;
/**
 * Why a raised section has no span (plan 13.2), from its stations (a section in the ring, mid-station dry):
 *   canal bridge  a station of the run is over drawn water: the canal-bridge builder draws its deck, the dry end is its abutment
 *   on relief     the DSM over the run stands within SPAN_CLEAR_M of the relief (median): a raised approach, ramp or
 *                 embankment the relief already carries; declared, no span
 *   missing span  the DSM stands SPAN_CLEAR_M or more over the relief: a structure with clear space under it, not drawn
 *   other         no DSM cached over the run
 */
export function spanKind(run: readonly Vec2[], at: (x: number, y: number) => { l: string; z: number }[], nap: (p: Vec2) => number, dsm: (p: Vec2) => number): SpanKind {
  if (run.some(p => at(p[0], p[1]).some(q => q.l === 'water'))) return 'canal bridge';
  const d = run.map(p => dsm(p) - nap(p)).filter(v => v === v).sort((a, b) => a - b);
  if (d.length < run.length / 2) return 'other';
  return d[d.length >> 1] >= SPAN_CLEAR_M ? 'missing span' : 'on relief';
}

async function main(): Promise<void> {
  if (args[0] === '--compare') {
    const a = JSON.parse(readFileSync(args[1], 'utf8')) as Out, b = JSON.parse(readFileSync(args[2], 'utf8')) as Out;
    console.log(`${a.spans.sections} raised sections: no span ${a.spans.noSpan} → ${b.spans.noSpan}`);
    for (const k of Object.keys(b.spans.byKind ?? {}) as SpanKind[]) console.log(`  ${k}: ${a.spans.byKind?.[k] ?? '?'} → ${b.spans.byKind[k]}`);
    console.log(`${a.crossings} ordered crossings: no clearance ${a.noClearance} → ${b.noClearance}; not on a deck ${a.notOnDeck} → ${b.notOnDeck}`);
    for (const s of Object.keys(b.bySource)) console.log(`  ${s}: no clearance ${a.bySource[s]?.noClearance ?? 0} → ${b.bySource[s].noClearance}; not on deck ${a.bySource[s]?.notOnDeck ?? 0} → ${b.bySource[s].notOnDeck} (of ${b.bySource[s].n})`);
    return;
  }
  const opts = flag('opts') ? JSON.parse(flag('opts')!) as Record<string, unknown> : {};
  const ring = loadRing(), relief = await reliefNAP();
  { const xs = ring.ring.map(p => p[0]), ys = ring.ring.map(p => p[1]); await relief.store.ensureRelief([Math.min(...xs) - 500, Math.min(...ys) - 500, Math.max(...xs) + 500, Math.max(...ys) + 500]); }
  const raisedAt = (p: Vec2) => ring.index.at(p).filter(s => s.h > 0 || s.deck).map(s => s.id);
  const all = findCrossings([...ring.ways.values()], ring.signsAt, { near: ring.keep, groundAt: relief.nap, dsmAt: dsmReader(), raisedAt });
  // Rideable pairs only (a road, a path or a track on both sides), ordered.
  const ordered = all.filter((c): c is Crossing & { upper: number; lower: number } => c.upper !== null && c.lower !== null && !!wayClass(ring.ways.get(c.upper)!.tags) && !!wayClass(ring.ways.get(c.lower)!.tags));
  const store = new GroundStore(read, { parks: true, roads: true, rails: true, ...opts });
  await store.init();
  // Plan 13.2: every bridge-tagged or BGT-raised section (a way's run on a raised surface) gets a span, with or without
  // anything mapped under it. A section's middle drawn within SPAN_FLAT_M of the relief there (and on no water) has none.
  const DATUM: number = (JSON.parse(readFileSync(`${ROOT}/ground-height-v1/index.json`, 'utf8')) as { sceneDatumNAP: number }).sceneDatumNAP;
  const sections: { id: number; name?: string; p: Vec2; run: Vec2[]; bridge: boolean }[] = [];
  for (const w of ring.ways.values()) {
    const cls = wayClass(w.tags);
    if (!cls || (w.tags.tunnel && w.tags.tunnel !== 'no')) continue;
    const bridge = !!w.tags.bridge && w.tags.bridge !== 'no';
    // The way's raised runs: consecutive 2 m stations on a BGT raised surface (or the whole way when bridge-tagged).
    let run: Vec2[] = [];
    const flush = () => { if (run.length >= 5) sections.push({ id: w.id, name: w.name, p: run[run.length >> 1], run, bridge }); run = []; };
    for (let i = 1; i < w.points.length; i++) {
      const a = w.points[i - 1], b = w.points[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2));
      for (let k = i === 1 ? 0 : 1; k <= n; k++) { const p: Vec2 = [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]; if (!ring.keep(p)) { flush(); continue; } if (bridge || raisedAt(p).length) run.push(p); else flush(); }
    }
    flush();
  }
  const out: Out = { spans: { sections: sections.length, noSpan: 0, byKind: { 'canal bridge': 0, 'on relief': 0, 'missing span': 0, other: 0 }, places: [] }, crossings: ordered.length, noClearance: 0, notOnDeck: 0, bySource: {}, places: [] };
  const built = new Map<string, ReturnType<typeof surfaces>>();
  const cellOf = (p: Vec2) => store.cellAt(p[0], p[1]);
  const surfacesIn = async (key: string) => { let at = built.get(key); if (!at) { at = surfaces(buildCell(await store.cellInput(key, 0))); if (built.size >= 3) built.delete(built.keys().next().value!); built.set(key, at); } return at; };
  const SPAN_FLAT_M = 0.5, dsm = dsmReader();
  // --sample=N: every Nth section (a quick estimate; the full gate runs without it).
  const sample = Number(flag('sample') ?? 1);
  for (const sec of [...sections].filter((_, i) => i % sample === 0).sort((p, q) => cellOf(p.p).localeCompare(cellOf(q.p)))) {
    const key = cellOf(sec.p);
    if (!store.covers(key)) continue;
    const s = (await surfacesIn(key))(sec.p[0], sec.p[1]);
    if (s.some(q => q.l === 'water')) continue;
    const g = relief.nap(sec.p) - DATUM, top = Math.max(-Infinity, ...s.filter(q => RIDE.has(q.l)).map(q => q.z));
    if (!(g === g) || !(top > -Infinity)) continue;
    if (top - g <= SPAN_FLAT_M) {
      const kind = spanKind(sec.run, (await surfacesIn(key)), p => relief.nap(p), dsm);
      out.spans.noSpan++; out.spans.byKind[kind]++;
      if (out.spans.places.length < 2000) out.spans.places.push({ id: sec.id, name: sec.name, kind, at: fromLocal(sec.p[0], sec.p[1]).map(v => Math.round(v * 1e6) / 1e6) as [number, number] });
    }
  }
  // --spans-only: the span count alone (a quick pass when only the decks changed).
  for (const c of args.includes('--spans-only') ? [] : [...ordered].sort((p, q) => cellOf(p.at).localeCompare(cellOf(q.at)))) {
    const key = cellOf(c.at);
    if (!store.covers(key)) continue;
    const at = await surfacesIn(key);
    const s = at(c.at[0], c.at[1]), ride = s.filter(q => RIDE.has(q.l));
    const src = (out.bySource[c.source] ??= { n: 0, noClearance: 0, notOnDeck: 0 });
    src.n++;
    if (!ride.length) continue;
    const lo = ride[0].z;
    const over = s.filter(q => q.z > lo + 0.3);
    const notOnDeck = !ride.some(q => q.z >= lo + CLEAR_UNDER_M);
    const noClearance = !notOnDeck && over.some(q => q.z < lo + CLEAR_UNDER_M);
    if (notOnDeck) { out.notOnDeck++; src.notOnDeck++; }
    if (noClearance) { out.noClearance++; src.noClearance++; }
    if ((notOnDeck || noClearance) && out.places.length < 400) out.places.push({ kind: notOnDeck ? 'not on deck' : 'no clearance', upper: c.upper, lower: c.lower, source: c.source, at: fromLocal(c.at[0], c.at[1]).map(v => Math.round(v * 1e6) / 1e6) as [number, number] });
  }
  writeFileSync(flag('out') ?? 'artifacts/levels/crossing-gate.json', JSON.stringify(out, null, 1) + '\n');
  console.log(`${out.spans.sections} raised sections, no span ${out.spans.noSpan}`, JSON.stringify(out.spans.byKind));
  console.log(`${out.crossings} ordered crossings: no clearance ${out.noClearance}, not on a deck ${out.notOnDeck}`, JSON.stringify(out.bySource));
}

main().catch(e => { console.error(e); process.exit(1); });
