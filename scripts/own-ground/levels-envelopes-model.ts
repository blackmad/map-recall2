// Clear envelopes from the level model's ordered crossings (levels step 3a / plan section 13.2): every ordered crossing
// inside the A10 ring (levels.ts findCrossings) whose lower way is at ground level and that no reviewed record's deck
// rings hold gets an envelope, record or not (Haarlemmer Houttuinen has none). Written to
// public/data/extracts/amsterdam/levels-v1/envelopes.json, read only with ?levels=1 (groundStore envelopesNear).
//
//   footprint  the lower way's band (LOWER_HALF_M either side) where it passes under the upper's band (its half width
//              by class, UPPER_PAD_M either side)
//   floor      the lower's own long profile straight across: the median relief 3–12 m past each side of the upper's band
//   top        the cached DSM over the upper's line at the crossing (≥ 5 samples), else the upper's approach height,
//              never under the floor + LEVELS_MIN_TOP_M; a crossing under CLEAR_PATH_M of room is no envelope
import { mkdirSync, writeFileSync } from 'node:fs';
import polygonClipping, { type Polygon } from 'polygon-clipping';
import { fromLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { CROSSINGS, insideRing } from '../../src/canalRecall/ownGround/crossings.ts';
import { alongFrom, approachHeight, findCrossings, osmLevel, wayClass, type Crossing, type Vec2 } from '../../src/canalRecall/ownGround/levels/levels.ts';
import { LEVELS_MIN_TOP_M } from '../../src/canalRecall/ownGround/levels/levelHeights.ts';
import { CLEAR_PATH_M } from '../../src/canalRecall/ownGround/levels/envelopes.ts';
import { band, bridgeChain, dsmReader, L, loadRing, reliefNAP, sAlong, walk } from './levels/load.ts';

export const LOWER_GRADE_MAX = 0.08, LOWER_HALF_M = 6, UPPER_PAD_M = 2, RUN_M = 30, END_FROM_M = 3, END_TO_M = 12;
export const MODEL_ENVELOPES_PATH = 'public/data/extracts/amsterdam/levels-v1/envelopes.json';
const r2 = (v: number) => Math.round(v * 100) / 100, r6 = (v: number) => Math.round(v * 1e6) / 1e6;
const ll = (p: Vec2): [number, number] => { const [a, b] = fromLocal(p[0], p[1]); return [r6(a), r6(b)]; };

/** The upper's half width by class (metres): a rail viaduct's bed, a motorway's carriageway, else a street's. */
function upperHalf(tags: Record<string, string>): number {
  if (tags.railway) return 4 * Math.max(1, Number(tags.tracks ?? 1)) / 2 + 1;
  if (/^(motorway|trunk)/.test(tags.highway ?? '')) return 8;
  const w = Number(tags.width);
  return w > 0 ? w / 2 : 5;
}

async function main(): Promise<void> {
  const ring = loadRing(), relief = await reliefNAP(), dsm = dsmReader();
  { const xs = ring.ring.map(p => p[0]), ys = ring.ring.map(p => p[1]); await relief.store.ensureRelief([Math.min(...xs) - 500, Math.min(...ys) - 500, Math.max(...xs) + 500, Math.max(...ys) + 500]); }
  const all = [...ring.ways.values()];
  const raisedAt = (p: Vec2) => ring.index.at(p).filter(s => s.h > 0 || s.deck).map(s => s.id);
  const crossings = findCrossings(all, ring.signsAt, { near: ring.keep, groundAt: relief.nap, dsmAt: dsm, raisedAt })
    .filter((c): c is Crossing & { upper: number; lower: number } => c.upper !== null && c.lower !== null);
  const recordRings = CROSSINGS.filter(r => r.reviewed).flatMap(r => r.plan.decks.map(d => d.ring.map(L)));
  const out: { id: string; upper: number; lower: number; source: string; ring: [number, number][]; nap: number; from: [number, number]; to: { at: [number, number]; nap: number }; top: number; topFrom: 'dsm' | 'approach'; rail?: true; onRecord?: true }[] = [];
  let skipped = { record: 0, lowerNotGround: 0, noProfile: 0, noRoom: 0 };
  for (const c of crossings) {
    const lo = ring.ways.get(c.lower)!, up = ring.ways.get(c.upper)!;
    if (!wayClass(lo.tags) || !wayClass(up.tags)) continue;
    if (recordRings.some(g => insideRing(g, c.at[0], c.at[1]))) { skipped.record++; continue; }
    if (osmLevel(lo.tags).level !== 0) { skipped.lowerNotGround++; continue; }
    const uh = upperHalf(up.tags) + UPPER_PAD_M;
    const st = walk(bridgeChain(lo, all, false)), s = sAlong(st, c.at);
    const at = (d: number) => st.reduce((b, q) => (Math.abs(q.s - (s + d)) < Math.abs(b.s - (s + d)) ? q : b));
    const endZ = (dir: -1 | 1) => { const z: number[] = []; for (let k = END_FROM_M; k <= END_TO_M; k++) { const q = at(dir * (uh / Math.max(0.3, Math.sin(Math.max(20, c.angleDeg) * Math.PI / 180)) + k)); const v = relief.nap(q.p); if (v === v) z.push(v); } z.sort((p, q) => p - q); return z.length ? z[z.length >> 1] : NaN; };
    let z0 = endZ(-1), z1 = endZ(1);
    if (!(z0 === z0 && z1 === z1)) { skipped.noProfile++; continue; }
    // Straight across, never steeper than LOWER_GRADE_MAX (as levels-heights.ts): an end on an embankment is not the street.
    const span = 2 * (uh / Math.max(0.3, Math.sin(Math.max(20, c.angleDeg) * Math.PI / 180)) + (END_FROM_M + END_TO_M) / 2);
    if (Math.abs(z1 - z0) > LOWER_GRADE_MAX * span) z0 = z1 = Math.min(z0, z1);
    // The upper's height at the crossing: the DSM along its line within its half width, else its approaches.
    const dz: number[] = [];
    for (let d = -uh; d <= uh; d += 1) { const p = alongFrom(up.points, c.at, d); if (p) { const v = dsm(p); if (v === v) dz.push(v); } }
    dz.sort((p, q) => p - q);
    const floor = (z0 + z1) / 2;
    let top = dz.length >= 5 ? dz[dz.length >> 1] : NaN, topFrom: 'dsm' | 'approach' = 'dsm';
    if (!(top === top)) { top = Math.max(approachHeight(up.points, c.at, relief.nap), floor + LEVELS_MIN_TOP_M); topFrom = 'approach'; }
    if (!(top - floor >= CLEAR_PATH_M + 0.5)) { skipped.noRoom++; continue; }
    const runLo = st.filter(q => Math.abs(q.s - s) <= RUN_M).map(q => q.p);
    const upSt = walk(up.points), su = sAlong(upSt, c.at), runUp = upSt.filter(q => Math.abs(q.s - su) <= RUN_M).map(q => q.p);
    if (runLo.length < 2 || runUp.length < 2) continue;
    const clipped = polygonClipping.intersection([band(runLo, LOWER_HALF_M)] as Polygon, [band(runUp, uh)] as Polygon);
    const a = at(-RUN_M).p, b = at(RUN_M).p;
    // A footprint that meets a record's deck ring clears its envelope but sets no floor (`onRecord`): the record's caps
    // and levels hold there (a second floor moved the record's saddle and deck ends: amstelveenseweg-ring-decks,
    // auto-motorway-link-layer-1-3532-3244).
    const meets = (ring: Vec2[]) => recordRings.some(g => ring.some(p => insideRing(g, p[0], p[1])) || g.some(p => insideRing(ring, p[0], p[1])));
    for (const poly of clipped) out.push({ ...(meets(poly[0] as Vec2[]) ? { onRecord: true as const } : {}), id: `x-${c.upper}-${c.lower}-${Math.round(c.at[0])}-${Math.round(c.at[1])}`, upper: c.upper, lower: c.lower, source: c.source, ring: poly[0].slice(0, -1).map(p => ll(p as Vec2)), nap: r2(z0), from: ll(a), to: { at: ll(b), nap: r2(z1) }, top: r2(top), topFrom, ...(up.tags.railway ? { rail: true as const } : {}) });
  }
  mkdirSync('public/data/extracts/amsterdam/levels-v1', { recursive: true });
  writeFileSync(MODEL_ENVELOPES_PATH, JSON.stringify({ version: 1, note: 'levels-envelopes-model.ts (plan 13.2): envelopes of the ordered crossings no record holds; read only with ?levels=1', envelopes: out }) + '\n');
  console.log(`${crossings.length} ordered crossings; ${out.length} envelopes (${out.filter(e => e.onRecord).length} on a record's ring, no floor; ${out.filter(e => e.topFrom === 'dsm').length} DSM top); skipped`, skipped);
}

main().catch(e => { console.error(e); process.exit(1); });
