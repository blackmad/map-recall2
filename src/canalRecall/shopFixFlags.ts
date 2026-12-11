// Lane shop-small-fixes-20261211 (feedback triage 2026-12-11, clusters R5, R6c, R8, R12): each fix behind its own flag,
// read in the page, in the mesh worker (engine/workerPool.ts withWorkerFlags forwards them) and in Node from the
// environment; a test sets the global. Off, every buffer is as before (byte-identical).

type G = { location?: { search?: string }; process?: { env?: Record<string, string | undefined> } } & Record<string, unknown>;

/** A flag that is on unless `?<name>=0`, `<ENV>=0` or the global set false. */
function flagDefaultOn(global: string, name: string, env: string): () => boolean {
  const query = new RegExp(`[?&]${name}=0\\b`);
  let cached: boolean | undefined;
  return () => {
    const g = globalThis as G;
    if (typeof g[global] === 'boolean') return g[global] as boolean;
    return (cached ??= !query.test(g.location?.search ?? '') && g.process?.env?.[env] !== '0');
  };
}

function flag(global: string, name: string, env: string): () => boolean {
  const query = new RegExp(`[?&]${name}=1\\b`);
  let cached: boolean | undefined;
  return () => {
    const g = globalThis as G;
    if (typeof g[global] === 'boolean') return g[global] as boolean;
    return (cached ??= query.test(g.location?.search ?? '') || g.process?.env?.[env] === '1');
  };
}

/** `?extrasGrid=1` (EXTRAS_GRID=1), R8: the French-balcony railings stand on their own storey's painted windows (a
 *  described row's record boxes, else the bay grid), as wide as the window; window grilles are never dice and, where a
 *  register states them, cover the ground storey's own windows, sized to each. Notes 31ab9a46, fc012d2b. */
export const extrasGridOn = flag('__canalRecallExtrasGrid', 'extrasGrid', 'EXTRAS_GRID');
/** Default on since 2026-12-11 (lane shop-interiors, David's Fysio Beter shot: each word of FYSIO BETER on its own grey
 *  plate); `?signFlush=0` (SIGN_FLUSH=0) off. R5: a lettered board's word quads take the board's own surface (the flat
 *  cell's shade and the wall gain), so the letters' ground is the board, not a lighter or darker plate. Notes da412b73, c11953ae. */
export const signFlushOn = flagDefaultOn('__canalRecallSignFlush', 'signFlush', 'SIGN_FLUSH');
/** `?noEmptyBoard=1` (NO_EMPTY_BOARD=1), R6c: a template front with no name to letter (no word, logo, chain or measured
 *  board) draws no fascia board: the pui keeps its frame head and cap. Note 4c8f913e. */
export const noEmptyBoardOn = flag('__canalRecallNoEmptyBoard', 'noEmptyBoard', 'NO_EMPTY_BOARD');
/** `?propGround=1` (PROP_GROUND=1), R12: the pavement props stand on the pavement's top (roadSurfaces SIDEWALK_TOP over
 *  the relief), not on the pand's base. Notes 58196008, 317c9df6. */
export const propGroundOn = flag('__canalRecallPropGround', 'propGround', 'PROP_GROUND');
