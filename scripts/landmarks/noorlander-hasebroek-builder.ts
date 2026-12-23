import type {BuildingTools} from './cultural-builders';
import {buildNoorlanderBellamy} from './noorlander-bellamystraat-builder';
import {buildNoorlanderHasebroek} from './noorlander-hasebroekstraat-builder';

/**
 * W. Noorlander's 1915 housing between the Bellamystraat, the Tweede Kostverlorenkade, the Van Effenstraat and the Hasebroekstraat
 * (Kinkerbuurt; ordekaart object 15511, 29 BAG panden; gemeentelijk monument 224012), two models that share one set of fronts. Five of the 29
 * panden belong to the block-face installs chunk-face-hasebroek-90-98-r1 and chunk-face-effen-2-12-r1.
 */
export const NOORLANDER_IDS = ['noorlander-bellamystraat', 'noorlander-hasebroekstraat'] as const;
export const buildNoorlander = (id: string) => (_w: number, _d: number, b: BuildingTools) =>
  id === 'noorlander-bellamystraat' ? buildNoorlanderBellamy(b) : buildNoorlanderHasebroek(b);
