// Undeclared steps per cell (Lane 0 A1, 2026-12-18): src/canalRecall/ownGround/undeclaredSteps.ts over the worker's
// cell build, the ranking of David's places, the ratchet. See HELP.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { GroundStore, fromLocal, toLocal, GAME_FRAME_SCALE, GAME_ORIGIN } from '../../src/canalRecall/ownGround/groundStore.ts';
import { setSourceTracing } from '../../src/canalRecall/ownGround/sourceTrace.ts';
import { buildCell, type BuiltCell, type GroundLayer } from '../../src/canalRecall/ownGround/groundCell.ts';
import { FEEDBACK_GROUND_SPOTS } from '../../src/canalRecall/ownGround/groundRegressions.ts';
import { isRidePriority } from '../../src/canalRecall/ridePriority.ts';
import { A10_RING, BIN_NAMES, STEP_CLASSES, inPolygon, tallyEdgeM, tallyJson, tallySteepM2, undeclaredSteps, STEPS, type StepSpot } from '../../src/canalRecall/ownGround/undeclaredSteps.ts';

export const HELP = `undeclared-steps — vertical steps and steep faces in the ground that no kerb, quay, wall, abutment, portal,
deck fascia or step strip declares (Lane 0 A1, src/canalRecall/ownGround/undeclaredSteps.ts)

  node --import tsx scripts/own-ground/undeclared-steps.ts --set=ring        cells inside the A10 ring plus the A10 (default)
  ... --set=priority                                                         cells touching a ride-priority buurt
  ... --set=all --sample=N                                                   every Nth cell the ground draws
  ... --cells=-1_1,0_0                                                       chosen cells
  ... --check                                                                ratchet: --set=ring against the baseline, exit 1 if
                                                                             a cell's riser area grows > 5 % (+1 m² slack)

Options:
  --variant=default|registered|v2|levels|levels-unsettled   default: the worker build the game draws today; registered: ?dryWayDecks=registered;
                                    v2: ?groundV2=1 (G2b path; baked files from --v2dir, default artifacts/ground-v2/staging)
  --jobs=N        parallel child processes (default 6)
  --out=<file>    json (default artifacts/ground-steps/<set>-<variant>.json)
  --baseline=<f>  the ratchet's baseline (default scripts/own-ground/undeclared-steps.baseline.json)
  --write-baseline  write the baseline from this run
  --all-spots     keep every spot in the json (diagnostics)

Definition: an edge of a surface layer whose neighbour ${STEPS.probeM} m outside stands ${STEPS.stepM} m or more lower, or a surface face
steeper than ${STEPS.steepDeg}° rising ${STEPS.stepM} m or more, with no kerb / quay / deckBody (walls, abutments, portals, fascias) or ground v2
step strip within ${STEPS.declaredReachM} m. Riser area = edge m × min(gap, ${STEPS.riserCapM} m) + steep m². Bins ${BIN_NAMES.join(', ')} m.
Places rank by their best ${STEPS.tileM} m tile (riser m² summed over its ${STEPS.spotM} m spots) within their radius, over the run's tiles;\nalso by the ridden part alone (paved to paved steps and paved faces steeper than ${STEPS.rampDeg}°).
`;

const arg = (n: string) => process.argv.find(x => x.startsWith(`--${n}=`))?.slice(n.length + 3);
const has = (n: string) => process.argv.includes(`--${n}`);
if (has('help')) { console.log(HELP); process.exit(0); }

