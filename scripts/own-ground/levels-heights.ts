// npm run levels:heights (levels step 2, lane levels-step1-20261218): the level model's heights for the crossing
// records inside the A10 ring, written to public/data/extracts/amsterdam/levels-v1/heights.json (read only with `?levels=1`,
// levels/levelHeights.ts) and a report to artifacts/levels/heights.{json,md}. Local data only (levels/load.ts).
//
// Per reviewed record with a deck (not level / none), from the crossings the model finds inside its zone:
//   lower   each ground-level way passing under (levels.ts crossings, the lower member) walks its own line through the
//           deck rings: its level at RUN_PAD_M outside where it enters and where it leaves (the relief there), straight
//           across. Its corridor (CORRIDOR_M either side of the line, clipped to the rings) becomes a sloped level polygon.
//   upper   the upper member's joined bridge chain (same class and level, end to end) to its ground-level ends: the
//           relief RUN_PAD_M past each end is a grade side; the deck top at the crossing is the chord between them,
//           at least LEVELS_MIN_TOP_M over the lower profile there. Ramp grade over RAMP_GRADE_* is reported.
//   check   the cached DSM over the BGT deck polygons on the upper chain near the crossing, against the model's top
//           and the record's measured deckTop (the DSM never sets a height).
//   kind    levels.ts chooseStructure, the record's `structure` first.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import polygonClipping, { type Polygon } from 'polygon-clipping';
import { fromLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { CROSSINGS, insideRing } from '../../src/canalRecall/ownGround/crossings.ts';
import { CROSSING_FILES } from '../../src/canalRecall/ownGround/crossingFiles.ts';
import { alongFrom, chooseStructure, findCrossings, osmLevel, wayClass, type Crossing, type Vec2 } from '../../src/canalRecall/ownGround/levels/levels.ts';
import { LEVELS_MIN_TOP_M, LEVELS_MIN_TOP_RAIL_M, RAMP_GRADE_RAIL, RAMP_GRADE_ROAD, type LevelHeightsFile, type LevelRecordHeights } from '../../src/canalRecall/ownGround/levels/levelHeights.ts';
import type { RuntimeStreetUnder } from '../../src/canalRecall/ownGround/crossings.ts';
import { bridgeChain, dsmReader, L, lengthOf, loadRing, r1, raisedRun, reliefNAP, segDist, type W } from './levels/load.ts';

const RUN_PAD_M = 3, END_M = 12, CORRIDOR_M = 9, OUT = 'artifacts/levels';
/** A lower section steeper than this across the deck reads an approach at one end: it is laid flat at its lower end. */
const LOWER_GRADE_MAX = 0.08;
/**
 * Records the model cannot beat: check:viaducts --levels fails them (or their deck edges get > 5 % worse) where the
 * registered record passes; they keep the record's heights (data/crossings/levels-fallback.json, id → reason).
 */
const FALLBACK: Record<string, string> = existsSync('data/crossings/levels-fallback.json') ? (JSON.parse(readFileSync('data/crossings/levels-fallback.json', 'utf8')) as { records: Record<string, string> }).records : {};
const r2 = (v: number) => Math.round(v * 100) / 100, r6 = (v: number) => Math.round(v * 1e6) / 1e6;
const ll = (p: Vec2): [number, number] => { const [a, b] = fromLocal(p[0], p[1]); return [r6(a), r6(b)]; };
const RECORD_STRUCTURE = new Map(CROSSING_FILES.flatMap(f => f.records).filter(r => r.structure).map(r => [r.id, r.structure!]));

/** Stations every metre along a line with their distance along it. */
function walk(line: readonly Vec2[]): { p: Vec2; s: number }[] {
  const out: { p: Vec2; s: number }[] = [];
  let s0 = 0;
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(l));
    for (let k = i === 1 ? 0 : 1; k <= n; k++) out.push({ p: [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n], s: s0 + l * k / n });
    s0 += l;
  }
  return out;
}

/** The distance along `line` of the station nearest `p`. */
const sAlong = (st: { p: Vec2; s: number }[], p: Vec2) => st.reduce((b, q) => (Math.hypot(q.p[0] - p[0], q.p[1] - p[1]) < Math.hypot(b.p[0] - p[0], b.p[1] - p[1]) ? q : b)).s;

/** A band CORRIDOR_M either side of a polyline (offset left out, right back), as a polygon-clipping ring. */
function band(pts: readonly Vec2[], w: number): Vec2[] {
  const left: Vec2[] = [], right: Vec2[] = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l;
    left.push([pts[i][0] + nx * w, pts[i][1] + ny * w]); right.push([pts[i][0] - nx * w, pts[i][1] - ny * w]);
  }
  return [...left, ...right.reverse(), left[0]];
}

