// `?retailBays=1` (RETAIL_BAYS=1 in Node, `__canalRecallRetailBays` in tests): off by default, byte-identical when off.
export function retailBaysOn(): boolean {
  const g = globalThis as { __canalRecallRetailBays?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallRetailBays === 'boolean') return g.__canalRecallRetailBays;
  return /[?&]retailBays=1\b/.test(g.location?.search ?? '') || g.process?.env?.RETAIL_BAYS === '1';
}
