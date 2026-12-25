/**
 * Amsterdam in Motion: the western half of the eastern Zuiveringshal of the Westergas works, Pazzanistraat 19 (I. Gosschalk, 1885).
 *
 * The other half is Theater De Krakeling (`de-krakeling-builder.ts`), in the same gasworks kit: the wings meet it at x = 12.3 (street, where
 * its entrance gable begins) and x = 7.66 (canal), the hall along the slanting cadastral line between them. The west end carries two wide
 * stepped gables, the hall gable between them and a narrow gable on each street; a low neighbour stands against its southern half.
 * Outline and roof heights: BAG and 3DBAG (zuiveringshallen-footprints.json). Fronts measured on rectified Gemeente Amsterdam panoramas
 * (CC BY 4.0): 2025_09_29_05_45_16_00272-_00276 (street), _00321-_00325 (canal), _00268 and TMX7316010203-001594_pano_0001_000057 (west),
 * recording_2025-06-18_07-44-47_03343 and TMX7316010203-002367_pano_0004_000149 (roof pattern and lantern).
 *
 * Native metres from the anchor, x along the Pazzanistraat to the east, z to the canal.
 */
import type {BuildingTools} from './cultural-builders';
import {C1, gasworks, hallY, HR, S, VALLEY, WING, wingY} from './gasworks-kit';
import {Front, rect, roof, type P2} from './masonry-front-kit';

/** West end; the joint with De Krakeling: its gable on the street, the party walls of the north and the south wing. */
const X = -16.2, GABLE = 12.3, NORTH = 16.64, SOUTH = 7.65;
/** The party line through the hall at depth z. */
const joint = (z: number) => NORTH - (z + 8.5) / 17.08 * (NORTH - SOUTH);

export function buildAmsterdamInMotion(b: BuildingTools) {
  const {stripes, wing, longWall, lantern, lattice, endBlock, wingRoof, pipe} = gasworks(b);
  const x0 = X + C1, north = new Front(b, [GABLE, -S], [x0, -S]), south = new Front(b, [x0, S], [SOUTH, S]);

  wing(north, 0, north.len, [[2.7, 'dw'], [9.65, 'gate'], [16.7, 'ww'], [21.35, 'dw']], [4.95, 14.35, 18.95], true); pipe(north, 0.25); pipe(north, north.len - 0.2);
  wing(south, 0, south.len, [[2.35, 'ww'], [7.15, 'dw'], [11.85, 'ww'], [16.5, 'wd']], [4.73, 9.52, 14.16], true); pipe(south, 0.2);
  south.box(south.len - 0.44, south.len, 0, 5.04, 0, 0.12, 'brick'); stripes(south, south.len - 0.44, south.len, [0.75, 1.35, 1.95, 3.15, 4.5], [], 0.12);

  endBlock(X, -1, {door: 'glass', sides: 'niche'}, {door: 'steel', sides: 'niche'}, false);
  longWall(new Front(b, [NORTH, -VALLEY], [X, -VALLEY])); longWall(new Front(b, [X, VALLEY], [SOUTH, VALLEY]));

  // --- roofs -----------------------------------------------------------------------------------------------------------------------------
  const B = X + 0.35, V = 10.02;
  wingRoof(-1, x0, NORTH, [[x0, GABLE]], B); wingRoof(1, x0, SOUTH, [[x0, SOUTH]], B);
  roof(b, [[B, HR, 0], [joint(0), HR, 0], [joint(8.58), hallY(8.58), 8.58], [SOUTH, hallY(V), V], [B, hallY(V), V]], 'slate');
  roof(b, [[B, HR, 0], [joint(0), HR, 0], [NORTH, hallY(8.5), -8.5], [NORTH, hallY(V), -V], [B, hallY(V), -V]], 'slate');
  lantern(-5.2, 3.5); lattice(1, [-11.3, -6.1, -0.9, 4.3], 2.6);

  // --- party walls against De Krakeling, and the wall behind its street gable -----------------------------------------------------------------
  const line = (z: number[]): P2[] => z.map(v => [v, wingY(v) - 0.03]);
  new Front(b, [NORTH, -VALLEY], [NORTH, -S]).face([[0, 0], [S - VALLEY, 0], ...line([S - 0.3, WING, VALLEY]).map(([z, y]) => [z - VALLEY, y] as P2)], [], 0, 'brick');
  new Front(b, [SOUTH, S], [SOUTH, VALLEY]).face([[0, 0], [S - VALLEY, 0], ...line([VALLEY, WING, S]).map(([z, y]) => [S - z, y] as P2)], [], 0, 'brick');
  const slant = new Front(b, [SOUTH, 8.58], [NORTH, -8.5]);
  slant.face([[0, 0], [slant.len, 0], [slant.len, hallY(8.5) - 0.03], [slant.len * 0.5023, HR - 0.03], [0, hallY(8.58) - 0.03]], [], 0, 'brick');
  for (const [x, a, c] of [[NORTH, -8.5, -VALLEY], [SOUTH, VALLEY, 8.58]]) { const f = new Front(b, [x, a], [x, c]); f.face([[0, 0], [f.len, 0], [f.len, hallY(c) - 0.03], [0, hallY(a) - 0.03]], [], 0, 'brick'); }
  const behind = new Front(b, [NORTH, -S + 0.32], [GABLE, -S + 0.32]); behind.face(rect(0, behind.len, 0, wingY(S - 0.32) - 0.03), [], 0, 'brick');
}
