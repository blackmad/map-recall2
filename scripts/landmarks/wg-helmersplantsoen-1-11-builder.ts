import type {BuildingTools} from './cultural-builders';
import type {Front, Src} from './hand-block-kit';
import {buildWgWing, wgBands, wgGallery, wgSpek, wgWins} from './wg-gasthuis-kit';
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
const WINS = wgWins(L, 0, 15);
const SIDE: Front = {
  tag: 'w01-247', a: [-17.43, -12.91], b: [-3.56, 20.12], n: [-0.9221, 0.387],
  segs: [{s: [0, L], bands: wgBands(15), wins: WINS}],
  extra: (b, F) => { wgSpek(L, 15, WINS)(b, F); wgGallery(1.0, L - 1.0)(b, F); },
};
export function buildWgHelmersplantsoen111(_w: number, _d: number, b: BuildingTools) {
  buildWgWing(b, src, [SIDE]);
}
