/**
 * Re-export installed `kind: large` GLBs from their intents after a material-only intent change (e.g. `roof.flatHex`
 * from roof-flat.ts), without re-running the likeness review.
 *
 *   node --import tsx scripts/building-recipes/reexport-large.ts --house=<id>[,<id>...] [--write]
 *
 * Compiles and exports each house exactly as large.ts does (same exporter, same options), then refuses any house whose
 * mesh changed: the compiled `meshHash` must equal the catalogue entry's (or, for an entry without one, the golden's), so only materials can differ from the
 * reviewed install. Reports per house whether the GLB bytes are identical to the installed file (nothing to do) or
 * which materials changed. `--write` copies a changed GLB over the install and updates the catalogue entry's
 * hash/sha256/bytes/materials/triangles. Photo-read openings (`facts.photoWindows`) are the one mesh change it takes: the house without them must
 * still hash to the reviewed install, so nothing else moved; the golden and the entry then get the new hash. Rebuild covers afterwards (build-covers + check:covers).
 */
import {largeRetailHooks} from './large-retail-shops.ts';
import fs from 'node:fs/promises';
import path from 'node:path';
import {resolveInstall} from '../landmarks/resolve-file.ts';
import {canalhouseGroupToGlb} from '../canalhouse-recipes/export-glb.ts';
import {compileBuilding} from '../../src/canalRecall/buildingRecipe/compile.ts';
import {compileLargeBuilding} from '../../src/canalRecall/buildingRecipe/largeCompile.ts';
import {validateLargeIntent} from '../../src/canalRecall/buildingRecipe/largeIntent.ts';
import {trustFactsGround, type BuildingFacts} from '../../src/canalRecall/buildingRecipe/facts.ts';
import {sharedTerrain} from '../lib/terrainField.ts';
import {meshHashOf} from './mesh-hash.ts';
import {decodeTriangles} from './compile.ts';
import {evaluateLargeGates} from '../../src/canalRecall/buildingRecipe/largeGates.ts';
import {openingsWithinWallsGate} from '../../src/canalRecall/buildingRecipe/roofChecks.ts';

const HOUSES = 'scripts/building-recipes/houses', CATALOGUE = 'public/canal-drive/ordinary-buildings-data/catalogue.json', MODELS = 'public/canal-drive/models/ordinary-buildings';
const ids = (process.argv.find(a => a.startsWith('--house='))?.slice(8) ?? '').split(',').filter(Boolean);
if (!ids.length) throw Error('usage: reexport-large.ts --house=<id>[,<id>...] [--write]');
const write = process.argv.includes('--write');
const readJson = async (p: string) => JSON.parse(await fs.readFile(p, 'utf8'));

/** Material names of a GLB's JSON chunk. */
function materialNames(bytes: Uint8Array): string[] {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), len = view.getUint32(12, true);
  return (JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + len))).materials ?? []).map((m: {name?: string}) => m.name ?? '');
}

const catalogue = await readJson(CATALOGUE);
/** Entries installed before `meshHash` was recorded: the golden (large-mesh-hashes.ts; stale-installs.ts checks it against the install). */
const GOLDEN = 'scripts/building-recipes/large-mesh-golden.json', golden: Record<string, string> = await readJson(GOLDEN);
let changed = 0, identical = 0, refused = 0;
for (const id of ids) {
  const intent = validateLargeIntent(await readJson(path.join(HOUSES, id, 'intent.json')));
  const facts: BuildingFacts = trustFactsGround(await readJson(path.join(HOUSES, id, 'facts.json')), sharedTerrain());
  const entry = catalogue.models.find((m: any) => m.id === `ordinary-${intent.pandId}`);
  const file = path.join(MODELS, `recipe-large-${id}.glb`);
  if (!entry || entry.modelUrl !== `./models/ordinary-buildings/recipe-large-${id}.glb`) { console.log(`${id}: not installed`); continue; }
  const meshHash = meshHashOf(compileLargeBuilding(intent, facts, {budget: 1e9, ...largeRetailHooks(intent)}).group);
  const expected = entry.meshHash ?? golden[id];
  const plain = facts.photoWindows ? meshHashOf(compileLargeBuilding(intent, {...facts, photoWindows: undefined}, {budget: 1e9}).group) : meshHash;
  if (meshHash !== expected && plain !== (entry.plainMeshHash ?? expected)) { console.log(`${id}: REFUSED, mesh changed (${expected} -> ${meshHash}); reinstall with install-large.ts`); refused++; continue; }
  const built = compileBuilding(intent, facts);
  if (facts.photoWindows && meshHash !== expected) {
    const {gate} = openingsWithinWallsGate(built.group, m => m.userData.materialSlot as string);
    if (!gate.pass) { console.log(`${id}: REFUSED, ${gate.id} ${JSON.stringify(gate.value)}`); refused++; continue; }
    console.log(`${id}: ${built.kind === 'large' ? `${built.photoOpenings?.placed} photo-read openings, ${built.photoOpenings?.triangles} triangles, on the wall ${JSON.stringify(built.photoOpenings?.onWall ?? {})}, refused ${JSON.stringify(built.photoOpenings?.refused ?? {})}` : ''}`);
  }
  const glb = await canalhouseGroupToGlb(intent.id, built.group, {metreUvs: true, slotFor: (m: any) => m.userData.materialSlot as string, maxBytes: 2_000_000});
  if (built.kind === 'large' && built.photoOpenings) {
    const failed = evaluateLargeGates(await decodeTriangles(glb.bytes), built).gates.filter(g => !g.pass);
    if (failed.length) { console.log(`${id}: REFUSED, ${failed.map(g => `${g.id} ${JSON.stringify(g.value)}`).join('; ')}`); refused++; continue; }
  }
  const installed = new Uint8Array(await fs.readFile(file)), shipped = await resolveInstall(entry.id, glb.bytes, glb.triangles), {sha256} = shipped.entry;
  if (sha256 === entry.sha256 && Buffer.compare(Buffer.from(installed), Buffer.from(shipped.bytes)) === 0) { console.log(`${id}: identical`); identical++; continue; }
  const before = new Set(materialNames(installed)), after = new Set(materialNames(shipped.bytes));
  console.log(`${id}: materials -[${[...before].filter(m => !after.has(m)).join(', ')}] +[${[...after].filter(m => !before.has(m)).join(', ')}], ${installed.length} -> ${shipped.bytes.length} bytes, ${entry.triangles} -> ${shipped.entry.triangles} tris`);
  changed++;
  if (!write) continue;
  await fs.writeFile(file, shipped.bytes);
  if (meshHash !== expected) { if (entry.meshHash) entry.meshHash = meshHash; if (golden[id]) golden[id] = meshHash; }
  if (facts.photoWindows) entry.plainMeshHash = plain; // the reviewed house under its photo windows: more of them may be added later
  Object.assign(entry, {...shipped.entry, materials: glb.materials, updatedAt: new Date().toISOString()});
}
if (write && changed) { await fs.writeFile(CATALOGUE, JSON.stringify(catalogue, null, 2) + '\n'); await fs.writeFile(GOLDEN, JSON.stringify(golden, null, 1) + '\n'); }
console.log(`${changed} changed${write ? ' (written)' : ''}, ${identical} identical, ${refused} refused`);
