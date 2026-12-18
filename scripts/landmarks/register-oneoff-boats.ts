/**
 * Catalogue entries for the one-off ships and floating ensembles of lane houseboats-oneoffs (2026-12-17).
 *
 *   node --import tsx scripts/landmarks/register-oneoff-boats.ts
 *
 * Each model is placed on its own traced footprint (`<id>-footprints.json`: native east/south metres about `centre`,
 * plus the lng/lat ring) and suppresses only the identities it replaces. Entries are rewritten in place, so the
 * script is idempotent; the rest of the catalogue is untouched.
 */
import fs from 'node:fs';

const CATALOGUE_PATH = 'src/canalRecall/landmarks/manualCatalogue.json';

export interface OneOffBoat {
  id: string;
  name: string;
  /** Extract identity of the POI it draws (route destination, pin, card), if it has one. */
  landmarkId?: string;
  suppressOsmIds: string[];
  sourceUrl: string;
  modifications: string;
  materialOverrides: Record<string, string>;
  galleryView?: { theta: number; phi: number };
}

export const ONE_OFF_BOATS: OneOffBoat[] = [
  {
    id: 'voc-amsterdam',
    name: 'Amsterdam (VOC ship replica)',
    landmarkId: 'extract_landmarks_549496794',
    // w324827054 is the ship's own OSM building way, drawn today as a 9 m orange box.
    suppressOsmIds: ['w324827054'],
    sourceUrl: 'https://nl.wikipedia.org/wiki/Amsterdam_(schip,_1990)',
    modifications:
      'Original texture-free model of the 1990 replica East Indiaman at the Scheepvaartmuseum jetty: hull plan, stem, transom and mast stations traced from the PDOK 2026 aerial photo (CC BY 4.0); heights, paint bands, red-lidded gunports, stern windows, quarter galleries, lion figurehead, lateen mizzen and the crossed yards from Gemeente Amsterdam panoramas 2017-2025 (CC BY 4.0). Rigging simplified (shrouds, ratlines, stays, lifts; no running rigging). No imported mesh or photo pixels.',
    materialOverrides: {
      copper: '#6e4632',
      blue: '#3f4954',
      gold: '#d6a940',
      red: '#a9352c',
      dark: '#26221f',
      concrete: '#8f8471',
      ochre: '#7d5a3a',
      slate: '#2e2a26',
      stone: '#e2d8c0',
      green: '#3f6058',
      glass: '#3d4c57',
      frame: '#ece6d6',
      brick: '#7a3a2c',
      greyBrick: '#221d1a',
    },
    galleryView: { theta: 2.3, phi: 1.25 },
  },
  {
    id: 'pollux',
    name: 'Pollux (three-masted bark, 1940)',
    // No POI and nothing drawn at the 2026 berth (west end of the NDSM wharf): nothing to suppress.
    suppressOsmIds: [],
    sourceUrl: 'https://warshipsresearch.blogspot.com/2015/11/dutch-3-mast-bark-pollux-1940.html',
    modifications:
      'Original texture-free model of the 1940 training bark, placed where the PDOK 2026 aerial photo (CC BY 4.0) shows her, at the west end of the NDSM wharf; hull plan, stem and bowsprit traced from that photo. Paint (dark green hull, yellow sheer stripe, red boot topping, gilded trailboards), deckhouses, yellow lower masts and lower yards, brown upper spars and the gaff mizzen from Gemeente Amsterdam panorama 2025-09-16 (CC BY 4.0). Rigging simplified (shrouds, ratlines, stays, lifts; no running rigging, sails furled). No imported mesh or photo pixels.',
    materialOverrides: {
      green: '#1f3f31',
      gold: '#d9b43a',
      red: '#9c3a2e',
      stone: '#ebe7dd',
      dark: '#2f261f',
      brick: '#74382c',
      concrete: '#b3a990',
      slate: '#2b2925',
      glass: '#33404a',
      frame: '#efece4',
      greyBrick: '#1f1c1a',
      ochre: '#8a6a3c',
      bronze: '#c9a23a',
    },
    galleryView: { theta: 2.3, phi: 1.25 },
  },
  {
    id: 'de-ceuvel',
    name: 'De Ceuvel',
    // Sixteen boats' own BAG pand boxes. Left alone: the small pavilion NL.IMBAG.Pand.0363100012251791 (not a boat) and boat
    // NL.IMBAG.Pand.0363100012242985 on the east edge, which the houseboat line already draws (houseboat-schoonschip-south).
    suppressOsmIds: [
      'NL.IMBAG.Pand.0363100012242970', 'NL.IMBAG.Pand.0363100012242971', 'NL.IMBAG.Pand.0363100012242972',
      'NL.IMBAG.Pand.0363100012242973', 'NL.IMBAG.Pand.0363100012242974', 'NL.IMBAG.Pand.0363100012242975',
      'NL.IMBAG.Pand.0363100012242976', 'NL.IMBAG.Pand.0363100012242977', 'NL.IMBAG.Pand.0363100012242978',
      'NL.IMBAG.Pand.0363100012242979', 'NL.IMBAG.Pand.0363100012242980', 'NL.IMBAG.Pand.0363100012242981',
      'NL.IMBAG.Pand.0363100012242982', 'NL.IMBAG.Pand.0363100012242983', 'NL.IMBAG.Pand.0363100012242984',
      'NL.IMBAG.Pand.0363100012242986',
      // The houseboat extract also draws two of them as floating boats (OSM houseboat ways on the same ground).
      'w294351817', 'w294351818',
    ],
    sourceUrl: 'https://deceuvel.nl/',
    modifications:
      'Original texture-free ensemble of sixteen of the seventeen houseboats on land at De Ceuvel: each boat on its BAG pand outline (Kadaster BAG, CC0) with its BAG height, roof kind (solar panels, plain, planted, glass) read from the PDOK 2026 aerial photo (CC BY 4.0). Walls follow the common type (black steel hull, timber-clad cabin, window band) because willows hide the boats from every street panorama. No imported mesh or photo pixels.',
    materialOverrides: {
      slate: '#2a2b2c',
      red: '#6d2f26',
      blue: '#2f3d4a',
      concrete: '#8b8579',
      ochre: '#8a6440',
      copper: '#6b4a33',
      green: '#4f6347',
      stone: '#d9d3c4',
      brick: '#7d3b2e',
      dark: '#3a352f',
      glass: '#2f3a42',
      canopyGlass: '#a9c3c9',
      frame: '#e9e6dc',
      bronze: '#27344a',
    },
    galleryView: { theta: 2.3, phi: 1.0 },
  },
  {
    id: 'bunkerstation-slurink',
    name: 'Bunkerstation Slurink',
    // The pontoon's own OSM houseboat way, drawn today as a generic 3.2 m houseboat box.
    suppressOsmIds: ['w280034281'],
    sourceUrl: 'https://www.openstreetmap.org/way/280034281',
    modifications:
      'Original texture-free model of the fuel bunker pontoon at Zeeburg on its OSM outline: plan, deckhouse, white block, roof gear, pump island and terrace from the PDOK 2026 aerial photo (CC BY 4.0); heights and windows from Gemeente Amsterdam panorama 2025-09-25 (CC BY 4.0). No lettering. No imported mesh or photo pixels.',
    materialOverrides: {
      slate: '#3b3f42',
      concrete: '#bfc0bb',
      stone: '#eceae4',
      glass: '#33404a',
      frame: '#e8e8e4',
      red: '#d4572a',
      ochre: '#8a6a48',
      greyBrick: '#4a4e52',
    },
    galleryView: { theta: 2.3, phi: 1.2 },
  },
];

