// A borrowed model made small enough to ride past: one colour picture, no surface maps, fewer triangles, meshopt.
//
//   npx tsx scripts/city-life/slim.ts <in.gltf|glb> <id> [--tris 900] [--px 256] [--still seconds] [--out file]
//
// Writes models/borrowed/<id>.glb. `--still`: an animated model, frozen at that moment of its animation (still.ts).
//
// Poly Haven's 1 to 4 MB files come out at 16 to 100 kB. Thin things (rigging, wicker) do not survive it.
import { statSync } from 'node:fs';
import { NodeIO, type Document } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, meshopt, prune, simplify, textureCompress, weld } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
import { freeze } from './still.ts';

const [input, id] = process.argv.slice(2), arg = (k: string, d: number) => { const i = process.argv.indexOf(k); return i < 0 ? d : Number(process.argv[i + 1]); };
if (!input || !id) throw new Error('slim.ts <in> <id> [--tris n] [--px n]');
const triangles = (d: Document) => d.getRoot().listMeshes().flatMap(m => m.listPrimitives()).reduce((n, p) => n + (p.getIndices()?.getCount() ?? p.getAttribute('POSITION')!.getCount()) / 3, 0);

await Promise.all([MeshoptSimplifier.ready, MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const doc = await io.read(input), px = arg('--px', 256);
for (const m of doc.getRoot().listMaterials()) m.setNormalTexture(null).setMetallicRoughnessTexture(null).setOcclusionTexture(null).setMetallicFactor(0).setRoughnessFactor(0.8).setExtension('KHR_materials_unlit', null);
if (process.argv.includes('--still')) freeze(doc, arg('--still', 0));
await doc.transform(dedup(), prune(), weld());
const before = triangles(doc);
await doc.transform(
  simplify({ simplifier: MeshoptSimplifier, ratio: Math.min(1, arg('--tris', 900) / before), error: 0.03 }),
  textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [px, px], quality: 75 }), prune(), meshopt({ encoder: MeshoptEncoder, level: 'high' }));
const at = process.argv.indexOf('--out'), out = at < 0 ? `public/canal-drive/models/borrowed/${id}.glb` : process.argv[at + 1];
await io.write(out, doc);
console.log(`${out}: ${Math.round(before)} -> ${Math.round(triangles(doc))} triangles, ${(statSync(out).size / 1024).toFixed(0)} kB`);
