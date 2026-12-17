/**
 * Window recess, sills and plinth contact (2026-12-17, salvaged from Antigravity commit 0726c71205 on the held
 * lane-archive/lane/plan-centrum-generic-20261207 branch, re-applied to the post 14 December window code).
 *
 * Why: a generic window is a frame and a flat glass gradient, so a front reads as a printed sheet. A real opening sits
 * in a reveal: the head throws a shadow down the top of the glass, the jambs darken its sides, a sash bar shades the
 * pane under it, and a sill catches light on its top edge and drops a shadow onto the wall below. A ground storey meets
 * the pavement with a contact shadow.
 *
 * What it draws, everywhere a generic bay is drawn:
 *  - bayTextures.ts (the painted cells): head and jamb shade inside the glass; a lit edge and drop shadow on stone
 *    sills; a slim sill under a punched window that has no lintel, sill board or assembly; the plinth's capping
 *    lines and pavement contact, and a contact shadow under a shopfront.
 *  - windowSdf.ts (the analytic windows in the city shader): the same head, jamb and under-bar shade on the glass (or
 *    on the view's share of it when glass has a view), and a bevel on the frame's top and bottom rails.
 * The Antigravity commit also drew its own smooth wall grain; that part is not taken, because `wallSurface`
 * (look/wallSurface.ts, on since 2026-12-12) already paints smooth cells.
 *
 * Flag `?windowRecess=0|1` (page global `__canalRecallWindowRecess`, env WINDOW_RECESS), default on pending David's
 * frame approval. Off: every cell pixel and the shader text exactly as before.
 */

type FlagGlobals = { __canalRecallWindowRecess?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };

export const WINDOW_RECESS_DEFAULT = true;
/** `?windowRecess=0|1`, else globalThis `__canalRecallWindowRecess`, else env WINDOW_RECESS, else WINDOW_RECESS_DEFAULT. */
export function windowRecessOn(search?: string): boolean {
  try {
    const g = globalThis as FlagGlobals;
    const q = search ?? g.location?.search;
    if (q) { const v = new URLSearchParams(q).get('windowRecess'); if (v !== null && v !== '') return v !== '0' && v !== 'false' && v !== 'off'; }
    if (search === undefined && typeof g.__canalRecallWindowRecess === 'boolean') return g.__canalRecallWindowRecess;
    const e = search === undefined ? g.process?.env?.WINDOW_RECESS : undefined;
    return e === undefined || e === '' ? WINDOW_RECESS_DEFAULT : e !== '0';
  } catch { return WINDOW_RECESS_DEFAULT; }
}