const ROOT = 'public/data/extracts/amsterdam';
const CHECK = has('check');
const SET = CHECK ? 'ring' : arg('set') ?? (arg('cells') ? 'cells' : 'ring');
const VARIANT = CHECK ? 'default' : arg('variant') ?? 'default';
const V2DIR = arg('v2dir') ?? 'artifacts/ground-v2/staging';
const OUT = arg('out') ?? `artifacts/ground-steps/${SET}-${VARIANT}.json`;
const BASELINE = arg('baseline') ?? 'scripts/own-ground/undeclared-steps.baseline.json';
const read = async (p: string) => { const f = join(ROOT, p); if (!existsSync(f)) throw new Error(`${p}: missing`); const b = readFileSync(f); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
const OPTS: Record<string, Record<string, unknown>> = { default: {}, registered: { dryWayDecks: 'registered' }, v2: {}, levels: { levels: true }, 'levels-unsettled': { levels: true } };

/** David's places in scope: FEEDBACK_GROUND_SPOTS inside the ring, plus the Overschiestraat on the A10. */
export const PLACES = [
  ...FEEDBACK_GROUND_SPOTS.filter(s => inPolygon(s.lng, s.lat, A10_RING)).map(s => ({ id: s.id, lng: s.lng, lat: s.lat, r: s.r, kind: s.kind, owner: s.owner ?? null })),
  { id: 'overschiestraat-a10', lng: 4.8411, lat: 52.3433, r: 100, kind: 'viaduct', owner: null },
];

async function openStore() {
  const s = new GroundStore(read, { parks: true, roads: true, rails: true, ...OPTS[VARIANT] } as never);
  await s.init();
  return s;
}

function cellSet(store: GroundStore): string[] {
  const all = [...store.osmCells].filter(k => store.covers(k)).sort();
  if (arg('cells')) return arg('cells')!.split(',');
  const touches = (key: string, test: (lng: number, lat: number) => boolean) => {
    const [x0, y0, x1, y1] = store.cellRect(key);
    for (let x = x0; x <= x1; x += 100) for (let y = y0; y <= y1; y += 100) { const [lng, lat] = fromLocal(x, y); if (test(lng, lat)) return true; }
    return false;
  };
  if (SET === 'ring') return all.filter(k => touches(k, (lng, lat) => inPolygon(lng, lat, A10_RING)));
  if (SET === 'priority') {
    const bu = JSON.parse(readFileSync(`${ROOT}/coverage-v1/buurten.json`, 'utf8')) as { features: { properties: { gebied?: string }; geometry: { type: string; coordinates: any } }[] };
    const rings = bu.features.filter(f => isRidePriority(f.properties)).flatMap(f => (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates).map((p: [number, number][][]) => p[0]));
    return all.filter(k => touches(k, (lng, lat) => rings.some((r: [number, number][]) => inPolygon(lng, lat, r))));
  }
  if (SET === 'all') { const n = Number(arg('sample') ?? 1); return all.filter((_, i) => i % n === 0); }
  throw new Error(`unknown set ${SET}`);
}

/** Ground v2 (G2b, as groundWorker.ts): the baked surface over the worker's skip build; step strips as declared. */
async function buildV2(store: GroundStore, key: string, input: Awaited<ReturnType<GroundStore['cellInput']>>) {
  const file = join(V2DIR, `${key}.lod0.bin.gz`);
  if (!existsSync(file)) return { cell: buildCell(VARIANT === 'levels-unsettled' ? { ...input, settle: undefined } : input), declared: undefined, v2: 'no bake' };
  const { MeshoptDecoder } = await import('meshoptimizer'); await MeshoptDecoder.ready;
  const { applyGroundV2, readGroundV2 } = await import('../../src/canalRecall/ownGround/groundV2Loader.ts');
  const { groundV2Keep, v2OwnZone } = await import('../../src/canalRecall/ownGround/groundV2Keep.ts');
  const { floorCapsNear } = await import('../../src/canalRecall/ownGround/groundV2Caps.ts');
  const { CROSSINGS } = await import('../../src/canalRecall/ownGround/crossings.ts');
  const { frameOf } = await import('../../src/canalRecall/ownGround/groundV2Format.ts');
  const frame = frameOf(GAME_ORIGIN, GAME_FRAME_SCALE), bytes = new Uint8Array(gunzipSync(readFileSync(file)));
  const r = readGroundV2(bytes, MeshoptDecoder, frame, store.cellRect(key));
  if (!('decoded' in r)) return { cell: buildCell(VARIANT === 'levels-unsettled' ? { ...input, settle: undefined } : input), declared: undefined, v2: 'refused' };
  const zone = v2OwnZone(input, floorCapsNear(CROSSINGS, input.project, input.surface.datumNAP, input.rect, 2));
  const keep = groundV2Keep(r.decoded, store.cellRect(key), zone);
  const g = applyGroundV2(buildCell({ ...input, bakedSurface: keep.keep }), r.decoded, MeshoptDecoder, frame, store.cellRect(key), keep);
  // Side channel: the step strips' triangles (GRD2 kind 1) by rounded corners, matched back into the drawn layers.
  const d = r.decoded, [x0, y0, x1, y1] = d.header.rect, Q = 65535;
  const strip = new Set<string>();
  const cm = (x: number, y: number) => `${Math.round(x * 20)},${Math.round(y * 20)}`;
  for (const grp of d.groups) if (grp.kind === 1) for (let t = grp.first; t < grp.first + grp.count; t++) {
    const c = [0, 1, 2].map(v => { const i = d.indices[3 * t + v]; return cm(x0 + (d.u[i] / Q) * (x1 - x0), y0 + (d.v[i] / Q) * (y1 - y0)); }).sort();
    strip.add(`${grp.layer}|${c.join('|')}`);
  }
  const declared: Partial<Record<GroundLayer, Set<number>>> = {};
  for (const [layer, m] of Object.entries(g.cell.layers) as [GroundLayer, NonNullable<BuiltCell['layers'][GroundLayer]>][]) {
    if (!m) continue;
    for (let t = 0; t < m.indices.length / 3; t++) {
      const c = [0, 1, 2].map(v => { const a = m.indices[3 * t + v] * 3; return cm(m.positions[a], m.positions[a + 1]); }).sort();
      if (strip.has(`${layer}|${c.join('|')}`)) (declared[layer] ??= new Set()).add(t);
    }
  }
  return { cell: g.cell, declared, v2: g.used ? `v2 ${strip.size} strip tris` : `fallback ${g.reason}` };
}

interface Row { key: string; ms: number; triangles: number; edges: number; riserM2: number; edgeM: number[]; steepM2: number[]; bankM: number; riddenM2: number; byLayer: Record<string, number>; pairs: Record<string, number>; classes: Record<string, { riserM2: number; n: number; bySource: Record<string, number> }>; spots: StepSpot[]; v2?: string }

async function runCells(keys: string[]): Promise<Row[]> {
  const store = await openStore(), rows: Row[] = [];
  for (const key of keys) {
    const t0 = Date.now();
    const input = await store.cellInput(key, 0);
    // The level model's settling and bank cut are not traced (groundCell.ts): those variants build as the game does.
    if (!VARIANT.startsWith('levels')) setSourceTracing(true); // diagnostics only: the build is byte-identical with it (sourceTrace.ts)
    const b = VARIANT === 'v2' ? await buildV2(store, key, input) : { cell: buildCell(VARIANT === 'levels-unsettled' ? { ...input, settle: undefined } : input), declared: undefined, v2: undefined };
    setSourceTracing(false);
    const r = undeclaredSteps({ cell: b.cell, declaredTriangles: b.declared, sources: b.cell.sources });
    const t = tallyJson(r.total);
    rows.push({ key, ms: Date.now() - t0, triangles: r.triangles, edges: r.edges, riserM2: t.riserM2, edgeM: t.edgeM, steepM2: t.steepM2, bankM: t.bankM, riddenM2: t.riddenM2, byLayer: Object.fromEntries(Object.entries(r.byLayer).map(([l, v]) => [l, +v.riserM2.toFixed(1)]).sort((a, b) => (b[1] as number) - (a[1] as number))),
      classes: Object.fromEntries(Object.entries(r.classes).map(([c, v]) => [c, { riserM2: +v.riserM2.toFixed(1), n: v.n, bySource: Object.fromEntries(Object.entries(v.bySource).map(([k, x]) => [k, +x.toFixed(1)])) }])),
      pairs: Object.fromEntries(Object.entries(r.pairs).filter(([, v]) => v >= 1).map(([l, v]) => [l, +v.toFixed(1)]).sort((a, b) => (b[1] as number) - (a[1] as number))),
      spots: r.spots.filter(s => s.riserM2 + s.bankM2 >= 1).map(s => ({ ...s, riserM2: +s.riserM2.toFixed(1), bankM2: +s.bankM2.toFixed(1), riddenM2: +s.riddenM2.toFixed(1), bankDeckM2: +s.bankDeckM2.toFixed(1), byClass: Object.fromEntries(Object.entries(s.byClass).map(([c, v]) => [c, +(v as number).toFixed(1)])), nearDeckM2: +s.nearDeckM2.toFixed(1), edgeM: +s.edgeM.toFixed(1), steepM2: +s.steepM2.toFixed(1), worstGapM: +s.worstGapM.toFixed(2) })), ...(b.v2 ? { v2: b.v2 } : {}) });
    console.error(`${key} ${Date.now() - t0} ms riser ${t.riserM2} m² edges ${t.edgeM.join('/')} m steep ${t.steepM2.join('/')} m²${b.v2 ? ` ${b.v2}` : ''}`);
    store.forgetCells(new Set(GroundStore.neighbours(key)));
  }
  return rows;
}

/** Run keys over N child processes (each its own store), joined in key order. */
async function parallel(keys: string[], jobs: number): Promise<Row[]> {
  if (jobs <= 1 || keys.length <= 1) return runCells(keys);
  const parts = Array.from({ length: jobs }, (_, i) => keys.filter((_, k) => k % jobs === i)).filter(p => p.length);
  const outs = await Promise.all(parts.map(p => new Promise<Row[]>((res, rej) => {
    const c = spawn(process.execPath, ['--import', 'tsx', process.argv[1], `--worker=${p.join(',')}`, `--variant=${VARIANT}`, `--v2dir=${V2DIR}`], { stdio: ['ignore', 'pipe', 'inherit'] });
    let s = ''; c.stdout.on('data', d => (s += d));
    c.on('exit', code => (code === 0 ? res(JSON.parse(s)) : rej(new Error(`worker exit ${code}`))));
  })));
  const by = new Map(outs.flat().map(r => [r.key, r]));
  return keys.map(k => by.get(k)!).filter(Boolean);
}

/** Riser area per STEPS.tileM tile over every spot of the run; a place's rank is its best tile within its radius. */
function rankPlaces(rows: Row[]) {
  const spots = rows.flatMap(r => r.spots), T = STEPS.tileM;
  const tileOf = (s: { x: number; y: number }) => `${Math.floor(s.x / T)}_${Math.floor(s.y / T)}`;
  const ranked = (f: (s: StepSpot) => number) => {
    const tiles = new Map<string, number>();
    for (const s of spots) tiles.set(tileOf(s), (tiles.get(tileOf(s)) ?? 0) + f(s));
    const sorted = [...tiles].filter(t => t[1] > 0).sort((a, b) => b[1] - a[1]);
    return { rank: new Map(sorted.map(([k], i) => [k, i + 1])), area: tiles, of: sorted.length };
  };
  const all = ranked(s => s.riserM2), ridden = ranked(s => s.riddenM2);
  return PLACES.map(p => {
    const [x, y] = toLocal(p.lng, p.lat), near = spots.filter(s => Math.hypot(s.x - x, s.y - y) <= p.r + STEPS.spotM / 2);
    const best = (r: ReturnType<typeof ranked>) => { const ks = near.map(tileOf).filter(k => r.rank.has(k)); if (!ks.length) return { rank: null, tileM2: 0 }; const k = ks.sort((a, b) => r.rank.get(a)! - r.rank.get(b)!)[0]; return { rank: r.rank.get(k)!, tileM2: +r.area.get(k)!.toFixed(1) }; };
    const a = best(all), b = best(ridden);
    return { id: p.id, kind: p.kind, owner: p.owner, rank: a.rank, of: all.of, tileRiserM2: a.tileM2, riddenRank: b.rank, riddenOf: ridden.of, riserM2InRadius: +near.reduce((s, q) => s + q.riserM2, 0).toFixed(1) };
  });
}

async function main() {
  const w = arg('worker');
  if (w) { process.stdout.write(JSON.stringify(await runCells(w.split(',')))); return; }
  const t0 = Date.now();
  const store = await openStore(), keys = cellSet(store);
  console.error(`${keys.length} cells (${SET}, ${VARIANT})`);
  const rows = await parallel(keys, Number(arg('jobs') ?? 6));
  const spots = rows.flatMap(r => r.spots.map(s => { const [lng, lat] = fromLocal(s.x, s.y); return { cell: r.key, lng: +lng.toFixed(6), lat: +lat.toFixed(6), ...s }; })).sort((a, b) => b.riserM2 - a.riserM2);
  const sum = (f: (r: Row) => number[]) => BIN_NAMES.map((_, i) => +rows.reduce((s, r) => s + f(r)[i], 0).toFixed(0));
  const totals = { cells: rows.length, riserM2: +rows.reduce((s, r) => s + r.riserM2, 0).toFixed(0), riddenM2: +rows.reduce((s, r) => s + r.riddenM2, 0).toFixed(0), bankM: +rows.reduce((s, r) => s + r.bankM, 0).toFixed(0), edgeM: sum(r => r.edgeM), steepM2: sum(r => r.steepM2) };
  const sorted = rows.map(r => r.riserM2).sort((a, b) => a - b), q = (f: number) => sorted[Math.min(sorted.length - 1, Math.floor(f * sorted.length))];
  const distribution = { p10: q(0.1), p50: q(0.5), p90: q(0.9), max: sorted[sorted.length - 1] };
  const places = rankPlaces(rows);
  const runtimeS = Math.round((Date.now() - t0) / 1000);
  console.error(`totals ${JSON.stringify(totals)} per cell ${JSON.stringify(distribution)} in ${runtimeS} s`);
  for (const p of places) console.error(`  ${String(p.rank ?? '-').padStart(5)} / ${p.of} (ridden ${String(p.riddenRank ?? '-').padStart(5)} / ${p.riddenOf})  ${p.id} (${p.kind}${p.owner ? ', owned elsewhere' : ''}) tile ${p.tileRiserM2} m², ${p.riserM2InRadius} m² in radius`);

  // Fault classes (undeclaredSteps.ts STEP_CLASSES): riser m², items, the five worst spots, the sources drawing them.
  const classes = Object.fromEntries(STEP_CLASSES.map(c => {
    const bySource: Record<string, number> = {}; let riser = 0, n = 0;
    for (const r of rows) { const e = r.classes[c]; if (!e) continue; riser += e.riserM2; n += e.n; for (const [k, v] of Object.entries(e.bySource)) bySource[k] = (bySource[k] ?? 0) + v; }
    const worst = spots.filter(s => (s.byClass[c] ?? 0) > 0).sort((a, b) => b.byClass[c]! - a.byClass[c]!);
    const pins: typeof spots = [];
    for (const s of worst) { if (pins.length >= 5) break; if (!pins.some(p => Math.hypot(p.x - s.x, p.y - s.y) < 75)) pins.push(s); }
    return [c, { riserM2: +riser.toFixed(0), items: n, spots: worst.length, bySource: Object.fromEntries(Object.entries(bySource).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, +v.toFixed(0)])), worst5: pins.map(s => ({ cell: s.cell, lng: s.lng, lat: s.lat, x: s.x, y: s.y, riserM2: s.byClass[c], worstGapM: s.worstGapM, layer: s.layer })) }];
  }));
  for (const [c, v] of Object.entries(classes)) console.error(`  ${c.padEnd(15)} ${String(v.riserM2).padStart(7)} m² ${String(v.items).padStart(7)} items ${String(v.spots).padStart(6)} spots; sources ${JSON.stringify(v.bySource)}; worst ${v.worst5.map(p => `${p.lat},${p.lng} ${p.riserM2}`).join(' | ')}`);

  if (CHECK) {
    if (!existsSync(BASELINE)) throw new Error(`${BASELINE}: missing (run --set=ring --write-baseline)`);
    const base = JSON.parse(readFileSync(BASELINE, 'utf8')) as { cells: Record<string, number>; pins?: { cls: string; cell: string; x: number; y: number; riserM2: number }[] };
    const fails = rows.filter(r => r.riserM2 > (base.cells[r.key] ?? 0) * 1.05 + 1).map(r => `${r.key}: ${r.riserM2} m² > ${base.cells[r.key] ?? 0} m² + 5 %`);
    // The five worst places of each fault class: their spot's class riser may not grow either.
    for (const p of base.pins ?? []) { const s = spots.find(q => q.cell === p.cell && q.x === p.x && q.y === p.y); const now = s?.byClass[p.cls as keyof typeof s.byClass] ?? 0; if (now > p.riserM2 * 1.05 + 1) fails.push(`pin ${p.cls} ${p.cell} ${fromLocal(p.x, p.y).map(v => v.toFixed(5)).join(',')}: ${now} m² > ${p.riserM2} m² + 5 %`); }
    console.log(fails.length ? `check:ground-steps FAIL\n${fails.join('\n')}` : `check:ground-steps ok: ${rows.length} cells, ${totals.riserM2} m² riser (baseline ${Object.values(base.cells).reduce((s, v) => s + v, 0).toFixed(0)}), ${runtimeS} s`);
    if (fails.length) process.exitCode = 1;
    return;
  }
  mkdirSync(OUT.replace(/\/[^/]+$/, ''), { recursive: true });
  writeFileSync(OUT, JSON.stringify({ generated: new Date().toISOString().slice(0, 10), set: SET, variant: VARIANT, definition: STEPS, bins: BIN_NAMES, totals, distribution, runtimeS, places, classes, worst: spots.slice(0, 200), ...(has('all-spots') ? { spots } : {}), cells: rows.map(({ spots: s, ...r }) => ({ ...r, topSpots: s.sort((a, b) => b.riserM2 - a.riserM2).slice(0, 5) })) }) + '\n');
  console.error(`wrote ${OUT}`);
  if (has('write-baseline')) {
    writeFileSync(BASELINE, JSON.stringify({ generated: new Date().toISOString().slice(0, 10), set: SET, variant: VARIANT, note: 'riser m² per cell (undeclaredSteps.ts); check:ground-steps fails a cell over this + 5 % + 1 m²', cells: Object.fromEntries(rows.map(r => [r.key, r.riserM2])), pins: Object.entries(classes).filter(([c]) => c !== 'other').flatMap(([cls, v]) => v.worst5.map(p => ({ cls, cell: p.cell, x: p.x, y: p.y, lng: p.lng, lat: p.lat, riserM2: p.riserM2 }))) }, null, 0) + '\n');
    console.error(`wrote ${BASELINE}`);
  }
}
void tallyEdgeM; void tallySteepM2;
await main();
