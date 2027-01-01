/**
 * Install compiled recipe houses into the ordinary-buildings catalogue.
 *
 *   node --import tsx scripts/building-recipes/install.ts --house=<id>,<id>... [--street="<name>"] [--tolerance=0.5] [--dry]
 *   (--street overrides the street named in the scope; default: each house's own front street)
 *
 * Runs compile + shared-mesh grouping for the given houses, copies each unique
 * mesh (frontage-frame GLB) to public/canal-drive/models/ordinary-buildings/,
 * and upserts one catalogue entry per house with `instance` {anchor,
 * northOffsetDegrees, mirror}. Entries are tagged `source: "building-recipes"`
 * and are replaced on re-run. Exact BAG-host suppression only (`suppress`/`buildingId`).
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import {NodeIO} from '@gltf-transform/core';
import {resolveInstall} from '../landmarks/resolve-file.ts';
import {KHRMeshQuantization} from '@gltf-transform/extensions';
import {compileHouse, shareMeshes, ARTIFACTS} from './compile.ts';
import {rdToLngLat} from '../../src/canalRecall/facade/rdNew.ts';
import * as T from 'three';
import {retailVoidsInFrame, slotOf} from '../../src/canalRecall/buildingRecipe/retailSlot.ts';
import {frontFrame, localToFrameMatrix, placementFor} from '../../src/canalRecall/buildingRecipe/instances.ts';
import {chunkRetailBaySidecar} from '../../src/canalRecall/blockFace/retailBays.ts';

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const CATALOGUE = 'public/canal-drive/ordinary-buildings-data/catalogue.json', MODELS = 'public/canal-drive/models/ordinary-buildings';
const ids = (arg('house') ?? '').split(',').filter(Boolean);
if (!ids.length) throw Error('Use --house=<id>[,<id>...]');
const large = [];
for (const id of ids) if (JSON.parse(await fs.readFile(`scripts/building-recipes/houses/${id}/intent.json`, 'utf8')).kind === 'large') large.push(id);
if (large.length) throw Error(`${large.join(', ')}: kind "large" installs as an ordinary building via scripts/building-recipes/install-large.ts`);

const results = [];
for (const id of ids) results.push(await compileHouse(id));
const failed = results.filter(r => !r.report.passed);
if (failed.length) throw Error(`gates failed for ${failed.map(r => r.report.id).join(', ')}; not installing`);
// Open retail bays (`retailSlot`, buildingRecipe/retailSlot.ts; lane house-bays-20261222): each house's voids in its own
// frontage frame, projected through its own placement (unmirrored: the bays are this house's, whichever mesh it shares),
// written beside the intent as scripts/building-recipes/houses/<id>/retail-bays.json for scripts/retail-bays/build.ts.
// Read before shareMeshes, which re-expresses the master groups in their frontage frames. A house with no open bay
// loses any old sidecar.
const sidecars = new Map(results.map(r => {
  if (!r.built.fit.fronts.some(f => f.retailVoids?.length)) return [r.report.id, null] as const;
  const frame = frontFrame(r.facts.fronts[0] as any), m = localToFrameMatrix(frame, r.built.anchorRD);
  const toFrame = new T.Matrix4().set(m[0], m[1], m[2], m[3], m[4], m[5], m[6], m[7], m[8], m[9], m[10], m[11], 0, 0, 0, 1);
  const own = placementFor(frame, false, p => { const ll = rdToLngLat({x: p[0], y: p[1]}); return [ll[0], ll[1]]; });
  const voids = retailVoidsInFrame(r.built.group, r.built.fit, toFrame, r.report.pandId, id => { const s = r.intent.fronts.find(f => f.id === id)?.retailSlot; return s ? slotOf(s).paint : undefined; });
  return [r.report.id, voids.length ? chunkRetailBaySidecar(`ordinary-${r.report.pandId}`, voids, own) : null] as const;
}));
const summary = await shareMeshes(results, {toleranceM: Number(arg('tolerance')) || undefined});

const io = new NodeIO().registerExtensions([KHRMeshQuantization]);
async function bounds(file: string) {
  const doc = await io.read(file), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const mesh of doc.getRoot().listMeshes()) for (const prim of mesh.listPrimitives()) {
    const p = prim.getAttribute('POSITION')!, v: number[] = [];
    for (let i = 0; i < p.getCount(); i++) { p.getElement(i, v); for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], v[k]); max[k] = Math.max(max[k], v[k]); } }
  }
  return {min: min.map(x => +x.toFixed(3)), max: max.map(x => +x.toFixed(3))};
}

// The street a house stands on: --street when given, else the house's own front. (The fallback used to be a fixed
// 'Bilderdijkstraat', which every belt house of 2026-11-13 carried in its scope; lane BA.)
const now = new Date().toISOString(), streetOf = (intent: {fronts?: {street?: string}[]; address?: string}) => arg('street') ?? intent.fronts?.[0]?.street ?? intent.address?.replace(/\s+\d.*$/, '') ?? 'Amsterdam';
const catalogue = JSON.parse(await fs.readFile(CATALOGUE, 'utf8'));
const meshInfo = new Map<string, {url: string; hash: string; bytes: number; triangles: number; bounds: Awaited<ReturnType<typeof bounds>>}>();
if (!process.argv.includes('--dry')) await fs.mkdir(MODELS, {recursive: true});
for (const m of summary.meshes) {
  const name = `recipe-${m.id}.glb`, src = path.join(ARTIFACTS, 'shared', m.file);
  // No two faces on one plane (resolve-file.ts): the entry describes the resolved file.
  const {bytes, entry} = await resolveInstall(m.id, await fs.readFile(src), m.triangles);
  if (!process.argv.includes('--dry')) await fs.writeFile(path.join(MODELS, name), bytes);
  meshInfo.set(m.file, {url: `./models/ordinary-buildings/${name}`, hash: entry.hash, bytes: entry.bytes, triangles: entry.triangles, bounds: await bounds(src)});
}
const byId = new Map(results.map(r => [r.report.id, r]));
const entries = summary.instances.map(inst => {
  const r = byId.get(inst.id)!, mesh = meshInfo.get(inst.mesh)!, intent = r.intent;
  const ring = r.facts.bagFootprintRD.map(ring => ring.map(p => { const ll = rdToLngLat({x: p[0], y: p[1]}); return [+ll[0].toFixed(7), +ll[1].toFixed(7)]; }));
  const height = Math.max(r.facts.heights.roofMaxM, ...r.report.fit.fronts.map(f => f.crownTopM));
  return {
    // Taxonomy (src/canalRecall/buildingCategory.ts): recipe houses are street-survey work, never landmarks.
    id: `ordinary-${inst.pandId}`, category: 'street-survey' as const, buildingId: `NL.IMBAG.Pand.${inst.pandId}`, name: intent.address, hash: mesh.hash, sha256: mesh.hash,
    bytes: mesh.bytes, triangles: mesh.triangles, materials: r.report.materials, textures: 0, scale: 1, bounds: mesh.bounds,
    anchor: inst.anchor, footprint: {type: 'Polygon', coordinates: ring}, nativeHeight: +r.facts.heights.roofMaxM.toFixed(2), height: +height.toFixed(2),
    modelUrl: mesh.url, suppress: [`NL.IMBAG.Pand.${inst.pandId}`],
    instance: {anchor: inst.anchor, northOffsetDegrees: inst.northOffsetDegrees, mirror: inst.mirror},
        // shareFootprintIoU / shareFrontZoneIoU: this house's BAG footprint against the footprint of the house whose mesh it
    // reuses (1 for its own master), NOT the mesh against BAG. They were written as footprintIoU / frontZoneIoU and read
    // as a mesh check (lane BA, 2026-11-13); the mesh is measured by install-audit.ts.
    source: 'building-recipes', recipe: {id: inst.id, mesh: inst.masterId, shared: inst.shared, intentSources: intent.sources.map(s => s.image ?? s.id), shareFootprintIoU: inst.footprintIoU, shareFrontZoneIoU: inst.frontZoneIoU, maxDimDeltaM: inst.maxDimDeltaM, gates: r.report.gates.map(g => `${g.id}:${g.pass ? 'pass' : 'FAIL'}`)},
    scope: `Recipe-pipeline house on ${streetOf(intent)}: ${inst.id.startsWith('spec-') ? 'design from its published house spec' : 'facade classified from the rectified municipal panorama crop'}, metres fitted from 3DBAG LoD2.2; exact BAG host suppression.`,
    limitations: ['Facade proportions are rule-fitted, not rectified from the photograph.', (intent as {roof?: {source?: string; form?: string}}).roof?.source === 'front' || (intent as {roof?: {form?: string}}).roof?.form ? 'Roof generated from the front (roof.source front / roof.form); 3DBAG gives the footprint and an upper bound.' : 'Roof is the 3DBAG LoD2.2 surface verbatim; dormers are declared, not measured.', ...(inst.shared ? [`Shares a mesh with ${inst.masterId}${inst.mirror ? ' (mirrored)' : ''}; share footprint IoU ${inst.footprintIoU}, front-zone IoU ${inst.frontZoneIoU}.`] : [])],
    reviewState: 'recipe-draft-gates-pass', sourceUrls: ['https://api.3dbag.nl/collections/pand/items/NL.IMBAG.Pand.' + inst.pandId, 'https://data.amsterdam.nl/'], updatedAt: now,
  };
});
for (const [id, sidecar] of sidecars) {
  const file = path.join('scripts/building-recipes/houses', id, 'retail-bays.json');
  if (process.argv.includes('--dry')) continue;
  if (sidecar) { await fs.writeFile(file, JSON.stringify(sidecar, null, 1) + '\n'); console.log(`retail bays: ${sidecar.bays.length} open bays -> ${file}`); }
  else await fs.rm(file, {force: true});
}
catalogue.models = [...catalogue.models.filter((m: any) => m.source !== 'building-recipes' || !entries.some(e => e.id === m.id)), ...entries];
if (!process.argv.includes('--dry')) await fs.writeFile(CATALOGUE, JSON.stringify(catalogue, null, 2) + '\n');
console.log(JSON.stringify({installed: entries.length, uniqueMeshes: summary.uniqueMeshes, sharedGroups: summary.sharedGroups, rejected: summary.rejected, bytes: [...meshInfo.values()].reduce((s, m) => s + m.bytes, 0)}));
