import type {BuildingTools} from './cultural-builders';
import {Front} from './masonry-front-kit';
import {P} from './tweede-boerhaavestraat-22-frame';

/** Stub: to be written from trial/agy/tweede-boerhaavestraat-22/FACTS.md. */
export function buildTweedeBoerhaavestraat22(b: BuildingTools) { new Front(b, P(0, 0), P(42.6, 0)).box(0, 42.6, 0, 5, -5, 0, 'brick'); }
