// npm run levels:audit (levels step 1, lane levels-step1-20261218): the level-first road model's audit inside the A10
// ring. Reads only local data (no fetches), writes artifacts/levels/{audit.json, audit.md}; the game reads nothing.
//
//   1. agreement: every highway / path / rail way's OSM level (levels.ts osmLevel) against the BGT surfaces at its
//      stations, per class, in ways and km; bridges and tunnels alone too
//   2. exceptions: the disagreeing ways, longest first
//   3. places: per named place, the level of each section near it, the crossings found, the structure kind the rules
//      choose, and the facts step 2 will use (the lower way's own end heights, the upper section's ground-level ends)
//
// Sampling rule: stations every 2 m along each way, kept inside the A10 ring polygon. A station agrees when the way's
// level sign (below / ground / above) is among the signs of ALL BGT surfaces there (wegdeel at its relatieve
// hoogteligging, overbruggingsdeel `dek` as above, its piers and abutments ignored), so a deck over a street agrees for
// both ways; disagrees when BGT has surfaces there but none of that sign; is silent with none. A way is silent when
// under 25 % of its stations have a BGT surface, else agrees when ≥ 50 % of its covered stations agree.
//
// Inputs: own-ground-osm-v1 cells (highways), the staged rail-levels-v1 (build-rail-levels.ts) and levels-bgt-v1
// (build-levels-bgt.ts), the BGT wegdeel raw cells (2026-10-16 archive, every hoogteligging), the ground-height-v1 relief
// for the step-2 facts (DTM-derived: a deck's top is not in it). AHN DSM is not read (not cached at 01, 08, 15, 18, 20).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { GroundStore, maybeGunzip, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { alongFrom, chooseStructure, stations, exceptions, findCrossings, inRing, osmLevel, SurfaceIndex, wayClass, wayLevels, type BgtSurface, type Crossing, type LevelWay, type Sign, type StructureChoice, type Vec2, type WayLevels } from '../../src/canalRecall/ownGround/levels/levels.ts';
import type { RawRoadsCell } from './fetch-bgt-roads.ts';
import type { LevelsBgtCell } from './build-levels-bgt.ts';
import type { RailLevelsCell } from './build-rail-levels.ts';
import { a10Ring, ringCells } from './levels/ringCells.ts';

const ROOT = 'public/data/extracts/amsterdam';
const STAGING = 'artifacts/own-ground/staging';
const WEGDEEL_DIR = process.env.LEVELS_WEGDEEL_DIR ?? '/Users/blackmad/Code/map-recall2-source-data/datasets/bgt-roads-20261016/cells';
const OUT = 'artifacts/levels';
const gz = <T>(file: string): T | null => existsSync(file) ? JSON.parse(gunzipSync(readFileSync(file)).toString()) as T : null;
const L = (p: readonly [number, number]): Vec2 => toLocal(p[0], p[1]);
const r1 = (v: number) => Math.round(v * 10) / 10;

/**
 * The places (poses from the git-ignored deck-blind-review manifest, artifacts/viaducts/blind/manifest.json, and the
 * crossing records): centre [lng, lat], the way under (`lower`) and on top (`upper`) where the manifest names them.
 */