async function main(): Promise<void> {
  const ring = loadRing(), relief = await reliefNAP(), dsm = dsmReader();
  const all = [...ring.ways.values()];
  const out: LevelHeightsFile = { version: 1, note: 'levels-heights.ts (levels step 2): read only with ?levels=1 (levels/levelHeights.ts withLevelHeights)', records: {} };
  const report: Record<string, unknown>[] = [];
  for (const r of CROSSINGS) {
    if (!r.reviewed || r.kind === 'level' || r.kind === 'none' || !r.plan.decks.length) continue;
    const zone = r.zone.map(L), decks = r.plan.decks.map(d => d.ring.map(L));
    if (!zone.some(p => ring.keep(p)) && !ring.keep(L(r.at))) continue;
    const zx = zone.map(p => p[0]), zy = zone.map(p => p[1]), box = [Math.min(...zx), Math.min(...zy), Math.max(...zx), Math.max(...zy)];
    await relief.ensure([(box[0] + box[2]) / 2, (box[1] + box[3]) / 2], Math.max(box[2] - box[0], box[3] - box[1]) / 2 + 700);
    const inZone = (p: Vec2) => insideRing(zone, p[0], p[1]);
    const inDeck = (p: Vec2) => decks.some(d => insideRing(d, p[0], p[1]));
    const local = all.filter(w => w.points.some((p, i) => i > 0 && segDist([(box[0] + box[2]) / 2, (box[1] + box[3]) / 2], w.points[i - 1], p) <= Math.hypot(box[2] - box[0], box[3] - box[1]) / 2 + 40));
    const crossings = findCrossings(local, ring.signsAt, { near: inZone, groundAt: relief.nap, dsmAt: dsm, raisedAt: p => ring.index.at(p).filter(s => s.h > 0 || s.deck).map(s => s.id) }).filter((c): c is Crossing & { upper: number; lower: number } => c.upper !== null && c.source !== 'untagged'); // untagged pairs (plan section 13) are audited, not modelled yet
    if (!crossings.length) { report.push({ id: r.id, skipped: 'no ordered crossing in the zone' }); continue; }
    const byId = (id: number) => ring.ways.get(id)!;
    // ---- lower sections: ground-level ways under, each straight across its run through the rings.
    const streetsUnder: RuntimeStreetUnder[] = [], lowerFacts: Record<string, unknown>[] = [];
    const ends: number[] = [];
    for (const lowerId of [...new Set(crossings.map(c => c.lower))]) {
      const w = byId(lowerId);
      if (osmLevel(w.tags).level !== 0) continue;
      const line = bridgeChain(w, all, false), st = walk(line);
      const at = crossings.find(c => c.lower === lowerId)!.at, s = sAlong(st, at);
      let i0 = Math.max(0, st.findIndex(q => q.s >= s)), i1 = i0;
      // The crossing can lie in the zone just off the rings: the nearest station in a ring within 15 m.
      if (!inDeck(st[i0].p)) { const k = st.findIndex((q, j) => Math.abs(j - i0) <= 15 && inDeck(q.p)); if (k < 0) continue; i0 = i1 = k; }
      while (i0 > 0 && inDeck(st[i0 - 1].p)) i0--;
      while (i1 < st.length - 1 && inDeck(st[i1 + 1].p)) i1++;
      const a = st[Math.max(0, i0 - RUN_PAD_M)], b = st[Math.min(st.length - 1, i1 + RUN_PAD_M)];
      // Each end: the median relief END_M along the way past it (one sample can land on a kerb or an abutment's fill).
      const endZ = (i: number, dir: -1 | 1) => { const z: number[] = []; for (let k = RUN_PAD_M; k <= END_M; k++) { const q = st[i + dir * k]; if (q) { const v = relief.nap(q.p); if (v === v) z.push(v); } } z.sort((x, y) => x - y); return z.length ? z[z.length >> 1] : NaN; };
      let z0 = endZ(i0, -1), z1 = endZ(i1, 1);
      if (!(z0 === z0 && z1 === z1)) continue;
      // Straight across, but never steeper than LOWER_GRADE_MAX: an end reading an approach's embankment is not the street.
      if (Math.abs(z1 - z0) > LOWER_GRADE_MAX * Math.max(1, b.s - a.s)) z0 = z1 = Math.min(z0, z1);
      ends.push(z0, z1);
      const run = st.slice(Math.max(0, i0 - RUN_PAD_M), i1 + RUN_PAD_M + 1).map(q => q.p);
      const clipped = polygonClipping.intersection([band(run, CORRIDOR_M)] as Polygon, ...decks.map(d => [[...d, d[0]]] as Polygon));
      for (const poly of clipped) streetsUnder.push({ ring: poly[0].slice(0, -1).map(p => ll(p as Vec2)), nap: r2(z0), from: ll(a.p), to: { at: ll(b.p), nap: r2(z1) } });
      lowerFacts.push({ id: lowerId, name: w.name, runM: Math.round(b.s - a.s), endsNAP: [r2(z0), r2(z1)] });
    }
    // ---- upper span: the primary upper (most crossings), its chain to the ground-level ends.
    const count = new Map<number, number>();
    for (const c of crossings) count.set(c.upper, (count.get(c.upper) ?? 0) + 1);
    const upperId = [...count].sort((p, q) => q[1] - p[1] || p[0] - q[0])[0][0], up = byId(upperId);
    const lvl = osmLevel(up.tags).level, chain = bridgeChain(up, all, true), line = bridgeChain(up, all, false), primary = crossings.find(c => c.upper === upperId)!;
    let chainM = lengthOf(chain), endA = chain[0], endB = chain[chain.length - 1];
    if (lvl <= 0) {
      // An untagged upper (a BGT stack): the raised run along its line is the span.
      const run = raisedRun(line, primary.at, ring.signsAt, s => s.has(1)) ?? 10;
      endA = alongFrom(line, primary.at, -run / 2) ?? endA; endB = alongFrom(line, primary.at, run / 2) ?? endB; chainM = run;
    }
    const lineSt = walk(line), sx = sAlong(lineSt, primary.at), sa = sAlong(lineSt, endA), sb = sAlong(lineSt, endB);
    const past = (sEnd: number) => { const dir = sEnd < sx ? -1 : 1, t = Math.max(0, Math.min(lineSt[lineSt.length - 1].s, sEnd + dir * RUN_PAD_M)); return lineSt.reduce((b, q) => (Math.abs(q.s - t) < Math.abs(b.s - t) ? q : b)).p; };
    const pA = past(sa), pB = past(sb);
    const endMed = (sEnd: number) => { const dir = sEnd < sx ? -1 : 1, z: number[] = []; for (let k = RUN_PAD_M; k <= END_M; k++) { const t = sEnd + dir * k, q = lineSt.find(v => Math.abs(v.s - t) < 0.6); if (q) { const v = relief.nap(q.p); if (v === v) z.push(v); } } z.sort((x, y) => x - y); return z.length ? z[z.length >> 1] : NaN; };
    // A chain that runs to the end of its line: the relief at the chain's own end.
    let zA = endMed(sa), zB = endMed(sb);
    if (zA !== zA) zA = relief.nap(endA);
    if (zB !== zB) zB = relief.nap(endB);
    const lowerAtX = lowerFacts.length ? (() => { const f = lowerFacts[0].endsNAP as number[]; return (f[0] + f[1]) / 2; })() : r.heights.streetUnder ?? NaN;
    const h: LevelRecordHeights = {};
    let top = NaN, grade = NaN;
    if (zA === zA && zB === zB) {
      const t = Math.abs(sb - sa) > 1 ? (sx - sa) / (sb - sa) : 0.5;
      const chord = zA + (zB - zA) * Math.max(0, Math.min(1, t));
      top = lowerAtX === lowerAtX ? Math.max(chord, lowerAtX + (wayClass(up.tags) === 'rail' ? LEVELS_MIN_TOP_RAIL_M : LEVELS_MIN_TOP_M)) : chord;
      grade = Math.max((top - zA) / Math.max(1, Math.abs(sx - sa)), (top - zB) / Math.max(1, Math.abs(sb - sx)));
      h.gradeSides = [{ at: ll(pA), z: r2(zA) }, { at: ll(pB), z: r2(zB) }];
      h.deckTop = r2(top);
    }
    if (streetsUnder.length) { h.streetsUnder = streetsUnder; h.streetUnder = r2(ends.reduce((p, q) => p + q, 0) / ends.length); }
    // ---- the DSM check over the BGT deck polygons on the upper chain within 15 m of the crossing.
    const dz: number[] = [];
    for (const q of lineSt) if (Math.abs(q.s - sx) <= 15 && ring.index.at(q.p).some(s => s.deck && (s.kind === 'dek' || s.kind === '') && s.h >= 1)) { const v = dsm(q.p); if (v === v) dz.push(v); }
    dz.sort((p, q) => p - q);
    const dsmTop = dz.length >= 5 ? dz[dz.length >> 1] : NaN;
    // The deck's height: the DSM over the BGT deck where it is cached, else the registered record's measured top; the
    // chain's chord (and its ground ends as gradeSides) only where neither is known (blind v2: place 15's deck sat low on
    // the chord). The chain walk stays in the report.
    const modelTop = top;
    let topFrom: 'dsm' | 'record' | 'model' = 'model';
    if (dsmTop === dsmTop) { top = dsmTop; topFrom = 'dsm'; } else if (r.heights.deckTop !== undefined) { top = r.heights.deckTop; topFrom = 'record'; }
    if (topFrom !== 'model') { delete h.gradeSides; if (top === top) h.deckTop = r2(top); }
    // ---- kind
    const override = RECORD_STRUCTURE.get(r.id), lw = lowerFacts.length ? byId(lowerFacts[0].id as number) : byId(primary.lower);
    const tracks = new Set(crossings.filter(c => c.lower === lw.id && wayClass(byId(c.upper).tags) === 'rail').map(c => c.upper)).size;
    const kind = chooseStructure({ ...(override ? { override } : {}), upperStructures: [], tracks, upperClass: wayClass(up.tags), lowerClass: wayClass(lw.tags), upperHighway: up.tags.highway, lowerHighway: lw.tags.highway, widthAcrossM: null, spanM: r1(chainM), embankmentM: zA === zA && zB === zB && lowerAtX === lowerAtX ? r1(Math.min(zA, zB) - lowerAtX) : null });
    h.kind = kind.kind;
    const fellBack = FALLBACK[r.id];
    if (!fellBack && (h.deckTop !== undefined || h.streetsUnder)) out.records[r.id] = h;
    const isRail = wayClass(up.tags) === 'rail';
    report.push({
      id: r.id, kind: `${kind.kind} (${kind.rule})`, upper: { id: upperId, name: up.name, level: lvl, chainM: Math.round(chainM), groundEndsNAP: [r2(zA), r2(zB)] }, lower: lowerFacts,
      ...(fellBack ? { fallback: fellBack } : {}), deckTop: { model: r2(modelTop), drawn: r2(top), from: topFrom, dsmTook: topFrom === 'dsm', record: r.heights.deckTop ?? null, dsm: dsmTop === dsmTop ? r2(dsmTop) : 'DSM not cached', modelMinusDsm: dsmTop === dsmTop && modelTop === modelTop ? r2(modelTop - dsmTop) : null, drawnMinusRecord: r.heights.deckTop !== undefined && top === top ? r2(top - r.heights.deckTop) : null },
      streetUnder: { model: h.streetUnder ?? null, record: r.heights.streetUnder ?? null },
      ramp: { grade: r2(grade), cap: isRail ? RAMP_GRADE_RAIL : RAMP_GRADE_ROAD, over: grade > (isRail ? RAMP_GRADE_RAIL : RAMP_GRADE_ROAD) },
    });
  }
  writeFileSync('public/data/extracts/amsterdam/levels-v1/heights.json', JSON.stringify(out) + '\n');
  mkdirSync(OUT, { recursive: true });
  writeFileSync(`${OUT}/heights.json`, JSON.stringify(report, null, 1));
  const done = report.filter(x => !x.skipped) as any[];
  const md = ['# Levels heights (step 2)', '', `${Object.keys(out.records).length} records with model heights; ${report.length - done.length} skipped (no ordered crossing in the zone).`, '',
    '| record | kind | upper chain m, ground ends NAP | lower runs (ends NAP) | deck top model / record / DSM | street under model / record | ramp grade |', '|---|---|---|---|---|---|---|',
    ...done.map(x => `| ${x.id} | ${x.kind} | w${x.upper.id} ${x.upper.chainM} m, ${x.upper.groundEndsNAP.join('/')} | ${x.lower.map((l: any) => `w${l.id} ${l.runM} m ${l.endsNAP.join('/')}`).join('; ')} | ${x.deckTop.model}${x.deckTop.from !== 'model' ? ` → ${x.deckTop.drawn} (${x.deckTop.from})` : ''} / ${x.deckTop.record ?? '-'} / ${x.deckTop.dsm} | ${x.streetUnder.model ?? '-'} / ${x.streetUnder.record ?? '-'} | ${x.ramp.grade}${x.ramp.over ? ' over cap' : ''} |`)];
  writeFileSync(`${OUT}/heights.md`, md.join('\n') + '\n');
  const deltas = done.map(x => x.deckTop.modelMinusDsm).filter((v: number | null): v is number => v !== null).map(Math.abs).sort((a: number, b: number) => a - b);
  const rec = done.map(x => x.deckTop.drawnMinusRecord).filter((v: number | null): v is number => v !== null).map(Math.abs).sort((a: number, b: number) => a - b);
  console.log(`${Object.keys(out.records).length} records; deck top |model − DSM| median ${deltas[deltas.length >> 1] ?? '-'} m (n ${deltas.length}), |drawn − record| median ${rec[rec.length >> 1] ?? '-'} m (n ${rec.length}); ramps over cap ${done.filter(x => x.ramp.over).length}; DSM took the top at ${done.filter(x => x.deckTop.dsmTook).length}`);
}

main().catch(e => { console.error(e); process.exit(1); });
