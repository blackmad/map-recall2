// Lane retail-r2-20261129: the second round of independents' fronts (retailIndependents.ts INDIE_R2), its own switch so
// `?retailIndie2=0` (RETAIL_INDIE2=0 in Node) draws exactly round 1 (lane retail-categories-20261128): the eatery and
// beauty-salon rows stay undrawn, jewellers, furniture and interior shops, launderettes and vishandels stay generic, and
// the second goods block (retailGoods.ts GOODS_KINDS_2) is not allocated. `?retailIndie=0` turns off both rounds.
// A leaf module (no imports) so retailPages.ts and retailIndependents.ts can both read it.
export const RETAIL_INDIE2_DEFAULT = true;
export function retailIndie2Enabled(search?: string | null, env?: string | null): boolean {
  const q = search ? /[?&]retailIndie2=([01])\b/.exec(search)?.[1] : undefined;
  const v = q ?? (env === '0' || env === '1' ? env : undefined);
  return v === undefined ? RETAIL_INDIE2_DEFAULT : v === '1';
}
let cached: boolean | undefined;
/** The flag for this page, worker (engine/workerPool.ts forwards it) or process; a test sets `__canalRecallRetailIndie2`. */
export function retailIndie2On(): boolean {
  const g = globalThis as { __canalRecallRetailIndie2?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallRetailIndie2 === 'boolean') return g.__canalRecallRetailIndie2;
  return (cached ??= retailIndie2Enabled(g.location?.search ?? null, g.process?.env?.RETAIL_INDIE2 ?? null));
}
