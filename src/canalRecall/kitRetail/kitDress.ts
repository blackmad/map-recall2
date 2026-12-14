/**
 * Kit tenant dress (lane shop-kit-dress-20261211, feedback triage R2, David 2026-12-11: "why isn't this using the
 * ekoplaza look?", "why not a restaurant storefront?"). A kit host (block-face street chunk) draws its own pui: piers,
 * stall riser, glazing split, doors and fascia, measured from a photo strip. The live retail layer only reached its sign
 * slot (kitRetail.ts), so the kit's shop glass stayed the stock dark pane while the procedural shop next door showed a
 * lit room.
 *
 * This module puts the tenant's room behind the kit's own glass, at load time, with no chunk restage:
 *  - the pands of the chunk (`chunkPands`, the glass primitive's `pandRanges`) that have a live row in
 *    shop-templates.json AND a baked shopfront (a `canalhouseSurface: 'shop'` primitive) are shop pands;
 *  - their ground-storey glass triangles (from the pand's lowest glass up to `KIT_DRESS.groundM`) are grouped by
 *    facade plane, and each plane run of a pand becomes ONE room (uv across the whole run, aspect from the run), so
 *    the kit's mullions and piers stand in front of a single interior instead of a room per pane (R3);
 *  - those vertices take the shop-room atlas layer, the room family's sub-cell, aspect and warmth in `accent`, and a
 *    white `tint`: the shared slot program draws them through shopInteriorGlsl.ts (no new program, no extra draw: the
 *    glass stays in its material's merged mesh).
 *
 * Pure and data-only; the browser adapter is signature-landmarks-source.js `_dress` (`?kitDress=1`). Absent the flag
 * nothing here runs and every frame is byte-identical.
 */
import { encodeShopRoomAccent, roomFamilyForTemplate, SHOP_ROOM_WARMTH, shopRoomCell, type ShopRoomFamily } from '../look/shopRoomAtlas.ts';

export const KIT_DRESS = {
  /** Ground-storey glass: a triangle whose top lies at most this far above the pand's lowest glass (shop glass, fanlights, transoms). */
  groundM: 4.4,
  /** A double-height shopfront's glass up to its fascia, at most this high above the pand's lowest glass. */
  maxGroundM: 7.5,
  /** ... and whose bottom lies at most this far above it (a first-floor window over a low shop starts higher). */
  sillM: 1.6,
  /** Facade planes: normals within this many degrees and plane offsets within `planeM` are one run. */
  bearingDeg: 20,
  planeM: 0.8,
  /** Shop glass lies within this of its pand's shopfront plane (a rear window is the depth of the house away). */
  facingM: 1.5,
  /** A run narrower or lower than this is not a shop window (a door light, a vent). */
  minRunM: 0.5,
};

export type PandRange = readonly [number, number, number];

export interface KitGlass {
  positions: ArrayLike<number>;
  /** Triangle vertex indices; absent = non-indexed (three triangles' vertices in order). */
  index?: ArrayLike<number> | null;
}

export interface KitShop { template: string; goods?: string }

export interface KitRoomRun {
  pand: number;
  family: ShopRoomFamily;
  widthM: number;
  heightM: number;
  vertices: number[];
}

export interface KitDressPlan {
  runs: KitRoomRun[];
  /** Per dressed vertex: layer offset from the room base (page), accent RGB, uv. */
  writes: Map<number, { page: number; accent: [number, number, number]; uv: [number, number] }>;
}

const hexRgb = (hex: string): [number, number, number] => { const v = parseInt(hex.slice(1), 16); return [v >> 16 & 255, v >> 8 & 255, v & 255]; };

/**
 * The rooms of one glass primitive. `shopOf(pand)` is the live tenant of pand index `pand` (null: not a shop pand, or
 * the kit has no shopfront there). Each vertex is written at most once (the first run that claims it).
 */
