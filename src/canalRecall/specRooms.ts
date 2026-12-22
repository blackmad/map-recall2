// Rooms behind the storefront specs' glass (lane 2d-f, the 2026-12-17 sweep's item 4).
//
// A notable business's storefront spec (storefronts.ts compileStorefront, ~273 of them) is a landmark-kit relief: its
// frame, riser, mullions and awning are geometry, but its glass was one opaque recessed box in one colour (`spec.glass`,
// "a lit warm interior" being only a warm hex). With the flag the spec's shop-window glass is left open: compileStorefront
// draws no glass box there and cuts the front's wall slab round it, the decorator stamps the glass rectangles on the
// carrying pand (`frontGlass`), and the building mesher cuts the pand's wall behind each and fills it the way a template
// store's shop cells are filled (retailFront.ts shopCellFillTris, shopCellRooms.ts): plain shop glass in the walls chunk,
// the 3D room (roomTris and the shop-props archetype of the pand's own template) in the near cell-room tier, with the
// room-glass bead and streaks in front of it. Door glass, fanlights, transoms and arched heads keep their glass colour.
//
// Default on; `?specRooms=0` (SPEC_ROOMS=0 in Node, `__canalRecallSpecRooms = false` in tests) is byte-identical to
// before. Pure: the main thread, Node builds and the mesh workers (engine/workerPool.ts forwards the flag).

export function specRoomsOn(): boolean {
  const g = globalThis as { __canalRecallSpecRooms?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallSpecRooms === 'boolean') return g.__canalRecallSpecRooms;
  return !/[?&]specRooms=0\b/.test(g.location?.search ?? '') && g.process?.env?.SPEC_ROOMS !== '0';
}

/**
 * Spec panes that land on no wall of their pand's footprint (the panorama wall line stands off or across the BAG outline, a
 * sliver beside a door, or the pand has no building-tile footprint: 'all'): they keep their opaque glass, since an open
 * pane with no room behind would show the wall through the frame. Numbered in the order the spec draws its shop windows.
 * Until 2026-12-22 one such pane kept the whole front dead (De Aardige Pers: two slivers beside its door shut its two
 * shop windows, note eccff7f9). specRooms.test.ts recomputes the list from the tiles.
 */
export const SPEC_DEAD_PANES: Readonly<Record<string, 'all' | readonly number[]>> = {
  'balraj-67821': 'all', 'bistrot-des-alpes-82275': [1], 'brut-de-mer-57580': 'all', 'de-aardige-pers-58278': [2, 3], 'full-moon-garden-74474': 'all', 'la-cacerola-71888': [0], 'la-fucina-81789': 'all', 'mama-makan-43487': [5],
  'merza-45331': 'all', 'omg-burger-79311': [1], 'ristorante-papa-carlo-82585': 'all', 'sababa-58581': 'all', 'salento-latino-78584': 'all', 'sham-87688': 'all',
};
/** `opts.rooms` for a spec: which of its shop windows open (compileStorefront). */
export function specOpenPanes(slug: string): boolean | ((pane: number) => boolean) {
  const dead = SPEC_DEAD_PANES[slug];
  return dead === undefined ? true : dead === 'all' ? false : k => !dead.includes(k);
}

/** A spec's open glass in its wall's frame: [x0, x1] metres along the wall from its start, [z0, z1] metres up. */
export type SpecGlassRect = [number, number, number, number];
/** The stamp on the carrying pand: one per pane, [lng0, lat0, lng1, lat1, z0, z1] on the spec's wall line. */
export type SpecGlassStamp = [number, number, number, number, number, number];

const kxAt = (lat: number) => 111_320 * Math.cos(lat * Math.PI / 180), KY = 110_540;

/**
 * The glass rectangles as geographic stamps. `origin` is the frame landmarkFronts.frontKitGeometry places the front in
 * (metres along the wall measured there), so a pane lands where the kit draws its frame.
 */
export function specGlassStamps(start: [number, number], end: [number, number], rects: readonly SpecGlassRect[], origin: { lng: number; lat: number }): SpecGlassStamp[] {
  const kx = kxAt(origin.lat), dx = (end[0] - start[0]) * kx, dy = (end[1] - start[1]) * KY, len = Math.hypot(dx, dy);
  if (!(len > 0)) return [];
  const at = (t: number): [number, number] => [start[0] + (end[0] - start[0]) * t / len, start[1] + (end[1] - start[1]) * t / len];
  const r6 = (v: number) => Math.round(v * 1e7) / 1e7;
  return rects.map(([x0, x1, z0, z1]) => { const a = at(x0), b = at(x1); return [r6(a[0]), r6(a[1]), r6(b[0]), r6(b[1]), Math.round(z0 * 1000) / 1000, Math.round(z1 * 1000) / 1000]; });
}

export type SpecEdge = { x0: number; y0: number; x1: number; y1: number; len: number; hole?: boolean };
/** A wall stands this far (m) at most from the spec's glass line to carry its room. */
export const SPEC_WALL_M = 1.5;
/** ... and turns at most this far off it (cos of the angle). */
export const SPEC_WALL_COS = 0.9;
/** A pane narrower than this (m) on the wall keeps no room. */
export const SPEC_GLASS_MIN_M = 0.4;

