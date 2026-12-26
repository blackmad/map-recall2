/**
 * `kind: large` recipes → `ordinary` building catalogue entries.
 *
 *   node --import tsx scripts/building-recipes/install-large.ts --house=<id>[,<id>...] [--install]
 *
 * Compiles each large house (large.ts, no renders), refuses any gate failure and any street-facing wall group whose
 * likeness to the photo is FAIL / NO EVIDENCE / NO PHOTO (likenessGate.ts; `--allow-inferred=<group>:<note>[;...]` with
 * one --house lets such a group through as inferred, with reviewState `large-recipe-likeness-inferred` and a
 * limitation per group; likeness needs MAP_RECALL_SOURCE_DATA and the archived crops), and builds one catalogue entry per
 * house: category `ordinary`, the GLB on its own origin north-up (local frame X east, Z south, Y up from the 3DBAG
 * ground; origin = `anchorRD`, the BAG footprint centroid), so the entry carries `anchor` and no `instance`.
 * Exact BAG host suppression. An existing catalogue entry for the same pand (`ordinary-<pand>`) is replaced; its
 * gallery framing (galleryFrontage/gallerySecondary/cameraBearing/referenceImages/retainedNeighbors) is carried over.
 *
 * `--reviewed=<note>` reinstalls houses that are already large-recipe installs without archived crops: every geometry gate
 * still has to pass, but the photo comparison was done by eye. The entry keeps its reviewState and its limitations and
 * gets the note as one more, so the catalogue says how the look was checked. Refused for a house not yet installed.
 *
 * Default: stages `artifacts/building-recipes/<id>/catalogue-entry.json` and leaves the catalogue and models alone
 * (the integrator applies them). `--install` also copies the GLB to public/canal-drive/models/ordinary-buildings/
 * recipe-large-<id>.glb and upserts the entry into ordinary-buildings-data/catalogue.json.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import {NodeIO} from '@gltf-transform/core';
import {KHRMeshQuantization} from '@gltf-transform/extensions';
import {largeRetailSidecar} from '../../src/canalRecall/buildingRecipe/largeRetailBays.ts';
import {compileLargeHouse} from './large.ts';
import {likenessGate, parseAllowInferred} from '../../src/canalRecall/buildingRecipe/likenessGate.ts';
import {meshHashOf} from './mesh-hash.ts';
import {rdToLngLat} from '../../src/canalRecall/facade/rdNew.ts';
import {M_PER_DEG_LAT, mPerDegLng} from '../../src/canalRecall/retailBays/frame.ts';
import {closeRenderer} from './render.ts';
import {loadBagTiles} from '../lib/bagTileIndex.ts';
import {applyRunCost, costFlags} from '../../src/canalRecall/buildingRecipe/factoryCost.ts';
import {resolveInstall} from '../landmarks/resolve-file.ts';
import {installAliases} from '../../src/canalRecall/buildingRecipe/installAliases.ts';
import {buildingsIn} from '../lib/placedFootprints.ts';

const CATALOGUE = 'public/canal-drive/ordinary-buildings-data/catalogue.json', MODELS = 'public/canal-drive/models/ordinary-buildings', ARTIFACTS = 'artifacts/building-recipes';
/** Gallery/placement fields of a replaced hand-built entry that still describe the same building. */
const CARRY = ['cameraBearing', 'galleryFrontage', 'gallerySecondary', 'referenceImages', 'retainedNeighbors'] as const;

let bagIndex: ReturnType<typeof loadBagTiles> | null = null;
/** Hand-mapped OSM outlines the base tiles still draw under a pand (the pand's `osm` alias, a separate tier-4 feature):
 * hiding only the pand reveals them, so the entry lists them as `aliases` (the runtime suppresses buildingId + aliases) too (Rietveld Academie: w57860150, 1928 m2, 32.4 m). */
function linkedOsmOutlines(pand: string): string[] {
  bagIndex ??= loadBagTiles('public/data/extracts/amsterdam/bag-tiles/14');
  return (bagIndex.pands.get(`NL.IMBAG.Pand.${pand}`)?.osm ?? []).filter(id => bagIndex!.osmOnly.has(id));
}

/** Every tile feature id over the pand's footprint (the tiles check:osm-under-models reads, scripts/lib/placedFootprints.ts). */
function tileIdsOver(footprint: [number, number][][]): string[] {
  const pts = footprint.flat(), lon = pts.map(p => p[0]), lat = pts.map(p => p[1]);
  return buildingsIn({w: Math.min(...lon), e: Math.max(...lon), s: Math.min(...lat), n: Math.max(...lat)}).map(b => b.id);
}

const io = new NodeIO().registerExtensions([KHRMeshQuantization]);
async function bounds(bytes: Uint8Array) {
  const doc = await io.readBinary(bytes), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const mesh of doc.getRoot().listMeshes()) for (const prim of mesh.listPrimitives()) {
    const p = prim.getAttribute('POSITION')!, v: number[] = [];
    for (let i = 0; i < p.getCount(); i++) { p.getElement(i, v); for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], v[k]); max[k] = Math.max(max[k], v[k]); } }
  }
  return {min: min.map(x => +x.toFixed(3)), max: max.map(x => +x.toFixed(3))};
}
/**
 * A re-install replaces an entry in place. When the old entry is itself a large-recipe install, every field this
 * script does not own (`bagYear`, `aliases`, ...) is kept; an entry owned here overwrites by key. A hand-built
 * entry being replaced only hands over the CARRY gallery fields (done by the caller), nothing else.
 */
