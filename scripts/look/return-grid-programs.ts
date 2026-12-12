/**
 * Lane blank-walls pass 4, job C: dress compiled chunk GLBs with the city look in Node (no GPU) and count the distinct
 * program keys (customProgramCacheKey: what three links a program by), material instances and primitives, lit and
 * unlit. Two GLBs of one face, compiled without and with the return-grid extras (scripts/look/return-grid-cmp.ts),
 * must show the same program keys: the extras are uniforms, never a program.
 *   node --import tsx scripts/look/return-grid-programs.ts <a.glb> <b.glb> [...]
 */
import fs from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { cityProgramKey, createCityLook } from '../../src/canalRecall/look/cityLook.ts';
import { mergeSiblingsByMaterial } from '../../src/canalRecall/landmarks/landmarkBatch.ts';

const files = process.argv.slice(2), loader = new GLTFLoader();
for (const file of files) {
  const b = fs.readFileSync(file), row: string[] = [];
  for (const lit of [true, false]) {
    const gltf = await loader.parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '');
    const city = createCityLook(THREE, { size: 8 });
    city.dress(gltf.scene, { lit, infer: true });
    const ms: any[] = [];
    gltf.scene.traverse((o: any) => { if (o.isMesh) ms.push(o.material); });
    // Unlit is a ShaderMaterial (three keys it by its text + defines, the same for every variant): cityProgramKey names it.
    const keys = new Set(ms.map(m => lit ? m.customProgramCacheKey() : cityProgramKey(m.userData.cityVariant))), grids = ms.filter(m => m.userData.cityVariant?.grid);
    // Draws after the landmark layer's sibling merge (same parent, material object, matrix, layout: one draw).
    const merged = mergeSiblingsByMaterial(gltf.scene, THREE);
    row.push(`${lit ? 'lit' : 'unlit'}: ${ms.length} primitives, ${merged.after} draws after mergeSiblingsByMaterial, ${new Set(ms).size} materials, ${keys.size} program keys [${[...keys].sort().join(' ; ')}], ${grids.length} own grids`);
  }
  console.log(`${file}\n  ${row.join('\n  ')}`);
}
