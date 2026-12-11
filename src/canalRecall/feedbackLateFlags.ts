// Lane feedback-late-20261211 (David's notes 2026-12-11 11:05-11:20, Kinkerbuurt / Ten Katestraat): each systemic fix
// behind its own flag, read in the page, in the mesh worker (engine/workerPool.ts withWorkerFlags forwards them) and in
// Node from the environment; a test sets the global. Off (the default), every buffer is as before (byte-identical).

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

/** `?flowerFit=1` (FLOWER_FIT=1): flower boxes hang under a real window's sill. The ground row (`ground-flower-boxes`)
 *  stood at a fixed 0.95 m on the FIRST UPPER storey's window axes, so on a shop wall it floated in front of the shop
 *  glass and its door (note 634bea35, Ten Katestraat); it now takes the ground storey's own windows, never on a shop
 *  wall, never over any door. The upper row (`flower-boxes`) skips a window whose glass comes down to the floor (a
 *  post-war glass wall, note 8d7fa6e3 Kinkerstraat), where it hung in front of the pane. */
export const flowerFitOn = flag('__canalRecallFlowerFit', 'flowerFit', 'FLOWER_FIT');

/** `?doorHeadFit=1` (DOOR_HEAD_FIT=1): the dice parts over a door (canal `door-pediment`, c19/school/post-war
 *  `door-canopy`, post-war/modern `entrance-slab`) sit DOOR_HEAD_CLEAR_M over the painted door's own head (doorSpans),
 *  clear of its painted surround. They stood at fixed heights (2.6-2.75 m), so on a ground storey taller than ~3.6 m,
 *  where the door's head scales with the storey, the slab cut through the door and its fanlight (note 77f62561, Ten
 *  Katestraat: an entrance slab at 2.6 m over a door whose head is at 2.76 m), and on a low storey a pediment floated
 *  half a metre over the door. A door whose head leaves no room under the first floor gets none. */
export const doorHeadFitOn = flag('__canalRecallDoorHeadFit', 'doorHeadFit', 'DOOR_HEAD_FIT');
/** Clearance between the painted door's head and the underside of the part over it (m): the painted surround's band. */
export const DOOR_HEAD_CLEAR_M = 0.35;

/** `?cornerFit=1` (CORNER_FIT=1): the Amsterdam School corner pieces (the stepped sandstone `corner-sculpture`, the
 *  `school-tower`) stand at a street corner, the end of the facet where the ring turns onto another street wall, never
 *  at a party wall in the middle of a row (they took a random end: note b9c7da0c Bellamystraat, "what is this"). Over a
 *  shop the sculpture starts above the ground storey instead of cutting into the shop's board (note 5ac45027, Ten
 *  Katestraat × Bellamystraat). */
export const cornerFitOn = flag('__canalRecallCornerFit', 'cornerFit', 'CORNER_FIT');
