/** Adds / refreshes the raadhuis-nieuwer-amstel entry of manualCatalogue.json from
 *  raadhuis-nieuwer-amstel-spec.json and raadhuis-nieuwer-amstel-footprints.json (idempotent):
 *  `node --import tsx scripts/landmarks/raadhuis-nieuwer-amstel-register.ts`. */
import fs from 'node:fs';

const CAT = 'src/canalRecall/landmarks/manualCatalogue.json';
const spec = JSON.parse(fs.readFileSync('scripts/landmarks/raadhuis-nieuwer-amstel-spec.json', 'utf8'));
const fp = JSON.parse(fs.readFileSync('scripts/landmarks/raadhuis-nieuwer-amstel-footprints.json', 'utf8'));
const catalogue = JSON.parse(fs.readFileSync(CAT, 'utf8')) as {id: string}[];
const ring: [number, number][] = fp.nativeRing;

let best = {area: Infinity, ang: 0, w: 0, l: 0, cx: 0, cz: 0};
for (let deg = 0; deg < 180; deg += 0.5) {
  const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  const u = ring.map(p => p[0] * c + p[1] * s), v = ring.map(p => -p[0] * s + p[1] * c);
  const w = Math.max(...u) - Math.min(...u), l = Math.max(...v) - Math.min(...v);
  if (w * l < best.area) {
    best = {
      area: w * l, ang: a, w, l,
      cx: ((Math.max(...u) + Math.min(...u)) / 2) * c - ((Math.max(...v) + Math.min(...v)) / 2) * s,
      cz: ((Math.max(...u) + Math.min(...u)) / 2) * s + ((Math.max(...v) + Math.min(...v)) / 2) * c,
    };
  }
}

const [aLng, aLat] = fp.anchor as [number, number];
const mPerLat = 111320, mPerLng = 111320 * Math.cos(aLat * Math.PI / 180);
const long = Math.max(best.w, best.l), short = Math.min(best.w, best.l);
const dir = best.w >= best.l ? [Math.cos(best.ang), Math.sin(best.ang)] : [-Math.sin(best.ang), Math.cos(best.ang)];
const heading = Math.round(((Math.atan2(dir[0], -dir[1]) * 180 / Math.PI) % 180 + 180) % 180);

const coords = ring.map(([x, z]) => [
  Math.round((aLng + x / mPerLng) * 1e7) / 1e7,
  Math.round((aLat - z / mPerLat) * 1e7) / 1e7,
]);
coords.push(coords[0]);

const entry = {
  id: spec.id,
  name: spec.name,
  modelUrl: `./models/${spec.id}.glb`,
  // The two pieces of the neighbouring block (cut open by its passage) that stand inside the model's courtyard wing.
  suppressOsmIds: ['NL.IMBAG.Pand.0363100012131061', 'passage:NL.IMBAG.Pand.0363100012246234:4', 'passage:NL.IMBAG.Pand.0363100012246234:8'],
  spatialSuppression: false,
  footprint: {
    centre: [Math.round((aLng + best.cx / mPerLng) * 1e7) / 1e7, Math.round((aLat - best.cz / mPerLat) * 1e7) / 1e7],
    headingDegrees: heading,
    lengthMetres: Math.round(long * 10) / 10,
    widthMetres: Math.round(short * 10) / 10,
  },
  surveyed: {anchor: fp.anchor, northOffsetDegrees: 0, source: spec.surveyedSource},
  groundAltitudeMetres: 0,
  facingOffsetDegrees: 0,
  heightMetres: spec.heightMetres,
  galleryView: spec.galleryView,
  bagYear: spec.bagYear,
  partyWallBearings: spec.partyWallBearings,
  partyWallNote: spec.partyWallNote,
  materialOverrides: spec.materialOverrides,
  attribution: spec.attribution,
  buildingFootprint: {type: 'Polygon', coordinates: [coords]},
};

const i = catalogue.findIndex(c => c.id === entry.id);
if (i >= 0) catalogue[i] = entry; else catalogue.push(entry);
fs.writeFileSync(CAT, JSON.stringify(catalogue, null, 2) + '\n');
console.log(`${i >= 0 ? 'updated' : 'added'} ${entry.id}: centre ${entry.footprint.centre}, heading ${heading}, ${entry.footprint.lengthMetres} x ${entry.footprint.widthMetres} m`);
