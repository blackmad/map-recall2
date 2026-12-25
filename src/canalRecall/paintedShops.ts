// No painted shops (lane 2d-f, David 2026-12-17: "every shop in the city a 3D front, no 2D storefronts").
//
// A shop pand with a painted bay kind (bayTextures.ts SHOP_KINDS: the OSM shopfront extract's kind, or a sign read's
// unsigned shop) but no template row drew only the ground layer's painted shop cell: shelves and glass on a texture.
// The 2026-12-17 sweep counted 455 (groundShop 239, shopCafe 89, shopWindow 86, shopBar 16, shopDeli 16, shopBike 9).
// With the flag the decorator gives such a pand the template its painted kind stands for, at its business's OSM point
// (`shopSignature`) or else its footprint's centre, so the mesher draws the 3D template front (glass, room, board)
// and the shop cells beside it become glass and rooms (shopCellRooms.ts) instead of the painted cell. The board stays
// unlettered: every template below letters only the business's own name, and these rows have none.
//
// Left painted, on purpose: a supermarket chain's second pand whose store front is drawn on a sibling
// (chainFrontOnce.ts `drop`: a second front would double the store), the hotels hotelFront.ts keeps plain, and the
// closed red-light rows (not shop windows).
//
// Default on; `?paintedShops=0` (PAINTED_SHOPS=0 in Node, `__canalRecallPaintedShops = false` in tests) stamps nothing,
// and the mesher ignores a stamp it finds (a compiled cell), so off is byte-identical to before. Pure: the decorator on
// the main thread, Node builds and the mesh workers (engine/workerPool.ts forwards the flag).

import type { ShopKind } from './bayTextures.js';
import { isPickedColour } from './shopfronts.js';

export function paintedShopsOn(): boolean {
  const g = globalThis as { __canalRecallPaintedShops?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallPaintedShops === 'boolean') return g.__canalRecallPaintedShops;
  return !/[?&]paintedShops=0\b/.test(g.location?.search ?? '') && g.process?.env?.PAINTED_SHOPS !== '0';
}

/**
 * The template a painted kind stands for. groundShop is an unsigned shop (a sign read: vacant, unreadable, or a trade no
 * template draws) or an independent supermarket, chemist or hardware shop; shopWindow every other shop, a pharmacy or a
 * bank: both the goods family's neutral front. shopCafe is a café, restaurant or snack bar: the eatery front.
 */
export const PAINTED_TEMPLATE: Readonly<Record<ShopKind, string>> = {
  groundShop: 'famGoods', shopWindow: 'famGoods', shopCafe: 'eatery', shopBar: 'brownBar', shopDeli: 'deli', shopBike: 'bike', shopFlorist: 'florist',
};

/** The mean of a footprint's outer ring vertices [lng, lat] (closing vertex once), or null for no polygon. */
export function footprintCentre(geometry: unknown): [number, number] | null {
  const g = geometry as { type?: string; coordinates?: unknown } | null;
  const ring = (g?.type === 'Polygon' ? (g.coordinates as unknown[])?.[0] : g?.type === 'MultiPolygon' ? ((g.coordinates as unknown[])?.[0] as unknown[])?.[0] : null) as unknown[] | null;
  if (!Array.isArray(ring) || !ring.length) return null;
  const pts = ring.filter((p): p is [number, number] => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]));
  const n = pts.length > 1 && pts[0][0] === pts[pts.length - 1][0] && pts[0][1] === pts[pts.length - 1][1] ? pts.length - 1 : pts.length;
  if (!n) return null;
  let x = 0, y = 0;
  for (let i = 0; i < n; i++) { x += pts[i][0]; y += pts[i][1]; }
  const c: [number, number] = [x / n, y / n];
  // Only a geographic footprint (a test's local-metre ring is not one).
  return Math.abs(c[0]) <= 180 && Math.abs(c[1]) <= 90 ? c : null;
}

/**
 * The template row a painted-only shop pand takes: [template, lng, lat], or null when it keeps its painted cell (no
 * painted kind, a row already, a dropped chain pand, no point). `signature` is the business's OSM point if it has one.
 */
export function paintedShopRow(p: Record<string, unknown>, geometry: unknown, droppedChain: boolean): [string, number, number] | null {
  if (p.shopTemplate !== undefined || p.shopQuiet || p.shopChain !== undefined || droppedChain) return null;
  const name = typeof p.shopKind === 'string' ? PAINTED_TEMPLATE[p.shopKind as ShopKind] : undefined;
  if (!name) return null;
  const sig = p.shopSignature;
  const at = Array.isArray(sig) && Number.isFinite(sig[0]) && Number.isFinite(sig[1]) ? [Number(sig[0]), Number(sig[1])] as [number, number] : footprintCentre(geometry);
  return at ? [name, at[0], at[1]] : null;
}

/**
 * The business's colour (the shopfront extract's `colours`: its OSM colour, else one picked by its name, shopfronts.ts
 * businessColour), which the painted look drew on the cells' sign band and, at the business's point, on the signature's
 * awning and blade (shopSignature.ts), carried to the template front that replaces the painted cell: its board in that
 * colour, lettered in the ink that reads on it, and an awning in it where the old look had one (`awning`: the pand had a
 * signature point) or the template draws one (Ferdinand Bolstraat, pand 0363100012161366: the painted café's purple band
 * and awning became a plain dark frame board). A colour picked by the name (isPickedColour) goes on the board only: an
 * awning's colour is a photo's or the brand's to say (David 2026-12-22). Null for no valid colour.
 */
export function paintedShopColour(colour: unknown, awning: boolean): { board: { fascia: string; letters: string }; awning?: string } | null {
  if (typeof colour !== 'string' || !/^#[0-9a-f]{6}$/i.test(colour)) return null;
  const hex = colour.toLowerCase(), n = parseInt(hex.slice(1), 16);
  const luma = (0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
  return { board: { fascia: hex, letters: luma > 0.35 ? '#2b2724' : '#f4f1ea' }, ...(awning && !isPickedColour(hex) ? { awning: hex } : {}) };
}
