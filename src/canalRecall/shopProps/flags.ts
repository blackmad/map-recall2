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

/** Feedback 06bc9b79 (David 12-11, Bilderdijkstraat's wassalon: "tearing in the machines when I drive past"): a room's
 *  coplanar faces of different colours (the washer's porthole on its front, labels on shelves, rugs on the floor) are
 *  separated, the later one 4 mm out (shopProps/coplanar.ts). 44 of 146 archetypes had such pairs. Default on;
 *  `?roomCoplanar=0` (ROOM_COPLANAR=0, the global false) leaves them as before. */
export const roomCoplanarOn = flagDefaultOn('__canalRecallRoomCoplanar', /[?&]roomCoplanar=0\b/, 'ROOM_COPLANAR');

/** Feedback 515fd246 (David 12-11, Bilderdijkstraat's Bar Rio: "hanging flag looks bad, please model real flags off a
 *  flag pole"): the queer bar's flag is a real facade flag, a white pole 1.8 m out of a wall holder at 35 degrees with
 *  the cloth hanging from its outer end and rippled (flags/flagCloth.ts facadeFlagTris), not a stiff board under a stick.
 *  Free-standing masts (OSM man_made=flagpole) wave in the page's flag layer. Default on; `?flagCloth=0` (FLAG_CLOTH=0,
 *  the global false) draws the old board. */
export const flagClothOn = flagDefaultOn('__canalRecallFlagCloth', /[?&]flagCloth=0\b/, 'FLAG_CLOTH');

/** Feedback 44bcbb1e (David 12-11, Helmersbuurt: "what flag is this?"): the facade extra `house-flag` (facadeExtras.ts,
 *  since 2026-10-02) diced a flag onto 6 % of canal and 19th-century walls with no source, in one of three made-up
 *  colourings: the Dutch tricolour, a red-black-red Amsterdam flag without its saltires (the one he saw) or a red,
 *  orange and green three-stripe. Flags are now drawn only where a source names them (OSM masts, queer bars). Default
 *  on; `?houseFlagDice=1` (NO_HOUSE_FLAG_DICE=0, the global `__canalRecallNoHouseFlagDice` false) dices them as before. */
export const noHouseFlagDiceOn = flagDefaultOn('__canalRecallNoHouseFlagDice', /[?&]houseFlagDice=1\b/, 'NO_HOUSE_FLAG_DICE');

/** Feedback dbe03a9d (David 12-11, Kinkerstraat by INDIANAWEG: "texture fighting"): the retail front builder
 *  (retailFront.ts) laid some parts in one plane with others of another colour (a pui's jamb side on a pier's, the
 *  florist's bucket stand on the stall, a salon's mirror on its panel), so they z-fought as the rider passed: 30 of 576
 *  template fronts in the audit. The later part of each pair moves 4 mm out (shopProps/coplanar.ts), as in the rooms.
 *  Default on; `?frontCoplanar=0` (FRONT_COPLANAR=0, the global false) leaves the fronts as before. */
export const frontCoplanarOn = flagDefaultOn('__canalRecallFrontCoplanar', /[?&]frontCoplanar=0\b/, 'FRONT_COPLANAR');

/** Generic storefront upgrades (wall-mounted menukast menu boxes, fascia gooseneck sconce lamps, window café curtains /
 *  noren / frosted privacy bands, glazed-tile stall risers, doorway planters and gevelbankje café benches).
 *  Default on; `?shopUpgrades=0` (SHOP_UPGRADES=0, the global false) turns them off. */
export const shopUpgradesOn = flagDefaultOn('__canalRecallShopUpgrades', /[?&]shopUpgrades=0\b/, 'SHOP_UPGRADES');

/** Lane storefront-20261217 (feedback 417ac6d7, 0a3a94fa, 26ad24b2, ccd27292; David: "can we get rid of these flat blurry
 *  ones entirely?"): a window bay with a 3D room shows glass in the walls chunk until its room arrives, not a flat goods or
 *  parallax picture. Default on; `?paneGlass=0` (PANE_GLASS=0, the global false) draws the flat pane as before. */
export const paneGlassOn = flagDefaultOn('__canalRecallPaneGlass', /[?&]paneGlass=0\b/, 'PANE_GLASS');
/** Lane storefront-20261217 (feedback 0187b03e, Huidenstraat: "would like store interior pop-in to be less visible"): a
 *  rooms chunk dissolves in (and out) as other chunks do, over ROOM_FADE_MS, in front of the walls chunk's dark back.
 *  Default on; `?roomFade=0` (ROOM_FADE=0) switches as before. */
export const roomFadeOn = flagDefaultOn('__canalRecallRoomFade', /[?&]roomFade=0\b/, 'ROOM_FADE');
