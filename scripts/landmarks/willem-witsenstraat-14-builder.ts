import type {BuildingTools} from './cultural-builders';
import {Front} from './masonry-front-kit';
import {P} from './willem-witsenstraat-14-frame';

/** Stub: to be written from trial/agy/willem-witsenstraat-14/FACTS.md. */
export function buildWillemWitsenstraat14(b: BuildingTools) { new Front(b, P(0, 0), P(24.4, 0)).box(0, 24.4, 0, 5, -5, 0, 'brick'); }
