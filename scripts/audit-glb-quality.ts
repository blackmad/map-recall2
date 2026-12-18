/**
 * GLB quality gate + audit.
 *
 *   npx tsx scripts/audit-glb-quality.ts --id=torture-museum        # gate one landmark (exit 1 on fail); `--id torture-museum` too
 *   npx tsx scripts/audit-glb-quality.ts --file=path/to.glb
 *   npx tsx scripts/audit-glb-quality.ts                            # audit every landmark GLB
 *   npx tsx scripts/audit-glb-quality.ts --set=ordinary [--limit=200]
 *   npx tsx scripts/audit-glb-quality.ts --set=kit [--only-geometry]  # installed kit houses + block-face chunks, geometry-audited
 *   flags: --shots (contact images of top offenders), --top=15, --out=artifacts/glb-audit, --quiet
 *
 * Heap: a full run (every model) needs a 16 GB heap:
 *   NODE_OPTIONS=--max-old-space-size=16384 npm run audit:glb -- --write
 * Output with --write or a multi-model run: <out>/index.json ({thresholds, models: [{id, pass, failedGates, regressions, file}]}),
 * <out>/models/<id>.json (the slimmed per-model row, written as each model finishes; ordinary-set files go to ordinary-models/),
 * and summary.md. Readers take index.json and then the per-model file; there is no single report.json any more.
 *
 * Landmark geometry audit (src/canalRecall/landmarks/geometryAudit.ts) runs on landmark GLBs too: detached openings
 * (window/door parts floating off, buried in, or hanging past their wall), openings past their wall's silhouette or through a
 * roof plane (`openingsWithinWalls`, hard: a new export fails on any part > 0.02 m2 outside), window rhythm per facade (photo
 * spec from scripts/landmarks/<id>-elevations.json when present) and coplanar z-fighting. Existing offenders are recorded in
 * scripts/landmarks/geometry-audit-baseline.json; a model fails only when a gated count grows beyond its baseline.
 *   --no-geometry            skip it            --write-baseline     record current counts as the baseline
 *   --only-geometry          skip the shell checks (fast geometry-only run)
 *   --geometry-shots         close-up evidence of the worst issue per top offender (artifacts/glb-audit/geometry/)
 *
 * Material slot coverage (glbQuality.ts `materialSlotCoverage`): share of lit surface area whose material carries
 * `materialSlot` + `tint` (the shared city look, look/cityLook.ts). Models listed in
 * scripts/landmarks/material-slot-baseline.json fail only when their coverage drops below the baseline; any other
 * model (a new export) must reach 100 %. Fix a new export with
 * `npx tsx scripts/landmarks/infer-material-slots.ts --file=<glb> --write --in-place`, or name its materials after the
 * palette (brick, stone, slate, glass, frame, …; build-manual-landmarks.ts sets the slot from the name by default).
 *   --no-slots               skip it            --write-slot-baseline  record current coverage as the baseline
 *
 * Signature inventory (scripts/landmarks/landmark-inventory-gate.ts): a landmark first exported after 2026-10-13 fails
 * without a resolved scripts/landmarks/<id>-inventory.json; with --id the inventory rows print under the gates.
 *   --no-inventory           skip it
 *
 * Install scripts call it with --id=<id> and must see exit code 0. Thresholds live in
 * src/canalRecall/landmarks/glbQuality.ts (DEFAULT_THRESHOLDS) and are documented there.
 */
import fs from 'node:fs';
import path from 'node:path';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {MeshoptDecoder} from 'meshoptimizer';
import {analyseSoup, DEFAULT_THRESHOLDS, materialSlotCoverage, SLOT_COVERAGE_GATE, type QualityReport, type SlotCoverage, type Thresholds, type TriSoup} from '../src/canalRecall/landmarks/glbQuality';
import {geometryAudit, NORMAL_WARN, regressions, type GeometryAuditReport} from '../src/canalRecall/landmarks/geometryAudit';
import type {ElevationsFile} from '../src/canalRecall/landmarks/facadeCompare';
import {loadMaterialSoup} from './landmarks/material-soup';
import {describeGate, firstExportDates, inventoryGate} from './landmarks/landmark-inventory-gate';
import {soupFromDocument} from './lib/glbSoup';

const ROOT = path.resolve(import.meta.dirname, '..');
const MODELS = path.join(ROOT, 'public/canal-drive/models');

export async function loadSoup(file: string): Promise<TriSoup> {
  await MeshoptDecoder.ready;
  const doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder': MeshoptDecoder}).read(file);
  return soupFromDocument(doc);
}

export {soupFromDocument};

