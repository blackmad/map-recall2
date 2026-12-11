// Lane shop-small-fixes-20261211 (feedback triage 2026-12-11, clusters R5, R6c, R8, R12): each fix behind its own flag,
// read in the page, in the mesh worker (engine/workerPool.ts withWorkerFlags forwards them) and in Node from the
// environment; a test sets the global. Off, every buffer is as before (byte-identical).

type G = { location?: { search?: string }; process?: { env?: Record<string, string | undefined> } } & Record<string, unknown>;

function flag(global: string, name: string, env: string): () => boolean {
  const query = new RegExp(`[?&]${name}=1\\b`);
  let cached: boolean | undefined;
  return () => {
    const g = globalThis as G;
    if (typeof g[global] === 'boolean') return g[global] as boolean;
    return (cached ??= query.test(g.location?.search ?? '') || g.process?.env?.[env] === '1');
  };
}

/** A fix turned on by default after its A/B: `?name=0` (ENV=0) turns it off, `?name=1` or nothing leaves it on. */
function flagDefaultOn(global: string, name: string, env: string): () => boolean {
  const query = new RegExp(`[?&]${name}=0\\b`);
  let cached: boolean | undefined;
  return () => {
    const g = globalThis as G;
    if (typeof g[global] === 'boolean') return g[global] as boolean;
    return (cached ??= !(query.test(g.location?.search ?? '') || g.process?.env?.[env] === '0'));
  };
}

/** `extrasGrid` (default on since lane shops-ride-review 2026-12-11, cause 8 of the 12-11 triage; `?extrasGrid=0` /
 *  EXTRAS_GRID=0 off), R8: the French-balcony railings stand on their own storey's painted windows (a
 *  described row's record boxes, else the bay grid), as wide as the window; window grilles are never dice and, where a
 *  register states them, cover the ground storey's own windows, sized to each. Notes 31ab9a46, fc012d2b. Since 12-11 also: a basement railing
 *  stands before a ground window clear of every door (2d036e59), an upper flower box under its own window's sill and as
 *  wide as it (b7d3702a). */
export const extrasGridOn = flagDefaultOn('__canalRecallExtrasGrid', 'extrasGrid', 'EXTRAS_GRID');
/** `?signFlush=1` (SIGN_FLUSH=1), R5: a lettered board's word quads take the board's own surface (the flat cell's
 *  shade and the wall gain), so the letters' ground is the board, not a lighter or darker plate. Notes da412b73, c11953ae. */
export const signFlushOn = flag('__canalRecallSignFlush', 'signFlush', 'SIGN_FLUSH');
/** `?noEmptyBoard=1` (NO_EMPTY_BOARD=1), R6c: a template front with no name to letter (no word, logo, chain or measured
 *  board) draws no fascia board: the pui keeps its frame head and cap. Note 4c8f913e. */
export const noEmptyBoardOn = flag('__canalRecallNoEmptyBoard', 'noEmptyBoard', 'NO_EMPTY_BOARD');
/** `?propGround=1` (PROP_GROUND=1), R12: the pavement props stand on the pavement's top (roadSurfaces SIDEWALK_TOP over
 *  the relief), not on the pand's base. Notes 58196008, 317c9df6. */
export const propGroundOn = flag('__canalRecallPropGround', 'propGround', 'PROP_GROUND');
