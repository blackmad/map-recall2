// Pands that carry each other's outline. When the register splits one pand into two or three, 3DBAG keeps drawing the old
// outline for a while and files it under every new id: the game then draws one wide house, and a model that stands on one
// of them hides the rest (feedback 5f6f820c "is there really an alley here?": Prinsengracht 330 was hidden by its
// neighbours' model). Pure; scripts/split-shared-outlines.ts gives each its own outline from the register.
import { coveredShare, pandAreaM2 } from './bagGaps.js';
import { pointInRing, type Ring } from './landmarks/osmUnderModels.js';

export interface OutlineFeature { properties: { id?: unknown }; geometry: { type: string; coordinates: unknown } }
export const outlineRings = (g: OutlineFeature['geometry']): Ring[] => (g.type === 'Polygon' ? [(g.coordinates as Ring[])[0]] : (g.coordinates as Ring[][]).map(p => p[0]));

/** Groups of different register pands drawn with one and the same outline, ids sorted. OSM outlines are left out. */
export function sharedOutlines(features: Iterable<OutlineFeature>): string[][] {
  const by = new Map<string, Set<string>>();
  for (const f of features) {
    const id = String(f.properties.id ?? '');
    if (!/^NL\.IMBAG\.Pand\.\d+$/.test(id)) continue;
    const key = JSON.stringify(f.geometry.coordinates);
    (by.get(key) ?? by.set(key, new Set()).get(key)!).add(id);
  }
  return [...by.values()].filter(s => s.size > 1).map(s => [...s].sort()).sort((a, b) => a[0].localeCompare(b[0]));
}

/** Outlines that overlap by more than this share of the smaller one are the same building in the register too. */
export const APART_SHARE = 0.1;
/** True when the register draws every pand of the group on ground of its own. */
export function outlinesApart(outlines: readonly (readonly Ring[])[]): boolean {
  return outlines.length > 1 && outlines.every((a, i) => outlines.every((b, j) => i === j || pandAreaM2(a) > pandAreaM2(b) || coveredShare(a, b) <= APART_SHARE));
}

/** Ground a model must leave open under a house it hides before the house counts as missing, m². */
export const MISSING_M2 = 25;
const CELL = 0.6, EDGE = 2; // m; a strip narrower than (2 × EDGE + 1) cells is two surveys disagreeing, not a house

/**
 * The part of a hidden pand that no footprint stands on, m², without the slivers along its edges: a model takes the pand
 * off the map (covers.json) and should stand where it stood. `drawn` says whether a point is under a model.
 */
export function undrawnM2(rings: readonly Ring[], drawn: (p: readonly [number, number]) => boolean): number {
  const all = rings.flat(), w = Math.min(...all.map(p => p[0])), s = Math.min(...all.map(p => p[1])), e = Math.max(...all.map(p => p[0])), n = Math.max(...all.map(p => p[1]));
  const dy = CELL / 111_320, dx = CELL / (111_320 * Math.cos((s * Math.PI) / 180)), nx = Math.ceil((e - w) / dx), ny = Math.ceil((n - s) / dy);
  const open = new Uint8Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const p = [w + (i + 0.5) * dx, s + (j + 0.5) * dy] as const;
    if (rings.some(r => pointInRing(p, r)) && !drawn(p)) open[j * nx + i] = 1;
  }
  // Keep only what a (2 × EDGE + 1)-cell square fits in: shrink, then grow back.
  const near = (a: Uint8Array, i: number, j: number, every: boolean) => {
    for (let v = -EDGE; v <= EDGE; v++) for (let u = -EDGE; u <= EDGE; u++) {
      const x = i + u, y = j + v, on = x >= 0 && y >= 0 && x < nx && y < ny && a[y * nx + x] === 1;
      if (on !== every) return !every;
    }
    return every;
  };
  const core = open.map((v, k) => (v && near(open, k % nx, Math.floor(k / nx), true) ? 1 : 0));
  let cells = 0;
  for (let k = 0; k < open.length; k++) if (open[k] && near(core, k % nx, Math.floor(k / nx), false)) cells++;
  return Math.round(cells * CELL * CELL);
}
