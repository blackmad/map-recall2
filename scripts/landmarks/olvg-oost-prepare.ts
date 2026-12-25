/**
 * OLVG Oost (BAG 0363100012124921) plan source: the 3DBAG LoD2.2 shell (CC BY 4.0) around the anchor the placed model already uses.
 *
 *   curl -o <shell.json> https://api.3dbag.nl/collections/pand/items/NL.IMBAG.Pand.0363100012124921
 *   node --import tsx scripts/landmarks/olvg-oost-prepare.ts <shell.json>
 *
 * Writes scripts/landmarks/olvg-oost-footprints.json: x true east, z south, y up from the 3DBAG ground, metres.
 */
import fs from 'node:fs';
import {rdToLngLat} from '../../src/canalRecall/rdCoordinates.ts';
import {nativeVertices, shellSurfaces} from './bag-shell-parts.ts';

const PAND = '0363100012124921', ANCHOR = [4.9153, 52.3582], RD0 = [122100, 485900];
const d = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const ground = d.feature.CityObjects[`NL.IMBAG.Pand.${PAND}`].attributes.b3_h_maaiveld as number;
const r2 = (v: number) => Math.round(v * 100) / 100, lon = 111320 * Math.cos(ANCHOR[1] * Math.PI / 180);
const move = (p: number[]) => { const [x, y] = rdToLngLat(RD0[0] + p[0], RD0[1] - p[2]); return [r2((x - ANCHOR[0]) * lon), r2(p[1]), r2((ANCHOR[1] - y) * 110574)]; };
const verts = nativeVertices(d.feature, d.metadata.transform, [RD0[0], RD0[1]], ground);
const surfaces = shellSurfaces(d.feature, PAND, verts).filter(s => s.type === 'RoofSurface').map(s => ({type: s.type, rings: s.rings.map((r: number[][]) => r.map(move))}));
fs.writeFileSync('scripts/landmarks/olvg-oost-footprints.json', JSON.stringify({id: 'olvg-oost', bagId: PAND, anchor: ANCHOR, groundNAP: ground,
  sources: {shell: `https://api.3dbag.nl/collections/pand/items/NL.IMBAG.Pand.${PAND} (3DBAG, CC BY 4.0, fetched 2026-12-22)`}, surfaces}) + '\n');
console.log('ground', ground, 'roof surfaces', surfaces.length);
