import assert from 'node:assert/strict';
import { test } from 'node:test';
import { edgeWall, emptyMesh, ribbon, type MeshArrays } from './drape';
import { finerPoints } from './roadSurfaces';
import { kerbContact } from './kerbContact';
import type { Vec2 } from './surface';

/** A flat rectangle at height z. */
const slab = (x0: number, y0: number, x1: number, y1: number, z: number): MeshArrays => ({ positions: [x0, y0, z, x1, y0, z, x1, y1, z, x0, y1, z], uvs: [], indices: [0, 1, 2, 0, 2, 3] });
const line: Vec2[] = [[0, 0], [20, 0]], white: [number, number, number] = [1, 1, 1], dark: [number, number, number] = [0.3, 0.3, 0.3];
/** A street south of y = 0, a pavement north of `edge`, and a kerb on y = 0 looking south. */
const scene = (edge: number, bottom = -0.06, strip?: number, top = 0.17) => {
  const kerb: MeshArrays = { ...emptyMesh(), colors: [] };
  edgeWall(kerb, line, 0, () => 0, top, bottom, -1, { colour: white });
  if (strip !== undefined) ribbon(kerb, line, -0.1, 0.2, () => 0, strip, { colour: dark });
  return kerbContact({ asphalt: slab(-5, -8, 25, 0, 0.03), paving: slab(-5, edge, 25, 4, 0.14), kerb });
};

test('a kerb on the pavement\'s edge, sunk into the street, has nothing to report', () => {
  const r = scene(0);
  assert.ok(Math.abs(r.faceM - 20) < 0.01, `${r.faceM}`);
  assert.deepEqual([r.behindM, r.faceGapM, r.shadeFloatM, r.shadeHiddenM], [0, 0, 0, 0]);
});

test('the pavement sticking out in front of the stone, and air under it', () => {
  assert.ok(Math.abs(scene(-0.15).behindM - 20) < 0.01);
  assert.ok(Math.abs(scene(0, 0.06, undefined, 0.3).faceGapM - 20) < 0.01);
});

test('the pavement against the back of the stone is no fault, in front of its face it is', () => {
  const stone = (edge: number) => {
    const kerb: MeshArrays = { ...emptyMesh(), colors: [] };
    edgeWall(kerb, line, 0, () => 0, 0.17, -0.06, -1, { colour: white });
    edgeWall(kerb, line.map(([x]): Vec2 => [x, 0.25]), 0, () => 0, 0.17, -0.06, 1, { colour: white });
    return kerbContact({ asphalt: slab(-5, -8, 25, edge, 0.03), paving: slab(-5, edge, 25, 4, 0.14), kerb });
  };
  assert.ok(Math.abs(stone(0).faceM - 40) < 0.01);
  assert.equal(stone(0).behindM, 0);
  assert.ok(Math.abs(stone(-0.15).behindM - 20) < 0.01);
});

test('a dark strip hangs over the street, lies on it or is hidden by it', () => {
  assert.ok(scene(0, -0.06, 0.066).shadeFloatM > 19);
  assert.ok(scene(0, -0.06, 0.034).shadeOnM > 19);
  assert.ok(scene(0, -0.06, 0.02).shadeHiddenM > 19);
});

test('the finer line keeps the points between the ones a run is read along, also where a loop comes back to its start', () => {
  const fine: Vec2[] = [[0, 0], [3, 0.1], [6, 0], [6, 5], [3, 5.1], [0, 5], [0, 0]], coarse: Vec2[] = [[0, 0], [6, 0], [6, 5], [0, 5], [0, 0]];
  assert.deepEqual(finerPoints(fine, coarse), [[[0, 0], [6, 0], [[3, 0.1]]], [[6, 5], [0, 5], [[3, 5.1]]]]);
  assert.deepEqual(finerPoints(coarse, coarse), []);
});
