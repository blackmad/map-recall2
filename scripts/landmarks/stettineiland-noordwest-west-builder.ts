/** STETTINEILAND, the north-western row by the Haparandaweg (31 BAG panden, 2018): the two house designs of the island in their groups, see stettineiland-rows.ts. */
import type {BuildingTools} from './cultural-builders';
import {beginParts, endParts, placer} from './newbuild-kit';
import {drawRows} from './stettineiland-rows';
import source from './stettineiland-noordwest-west-footprints.json';

export function buildStettineilandNoordwestWest(_w: number, _d: number, b: BuildingTools) {
  beginParts();
  drawRows(b, placer(source.anchor), {from: [-469.84, -60.25], to: [-340.12, 49.95], depth: 11.55, flip: true, groups: [
    {kind: 'dormers', at: [0.0, 4.3, 8.2, 12.1, 16.0], free: [true, false]},
    {kind: 'low', at: [16.0, 20.8, 25.6, 30.4, 35.2]},
    {kind: 'dormers', at: [35.2, 40.9, 46.6, 52.3, 58.0, 63.7, 69.5]},
    {kind: 'wide', at: [69.5, 78.9, 88.1]},
    {kind: 'dormers', at: [88.1, 94.0, 99.7, 105.4, 111.0]},
    {kind: 'low', at: [111.0, 115.9, 120.7, 125.5, 134.6], free: [false, true], slant: [0, -5.2]},
    {kind: 'low', at: [140.6, 144.6, 149.4, 153.8], free: [true, false], slant: [-5, 0]},
    {kind: 'dormers', at: [153.8, 158.1, 162.0, 165.9, 170.2], free: [false, true]},
  ]});
  endParts(b);
}
