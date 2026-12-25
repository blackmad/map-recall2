import type {BuildingTools} from './cultural-builders';
import {Front} from './masonry-front-kit';
import {P} from './willem-witsenstraat-12-frame';

/** Stub: to be written from trial/agy/willem-witsenstraat-12/FACTS.md. */
export function buildWillemWitsenstraat12(b: BuildingTools) { new Front(b, P(0, 0), P(20, 0)).box(0, 20, 0, 5, -5, 0, 'brick'); }