const PLACES: { n: string; id: string; at: [number, number]; lower?: number; upper?: number }[] = [
  { n: '08', id: 'ringweg-west-fly-over', at: [4.841074, 52.340707], lower: 1539427989 },
  { n: '14', id: 'henk-sneevlietweg-a10-junction', at: [4.840626, 52.345735], lower: 852173505, upper: 200183552 },
  { n: '15', id: 'vlaardingenlaan-a10-west-slip', at: [4.840503, 52.346939], lower: 738596215 },
  { n: '18', id: 'a10-changiweg-over-rail', at: [4.844276, 52.389266], lower: 192249756, upper: 491592281 },
  { n: '20', id: 'solitudolaan-rail', at: [4.919957, 52.341661], lower: 7047669 },
  { n: '22', id: 'bickers-passage-under-rail-viaduct', at: [4.8884, 52.3832], lower: 487447231 },
  { n: '23', id: 'tussen-de-bogen-under-rail-viaduct', at: [4.8855, 52.38495], lower: 83187136 },
  { n: '24', id: 'planciusstraat-under-rail-viaduct', at: [4.88418, 52.38556], lower: 83700578 },
  { n: '25', id: 'houtmankade-under-rail', at: [4.88265, 52.38605], lower: 199234615 },
  { n: '26', id: 'auto-rail-238-835', at: [4.903501, 52.377558] },
  { n: '39', id: 'auto-rail-2177-979 (Muiderpoort)', at: [4.932529, 52.36126], lower: 26144486 },
  { n: '43', id: 'auto-jan-van-galenstraat-3959-226', at: [4.841748, 52.372041], lower: 7382618, upper: 35217026 },
  { n: 'OS', id: 'overschiestraat-underpass', at: [4.8411, 52.3433] },
  { n: 'HH', id: 'westerdokskade-under-haarlemmer-houttuinen', at: [4.89045, 52.38235] },
];
/** Place 14: roads over the A10 with no bridge tag; does the BGT-raised overlap rule catch them? */
const UNTAGGED_14 = [706997159, 1270857684, 1270857685];
const PLACE_R = 70;

interface W extends LevelWay { name?: string }

