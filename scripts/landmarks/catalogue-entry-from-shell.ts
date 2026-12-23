/**
 * Union a bespoke landmark's manualCatalogue.json entry from its spec and its bag-shell-prepare.ts footprints (2026-11-15).
 *
 *   node --import tsx scripts/landmarks/catalogue-entry-from-shell.ts <id> [--heading=<deg>]
 *
 * Reads scripts/landmarks/<id>-spec.json (name, landmarkId?, heightMetres, galleryView, materialOverrides, attribution,
 * surveyedSource) and scripts/landmarks/<id>-footprints.json (anchor, anchorRD, nativeRing, bagId), writes the entry with
 * `suppressOsmIds: [NL.IMBAG.Pand.<bagId>]`, the footprint extents of the native ring, `bagYear` from the brief facts when
 * given in the spec, and `buildingFootprint` (the BAG ring in WGS84, for check:osm-under-models). Union by id, indent 1.
 * A spec with `pandPart: {ring, note}` (the model stands on part of the pand; src/canalRecall/landmarks/pandParts.ts)
 * gets `pandParts`, suppresses the `landmark-part:` feature instead of the pand, and its footprint is clipped to the ring.
 * A model over several whole panden (footprints `extraBagIds` + `nativeRings`, one ring per pand in the anchor's frame, e.g.
 * pentagon-prepare.ts) suppresses every pand and gets a MultiPolygon footprint; extents span all rings. Absent = unchanged.
 * `extraSuppressOsmIds` in the spec appends tile features that draw the same building from OSM instead of BAG (De Walvis: the
 * OSM relation and its passage parts; the pand is not in the building tiles). Absent = unchanged.
 */
import fs from 'node:fs';
import {rdToLngLat} from '../../src/canalRecall/facade/rdNew.ts';
import {clipToParts, fullPand, partFeatureId, type LngLat, type PandPart} from '../../src/canalRecall/landmarks/pandParts.ts';

