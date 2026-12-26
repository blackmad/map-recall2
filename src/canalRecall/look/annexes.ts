/**
 * `?annexes` (lane blank-walls, 2026-12-12; default on, owner approved 2026-12-12; `?annexes=0`, ANNEXES=0 or `__canalRecallAnnexes = false` turn it off; David's note 426e6067, "what are these weird windowless blocks
 * everywhere?"): a low box built against a taller house (a back extension, a side annex, a shop's lean-to) is part of
 * that house, not a garden shed or a palette-coloured stranger.
 *
 * The link is found where the chunk builder already sees both pands (threeBuildingFeatures.ts buildFeatureChunk, the
 * chunk's features and its context): the host is the grounded pand at least `ANNEX_LINK.tallerM` taller than the box that
 * shares the most wall with it, when that shared wall is at least `ANNEX_LINK.minContactM` long (points every 0.5 m on the
 * box's edges within `ANNEX_LINK.touchM` of the host's outline). The dressing is threeBuildingFeatures.ts annexDressed.
 *
 * Read: URL `annexes`, page global `__canalRecallAnnexes`, env `ANNEXES`; '0' or '' is off, anything else on.
 */
export const ANNEXES_DEFAULT = true;
export const ANNEX_LINK = { minContactM: 3, touchM: 0.5, tallerM: 1, stepM: 0.5 } as const;

export function annexesEnabled(search?: string | null, env?: string | null): boolean {
  const g = globalThis as { __canalRecallAnnexes?: boolean };
  if (search === undefined && typeof g.__canalRecallAnnexes === 'boolean') return g.__canalRecallAnnexes;
  let q: string | null = null;
  try { q = search ? new URLSearchParams(search).get('annexes') : null; } catch { /* malformed */ }
  const v = q ?? env ?? null;
  return v === null || v === '' ? ANNEXES_DEFAULT : v !== '0';
}
let cached: boolean | undefined;
export function annexesOn(): boolean {
  if (cached !== undefined) return cached;
  const g = globalThis as { __canalRecallAnnexes?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  const q = (() => { try { return g.location?.search ? new URLSearchParams(g.location.search).get('annexes') : null; } catch { return null; } })();
  if (q === null && typeof g.__canalRecallAnnexes === 'boolean') return (cached = g.__canalRecallAnnexes);
  return (cached = annexesEnabled(g.location?.search ?? null, g.process?.env?.ANNEXES ?? null));
}
/** Tests and reports: force the flag (undefined: read it again). */
export const resetAnnexes = (v?: boolean) => { cached = v; };

type Pt = readonly [number, number];
type LinkFeature = { properties: Record<string, unknown>; geometry: unknown };
const M_PER_DEG_LAT = 110_540;

function outerRing(geometry: unknown): number[][] | null {
  const g = geometry as { type?: string; coordinates?: unknown };
  if (g?.type === 'Polygon') return (g.coordinates as number[][][])[0] ?? null;
  if (g?.type === 'MultiPolygon') return (g.coordinates as number[][][][])[0]?.[0] ?? null;
  return null;
}
const segDist = (p: Pt, a: Pt, b: Pt) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2));
  return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t);
};

/** Metres of `ring`'s outline within `touchM` of `other`'s (both local metres, closed or open). */
export function sharedWallM(ring: readonly Pt[], other: readonly Pt[], touchM: number = ANNEX_LINK.touchM, stepM: number = ANNEX_LINK.stepM): number {
  let m = 0;
  const close = (p: Pt) => { for (let j = 0; j < other.length; j++) if (segDist(p, other[j], other[(j + 1) % other.length]) <= touchM) return true; return false; };
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l < 1e-6) continue;
    const n = Math.max(1, Math.round(l / stepM));
    for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; if (close([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])) m += l / n; }
  }
  return m;
}

/** The id of the pand `feature` is an annex of, or null (see the module note). `others`: the chunk's and context's features. */
export function annexHostOf(feature: LinkFeature, others: readonly LinkFeature[], origin: { lng: number; lat: number }): string | null {
  const ring = outerRing(feature.geometry);
  if (!ring || ring.length < 4) return null;
  const p = feature.properties, own = Number(p.height);
  if (!Number.isFinite(own) || Number(p.minHeight) > 0.5) return null;
  const kx = 111_320 * Math.cos(origin.lat * Math.PI / 180);
  const local = (r: number[][]): Pt[] => r.slice(0, -1).map(([lng, lat]) => [(lng - origin.lng) * kx, (lat - origin.lat) * M_PER_DEG_LAT] as const);
  const mine = local(ring), pad = ANNEX_LINK.touchM;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of mine) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  let best: { id: string; m: number } | null = null;
  for (const o of others) {
    if (o === feature || o.properties.id === p.id) continue;
    const h = Number(o.properties.height);
    if (!(h >= own + ANNEX_LINK.tallerM) || Number(o.properties.minHeight) > 0.5) continue;
    const r = outerRing(o.geometry);
    if (!r) continue;
    // Nearly every pair ends here, so its box is measured without copying the ring (it was 0.8 GB of a phone's first 20 s).
    let u0 = Infinity, v0 = Infinity, u1 = -Infinity, v1 = -Infinity;
    for (let i = 0; i + 1 < r.length; i++) {
      const x = (r[i][0] - origin.lng) * kx, y = (r[i][1] - origin.lat) * M_PER_DEG_LAT;
      if (x < u0) u0 = x; if (x > u1) u1 = x; if (y < v0) v0 = y; if (y > v1) v1 = y;
    }
    if (u1 < x0 - pad || u0 > x1 + pad || v1 < y0 - pad || v0 > y1 + pad) continue;
    const m = sharedWallM(mine, local(r));
    if (m >= ANNEX_LINK.minContactM && (!best || m > best.m)) best = { id: String(o.properties.id), m };
  }
  return best?.id ?? null;
}

/** How far a street shed (gardenSheds.ts isStreetShed) looks for its house, metres: a back garden's length. */
export const SHED_HOUSE = { reachM: 25, tallM: 5 } as const;
/** The id of the nearest house to a shed that stands free of it, or null: a grounded pand of `tallM` or more within `reachM`. */
export function houseNear(feature: LinkFeature, others: readonly LinkFeature[], origin: { lng: number; lat: number }): string | null {
  const ring = outerRing(feature.geometry);
  if (!ring || ring.length < 4) return null;
  const kx = 111_320 * Math.cos(origin.lat * Math.PI / 180), n = ring.length - 1;
  let cx = 0, cy = 0;
  for (let i = 0; i < n; i++) { cx += ring[i][0] / n; cy += ring[i][1] / n; }
  let best: { id: string; d: number } | null = null;
  for (const o of others) {
    if (o === feature || o.properties.id === feature.properties.id || !(Number(o.properties.height) >= SHED_HOUSE.tallM) || Number(o.properties.minHeight) > 0.5) continue;
    const r = outerRing(o.geometry);
    // A first corner two city blocks off: no house of this shed.
    if (!r || Math.abs(r[0][0] - cx) * kx > 150 || Math.abs(r[0][1] - cy) * M_PER_DEG_LAT > 150) continue;
    for (let i = 0; i + 1 < r.length; i++) {
      const d = segDist([0, 0], [(r[i][0] - cx) * kx, (r[i][1] - cy) * M_PER_DEG_LAT], [(r[i + 1][0] - cx) * kx, (r[i + 1][1] - cy) * M_PER_DEG_LAT]);
      if (d <= SHED_HOUSE.reachM && (!best || d < best.d)) best = { id: String(o.properties.id), d };
    }
  }
  return best?.id ?? null;
}
