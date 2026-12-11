/**
 * Browser adapter for the kit tenant dress (kitDress.ts, `?kitDress=1`): called from signature-landmarks-source.js
 * `_dress` around the city look's `apply` for a street chunk. `scanKitChunk` reads the GLB materials before the city
 * look replaces them (which pands carry a baked shopfront, which meshes are glass); `dressKitChunk` writes the rooms into
 * the dressed glass and gives the chunk's other slot meshes a neutral `accent`, so the glass still merges with its
 * siblings (landmarkBatch.ts mergeSiblingsByMaterial groups by attribute layout): no extra draw.
 */
import { liveShopOf, type ShopTemplateTable } from './kitRetail.ts';
import { planKitRooms, shopFacings, writeKitRooms, type KitShop, type PandRange, type ShopFacing } from './kitDress.ts';
import { SHOP_ROOM_LAYERS } from '../look/shopRoomAtlas.ts';

let table: ShopTemplateTable | null = null;
let tableReady: Promise<ShopTemplateTable | null> | null = null;
/** The live retail table (shop-templates.json), fetched once. */
export function kitDressTable(url: string): Promise<ShopTemplateTable | null> {
  return (tableReady ??= fetch(url).then(r => (r.ok ? r.json() : null)).then(t => (table = t)).catch(() => null));
}
export function installKitDressTable(t: ShopTemplateTable | null): void { table = t; }

export interface KitChunkScan { glass: any[]; shopPands: Set<number>; facings: Map<number, ShopFacing[]> }

/** Before the city look: the glass meshes and the pands with a baked shopfront (`canalhouseSurface: 'shop'`). */
export function scanKitChunk(scene: any): KitChunkScan {
  const glass: any[] = [], shopPands = new Set<number>(), shop: { positions: ArrayLike<number>; index: ArrayLike<number> | null; ranges: PandRange[] }[] = [];
  scene.traverse((o: any) => {
    if (!o.isMesh || Array.isArray(o.material)) return;
    const ud = o.material?.userData ?? {}, ranges = o.geometry?.userData?.pandRanges as PandRange[] | undefined, pos = o.geometry?.getAttribute('position');
    if (ud.materialSlot === 'glass' && ranges?.length) glass.push(o);
    if (ud.canalhouseSurface === 'shop' && ranges?.length && pos && !pos.isInterleavedBufferAttribute) {
      for (const [p] of ranges) shopPands.add(p);
      shop.push({ positions: pos.array, index: o.geometry.getIndex()?.array ?? null, ranges });
    }
  });
  return { glass, shopPands, facings: shop.length ? shopFacings(shop) : new Map() };
}

export interface KitDressReport { pands: number; runs: number; vertices: number }

/**
 * After the city look: rooms in the shop pands' ground glass. `chunkPands[i].buildingId` is pand index i's BAG id;
 * `roomBase` the first shop-room layer. Sets the slot look's `shopRoomRange` uniform (`uniforms`) when anything is dressed.
 */
export function dressKitChunk(THREE: any, scene: any, scan: KitChunkScan, chunkPands: readonly { buildingId?: string }[], roomBase: number, uniforms?: { shopRoomRange?: { value: number[] } }): KitDressReport {
  const report: KitDressReport = { pands: 0, runs: 0, vertices: 0 };
  if (!table || !scan.glass.length || !scan.shopPands.size) return report;
  const shops = new Map<number, KitShop | null>();
  const shopOf = (p: number): KitShop | null => {
    if (!shops.has(p)) {
      const id = chunkPands[p]?.buildingId;
      const live = id && scan.shopPands.has(p) ? liveShopOf(table!, id) : null;
      shops.set(p, live ? { template: live.template } : null);
    }
    return shops.get(p)!;
  };
  const dressed: any[] = [];
  for (const mesh of scan.glass) {
    const g = mesh.geometry, pos = g.getAttribute('position'), layer = g.getAttribute('layer'), tint = g.getAttribute('tint'), uv = g.getAttribute('uv');
    if (!pos || !layer || !tint || !uv || pos.isInterleavedBufferAttribute || uv.isInterleavedBufferAttribute) continue;
    const plan = planKitRooms({ positions: pos.array, index: g.getIndex()?.array ?? null }, g.userData.pandRanges, shopOf, {}, scan.facings);
    if (!plan.writes.size) continue;
    let accent = g.getAttribute('accent');
    if (!accent) g.setAttribute('accent', accent = new THREE.BufferAttribute(new Uint8Array(pos.count * 4).fill(255), 4, true));
    writeKitRooms(plan, roomBase, { layer: layer.array, tint: tint.array, accent: accent.array, uv: uv.array });
    layer.needsUpdate = tint.needsUpdate = accent.needsUpdate = uv.needsUpdate = true;
    report.runs += plan.runs.length; report.vertices += plan.writes.size;
    report.pands += new Set(plan.runs.map(r => r.pand)).size;
    dressed.push(mesh);
  }
  if (!dressed.length) return report;
  // Same layout for every slot mesh of the chunk, so the dressed glass merges with its material's siblings.
  scene.traverse((o: any) => {
    const g = o.isMesh ? o.geometry : null;
    if (g?.getAttribute('layer') && !g.getAttribute('accent')) g.setAttribute('accent', new THREE.BufferAttribute(new Uint8Array(g.getAttribute('position').count * 4).fill(255), 4, true));
  });
  if (uniforms?.shopRoomRange) uniforms.shopRoomRange.value = [roomBase, roomBase + SHOP_ROOM_LAYERS];
  return report;
}
