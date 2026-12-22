/**
 * Block-face compile: intent.json + pand facts → one chunk GLB, gates, interference report.
 *
 *   node --import tsx scripts/block-face/compile.ts --face=bilder-081118-155417 [--install] [--roof=recipe|survey]
 *
 * Writes staging/block-face/<face>/{chunk.glb,report.json,manifest-entry.json} and runs the GLB audit
 * (scripts/audit-glb-quality.ts --file). --install (only when every gate and interference check passes,
 * or with --force-install) copies the GLB to public/canal-drive/models/ordinary-buildings/chunks/ and
 * upserts the entry into public/canal-drive/ordinary-buildings-data/chunks.json, replacing any chunk
 * that covers the same pands (e.g. the post-hoc chunk-bilder-081118-x7).
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import {existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {buildChunkManifest} from '../../src/canalRecall/streetChunks/manifest.ts';
import {installEntry} from './lean/install-entries.ts';
import type {WallWindowsFile} from '../landmarks/wall-windows.ts';
import {findContacts} from '../../src/canalRecall/streetChunks/party.ts';
import {ringToFrame} from '../../src/canalRecall/buildingRecipe/instances.ts';
import {compileBlockFace, decodePands} from '../../src/canalRecall/blockFace/compile.ts';
import {classifyPartyLoops, openEdges} from '../../src/canalRecall/blockFace/partyLoops.ts';
import {validateBlockFace} from '../../src/canalRecall/blockFace/intent.ts';
import {fileTypeLoader} from '../../src/canalRecall/blockFace/typeLibrary.ts';
import type {BuildingFacts} from '../../src/canalRecall/buildingRecipe/facts.ts';
import {sharedTerrain} from '../lib/terrainField.ts';
import {FACES, STAGING} from './intake.ts';
import {photoReadings} from './gable-from-photo.ts';
import {loadSoup} from '../audit-glb-quality.ts';
import {analyseSoup, DEFAULT_THRESHOLDS} from '../../src/canalRecall/landmarks/glbQuality.ts';
import {compressGlb, describeInstalledGlb} from '../../src/canalRecall/glb/compressGlb.ts';
import type {KitRetailInput} from '../../src/canalRecall/kitRetail/kitRetail.ts';
import {chunkRetailBaySidecar} from '../../src/canalRecall/blockFace/retailBays.ts';
import type {RetailBaySidecar} from '../../src/canalRecall/retailBays/types.ts';

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const MODELS = 'public/canal-drive/models/ordinary-buildings/chunks';

export async function compileFace(faceId: string, extra: {kitRetail?: KitRetailInput; outDir?: string; /** An intent other than faces/<face>/intent.json (the lean pipeline's candidate). */ intent?: unknown} = {}) {
  const t0 = performance.now();
  const dir = path.join(FACES, faceId), discovery = JSON.parse(await fs.readFile(path.join(dir, 'discovery.json'), 'utf8'));
  const face = validateBlockFace(extra.intent !== undefined ? JSON.parse(JSON.stringify(extra.intent)) : JSON.parse(await fs.readFile(path.join(dir, 'intent.json'), 'utf8')), discovery.members, fileTypeLoader());
  const facts = new Map<string, BuildingFacts>();
  for (const h of face.houses) facts.set(h.pandId, JSON.parse(await fs.readFile(path.join(dir, 'pands', h.pandId, 'facts.json'), 'utf8')));
  const name = `face-${faceId}`;
  // Photo-measured eaves are strip rows: the strip's own scale converts them (strip.json, written by intake).
  let strip: {heightPx: number; pixelsPerMetre: number; groundNAP: number} | undefined;
  if (face.continuity.measuredEaves?.length || face.continuity.crownFromPhoto?.length) { const s = JSON.parse(await fs.readFile(path.join(dir, 'strip.json'), 'utf8')); strip = {heightPx: s.height, pixelsPerMetre: s.pixelsPerMetre, groundNAP: s.groundNAP}; }
  // Crowns read off the strip (continuity.crownFromPhoto): only loaded when asked for, so other faces compile unchanged.
  const photoGables = face.continuity.crownFromPhoto?.length ? await photoReadings(faceId) : undefined;
  const roofArg = arg('roof') as 'recipe' | 'survey' | undefined;
  if (roofArg && !['recipe', 'survey'].includes(roofArg)) throw Error('--roof=recipe|survey');
  // Openings read off street photos on the walls the face leaves plain (photoOpenings.ts).
  const wallFile = path.join(dir, 'wall-windows.json'), wallWindows = existsSync(wallFile) ? (JSON.parse(await fs.readFile(wallFile, 'utf8')) as WallWindowsFile).walls : undefined;
  const result = await compileBlockFace(face, facts, name, {...(wallWindows ? {wallWindows} : {}), inferRears: !process.argv.includes('--no-rears'), strip, photoGables, roofSource: roofArg, terrainAt: sharedTerrain(), ...(extra.kitRetail ? {kitRetail: extra.kitRetail} : {})});
  if (result.recipeRoofs) for (const r of result.recipeRoofs) console.log(`  ${r.bands ? 'front' : 'recipe'} roof ${r.pandId.slice(-6)}: ${r.form} eaves ${r.eavesM} -> ridge ${r.ridgeM} m (3DBAG p95 ${r.capM}, max ${r.surveyMaxM}${r.crownTopM !== undefined ? `; crown line ${r.crownTopM}` : ''}); main depth ${r.mainDepthM}/${r.plotDepthM} m; wings ${r.wings.map(w => `${w.areaM2} m2 @${w.heightM}`).join(' ') || 'none'}; surfaces ${r.surfacesBefore} -> ${r.surfacesAfter}${r.bands ? ' | bands ' + r.bands.map(b => `${b.id} ${b.form} ${b.eavesM}->${b.ridgeM}${b.pitchDeg !== undefined ? ` @${b.pitchDeg}°` : ''}${b.sideEavesM !== undefined ? ` sides ${b.sideEavesM}` : ''}`).join(', ') : ''}${r.notes.length ? ' | ' + r.notes.join('; ') : ''}`);
  if (result.rowClamps) for (const c of result.rowClamps) console.log(`  row clamp ${c.pandId.slice(-6)} (${c.row}): ${c.note}`);
  if (result.photoCrowns) console.log(`  crowns from photo: ${result.photoCrowns.patches.map(p => `${p.pandId.slice(-6)}/${p.frontId} ${JSON.stringify(p.set)}`).join('; ') || 'none'}${result.photoCrowns.kept.length ? ` | kept authored: ${result.photoCrowns.kept.map(k => `${k.pand.slice(-6)}/${k.front} (${k.why})`).join('; ')}` : ''}`);
  const out = extra.outDir ?? path.join(STAGING, faceId);
  await fs.mkdir(out, {recursive: true});
  const glbPath = path.join(out, 'chunk.glb');
  await fs.writeFile(glbPath, result.chunk.glb);
  // The shared GLB audit, on what ships.
  let audit: any;
  try { audit = {exit: 0, out: execFileSync('npx', ['tsx', 'scripts/audit-glb-quality.ts', `--file=${glbPath}`], {encoding: 'utf8'}).trim().split('\n').slice(-12)}; }
  catch (e: any) { audit = {exit: e.status, out: String(e.stdout ?? '').trim().split('\n').slice(-12)}; }
  // The audit's hole check does not know party walls: trimming leaves the outline of each covered party wall as an
  // open loop ON the party plane. Classify loops: on a party line (within 6 cm, flat in x) = covered by the neighbour.
  const holes: any = (analyseSoup(await loadSoup(glbPath), DEFAULT_THRESHOLDS as any) as any).holes;
  const frame = {midRD: result.chunk.frame.midRD, uRD: result.chunk.frame.uRD, nRD: result.chunk.frame.nRD};
  const contacts = findContacts(face.houses.map(h => facts.get(h.pandId)!.surveyFootprintPolygonsRD.map(poly => ringToFrame(poly[0], frame) as [number, number][])), 0.05);
  // A loop lies on a party wall when both plan corners of its box are within 8 cm of one shared footprint edge.
  const onContact = (x: number, z: number) => contacts.some(c => { const s = (x - c.ox) * c.dx + (z - c.oz) * c.dz, d = Math.abs((x - c.ox) * -c.dz + (z - c.oz) * c.dx); return d <= 0.08 && s >= c.s0 - 0.1 && s <= c.s1 + 0.1; });
  const onParty = (d: any) => contacts.some(c => [[d.min[0], d.min[2]], [d.max[0], d.max[2]], [d.min[0], d.max[2]], [d.max[0], d.min[2]]].filter(([x, z]) => onContact(x, z)).length >= 2);
  // Loops past the end of a shared edge (neighbours of different depth) are classified by their open edges: all on a
  // party plane = trimming artefact (blockFace/partyLoops.ts).
  const byEdges = classifyPartyLoops(holes.details, openEdges(await decodePands(result.chunk.glb, face.houses.length)), contacts);
  const other = holes.details.filter((d: any, k: number) => !onParty(d) && !byEdges[k].party);
  audit.holes = {loops: holes.loops, onPartyPlanes: holes.details.length - other.length, beyondSharedEdge: byEdges.filter((d, k) => d.party && !onParty(holes.details[k])).map(d => ({perimeter: +d.perimeter.toFixed(2), onPartyM: d.onPartyM, offPartyM: d.offPartyM})), elsewhere: other.length, largestElsewhereM: other.length ? Math.max(...other.map((d: any) => d.perimeter)) : 0,
    verdict: other.some((d: any) => d.perimeter > DEFAULT_THRESHOLDS.maxHoleLoopPerimeter) ? 'fail' : 'pass (all large loops are trimmed party walls covered by the neighbour)'};
  audit.passWithPartyExemption = audit.exit === 0 || (audit.holes.verdict.startsWith('pass') && audit.out.filter((l: string) => /^\s+FAIL [\w-]+:/.test(l) && !/FAIL holes:/.test(l)).length === 0);
  const entry = buildChunkManifest([result.chunk], n => `./models/ordinary-buildings/chunks/chunk-${n}.glb`).chunks[0];
  const r = result.chunk.report;
  const report = {face: faceId, name, passed: result.passed && audit.passWithPartyExemption, seconds: +((performance.now() - t0) / 1000).toFixed(1),
    ...(result.photoCrowns ? {photoCrowns: result.photoCrowns} : {}), ...(result.kitRetail ? {kitRetail: result.kitRetail} : {}), ...(result.shopRooms ? {shopRooms: result.shopRooms} : {}), ...(result.recipeRoofs ? {recipeRoofs: result.recipeRoofs} : {}), ...(result.rowClamps ? {rowClamps: result.rowClamps} : {}),
    triangles: r.triangles, primitives: r.primitives, bytes: r.bytes, gzipBytes: r.gzipBytes,
    ground: {sharedNapM: result.ground.sharedNapM, shiftsM: result.ground.shiftsM, eavesBefore: result.ground.eavesBefore, eavesAfter: result.ground.eavesAfter, groups: result.ground.groups},
    instancing: result.instancing, slitsClosed: result.slitsClosed, frontSnaps: result.frontSnaps, rears: result.rears, ...(result.returns ? {returns: result.returns} : {}), ...(result.photoOpenings ? {photoOpenings: result.photoOpenings} : {}), perPand: result.perPand, gates: result.gates, interference: result.interference, partyWalls: r.partyWalls, joints: r.joints, warnings: r.warnings, audit,
    order: result.chunk.order, frame: result.chunk.frame, pands: result.chunk.pands.map(p => ({pandId: p.pandId, recipeId: p.recipeId, frontage: p.frontage, triangles: p.triangles, eavesM: p.eavesM}))};
  await fs.writeFile(path.join(out, 'report.json'), JSON.stringify(report, null, 1) + '\n');
  await fs.writeFile(path.join(out, 'manifest-entry.json'), JSON.stringify(entry, null, 1) + '\n');
  // Open retail bays (`retailSlot`, buildingRecipe/retailSlot.ts): the sidecar beside the staged GLB; --install copies it
  // to the face (scripts/block-face/faces/<face>/retail-bays.json) for scripts/retail-bays/build.ts.
  const retailBays: RetailBaySidecar | null = result.chunk.retailVoids?.length ? chunkRetailBaySidecar(entry.id, result.chunk.retailVoids, entry.instance) : null;
  const stagedBays = path.join(out, 'retail-bays.json');
  if (retailBays) { await fs.writeFile(stagedBays, JSON.stringify(retailBays, null, 1) + '\n'); console.log(`  retail bays: ${retailBays.bays.length} open bays on ${new Set(retailBays.bays.map(b => b.pandId)).size} pands -> ${stagedBays}`); }
  else await fs.rm(stagedBays, {force: true});
  const failed = result.gates.filter(g => !g.pass), bad = result.interference.filter(i => !i.pass);
  console.log(`${name}: ${face.houses.length} houses | ${r.triangles.chunk} tris (per-house ${r.triangles.individual}) | ${r.primitives.chunk} primitives | ${r.bytes.chunk} B (gzip ${r.gzipBytes.chunk}) | ${report.seconds} s`);
  console.log(`  gates: ${failed.length ? 'FAIL ' + failed.map(g => `${g.pand}/${g.id}=${JSON.stringify(g.value)}`).join('; ') : 'all pass'}`);
  const inst = result.instancing;
  console.log(`  instancing plan: ${inst.groups.length} groups (${inst.groups.map(g => g.members.length + 'x ' + g.master.slice(-6)).join(', ') || 'none'}); ${inst.savedTriangles} of ${inst.totalTriangles} tris (${inst.savedPercent} %) would be shared; chunk GLB is NOT instanced (loader contract, see blockFace/instancing.ts)`);
  for (const i of result.interference) console.log(`  ${i.left.slice(-6)}|${i.right.slice(-6)}: gap ${i.frontGapM} m, depth step ${i.frontDepthStepM} m, penetration ${i.penetrationM2.leftIntoRight}/${i.penetrationM2.rightIntoLeft} m2, overhang ${i.detailOverhangM.left}/${i.detailOverhangM.right} m, z-fight ${i.zFightM2} m2 (roof ${i.roofZFightM2}), eaves step ${i.eavesStepM} m (${i.corniceVerdict}) ${i.pass ? 'ok' : 'FAIL'}`);
  console.log(`  cornice groups: ${result.ground.groups.map(g => `${g.pands.map(p => p.slice(-6)).join('+')} spread ${g.spreadM} m ${g.snapped ? 'snapped' : 'NOT snapped'}`).join(' | ')}`);
  console.log(`  rear facades (INFERRED, no photo): ${result.rears.map(r => `${r.pandId.slice(-6)} ${r.windows} windows/${r.triangles} tris`).join(', ')}`);
  if (result.photoOpenings) console.log(`  photo-read openings: ${result.photoOpenings.map(p => `${p.pandId.slice(-6)} ${p.placed}/${p.triangles} tris${p.refused ? ` (refused ${JSON.stringify(p.refused)})` : ''}`).join(', ') || 'none'} of ${wallWindows!.reduce((s, w) => s + w.rows.reduce((a, r) => a + r.n * (r.storeys ?? 1) - (r.omit?.length ?? 0), 0), 0)} stated`);
  if (result.returns) console.log(`  side returns (painted window grid): ${result.returns.flatMap(r => r.edges.filter(e => e.windows || e.skipped !== 'shared').map(e => `${r.pandId.slice(-6)} ${e.facesDeg}deg ${e.lengthM} m: ${e.windows ? `${e.bays} bays x ${e.storeys} storeys (${e.bayM} m, ${e.streetM} m to ${e.street})` : e.skipped ?? 'no grid'}${e.wall ? `, wall ${e.wall.finish} ${e.wall.colour}${e.wall.notDrawn ? ` (read, not drawn: ${e.wall.notDrawn})` : ''}` : ''}`)).join('; ') || 'none'}`);
  if (result.frontSnaps.length) console.log(`  front planes snapped: ${result.frontSnaps.map(c => `${c.left.slice(-6)}|${c.right.slice(-6)} ${c.stepBeforeM} -> ${c.stepAfterM} m`).join(', ')}`);
  if (result.slitsClosed.length) console.log(`  front slits closed: ${result.slitsClosed.map(c => `${c.left.slice(-6)}|${c.right.slice(-6)} ${c.gapM} m`).join(', ')}`);
  console.log(`  glb audit: exit ${audit.exit}; holes ${audit.holes.loops} loops, ${audit.holes.onPartyPlanes} on party planes, ${audit.holes.elsewhere} elsewhere (largest ${audit.holes.largestElsewhereM.toFixed(2)} m) -> ${audit.holes.verdict}`);
  return {report, entry, glbPath, bad, retailBays};
}

