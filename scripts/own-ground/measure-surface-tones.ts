// How light each kind of ground is in the sun, on the city's aerial photo (the numbers behind groundLight.ts keepsLift).
//
//   node --import tsx scripts/own-ground/measure-surface-tones.ts [--places=45] [--seed=5]
//
// Random places across the built city, one per 700 m square; at each, 120 m of the PDOK 8 cm orthophoto under the BGT's
// road, pavement and green polygons (api.data.amsterdam.nl). A polygon counts its sunlit pixels: those near its 85th
// percentile in luma, so shade falls away below and cars and paint above. Prints the median per use and surface.
import fs from 'node:fs';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';
import sharp from 'sharp';

const arg = (k: string, d: number) => Number(process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d);
const PLACES = arg('places', 45), HALF_M = 60, PX = 1200, MIN_PX = 900, MIN_LIT_PX = 400, MIN_POLYGONS = 6, EDGE_PX = 9;
const TILES = 'public/data/extracts/amsterdam/building-tiles/14', LAYERS = ['wegdelen', 'ondersteunendewegdelen', 'begroeideterreindelen', 'onbegroeideterreindelen'];
let state = arg('seed', 5);
const rnd = () => { state = (state * 1664525 + 1013904223) >>> 0; return state / 2 ** 32; };
const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[xs.length >> 1];
const luma = (r: number, g: number, b: number) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

async function get(url: string): Promise<Buffer> {
  for (let k = 0; ; k++) try {
    const r = await fetch(url, { headers: { 'user-agent': 'ground-tones' }, signal: AbortSignal.timeout(40_000) });
    if (!r.ok) throw new Error(`${r.status} ${url}`);
    return Buffer.from(await r.arrayBuffer());
  } catch (e) { if (k === 2) throw e; }
}
type Feature = { properties: Record<string, string | number | null>; geometry: { type: string; coordinates: number[][][] } | null };
type Sample = { kind: string; lit: [number, number, number] };

async function samples([lng, lat]: [number, number]): Promise<Sample[]> {
  const dl = HALF_M / 111_240, dg = HALF_M / 67_950, box = [lat - dl, lng - dg, lat + dl, lng + dg], out: Sample[] = [];
  const photo = await sharp(await get(`https://service.pdok.nl/hwh/luchtfotorgb/wms/v1_0?service=WMS&version=1.3.0&request=GetMap&layers=Actueel_orthoHR&styles=&crs=EPSG:4326&bbox=${box}&width=${PX}&height=${PX}&format=image/png`)).removeAlpha().raw().toBuffer();
  for (const layer of LAYERS) {
    const { features } = JSON.parse((await get(`https://api.data.amsterdam.nl/v1/wfs/bgt?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&TYPENAMES=app:${layer}&COUNT=600&OUTPUTFORMAT=geojson&SRSNAME=EPSG:4326&BBOX=${box},urn:ogc:def:crs:EPSG::4326`)).toString()) as { features: Feature[] };
    for (const { properties: p, geometry: g } of features) {
      if (p.object_eindtijd || p.relatieve_hoogteligging || g?.type !== 'Polygon') continue;
      const d = g.coordinates.map(ring => `M${ring.map(([x, y]) => `${((x - box[1]) / (box[3] - box[1]) * PX).toFixed(1)},${((box[2] - y) / (box[2] - box[0]) * PX).toFixed(1)}`).join('L')}Z`).join('');
      const mask = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${PX}" height="${PX}"><rect width="100%" height="100%"/><path d="${d}" fill="#fff" fill-rule="evenodd" stroke="#000" stroke-width="${EDGE_PX}"/></svg>`)).extractChannel(0).raw().toBuffer();
      const px: number[] = [];
      for (let i = 0; i < mask.length; i++) if (mask[i] > 200) px.push(i * 3);
      if (px.length < MIN_PX) continue;
      const y = px.map(i => luma(photo[i], photo[i + 1], photo[i + 2])), high = [...y].sort((a, b) => a - b)[Math.floor(y.length * 0.85)];
      const lit = px.filter((_, k) => y[k] > high - 25 && y[k] < high + 12);
      if (lit.length >= MIN_LIT_PX) out.push({ kind: [p.bgt_functie, p.bgt_fysiek_voorkomen, p.plus_fysiek_voorkomen].filter(v => v && v !== 'onbekend').join(', '), lit: [0, 1, 2].map(c => median(lit.map(i => photo[i + c]))) as [number, number, number] });
    }
  }
  return out;
}

const squares = new Map<string, [number, number]>();
for (const x of fs.readdirSync(TILES)) for (const file of fs.readdirSync(path.join(TILES, x))) for (const f of JSON.parse(gunzipSync(fs.readFileSync(path.join(TILES, x, file))).toString()).features) {
  const c = f.geometry.coordinates, [lng, lat] = (f.geometry.type === 'MultiPolygon' ? c[0][0][0] : c[0][0]) as [number, number], key = `${Math.round(lat / 0.0063)},${Math.round(lng / 0.0103)}`;
  if (!squares.has(key)) squares.set(key, [lng, lat]);
}
const all = [...squares.values()], places = Array.from({ length: Math.min(PLACES, all.length) }, () => all.splice(Math.floor(rnd() * all.length), 1)[0]);
const found: Sample[] = [];
await Promise.all(Array.from({ length: 6 }, async () => { for (let p; (p = places.pop());) try { found.push(...await samples(p)); } catch (e) { console.error(`no data: ${e}`); } }));
const kinds = Map.groupBy(found, s => s.kind);
for (const [kind, s] of [...kinds].sort((a, b) => b[1].length - a[1].length)) if (s.length >= MIN_POLYGONS) {
  const rgb = [0, 1, 2].map(c => median(s.map(v => v.lit[c])));
  console.log(`${String(s.length).padStart(4)}  luma ${Math.round(luma(rgb[0], rgb[1], rgb[2]))}  rgb ${rgb}  ${kind}`);
}