export function planKitRooms(glass: KitGlass, ranges: readonly PandRange[], shopOf: (pand: number) => KitShop | null, opts: Partial<typeof KIT_DRESS> = {}, facings?: ReadonlyMap<number, readonly ShopFacing[]>): KitDressPlan {
  const o = { ...KIT_DRESS, ...opts }, P = glass.positions, I = glass.index;
  const vert = (t: number, k: number) => (I ? I[t * 3 + k] : t * 3 + k);
  const runs: KitRoomRun[] = [], writes: KitDressPlan['writes'] = new Map();
  const cosTol = Math.cos(o.bearingDeg * Math.PI / 180);
  for (const [pand, first, count] of ranges) {
    const shop = shopOf(pand);
    if (!shop) continue;
    // The pand's triangles with their vertical extent and horizontal normal.
    type Tri = { a: number; b: number; c: number; y0: number; y1: number; nx: number; nz: number };
    const tris: Tri[] = [];
    let base = Infinity;
    for (let t = first; t < first + count; t++) {
      const a = vert(t, 0), b = vert(t, 1), c = vert(t, 2);
      const ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2];
      const ux = P[b * 3] - ax, uy = P[b * 3 + 1] - ay, uz = P[b * 3 + 2] - az;
      const wx = P[c * 3] - ax, wy = P[c * 3 + 1] - ay, wz = P[c * 3 + 2] - az;
      // Outward normal (glTF counter-clockwise front faces), horizontal part only: glass is vertical.
      let nx = uy * wz - uz * wy, nz = ux * wy - uy * wx;
      const ny = uz * wx - ux * wz, l = Math.hypot(nx, nz);
      if (l < 1e-9 || Math.abs(ny) > l) continue; // degenerate or not a wall pane
      nx /= l; nz /= l;
      const y0 = Math.min(ay, P[b * 3 + 1], P[c * 3 + 1]), y1 = Math.max(ay, P[b * 3 + 1], P[c * 3 + 1]);
      base = Math.min(base, y0);
      tris.push({ a, b, c, y0, y1, nx, nz });
    }
    if (!tris.length) continue;
    // The shop's own top (its fascia, from the facings) caps the ground glass when it is higher than `groundM` (a
    // double-height pui, Woodhouse 3c966152), never above `maxGroundM`.
    const shopTop = Math.max(-Infinity, ...(facings?.get(pand) ?? []).map(f => f.top ?? -Infinity));
    const cap = Math.min(base + o.maxGroundM, Math.max(base + o.groundM, shopTop + 0.05));
    const ground = tris.filter(t => t.y1 <= cap && t.y0 <= base + o.sillM);
    // Plane runs: same bearing and plane offset.
    const groups: { nx: number; nz: number; d: number; tris: Tri[] }[] = [];
    for (const t of ground) {
      const d = t.nx * P[t.a * 3] + t.nz * P[t.a * 3 + 2];
      let g = groups.find(g => g.nx * t.nx + g.nz * t.nz >= cosTol && Math.abs(g.d - d) <= o.planeM);
      if (!g) groups.push(g = { nx: t.nx, nz: t.nz, d, tris: [] });
      g.tris.push(t);
    }
    const family = roomFamilyForTemplate(shop.template, shop.goods);
    const { page, sub } = shopRoomCell(family);
    for (const g of groups) {
      // Only the planes the pand's shopfront faces (a rear ground-floor window is not the shop's glass).
      if (facings && !(facings.get(pand) ?? []).some(f => f.n[0] * g.nx + f.n[1] * g.nz >= cosTol && Math.abs(f.d - g.d) <= o.facingM)) continue;
      // Viewer's right along the facade: (nz, 0, -nx) for a viewer looking along -n.
      const rx = g.nz, rz = -g.nx;
      const vs = [...new Set(g.tris.flatMap(t => [t.a, t.b, t.c]))].filter(v => !writes.has(v));
      if (!vs.length) continue;
      let s0 = Infinity, s1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      for (const v of vs) {
        const s = rx * P[v * 3] + rz * P[v * 3 + 2], y = P[v * 3 + 1];
        s0 = Math.min(s0, s); s1 = Math.max(s1, s); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      }
      const widthM = s1 - s0, heightM = y1 - y0;
      if (widthM < o.minRunM || heightM < o.minRunM) continue;
      const accent = hexRgb(encodeShopRoomAccent(sub, widthM / heightM, SHOP_ROOM_WARMTH[family]));
      for (const v of vs) {
        const s = rx * P[v * 3] + rz * P[v * 3 + 2];
        writes.set(v, { page, accent, uv: [(s - s0) / widthM, (P[v * 3 + 1] - y0) / heightM] });
      }
      runs.push({ pand, family, widthM: +widthM.toFixed(2), heightM: +heightM.toFixed(2), vertices: vs });
    }
  }
  return { runs, writes };
}

/** A plane a pand's baked shopfront faces: unit horizontal outward normal and plane offset n . p (metres). */
export interface ShopFacing { n: [number, number]; d: number; /** Highest point of the shopfront on this plane (its fascia top), model metres. */ top?: number }

