// Lane retail-pass-20261119 flags, read in the mesh worker from its own URL (engine/workerPool.ts withWorkerFlags
// forwards them) and in Node from the environment; a test sets the global. Both default off until David signs off.

type G = { location?: { search?: string }; process?: { env?: Record<string, string | undefined> } } & Record<string, unknown>;

function flag(global: string, query: RegExp, env: string): () => boolean {
  let cached: boolean | undefined;
  return () => {
    const g = globalThis as G;
    if (typeof g[global] === 'boolean') return g[global] as boolean;
    return (cached ??= query.test(g.location?.search ?? '') || g.process?.env?.[env] === '1');
  };
}

/** Default-on flags: `?name=0` (ENV=0, the global set false) turns them off. */
function flagDefaultOn(global: string, off: RegExp, env: string): () => boolean {
  let cached: boolean | undefined;
  return () => {
    const g = globalThis as G;
    if (typeof g[global] === 'boolean') return g[global] as boolean;
    return (cached ??= !off.test(g.location?.search ?? '') && g.process?.env?.[env] !== '0');
  };
}

/** `?shopPass=1` (SHOP_PASS=1): round 1's visual pass on the shop props (salon styling stations at full size with lit
 *  mirrors, and the other round-1 template changes in shopProps/layout.ts SHOP_PROPS_PASS). */
export const shopPassOn = flag('__canalRecallShopPass', /[?&]shopPass=1\b/, 'SHOP_PASS');
/** `?shopInteriors=1` (SHOP_INTERIORS=1): round 2's shallow rooms behind shop glass (shopProps/interiors.ts). */
export const shopInteriorsOn = flag('__canalRecallShopInteriors', /[?&]shopInteriors=(1|all)\b/, 'SHOP_INTERIORS');
/** `?shopInteriors=all` (SHOP_INTERIORS_ALL=1): rooms on every INTERIOR_TEMPLATES type, for review; `=1` salons only
 *  (coordinator 2026-11-19: rooms stay on salons until they win a blind elsewhere). */
export const shopInteriorsAllOn = flag('__canalRecallShopInteriorsAll', /[?&]shopInteriors=all\b/, 'SHOP_INTERIORS_ALL');
/** The gallery's 3D rooms behind shop glass (shopProps/archetypes, one source with shopfronts.html). Default on since
 *  2026-12-11 with the near-room tier (nearRooms.ts): rooms are their own chunks per z18 tile within ROOM_NEAR_M of the
 *  rider, measured at Kalverstraat (desktop, dpr 2) at 4 rooms chunks, 43.6k room triangles, +190k resident vertices
 *  (~+6 MB) and +4 draw calls. `?shop3dInteriors=0` (SHOP_3D_INTERIORS=0, the global set false) turns them off. */
export const shop3dInteriorsOn = flagDefaultOn('__canalRecallShop3dInteriors', /[?&]shop3dInteriors=0\b/, 'SHOP_3D_INTERIORS');
/** A rainbow flag outside each queerBar template (lane shop-interiors-20261211). Default on; `?queerFlags=0` (QUEER_FLAGS=0) off. */
export const queerFlagsOn = flagDefaultOn('__canalRecallQueerFlags', /[?&]queerFlags=0\b/, 'QUEER_FLAGS');

/** Feedback 91f17bb1 / 586ae05c (lane r23-a 2026-11-29, Ferdinand Bolstraat's barber from the air: "texture fighting in
 *  barber shop window", "mirrors acting weird?"): the barber station's mirror frame is four bars round its glass, as the
 *  styling station's is, never a panel behind it. In the window relief (retailFront.ts INSIDE.squash 0.012) the old
 *  panel sat 0.12 mm behind the glass and the two z-fought from the air. Default on; `?barberMirror=0`
 *  (BARBER_MIRROR=0, `__canalRecallBarberMirror = false`) draws the panel as before. */
export function barberMirrorBarsOn(): boolean {
  const g = globalThis as G;
  if (typeof g.__canalRecallBarberMirror === 'boolean') return g.__canalRecallBarberMirror as boolean;
  return (barberCached ??= !/[?&]barberMirror=0\b/.test(g.location?.search ?? '') && g.process?.env?.BARBER_MIRROR !== '0');
}
let barberCached: boolean | undefined;
