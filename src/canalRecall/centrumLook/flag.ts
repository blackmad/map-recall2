/**
 * The centrum look's flag (lane centrum-generic-20261211), kept free of imports so the row-front loader and the world
 * switch can read it: `?centrumLook=1`, CENTRUM_LOOK=1 in Node, `globalThis.__canalRecallCentrumLook` in tests. Default
 * off; off, nothing is fetched and every feature draws as before (byte-identical).
 */
export function centrumLookOn(): boolean {
  const g = globalThis as { __canalRecallCentrumLook?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallCentrumLook === 'boolean') return g.__canalRecallCentrumLook;
  try {
    const q = new URLSearchParams(g.location?.search ?? '').get('centrumLook');
    if (q !== null) return q === '1';
  } catch { /* no location */ }
  return g.process?.env?.CENTRUM_LOOK === '1';
}
/** Where the integrator publishes the look's records, under the site root (staged in data/buurt-generators/centrum-look/). */
export const CENTRUM_LOOK_BROWSER_PATH = 'data/front-records/centrum-look.json';
/** The staged file the lane writes (scripts/centrum-generic/stage.ts); Node reads it when CENTRUM_LOOK_RECORDS is unset. */
export const CENTRUM_LOOK_STAGED_PATH = 'data/buurt-generators/centrum-look/row-front.json';