async function main(): Promise<void> {
  const cells = ringCells();
  const ring = a10Ring().map(L);
  const keep = (p: Vec2) => inRing(p, ring);
  // ---- ways
  const ways = new Map<number, W>();
  for (const key of cells) {
    const c = gz<{ ways: { id: number; tags: Record<string, string>; g: [number, number][] }[] }>(join(ROOT, 'own-ground-osm-v1/cells', `${key}.json.gz`));
    for (const w of c?.ways ?? []) if (!ways.has(w.id) && wayClass(w.tags)) ways.set(w.id, { id: w.id, tags: w.tags, points: w.g.map(L), name: w.tags.name });
  }
  let railCells = 0;
  for (const key of cells) {
    const c = gz<RailLevelsCell>(join(STAGING, 'rail-levels-v1/cells', `${key}.json.gz`));
    if (c) railCells++;
    for (const w of c?.ways ?? []) if (!ways.has(w.id)) ways.set(w.id, { id: w.id, tags: w.tags, points: w.g.map(L), name: w.tags.name });
  }
  if (!railCells) throw new Error('no staged rail-levels-v1: run npx tsx scripts/own-ground/build-rail-levels.ts first');
  // ---- BGT surfaces
  const surfaces: BgtSurface[] = [], seen = new Set<string>();
  let decks = 0;
  for (const key of cells) {
    for (const f of gz<RawRoadsCell>(join(WEGDEEL_DIR, `${key}.json.gz`))?.features ?? []) {
      if (f.eind || (f.status && f.status !== 'bestaand')) continue;
      for (const [i, g] of f.g.entries()) { const id = `${f.id}#${i}`; if (seen.has(id)) continue; seen.add(id); surfaces.push({ id, h: f.h, deck: false, kind: f.functie, rings: g.map(r => r.map(L)) }); }
    }
    for (const p of gz<LevelsBgtCell>(join(STAGING, 'levels-bgt-v1/cells', `${key}.json.gz`))?.decks ?? []) {
      const id = `ob:${p.id}#${p.r[0][0].join(',')}`; if (seen.has(id)) continue; seen.add(id);
      surfaces.push({ id, h: p.h, deck: true, kind: p.f.split('/')[0], rings: p.r.map(r => r.map(L)) }); decks++;
    }
  }
  if (!decks) throw new Error('no staged levels-bgt-v1 decks: run fetch-bgt-roads.ts --collection overbruggingsdeel --ring and build-levels-bgt.ts first');
  const index = new SurfaceIndex(surfaces);
  const signsAt = (p: Vec2) => index.signsAt(p);
  console.log(`${cells.length} ring cells, ${ways.size} ways, ${surfaces.length} BGT surfaces (${decks} overbruggingsdeel)`);

  // `--probe <id,id>`: the BGT surfaces under each way every 20 m (functie or overbruggingsdeel type, h), then exit.
  const probe = process.argv.indexOf('--probe');
  if (probe > 0) {
    for (const id of process.argv[probe + 1].split(',').map(Number)) {
      const w = ways.get(id);
      if (!w) { console.log(`w${id}: not in the ring cells`); continue; }
      console.log(`w${id} ${w.name ?? ''} [${tagBrief(w.tags)}]`);
      for (const s of stations(w.points, 20)) console.log(`  ${Math.round(s.s)} m: ${index.at(s.p).map(x => `${x.deck ? 'ob:' : ''}${x.kind}@${x.h}`).join(', ') || '-'}`);
    }
    return;
  }
  // ---- 1. agreement
  const levels: WayLevels[] = [];
  for (const w of ways.values()) { const v = wayLevels(w, signsAt, keep); if (v) levels.push(v); }
  type Row = Record<'agree' | 'disagree' | 'silent', { ways: number; km: number }>;
  const blank = (): Row => ({ agree: { ways: 0, km: 0 }, disagree: { ways: 0, km: 0 }, silent: { ways: 0, km: 0 } });
  const table: Record<string, Row> = {};
  const lenAgree: Record<string, { agreeKm: number; coveredKm: number }> = {};
  for (const v of levels) {
    const groups = [v.cls, 'all', ...(v.osm.bridge ? [`${v.cls}:bridge`, 'all:bridge'] : []), ...(v.osm.tunnel ? [`${v.cls}:tunnel`, 'all:tunnel'] : [])];
    for (const g of groups) {
      const t = (table[g] ??= blank())[v.verdict]; t.ways++; t.km += v.lengthM / 1000;
      const s = (lenAgree[g] ??= { agreeKm: 0, coveredKm: 0 }); s.agreeKm += v.agree * 2 / 1000; s.coveredKm += (v.agree + v.disagree) * 2 / 1000;
    }
  }
  const ex = exceptions(levels, id => ways.get(id)?.name);
  const exKinds: Record<string, { ways: number; km: number }> = {};
  for (const e of ex) { const k = (exKinds[`${e.cls}:${e.kind}`] ??= { ways: 0, km: 0 }); k.ways++; k.km += e.lengthM / 1000; }

  // ---- crossings, ring-wide
  const all = [...ways.values()];
  const crossings = findCrossings(all, signsAt, { near: keep });
  const bySource: Record<string, number> = {};
  for (const c of crossings) { const k = `${c.source}${c.upper === null ? ':unordered' : ''}`; bySource[k] = (bySource[k] ?? 0) + 1; }
  console.log(`${crossings.length} crossings`, bySource);

  // ---- 3. places
  const store = new GroundStore(async path => maybeGunzip(new Uint8Array(readFileSync(join(ROOT, path)))));
  await store.init();
  const nap = (p: Vec2): number | null => { const z = store.surface.relief(p[0], p[1]); return Number.isFinite(z) ? r1(z + store.relief.sceneDatumNAP) : null; };
  const levelOf = new Map(levels.map(v => [v.id, v]));
  const places = [];
  for (const P of PLACES) {
    const c0 = L(P.at);
    await store.ensureRelief([c0[0] - 400, c0[1] - 400, c0[0] + 400, c0[1] + 400]);
    // Unclipped: the A10 is the ring's own edge, so places on it lie half outside the ring polygon.
    const local = all.filter(w => w.points.some((p, i) => i > 0 && segDist(c0, w.points[i - 1], p) <= PLACE_R + 50));
    const near = findCrossings(local, signsAt, { near: p => Math.hypot(p[0] - c0[0], p[1] - c0[1]) <= PLACE_R });
    const ordered = near.filter(c => c.upper !== null);
    const involves = (c: Crossing, id?: number) => id !== undefined && (c.a === id || c.b === id);
    const dist = (c: Crossing) => Math.hypot(c.at[0] - c0[0], c.at[1] - c0[1]);
    const score = (c: Crossing) => 2 * Number(c.lower === P.lower) + Number(c.upper === P.upper) + 0.5 * Number(involves(c, P.lower) || involves(c, P.upper));
    const primary = [...ordered].sort((a, b) => score(b) - score(a) || dist(a) - dist(b))[0];
    let structure: (StructureChoice & { input: Record<string, unknown> }) | null = null, facts: Record<string, unknown> | null = null;
    if (primary) {
      const lower = ways.get(primary.lower!)!, upper = ways.get(primary.upper!)!;
      // The structure: every ordered crossing of the same lower way within 40 m of the primary one.
      const group = ordered.filter(c => c.lower === lower.id && Math.hypot(c.at[0] - primary.at[0], c.at[1] - primary.at[1]) <= 40);
      const uppers = [...new Set(group.map(c => c.upper!))].map(id => ways.get(id)!);
      const tracks = uppers.filter(w => wayClass(w.tags) === 'rail').length;
      const widthAcrossM = raisedRun(lower.points, primary.at, signsAt, s => s.has(1)) ?? spread(group.map(c => c.at)) + 8;
      const chain = bridgeChain(upper, all, true), line = bridgeChain(upper, all, false);
      const spanM = osmLevel(upper.tags).level > 0 ? lengthOf(chain) : raisedRun(line, primary.at, signsAt, s => s.has(1));
      // Embankment: the upper's ground 6 m past the span's ends against the lower way's own ends.
      const half = (spanM ?? 10) / 2 + 6;
      const upA = alongFrom(line, primary.at, -half), upB = alongFrom(line, primary.at, half);
      const lowA = nap(lower.points[0]), lowB = nap(lower.points[lower.points.length - 1]);
      const sideA = upA ? nap(upA) : null, sideB = upB ? nap(upB) : null;
      const lowRef = [lowA, lowB].filter((v): v is number => v !== null);
      const embankmentM = sideA !== null && sideB !== null && lowRef.length ? r1(Math.min(sideA, sideB) - Math.min(...lowRef)) : null;
      const input = { upperStructures: uppers.map(w => w.tags['bridge:structure']).filter((s): s is string => !!s), tracks, lowerClass: wayClass(lower.tags), widthAcrossM: r1(widthAcrossM), spanM: spanM === null ? null : r1(spanM), embankmentM };
      structure = { ...chooseStructure(input), input };
      facts = {
        lower: { id: lower.id, name: lower.name, level: osmLevel(lower.tags).level, endsNAP: [lowA, lowB] },
        upper: { id: upper.id, name: upper.name, level: osmLevel(upper.tags).level, chainM: r1(lengthOf(chain)), groundEndsNAP: [nap(chain[0]), nap(chain[chain.length - 1])], beyondSpanNAP: [sideA, sideB] },
      };
    }
    const sectionIds = [...new Set(near.flatMap(c => [c.a, c.b]))];
    const sections = sectionIds.map(id => { const w = ways.get(id)!, v = wayLevels(w, signsAt); return { id, name: w.name, cls: wayClass(w.tags), level: osmLevel(w.tags).level, tags: tagBrief(w.tags), verdict: v?.verdict ?? 'outside', sections: v?.sections.map(s => `${Math.round(s.from)}-${Math.round(s.to)}m osm ${s.osmLevel} bgt ${s.bgtSign ?? '-'} ${s.verdict}`) }; });
    places.push({ n: P.n, id: P.id, crossings: near.map(c => ({ a: c.a, b: c.b, upper: c.upper, lower: c.lower, source: c.source, angleDeg: c.angleDeg, d: Math.round(dist(c)) })), primary: primary ? { upper: primary.upper, lower: primary.lower, source: primary.source } : null, structure, facts, sections });
  }
  const untagged14 = UNTAGGED_14.map(id => ({ id, name: ways.get(id)?.name, tags: ways.get(id) ? tagBrief(ways.get(id)!.tags) : 'not in extract', verdict: levelOf.get(id)?.verdict, crossings: crossings.filter(c => c.a === id || c.b === id).map(c => ({ other: c.a === id ? c.b : c.a, otherName: ways.get(c.a === id ? c.b : c.a)?.name, source: c.source, upper: c.upper })) }));

  // ---- write
  mkdirSync(OUT, { recursive: true });
  const round = (o: Record<string, { ways: number; km: number }>) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { ways: v.ways, km: r1(v.km) }]));
  const agreement = Object.fromEntries(Object.entries(table).sort().map(([g, row]) => [g, { ...Object.fromEntries(Object.entries(row).map(([k, v]) => [k, { ways: v.ways, km: r1(v.km) }])), stationAgreePct: lenAgree[g].coveredKm ? Math.round(1000 * lenAgree[g].agreeKm / lenAgree[g].coveredKm) / 10 : null }]));
  const audit = { rule: 'stations every 2 m inside the A10 ring; station agrees when the way sign is among the signs of all BGT surfaces there (stack-aware); way silent under 25 % covered stations, agrees at ≥ 50 % of covered stations', counts: { ringCells: cells.length, ways: ways.size, sampled: levels.length, surfaces: surfaces.length, decks }, agreement, exceptionCount: ex.length, exceptionKinds: round(exKinds), crossings: { total: crossings.length, bySource }, untagged14, places, exceptions: ex };
  writeFileSync(join(OUT, 'audit.json'), JSON.stringify(audit, null, 1));
  writeFileSync(join(OUT, 'audit.md'), markdown(audit));
  console.log(markdown({ ...audit, exceptions: ex.slice(0, 25) }));
}

