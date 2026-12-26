import ashSmall from './ash_small.json';
import ashMedium from './ash_medium.json';
import aspenMedium from './aspen_medium.json';
import oakMedium from './oak_medium.json';
import oakLarge from './oak_large.json';
import TreeOptions from '../options';

export const TreePreset = { 'Ash Small': ashSmall, 'Ash Medium': ashMedium, 'Aspen Medium': aspenMedium, 'Oak Medium': oakMedium, 'Oak Large': oakLarge };

export function loadPreset(name) {
  const preset = TreePreset[name];
  return preset ? structuredClone(preset) : new TreeOptions();
}
