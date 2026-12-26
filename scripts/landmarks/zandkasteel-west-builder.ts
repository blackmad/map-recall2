import type {BuildingTools} from './cultural-builders';
import type {P2} from './masonry-front-kit';
import {DECK, NAP, apronSolid, towerSolids, zandkasteelKit, type Apron, type Eave, type Solid, type TowerSpec} from './zandkasteel-kit';
import source from './zandkasteel-west-footprints.json';

/** The western five towers of Het Zandkasteel, their stair towers, the bridge over the street and the deck round them; see zandkasteel-kit.ts for the sources. */
const TOWERS: TowerSpec[] = [
  {nose: [312.1, 630.6], turn: 145.9, roof: 28.9, low: 5.5}, {nose: [284.7, 600], turn: 134, roof: 28.9, low: 5.5}, {nose: [239.9, 578.5], turn: 53.7, roof: 25.4, low: 5.5},
  {nose: [210.4, 608.2], turn: 39.1, roof: 21.9, low: 5.5}, {nose: [191.8, 645.2], turn: 20.6, roof: 18.4, arches: ['left'], street: ['right'], square: true, name: 'AMSTERDAM INTERNATIONAL COMMUNITY SCHOOL'},
];
const STAIRS: [P2[], number, number, number?][] = [
  [[[280, 622.5], [279.5, 627], [285, 633], [289, 632], [288.5, 625]], 33.4, 34.7], [[[295, 618], [292, 617.5], [287.5, 620], [287, 624.5], [289, 626], [294.5, 624]], 32.6, 35.4],
  [[[242, 601.5], [236.5, 602], [233.5, 604.5], [233.5, 611], [238.5, 611], [243, 605.5]], 29.9, 31.2], [[[233, 610], [233, 606], [229, 602.5], [225, 605], [228.5, 609.5]], 25, 25.4], [[[228, 595.5], [227.5, 599.5], [229.5, 603], [234, 604.5], [235.5, 602], [235, 598.5]], 27.3, 30.2],
  [[[214.5, 640.5], [219, 640.5], [223, 632.5], [220, 629], [213.5, 633.5]], 26.4, 27.7], [[[207.5, 627.5], [206.5, 632], [209, 635], [214, 634.5], [215, 631]], 24.9, 26.7], [[[277, 624.5], [273.5, 632.5], [279.5, 638], [285, 633], [279.5, 627.5]], 12.1, 14.6],
];
const BRIDGE: P2[] = [[310.5, 641.5], [340.2, 643.3], [337.6, 653.2], [310.5, 650.4]];
const APRONS: Apron[] = [
  [[[[304, 662.5], [303, 655]], [[285, 652], [287, 640]], [[256.5, 631], [264, 621]]], 7.6, 9],
  [[[[232, 625.5], [218, 640]], [[248, 632], [217.5, 644]], [[249, 636], [217, 646]], [[236, 660.5], [216, 650]], [[222, 658.5], [215, 652]]], 8.4, 10.5],
  [[[[220, 572], [231, 583]], [[237, 559], [237.5, 570]], [[251.6, 571.8], [250, 578]], [[264.3, 584.9], [261, 590]]], 6, 8.8],
  [[[[270.5, 595], [275, 600]], [[288.5, 581], [287.5, 591]], [[302, 592.5], [293, 597]], [[296, 604], [291, 606]]], 6.2, 8.8],
  [[[[302, 619.5], [304, 625]], [[321.5, 612], [317, 623]], [[328, 621.5], [321, 629.5]]], 6.2, 8.8],
];
/** The copper roof goes on over the way in from the Hoogoorddreef, on brick piers (panorama of 1 September 2025; heights from the national height scan). */
const DRIVE: [Eave[], Eave[]] = [[[[250.6, 564], 4.7], [[265.4, 572.3], 4.5], [[272.2, 578.1], 4.4], [[278.5, 585.1], 5.8], [[288.5, 580.6], 5.9]], [[[251.9, 571.6], 5.95], [[264.2, 584.6], 5.95], [[264.8, 585.4], 6], [[270.9, 594.6], 6.1], [[288.4, 581], 6]]];
const DRIVE_PIERS: P2[] = [[251.6, 565.3], [258.2, 569.1], [264.9, 573], [271.4, 578.5], [277.6, 585.3]];
const GARDEN: P2[] = [[205, 638], [208, 634], [204, 628], [193.6, 606.5], [203, 594], [208, 582], [216, 572.7], [215.5, 568.3], [227, 547.5], [231.2, 546.3], [251.9, 557.8], [250.7, 564.3], [251.6, 570], [265.3, 585], [262, 589.3], [263.4, 598.7], [267.7, 600.7], [273.2, 589.4], [288.7, 579.6], [303.8, 592.1], [300.9, 599.7], [296.4, 604.4], [304.3, 612], [297.5, 621], [321, 599.7], [325.8, 597.8], [336.9, 603.9], [336.8, 608.5], [322.9, 633.6], [319.4, 640], [312, 643], [311, 650.5], [306.4, 663.5], [285.6, 652], [270.3, 679.7], [263.4, 681.6], [224.3, 660.1], [215, 659.5], [217, 645]];

export function buildZandkasteelWest(_w: number, _d: number, tools: BuildingTools) {
  const solids: Solid[] = [...TOWERS.flatMap(towerSolids), ...APRONS.map(apronSolid), {ring: [...DRIVE[0].map(e => e[0]), ...DRIVE[1].map(e => e[0]).reverse()], top: 9, foot: 6.9}, {ring: GARDEN, top: DECK + 0.3}, ...STAIRS.map(([ring, lo]) => ({ring, top: lo + NAP})), {ring: BRIDGE, top: 17.7, foot: 5}];
  const {tower, stair, link, apron, canopy, deck} = zandkasteelKit(tools, source.anchorRD, solids);
  TOWERS.forEach(tower); APRONS.forEach(apron); STAIRS.forEach(([ring, lo, hi, from]) => stair(ring, lo, hi, from));
  canopy(...DRIVE, DRIVE_PIERS, 2.6);
  link(BRIDGE, 14.9, [[6.6, 9.1], [10.5, 12.3], [14, 15.8]], 5);
  deck(GARDEN, [], [23], {5: 'portal', 6: 'door', 11: 'portal', 12: 'portal', 27: 'doors', 28: 'doors', 29: 'doors', 30: 'doors', 31: 'doors'});
}
