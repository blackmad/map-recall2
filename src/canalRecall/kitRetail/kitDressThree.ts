/**
 * Browser adapter for the kit tenant dress (kitDress.ts, `?kitDress=1`): called from signature-landmarks-source.js
 * `_dress` around the city look's `apply` for a street chunk. `scanKitChunk` reads the GLB materials before the city
 * look replaces them (which pands carry a baked shopfront, which meshes are glass); `dressKitChunk` writes the rooms into
 * the dressed glass and gives the chunk's other slot meshes a neutral `accent`, so the glass still merges with its
 * siblings (landmarkBatch.ts mergeSiblingsByMaterial groups by attribute layout): no extra draw.
 */
import { kitShopOf, type KitShopTable } from './kitShop.ts';
import { planKitRooms, shopFacings, writeKitRooms, type KitShop, type PandRange, type ShopFacing } from './kitDress.ts';
import { shopRoomLayers } from '../look/shopRoomAtlas.ts';
import { positionsOf } from '../rendererShared/fastBounds.ts';

let table: KitShopTable | null = null;
let tableReady: Promise<KitShopTable | null> | null = null;
/** The live retail table (shop-templates.json), fetched once. */
export function kitDressTable(url: string): Promise<KitShopTable | null> {
  return (tableReady ??= fetch(url).then(r => (r.ok ? r.json() : null)).then(t => (table = t)).catch(() => null));
}
export function installKitDressTable(t: KitShopTable | null): void { table = t; }

/**
 * A mesh's positions in the scene root's frame, metres, as a flat xyz array: a meshopt GLB carries interleaved, quantised
 * positions with the dequantising scale on the node (KHR_mesh_quantization), so the raw attribute is not metres.
 */
