/**
 * Curved erker plans (`bayWindows.plan`, lean faces round 19). The multi-bay erker was canted only: a 0.55 m front with
 * 0.25 m angled returns. Oud-Zuid rows of 1895-1910 bow it instead, and the canted box read wrong on every one:
 *  - hooch-8-22 plots 3, 6 and 7 (Pieter de Hoochstraat): brick bows over storeys 1-2, curved sashes, a flat lid;
 *  - lairesse-7-19 plot 2 (De Lairessestraat): a white rounded erker, the glass turning round its corners;
 *  - obrecht-75-81 plot 1 (Obrechtstraat): a rounded brick bay over storeys 1-2 above the shop canopy;
 *  - honthorst-30-40 plot 2 (Honthorststraat): a rounded bay under a stone balustrade.
 * `segmental`: a circular arc over the erker span rising `depthM` at its middle (the sides meet the wall at an angle);
 * `round`: a half ellipse whose sides leave the wall square, as deep as half the span up to `roundMaxDepthM`.
 * The arc is drawn as flat facets (one light each); `canted` (or absent) keeps the trapezoid byte for byte.
 */
export const ERKER_PLANS = ['canted', 'segmental', 'round'] as const;
export type ErkerPlan = typeof ERKER_PLANS[number];

export const CURVED_ERKER = {
  /** Rise of a segmental bow at its middle (the canted erker's depth). */
  segmentalDepthM: 0.55,
  /** Deepest round erker (half the span otherwise). */
  roundMaxDepthM: 0.9,
  /** Target facet width along the arc, and the facet count bounds. */
  facetM: 0.55, minFacets: 4, maxFacets: 8,
} as const;

const r4 = (v: number) => Math.round(v * 1e4) / 1e4;

/** Depth of a curved erker of span `widthM`. */
export function curvedErkerDepth(plan: Exclude<ErkerPlan, 'canted'>, widthM: number): number {
  return plan === 'segmental' ? CURVED_ERKER.segmentalDepthM : r4(Math.min(widthM / 2, CURVED_ERKER.roundMaxDepthM));
}

/**
 * The plan polyline of a curved erker of span `widthM`, x along the wall from its left edge, z outward: from [0, 0] to
 * [widthM, 0] through the arc, symmetric about the middle (so a mirrored front needs no flip).
 */
export function curvedErkerPlan(plan: Exclude<ErkerPlan, 'canted'>, widthM: number): [number, number][] {
  const d = curvedErkerDepth(plan, widthM), half = widthM / 2;
  let at: (t: number) => [number, number], length: number;
  if (plan === 'round') {
    at = t => [half * (1 - Math.cos(Math.PI * t)), d * Math.sin(Math.PI * t)];
    length = Math.PI * Math.sqrt((half * half + d * d) / 2);
  } else {
    const R = (half * half + d * d) / (2 * d), a = Math.asin(Math.min(1, half / R));
    at = t => { const th = -a + 2 * a * t; return [half + R * Math.sin(th), d - R + R * Math.cos(th)]; };
    length = 2 * a * R;
  }
  const n = Math.max(CURVED_ERKER.minFacets, Math.min(CURVED_ERKER.maxFacets, Math.round(length / CURVED_ERKER.facetM)));
  return Array.from({length: n + 1}, (_, k) => k === 0 ? [0, 0] as [number, number] : k === n ? [r4(widthM), 0] as [number, number] : at(k / n).map(r4) as [number, number]);
}
