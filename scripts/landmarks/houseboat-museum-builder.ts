import * as T from 'three';
import type { BuildingTools } from './cultural-builders';
import data from './houseboat-museum-footprints.json';
import {
  addBowWindlassAndAnchors,
  addDeckPlanter,
  addDutchSkylight,
  addEndWindow,
  addLifebuoy,
  addPorthole,
  addSideDoor,
  addSideWindow,
  addStoveChimney,
  addTwinBollard,
  buildCamberedCabinRoof,
  buildLoftedShipHull,
  fitBoatFrame,
  type Colour,
} from './houseboat-kit';
import { addDutchLeeboards } from './iconic-houseboats-builder';

/**
 * Woonbootmuseum (Houseboat Museum, Prinsengracht 296K): the 1914 iron/steel Klipperaak cargo barge
 * Hendrika Maria. Built on the surveyed houseboat-extract way w174999382 with waterline at y = 0:
 * - Lofted clipper-bowed steel hull in tarred black with pale sage-green waterline/sheer band & rubbing strakes
 * - Traditional varnished-oak Dutch leeboards (zwaarden) hung on port & starboard hull flanks
 * - Cream-white converted cargo hold (den) with framed windows on both sides, cambered dark-brown
 *   sliding steel hatch roof (scheepsluiken), pitched teak skylights (koekoeken) & potted geraniums
 * - Raised aft traditional skipper's deckhouse (roef) with brass portholes, stern rudder & helm post
 * - Raked bow loading mast (laadmast) with cargo boom, stays & quay-side museum entrance gangplank
 */
