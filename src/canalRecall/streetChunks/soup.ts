/**
 * Triangle soups: a compiled house group baked into the chunk frame and
 * bucketed by material, the way `canalhouseGroupToGlb` buckets one house, so a
 * chunk's materials are exactly the recipe look's materials.
 */
import * as T from 'three';
import {canalhouseRoofUvs} from '../canalhouseRoofMaterials.ts';
import {metreBoxUvs, paneUvs} from '../../../scripts/canalhouse-recipes/export-glb.ts';
import type {CanalHouseIntent} from '../buildingRecipe/intent.ts';
import type {Bucket, BucketMap} from './types.ts';

/** Material slot of a compiled mesh (brick, roofTile, slate, bitumen, stone, frame, paint, door, glass, accent). */
export function recipeSlotFor(intent: CanalHouseIntent) {
  const roofSlot = ['slate', 'zinc', 'bitumen', 'copper'].includes(intent.roof.material) ? 'slate' : 'roofTile';
  const wallSlot = intent.palette.wallMaterial === 'stucco' ? 'stucco' : 'brick';
  // `void`: the matt dark lining of an open retail bay (buildingRecipe/retailSlot.ts), a flat authored colour.
  return (mesh: T.Mesh): string => {
    const surface = mesh.userData.surface as string;
    // A block-face return's stated render (blockFace/returnGrid.ts) names its own slot.
    if (typeof mesh.userData.returnSlot === 'string') return mesh.userData.returnSlot;
    if (surface === 'roof') return (mesh.material as T.MeshStandardMaterial).color.getHSL({h: 0, s: 0, l: 0}).l > 0.36 ? 'bitumen' : roofSlot;
    return ({wall: wallSlot, accent: 'accent', stone: 'stone', trim: 'frame', joinery: 'frame', paint: 'paint', shopRoom: 'paint', door: 'door', shop: 'door', awning: 'door', sign: 'door', signLogo: 'signLogo', glass: 'glass', void: 'paint'} as Record<string, string>)[surface] ?? 'brick';
  };
}

/** Bake `group` through `toFrame` (recipe-local → chunk frame) into material buckets. */
export function groupToBuckets(group: T.Object3D, toFrame: T.Matrix4, slotFor: (mesh: T.Mesh) => string): BucketMap {
  group.updateMatrixWorld(true);
  const buckets: BucketMap = new Map();
  group.traverse(object => {
    if (!(object instanceof T.Mesh)) return;
    if (Array.isArray(object.material)) throw Error('Chunk export requires one material per mesh');
    const material = object.material as T.MeshStandardMaterial;
    const surface = object.userData.surface as string, slot = slotFor(object);
    // A measured tint (painted brick, oudWest.ts) is its own material: the look keeps its colour instead of the brick range.
    const measured = material.userData?.tintSource === 'measured', white: string | undefined = measured ? material.userData?.tintWhitePoint : undefined;
    // A painted block-face return (blockFace/returnGrid.ts, `CHUNK_RETURNS`): its own material, `windowGrid` + `chunkReturn`,
    // and its own metre UVs along the wall (the grid's whole bays). Absent everywhere else, so keys and bytes are unchanged.
    const grid = material.userData?.windowGrid === true && material.userData?.chunkReturn === true;
    // Its own window (returnGrid.ts returnGridExtras): width/bay and height/storey, each grid its own material.
    const ud = material.userData ?? {}, own = grid && typeof ud.windowGridW === 'number' && typeof ud.windowGridH === 'number'
      ? {windowGridW: ud.windowGridW as number, windowGridH: ud.windowGridH as number} : null;
    // Its frame colour (returnGrid.ts returnFrameHex, lane return-ground): with or without its own box.
    const frame = grid && typeof ud.windowGridFrame === 'string' ? {windowGridFrame: ud.windowGridFrame as string} : null;
    // A furnished shop room behind the display glass (blockFace/shopRooms.ts): the paint slot, its own material (`<hex>_paint_room`,
    // `canalhouseSurface: 'shopRoom'`) so the geometry audit can tell an interior from a wall. Absent everywhere else.
    const signLogo = object.userData.signLogo as import('../buildingRecipe/signLogos.ts').SignLogoSpec | undefined;
    const key = signLogo
      ? `signLogo_${signLogo.slug}_${signLogo.colour.replace('#', '').toLowerCase()}`
      : `${material.color.getHexString()}_${slot}${measured ? '_measured' : ''}${white ? `_wp${white.replace('#', '')}` : ''}${grid ? '_return' : ''}${own ? `_g${own.windowGridW}_${own.windowGridH}` : ''}${frame ? `_f${frame.windowGridFrame.replace('#', '')}` : ''}${surface === 'shopRoom' ? '_room' : ''}`;
    let bucket = buckets.get(key);
    if (!bucket) { bucket = {key, slot, tint: '#' + material.color.getHexString(), surface, positions: [], normals: [], uvs: [], ...(measured ? {tintSource: 'measured' as const} : {}), ...(white ? {tintWhitePoint: white} : {}), ...(grid ? {chunkReturn: true as const} : {}), ...(own ?? {}), ...(frame ?? {}), ...(signLogo ? {signLogo} : {})}; buckets.set(key, bucket); }
    const geometry: T.BufferGeometry = (object.geometry.index ? object.geometry.toNonIndexed() : object.geometry.clone())
      .applyMatrix4(new T.Matrix4().multiplyMatrices(toFrame, object.matrixWorld));
    if (!geometry.getAttribute('normal')) geometry.computeVertexNormals();
    const positions = geometry.getAttribute('position').array;
    if ((grid || signLogo) && geometry.getAttribute('uv')) bucket.uvs.push(...Array.from(geometry.getAttribute('uv').array as ArrayLike<number>));
    else if (slot === 'glass') bucket.uvs.push(...paneUvs(positions));
    else if (surface === 'roof') bucket.uvs.push(...Array.from(canalhouseRoofUvs(geometry, 1).array));
    else bucket.uvs.push(...metreBoxUvs(positions));
    bucket.positions.push(...Array.from(positions));
    bucket.normals.push(...Array.from(geometry.getAttribute('normal').array));
    geometry.dispose();
  });
  return buckets;
}

export const triangleCount = (buckets: BucketMap): number => [...buckets.values()].reduce((s, b) => s + b.positions.length / 9, 0);

export function boundsOf(buckets: BucketMap): {min: number[]; max: number[]} {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const b of buckets.values()) for (let i = 0; i < b.positions.length; i++) {
    const k = i % 3; min[k] = Math.min(min[k], b.positions[i]); max[k] = Math.max(max[k], b.positions[i]);
  }
  return {min: min.map(v => +v.toFixed(3)), max: max.map(v => +v.toFixed(3))};
}
