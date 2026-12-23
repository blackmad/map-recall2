/**
 * Utility kiosks (lane bare-walls-20261211, feedback adbec659 "whats this box": pand 0363100012218491, 15 m2, 3.0 m,
 * by the Nicolaas Beetsstraat, drawn as a modern block with a window grid). A small low pand standing free by a street
 * is a transformer house, a gas station kiosk, a bike or bin shed: gardenSheds.ts keeps it whole (a kiosk must never be
 * lost to the shed rule) and the generic facade then gave it house windows.
 *
 * `?utilityKiosk=1` (env UTILITY_KIOSK=1; forwarded to the building worker): such a pand draws as a plain box with a
 * flat lid and one door, no window grid. Off: unchanged.
 */
export const KIOSK_MAX_AREA_M2 = 25;
export const KIOSK_MAX_EAVES_M = 4;
/** Freestanding: no other footprint within this distance (m). */
export const KIOSK_CLEAR_M = 0.5;

export function utilityKioskEnabled(search?: string | null, env?: string | null): boolean {
  const q = search ? /[?&]utilityKiosk=([01])\b/.exec(search)?.[1] : undefined;
  const v = q ?? (env === '0' || env === '1' ? env : undefined);
  return v === '1';
}
let cached: boolean | undefined;
export function utilityKioskOn(): boolean {
  const g = globalThis as { __canalRecallUtilityKiosk?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallUtilityKiosk === 'boolean') return g.__canalRecallUtilityKiosk;
  return (cached ??= utilityKioskEnabled(g.location?.search ?? null, g.process?.env?.UTILITY_KIOSK ?? null));
}

type Pt = readonly [number, number];
const segDist = (p: Pt, a: Pt, b: Pt): number => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2));
  return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t);
};
const inside = (p: Pt, r: readonly Pt[]): boolean => {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > p[1]) !== (r[j][1] > p[1]) && p[0] < (r[j][0] - r[i][0]) * (p[1] - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c;
  return c;
};
/** No vertex of either ring within `clearM` of the other ring's edges, and neither inside the other (metres). */
export function ringsClear(ring: readonly Pt[], others: readonly (readonly Pt[])[], clearM = KIOSK_CLEAR_M): boolean {
  for (const o of others) {
    if (o.length < 2) continue;
    if (ring.some(p => inside(p, o)) || o.some(p => inside(p, ring))) return false;
    for (const p of ring) for (let i = 0; i < o.length; i++) if (segDist(p, o[i], o[(i + 1) % o.length]) <= clearM) return false;
    for (const p of o) for (let i = 0; i < ring.length; i++) if (segDist(p, ring[i], ring[(i + 1) % ring.length]) <= clearM) return false;
  }
  return true;
}

/** Properties that make a small pand something other than a utility box (as gardenSheds.isGardenShed; a shed may be one). */
export function kioskExcluded(p: Record<string, unknown>): boolean {
  return !!(p.allotmentHouse || p.kitWall || p.kitRoof || p.frontCarrier || p.largeTier || p.monumentGable || p.shopTemplate || p.shopKind || p.shopSignature || p.shopChain || p.rowWallOnly || p.gardenRoom || p.shop || p.retailFront)
    || Number(p.minHeight) > 0.5;
}

export type KioskFeature = { properties: Record<string, unknown>; geometry: unknown };
const outer = (geometry: unknown): number[][] | null => { const g = geometry as { type?: string; coordinates?: unknown } | null; return g?.type === 'Polygon' ? (g.coordinates as number[][][])[0] : g?.type === 'MultiPolygon' ? (g.coordinates as number[][][][])[0][0] : null; };
/**
 * Ids of the chunk's utility kiosks: small (< 25 m2), low (eaves 0-4 m), not excluded, and standing free of every other
 * footprint of the chunk and its context by KIOSK_CLEAR_M. `eaves` and `area` are gardenSheds.ts's own measures.
 */
export function kioskIds(features: readonly KioskFeature[], context: readonly KioskFeature[], origin: { lng: number; lat: number }, eaves: (p: Record<string, unknown>) => number | null, area: (ring: number[][]) => number,
  rule: { excluded: (p: Record<string, unknown>) => boolean; maxEavesM: number; maxAreaM2: number } = { excluded: kioskExcluded, maxEavesM: KIOSK_MAX_EAVES_M, maxAreaM2: KIOSK_MAX_AREA_M2 }): Set<string> {
  const out = new Set<string>();
  const kx = 111_320 * Math.cos(origin.lat * Math.PI / 180), ky = 110_540;
  const local = (r: number[][]) => r.map(([lng, lat]) => [(lng - origin.lng) * kx, (lat - origin.lat) * ky] as [number, number]);
  const box = (r: readonly Pt[]) => { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const [x, y] of r) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return [a, b, c, d]; };
  let all: { id: unknown; ring: [number, number][]; box: number[] }[] | null = null;
  for (const f of features) {
    const p = f.properties, ring = outer(f.geometry);
    if (!ring || rule.excluded(p)) continue;
    const e = eaves(p) ?? 0;
    if (!(e > 0 && e < rule.maxEavesM) || !(area(ring) < rule.maxAreaM2)) continue;
    all ??= [...features, ...context].flatMap(g => { const r = outer(g.geometry); if (!r) return []; const l = local(r); return [{ id: g.properties.id, ring: l, box: box(l) }]; });
    const mine = local(ring), [a, b, c, d] = box(mine), m = KIOSK_CLEAR_M + 0.01;
    const near = all.filter(o => o.id !== p.id && o.box[0] <= c + m && o.box[2] >= a - m && o.box[1] <= d + m && o.box[3] >= b - m).map(o => o.ring);
    if (ringsClear(mine, near)) out.add(String(p.id));
  }
  return out;
}

/** The kiosk's walls: the plain wall cell on every bay but one door; no window grid, no 3D window extras. */
export function asUtilityKiosk<B extends { bare?: boolean; plainWalls?: boolean; plainLayer?: number; layers?: { upper: number; ground: number; door: number }; extras?: boolean; oneDoor?: boolean }>(b: B): B {
  if (b.plainLayer === undefined || !b.layers) return b;
  // The door bay is the building's own door cell (its door, and in the modern cell one window beside it); every other
  // bay is the plain wall cell. No atlas cell holds a door alone (facadeCells.ts): what the kit cannot say yet.
  return { ...b, bare: false, plainWalls: false, layers: { upper: b.plainLayer, ground: b.plainLayer, door: b.layers.door }, extras: false, oneDoor: true };
}
