/** Shared, texture-free GLB export for compiled canalhouse recipes.
 * Used by the legacy batch builder (build.ts) and the intent pipeline
 * (scripts/building-recipes/compile.ts). Survey positions stay Float32 exact. */
import * as T from 'three';
import {Document, NodeIO} from '@gltf-transform/core';
import {dedup, prune, weld, quantize} from '@gltf-transform/functions';
import {KHRMeshQuantization} from '@gltf-transform/extensions';
import {gridWallUvsOn, wallGridUvs} from '../../src/canalRecall/look/windowGridUvs.ts';
import {canalhouseRoofUvs, canalhouseRoofMaterialPresets, type CanalhouseRoofMaterialPreset} from '../../src/canalRecall/canalhouseRoofMaterials.ts';

export interface CanalhouseGlbOptions {
  roofPreset?: CanalhouseRoofMaterialPreset;
  /** Hard byte budget; normals are quantized before failing. */
  maxBytes?: number;
  /** Box-projected UVs in metres (1 UV unit = 1 m) on every primitive, for shared tiling textures. */
  metreUvs?: boolean;
  /** Material slot name per mesh (e.g. brick, roofTile, stone, frame); stored in material extras with the colour as tint. */
  slotFor?: (mesh: T.Mesh) => string;
}

/** Appends without spreading: `push(...array)` overflows the call stack on a large building (KPN Teleport, pand 0363100012165158: ~1 M values). */
export function appendAll(target: number[], source: ArrayLike<number>): void {
  for (let i = 0; i < source.length; i++) target.push(source[i]);
}

/** Planar projection per triangle along its dominant normal axis, in metres. */
export function metreBoxUvs(positions: ArrayLike<number>): number[] {
  const uv: number[] = [];
  for (let i = 0; i < positions.length; i += 9) {
    const a = [positions[i], positions[i + 1], positions[i + 2]], b = [positions[i + 3], positions[i + 4], positions[i + 5]], c = [positions[i + 6], positions[i + 7], positions[i + 8]];
    const e1 = b.map((v, k) => v - a[k]), e2 = c.map((v, k) => v - a[k]);
    const n = [Math.abs(e1[1] * e2[2] - e1[2] * e2[1]), Math.abs(e1[2] * e2[0] - e1[0] * e2[2]), Math.abs(e1[0] * e2[1] - e1[1] * e2[0])];
    for (const p of [a, b, c]) {
      // Walls: horizontal run (x or z) by height y; roofs/flat: x by z.
      if (n[1] >= n[0] && n[1] >= n[2]) uv.push(p[0], p[2]);
      else if (n[0] >= n[2]) uv.push(p[2], p[1]);
      else uv.push(p[0], p[1]);
    }
  }
  return uv;
}
/** Per-mesh 0..1 UVs: u along the wider horizontal extent, v up. */
export function paneUvs(positions: ArrayLike<number>): number[] {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i++) { min[i % 3] = Math.min(min[i % 3], positions[i]); max[i % 3] = Math.max(max[i % 3], positions[i]); }
  const axis = max[0] - min[0] >= max[2] - min[2] ? 0 : 2, w = Math.max(1e-6, max[axis] - min[axis]), h = Math.max(1e-6, max[1] - min[1]);
  const uv: number[] = [];
  for (let i = 0; i < positions.length; i += 3) uv.push((positions[i + axis] - min[axis]) / w, (positions[i + 1] - min[1]) / h);
  return uv;
}
/** A painted grid wall's own window size and frame (windowGridGlsl.ts windowGridLook), when the recipe states them. */
const ownWindow = (u: Record<string, unknown>) => u.windowGridW === undefined ? {} : {windowGridW: u.windowGridW, windowGridH: u.windowGridH, windowGridFrame: u.windowGridFrame};
const gridSuffix = (u: Record<string, unknown>) => u.windowGridW === undefined ? '' : `_${u.windowGridW}x${u.windowGridH}_${u.windowGridFrame}`;
export interface CanalhouseGlb { bytes: Uint8Array; triangles: number; materials: number }

