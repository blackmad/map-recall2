/**
 * Writes the Tweede Leliedwarsstraat 18-24 sight-test fixture (src/canalRecall/blockFace/fixtures/leliedwars-sight.json):
 * the face's spans, the 3DBAG outlines within 45 m of its fronts, and the panoramas the 2026-11-30 strip used or now uses.
 *   node --import tsx scripts/block-face/lean/r6/sight-fixture.ts
 */
import fs from 'node:fs';
import {threeDBagBbox} from '../../three-d-bag-source.ts';
import {footprintsOf} from '../../../../src/canalRecall/blockFace/strip.ts';
import {listPanos} from '../../../pand-reference/select.ts';
import {lngLatToRd} from '../../../../src/canalRecall/facade/rdNew.ts';

const dir = 'scripts/block-face/faces/leliedwars-18-24', disc = JSON.parse(fs.readFileSync(`${dir}/discovery.json`, 'utf8'));
const spans = disc.members.map((id: string) => { const f = JSON.parse(fs.readFileSync(`${dir}/pands/${id}/facts.json`, 'utf8')).fronts[0]; return {pandId: id, a: f.endpointsRD[0], b: f.endpointsRD[1], normal: f.outwardNormalRD}; });
const pts = spans.flatMap((s: any) => [s.a, s.b]), m = 45;
const lo = [Math.min(...pts.map((p: any) => p[0])) - m, Math.min(...pts.map((p: any) => p[1])) - m], hi = [Math.max(...pts.map((p: any) => p[0])) + m, Math.max(...pts.map((p: any) => p[1])) + m];
const r2 = (v: number) => +v.toFixed(2);
const footprints = footprintsOf(await threeDBagBbox(lo as any, hi as any)).filter(f => f.rings[0].some(p => p[0] >= lo[0] && p[0] <= hi[0] && p[1] >= lo[1] && p[1] <= hi[1])).map(f => ({pandId: f.pandId, rings: f.rings.map(r => r.map(p => [r2(p[0]), r2(p[1])]))}));
const want = ['b_20241216_0911_Track26_Sphere_00064', 'b_20241216_0911_Track26_Sphere_00065', 'b_20241216_0911_Track26_Sphere_00066', 'TMX7316010203-001674_pano_0000_000563', 'TMX7316010203-001674_pano_0000_000680', 'TMX7316010203-002950_pano_0002_000278', 'TMX7316010203-002043_pano_0000_003070', 'TMX7316010203-000076_pano_0000_002261'];
const mid = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2];
const panos = (await listPanos({x: mid[0], y: mid[1]}, 80)).filter((p: any) => want.includes(p.pano_id)).map((p: any) => { const rd = lngLatToRd([p.geometry.coordinates[0], p.geometry.coordinates[1]]); return {panoId: p.pano_id, timestamp: p.timestamp, rd: [r2(rd.x), r2(rd.y)]}; });
fs.writeFileSync('src/canalRecall/blockFace/fixtures/leliedwars-sight.json', JSON.stringify({source: '3DBAG (CC BY 4.0) outlines and Gemeente Amsterdam panorama positions (CC BY 4.0), fetched 2026-11-30', spans, footprints, panos}) + '\n');
console.log(footprints.length, 'footprints', panos.length, 'panos', panos.map((p: any) => p.panoId.slice(-12)));
