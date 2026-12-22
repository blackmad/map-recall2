/**
 * A house drawn with its neighbours' outline (note 5f6f820c, "is there really an alley here?", Prinsengracht 330).
 *
 * The city builder takes a matched OSM outline when that one has a courtyard, because a BAG footprint often fills the
 * courtyard in. An OSM relation can also be a whole monument ensemble: Prinsengracht 328, 330 and 332 each got the outline
 * of all three. The game then draws one of the three (dropNestedDuplicates), over all their plots, and a custom model of
 * one hides the lot. A house's outline may lose a courtyard; it may not gain ground.
 */
import { polygonsOf, type FootprintGeometry, type PolygonRings } from './buildingGeometry';
import { ringAreaM2 } from './landmarks/osmUnderModels';

/** Ground an outline may gain over the register before it is somebody else's: mapping differences stay below both. */
export const MAX_OUTLINE_GAIN = 1.25, MIN_GAIN_M2 = 25;

/** Area without the holes. */
export const netAreaM2 = (polygons: readonly PolygonRings[]): number =>
  polygons.reduce((sum, [outer, ...holes]) => sum + ringAreaM2(outer) - holes.reduce((h, r) => h + ringAreaM2(r), 0), 0);

/** Whether an outline drawn for a pand covers clearly more ground than the pand itself. */
export function gainsGround(outline: FootprintGeometry, pand: FootprintGeometry): boolean {
  const drawn = netAreaM2(polygonsOf(outline)), own = netAreaM2(polygonsOf(pand));
  return drawn > own * MAX_OUTLINE_GAIN && drawn - own > MIN_GAIN_M2;
}
