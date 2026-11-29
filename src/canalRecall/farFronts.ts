// Lane r24-d-20261129 (perf ceilings): shopfronts in the coarse tier (the runtime coarse chunk and the baked shells,
// drawn only beyond the detail ring, 220-300 m out) keep their mass and colour, the fascia board, cap, glass and
// awning, and drop the sub-metre detail no one reads from there: the letters on the board and glass, the props in and
// before the window, mullions and glazing bars, the blade's glyph. Retail rounds 2-3 grew the baked shells 10-15 %
// (frontage +38 % in cell -1_0), which put three pinned desktop poses over their frame-count ceilings.
// A leaf module (no imports), read by threeBuildingFeatures.ts in the browser workers (engine/workerPool.ts forwards the
// page's query) and in the world compiler (env).
//   ?farFronts=0   (FAR_FRONTS=0)   the coarse tier draws every shopfront in full, as before.
const RE = /[?&]farFronts=([01])\b/;
let cached: boolean | undefined;

/** Whether the coarse tier draws its shopfronts in the far form (default on). */
export function farFrontsEnabled(search?: string | null, env?: string | null): boolean {
  const q = search ? RE.exec(search)?.[1] : undefined;
  const v = q ?? (env === '0' || env === '1' ? env : undefined);
  return v === undefined ? true : v === '1';
}

export function farFrontsOn(): boolean {
  const g = globalThis as Record<string, unknown> & { location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallFarFronts === 'boolean') return g.__canalRecallFarFronts as boolean;
  return (cached ??= farFrontsEnabled(g.location?.search ?? null, g.process?.env?.FAR_FRONTS ?? null));
}
