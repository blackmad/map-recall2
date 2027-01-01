import { writeFileSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, meshopt, prune, weld } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { createFerryModel } from '../src/canalRecall/ferry/model.mjs';
// GLTFExporter uses FileReader for binary serialization in the browser.
globalThis.FileReader = class {
  readAsArrayBuffer(blob) { blob.arrayBuffer().then(buffer => { this.result = buffer; this.onloadend?.(); }); }
  readAsDataURL(blob) { blob.arrayBuffer().then(buffer => { this.result = `data:${blob.type};base64,${Buffer.from(buffer).toString('base64')}`; this.onloadend?.(); }); }
};
const authored = createFerryModel(); authored.updateMatrixWorld(true);
const buckets = new Map();
authored.traverse(mesh => {
  if (!mesh.isMesh) return;
  const key = mesh.material.color.getHexString();
  if (!buckets.has(key)) buckets.set(key, { material: mesh.material, geometries: [] });
  const geometry = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
  buckets.get(key).geometries.push(geometry.applyMatrix4(mesh.matrixWorld));
});
const runtime = new THREE.Group(); runtime.name = authored.name;
for (const [key, bucket] of buckets) {
  const mesh = new THREE.Mesh(mergeGeometries(bucket.geometries), bucket.material);
  mesh.name = `ferry-color-${key}`; runtime.add(mesh);
}
const rawBinary = await new GLTFExporter().parseAsync(runtime, { binary: true });
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const doc = await io.readBinary(new Uint8Array(rawBinary));
await doc.transform(weld(), dedup(), prune(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
const compressed = await io.writeBinary(doc);
writeFileSync('public/canal-drive/gvb-ferry-runtime.glb', Buffer.from(compressed));
console.log(`GVB-style ferry: ${rawBinary.byteLength} -> ${compressed.byteLength} bytes (meshopt)`);
