// Live retail in custom buildings: on by default since the citywide flip (David approved the pilot 2026-12-17).
// `?retailBays=0` (RETAIL_BAYS=0 in Node, `__canalRecallRetailBays = false` in tests) turns it off: the models' bays then
// stay empty lined voids, since their baked shopfronts are gone.
export function retailBaysOn(): boolean {
  const g = globalThis as { __canalRecallRetailBays?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallRetailBays === 'boolean') return g.__canalRecallRetailBays;
  return !/[?&]retailBays=0\b/.test(g.location?.search ?? '') && g.process?.env?.RETAIL_BAYS !== '0';
}
