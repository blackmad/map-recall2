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
];

type Entry = Record<string, unknown>;

export function catalogueEntry(boat: OneOffBoat): Entry {
  const fp = JSON.parse(fs.readFileSync(`scripts/landmarks/${boat.id}-footprints.json`, 'utf8')) as {
    centre: [number, number];
    ring: [number, number][];
    bow?: [number, number];
    stern?: [number, number];
    lngLatRing: [number, number][];
    source: string;
  };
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
    buildingFootprint: { type: 'Polygon', coordinates: [fp.lngLatRing] },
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