export async function auditFile(file: string, th: Partial<Thresholds> = {}): Promise<QualityReport> {
  return analyseSoup(await loadSoup(file), th);
}

/** Per-model thresholds: a model spec may list `partyWallBearings` (compass degrees) of walls that adjoin neighbouring buildings and are genuinely blind. */
function modelThresholds(id: string, file?: string): Partial<Thresholds> {
  // Large-tier recipes (`scripts/building-recipes/large.ts`) write `report.json` next to model.glb with the bearings of their party walls.
  if (file) try {
    const rep = JSON.parse(fs.readFileSync(path.join(path.dirname(file), 'report.json'), 'utf8'));
    if (rep.kind === 'large' && Array.isArray(rep.partyWallBearings)) return {blankWallExemptBearings: rep.partyWallBearings};
  } catch { /* no report next to the file */ }
  try {
    const spec = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/landmarks', `${id}-spec.json`), 'utf8'));
    const out: Partial<Thresholds> = {};
    if (Array.isArray(spec.partyWallBearings)) out.blankWallExemptBearings = spec.partyWallBearings;
    // Declared roadways/passages through the building ({axisBearing, corridor: [[x,z],...], evidence}); see Thresholds.throughPassages.
    if (typeof spec.siteModel === 'boolean') out.siteModel = spec.siteModel;
    if (Array.isArray(spec.throughPassages)) out.throughPassages = spec.throughPassages;
    // Declared free-standing structures ({box: [minX, minZ, maxX, maxZ], evidence}) exempt from the far-outside check; see Thresholds.detachedStructures.
    if (Array.isArray(spec.detachedStructures)) out.detachedStructures = spec.detachedStructures;
    // Declared decks standing off a wall ({bearing, span: [[x,z],[x,z]], reach, evidence}); see Thresholds.standoffDecks.
    if (Array.isArray(spec.standoffDecks)) out.standoffDecks = spec.standoffDecks;
    // Declared depth below the ground plane ({belowGroundMetres: -2.2, evidence}): a memorial stepping down to the water (the
    // Homomonument, ownGround WATER_Z -1.77) carries its stones below y = 0 on purpose; nothing else may.
    if (typeof spec.belowGroundMetres === 'number' && spec.belowGroundMetres < 0) out.belowGround = spec.belowGroundMetres;
    return out;
  } catch { return {}; }
}

interface Row {id: string; file: string; status?: string; report: QualityReport; ms: number; geometry?: GeometryAuditReport; slots?: SlotCoverage}

const SLOT_BASELINE = path.join(ROOT, 'scripts/landmarks/material-slot-baseline.json');
type SlotBaseline = {generated: string; note: string; models: Record<string, number>};
function readSlotBaseline(): SlotBaseline | undefined {
  try { return JSON.parse(fs.readFileSync(SLOT_BASELINE, 'utf8')); } catch { return undefined; }
}

/** Slot coverage joins the report: never below the model's baseline; a model without one (a new export) must be complete. */
function mergeSlots(report: QualityReport, slots: SlotCoverage, base: number | undefined): void {
  const need = base ?? SLOT_COVERAGE_GATE;
  const missing = slots.materials.filter(m => !m.slot && !m.exempt).slice(0, 6).map(m => `${m.name} ${(m.share * 100).toFixed(1)}%`).join(', ');
  if (slots.coverage + 1e-4 < need) {
    report.findings.push({kind: 'material-slots', severity: 'fail', message: `material slot coverage ${(slots.coverage * 100).toFixed(1)}% < ${base === undefined ? 'required 100% (new export)' : `baseline ${(base * 100).toFixed(1)}%`}; untagged: ${missing}`});
    report.pass = false;
  } else if (slots.coverage < SLOT_COVERAGE_GATE) {
    report.findings.push({kind: 'material-slots', severity: 'warn', message: `material slot coverage ${(slots.coverage * 100).toFixed(1)}% (baselined); untagged: ${missing}`});
  }
}

const BASELINE = path.join(ROOT, 'scripts/landmarks/geometry-audit-baseline.json');
type Baseline = {generated: string; note: string; reasons?: Record<string, string>; models: Record<string, Record<string, number>>};
function readBaseline(): Baseline | undefined {
  try { return JSON.parse(fs.readFileSync(BASELINE, 'utf8')); } catch { return undefined; }
}