const id = process.argv[2];
if (!id) throw new Error('usage: catalogue-entry-from-shell.ts <id> [--heading=<deg>]');
const heading = Number(process.argv.find(a => a.startsWith('--heading='))?.slice(10) ?? 0);
const spec = JSON.parse(fs.readFileSync(`scripts/landmarks/${id}-spec.json`, 'utf8'));
const src = JSON.parse(fs.readFileSync(`scripts/landmarks/${id}-footprints.json`, 'utf8'));
const r7 = (v: number) => Math.round(v * 1e7) / 1e7;
// A landmark on part of its pand (spec `pandPart: {ring, note}`, lng/lat): the entry declares `pandParts`, hides the
// `landmark-part:` feature cut-landmark-parts.ts makes, and its footprint is the pand clipped to the ring.
const part: PandPart | null = spec.pandPart ? {pand: fullPand(String(src.bagId)), ring: spec.pandPart.ring, ...(spec.pandPart.note ? {note: spec.pandPart.note} : {}), ...(spec.pandPart.rest ? {rest: spec.pandPart.rest} : {})} : null;
const toLL = (ring: number[][]) => ring.map(p => { const [lng, lat] = rdToLngLat({x: src.anchorRD[0] + p[0], y: src.anchorRD[1] - p[1]}); return [r7(lng), r7(lat)] as LngLat; });
const full = toLL(src.nativeRing as number[][]);
const extraIds: string[] = !spec.pandPart && Array.isArray(src.extraBagIds) ? src.extraBagIds.map(String) : [];
const allRings: number[][][] = extraIds.length ? src.nativeRings : [src.nativeRing];
const closeRing = (r: number[][]) => (r[0][0] !== r.at(-1)![0] || r[0][1] !== r.at(-1)![1] ? [...r, [...r[0]]] : r);
const ll: number[][] = part ? clipToParts([full], [part])[0].map(([x, y]) => [r7(x), r7(y)]) : full;
if (ll[0][0] !== ll.at(-1)![0] || ll[0][1] !== ll.at(-1)![1]) ll.push([...ll[0]]);
// Extents in the native frame (x east, z south, metres from the anchor).
const kx = 111_320 * Math.cos(src.anchor[1] * Math.PI / 180), kz = 110_540;
const xs = part ? ll.map(p => (p[0] - src.anchor[0]) * kx) : allRings.flat().map(p => p[0]);
const zs = part ? ll.map(p => (src.anchor[1] - p[1]) * kz) : allRings.flat().map(p => p[1]);
const entry: Record<string, unknown> = {
  id, name: spec.name, ...(spec.landmarkId ? {landmarkId: spec.landmarkId} : {}),
  modelUrl: `./models/${id}.glb`,
  suppressOsmIds: [part ? partFeatureId(id, part.pand) : `NL.IMBAG.Pand.${src.bagId}`, ...extraIds.map(p => `NL.IMBAG.Pand.${p}`), ...((spec.extraSuppressOsmIds ?? []) as string[])],
  ...(part ? {pandParts: [part]} : {}),
  spatialSuppression: false,
  footprint: {centre: src.anchor, headingDegrees: heading, lengthMetres: Math.round((Math.max(...zs) - Math.min(...zs)) * 10) / 10, widthMetres: Math.round((Math.max(...xs) - Math.min(...xs)) * 10) / 10},
  // spec `northOffsetDegrees`: the native frame is the RD grid, which runs 0.41 deg off true north here; a row tens of metres long
  // parts from its neighbours at the ends without it (-0.41 for Amsterdam)
  surveyed: {anchor: src.anchor, northOffsetDegrees: typeof spec.northOffsetDegrees === 'number' ? spec.northOffsetDegrees : 0, source: spec.surveyedSource},
  // spec `groundAltitudeMetres`: a shell whose 3DBAG maaiveld lies below the street (a sunken court or basement read as
  // the pand's ground, Reade on the Overtoom 2026-12-12) is sunk by that much so its street wall stands on the pavement
  groundAltitudeMetres: typeof spec.groundAltitudeMetres === 'number' ? spec.groundAltitudeMetres : 0, facingOffsetDegrees: 0,
  heightMetres: spec.heightMetres, galleryView: spec.galleryView,
  ...(spec.bagYear ? {bagYear: spec.bagYear} : {}),
  materialOverrides: spec.materialOverrides, attribution: spec.attribution,
  buildingFootprint: extraIds.length ? {type: 'MultiPolygon', coordinates: allRings.map(r => [closeRing(toLL(r))])} : {type: 'Polygon', coordinates: [ll]},
};
const cat = 'src/canalRecall/landmarks/manualCatalogue.json';
// Textual union: the file carries Python-style floats (`8.0`) a JSON round trip would rewrite, so replace or append only this entry.
let text = fs.readFileSync(cat, 'utf8');
const list = JSON.parse(text) as {id: string}[];
// some entries are indented by one space a level, some by two: an entry keeps its own
const pad = (new RegExp(`\\n( +)"id": ${JSON.stringify(id)},`).exec(text)?.[1] ?? '  ').slice(0, -1).length > 1 ? '  ' : ' ';
const body = JSON.stringify(entry, null, pad.length).split('\n').map(l => pad + l).join('\n');
const at = list.findIndex(e => e.id === id);
if (at >= 0) {
  // entries are top-level objects opened by '{' and closed by '}' at that indent; find this one by its id line
  const start = text.lastIndexOf(`\n${pad}{\n`, text.indexOf(`\n${pad}${pad}"id": ${JSON.stringify(id)},`));
  const end = text.indexOf(`\n${pad}}`, start + 3) + pad.length + 2;
  text = text.slice(0, start + 1) + body + text.slice(end);
} else {
  const m = /\n {1,2}\}(?=\s*\]\s*$)/.exec(text);
  if (!m) throw new Error('catalogue-entry-from-shell: could not locate closing entry');
  const endPos = m.index + m[0].length;
  text = text.slice(0, endPos) + ',\n' + body + text.slice(endPos);
}
JSON.parse(text);
fs.writeFileSync(cat, text);
console.log(at >= 0 ? 'updated' : 'added', id);