function flat(mesh: any, rootInverse: any): Float32Array {
  const attr = mesh.geometry.getAttribute('position');
  const m = mesh.matrixWorld.clone().premultiply(rootInverse), e = m.elements;
  const out = new Float32Array(attr.count * 3), p = positionsOf(attr);
  for (let i = 0; i < attr.count; i++) {
    const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2];
    out[i * 3] = e[0] * x + e[4] * y + e[8] * z + e[12];
    out[i * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
    out[i * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
  }
  return out;
}

export interface KitChunkScan { glass: any[]; shopPands: Set<number>; facings: Map<number, ShopFacing[]> }

/**
 * Before the city look: the glass meshes and the pands with a baked shopfront (`canalhouseSurface: 'shop'`). A pand
 * that carries a retail slot (`canalhouseSurface: 'void'`, buildingRecipe/retailSlot.ts) is never a kit shop pand: the
 * live retail-bay layer draws its shop, so the kit dress stays off it.
 */
export function scanKitChunk(scene: any): KitChunkScan {
  scene.updateMatrixWorld(true);
  const rootInverse = scene.matrixWorld.clone().invert();
  const glass: any[] = [], shopPands = new Set<number>(), slotPands = new Set<number>(), shop: { positions: ArrayLike<number>; index: ArrayLike<number> | null; ranges: PandRange[] }[] = [];
  scene.traverse((o: any) => {
    if (!o.isMesh || Array.isArray(o.material)) return;
    const ud = o.material?.userData ?? {}, ranges = o.geometry?.userData?.pandRanges as PandRange[] | undefined, pos = o.geometry?.getAttribute('position');
    if (ud.materialSlot === 'glass' && ranges?.length) glass.push(o);
    if (ud.canalhouseSurface === 'void' && ranges?.length) for (const [p] of ranges) slotPands.add(p);
    if (ud.canalhouseSurface === 'shop' && ranges?.length && pos) {
      for (const [p] of ranges) shopPands.add(p);
      shop.push({ positions: flat(o, rootInverse), index: o.geometry.getIndex()?.array ?? null, ranges });
    }
  });
  for (const p of slotPands) shopPands.delete(p);
  return { glass, shopPands, facings: shop.length ? shopFacings(shop) : new Map() };
}

export interface KitDressReport { pands: number; runs: number; vertices: number; /** Inputs seen, for diagnosis: glass meshes, shop pands, live table loaded. */ glass?: number; shopPands?: number; table?: boolean }

/**
 * After the city look: rooms in the shop pands' ground glass. `chunkPands[i].buildingId` is pand index i's BAG id;
 * `roomBase` the first shop-room layer. Sets the slot look's `shopRoomRange` uniform (`uniforms`) when anything is dressed.
 */
export function dressKitChunk(THREE: any, scene: any, scan: KitChunkScan, chunkPands: readonly { buildingId?: string }[], roomBase: number, uniforms?: { shopRoomRange?: { value: number[] } }): KitDressReport {
  let out: KitDressReport = { pands: 0, runs: 0, vertices: 0, glass: scan.glass.length, shopPands: scan.shopPands.size, table: !!table };
  for (const step of dressKitChunkSteps(THREE, scene, scan, chunkPands, roomBase, uniforms, r => { out = r; })) step();
  return out;
}

/** Sliced version of `dressKitChunk` for `_inTurns`: one step per glass mesh plus final slot layout pass. */
export function dressKitChunkSteps(THREE: any, scene: any, scan: KitChunkScan, chunkPands: readonly { buildingId?: string }[], roomBase: number, uniforms: { shopRoomRange?: { value: number[] } } | undefined, onReport: (r: KitDressReport) => void): (() => void)[] {
  const report: KitDressReport = { pands: 0, runs: 0, vertices: 0, glass: scan.glass.length, shopPands: scan.shopPands.size, table: !!table };
  if (!table || !scan.glass.length || !scan.shopPands.size) {
    return [() => onReport(report)];
  }
  scene.updateMatrixWorld(true);
  const rootInverse = scene.matrixWorld.clone().invert();
  const shops = new Map<number, KitShop | null>();
  const shopOf = (p: number): KitShop | null => {
    if (!shops.has(p)) {
      const id = chunkPands[p]?.buildingId;
      shops.set(p, id && scan.shopPands.has(p) ? kitShopOf(table!, id) : null);
    }
    return shops.get(p)!;
  };
  const dressed: any[] = [];
  const steps: (() => void)[] = scan.glass.map(mesh => () => {
    const g = mesh.geometry, pos = g.getAttribute('position'), layer = g.getAttribute('layer'), tint = g.getAttribute('tint');
    const uv = g.getAttribute('uv');
    if (!pos || !layer || !tint || !uv || layer.isInterleavedBufferAttribute || tint.isInterleavedBufferAttribute) return;
    const plan = planKitRooms({ positions: flat(mesh, rootInverse), index: g.getIndex()?.array ?? null }, g.userData.pandRanges, shopOf, {}, scan.facings);
    if (!plan.writes.size) return;
    let accent = g.getAttribute('accent');
    if (!accent) g.setAttribute('accent', accent = new THREE.BufferAttribute(new Uint8Array(pos.count * 4).fill(255), 4, true));
    const uvs = new Float32Array(pos.count * 2);
    writeKitRooms(plan, roomBase, { layer: layer.array, tint: tint.array, accent: accent.array, uv: uvs });
    for (const v of plan.writes.keys()) uv.setXY(v, uvs[v * 2], uvs[v * 2 + 1]);
    if (uv.isInterleavedBufferAttribute) uv.data.needsUpdate = true;
    layer.needsUpdate = tint.needsUpdate = accent.needsUpdate = true;
    if (!uv.isInterleavedBufferAttribute) uv.needsUpdate = true;
    report.runs += plan.runs.length; report.vertices += plan.writes.size;
    report.pands += new Set(plan.runs.map(r => r.pand)).size;
    dressed.push(mesh);
  });
  steps.push(() => {
    if (dressed.length) {
      scene.traverse((o: any) => {
        const g = o.isMesh ? o.geometry : null;
        if (g?.getAttribute('layer') && !g.getAttribute('accent')) g.setAttribute('accent', new THREE.BufferAttribute(new Uint8Array(g.getAttribute('position').count * 4).fill(255), 4, true));
      });
      if (uniforms?.shopRoomRange) uniforms.shopRoomRange.value = [roomBase, roomBase + shopRoomLayers()];
    }
    onReport(report);
  });
  return steps;
}
