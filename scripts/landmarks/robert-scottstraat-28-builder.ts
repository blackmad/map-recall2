import type {BuildingTools} from './cultural-builders';
import {Front} from './masonry-front-kit';
import {P} from './robert-scottstraat-28-frame';

/** Stub: to be written from trial/agy/robert-scottstraat-28/FACTS.md. */
export function buildRobertScottstraat28(b: BuildingTools) { new Front(b, P(0, 0), P(92.4, 0)).box(0, 92.4, 0, 5, -5, 0, 'brick'); }
