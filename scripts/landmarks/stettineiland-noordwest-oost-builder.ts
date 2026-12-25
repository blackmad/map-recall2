/** STETTINEILAND, the north-western row towards the IJ (29 BAG panden, 2020): the two house designs of the island in their groups, see stettineiland-rows.ts. */
import type {BuildingTools} from './cultural-builders';
import {beginParts, endParts, placer} from './newbuild-kit';
import {drawRows} from './stettineiland-rows';
import source from './stettineiland-noordwest-oost-footprints.json';

export function buildStettineilandNoordwestOost(_w: number, _d: number, b: BuildingTools) {
  beginParts();
  drawRows(b, placer(source.anchor), {from: [-328.84, 59.53], to: [-198.81, 169.99], depth: 11.55, flip: true, tower: [162.8, 170.6], groups: [
    {kind: 'dormers', at: [0.0, 4.4, 8.3, 12.2, 16.3], free: [true, false]},
    {kind: 'low', at: [16.3, 21.7, 27.4, 33.1, 38.7]},
    {kind: 'tall', at: [38.7, 43.7, 48.5, 53.2, 58.0, 64.6], free: [false, true]},
    {kind: 'tall', at: [75.7, 82.3, 87.1, 92.1], free: [true, false]},
    {kind: 'low', at: [92.1, 96.7, 101.5, 106.3, 111.0]},
    {kind: 'dormers', at: [111.0, 115.9, 120.7, 125.6]},
    {kind: 'wide', at: [125.6, 135.5, 145.3]},
    {kind: 'dormers', at: [145.3, 151.2, 156.9, 162.8]},
  ]});
  endParts(b);
}
