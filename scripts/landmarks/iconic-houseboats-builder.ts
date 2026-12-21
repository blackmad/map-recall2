import fs from 'node:fs';
import * as T from 'three';
import type { BuildingTools } from './cultural-builders';
import { BOTEL_SPAN_H, addBotelSign } from './botel-sign';
import {
  addBowWindlassAndAnchors,
  addDeckPlanter,
  addDutchSkylight,
  addEndWindow,
  addLifebuoy,
  addPorthole,
  addRailingRun,
  addSideDoor,
  addSideWindow,
  addSolarArray,
  addStoveChimney,
  addTwinBollard,
  BoatSoup,
  build1959Buick,
  buildCamberedCabinRoof,
  buildLoftedShipHull,
  buildPitchedGableRoof,
  buildPontoonArkBase,
  buildSteelLatticeTower,
  buildWheelhouse,
  fitBoatFrame,
  smoothHullOutline,
  type BoatFrame,
  type Colour,
  type V3,
} from './houseboat-kit';
import { buildNessy } from './nessy-builder';

type BoatFeature =
  | 'mondrian'
  | 'car-on-roof'
  | 'cat-veranda'
  | 'botel-tiers'
  | 'paddle-wheels'
  | 'radio-mast'
  | 'light-tower'
  | 'solar'
  | 'green-roof'
  | 'two-storey'
  | 'schooner-masts'
  | 'signal-mast'
  | 'bow-mast'
  | 'funnel'
  | 'portholes'
  | 'planters'
  | 'skylights'
  | 'thatched-facade'
  | 'leeboards'
  | 'peanut-corten';

export interface IconicHouseboatSpec {
  id: string;
  name: string;
  osmId: string;
  hullShape: 'traced' | 'rect';
  hullHeight: number;
  hullColour: Colour;
  stripeColour?: Colour;
  cabinColour: Colour;
  cabinHeight: number;
  cabinWidthShare: number;
  cabinLengthShare: number;
  roofStyle: 'flat' | 'gable' | 'hatch' | 'terrace' | 'camber';
  roofColour: Colour;
  wheelhouse?: boolean;
  features: BoatFeature[];
  sourceUrl: string;
  description: string;
}

export const ICONIC_HOUSEBOATS: readonly IconicHouseboatSpec[] = [
  {
    id: 'houseboat-mondrian-bilderdijk',
    name: 'Mondrian Houseboat (Bilderdijkgracht)',
    osmId: 'w276372361',
    hullShape: 'traced',
    hullHeight: 1.05,
    hullColour: 'dark',
    stripeColour: 'white',
    cabinColour: 'white',
    cabinHeight: 2.35,
    cabinWidthShare: 0.78,
    cabinLengthShare: 0.76,
    roofStyle: 'camber',
    roofColour: 'slate',
    features: ['mondrian', 'planters', 'skylights'],
    sourceUrl: 'https://commons.wikimedia.org/wiki/Category:Houseboats_in_Amsterdam',
    description: 'Bilderdijkgracht houseboat painted in Piet Mondrian De Stijl primary-colour grid blocks (red, yellow, blue, white and black).',
  },
  {
    id: 'houseboat-car-roof',
    name: 'Amstel Car-on-Roof Houseboat',
    osmId: 'w279859427',
    hullShape: 'rect',
    hullHeight: 0.85,
    hullColour: 'concrete',
    cabinColour: 'white',
    cabinHeight: 2.55,
    cabinWidthShare: 0.84,
    cabinLengthShare: 0.84,
    roofStyle: 'flat',
    roofColour: 'slate',
    features: ['car-on-roof', 'planters'],
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Houseboat_with_car_atop.jpg',
    description: 'Famous Amstel River houseboat along Korte Ouderkerkerdijk with a vintage black 1959 Buick Electra 225 mounted on its roof.',
  },
  {
    id: 'houseboat-poezenboot',
    name: 'De Poezenboot (The Catboat)',
    osmId: 'w266620719',
    hullShape: 'rect',
    hullHeight: 0.82,
    hullColour: 'dark',
    stripeColour: 'white',
    cabinColour: 'green',
    cabinHeight: 2.25,
    cabinWidthShare: 0.82,
    cabinLengthShare: 0.74,
    roofStyle: 'gable',
    roofColour: 'slate',
    features: ['cat-veranda', 'planters', 'skylights'],
    sourceUrl: 'https://depoezenboot.nl/',
    description: 'World-famous floating cat sanctuary moored on the Singel, with a fenced outdoor cat veranda and green timber cabin.',
  },
  {
    id: 'houseboat-botel',
    name: 'Botel Amsterdam',
    osmId: 'w171606064',
    hullShape: 'traced',
    hullHeight: 3.1,
    hullColour: 'dark',
    stripeColour: 'red',
    cabinColour: 'white',
    cabinHeight: 10.2,
    cabinWidthShare: 0.86,
    cabinLengthShare: 0.78,
    roofStyle: 'flat',
    roofColour: 'white',
    wheelhouse: true,
    features: ['botel-tiers', 'funnel'],
    sourceUrl: 'https://www.amsterdam.info/hotels/botel/',
    description: 'Giant four-deck floating hotel ship moored at NDSM-pier in Amsterdam-Noord.',
  },
  {
    id: 'houseboat-kapitein-anna',
    name: 'Kapitein Anna (Paddle Steamer)',
    osmId: 'w171606950',
    hullShape: 'traced',
    hullHeight: 1.9,
    hullColour: 'dark',
    stripeColour: 'white',
    cabinColour: 'white',
    cabinHeight: 4.9,
    cabinWidthShare: 0.74,
    cabinLengthShare: 0.70,
    roofStyle: 'camber',
    roofColour: 'slate',
    wheelhouse: true,
    features: ['paddle-wheels', 'funnel', 'bow-mast', 'two-storey'],
    sourceUrl: 'https://kapiteinanna.nl/',
    description: 'Historic 1911 steam paddle vessel (formerly Kapitein Kok) moored at NDSM-pier with side paddle boxes and tall funnel.',
  },
  {
    id: 'houseboat-veronica',
    name: 'Veronica (Radio Ship)',
    osmId: 'w183590838',
    hullShape: 'traced',
    hullHeight: 2.1,
    hullColour: 'red',
    stripeColour: 'white',
    cabinColour: 'white',
    cabinHeight: 2.6,
    cabinWidthShare: 0.72,
    cabinLengthShare: 0.56,
    roofStyle: 'camber',
    roofColour: 'blue',
    wheelhouse: true,
    features: ['radio-mast', 'portholes'],
    sourceUrl: 'https://en.wikipedia.org/wiki/Radio_Veronica',
    description: 'Legendary former offshore pirate radio broadcast ship moored at NDSM-pier with red/white/blue livery and tall radio masts.',
  },
  {
    id: 'houseboat-bonte-zwaan',
    name: 'De Bonte Zwaan',
    osmId: 'w96706553',
    hullShape: 'rect',
    hullHeight: 1.15,
    hullColour: 'concrete',
    cabinColour: 'white',
    cabinHeight: 5.8,
    cabinWidthShare: 0.86,
    cabinLengthShare: 0.86,
    roofStyle: 'flat',
    roofColour: 'slate',
    features: ['two-storey', 'solar', 'skylights'],
    sourceUrl: 'https://www.debontezwaan.nl/',
    description: "Large two-storey floating creative studio hub at Haparandadam, converted from Amsterdam's former skipper's exchange.",
  },
  {
    id: 'houseboat-gewoonboot',
    name: 'geWoonboot',
    osmId: 'w171838944',
    hullShape: 'rect',
    hullHeight: 0.85,
    hullColour: 'dark',
    cabinColour: 'ochre',
    cabinHeight: 2.85,
    cabinWidthShare: 0.82,
    cabinLengthShare: 0.78,
    roofStyle: 'camber',
    roofColour: 'green',
    features: ['solar', 'green-roof', 'planters'],
    sourceUrl: 'https://www.gewoonboot.nl/',
    description: 'Off-grid sustainable floating meeting venue at NDSM with cedar-timber cladding, solar array and green roof.',
  },
  {
    id: 'houseboat-lightship',
    name: 'Lightship Amsterdam (LV12)',
    osmId: 'w490965417',
    hullShape: 'traced',
    hullHeight: 2.2,
    hullColour: 'red',
    stripeColour: 'white',
    cabinColour: 'white',
    cabinHeight: 2.35,
    cabinWidthShare: 0.70,
    cabinLengthShare: 0.56,
    roofStyle: 'camber',
    roofColour: 'slate',
    wheelhouse: true,
    features: ['light-tower', 'portholes'],
    sourceUrl: 'https://www.lightship-amsterdam.com/',
    description: 'Restored bright-red former British lightship LV12 moored in Johan van Hasseltkanaal with central steel lantern tower.',
  },
  {
    id: 'houseboat-martini',
    name: 'Martini Houseboat (Prinsengracht)',
    osmId: 'w266659809',
    hullShape: 'traced',
    hullHeight: 1.1,
    hullColour: 'blue',
    stripeColour: 'white',
    cabinColour: 'white',
    cabinHeight: 1.95,
    cabinWidthShare: 0.76,
    cabinLengthShare: 0.72,
    roofStyle: 'gable',
    roofColour: 'slate',
    features: ['portholes', 'planters', 'skylights'],
    sourceUrl: 'https://www.martini-houseboat.nl/',
    description: 'Historic Prinsengracht houseboat (formerly Pantheos, painted in Mondrian colours in 1988) in deep navy and cream.',
  },
  {
    id: 'houseboat-schoonschip-north',
    name: 'Schoonschip Eco-Ark (North)',
    osmId: 'w280645658',
    hullShape: 'rect',
    hullHeight: 0.85,
    hullColour: 'concrete',
    cabinColour: 'dark',
    cabinHeight: 5.2,
    cabinWidthShare: 0.86,
    cabinLengthShare: 0.84,
    roofStyle: 'terrace',
    roofColour: 'green',
    features: ['two-storey', 'solar', 'green-roof', 'planters'],
    sourceUrl: 'https://schoonschipamsterdam.org/',
    description: 'Two-storey sustainable floating home in the Schoonschip community (Johan van Hasseltkanaal) with solar panels and sedum roof.',
  },
  {
    id: 'houseboat-schoonschip-south',
    name: 'Schoonschip Eco-Villa (South)',
    osmId: 'w294351816',
    hullShape: 'rect',
    hullHeight: 0.85,
    hullColour: 'concrete',
    cabinColour: 'white',
    cabinHeight: 5.1,
    cabinWidthShare: 0.86,
    cabinLengthShare: 0.84,
    roofStyle: 'terrace',
    roofColour: 'green',
    features: ['two-storey', 'solar', 'green-roof', 'planters'],
    sourceUrl: 'https://schoonschipamsterdam.org/',
    description: 'Contemporary floating eco-villa in Schoonschip with white stucco, timber accents, solar roof and roof garden.',
  },
  {
    id: 'houseboat-angeline',
    name: 'Hotelboat Angeline',
    osmId: 'w1456885844',
    hullShape: 'traced',
    hullHeight: 1.45,
    hullColour: 'blue',
    stripeColour: 'white',
    cabinColour: 'white',
    cabinHeight: 2.35,
    cabinWidthShare: 0.78,
    cabinLengthShare: 0.72,
    roofStyle: 'terrace',
    roofColour: 'slate',
    wheelhouse: true,
    features: ['portholes', 'planters'],
    sourceUrl: 'https://www.openstreetmap.org/way/1456885844',
    description: 'Classic blue-and-white Dutch passenger hotel barge moored at Oosterdok.',
  },
  {
    id: 'houseboat-svalbard',
    name: 'Svalbard (Expedition Schooner)',
    osmId: 'w276686511',
    hullShape: 'traced',
    hullHeight: 1.55,
    hullColour: 'dark',
    stripeColour: 'white',
    cabinColour: 'ochre',
    cabinHeight: 1.45,
    cabinWidthShare: 0.66,
    cabinLengthShare: 0.50,
    roofStyle: 'hatch',
    roofColour: 'slate',
    wheelhouse: true,
    features: ['schooner-masts', 'portholes', 'skylights'],
    sourceUrl: 'https://www.openstreetmap.org/way/276686511',
    description: 'Twin-masted expedition schooner moored along Zeeburgerkade in the Eastern Docklands.',
  },
  {
    id: 'houseboat-prins-van-oranje',
    name: 'Prins van Oranje',
    osmId: 'w847470320',
    hullShape: 'traced',
    hullHeight: 1.45,
    hullColour: 'dark',
    stripeColour: 'ochre',
    cabinColour: 'ochre',
    cabinHeight: 1.62,
    cabinWidthShare: 0.74,
    cabinLengthShare: 0.56,
    roofStyle: 'hatch',
    roofColour: 'slate',
    wheelhouse: true,
    features: ['bow-mast', 'portholes', 'skylights', 'planters'],
    sourceUrl: 'https://www.openstreetmap.org/way/847470320',
    description: 'Long converted Dutch cargo barge in Westerkanaal with dark steel hull, ochre gunwale stripe and aft wheelhouse.',
  },
  {
    id: 'houseboat-doris',
    name: 'Houseboat Doris',
    osmId: 'w268508334',
    hullShape: 'traced',
    hullHeight: 1.25,
    hullColour: 'green',
    stripeColour: 'white',
    cabinColour: 'white',
    cabinHeight: 1.55,
    cabinWidthShare: 0.72,
    cabinLengthShare: 0.58,
    roofStyle: 'hatch',
    roofColour: 'slate',
    wheelhouse: true,
    features: ['portholes', 'planters', 'skylights', 'leeboards'],
    sourceUrl: 'https://www.openstreetmap.org/way/268508334',
    description: 'Converted cargo barge in Westerkanaal with bottle-green hull, cream cabin and planted foredeck.',
  },
  {
    id: 'houseboat-najade',
    name: 'Najade Eco Houseboat',
    osmId: 'w274024196',
    hullShape: 'traced',
    hullHeight: 1.2,
    hullColour: 'dark',
    stripeColour: 'stone',
    cabinColour: 'ochre',
    cabinHeight: 2.25,
    cabinWidthShare: 0.78,
    cabinLengthShare: 0.74,
    roofStyle: 'camber',
    roofColour: 'slate',
    features: ['solar', 'portholes', 'skylights', 'planters'],
    sourceUrl: 'https://www.openstreetmap.org/way/274024196',
    description: 'Sleek timber-and-glass eco-barge moored in the Noordhollandschkanaal.',
  },
  {
    id: 'houseboat-ark-van-amstel',
    name: 'Houseboat Ark van Amstel',
    osmId: 'w278085464',
    hullShape: 'rect',
    hullHeight: 0.85,
    hullColour: 'concrete',
    cabinColour: 'white',
    cabinHeight: 4.8,
    cabinWidthShare: 0.84,
    cabinLengthShare: 0.82,
    roofStyle: 'terrace',
    roofColour: 'slate',
    features: ['two-storey', 'planters'],
    sourceUrl: 'https://www.openstreetmap.org/way/278085464',
    description: 'Two-level modern floating home on the Amstel River with panoramic glazing and roof terrace.',
  },
  {
    id: 'houseboat-haddock',
    name: 'Houseboat Haddock',
    osmId: 'w268998678',
    hullShape: 'traced',
    hullHeight: 1.25,
    hullColour: 'red',
    stripeColour: 'white',
    cabinColour: 'white',
    cabinHeight: 1.55,
    cabinWidthShare: 0.74,
    cabinLengthShare: 0.60,
    roofStyle: 'hatch',
    roofColour: 'slate',
    wheelhouse: true,
    features: ['bow-mast', 'portholes', 'skylights', 'planters'],
    sourceUrl: 'https://www.openstreetmap.org/way/268998678',
    description: 'Classic oxblood-and-cream converted barge moored on the Binnen-Amstel.',
  },
  {
    id: 'houseboat-clubschip',
    name: 'Clubschip ZV het Y',
    osmId: 'w280852259',
    hullShape: 'rect',
    hullHeight: 0.9,
    hullColour: 'concrete',
    cabinColour: 'blue',
    cabinHeight: 3.1,
    cabinWidthShare: 0.78,
    cabinLengthShare: 0.76,
    roofStyle: 'gable',
    roofColour: 'stone',
    features: ['signal-mast', 'planters'],
    sourceUrl: 'https://www.openstreetmap.org/way/280852259',
    description: 'Floating yacht-clubhouse in Buiten-IJ with navy-and-white maritime clubhouse and tall signal mast.',
  },
  {
    id: 'houseboat-nessy',
    name: 'Nessy, The Boat (Amstelveld)',
    osmId: 'w268452907',
    hullShape: 'traced',
    hullHeight: 1.05,
    hullColour: 'copper',
    cabinColour: 'copper',
    cabinHeight: 3.15,
    cabinWidthShare: 0.86,
    cabinLengthShare: 0.84,
    roofStyle: 'camber',
    roofColour: 'copper',
    features: ['peanut-corten', 'two-storey', 'skylights'],
    sourceUrl: 'https://www.tijmenploegarchitecten.nl/projects/124-nessy-the-boat',
    description: 'Two-level peanut-shaped Corten steel houseboat at Amstelveld 32 designed by Tijmen Ploeg Architecten, with roof windows for daylight.',
  },
  {
    id: 'houseboat-waternet-office',
    name: 'Waternet Floating Office',
    osmId: 'w280614828',
    hullShape: 'rect',
    hullHeight: 0.95,
    hullColour: 'concrete',
    cabinColour: 'copper',
    cabinHeight: 5.2,
    cabinWidthShare: 0.86,
    cabinLengthShare: 0.84,
    roofStyle: 'flat',
    roofColour: 'slate',
    features: ['two-storey', 'thatched-facade', 'solar', 'planters'],
    sourceUrl: 'https://archello.com/project/waternet-floating-office',
    description: 'Floating Waternet workspace in Buiksloterham designed by Attika Architekten, with pre-rusted Corten steel cladding, thatched facade and concrete caissons.',
  },
];