type Entry = Record<string, unknown>;

export function catalogueEntry(boat: OneOffBoat): Entry {
  const raw = JSON.parse(fs.readFileSync(`scripts/landmarks/${boat.id}-footprints.json`, 'utf8')) as {
    centre: [number, number];
    ring?: [number, number][];
    bow?: [number, number];
    stern?: [number, number];
    lngLatRing?: [number, number][];
    /** Ensembles: one outline per member, native and lng/lat. */
    boats?: { ring: [number, number][] }[];
    lngLatRings?: [number, number][][];
    source: string;
  };
  const fp = { ...raw, ring: raw.ring ?? (raw.boats ?? []).flatMap(b => b.ring) };
  // Length and heading from the bow -> stern axis when there is one, else from the ring's extent.
  let heading = 0;
  let length = 0;
  let width = 0;
  if (fp.bow && fp.stern) {
    const dx = fp.stern[0] - fp.bow[0];
    const dz = fp.stern[1] - fp.bow[1];
    length = Math.hypot(dx, dz);
    const ux = dx / length;
    const uz = dz / length;
    heading = ((Math.atan2(ux, -uz) * 180) / Math.PI + 360) % 360;
    const ts = fp.ring.map(([x, z]) => x * uz - z * ux);
    width = Math.max(...ts) - Math.min(...ts);
  } else {
    const xs = fp.ring.map(p => p[0]);
    const zs = fp.ring.map(p => p[1]);
    length = Math.max(...xs) - Math.min(...xs);
    width = Math.max(...zs) - Math.min(...zs);
  }
  return {
    id: boat.id,
    name: boat.name,
    category: 'landmark',
    ...(boat.landmarkId ? { landmarkId: boat.landmarkId } : {}),
    modelUrl: `./models/${boat.id}.glb`,
    suppressOsmIds: boat.suppressOsmIds,
    spatialSuppression: false,
    footprint: {
      centre: fp.centre,
      headingDegrees: Number(heading.toFixed(1)),
      lengthMetres: Number(length.toFixed(2)),
      widthMetres: Number(width.toFixed(2)),
    },
    surveyed: { anchor: fp.centre, northOffsetDegrees: 0, source: fp.source },
    groundAltitudeMetres: 0,
    facingOffsetDegrees: 0,
    ...(boat.galleryView ? { galleryView: boat.galleryView } : {}),
    materialOverrides: boat.materialOverrides,
    attribution: {
      title: boat.name,
      author: 'Map Recall',
      sourceUrl: boat.sourceUrl,
      licence: 'CC BY 4.0',
      licenceUrl: 'https://creativecommons.org/licenses/by/4.0/',
      modifications: boat.modifications,
    },
    buildingFootprint: fp.lngLatRings
      ? { type: 'MultiPolygon', coordinates: fp.lngLatRings.map(r => [r]) }
      : { type: 'Polygon', coordinates: [fp.lngLatRing] },
  };
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('register-oneoff-boats.ts')) {
  const catalogue: Entry[] = JSON.parse(fs.readFileSync(CATALOGUE_PATH, 'utf8'));
  for (const boat of ONE_OFF_BOATS) {
    const entry = catalogueEntry(boat);
    const i = catalogue.findIndex(c => c.id === boat.id);
    if (i >= 0) catalogue[i] = entry;
    else catalogue.push(entry);
  }
  fs.writeFileSync(CATALOGUE_PATH, JSON.stringify(catalogue, null, 2) + '\n');
  console.log(`Registered ${ONE_OFF_BOATS.map(b => b.id).join(', ')} in ${CATALOGUE_PATH}.`);
}
