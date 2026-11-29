/**
 * Stoops that meet their door (feedback 94a6ec37 "these stoops look wrong (they cover the door)" and 6b3aa469 "bad
 * stoops", Plantage/Entrepotdok, build eb7e2b0).
 *
 * The generic wall's door is painted in its cell (facadeOpenings.ts BAY_DOOR: its sill 24/340 of the ground storey, about
 * 0.24 m over the pavement). Two stoop paths stood in front of it as if it were a bel-etage door:
 *  - the dice 'stoop' (three 0.18 m slabs to 0.54 m, 1.2 m deep) and 'double-stoop' (a 0.75 m landing with side
 *    flights) of facadeExtras.ts hid the lower third of the door behind a stone block;
 *  - a spec-stated stoop (stoopExtra.ts, K-stoep #360) laid its landing at a bel-etage sill (0.9 m) in front of the
 *    painted door's lower part.
 * With the flag on (default), the dice stoops become the doorstep the painted door stands on (its own sill height, a
 * tread or two, no railing), and a stated stoop raises the door: a leaf in a white frame stands on the landing, over the
 * painted door, as the house rows' row-stoop draws it (facadeOrnaments.ts).
 *
 * Off switch: `?stoopDoor=0` (or STOOP_DOOR=0 in Node) draws both as before.
 */
import type { ExtraContext, ExtraSink } from './facadeExtraCore.js';
import { doorSpan } from './facadeOrnaments.js';

export const STOOP_DOOR_DEFAULT = true;

export function stoopDoorEnabled(search?: string | null, env?: string | null): boolean {
  const q = search ? /[?&]stoopDoor=([01])\b/.exec(search)?.[1] : undefined;
  const v = q ?? (env === '0' || env === '1' ? env : undefined);
  return v === undefined ? STOOP_DOOR_DEFAULT : v === '1';
}
let cached: boolean | undefined;
/** The flag for this page or process (a test may set `__canalRecallStoopDoor`). */
export function stoopDoorOn(): boolean {
  const g = globalThis as { __canalRecallStoopDoor?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallStoopDoor === 'boolean') return g.__canalRecallStoopDoor;
  return (cached ??= stoopDoorEnabled(g.location?.search ?? null, g.process?.env?.STOOP_DOOR ?? null));
}

export const DOOR_STEP = {
  /** One riser at most this tall; a painted sill under it draws no step (the paint already has one). */
  riseM: 0.18, minM: 0.08,
  /** The top tread's depth, and each lower tread's extra depth (m). */
  topM: 0.42, treadM: 0.28,
  /** Past the door leaf on each side (m). */
  sideM: 0.15,
  stone: '#cfc6b4',
} as const;

/**
 * The doorstep the painted door stands on: its top at the painted door's sill, so the whole leaf shows above it. A painted
 * sill under `DOOR_STEP.minM` gets none. True when drawn.
 */
export function doorStep(c: ExtraContext, s: ExtraSink): boolean {
  const d = doorSpan(c);
  if (!d || !c.groundLevel || c.shopfront) return false;
  const h = d.z0 - c.base;
  if (h < DOOR_STEP.minM) return false;
  const n = Math.max(1, Math.round(h / DOOR_STEP.riseM)), rise = h / n;
  const a0 = Math.max(0, d.x - d.hw - DOOR_STEP.sideM), a1 = Math.min(c.f.len, d.x + d.hw + DOOR_STEP.sideM);
  s.begin();
  for (let k = 0; k < n; k++) s.box(c.f, a0, a1, 0, DOOR_STEP.topM + (n - 1 - k) * DOOR_STEP.treadM, c.base + k * rise, c.base + (k + 1) * rise, DOOR_STEP.stone);
  return s.commit();
}

export const RAISED_DOOR = {
  /** The leaf and its frame stand this far proud of the wall, over the painted door (m). */
  out: 0.04, frameOut: 0.06, frameM: 0.1,
  /** Head room kept under the first floor (m). */
  headroomM: 0.3, minLeafM: 1.8,
  leaf: '#3b2f27', frame: '#f2efe6',
} as const;

/**
 * A stated stoop's door, raised onto its landing (top `landingZ`, absolute): a leaf the painted door's width and height
 * (kept under the first floor) in a white frame, over the painted door. False when the ground storey has no room for
 * a leaf of `RAISED_DOOR.minLeafM` above the landing.
 */
export function raisedDoor(c: ExtraContext, s: ExtraSink, landingZ: number): boolean {
  const d = doorSpan(c);
  if (!d) return false;
  const top = Math.min(landingZ + (d.z1 - d.z0), c.base + c.layout.groundM - RAISED_DOOR.headroomM);
  if (top - landingZ < RAISED_DOOR.minLeafM) return false;
  const F = RAISED_DOOR.frameM, l = d.x - d.hw, r = d.x + d.hw;
  s.begin();
  s.strip(c.f, l, r, RAISED_DOOR.out, landingZ, top, RAISED_DOOR.leaf);
  s.strip(c.f, l - F, l, RAISED_DOOR.frameOut, landingZ, top + F, RAISED_DOOR.frame);
  s.strip(c.f, r, r + F, RAISED_DOOR.frameOut, landingZ, top + F, RAISED_DOOR.frame);
  s.strip(c.f, l - F, r + F, RAISED_DOOR.frameOut, top, top + F, RAISED_DOOR.frame);
  // The painted door's head above the raised one would read as a second door: the wall closes it.
  if (d.z1 > top + F + 0.02) s.strip(c.f, l - F, r + F, RAISED_DOOR.out, top + F, d.z1 + 0.05, c.wallHex);
  return s.commit();
}
