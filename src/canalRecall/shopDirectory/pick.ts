/** Which shop a click means: the front under the pointer, never a neighbour's, and none above the ground floor. */
import { pandDigits, type ShopEntry } from './format.ts';
import type { ShopOnPand } from './tiles.ts';

/** The tallest shop floor worth a click, metres above the street; anything higher is the building. */
export const SHOP_FLOOR_M = 4.2;
/** A front's outline: over the sign, under the storey above it. */
export const FRONT_HEIGHT_M = 3.85;
/** A click on a front may land on its awning or its recessed door. */
const FRONT_REACH_M = 2.5;
/** On another building's wall (a custom model whose id is not the shop's) it must be the wall itself. */
const OTHER_PAND_REACH_M = 1.5;
const SPAN_SLACK_M = 0.3;
/** Glass set back under an arcade or in a deep porch: how far behind its street wall a click through that wall may land. */
const ARCADE_M = 8;

type LngLat = readonly [number, number];
export type Wall = [number, number, number, number];
const local = (o: LngLat, lng: number, lat: number): [number, number] => [(lng - o[0]) * 111_320 * Math.cos(o[1] * Math.PI / 180), (lat - o[1]) * 111_320];

/** Metres from a point to the plane of a wall and past its ends (0 within them). */
function offWall(p: LngLat, w: Wall): { across: number; past: number } {
  const [ax, ay] = local(p, w[0], w[1]), [bx, by] = local(p, w[2], w[3]), dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1e-6;
  const along = -(ax * dx + ay * dy) / len;
  return { across: Math.abs(ax * dy - ay * dx) / len, past: Math.max(0, -along, along - len) };
}

/** Whether the look from the eye to the surface goes through a wall's span. */
function through(from: LngLat, at: LngLat, w: Wall): boolean {
  const [ax, ay] = local(from, w[0], w[1]), [bx, by] = local(from, w[2], w[3]), [px, py] = local(from, at[0], at[1]);
  const cross = (x: number, y: number) => px * y - py * x, side = (x: number, y: number) => (bx - ax) * (y - ay) - (by - ay) * (x - ax);
  return cross(ax, ay) * cross(bx, by) < 0 && side(0, 0) * side(px, py) < 0;
}

export interface ShopClick {
  /** The surface under the pointer. */
  at: LngLat;
  /** Its height above the street, metres. */
  heightM: number;
  buildingId?: string | number | null;
  /** The eye, for a front set back behind its street wall. */
  from?: LngLat;
}

export function shopAt(shops: readonly ShopOnPand[], click: ShopClick): ShopEntry | null {
  if (!(click.heightM <= SHOP_FLOOR_M)) return null;
  const pand = pandDigits(click.buildingId), best = (rows: Array<{ shop: ShopEntry; m: number }>) => rows.sort((a, b) => a.m - b.m)[0]?.shop ?? null;
  const onWall = (rows: readonly ShopOnPand[], reach: number) => best(rows.flatMap(({ shop }) => {
    const off = shop.wall && offWall(click.at, shop.wall);
    if (off && off.across <= reach && off.past <= SPAN_SLACK_M) return [{ shop, m: off.across + off.past }];
    return off && click.from && off.across <= ARCADE_M && through(click.from, click.at, shop.wall!) ? [{ shop, m: ARCADE_M + off.across }] : [];
  }));
  const here = pand ? shops.filter(s => s.pand === pand) : [];
  if (here.length) {
    // A building with several businesses: only the one whose own piece of wall it is. Alone in the building: any wall.
    return onWall(here, FRONT_REACH_M) ?? best(here.filter(s => !s.shop.shared).map(({ shop }) => ({ shop, m: Math.hypot(...local(click.at, ...shop.at)) })));
  }
  return onWall(shops, OTHER_PAND_REACH_M);
}

const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '');
/** The shop a tapped name label stands for: the same OSM object, else the same name within a building's reach. */
export function shopForLabel(shops: readonly ShopOnPand[], label: { name: string; at: LngLat; osm?: string }): ShopEntry | null {
  const byId = label.osm ? shops.find(s => s.shop.osm === label.osm) : undefined;
  if (byId) return byId.shop;
  const name = plain(label.name);
  if (!name) return null;
  return shops.map(({ shop }) => ({ shop, m: Math.hypot(...local(label.at, ...shop.at)) }))
    .filter(s => s.m <= 25 && plain(s.shop.name) === name).sort((a, b) => a.m - b.m)[0]?.shop ?? null;
}

/** The shop's whole front: its pieces of one straight wall of the building (a store behind four arches), as one span. */
export function wholeFront(shops: readonly ShopOnPand[], shop: ShopEntry): Wall | undefined {
  const w = shop.wall, pand = pandDigits(shop.key);
  if (!w) return undefined;
  const o: LngLat = [w[0], w[1]], [bx, by] = local(o, w[2], w[3]), len = Math.hypot(bx, by) || 1e-6;
  const span = (v: Wall) => [[v[0], v[1]], [v[2], v[3]]].map(([lng, lat]) => { const [x, y] = local(o, lng, lat); return { s: (x * bx + y * by) / len, off: Math.abs(x * by - y * bx) / len, at: [lng, lat] as const }; });
  const ends = shops.filter(r => r.pand === pand && r.shop.wall && r.shop.name === shop.name).map(r => span(r.shop.wall!)).filter(e => e.every(p => p.off <= 0.6));
  // Nobody else's front may stand between the pieces: then only the clicked one is outlined.
  const all = [...span(w), ...ends.flat()].sort((a, b) => a.s - b.s), a = all[0], b = all[all.length - 1];
  const between = shops.some(r => r.pand === pand && r.shop.wall && r.shop.name !== shop.name && span(r.shop.wall).every(p => p.off <= 0.6 && p.s > a.s + 0.1 && p.s < b.s - 0.1));
  return between ? w : [a.at[0], a.at[1], b.at[0], b.at[1]];
}

/** The wall to outline: the shop's own span, else the straight run of the footprint the click is on. */
export function frontWall(shop: ShopEntry, at: LngLat, footprint?: { type: string; coordinates: unknown } | null): Wall | null {
  if (shop.wall) return shop.wall;
  const rings = footprint?.type === 'Polygon' ? [(footprint.coordinates as number[][][])[0]] : footprint?.type === 'MultiPolygon' ? (footprint.coordinates as number[][][][]).map(p => p[0]) : [];
  let hit: { ring: number[][]; i: number; m: number } | null = null;
  for (const closed of rings) {
    const ring = closed.slice(0, -1);
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length], off = offWall(at, [a[0], a[1], b[0], b[1]]), m = Math.hypot(off.across, off.past);
      if (!hit || m < hit.m) hit = { ring, i, m };
    });
  }
  const found = hit as { ring: number[][]; i: number; m: number } | null;
  if (!found || found.m > 6) return null;
  const { ring, i } = found, n = ring.length, turn = (j: number) => {
    const p = ring[(j + n) % n], q = ring[(j + 1 + n) % n], [x, y] = local([p[0], p[1]], q[0], q[1]);
    return Math.atan2(y, x);
  };
  const straight = (j: number) => Math.abs(Math.atan2(Math.sin(turn(j) - turn(i)), Math.cos(turn(j) - turn(i)))) < 0.14;
  let from = i, to = i;
  while (i - from < n - 2 && straight(from - 1)) from--;
  while (to - i < n - 2 && straight(to + 1)) to++;
  const a = ring[(from + n) % n], b = ring[(to + 1) % n];
  return [a[0], a[1], b[0], b[1]];
}
