import type {BuildingTools} from './cultural-builders';
import source from './dokwerker-source.json';
import {placeFigure} from './figure-kit';

/**
 * De Dokwerker (Mari Andriessen, 1952; J.D. Meijerplein). Hand pass from the figure kit: the stocky docker standing with his feet planted
 * well apart, arms hanging a little out from the body with open hands, the head thrown back and the chin up, a flat cap, a loose work shirt
 * over baggy trousers (Anefo photograph 931-3422, CC0). The pedestal is one plain block of dark grey granite: no slab, no year on it
 * (panoramas recording_2025-06-19_03-28-47_02996 and _02999). Heights from the UvA thesis record (statue 2.60 m, pedestal 1.60 x 1.15 x 1.10 m). Original geometry; no photographic pixels.
 */
export function buildDokwerker(_w: number, _d: number, b: BuildingTools) {
  const stone = source.pedestalMetres;
  const floor = stone.height + .075;
  b.box(0, 0, 0, stone.width, floor, stone.depth, 'slate');
  placeFigure(b, {
    height: 2.5, stout: 1.55, chest: 1.3, skirt: {len: 0.3, flare: 1.55}, hat: 'cap',
    legs: {l: {pitch: 0.03, roll: 0.13}, r: {pitch: 0.03, roll: 0.13}},
    arms: {l: {pitch: 0.12, roll: 0.42, bend: 0.3}, r: {pitch: 0.12, roll: 0.42, bend: 0.3}},
    head: {pitch: -0.5}, lean: -0.05,
  }, {x: 0, y: floor, z: 0}, 'bronze');
}