export function mergeReplacedEntry<T extends Record<string, any>>(replaced: Record<string, any> | null, fresh: T): T & Record<string, any> {
  if (replaced?.source !== 'building-recipes-large') return fresh;
  return {...replaced, ...fresh};
}
const ll = (x: number, y: number) => { const p = rdToLngLat({x, y}); return [+p[0].toFixed(7), +p[1].toFixed(7)] as [number, number]; };

export async function largeCatalogueEntry(id: string, catalogue: {models: any[]}, now = new Date().toISOString(), allowInferred: Map<number, string> = new Map(), reviewed?: string) {
  const {report, built, intent, likeness} = await compileLargeHouse(id);
  const bad = report.gates.filter(g => !g.pass && !g.advisory), advisory = report.gates.filter(g => !g.pass && g.advisory);
  if (advisory.length) console.log(`${id}: advisory gates not passing: ${advisory.map(g => `${g.id}=${JSON.stringify(g.value)}`).join('; ')}`);
  if (bad.length) throw Error(`${id}: gates failed (${bad.map(g => g.id).join(', ')}); not installing`);
  // likeness gate (likenessGate.ts): street-facing groups must look like their photo, or be allowed as inferred with a note
  const installed = catalogue.models.find(m => m.id === `ordinary-${intent.pandId}`);
  if (reviewed && installed?.source !== 'building-recipes-large') throw Error(`${id}: --reviewed only reinstalls a large recipe that is already installed`);
  const gate = reviewed ? {ok: true, refused: [] as string[], reviewState: installed.reviewState as string, limitations: [...(installed.limitations as string[]).filter(l => l.startsWith('walls[')), reviewed]}
    : likenessGate(likeness && likeness.map(g => ({group: g.group, system: intent.walls[g.group].system, street: intent.walls[g.group].street, ...(intent.walls[g.group].cladding || intent.walls[g.group].wallFamily ? {clad: true} : {}),
    verdict: g.status === 'no-photo' ? 'NO PHOTO' as const : g.likeness!.verdict, reasons: g.likeness?.reasons})), allowInferred);
  if (!gate.ok) throw Error(`${id}: likeness gate refused (${gate.refused.join('; ')}); fix the intent, or --allow-inferred=<group>:<note> for a group the photo cannot judge`);
  const glb = await fs.readFile(path.join(ARTIFACTS, id, 'model.glb')), b = await bounds(glb);
  const pand = intent.pandId, entryId = `ordinary-${pand}`, replaced = catalogue.models.find(m => m.id === entryId) ?? null;
  const facts = built.facts, [ax, ay] = built.anchorRD;
  const carried = Object.fromEntries(CARRY.filter(k => replaced?.[k] !== undefined).map(k => [k, replaced[k]]));
  const footprintLL = facts.bagFootprintRD.map(ring => ring.map(p => ll(p[0], p[1])));
  // linked OSM outlines, plus the tiles' separate tower feature of a tower-podium pand (installAliases.ts, GitHub #119)
  const aliases = installAliases(pand, linkedOsmOutlines(pand), tileIdsOver(footprintLL), intent.osmAliases);
  const groups = built.recipe.groups.filter(g => g.system !== 'blank' || g.entrance || g.cladding);
  const entry = {
    id: entryId, category: 'ordinary' as const, buildingId: `NL.IMBAG.Pand.${pand}`, name: replaced?.name ?? intent.address,
    hash: report.sha256, sha256: report.sha256, meshHash: meshHashOf(built.group), bytes: report.bytes, triangles: report.triangles, materials: report.materials, textures: 0, scale: 1, bounds: b,
    anchor: ll(ax, ay), footprint: {type: 'Polygon', coordinates: footprintLL},
    nativeHeight: +facts.heights.roofMaxM.toFixed(2), height: +b.max[1].toFixed(2),
    modelUrl: `./models/ordinary-buildings/recipe-large-${id}.glb`, suppress: [`NL.IMBAG.Pand.${pand}`],
    ...(aliases.length ? {aliases} : {}),
    ...carried,
    // Not 'building-recipes': that tag means a street-survey recipe house (buildingCategory.test.ts).
    source: 'building-recipes-large', recipe: {id, kind: 'large', intentSources: intent.sources.map(s => s.image ?? s.id), gates: report.gates.map(g => `${g.id}:${g.pass ? 'pass' : 'FAIL'}`),
      wallGroups: groups.map(g => `${g.system}${g.entrance ? '+entrance' : ''}${g.cladding ? `+${g.cladding.kind}` : ''} ${g.storeys}st ${g.bays}b`)},
    scope: 'Large-tier recipe: 3DBAG LoD2.2 walls and roofs verbatim, a facade system and components per wall group read from municipal panoramas (CC BY 4.0); exact BAG host suppression.',
    limitations: [...gate.limitations, ...(intent.notes ?? []).filter(n => /not modelled|below the component|not evidenced|not used|blank/i.test(n))],
    reviewState: gate.reviewState, sourceUrls: [`https://api.3dbag.nl/collections/pand/items/NL.IMBAG.Pand.${pand}`, 'https://api.data.amsterdam.nl/panorama/'], updatedAt: now,
  };
  // Open retail bays (`intent.retailBays`, largeRetailBays.ts): the voids as a sidecar for scripts/retail-bays/build.ts.
  // East and north metres off the entry's anchor, in the sidecar's degrees (retailBays/frame.ts: build.ts turns them into
  // the game's model metres with placedPoint), not through RD: RD's grid north is ~0.4 deg off true north here, which slid
  // the bays of a 200 m building up to 0.8 m beside their openings (check:bay-fit, 2026-12-23).
  const kLat = M_PER_DEG_LAT, kLng = mPerDegLng(entry.anchor[1]);
  const retailBays = built.retailVoids?.length ? largeRetailSidecar(pand, built.retailVoids, (x, z) => [+(entry.anchor[0] + x / kLng).toFixed(7), +(entry.anchor[1] - z / kLat).toFixed(7)] as [number, number]) : null;
  return {entry: mergeReplacedEntry(replaced, entry), replaced: replaced ? {id: replaced.id, modelUrl: replaced.modelUrl, triangles: replaced.triangles} : null, glbPath: path.join(ARTIFACTS, id, 'model.glb'), retailBays};
}

