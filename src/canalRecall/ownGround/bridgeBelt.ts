// Which humped steel/concrete decks get brick arch faces (pure; lane street-fixes-20261211).
//
// bridgeKit.measuredKind draws a pre-1940 ("classic" in the register) steel or concrete deck with a hump of at least
// ARCH_MIN_HUMP_M as an arch: "the 19th-century iron decks of the belt sit behind brick arch faces". Outside the belt
// that premise fails. Feedback fd835ca9 (2026-12-11, "bridge looks all wrong"): the Hennetjesbrug, BRU0179, Nicolaas
// Beetsstraat over the Jacob van Lennepkanaal (1890s Oud-West), drew as a pale humped arch with a stone balustrade; the
// panoramas (2024-12-11 from the quay, 2025-07-31 on the deck) show a flat steel girder deck, a dark steel fascia and
// dark green iron railings with flared ends. The 19th-century extensions (Oud-West, De Pijp, Oost, Dapperbuurt) built
// their canal crossings as steel girder decks on brick abutments, not as arches.
//
// `?beltArches=1` (GROUND_TRIALS): the arch rule for classic steel/concrete decks holds only inside the canal belt
// (BELT_RING, the Singelgracht/Mauritskade/IJ ring, its bridges included); outside it such a deck draws as a girder in
// the steel family. Masonry decks and measured openings (BRIDGE_FACTS) are untouched.

import type { Vec2 } from './surface.js';

const KX = 111320 * Math.cos(52.37 * Math.PI / 180), KY = 110540;
/** The game's local frame (metres east/north of 4.9 E 52.37 N, groundStore toLocal) from lng/lat. */
const local = (lng: number, lat: number): Vec2 => [(lng - 4.9) * KX, (lat - 52.37) * KY];

/**
 * The canal belt and the old centre inside the Singelgracht, the Mauritskade and the IJ, drawn just outside the
 * Singelgracht's outer quay (Nassaukade, Stadhouderskade), so the Singelgracht's own crossings count as belt.
 */
export const BELT_RING_LNGLAT: readonly (readonly [number, number])[] = [
  [4.8805, 52.3870], [4.8770, 52.3820], [4.8752, 52.3765], [4.8742, 52.3720], [4.8738, 52.3670], [4.8768, 52.3628],
  [4.8820, 52.3598], [4.8900, 52.3565], [4.8990, 52.3560], [4.9045, 52.3575], [4.9120, 52.3592], [4.9200, 52.3612],
  [4.9275, 52.3650], [4.9310, 52.3700], [4.9290, 52.3760], [4.9150, 52.3800], [4.9000, 52.3820],
];
export const BELT_RING: readonly Vec2[] = BELT_RING_LNGLAT.map(([lng, lat]) => local(lng, lat));

export function insideBelt(x: number, y: number, ring: readonly Vec2[] = BELT_RING): boolean {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

/**
 * classicSpan (lane street-leftovers-20261211, `?classicSpan=1`, GROUND_TRIALS; feedback fd835ca9 Hennetjesbrug): a
 * classic steel/concrete deck that beltArches draws as a girder outside the belt spans up to this much water in one, no
 * bay piers (the Hennetjesbrug BRU0179 is one riveted steel span between brick abutments, Commons Hennetjesbrug-Lab.jpg;
 * the kit put two 1.2 m piers across it; its mask water measures 21 m, abutment faces included). Over it the girder keeps its BAY_M bays.
 */
export const CLASSIC_ONE_SPAN_M = 24;