const BY_ID = new Map(ICONIC_HOUSEBOATS.map(s => [s.id, s]));
let footprintsCache: Record<string, { ring: [number, number][] }> | null = null;
function footprints() {
  return (footprintsCache ??= JSON.parse(fs.readFileSync('scripts/landmarks/iconic-houseboats-footprints.json', 'utf8')));
}

export function isIconicHouseboat(id: string): boolean {
  return BY_ID.has(id);
}

/** Add a 3D strut/stay cylinder between two points in boat-local (s, y, t) coordinates. */
function addRiggingStay(f: BoatFrame, b: BuildingTools, a: V3, c: V3, r: number, col: Colour): void {
  const pa = f.pt(a[0], a[1], a[2]);
  const pc = f.pt(c[0], c[1], c[2]);
  const d = new T.Vector3(pc[0] - pa[0], pc[1] - pa[1], pc[2] - pa[2]);
  const len = d.length();
  if (len < 0.05) return;
  const g = new T.CylinderGeometry(r, r, len, 6);
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()));
  b.add(g, col, (pa[0] + pc[0]) / 2, (pa[1] + pc[1]) / 2, (pa[2] + pc[2]) / 2, 0);
}

/** Add traditional Dutch oak teardrop leeboards (zwaarden) hung on port & starboard sides of historic barges. */
export function addDutchLeeboards(f: BoatFrame, b: BuildingTools, sPivot: number, yPivot: number, halfBeam: number): void {
  for (const side of [-1, 1] as const) {
    const soup = new BoatSoup();
    const tIn = side * (halfBeam + 0.05);
    const tOut = side * (halfBeam + 0.14);
    // Teardrop oak leeboard profile in (ds, dy) hanging aft from pivot
    const prof: [number, number][] = [
      [-0.35, 0.15],
      [0.0, 0.25],
      [0.85, 0.08],
      [2.25, -0.32],
      [3.35, -0.76],
      [3.60, -1.02],
      [3.42, -1.24],
      [2.65, -1.28],
      [1.25, -1.05],
      [0.10, -0.58],
      [-0.35, -0.15],
    ];
    const inPts = prof.map(([ds, dy]) => f.pt(sPivot + ds, Math.max(0.08, yPivot + dy), tIn));
    const outPts = prof.map(([ds, dy]) => f.pt(sPivot + ds, Math.max(0.08, yPivot + dy), tOut));
    const n = prof.length;
    const [hx, hz] = f.at(sPivot + 1.5, side * (halfBeam + 3));
    const outHint: V3 = [hx - f.cx, 0, hz - f.cz];
    const inHint: V3 = [f.cx - hx, 0, f.cz - hz];
    for (let i = 1; i < n - 1; i++) {
      soup.tri(outPts[0], outPts[i], outPts[i + 1], outHint);
      soup.tri(inPts[0], inPts[i + 1], inPts[i], inHint);
    }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      soup.quad(inPts[i], inPts[j], outPts[j], outPts[i]);
    }
    b.add(soup.geometry(true), 'ochre');
    // Iron pivot bolt & reinforcement straps
    const [bx, bz] = f.at(sPivot, side * (halfBeam + 0.10));
    const bolt = new T.CylinderGeometry(0.11, 0.11, 0.16, 12);
    bolt.rotateZ(Math.PI / 2);
    b.add(bolt, 'slate', bx, yPivot, bz, f.ang);
    for (const ds of [0.9, 2.1, 3.0]) {
      const [sx, sz] = f.at(sPivot + ds, side * (halfBeam + 0.10));
      b.box(sx, Math.max(0.12, yPivot - 0.25 - ds * 0.24), sz, 0.11, 0.72, 0.06, 'slate', f.ang);
    }
  }
}

// ============================================================================
// Specialized Bespoke Builders for Flagship Iconic Vessels
// ============================================================================

/** 1. Botel Amsterdam (NDSM): 110 m 4-deck floating hotel ship with round cabin windows, lifeboats & giant BOTEL roof sign */
function buildBotelShip(f: BoatFrame, spec: IconicHouseboatSpec, b: BuildingTools): void {
  const hull = buildLoftedShipHull(f, b, {
    hullHeight: spec.hullHeight,
    hullColour: 'dark',
    stripeColour: 'white',
    bootColour: 'red',
    deckColour: 'slate',
    capRailColour: 'white',
    bowSheer: 1.35,
    sternSheer: 0.55,
    bowRake: 2.2,
    bulwarkHeight: 0.55,
    useSyntheticShipPlan: true,
  });

  const place = (s: number, y: number, t: number, wT: number, hY: number, dS: number, c: Colour) => {
    const [x, z] = f.at(s, t);
    b.box(x, y, z, wT, hY, dS, c, f.ang);
  };

  // Forecastle anchor windlass, twin bollards & foremast
  const bowDeckY = hull.deckAt(-f.L * 0.40, 0);
  addBowWindlassAndAnchors(f, b, -f.L * 0.41, bowDeckY, -f.L * 0.44, spec.hullHeight * 0.65, hull.halfWidthAt(-f.L * 0.44), hull);
  for (const side of [-1, 1] as const) {
    addTwinBollard(f, b, -f.L * 0.37, hull.deckAt(-f.L * 0.37, side * 3.2), side * 3.2);
    addTwinBollard(f, b, f.L * 0.44, hull.deckAt(f.L * 0.44, side * 3.4), side * 3.4);
  }
  // Raked foremast with radar crow's nest
  addRiggingStay(f, b, [-f.L * 0.39, bowDeckY, 0], [-f.L * 0.38, bowDeckY + 8.5, 0], 0.11, 'white');
  place(-f.L * 0.383, bowDeckY + 5.8, 0, 1.8, 0.12, 0.14, 'white');

  // Hull lower-deck portholes along parallel midbody
  const nHullPorts = 10;
  for (const side of [-1, 1] as const) {
    for (let i = 0; i < nHullPorts; i++) {
      const s = -f.L * 0.20 + (f.L * 0.40 * i) / (nHullPorts - 1);
      const hs = hull.hullSurfaceAt(s, 0.60, side);
      addPorthole(f, b, s, hs.y, side, Math.abs(hs.t) - 0.01, 0.20, 'stone', 8, hs.yaw);
    }
  }

  // Four stepped white hotel superstructure decks with cantilevered promenade overhangs & railings
  const baseY = spec.hullHeight + 0.08;
  const deckH = 2.55;
  const baseW = f.W * 0.84;
  const baseL = f.L * 0.68;
  const sCenter = 3.6;

  for (let tier = 0; tier < 4; tier++) {
    const tw = baseW * (1 - tier * 0.055);
    const tl = baseL * (1 - tier * 0.075);
    const sMid = sCenter + tier * 1.1; // stepped aft terraces & forward setbacks
    const y0 = baseY + tier * deckH;

    // Hotel accommodation block
    place(sMid, y0, 0, tw, deckH - 0.18, tl, 'white');
    // Overhanging promenade deck slab with dark soffit reveal
    const walkW = tw + 1.05;
    const walkL = tl + 1.6;
    place(sMid, y0 + deckH - 0.18, 0, walkW, 0.18, walkL, 'stone');
    place(sMid, y0 + deckH - 0.23, 0, tw + 0.35, 0.05, tl + 0.35, 'slate');

    // Continuous promenade railings around each stepped deck (`skipEndPosts` on transverse runs avoids corner post duplication)
    const rY = () => y0 + deckH;
    for (const side of [-1, 1] as const) {
      addRailingRun(f, b, sMid - walkL / 2 + 0.12, side * (walkW / 2 - 0.08), sMid + walkL / 2 - 0.12, side * (walkW / 2 - 0.08), rY, 0.95, 'stone', 'stone');
    }
    addRailingRun(f, b, sMid - walkL / 2 + 0.12, -(walkW / 2 - 0.08), sMid - walkL / 2 + 0.12, walkW / 2 - 0.08, rY, 0.95, 'stone', 'stone', false, true);
    addRailingRun(f, b, sMid + walkL / 2 - 0.12, -(walkW / 2 - 0.08), sMid + walkL / 2 - 0.12, walkW / 2 - 0.08, rY, 0.95, 'stone', 'stone', false, true);

    // Botel's signature circular porthole-style guestroom windows on tiers 0..2, panoramic lounge windows on tier 3!
    const nBays = Math.max(6, Math.floor((tl - 5) / 5.6));
    for (const side of [-1, 1] as const) {
      for (let i = 0; i < nBays; i++) {
        const s = sMid - (tl - 4.8) / 2 + ((tl - 4.8) * i) / Math.max(1, nBays - 1);
        // Skip cabin portholes directly behind the 4 stowed lifeboats on tier 2
        if (tier === 2 && (Math.abs(s - (sCenter - 9.5)) < 3.2 || Math.abs(s - (sCenter + 10.5)) < 3.2)) continue;
        if (tier < 3) {
          addPorthole(f, b, s, y0 + 1.18, side, tw / 2, 0.38, 'stone', 6);
        } else {
          addSideWindow(f, b, s, y0 + 0.55, side, tw / 2, 1.75, 1.15, { frameColour: 'stone', mullions: 1 });
        }
      }
    }
    // Forward & aft lounge windows on upper tiers (tier 0 bow faces the raised forecastle deck, so keep tier 0 bow solid bulkhead)
    for (const end of [-1, 1] as const) {
      if (tier === 0 && end === -1) continue;
      for (const kt of [-1, 0, 1]) {
        addEndWindow(f, b, sMid + end * (tl / 2), end, y0 + 0.62, kt * (tw * 0.22), tw * 0.17, 1.05, { frameColour: 'stone' });
      }
    }
  }

  // Forward navigation bridge & cantilevered port/starboard bridge wings on top deck (`stone` structural walls)
  const topY = baseY + 4 * deckH;
  const brS = sCenter - baseL * 0.23;
  const brW = baseW * 0.80;
  place(brS, topY, 0, brW, 2.40, 5.2, 'stone');
  // Cantilevered bridge wings sticking out over the sides!
  place(brS - 0.6, topY, 0, brW + 2.8, 0.22, 2.4, 'slate');
  place(brS - 0.6, topY + 0.22, 0, brW + 2.7, 0.98, 2.3, 'stone');
  for (const side of [-1, 1] as const) {
    addSideWindow(f, b, brS + 0.8, topY + 1.25, side, brW / 2, 2.1, 0.85, { frameColour: 'slate', mullions: 1 });
  }
  for (const kt of [-1.5, -0.5, 0.5, 1.5]) {
    addEndWindow(f, b, brS - 2.6, -1, topY + 1.25, kt * (brW * 0.20), brW * 0.16, 0.85, { frameColour: 'slate', mullions: 0 });
  }
  place(brS - 0.2, topY + 2.42, 0, brW + 0.6, 0.18, 5.8, 'slate');

  // Four orange enclosed lifeboats on davits along tier-2 boat deck
  const boatY = baseY + 2 * deckH + 0.45;
  for (const side of [-1, 1] as const) {
    for (const sOff of [-9.5, 10.5]) {
      const tBoat = side * (baseW * 0.46 + 0.45);
      const [lx, lz] = f.at(sCenter + sOff, tBoat);
      const hullG = new T.CapsuleGeometry(0.68, 4.2, 4, 10);
      hullG.rotateX(Math.PI / 2);
      hullG.scale(0.95, 0.72, 1);
      b.add(hullG, 'ochre', lx, boatY + 0.45, lz, f.ang);
      // Davit arms
      for (const ds of [-1.8, 1.8]) {
        place(sCenter + sOff + ds, boatY - 0.45, tBoat - side * 0.35, 0.14, 1.35, 0.14, 'stone');
        place(sCenter + sOff + ds, boatY + 0.85, tBoat - side * 0.12, 0.65, 0.12, 0.14, 'stone');
      }
    }
  }

  // The bOTEL sign (botel-sign.ts): five letter-rooms about 2.5 decks tall standing on the top deck from just aft of the
  // bridge to the stern end of the deck, neon-outlined fronts toward the IJ. The real ship has no funnels; the twin
  // funnels that stood here went with the old 3.8 m box letters (2026-12-17), since the letters now cover that deck.
  const signFrom = brS + 3.4, signTo = sCenter + baseL * (1 - 3 * 0.075) / 2 + 3 * 1.1 - 2.1;
  addBotelSign(f, b, (signFrom + signTo) / 2, topY - 0.02, 0, {
    height: (signTo - signFrom) / BOTEL_SPAN_H, depth: 5, facingSide: 1, stagger: [0, 0.25, -0.15, 0.2, 0],
  });
}

