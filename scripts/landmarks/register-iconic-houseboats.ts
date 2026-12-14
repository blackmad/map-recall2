import fs from 'node:fs';
import { ICONIC_HOUSEBOATS } from './iconic-houseboats-builder';
import { fitBoatFrame } from './houseboat-kit';

const HOUSEBOATS_PATH = 'public/data/extracts/amsterdam/houseboats.json';
const FOOTPRINTS_OUT = 'scripts/landmarks/iconic-houseboats-footprints.json';
const CATALOGUE_PATH = 'src/canalRecall/landmarks/manualCatalogue.json';

type Boat = { id: string; ring: [number, number][]; name?: string };
const { boats }: { boats: Boat[] } = JSON.parse(fs.readFileSync(HOUSEBOATS_PATH, 'utf8'));
const byId = new Map(boats.map(b => [b.id, b]));

const footprints: Record<string, { osmId: string; centre: [number, number]; ring: [number, number][] }> = {};
const catalogue: any[] = JSON.parse(fs.readFileSync(CATALOGUE_PATH, 'utf8'));
const catIndex = new Map(catalogue.map((c, i) => [c.id, i]));

for (const spec of ICONIC_HOUSEBOATS) {
  const boat = byId.get(spec.osmId);
  if (!boat) throw new Error(`Missing OSM boat ${spec.osmId} for ${spec.id}`);
  const lngs = boat.ring.map(p => p[0]);
  const lats = boat.ring.map(p => p[1]);
  const cx = Number(((Math.min(...lngs) + Math.max(...lngs)) / 2).toFixed(7));
  const cy = Number(((Math.min(...lats) + Math.max(...lats)) / 2).toFixed(7));
  const kx = 111_320 * Math.cos((cy * Math.PI) / 180);
  const ky = 110_540;
  // Native east/south metres from footprint centre (same convention as houseboat-museum-footprints.json)
  const localRing: [number, number][] = boat.ring.map(([lng, lat]) => [
    Number(((lng - cx) * kx).toFixed(3)),
    Number((-(lat - cy) * ky).toFixed(3)),
  ]);
  footprints[spec.id] = { osmId: spec.osmId, centre: [cx, cy], ring: localRing };

  // Minimum-area oriented bounding box (avoids diagonal skew on rectangular arks and wide barges)
  const frame = fitBoatFrame(localRing);
  const headingDegrees = Number((((Math.atan2(frame.ux, -frame.uz) * 180) / Math.PI + 360) % 360).toFixed(1));

  const isMondrian = spec.id === 'houseboat-mondrian-bilderdijk';
  const isLightOrVeronica = spec.id === 'houseboat-lightship' || spec.id === 'houseboat-veronica';
  const isOxblood = spec.id === 'houseboat-haddock';
  const isPoezenOrDoris = spec.id === 'houseboat-poezenboot' || spec.id === 'houseboat-doris';
  const isCorten = spec.id === 'houseboat-nessy' || spec.id === 'houseboat-waternet-office';

  const entry: Record<string, unknown> = {
    id: spec.id,
    name: spec.name,
    category: 'houseboat',
    ...(spec.id === 'houseboat-bonte-zwaan'
      ? {
          status: 'held',
          heldReason: 'Superseded by de-bonte-zwaan (panorama-measured Haparandadam 7 model on BAG 0363100012240915)',
        }
      : {}),
    landmarkId: `iconic_${spec.id}`,
    modelUrl: `./models/${spec.id}.glb`,
    suppressOsmIds: [spec.osmId],
    spatialSuppression: false,
    footprint: {
      centre: [cx, cy],
      headingDegrees,
      lengthMetres: Number(frame.L.toFixed(2)),
      widthMetres: Number(frame.W.toFixed(2)),
    },
    surveyed: {
      anchor: [cx, cy],
      northOffsetDegrees: 0,
      source: `OSM building=houseboat ${spec.osmId}; native east/south metres, scale 1.`,
    },
    groundAltitudeMetres: 0,
    facingOffsetDegrees: 0,
    materialOverrides: {
      dark: '#1d2227',
      white: '#f4f1e8',
      stone: '#ece8dd',
      concrete: '#929590',
      glass: '#3f5a6e',
      canopyGlass: '#58768a',
      slate: '#3e444a',
      frame: '#eeeae0',
      brick: '#a4563f',
      greyBrick: '#383e45',
      bronze: '#9c7a3c',
      red: isMondrian ? '#d62822' : isLightOrVeronica ? '#cc2922' : isOxblood ? '#7e2a24' : '#b83227',
      blue: isMondrian ? '#1d4ea6' : '#234975',
      gold: isMondrian ? '#f4c825' : '#dfb13b',
      green: isPoezenOrDoris ? '#2f6444' : '#53824b',
      ochre: spec.id === 'houseboat-waternet-office' ? '#c59b57' : '#ad783e',
      copper: isCorten ? '#964a28' : '#8f4627',
    },
    attribution: {
      title: spec.name,
      author: 'Map Recall',
      sourceUrl: spec.sourceUrl,
      licence: 'CC BY 4.0',
      licenceUrl: 'https://creativecommons.org/licenses/by/4.0/',
      modifications: `Original texture-free houseboat model on OSM ${spec.osmId} outline: ${spec.description}`,
    },
    buildingFootprint: {
      type: 'Polygon',
      coordinates: [boat.ring],
    },
  };

  const existing = catIndex.get(spec.id);
  if (existing !== undefined) catalogue[existing] = entry;
  else {
    catIndex.set(spec.id, catalogue.length);
    catalogue.push(entry);
  }

  const inventory = {
    schemaVersion: 1,
    id: spec.id,
    pand: spec.osmId,
    signature: ['hull-1'],
    walls: [
      {
        tag: 'hull',
        bearing: headingDegrees,
        lengthM: Number(frame.L.toFixed(1)),
        centre: [cx, cy],
        evidence: 'inferred',
        checked: true,
        items: [
          {
            id: 'hull-1',
            kind: 'other',
            description: spec.description,
            where: 'hull, cabin and signature superstructure',
            approxSizeM: [Number(frame.L.toFixed(1)), Number((spec.hullHeight + spec.cabinHeight).toFixed(1))],
            plan: 'modelled',
            seenIn: spec.sourceUrl,
          },
        ],
      },
    ],
  };
  fs.writeFileSync(`scripts/landmarks/${spec.id}-inventory.json`, JSON.stringify(inventory, null, 2) + '\n');
}

fs.writeFileSync(FOOTPRINTS_OUT, JSON.stringify(footprints, null, 2) + '\n');
fs.writeFileSync(CATALOGUE_PATH, JSON.stringify(catalogue, null, 2) + '\n');
console.log(`Wrote ${FOOTPRINTS_OUT} and updated ${CATALOGUE_PATH} (${ICONIC_HOUSEBOATS.length} iconic houseboats).`);
