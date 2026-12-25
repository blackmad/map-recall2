/** STETTINEILAND, the south-eastern row towards the IJ (29 BAG panden, 2020): the two house designs of the island in their groups, see stettineiland-rows.ts. */
import type {BuildingTools} from './cultural-builders';
import {beginParts, endParts, placer} from './newbuild-kit';
import {drawRows} from './stettineiland-rows';
import source from './stettineiland-zuidoost-oost-footprints.json';

export function buildStettineilandZuidoostOost(_w: number, _d: number, b: BuildingTools) {
  beginParts();
  drawRows(b, placer(source.anchor), {from: [-322.21, 52.03], to: [-192.25, 162.41], depth: 11.5, flip: false, tower: [162.6, 170.5], groups: [
    {kind: 'dormers', at: [0.0, 4.3, 8.2, 12.1, 16.1], free: [true, false]},
    {kind: 'low', at: [16.1, 21.6, 27.3, 33.0, 38.5]},
    {kind: 'tall', at: [38.5, 43.6, 48.4, 53.1, 57.9, 64.6], free: [false, true]},
    {kind: 'tall', at: [75.7, 82.2, 87.0, 91.8], free: [true, false]},
    {kind: 'low', at: [91.8, 96.6, 101.4, 106.2, 110.8]},
    {kind: 'dormers', at: [110.8, 115.8, 120.6, 125.6]},
    {kind: 'wide', at: [125.6, 135.4, 145.2]},
    {kind: 'dormers', at: [145.2, 151.1, 156.8, 162.6]},
  ]});
  endParts(b);
}