/** 2. Kapitein Anna (1911 Paddle Steamer Kapitein Kok): curved paddlewheel sponsons, Edwardian promenade saloons & tall steam funnel */
function buildKapiteinAnna(f: BoatFrame, spec: IconicHouseboatSpec, b: BuildingTools): void {
  const hull = buildLoftedShipHull(f, b, {
    hullHeight: spec.hullHeight,
    hullColour: 'dark',
    stripeColour: 'white',
    deckColour: 'ochre',
    capRailColour: 'ochre',
    bowSheer: 1.05,
    sternSheer: 0.48,
    bowRake: 1.45,
    bulwarkHeight: 0.38,
    stations: 96,
  });

  const place = (s: number, y: number, t: number, wT: number, hY: number, dS: number, c: Colour) => {
    const [x, z] = f.at(s, t);
    b.box(x, y, z, wT, hY, dS, c, f.ang);
  };

  const deckY = spec.hullHeight + 0.05;
  const cw = f.W * 0.64; // main saloon narrower than full beam because full beam includes paddle sponsons!
  const cl = f.L * 0.68;
  const sSaloon = 1.8;

  // Foredeck windlass, bollards & raked foremast + aft flagpole
  addBowWindlassAndAnchors(f, b, -f.L * 0.40, hull.deckAt(-f.L * 0.40, 0), -f.L * 0.43, 1.25, hull.halfWidthAt(-f.L * 0.43), hull);
  for (const side of [-1, 1] as const) {
    addTwinBollard(f, b, -f.L * 0.35, hull.deckAt(-f.L * 0.35, side * 2.1), side * 2.1);
    addTwinBollard(f, b, f.L * 0.43, hull.deckAt(f.L * 0.43, side * 2.1), side * 2.1);
  }
  addRiggingStay(f, b, [-f.L * 0.34, hull.deckAt(-f.L * 0.34, 0), 0], [-f.L * 0.32, deckY + 10.5, 0], 0.085, 'ochre');
  addRiggingStay(f, b, [-f.L * 0.46, hull.deckAt(-f.L * 0.46, 0) + 0.4, 0], [-f.L * 0.32, deckY + 9.6, 0], 0.025, 'slate');

  // Hull portholes along parallel midbody fore and aft of paddle sponsons (sized cleanly within strake band)
  for (const side of [-1, 1] as const) {
    for (const s of [-13.5, -10.5, -7.5, 7.5, 10.5, 13.5]) {
      const hs = hull.hullSurfaceAt(s, 0.62, side);
      addPorthole(f, b, s, hs.y, side, Math.abs(hs.t) - 0.01, 0.14, 'bronze', 14, hs.yaw);
    }
  }

  // Lower Main-Deck Edwardian Dining Saloon (cream white + teak waist trim)
  const h1 = 2.45;
  place(sSaloon, deckY, 0, cw, h1, cl, 'white');
  // Teak dado rail & frieze moulding
  place(sSaloon, deckY + 0.05, 0, cw + 0.08, 0.14, cl + 0.08, 'ochre');
  // Overhanging Promenade Deck floor (non-overlapping soffit fascia + teak deck)
  const promW = cw + 1.35;
  const promL = cl + 3.2;
  place(sSaloon, deckY + h1, 0, promW, 0.16, promL, 'ochre');
  place(sSaloon, deckY + h1 - 0.08, 0, promW + 0.08, 0.08, promL + 0.08, 'stone');

  // Main deck saloon framed windows (skipping paddlebox zone midships s in [-5.2 .. +4.2])
  const nMain = 14;
  for (const side of [-1, 1] as const) {
    for (let i = 0; i < nMain; i++) {
      const s = sSaloon - (cl - 2.6) / 2 + ((cl - 2.6) * i) / (nMain - 1);
      if (s > -5.4 && s < 4.2) continue;
      addSideWindow(f, b, s, deckY + 0.68, side, cw / 2, 1.45, 1.20, { frameColour: 'ochre', mullions: 1, transomFrac: 0.72 });
    }
  }

  // Upper Promenade Saloon + open forward & aft viewing verandas with stanchion railings
  const y2 = deckY + h1 + 0.16;
  const h2 = 2.30;
  const cw2 = cw * 0.88;
  const cl2 = cl * 0.78;
  place(sSaloon + 1.2, y2, 0, cw2, h2, cl2, 'white');
  const nUp = 11;
  for (const side of [-1, 1] as const) {
    for (let i = 0; i < nUp; i++) {
      const s = sSaloon + 1.2 - (cl2 - 2.4) / 2 + ((cl2 - 2.4) * i) / (nUp - 1);
      addSideWindow(f, b, s, y2 + 0.62, side, cw2 / 2, 1.35, 1.15, { frameColour: 'ochre', mullions: 1, transomFrac: 0.72 });
    }
    addSideDoor(f, b, sSaloon + 1.2 - cl2 * 0.44, y2, side, cw2 / 2, 0.9, 1.85, 'ochre', 'stone');
    // Promenade deck outer railings (`stone` crisp cream-white posts)
    addRailingRun(f, b, sSaloon - promL / 2 + 0.15, side * (promW / 2 - 0.08), sSaloon + promL / 2 - 0.15, side * (promW / 2 - 0.08), () => y2, 0.92, 'stone', 'ochre');
  }
  addRailingRun(f, b, sSaloon - promL / 2 + 0.15, -(promW / 2 - 0.08), sSaloon - promL / 2 + 0.15, promW / 2 - 0.08, () => y2, 0.92, 'stone', 'ochre', false, true);
  addRailingRun(f, b, sSaloon + promL / 2 - 0.15, -(promW / 2 - 0.08), sSaloon + promL / 2 - 0.15, promW / 2 - 0.08, () => y2, 0.92, 'stone', 'ochre', false, true);

  // Cambered upper saloon roof
  const topRoofFn = buildCamberedCabinRoof(f, b, sSaloon + 1.2, y2 + h2, cw2, cl2, 0.24, 'slate', 'white', 'ochre', 0.32, 0.45);
  const topRoofY = topRoofFn(0);
  for (const ks of [-0.28, 0.15, 0.36]) {
    addDutchSkylight(f, b, sSaloon + 1.2 + ks * cl2, topRoofY - 0.04, 0, 1.3, 1.8, 'ochre');
  }

  // Teak-and-white Edwardian Pilothouse / Wheelhouse forward on upper saloon roof!
  buildWheelhouse(f, b, sSaloon - cl2 * 0.30, topRoofY - 0.06, cw2 * 0.62, 3.6, 2.25, 'ochre', 'white', 'slate');

  // Iconic Curved Half-Cylinder Side Paddle-Wheel Housings (raderkasten) + 12-float Red Paddle Wheels!
  const sPad = -0.6;
  const padR = 3.15;
  const padW = 1.55;
  for (const side of [-1, 1] as const) {
    const tInner = side * (cw / 2 - 0.05);
    const tCenter = tInner + side * (padW / 2);
    const tFace = tInner + side * padW;
    // Sponson wing decks fore & aft of the arched paddlebox (non-overlapping beneath pSoup base at deckY + 0.20)
    place(sPad, deckY + 0.02, tCenter, padW + 0.12, 0.18, padR * 2 + 2.8, 'stone');
    {
      const pSoup = new BoatSoup();
      const segs = 24;
      for (let i = 0; i < segs; i++) {
        const a0 = (Math.PI * i) / segs;
        const a1 = (Math.PI * (i + 1)) / segs;
        const s0 = sPad - padR * Math.cos(a0), y0 = deckY + 0.2 + padR * Math.sin(a0);
        const s1 = sPad - padR * Math.cos(a1), y1 = deckY + 0.2 + padR * Math.sin(a1);
        const pIn0 = f.pt(s0, y0, tInner), pIn1 = f.pt(s1, y1, tInner);
        const pOut0 = f.pt(s0, y0, tFace), pOut1 = f.pt(s1, y1, tFace);
        pSoup.quad(pIn0, pOut0, pOut1, pIn1, [0, 1, 0]);
        const [fhx, fhz] = f.at(sPad, side * 20);
        pSoup.tri(f.pt(sPad, deckY + 0.2, tFace), pOut0, pOut1, [fhx - f.cx, 0, fhz - f.cz]);
      }
      b.add(pSoup.geometry(true), 'stone');
    }
    // Decorative radial fan ribs & gold crest medallion proud of outer face of paddlebox (> 8 cm clearance)
    const [mx, mz] = f.at(sPad, tFace + side * 0.05);
    const crest = new T.CylinderGeometry(0.52, 0.52, 0.10, 18);
    crest.rotateZ(Math.PI / 2);
    b.add(crest, 'gold', mx, deckY + 0.80, mz, f.ang);
    for (let k = 1; k < 10; k++) {
      const angRay = (Math.PI * k) / 10;
      const rMid = 1.72;
      const rs = sPad - rMid * Math.cos(angRay);
      const ry = deckY + 0.2 + rMid * Math.sin(angRay);
      const [rx, rz] = f.at(rs, tFace + side * 0.05);
      const ray = new T.BoxGeometry(0.10, 0.07, 1.85);
      ray.rotateX(angRay);
      b.add(ray, 'ochre', rx, ry, rz, f.ang);
    }
    // Real 12-spoke red iron paddle wheel dipping to waterline beneath the paddlebox!
    const wheelY = 1.35;
    const wheelR = 1.28;
    const [wx, wz] = f.at(sPad, tCenter);
    const shaft = new T.CylinderGeometry(0.18, 0.18, padW * 0.88, 14);
    shaft.rotateZ(Math.PI / 2);
    b.add(shaft, 'red', wx, wheelY, wz, f.ang);
    for (const ringT of [tCenter - padW * 0.34, tCenter + padW * 0.34]) {
      const [rx, rz] = f.at(sPad, ringT);
      const rim = new T.TorusGeometry(wheelR * 0.86, 0.055, 8, 22);
      rim.rotateY(Math.PI / 2);
      b.add(rim, 'red', rx, wheelY, rz, f.ang);
    }
    for (let k = 0; k < 12; k++) {
      const th = (Math.PI * 2 * k) / 12;
      const fs = sPad + wheelR * 0.88 * Math.cos(th);
      const fy = wheelY + wheelR * 0.88 * Math.sin(th);
      if (fy < 0.08) continue; // clip cleanly above y = 0 waterline!
      const [px, pz] = f.at(fs, tCenter);
      const paddle = new T.BoxGeometry(padW * 0.78, 0.28, 0.07);
      paddle.rotateX(-th);
      b.add(paddle, 'red', px, fy, pz, f.ang);
    }
    addLifebuoy(f, b, sPad - padR - 0.8, deckY + 1.3, side, cw / 2);
  }

  // Tall classic raked buff/ochre steam funnel with black crown & brass steam whistle!
  const funS = sSaloon - 2.2;
  const [fx, fz] = f.at(funS, 0);
  const funH = 5.8;
  const fun = new T.CylinderGeometry(0.76, 0.86, funH, 20);
  fun.rotateX(0.08); // slight authentic aft rake!
  b.add(fun, 'ochre', fx, topRoofY + funH / 2 - 0.1, fz, f.ang);
  const [fcx, fcz] = f.at(funS + Math.sin(0.08) * (funH * 0.52), 0);
  const funCap = new T.CylinderGeometry(0.78, 0.76, 0.85, 20);
  funCap.rotateX(0.08);
  b.add(funCap, 'dark', fcx, topRoofY + funH + 0.25, fcz, f.ang);
  // Brass steam whistle pipe in front of funnel
  const [whx, whz] = f.at(funS - 0.82, 0);
  const whistle = new T.CylinderGeometry(0.055, 0.055, 3.8, 10);
  whistle.rotateX(0.08);
  b.add(whistle, 'bronze', whx, topRoofY + 1.9, whz, f.ang);
}

