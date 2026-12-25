import type {BuildingTools} from './cultural-builders';
import {Front} from './masonry-front-kit';
import {P} from './wognumerplantsoen-2-frame';

/** Stub: to be written from trial/agy/wognumerplantsoen-2/FACTS.md. */
export function buildWognumerplantsoen2(b: BuildingTools) { new Front(b, P(0, 0), P(57.3, 0)).box(0, 57.3, 0, 5, -5, 0, 'brick'); }