function tagBrief(t: Record<string, string>): string {
  return ['highway', 'railway', 'bridge', 'bridge:structure', 'tunnel', 'layer', 'covered', 'location'].filter(k => t[k]).map(k => `${k}=${t[k]}`).join(' ');
}

/** The contiguous run (metres) through `at` along a line where the BGT signs pass `test`, or null when `at` fails. */
function raisedRun(points: readonly Vec2[], at: Vec2, signsAt: (p: Vec2) => ReadonlySet<Sign>, test: (s: ReadonlySet<Sign>) => boolean): number | null {
  let run = 0;
  for (const side of [-1, 1]) for (let d = 1; d <= 150; d += 1) {
    const p = alongFrom(points, at, side * d);
    if (!p || !test(signsAt(p))) break;
    run++;
  }
  return run ? run : null;
}

const spread = (ps: Vec2[]) => ps.length < 2 ? 0 : Math.max(...ps.flatMap(a => ps.map(b => Math.hypot(a[0] - b[0], a[1] - b[1]))));
const lengthOf = (ps: readonly Vec2[]) => ps.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - ps[i][0], p[1] - ps[i][1]), 0);

const segDist = (p: Vec2, a: Vec2, b: Vec2) => { const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy, t = L2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2)) : 0; return Math.hypot(a[0] + dx * t - p[0], a[1] + dy * t - p[1]); };

