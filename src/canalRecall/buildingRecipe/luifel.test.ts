// The deep canopy over the Jan Evertsenstraat shops (luifel.ts) and what must hold where houses join under one.
//   node --import tsx --test src/canalRecall/buildingRecipe/luifel.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { hasRigidCanopy, houseIntents } from '../blockFace/intent.ts';
import { LEDGE, ledgeSignSlots, LUIFEL, LUIFEL_EDGES, luifelParts, luifelProblems, luifelSignSlots } from './luifel.ts';
import { awningProblems } from './deBaarsjesIntent.ts';

const parts = (edge: 'gutter' | 'nose') => luifelParts({ edge, x0: () => 0, x1: () => 7, bottomM: 3, colour: '#c9c7c0', fasciaColour: '#cfcdc5', voids: [{ leftM: 0.5, widthM: 5, topM: 2.6 }] });
const zs = (v: number[]) => v.filter((_, i) => i % 3 === 2), ys = (v: number[]) => v.filter((_, i) => i % 3 === 1);

test('the canopy stands out over two metres with an edge deeper than its slab, inside the front\'s own width', () => {
  for (const edge of LUIFEL_EDGES) {
    const all = parts(edge).flatMap(p => p.values), xs = all.filter((_, i) => i % 3 === 0);
    assert.ok(Math.max(...zs(all)) > 2.1 && Math.max(...zs(all)) < 2.5, edge);
    assert.ok(Math.min(...xs) >= -1e-9 && Math.max(...xs) <= 7 + 1e-9);
    const f = ys(parts(edge).find(p => p.name === 'fascia')!.values);
    assert.ok(Math.min(...f) < 3 - 0.2, 'the edge hangs under the soffit');
    assert.ok(all.every(Number.isFinite));
  }
  assert.ok(parts('nose').some(p => p.name === 'rooflight') && !parts('gutter').some(p => p.name === 'rooflight'));
});

test('the board stands on the roof near the edge; a small sign hangs under the edge only where the shop states one', () => {
  for (const edge of LUIFEL_EDGES) {
    const { main, under } = luifelSignSlots({ edge, under: true }, 3);
    assert.deepEqual(luifelSignSlots({ edge }, 3), { main });
    assert.equal(main!.footM, 3 + LUIFEL.thicknessM);
    assert.ok(main!.y0 > main!.footM! && main!.outM > 1.5 && main!.outM < LUIFEL.projectM);
    assert.ok(under!.y1 < 3 && under!.y0 > 2.2);
  }
});

test('luifel is checked: an unknown edge or key is a problem', () => {
  assert.deepEqual(luifelProblems({ edge: 'nose', joints: 'dark' }, 'f'), []);
  assert.equal(luifelProblems({ edge: 'flat' }, 'f').length, 1);
  assert.equal(luifelProblems({ edge: 'nose', depth: 3 }, 'f').length, 1);
});

test('a canopy stated by the open shop slot counts as rigid, so its neighbours join it (Jan Evertsenstraat 59-89)', () => {
  const face = JSON.parse(fs.readFileSync('scripts/block-face/faces/evertsen-59-89/intent.json', 'utf8'));
  const by = new Map(houseIntents(face).map(h => [h.pandId, h]));
  const members: string[] = face.continuity.canopy.flatMap((g: { pands: string[] }) => g.pands);
  assert.ok(members.length > 1);
  for (const id of members) assert.ok(by.get(id)!.fronts.some(hasRigidCanopy), id);
  assert.equal(hasRigidCanopy(undefined), false);
});

test('a ledge (Jan Evertsenstraat 66): the board stands on a thin slab just inside its edge; it never goes with a luifel', () => {
  const { main, under } = ledgeSignSlots(2.9);
  assert.equal(under, undefined);
  assert.ok(main!.y0 > 2.9 + LEDGE.thicknessM && main!.y1 - main!.y0 > 0.5 && main!.outM < LEDGE.projectM && main!.outM > 0);
  const aw = { style: 'rigid', colour: '#d2cfc5', ledge: true as const, wallCourses: 54 } as const;
  assert.deepEqual(awningProblems(aw, 'f'), []);
  assert.equal(awningProblems({ ...aw, luifel: { edge: 'nose' } }, 'f').length, 1);
  assert.equal(awningProblems({ ...aw, ledge: undefined }, 'f').length, 1, 'only a ledge hangs that far under the sills');
});
