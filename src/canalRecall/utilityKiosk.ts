/**
 * Utility kiosks (lane bare-walls-20261211, feedback adbec659 "whats this box": pand 0363100012218491, 15 m2, 3.0 m,
 * by the Nicolaas Beetsstraat, drawn as a modern block with a window grid). A small low pand standing free by a street
 * is a transformer house, a gas station kiosk, a bike or bin shed: gardenSheds.ts keeps it whole (a kiosk must never be
 * lost to the shed rule) and the generic facade then gave it house windows.
 *
 * Such a pand draws as the street photos show them: a painted sheet-steel box, a pale flat roof that sticks out, one
 * door, no window grid. On by default since 2026-12-23 (feedback 3307ab81, the kiosk with posters on the Ferdinand Bolstraat
 * drawn as a brick house); `?utilityKiosk=0` (env UTILITY_KIOSK=0; forwarded to the building worker): as before.
 */
import type { FlatTri } from './facadeExtraCore.js';
import { gardenRoomTriangles } from './gardenRooms.js';

export const KIOSK_MAX_AREA_M2 = 25;
export const KIOSK_MAX_EAVES_M = 4;
/** Freestanding: no other footprint within this distance (m). */
export const KIOSK_CLEAR_M = 0.5;

export function utilityKioskEnabled(search?: string | null, env?: string | null): boolean {
  const q = search ? /[?&]utilityKiosk=([01])\b/.exec(search)?.[1] : undefined;
  const v = q ?? (env === '0' || env === '1' ? env : undefined);
  return v !== '0';
}
let cached: boolean | undefined;
export function utilityKioskOn(): boolean {
  const g = globalThis as { __canalRecallUtilityKiosk?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallUtilityKiosk === 'boolean') return g.__canalRecallUtilityKiosk;
  return (cached ??= utilityKioskEnabled(g.location?.search ?? null, g.process?.env?.UTILITY_KIOSK ?? null));
}

type Pt = readonly [number, number];
type Pt2 = [number, number];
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

/** What the street photos show: sheet steel or boards in dark green, greys and an off-white (Ferdinand Bolstraat 3307ab81, Beukenplein, Nieuwmarkt). */
export const KIOSK_PAINTS = ['#3f4a43', '#7f8583', '#c9c7bd', '#4b5254', '#3f4a43', '#9a9c94'] as const;
export const KIOSK_LID_HEX = '#d3d1c8', KIOSK_ROOF_HEX = '#6d6f6d';
/** The tallest a kiosk stands under its lid, metres; a laser height over it is a tree or a mast. */
export const KIOSK_TOP_M = 3.3;
const hash = (id: string): number => { let h = 2166136261; for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619); h ^= h >>> 15; return h >>> 0; };
export const utilityKioskPaint = (id: string): string => KIOSK_PAINTS[hash(id) % KIOSK_PAINTS.length];
const shade = (hex: string, k: number): string => `#${[1, 3, 5].map(i => Math.round(Math.min(255, parseInt(hex.slice(i, i + 2), 16) * k)).toString(16).padStart(2, '0')).join('')}`;

/** The kiosk's body: bare walls on the flat colour layer in its paint. Its lid, seams and door are kioskTriangles. */
export function asUtilityKiosk<B extends { heightM: number; minHeightM: number; wallHex: string; bare?: boolean; plainWalls?: boolean; plainLayer?: number; extras?: boolean; lid?: { hex: string; flatLayer: number } }>(b: B, id: string, flatLayer: number): B {
  return { ...b, heightM: Math.min(b.heightM, b.minHeightM + KIOSK_TOP_M), wallHex: utilityKioskPaint(id), bare: true, plainWalls: true, plainLayer: flatLayer, extras: false, lid: { hex: KIOSK_ROOF_HEX, flatLayer } };
}

/** The flat roof that sticks out, the sheet seams, and one steel door on the wall that faces `street`. */
export function kioskTriangles(ring: readonly Pt2[], heightM: number, id: string, street: Pt2 | null): FlatTri[] {
  const paint = utilityKioskPaint(id), design = { family: 'black' as const, wallHex: paint, jointHex: shade(paint, 0.72), horizontal: false, accent: null };
  const out: FlatTri[] = gardenRoomTriangles({ ring: [...ring], heightM, glass: -1, party: ring.map(() => false), design, lidHex: KIOSK_ROOF_HEX, frameHex: paint, fasciaHex: KIOSK_LID_HEX, glassHex: paint, lidMaxTris: 70 });
  // Smooth sheets: the flat layer under them is speckled (it is a roof's).
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l < 0.05) return;
    const nx = (b[1] - a[1]) / l * 0.015, ny = -(b[0] - a[0]) / l * 0.015, at = (p: Pt2, z: number): [number, number, number] => [p[0] + nx, p[1] + ny, z], n: [number, number, number] = [nx / 0.015, ny / 0.015, 0];
    out.push({ p: [at(a, 0), at(b, 0), at(b, heightM)], hex: paint, n }, { p: [at(a, 0), at(b, heightM), at(a, heightM)], hex: paint, n });
  });
  if (!street) return out;
  let best = -1, score = 0;
  const wall = (i: number) => { const a = ring[i], b = ring[(i + 1) % ring.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]); return { a, len, u: [(b[0] - a[0]) / len, (b[1] - a[1]) / len] as const }; };
  for (let i = 0; i < ring.length; i++) {
    const w = wall(i);
    if (w.len < DOOR_W_M + 0.4) continue;
    const dx = street[0] - w.a[0] - w.u[0] * w.len / 2, dy = street[1] - w.a[1] - w.u[1] * w.len / 2, facing = (dx * w.u[1] - dy * w.u[0]) / (Math.hypot(dx, dy) || 1);
    if (facing > score) { score = facing; best = i; }
  }
  if (best < 0) return out;
  const w = wall(best), n: [number, number, number] = [w.u[1], -w.u[0], 0], s0 = w.len / 2 - DOOR_W_M / 2, top = Math.min(DOOR_H_M, heightM - 0.35);
  const face = (x0: number, x1: number, z0: number, z1: number, o: number, hex: string) => {
    const at = (s: number, z: number): [number, number, number] => [w.a[0] + w.u[0] * (s0 + s) + n[0] * o, w.a[1] + w.u[1] * (s0 + s) + n[1] * o, z];
    out.push({ p: [at(x0, z0), at(x1, z0), at(x1, z1)], hex, n }, { p: [at(x0, z0), at(x1, z1), at(x0, z1)], hex, n });
  };
  face(-0.06, DOOR_W_M + 0.06, 0, top + 0.06, 0.04, shade(paint, 0.6));
  face(0, DOOR_W_M, 0.05, top, 0.055, shade(paint, 0.86));
  return out;
}
const DOOR_W_M = 0.95, DOOR_H_M = 2.1;
