// Browser adapter (Storefronts 2.0): zero-scan runtime attachment for custom-geometry windows.
// Eliminates main-thread `imported.traverse` glass-soup scanning completely (0 ms scan in `_add`).
// Uses pre-extracted openings from `retail-fits.json` or offline `retail-apertures.json` (extract-glb-apertures.ts),
// matches live tenants from `shop-templates.json` (`liveShopOf`), and registers parallax interior + aperture-safe
// signage into the shared `ApertureBatch` (<= 2 draw calls city-wide).
import { retailFitOn } from './flag.js';
import { hasRetailFit, retailFitMesh, storedOpenings } from './overlay.js';
import { buildApertureGeometry, tenantRuns, type ApertureItem } from './apertureFit.js';
import { chainFrontKey, chainFrontStyle } from '../retailChainFront.js';
import type { ApertureBatch } from './apertureBatch.js';
import type { ShopAperture } from './types.js';
import { retailLogoLayer } from '../retailLogos.js';
import { shopRoomBase } from '../retailPages.js';
import { liveShopOf, pandKey, type LiveShop, type ShopTemplateTable } from '../kitRetail/kitRetail.js';
import { RETAIL_CHAINS } from '../retailChains.js';
import { TEMPLATE_LOOKS, type RetailTemplate } from '../retailTemplates.js';
import { retailPilotOn } from './curatedTenants.js';

type UnitSpanRow = readonly [number, number, number, number, number, string?];
export type ApertureShopTemplateTable = ShopTemplateTable & {
  units?: Record<string, readonly UnitSpanRow[]>;
};

let extractedApertures: Record<string, ShopAperture[]> = {};
let liveShopTable: ApertureShopTemplateTable | null = null;

/** Install pre-extracted offline apertures (`public/canal-drive/retail-apertures.json`) at startup. */
export function installRetailApertures(data: { models?: Record<string, ShopAperture[]> } | null | undefined): void {
  extractedApertures = data?.models ?? {};
}

/** Install the live `shop-templates.json` extract so custom-geometry apertures match real tenants & signage. */
export function installRetailApertureTemplates(table: ApertureShopTemplateTable | null | undefined): void {
  liveShopTable = table ?? null;
}

/** True once both `retail-apertures.json` and `shop-templates.json` have been installed. */
export function retailAperturesReady(): boolean {
  return !!liveShopTable && Object.keys(extractedApertures).length > 0;
}

/** Pre-extracted openings for `modelId` from either staged fits or offline `retail-apertures.json`. */
export function openingsForModel(modelId: string): readonly ShopAperture[] | null {
  return storedOpenings(modelId) ?? extractedApertures[modelId] ?? null;
}

/** 2D distance from point `(px, pz)` to line segment `(ax, az)-(bx, bz)`. */
function distToSegment2D(px: number, pz: number, ax: number, az: number, bx: number, bz: number): number {
  const dx = bx - ax, dz = bz - az;
  const lenSq = dx * dx + dz * dz;
  if (lenSq <= 1e-9) return Math.hypot(px - ax, pz - az);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / lenSq));
  return Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
}

type TenantMatch = {
  key: string;
  template: string;
  word?: string;
  chainKey?: string;
  mid: [number, number];
  pandIdx: number;
  seg?: [[number, number], [number, number]];
  /** Curated tenants: openings averaged into `mid` so far. */
  n?: number;
};

export const APERTURE_FIT_LIMITS = {
  /** Narrower than this is a residential/historic sash window or door light, not a shopfront vitrine. */
  minWidthM: 1.5,
  /** Wider than this is a theatre foyer, hotel lobby, or office curtain wall, not a single shop bay. */
  maxWidthM: 12.0,
  /** Double-height curtain wall / atrium area cap (m2). */
  maxAreaM2: 45.0,
} as const;

