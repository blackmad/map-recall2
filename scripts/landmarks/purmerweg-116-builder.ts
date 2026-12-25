/** Stub: plain blocks, to be replaced. */
import type {BuildingTools} from './cultural-builders';
import {Front, deck, rect} from './masonry-front-kit';
import {P} from './purmerweg-116-frame';

export function buildPurmerweg116(b: BuildingTools) {
  const ring = [[0, 0], [37.15, 0], [37.15, 13.02], [0, 13.02]] as const;
  ring.forEach(([u, v], i) => { const n = ring[(i + 1) % 4], f = new Front(b, P(n[0], n[1]), P(u, v)); f.face(rect(0, f.len, -0.6, 7), [], 0, 'brick'); });
  deck(b, ring.map(([u, v]) => P(u, v)), 7, 'slate');
  const f = new Front(b, P(37.15, 0), P(0, 0)); f.box(3, 4, 5, 6, 0, 0.4, 'white');
}
