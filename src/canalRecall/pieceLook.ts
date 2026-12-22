/**
 * One look for a building cut open for a street (buildingPassages.ts). Its pieces are separate tile features, and every
 * per-building choice was made per piece: 118 of the city's 466 such buildings drew their halves and the deck between them
 * in different wall colours, and 286 planned different roofs. The smaller pieces take the look of the largest piece
 * standing on the ground; what a piece states itself (a shop, a recipe, a kit) stays its own. Pure.
 */
import { footprintAreaM2 } from './genericFacades.js';
import type { MeshBuilding } from './threeBuildingMesh.js';

type PieceFeature = { properties: Record<string, unknown>; geometry: unknown };

/** Piece id -> the piece whose look it takes, for the pieces among `features` (their hosts may stand in `context`). */
export function pieceHosts<F extends PieceFeature>(features: readonly F[], context: readonly F[]): Map<string, F> {
  const out = new Map<string, F>(), groups = new Map<string, Map<string, F>>();
  if (!features.some(f => f.properties.passage === true)) return out;
  for (const f of [...features, ...context]) {
    if (f.properties.passage !== true) continue;
    const pand = String(f.properties.pand), group = groups.get(pand) ?? new Map<string, F>();
    group.set(String(f.properties.id), f);
    groups.set(pand, group);
  }
  for (const f of features) {
    if (f.properties.passage !== true) continue;
    let host: F | null = null, most = -1;
    for (const [id, x] of groups.get(String(f.properties.pand))!) {
      if (Number(x.properties.minHeight) > 0) continue;
      const area = footprintAreaM2(x.geometry);
      // Equal halves: the id decides, so every chunk picks the same one.
      if (area > most || (area === most && id < String(host!.properties.id))) { host = x; most = area; }
    }
    if (host && host.properties.id !== f.properties.id) out.set(String(f.properties.id), host);
  }
  return out;
}

/** `b` in its host's wall, period, window cells and dice; its own ground floor where it is a shop. */
export function pieceDressed(b: MeshBuilding, host: MeshBuilding | null | undefined): MeshBuilding {
  if (!host || b.described || host.described || b.recipe || host.recipe) return b;
  // A windowless or industrial piece has cells of its own; only the wall's colour is shared.
  if (b.bare || host.bare || b.industrial || host.industrial) return { ...b, wallHex: host.wallHex, wallRun: host.wallRun };
  const shop = b.shopfront || b.shop || b.retailFront || host.shopfront || host.shop || host.retailFront;
  const layers = host.layers && b.layers ? { ...host.layers, ...(shop ? { ground: b.layers.ground, door: b.layers.door } : {}) } : b.layers;
  return {
    ...b, wallHex: host.wallHex, style: host.style, period: host.period, wallRun: host.wallRun, plainLayer: host.plainLayer, layers,
    ...(shop ? {} : { accentHex: host.accentHex, groundHex: host.groundHex }), seed: host.seed ?? host.id,
  };
}