/** Geometric guardrail: only shop-bay-sized openings accept auto-matched retail interiors/signs. */
export function isShopApertureEligible(op: Pick<ShopAperture, 'widthM' | 'areaM2'>): boolean {
  return (
    op.widthM >= APERTURE_FIT_LIMITS.minWidthM &&
    op.widthM <= APERTURE_FIT_LIMITS.maxWidthM &&
    op.areaM2 <= APERTURE_FIT_LIMITS.maxAreaM2
  );
}

/**
 * Policy gate for auto-matched ApertureBatch retail on bespoke GLBs:
 *  - Block-face street chunks (`chunk-face-*` / `chunkPands`) already bake their own shopfronts & signs -> skip.
 *  - Bespoke GLBs are default OFF (venues, museums, hotels, churches, and hand-signed shops must never have generic
 *    retail punched into arbitrary ground-floor glass) unless either:
 *      1. the catalogue spec explicitly opts in (`retailApertures: true`), or
 *      2. the GLB builder explicitly tagged tenant glass (`isShopGlass: true`).
 */
export function selectAutoRetailApertures(
  spec: { id: string; chunkPands?: unknown; retailApertures?: boolean },
  ops: readonly ShopAperture[],
): ShopAperture[] {
  if (spec.chunkPands || spec.id.startsWith('chunk-face-')) return [];
  const scoped = spec.retailApertures ? ops : ops.filter(op => op.isShopGlass === true);
  // A pilot (allow entry without `approved`) stays the model's glass unless the page asks for pilots.
  const shown = scoped.some(op => op.pilot) && !retailPilotOn() ? scoped.filter(op => !op.pilot) : scoped;
  return shown.filter(isShopApertureEligible);
}

/**
 * A pand point tenant (one shop on the pand, no unit spans) fills only the panes near it: those within
 * POINT_TENANT_REACH_M of the pane closest to its point. A block that is one pand (Heinekenplein, Plein '40-'45)
 * would otherwise letter one chemist into all 24 windows of a 70 m front (hidden shops plan, 2026-12-25).
 */
export const POINT_TENANT_REACH_M = 9;

function pruneToPointReach(assignments: Array<{ op: ShopAperture; tenant: TenantMatch }>): void {
  const nearest = new Map<TenantMatch, ShopAperture>();
  for (const a of assignments) {
    if (a.tenant.seg) continue;
    const prev = nearest.get(a.tenant);
    const d = (o: ShopAperture) => Math.hypot(a.tenant.mid[0] - o.base[0], a.tenant.mid[1] - o.base[2]);
    if (!prev || d(a.op) < d(prev)) nearest.set(a.tenant, a.op);
  }
  for (let i = assignments.length - 1; i >= 0; i--) {
    const { op, tenant } = assignments[i];
    const c = nearest.get(tenant);
    if (c && Math.hypot(op.base[0] - c.base[0], op.base[2] - c.base[2]) > POINT_TENANT_REACH_M) assignments.splice(i, 1);
  }
}

