/**
 * `?kitRetail=0` (lane r25-g): street chunks draw their baked strip shopfronts, not the kit retail variant (live names
 * in the sign slots, side street shopfronts). Default on; a chunk with no variant draws the same either way.
 */
export function kitRetailEnabled(search?: string | null, env?: string | null): boolean {
  const q = search ? /[?&]kitRetail=([01])\b/.exec(search)?.[1] : undefined;
  const v = q ?? (env === '0' || env === '1' ? env : undefined);
  return v !== '0';
}
let cached: boolean | undefined;
export function kitRetailOn(): boolean {
  const g = globalThis as {__canalRecallKitRetail?: boolean; location?: {search?: string}; process?: {env?: Record<string, string | undefined>}};
  if (typeof g.__canalRecallKitRetail === 'boolean') return g.__canalRecallKitRetail;
  return (cached ??= kitRetailEnabled(g.location?.search ?? null, g.process?.env?.KIT_RETAIL ?? null));
}
