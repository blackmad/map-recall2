// Every pand in and around the city with a registered use and no dwelling: BAG WFS bag:pand, gebruiksdoel per pand.
//   npx tsx scripts/industrial/fetch-bag-pands.ts [--out=.cache/industrial/bag-pands.json]
// fetch-bag-uses.ts drops plain woonfunctie units and covers the woonplaats Amsterdam only, so on its own it cannot tell
// an office from a block of flats over an office. The pand layer lists every use in the building.
import fs from 'node:fs';
import path from 'node:path';

const out = process.argv.find(a => a.startsWith('--out='))?.slice(6) ?? '.cache/industrial/bag-pands.json';
const WFS = 'https://service.pdok.nl/lv/bag/wfs/v2_0', STEP = 4000, PAGE = 1000;
const like = (literal: string) => `<fes:PropertyIsLike wildCard="*" singleChar="." escapeChar="!"><fes:ValueReference>gebruiksdoel</fes:ValueReference><fes:Literal>${literal}</fes:Literal></fes:PropertyIsLike>`;
const filter = (x: number, y: number) => `<fes:Filter xmlns:fes="http://www.opengis.net/fes/2.0" xmlns:gml="http://www.opengis.net/gml/3.2"><fes:And><fes:Not>${like('*woonfunctie*')}</fes:Not>${like('*functie*')}<fes:BBOX><fes:ValueReference>geom</fes:ValueReference><gml:Envelope srsName="urn:ogc:def:crs:EPSG::28992"><gml:lowerCorner>${x} ${y}</gml:lowerCorner><gml:upperCorner>${x + STEP} ${y + STEP}</gml:upperCorner></gml:Envelope></fes:BBOX></fes:And></fes:Filter>`;

const pands: Record<string, { year: number; uses: string[]; units: number }> = {};
async function tile(x: number, y: number): Promise<void> {
  for (let start = 0; ; start += PAGE) {
    const q = new URLSearchParams({ service: 'WFS', version: '2.0.0', request: 'GetFeature', typeNames: 'bag:pand', outputFormat: 'application/json', count: String(PAGE), startIndex: String(start), sortBy: 'identificatie', propertyName: 'identificatie,bouwjaar,status,gebruiksdoel,aantal_verblijfsobjecten', filter: filter(x, y) });
    let json: { features: { properties: Record<string, unknown> }[] } | null = null;
    for (let attempt = 0; attempt < 5 && !json; attempt++) {
      try { const r = await fetch(`${WFS}?${q}`); if (r.ok) json = await r.json(); } catch { /* retry */ }
      if (!json) await new Promise(r => setTimeout(r, 2000 * (attempt + 1)));
    }
    if (!json) throw new Error(`WFS tile ${x},${y}+${start} failed`);
    for (const { properties: p } of json.features) pands[String(p.identificatie)] = { year: Number(p.bouwjaar), uses: String(p.gebruiksdoel).split(',').map(s => s.trim()).filter(Boolean), units: Number(p.aantal_verblijfsobjecten) || 0 };
    if (json.features.length < PAGE) return;
  }
}
const tiles: [number, number][] = [];
for (let x = 108000; x < 136000; x += STEP) for (let y = 474000; y < 496000; y += STEP) tiles.push([x, y]);
for (let i = 0; i < tiles.length; i += 4) await Promise.all(tiles.slice(i, i + 4).map(([x, y]) => tile(x, y)));
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify({ fetchedAt: new Date().toISOString(), source: `${WFS} bag:pand, gebruiksdoel set, without woonfunctie`, pands }));
console.log(`${Object.keys(pands).length} pands, wrote ${out}`);