/** 3. Radio Veronica (Norderney): North Sea radio ship with twin lattice broadcast masts & red/white/blue livery */
function buildVeronicaShip(f: BoatFrame, spec: IconicHouseboatSpec, b: BuildingTools): void {
  const hull = buildLoftedShipHull(f, b, {
    hullHeight: spec.hullHeight,
    hullColour: 'red',
    stripeColour: 'white',
    bootColour: 'dark',
    deckColour: 'slate',
    capRailColour: 'white',
    bowSheer: 1.25,
    sternSheer: 0.45,
    bowRake: 1.4,
    bulwarkHeight: 0.48,
    stations: 88,
  });

  const place = (s: number, y: number, t: number, wT: number, hY: number, dS: number, c: Colour) => {
    const [x, z] = f.at(s, t);
    b.box(x, y, z, wT, hY, dS, c, f.ang);
  };

  // Raised forecastle deck forward
  const focsleY = hull.deckAt(-f.L * 0.38, 0);
  addBowWindlassAndAnchors(f, b, -f.L * 0.39, focsleY, -f.L * 0.43, 1.45, hull.halfWidthAt(-f.L * 0.43), hull);
  for (const side of [-1, 1] as const) {
    const hwBow = Math.max(0.4, Math.min(2.0, Math.min(hull.sideHalfWidthAt(-f.L * 0.33 - 0.22, side), hull.sideHalfWidthAt(-f.L * 0.33 + 0.22, side)) - 0.36));
    const hwStn = Math.max(0.4, Math.min(2.0, Math.min(hull.sideHalfWidthAt(f.L * 0.41 - 0.22, side), hull.sideHalfWidthAt(f.L * 0.41 + 0.22, side)) - 0.36));
    addTwinBollard(f, b, -f.L * 0.33, hull.deckAt(-f.L * 0.33, side * hwBow), side * hwBow);
    addTwinBollard(f, b, f.L * 0.41, hull.deckAt(f.L * 0.41, side * hwStn), side * hwStn);
    for (let i = 0; i < 8; i++) {
      const s = -f.L * 0.16 + (f.L * 0.32 * i) / 7;
      const hs = hull.hullSurfaceAt(s, 0.62, side);
      addPorthole(f, b, s, hs.y, side, Math.abs(hs.t) + 0.005, 0.15, 'stone', 14, hs.yaw);
    }
  }

  // Main broadcast studio superstructure + aft captain's deckhouse
  const deckY = spec.hullHeight + 0.05;
  const cw = f.W * 0.70;
  const cl = f.L * 0.54;
  const sCab = 2.4;
  place(sCab, deckY, 0, cw, spec.cabinHeight, cl, 'white');
  // Royal-blue Veronica livery band along superstructure crown (5.5 cm proud — outside 0-3 cm tight z-fight band)
  place(sCab, deckY + spec.cabinHeight - 0.34, 0, cw + 0.11, 0.28, cl + 0.11, 'blue');

  const nWin = 8;
  for (const side of [-1, 1] as const) {
    for (let i = 0; i < nWin; i++) {
      const s = sCab - (cl - 2.6) / 2 + ((cl - 2.6) * i) / (nWin - 1);
      addSideWindow(f, b, s, deckY + 0.85, side, cw / 2, 1.25, 0.98, { frameColour: 'frame', mullions: 1 });
    }
    addSideDoor(f, b, sCab - cl * 0.42, deckY, side, cw / 2, 0.85, 1.85, 'blue', 'frame');
    addLifebuoy(f, b, sCab + cl * 0.36, deckY + 1.35, side, cw / 2);
  }
  const roofFn = buildCamberedCabinRoof(f, b, sCab, deckY + spec.cabinHeight, cw, cl, 0.18, 'blue', 'white', 'white', 0.22, 0.26);
  const roofY = roofFn(0);

  // Aft rounded marine bridge & wheelhouse over studio deck
  buildWheelhouse(f, b, sCab + cl * 0.26, roofY - 0.05, cw * 0.74, 4.4, 2.2, 'white', 'white', 'blue');
  // Exhaust stack behind bridge
  const [fx, fz] = f.at(sCab + cl * 0.41, 0);
  b.add(new T.CylinderGeometry(0.45, 0.52, 2.6, 16), 'red', fx, roofY + 1.3, fz, f.ang);
  b.add(new T.CylinderGeometry(0.47, 0.45, 0.45, 16), 'blue', fx, roofY + 2.75, fz, f.ang);

  // Twin Open Steel Lattice Pirate-Radio Broadcast Masts + Spreader Cross-arms & Aerial Dipole Stays!
  const m1S = -f.L * 0.16;
  const m1Y = hull.deckAt(m1S, 0);
  const m2S = sCab + cl * 0.02;
  const m2Y = roofY - 0.04;
  buildSteelLatticeTower(f, b, m1S, m1Y, 0, 1.45, 0.38, 14.5, 9, 'white', 0.055);
  buildSteelLatticeTower(f, b, m2S, m2Y, 0, 1.35, 0.36, 12.5, 8, 'white', 0.055);

  // Spreader yardarms + multi-wire AM broadcast T-antenna between the two lattice towers!
  const top1Y = m1Y + 14.2;
  const top2Y = m2Y + 12.2;
  place(m1S, top1Y, 0, 3.6, 0.10, 0.10, 'white');
  place(m2S, top2Y, 0, 3.6, 0.10, 0.10, 'white');
  for (const dt of [-1.5, 0, 1.5]) {
    addRiggingStay(f, b, [m1S, top1Y + 0.05, dt], [m2S, top2Y + 0.05, dt], 0.022, 'slate');
  }
  // Guy stays to bow and stern
  addRiggingStay(f, b, [-f.L * 0.44, focsleY + 0.3, 0], [m1S, top1Y, 0], 0.025, 'slate');
  addRiggingStay(f, b, [f.L * 0.43, hull.deckAt(f.L * 0.43, 0) + 0.3, 0], [m2S, top2Y, 0], 0.025, 'slate');
}

/** 4. Lightship Amsterdam LV12: Trinity House red lightvessel with central open lattice tower, gallery & Fresnel lantern */
function buildLightshipLV12(f: BoatFrame, spec: IconicHouseboatSpec, b: BuildingTools): void {
  const hull = buildLoftedShipHull(f, b, {
    hullHeight: spec.hullHeight,
    hullColour: 'red',
    stripeColour: 'white',
    bootColour: 'dark',
    deckColour: 'slate',
    capRailColour: 'white',
    bowSheer: 1.4,
    sternSheer: 0.55,
    bowRake: 1.6,
    bulwarkHeight: 0.52,
    stations: 88,
  });

  const place = (s: number, y: number, t: number, wT: number, hY: number, dS: number, c: Colour) => {
    const [x, z] = f.at(s, t);
    b.box(x, y, z, wT, hY, dS, c, f.ang);
  };

  // Heavy mooring bow windlass & anchors (lightships rode out gales at anchor!)
  const bowY = hull.deckAt(-f.L * 0.38, 0);
  addBowWindlassAndAnchors(f, b, -f.L * 0.38, bowY, -f.L * 0.43, 1.55, hull.halfWidthAt(-f.L * 0.43), hull);
  for (const side of [-1, 1] as const) {
    addTwinBollard(f, b, -f.L * 0.32, hull.deckAt(-f.L * 0.32, side * 2.1), side * 2.1);
    addTwinBollard(f, b, f.L * 0.40, hull.deckAt(f.L * 0.40, side * 2.1), side * 2.1);
    for (let i = 0; i < 7; i++) {
      const s = -f.L * 0.18 + (f.L * 0.36 * i) / 6;
      const hs = hull.hullSurfaceAt(s, 0.60, side);
      addPorthole(f, b, s, hs.y, side, Math.abs(hs.t) - 0.02, 0.21, 'bronze', 16, hs.yaw);
    }
  }

  // White steel deckhouse superstructure fore & aft of the central light tower
  const deckY = spec.hullHeight + 0.05;
  const cw = f.W * 0.68;
  const cl = f.L * 0.56;
  const sCab = 1.6;
  place(sCab, deckY, 0, cw, spec.cabinHeight, cl, 'white');
  for (const side of [-1, 1] as const) {
    for (let i = 0; i < 7; i++) {
      const s = sCab - (cl - 2.6) / 2 + ((cl - 2.6) * i) / 6;
      addPorthole(f, b, s, deckY + 1.25, side, cw / 2, 0.28, 'bronze');
    }
    addSideDoor(f, b, sCab - cl * 0.38, deckY, side, cw / 2, 0.85, 1.85, 'red', 'frame');
    addLifebuoy(f, b, sCab + cl * 0.38, deckY + 1.3, side, cw / 2);
  }
  const roofFn = buildCamberedCabinRoof(f, b, sCab, deckY + spec.cabinHeight, cw, cl, 0.16, 'slate', 'white', 'white', 0.20, 0.24);
  const roofY = roofFn(0);

  // Forward deckhouse bridge / look-out cabin
  buildWheelhouse(f, b, sCab - cl * 0.30, roofY - 0.04, cw * 0.68, 3.4, 2.05, 'white', 'white', 'slate');

  // Aft elevated circular helideck / sun lounge platform on steel struts!
  const heliS = sCab + cl * 0.36;
  const heliY = roofY + 1.15;
  const heliR = cw * 0.56;
  const [hx, hz] = f.at(heliS, 0);
  b.add(new T.CylinderGeometry(heliR, heliR, 0.16, 24), 'slate', hx, heliY, hz, f.ang);
  b.add(new T.TorusGeometry(heliR - 0.18, 0.05, 6, 24).rotateX(Math.PI / 2), 'gold', hx, heliY + 0.09, hz, f.ang);
  for (const ks of [-1, 1] as const) {
    for (const kt of [-1, 1] as const) {
      addRiggingStay(f, b, [heliS + ks * heliR * 0.55, roofY - 0.05, kt * heliR * 0.55], [heliS + ks * heliR * 0.72, heliY - 0.05, kt * heliR * 0.72], 0.08, 'red');
    }
  }
  // Circular railing posts around helideck
  for (let i = 0; i < 16; i++) {
    const a0 = (Math.PI * 2 * i) / 16;
    const a1 = (Math.PI * 2 * (i + 1)) / 16;
    addRiggingStay(f, b, [heliS + (heliR - 0.08) * Math.cos(a0), heliY + 0.08, (heliR - 0.08) * Math.sin(a0)], [heliS + (heliR - 0.08) * Math.cos(a0), heliY + 0.92, (heliR - 0.08) * Math.sin(a0)], 0.03, 'white');
    addRiggingStay(f, b, [heliS + (heliR - 0.08) * Math.cos(a0), heliY + 0.92, (heliR - 0.08) * Math.sin(a0)], [heliS + (heliR - 0.08) * Math.cos(a1), heliY + 0.92, (heliR - 0.08) * Math.sin(a1)], 0.032, 'white');
  }

  // Central Red Open 4-Leg Tubular Steel Lattice Light Tower + Circular White Gallery + Glazed Fresnel Lantern!
  const towS = -0.4;
  const towH = 5.6;
  buildSteelLatticeTower(f, b, towS, roofY - 0.05, 0, 2.35, 1.45, towH, 5, 'red', 0.11);
  // Central access ladder tube inside lattice tower
  const [tx, tz] = f.at(towS, 0);
  b.add(new T.CylinderGeometry(0.32, 0.36, towH, 12), 'red', tx, roofY + towH / 2 - 0.05, tz, f.ang);
  // Circular white lantern service gallery platform + circular railing
  const galY = roofY + towH - 0.05;
  const galR = 1.45;
  b.add(new T.CylinderGeometry(galR, galR * 0.92, 0.24, 24), 'white', tx, galY + 0.12, tz, f.ang);
  for (let i = 0; i < 14; i++) {
    const a0 = (Math.PI * 2 * i) / 14;
    const a1 = (Math.PI * 2 * (i + 1)) / 14;
    addRiggingStay(f, b, [towS + (galR - 0.08) * Math.cos(a0), galY + 0.24, (galR - 0.08) * Math.sin(a0)], [towS + (galR - 0.08) * Math.cos(a0), galY + 1.05, (galR - 0.08) * Math.sin(a0)], 0.03, 'white');
    addRiggingStay(f, b, [towS + (galR - 0.08) * Math.cos(a0), galY + 1.05, (galR - 0.08) * Math.sin(a0)], [towS + (galR - 0.08) * Math.cos(a1), galY + 1.05, (galR - 0.08) * Math.sin(a1)], 0.032, 'white');
  }
  // Cylindrical Fresnel lantern house (`canopyGlass` drum + red mullions + golden optic beacon + conical red dome!)
  const lanY = galY + 0.24;
  b.add(new T.CylinderGeometry(0.92, 0.92, 0.36, 20), 'red', tx, lanY + 0.18, tz, f.ang);
  b.add(new T.CylinderGeometry(0.88, 0.88, 1.35, 20), 'canopyGlass', tx, lanY + 1.02, tz, f.ang);
  // Inner Fresnel golden beacon lens
  b.add(new T.CylinderGeometry(0.42, 0.42, 0.78, 16), 'gold', tx, lanY + 1.02, tz, f.ang);
  // Diagonal astragal mullions around lantern glass
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI * 2 * i) / 8;
    addRiggingStay(f, b, [towS + 0.90 * Math.cos(a), lanY + 0.36, 0.90 * Math.sin(a)], [towS + 0.90 * Math.cos(a + 0.32), lanY + 1.70, 0.90 * Math.sin(a + 0.32)], 0.025, 'white');
  }
  // Conical red cupola roof + weathervane ball
  b.add(new T.CylinderGeometry(0.08, 1.08, 0.82, 20), 'red', tx, lanY + 2.10, tz, f.ang);
  b.add(new T.IcosahedronGeometry(0.14, 1), 'gold', tx, lanY + 2.58, tz, f.ang);
}

/** 5. Svalbard (Expedition Schooner): clipper-bowed two-masted schooner with teak trunk cabins, bowsprit, booms, gaffs & shrouds */
function buildSvalbardSchooner(f: BoatFrame, spec: IconicHouseboatSpec, b: BuildingTools): void {
  const hull = buildLoftedShipHull(f, b, {
    hullHeight: spec.hullHeight,
    hullColour: 'dark',
    stripeColour: 'white',
    bootColour: 'red',
    deckColour: 'ochre',
    capRailColour: 'ochre',
    bowSheer: 0.95,
    sternSheer: 0.45,
    bowRake: 1.35,
    bulwarkHeight: 0.42,
    stations: 88,
  });

  // Hull brass portholes along parallel midbody (sized cleanly within strake band)
  for (const side of [-1, 1] as const) {
    for (let i = 0; i < 6; i++) {
      const s = -f.L * 0.16 + (f.L * 0.32 * i) / 5;
      const hs = hull.hullSurfaceAt(s, 0.62, side);
      addPorthole(f, b, s, hs.y, side, Math.abs(hs.t) - 0.005, 0.13, 'bronze', 14, hs.yaw);
    }
    addTwinBollard(f, b, -f.L * 0.37, hull.deckAt(-f.L * 0.37, side * 1.4), side * 1.4);
    addTwinBollard(f, b, f.L * 0.40, hull.deckAt(f.L * 0.40, side * 1.4), side * 1.4);
  }
  addBowWindlassAndAnchors(f, b, -f.L * 0.39, hull.deckAt(-f.L * 0.39, 0), -f.L * 0.44, 1.15, hull.halfWidthAt(-f.L * 0.44), hull);

  // Varnished-teak forward & main trunk cabins with cambered slate roofs & brass portholes
  const deckY = spec.hullHeight + 0.04;
  const cw = f.W * 0.58;
  const cabL = f.L * 0.42;
  const sCab = -0.8;
  const [cx, cz] = f.at(sCab, 0);
  b.box(cx, deckY, cz, cw, spec.cabinHeight, cabL, 'ochre', f.ang);
  for (const side of [-1, 1] as const) {
    for (let i = 0; i < 5; i++) {
      const s = sCab - (cabL - 1.8) / 2 + ((cabL - 1.8) * i) / 4;
      addPorthole(f, b, s, deckY + 0.78, side, cw / 2, 0.19, 'bronze');
    }
    addLifebuoy(f, b, sCab + cabL * 0.38, deckY + 0.78, side, cw / 2);
  }
  const roofFn = buildCamberedCabinRoof(f, b, sCab, deckY + spec.cabinHeight, cw, cabL, 0.18, 'slate', 'ochre', 'frame', 0.14, 0.18);
  addDutchSkylight(f, b, sCab - cabL * 0.22, roofFn(0) - 0.03, 0, 1.05, 1.4, 'ochre');
  addDutchSkylight(f, b, sCab + cabL * 0.20, roofFn(0) - 0.03, 0, 1.05, 1.4, 'ochre');

  // Aft expedition deckhouse / pilothouse (cleanly clear of main cabin roof overhang)
  buildWheelhouse(f, b, sCab + cabL / 2 + 2.2, deckY, cw * 0.84, 3.4, 2.15, 'ochre', 'stone', 'slate');

  // Tapered wooden bowsprit + bobstay chain to stem!
  const bowTipS = -f.L / 2;
  const bowDeckY = hull.deckAt(bowTipS + 0.4, 0);
  addRiggingStay(f, b, [bowTipS + 1.6, bowDeckY + 0.18, 0], [bowTipS - 3.8, bowDeckY + 0.95, 0], 0.11, 'ochre');
  addRiggingStay(f, b, [bowTipS + 0.15, 0.55, 0], [bowTipS - 3.6, bowDeckY + 0.92, 0], 0.025, 'slate');

  // Twin Schooner Masts (Foremast & Taller Mainmast) with Crosstrees, Booms, Gaffs, Shrouds & Stays!
  const masts: [number, number, number][] = [
    [-f.L * 0.21, 15.2, 5.4], // [s, mastHeight, boomLen]
    [f.L * 0.07, 16.8, 6.8],
  ];
  for (const [ms, mh, boomL] of masts) {
    const my = hull.deckAt(ms, 0);
    const [mx, mz] = f.at(ms, 0);
    // Lower mast + topmast step
    b.add(new T.CylinderGeometry(0.11, 0.18, mh * 0.68, 12), 'ochre', mx, my + mh * 0.34, mz, f.ang);
    b.add(new T.CylinderGeometry(0.065, 0.105, mh * 0.36, 10), 'white', mx, my + mh * 0.82, mz, f.ang);
    // Crosstree spreaders
    b.box(mx, my + mh * 0.65, mz, 2.8, 0.09, 0.11, 'ochre', f.ang);
    // Horizontal boom + angled gaff spar with furled canvas sail cover (`white`)
    addRiggingStay(f, b, [ms + 0.15, my + 1.95, 0], [ms + boomL, my + 2.15, 0], 0.085, 'ochre');
    addRiggingStay(f, b, [ms + 0.15, my + 2.22, 0], [ms + boomL * 0.94, my + 2.40, 0], 0.16, 'white'); // furled sail bundle!
    addRiggingStay(f, b, [ms + 0.15, my + mh * 0.56, 0], [ms + boomL * 0.78, my + mh * 0.72, 0], 0.065, 'ochre');

    // Standing shrouds from chainplates on port & starboard bulwarks up to mast hounds!
    for (const side of [-1, 1] as const) {
      for (const ds of [-0.55, 0, 0.55]) {
        const hw = Math.max(0.4, hull.sideHalfWidthAt(ms + ds, side) - 0.06);
        addRiggingStay(f, b, [ms + ds, hull.sheerAt(ms + ds) + 0.42, side * hw], [ms, my + mh * 0.65, side * 0.12], 0.022, 'slate');
      }
      addRiggingStay(f, b, [ms, my + mh * 0.65, side * 1.35], [ms, my + mh * 0.96, 0], 0.018, 'slate');
    }
  }
  // Forestays to bowsprit, triatic stay between mastheads, and backstay to stern
  const m0y = hull.deckAt(masts[0][0], 0), m1y = hull.deckAt(masts[1][0], 0);
  addRiggingStay(f, b, [bowTipS - 3.6, bowDeckY + 0.94, 0], [masts[0][0], m0y + masts[0][1] * 0.95, 0], 0.024, 'slate');
  addRiggingStay(f, b, [bowTipS - 1.2, bowDeckY + 0.45, 0], [masts[0][0], m0y + masts[0][1] * 0.66, 0], 0.024, 'slate');
  addRiggingStay(f, b, [masts[0][0], m0y + masts[0][1] * 0.96, 0], [masts[1][0], m1y + masts[1][1] * 0.96, 0], 0.022, 'slate');
  addRiggingStay(f, b, [f.L * 0.45, hull.deckAt(f.L * 0.45, 0) + 0.4, 0], [masts[1][0], m1y + masts[1][1] * 0.95, 0], 0.024, 'slate');
}

