import type {BuildingTools} from './cultural-builders';
import {Front} from './masonry-front-kit';
import {P} from './lastageweg-50-frame';

/** Stub: to be written from trial/agy/lastageweg-50/FACTS.md. */
export function buildLastageweg50(b: BuildingTools) { new Front(b, P(0, 0), P(29.4, 0)).box(0, 29.4, 0, 5, -5, 0, 'brick'); }
