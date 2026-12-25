import type {BuildingTools} from './cultural-builders';
import {Front} from './masonry-front-kit';
import {P} from './rode-kruisstraat-8-frame';

/** Stub: to be written from trial/agy/rode-kruisstraat-8/FACTS.md. */
export function buildRodeKruisstraat8(b: BuildingTools) { new Front(b, P(0, 0), P(28.9, 0)).box(0, 28.9, 0, 5, -5, 0, 'brick'); }
