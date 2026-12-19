// The rail bridges' closed decks (railDecks.ts; David under the Westerdokskade viaduct, 2026-12-19: "still seeing through to the sky").
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { MeshArrays } from './drape.js';
import { inRing, railDeckFill, railDeckRings, type DeckRing } from './railDecks.ts';
import { toLocal } from './gameFrame.ts';
import type { RailDeckStation } from './railBridge.js';
import { railMeshes } from './railTracks.js';
import type { Vec2 } from './surface.js';

/** The lowest face over (x, y) that looks down, or NaN. */
const under = (m: MeshArrays, x: number, y: number): number => {
  const p = m.positions, I = m.indices; let z = NaN;
  for (let t = 0; t < I.length; t += 3) {
    const [a, b, c] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3], d = (p[b] - p[a]) * (p[c + 1] - p[a + 1]) - (p[b + 1] - p[a + 1]) * (p[c] - p[a]);
    if (d > -1e-9) continue;
    const u = ((p[b] - x) * (p[c + 1] - y) - (p[b + 1] - y) * (p[c] - x)) / d, v = ((p[c] - x) * (p[a + 1] - y) - (p[c + 1] - y) * (p[a] - x)) / d;
    if (u < 0 || v < 0 || u + v > 1) continue;
    const h = u * p[a + 2] + v * p[b + 2] + (1 - u - v) * p[c + 2]; if (!(h >= z)) z = h;
  }
  return z;
};
const run = (y: number): RailDeckStation[] => [0, 10, 20, 30].map(s => ({ p: [s, y], n: [0, 1], k: 1, s, top: 5, soffit: 3.9, left: 2.45, right: 2.45, sharedL: false, sharedR: false }));

test('a bridge track\'s slab has an underside: it faces down', () => {
  const m = railMeshes({ ways: [{ points: [[0, 0], [40, 0]], bridge: true, kind: 'rail' } as never], inCell: () => true, height: () => 0, levels: undefined });
  assert.ok(under(m.slab, 15, 0.3) === under(m.slab, 15, 0.3), 'seen from below');
});

test('the gap between two slabs closes inside the outline, level with their undersides; past it the sky stays', () => {
  const ring: Vec2[] = [[0, -4], [30, -4], [30, 13], [0, 13]], deck: DeckRing = { ring, box: [0, -4, 30, 13] };
  const { mesh } = railDeckFill([run(0), run(9)], () => true, false, [deck]);
  for (let x = 0.7; x < 30; x += 1.3) for (let y = 2.6; y < 6.5; y += 0.7) { const z = under(mesh, x, y); assert.ok(z >= 3.9 && z < 4, `closed at ${x.toFixed(1)},${y.toFixed(1)}: ${z}`); }
  assert.ok(Number.isNaN(under(mesh, 15, 14)));
  // Separate outlines keep the gap between them.
  const two = [[-3, 3], [6, 12]].map(([a, b]): DeckRing => ({ ring: [[0, a], [30, a], [30, b], [0, b]], box: [0, a, 30, b] }));
  assert.ok(Number.isNaN(under(railDeckFill([run(0), run(9)], () => true, false, two).mesh, 15, 4.5)));
});

test('regression: a road\'s own viaduct over the metro is no rail deck (Nieuwe Leeuwarderweg, check:bridge-gaps 2026-12-19)', () => {
  // On the carriageway of OSM way 1275368974, where the metro runs under it: its outline drew a lid over 875 m2 of road.
  const [x, y] = toLocal(4.93098, 52.40118);
  assert.ok(!railDeckRings().some(d => inRing(d.ring, x, y)));
});

test('the deck runs up to its outline\'s edge just past the reach, and is cut straight where the outline goes on (Muiderpoort\'s sawtooth)', () => {
  // Slab edge at y = 2.45. An edge at 12.5 (10 m off) is reached everywhere; one at 30 leaves a straight cut at the reach.
  const deckTo = (y: number): DeckRing => ({ ring: [[0, -4], [30, -4], [30, y], [0, y]], box: [0, -4, 30, y] });
  const near = railDeckFill([run(0)], () => true, false, [deckTo(12.5)]).mesh, wide = railDeckFill([run(0)], () => true, false, [deckTo(30)]).mesh;
  for (let x = 0.5; x < 30; x += 0.5) {
    assert.ok(under(near, x, 12.4) >= 3.9, `closed to the edge at ${x}`);
    assert.ok(under(wide, x, 2.45 + 7.9) >= 3.9, `closed to the reach at ${x}`);
    assert.ok(Number.isNaN(under(wide, x, 2.45 + 8.1)), `and not past it at ${x}`);
  }
});

test('two slabs 18 m apart on one deck leave no strip open between their fills (Centraal east)', () => {
  const deck: DeckRing = { ring: [[0, -4], [30, -4], [30, 28], [0, 28]], box: [0, -4, 30, 28] }, { mesh } = railDeckFill([run(0), run(23)], () => true, false, [deck]);
  for (let x = 0.7; x < 30; x += 1.3) for (let y = 2.6; y < 20.4; y += 0.7) assert.ok(under(mesh, x, y) >= 3.9, `closed at ${x.toFixed(1)},${y.toFixed(1)}`);
});
