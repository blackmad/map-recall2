/**
 * `?stoops=1` (lane canal-stoops, 2026-12-12; default off): canal-belt stoops from evidence, not dice.
 *
 * A blind judge at three Keizersgracht/Singel rows said the real houses stand behind stone stoops with iron railings and
 * both game versions look bare. The typed stoop (buildingRecipe/stoop.ts, K-stoep #360) already draws what a HouseSpec
 * states; the register states it for ~12 % of the belt's monuments, so most belt stoops have no evidence. This flag adds
 * three things, each byte-identical when off:
 *
 *  1. **Read stoops.** A stoop read off a city panorama crop (HouseSpec source `vision-judge`, scripts/kit-stoep/reads;
 *     houseSpec/view.ts `stoopRead`) reaches the generic path as `specStoop` only with the flag on. A read "no stoop"
 *     (`stoopRead: false`) marks the pand `specNoStoop`: no slab stoop (`?stoopDoor=0`); the painted door keeps its doorstep.
 *  2. **Hardstone.** A stone stoop is Belgian blue hardstone (hardsteen), not the warm sandstone of the kit default: the
 *     treads, landing and cheeks take `STOOP_HARDSTONE`.
 *  3. Nothing else: the flight, landing, railing, souterrain opening and raised door are the K-stoep component's.
 *
 * Read: URL `stoops`, page global `__canalRecallStoops`, env `STOOPS`; '1' is on, anything else off. The building
 * workers get it through engine/workerPool.ts withWorkerFlags (the URL or the page global).
 */
export const STOOPS_DEFAULT = false;

/** Belgian blue hardstone (hardsteen) as an albedo, not a measurement: a cool grey darker than the game's stone trim
 *  (#c2c2bd). In the pose panoramas the stoops read darker and bluer than the stone beside them (Keizersgracht 409 in
 *  shade: landing #5a7990, its stone front #698491; the whole crop carries the sky's blue cast, so no pixel is an albedo). */
export const STOOP_HARDSTONE = '#9a9fa3';

export function stoopsEnabled(search?: string | null, env?: string | null): boolean {
  let q: string | null = null;
  try { q = search ? new URLSearchParams(search).get('stoops') : null; } catch { /* malformed */ }
  const v = q ?? env ?? null;
  return v === null || v === '' ? STOOPS_DEFAULT : v === '1';
}
let cached: boolean | undefined;
/** The flag for this page, worker or process. */
export function stoopsOn(): boolean {
  if (cached !== undefined) return cached;
  const g = globalThis as { __canalRecallStoops?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  const q = (() => { try { return g.location?.search ? new URLSearchParams(g.location.search).get('stoops') : null; } catch { return null; } })();
  if (q === null && typeof g.__canalRecallStoops === 'boolean') return (cached = g.__canalRecallStoops);
  return (cached = stoopsEnabled(g.location?.search ?? null, g.process?.env?.STOOPS ?? null));
}
/** Tests and reports: force the flag (undefined: read it again). */
export const resetStoops = (v?: boolean) => { cached = v; };