/** Match each custom-geometry opening to its live tenant on `suppressOsmIds` (unit spans first, then pand points). */
export function matchLiveTenants(
  ops: readonly ShopAperture[],
  suppressOsmIds: readonly string[] | undefined,
  toNative: (lng: number, lat: number) => [number, number],
  table: ApertureShopTemplateTable | null = liveShopTable,
): ApertureItem[] {
  const eligibleOps = ops.filter(isShopApertureEligible);
  // Hand-named tenants (curatedTenants.ts) need no live table: one tenant per name, its middle at its openings' middle.
  const curated = new Map<string, TenantMatch>();
  for (const op of eligibleOps) {
    if (!op.tenant) continue;
    const key = `curated:${op.tenant.name}`, c = curated.get(key);
    if (c) { c.n = (c.n ?? 1) + 1; c.mid = [c.mid[0] + (op.base[0] - c.mid[0]) / c.n, c.mid[1] + (op.base[2] - c.mid[1]) / c.n]; }
    else curated.set(key, { key, template: op.tenant.template, word: op.tenant.name, mid: [op.base[0], op.base[2]], pandIdx: op.pand ?? -1, n: 1 });
  }
  if (!curated.size && (!table || !suppressOsmIds?.length || !eligibleOps.length)) return [];

  const byPandIdx = new Map<number, TenantMatch>();
  const unitTenants: TenantMatch[] = [];
  const pointTenants: TenantMatch[] = [];

  for (let i = 0; table && suppressOsmIds && i < suppressOsmIds.length; i++) {
    const key = pandKey(suppressOsmIds[i]);
    const unitRows = table.units?.[key];
    if (unitRows && unitRows.length > 0) {
      for (let uIdx = 0; uIdx < unitRows.length; uIdx++) {
        const u = unitRows[uIdx];
        const template = table.templates[u[0]];
        if (!template) continue;
        const raw = u[5]?.trim() || undefined;
        const chainKey = raw?.startsWith('@') ? raw.slice(1) : undefined;
        const word = chainKey ? RETAIL_CHAINS[chainKey]?.word : raw;
        const p0 = toNative(u[1], u[2]);
        const p1 = toNative(u[3], u[4]);
        unitTenants.push({
          key: `${key}:u${uIdx}`,
          template,
          ...(word ? { word } : {}),
          ...(chainKey ? { chainKey } : {}),
          mid: [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2],
          pandIdx: i,
          seg: [p0, p1],
        });
      }
      continue;
    }

    const shop: LiveShop | null = liveShopOf(table, suppressOsmIds[i], k => RETAIL_CHAINS[k]?.word);
    if (!shop) continue;
    const pt = toNative(shop.at[0], shop.at[1]);
    const t: TenantMatch = {
      key,
      template: shop.template,
      ...(shop.word ? { word: shop.word } : {}),
      ...(shop.chainKey ? { chainKey: shop.chainKey } : {}),
      mid: pt,
      pandIdx: i,
    };
    byPandIdx.set(i, t);
    pointTenants.push(t);
  }
  if (!unitTenants.length && !pointTenants.length && !curated.size) return [];

  // Assign each opening to its matching unit span (within 6.5 m, same pand when known) or its own pand's shop.
  const assignments: Array<{ op: ShopAperture; tenant: TenantMatch }> = [];
  for (const op of eligibleOps) {
    let hit: TenantMatch | undefined = op.tenant ? curated.get(`curated:${op.tenant.name}`) : undefined;
    if (!hit && unitTenants.length) {
      let bestD = 6.5;
      for (const u of unitTenants) {
        if (op.pand !== undefined && op.pand !== u.pandIdx) continue;
        const d = distToSegment2D(op.base[0], op.base[2], u.seg![0][0], u.seg![0][1], u.seg![1][0], u.seg![1][1]);
        if (d < bestD) { bestD = d; hit = u; }
      }
    }
    // Landmark safeguard (plan 2026-12-17): exact tenant or nothing. The opening's own pand's shop, never the nearest
    // shop within 8 m of some other pand; an opening with no pand of its own shows the model's glass as built.
    if (!hit && op.pand !== undefined) hit = byPandIdx.get(op.pand);
    if (hit) assignments.push({ op, tenant: hit });
  }
  if (!assignments.length) return [];
  pruneToPointReach(assignments);
  if (!assignments.length) return [];

  // Pick one primary bay per tenant (closest to the tenant midpoint among its street-facing bays, preferring wider bays).
  const primaryForTenant = new Map<string, { op: ShopAperture; score: number }>();
  for (const { op, tenant } of assignments) {
    const dist = Math.hypot(tenant.mid[0] - op.base[0], tenant.mid[1] - op.base[2]);
    // Lower score wins: prefer bays >= 1.6 m wide near the center of the tenant span.
    const widthPenalty = op.widthM < 1.6 ? 10 : 0;
    const score = dist + widthPenalty - Math.min(op.widthM, 4) * 0.25;
    const prev = primaryForTenant.get(tenant.key);
    if (!prev || score < prev.score) primaryForTenant.set(tenant.key, { op, score });
  }

  const runs = tenantRuns(assignments, a => a.tenant.key);
  return assignments.map((a) => {
    const { op, tenant } = a;
    const chain = tenant.chainKey ? RETAIL_CHAINS[tenant.chainKey] : undefined;
    const run = runs.get(a);
    // The chain's own front (retailChainFront.ts, `?chainFronts=0` off): its board colour and height in the top of the pane.
    const front = chainFrontStyle(chainFrontKey({ template: tenant.template, ...(tenant.chainKey ? { brand: tenant.chainKey } : {}) }));
    const chainBand = front && front.fascia.mount !== 'letters' ? { hex: front.fascia.bandHex ?? chain?.fascia ?? TEMPLATE_LOOKS[tenant.template as RetailTemplate]?.fascia ?? front.frame.hex, heightM: front.fascia.heightM } : undefined;
    const look = TEMPLATE_LOOKS[tenant.template as RetailTemplate];
    const isPrimary = primaryForTenant.get(tenant.key)?.op === op;
    const signName = tenant.word ?? (look?.word && look.word !== 'name' ? look.word : undefined);
    const ink = chain?.letters ?? look?.letters ?? '#f2ede2';
    const bg = chain?.fascia ?? look?.fascia ?? '#222428';
    return {
      op,
      template: tenant.template,
      ...(isPrimary && signName && !op.hostSign ? { sign: { name: signName, ink, bg: chainBand?.hex ?? bg, isPrimary: true } } : {}),
      ...(run ? { run } : {}),
      ...(chainBand ? { chainBand } : {}),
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
  spec: { id: string; template?: string; suppressOsmIds?: readonly string[]; chunkPands?: unknown; retailApertures?: boolean },
  imported: any,
  toMercator: any,
  mercatorOf: (lng: number, lat: number) => { x: number; y: number; z: number },
  apertureBatch?: ApertureBatch | null,
): number {
  if (!retailFitOn()) return 0;
  // Block-face street chunks already bake their own shopfronts, signs and brand logos (and lift vertices per-pand
  // onto ground relief in _applyChunkPandBases), so ApertureBatch must not overlay duplicate signs/bands on them.
  if (spec.chunkPands || spec.id.startsWith('chunk-face-')) return 0;
  const ops = openingsForModel(spec.id);
  if (!ops || !ops.length) return 0;

  const isCuratedFit = hasRetailFit(spec.id);
  const autoOps = apertureBatch && !isCuratedFit ? selectAutoRetailApertures(spec, ops) : [];
  if (!isCuratedFit && !autoOps.length) return 0;

  const v = new THREE.Vector3();
  imported.updateMatrix?.();
  const inv = new THREE.Matrix4().copy(toMercator).multiply(imported.matrix).invert();
  const toNative = (lng: number, lat: number): [number, number] => {
    const c = mercatorOf(lng, lat);
    v.set(c.x, c.y, c.z).applyMatrix4(inv);
    return [v.x, v.z];
  };

  // Path A: Shared ApertureBatch with arch-clipped Parallax Interior + Aperture-Safe Signage (+12 mm proud of opaque glass, behind 3D mullions)
  // Opt-in only on bespoke GLBs (requires `spec.retailApertures === true` or builder-tagged `isShopGlass` apertures).
  if (apertureBatch && !isCuratedFit) {
    const logoLayer = retailLogoLayer();
    const roomLayerBase = logoLayer + shopRoomBase();
    const items = matchLiveTenants(autoOps, spec.suppressOsmIds, toNative);
    if (!items.length) return 0;
    const data = buildApertureGeometry(items, roomLayerBase, undefined, logoLayer);
    if (!data.triangles) return 0;
    const matrixInParent = new THREE.Matrix4().copy(toMercator).multiply(imported.matrix);
    apertureBatch.addData(spec.id, data, matrixInParent);
    return data.triangles;
  }

  // Path B: Curated staged fits (retail-fits.json), using pre-stored openings only (zero main-thread mesh scan)
  if (!isCuratedFit) return 0;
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