/** The way joined end to end with ways of the same class (and level, `sameLevel`: a bridge chain split at piers), up to 600 m. */
function bridgeChain(w: W, all: readonly W[], sameLevel: boolean): Vec2[] {
  const key = (p: Vec2) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
  const lv = osmLevel(w.tags).level, cls = wayClass(w.tags);
  const ends = new Map<string, W[]>();
  for (const o of all) { if (o.id === w.id || wayClass(o.tags) !== cls || (sameLevel && osmLevel(o.tags).level !== lv)) continue; for (const p of [o.points[0], o.points[o.points.length - 1]]) (ends.get(key(p)) ?? ends.set(key(p), []).get(key(p))!).push(o); }
  let line = [...w.points];
  const used = new Set([w.id]);
  for (let grow = true; grow && lengthOf(line) < 600;) {
    grow = false;
    for (const atEnd of [true, false]) {
      const p = atEnd ? line[line.length - 1] : line[0];
      const next = (ends.get(key(p)) ?? []).find(o => !used.has(o.id));
      if (!next) continue;
      used.add(next.id); grow = true;
      let pts = [...next.points];
      const startsHere = key(pts[0]) === key(p);
      if (atEnd) { if (!startsHere) pts = pts.reverse(); line = [...line, ...pts.slice(1)]; }
      else { if (startsHere) pts = pts.reverse(); line = [...pts.slice(0, -1), ...line]; }
    }
  }
  return line;
}

