import type {BuildingTools} from './cultural-builders';
import {Front} from './masonry-front-kit';
import {P} from './hogeweg-61-frame';

/** Stub: to be written from trial/agy/hogeweg-61/FACTS.md. */
export function buildHogeweg61(b: BuildingTools) { new Front(b, P(0, 0), P(52.2, 0)).box(0, 52.2, 0, 5, -5, 0, 'brick'); }
