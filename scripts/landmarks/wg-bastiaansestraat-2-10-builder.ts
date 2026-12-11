import type {BuildingTools} from './cultural-builders';
import type {Front, Src} from './hand-block-kit';
import {buildWgWing, wgBands, wgGallery, wgSpek, wgWins} from './wg-gasthuis-kit';
import source from './wg-bastiaansestraat-2-10-footprints.json';

/**
 * Wilhelmina Gasthuis hoofdgebouw, Marius van Bouwdijk Bastiaansestraat 2-10, the east wing (BAG pand 0363100012233702): H. Leguyt 1891-93, rijksmonument 524814
 * (lane models-kinker-wg-20261211, feedback 70948387). Massing the 3DBAG LoD2.2 shell; every wall in the shared WG style
 * (wg-gasthuis-kit.ts: speklagen, grey strings, twelve-light sashes with segmental heads in the measured storeys, INFERRED
 * where the wall has no panorama or the trees hide it). The measured front is w01-67, the side with the cast-iron gallery
 * (panorama recording_2025-07-31_08-46-40_02355 (2025-07-31), CC BY 4.0). Not drawn: the gable tops' stone ornament and the Amsterdam arms (on the central gate, not this
 * pand), dormers (3DBAG roof planes only), lamps, the gallery's arch tracery (a plain valance).
 */
const src = source as unknown as Src;
const L = 35.93;
/** the 3DBAG wall on this line is the 5.5 m gallery storey; the upper storeys stand back on their own walls (zoned) */
const TOP = 5.5;
const WINS = wgWins(L, 0, TOP);
const SIDE: Front = {
  tag: 'w01-67', a: [28.3, 7.79], b: [14.43, -25.35], n: [0.9225, -0.3859],
  segs: [{s: [0, L], bands: wgBands(TOP), wins: WINS}],
  extra: (b, F) => { wgSpek(L, TOP, WINS)(b, F); wgGallery(1.0, L - 1.0)(b, F); },
};
export function buildWgBastiaansestraat210(_w: number, _d: number, b: BuildingTools) {
  buildWgWing(b, src, [SIDE]);
}
