/**
 * The furnished room of a bespoke opening (bespokeRooms.ts), in the shop-props frame (x along the front = the facade's
 * s, y out of the wall with the open face at 0, z up = model y): the baked P.C. Hooftstraat room (blockFace/
 * shopRoomTris.ts) over the opening's box, its shell tucked BESPOKE_ROOM.tuckM under the frame, without its own glass
 * streaks (bespokeRooms.ts glassStreaks clips them to the opening's outline).
 *
 * A wide opening is furnished in parts (BESPOKE_ROOM.segmentM): the props' coplanar separation grows with the square of
 * the room's triangles (a 36 m supermarket front took 1.6 s in one piece). A part open on a side has no shell wall and
 * no tuck there, so the parts read as one room; every part keeps the opening's look.
 *
 * Heavy (the gallery's archetype recipes): the three-buildings bundle carries it and exports it to the landmark layer
 * (`CanalRecallThreeBuildings.bespokeRoomLocalTris`), which has no copy of the recipes.
 */
import { shopRoomLook, shopRoomTris, variantOf } from '../blockFace/shopRoomTris.ts';
import { BESPOKE_ROOM, type BespokeRoomPart, type BespokeRoomShop, type LocalTri } from './bespokeRooms.ts';

export function bespokeRoomLocalTris(shop: BespokeRoomShop, s0: number, s1: number, y0: number, y1: number, seed: string, part?: BespokeRoomPart, depthM: number = BESPOKE_ROOM.depthM): LocalTri[] {
  const k = BESPOKE_ROOM.tuckM, look = shopRoomLook(shop.arch, variantOf(seed), shop.display);
  const c0 = part?.openLeft ? s0 : s0 - k, c1 = part?.openRight ? s1 : s1 + k;
  const tris = shopRoomTris(shop.arch, c0, c1, y0 - k, y1 + k, part?.index ? `${seed}:${part.index}` : seed, look, 0, depthM, shop.name, false) as LocalTri[];
  if (!part?.openLeft && !part?.openRight) return tris;
  // The shell's side wall on an open side: facing along x, standing on the part's edge.
  const onEdge = (t: LocalTri, x: number) => Math.abs(t.n[0]) > 0.9 && t.p.every(p => Math.abs(p[0] - x) < 1e-3);
  return tris.filter(t => !(part.openLeft && onEdge(t, c0)) && !(part.openRight && onEdge(t, c1)));
}
