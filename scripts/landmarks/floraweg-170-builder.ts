import type {BuildingTools} from './cultural-builders';
import {Front} from './masonry-front-kit';
import {P} from './floraweg-170-frame';

/** Stub: to be written from trial/agy/floraweg-170/FACTS.md. */
export function buildFloraweg170(b: BuildingTools) { new Front(b, P(0, 0), P(65, 0)).box(0, 65, 0, 5, -5, 0, 'brick'); }
