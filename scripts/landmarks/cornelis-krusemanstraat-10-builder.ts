import type {BuildingTools} from './cultural-builders';
import {Front} from './masonry-front-kit';
import {P} from './cornelis-krusemanstraat-10-frame';

/** Stub: to be written from trial/agy/cornelis-krusemanstraat-10/FACTS.md. */
export function buildCornelisKrusemanstraat10(b: BuildingTools) { new Front(b, P(0, 0), P(28, 0)).box(0, 28, 0, 5, -5, 0, 'brick'); }
