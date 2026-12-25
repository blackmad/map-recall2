import type {BuildingTools} from './cultural-builders';
import {buildBreitnerTower} from './breitner-tower-builder';
import {buildMondriaanTower} from './mondriaan-tower-builder';
import {buildRembrandtTower} from './rembrandt-tower-builder';

/** The three towers on the Omval, each in its own file and in metres round the anchor in amstel-towers-specs.json. */
export function buildAmstelTowerLandmark(id: string, _width: number, _depth: number, b: BuildingTools): void {
  if (id === 'rembrandt-tower') buildRembrandtTower(b);
  else if (id === 'mondriaan-tower') buildMondriaanTower(b);
  else if (id === 'breitner-tower') buildBreitnerTower(b);
  else throw new Error(`No Amstel tower builder for ${id}`);
}