/** 6. Mondrian Houseboat (Bilderdijkgracht): lofted 23-vertex steel hullbox + 4-wall De Stijl primary-colour grid architecture */
function buildMondrianHouseboat(f: BoatFrame, spec: IconicHouseboatSpec, b: BuildingTools): void {
  const hull = buildLoftedShipHull(f, b, {
    hullHeight: spec.hullHeight,
    hullColour: 'dark',
    stripeColour: 'white',
    deckColour: 'slate',
    capRailColour: 'white',
    bowSheer: 0.36,
    sternSheer: 0.22,
    bulwarkHeight: 0.28,
    stations: 76,
  });

  const place = (s: number, y: number, t: number, wT: number, hY: number, dS: number, c: Colour) => {
    const [x, z] = f.at(s, t);
    b.box(x, y, z, wT, hY, dS, c, f.ang);
  };

  const deckY = spec.hullHeight + 0.04;
  const cw = f.W * spec.cabinWidthShare;
  const mondrianRoofW = 0.12;
  const mondrianRoofL = 0.16;
  // Same fit as the shared builder: include the cambered roof overhang + drip rail (+5.5 cm) so neither cabin nor roof
  // overhangs the narrowing traced hull (David, 2026-12-17 & 2026-12-21).
  const { cl, cabinShift: sCab } = fitCabinInsideHull(hull.halfWidthAt, cw, f.L * spec.cabinLengthShare, 0.3, -Infinity, {
    overhangW: mondrianRoofW + 0.055,
    overhangL: mondrianRoofL,
  });
  const ch = spec.cabinHeight;

  // Base off-white architectural cabin volume (`stone` avoids opening-material classification when cabin diag <= 12 m)
  place(sCab, deckY, 0, cw, ch, cl, 'stone');

  // Authentic De Stijl / Mondrian grid composition on both long facades:
  // Vertical black mullions at asymmetric golden-ratio intervals + horizontal transoms,
  // with crisp primary colour infill blocks (proud 4.5 cm) and framed windows (proud 6.5..11 cm) inside dedicated grid cells!
  const vCols = [-0.5, -0.34, -0.14, 0.08, 0.24, 0.38, 0.5]; // 6 columns across cabin length
  const hRows = [0.0, 0.34, 0.72, 1.0]; // 3 rows across cabin height

  // Colour map for (colIdx, rowIdx), with 'glass' marking full framed window cells and 'door' at entrance
  const gridPlan: (Colour | 'win' | 'door')[][] = [
    // row 0 (bottom), row 1 (middle), row 2 (top)
    ['red', 'red', 'white'],       // col 0
    ['white', 'win', 'gold'],      // col 1
    ['gold', 'win', 'white'],      // col 2
    ['door', 'door', 'blue'],      // col 3
    ['white', 'win', 'red'],       // col 4
    ['blue', 'white', 'gold'],     // col 5
  ];

  for (const side of [-1, 1] as const) {
    // Black Mondrian grid lines (proud 5.5 cm, 7 cm wide)
    const barT = side * (cw / 2 + 0.025);
    for (const vf of vCols) {
      place(sCab + vf * (cl - 0.14), deckY, barT, 0.07, ch, 0.075, 'dark');
    }
    for (const hf of hRows) {
      place(sCab, deckY + hf * (ch - 0.08), barT, 0.07, 0.075, cl - 0.06, 'dark');
    }

    // Populate each cell cleanly inside the black grid bars!
    for (let cIdx = 0; cIdx < 6; cIdx++) {
      const s0 = sCab + vCols[cIdx] * (cl - 0.14) + 0.045;
      const s1 = sCab + vCols[cIdx + 1] * (cl - 0.14) - 0.045;
      const cellLen = s1 - s0;
      const cellS = (s0 + s1) / 2;

      if (gridPlan[cIdx][0] === 'door' && side === 1) {
        addSideDoor(f, b, cellS, deckY + 0.06, side, cw / 2, Math.min(0.95, cellLen - 0.08), (hRows[2] - 0.04) * ch, 'red', 'dark');
        // Row 2 blue panel above door
        const y20 = deckY + hRows[2] * (ch - 0.08) + 0.045;
        const y21 = deckY + hRows[3] * (ch - 0.08) - 0.02;
        place(cellS, y20, side * (cw / 2 + 0.02), 0.05, y21 - y20, cellLen, 'blue');
        continue;
      }

      for (let rIdx = 0; rIdx < 3; rIdx++) {
        let kind = gridPlan[cIdx][rIdx];
        if (kind === 'door') kind = rIdx === 1 ? 'win' : 'white'; // water side gets a window instead of quay door
        const y0 = deckY + hRows[rIdx] * (ch - 0.08) + 0.045;
        const y1 = deckY + hRows[rIdx + 1] * (ch - 0.08) - 0.035;
        const cellH = y1 - y0;
        if (cellH < 0.16 || cellLen < 0.2) continue;

        if (kind === 'win') {
          addSideWindow(f, b, cellS, y0 + 0.03, side, cw / 2, cellLen - 0.06, cellH - 0.06, {
            frameColour: 'frame',
            mullions: cellLen > 1.3 ? 1 : 0,
          });
        } else if (kind !== 'white') {
          // Crisp De Stijl primary colour panel (proud 4.5 cm, clear of wall & grid bars)
          place(cellS, y0, side * (cw / 2 + 0.022), 0.045, cellH, cellLen, kind);
        }
      }
    }
  }

  // Bow & Stern end bulkhead Mondrian panels + windows
  for (const end of [-1, 1] as const) {
    const sEnd = sCab + end * (cl / 2);
    const bS = sEnd + end * 0.025;
    for (const tf of [-0.48, -0.15, 0.22, 0.48]) {
      place(bS, deckY, tf * cw, 0.075, ch, 0.07, 'dark');
    }
    for (const hf of [0, 0.38, 0.75, 1]) {
      place(bS, deckY + hf * (ch - 0.08), 0, cw - 0.06, 0.075, 0.07, 'dark');
    }
    place(sEnd + end * 0.022, deckY + 0.06, -0.315 * cw, 0.26 * cw, 0.30 * ch, 0.045, end < 0 ? 'blue' : 'red');
    place(sEnd + end * 0.022, deckY + 0.78 * ch, 0.35 * cw, 0.20 * cw, 0.16 * ch, 0.045, 'gold');
    addEndWindow(f, b, sEnd, end, deckY + 0.44 * ch, 0.035 * cw, 0.30 * cw, 0.28 * ch, { frameColour: 'frame', mullions: 0 });
  }

  const roofFn = buildCamberedCabinRoof(f, b, sCab, deckY + ch, cw, cl, 0.16, 'slate', 'stone', 'dark', mondrianRoofW, mondrianRoofL);
  addDutchSkylight(f, b, sCab - cl * 0.22, roofFn(0) - 0.03, 0, 1.0, 1.35, 'dark');
  addDutchSkylight(f, b, sCab + cl * 0.22, roofFn(0) - 0.03, 0, 1.0, 1.35, 'dark');

  // Fore and aft cockpit planters & bollards (clamped cleanly inside the curved gunwale)
  const foreP = planterPlacementInsideHull(hull.sideHalfWidthAt, -f.L * 0.41, -0.5, 0.9, {
    sMin: -f.L * 0.46,
    sMax: sCab - cl / 2 - mondrianRoofL - 0.15,
    direction: 1,
  });
  if (foreP) addDeckPlanter(f, b, foreP.s, hull.deckAt(foreP.s, foreP.t), foreP.t, 0.9, 'dark', 'red');
  const aftP = planterPlacementInsideHull(hull.sideHalfWidthAt, f.L * 0.42, 0.4, 0.95, {
    sMin: sCab + cl / 2 + mondrianRoofL + 0.15,
    sMax: f.L * 0.46,
    direction: -1,
  });
  if (aftP) addDeckPlanter(f, b, aftP.s, hull.deckAt(aftP.s, aftP.t), aftP.t, 0.95, 'dark', 'gold');
  addTwinBollard(f, b, -f.L * 0.44, hull.deckAt(-f.L * 0.44, 0), 0);
}

/** 7. Nessy, The Boat (Amstelveld, Tijmen Ploeg Architecten): one sculpted Corten shell, see nessy-builder.ts for what was read from the panoramas. */
function buildNessyPeanutCorten(f: BoatFrame, _spec: IconicHouseboatSpec, b: BuildingTools): void {
  buildNessy(f, b);
}

/** 8. Waternet Floating Office (Buiksloterham, Attika Architekten): Corten lower storey + sculpted golden reed-thatched upper volume with protruding box-dormers */
function buildWaternetOffice(f: BoatFrame, spec: IconicHouseboatSpec, b: BuildingTools): void {
  const { deckY } = buildPontoonArkBase(f, b, {
    hullHeight: spec.hullHeight,
    hullColour: 'concrete',
    deckColour: 'ochre',
  });

  const place = (s: number, y: number, t: number, wT: number, hY: number, dS: number, c: Colour) => {
    const [x, z] = f.at(s, t);
    b.box(x, y, z, wT, hY, dS, c, f.ang);
  };

  const cw = f.W * 0.84;
  const cl = f.L * 0.84;
  const h1 = 2.45;
  const h2 = 2.75;

  // Lower storey: Pre-rusted Corten steel vertical cassette cladding (`copper`)
  place(0, deckY, 0, cw, h1, cl, 'copper');
  const nPanels = Math.floor(cl / 1.15);
  for (const side of [-1, 1] as const) {
    for (let i = 1; i < nPanels; i++) {
      const s = -cl / 2 + (cl * i) / nPanels;
      place(s, deckY + 0.05, side * (cw / 2 + 0.025), 0.05, h1 - 0.10, 0.05, 'brick');
    }
    for (let i = 0; i < 6; i++) {
      const s = -cl * 0.38 + (cl * 0.76 * i) / 5;
      if (side === 1 && i === 4) {
        addSideDoor(f, b, s, deckY, side, cw / 2, 1.05, 2.08, 'dark', 'slate');
      } else {
        addSideWindow(f, b, s, deckY + 0.45, side, cw / 2, 1.45, 1.55, { frameColour: 'dark', mullions: 1 });
      }
    }
  }

  // Upper storey: Cantilevered warm golden Dutch Reed Thatch (`ochre`) with chamfered/rounded thatch eaves & protruding dark metal box-window frames!
  const y2 = deckY + h1;
  const tw = cw + 0.34;
  const tl = cl + 0.36;
  place(0, y2, 0, tw, h2, tl, 'ochre');
  // Textured horizontal thatch course ridges + sloped thatch crown parapet
  for (const yf of [0.22, 0.48, 0.74]) {
    place(0, y2 + h2 * yf, 0, tw + 0.06, 0.08, tl + 0.06, 'ochre');
  }
  place(0, y2 + h2, 0, tw - 0.24, 0.22, tl - 0.24, 'ochre');
  place(0, y2 + h2 + 0.20, 0, tw - 0.45, 0.12, tl - 0.45, 'slate');

  // Deeply projecting dark-steel architectural box-window frames punching cleanly through the thick reed thatch!
  for (const side of [-1, 1] as const) {
    for (const s of [-tl * 0.33, -tl * 0.10, tl * 0.14, tl * 0.35]) {
      const boxW = 2.05;
      const boxH = 1.55;
      const tOut = side * (tw / 2 + 0.11);
      // Dark steel box surround projecting 22 cm out from thatch
      place(s, y2 + 0.62, tOut, 0.24, 0.08, boxW, 'dark');
      place(s, y2 + 0.62 + boxH - 0.08, tOut, 0.24, 0.08, boxW, 'dark');
      place(s - boxW / 2 + 0.04, y2 + 0.70, tOut, 0.24, boxH - 0.16, 0.08, 'dark');
      place(s + boxW / 2 - 0.04, y2 + 0.70, tOut, 0.24, boxH - 0.16, 0.08, 'dark');
      addSideWindow(f, b, s, y2 + 0.70, side, tw / 2, boxW - 0.18, boxH - 0.16, { frameColour: 'dark', mullions: 1 });
    }
  }
  for (const end of [-1, 1] as const) {
    addEndWindow(f, b, end * (tl / 2), end, y2 + 0.72, 0, tw * 0.56, 1.45, { frameColour: 'dark', mullions: 1 });
    addEndWindow(f, b, end * (cl / 2), end, deckY + 0.45, 0, cw * 0.54, 1.55, { frameColour: 'dark', mullions: 1 });
  }

  // Perimeter deck railings & solar array on flat slate roof well
  for (const side of [-1, 1] as const) {
    addRailingRun(f, b, -f.L / 2 + 0.25, side * (f.W / 2 - 0.10), f.L / 2 - 0.25, side * (f.W / 2 - 0.10), () => deckY, 0.90, 'slate', 'stone');
  }
  addSolarArray(f, b, 0, y2 + h2 + 0.32, 0, 7, 2, 1.0, 1.65, 0.18);
  addDeckPlanter(f, b, -f.L * 0.44, deckY, 0, 0.95, 'slate', 'gold');
  addDeckPlanter(f, b, f.L * 0.44, deckY, 0, 0.95, 'slate', 'red');
}

