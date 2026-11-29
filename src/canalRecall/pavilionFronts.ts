/**
 * Glazed pavilions on the Museumplein (lane r23-b, feedback db44c078 and b4d67d55, build eb7e2b0).
 *
 * The plein's one-storey pavilions (BAG 1999, about 5 m) carry no OSM material, so the ordinary-building path laid them
 * out as houses: a door cell with a sash window beside it on every wall run, a house door in the middle of the shop's
 * template front ("drawn more like a house (that door/window) than a business/shop") and doors and sash windows on all
 * four arms of the Lockerpoint stair pavilion ("definitely should not be drawn like a house").
 *
 * The panoramas (data.amsterdam.nl, ids in `pano`) show both glazed on every side: the stair pavilion is a frameless
 * glass case on slim steel posts around a stone-clad lift box, the museum shop a glass shop on grey stone piers about
 * 4.5 m apart, dark-green mullions, under a copper-green roof plate, lettered MUSEUM SHOP MUSEUM on its glass. Each
 * entry turns the pand into the curtain-wall treatment glazed OSM parts already use (glassParts.ts applyGlazing), on
 * every wall, with its own frame (the piers, posts) and spandrel tints; a shop keeps its retail template front and
 * takes the board colours read off the photo.
 *
 * `?pavilions=0` (or PAVILIONS=0 for the world compiler) turns the table off: those pands draw as before.
 */
import type { GlazedMaterial } from './glazedMaterial.js';

export type PavilionFront = {
  material: GlazedMaterial;
  /** The frame tint: the curtain cell's mullions and posts (stone piers on the shop). */
  frameHex: string;
  /** The spandrel / transom band tint. */
  spandrelHex: string;
  /** A shop's template front: the board read off the panorama (retailFront board). The souvenir template letters its own
   *  word (SOUVENIRS), so the photo's MUSEUM SHOP is not drawn. */
  retail?: { board: { fascia: string; letters: string } };
  why: string;
  /** data.amsterdam.nl panorama ids the reading was taken from. */
  pano: readonly string[];
};

const P = 'NL.IMBAG.Pand.';

export const PAVILION_FRONTS: Readonly<Record<string, PavilionFront>> = {
  // Lockerpoint / Museumplein stair pavilion by the Zigeunermonument (Van Baerlestraat side, 4.880249, 52.356489).
  [`${P}0363100012096166`]: {
    material: 'glass', frameHex: '#b9bfc2', spandrelHex: '#9aa6ac',
    why: 'db44c078: frameless glass case on slim steel posts around a stone lift box; glass on every arm, no door or window cells',
    pano: ['recording_2025-09-29_08-09-56_00900'],
  },
  // Museumshop, Paulus Potterstraat 3 / Hobbemastraat (4.883664, 52.359258).
  [`${P}0363100012106475`]: {
    material: 'glass', frameHex: '#8f918d', spandrelHex: '#3f5650',
    retail: { board: { fascia: '#3f5650', letters: '#f2f2ee' } },
    why: 'b4d67d55: glass shop on every side between grey stone piers, dark-green mullions, lettered MUSEUM SHOP on the glass',
    pano: ['TMX7316010203-002455_pano_0001_000445', 'b_20250115_1006_Track17_Sphere_00038', 'b_20250115_1006_Track20_Sphere_00008', 'b_20250115_1006_Track17_Sphere_00034', 'b_20250115_1006_Track17_Sphere_00041'],
  },
};

export const PAVILIONS_DEFAULT = true;

export function pavilionsEnabled(search?: string | null, env?: string | null): boolean {
  const q = search ? /[?&]pavilions=([01])\b/.exec(search)?.[1] : undefined;
  const v = q ?? (env === '0' || env === '1' ? env : undefined);
  return v === undefined ? PAVILIONS_DEFAULT : v === '1';
}

let cached: boolean | undefined;
/** The flag for this page or process (a test may set `__canalRecallPavilions`). */
export function pavilionsOn(): boolean {
  const g = globalThis as { __canalRecallPavilions?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallPavilions === 'boolean') return g.__canalRecallPavilions;
  return (cached ??= pavilionsEnabled(g.location?.search ?? null, g.process?.env?.PAVILIONS ?? null));
}

/** The pand's pavilion front when the table names it and the flag is on. */
export function pavilionFrontOf(id: string): PavilionFront | undefined {
  const front = PAVILION_FRONTS[id];
  return front && pavilionsOn() ? front : undefined;
}
