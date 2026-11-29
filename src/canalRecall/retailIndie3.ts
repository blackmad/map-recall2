// Lane r25-c-shop-looks-20261129: the fourth round of independents' fronts (retailIndependents.ts INDIE_R4 and the
// trade-family fallback), its own switch so `?retailIndie3=0` (RETAIL_INDIE3=0 in Node) draws exactly round 3 plus FSQ:
// the new templates are not classified or drawn, the salon keeps its held round-3 state, and the two goods2 cells this
// round adds (gallery, goodsMixed) stay the layer's ground. A leaf module (no imports) so retailGoods.ts,
// retailTemplates.ts and retailIndependents.ts can all read it; engine/workerPool.ts forwards it to the mesh workers.
export const RETAIL_INDIE3_DEFAULT = true;
export function retailIndie3Enabled(search?: string | null, env?: string | null): boolean {
  const q = search ? /[?&]retailIndie3=([01])\b/.exec(search)?.[1] : undefined;
  const v = q ?? (env === '0' || env === '1' ? env : undefined);
  return v === undefined ? RETAIL_INDIE3_DEFAULT : v === '1';
}
let cached: boolean | undefined;
/** The flag for this page, worker or process; a test sets `__canalRecallRetailIndie3`. */
export function retailIndie3On(): boolean {
  const g = globalThis as { __canalRecallRetailIndie3?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallRetailIndie3 === 'boolean') return g.__canalRecallRetailIndie3;
  return (cached ??= retailIndie3Enabled(g.location?.search ?? null, g.process?.env?.RETAIL_INDIE3 ?? null));
}
