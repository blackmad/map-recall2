import assert from 'node:assert/strict';
import test from 'node:test';
import { lookAngle, standInFront } from './jumpStand.ts';

// A building at (0, 0): an alley 12 px behind it (north), its street 30 px in front (south), a named lane 80 px east.
const alley = { points: [{ x: -100, y: -12 }, { x: 100, y: -12 }] };
const front = { name: 'Warmoesstraat', points: [{ x: -100, y: 30 }, { x: 100, y: 30 }] };
const lane = { name: 'Sint Annenstraat', points: [{ x: 80, y: -100 }, { x: 80, y: 100 }] };

test('the street in the address beats a nearer alley and a nearer street', () => {
  const at = standInFront({ x: 60, y: 0, address: 'Warmoesstraat 141' }, [alley, lane, front])!;
  assert.deepEqual([at.x, at.y, at.street], [60, 30, 'Warmoesstraat']);
});

test('without an address a named street beats a nameless way a little nearer, not one much nearer', () => {
  assert.equal(standInFront({ x: 0, y: 0 }, [alley, front])!.street, 'Warmoesstraat');
  assert.equal(standInFront({ x: 0, y: 0 }, [alley, { ...front, points: [{ x: -100, y: 200 }, { x: 100, y: 200 }] }])!.street, undefined);
});

test('a known front decides over the address (a corner shop)', () => {
  assert.equal(standInFront({ x: 60, y: 0, facing: 90, address: 'Warmoesstraat 141' }, [alley, lane, front])!.street, 'Sint Annenstraat');
});

test('the rider looks from the street at the place', () => {
  assert.equal(lookAngle({ x: 0, y: 30 }, { x: 0, y: 0 }), -Math.PI / 2);
  assert.equal(lookAngle({ x: 0, y: 1 }, { x: 0, y: 0 }), null);
  assert.equal(standInFront({ x: 0, y: 0 }, []), null);
});

test('the mouth of a side street does not win over the street a front looks onto (Condomerie, Papenbrugsteeg)', () => {
  const side = { name: 'Papenbrugsteeg', points: [{ x: 4, y: 20 }, { x: 4, y: 100 }] };
  const at = standInFront({ x: 0, y: 0, facing: 180, address: 'Warmoesstraat 141' }, [side, front])!;
  assert.deepEqual([at.x, at.y, at.street], [0, 30, 'Warmoesstraat']);
});