export async function installFace(faceId: string, entry: any, glbPath: string) {
  await fs.mkdir(MODELS, {recursive: true});
  // Installed chunks are quantized + meshopt (the same loader path as the landmarks). The staging GLB stays plain:
  // the compile path, its audits and gates read it. The manifest entry is re-described from the bytes written.
  const installed = await compressGlb(new Uint8Array(await fs.readFile(glbPath)));
  await fs.writeFile(path.join(MODELS, `chunk-${entry.name}.glb`), installed);
  entry = describeInstalledGlb(entry, installed);
  // Sharded manifest (lean/install-entries.ts): the face's own scripts/block-face/faces/<face>/install.json is written,
  // then chunks.json (MANIFEST) is rebuilt from every shard: same entries, order and bytes as the old in-place upsert.
  const replaced = installEntry(faceId, entry);
  // The face's retail-bays sidecar follows its chunk: written from the staged one, removed when the face has no slot.
  const staged = path.join(path.dirname(glbPath), 'retail-bays.json'), sidecar = path.join(FACES, faceId, 'retail-bays.json');
  try { await fs.copyFile(staged, sidecar); console.log(`retail bays: ${sidecar}`); } catch { await fs.rm(sidecar, {force: true}); }
  console.log(`installed ${entry.id} (${faceId}); replaced ${replaced.join(', ') || 'nothing'}`);
  return replaced;
}

if (process.argv[1]?.endsWith('block-face/compile.ts')) {
  const faceId = arg('face');
  if (!faceId) throw Error('Use --face=<id> [--install]');
  const {report, entry, glbPath} = await compileFace(faceId);
  if (process.argv.includes('--install')) {
    if (!report.passed && !process.argv.includes('--force-install')) { console.log('not installing: gates/interference/audit failed (see report.json)'); process.exit(1); }
    await installFace(faceId, entry, glbPath);
    // The sunny look reads each installed chunk's strip exposure (look/chunkWallExposure.ts), and test:look fails
    // without an entry: three installs on 2026-10-16/17 skipped this step and turned CI red. The strip is in staging now.
    execFileSync(process.execPath, ['--import', 'tsx', 'scripts/look/build-chunk-wall-exposure.ts', '--write'], {stdio: 'inherit'});
  }
}
