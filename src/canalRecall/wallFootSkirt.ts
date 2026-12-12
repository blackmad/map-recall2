/**
 * Wall foot skirts (lane F, depth round 2026-12-11, feedback 787e77e4 "slant", pand 0363100012157681).
 *
 * The own ground stands a building on the relief after the chunk is built and drapes its wall feet: every vertex at the
 * building's own ground level (model z 0, within DRAPE_FOOT_TOL_M) drops to the relief under that foot, the rest moves
 * rigidly (ownGround/placement.ts drapeRange). The uv stays where the mesher put it. A textured ground piece whose two
 * bottom corners drop by different amounts becomes a trapezoid carrying a rectangle's uv: its two triangles take two
 * different affine maps, and the painted cell (sash bars, sills, door) kinks on the quad's diagonal. Measured over 20
 * spread tiles: 5,783 kinked triangle pairs in 1,321 of 2,649 pands, median 11 cm on the wall.
 *
 * The fix keeps every textured piece out of the drape: a piece whose foot is at ground level is cut FOOT_SKIRT_M up (its
 * uv map unchanged, so nothing moves on flat ground) and the strip below becomes a skirt in flat colour (the lid's flat
 * layer, constant uv, the cell's painted plinth over the wall tint). The drape stretches the skirt alone, and a constant
 * uv cannot kink: on the low side of a sloping street the wall shows a taller dark plinth.
 */

/** Height of the skirt under a ground-level wall piece, metres: above the drape's foot tolerance (2 mm). */
export const FOOT_SKIRT_M = 0.01;
/** Vertices at most this high are wall feet to the drape (ownGround/placement.ts DRAPE_FOOT_TOL_M). */
export const FOOT_LEVEL_M = 0.002;
/** The painted plinth the ground cells end in (bayTextures.ts: rgba(40, 36, 34, 0.78) over the wall). */
const PLINTH_RGB: readonly [number, number, number] = [40, 36, 34], PLINTH_ALPHA = 0.78;

export type SkirtQuad = {
  /** The wall edge and the piece's span along it (0..1 of the edge). */ e?: unknown; along0: number; along1: number; kind: string; layer: number; u0: number; u1: number; v0?: number; v1: number; z0: number; z1: number;
  z1Left?: number; z1Right?: number; v1Left?: number; v1Right?: number;
  tint: [number, number, number, number]; doorRect?: unknown; doorFlat?: unknown;
};

/**
 * The pieces with a foot skirt: each ground-level piece tall enough is cut FOOT_SKIRT_M up, and the strips below become
 * skirts, merged along a wall where they abut (one quad per wall run of feet instead of one per piece: the drape bends
 * a skirt's bottom edge only at its ends, and the skirt sinks DRAPE_SINK_M into the relief anyway).
 */
export function footSkirts<Q extends SkirtQuad>(quads: readonly Q[], flatLayer: number): Q[] {
  const out: Q[] = [], skirts: Q[] = [];
  for (const q of quads) {
    const lowTop = Math.min(q.z1, q.z1Left ?? q.z1, q.z1Right ?? q.z1);
    if (q.z0 > FOOT_LEVEL_M || lowTop - q.z0 < FOOT_SKIRT_M * 4) { out.push(q); continue; }
    const z = q.z0 + FOOT_SKIRT_M, v0 = q.v0 ?? 0;
    // The piece keeps its own affine map: v at the cut from the rectangle's rule (z0..z1 -> v0..v1).
    out.push({ ...q, z0: z, v0: v0 + (q.v1 - v0) * (z - q.z0) / (q.z1 - q.z0) });
    const t = q.tint, mix = (k: number) => Math.round(t[k] * (1 - PLINTH_ALPHA) + PLINTH_RGB[k] * PLINTH_ALPHA);
    const skirt = { ...q, kind: 'foot-skirt', layer: flatLayer, u0: 0.5, u1: 0.5, v0: 0.5, v1: 0.5, z1: z, tint: [mix(0), mix(1), mix(2), t[3]] as [number, number, number, number] };
    delete skirt.z1Left; delete skirt.z1Right; delete skirt.v1Left; delete skirt.v1Right; delete skirt.doorRect; delete skirt.doorFlat;
    skirts.push(skirt);
  }
  // Merge abutting skirts on one wall edge (same edge object, foot height and colour).
  const group = new Map<unknown, number>();
  for (const q of skirts) if (!group.has(q.e)) group.set(q.e, group.size);
  const sorted = skirts.map(q => ({ q, g: group.get(q.e)! })).sort((a, b) => a.g - b.g || a.q.along0 - b.q.along0);
  const merged: Q[] = [];
  for (const { q } of sorted) {
    const last = merged[merged.length - 1];
    if (last && last.e === q.e && q.e !== undefined && Math.abs(last.along1 - q.along0) < 1e-3 && last.z0 === q.z0 && last.z1 === q.z1 && last.tint.every((c, k) => c === q.tint[k])) merged[merged.length - 1] = { ...last, along1: q.along1 };
    else merged.push(q);
  }
  return [...out, ...merged];
}
