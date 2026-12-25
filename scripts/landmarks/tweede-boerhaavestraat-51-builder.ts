import type {BuildingTools} from './cultural-builders';
import {Front} from './masonry-front-kit';
import {P} from './tweede-boerhaavestraat-51-frame';

/** Stub: to be written from trial/agy/tweede-boerhaavestraat-51/FACTS.md. */
export function buildTweedeBoerhaavestraat51(b: BuildingTools) { new Front(b, P(0, 0), P(64.7, 0)).box(0, 64.7, 0, 5, -5, 0, 'brick'); }