/** Models whose window sheets stand on the 4.5 / 9 / 13.5 cm z-fight layers (2026-10-13 frame-class fix): assemblies join at 10 cm and float beyond 10 cm. Other models keep the 3 cm tolerances (a wider join merges neighbouring windows and moves their overhang counts). */
export const LAYERED_SHEET_IDS = new Set(['vriesseveem-9', 'hva-wibautstraat-3', 'kohnstammhuis', 'hva-rhijnspoorplein-2', 'conservatorium', 'de-bazel', 'madame-tussauds', 'silodam', 'amstel-hotel', 'voc-kade-600', 'allard-pierson', 'haarlemmerweg-333', 'haparandaweg-65', 'haparandaweg-870-900', 'haparandaweg-650-706', 'haparandaweg-708-744', 'haparandaweg-788-868', 'haparandaweg-746-786', 'haparandaweg-902-950', 'haparandaweg-952-1002', 'roeterseiland-rec-a', 'tropenmuseum', 'magna-plaza']);
async function auditGeometry(id: string, file: string): Promise<GeometryAuditReport> {
  const specFile = path.join(ROOT, 'scripts/landmarks', `${id}-elevations.json`);
  const spec = fs.existsSync(specFile) ? (JSON.parse(fs.readFileSync(specFile, 'utf8')) as ElevationsFile) : undefined;
  return geometryAudit(await loadMaterialSoup(file), {facades: spec?.facades, th: LAYERED_SHEET_IDS.has(id) ? {floatTol: 0.10, joinTol: 0.10} : undefined});
}

/**
 * Triangles per m2 of bounding-box wall below which a non-tiny model warns as flat. 0.5 until 2026-12-17, when it had
 * caught 1 of the 26 low-poly Antigravity landmarks (median 1.1/m2; the Claude-lane median is 3.4).
 */
export const FLAT_DENSITY_WARN = 1.5;
/**
 * New exports fail on an undeclared blank wall over NEW_EXPORT_BLANK_WALL_FAIL_M2 (lane low-poly upgrade, 2026-12-17: 11
 * of the 26 low-poly models had 200-460 m2 of blank wall, and blank walls only failed from 600 m2). A model whose GLB was
 * first committed before NEW_EXPORT_BLANK_WALL_SINCE keeps the warning; a real party wall is declared in
 * `<id>-spec.json` partyWallBearings and never reaches this.
 */
