// Browser adapter (Storefronts 2.0): zero-scan runtime attachment for custom-geometry windows.
// Eliminates main-thread `imported.traverse` glass-soup scanning completely (0 ms scan in `_add`).
// Uses pre-extracted openings from `retail-fits.json` or offline `retail-apertures.json` (extract-glb-apertures.ts),
// matches live tenants from `shop-templates.json` (`liveShopOf`), and registers parallax interior + aperture-safe
// signage into the shared `ApertureBatch` (<= 2 draw calls city-wide).
import { retailFitOn } from './flag.js';
import { hasRetailFit, retailFitMesh, storedOpenings } from './overlay.js';
import { buildApertureGeometry, type ApertureItem } from './apertureFit.js';
import type { ApertureBatch } from './apertureBatch.js';
import type { ShopAperture } from './types.js';
import { retailLogoLayer } from '../retailLogos.js';
import { shopRoomBase } from '../retailPages.js';
import { liveShopOf, type LiveShop, type ShopTemplateTable } from '../kitRetail/kitRetail.js';
import { RETAIL_CHAINS } from '../retailChains.js';
import { TEMPLATE_LOOKS, type RetailTemplate } from '../retailTemplates.js';

let extractedApertures: Record<string, ShopAperture[]> = {};
let liveShopTable: ShopTemplateTable | null = null;

/** Install pre-extracted offline apertures (`public/canal-drive/retail-apertures.json`) at startup. */
export function installRetailApertures(data: { models?: Record<string, ShopAperture[]> } | null | undefined): void {
  extractedApertures = data?.models ?? {};
}

/** Install the live `shop-templates.json` extract so custom-geometry apertures match real tenants & signage. */
export function installRetailApertureTemplates(table: ShopTemplateTable | null | undefined): void {
  liveShopTable = table ?? null;
}

/** Pre-extracted openings for `modelId` from either staged fits or offline `retail-apertures.json`. */
export function openingsForModel(modelId: string): readonly ShopAperture[] | null {
  return storedOpenings(modelId) ?? extractedApertures[modelId] ?? null;
}

/** Match each custom-geometry opening to its live tenant on `suppressOsmIds` (within 6 m or by street-chunk pand index). */
function matchLiveTenants(
  ops: readonly ShopAperture[],
  suppressOsmIds: readonly string[] | undefined,
  toNative: (lng: number, lat: number) => [number, number],
): ApertureItem[] {
  if (!liveShopTable || !suppressOsmIds?.length) {
    return ops.map(op => ({ op, template: 'boutique' }));
  }
  const byPandIdx = new Map<number, LiveShop>();
  const shops: Array<{ shop: LiveShop; pt: [number, number]; pandIdx: number }> = [];
  for (let i = 0; i < suppressOsmIds.length; i++) {
    const shop = liveShopOf(liveShopTable, suppressOsmIds[i], k => RETAIL_CHAINS[k]?.word);
    if (!shop) continue;
    byPandIdx.set(i, shop);
    shops.push({ shop, pt: toNative(shop.at[0], shop.at[1]), pandIdx: i });
  }
  if (!shops.length) return ops.map(op => ({ op, template: 'boutique' }));

  // Assign each opening to its matching pand's shop (exact pand index on streetChunks, else nearest within 6 m)
  const assignments = ops.map(op => {
    let hit: LiveShop | undefined = op.pand !== undefined ? byPandIdx.get(op.pand) : undefined;
    if (!hit) {
      let bestD = 6.0;
      for (const s of shops) {
        const d = Math.hypot(s.pt[0] - op.base[0], s.pt[1] - op.base[2]);
        if (d < bestD) { bestD = d; hit = s.shop; }
      }
    }
    return { op, shop: hit };
  });

  // Pick the widest bay per live shop as `isPrimary = true` (1 aperture-safe sign per tenant run)
  const primaryForShop = new Map<LiveShop, ShopAperture>();
  for (const { op, shop } of assignments) {
    if (!shop) continue;
    const prev = primaryForShop.get(shop);
    if (!prev || op.widthM > prev.widthM) primaryForShop.set(shop, op);
  }

  return assignments.map(({ op, shop }) => {
    if (!shop) return { op, template: 'boutique' };
    const chain = shop.chainKey ? RETAIL_CHAINS[shop.chainKey] : undefined;
    const look = TEMPLATE_LOOKS[shop.template as RetailTemplate];
    const isPrimary = primaryForShop.get(shop) === op;
    const signName = shop.word ?? (look?.word && look.word !== 'name' ? look.word : undefined);
    const ink = chain?.letters ?? look?.letters ?? '#f2ede2';
    const bg = chain?.fascia ?? look?.fascia ?? '#222428';
    return {
      op,
      template: shop.template,
      ...(isPrimary && signName ? { sign: { name: signName, ink, bg, isPrimary: true } } : {}),
    };
  });
}

/**
 * Attach custom-geometry storefront interiors with 0 ms main-thread vertex scanning.
 * When `apertureBatch` is provided and `modelId` has offline apertures, registers parallax interiors + aperture-safe
 * signage into the shared `ApertureBatch` (`<= 2` draw calls city-wide).
 */
export function attachRetailFit(
  THREE: any,
  spec: { id: string; template?: string; suppressOsmIds?: readonly string[] },
  imported: any,
  toMercator: any,
  mercatorOf: (lng: number, lat: number) => { x: number; y: number; z: number },
  apertureBatch?: ApertureBatch | null,
): number {
  if (!retailFitOn()) return 0;
  const ops = openingsForModel(spec.id);
  if (!ops || !ops.length) return 0;

  const v = new THREE.Vector3();
  const inv = new THREE.Matrix4().copy(toMercator).multiply(imported.matrix).invert();
  const toNative = (lng: number, lat: number): [number, number] => {
    const c = mercatorOf(lng, lat);
    v.set(c.x, c.y, c.z).applyMatrix4(inv);
    return [v.x, v.z];
  };

  // Path A: Shared ApertureBatch with arch-clipped Parallax Interior + Aperture-Safe Signage (inset -12 mm behind mullions)
  if (apertureBatch && !hasRetailFit(spec.id)) {
    const logoLayer = retailLogoLayer();
    const roomLayerBase = logoLayer + shopRoomBase();
    const items = matchLiveTenants(ops, spec.suppressOsmIds, toNative);
    const data = buildApertureGeometry(items, roomLayerBase, undefined, logoLayer);
    if (!data.triangles) return 0;
    const matrixInParent = new THREE.Matrix4().copy(toMercator).multiply(imported.matrix);
    apertureBatch.addData(spec.id, data, matrixInParent);
    return data.triangles;
  }

  // Path B: Curated staged fits (retail-fits.json), using pre-stored openings only (zero main-thread mesh scan)
  if (!hasRetailFit(spec.id)) return 0;
  const r = retailFitMesh(spec.id, null, [0, 0], toNative);
  if (!r) return 0;

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(r.mesh.positions, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(r.mesh.normals, 3));
  g.setAttribute('color', new THREE.BufferAttribute(r.mesh.colors, 3));
  g.setIndex(new THREE.BufferAttribute(Uint32Array.from({ length: r.mesh.positions.length / 3 }, (_, i) => i), 1));
  if (r.pandRanges.length) g.userData.pandRanges = r.pandRanges;
  const mesh = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }));
  mesh.name = 'retail-fit';
  mesh.userData.retailFit = r.placed;
  imported.add(mesh);
  return r.mesh.triangles;
}
