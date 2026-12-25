/**
 * Zuiveringshal West of the Westergas works, Pazzanistraat 37: Fabrique des Lumieres (I. Gosschalk, 1885).
 *
 * The longer twin of the eastern hall (De Krakeling and Amsterdam in Motion), from the same gasworks kit: a high hall between two street
 * wings with an entrance gable in the middle of each, and at both ends two wide stepped gables with the hall gable between them. Low
 * neighbours stand against the southern half of either end. Outline and roof heights: BAG and 3DBAG (zuiveringshallen-footprints.json).
 * Fronts measured on rectified Gemeente Amsterdam panoramas (CC BY 4.0): recording_2024-09-11_13-46-10_00001 and
 * 2025_09_29_05_45_16_00254-_00266 (square), _00333-_00343 (canal), _00270 and _00351 (ends), recording_2025-06-18_07-44-47_03358,
 * TMX7316010203-002367_pano_0004_000164 and -001594_pano_0001_000147 (roof pattern and lanterns).
 *
 * Native metres from the anchor, x along the Pazzanistraat to the east, z to the canal.
 */
import type {BuildingTools} from './cultural-builders';
import {C1, gasworks, hallY, HR, S, VALLEY} from './gasworks-kit';
import {Front, rect, roof, strokeLetters, type Hole} from './masonry-front-kit';

/** Ends of the hall, half width of an entrance gable and the middle of each. */
const X = 34, H = 5.6, NC = -0.16, SC = -0.09;

export function buildZuiveringshalWest(b: BuildingTools) {
  const {wing, entranceGable, lining, longWall, lantern, lattice, endBlock, wingRoof, saddle, pipe} = gasworks(b, true);
  const xi = X - C1, front = (x0: number, x1: number, s: number) => new Front(b, [x0, s * S], [x1, s * S]);

  // --- the square ------------------------------------------------------------------------------------------------------------------------
  const ne = front(xi, NC + H, -1), nw = front(NC - H, -xi, -1), north = front(NC + H, NC - H, -1);
  wing(ne, 0, ne.len, [[2.45, 'wd'], [7.15, 'ww'], [11.8, 'wd'], [16.6, 'ww'], [21.2, 'ww']], [4.85, 9.46, 14.2, 18.98], true); pipe(ne, 0.2); pipe(ne, ne.len - 0.2);
  wing(nw, 0, nw.len, [[2.05, 'ww'], [6.4, 'ww'], [11.2, 'dw'], [16.05, 'ww'], [20.75, 'portal']], [4.05, 8.75, 13.65, 18.45], true); pipe(nw, 0.2); pipe(nw, nw.len - 0.2);
  {
    // the black entrance box with the name over it
    const f = north, F = 0.12, c = H, o = F + 0.5, w = 3.7, d = 2.9, h: Hole = {t: c, w: 2 * d, y0: 0.06, y1: 3.55};
    entranceGable(f, c, F, true);
    f.prism([[c - w, 0], [c - d, 0], [c - d, 3.55], [c + d, 3.55], [c + d, 0], [c + w, 0], [c + w, 4.85], [c - w, 4.85]], F - 0.1, o, 'copper');
    lining(f, h, 0.86, F + 0.38, 'copper'); f.glaze(h, {lights: 8, transoms: [2.7, 0.3], depth: 0.55, bar: 0.09}, F);
    for (const s of [-1, 1]) f.box(c + s * 1.45 - 0.07, c + s * 1.45 + 0.07, 0.06, 3.5, F - 0.4, F - 0.2, 'copper');
    for (const [text, t, cap, width] of [['FABRIQUE', -1.98, 0.72, 2.95], ['DES', 0, 0.44, 0.72], ['LUMIERES', 1.98, 0.72, 2.95]] as const) strokeLetters(f, text, c + t, 4.2, o + 0.05, cap, 'white', width, 0.055);
    f.face([[c + 2.24, 4.74], [c + 2.32, 4.64], [c + 2.38, 4.64], [c + 2.34, 4.74]], [], o + 0.05, 'white');
    // posters on the piers beside it
    for (const s of [-1, 1]) { const t = c + s * 4.2; f.prism(rect(t - 0.46, t + 0.46, 0.72, 2.42), F, F + 0.13, 'copper'); f.patch(t - 0.41, t + 0.41, 0.95, 2.36, F + 0.19, 'blue'); f.disc(t, 1.55, 0.3, F + 0.25, 'white'); }
  }

  // --- the canal side --------------------------------------------------------------------------------------------------------------------------
  const sw = front(-xi, SC - H, 1), se = front(SC + H, xi, 1), south = front(SC - H, SC + H, 1);
  wing(sw, 0, sw.len, [[2.4, 'ww'], [7.2, 'dw'], [12.1, 'ww'], [16.8, 'wd'], [21.15, 'ww']], [4.8, 9.65, 14.55, 19.05], true); pipe(sw, 0.2); pipe(sw, sw.len - 0.2);
  wing(se, 0, se.len, [[2.2, 'ww'], [7.05, 'dw'], [11.85, 'ww'], [16.4, 'wd'], [21.05, 'ww']], [4.5, 9.6, 14.1, 18.7], true); pipe(se, 0.2); pipe(se, se.len - 0.2);
  {
    const f = south, F = 0.12, c = H, back = 1.1, h = entranceGable(f, c, F, true);
    lining(f, h, back, F); f.glaze(h, {lights: 6, transoms: [2.72, 0.3], depth: back, bar: 0.1}, F); f.box(c - 0.6, c + 0.6, 3.86, 4.08, F, F + 0.24, 'concrete');
    strokeLetters(f, 'FABRIQUE DES LUMIERES', c, 3.12, F - back + 0.12, 0.42, 'white', 5.4, 0.07);
  }

  // --- the ends and the hall ------------------------------------------------------------------------------------------------------------------------
  endBlock(X, 1, {door: 'lunette', sides: 'window'}, {portal: true}, false);
  endBlock(-X, -1, {door: 'plain', sides: 'window'}, {door: 'steel', sides: 'niche'}, false);
  longWall(new Front(b, [X, -VALLEY], [-X, -VALLEY])); longWall(new Front(b, [-X, VALLEY], [X, VALLEY]));

  const B = X - 0.35, V = 10.02;
  for (const [s, c] of [[-1, NC], [1, SC]]) {
    wingRoof(s, -xi, xi, [[-xi, c - H], [c + H, xi]], -B, B); saddle(s, c);
    roof(b, [[-B, HR, 0], [B, HR, 0], [B, hallY(V), s * V], [-B, hallY(V), s * V]], 'slate');
    lattice(s, Array.from({length: 12}, (_, k) => -28.7 + k * 5.24), 2.6);
  }
  lantern(-22.5, -13.8); lantern(-3.8, 4.9); lantern(14.9, 23.6);
}
