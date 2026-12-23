/**
 * Street kiosks that sell something (note 55d1d06d "is this right?": the flower stall on the Paulusbroedersluis, 8 m2,
 * drawn as a cube of green brick 4.5 m high): some hundred herring, flower, coffee and souvenir stalls have a footprint of
 * their own, so the house generator gave them brick, a parapet and window sills. A kiosk is a painted timber or steel box
 * with a flat lid. Its height is a laser measurement that often caught an awning, a sign or a tree, hence the cap.
 *
 * `?shopKiosk=0` (SHOP_KIOSK=0 in Node): as before. The utility boxes that sell nothing are utilityKiosk.ts.
 */
import { kioskIds, KIOSK_MAX_AREA_M2, type KioskFeature } from './utilityKiosk.js';

/** The tallest a kiosk is drawn: its sign board needs 3.1 m. */
export const SHOP_KIOSK_TOP_M = 3.2;
/** A measured height over this is a small building, not a kiosk with a tree over it. */
export const SHOP_KIOSK_MAX_EAVES_M = 5;

export function shopKioskOn(): boolean {
  const g = globalThis as { __canalRecallShopKiosk?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallShopKiosk === 'boolean') return g.__canalRecallShopKiosk;
  return !/[?&]shopKiosk=0\b/.test(g.location?.search ?? '') && g.process?.env?.SHOP_KIOSK !== '0';
}

/** Paint by trade, as the city's stalls wear it: flower stalls dark green, fish stalls blue, the rest stained timber. */
const PAINT: Readonly<Record<string, string>> = { florist: '#2f4a3a', fishmonger: '#3c5f83', souvenir: '#37424a', tobacco: '#37424a', bike: '#37424a' };
export const KIOSK_TIMBER_HEX = '#6b5140';
export const kioskPaint = (template: string | undefined): string => PAINT[template ?? ''] ?? KIOSK_TIMBER_HEX;

/** Ids of the chunk's shop kiosks: a shop on under 25 m2 of its own, low, touching no other building. */
export function shopKioskIds(features: readonly KioskFeature[], context: readonly KioskFeature[], origin: { lng: number; lat: number }, eaves: (p: Record<string, unknown>) => number | null, area: (ring: number[][]) => number): Set<string> {
  const isShop = (p: Record<string, unknown>): boolean => !!(p.shopTemplate || p.shopKind) && !(p.kitWall || p.kitRoof || p.frontCarrier || p.largeTier || p.gardenRoom || p.allotmentHouse || p.houseSpec) && !(Number(p.minHeight) > 0.5);
  return kioskIds(features, context, origin, eaves, area, { excluded: p => !isShop(p), maxEavesM: SHOP_KIOSK_MAX_EAVES_M, maxAreaM2: KIOSK_MAX_AREA_M2 });
}

type Box = { heightM: number; minHeightM: number; wallHex: string; plainLayer?: number; plainWalls?: boolean; extras?: boolean; parapetM?: number; roof?: unknown; measuredRoof?: unknown; flatRoof?: unknown; groundHex?: string; accentHex?: string; retailFront?: { template: string } };
/** The kiosk itself: smooth painted walls under its shopfront, on `paintLayer` (the flat colour layer), nothing on top. */
export function asShopKiosk<B extends Box>(b: B, paintLayer: number): B {
  const hex = kioskPaint(b.retailFront?.template);
  return { ...b, heightM: Math.min(b.heightM, b.minHeightM + SHOP_KIOSK_TOP_M), wallHex: hex, groundHex: undefined, accentHex: hex, plainLayer: paintLayer, plainWalls: true, extras: false, parapetM: undefined, roof: undefined, measuredRoof: undefined, flatRoof: undefined };
}
