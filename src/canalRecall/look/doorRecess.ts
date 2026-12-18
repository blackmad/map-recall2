/**
 * Door reveal (2026-12-17, plan "Cheap depth and shadow: where to paint next", lane A). The window recess
 * (look/windowRecess.ts) gave every generic window a reveal; the generic front doors in the painted bay cells were still
 * flat paint, a white leaf stuck on the wall.
 *
 * A real front door sits back in its opening: the head's soffit and the far jamb show as shaded wall round the frame,
 * the head throws a shadow down the top of the leaf, the near jamb is a thin dark line, and the stone threshold catches
 * light on its top edge and drops a shadow onto the plinth below.
 *
 * What it draws, in bayTextures.ts only (the painted cells), and only through the colour pass's shade (the tint mask is
 * unchanged, and no triangle is added):
 *  - doorAt (the panelled door in its stone case): the reveal inside the case, the head shadow over the leaf and
 *    fanlight, the near jamb line, a lit edge on the step and its shadow on the plinth.
 *  - quietDoorAt (restrained and modern entries, raised entries, the stacked-balcony entry) and portiekPair (the Plan Zuid
 *    portiek pair): head and far jamb bands outside the frame, the head shadow, the near jamb line and a threshold.
 *  - the canal ground-assembly door (painted through windowAt, which already draws the window reveal): the far jamb's
 *    shadow over its dark lower panel and the threshold.
 * Every mark stays inside the door's own case or frame margin (DOOR_REVEAL_PX), so it never reaches the window or the
 * shutters beside it (shutterDoorClear.ts keeps those DOOR_CLEAR_PX off the door).
 *
 * Flag `?doorRecess=0|1` (page global `__canalRecallDoorRecess`, env DOOR_RECESS), default on (David, 2026-12-17: on
 * by default once the before/after reads). Off: every cell pixel exactly as before.
 */

type FlagGlobals = { __canalRecallDoorRecess?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };

export const DOOR_RECESS_DEFAULT = true;
/** How far the reveal reaches outside a frame drawn flush on the wall (px; 1 px = 1 cm). */
export const DOOR_REVEAL_PX = 8;
/** `?doorRecess=0|1`, else globalThis `__canalRecallDoorRecess`, else env DOOR_RECESS, else DOOR_RECESS_DEFAULT. */
export function doorRecessOn(search?: string): boolean {
  try {
    const g = globalThis as FlagGlobals;
    const q = search ?? g.location?.search;
    if (q) { const v = new URLSearchParams(q).get('doorRecess'); if (v !== null && v !== '') return v !== '0' && v !== 'false' && v !== 'off'; }
    if (search === undefined && typeof g.__canalRecallDoorRecess === 'boolean') return g.__canalRecallDoorRecess;
    const e = search === undefined ? g.process?.env?.DOOR_RECESS : undefined;
    return e === undefined || e === '' ? DOOR_RECESS_DEFAULT : e !== '0';
  } catch { return DOOR_RECESS_DEFAULT; }
}
