/** STETTINEILAND, the southern row (BAG panden 0363100012252865 and 252868 to 252872, 2021): the northern row in mirror image, five houses long. */
import type {BuildingTools} from './cultural-builders';
import {beginParts, endParts, placer} from './newbuild-kit';
import {row} from './stettineiland-north-builder';
import source from './stettineiland-south-footprints.json';

export function buildStettineilandSouth(_w: number, _d: number, b: BuildingTools) {
  beginParts(); row(b, placer(source.anchor), [-464.32, -83.77], [-488.72, -105.07], 5, true); endParts(b);
}