/**
 * The planes a pand's baked shopfront faces, from its `shop`-surface primitives: triangles binned by horizontal normal
 * (`binDeg`) and plane offset (`binM`), area-weighted; a bin of at least `minAreaM2` is a facing (the front, a corner shop's
 * side, a recessed portal's cheeks; a relative share lost a front beside a larger corner side, Ekoplaza 00147b04). the pui's back
 * faces face the other way at the front's own plane, so a rear window (the house's depth away) matches none.
 */
export function shopFacings(prims: readonly (KitGlass & { ranges: readonly PandRange[] })[], binDeg = 10, binM = 1, minAreaM2 = 0.5): Map<number, ShopFacing[]> {
  type Bin = { area: number; dSum: number; bin: number; top: number };
  const bins = new Map<number, Map<string, Bin>>();
  const nBins = Math.round(360 / binDeg);
  for (const { positions: P, index: I, ranges } of prims) {
    const vert = (t: number, k: number) => (I ? I[t * 3 + k] : t * 3 + k);
    for (const [pand, first, count] of ranges) {
      let m = bins.get(pand);
      if (!m) bins.set(pand, m = new Map());
      for (let t = first; t < first + count; t++) {
        const a = vert(t, 0), b = vert(t, 1), c = vert(t, 2);
        const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2];
        const wx = P[c * 3] - P[a * 3], wy = P[c * 3 + 1] - P[a * 3 + 1], wz = P[c * 3 + 2] - P[a * 3 + 2];
        const nx = uy * wz - uz * wy, nz = ux * wy - uy * wx, ny = uz * wx - ux * wz, l = Math.hypot(nx, nz);
        if (l < 1e-9 || Math.abs(ny) > l) continue;
        const bin = Math.round(((Math.atan2(nz, nx) * 180 / Math.PI + 360) % 360) / binDeg) % nBins;
        const d = (nx * P[a * 3] + nz * P[a * 3 + 2]) / l, key = `${bin}|${Math.round(d / binM)}`;
        const e = m.get(key) ?? { area: 0, dSum: 0, bin, top: -Infinity };
        e.area += l / 2; e.dSum += d * l / 2; e.top = Math.max(e.top, P[a * 3 + 1], P[b * 3 + 1], P[c * 3 + 1]);
        m.set(key, e);
      }
    }
  }
  const out = new Map<number, ShopFacing[]>();
  for (const [pand, m] of bins) {
    const kept = [...m.values()].filter(e => e.area >= minAreaM2).map(e => {
      const r = e.bin * binDeg * Math.PI / 180;
      return { n: [Math.cos(r), Math.sin(r)] as [number, number], d: e.dSum / e.area, top: e.top };
    });
    if (kept.length) out.set(pand, kept);
  }
  return out;
}

/**
 * Write a plan into a slot mesh's attribute arrays (`layer` Uint8 x1, `tint` Uint8 x4 normalised, `accent` Uint8 x4
 * normalised, `uv` Float32 x2). `roomBase` is the first shop-room layer (retailLogoLayer() + shopRoomBase()).
 */
export function writeKitRooms(plan: KitDressPlan, roomBase: number, arrays: { layer: { [i: number]: number }; tint: { [i: number]: number }; accent: { [i: number]: number }; uv: { [i: number]: number } }): number {
  for (const [v, w] of plan.writes) {
    arrays.layer[v] = roomBase + w.page;
    arrays.tint[v * 4] = 255; arrays.tint[v * 4 + 1] = 255; arrays.tint[v * 4 + 2] = 255;
    arrays.accent[v * 4] = w.accent[0]; arrays.accent[v * 4 + 1] = w.accent[1]; arrays.accent[v * 4 + 2] = w.accent[2]; arrays.accent[v * 4 + 3] = 255;
    arrays.uv[v * 2] = w.uv[0]; arrays.uv[v * 2 + 1] = w.uv[1];
  }
  return plan.writes.size;
}

/** `?kitDress=0` (env KIT_DRESS=0) turns off rooms behind kit shop glass. Default on so block-face and corner shops show 3D parallax interiors. */
export function kitDressEnabled(search?: string | null, env?: string | null): boolean {
  const q = search ? /[?&]kitDress=([01])\b/.exec(search)?.[1] : undefined;
  const v = q ?? (env === '0' || env === '1' ? env : undefined);
  return v !== '0';
}
let cached: boolean | undefined;
export function kitDressOn(): boolean {
  const g = globalThis as { __canalRecallKitDress?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallKitDress === 'boolean') return g.__canalRecallKitDress;
  return (cached ??= kitDressEnabled(g.location?.search ?? null, g.process?.env?.KIT_DRESS ?? null));
}
