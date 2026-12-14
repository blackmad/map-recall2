import fs from 'node:fs';
import * as T from 'three';
import type { BuildingTools } from './cultural-builders';
import { openTopPrism, upwardRoofPlane } from './house-geometry';

type Colour = Parameters<BuildingTools['add']>[1];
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
  | 'thatched-facade';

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
  roofStyle: 'flat' | 'gable' | 'hatch' | 'terrace';
  roofColour: Colour;
  wheelhouse?: boolean;
  windowBands?: number;
  features: BoatFeature[];
  sourceUrl: string;
  description: string;
}

export const ICONIC_HOUSEBOATS: readonly IconicHouseboatSpec[] = [
  {
    id: 'houseboat-mondrian-bilderdijk',
    name: 'Mondrian Houseboat (Bilderdijkgracht)',
    osmId: 'w276372361',
    hullShape: 'rect',
    hullHeight: 0.7,
    hullColour: 'concrete',
    cabinColour: 'white',
    cabinHeight: 2.3,
    cabinWidthShare: 0.88,
    cabinLengthShare: 0.84,
    roofStyle: 'flat',
    roofColour: 'slate',
    features: ['mondrian', 'planters'],
    sourceUrl: 'https://commons.wikimedia.org/wiki/Category:Houseboats_in_Amsterdam',
    description: 'Bilderdijkgracht ark painted in Piet Mondrian De Stijl primary-colour grid blocks (red, yellow, blue, white and black).',
  },
  {
    id: 'houseboat-car-roof',
    name: 'Amstel Car-on-Roof Houseboat',
    osmId: 'w279859427',
    hullShape: 'rect',
    hullHeight: 0.75,
    hullColour: 'concrete',
    cabinColour: 'white',
    cabinHeight: 2.4,
    cabinWidthShare: 0.86,
    cabinLengthShare: 0.86,
    roofStyle: 'flat',
    roofColour: 'slate',
    features: ['car-on-roof'],
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Houseboat_with_car_atop.jpg',
    description: 'Famous Amstel River houseboat along Korte Ouderkerkerdijk with a vintage black 1959 Buick Electra 225 mounted on its roof.',
  },
  {
    id: 'houseboat-poezenboot',
    name: 'De Poezenboot (The Catboat)',
    osmId: 'w266620719',
    hullShape: 'rect',
    hullHeight: 0.7,
    hullColour: 'dark',
    stripeColour: 'white',
    cabinColour: 'green',
    cabinHeight: 2.2,
    cabinWidthShare: 0.82,
    cabinLengthShare: 0.78,
    roofStyle: 'gable',
    roofColour: 'slate',
    features: ['cat-veranda', 'planters'],
    sourceUrl: 'https://depoezenboot.nl/',
    description: 'World-famous floating cat sanctuary moored on the Singel, with a fenced outdoor cat veranda and green timber cabin.',
  },
  {
    id: 'houseboat-botel',
    name: 'Botel Amsterdam',
    osmId: 'w171606064',
    hullShape: 'traced',
    hullHeight: 2.2,
    hullColour: 'dark',
    stripeColour: 'red',
    cabinColour: 'white',
    cabinHeight: 9.6,
    cabinWidthShare: 0.82,
    cabinLengthShare: 0.84,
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
    hullHeight: 1.5,
    hullColour: 'dark',
    stripeColour: 'white',
    cabinColour: 'white',
    cabinHeight: 4.8,
    cabinWidthShare: 0.76,
    cabinLengthShare: 0.72,
    roofStyle: 'flat',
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
    hullHeight: 1.4,
    hullColour: 'red',
    stripeColour: 'white',
    cabinColour: 'white',
    cabinHeight: 2.8,
    cabinWidthShare: 0.74,
    cabinLengthShare: 0.56,
    roofStyle: 'flat',
    roofColour: 'blue',
    wheelhouse: true,
    features: ['radio-mast', 'portholes'],
    sourceUrl: 'https://en.wikipedia.org/wiki/Radio_Veronica',
    description: 'Legendary former offshore pirate radio broadcast ship moored at NDSM-pier with red/white/blue livery and tall radio mast.',
  },
  {
    id: 'houseboat-bonte-zwaan',
    name: 'De Bonte Zwaan',
    osmId: 'w96706553',
    hullShape: 'traced',
    hullHeight: 1.1,
    hullColour: 'concrete',
    cabinColour: 'white',
    cabinHeight: 5.4,
    cabinWidthShare: 0.84,
    cabinLengthShare: 0.84,
    roofStyle: 'flat',
    roofColour: 'slate',
    features: ['two-storey', 'solar'],
    sourceUrl: 'https://www.debontezwaan.nl/',
    description: 'Large two-storey floating creative studio hub at Haparandadam, converted from Amsterdam\'s former skipper\'s exchange.',
  },
  {
    id: 'houseboat-gewoonboot',
    name: 'geWoonboot',
    osmId: 'w171838944',
    hullShape: 'rect',
    hullHeight: 0.75,
    hullColour: 'dark',
    cabinColour: 'ochre',
    cabinHeight: 2.8,
    cabinWidthShare: 0.86,
    cabinLengthShare: 0.82,
    roofStyle: 'flat',
    roofColour: 'green',
    features: ['solar', 'green-roof'],
    sourceUrl: 'https://www.gewoonboot.nl/',
    description: 'Off-grid sustainable floating meeting venue at NDSM with cedar-timber cladding, solar array and green roof.',
  },
  {
    id: 'houseboat-lightship',
    name: 'Lightship Amsterdam (LV12)',
    osmId: 'w490965417',
    hullShape: 'traced',
    hullHeight: 1.4,
    hullColour: 'red',
    stripeColour: 'white',
    cabinColour: 'white',
    cabinHeight: 2.4,
    cabinWidthShare: 0.72,
    cabinLengthShare: 0.54,
    roofStyle: 'flat',
    roofColour: 'slate',
    features: ['light-tower', 'portholes'],
    sourceUrl: 'https://www.lightship-amsterdam.com/',
    description: 'Restored bright-red former British lightship LV12 moored in Johan van Hasseltkanaal with central steel lantern tower.',
  },
  {
    id: 'houseboat-martini',
    name: 'Martini Houseboat (Prinsengracht)',
    osmId: 'w266659809',
    hullShape: 'traced',
    hullHeight: 0.85,
    hullColour: 'blue',
    stripeColour: 'white',
    cabinColour: 'white',
    cabinHeight: 1.8,
    cabinWidthShare: 0.78,
    cabinLengthShare: 0.72,
    roofStyle: 'gable',
    roofColour: 'slate',
    features: ['portholes', 'planters'],
    sourceUrl: 'https://www.martini-houseboat.nl/',
    description: 'Historic Prinsengracht houseboat (formerly Pantheos, painted in Mondrian colours in 1988) in deep navy and cream.',
  },
  {
    id: 'houseboat-schoonschip-north',
    name: 'Schoonschip Eco-Ark (North)',
    osmId: 'w280645658',
    hullShape: 'rect',
    hullHeight: 0.75,
    hullColour: 'concrete',
    cabinColour: 'dark',
    cabinHeight: 4.8,
    cabinWidthShare: 0.86,
    cabinLengthShare: 0.84,
    roofStyle: 'terrace',
    roofColour: 'green',
    features: ['two-storey', 'solar', 'green-roof'],
    sourceUrl: 'https://schoonschipamsterdam.org/',
    description: 'Two-storey sustainable floating home in the Schoonschip community (Johan van Hasseltkanaal) with solar panels and sedum roof.',
  },
  {
    id: 'houseboat-schoonschip-south',
    name: 'Schoonschip Eco-Villa (South)',
    osmId: 'w294351816',
    hullShape: 'rect',
    hullHeight: 0.75,
    hullColour: 'concrete',
    cabinColour: 'white',
    cabinHeight: 4.9,
    cabinWidthShare: 0.85,
    cabinLengthShare: 0.82,
    roofStyle: 'terrace',
    roofColour: 'green',
    features: ['two-storey', 'solar', 'green-roof'],
    sourceUrl: 'https://schoonschipamsterdam.org/',
    description: 'Contemporary floating eco-villa in Schoonschip with white stucco, timber accents, solar roof and roof garden.',
  },
  {
    id: 'houseboat-angeline',
    name: 'Hotelboat Angeline',
    osmId: 'w1456885844',
    hullShape: 'traced',
    hullHeight: 1.0,
    hullColour: 'blue',
    stripeColour: 'white',
    cabinColour: 'white',
    cabinHeight: 2.1,
    cabinWidthShare: 0.78,
    cabinLengthShare: 0.74,
    roofStyle: 'flat',
    roofColour: 'slate',
    wheelhouse: true,
    features: ['portholes'],
    sourceUrl: 'https://www.openstreetmap.org/way/1456885844',
    description: 'Classic blue-and-white Dutch passenger hotel barge moored at Oosterdok.',
  },
  {
    id: 'houseboat-svalbard',
    name: 'Svalbard (Expedition Schooner)',
    osmId: 'w276686511',
    hullShape: 'traced',
    hullHeight: 1.15,
    hullColour: 'dark',
    stripeColour: 'white',
    cabinColour: 'ochre',
    cabinHeight: 1.4,
    cabinWidthShare: 0.7,
    cabinLengthShare: 0.5,
    roofStyle: 'hatch',
    roofColour: 'slate',
    wheelhouse: true,
    features: ['schooner-masts', 'portholes'],
    sourceUrl: 'https://www.openstreetmap.org/way/276686511',
    description: 'Twin-masted expedition schooner moored along Zeeburgerkade in the Eastern Docklands.',
  },
  {
    id: 'houseboat-prins-van-oranje',
    name: 'Prins van Oranje',
    osmId: 'w847470320',
    hullShape: 'traced',
    hullHeight: 1.1,
    hullColour: 'dark',
    stripeColour: 'ochre',
    cabinColour: 'ochre',
    cabinHeight: 1.5,
    cabinWidthShare: 0.74,
    cabinLengthShare: 0.62,
    roofStyle: 'hatch',
    roofColour: 'slate',
    wheelhouse: true,
    features: ['bow-mast', 'portholes'],
    sourceUrl: 'https://www.openstreetmap.org/way/847470320',
    description: 'Long converted Dutch cargo barge in Westerkanaal with dark steel hull, ochre gunwale stripe and aft wheelhouse.',
  },
  {
    id: 'houseboat-doris',
    name: 'Houseboat Doris',
    osmId: 'w268508334',
    hullShape: 'traced',
    hullHeight: 0.9,
    hullColour: 'green',
    stripeColour: 'white',
    cabinColour: 'white',
    cabinHeight: 1.5,
    cabinWidthShare: 0.74,
    cabinLengthShare: 0.6,
    roofStyle: 'hatch',
    roofColour: 'slate',
    wheelhouse: true,
    features: ['portholes', 'planters'],
    sourceUrl: 'https://www.openstreetmap.org/way/268508334',
    description: 'Converted cargo barge in Westerkanaal with bottle-green hull, cream cabin and planted foredeck.',
  },
  {
    id: 'houseboat-najade',
    name: 'Najade Eco Houseboat',
    osmId: 'w274024196',
    hullShape: 'traced',
    hullHeight: 0.9,
    hullColour: 'dark',
    cabinColour: 'ochre',
    cabinHeight: 2.1,
    cabinWidthShare: 0.78,
    cabinLengthShare: 0.74,
    roofStyle: 'flat',
    roofColour: 'slate',
    features: ['solar', 'portholes'],
    sourceUrl: 'https://www.openstreetmap.org/way/274024196',
    description: 'Sleek timber-and-glass eco-barge moored in the Noordhollandschkanaal.',
  },
  {
    id: 'houseboat-ark-van-amstel',
    name: 'Houseboat Ark van Amstel',
    osmId: 'w278085464',
    hullShape: 'rect',
    hullHeight: 0.8,
    hullColour: 'concrete',
    cabinColour: 'white',
    cabinHeight: 4.4,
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
    hullHeight: 0.9,
    hullColour: 'red',
    stripeColour: 'white',
    cabinColour: 'white',
    cabinHeight: 1.5,
    cabinWidthShare: 0.74,
    cabinLengthShare: 0.6,
    roofStyle: 'hatch',
    roofColour: 'slate',
    wheelhouse: true,
    features: ['bow-mast', 'portholes'],
    sourceUrl: 'https://www.openstreetmap.org/way/268998678',
    description: 'Classic oxblood-and-cream converted barge moored on the Binnen-Amstel.',
  },
  {
    id: 'houseboat-clubschip',
    name: 'Clubschip ZV het Y',
    osmId: 'w280852259',
    hullShape: 'rect',
    hullHeight: 0.85,
    hullColour: 'concrete',
    cabinColour: 'blue',
    cabinHeight: 3.1,
    cabinWidthShare: 0.8,
    cabinLengthShare: 0.78,
    roofStyle: 'gable',
    roofColour: 'white',
    features: ['signal-mast', 'planters'],
    sourceUrl: 'https://www.openstreetmap.org/way/280852259',
    description: 'Floating yacht-clubhouse in Buiten-IJ with navy-and-white maritime clubhouse and tall signal mast.',
  },
  {
    id: 'houseboat-nessy',
    name: 'Nessy, The Boat (Amstelveld)',
    osmId: 'w268452907',
    hullShape: 'traced',
    hullHeight: 0.9,
    hullColour: 'copper',
    cabinColour: 'copper',
    cabinHeight: 3.4,
    cabinWidthShare: 0.8,
    cabinLengthShare: 0.78,
    roofStyle: 'flat',
    roofColour: 'copper',
    features: ['two-storey', 'skylights'],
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
    cabinHeight: 4.8,
    cabinWidthShare: 0.86,
    cabinLengthShare: 0.84,
    roofStyle: 'flat',
    roofColour: 'slate',
    features: ['two-storey', 'thatched-facade', 'solar'],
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

function boatFrame(ring: [number, number][]) {
  let best: [number, number, number] = [0, 1, 0];
  for (let i = 0; i < ring.length; i++) {
    for (let j = i + 1; j < ring.length; j++) {
      const d = Math.hypot(ring[i][0] - ring[j][0], ring[i][1] - ring[j][1]);
      if (d > best[2]) best = [i, j, d];
    }
  }
  let p = ring[best[0]], q = ring[best[1]];
  if (q[1] < p[1]) [p, q] = [q, p];
  const L = best[2] || 1;
  const ux = (q[0] - p[0]) / L, uz = (q[1] - p[1]) / L;
  const cx = (p[0] + q[0]) / 2, cz = (p[1] + q[1]) / 2;
  const ang = Math.atan2(ux, uz);
  let minT = Infinity, maxT = -Infinity;
  for (const [x, z] of ring) {
    const t = (x - cx) * uz - (z - cz) * ux;
    if (t < minT) minT = t;
    if (t > maxT) maxT = t;
  }
  const W = Math.max(2.5, maxT - minT);
  return { L, W, ux, uz, cx, cz, ang };
}

export function buildIconicHouseboat(id: string, _w: number, _d: number, b: BuildingTools): void {
  const spec = BY_ID.get(id);
  if (!spec) throw new Error(`Unknown iconic houseboat: ${id}`);
  const fp = footprints()[id];
  if (!fp) throw new Error(`Missing footprint for ${id}`);

  const { add, box } = b;
  const ring = fp.ring.slice(0, -1);
  const { L, W, ux, uz, cx, cz, ang } = boatFrame(ring);
  const at = (s: number, t: number): [number, number] => [cx + ux * s + uz * t, cz + uz * s - ux * t];
  const place = (s: number, y: number, t: number, w: number, h: number, d: number, c: Colour) => {
    const [x, z] = at(s, t);
    box(x, y, z, w, h, d, c, ang);
  };
  const cyl = (s: number, y: number, t: number, rTop: number, rBot: number, h: number, c: Colour, seg = 10, rotZ = 0) => {
    const [x, z] = at(s, t);
    const g = new T.CylinderGeometry(rTop, rBot, h, seg);
    if (rotZ) g.rotateZ(rotZ);
    add(g, c, x, y + h / 2, z, ang);
  };

  // 1. Hull
  const hullTop = spec.hullHeight;
  const hullBot = -0.5;
  if (spec.hullShape === 'traced') {
    const shape = new T.Shape(ring.map(r => new T.Vector2(r[0], r[1])));
    add(openTopPrism(shape, hullBot, hullTop), spec.hullColour);
    add(upwardRoofPlane(shape, hullTop), 'slate');
    if (spec.stripeColour) {
      const stripe = openTopPrism(shape, hullTop - 0.25, hullTop - 0.06);
      const sp = stripe.getAttribute('position');
      for (let i = 0; i < sp.count; i++) {
        const x = sp.getX(i), z = sp.getZ(i);
        sp.setX(i, x + (x - cx) * 0.005);
        sp.setZ(i, z + (z - cz) * 0.005);
      }
      add(stripe, spec.stripeColour);
    }
  } else {
    place(0, hullBot, 0, W, hullTop - hullBot, L, spec.hullColour);
    if (spec.stripeColour) place(0, hullTop - 0.22, 0, W + 0.06, 0.14, L + 0.06, spec.stripeColour);
  }

  // 2. Main cabin
  const cw = W * spec.cabinWidthShare;
  const cl = L * spec.cabinLengthShare;
  const ch = spec.cabinHeight;
  const cabinShift = spec.wheelhouse ? -L * 0.05 : 0;
  const has = (f: BoatFeature) => spec.features.includes(f);

  if (has('botel-tiers')) {
    // 4-deck floating hotel superstructure
    for (let tier = 0; tier < 4; tier++) {
      const tw = cw * (1 - tier * 0.07);
      const tl = cl * (1 - tier * 0.08);
      const y0 = hullTop + tier * 2.4;
      place(cabinShift, y0, 0, tw, 2.25, tl, 'white');
      place(cabinShift, y0 + 2.25, 0, tw + 0.3, 0.15, tl + 0.3, 'slate');
      const nWin = Math.max(4, Math.floor(tl / 3.2));
      for (const side of [-1, 1]) {
        for (let i = 0; i < nWin; i++) {
          const s = cabinShift - tl * 0.42 + (tl * 0.84 * i) / Math.max(1, nWin - 1);
          place(s, y0 + 0.7, side * (tw / 2 + 0.02), 0.05, 1.0, 1.5, 'glass');
        }
      }
    }
  } else if (has('mondrian')) {
    // De Stijl / Piet Mondrian primary colour grid
    place(cabinShift, hullTop, 0, cw, ch, cl, 'white');
    const blocks: [number, number, number, number, Colour][] = [
      [-0.36, 0.38, 0.24, 0.56, 'red'],
      [-0.08, 0.12, 0.44, 0.38, 'glass'],
      [0.16, 0.36, 0.22, 0.48, 'blue'],
      [0.34, 0.14, 0.2, 0.42, 'gold'],
      [-0.22, 0.08, 0.16, 0.28, 'gold'],
      [0.08, 0.62, 0.24, 0.34, 'glass'],
    ];
    for (const side of [-1, 1]) {
      const t = side * (cw / 2 + 0.03);
      for (const [sFrac, yFrac, lenFrac, hFrac, col] of blocks) {
        place(cabinShift + sFrac * cl, hullTop + yFrac * ch, t, 0.05, hFrac * ch, lenFrac * cl, col);
      }
      // Black Mondrian grid lines
      for (const sFrac of [-0.45, -0.2, 0.05, 0.26, 0.45]) {
        place(cabinShift + sFrac * cl, hullTop, t + side * 0.02, 0.06, ch, 0.12, 'dark');
      }
      for (const yFrac of [0.34, 0.68]) {
        place(cabinShift, hullTop + yFrac * ch, t + side * 0.02, 0.06, 0.12, cl, 'dark');
      }
    }
  } else {
    place(cabinShift, hullTop, 0, cw, ch, cl, spec.cabinColour);
    // Windows along sides
    const storeys = has('two-storey') ? 2 : 1;
    const sh = ch / storeys;
    const nWin = Math.max(3, Math.min(8, Math.floor(cl / 2.2)));
    for (let st = 0; st < storeys; st++) {
      const wy = hullTop + st * sh + sh * 0.3;
      const wh = Math.min(1.1, sh * 0.52);
      for (const side of [-1, 1]) {
        if (has('portholes') && st === 0 && spec.hullShape === 'traced') {
          for (let i = 0; i < nWin; i++) {
            const s = cabinShift - cl * 0.38 + (cl * 0.76 * i) / Math.max(1, nWin - 1);
            cyl(s, wy, side * (cw / 2 + 0.02), wh * 0.38, wh * 0.38, 0.08, 'glass', 10, Math.PI / 2);
          }
        } else {
          for (let i = 0; i < nWin; i++) {
            const s = cabinShift - cl * 0.38 + (cl * 0.76 * i) / Math.max(1, nWin - 1);
            if (has('paddle-wheels') && st === 0 && Math.abs(s) < 2.6) continue;
            place(s, wy, side * (cw / 2 + 0.02), 0.05, wh, Math.min(1.4, (cl / nWin) * 0.55), 'glass');
          }
        }
      }
    }
  }

  // 3. Roof
  const roofY = hullTop + ch;
  if (spec.roofStyle === 'gable') {
    const ridgeH = 0.75;
    place(cabinShift, roofY, 0, cw + 0.25, 0.14, cl + 0.25, spec.roofColour);
    place(cabinShift, roofY + 0.14, 0, cw * 0.68, ridgeH * 0.55, cl + 0.1, spec.roofColour);
    place(cabinShift, roofY + 0.14 + ridgeH * 0.55, 0, cw * 0.34, ridgeH * 0.45, cl, spec.roofColour);
  } else if (spec.roofStyle === 'hatch') {
    place(cabinShift, roofY, 0, cw + 0.16, 0.12, cl + 0.16, spec.roofColour);
    for (const k of [-0.26, 0, 0.26]) {
      place(cabinShift + k * cl, roofY + 0.12, 0, cw * 0.7, 0.26, cl * 0.2, spec.roofColour);
    }
  } else if (spec.roofStyle === 'terrace') {
    place(cabinShift, roofY, 0, cw + 0.2, 0.16, cl + 0.2, spec.roofColour);
    // Low solid bulwark parapet around roof terrace
    for (const side of [-1, 1]) {
      place(cabinShift, roofY + 0.16, side * (cw / 2 - 0.14), 0.28, 0.75, cl, 'white');
      place(cabinShift + side * (cl / 2 - 0.14), roofY + 0.16, 0, cw - 0.56, 0.75, 0.28, 'white');
    }
  } else {
    place(cabinShift, roofY, 0, cw + 0.22, 0.15, cl + 0.22, spec.roofColour);
  }

  // 4. Wheelhouse (sits cleanly on top of the cabin roof)
  if (spec.wheelhouse) {
    const whL = Math.min(2.8, cl * 0.22);
    const whS = has('light-tower') ? cabinShift + cl * 0.22 : cabinShift;
    const whW = Math.min(cw * 0.54, 3.4);
    const whY = roofY + (spec.roofStyle === 'hatch' ? 0.38 : 0);
    place(whS, whY, 0, whW, 1.8, whL, 'white');
    place(whS, whY + 1.8, 0, whW + 0.2, 0.18, whL + 0.2, spec.roofColour);
  }

  // 5. Iconic signature features
  if (has('car-on-roof')) {
    // 1959 black Buick Electra 225 parked on the roof
    const carY = roofY + 0.15;
    const carL = 5.4, carW = 2.05;
    // Four wheels
    for (const sx of [-1.6, 1.6]) for (const st of [-0.9, 0.9]) {
      cyl(sx, carY, st, 0.34, 0.34, 0.24, 'dark', 12, Math.PI / 2);
    }
    // Chassis + fenders + tailfins
    place(0, carY + 0.25, 0, carW, 0.65, carL, 'dark');
    // Chrome bumpers
    place(carL / 2 + 0.05, carY + 0.35, 0, carW * 0.96, 0.22, 0.14, 'white');
    place(-carL / 2 - 0.05, carY + 0.35, 0, carW * 0.96, 0.22, 0.14, 'white');
    // Tailfins
    for (const side of [-1, 1]) {
      place(-carL * 0.36, carY + 0.9, side * (carW * 0.42), 0.12, 0.32, 1.1, 'dark');
    }
    // Cabin & panoramic windshield
    place(-0.2, carY + 0.9, 0, carW * 0.84, 0.58, 2.4, 'dark');
    place(-0.2, carY + 0.94, 0, carW * 0.86, 0.46, 2.15, 'glass');
  }

  if (has('cat-veranda')) {
    // Covered/fenced outdoor cat porch along bow
    const vS = cabinShift - cl / 2 - L * 0.055;
    place(vS, hullTop, 0, cw * 0.84, 0.45, L * 0.1, 'ochre');
    place(vS, hullTop + 0.45, 0, cw * 0.72, 0.45, L * 0.08, 'green');
  }

  if (has('paddle-wheels')) {
    // Iconic side paddle-wheel sponsons
    for (const side of [-1, 1]) {
      const pt = side * (cw / 2 + 0.15);
      place(0, hullTop, pt, 0.6, 2.0, 4.2, 'white');
      cyl(0, hullTop + 0.1, pt + side * 0.25, 0.85, 0.85, 0.2, 'red', 14, Math.PI / 2);
    }
  }

  if (has('funnel')) {
    const fS = cabinShift - cl * 0.12;
    const fH = has('paddle-wheels') ? 5.2 : 3.2;
    const fY = has('botel-tiers') ? hullTop + 9.6 : roofY + 0.15;
    cyl(fS, fY, 0, 0.75, 0.9, fH, 'ochre', 14);
    cyl(fS, fY + fH, 0, 0.78, 0.75, 0.65, 'dark', 14);
  }

  if (has('radio-mast')) {
    const mY = roofY + 0.15;
    cyl(cabinShift - cl * 0.2, mY, 0, 0.12, 0.22, 11.5, 'white', 8);
    place(cabinShift - cl * 0.2, mY + 8.5, 0, 2.4, 0.12, 0.12, 'white');
    place(cabinShift - cl * 0.2, mY + 10.2, 0, 1.6, 0.1, 0.1, 'white');
  }

  if (has('light-tower')) {
    const tY = hullTop;
    place(0, tY, 0, 2.0, 5.5, 2.0, 'red');
    cyl(0, tY + 5.5, 0, 1.1, 1.1, 0.3, 'white', 12);
    cyl(0, tY + 5.8, 0, 0.55, 0.55, 1.1, 'white', 12);
    cyl(0, tY + 5.8, 0, 0.75, 0.75, 0.9, 'glass', 12);
    cyl(0, tY + 6.9, 0, 0.1, 0.9, 0.65, 'red', 12);
  }

  if (has('solar')) {
    const sy = roofY + (spec.roofStyle === 'terrace' ? 0.18 : 0.16);
    for (const k of [-0.25, 0.25]) {
      place(cabinShift + k * cl, sy, 0, cw * 0.72, 0.08, cl * 0.34, 'blue');
    }
  }

  if (has('green-roof')) {
    place(cabinShift, roofY + 0.14, 0, cw * 0.94, 0.08, cl * 0.94, 'green');
  }

  if (has('schooner-masts')) {
    for (const ms of [-L * 0.2, L * 0.16]) {
      cyl(ms, hullTop, 0, 0.1, 0.16, 13.5, 'ochre', 8);
      place(ms, hullTop + 6.5, 0, 3.2, 0.1, 0.1, 'ochre');
    }
    // Bowsprit
    place(-L * 0.5 - 1.2, hullTop + 0.2, 0, 0.14, 0.14, 3.2, 'ochre');
  }

  if (has('signal-mast')) {
    cyl(cabinShift, roofY + 0.9, 0, 0.09, 0.14, 7.5, 'white', 8);
    place(cabinShift, roofY + 6.2, 0, 2.4, 0.1, 0.1, 'white');
  }

  if (has('bow-mast')) {
    cyl(-L * 0.38, hullTop, 0, 0.08, 0.12, 6.2, 'dark', 8);
  }

  if (has('planters')) {
    for (const s of [-L * 0.44, L * 0.44]) {
      place(s, hullTop, 0, 0.8, 0.45, 0.8, 'brick');
      place(s, hullTop + 0.45, 0, 0.95, 0.4, 0.95, 'green');
    }
  }

  if (has('skylights')) {
    for (const k of [-0.24, 0.24]) {
      place(cabinShift + k * cl, roofY + 0.15, 0, cw * 0.55, 0.22, cl * 0.24, 'dark');
      place(cabinShift + k * cl, roofY + 0.37, 0, cw * 0.48, 0.06, cl * 0.2, 'glass');
    }
  }

  if (has('thatched-facade')) {
    // Warm thatched upper facade band over Corten steel lower storey
    place(cabinShift, hullTop + ch * 0.48, 0, cw, ch * 0.46, cl, 'ochre');
  }
}
