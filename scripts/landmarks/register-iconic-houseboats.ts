import fs from 'node:fs';
import { ICONIC_HOUSEBOATS } from './iconic-houseboats-builder';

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

  // Principal axis for heading/length/width
  let best: [number, number, number] = [0, 1, 0];
  for (let i = 0; i < localRing.length - 1; i++) {
    for (let j = i + 1; j < localRing.length - 1; j++) {
      const d = Math.hypot(localRing[i][0] - localRing[j][0], localRing[i][1] - localRing[j][1]);
      if (d > best[2]) best = [i, j, d];
    }
  }
  const p = localRing[best[0]], q = localRing[best[1]];
  const L = best[2] || 1;
  const ux = (q[0] - p[0]) / L, uz = (q[1] - p[1]) / L;
  let minT = Infinity, maxT = -Infinity;
  for (const [x, z] of localRing) {
    const t = x * uz - z * ux;
    if (t < minT) minT = t;
    if (t > maxT) maxT = t;
  }
  const W = Math.max(2.5, maxT - minT);
  const headingDegrees = Number((((Math.atan2(ux, -uz) * 180) / Math.PI + 360) % 360).toFixed(1));

  const entry = {
    id: spec.id,
    name: spec.name,
    category: 'houseboat',
    landmarkId: `iconic_${spec.id}`,
    modelUrl: `./models/${spec.id}.glb`,
    suppressOsmIds: [spec.osmId],
    spatialSuppression: false,
    footprint: {
      centre: [cx, cy],
      headingDegrees,
      lengthMetres: Number(L.toFixed(2)),
      widthMetres: Number(W.toFixed(2)),
    },
    surveyed: {
      anchor: [cx, cy],
      northOffsetDegrees: 0,
      source: `OSM building=houseboat ${spec.osmId}; native east/south metres, scale 1.`,
    },
    groundAltitudeMetres: 0,
    facingOffsetDegrees: 0,
    materialOverrides: {
      dark: '#1d2226',
      white: '#f2efe6',
      concrete: '#969894',
      glass: '#4b6578',
      slate: '#43484d',
      frame: '#eae6dc',
      brick: '#9e533e',
      red: spec.id === 'houseboat-mondrian-bilderdijk' ? '#d42b23' : '#b83227',
      blue: spec.id === 'houseboat-mondrian-bilderdijk' ? '#1f4fa3' : '#264d7a',
      gold: '#f2c629',
      green: '#4b7a4c',
      ochre: '#b88446',
      copper: '#8f4627',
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
        lengthM: Number(L.toFixed(1)),
        centre: [cx, cy],
        evidence: 'inferred',
        checked: true,
        items: [
          {
            id: 'hull-1',
            kind: 'other',
            description: spec.description,
            where: 'hull, cabin and signature superstructure',
            approxSizeM: [Number(L.toFixed(1)), Number((spec.hullHeight + spec.cabinHeight).toFixed(1))],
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
