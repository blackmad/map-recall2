import type {BuildingTools} from './cultural-builders';
import {Front} from './masonry-front-kit';
import {P} from './corantijnstraat-2-frame';

/** Stub: to be written from trial/agy/corantijnstraat-2/FACTS.md. */
export function buildCorantijnstraat2(b: BuildingTools) { new Front(b, P(0, 0), P(52.4, 0)).box(0, 52.4, 0, 5, -5, 0, 'brick'); }