if (process.argv[1]?.endsWith('install-large.ts')) {
  const ids = (process.argv.find(a => a.startsWith('--house='))?.slice(8) ?? '').split(',').filter(Boolean);
  if (!ids.length) throw Error('Use --house=<id>[,<id>...]');
  const install = process.argv.includes('--install'), catalogue = JSON.parse(await fs.readFile(CATALOGUE, 'utf8'));
  const allow = parseAllowInferred(process.argv.find(a => a.startsWith('--allow-inferred='))?.slice(17));
  const reviewed = process.argv.find(a => a.startsWith('--reviewed='))?.slice(11) || undefined;
  if (allow.size && ids.length !== 1) throw Error('--allow-inferred names groups of one house: use it with a single --house');
  // --queue=<file> charges each installed house's queue row with the lane's model, turns and install time (factoryCost.ts)
  const queueFile = process.argv.find(a => a.startsWith('--queue='))?.slice(8), costs = costFlags(process.argv, process.env);
  const queue = queueFile ? JSON.parse(await fs.readFile(queueFile, 'utf8')) : null;
  try {
    for (const id of ids) {
      const t0 = Date.now();
      const {entry, replaced, glbPath, retailBays} = await largeCatalogueEntry(id, catalogue, undefined, allow, reviewed);
      await fs.writeFile(path.join(ARTIFACTS, id, 'catalogue-entry.json'), JSON.stringify(entry, null, 2) + '\n');
      if (install) {
        await fs.mkdir(MODELS, {recursive: true});
        // No two faces on one plane (resolve-file.ts): the entry describes the resolved file.
        const shipped = await resolveInstall(entry.id, await fs.readFile(glbPath), entry.triangles);
        await fs.writeFile(path.join(MODELS, `recipe-large-${id}.glb`), shipped.bytes);
        Object.assign(entry, shipped.entry);
        // replace in place (a re-install keeps the catalogue order, so its diff is the one entry), else append
        const at = catalogue.models.findIndex((m: any) => m.id === entry.id);
        if (at >= 0) catalogue.models[at] = entry; else catalogue.models.push(entry);
        // The model's retail-bays sidecar follows its GLB: written with open bays, removed without (largeRetailBays.ts).
        const sidecar = path.join('scripts/building-recipes/houses', id, 'retail-bays.json');
        if (retailBays) { await fs.writeFile(sidecar, JSON.stringify(retailBays, null, 1) + '\n'); console.log(`${id}: retail bays: ${retailBays.bays.length} open bays -> ${sidecar}`); }
        else await fs.rm(sidecar, {force: true});
      }
      if (queue) {
        const rows = queue.items.filter((i: any) => i.house === id);
        applyRunCost(rows, {...costs, stage: 'install', ms: Date.now() - t0});
        if (rows.length) await fs.writeFile(queueFile!, JSON.stringify(queue, null, 1) + '\n');
      }
      console.log(`${id}: ${entry.id} ${entry.triangles} tris, anchor ${entry.anchor.join(',')}, ${replaced ? `replaces ${replaced.id} (${replaced.modelUrl}, ${replaced.triangles} tris)` : 'new entry'} -> ${path.join(ARTIFACTS, id, 'catalogue-entry.json')}`);
    }
    if (install) await fs.writeFile(CATALOGUE, JSON.stringify(catalogue, null, 2) + '\n');
  } finally { await closeRenderer(); }
}