function markdown(a: any): string {
  const out = ['# Levels audit (step 1)', '', `Rule: ${a.rule}.`, '', `${a.counts.ringCells} ring cells, ${a.counts.sampled} ways sampled, ${a.counts.surfaces} BGT surfaces (${a.counts.decks} overbruggingsdeel).`, '',
    '## Agreement', '', '| group | agree ways / km | disagree ways / km | BGT silent ways / km | station agreement % of BGT-covered length |', '|---|---|---|---|---|'];
  for (const [g, r] of Object.entries<any>(a.agreement)) out.push(`| ${g} | ${r.agree.ways} / ${r.agree.km} | ${r.disagree.ways} / ${r.disagree.km} | ${r.silent.ways} / ${r.silent.km} | ${r.stationAgreePct} |`);
  out.push('', `## Exceptions: ${a.exceptionCount} ways`, '', '| kind | ways | km |', '|---|---|---|');
  for (const [k, v] of Object.entries<any>(a.exceptionKinds)) out.push(`| ${k} | ${v.ways} | ${v.km} |`);
  out.push('', '| way | name | class | length m | OSM level | kind | disagree share |', '|---|---|---|---|---|---|---|');
  for (const e of a.exceptions) out.push(`| w${e.id} | ${e.name ?? ''} | ${e.cls} | ${e.lengthM} | ${e.osmLevel} | ${e.kind} | ${e.disagreeShare} |`);
  out.push('', `## Crossings: ${a.crossings.total}`, '', '```', JSON.stringify(a.crossings.bySource), '```', '', '## Places', '', '| place | crossings (osm / bgt / unordered) | primary upper > lower (source) | kind (rule) | step-2 facts |', '|---|---|---|---|---|');
  for (const p of a.places) {
    const n = (s: string) => p.crossings.filter((c: any) => c.source === s && c.upper !== null).length;
    const un = p.crossings.filter((c: any) => c.upper === null).length;
    const f = p.facts ? `lower w${p.facts.lower.id} ends ${p.facts.lower.endsNAP.join('/')}; upper chain ${p.facts.upper.chainM} m ends ${p.facts.upper.groundEndsNAP.join('/')}, beyond span ${p.facts.upper.beyondSpanNAP.join('/')}` : '';
    out.push(`| ${p.n} ${p.id} | ${n('osm') + n('osm+bgt')} / ${n('bgt')} / ${un} | ${p.primary ? `w${p.primary.upper} > w${p.primary.lower} (${p.primary.source})` : 'none'} | ${p.structure ? `${p.structure.kind} (${p.structure.rule})` : ''} | ${f} |`);
  }
  out.push('', 'Heights: ground-height-v1 relief (DTM-derived), NAP m. AHN DSM is not read; it is not cached at places 01, 08, 15, 18, 20 (09 partly): DSM not cached there.');
  out.push('', '## Place 14: roads over the A10 with no bridge tag', '');
  for (const u of a.untagged14) out.push(`- w${u.id} ${u.name ?? ''} [${u.tags}] verdict ${u.verdict}: ${u.crossings.map((c: any) => `w${c.other} ${c.otherName ?? ''} ${c.source} upper ${c.upper ?? '?'}`).join('; ') || 'no crossing'}`);
  return out.join('\n') + '\n';
}

main().catch(e => { console.error(e); process.exit(1); });
