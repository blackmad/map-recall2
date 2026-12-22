// A corner house listed in rowLevels.ts stands on its neighbour's level, so one canopy stays in one line.
//   node --import tsx --test src/canalRecall/ownGround/rowLevels.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { frontBase } from './placement.js';
import { toLocal } from './gameFrame.js';
import { levelRing, ROW_LEVELS } from './rowLevels.js';
import type { Vec2 } from './surface.js';

const local = (ring: readonly (readonly [number, number])[]) => ring.map(p => toLocal(p[0], p[1]) as Vec2);
// Jan Evertsenstraat 52-56 (0363100012147483), its front and quay ends (BAG, thinned).
const corner = local([[4.856055, 52.371287], [4.855827, 52.371266], [4.855884, 52.371145], [4.856001, 52.371165], [4.855980, 52.371191], [4.856083, 52.371210]]);

test('Jan Evertsenstraat 52-56 takes the base of no. 58, however high the quay beside it is', () => {
  const like = local(ROW_LEVELS[0].ring), quay = (x: number) => (x > corner[3][0] ? 1.3 : 0.1);
  assert.ok(frontBase(corner, quay).base > 1, 'its own rule lifts it with the quay');
  assert.equal(frontBase(levelRing(corner), quay).base, frontBase(like, quay).base);
});

test('every other house keeps its own outline', () => {
  const like = local(ROW_LEVELS[0].ring);
  assert.equal(levelRing(like), like);
  const far = corner.map(([x, y]) => [x + 500, y] as Vec2);
  assert.equal(levelRing(far), far);
});