/** 9. De Bonte Zwaan (Haparandadam): 47.6 x 19.8 m two-storey floating creative studio hall with north-light sawtooth monitors & gallery deck */
function buildBonteZwaan(f: BoatFrame, spec: IconicHouseboatSpec, b: BuildingTools): void {
  const { deckY } = buildPontoonArkBase(f, b, {
    hullHeight: spec.hullHeight,
    hullColour: 'concrete',
    deckColour: 'slate',
  });

  const place = (s: number, y: number, t: number, wT: number, hY: number, dS: number, c: Colour) => {
    const [x, z] = f.at(s, t);
    b.box(x, y, z, wT, hY, dS, c, f.ang);
  };

  const cw = f.W * 0.84;
  const cl = f.L * 0.86;
  const h1 = 2.95;
  const h2 = 2.95;
  const totalH = h1 + h2;
  const galW = cw + 1.45;
  const galL = cl + 1.45;
  const galY = deckY + h1;

  // Separate lower and upper storey wall volumes around the cantilevered gallery deck slab so no window or pilaster crosses a slab!
  place(0, deckY, 0, cw, h1 - 0.16, cl, 'white');
  place(0, galY - 0.16, 0, galW, 0.16, galL, 'slate');
  place(0, galY, 0, cw, h2, cl, 'white');

  for (const side of [-1, 1] as const) {
    addRailingRun(f, b, -galL / 2 + 0.12, side * (galW / 2 - 0.08), galL / 2 - 0.12, side * (galW / 2 - 0.08), () => galY, 0.96, 'slate', 'stone');
    addRailingRun(f, b, -f.L / 2 + 0.22, side * (f.W / 2 - 0.12), f.L / 2 - 0.22, side * (f.W / 2 - 0.12), () => deckY, 0.92, 'slate', 'stone');
  }
  for (const end of [-1, 1] as const) {
    addRailingRun(f, b, end * (galL / 2 - 0.12), -(galW / 2 - 0.08), end * (galL / 2 - 0.12), galW / 2 - 0.08, () => galY, 0.96, 'slate', 'stone');
  }

  // Rhythmic industrial vertical steel pilasters + 10 studio bays per storey on both long facades (cleanly within each storey height!)
  const nBays = 10;
  for (const side of [-1, 1] as const) {
    for (let i = 0; i <= nBays; i++) {
      const s = -cl * 0.45 + (cl * 0.90 * i) / nBays;
      place(s, deckY, side * (cw / 2 + 0.06), 0.14, h1 - 0.18, 0.16, 'slate');
      place(s, galY + 0.02, side * (cw / 2 + 0.06), 0.14, h2 - 0.04, 0.16, 'slate');
    }
    for (let i = 0; i < nBays; i++) {
      const s = -cl * 0.45 + (cl * 0.90 * (i + 0.5)) / nBays;
      const bw = (cl * 0.90) / nBays - 0.50;
      if (i === 2 || i === 7) {
        addSideDoor(f, b, s, deckY, side, cw / 2, 1.30, 2.15, 'slate', 'stone');
      } else {
        addSideWindow(f, b, s, deckY + 0.42, side, cw / 2, bw, 1.88, { frameColour: 'slate', mullions: 2, transomFrac: 0.68 });
      }
      addSideWindow(f, b, s, galY + 0.42, side, cw / 2, bw, 1.92, { frameColour: 'slate', mullions: 2, transomFrac: 0.68 });
    }
  }
  // End facade studio glazing (4 wide bays across the 16.6 m width, safely clear of slabs)
  for (const end of [-1, 1] as const) {
    for (let k = 0; k < 4; k++) {
      const t = -cw * 0.35 + (cw * 0.70 * k) / 3;
      addEndWindow(f, b, end * (cl / 2), end, deckY + 0.44, t, cw * 0.17, 1.85, { frameColour: 'slate', mullions: 1 });
      addEndWindow(f, b, end * (cl / 2), end, galY + 0.44, t, cw * 0.17, 1.90, { frameColour: 'slate', mullions: 1 });
    }
  }

  // Overhanging flat roof cornice + 4 architectural north-light studio skylight monitors + solar PV rows!
  const roofY = deckY + totalH;
  place(0, roofY, 0, cw + 0.7, 0.24, cl + 0.7, 'slate');
  for (const ks of [-0.30, -0.10, 0.10, 0.30]) {
    const ms = ks * cl;
    place(ms, roofY + 0.24, 0, cw * 0.68, 0.72, 2.6, 'white');
    const [gx, gz] = f.at(ms - 1.25, 0);
    const glassG = new T.BoxGeometry(cw * 0.64, 0.68, 0.08);
    glassG.rotateX(0.24);
    b.add(glassG, 'canopyGlass', gx, roofY + 0.62, gz, f.ang);
    place(ms, roofY + 0.94, 0, cw * 0.72, 0.10, 2.85, 'slate');
  }
  addSolarArray(f, b, -cl * 0.42, roofY + 0.24, 0, 2, 7, 1.0, 1.65, 0.16);
  addSolarArray(f, b, cl * 0.42, roofY + 0.24, 0, 2, 7, 1.0, 1.65, 0.16);
}

// ============================================================================
// Main Dispatcher for All 22 Iconic Houseboats
// ============================================================================

/** Clearance from the hull's outline to a cabin side: the 12 cm bulwark inset plus the ~6 cm corner pilasters standing proud of the cabin. */
const CABIN_HULL_CLEARANCE = 0.18;

/** Clearance from the hull's outer outline to the outermost roof fascia / drip rail / gutter edge. */
const ROOF_HULL_CLEARANCE = 0.06;

/** Outer horizontal radius (pot + foliage blobs) of `addDeckPlanter` at scale = 1. */
const PLANTER_OUTER_RADIUS = 0.40;

/** Clearance from hull outline to planter outer edge: 16 cm cap rail inner lip + 2 cm breathing room. */
const PLANTER_GUNWALE_MARGIN = 0.18;

export interface CabinRoofOverhang {
  /** Extra half-width of roof/eaves/drip-rail/gutter beyond `cw / 2` on each side (m). */
  overhangW?: number;
  /** Extra longitudinal overhang of roof/bargeboards beyond `cl / 2` at each end (m). */
  overhangL?: number;
}

/**
 * Roof eaves dimensions for the shared builder, plus the total outer extent (including drip-edge rail or gutter)
 * that must stay inside the hull outline on curved-bow (`traced`) boats.
 */
export function sharedRoofOverhang(
  roofStyle: IconicHouseboatSpec['roofStyle'],
  hullShape: IconicHouseboatSpec['hullShape'],
): { geomW: number; geomL: number; outerW: number; outerL: number } {
  const traced = hullShape === 'traced';
  if (roofStyle === 'gable') {
    const geomW = traced ? 0.16 : 0.26;
    const geomL = traced ? 0.20 : 0.30;
    // Side gutters sit at hwOut + 0.05 (width 0.11 -> +0.105); rake bargeboards at hlOut + 0.035 (thick 0.065 -> +0.07)
    return { geomW, geomL, outerW: geomW + 0.105, outerL: geomL + 0.07 };
  }
  if (roofStyle === 'hatch') {
    const geomW = 0.14;
    const geomL = 0.18;
    // Drip-edge eaves rail sits at hwOut + 0.025 (width 0.06 -> +0.055)
    return { geomW, geomL, outerW: geomW + 0.055, outerL: geomL };
  }
  if (roofStyle === 'camber') {
    const geomW = traced ? 0.14 : 0.28;
    const geomL = traced ? 0.18 : 0.32;
    return { geomW, geomL, outerW: geomW + 0.055, outerL: geomL };
  }
  if (roofStyle === 'terrace') {
    const geomW = traced ? 0.10 : 0.14;
    const geomL = traced ? 0.10 : 0.14;
    return { geomW, geomL, outerW: geomW, outerL: geomL };
  }
  // flat roof fascia overhang
  const geomW = traced ? 0.12 : 0.18;
  const geomL = traced ? 0.12 : 0.18;
  return { geomW, geomL, outerW: geomW, outerL: geomL };
}

/**
 * Shorten a straight-sided cabin (width `cw`, length `cl`, centred at `shift` along the boat) from whichever end until
 * both its full width (plus CABIN_HULL_CLEARANCE) AND its roof/eave overhang box (plus ROOF_HULL_CLEARANCE) stay inside
 * the traced hull half-width everywhere along them. Returns the input unchanged when it already fits (or when there is
 * no traced hull), so boats without an overhang are untouched. A trimmed bow end also stops at `fwdLimit` (aft of the
 * bow windlass).
 */
export function fitCabinInsideHull(
  halfWidthAt: ((s: number) => number) | null,
  cw: number,
  cl: number,
  shift: number,
  fwdLimit = -Infinity,
  roof: CabinRoofOverhang = {},
): { cl: number; cabinShift: number } {
  if (!halfWidthAt) return { cl, cabinShift: shift };
  const roofW = roof.overhangW ?? 0;
  const roofL = roof.overhangL ?? 0;
  const fitsCabin = (s: number) => halfWidthAt(s) - CABIN_HULL_CLEARANCE >= cw / 2;
  const fitsRoof = (s: number) => halfWidthAt(s) - ROOF_HULL_CLEARANCE >= cw / 2 + roofW;
  const step = 0.05;
  let fwd = shift - cl / 2;
  let aft = shift + cl / 2;
  // The corner pilasters stand 5.5 cm past the cabin ends, and the roof overhangs by roofL past each end.
  const allFit = () => {
    for (let k = 0; k <= 40; k++) {
      const sc = fwd - 0.08 + ((aft - fwd + 0.16) * k) / 40;
      if (!fitsCabin(sc)) return false;
      if (roofW > 0 || roofL > 0) {
        const sr = fwd - roofL + ((aft - fwd + 2 * roofL) * k) / 40;
        if (!fitsRoof(sr)) return false;
      }
    }
    return true;
  };
  if (allFit()) return { cl, cabinShift: shift };
  const minL = Math.max(4.0, cl * 0.45);
  while (aft - fwd > minL && !allFit()) {
    const fwdOk =
      fitsCabin(fwd - 0.08) &&
      fitsCabin(fwd + 0.5) &&
      fitsRoof(fwd - roofL) &&
      fitsRoof(fwd + 0.5);
    const aftOk =
      fitsCabin(aft + 0.08) &&
      fitsCabin(aft - 0.5) &&
      fitsRoof(aft + roofL) &&
      fitsRoof(aft - 0.5);
    if (!fwdOk) fwd += step;
    if (!aftOk) aft -= step;
    if (fwdOk && aftOk) break; // narrow waist mid-cabin: nothing an end trim can fix
  }
  if (fwd > shift - cl / 2) fwd = Math.max(fwd, fwdLimit);
  return { cl: aft - fwd, cabinShift: (fwd + aft) / 2 };
}

export interface PlanterPlacementOpts {
  /** Longitudinal bounds [sMin, sMax] for the planter's outer edge (inclusive of radius). */
  sMin: number;
  sMax: number;
  /** Direction (+1 aft, -1 fwd) to slide `s` toward wider deck if the initial station is too narrow or hits the windlass. */
  direction: -1 | 1;
  /** Optional bow windlass longitudinal centre (occupies [s - 0.35 .. s + 0.35], |t| <= 0.72). */
  windlassS?: number;
}

/**
 * Clamp or shift a deck planter `(s, desiredT)` on a traced hull so its pot and foliage (outer radius `0.40 * scale`)
 * stay cleanly inside `sideHalfWidthAt(s, side) - PLANTER_GUNWALE_MARGIN` and clear of the bow windlass and cabin.
 * Returns `null` when no safe position exists.
 */
export function planterPlacementInsideHull(
  sideHalfWidthAt: ((s: number, side: -1 | 1) => number) | null,
  startS: number,
  desiredT: number,
  scale: number,
  opts: PlanterPlacementOpts,
): { s: number; t: number } | null {
  if (!sideHalfWidthAt) return { s: startS, t: desiredT };
  const rad = PLANTER_OUTER_RADIUS * scale;
  const side: -1 | 1 = desiredT >= 0 ? 1 : -1;
  const sLow = opts.sMin + rad;
  const sHigh = opts.sMax - rad;
  if (sLow > sHigh) return null;

  const availAt = (s: number, sd: -1 | 1): number => {
    const lim = Math.min(
      sideHalfWidthAt(s - rad, sd),
      sideHalfWidthAt(s, sd),
      sideHalfWidthAt(s + rad, sd),
    );
    return lim - PLANTER_GUNWALE_MARGIN - rad;
  };

  const hitsWindlass = (s: number, t: number): boolean => {
    if (opts.windlassS === undefined) return false;
    return Math.abs(s - opts.windlassS) < 0.38 + rad && Math.abs(t) < 0.74 + rad;
  };

  const clampS = Math.min(sHigh, Math.max(sLow, startS));
  for (let step = 0; step <= 40; step++) {
    const s = clampS + opts.direction * step * 0.15;
    if (s < sLow - 1e-6 || s > sHigh + 1e-6) break;
    const availSide = availAt(s, side);
    const availOpp = availAt(s, -side as -1 | 1);
    if (availSide < 0 || availOpp < -rad) continue;
    // Clamp |t| to available deck half-width on its side; also ensure opposite edge of pot stays inside opposite gunwale.
    const maxT = availSide;
    const minT = Math.max(0, -availOpp);
    if (minT > maxT) continue;
    let absT = Math.min(maxT, Math.max(minT, Math.abs(desiredT)));
    let t = side * absT;
    if (hitsWindlass(s, t)) {
      // Try sliding outboard if there is room clear of the windlass
      const clearWindlassT = 0.74 + rad;
      if (clearWindlassT <= maxT) {
        absT = clearWindlassT;
        t = side * absT;
      } else {
        continue;
      }
    }
    return { s, t };
  }
  return null;
}

