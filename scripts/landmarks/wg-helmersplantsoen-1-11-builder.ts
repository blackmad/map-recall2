import type {BuildingTools} from './cultural-builders';
import type {Front, Src, Win} from './hand-block-kit';
import {WG, buildWgWing, wgBands, wgGallery, wgSpek, wgWins} from './wg-gasthuis-kit';
import source from './wg-helmersplantsoen-1-11-footprints.json';

/**
 * Wilhelmina Gasthuis hoofdgebouw, Helmersplantsoen 1-11, the west wing (BAG pand 0363100012094934): H. Leguyt 1891-93, rijksmonument 524814
 * (lane models-kinker-wg-20261211, feedback 70948387). Massing the 3DBAG LoD2.2 shell; every wall in the shared WG style
 * (wg-gasthuis-kit.ts: speklagen, grey strings, twelve-light sashes with segmental heads in the measured storeys, INFERRED
 * where the wall has no panorama or the trees hide it). The measured front is w01-247, the side with the cast-iron gallery
 * (panorama TMX7316010203-002060_pano_0000_003510 (2021-03-25), CC BY 4.0). Not drawn: the gable tops' stone ornament and the Amsterdam arms (on the central gate, not this
 * pand), dormers (3DBAG roof planes only), lamps, the gallery's arch tracery (a plain valance).
 */
const src = source as unknown as Src;
const L = 35.83;
/** The ground storey under the gallery as photographed (TMX7316010203-001879_pano_0000_000146, 2020, and -002060_pano_0000_003508, 2021): tall
 *  white glazed doors on the gallery's floor, 1 m over the street, between the sashes. The storeys above keep the wing's even pitch. */
const FLOOR = 1.0;
const DOORS: [number, number][] = [[2.85, 1.25], [18.0, 1.8], [25.55, 1.15], [28.4, 1.15]], SASHES = [4.8, 8.7, 11.2, 13.9, 22.7, 32.9];
const EVEN = wgWins(L, 0, 15), sashOf = EVEN[0];
const WINS: Win[] = [
  ...EVEN.filter(w => w.y[0] > 5), ...SASHES.map(s => ({...sashOf, s})),
  ...DOORS.map(([s, w]): Win => ({s, w, y: [FLOOR + 0.06, 4.4], o: {depth: 0.18, edge: 0.1, bar: 0.06, frame: WG.frame, cols: 2, bars: [0.9, 2.3]}})),
];
const SIDE: Front = {
  tag: 'w01-247', a: [-17.43, -12.91], b: [-3.56, 20.12], n: [-0.9221, 0.387],
  segs: [{s: [0, L], bands: wgBands(15), wins: WINS}],
  extra: (b, F) => { wgSpek(L, 15, WINS)(b, F); wgGallery(1.0, L - 1.0, 2.2, 3.6, FLOOR - 0.02)(b, F); },
};
export function buildWgHelmersplantsoen111(_w: number, _d: number, b: BuildingTools) {
  buildWgWing(b, src, [SIDE]);
}
