// Ground v2 G2c (lane ground-v2-g2c-20261218): the surface the bake drapes is the worker's own riding surface.
//
// G2a baked the relief (with the register's floor caps), so on every deck ramp, deck end, bank climb and tunnel cut the
// baked ground stood where the worker's did not, and the runtime kept the worker's surface there (groundV2Keep.ts, the
// own zone). G2c bakes surface.ts `height` instead: the relief, each cut's relief (wall tops, lids over portals and
// covered passages), the street-dip fills, the decks' lift (continuous: smoothstep over the deck's blend) and each open
// cut strip's floor. Its only breaks are the cuts' walls and portals, which the bake takes as level regions
// (groundConstraints.ts cutConstraints) so the mesh breaks exactly there, each side on its own height:
//
//   floor    an open strip's (tunnels.ts locateCut floor, the lowest of the open strips within CUT_PAD_M);
//   relief   where the cut lifts the land (tunnels.ts cutRelief within CUT_PAD_M: the wall tops over DIP_M beside it,
//            the lids past its closed mouths, a merged median on the floors), the highest of the cuts' as `ground`;
//   outside  `height`, except at a cut (within CUT_PAD_M of where either answers), where the raw relief does: the
//            regions are rings (cutRing, cutReliefRings: offset at each station's mean normal), which part from
//            locateCut's strip by a few cm at a bend, and a triangle outside a ring stands on the relief there.
//
// The floor caps stay as G2a baked them (min(street level, ground) inside each reviewed deck ring): the worker's relief
// caps only with `?dryWayDecks=registered`, so a cap ring stays the worker's own zone (groundV2Keep.ts).
//
// Pure: no THREE, no DOM. Shared by the bake, its audit and the runtime's own zone, so all three read one surface.

import { cutRelief, locateCut, type Cut } from './tunnels.js';
import { cappedRelief, type FloorCap } from './groundV2Caps.js';

type HeightFn = (x: number, y: number) => number;

/** The surface functions the bake reads (surface.ts GroundSurface). */
export interface V2SurfaceFns { relief: HeightFn; ground: HeightFn; height: HeightFn; deckWeight: (x: number, y: number) => number; cutFloor: HeightFn }

/**
 * How far past an open strip (locateCut's) its floor still answers, metres: a u16 grid vertex lies up to 11 mm off a
 * ring, and the ring (cutRing) parts from locateCut's strip at a bend (0_0's Oosterdok ramps: a 3.7 m wall's worth of
 * error along a bend in the first G2c bake, where the outside's triangles read the floor).
 */
export const CUT_PAD_M = 0.5;

/** The lowest floor of the cuts whose strip open to the sky holds (x, y) within `pad` metres (NaN: none). */
export function openFloorNear(cuts: readonly Cut[], x: number, y: number, pad = CUT_PAD_M): number {
  let z = NaN;
  for (const c of cuts) {
    const [x0, y0, x1, y1] = c.bbox;
    if (x < x0 - pad || x > x1 + pad || y < y0 - pad || y > y1 + pad) continue;
    const h = locateCut(c, x, y);
    if (!h) continue;
    const end = c.s[c.s.length - 1];
    if (h.s < -pad || h.s > end + pad || h.lateral > h.left + pad || h.lateral < -h.right - pad) continue;
    // Under a cover (past its portals by more than the pad) the strip is not open.
    if (c.cover && h.s > c.s[c.cover.from] + pad && h.s < c.s[c.cover.to] - pad) continue;
    z = z === z ? Math.min(z, h.floor) : h.floor;
  }
  return z;
}

/** The cuts' relief at (x, y) as surface.ts `ground` reads it (the highest answer), every bound `pad` wider; NaN where none answers. */
export function cutReliefNear(cuts: readonly Cut[], x: number, y: number, raw: number, pad = CUT_PAD_M): number {
  let cz = NaN;
  for (const c of cuts) {
    const [x0, y0, x1, y1] = c.bbox;
    if (x < x0 - pad || x > x1 + pad || y < y0 - pad || y > y1 + pad) continue;
    const h = locateCut(c, x, y);
    if (!h) continue;
    const v = cutRelief(c, h, raw, pad);
    if (v === v) cz = cz === cz ? Math.max(cz, v) : v;
  }
  return cz;
}

export interface V2Heights {
  /** The bake's ground: `height` with the floor caps (what the own zone compares the worker's surface with). */
  ground: HeightFn;
  /** Without the caps (the bake's `relief`, the outside of every cap and region). */
  outside: HeightFn;
  /** A cut region's inside: the open floor within CUT_PAD_M, `height` under a deck crossing over the cut. */
  floor: HeightFn;
  /** A cut's relief region's inside: cutRelief within CUT_PAD_M (else the relief), `height` under a deck. */
  cutGround: HeightFn;
}

/** The bake's surface over a cell: `cuts` the cell's cuts (CellInput.cuts), `caps` floorCapsNear as the bake reads them. */
export function v2Heights(surface: V2SurfaceFns, cuts: readonly Cut[], caps: readonly FloorCap[]): V2Heights {
  const outside: HeightFn = cuts.length ? (x, y) => {
    // At a cut the raw relief: `height` holds the floor and the lifted land up to locateCut's bounds, which part from the rings.
    if (surface.deckWeight(x, y) <= 0) {
      const r = surface.relief(x, y), f = openFloorNear(cuts, x, y);
      if (f === f) return r;
      const c = cutReliefNear(cuts, x, y, r);
      if (c === c) return r;
    }
    return surface.height(x, y);
  } : surface.height;
  const cutGround: HeightFn = (x, y) => {
    if (surface.deckWeight(x, y) > 0) return surface.height(x, y);
    // The worker's own ground where a cut answers exactly; within CUT_PAD_M past it the cuts' padded answer.
    const r = surface.relief(x, y);
    const exact = cutReliefNear(cuts, x, y, r, 0);
    if (exact === exact) return surface.ground(x, y);
    const z = cutReliefNear(cuts, x, y, r);
    return z === z ? z : r;
  };
  const floor: HeightFn = (x, y) => {
    if (surface.deckWeight(x, y) > 0) return surface.height(x, y);
    // The worker's own floor where it answers (the lowest open strip holding the point: overlapping cuts end apart);
    // within CUT_PAD_M past it the nearest strips' (a ring vertex a few mm outside).
    const w = surface.cutFloor(x, y);
    if (w === w) return w;
    const f = openFloorNear(cuts, x, y);
    return f === f ? f : surface.height(x, y);
  };
  return { ground: cappedRelief(surface.height, caps), outside, floor, cutGround };
}
