// Things that stand on the relief wait for it (random rides 2026-12-22, Ookmeerweg and Buikslotermeerplein: a café's
// chairs, screens and parasols hung a storey up). Until a place's relief has loaded its height is not known; taking 0
// (the canal streets' level) for it left everything in the polders, 2 to 4 m lower, floating. A layer leaves such
// things out and draws them on its next rebuild, which the arriving ground asks for (refreshGroundBases).
export type GroundBase = ((lngLat: [number, number]) => number | null | undefined) | null;

/** The things whose ground height is known; all of them where no ground is hooked up (a flat world). */
export function onKnownGround<T extends { lng: number; lat: number }>(things: readonly T[], base: GroundBase): T[] {
  return base ? things.filter(t => Number.isFinite(base([t.lng, t.lat]) ?? NaN)) : [...things];
}
