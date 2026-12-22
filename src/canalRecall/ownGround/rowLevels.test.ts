// Houses of one row stand on one level, so a canopy, a glass-block band and a cornice stay in one line (rowLevels.ts).
//   node --import tsx --test src/canalRecall/ownGround/rowLevels.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { buildRowLevels, deepPoint, joinRuns, middle, rowLevelsSource } from '../../../scripts/row-levels/build.js';
import fs from 'node:fs';
import { toLocal } from './gameFrame.js';
import { frontBase } from './placement.js';
import { levelRing, rowFloorM } from './rowLevels.js';
import { ROW_LEVELS } from './rowLevelsData.js';
import type { Vec2 } from './surface.js';

const root = path.resolve(import.meta.dirname, '../../..');
type Chunk = { id: string; pands: { pandId: string }[]; footprint: { coordinates: [number, number][][][] } };
const chunks = JSON.parse(fs.readFileSync(path.join(root, 'public/canal-drive/ordinary-buildings-data/chunks.json'), 'utf8')).chunks as Chunk[];
const ringOf = (face: string, pand: string): Vec2[] => {
  const c = chunks.find(q => q.id === `chunk-face-${face}`)!;
  return c.footprint.coordinates[c.pands.findIndex(p => p.pandId.endsWith(pand))][0].map(p => toLocal(p[0], p[1]) as Vec2);
};
/** A street that climbs west to a bridge, 1 in 30. */
const climb = (x: number) => -x / 30;

test('Jan Evertsenstraat 7-41 and 43-57: every house under one canopy has one base on a climbing street', () => {
  for (const [face, pands] of [['evertsen-7-41', ['090327', '071876', '081449', '141138', '252159']], ['evertsen-43-57', ['091079', '061604', '127935', '079628', '120095', '126620']]] as const) {
    const rings = pands.map(p => ringOf(face, p)), own = rings.map(r => frontBase(r, climb).base), row = rings.map(r => frontBase(levelRing(r), climb).base);
    assert.ok(Math.max(...own) - Math.min(...own) > 0.8, `${face}: their own bases climb with the street`);
    assert.equal(new Set(row).size, 1, `${face}: one base`);
  }
});

test('the middle house keeps its own outline, and so does a house in no row', () => {
  for (const r of ROW_LEVELS.slice(0, 5)) {
    const like = r.ring.map(p => toLocal(p[0], p[1]) as Vec2);
    assert.deepEqual(levelRing(like), like);
  }
  const far = ringOf('evertsen-43-57', '091079').map(([x, y]) => [x + 3000, y] as Vec2);
  assert.equal(levelRing(far), far);
});

test('every listed house is found by its own outline, a 75 m long one too (Jan Evertsenstraat 121-125)', () => {
  for (const r of ROW_LEVELS) for (const h of r.houses) {
    const c = chunks.find(q => q.pands.some(p => p.pandId === h.pand))!, own = ringOf(c.id.replace('chunk-face-', ''), h.pand);
    assert.deepEqual(levelRing(own)[0], toLocal(r.ring[0][0], r.ring[0][1]), h.pand);
  }
});

test('a shop on the high side starts at its own pavement; the low side needs no floor', () => {
  assert.ok(rowFloorM('0363100012091079')! > 0.5 && rowFloorM('0363100012091079')! < 0.8);
  assert.equal(rowFloorM('0363100012120095'), undefined);
});

test('runs that share a house are one row; the middle house is the lower of two', () => {
  assert.deepEqual(joinRuns([['a', 'b'], ['d', 'e'], ['b', 'c']], ['a', 'b', 'c', 'd', 'e']), [['d', 'e'], ['a', 'b', 'c']]);
  assert.equal(middle([{ base: 3 }, { base: 1 }, { base: 2 }, { base: 9 }]).base, 2);
  const [x, y] = deepPoint([[0, 0], [10, 0], [10, 2], [2, 2], [2, 10], [0, 10]]);
  assert.ok((x > 0 && x < 10 && y > 0 && y < 2) || (x > 0 && x < 2 && y < 10));
});

test('the table is current: rerun scripts/row-levels/build.ts --write after a face or the ground under it changes', async () => {
  const { rows } = await buildRowLevels(root);
  assert.equal(fs.readFileSync(path.join(root, 'src/canalRecall/ownGround/rowLevelsData.ts'), 'utf8'), rowLevelsSource(rows));
});