export const NEW_EXPORT_BLANK_WALL_FAIL_M2 = 100;
export const NEW_EXPORT_BLANK_WALL_SINCE = '2026-12-18';
/** Promote blank-wall warnings over the new-export bound to fails; `firstExported` undefined means not committed yet (new). */
export function failNewExportBlankWalls(report: Pick<QualityReport, 'findings' | 'pass'>, firstExported: string | undefined): number {
  if (firstExported !== undefined && firstExported.slice(0, 10) < NEW_EXPORT_BLANK_WALL_SINCE) return 0;
  let n = 0;
  for (const f of report.findings) {
    if (f.kind !== 'blank-wall' || f.severity !== 'warn') continue;
    const m = f.message.match(/: (\d+(?:\.\d+)?) m2 \(/);
    if (!m || Number(m[1]) <= NEW_EXPORT_BLANK_WALL_FAIL_M2) continue;
    f.severity = 'fail';
    f.message += ` [new export: over ${NEW_EXPORT_BLANK_WALL_FAIL_M2} m2 fails; declare a party wall or model its openings]`;
    n++;
  }
  if (n) report.pass = false;
  return n;
}

/** Warn (never fail) when a non-tiny building has very low triangle density or sticker-only glazing (<1.5% trim). */
export function flatnessWarning(report: Pick<QualityReport, 'triangles' | 'bounds'>, slots?: SlotCoverage): string | undefined {
  const {min, max} = report.bounds;
  const wallBoxArea = 2 * ((max[0] - min[0]) + (max[2] - min[2])) * (max[1] - min[1]);
  if (!(wallBoxArea >= 80)) return undefined;
  const reasons: string[] = [];
  const triDensity = report.triangles / wallBoxArea;
  if (triDensity < FLAT_DENSITY_WARN) reasons.push(`low triangle density (${triDensity.toFixed(2)} tris/m2 across ${Math.round(wallBoxArea)} m2 bbox walls)`);
  if (slots?.materials.length) {
    const glassShare = slots.materials.filter(m => m.slot === 'glass' || /glass|window|pane/i.test(m.name)).reduce((s, m) => s + m.share, 0);
    const frameShare = slots.materials.filter(m => ['frame', 'white', 'stone'].includes(m.slot ?? '') || /frame|white|trim|mullion|sill|stone/i.test(m.name)).reduce((s, m) => s + m.share, 0);
    if (glassShare > 0.02 && frameShare < 0.015) reasons.push(`sticker-style glazing (${(glassShare * 100).toFixed(1)}% glass, ${(frameShare * 100).toFixed(1)}% frame/trim)`);
  }
  return reasons.length ? reasons.join('; ') : undefined;
}

/** Geometry findings join the report; within the baseline they stay warnings, growth past it fails the model. */
function mergeGeometry(report: QualityReport, g: GeometryAuditReport, base: Record<string, number> | undefined): string[] {
  const grown = regressions(g.counts, base);
  for (const f of g.findings) report.findings.push({kind: f.kind, severity: f.severity === 'fail' && grown.length ? 'fail' : 'warn', message: f.message + (f.severity === 'fail' && !grown.length ? ' [baselined]' : '')});
  if (grown.length) {
    report.findings.push({kind: 'geometry-regression', severity: 'fail', message: `geometry audit grew past scripts/landmarks/geometry-audit-baseline.json: ${grown.join('; ')}`});
    report.pass = false;
  }
  report.score += g.score / 10;
  return grown;
}

/** Strip triangle lists from the JSON report (they are only needed for the evidence shots). */
function slim(g: GeometryAuditReport) {
  return {...g, normals: {...g.normals, inwardTriangles: g.normals.inwardTriangles.length}, openings: {...g.openings, issues: g.openings.issues.slice(0, 40).map(({triangles, ...i}) => ({...i, triangles: triangles.length}))},
    withinWalls: {...g.withinWalls, outside: g.withinWalls.outside.slice(0, 40).map(({triangles, ...o}) => ({...o, triangles: triangles.length})), failing: g.withinWalls.failing.length},
    zfight: {...g.zfight, patches: g.zfight.patches.slice(0, 40).map(({trisA, trisB, samples, ...p}) => ({...p, triangles: trisA.length + trisB.length}))},
    rhythm: g.rhythm.map(f => ({...f, mismatched: f.mismatched.slice(0, 20)}))};
}

/** What the summary tables read, kept in memory after a row's JSON is written: the same report with every triangle list emptied (failing parts keep their count). */
function summaryView(g: GeometryAuditReport): GeometryAuditReport {
  return {...g, normals: {...g.normals, inwardTriangles: []}, openings: {...g.openings, issues: []},
    withinWalls: {...g.withinWalls, outside: [], failing: g.withinWalls.failing.map(o => ({...o, triangles: []}))},
    zfight: {...g.zfight, patches: []}};
}

/**
 * `--name=value` or `--name value`. `--id foo` (a space, not `=`) used to read as no --id at all and audited every model
 * (2026-11-15, pools lane): the spaced form is now taken too, and a valued option given without a value throws.
 */
export function argValue(argv: readonly string[], name: string): string | undefined {
  const eq = argv.find(x => x.startsWith(`--${name}=`));
  if (eq) return eq.slice(name.length + 3);
  const i = argv.indexOf(`--${name}`);
  if (i < 0) return undefined;
  const next = argv[i + 1];
  if (next === undefined || next.startsWith('--')) throw new Error(`--${name} needs a value (--${name}=<value> or --${name} <value>)`);
  return next;
}
/** Options that take a value: `--id` alone (no value) must not fall through to an every-model run. */
export const VALUED_OPTIONS = ['file', 'set', 'id', 'limit', 'out', 'top', 'write-baseline-keys'] as const;
function arg(name: string): string | undefined { return argValue(process.argv, name); }
const flag = (name: string) => process.argv.includes(`--${name}`);
/** Ids asked for with --id that have no GLB: an error, never a silent smaller (or empty, or whole-set) run. */
export function missingIds(asked: readonly string[], found: readonly {id: string}[]): string[] {
  const have = new Set(found.map(t => t.id));
  return asked.filter(id => !have.has(id));
}

export function listTargets(): {id: string; file: string; status?: string}[] {
  const file = arg('file');
  if (file) return [{id: path.basename(file, '.glb'), file: path.resolve(file)}];
  const set = arg('set') ?? 'landmarks';
  const idArg = arg('id');
  // --set=kit: the installed kit houses (recipe-large-*.glb) and block-face chunks (chunks/*.glb), geometry-audited (openingsWithinWalls).
  if (set === 'kit') {
    const dir = path.join(MODELS, 'ordinary-buildings'), chunks = path.join(dir, 'chunks');
    let files = [...fs.readdirSync(dir).filter(f => f.startsWith('recipe-large-') && f.endsWith('.glb')).map(f => path.join(dir, f)),
      ...(fs.existsSync(chunks) ? fs.readdirSync(chunks).filter(f => f.endsWith('.glb')).map(f => path.join(chunks, f)) : [])].sort();
    if (idArg) files = files.filter(f => idArg.split(',').includes(path.basename(f, '.glb')));
    return files.map(f => ({id: path.basename(f, '.glb'), file: f}));
  }
  if (set === 'ordinary') {
    const dir = path.join(MODELS, 'ordinary-buildings');
    let files = fs.readdirSync(dir).filter(f => f.endsWith('.glb')).sort();
    if (idArg) files = files.filter(f => idArg.split(',').includes(f.replace('.glb', '')));
    const stride = Math.max(1, Math.floor(files.length / Number(arg('limit') ?? files.length)));
    return files.filter((_, i) => i % stride === 0).map(f => ({id: f.replace('.glb', ''), file: path.join(dir, f)}));
  }
  const catalogue = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/canalRecall/landmarks/manualCatalogue.json'), 'utf8')) as {id: string; modelUrl: string; status?: string}[];
  const statusById = new Map(catalogue.map(c => [c.id, c.status]));
  const sig = JSON.parse(fs.readFileSync(path.join(MODELS, 'signature-landmarks.json'), 'utf8')).models as Record<string, {modelUrl: string}>;
  const all = new Map<string, string>();
  for (const [id, m] of Object.entries(sig)) all.set(id, m.modelUrl);
  for (const c of catalogue) all.set(c.id, c.modelUrl);
  let ids = [...all.keys()];
  if (idArg) ids = idArg.split(',');
  return ids
    .map(id => ({id, file: path.join(MODELS, (all.get(id) ?? `./models/${id}.glb`).replace(/^\.\/models\//, '')), status: statusById.get(id)}))
    .filter(t => fs.existsSync(t.file));
}

function md(rows: Row[], th: Thresholds): string {
  const sorted = [...rows].sort((a, b) => b.report.score - a.report.score);
  const kinds = new Map<string, {fail: number; warn: number}>();
  for (const r of rows) for (const f of r.report.findings) {
    const k = kinds.get(f.kind) ?? {fail: 0, warn: 0};
    k[f.severity]++;
    kinds.set(f.kind, k);
  }
  const failing = sorted.filter(r => !r.report.pass);
  const lines = [
    '# GLB quality audit', '',
    `${rows.length} models audited, ${failing.length} fail, ${rows.length - failing.length} pass.`, '',
    '## Counts by problem', '', '| problem | models failing | models warning |', '|---|---|---|',
    ...[...kinds.entries()].sort().map(([k, v]) => `| ${k} | ${v.fail} | ${v.warn} |`), '',
    '## Thresholds', '', '```json', JSON.stringify(th, null, 1), '```', '',
    '## Ranked (worst first)', '', '| # | id | score | tris | status | problems |', '|---|---|---|---|---|---|',
    ...sorted.filter(r => r.report.score > 0 || !r.report.pass).map((r, i) =>
      `| ${i + 1} | ${r.id} | ${r.report.score.toFixed(1)} | ${r.report.triangles} | ${r.status ?? ''} | ${r.report.findings.map(f => `${f.severity === 'fail' ? 'FAIL' : 'warn'} ${f.kind}: ${f.message}`).join('<br>')} |`),
  ];
  return lines.join('\n') + '\n';
}

function geometryMd(rows: Row[]): string {
  const g = rows.filter(r => r.geometry);
  if (!g.length) return '';
  const sum = (k: string) => g.filter(r => (r.geometry!.counts[k] ?? 0) > 0).length;
  const z = g.filter(r => r.geometry!.zfight.area >= 0.25);
  const lines = ['', '## Landmark geometry audit', '',
    `${g.length} models. Detached openings: ${sum('opening-floating')} models with floating parts (${sum('opening-floating-fail')} beyond ${'10 cm'}), ${sum('opening-overhang')} with parts hanging past a wall edge, ${sum('opening-buried')} with parts sunk behind the wall surface. Visible coplanar z-fighting >= 0.25 m2: ${z.length} models. Window-rhythm warnings: ${sum('window-mismatch') + sum('window-missing')} models.`, '',
    '| # | id | geo score | floating (fail) | overhang (fail) | buried | outside m2 (parts) | z-fight m2 | near m2 | hidden m2 | off-size | missing | worst |', '|---|---|---|---|---|---|---|---|---|---|---|---|---|',
    ...[...g].sort((a, b) => b.geometry!.score - a.geometry!.score).filter(r => r.geometry!.score > 0).map((r, i) => {
      const x = r.geometry!, c = x.counts, w = x.findings.find(f => f.severity === 'fail') ?? x.findings[0];
      return `| ${i + 1} | ${r.id} | ${x.score.toFixed(0)} | ${c['opening-floating']} (${c['opening-floating-fail']}) | ${c['opening-overhang']} (${c['opening-overhang-fail']}) | ${c['opening-buried']} | ${c['opening-outside-m2']} (${c['opening-outside-parts']}) | ${c['zfight-m2']} | ${c['zfight-near-m2']} | ${x.zfight.hiddenArea} | ${c['window-mismatch']} | ${c['window-missing']} | ${w ? `${w.kind}: ${w.message}` : ''} |`;
    })];
  return lines.join('\n') + withinWallsMd(rows) + '\n';
}

/** Openings past their walls (openingsWithinWalls): every model with a failing part, worst first, with its worst part. */
function withinWallsMd(rows: Row[]): string {
  const g = rows.filter(r => r.geometry?.withinWalls.failing.length);
  if (!g.length) return '\n\nNo opening part reaches past its wall or through a roof plane (openingsWithinWalls, tol 0.05 m, fail > 0.02 m2).\n';
  return ['', '', `### Openings past their walls (${g.length} models)`, '', '| # | id | status | outside m2 | parts failing / judged | hostless | worst part |', '|---|---|---|---|---|---|---|',
    ...[...g].sort((a, b) => b.geometry!.withinWalls.outsideM2 - a.geometry!.withinWalls.outsideM2).map((r, i) => {
      const w = r.geometry!.withinWalls, p = w.failing[0];
      return `| ${i + 1} | ${r.id} | ${r.status ?? ''} | ${w.outsideM2} | ${w.failing.length} / ${w.judged} | ${w.hostless} | ${p.outsideM2} m2 ${p.materials.join('+')} at (${p.centre.map(v => v.toFixed(1)).join(', ')}) bearing ${Math.round(p.wallBearing)}${p.roofM2 ? `, ${p.roofM2} m2 through a roof` : ''}${p.piercesRoof ? ', pierces a roof' : ''} |`;
    })].join('\n');
}

function normalsMd(rows: Row[]): string {
  const g = rows.filter(r => r.geometry?.normals);
  if (!g.length) return '';
  const bad = g.filter(r => r.geometry!.normals.inwardShare >= NORMAL_WARN || r.geometry!.normals.badNormalShare >= NORMAL_WARN);
  return ['', '## Inward-facing normals', '',
    `${g.length} models, ${bad.length} at or above ${NORMAL_WARN * 100}%. Inward = share of triangle area in closed shells whose face normal points into the solid (ray parity); open = share of area in shells parity cannot judge; bad vertex normals = vertex normal more than 90 degrees from its face normal.`, '',
    '| # | id | inward | open shells | bad vertex normals | worst materials |', '|---|---|---|---|---|---|',
    ...[...g].sort((a, b) => b.geometry!.normals.inwardShare - a.geometry!.normals.inwardShare).filter(r => r.geometry!.normals.inwardShare >= NORMAL_WARN || r.geometry!.normals.badNormalShare >= NORMAL_WARN).map((r, i) => {
      const n = r.geometry!.normals;
      return `| ${i + 1} | ${r.id} | ${(n.inwardShare * 100).toFixed(1)}% | ${(n.openShare * 100).toFixed(0)}% | ${(n.badNormalShare * 100).toFixed(1)}% | ${n.materials.filter(m => m.inwardShare >= NORMAL_WARN || m.badNormalShare >= NORMAL_WARN).sort((a, b) => b.inwardArea - a.inwardArea).slice(0, 3).map(m => `${m.name} ${(m.inwardShare * 100).toFixed(0)}% of ${m.area.toFixed(0)} m2`).join(', ')} |`;
    })].join('\n') + '\n';
}

function slotsMd(rows: Row[]): string {
  const s = rows.filter(r => r.slots);
  if (!s.length) return '';
  const mean = s.reduce((a, r) => a + r.slots!.coverage, 0) / s.length;
  const full = s.filter(r => r.slots!.coverage >= SLOT_COVERAGE_GATE).length;
  return ['', '## Material slot coverage', '',
    `${s.length} models, mean ${(mean * 100).toFixed(1)}%, ${full} at 100%. Coverage = share of lit surface area whose material carries materialSlot + tint (unlit decals exempt).`, '',
    '| id | coverage | inferred share | untagged (largest) |', '|---|---|---|---|',
    ...[...s].sort((a, b) => a.slots!.coverage - b.slots!.coverage).map(r => `| ${r.id} | ${(r.slots!.coverage * 100).toFixed(1)}% | ${r.slots!.slottedArea ? (r.slots!.inferredArea / r.slots!.slottedArea * 100).toFixed(0) + '%' : '-'} | ${r.slots!.materials.filter(m => !m.slot && !m.exempt).slice(0, 4).map(m => `${m.name} ${(m.share * 100).toFixed(1)}%`).join(', ')} |`),
  ].join('\n') + '\n';
}

async function main(): Promise<void> {
  for (const k of VALUED_OPTIONS) arg(k); // throws on a valued option given without a value
  const targets = listTargets();
  const asked = arg('id')?.split(',').filter(Boolean) ?? [];
  const missing = missingIds(asked, targets);
  if (missing.length) { console.error(`No GLB for --id ${missing.join(', ')}`); process.exit(2); }
  if (!targets.length) { console.error('No matching models'); process.exit(2); }
  const th = {...DEFAULT_THRESHOLDS};
  const rows: Row[] = [];
  const baseline = readBaseline();
  const slotBaseline = readSlotBaseline();
  // Multi-model runs and --write both leave output: index.json, models/<id>.json per row (written as each finishes), summary.md.
  const writeOut = targets.length > 1 || flag('write');
  const out = path.resolve(ROOT, arg('out') ?? 'artifacts/glb-audit');
  const tag = arg('set') === 'ordinary' ? 'ordinary-' : '';
  // --geometry-shots reads the evidence triangles after the loop, so those rows keep their full geometry.
  const keepGeometry = flag('geometry-shots');
  const index: {id: string; pass: boolean; failedGates: string[]; regressions: string[]; file: string}[] = [];
  if (writeOut) fs.mkdirSync(path.join(out, `${tag}models`), {recursive: true});
  for (const t of targets) {
    const t0 = Date.now();
    let report: QualityReport;
    try {
      // --only-geometry: skip the shell checks (fast baseline / ranking runs of the geometry audit alone).
      report = flag('only-geometry') ? analyseSoup({positions: new Float32Array(0), indices: new Uint32Array(0)}) : await auditFile(t.file, modelThresholds(t.id, t.file));
      if (flag('only-geometry')) { report.findings = []; report.pass = true; }
    } catch (e) {
      report = analyseSoup({positions: new Float32Array(0), indices: new Uint32Array(0)});
      report.findings.push({kind: 'unreadable', severity: 'fail', message: String(e)});
    }
    let geometry: GeometryAuditReport | undefined;
    let regressed: string[] = [];
    if (!flag('no-geometry') && arg('set') !== 'ordinary') {
      try {
        geometry = await auditGeometry(t.id, t.file);
        regressed = mergeGeometry(report, geometry, flag('write-baseline') ? geometry.counts : baseline?.models[t.id]);
      } catch (e) { report.findings.push({kind: 'geometry-audit-error', severity: 'warn', message: String(e).slice(0, 200)}); }
    }
    let slots: SlotCoverage | undefined;
    if (!flag('no-slots')) {
      try {
        slots = materialSlotCoverage(await loadMaterialSoup(t.file));
        mergeSlots(report, slots, flag('write-slot-baseline') ? slots.coverage : slotBaseline?.models[t.id]);
      } catch (e) { report.findings.push({kind: 'material-slots-error', severity: 'warn', message: String(e).slice(0, 200)}); }
    }
    if (arg('set') !== 'ordinary' && arg('set') !== 'kit' && !arg('file')) {
      try { failNewExportBlankWalls(report, firstExportDates().get(t.id)); }
      catch (e) { report.findings.push({kind: 'new-export-blank-wall-error', severity: 'warn', message: String(e).slice(0, 200)}); }
    }
    const flatMsg = flatnessWarning(report, slots);
    if (flatMsg) report.findings.push({kind: 'flat-facade', severity: 'warn', message: flatMsg});
    // Signature inventory (landmark-inventory-gate.ts): fails only for a landmark that requires one; rows print under the gates.
    let inventoryLines: string[] = [];
    if (arg('set') !== 'ordinary' && arg('set') !== 'kit' && !flag('no-inventory') && !arg('file')) {
      try {
        const g = inventoryGate(t.id);
        if (!g.pass) report.findings.push({kind: 'signature-inventory', severity: 'fail', message: g.issues.filter(i => i.severity === 'error' || g.required).slice(0, 3).map(i => `${i.path} ${i.message}`.trim()).join('; ')});
        if (g.exists || g.required) inventoryLines = describeGate(g);
        if (!g.pass) report.pass = false;
      } catch (e) { report.findings.push({kind: 'signature-inventory-error', severity: 'warn', message: String(e).slice(0, 200)}); }
    }
    const row: Row = {id: t.id, file: path.relative(ROOT, t.file), status: t.status, report, ms: Date.now() - t0, geometry, slots};
    rows.push(row);
    if (writeOut) {
      // Per-model file now, while the full geometry is in hand; the row keeps only what the summary reads, so the heap stays bounded.
      const rel = `${tag}models/${t.id}.json`;
      fs.writeFileSync(path.join(out, rel), JSON.stringify({...row, geometry: row.geometry && slim(row.geometry)}, null, 1) + '\n');
      index.push({id: t.id, pass: report.pass, failedGates: [...new Set(report.findings.filter(f => f.severity === 'fail').map(f => f.kind))], regressions: regressed, file: rel});
      if (!keepGeometry && row.geometry) row.geometry = summaryView(row.geometry);
    }
    if (!flag('quiet') || targets.length === 1) {
      console.log(`${report.pass ? 'PASS' : 'FAIL'} ${t.id} (${report.triangles} tris, score ${report.score.toFixed(1)}${slots ? `, slots ${(slots.coverage * 100).toFixed(1)}%` : ''}, ${Date.now() - t0} ms)`);
      for (const f of report.findings) console.log(`   ${f.severity === 'fail' ? 'FAIL' : 'warn'} ${f.kind}: ${f.message}`);
      if (targets.length === 1) for (const line of inventoryLines) console.log(`   ${line}`);
    }
  }
  if (writeOut) {
    fs.writeFileSync(path.join(out, `${tag}index.json`), JSON.stringify({thresholds: th, models: index}, null, 1) + '\n');
    fs.writeFileSync(path.join(out, `${tag}summary.md`), md(rows, th) + geometryMd(rows) + normalsMd(rows) + slotsMd(rows));
    if (flag('write-slot-baseline')) {
      const models: Record<string, number> = {...(slotBaseline?.models ?? {})};
      for (const r of rows) if (r.slots) models[r.id] = +r.slots.coverage.toFixed(4);
      const sorted = Object.fromEntries(Object.entries(models).sort(([a], [b]) => a.localeCompare(b)));
      fs.writeFileSync(SLOT_BASELINE, JSON.stringify({generated: new Date().toISOString().slice(0, 10), note: slotBaseline?.note ?? 'Material slot coverage per legacy model (glbQuality.ts materialSlotCoverage). A model listed here fails audit:glb only when its coverage drops below this value; models not listed must reach 100 %. Lower a value never; raise it when a model gains slots (infer-material-slots.ts --write, builder edits).', models: sorted}, null, 1) + '\n');
      console.log(`Wrote ${path.relative(ROOT, SLOT_BASELINE)} (${Object.keys(sorted).length} models)`);
    }
    // --write-baseline-keys=k1,k2: record only those counts (a new gate's keys for the recorded models) and leave the rest of each entry alone.
    if (flag('write-baseline') || arg('write-baseline-keys')) {
      const models: Baseline['models'] = {...(baseline?.models ?? {})};
      const keys = arg('write-baseline-keys')?.split(',').filter(Boolean);
      // Only recorded models take the keys: a model without an entry stays a new export, gated at zero.
      for (const r of rows) if (r.geometry && (!keys || models[r.id])) models[r.id] = keys ? {...models[r.id], ...Object.fromEntries(keys.map(k => [k, r.geometry!.counts[k] ?? 0]))} : r.geometry.counts;
      const sorted = Object.fromEntries(Object.entries(models).sort(([a], [b]) => a.localeCompare(b)));
      fs.writeFileSync(BASELINE, JSON.stringify({generated: new Date().toISOString().slice(0, 10), note: baseline?.note ?? '', ...(baseline?.reasons ? {reasons: baseline.reasons} : {}), models: sorted}, null, 1) + '\n');
      console.log(`Wrote ${path.relative(ROOT, BASELINE)} (${Object.keys(sorted).length} models)`);
    }
    if (flag('geometry-shots')) {
      const {geometryShots} = await import('./landmarks/geometry-audit-evidence');
      await geometryShots(rows.filter(r => r.geometry).map(r => ({id: r.id, file: path.join(ROOT, r.file), geometry: r.geometry!})), path.join(out, 'geometry'), Number(arg('top') ?? 15));
    }
    console.log(`Wrote ${path.relative(ROOT, out)}/${tag}index.json, ${tag}models/ (${index.length} files) and ${tag}summary.md`);
    if (flag('shots')) {
      const shotsModule = './audit-glb-quality-shots.mjs'; // untyped helper; keep the import dynamic
      const {renderContact} = await import(shotsModule);
      const top = [...rows].sort((a, b) => b.report.score - a.report.score).slice(0, Number(arg('top') ?? 15));
      await renderContact(top.map(r => ({id: r.id, file: path.join(ROOT, r.file), report: r.report})), path.join(out, `${tag}top`), ROOT);
    }
  }
  const failed = rows.filter(r => !r.report.pass).length;
  if (targets.length === 1) process.exit(failed ? 1 : 0);
  console.log(`${rows.length - failed} pass, ${failed} fail`);
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('audit-glb-quality.ts')) await main();