/**
 * Each stamp's pane on the pand's wall (chunk-local metres east/north of `origin`): the edge most nearly under it, and
 * [a0, a1] metres along that edge, [z0, z1] up. Panes no wall carries (none parallel within SPEC_WALL_M) are left out.
 */
export function specGlassOnEdges<E extends SpecEdge>(stamps: readonly SpecGlassStamp[], edges: readonly E[], origin: { lng: number; lat: number }): Array<{ e: E; a0: number; a1: number; z0: number; z1: number; k: number }> {
  const kx = kxAt(origin.lat), out: Array<{ e: E; a0: number; a1: number; z0: number; z1: number; k: number }> = [];
  stamps.forEach((s, k) => {
    const ax = (s[0] - origin.lng) * kx, ay = (s[1] - origin.lat) * KY, bx = (s[2] - origin.lng) * kx, by = (s[3] - origin.lat) * KY;
    const rl = Math.hypot(bx - ax, by - ay);
    if (!(rl > 1e-3) || !(s[5] > s[4])) return;
    const mx = (ax + bx) / 2, my = (ay + by) / 2;
    let best: { e: E; d: number } | null = null;
    for (const e of edges) {
      if (e.hole || !(e.len > SPEC_GLASS_MIN_M)) continue;
      const ux = (e.x1 - e.x0) / e.len, uy = (e.y1 - e.y0) / e.len;
      if (Math.abs(ux * (bx - ax) / rl + uy * (by - ay) / rl) < SPEC_WALL_COS) continue;
      const t = (mx - e.x0) * ux + (my - e.y0) * uy;
      if (t < -0.25 || t > e.len + 0.25) continue;
      const d = Math.abs((mx - e.x0) * uy - (my - e.y0) * ux);
      if (d <= SPEC_WALL_M && (!best || d < best.d)) best = { e, d };
    }
    if (!best) return;
    const e = best.e, ux = (e.x1 - e.x0) / e.len, uy = (e.y1 - e.y0) / e.len;
    const ta = (ax - e.x0) * ux + (ay - e.y0) * uy, tb = (bx - e.x0) * ux + (by - e.y0) * uy;
    const a0 = Math.max(0.05, Math.min(ta, tb)), a1 = Math.min(e.len - 0.05, Math.max(ta, tb));
    if (a1 - a0 >= SPEC_GLASS_MIN_M) out.push({ e, a0, a1, z0: s[4], z1: s[5], k });
  });
  return out;
}

/** Boxes covering [x0, x1] x [z0, z1] less the holes (non-overlapping, inside it): column strips between holes, and
 *  under and over each hole. */
export function boxMinusHoles(x0: number, x1: number, z0: number, z1: number, holes: readonly SpecGlassRect[]): SpecGlassRect[] {
  const hs = holes.map(([a, b, c, d]) => [Math.max(x0, a), Math.min(x1, b), Math.max(z0, c), Math.min(z1, d)] as SpecGlassRect).filter(([a, b, c, d]) => b > a && d > c).sort((p, q) => p[0] - q[0]);
  const out: SpecGlassRect[] = [];
  let x = x0;
  for (const [a, b, c, d] of hs) {
    if (a > x) out.push([x, a, z0, z1]);
    if (c > z0) out.push([a, b, z0, c]);
    if (z1 > d) out.push([a, b, d, z1]);
    x = Math.max(x, b);
  }
  if (x1 > x) out.push([x, x1, z0, z1]);
  return out;
}

/**
 * Lane 2d-h: the spec's own glass colour (`spec.glass`: "a lit warm interior" '#5a4a38' reads very differently from a dark
 * reflection) kept on its open panes. The pane the walls chunk draws (glass over the dark backing) leans this far toward
 * it, and the room behind takes its hue this far, at each surface's own brightness, so a lit room stays lit.
 */
export const SPEC_GLASS_TINT = { pane: 0.5, room: 0.22 } as const;

const rgb = (hex: string): [number, number, number] => { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const lumOf = ([r, g, b]: readonly number[]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
const toHex = (c: readonly number[]) => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');

/**
 * `hex` moved `k` of the way toward `tint`'s hue: with `keepLuma`, toward the tint scaled to `hex`'s own brightness (a
 * hue shift), else toward the tint itself. Not a #rrggbb pair: `hex` unchanged.
 */
export function tintToward(hex: string, tint: string, k: number, keepLuma: boolean): string {
  if (!/^#[0-9a-f]{6}$/i.test(hex) || !/^#[0-9a-f]{6}$/i.test(tint) || !(k > 0)) return hex;
  const a = rgb(hex), t0 = rgb(tint), lt = lumOf(t0);
  const t = keepLuma && lt > 0 ? t0.map(v => v * lumOf(a) / lt) : t0;
  return toHex(a.map((v, i) => v + (t[i] - v) * Math.min(1, k)));
}
