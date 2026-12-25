/** STETTINEILAND, the south-eastern row by the Haparandaweg (31 BAG panden, 2018): the two house designs of the island in their groups, see stettineiland-rows.ts. */
import type {BuildingTools} from './cultural-builders';
import {beginParts, endParts, placer} from './newbuild-kit';
import {drawRows} from './stettineiland-rows';
import source from './stettineiland-zuidoost-west-footprints.json';

export function buildStettineilandZuidoostWest(_w: number, _d: number, b: BuildingTools) {
  beginParts();
  drawRows(b, placer(source.anchor), {from: [-463.45, -67.93], to: [-333.64, 42.32], depth: 11.5, flip: false, groups: [
    {kind: 'dormers', at: [0.0, 4.4, 8.4, 12.3, 16.2], free: [true, false]},
    {kind: 'low', at: [16.2, 21.0, 25.8, 30.6, 35.4, 40.2, 45.0, 49.8]},
    {kind: 'dormers', at: [49.8, 55.5, 61.2, 66.9, 73.5], free: [false, true]},
    {kind: 'dormers', at: [84.5, 91.2, 96.8], free: [true, false]},
    {kind: 'low', at: [96.8, 101.7, 106.5, 111.3, 116.0, 120.4], free: [false, true], slant: [0, 5.1]},
    {kind: 'low', at: [126.7, 135.2, 139.9, 144.8, 149.6, 154.0], free: [true, false], slant: [5.1, 0]},
    {kind: 'dormers', at: [154.0, 158.3, 162.2, 166.1, 170.3], free: [false, true]},
  ]});
  endParts(b);
}