export function buildHouseboatMuseum(_w: number, _d: number, b: BuildingTools): void {
  const f = fitBoatFrame(data.ring[0]);
  const place = (s: number, y: number, t: number, wT: number, hY: number, dS: number, c: Colour) => {
    const [x, z] = f.at(s, t);
    b.box(x, y, z, wT, hY, dS, c, f.ang);
  };

  const hullH = 1.22;
  const hull = buildLoftedShipHull(f, b, {
    hullHeight: hullH,
    hullColour: 'dark',
    stripeColour: 'green', // pale sage-green stripe in houseboat-museum-spec.json
    bootColour: 'red',
    deckColour: 'slate',
    capRailColour: 'white',
    bowSheer: 0.72,
    sternSheer: 0.36,
    bowRake: 0.95,
    bulwarkHeight: 0.28,
    stations: 88,
  });

  // Bow windlass, mooring bollards & traditional oak leeboards (zwaarden)
  const bowY = hull.deckAt(-f.L * 0.39, 0);
  addBowWindlassAndAnchors(f, b, -f.L * 0.39, bowY, -f.L * 0.44, 0.78, hull.halfWidthAt(-f.L * 0.44), hull);
  for (const side of [-1, 1] as const) {
    addTwinBollard(f, b, -f.L * 0.33, hull.deckAt(-f.L * 0.33, side * 1.1), side * 1.1);
    addTwinBollard(f, b, f.L * 0.40, hull.deckAt(f.L * 0.40, side * 1.1), side * 1.1);
  }
  addDutchLeeboards(f, b, -f.L * 0.14, hullH - 0.12, f.W * 0.48);

  // Cream converted cargo hold (den): s in [-0.30 L .. +0.18 L]
  const deckY = hullH + 0.04;
  const holdS0 = -f.L * 0.29;
  const holdS1 = f.L * 0.17;
  const holdL = holdS1 - holdS0;
  const holdMid = (holdS0 + holdS1) / 2;
  const holdW = f.W * 0.76;
  const holdH = 1.34;

  place(holdMid, deckY, 0, holdW, holdH, holdL, 'stone');
  for (const side of [-1, 1] as const) {
    for (let i = 0; i < 6; i++) {
      const s = holdS0 + 1.15 + ((holdL - 2.3) * i) / 5;
      // Skip window bay where quay-side museum entrance door sits on starboard (+1)
      if (side === 1 && i === 5) continue;
      addSideWindow(f, b, s, deckY + 0.48, side, holdW / 2, 0.86, 0.54, { frameColour: 'frame', mullions: 1 });
    }
  }
  addEndWindow(f, b, holdS0, -1, deckY + 0.48, 0, 0.96, 0.52, { frameColour: 'frame', mullions: 1 });

  // Cambered dark-brown steel hatch roof (scheepsluiken) + overlapping hatch plates + pitched skylights
  const roofFn = buildCamberedCabinRoof(f, b, holdMid, deckY + holdH, holdW, holdL, 0.22, 'slate', 'stone', 'greyBrick', 0.20, 0.22);
  const roofTopY = roofFn(0);
  const nHatches = 8;
  const hStep = (holdL * 0.88) / nHatches;
  for (let i = 0; i < nHatches; i++) {
    const hs = holdMid - holdL * 0.44 + hStep * (i + 0.5);
    place(hs, roofTopY - 0.05, 0, holdW * 0.74, 0.135, hStep * 0.76, 'dark');
  }
  addDutchSkylight(f, b, holdMid - holdL * 0.22, roofTopY + 0.03, 0, 1.02, 1.35, 'brick');
  addDutchSkylight(f, b, holdMid + holdL * 0.20, roofTopY + 0.03, 0, 1.02, 1.35, 'brick');
  addStoveChimney(f, b, holdS0 + 0.8, roofFn(holdW * 0.24), holdW * 0.24, 1.05);

  // Raised aft traditional skipper's living cabin (roef), cleanly separated from hold roof overhang
  const roefS0 = holdS1 + 0.28;
  const roefS1 = f.L * 0.35;
  const roefL = roefS1 - roefS0;
  const roefMid = (roefS0 + roefS1) / 2;
  const roefW = f.W * 0.72;
  const roefH = 1.52;
  place(roefMid, deckY, 0, roefW, roefH, roefL, 'stone');
  for (const side of [-1, 1] as const) {
    addSideWindow(f, b, roefMid - roefL * 0.15, deckY + 0.48, side, roefW / 2, 0.82, 0.58, { frameColour: 'brick', mullions: 1 });
    addPorthole(f, b, roefMid + roefL * 0.26, deckY + 0.78, side, roefW / 2, 0.17, 'brick');
  }
  // Aft companionway entrance window into roef from stern cockpit
  addEndWindow(f, b, roefS1, 1, deckY + 0.48, 0, 0.88, 0.60, { frameColour: 'brick', mullions: 1 });
  buildCamberedCabinRoof(f, b, roefMid, deckY + roefH, roefW, roefL, 0.18, 'slate', 'stone', 'brick', 0.14, 0.16);
  addLifebuoy(f, b, roefMid, deckY + 0.85, 1, roefW / 2);

  // Museum quay-side entrance door (cleanly below hold eaves!) & gangway + potted roof flowers
  addSideDoor(f, b, holdS1 - 0.65, deckY, 1, holdW / 2, 0.80, 0.96, 'brick', 'stone');
  place(holdS1 - 0.65, deckY, f.W * 0.58, 1.15, 0.07, 0.88, 'brick');
  // Stern nameboard & helm wheel post (non-overlapping stacked stand + raised nameboard plaque)
  const sternY = hull.deckAt(f.L * 0.40, 0);
  place(f.L * 0.40, sternY, 0, 2.2, 0.52, 0.12, 'slate');
  place(f.L * 0.40, sternY + 0.52, 0, 2.0, 0.24, 0.16, 'stone');

  // Raked bow mast (laadmast) in tabernacle with loading boom & stays
  const ms = holdS0 - 1.15;
  const my = hull.deckAt(ms, 0);
  const mh = 7.4;
  const [mx, mz] = f.at(ms, 0);
  place(ms, my, 0, 0.32, 0.85, 0.34, 'slate');
  b.add(new T.CylinderGeometry(0.06, 0.11, mh, 12), 'brick', mx, my + mh / 2, mz, f.ang);
  const boom = new T.CylinderGeometry(0.048, 0.055, 4.6, 10);
  boom.rotateX(1.18);
  const [bx, bz] = f.at(ms + 2.1, 0);
  b.add(boom, 'brick', bx, my + 2.0, bz, f.ang);

  addDeckPlanter(f, b, holdMid - 0.3, roofTopY + 0.04, -holdW * 0.24, 0.82, 'brick', 'red');
  addDeckPlanter(f, b, holdMid + 0.9, roofTopY + 0.04, holdW * 0.22, 0.76, 'brick', 'red');
}