export function buildIconicHouseboat(id: string, _w: number, _d: number, b: BuildingTools): void {
  const spec = BY_ID.get(id);
  if (!spec) throw new Error(`Unknown iconic houseboat: ${id}`);
  const fp = footprints()[id];
  if (!fp) throw new Error(`Missing footprint for ${id}`);

  const f = fitBoatFrame(fp.ring);

  // Dispatch bespoke flagship vessels directly
  if (id === 'houseboat-botel') return buildBotelShip(f, spec, b);
  if (id === 'houseboat-kapitein-anna') return buildKapiteinAnna(f, spec, b);
  if (id === 'houseboat-veronica') return buildVeronicaShip(f, spec, b);
  if (id === 'houseboat-lightship') return buildLightshipLV12(f, spec, b);
  if (id === 'houseboat-svalbard') return buildSvalbardSchooner(f, spec, b);
  if (id === 'houseboat-mondrian-bilderdijk') return buildMondrianHouseboat(f, spec, b);
  if (id === 'houseboat-nessy') return buildNessyPeanutCorten(f, spec, b);
  if (id === 'houseboat-waternet-office') return buildWaternetOffice(f, spec, b);
  if (id === 'houseboat-bonte-zwaan') return buildBonteZwaan(f, spec, b);

  // High-craft shared architectural & maritime builder for arks, eco-villas, clubhouses & converted Dutch barges!
  const has = (feat: BoatFeature) => spec.features.includes(feat);
  const place = (s: number, y: number, t: number, wT: number, hY: number, dS: number, c: Colour) => {
    const [x, z] = f.at(s, t);
    b.box(x, y, z, wT, hY, dS, c, f.ang);
  };

  let deckY = spec.hullHeight + 0.04;
  let hullInfo: ReturnType<typeof buildLoftedShipHull> | null = null;

  // 1. Hull: Lofted 3D ship/barge hull OR reinforced concrete caisson pontoon ark
  if (spec.hullShape === 'traced') {
    hullInfo = buildLoftedShipHull(f, b, {
      hullHeight: spec.hullHeight,
      hullColour: spec.hullColour,
      stripeColour: spec.stripeColour,
      bootColour: spec.hullColour === 'dark' ? 'red' : 'dark',
      deckColour: 'slate',
      capRailColour: spec.stripeColour ?? 'ochre',
      bulwarkHeight: 0.32,
      stations: 84,
    });
    deckY = spec.hullHeight + 0.04;

    // Fore & aft mooring bitts, bow windlass, hull portholes, and optional Dutch oak leeboards!
    const bowY = hullInfo.deckAt(-f.L * 0.38, 0);
    addBowWindlassAndAnchors(f, b, -f.L * 0.38, bowY, -f.L * 0.43, spec.hullHeight * 0.65, hullInfo.halfWidthAt(-f.L * 0.43), hullInfo);
    for (const side of [-1, 1] as const) {
      const sBowB = -f.L * 0.33;
      const sStnB = f.L * 0.38;
      const bowLim = Math.min(hullInfo.sideHalfWidthAt(sBowB - 0.22, side), hullInfo.sideHalfWidthAt(sBowB, side), hullInfo.sideHalfWidthAt(sBowB + 0.22, side));
      const stnLim = Math.min(hullInfo.sideHalfWidthAt(sStnB - 0.22, side), hullInfo.sideHalfWidthAt(sStnB, side), hullInfo.sideHalfWidthAt(sStnB + 0.22, side));
      const hwBow = Math.max(0.4, bowLim - 0.36);
      const hwStn = Math.max(0.4, stnLim - 0.36);
      addTwinBollard(f, b, sBowB, hullInfo.deckAt(sBowB, side * hwBow), side * hwBow);
      addTwinBollard(f, b, sStnB, hullInfo.deckAt(sStnB, side * hwStn), side * hwStn);
    }
    if (has('portholes')) {
      const nPorts = Math.max(4, Math.min(6, Math.floor(f.L / 5.4)));
      const pRad = spec.hullHeight < 1.35 ? 0.095 : 0.12;
      for (const side of [-1, 1] as const) {
        for (let i = 0; i < nPorts; i++) {
          const s = -f.L * 0.12 + (f.L * 0.24 * i) / Math.max(1, nPorts - 1);
          const hs = hullInfo.hullSurfaceAt(s, 0.63, side);
          addPorthole(f, b, s, hs.y, side, Math.abs(hs.t) - 0.005, pRad, 'bronze', 14, hs.yaw);
        }
      }
    }
    if (has('leeboards')) {
      addDutchLeeboards(f, b, -f.L * 0.08, spec.hullHeight + 0.15, f.W * 0.49);
    }
  } else {
    const ark = buildPontoonArkBase(f, b, {
      hullHeight: spec.hullHeight,
      hullColour: spec.hullColour,
      stripeColour: spec.stripeColour,
      deckColour: 'ochre',
    });
    deckY = ark.deckY;
  }

  // 2. Cabin Massing & Cladding Relief
  const cw = f.W * spec.cabinWidthShare;
  const ch = spec.cabinHeight;
  const roofOv = sharedRoofOverhang(spec.roofStyle, spec.hullShape);
  // The cabin and its overhanging roof/eaves are straight-sided boxes; on a traced hull they must end where the hull
  // narrows below their outer width, or their corners (and roof fascia/drip rail) cut out past the curved gunwale.
  const { cl, cabinShift } = fitCabinInsideHull(
    hullInfo?.halfWidthAt ?? null,
    cw,
    f.L * spec.cabinLengthShare,
    spec.wheelhouse
      ? -f.L * 0.055
      : has('cat-veranda')
        ? f.L * 0.075 // shift Poezenboot cabin aft to make room for the Singel outdoor cat veranda forward!
        : 0,
    -f.L * 0.38 + 0.33 + 0.4, // bow windlass (placed at -0.38 L below, 0.65 m long) plus 40 cm to walk past it
    { overhangW: roofOv.outerW, overhangL: roofOv.outerL },
  );
  const storeys = has('two-storey') ? 2 : 1;

  if (storeys === 2) {
    // Architectural two-storey floating villa (Schoonschip North/South, Ark van Amstel)
    const h1 = ch * 0.49;
    const h2 = ch - h1;
    const uShift = cabinShift + cl * 0.04;
    const cw2 = cw * 0.94;
    const cl2 = cl * 0.88;

    // Lower volume + cantilevered slab divider
    place(cabinShift, deckY, 0, cw, h1, cl, spec.cabinColour);
    place(cabinShift, deckY + h1 - 0.08, 0, cw + 0.24, 0.14, cl + 0.24, 'slate');
    // Upper volume split cleanly along length into forward warm-timber accent bay + aft main volume (zero double-wall overlap!)
    const n2 = Math.max(3, Math.min(5, Math.floor(cl2 / 2.9)));
    const splitFrac = 1 / n2;
    const accentL = cl2 * splitFrac;
    const mainL2 = cl2 - accentL;
    place(uShift - cl2 / 2 + accentL / 2, deckY + h1 + 0.06, 0, cw2, h2 - 0.06, accentL, 'ochre');
    place(uShift - cl2 / 2 + accentL + mainL2 / 2, deckY + h1 + 0.06, 0, cw2, h2 - 0.06, mainL2, spec.cabinColour);

    // Panoramic modern glazing & vertical architectural fins on both storeys
    const frameCol: Colour = spec.cabinColour === 'dark' ? 'frame' : 'dark';
    const n1 = Math.max(3, Math.min(6, Math.floor(cl / 2.8)));
    const winW2 = Math.min(1.65, accentL - 0.45);
    for (const side of [-1, 1] as const) {
      for (let i = 0; i < n1; i++) {
        const s = cabinShift - (cl - 2.0) / 2 + ((cl - 2.0) * i) / Math.max(1, n1 - 1);
        if (side === 1 && i === 0) {
          addSideDoor(f, b, s, deckY, side, cw / 2, 0.96, 2.05, 'ochre', frameCol);
        } else {
          addSideWindow(f, b, s, deckY + 0.22, side, cw / 2, Math.min(1.9, (cl / n1) * 0.72), h1 - 0.48, {
            frameColour: frameCol,
            mullions: 1,
          });
        }
      }
      for (let i = 0; i < n2; i++) {
        const s = uShift - cl2 / 2 + accentL * (i + 0.5);
        addSideWindow(f, b, s, deckY + h1 + 0.28, side, cw2 / 2, winW2, h2 - 0.56, {
          frameColour: frameCol,
          mullions: 1,
        });
      }
    }
    for (const end of [-1, 1] as const) {
      addEndWindow(f, b, cabinShift + end * (cl / 2), end, deckY + 0.25, 0, cw * 0.58, h1 - 0.52, { frameColour: frameCol, mullions: 1 });
      addEndWindow(f, b, uShift + end * (cl2 / 2), end, deckY + h1 + 0.30, 0, cw2 * 0.56, h2 - 0.58, { frameColour: frameCol, mullions: 1 });
    }
    // Lower perimeter deck balustrade
    for (const side of [-1, 1] as const) {
      addRailingRun(f, b, -f.L / 2 + 0.22, side * (f.W / 2 - 0.10), f.L / 2 - 0.22, side * (f.W / 2 - 0.10), () => deckY, 0.88, 'slate', 'stone');
    }
  } else {
    // Single-storey houseboat / clubhouse / converted barge cabin
    place(cabinShift, deckY, 0, cw, ch, cl, spec.cabinColour);

    // Traditional clapboard / vertical timber slat relief courses + corner pilasters (`stone` off-white avoids opening-trim false positives!)
    const isTimberClad = spec.cabinColour === 'ochre';
    const isTraditional = spec.cabinColour === 'green' || spec.cabinColour === 'blue';
    const trimCol: Colour = isTimberClad ? 'slate' : 'stone';
    // Corner pilasters proud 5.5 cm (outside 0-3 cm tight z-fight band)
    for (const ks of [-1, 1] as const) {
      for (const kt of [-1, 1] as const) {
        place(cabinShift + ks * (cl / 2 - 0.02), deckY + 0.02, kt * (cw / 2 - 0.02), 0.15, ch - 0.06, 0.15, trimCol);
      }
    }
    if (isTraditional) {
      // Base plinth board & eaves frieze band (proud 5.5 cm)
      place(cabinShift, deckY + 0.02, 0, cw + 0.11, 0.12, cl + 0.11, trimCol);
      place(cabinShift, deckY + ch - 0.14, 0, cw + 0.11, 0.12, cl + 0.11, trimCol);
    } else if (isTimberClad) {
      // Vertical cedar/larch architectural fins between bays (proud 5.5 cm)
      const nFins = Math.floor(cl / 1.4);
      for (const side of [-1, 1] as const) {
        for (let i = 1; i < nFins; i++) {
          const s = cabinShift - cl / 2 + (cl * i) / nFins;
          place(s, deckY + 0.04, side * (cw / 2 + 0.02), 0.07, ch - 0.08, 0.045, 'greyBrick');
        }
      }
    }

    // Framed side windows + entrance door + optional flowerboxes!
    const nWin = Math.max(4, Math.min(10, Math.floor(cl / 2.25)));
    const winH = Math.min(1.18, ch * 0.52);
    const winY = deckY + Math.max(0.28, (ch - winH) * 0.50);
    const winLen = Math.min(1.45, ((cl - 2.0) / nWin) * 0.65);
    const frameCol: Colour = isTimberClad ? 'slate' : 'frame';
    const wantFlowers = id === 'houseboat-poezenboot' || id === 'houseboat-martini' || id === 'houseboat-doris';

    for (const side of [-1, 1] as const) {
      for (let i = 0; i < nWin; i++) {
        const s = cabinShift - (cl - 2.2) / 2 + ((cl - 2.2) * i) / Math.max(1, nWin - 1);
        if (side === 1 && i === nWin - 2 && ch >= 1.95) {
          addSideDoor(f, b, s, deckY, side, cw / 2, 0.88, Math.min(1.88, ch - 0.24), isTraditional ? 'stone' : 'ochre', frameCol);
        } else {
          addSideWindow(f, b, s, winY, side, cw / 2, winLen, winH, {
            frameColour: frameCol,
            mullions: winLen >= 1.0 ? 1 : 0,
            transomFrac: isTraditional ? 0.70 : undefined,
            flowerbox: wantFlowers && i % 2 === 1,
          });
        }
      }
    }
    // Bow & stern cabin end windows
    for (const end of [-1, 1] as const) {
      if (end === -1 && has('cat-veranda')) continue; // Poezenboot veranda attaches at bow end
      if (end === 1 && spec.wheelhouse) continue; // Wheelhouse sits aft of cabin on barges
      addEndWindow(f, b, cabinShift + end * (cl / 2), end, winY, 0, Math.min(1.5, cw * 0.44), winH, {
        frameColour: frameCol,
        mullions: 1,
      });
    }
    if (spec.hullShape === 'rect') {
      // Fore & aft open veranda railings on rectangular arks (`stone` avoids white opening-material match)
      for (const side of [-1, 1] as const) {
        addRailingRun(f, b, -f.L / 2 + 0.22, side * (f.W / 2 - 0.10), cabinShift - cl / 2 - 0.08, side * (f.W / 2 - 0.10), () => deckY, 0.88, isTraditional ? 'stone' : 'slate', isTraditional ? 'stone' : 'ochre');
        addRailingRun(f, b, cabinShift + cl / 2 + 0.08, side * (f.W / 2 - 0.10), f.L / 2 - 0.22, side * (f.W / 2 - 0.10), () => deckY, 0.88, isTraditional ? 'stone' : 'slate', isTraditional ? 'stone' : 'ochre');
      }
    }
  }

  // 3. Roof Assembly (True Pitched Gable, Smooth Cambered Barrel, Segmented Cargo Hatches, or Balustraded Roof Terrace!)
  const eavesY = deckY + ch;
  let roofTopY = eavesY + 0.18;

  if (spec.roofStyle === 'gable') {
    const ridgeRise = Math.min(1.15, cw * 0.26);
    const trimCol: Colour = spec.roofColour === 'white' ? 'blue' : 'white';
    buildPitchedGableRoof(f, b, cabinShift, eavesY, cw, cl, ridgeRise, spec.roofColour, trimCol, spec.cabinColour, roofOv.geomW, roofOv.geomL);
    roofTopY = eavesY + ridgeRise + 0.14;
    addStoveChimney(f, b, cabinShift + cl * 0.26, eavesY + ridgeRise * 0.65, cw * 0.18, 0.95);
  } else if (spec.roofStyle === 'hatch') {
    // Classic converted Dutch cargo barge: cambered steel coaming roof + overlapping segmented cargo hatches (scheepsluiken)
    const roofFn = buildCamberedCabinRoof(f, b, cabinShift, eavesY, cw, cl, 0.22, spec.roofColour, spec.cabinColour, 'slate', roofOv.geomW, roofOv.geomL);
    roofTopY = roofFn(0);
    const nHatches = Math.max(5, Math.floor(cl / 2.2));
    const hStep = (cl * 0.86) / nHatches;
    for (let i = 0; i < nHatches; i++) {
      const hs = cabinShift - cl * 0.43 + hStep * (i + 0.5);
      place(hs, roofTopY - 0.05, 0, cw * 0.72, 0.135, hStep * 0.76, 'dark');
    }
    addStoveChimney(f, b, cabinShift - cl * 0.34, roofFn(cw * 0.22), cw * 0.22, 0.95);
  } else if (spec.roofStyle === 'terrace') {
    const tW = storeys === 2 ? cw * 0.94 : cw;
    const tL = storeys === 2 ? cl * 0.88 : cl;
    const tShift = storeys === 2 ? cabinShift + cl * 0.04 : cabinShift;
    place(tShift, eavesY, 0, tW + roofOv.geomW * 2, 0.18, tL + roofOv.geomL * 2, has('green-roof') ? 'slate' : spec.roofColour);
    roofTopY = eavesY + 0.18;
    if (has('green-roof')) {
      // Raised sedum green-roof trays
      place(tShift, roofTopY, 0, tW - 0.24, 0.10, tL - 0.24, 'green');
      roofTopY += 0.10;
    }
    // Architectural stainless-steel roof terrace balustrade (`skipEndPosts` on transverse runs avoids corner-post coplanar overlap!)
    for (const side of [-1, 1] as const) {
      addRailingRun(f, b, tShift - tL / 2 + 0.10, side * (tW / 2 - 0.06), tShift + tL / 2 - 0.10, side * (tW / 2 - 0.06), () => eavesY + 0.18, 0.95, 'slate', 'stone', false);
    }
    for (const end of [-1, 1] as const) {
      if (end === 1 && spec.wheelhouse) continue;
      addRailingRun(f, b, tShift + end * (tL / 2 - 0.10), -(tW / 2 - 0.06), tShift + end * (tL / 2 - 0.10), tW / 2 - 0.06, () => eavesY + 0.18, 0.95, 'slate', 'stone', false, true);
    }
    // Roof terrace timber lounge bench & table (on non-solar half)
    const benchS = tShift + (has('solar') ? tL * 0.28 : 0);
    place(benchS, roofTopY, -tW * 0.24, 0.62, 0.42, 1.85, 'ochre');
    place(benchS, roofTopY + 0.42, -tW * 0.24 - 0.24, 0.12, 0.38, 1.85, 'ochre');
    place(benchS, roofTopY, 0.08, 0.68, 0.38, 1.15, 'stone');
  } else if (spec.roofStyle === 'camber') {
    const roofFn = buildCamberedCabinRoof(f, b, cabinShift, eavesY, cw, cl, 0.24, spec.roofColour, spec.cabinColour, 'slate', roofOv.geomW, roofOv.geomL);
    roofTopY = roofFn(0);
    addStoveChimney(f, b, cabinShift + cl * 0.30, roofFn(cw * 0.2), cw * 0.2, 0.90);
  } else {
    // Crisp architectural flat roof with fascia overhang & low perimeter parapet curb
    place(cabinShift, eavesY, 0, cw + roofOv.geomW * 2, 0.20, cl + roofOv.geomL * 2, spec.roofColour);
    roofTopY = eavesY + 0.20;
    for (const side of [-1, 1] as const) {
      place(cabinShift, roofTopY, side * (cw / 2 + 0.06), 0.14, 0.16, cl + roofOv.geomL * 2 - 0.12, 'slate');
      place(cabinShift + side * (cl / 2 + 0.06), roofTopY, 0, cw, 0.16, 0.14, 'slate');
    }
  }

  // 4. Aft Dutch Skipper's Wheelhouse (stuurhut) raised on stern roef so skipper sees cleanly over the hold roof!
  if (spec.wheelhouse) {
    const whL = Math.min(3.1, Math.max(2.2, f.L * 0.095));
    const whW = Math.min(cw * 0.76, 3.4);
    const whS = cabinShift + cl / 2 + 0.48 + whL / 2;
    const roefBaseH = Math.max(ch * 0.82, roofTopY - deckY - 0.55);
    place(whS, deckY, 0, whW + 0.24, roefBaseH, whL + 0.24, 'stone');
    buildWheelhouse(f, b, whS, deckY + roefBaseH, whW, whL, 1.95, 'ochre', 'stone', 'slate');
  }

  // 5. Signature Features!
  if (has('car-on-roof')) {
    // 1959 black Buick Electra 225 parked diagonally-proud on the reinforced roof!
    build1959Buick(f, b, cabinShift - 0.4, roofTopY, 0, 0.10);
    // Low safety roof rail around perimeter
    for (const side of [-1, 1] as const) {
      addRailingRun(f, b, cabinShift - cl / 2 + 0.2, side * (cw / 2 - 0.1), cabinShift + cl / 2 - 0.2, side * (cw / 2 - 0.1), () => roofTopY, 0.55, 'slate', 'stone');
    }
  }

  if (has('cat-veranda')) {
    // De Poezenboot's signature enclosed wire-mesh outdoor cat sanctuary veranda along the forward deck!
    const vStart = -f.L / 2 + 0.32;
    const vEnd = cabinShift - cl / 2 + 0.04;
    const vLen = Math.max(1.8, vEnd - vStart);
    const vMid = (vStart + vEnd) / 2;
    const vW = cw * 0.94;
    const vH = ch * 0.92;

    // Low green timber wainscot wall
    for (const side of [-1, 1] as const) {
      place(vMid, deckY, side * (vW / 2 - 0.05), 0.09, 0.52, vLen, 'green');
    }
    place(vStart + 0.05, deckY, 0, vW, 0.52, 0.09, 'green');

    // Fine vertical & horizontal cattery wire-mesh cage framing + translucent roof canopy!
    const nPosts = Math.max(4, Math.round(vLen / 0.65));
    for (const side of [-1, 1] as const) {
      for (let i = 0; i <= nPosts; i++) {
        const s = vStart + (vLen * i) / nPosts;
        place(s, deckY + 0.52, side * (vW / 2 - 0.05), 0.055, vH - 0.52, 0.055, i % 2 === 0 ? 'green' : 'stone');
      }
      for (const yf of [0.42, 0.64, 0.84, 0.98]) {
        place(vMid, deckY + vH * yf, side * (vW / 2 - 0.05), 0.045, 0.04, vLen, 'stone');
      }
    }
    const nEndPosts = Math.max(4, Math.round(vW / 0.55));
    for (let i = 0; i <= nEndPosts; i++) {
      const t = -vW / 2 + 0.05 + ((vW - 0.10) * i) / nEndPosts;
      place(vStart + 0.05, deckY + 0.52, t, 0.055, vH - 0.52, 0.055, i % 2 === 0 ? 'green' : 'stone');
    }
    for (const yf of [0.42, 0.64, 0.84, 0.98]) {
      place(vStart + 0.05, deckY + vH * yf, 0, vW, 0.04, 0.045, 'stone');
    }
    // Sloped translucent cat-porch roof (`canopyGlass`) + wooden cat climbing shelves & ramp inside!
    place(vMid, deckY + vH, 0, vW + 0.18, 0.07, vLen + 0.14, 'canopyGlass');
    place(vMid - 0.2, deckY + 0.85, -vW * 0.26, 0.45, 0.06, vLen * 0.65, 'ochre');
    place(vMid + 0.15, deckY + 1.32, vW * 0.26, 0.45, 0.06, vLen * 0.55, 'ochre');
    // Cat-house cubby box
    place(vStart + 0.48, deckY + 0.52, 0, 0.65, 0.55, 0.65, 'ochre');
  }

  // The solar array's span along the boat, so skylights can keep clear of it (David, 2026-12-17: Najade's skylights sat on its panels).
  let solarSpan: [number, number] | null = null;
  if (has('solar')) {
    const sSolar = storeys === 2 ? cabinShift - cl * 0.16 : cabinShift;
    const nRows = Math.max(2, Math.min(5, Math.floor((cl * 0.45) / 1.7)));
    const nCols = Math.max(1, Math.min(3, Math.floor((cw * 0.72) / 1.1)));
    addSolarArray(f, b, sSolar, roofTopY + 0.02, 0, nRows, nCols, 0.98, 1.58, 0.18);
    const half = (nRows * 1.58 + (nRows - 1) * 0.18) / 2;
    solarSpan = [sSolar - half, sSolar + half];
  }

  if (has('skylights') && spec.roofStyle !== 'gable') {
    for (const s of skylightStations(cabinShift, cl, 1.45, solarSpan)) {
      addDutchSkylight(f, b, s, roofTopY - 0.02, 0, Math.min(1.15, cw * 0.34), 1.45, 'ochre');
    }
  }

  if (has('signal-mast')) {
    // Yacht-club nautical signal mast with crosstree yardarm, gaff, stays & club burgee (`stone` avoids white opening-material match!)
    const ms = -f.L * 0.40;
    const mh = 9.2;
    const [mx, mz] = f.at(ms, 0);
    b.add(new T.CylinderGeometry(0.055, 0.105, mh, 12), 'stone', mx, deckY + mh / 2, mz, f.ang);
    place(ms, deckY + mh * 0.68, 0, 2.8, 0.09, 0.09, 'stone');
    addRiggingStay(f, b, [ms, deckY + mh * 0.55, 0], [ms + 2.2, deckY + mh * 0.76, 0], 0.045, 'stone');
    // Yacht club blue-and-white triangular burgee pennant at masthead!
    place(ms + 0.45, deckY + mh - 0.45, 0, 0.04, 0.38, 0.85, 'blue');
    for (const side of [-1, 1] as const) {
      addRiggingStay(f, b, [ms, deckY, side * (f.W * 0.44)], [ms, deckY + mh * 0.68, 0], 0.02, 'greyBrick');
      addLifebuoy(f, b, cabinShift + cl * 0.32, deckY + 1.35, side, cw / 2);
    }
  }

  if (has('bow-mast')) {
    const ms = cabinShift - cl / 2 - Math.min(2.2, f.L * 0.08);
    const my = hullInfo ? hullInfo.deckAt(ms, 0) : deckY;
    const mh = Math.min(9.5, Math.max(6.4, f.L * 0.22));
    const [mx, mz] = f.at(ms, 0);
    // Tabernacle mast step bracket
    place(ms, my, 0, 0.34, 0.85, 0.36, 'slate');
    b.add(new T.CylinderGeometry(0.065, 0.12, mh, 12), 'ochre', mx, my + mh / 2, mz, f.ang);
    // Loading derrick boom (laadboom) angled up along the hold
    addRiggingStay(f, b, [ms + 0.12, my + 1.15, 0], [ms + Math.min(5.2, cl * 0.38), my + 3.2, 0], 0.065, 'ochre');
    addRiggingStay(f, b, [ms, my + mh * 0.88, 0], [ms + Math.min(5.2, cl * 0.38), my + 3.2, 0], 0.02, 'slate');
    addRiggingStay(f, b, [-f.L * 0.45, (hullInfo ? hullInfo.deckAt(-f.L * 0.45, 0) : deckY) + 0.3, 0], [ms, my + mh * 0.92, 0], 0.022, 'slate');
  }

  if (has('planters')) {
    const foreS = -f.L * 0.40;
    const aftS = f.L * 0.41;
    const windlassS = hullInfo ? -f.L * 0.38 : undefined;
    const cabinBowEdge = cabinShift - cl / 2 - roofOv.outerL - 0.15;
    const cabinSternEdge = cabinShift + cl / 2 + roofOv.outerL + 0.15;
    if (!has('cat-veranda')) {
      const p1 = planterPlacementInsideHull(hullInfo?.sideHalfWidthAt ?? null, foreS, -cw * 0.25, 0.95, {
        sMin: -f.L * 0.46,
        sMax: cabinBowEdge,
        direction: 1,
        windlassS,
      });
      if (p1) {
        const y1 = hullInfo ? hullInfo.deckAt(p1.s, p1.t) : deckY;
        addDeckPlanter(f, b, p1.s, y1, p1.t, 0.95, 'brick', 'red');
      }
      const p2 = planterPlacementInsideHull(hullInfo?.sideHalfWidthAt ?? null, foreS + 0.55, cw * 0.24, 0.82, {
        sMin: -f.L * 0.46,
        sMax: cabinBowEdge,
        direction: 1,
        windlassS,
      });
      if (p2 && (!p1 || Math.hypot(p2.s - p1.s, p2.t - p1.t) > 0.72)) {
        const y2 = hullInfo ? hullInfo.deckAt(p2.s, p2.t) : deckY;
        addDeckPlanter(f, b, p2.s, y2, p2.t, 0.82, 'ochre', 'gold');
      }
    }
    if (!spec.wheelhouse) {
      const pa = planterPlacementInsideHull(hullInfo?.sideHalfWidthAt ?? null, aftS, cw * 0.25, 0.95, {
        sMin: cabinSternEdge,
        sMax: f.L * 0.46,
        direction: -1,
      });
      if (pa) {
        const ya = hullInfo ? hullInfo.deckAt(pa.s, pa.t) : deckY;
        addDeckPlanter(f, b, pa.s, ya, pa.t, 0.95, 'brick', 'gold');
      }
    }
    // Roof potted garden on classic Dutch barges (Doris, Prins van Oranje, Haddock, Martini)
    if (spec.roofStyle === 'hatch') {
      addDeckPlanter(f, b, cabinShift - cl * 0.08, roofTopY + 0.04, -cw * 0.22, 0.78, 'brick', 'red');
      addDeckPlanter(f, b, cabinShift + cl * 0.08, roofTopY + 0.04, cw * 0.20, 0.72, 'brick', 'gold');
    }
  }
}

/**
 * Stations (along the boat) of the generic builder's two roof skylights: at -0.24 and +0.20 of the cabin length. With a solar
 * array on the roof, a skylight that would overlap the array's span moves just clear of it (0.25 m gap), or is dropped when
 * that would put it past the roof's end (0.3 m margin). Without an array the stations are unchanged.
 */
export function skylightStations(cabinShift: number, cl: number, len: number, solarSpan: [number, number] | null): number[] {
  const out: number[] = [];
  const roof0 = cabinShift - cl / 2 + 0.3 + len / 2, roof1 = cabinShift + cl / 2 - 0.3 - len / 2;
  for (const k of [-0.24, 0.20]) {
    let s = cabinShift + k * cl;
    if (solarSpan && s + len / 2 > solarSpan[0] && s - len / 2 < solarSpan[1]) {
      s = k < 0 ? solarSpan[0] - 0.25 - len / 2 : solarSpan[1] + 0.25 + len / 2;
      if (s < roof0 || s > roof1) continue;
    }
    out.push(s);
  }
  return out;
}