/** Bucket every mesh by colour, bake world transforms, and write one-mesh GLB bytes. */
export async function canalhouseGroupToGlb(id: string, group: T.Object3D, options: CanalhouseGlbOptions = {}): Promise<CanalhouseGlb> {
  group.updateMatrixWorld(true);
  const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene(id), mesh = doc.createMesh(id);
  doc.getRoot().setDefaultScene(scene);
  const roofPreset = options.roofPreset;
  if (roofPreset && !canalhouseRoofMaterialPresets[roofPreset]) throw Error('Unknown roof material preset');
  const buckets = new Map<string, {material: T.MeshStandardMaterial; positions: number[]; normals: number[]; uvs: number[]; surface: string; roofPreset?: CanalhouseRoofMaterialPreset; slot?: string}>();
  group.traverse(object => {
    if (!(object instanceof T.Mesh)) return;
    if (Array.isArray(object.material)) throw Error('Assembly export requires one material per mesh');
    const material = object.material as T.MeshStandardMaterial;
    if (material.map) throw Error('Canalhouse originals must be texture-free');
    const surface = object.userData.surface as string, preset = surface === 'roof' ? roofPreset : undefined;
    const slot = options.slotFor?.(object);
    const key = material.color.getHexString() + (preset ? '_roof' : '') + (slot ? `_${slot}` : '') + (object.material.userData?.tintSource === 'measured' ? '_measured' + (object.material.userData?.tintWhitePoint ? `_wp${String(object.material.userData.tintWhitePoint).replace('#', '')}` : '') : '') + (object.material.userData?.windowGrid === true ? `_grid${gridSuffix(object.material.userData)}` : ''), bucket = buckets.get(key) ?? {material, positions: [], normals: [], uvs: [], surface, roofPreset: preset, slot};
    buckets.set(key, bucket);
    const geometry: T.BufferGeometry = (object.geometry.index ? object.geometry.toNonIndexed() : object.geometry.clone()).applyMatrix4(object.matrixWorld);
    // Baking a reflected facade basis must also reverse its triangle winding.
    if (object.matrixWorld.determinant() < 0) for (const attribute of Object.values(geometry.attributes)) {
      for (let i = 0; i < attribute.count; i += 3) for (let axis = 0; axis < attribute.itemSize; axis++) {
        const values = attribute.array, a = (i + 1) * attribute.itemSize + axis, b = (i + 2) * attribute.itemSize + axis, temp = values[a]; values[a] = values[b]; values[b] = temp;
      }
    }
    if (!geometry.getAttribute('normal')) geometry.computeVertexNormals();
    if (preset) appendAll(bucket.uvs, canalhouseRoofUvs(geometry, canalhouseRoofMaterialPresets[preset].widthM).array);
    else if (options.metreUvs) {
      const positions = geometry.getAttribute('position').array;
      // Glass: 0..1 per pane so the shared pane texture (gradient + reflection) spans each window;
      // roofs: eave/down-slope metres so tile courses run along the eaves on every slope.
      if (slot === 'glass') appendAll(bucket.uvs, paneUvs(positions));
      else if (surface === 'roof') appendAll(bucket.uvs, canalhouseRoofUvs(geometry, 1).array);
      // the shader window grid's walls: u along the wall, so bays keep their pitch and line up across jogs (4c7e50dc)
      else if (object.material.userData?.windowGrid === true && gridWallUvsOn()) appendAll(bucket.uvs, wallGridUvs(positions));
      else appendAll(bucket.uvs, metreBoxUvs(positions));
    }
    appendAll(bucket.positions, geometry.getAttribute('position').array);
    appendAll(bucket.normals, geometry.getAttribute('normal').array); geometry.dispose();
  });
  for (const [key, bucket] of buckets) {
    const c = bucket.material.color;
    const material = doc.createMaterial(key).setExtras({canalhouseSurface: bucket.surface, ...(bucket.slot ? {materialSlot: bucket.slot, tint: '#' + c.getHexString(), ...(bucket.material.userData?.tintSource === 'measured' ? {tintSource: 'measured', ...(bucket.material.userData?.tintWhitePoint ? {tintWhitePoint: bucket.material.userData.tintWhitePoint} : {})} : {}), ...(bucket.material.userData?.windowGrid === true ? {windowGrid: true, ...ownWindow(bucket.material.userData)} : {})} : {})}).setBaseColorFactor([c.r, c.g, c.b, 1]).setMetallicFactor(0).setRoughnessFactor(.9);
    const primitive = doc.createPrimitive().setMaterial(material)
      .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(Float32Array.from(bucket.positions)).setBuffer(buffer))
      .setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(Float32Array.from(bucket.normals)).setBuffer(buffer));
    if (bucket.uvs.length) primitive.setAttribute('TEXCOORD_0', doc.createAccessor().setType('VEC2').setArray(Float32Array.from(bucket.uvs)).setBuffer(buffer));
    mesh.addPrimitive(primitive);
  }
  scene.addChild(doc.createNode(id).setMesh(mesh));
  await doc.transform(weld(), dedup(), prune({keepAttributes: !!roofPreset || !!options.metreUvs}));
  const io = new NodeIO().registerExtensions([KHRMeshQuantization]);
  let bytes = await io.writeBinary(doc);
  const maxBytes = options.maxBytes ?? 500000;
  // Keep surveyed positions exact. Larger shared owners can compact only their
  // shading normals, following the existing manual-asset export convention.
  if (bytes.length > maxBytes) {
    await doc.transform(quantize({pattern: /^NORMAL$/, quantizeNormal: 8}), weld(), dedup(), prune({keepAttributes: !!roofPreset || !!options.metreUvs}));
    bytes = await io.writeBinary(doc);
  }
  const triangles = doc.getRoot().listMeshes().flatMap(m => m.listPrimitives()).reduce((s, p) => s + (p.getIndices()?.getCount() ?? p.getAttribute('POSITION')!.getCount()) / 3, 0);
  return {bytes, triangles, materials: doc.getRoot().listMaterials().length};
}
